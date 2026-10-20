import { CalendarClock, Layers, ScanLine } from 'lucide-react';

// 2. ManualEntryTab (Registro Manual / Diferido)
export function ManualEntryTab() {
  return (
    <div className="flex flex-col gap-4 px-4 py-2 animate-in fade-in slide-in-from-right-2 duration-300">
      {/* Retroactive Shift Selector */}
      <div className="flex flex-col bg-surface-container-low rounded-2xl p-4 shadow-sm border border-surface-variant/20 gap-3">
        <div className="flex items-center gap-2">
          <CalendarClock className="text-tertiary w-5 h-5" />
          <span className="font-bold text-on-surface text-sm">Imputar venta a turno anterior</span>
        </div>
        <select className="w-full bg-surface-container-lowest border border-surface-variant/30 text-sm p-3 rounded-xl focus:outline-none focus:border-primary text-on-surface font-medium">
          <option>Hoy • Ahora (En vivo)</option>
          <option>Ayer • Turno Tarde (24 Oct)</option>
          <option>Ayer • Turno Mañana (24 Oct)</option>
        </select>
      </div>

      {/* Physical Receipt Batch */}
      <div className="flex flex-col bg-surface-container-low rounded-2xl p-4 shadow-sm border border-surface-variant/20 gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="text-primary w-5 h-5" />
            <span className="font-bold text-on-surface text-sm">Lote de Boletas Físicas</span>
          </div>
          <span className="text-[10px] bg-primary/10 text-primary px-2 py-1 rounded-md font-bold uppercase tracking-wide">
            Lote #04
          </span>
        </div>
        <div className="flex items-center gap-2">
          <input
            className="flex-1 bg-surface-container-lowest border border-surface-variant/30 px-3 py-2.5 rounded-xl text-sm focus:outline-none"
            placeholder="# Boleta (ej. B-4892)"
            type="text"
          />
          <button className="px-3 py-2.5 rounded-xl bg-surface-variant/30 text-on-surface font-bold text-sm flex items-center gap-1.5 active:scale-95">
            <ScanLine className="w-4 h-4" /> Escanear
          </button>
        </div>
      </div>
    </div>
  );
}
