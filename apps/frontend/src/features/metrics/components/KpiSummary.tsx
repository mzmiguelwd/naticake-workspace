import { DollarSign, TrendingUp, Receipt, ShoppingBasket } from 'lucide-react';

export function KpiSummary() {
  return (
    <div className="grid grid-cols-2 gap-3">
      {/* Ventas Netas */}
      <div className="col-span-2 bg-surface-container-lowest p-4 rounded-2xl shadow-sm border border-surface-variant/20 relative overflow-hidden flex flex-col justify-between">
        <div className="absolute -right-6 -bottom-6 w-28 h-28 rounded-full bg-primary/5 pointer-events-none"></div>
        <div className="flex items-start justify-between relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-surface-variant/20 flex items-center justify-center text-primary">
              <DollarSign className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-on-surface-variant uppercase tracking-wider font-bold">
                Ventas Netas
              </span>
              <span className="text-xs text-tertiary font-bold flex items-center gap-1 mt-0.5">
                <TrendingUp className="w-3.5 h-3.5" /> +14.8%
              </span>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-md bg-tertiary/10 text-tertiary text-[10px] font-bold uppercase tracking-wide">
            Meta 92%
          </span>
        </div>
        <div className="mt-4 flex items-end justify-between relative z-10">
          <div>
            <span className="text-3xl text-on-surface font-bold tracking-tight leading-none block">
              $1.482.500
            </span>
            <span className="text-xs text-on-surface-variant font-medium block mt-1.5">
              +$191.000 vs. ciclo previo
            </span>
          </div>
          {/* Mini gráfico de barras */}
          <div className="w-16 h-8 flex items-end gap-1 opacity-80">
            {[20, 30, 40, 60, 100].map((h, i) => (
              <div
                key={i}
                className={`w-2.5 rounded-t-sm bg-primary ${h === 100 ? '' : 'opacity-40'}`}
                style={{ height: `${h}%` }}
              ></div>
            ))}
          </div>
        </div>
      </div>

      {/* Pedidos Totales */}
      <div className="bg-surface-container-lowest p-4 rounded-2xl shadow-sm border border-surface-variant/20 flex flex-col justify-between">
        <div className="flex items-center justify-between mb-3">
          <div className="w-8 h-8 rounded-lg bg-surface-variant/20 flex items-center justify-center text-secondary">
            <Receipt className="w-4 h-4" />
          </div>
          <span className="px-1.5 py-0.5 rounded-md bg-surface-variant/30 text-tertiary text-[10px] font-bold">
            +8.2%
          </span>
        </div>
        <div>
          <span className="text-xs text-on-surface-variant font-medium block">Total Pedidos</span>
          <span className="text-xl font-bold text-on-surface leading-none block mt-1">184</span>
          <span className="text-[11px] text-on-surface-variant font-medium block mt-1">
            26 prom./día
          </span>
        </div>
      </div>

      {/* Ticket Promedio */}
      <div className="bg-surface-container-lowest p-4 rounded-2xl shadow-sm border border-surface-variant/20 flex flex-col justify-between">
        <div className="flex items-center justify-between mb-3">
          <div className="w-8 h-8 rounded-lg bg-surface-variant/20 flex items-center justify-center text-primary">
            <ShoppingBasket className="w-4 h-4" />
          </div>
          <span className="px-1.5 py-0.5 rounded-md bg-surface-variant/30 text-tertiary text-[10px] font-bold">
            +4.5%
          </span>
        </div>
        <div>
          <span className="text-xs text-on-surface-variant font-medium block">Ticket Promedio</span>
          <span className="text-xl font-bold text-on-surface leading-none block mt-1">$8.057</span>
          <span className="text-[11px] text-on-surface-variant font-medium block mt-1">
            2.8 galletas/ord.
          </span>
        </div>
      </div>

      {/* Desglose de Canales */}
      <div className="col-span-2 bg-surface-container-lowest p-4 rounded-2xl shadow-sm border border-surface-variant/20 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-on-surface-variant uppercase font-bold tracking-wide">
            Medios de Pago & Margen
          </span>
          <span className="px-2 py-0.5 rounded-md bg-surface-variant/30 text-on-surface text-[10px] font-bold">
            68% Margen Bruto
          </span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-surface-variant/20 flex overflow-hidden">
          <div className="bg-primary h-full" style={{ width: '77%' }}></div>
          <div className="bg-secondary h-full" style={{ width: '23%' }}></div>
        </div>
        <div className="flex items-center justify-between text-xs font-medium pt-1">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-primary"></span>
            <span className="text-on-surface">Digital: $1.142.300</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-secondary"></span>
            <span className="text-on-surface-variant">Efectivo: $340.200</span>
          </div>
        </div>
      </div>
    </div>
  );
}
