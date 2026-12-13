import { randomUUID } from 'node:crypto';

import type { Logger } from 'pino';
import { ZodError } from 'zod';

import { requestContextStore } from '../../../shared/context/index.js';
import { AppError } from '../../../shared/errors/app-error.js';
import type { BusinessSchedule } from '../../../shared/time/business-calendar.js';
import { BOT_LIMITS, BOT_MESSAGES } from '../bot.constants.js';
import { formatLocalDateTime } from '../bot.format.js';
import { type ConversationContext, parseContext } from '../conversation/conversation.context.js';
import type { BotOutbound } from '../conversation/conversation.outbound.js';
import type { BotRepository } from '../conversation/conversation.repository.js';
import type {
  ChatHistoryMessage,
  ChatSessionSnapshot,
  SessionProcessor,
} from '../conversation/conversation.types.js';
import { BOT_TOOLS, HANDOFF_TOOL_NAME } from '../tools/bot.tools.js';
import { priceCart } from '../tools/cart.js';
import { TOOL_ERRORS } from '../tools/tools.messages.js';
import type { ToolContext, ToolDependencies, ToolResult } from '../tools/tools.types.js';
import { buildSystemPrompt } from './llm.prompt.js';
import type { LlmFunctionCall, LlmProvider, LlmTurn } from './llm.types.js';

/** RF-HT15-9: at most 5 tool executions per customer turn. */
const MAX_TOOL_CALLS = 5;
/** Model rounds per turn (tool rounds + the final answer). */
const MAX_ROUNDS = 6;

export interface LlmProcessorDependencies {
  repository: Pick<
    BotRepository,
    'findSession' | 'findRecentMessages' | 'updateContext' | 'recordOutbound'
  >;
  outbound: BotOutbound;
  provider: LlmProvider;
  tools: ToolDependencies;
  getSettings(): Promise<{ deliveryPolicyText: string }>;
  getSchedule(): Promise<BusinessSchedule>;
  logger: Logger;
  now?: () => Date;
  /**
   * Called instead of the default fallback when the LLM fails (the guided flow re-offers its
   * buttons, so the customer is never stuck and no human is needed).
   */
  onFailure?: (session: ChatSessionSnapshot) => Promise<void>;
  /** Called after a successful answer (e.g. to offer the main menu buttons). */
  afterReply?: (session: ChatSessionSnapshot) => Promise<void>;
}

/** Converts stored messages into alternating user/model turns, oldest first. */
export function historyToTurns(history: ChatHistoryMessage[]): LlmTurn[] {
  const turns: { role: 'user' | 'model'; text: string }[] = [];

  for (const message of history) {
    // TOOL output is internal, and SYSTEM messages (fallbacks, payment notices) are not the
    // model's own words: replaying them makes it "keep promises" it never made.
    if (message.role === 'TOOL' || message.role === 'SYSTEM') continue;
    const role = message.role === 'USER' ? 'user' : 'model';
    const last = turns.at(-1);

    if (last?.role === role) last.text = `${last.text}\n${message.content}`;
    else turns.push({ role, text: message.content });
  }

  // The conversation sent to the model must start with the customer.
  while (turns[0]?.role === 'model') turns.shift();
  return turns;
}

function describeToolError(error: unknown): string {
  if (error instanceof ZodError) {
    return `Argumentos inválidos: ${error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ')}`;
  }
  // Business rule violations (e.g. order validation) are safe, user-facing Spanish messages.
  if (error instanceof AppError && error.status < 500) return error.message;
  return TOOL_ERRORS.internalError;
}

/** The LLM-backed session processor (HT-15). */
export function createLlmProcessor(deps: LlmProcessorDependencies): SessionProcessor {
  const now = deps.now ?? (() => new Date());

  async function runTool(call: LlmFunctionCall, ctx: ToolContext): Promise<ToolResult> {
    const tool = BOT_TOOLS[call.name];
    if (!tool) return { ok: false, error: `Herramienta desconocida: ${call.name}` };

    const parsed = tool.argsSchema.safeParse(call.args);
    if (!parsed.success) {
      // Returned to the model as tool output so it can correct itself (RF-HT15-8).
      return { ok: false, error: describeToolError(parsed.error) };
    }

    try {
      return await tool.execute(parsed.data as never, ctx);
    } catch (error) {
      if (!(error instanceof AppError && error.status < 500)) {
        deps.logger.error(
          { err: error, tool: call.name, sessionId: ctx.session.id },
          'Bot tool failed',
        );
      }
      return { ok: false, error: describeToolError(error) };
    }
  }

  async function processTurn(session: ChatSessionSnapshot): Promise<void> {
    const sessionId = session.id;
    const history = await deps.repository.findRecentMessages(sessionId, BOT_LIMITS.historyMessages);
    const turns = historyToTurns(history);
    if (turns.at(-1)?.role !== 'user') return; // Nothing new to answer.

    const context: ConversationContext = parseContext(session.context);
    const ctx: ToolContext = { session, context, now: now(), deps: deps.tools };
    const saveContext = () => deps.repository.updateContext(sessionId, context);

    try {
      const [settings, schedule, menu] = await Promise.all([
        deps.getSettings(),
        deps.getSchedule(),
        deps.tools.getMenu(),
      ]);
      const priced = priceCart(context.cart, menu);
      const system = buildSystemPrompt({
        now: ctx.now,
        schedule,
        deliveryPolicyText: settings.deliveryPolicyText,
        customerName: session.customerName,
        cartSummary: priced.lines.length ? priced.formattedSummary : null,
        deliverySummary: context.delivery
          ? `${context.delivery.method === 'DELIVERY' ? `domicilio a ${context.delivery.address}` : 'recoge en el local'}, ${formatLocalDateTime(new Date(context.delivery.scheduledFor))}`
          : null,
        lastOrderNumber: context.pendingOrderNumber,
      });
      const declarations = Object.values(BOT_TOOLS).map((tool) => tool.declaration);

      let toolCalls = 0;
      let tokensUsed = 0;
      let answer: string | null = null;

      for (let round = 0; round < MAX_ROUNDS && answer === null; round += 1) {
        const startedAt = Date.now();
        const response = await deps.provider.generate({ system, turns, tools: declarations });
        tokensUsed += response.tokensUsed;
        deps.logger.debug(
          {
            sessionId,
            round,
            durationMs: Date.now() - startedAt,
            tokens: response.tokensUsed,
            toolCalls: response.functionCalls.map((call) => call.name),
          },
          'LLM round completed',
        );

        if (response.functionCalls.length === 0) {
          answer = response.text;
          break;
        }

        turns.push({ role: 'model', functionCalls: response.functionCalls, raw: response.raw });
        const results: { name: string; response: Record<string, unknown> }[] = [];
        let handedOff = false;

        for (const call of response.functionCalls) {
          const result =
            toolCalls < MAX_TOOL_CALLS
              ? await runTool(call, ctx)
              : { ok: false, error: TOOL_ERRORS.toolLimitReached };
          toolCalls += 1;
          handedOff ||= call.name === HANDOFF_TOOL_NAME && result.ok;

          results.push({ name: call.name, response: result });
          await deps.repository.recordOutbound({
            sessionId,
            role: 'TOOL',
            toolName: call.name,
            content: JSON.stringify({ args: call.args, result }),
          });
        }

        await saveContext();
        turns.push({ role: 'tool', results });

        if (handedOff) {
          await deps.outbound.reply(session, BOT_MESSAGES.handoff, { tokensUsed });
          return;
        }
      }

      await deps.outbound.reply(session, answer ?? BOT_MESSAGES.didNotUnderstand, { tokensUsed });
      await deps.afterReply?.(session);
    } catch (error) {
      // RF-HT15-11: never leave the customer without an answer.
      deps.logger.error({ err: error, sessionId }, 'Bot LLM processing failed');
      if (deps.onFailure) {
        await saveContext().catch(() => undefined);
        await deps.onFailure(session);
        return;
      }
      context.needsHuman = true;
      await saveContext().catch(() => undefined);
      await deps.outbound.reply(session, BOT_MESSAGES.llmFailure, { role: 'SYSTEM' });
    }
  }

  return async (sessionId) => {
    const session = await deps.repository.findSession(sessionId);
    // A human took over (or the session closed) while the customer was typing.
    if (session?.status !== 'ACTIVE') return;

    // Tools and the services they call read the request context (data scope, logs).
    await requestContextStore.run(
      {
        userId: null,
        systemRole: null,
        isTest: session.isTest,
        requestId: `bot-${randomUUID()}`,
        actor: 'system',
      },
      () => processTurn(session),
    );
  };
}
