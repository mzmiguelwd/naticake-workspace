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
        <div className="space-y-4 mt-4 animate-in fade-in slide-in-from-top-2">
          <div>
            <label
              className="mb-1.5 block text-xs font-semibold text-on-surface-variant uppercase tracking-wider"
              htmlFor="delivery-address"
            >
              Dirección de entrega *
            </label>
            <textarea
              id="delivery-address"
              required
              minLength={10}
              maxLength={500}
              rows={2}
              value={address}
              onChange={(e) => onAddressChange(e.target.value)}
              className="w-full resize-none rounded-xl border border-surface-variant/40 bg-surface-container-lowest px-3 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none shadow-sm"
              placeholder="Ej. Calle 123 #45-67, Barrio..."
            />
            {errors.deliveryAddress && (
              <p className="mt-1 text-xs text-error">{errors.deliveryAddress}</p>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                className="mb-1.5 block text-xs font-semibold text-on-surface-variant uppercase tracking-wider"
                htmlFor="delivery-notes"
              >
                Indicaciones (opcional)
              </label>
              <input
                id="delivery-notes"
                type="text"
                maxLength={500}
                value={notes}
                onChange={(e) => onNotesChange(e.target.value)}
                className="w-full rounded-xl border border-surface-variant/40 bg-surface-container-lowest px-3 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none shadow-sm"
                placeholder="Apto, conjunto, timbre..."
              />
            </div>
            <div>
              <label
                className="mb-1.5 block text-xs font-semibold text-on-surface-variant uppercase tracking-wider"
                htmlFor="delivery-fee"
              >
                Costo del Domicilio *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant font-medium">
                  {CURRENCY_SYMBOL}
                </span>
                <input
                  id="delivery-fee"
                  type="number"
                  min="0"
                  max="1000000"
                  step="100"
                  required
                  value={fee}
                  onChange={(e) => onFeeChange(e.target.value)}
                  className="w-full rounded-xl border border-surface-variant/40 bg-surface-container-lowest py-2.5 pl-8 pr-3 text-sm text-on-surface focus:border-primary focus:outline-none shadow-sm"
                  placeholder="0"
                />
              </div>
              {errors.deliveryFee && (
                <p className="mt-1 text-xs text-error">{errors.deliveryFee}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
