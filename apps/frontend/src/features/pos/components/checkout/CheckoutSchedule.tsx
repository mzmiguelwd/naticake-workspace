import { Clock, Zap } from 'lucide-react';

import { FORM_CONTROL_CLASS, FormField } from '../../../../components/ui/FormField';

interface CheckoutScheduleProps {
  isImmediate: boolean;
  onImmediateChange: (val: boolean) => void;
  scheduledFor: string;
  onScheduledForChange: (val: string) => void;
  maxPrepTime: number;
  errors: Record<string, string>;
}

export function CheckoutSchedule({
  isImmediate,
  onImmediateChange,
  scheduledFor,
  onScheduledForChange,
  maxPrepTime,
  errors,
}: Readonly<CheckoutScheduleProps>) {
  return (
    <div className="border-t border-surface-variant/30 pb-2 pt-5">
      <h3 className="mb-3 text-sm font-bold text-on-surface">¿Cuándo se entregará?</h3>
      <div className="mb-4 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onImmediateChange(true)}
          className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-bold transition-all active:scale-95 ${
            isImmediate
              ? 'border-primary bg-primary/10 text-primary shadow-sm ring-1 ring-primary'
              : 'border-surface-variant/40 text-on-surface hover:bg-surface-variant/10'
          }`}
        >
          <Zap className="h-4 w-4" aria-hidden="true" />
          Entrega inmediata
        </button>
        <button
          type="button"
          onClick={() => onImmediateChange(false)}
          className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-bold transition-all active:scale-95 ${
            !isImmediate
              ? 'border-primary bg-primary/10 text-primary shadow-sm ring-1 ring-primary'
              : 'border-surface-variant/40 text-on-surface hover:bg-surface-variant/10'
          }`}
        >
          <Clock className="h-4 w-4" aria-hidden="true" />
          Programar
        </button>
      </div>

      {!isImmediate && (
        <div className="rounded-xl border border-surface-variant/20 bg-surface-variant/10 p-3 animate-in fade-in slide-in-from-top-1">
          <FormField id="scheduled-for" label="Fecha y Hora Exacta" error={errors.scheduledFor}>
            {(aria) => (
              <input
                id="scheduled-for"
                type="datetime-local"
                {...aria}
                required={!isImmediate}
                value={scheduledFor}
                onChange={(e) => onScheduledForChange(e.target.value)}
                className={FORM_CONTROL_CLASS}
              />
            )}
          </FormField>

          <p className="mt-2 flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs font-medium text-amber-700">
            <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
            El pedido requiere al menos {maxPrepTime} min de preparación.
          </p>
        </div>
      )}
    </div>
  );
}
