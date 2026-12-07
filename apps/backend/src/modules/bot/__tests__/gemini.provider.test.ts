import { describe, expect, it, vi } from 'vitest';

import { createGeminiProvider } from '../llm/gemini.provider.js';
import { LlmUnavailableError } from '../llm/llm.types.js';

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const request = {
  system: 'Eres el asistente.',
  turns: [{ role: 'user' as const, text: 'Hola' }],
  tools: [
    {
      name: 'get_menu',
      description: 'Menú',
      parameters: { type: 'object' as const, properties: {} },
    },
  ],
};

describe('Gemini provider', () => {
  it('sends the system prompt, turns and tools, and returns the text answer', async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        candidates: [{ content: { parts: [{ text: '¡Hola! ' }, { text: '¿Qué deseas?' }] } }],
        usageMetadata: { totalTokenCount: 42 },
      }),
    );
    const provider = createGeminiProvider({ apiKey: 'key', model: 'gemini-test', fetchFn });

    const result = await provider.generate(request);

    expect(result).toMatchObject({
      text: '¡Hola! ¿Qué deseas?',
      functionCalls: [],
      tokensUsed: 42,
    });
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain('/models/gemini-test:generateContent');
    expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe('key');
    const body = JSON.parse(String(init.body));
    expect(body.systemInstruction.parts[0].text).toBe('Eres el asistente.');
    expect(body.contents).toEqual([{ role: 'user', parts: [{ text: 'Hola' }] }]);
    expect(body.tools[0].functionDeclarations[0].name).toBe('get_menu');
  });

  it('returns function calls and keeps the raw parts (thought signatures)', async () => {
    const parts = [{ functionCall: { name: 'get_menu', args: {} }, thoughtSignature: 'sig' }];
    const fetchFn = vi.fn(async () => jsonResponse({ candidates: [{ content: { parts } }] }));
    const provider = createGeminiProvider({ apiKey: 'key', model: 'm', fetchFn });

    const result = await provider.generate(request);

    expect(result.functionCalls).toEqual([{ name: 'get_menu', args: {} }]);
    expect(result.raw).toEqual(parts);
    expect(result.text).toBeNull();
  });

  it('echoes the raw model parts and sends tool results as functionResponse', async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({ candidates: [{ content: { parts: [{ text: 'ok' }] } }] }),
    );
    const provider = createGeminiProvider({ apiKey: 'key', model: 'm', fetchFn });
    const raw = [{ functionCall: { name: 'get_menu', args: {} }, thoughtSignature: 'sig' }];

    await provider.generate({
      ...request,
      turns: [
        { role: 'user', text: 'Menú' },
        { role: 'model', functionCalls: [{ name: 'get_menu', args: {} }], raw },
        { role: 'tool', results: [{ name: 'get_menu', response: { ok: true } }] },
      ],
    });

    const body = JSON.parse(
      String((fetchFn.mock.calls[0] as unknown as [string, RequestInit])[1].body),
    );
    expect(body.contents[1]).toEqual({ role: 'model', parts: raw });
    expect(body.contents[2]).toEqual({
      role: 'user',
      parts: [{ functionResponse: { name: 'get_menu', response: { ok: true } } }],
    });
  });

  it('retries on 503 and succeeds', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ error: {} }, 503))
      .mockResolvedValueOnce(
        jsonResponse({ candidates: [{ content: { parts: [{ text: 'ok' }] } }] }),
      );
    const provider = createGeminiProvider({ apiKey: 'k', model: 'm', fetchFn, backoffMs: 1 });

    await expect(provider.generate(request)).resolves.toMatchObject({ text: 'ok' });
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it('gives up after the retries with LlmUnavailableError', async () => {
    const fetchFn = vi.fn(async () => jsonResponse({ error: {} }, 429));
    const provider = createGeminiProvider({
      apiKey: 'k',
      model: 'm',
      fetchFn,
      backoffMs: 1,
      maxRetries: 2,
    });

    await expect(provider.generate(request)).rejects.toBeInstanceOf(LlmUnavailableError);
    expect(fetchFn).toHaveBeenCalledTimes(3);
  });

  it('moves to the fallback model when the main one stays overloaded', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ error: {} }, 503))
      .mockResolvedValueOnce(jsonResponse({ error: {} }, 503))
      .mockResolvedValueOnce(
        jsonResponse({ candidates: [{ content: { parts: [{ text: 'ok' }] } }] }),
      );
    const provider = createGeminiProvider({
      apiKey: 'k',
      model: 'main',
      fallbackModels: ['backup'],
      fetchFn,
      backoffMs: 1,
      maxRetries: 1,
    });

    await expect(provider.generate(request)).resolves.toMatchObject({ text: 'ok' });
    const urls = fetchFn.mock.calls.map((callArgs) => String(callArgs[0]));
    expect(urls[0]).toContain('/models/main:');
    expect(urls[1]).toContain('/models/main:');
    expect(urls[2]).toContain('/models/backup:');
  });

  it('does not retry client errors such as 400', async () => {
    const fetchFn = vi.fn(async () => jsonResponse({ error: { message: 'bad' } }, 400));
    const provider = createGeminiProvider({ apiKey: 'k', model: 'm', fetchFn, backoffMs: 1 });

    await expect(provider.generate(request)).rejects.toBeInstanceOf(LlmUnavailableError);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
});
