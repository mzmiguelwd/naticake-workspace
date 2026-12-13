/**
 * Provider-agnostic LLM contract (RF-HT15-4). The orchestrator only speaks these types;
 * Gemini (or OpenAI) adapters translate them to their own wire format.
 */

/** JSON-schema subset accepted by function-calling APIs. */
export interface ToolParameterSchema {
  type: 'object' | 'string' | 'integer' | 'number' | 'boolean' | 'array';
  description?: string;
  enum?: string[];
  properties?: Record<string, ToolParameterSchema>;
  required?: string[];
  items?: ToolParameterSchema;
}

export interface LlmToolDeclaration {
  name: string;
  description: string;
  parameters: ToolParameterSchema;
}

export interface LlmFunctionCall {
  name: string;
  args: Record<string, unknown>;
}

/**
 * One turn of the conversation. `raw` keeps the provider's original parts of a model turn
 * (Gemini requires its thought signatures to be sent back unchanged inside the same turn).
 */
export type LlmTurn =
  | { role: 'user' | 'model'; text: string }
  | { role: 'model'; functionCalls: LlmFunctionCall[]; raw: unknown[] }
  | { role: 'tool'; results: { name: string; response: Record<string, unknown> }[] };

export interface LlmRequest {
  system: string;
  turns: LlmTurn[];
  tools: LlmToolDeclaration[];
}

export interface LlmResponse {
  /** Final text for the customer, when the model answered instead of calling tools. */
  text: string | null;
  functionCalls: LlmFunctionCall[];
  /** Provider parts of this model turn, to echo back with the tool results. */
  raw: unknown[];
  tokensUsed: number;
}

export interface LlmProvider {
  generate(request: LlmRequest): Promise<LlmResponse>;
}

/** Thrown when the provider fails permanently (after retries) or times out. */
export class LlmUnavailableError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'LlmUnavailableError';
  }
}
