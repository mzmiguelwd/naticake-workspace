import { LineChart as ChartIcon, Zap, Clock } from 'lucide-react';

export function WeeklyTrendChart() {
  const chartData = [
    { day: 'Lun', val: 61, label: '$180k' },
    { day: 'Mar', val: 56, label: '$165k' },
    { day: 'Mié', val: 71, label: '$210k' },
    { day: 'Jue', val: 66, label: '$195k' },
    { day: 'Vie', val: 88, label: '$260k' },
    { day: 'Sáb', val: 100, label: '$295k', peak: true },
    { day: 'Dom', val: 60, label: '$177k' },
  ];

  return (
    <div className="bg-surface-container-lowest p-4 rounded-2xl shadow-sm border border-surface-variant/20 flex flex-col gap-4">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-base font-bold text-on-surface">Ventas Semanales</h2>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            Comportamiento diario
          </p>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-primary/10 text-primary text-[10px] font-bold uppercase tracking-wide">
          <ChartIcon className="w-3.5 h-3.5" /> Pico: Sáb
        </div>
      </div>

      <div className="pt-2 pb-1 px-1 h-40">
        <div className="h-full flex items-end justify-between gap-2">
          {chartData.map((col) => (
            <div
              key={col.day}
              className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group cursor-pointer"
            >
              <span
                className={`text-[9px] font-bold transition-opacity ${col.peak ? 'text-primary opacity-100' : 'text-on-surface-variant opacity-0 group-hover:opacity-100'}`}
              >
                {col.label}
              </span>
              <div
                className={`w-full rounded-t-md transition-all duration-300 ${col.peak ? 'bg-primary shadow-sm' : 'bg-surface-variant/40 group-hover:bg-primary/40'}`}
                style={{ height: `${col.val}%` }}
              ></div>
              <span
                className={`text-[10px] font-bold ${col.peak ? 'text-primary' : 'text-on-surface-variant'}`}
              >
                {col.day}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 pt-4 border-t border-surface-variant/20">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-surface-variant/20 flex items-center justify-center text-primary shrink-0">
            <Zap className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] text-on-surface-variant uppercase tracking-wider font-bold block truncate mb-0.5">
              Día más fuerte
            </span>
            <span className="text-sm text-on-surface font-bold truncate block leading-none">
              Sábado (+35%)
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-surface-variant/20 flex items-center justify-center text-secondary shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] text-on-surface-variant uppercase tracking-wider font-bold block truncate mb-0.5">
              Horario pico
            </span>
            <span className="text-sm text-on-surface font-bold truncate block leading-none">
              16:30 - 18:30
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
