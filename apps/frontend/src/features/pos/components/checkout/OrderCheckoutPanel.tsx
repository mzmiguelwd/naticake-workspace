import { CalendarClock, Sparkles, Tag, Truck, User } from 'lucide-react';

import { Button } from '../../../../components/ui/Button';
import { InlineAlert } from '../../../../components/ui/InlineAlert';
import { CURRENCY_SYMBOL } from '../../../../utils/currency';
import { formatCatalogPrice } from '../../../catalog/catalog.utils';
import type { CreatedOrder } from '../../../orders/orders.types';
import {
  ORDER_FORM_MESSAGES,
  ORDER_FORM_SECTIONS,
} from '../../../orders/order-form/order-form.constants';
import { buildSectionSummaries } from '../../../orders/order-form/order-form.summaries';
import { OrderCustomerFields } from '../../../orders/order-form/OrderCustomerFields';
import { OrderDeliveryFields } from '../../../orders/order-form/OrderDeliveryFields';
import { OrderEventField } from '../../../orders/order-form/OrderEventField';
import { OrderFormSection } from '../../../orders/order-form/OrderFormSection';
import { OrderScheduleFields } from '../../../orders/order-form/OrderScheduleFields';
import { CHECKOUT_MESSAGES } from '../../pos.constants';
import type { CheckoutItem } from './checkout.types';
import { CheckoutDiscount } from './CheckoutDiscount';
import { CheckoutInitialStatus } from './CheckoutInitialStatus';
import { CheckoutPayment } from './CheckoutPayment';
import { useCheckoutForm } from './useCheckoutForm';

type OrderCheckoutPanelProps = {
  items: CheckoutItem[];
  subtotal: number;
  onOrderCreated: (order: CreatedOrder) => void;
};

/**
 * The order form of the counter checkout. Its sections are shared with Editar pedido
 * (features/orders/order-form); combos, payment and the initial status are checkout-only.
 */
export function OrderCheckoutPanel({
  items,
  subtotal,
  onOrderCreated,
}: Readonly<OrderCheckoutPanelProps>) {
  const {
    values,
    totals,
    maxPrepTime,
    activeEvents,
    customerSearch,
    selectedCustomerPhone,
    openSection,
    fieldErrors,
    submitError,
    isSubmitting,
    actions,
  } = useCheckoutForm(items, subtotal, onOrderCreated);

  const summaries = buildSectionSummaries({
    selectedCombos: values.selectedCombos,
    totalDiscount: totals.totalDiscount,
    discountReason: values.discounts.map((d) => d.reason).join(' · '),
    customerName: values.customerName,
    customerPhone: values.customerPhone,
    deliveryMethod: values.deliveryMethod,
    deliveryFeeAmount: totals.deliveryFee,
    scheduleMode: values.scheduleMode,
    scheduledFor: values.scheduledFor,
  });
  const selectedEventName = activeEvents.find((item) => item.id === values.eventId)?.name;

  return (
    // noValidate: our validation opens the section with the error and explains it in Spanish.
    <form noValidate onSubmit={(event) => void actions.submit(event)} className="space-y-4">
      <div className="space-y-2">
        <OrderFormSection
          title={ORDER_FORM_SECTIONS.discount}
          summary={summaries.discountSummary}
          icon={<Tag className="h-4 w-4" />}
          isOpen={openSection === 'discount'}
          onToggle={() => actions.toggleSection('discount')}
          hasError={Boolean(
            fieldErrors.combos || fieldErrors.discount || fieldErrors.discountReason,
          )}
          isHighlighted={totals.totalDiscount > 0}
        >
          <CheckoutDiscount
            subtotal={subtotal}
            selectedCombos={values.selectedCombos}
            onCombosChange={actions.changeCombos}
            discounts={values.discounts}
            onDiscountsChange={actions.changeDiscounts}
            errors={fieldErrors}
          />
        </OrderFormSection>

        <OrderFormSection
          title={ORDER_FORM_SECTIONS.customer}
          summary={summaries.customerSummary}
          icon={<User className="h-4 w-4" />}
          isOpen={openSection === 'customer'}
          onToggle={() => actions.toggleSection('customer')}
          hasError={Boolean(fieldErrors.customerPhone || fieldErrors.customerName)}
          isHighlighted={summaries.hasCustomer}
        >
          <OrderCustomerFields
            searchHook={customerSearch}
            phone={values.customerPhone}
            onPhoneChange={actions.changePhone}
            name={values.customerName}
            onNameChange={actions.changeName}
            selectedPhone={selectedCustomerPhone}
            onSelect={actions.selectCustomer}
            isPhoneRequired={values.deliveryMethod === 'DELIVERY'}
            errors={fieldErrors}
          />
        </OrderFormSection>

        <OrderFormSection
          title={ORDER_FORM_SECTIONS.delivery}
          summary={summaries.deliverySummary}
          icon={<Truck className="h-4 w-4" />}
          isOpen={openSection === 'delivery'}
          onToggle={() => actions.toggleSection('delivery')}
          hasError={Boolean(fieldErrors.deliveryAddress || fieldErrors.deliveryFee)}
          isHighlighted={values.deliveryMethod === 'DELIVERY'}
        >
          <OrderDeliveryFields
            method={values.deliveryMethod}
            onMethodChange={actions.changeDeliveryMethod}
            address={values.deliveryAddress}
            onAddressChange={actions.changeAddress}
            notes={values.deliveryNotes}
            onNotesChange={actions.changeNotes}
            fee={values.deliveryFee}
            onFeeChange={actions.changeFee}
            errors={fieldErrors}
          />
        </OrderFormSection>

        <OrderFormSection
          title={ORDER_FORM_SECTIONS.schedule}
          summary={summaries.scheduleSummary}
          icon={<CalendarClock className="h-4 w-4" />}
          isOpen={openSection === 'schedule'}
          onToggle={() => actions.toggleSection('schedule')}
          hasError={Boolean(fieldErrors.scheduledFor)}
          isHighlighted={values.scheduleMode !== 'now'}
        >
          <OrderScheduleFields
            mode={values.scheduleMode}
            onModeChange={actions.changeScheduleMode}
            scheduledFor={values.scheduledFor}
            onScheduledForChange={actions.changeScheduledFor}
            maxPrepTime={maxPrepTime}
            errors={fieldErrors}
          />
        </OrderFormSection>

        {activeEvents.length > 0 && (
          <OrderFormSection
            title={ORDER_FORM_SECTIONS.event}
            summary={selectedEventName ?? ORDER_FORM_MESSAGES.summary.noEvent}
            icon={<Sparkles className="h-4 w-4" />}
            isOpen={openSection === 'event'}
            onToggle={() => actions.toggleSection('event')}
            hasError={Boolean(fieldErrors.eventId)}
            isHighlighted={Boolean(values.eventId)}
          >
            <OrderEventField
              events={activeEvents}
              selectedEventId={values.eventId}
              onChange={actions.changeEvent}
              error={fieldErrors.eventId}
            />
          </OrderFormSection>
        )}
      </div>

      <CheckoutPayment
        total={totals.total}
        payments={values.payments}
        isUnpaid={values.isUnpaid}
        onChange={actions.changePayments}
        onUnpaidChange={actions.changeUnpaid}
      />

      <CheckoutInitialStatus value={values.initialStatus} onChange={actions.changeInitialStatus} />

      {submitError && <InlineAlert message={submitError} />}

      <Button
        type="submit"
        disabled={isSubmitting || items.length === 0}
        isLoading={isSubmitting}
        loadingText={CHECKOUT_MESSAGES.submitting}
        className="h-12 w-full"
      >
        {CHECKOUT_MESSAGES.submit(`${CURRENCY_SYMBOL}${formatCatalogPrice(totals.total)}`)}
      </Button>
    </form>
  );
}
