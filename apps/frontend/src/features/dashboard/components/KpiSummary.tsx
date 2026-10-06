import { DollarSign, TrendingUp, Receipt, ShoppingBasket } from "lucide-react";

export function KpiSummary() {
  return (
    <div className="grid grid-cols-2 gap-space-sm">
      {/* Ventas Totales (Destacada col-span-2) */}
      <div className="col-span-2 bg-surface-container-lowest p-space-md rounded-2xl shadow-sm relative overflow-hidden flex flex-col justify-between">
        <div className="absolute -right-6 -bottom-6 w-28 h-28 rounded-full bg-primary/5 pointer-events-none"></div>
        <div className="flex items-start justify-between relative z-10">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-surface-container flex items-center justify-center text-primary">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <span className="font-label-sm text-on-surface-variant uppercase tracking-wider block font-semibold">
                Ventas Netas
              </span>
              <span className="font-label-sm text-tertiary font-semibold flex items-center gap-0.5">
                <TrendingUp className="w-3.5 h-3.5" /> +14.8%
              </span>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-tertiary-fixed text-on-tertiary-fixed font-label-sm font-bold shadow-xs">
            Meta 92%
          </span>
        </div>
        <div className="mt-space-md flex items-baseline justify-between relative z-10">
          <div>
            <span className="font-numeral-display text-on-surface font-bold tracking-tight">
              $1.482.500
            </span>
            <span className="font-label-sm text-on-surface-variant block mt-0.5">
              +$191.000 vs. ciclo previo
            </span>
          </div>
          <div className="w-16 h-8 flex items-end gap-1">
            {[20, 30, 40, 60, 100].map((h, i) => (
              <div
                key={i}
                className={`w-2.5 rounded-t bg-primary ${h === 100 ? "" : "opacity-" + h}`}
                style={{ height: `${h}%` }}
              ></div>
            ))}
          </div>
        </div>
      </div>

      {/* Pedidos Totales */}
      <div className="bg-surface-container-lowest p-space-md rounded-2xl shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <div className="w-9 h-9 rounded-xl bg-surface-container flex items-center justify-center text-secondary">
            <Receipt className="w-5 h-5" />
          </div>
          <span className="px-1.5 py-0.5 rounded-full bg-surface-container-high text-tertiary font-label-sm font-bold flex items-center">
            +8.2%
          </span>
        </div>
        <div className="mt-3">
          <span className="font-label-sm text-on-surface-variant block">
            Total Pedidos
          </span>
          <span className="font-headline-md font-bold text-on-surface leading-tight mt-0.5 block">
            184
          </span>
          <span className="font-label-sm text-on-surface-variant truncate block mt-0.5">
            26 prom./día
          </span>
        </div>
      </div>

      {/* Ticket Promedio */}
      <div className="bg-surface-container-lowest p-space-md rounded-2xl shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <div className="w-9 h-9 rounded-xl bg-surface-container flex items-center justify-center text-primary">
            <ShoppingBasket className="w-5 h-5" />
          </div>
          <span className="px-1.5 py-0.5 rounded-full bg-surface-container-high text-tertiary font-label-sm font-bold flex items-center">
            +4.5%
          </span>
        </div>
        <div className="mt-3">
          <span className="font-label-sm text-on-surface-variant block">
            Ticket Promedio
          </span>
          <span className="font-headline-md font-bold text-on-surface leading-tight mt-0.5 block">
            $8.057
          </span>
          <span className="font-label-sm text-on-surface-variant truncate block mt-0.5">
            1.8 postres/ord.
          </span>
        </div>
      </div>

      {/* Desglose de Canales */}
      <div className="col-span-2 bg-surface-container-lowest p-space-md rounded-2xl shadow-sm flex flex-col gap-space-sm">
        <div className="flex items-center justify-between">
          <span className="font-label-sm text-on-surface-variant uppercase font-semibold tracking-wide">
            Medios de Pago & Margen
          </span>
          <span className="px-2 py-0.5 rounded-full bg-surface-container text-on-surface font-label-sm font-bold">
            68% Margen Bruto
          </span>
        </div>
        <div className="w-full h-3 rounded-full bg-surface-container flex overflow-hidden">
          <div
            className="bg-primary h-full rounded-l-full"
            style={{ width: "77%" }}
          ></div>
          <div
            className="bg-secondary-container h-full rounded-r-full"
            style={{ width: "23%" }}
          ></div>
        </div>
        <div className="flex items-center justify-between font-label-sm pt-0.5">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-primary"></span>
            <span className="text-on-surface font-medium">
              Digital (77%): $1.142.300
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-secondary-container"></span>
            <span className="text-on-surface-variant">Efectivo: $340.200</span>
          </div>
        </div>
      </div>
    </div>
  );
}
