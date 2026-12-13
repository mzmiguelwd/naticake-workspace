import { fromCents, toCents } from '../../../shared/money/index.js';
import { formatCop } from '../bot.format.js';
import type { CartLine } from '../conversation/conversation.context.js';
import type { MenuProduct } from './tools.types.js';

export interface PricedCart {
  lines: {
    productId: string;
    name: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }[];
  subtotal: number;
  /** Products removed because they are no longer on the menu (RF-HU23-6). */
  removed: string[];
  maxPrepMinutes: number;
  formattedSummary: string;
}

/**
 * Prices the cart with CURRENT catalog prices, in integer cents (RF-HU21-3). The LLM never
 * computes money: it repeats `formattedSummary` verbatim (RF-HU21-4).
 */
export function priceCart(
  cart: CartLine[],
  menu: MenuProduct[],
  removedNames: string[] = [],
): PricedCart {
  const byId = new Map(menu.map((product) => [product.id, product]));
  const lines: PricedCart['lines'] = [];
  const removed = [...removedNames];
  let subtotalCents = 0;
  let maxPrepMinutes = 0;

  for (const line of cart) {
    const product = byId.get(line.productId);
    if (!product) {
      removed.push(line.productId);
      continue;
    }

    const lineCents = toCents(product.price) * line.quantity;
    subtotalCents += lineCents;
    maxPrepMinutes = Math.max(maxPrepMinutes, product.prepTimeMinutes);
    lines.push({
      productId: product.id,
      name: product.name,
      quantity: line.quantity,
      unitPrice: product.price,
      lineTotal: fromCents(lineCents),
    });
  }

  const subtotal = fromCents(subtotalCents);
  const formattedSummary = lines.length
    ? [
        ...lines.map((line) => `• ${line.quantity} × ${line.name} — ${formatCop(line.lineTotal)}`),
        `*Subtotal: ${formatCop(subtotal)}*`,
      ].join('\n')
    : 'El carrito está vacío.';

  return { lines, subtotal, removed, maxPrepMinutes, formattedSummary };
}
