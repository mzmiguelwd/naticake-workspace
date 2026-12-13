import { describe, expect, it, vi } from 'vitest';

import { createLogger } from '../../../../shared/logger/create-logger.js';
import type { InboundMessage } from '../../../whatsapp/index.js';
import { BOT_MESSAGES } from '../../bot.constants.js';
import { createInboundHandler } from '../conversation.inbound.js';
import type { BotOutbound } from '../conversation.outbound.js';
import { PhoneQueue } from '../conversation.queue.js';
import type { InboundRecordResult } from '../conversation.types.js';

const logger = createLogger({ level: 'silent' });

const message = (overrides: Partial<InboundMessage> = {}): InboundMessage => ({
  waMessageId: 'wamid.1',
  from: '573001234567',
  profileName: 'Laura',
  receivedAt: new Date('2026-12-07T15:00:00Z'),
  type: 'text',
  text: 'Hola',
  replyId: null,
  order: null,
  media: null,
  isSupported: true,
  phoneNumberId: 'PHONE_ID',
  ...overrides,
});

const recorded = (overrides: Partial<Extract<InboundRecordResult, { status: 'recorded' }>> = {}) =>
  ({
    status: 'recorded',
    sessionId: 'session-1',
    isTest: false,
    sessionStatus: 'ACTIVE',
    isNewSession: true,
    ...overrides,
  }) as const;

function setup(result: InboundRecordResult = recorded(), botEnabled = true) {
  const repository = { recordInbound: vi.fn(async () => result) };
  const outbound = { reply: vi.fn(async () => undefined) } as unknown as BotOutbound;
  const debouncer = { schedule: vi.fn() };
  const handle = createInboundHandler({
    repository,
    outbound,
    queue: new PhoneQueue(),
    debouncer,
    isBotEnabled: async () => botEnabled,
    logger,
  });

  return { handle, repository, outbound, debouncer };
}

describe('inbound handler', () => {
  it('records a text message and schedules the bot', async () => {
    const { handle, repository, debouncer } = setup();

    await handle([message()]);

    expect(repository.recordInbound).toHaveBeenCalledWith(
      expect.objectContaining({ phone: '573001234567', content: 'Hola', waMessageId: 'wamid.1' }),
    );
    expect(debouncer.schedule).toHaveBeenCalledWith('session-1');
  });

  it('ignores duplicates without scheduling a reply', async () => {
    const { handle, debouncer, outbound } = setup({ status: 'duplicate' });

    await handle([message()]);

    expect(debouncer.schedule).not.toHaveBeenCalled();
    expect(outbound.reply).not.toHaveBeenCalled();
  });

  it('answers the fallback for unsupported types instead of calling the bot', async () => {
    const { handle, debouncer, outbound, repository } = setup();

    await handle([message({ type: 'audio', text: null, isSupported: false })]);

    expect(repository.recordInbound).toHaveBeenCalledWith(
      expect.objectContaining({ content: '[mensaje no soportado: audio]' }),
    );
    expect(outbound.reply).toHaveBeenCalledWith(
      { id: 'session-1', customerPhone: '573001234567' },
      BOT_MESSAGES.unsupportedType,
    );
    expect(debouncer.schedule).not.toHaveBeenCalled();
  });

  it('stores media with a placeholder when there is no caption', async () => {
    const { handle, repository } = setup();

    await handle([
      message({
        type: 'image',
        text: null,
        media: { kind: 'image', id: 'M1', mimeType: 'image/png' },
      }),
    ]);

    expect(repository.recordInbound).toHaveBeenCalledWith(
      expect.objectContaining({ content: '[imagen]', mediaType: 'image', mediaId: 'M1' }),
    );
  });

  it('stores a catalog cart and hands it to the guided flow', async () => {
    const repository = { recordInbound: vi.fn(async () => recorded()) };
    const guided = vi.fn(async () => true);
    const debouncer = { schedule: vi.fn() };
    const handle = createInboundHandler({
      repository,
      outbound: { reply: vi.fn() } as unknown as BotOutbound,
      queue: new PhoneQueue(),
      debouncer,
      guided,
      isBotEnabled: async () => true,
      logger,
    });
    const order = { catalogId: '123', items: [{ productRetailerId: 'p1', quantity: 3 }] };

    await handle([message({ type: 'order', text: null, order })]);

    expect(repository.recordInbound).toHaveBeenCalledWith(
      expect.objectContaining({ content: '[Carrito del catálogo: 3 × p1]' }),
    );
    expect(guided).toHaveBeenCalledWith('session-1', expect.objectContaining({ order }));
    expect(debouncer.schedule).not.toHaveBeenCalled();
  });

  it('stays silent when a human took over the conversation', async () => {
    const { handle, debouncer, outbound } = setup(recorded({ sessionStatus: 'HANDOFF' }));

    await handle([message()]);

    expect(debouncer.schedule).not.toHaveBeenCalled();
    expect(outbound.reply).not.toHaveBeenCalled();
  });

  it('stays silent when the Admin paused the bot', async () => {
    const { handle, debouncer } = setup(recorded(), false);

    await handle([message()]);

    expect(debouncer.schedule).not.toHaveBeenCalled();
  });

  it('hands files to the proof handler, even when nobody may answer', async () => {
    for (const [result, botEnabled, canReply] of [
      [recorded(), true, true],
      [recorded({ sessionStatus: 'HANDOFF' }), true, false],
      [recorded(), false, false],
    ] as const) {
      const repository = { recordInbound: vi.fn(async () => result) };
      const onFile = vi.fn(async () => undefined);
      const debouncer = { schedule: vi.fn() };
      const handle = createInboundHandler({
        repository,
        outbound: { reply: vi.fn() } as unknown as BotOutbound,
        queue: new PhoneQueue(),
        debouncer,
        onFile,
        isBotEnabled: async () => botEnabled,
        logger,
      });
      const media = { kind: 'image' as const, id: 'M1', mimeType: 'image/jpeg' };

      await handle([message({ type: 'image', text: null, media })]);

      expect(onFile).toHaveBeenCalledWith({
        sessionId: 'session-1',
        phone: '573001234567',
        isTest: false,
        media,
        canReply,
      });
      expect(debouncer.schedule).not.toHaveBeenCalled();
    }
  });

  it('skips messages with an invalid phone', async () => {
    const { handle, repository } = setup();

    await handle([message({ from: 'not-a-phone' })]);

    expect(repository.recordInbound).not.toHaveBeenCalled();
  });

  it('keeps processing other messages when one fails', async () => {
    const { handle, repository, debouncer } = setup();
    repository.recordInbound
      .mockRejectedValueOnce(new Error('db error'))
      .mockResolvedValueOnce(recorded({ sessionId: 'session-2' }));

    await handle([
      message({ waMessageId: 'wamid.1' }),
      message({ waMessageId: 'wamid.2', from: '573009999999' }),
    ]);

    expect(debouncer.schedule).toHaveBeenCalledWith('session-2');
  });
});
