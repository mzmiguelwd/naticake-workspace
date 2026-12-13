import {
  type LlmProvider,
  type LlmRequest,
  type LlmResponse,
  type LlmTurn,
  LlmUnavailableError,
} from './llm.types.js';

const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta';
const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504]);

export interface GeminiProviderConfig {
  apiKey: string;
  model: string;
  /**
   * Tried in order, once each, when the main model keeps failing with a retryable error
   * (Google answers 503 "high demand" during traffic spikes).
   */
  fallbackModels?: string[];
  fetchFn?: typeof fetch;
  /** Per-attempt timeout. Kept short so a fallback still answers within ~30-40 s. */
  timeoutMs?: number;
  /** Retries of the main model on 5xx/429/timeouts before moving to the fallbacks. */
  maxRetries?: number;
  /** Base backoff between retries, doubled each time. */
  backoffMs?: number;
  temperature?: number;
  /** Gemini 3+ reasoning effort; null leaves the model default. */
  thinkingLevel?: 'minimal' | 'low' | 'medium' | 'high' | null;
}

interface GeminiPart {
  text?: string;
  thought?: boolean;
  functionCall?: { name?: string; args?: Record<string, unknown> };
  functionResponse?: { name: string; response: Record<string, unknown> };
}

interface GeminiResponseBody {
  candidates?: { content?: { parts?: GeminiPart[] } }[];
  usageMetadata?: { totalTokenCount?: number };
}

function toContents(turns: LlmTurn[]) {
  return turns.map((turn) => {
    if (turn.role === 'user') return { role: 'user', parts: [{ text: turn.text }] };
    if (turn.role === 'tool') {
      return {
        role: 'user',
        parts: turn.results.map((result) => ({
          functionResponse: { name: result.name, response: result.response },
        })),
      };
    }
    if ('functionCalls' in turn) return { role: 'model', parts: turn.raw };
    return { role: 'model', parts: [{ text: turn.text }] };
  });
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Gemini REST adapter (generateContent with function calling). */
export function createGeminiProvider({
  apiKey,
  model,
  fallbackModels = [],
  fetchFn = fetch,
  timeoutMs = 15_000,
  maxRetries = 1,
  backoffMs = 1_000,
  temperature = 0.3,
  thinkingLevel = null,
}: GeminiProviderConfig): LlmProvider {
  const urlFor = (name: string) =>
    `${GEMINI_BASE_URL}/models/${encodeURIComponent(name)}:generateContent`;

  // Main model first (with retries and backoff), then each fallback once.
  const plan: { model: string; delayMs: number }[] = [
    { model, delayMs: 0 },
    ...Array.from({ length: maxRetries }, (_, retry) => ({
      model,
      delayMs: backoffMs * 2 ** retry,
    })),
    ...fallbackModels.filter((name) => name !== model).map((name) => ({ model: name, delayMs: 0 })),
  ];

  async function attempt(modelName: string, body: string): Promise<GeminiResponseBody> {
    const response = await fetchFn(urlFor(modelName), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body,
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      const error = new LlmUnavailableError(
        `Gemini (${modelName}) responded ${response.status}: ${detail.slice(0, 300)}`,
      );
      (error as LlmUnavailableError & { retryable?: boolean }).retryable = RETRYABLE_STATUSES.has(
        response.status,
      );
      throw error;
    }

    return (await response.json()) as GeminiResponseBody;
  }

  return {
    async generate({ system, turns, tools }: LlmRequest): Promise<LlmResponse> {
      const body = JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: toContents(turns),
        tools: tools.length ? [{ functionDeclarations: tools }] : undefined,
        generationConfig: {
          temperature,
          ...(thinkingLevel ? { thinkingConfig: { thinkingLevel } } : {}),
        },
      });

      let lastError: unknown;
      for (const [index, step] of plan.entries()) {
        if (step.delayMs > 0) await sleep(step.delayMs);
        try {
          const data = await attempt(step.model, body);
          const parts = data.candidates?.[0]?.content?.parts ?? [];

          const functionCalls = parts
            .filter((part) => part.functionCall?.name)
            .map((part) => ({
              name: part.functionCall?.name ?? '',
              args: part.functionCall?.args ?? {},
            }));
          const text = parts
            .filter((part) => typeof part.text === 'string' && !part.thought)
            .map((part) => part.text)
            .join('')
            .trim();

          return {
            text: text || null,
            functionCalls,
            raw: parts,
            tokensUsed: data.usageMetadata?.totalTokenCount ?? 0,
          };
        } catch (error) {
          lastError = error;
          const retryable =
            (error as { retryable?: boolean }).retryable === true ||
            (error instanceof Error &&
              (error.name === 'TimeoutError' || error.name === 'AbortError'));
          if (!retryable || index === plan.length - 1) break;
        }
      }

      throw lastError instanceof LlmUnavailableError
        ? lastError
        : new LlmUnavailableError('Gemini request failed', { cause: lastError });
    },
  };
}
