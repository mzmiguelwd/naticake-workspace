import type { Logger } from 'pino';

import type { CatalogOrder, ListSection } from '../../whatsapp/index.js';
import type { ConversationContext, FlowState } from '../conversation/conversation.context.js';
import type { BotOutbound } from '../conversation/conversation.outbound.js';
import type { ChatSessionSnapshot } from '../conversation/conversation.types.js';
import type { ToolContext, ToolDependencies, ToolResult } from '../tools/tools.types.js';

export interface FlowInput {
  text: string | null;
  replyId: string | null;
  /** Cart submitted from the WhatsApp catalog. */
  order?: CatalogOrder | null;
  isNewSession: boolean;
}

export interface FlowEngineDeps {
  outbound: Pick<BotOutbound, 'reply' | 'buttons' | 'list'> &
    Partial<Pick<BotOutbound, 'productList'>>;
  /** Meta catalog linked to the number: products are offered with the native cart. */
  catalogId?: string | null;
  /** Linked from the greeting so customers know how their data is used (null: no link). */
  privacyPolicyUrl?: string | null;
  tools: ToolDependencies;
  getDeliveryPolicy(): Promise<string>;
  /**
   * Asks a customer's name on their first order (a WhatsApp profile name can be "." or an
   * emoji). Without it the flow never asks.
   */
  customerNames?: {
    needsName(session: ChatSessionSnapshot): Promise<boolean>;
    saveName(session: ChatSessionSnapshot, name: string): Promise<void>;
  };
  logger: Logger;
  now?: () => Date;
}

export type MenuProducts = Awaited<ReturnType<ToolDependencies['getMenu']>>;

/** Everything a step needs while handling one customer message. */
export interface FlowRuntime {
  session: ChatSessionSnapshot;
  /** Mutated by the steps; the caller saves it when the message was handled. */
  context: ConversationContext;
  /** The flow as it was when the message arrived. */
  flow: FlowState;
  ctx: ToolContext;
  deps: FlowEngineDeps;
  firstName: string | undefined;
  send: {
    text(body: string): Promise<void>;
    buttons(body: string, buttons: { id: string; title: string }[]): Promise<void>;
    list(body: string, label: string, sections: ListSection[]): Promise<void>;
  };
  runTool(name: string, args: unknown): Promise<ToolResult>;
}

/** The steps of the flow. They call each other, so each group receives the whole set. */
export interface FlowSteps {
  mainMenu(greeting: boolean, prefix?: string): Promise<void>;
  orderStatus(): Promise<void>;
  handOff(): Promise<void>;
  showCatalog(menu: MenuProducts): Promise<boolean>;
  receiveCatalogOrder(order: CatalogOrder): Promise<void>;
  showProducts(categoryName?: string): Promise<void>;
  askQuantity(productId: string): Promise<void>;
  showCart(prefix?: string): Promise<void>;
  addToCart(quantity: number): Promise<void>;
  askMethod(): Promise<void>;
  askAddress(hint?: string): Promise<void>;
  showDays(prefix?: string): Promise<void>;
  showTimes(date: string): Promise<void>;
  chooseTime(time: string): Promise<void>;
  askName(hint?: string): Promise<void>;
  saveName(name: string): Promise<void>;
  showSummary(): Promise<void>;
  confirmOrder(): Promise<void>;
  cancelOrder(): Promise<void>;
  reprompt(): Promise<void>;
}
