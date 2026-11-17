import { CalendarClock, FileSpreadsheet, Layers, Receipt, ScanLine, History } from 'lucide-react';

export function ManualEntryTab() {
  return (
    <div className="flex flex-col gap-5 px-4 py-4 animate-in fade-in slide-in-from-right-2 duration-300">
      {/* Header Informativo */}
      <div className="bg-surface-container-lowest rounded-2xl p-4 border border-surface-variant/20 shadow-sm">
        <h2 className="text-base font-bold text-on-surface flex items-center gap-2">
          <History className="w-5 h-5 text-primary" /> Registro Diferido
        </h2>
        <p className="text-sm text-on-surface-variant mt-1">
          Ingresa ventas que ya ocurrieron para mantener la contabilidad al día.
        </p>
      </div>

      {/* 1. Selector de Turno/Fecha */}
      <section className="flex flex-col bg-surface-container-lowest rounded-2xl p-5 shadow-sm border border-surface-variant/20 gap-4">
        <div className="flex items-center gap-2 border-b border-surface-variant/20 pb-3">
          <CalendarClock className="text-primary w-5 h-5" />
          <h3 className="font-bold text-on-surface text-sm">Paso 1: Fecha de imputación</h3>
        </div>

        <div>
          <label className="text-xs font-semibold text-on-surface-variant block mb-1.5">
            Selecciona el turno al que pertenece la venta:
          </label>
          <select className="w-full bg-surface border border-surface-variant/40 text-sm p-3 rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary text-on-surface font-medium shadow-sm cursor-pointer appearance-none">
            <option>Ayer • Turno Tarde (24 Oct) - Cerrado</option>
            <option>Ayer • Turno Mañana (24 Oct) - Cerrado</option>
            <option>Hoy • Fecha Personalizada...</option>
          </select>
        </div>
      </section>

      {/* 2. Opciones de Ingreso */}
      <section className="flex flex-col gap-4">
        <h3 className="font-bold text-on-surface text-sm px-1">Paso 2: Método de ingreso</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Opción A: Ingreso Manual 1 a 1 (Lleva al LiveCheckout pero con otra fecha) */}
          <button className="flex flex-col items-start gap-3 bg-surface-container-lowest rounded-2xl p-5 border border-surface-variant/30 shadow-sm hover:border-primary/50 hover:shadow-md transition-all active:scale-[0.98] text-left">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Receipt className="w-5 h-5 text-primary" />
            </div>
            <div>
              <span className="block font-bold text-on-surface text-sm">
                Registrar Pedido Pasado
              </span>
              <span className="block text-xs text-on-surface-variant mt-1">
                Abre el catálogo para ingresar los productos de una venta individual atrasada.
              </span>
            </div>
          </button>

          {/* Opción B: Lote de Boletas Físicas */}
          <div className="flex flex-col bg-surface-container-lowest rounded-2xl p-5 shadow-sm border border-surface-variant/30 gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="text-tertiary w-5 h-5" />
                <span className="font-bold text-on-surface text-sm">Escanear Boletas Físicas</span>
              </div>
              <span className="text-[10px] bg-tertiary/10 text-tertiary px-2 py-1 rounded-md font-bold uppercase tracking-wide">
                Lote Activo
              </span>
            </div>

            <p className="text-xs text-on-surface-variant leading-relaxed">
              Ingresa rápidamente el código de múltiples boletas físicas para registrarlas en
              bloque.
            </p>

            <div className="flex items-center gap-2 mt-2">
              <input
                className="flex-1 bg-surface border border-surface-variant/40 px-3 py-2.5 rounded-xl text-sm focus:outline-none focus:border-tertiary focus:ring-1 focus:ring-tertiary shadow-sm"
                placeholder="Ej. B-4892"
                type="text"
              />
              <button className="px-4 py-2.5 rounded-xl bg-tertiary text-on-primary font-bold text-sm flex items-center gap-1.5 active:scale-95 shadow-sm transition-all hover:bg-tertiary/90">
                <ScanLine className="w-4 h-4" /> Agregar
              </button>
            </div>
          </div>

          {/* Opción C: Carga Masiva (Ej: Cierre de caja en un Excel) */}
          <button className="flex flex-col items-start gap-3 bg-surface-container-lowest rounded-2xl p-5 border border-surface-variant/30 shadow-sm hover:border-primary/50 hover:shadow-md transition-all active:scale-[0.98] text-left">
            <div className="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <span className="block font-bold text-on-surface text-sm">
                Carga Masiva (Consolidado)
              </span>
              <span className="block text-xs text-on-surface-variant mt-1">
                Ingresa el monto total de ventas de un día sin detallar productos individuales (solo
                para contabilidad).
              </span>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
}
