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
  fetchFn?: typeof fetch;
  /** Per-attempt timeout (RF-HT15-10: 20 s). */
  timeoutMs?: number;
  /** Retries on 5xx/429/timeouts (RF-HT15-10: 2). */
  maxRetries?: number;
  /** Base backoff between retries, doubled each time. */
  backoffMs?: number;
  temperature?: number;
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
  fetchFn = fetch,
  timeoutMs = 20_000,
  maxRetries = 2,
  backoffMs = 1_000,
  temperature = 0.3,
}: GeminiProviderConfig): LlmProvider {
  const url = `${GEMINI_BASE_URL}/models/${encodeURIComponent(model)}:generateContent`;

  async function attempt(body: string): Promise<GeminiResponseBody> {
    const response = await fetchFn(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body,
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      const error = new LlmUnavailableError(
        `Gemini responded ${response.status}: ${detail.slice(0, 300)}`,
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
        generationConfig: { temperature },
      });

      let lastError: unknown;
      for (let retry = 0; retry <= maxRetries; retry += 1) {
        try {
          const data = await attempt(body);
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
          if (!retryable || retry === maxRetries) break;
          await sleep(backoffMs * 2 ** retry);
        }
      }

      throw lastError instanceof LlmUnavailableError
        ? lastError
        : new LlmUnavailableError('Gemini request failed', { cause: lastError });
    },
  };
}
