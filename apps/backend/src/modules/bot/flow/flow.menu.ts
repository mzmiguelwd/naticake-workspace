import { BOT_MESSAGES } from '../bot.constants.js';
import { FLOW_IDS, idleFlow } from './flow.constants.js';
import { FLOW_MESSAGES, withPrefix } from './flow.messages.js';
import type { FlowRuntime, FlowSteps } from './flow.types.js';

type MenuSteps = Pick<FlowSteps, 'mainMenu' | 'orderStatus' | 'handOff' | 'reprompt'>;

/** Main menu, order status, handoff and the reprompt of the current step. */
export function createMenuSteps(rt: FlowRuntime, steps: FlowSteps): MenuSteps {
  const { context, send } = rt;

  return {
    async mainMenu(greeting, prefix) {
      context.flow = idleFlow();
      const privacyUrl = rt.deps.privacyPolicyUrl;
      const hello = greeting
        ? `${FLOW_MESSAGES.greeting(rt.firstName)}${privacyUrl ? FLOW_MESSAGES.privacyNotice(privacyUrl) : ''}`
        : '';
      await send.buttons(withPrefix(prefix, `${hello}${FLOW_MESSAGES.mainMenuQuestion}`), [
        { id: FLOW_IDS.order, title: FLOW_MESSAGES.menuButtons.order },
        { id: FLOW_IDS.status, title: FLOW_MESSAGES.menuButtons.status },
        { id: FLOW_IDS.human, title: FLOW_MESSAGES.menuButtons.human },
      ]);
    },

    async orderStatus() {
      const result = await rt.runTool('get_order_status', {});
      await steps.mainMenu(
        false,
        result.ok
          ? FLOW_MESSAGES.orderStatus({
              orderNumber: String(result.orderNumber),
              status: String(result.status),
              payment: String(result.payment),
              deliveryMethod: String(result.deliveryMethod),
              scheduledFor: String(result.scheduledFor),
            })
          : FLOW_MESSAGES.noActiveOrders,
      );
    },

    async handOff() {
      await rt.runTool('request_human', { reason: FLOW_MESSAGES.handoffReason });
      context.flow = idleFlow();
      await send.text(BOT_MESSAGES.handoff);
    },

    /** Repeats the prompt of the current step after an unexpected message. */
    async reprompt() {
      const prefix = FLOW_MESSAGES.reprompt;
      switch (context.flow.step) {
        case 'choosing_quantity':
          if (context.flow.productId) return steps.askQuantity(context.flow.productId);
          return steps.showProducts();
        case 'choosing_product':
          return steps.showProducts();
        case 'cart_review':
          return steps.showCart(prefix);
        case 'choosing_method':
          return steps.askMethod();
        case 'awaiting_address':
          return steps.askAddress();
        case 'choosing_day':
          return steps.showDays(prefix);
        case 'choosing_time':
          return context.flow.day ? steps.showTimes(context.flow.day) : steps.showDays(prefix);
        case 'awaiting_name':
          return steps.askName();
        case 'confirming':
          return steps.showSummary();
        case 'idle':
          return steps.mainMenu(false, prefix);
      }
    },
  };
}
