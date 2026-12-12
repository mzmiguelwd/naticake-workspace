import { formatLocalDateTime } from '../bot.format.js';
import { priceCart } from '../tools/cart.js';
import { FLOW_IDS, idleFlow } from './flow.constants.js';
import { FLOW_MESSAGES } from './flow.messages.js';
import type { FlowRuntime, FlowSteps } from './flow.types.js';

type CheckoutSteps = Pick<FlowSteps, 'showSummary' | 'confirmOrder' | 'cancelOrder'>;

/** Order summary, confirmation (creates the order and the payment link) and cancellation. */
export function createCheckoutSteps(rt: FlowRuntime, steps: FlowSteps): CheckoutSteps {
  const { context, deps, send } = rt;

  return {
    async showSummary() {
      const priced = priceCart(context.cart, await deps.tools.getMenu());
      const delivery = context.delivery;
      if (!delivery || priced.lines.length === 0) {
        await steps.showCart();
        return;
      }
      context.flow = { ...context.flow, step: 'confirming' };
      const lines = [
        FLOW_MESSAGES.summaryTitle,
        priced.formattedSummary,
        // Right under the subtotal, which is what it qualifies.
        delivery.method === 'DELIVERY'
          ? FLOW_MESSAGES.deliveryNotIncluded(await deps.getDeliveryPolicy())
          : null,
        '',
        delivery.method === 'DELIVERY'
          ? FLOW_MESSAGES.summaryDelivery(delivery.address ?? '')
          : FLOW_MESSAGES.summaryPickup,
        FLOW_MESSAGES.summaryDate(formatLocalDateTime(new Date(delivery.scheduledFor))),
        '',
        FLOW_MESSAGES.confirmQuestion,
      ].filter((line) => line !== null);
      await send.buttons(lines.join('\n'), [
        { id: FLOW_IDS.confirmYes, title: FLOW_MESSAGES.confirmButtons.yes },
        { id: FLOW_IDS.confirmEdit, title: FLOW_MESSAGES.confirmButtons.edit },
        { id: FLOW_IDS.confirmCancel, title: FLOW_MESSAGES.confirmButtons.cancel },
      ]);
    },

    async confirmOrder() {
      // create_order clears the delivery choice, so read it first.
      const isDelivery = context.delivery?.method === 'DELIVERY';
      const result = await rt.runTool('create_order', { customerConfirmed: true });
      if (!result.ok) {
        if (result.earliestAvailable !== undefined) {
          await steps.showDays(String(result.error));
          return;
        }
        await send.text(String(result.error));
        await steps.showCart();
        return;
      }

      context.flow = idleFlow();
      const deliveryNote = isDelivery
        ? FLOW_MESSAGES.deliveryNotIncluded(await deps.getDeliveryPolicy())
        : '';
      const payment = result.paymentUrl
        ? FLOW_MESSAGES.paymentLink(String(result.paymentUrl), String(result.paymentExpiresAt))
        : result.transferInstructions
          ? FLOW_MESSAGES.transferPayment(
              String(result.transferInstructions),
              String(result.proofDueAt),
            )
          : FLOW_MESSAGES.paymentLater;
      await send.text(
        result.alreadyCreated
          ? FLOW_MESSAGES.orderAlreadyCreated(String(result.orderNumber))
          : FLOW_MESSAGES.orderCreated(
              String(result.orderNumber),
              String(result.total),
              payment,
              deliveryNote,
            ),
      );
    },

    async cancelOrder() {
      context.cart = [];
      context.delivery = null;
      await steps.mainMenu(false, FLOW_MESSAGES.orderCancelled);
    },
  };
}
