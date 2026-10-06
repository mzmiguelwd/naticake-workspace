import { LineChart as ChartIcon, Zap, Clock } from "lucide-react";

export function WeeklyTrendChart() {
  const chartData = [
    { day: "Lun", val: 61, label: "$180k" },
    { day: "Mar", val: 56, label: "$165k" },
    { day: "Mié", val: 71, label: "$210k" },
    { day: "Jue", val: 66, label: "$195k" },
    { day: "Vie", val: 88, label: "$260k" },
    { day: "Sáb", val: 100, label: "$295k", peak: true },
    { day: "Dom", val: 60, label: "$177k" },
  ];

  return (
    <div className="bg-surface-container-lowest p-space-md rounded-2xl shadow-sm flex flex-col gap-space-md">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-headline-sm font-semibold text-on-surface">
            Ventas Semanales
          </h2>
          <p className="font-label-sm text-on-surface-variant">
            Comportamiento diario de ingresos
          </p>
        </div>
        <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container text-primary font-label-sm font-semibold">
          <ChartIcon className="w-4 h-4" /> Pico: Sáb
        </div>
      </div>

      <div className="pt-4 pb-2 px-1 h-44">
        <div className="h-full flex items-end justify-between gap-2">
          {chartData.map((col) => (
            <div
              key={col.day}
              className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group cursor-pointer"
            >
              <span
                className={`font-label-sm text-[10px] ${col.peak ? "text-primary font-bold opacity-100" : "text-on-surface-variant opacity-0 group-hover:opacity-100"} transition-opacity`}
              >
                {col.label}
              </span>
              <div
                className={`w-full rounded-t-lg transition-all duration-300 ${col.peak ? "bg-primary-container shadow-sm" : "bg-surface-container-high group-hover:bg-primary-container"}`}
                style={{ height: `${col.val}%` }}
              ></div>
              <span
                className={`font-label-sm ${col.peak ? "text-primary font-bold" : "text-on-surface-variant"}`}
              >
                {col.day}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 pt-2 bg-surface-container-low p-2.5 rounded-xl">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-surface-container-lowest flex items-center justify-center text-primary shrink-0">
            <Zap className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="font-label-sm text-[11px] text-on-surface-variant block truncate">
              Día más fuerte
            </span>
            <span className="font-body-md-bold text-on-surface truncate block">
              Sábado (+35%)
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-surface-container-lowest flex items-center justify-center text-secondary shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="font-label-sm text-[11px] text-on-surface-variant block truncate">
              Horario pico
            </span>
            <span className="font-body-md-bold text-on-surface truncate block">
              16:30 - 18:30
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
