import { Button } from '../../../../components/ui/Button';
import { Dialog } from '../../../../components/ui/Dialog';
import { FORM_CONTROL_CLASS, FormField } from '../../../../components/ui/FormField';
import { InlineAlert } from '../../../../components/ui/InlineAlert';
import type { OrderDetail } from '../../orders.types';
import { formatOrderNumber } from '../../orders.utils';
import { EDIT_ORDER_MESSAGES as M } from './edit-order.constants';
import { EditOrderItemsSection, type EditableCatalogProduct } from './EditOrderItemsSection';
import { EditOrderRefundSection } from './EditOrderRefundSection';
import { EditOrderSections } from './EditOrderSections';
import { EditOrderSummary } from './EditOrderSummary';
import { useEditOrderForm } from './useEditOrderForm';

export type { EditableCatalogProduct };

interface EditOrderDialogProps {
  order: OrderDetail;
  /** Active catalog products that can be added; loaded from the menu when not given. */
  availableProducts?: EditableCatalogProduct[];
  onClose: () => void;
  onUpdated: () => Promise<void> | void;
}

/**
 * Edit order: the same sections, order, labels and components as the Caja checkout
 * (docs/architecture/ui-patterns.md, section 5). The payment block becomes the new total
 * against what was paid; payments are recorded from "Cobrar".
 */
export function EditOrderDialog({
  order,
  availableProducts = [],
  onClose,
  onUpdated,
}: Readonly<EditOrderDialogProps>) {
  const form = useEditOrderForm({ order, availableProducts, onUpdated, onClose });
  const { totals, actions, isSubmitting } = form;

  return (
    <Dialog title={M.title(formatOrderNumber(order))} size="lg" onClose={form.close}>
      {/* noValidate: our validation opens the section with the error, as in the checkout. */}
      <form
        noValidate
        onSubmit={(event) => void form.submit(event)}
        className="flex flex-col gap-4"
      >
        <EditOrderItemsSection
          items={form.items}
          addableProducts={form.addableProducts}
          showPrices={form.hasFinancials}
          disabled={isSubmitting}
          onQuantityChange={actions.changeQuantity}
          onRemoveItem={actions.removeItem}
          onAddProduct={actions.addProduct}
        />

        <EditOrderSections form={form} />

        {form.hasFinancials && (
          <EditOrderSummary
            subtotal={totals.subtotal}
            discount={totals.discount}
            deliveryFee={totals.deliveryFee}
            nextTotal={totals.nextTotal}
            confirmedPaid={totals.confirmedPaid}
            isBelowPaid={totals.isBelowPaid}
          />
        )}

        {totals.isBelowPaid && (
          <EditOrderRefundSection
            refundAmount={totals.refundAmount}
            refundMethod={form.refundMethod}
            refundConfirmed={form.refundConfirmed}
            disabled={isSubmitting}
            onMethodChange={actions.setRefundMethod}
            onConfirmedChange={actions.setRefundConfirmed}
          />
        )}

        <FormField id="edit-order-reason" label={M.reason}>
          {(aria) => (
            <input
              id="edit-order-reason"
              type="text"
              {...aria}
              disabled={isSubmitting}
              value={form.values.reason}
              onChange={(e) => actions.update({ reason: e.target.value })}
              placeholder={M.reasonPlaceholder}
              className={FORM_CONTROL_CLASS}
            />
          )}
        </FormField>

        {form.submitError && <InlineAlert message={form.submitError} />}

        <div className="flex justify-end gap-2.5 border-t border-surface-variant/20 pt-4">
          <Button type="button" variant="secondary" onClick={form.close} disabled={isSubmitting}>
            {M.cancel}
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
            isLoading={isSubmitting}
            loadingText={M.saving}
          >
            {M.save}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
