import { timeToMinute } from '../../../shared/time/business-calendar.js';
import { MINUTES_PER_DAY } from '../../../shared/time/time.constants.js';
import { MAX_QUANTITY_PER_PRODUCT, MIN_DELIVERY_ADDRESS_LENGTH } from '../../orders/index.js';
import { CANCEL_KEYWORDS, MENU_KEYWORDS } from './flow.constants.js';
import { FLOW_MESSAGES } from './flow.messages.js';
import { looksLikeNameAnswer } from './flow.names.js';
import type { FlowInput, FlowRuntime, FlowSteps } from './flow.types.js';

/** A tap on a button or list row (`kind:value`). Always handled. */
export async function routeReply(rt: FlowRuntime, steps: FlowSteps, replyId: string) {
  const { context, deps, send } = rt;
  const [rawKind, value = ''] = replyId.split(/:(.*)/s);

  switch (rawKind ?? '') {
    case 'reprompt':
      await steps.reprompt();
      return;
    case 'menu':
      if (value === 'show') await steps.mainMenu(false);
      else if (value === 'order')
        await (context.cart.length ? steps.showCart() : steps.showProducts());
      else if (value === 'status') await steps.orderStatus();
      else if (value === 'human') await steps.handOff();
      else await steps.mainMenu(false);
      return;
    case 'cat':
      await steps.showProducts(value);
      return;
    case 'prod':
      await steps.askQuantity(value);
      return;
    case 'qty':
      await steps.addToCart(Number(value));
      return;
    case 'cart':
      if (value === 'more') {
        if (deps.catalogId) await send.text(FLOW_MESSAGES.catalogEditHint);
        await steps.showProducts();
      } else if (value === 'continue') await steps.askMethod();
      else {
        context.cart = [];
        await steps.mainMenu(false, FLOW_MESSAGES.cartCleared);
      }
      return;
    case 'method':
      if (value === 'DELIVERY') await steps.askAddress();
      else {
        context.flow = { ...context.flow, method: 'PICKUP', address: null };
        await steps.showDays();
      }
      return;
    case 'day':
      await steps.showTimes(value);
      return;
    case 'time':
      if (!/^\d{2}:\d{2}$/.test(value) || timeToMinute(value) >= MINUTES_PER_DAY) {
        await steps.reprompt();
      } else await steps.chooseTime(value);
      return;
    case 'name':
      // The only name button: use the WhatsApp profile name.
      if (rt.session.customerName) await steps.saveName(rt.session.customerName);
      else await steps.askName();
      return;
    case 'confirm':
      if (value === 'yes') await steps.confirmOrder();
      else if (value === 'edit') await steps.showCart(FLOW_MESSAGES.editOrder);
      else await steps.cancelOrder();
      return;
    default:
      deps.logger.warn({ replyId }, 'Unknown flow reply id');
      await steps.reprompt();
  }
}

/** Typed text. False when it is outside the flow, so the LLM can answer it. */
export async function routeText(
  rt: FlowRuntime,
  steps: FlowSteps,
  input: Pick<FlowInput, 'text' | 'isNewSession'>,
): Promise<boolean> {
  const { context } = rt;
  const text = input.text?.trim() ?? '';

  if (CANCEL_KEYWORDS.test(text) && context.flow.step !== 'idle') {
    await steps.cancelOrder();
    return true;
  }
  if (MENU_KEYWORDS.test(text) || (input.isNewSession && context.flow.step === 'idle')) {
    await steps.mainMenu(true);
    return true;
  }
  if (context.flow.step === 'choosing_quantity') {
    const quantity = Number.parseInt(text, 10);
    if (
      Number.isInteger(quantity) &&
      quantity >= 1 &&
      quantity <= MAX_QUANTITY_PER_PRODUCT &&
      /^\s*\d+\s*$/.test(text)
    ) {
      await steps.addToCart(quantity);
      return true;
    }
  }
  if (context.flow.step === 'awaiting_name' && looksLikeNameAnswer(text)) {
    await steps.saveName(text);
    return true;
  }
  if (context.flow.step === 'awaiting_address') {
    if (text.length >= MIN_DELIVERY_ADDRESS_LENGTH) {
      context.flow = { ...context.flow, method: 'DELIVERY', address: text };
      await steps.showDays(FLOW_MESSAGES.addressSaved(text));
    } else {
      await steps.askAddress(FLOW_MESSAGES.addressIncomplete);
    }
    return true;
  }

  // Free text outside the flow: let the LLM answer (or reprompt if there is none).
  return false;
}
