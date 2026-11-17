import { useEffect, useRef, useState } from 'react';
import { AlertOctagon, X } from 'lucide-react';

interface CancelOrderDialogProps {
  orderNumber: number;
  isOpen: boolean;
  isCanceling: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

export function CancelOrderDialog({
  orderNumber,
  isOpen,
  isCanceling,
  error,
  onClose,
  onConfirm,
}: Readonly<CancelOrderDialogProps>) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (isOpen && dialog && !dialog.open) {
      dialog.showModal();
      document.body.style.overflow = 'hidden';
    } else if (!isOpen && dialog && dialog.open) {
      dialog.close();
      document.body.style.overflow = '';
      setReason(''); // Limpiar al cerrar
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (reason.trim().length >= 5) {
      onConfirm(reason.trim());
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        if (!isCanceling) onClose();
      }}
      className="m-auto w-full max-w-sm md:max-w-md rounded-[24px] bg-surface p-0 shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-sm open:flex open:flex-col overflow-hidden border border-surface-variant/20"
    >
      {/* Cabecera destructiva pero moderna */}
      <div className="flex items-center justify-between bg-error/10 px-6 py-4">
        <div className="flex items-center gap-2.5 text-error">
          <AlertOctagon className="h-5 w-5" />
          <h2 className="text-lg font-black tracking-tight">Anular Pedido #{orderNumber}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={isCanceling}
          className="rounded-full p-2 text-error hover:bg-error/20 transition-colors active:scale-95 disabled:opacity-50"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col p-6">
        {/* Cuadro de advertencia destacado */}
        <div className="mb-5 rounded-xl bg-surface-variant/30 p-4 border border-surface-variant/40">
          <p className="text-sm font-medium text-on-surface-variant leading-relaxed">
            Esta acción <strong className="text-on-surface font-black">no se puede deshacer</strong>
            . El pedido pasará a estado cancelado y los productos regresarán al inventario.
          </p>
        </div>

        {/* Área de texto mejorada */}
        <div className="mb-2">
          <label
            htmlFor="cancel-reason"
            className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant"
          >
            Motivo de la cancelación <span className="text-error">*</span>
          </label>
          <textarea
            id="cancel-reason"
            required
            minLength={5}
            maxLength={200}
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Ej. El cliente se arrepintió, producto agotado, etc."
            disabled={isCanceling}
            className="w-full resize-none rounded-xl border border-surface-variant/40 bg-surface-container-lowest px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/40 shadow-sm focus:border-error focus:ring-1 focus:ring-error focus:outline-none transition-all disabled:opacity-50 disabled:bg-surface-variant/20"
          />
          <p className="mt-1.5 text-[10px] font-medium text-on-surface-variant/70 text-right">
            Mínimo 5 caracteres
          </p>
        </div>

        {error && (
          <div className="mt-2 rounded-xl border border-error/20 bg-error/10 p-3 text-center text-sm font-bold text-error">
            {error}
          </div>
        )}

        {/* Botones con contraste arreglado (Lógica React) */}
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isCanceling}
            className="rounded-xl px-5 py-2.5 text-sm font-bold text-on-surface hover:bg-surface-variant/30 transition-colors active:scale-95 disabled:opacity-50"
          >
            Atrás
          </button>
          <button
            type="submit"
            disabled={isCanceling || reason.trim().length < 5}
            className={`rounded-xl px-5 py-2.5 text-sm font-bold transition-all ${
              isCanceling || reason.trim().length < 5
                ? 'bg-gray-200 text-gray-500 shadow-none cursor-not-allowed'
                : 'bg-red-700 text-white shadow-md hover:bg-red-800 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2'
            }`}
          >
            {isCanceling ? 'Procesando...' : 'Confirmar Anulación'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
