import type { z } from 'zod';

import type { BusinessSchedule } from '../../../shared/time/business-calendar.js';
import type { ConversationContext } from '../conversation/conversation.context.js';
import type { ChatSessionSnapshot } from '../conversation/conversation.types.js';
import type { LlmToolDeclaration } from '../llm/llm.types.js';

export interface MenuProduct {
  id: string;
  name: string;
  description: string | null;
  price: number;
  prepTimeMinutes: number;
  category: string;
}

export interface BotOrderSummary {
  id: string;
  orderNumber: number;
  total: number;
  scheduledFor: Date;
  deliveryMethod: 'PICKUP' | 'DELIVERY';
  deliveryAddress: string | null;
  items: { name: string; quantity: number; lineTotal: number }[];
}

export interface CustomerOrderStatus {
  orderNumber: number;
  status: 'PENDING' | 'IN_PREPARATION' | 'READY' | 'DELIVERED' | 'CANCELLED';
  paymentStatus: 'UNPAID' | 'PARTIALLY_PAID' | 'PAID';
  scheduledFor: Date;
  deliveryMethod: 'PICKUP' | 'DELIVERY';
  total: number;
}

/** How the customer pays a new order: a link, a bank transfer with proof, or neither yet. */
export interface OrderPaymentInstructions {
  paymentUrl: string | null;
  expiresAt: Date | null;
  /** Bank transfer: where to transfer, and until when the proof is accepted. */
  transferInstructions?: string | null;
  paymentDueAt?: Date | null;
}

export interface CreateBotOrderInput {
  items: { productId: string; quantity: number }[];
  delivery: { method: 'PICKUP' | 'DELIVERY'; address: string | null; notes: string | null };
  scheduledFor: Date;
}

/** Everything the tools need from the rest of the system (injected, so tools are testable). */
export interface ToolDependencies {
  getMenu(): Promise<MenuProduct[]>;
  getSchedule(): Promise<BusinessSchedule>;
  createOrder(input: CreateBotOrderInput, session: ChatSessionSnapshot): Promise<BotOrderSummary>;
  /** Runs right after an order is created: starts its payment (link or transfer window). */
  afterOrderCreated(
    order: BotOrderSummary,
    session: ChatSessionSnapshot,
  ): Promise<OrderPaymentInstructions>;
  findCustomerOrder(
    phone: string,
    isTest: boolean,
    orderNumber: number | null,
  ): Promise<CustomerOrderStatus | null>;
  requestHuman(sessionId: string): Promise<void>;
}

export interface ToolContext {
  session: ChatSessionSnapshot;
  /** Mutable: tools update the cart and delivery data; the orchestrator persists it. */
  context: ConversationContext;
  now: Date;
  deps: ToolDependencies;
}

export type ToolResult = Record<string, unknown> & { ok: boolean };

export interface BotTool<TArgs = unknown> {
  declaration: LlmToolDeclaration;
  argsSchema: z.ZodType<TArgs>;
  execute(args: TArgs, ctx: ToolContext): Promise<ToolResult>;
}
