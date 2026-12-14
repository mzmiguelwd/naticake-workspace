import type { ConversationContext } from '../conversation/conversation.context.js';
import type { ChatSessionSnapshot } from '../conversation/conversation.types.js';
import { BOT_TOOLS } from '../tools/bot.tools.js';
import type { ToolContext } from '../tools/tools.types.js';
import { createCartSteps } from './flow.cart.js';
import { createCheckoutSteps } from './flow.checkout.js';
import { createMenuSteps } from './flow.menu.js';
import { isLikelyName } from './flow.names.js';
import { routeReply, routeText } from './flow.router.js';
import { createScheduleSteps } from './flow.schedule.js';
import type { FlowEngineDeps, FlowInput, FlowRuntime, FlowSteps } from './flow.types.js';

/**
 * Guided ordering flow with WhatsApp buttons and lists: deterministic, instant and free of
 * LLM tokens. Returns false when a typed message is outside the flow (LLM fallback).
 * It reuses the bot tools, so every business rule is the same as in the LLM path.
 */
export function createFlowEngine(deps: FlowEngineDeps) {
  const now = deps.now ?? (() => new Date());

  return async function handle(
    session: ChatSessionSnapshot,
    context: ConversationContext,
    input: FlowInput,
  ): Promise<boolean> {
    const ctx: ToolContext = { session, context, now: now(), deps: deps.tools };
    const rt: FlowRuntime = {
      session,
      context,
      flow: context.flow,
      ctx,
      deps,
      // A profile name like "." or an emoji is not used to greet.
      firstName: isLikelyName(session.customerName)
        ? session.customerName.split(/\s+/)[0]
        : undefined,
      send: {
        text: (body) => deps.outbound.reply(session, body),
        buttons: (body, buttons) => deps.outbound.buttons(session, body, buttons),
        list: (body, label, sections) => deps.outbound.list(session, body, label, sections),
      },
      runTool: (name, args) => {
        const tool = BOT_TOOLS[name];
        if (!tool) throw new Error(`Unknown tool ${name}`);
        return tool.execute(tool.argsSchema.parse(args) as never, ctx);
      },
    };

    // The step groups call each other, so they share one object filled in place.
    const steps = {} as FlowSteps;
    Object.assign(
      steps,
      createMenuSteps(rt, steps),
      createCartSteps(rt, steps),
      createScheduleSteps(rt, steps),
      createCheckoutSteps(rt, steps),
    );

    if (input.order) {
      await steps.receiveCatalogOrder(input.order);
      return true;
    }
    if (input.replyId) {
      await routeReply(rt, steps, input.replyId);
      return true;
    }
    return routeText(rt, steps, input);
  };
}

export type FlowEngine = ReturnType<typeof createFlowEngine>;
