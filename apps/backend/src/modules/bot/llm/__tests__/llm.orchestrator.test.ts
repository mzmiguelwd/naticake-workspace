import { describe, expect, it, vi } from 'vitest';

import { createLogger } from '../../../../shared/logger/create-logger.js';
import { BOT_MESSAGES } from '../../bot.constants.js';
import type { BotOutbound } from '../../conversation/conversation.outbound.js';
import type {
  ChatHistoryMessage,
  ChatSessionSnapshot,
} from '../../conversation/conversation.types.js';
import type { ToolDependencies } from '../../tools/tools.types.js';
import { createLlmProcessor, historyToTurns } from '../llm.orchestrator.js';
import type { LlmProvider, LlmResponse } from '../llm.types.js';
import { LlmUnavailableError } from '../llm.types.js';

const logger = createLogger({ level: 'silent' });
const NOW = new Date('2026-12-07T18:00:00Z');
const COOKIE = '11111111-1111-4111-8111-111111111111';

const session: ChatSessionSnapshot = {
  id: 'session-1',
  customerPhone: '573001234567',
  customerName: 'Laura',
  isTest: true,
  status: 'ACTIVE',
  context: {},
  lastCustomerMessageAt: NOW,
  expiresAt: NOW,
};

const message = (role: ChatHistoryMessage['role'], content: string): ChatHistoryMessage => ({
  role,
  content,
  toolName: null,
  mediaType: null,
  mediaId: null,
  createdAt: NOW,
});

const answer = (text: string, tokensUsed = 10): LlmResponse => ({
  text,
  functionCalls: [],
  raw: [],
  tokensUsed,
});
const call = (name: string, args: Record<string, unknown> = {}): LlmResponse => ({
  text: null,
  functionCalls: [{ name, args }],
  raw: [{ functionCall: { name, args } }],
  tokensUsed: 5,
});

function setup(
  responses: (LlmResponse | Error)[],
  overrides: { session?: Partial<ChatSessionSnapshot>; history?: ChatHistoryMessage[] } = {},
) {
  const repository = {
    findSession: vi.fn(async () => ({ ...session, ...overrides.session })),
    findRecentMessages: vi.fn(
      async () => overrides.history ?? [message('USER', 'Hola, ¿qué galletas tienen?')],
    ),
    updateContext: vi.fn(async () => undefined),
    recordOutbound: vi.fn(async () => undefined),
  };
  const outbound = { reply: vi.fn(async () => undefined) } as unknown as BotOutbound;
  const generate = vi.fn<LlmProvider['generate']>();
  for (const response of responses) {
    if (response instanceof Error) generate.mockRejectedValueOnce(response);
    else generate.mockResolvedValueOnce(response);
  }
  const tools: ToolDependencies = {
    getMenu: vi.fn(async () => [
      {
        id: COOKIE,
        name: 'Galleta red velvet',
        description: null,
        price: 8000,
        prepTimeMinutes: 40,
        category: 'Galletas',
      },
    ]),
    getSchedule: vi.fn(async () => ({ weekly: [], exceptions: [] })),
    createOrder: vi.fn(),
    afterOrderCreated: vi.fn(),
    findCustomerOrder: vi.fn(async () => null),
    requestHuman: vi.fn(async () => undefined),
  };

  const processSession = createLlmProcessor({
    repository,
    outbound,
    provider: { generate },
    tools,
    getSettings: async () => ({ deliveryPolicyText: 'El domicilio lo pagas al recibir.' }),
    getSchedule: async () => ({ weekly: [], exceptions: [] }),
    logger,
    now: () => NOW,
  });

  return { processSession, repository, outbound, generate, tools };
}

describe('historyToTurns', () => {
  it('merges consecutive messages, skips tool and system output and starts with the customer', () => {
    const turns = historyToTurns([
      message('ASSISTANT', 'Mensaje viejo del bot'),
      message('USER', 'Hola'),
      message('USER', 'Quiero galletas'),
      message('TOOL', '{"result":1}'),
      message('SYSTEM', 'Estamos teniendo inconvenientes. Un asesor te atenderá pronto.'),
      message('ASSISTANT', 'Claro'),
      message('USER', '2 por favor'),
    ]);

    expect(turns).toEqual([
      { role: 'user', text: 'Hola\nQuiero galletas' },
      { role: 'model', text: 'Claro' },
      { role: 'user', text: '2 por favor' },
    ]);
  });
});

describe('LLM processor', () => {
  it('answers a simple message with the model text', async () => {
    const { processSession, outbound, generate } = setup([answer('¡Hola Laura! 🍪')]);

    await processSession('session-1');

    expect(generate).toHaveBeenCalledTimes(1);
    const request = generate.mock.calls[0]?.[0];
    expect(request?.system).toContain('NatiCake');
    expect(request?.tools.map((tool) => tool.name)).toContain('create_order');
    expect(outbound.reply).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'session-1' }),
      '¡Hola Laura! 🍪',
      { tokensUsed: 10 },
    );
  });

  it('executes a tool, records it, feeds the result back and then replies', async () => {
    const { processSession, outbound, generate, repository } = setup([
      call('update_cart', { action: 'add', productId: COOKIE, quantity: 2 }),
      answer('Listo, agregué 2 galletas.'),
    ]);

    await processSession('session-1');

    expect(repository.recordOutbound).toHaveBeenCalledWith(
      expect.objectContaining({ role: 'TOOL', toolName: 'update_cart' }),
    );
    expect(repository.updateContext).toHaveBeenCalledWith(
      'session-1',
      expect.objectContaining({ cart: [{ productId: COOKIE, quantity: 2 }] }),
    );
    const secondRequest = generate.mock.calls[1]?.[0];
    expect(secondRequest?.turns.at(-1)).toMatchObject({
      role: 'tool',
      results: [{ name: 'update_cart', response: { ok: true } }],
    });
    expect(outbound.reply).toHaveBeenCalledWith(expect.anything(), 'Listo, agregué 2 galletas.', {
      tokensUsed: 15,
    });
  });

  it('returns invalid arguments and unknown tools to the model without side effects', async () => {
    const { processSession, generate, repository } = setup([
      call('update_cart', { action: 'explode' }),
      call('delete_database'),
      answer('Perdón, ¿qué producto deseas?'),
    ]);

    await processSession('session-1');

    expect(generate.mock.calls[1]?.[0].turns.at(-1)).toMatchObject({
      role: 'tool',
      results: [{ response: { ok: false } }],
    });
    expect(generate.mock.calls[2]?.[0].turns.at(-1)).toMatchObject({
      role: 'tool',
      results: [
        {
          name: 'delete_database',
          response: { ok: false, error: 'Herramienta desconocida: delete_database' },
        },
      ],
    });
    expect(repository.updateContext).toHaveBeenLastCalledWith(
      'session-1',
      expect.objectContaining({ cart: [] }),
    );
  });

  it('sends the handoff message and stops when the customer asks for a human', async () => {
    const { processSession, outbound, tools, generate } = setup([
      call('request_human', { reason: 'reclamo' }),
    ]);

    await processSession('session-1');

    expect(tools.requestHuman).toHaveBeenCalledWith('session-1');
    expect(generate).toHaveBeenCalledTimes(1);
    expect(outbound.reply).toHaveBeenCalledWith(
      expect.anything(),
      BOT_MESSAGES.handoff,
      expect.anything(),
    );
  });

  it('sends the fallback and flags needsHuman when the LLM fails', async () => {
    const { processSession, outbound, repository } = setup([new LlmUnavailableError('timeout')]);

    await processSession('session-1');

    expect(outbound.reply).toHaveBeenCalledWith(expect.anything(), BOT_MESSAGES.llmFailure, {
      role: 'SYSTEM',
    });
    expect(repository.updateContext).toHaveBeenCalledWith(
      'session-1',
      expect.objectContaining({ needsHuman: true }),
    );
  });

  it('does nothing when a human already took over', async () => {
    const { processSession, generate, outbound } = setup([answer('x')], {
      session: { status: 'HANDOFF' },
    });

    await processSession('session-1');

    expect(generate).not.toHaveBeenCalled();
    expect(outbound.reply).not.toHaveBeenCalled();
  });

  it('does nothing when the last message is not from the customer', async () => {
    const { processSession, generate } = setup([answer('x')], {
      history: [message('USER', 'Hola'), message('ASSISTANT', 'Hola, ¿en qué te ayudo?')],
    });

    await processSession('session-1');

    expect(generate).not.toHaveBeenCalled();
  });

  it('caps tool executions per turn', async () => {
    const loop = Array.from({ length: 6 }, () => call('get_menu'));
    const { processSession, tools, outbound } = setup(loop);

    await processSession('session-1');

    // 5 executions allowed; get_menu is also read once to build the prompt.
    expect(vi.mocked(tools.getMenu).mock.calls.length).toBeLessThanOrEqual(6);
    expect(outbound.reply).toHaveBeenCalledWith(
      expect.anything(),
      BOT_MESSAGES.didNotUnderstand,
      expect.anything(),
    );
  });
});
