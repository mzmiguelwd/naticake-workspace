import type { FlowState } from '../conversation/conversation.context.js';

/** WhatsApp list messages hold at most 10 rows. */
export const MAX_LIST_ROWS = 10;
/** Products shown in the native catalog message. */
export const MAX_CATALOG_ITEMS = 30;
/** Quick quantity buttons offered for a product. */
export const QUICK_QUANTITIES = [1, 2, 3] as const;

/** Typed words that always bring the main menu back. */
export const MENU_KEYWORDS =
  /^\s*(hola|holi|buenas|buenos|buen día|menu|menú|inicio|empezar|opciones)\b/i;
export const CANCEL_KEYWORDS = /^\s*(cancelar|salir)\s*$/i;

/** Reply ids of the buttons and lists (`kind:value`). */
export const FLOW_IDS = {
  order: 'menu:order',
  status: 'menu:status',
  human: 'menu:human',
  cartMore: 'cart:more',
  cartContinue: 'cart:continue',
  cartClear: 'cart:clear',
  nameFromProfile: 'name:profile',
  confirmYes: 'confirm:yes',
  confirmEdit: 'confirm:edit',
  confirmCancel: 'confirm:cancel',
  methodDelivery: 'method:DELIVERY',
  methodPickup: 'method:PICKUP',
  category: (name: string) => `cat:${name}`,
  product: (id: string) => `prod:${id}`,
  quantity: (quantity: number) => `qty:${quantity}`,
  day: (date: string) => `day:${date}`,
  time: (time: string) => `time:${time}`,
} as const;

/** Synthetic reply ids used by the runtime (not shown to customers). */
export const INTERNAL_FLOW_IDS = {
  /** Repeat the current step's options after an unexpected message. */
  reprompt: 'reprompt:current',
  /** Show the main menu buttons (after an LLM answer outside any flow). */
  showMenu: 'menu:show',
} as const;

export const idleFlow = (): FlowState => ({
  step: 'idle',
  productId: null,
  method: null,
  address: null,
  day: null,
});
