import { FORM_CONTROL_CLASS, FormField } from '../../../../components/ui/FormField';
import type { DeliveryMethod } from '../../../orders/orders.types';
import { CURRENCY_SYMBOL } from '../../pos.constants';

interface CheckoutDeliveryProps {
  method: DeliveryMethod;
  onMethodChange: (method: DeliveryMethod) => void;
  address: string;
  onAddressChange: (val: string) => void;
  notes: string;
  onNotesChange: (val: string) => void;
  fee: string;
  onFeeChange: (val: string) => void;
  errors: Record<string, string>;
}

export function CheckoutDelivery({
  method,
  onMethodChange,
  address,
  onAddressChange,
  notes,
  onNotesChange,
  fee,
  onFeeChange,
  errors,
}: Readonly<CheckoutDeliveryProps>) {
  return (
    <div className="border-t border-surface-variant/30 pt-5">
      <h3 className="mb-3 text-sm font-bold text-on-surface">Modalidad de entrega</h3>
      <div className="grid grid-cols-2 gap-3">
        {(['PICKUP', 'DELIVERY'] as const).map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onMethodChange(opt)}
            className={`rounded-xl border px-3 py-2.5 text-sm font-bold transition-all active:scale-95 ${
              method === opt
                ? 'border-primary bg-primary/10 text-primary shadow-sm ring-1 ring-primary'
                : 'border-surface-variant/40 text-on-surface hover:bg-surface-variant/10'
            }`}
          >
            {opt === 'PICKUP' ? 'Recogida en tienda' : 'Domicilio'}
          </button>
        ))}
      </div>

      {method === 'DELIVERY' && (
        <div className="mt-4 space-y-4 animate-in fade-in slide-in-from-top-2">
          <FormField
            id="delivery-address"
            label="Dirección de entrega *"
            error={errors.deliveryAddress}
          >
            {(aria) => (
              <textarea
                id="delivery-address"
                {...aria}
                required
                minLength={10}
                maxLength={500}
                rows={2}
                value={address}
                onChange={(e) => onAddressChange(e.target.value)}
                className={`${FORM_CONTROL_CLASS} resize-none`}
                placeholder="Ej. Calle 123 #45-67, Barrio..."
              />
            )}
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField id="delivery-notes" label="Indicaciones (opcional)">
              {(aria) => (
                <input
                  id="delivery-notes"
                  type="text"
                  {...aria}
                  maxLength={500}
                  value={notes}
                  onChange={(e) => onNotesChange(e.target.value)}
                  className={FORM_CONTROL_CLASS}
                  placeholder="Apto, conjunto, timbre..."
                />
              )}
            </FormField>

            <FormField id="delivery-fee" label="Costo del Domicilio *" error={errors.deliveryFee}>
              {(aria) => (
                <div className="relative">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-medium text-on-surface-variant"
                  >
                    {CURRENCY_SYMBOL}
                  </span>
                  <input
                    id="delivery-fee"
                    type="number"
                    {...aria}
                    min="0"
                    max="1000000"
                    step="100"
                    required
                    value={fee}
                    onChange={(e) => onFeeChange(e.target.value)}
                    className={`${FORM_CONTROL_CLASS} pl-8`}
                    placeholder="0"
                  />
                </div>
              )}
            </FormField>
          </div>
        </div>
      )}
    </div>
  );
}
