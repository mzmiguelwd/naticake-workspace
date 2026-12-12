import { describe, expect, it, vi } from 'vitest';

import { AppError } from '../../../../shared/errors/app-error.js';
import { BOT_TIMING } from '../../bot.constants.js';
import { INBOX_MESSAGES } from '../inbox.constants.js';
import { INBOX_ERRORS } from '../inbox.errors.js';
import type { InboxMessageRow } from '../inbox.repository.js';
import { createInboxService } from '../inbox.service.js';
import type { InboxDeps } from '../inbox.types.js';

const NOW = new Date('2026-12-08T17:00:00.000Z');

const message = (overrides: Partial<InboxMessageRow> = {}): InboxMessageRow => ({
  id: 'm-1',
  role: 'USER',
  content: 'Hola, ¿tienen galletas sin azúcar?',
  mediaType: null,
  createdAt: new Date(NOW.getTime() - 60_000),
  sentBy: null,
  ...overrides,
});

function session(overrides: Record<string, unknown> = {}) {
  return {
    id: 's-1',
    customerPhone: '573001234567',
    status: 'HANDOFF' as const,
    handoffAt: new Date(NOW.getTime() - 120_000),
    lastCustomerMessageAt: new Date(NOW.getTime() - 60_000),
    expiresAt: new Date(NOW.getTime() + 60_000),
    customer: { name: 'Miguel' },
    context: { flow: { step: 'confirming' }, cart: [{ productId: 'p-1', quantity: 2 }] },
    ...overrides,
  };
}

function deps(found: ReturnType<typeof session> | null = session()) {
  return {
    listSessions: vi.fn(() => Promise.resolve([{ ...session(), messages: [message()] }])),
    countWaiting: vi.fn(() => Promise.resolve(1)),
    findConversation: vi.fn(() =>
      Promise.resolve(found ? { session: found, messages: [message()] } : null),
    ),
    take: vi.fn(() => Promise.resolve(true)),
    release: vi.fn((_id: string, _isTest: boolean, _context: unknown) => Promise.resolve(true)),
    send: vi.fn((_session: { id: string }, _text: string, _by: string | null) => Promise.resolve()),
    resetFlow: vi.fn((context: unknown) => ({ ...(context as object), flow: { step: 'idle' } })),
    findPendingTransferPhones: vi.fn((_phones: string[], _isTest: boolean) =>
      Promise.resolve(new Set<string>()),
    ),
    findMessageMedia: vi.fn((_session: string, _message: string, _isTest: boolean) =>
      Promise.resolve<string | null>('MEDIA-1'),
    ),
    downloadMedia: vi.fn((_mediaId: string) =>
      Promise.resolve({ data: Buffer.from('jpeg'), mimeType: 'image/jpeg' }),
    ),
    now: () => NOW,
  } satisfies InboxDeps;
}

const staff = { id: 'u-1', name: 'Ana María Pérez' };

async function expectCode(promise: Promise<unknown>, code: string) {
  const error: unknown = await promise.catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(AppError);
  expect((error as AppError).code).toBe(code);
}

describe('inbox service', () => {
  it('lists conversations with the waiting count and who wrote the last message', async () => {
    const d = deps();
    const result = await createInboxService(d).list(true, 'HANDOFF');

    expect(d.listSessions).toHaveBeenCalledWith(true, 'HANDOFF', NOW);
    expect(result.waiting).toBe(1);
    expect(result.data[0]).toMatchObject({
      id: 's-1',
      customerName: 'Miguel',
      canReply: true,
      lastMessage: { author: 'customer', text: 'Hola, ¿tienen galletas sin azúcar?' },
    });
  });

  it('labels staff replies by name and bot messages as bot', async () => {
    const d = deps();
    d.findConversation.mockResolvedValueOnce({
      session: session(),
      messages: [
        message({ id: 'm-2', role: 'ASSISTANT', content: 'Hola 👋', sentBy: null }),
        message({
          id: 'm-3',
          role: 'ASSISTANT',
          content: `${INBOX_MESSAGES.staffPrefix('Ana')}Sí claro`,
          sentBy: { name: 'Ana' },
        }),
      ],
    });

    const { messages } = await createInboxService(d).get('s-1', true);

    expect(messages.map((m) => [m.author, m.authorName, m.text])).toEqual([
      ['bot', null, 'Hola 👋'],
      // The prefix is for the customer; the inbox shows the name above the bubble.
      ['staff', 'Ana', 'Sí claro'],
    ]);
  });

  it('replies with the staff first name, taking the conversation from the bot first', async () => {
    const d = deps(session({ status: 'ACTIVE', handoffAt: null }));

    await createInboxService(d).reply('s-1', true, '  Sí tenemos 🍪  ', staff);

    expect(d.take).toHaveBeenCalledWith('s-1', true, NOW);
    expect(d.send).toHaveBeenCalledWith(
      expect.objectContaining({ id: 's-1' }),
      `${INBOX_MESSAGES.staffPrefix('Ana')}Sí tenemos 🍪`,
      'u-1',
    );
  });

  it('refuses to write outside the 24 h window, and to missing or closed chats', async () => {
    const stale = deps(
      session({ lastCustomerMessageAt: new Date(NOW.getTime() - BOT_TIMING.freeTextWindowMs - 1) }),
    );
    await expectCode(
      createInboxService(stale).reply('s-1', true, 'Hola', staff),
      INBOX_ERRORS.outsideWindow.code,
    );
    expect(stale.send).not.toHaveBeenCalled();

    await expectCode(createInboxService(deps(null)).get('s-1', true), INBOX_ERRORS.notFound.code);
    await expectCode(
      createInboxService(deps(session({ status: 'CLOSED' }))).get('s-1', true),
      INBOX_ERRORS.notFound.code,
    );
  });

  it('hands the chat back to the bot with a clean flow and tells the customer', async () => {
    const d = deps();

    await createInboxService(d).release('s-1', true);

    expect(d.resetFlow).toHaveBeenCalledWith(session().context);
    expect(d.release).toHaveBeenCalledWith(
      's-1',
      true,
      expect.objectContaining({ flow: { step: 'idle' } }),
    );
    expect(d.send).toHaveBeenCalledWith(
      expect.objectContaining({ id: 's-1' }),
      INBOX_MESSAGES.backToBot,
      null,
    );
  });

  it('does not take a chat someone else already took, nor release one with the bot', async () => {
    const taken = deps(session({ status: 'ACTIVE' }));
    taken.take.mockResolvedValueOnce(false);
    await expectCode(createInboxService(taken).take('s-1', true), INBOX_ERRORS.notWithBot.code);

    const withBot = deps(session({ status: 'ACTIVE' }));
    await expectCode(
      createInboxService(withBot).release('s-1', true),
      INBOX_ERRORS.notInHandoff.code,
    );
    expect(withBot.release).not.toHaveBeenCalled();
  });

  it('flags conversations whose customer has a transfer proof waiting', async () => {
    const d = deps();
    d.findPendingTransferPhones.mockResolvedValueOnce(new Set([session().customerPhone]));

    const result = await createInboxService(d).list(true, 'HANDOFF');

    expect(result.data[0]?.hasPendingTransfer).toBe(true);
  });

  it('opens photos and PDFs from WhatsApp and never serves other files', async () => {
    const d = deps();
    const service = createInboxService(d);

    await expect(service.media('s-1', 'm-1', true)).resolves.toEqual({
      data: Buffer.from('jpeg'),
      mimeType: 'image/jpeg',
    });
    expect(d.downloadMedia).toHaveBeenCalledWith('MEDIA-1');

    d.downloadMedia.mockResolvedValueOnce({ data: Buffer.from('<html>'), mimeType: 'text/html' });
    await expectCode(service.media('s-1', 'm-1', true), 'CHAT_MEDIA_NOT_FOUND');

    d.downloadMedia.mockRejectedValueOnce(new Error('expired'));
    await expectCode(service.media('s-1', 'm-1', true), 'CHAT_MEDIA_UNAVAILABLE');

    d.findMessageMedia.mockResolvedValueOnce(null);
    await expectCode(service.media('s-1', 'other', true), 'CHAT_MEDIA_NOT_FOUND');
  });
});
