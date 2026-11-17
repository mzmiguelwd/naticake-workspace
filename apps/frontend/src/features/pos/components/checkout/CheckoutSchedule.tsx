import { Clock } from 'lucide-react';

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
    <div className="border-t border-surface-variant/30 pt-5 pb-2">
      <h3 className="mb-3 text-sm font-bold text-on-surface">¿Cuándo se entregará?</h3>
      <div className="grid grid-cols-2 gap-3 mb-4">
        <button
          type="button"
          onClick={() => onImmediateChange(true)}
          className={`rounded-xl border px-3 py-2.5 text-sm font-bold transition-all active:scale-95 flex items-center justify-center gap-2 ${
            isImmediate
              ? 'border-primary bg-primary/10 text-primary shadow-sm ring-1 ring-primary'
              : 'border-surface-variant/40 text-on-surface hover:bg-surface-variant/10'
          }`}
        >
          ⚡ Entrega inmediata
        </button>
        <button
          type="button"
          onClick={() => onImmediateChange(false)}
          className={`rounded-xl border px-3 py-2.5 text-sm font-bold transition-all active:scale-95 flex items-center justify-center gap-2 ${
            !isImmediate
              ? 'border-primary bg-primary/10 text-primary shadow-sm ring-1 ring-primary'
              : 'border-surface-variant/40 text-on-surface hover:bg-surface-variant/10'
          }`}
        >
          <Clock className="w-4 h-4" /> Programar
        </button>
      </div>

      {!isImmediate && (
        <div className="animate-in fade-in slide-in-from-top-1 bg-surface-variant/10 p-3 rounded-xl border border-surface-variant/20">
          <label
            className="mb-1.5 block text-xs font-semibold text-on-surface-variant uppercase tracking-wider"
            htmlFor="scheduled-for"
          >
            Fecha y Hora Exacta
          </label>
          <input
            id="scheduled-for"
            type="datetime-local"
            required={!isImmediate}
            value={scheduledFor}
            onChange={(e) => onScheduledForChange(e.target.value)}
            className="w-full rounded-xl border border-surface-variant/40 bg-surface-container-lowest px-3 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none shadow-sm"
          />
          {errors.scheduledFor && <p className="mt-1 text-xs text-error">{errors.scheduledFor}</p>}
          <p className="mt-2 text-xs font-medium text-amber-700 bg-amber-50 p-2 rounded-lg border border-amber-200 flex items-center gap-1.5">
            <Clock className="w-4 h-4 shrink-0" />
            El pedido requiere al menos {maxPrepTime} min de preparación.
          </p>
        </div>
      )}
    </div>
  );
}
