import { MAX_QUANTITY_PER_PRODUCT } from '../../orders/index.js';
import type { ProductListSection } from '../../whatsapp/index.js';
import { formatCop } from '../bot.format.js';
import { priceCart } from '../tools/cart.js';
import {
  FLOW_IDS,
  idleFlow,
  MAX_CATALOG_ITEMS,
  MAX_LIST_ROWS,
  QUICK_QUANTITIES,
} from './flow.constants.js';
import { FLOW_MESSAGES, withPrefix } from './flow.messages.js';
import type { FlowRuntime, FlowSteps } from './flow.types.js';

type CartSteps = Pick<
  FlowSteps,
  'showCatalog' | 'receiveCatalogOrder' | 'showProducts' | 'askQuantity' | 'showCart' | 'addToCart'
>;

/** Products (native catalog or lists), quantity and the cart. */
export function createCartSteps(rt: FlowRuntime, steps: FlowSteps): CartSteps {
  const { context, deps, flow, send, session } = rt;

  return {
    /** Native cart: true when the catalog message was sent. */
    async showCatalog(menu) {
      if (!deps.catalogId || !deps.outbound.productList) return false;

      const sections: ProductListSection[] = [
        ...new Set(menu.map((product) => product.category)),
      ].map((category) => ({
        title: category,
        productRetailerIds: menu
          .filter((product) => product.category === category)
          .map((product) => product.id),
      }));
      try {
        await deps.outbound.productList(session, {
          catalogId: deps.catalogId,
          header: FLOW_MESSAGES.catalogHeader,
          body: FLOW_MESSAGES.catalogBody,
          footer:
            menu.length > MAX_CATALOG_ITEMS
              ? FLOW_MESSAGES.catalogTruncated(MAX_CATALOG_ITEMS)
              : undefined,
          sections,
        });
        return true;
      } catch (error) {
        // e.g. products still under Meta review: fall back to the list message.
        deps.logger.warn({ err: error }, 'Catalog message failed, falling back to list');
        return false;
      }
    },

    /** Replaces the cart with the one submitted from the WhatsApp catalog. */
    async receiveCatalogOrder(order) {
      const menu = await deps.tools.getMenu();
      const byId = new Map(menu.map((product) => [product.id, product]));
      const valid = order.items.filter(
        (item) => byId.has(item.productRetailerId) && item.quantity > 0,
      );
      const unavailable = order.items.length - valid.length;

      if (valid.length === 0) {
        await send.text(FLOW_MESSAGES.cartUnavailable);
        await steps.showProducts();
        return;
      }

      context.cart = valid.map((item) => ({
        productId: item.productRetailerId,
        quantity: Math.min(item.quantity, MAX_QUANTITY_PER_PRODUCT),
      }));
      await steps.showCart(FLOW_MESSAGES.cartReceived(unavailable));
    },

    async showProducts(categoryName) {
      const menu = await deps.tools.getMenu();
      if (menu.length === 0) {
        context.flow = idleFlow();
        await send.text(FLOW_MESSAGES.noProducts);
        return;
      }
      if (!categoryName && (await steps.showCatalog(menu))) return;

      const categories = [...new Set(menu.map((product) => product.category))];

      // More products than a list can hold: choose a category first.
      if (!categoryName && menu.length > MAX_LIST_ROWS && categories.length > 1) {
        context.flow = { ...flow, step: 'choosing_product', productId: null };
        await send.list(FLOW_MESSAGES.chooseCategory, FLOW_MESSAGES.categoriesButton, [
          {
            title: FLOW_MESSAGES.categoriesSection,
            rows: categories.slice(0, MAX_LIST_ROWS).map((name) => ({
              id: FLOW_IDS.category(name),
              title: name,
              description: FLOW_MESSAGES.categoryCount(
                menu.filter((product) => product.category === name).length,
              ),
            })),
          },
        ]);
        return;
      }

      const visible = categoryName
        ? menu.filter((product) => product.category === categoryName)
        : menu;
      context.flow = { ...flow, step: 'choosing_product', productId: null };
      await send.list(
        FLOW_MESSAGES.chooseProduct,
        FLOW_MESSAGES.productsButton,
        [...new Set(visible.map((product) => product.category))].map((category) => ({
          title: category,
          rows: visible
            .filter((product) => product.category === category)
            .map((product) => ({
              id: FLOW_IDS.product(product.id),
              title: product.name,
              description: [formatCop(product.price), product.description]
                .filter(Boolean)
                .join(' · '),
            })),
        })),
      );
    },

    async askQuantity(productId) {
      const product = (await deps.tools.getMenu()).find((item) => item.id === productId);
      if (!product) {
        await steps.showProducts();
        return;
      }
      context.flow = { ...flow, step: 'choosing_quantity', productId };
      await send.buttons(
        FLOW_MESSAGES.askQuantity(product.name, formatCop(product.price), MAX_QUANTITY_PER_PRODUCT),
        QUICK_QUANTITIES.map((quantity) => ({
          id: FLOW_IDS.quantity(quantity),
          title: String(quantity),
        })),
      );
    },

    async showCart(prefix) {
      const priced = priceCart(context.cart, await deps.tools.getMenu());
      if (priced.lines.length === 0) {
        await steps.showProducts();
        return;
      }
      context.flow = { ...flow, step: 'cart_review', productId: null };
      await send.buttons(
        withPrefix(prefix, `${FLOW_MESSAGES.cartTitle}\n${priced.formattedSummary}`),
        [
          { id: FLOW_IDS.cartMore, title: FLOW_MESSAGES.cartButtons.more },
          { id: FLOW_IDS.cartContinue, title: FLOW_MESSAGES.cartButtons.continue },
          { id: FLOW_IDS.cartClear, title: FLOW_MESSAGES.cartButtons.clear },
        ],
      );
    },

    async addToCart(quantity) {
      const productId = flow.productId;
      if (!productId) {
        await steps.showProducts();
        return;
      }
      const result = await rt.runTool('update_cart', { action: 'add', productId, quantity });
      if (!result.ok) {
        await send.text(String(result.error));
        await steps.showProducts();
        return;
      }
      await steps.showCart(FLOW_MESSAGES.added);
    },
  };
}
