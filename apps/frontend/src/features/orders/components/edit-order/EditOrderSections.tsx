import { CalendarClock, Sparkles, Tag, Truck, User } from 'lucide-react';

import { ManualDiscountsEditor } from '../../order-form/ManualDiscountsEditor';
import { ORDER_FORM_MESSAGES, ORDER_FORM_SECTIONS } from '../../order-form/order-form.constants';
import { OrderCustomerFields } from '../../order-form/OrderCustomerFields';
import { OrderDeliveryFields } from '../../order-form/OrderDeliveryFields';
import { OrderEventField } from '../../order-form/OrderEventField';
import { OrderFormSection } from '../../order-form/OrderFormSection';
import { OrderScheduleFields } from '../../order-form/OrderScheduleFields';
import { EDIT_ORDER_MESSAGES as M } from './edit-order.constants';
import type { EditOrderForm } from './useEditOrderForm';

/** The checkout's accordion sections, in the same order, filled with the order's values. */
export function EditOrderSections({ form }: Readonly<{ form: EditOrderForm }>) {
  const { values, fieldErrors: errors, actions, openSection, summaries } = form;
  const sectionProps = (key: NonNullable<typeof openSection>) => ({
    title: ORDER_FORM_SECTIONS[key],
    isOpen: openSection === key,
    onToggle: () => actions.toggleSection(key),
  });

  return (
    <div className="space-y-2">
      {form.hasFinancials && (
        <OrderFormSection
          {...sectionProps('discount')}
          summary={summaries.discountSummary}
          icon={<Tag className="h-4 w-4" />}
          hasError={Boolean(errors.discount || errors.discountReason)}
          isHighlighted={form.totals.discount > 0}
        >
          <p className="mb-3 text-xs text-on-surface-variant">{M.combosIncluded}</p>
          <ManualDiscountsEditor
            discounts={values.discounts}
            maxTotalDiscount={form.subtotal}
            onChange={(discounts) => actions.update({ discounts }, ['discount', 'discountReason'])}
            disabled={form.isSubmitting}
            error={errors.discount || errors.discountReason}
          />
        </OrderFormSection>
      )}

      <OrderFormSection
        {...sectionProps('customer')}
        summary={summaries.customerSummary}
        icon={<User className="h-4 w-4" />}
        hasError={Boolean(errors.customerPhone || errors.customerName)}
        isHighlighted={summaries.hasCustomer}
      >
        <OrderCustomerFields
          searchHook={form.customerSearch}
          phone={values.customerPhone}
          onPhoneChange={actions.changePhone}
          name={values.customerName}
          onNameChange={(customerName) => actions.update({ customerName })}
          selectedPhone={form.selectedCustomerPhone}
          onSelect={actions.selectCustomer}
          isPhoneRequired={values.deliveryMethod === 'DELIVERY'}
          errors={errors}
        />
      </OrderFormSection>

      <OrderFormSection
        {...sectionProps('delivery')}
        summary={summaries.deliverySummary}
        icon={<Truck className="h-4 w-4" />}
        hasError={Boolean(errors.deliveryAddress || errors.deliveryFee)}
        isHighlighted={values.deliveryMethod === 'DELIVERY'}
      >
        <OrderDeliveryFields
          method={values.deliveryMethod}
          onMethodChange={actions.changeDeliveryMethod}
          address={values.deliveryAddress}
          onAddressChange={(deliveryAddress) =>
            actions.update({ deliveryAddress }, ['deliveryAddress'])
          }
          notes={values.deliveryNotes}
          onNotesChange={(deliveryNotes) => actions.update({ deliveryNotes })}
          fee={values.deliveryFee}
          onFeeChange={(deliveryFee) => actions.update({ deliveryFee }, ['deliveryFee'])}
          errors={errors}
        />
      </OrderFormSection>

      <OrderFormSection
        {...sectionProps('schedule')}
        summary={summaries.scheduleSummary}
        icon={<CalendarClock className="h-4 w-4" />}
        hasError={Boolean(errors.scheduledFor)}
        isHighlighted
      >
        <OrderScheduleFields
          mode="future"
          onModeChange={() => undefined}
          scheduledFor={values.scheduledFor}
          onScheduledForChange={(scheduledFor) =>
            actions.update({ scheduledFor }, ['scheduledFor'])
          }
          maxPrepTime={0}
          errors={errors}
          showModeSelector={false}
        />
      </OrderFormSection>

      {(form.activeEvents.length > 0 || form.eventFallback) && (
        <OrderFormSection
          {...sectionProps('event')}
          summary={form.selectedEventName ?? ORDER_FORM_MESSAGES.summary.noEvent}
          icon={<Sparkles className="h-4 w-4" />}
          hasError={Boolean(errors.eventId)}
          isHighlighted={Boolean(values.eventId)}
        >
          <OrderEventField
            events={form.activeEvents}
            selectedEventId={values.eventId}
            onChange={(eventId) => actions.update({ eventId }, ['eventId'])}
            error={errors.eventId}
            fallbackOption={form.eventFallback}
          />
        </OrderFormSection>
      )}
    </div>
  );
}
