import { useState } from 'react';
import { RefreshCw, Calendar, ChevronRight, Download, Flag } from 'lucide-react';

import type { Period, TopProduct } from './../../types/index';
import { KpiSummary } from './components/KpiSummary';
import { WeeklyTrendChart } from './components/WeeklyTrendChart';
import { TopProductCard } from './components/TopProductCard';

// Data simulada adaptada a Naticake (Galletas predefinidas)
const TOP_PRODUCTS: TopProduct[] = [
  {
    id: '1',
    rank: 1,
    name: 'Galleta Choco Chips Clásica',
    unitsSold: 145,
    revenue: 652500,
    catalogShare: 44,
    isSpecial: false,
    image: 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=150',
  },
  {
    id: '2',
    rank: 2,
    name: 'Galleta Red Velvet Rellena',
    unitsSold: 92,
    revenue: 478400,
    catalogShare: 32,
    isSpecial: false,
    image: 'https://images.unsplash.com/photo-1618923850107-d1a234d7a73a?w=150',
  },
  {
    id: '3',
    rank: 3,
    name: 'Galleta Doble Chocolate',
    unitsSold: 48,
    revenue: 230400,
    catalogShare: 15,
    isSpecial: false,
    image: 'https://images.unsplash.com/photo-1606822299863-1250f2fb1962?w=150',
  },
  {
    id: '4',
    rank: 4,
    name: 'Galleta Macadamia Especial',
    unitsSold: 24,
    revenue: 132000,
    catalogShare: 9,
    isSpecial: true,
    image: '',
  },
];

export function MetricsView() {
  const [activePeriod, setActivePeriod] = useState<Period>('Esta Semana');

  return (
    <div className="flex flex-col w-full px-4 pb-24 gap-6 pt-4 bg-surface min-h-full">
      {/* 1. Header Contextual (Layout corregido) */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="px-2 py-1 rounded-md bg-secondary/10 text-secondary text-[10px] font-bold tracking-wide uppercase whitespace-nowrap">
              Vista Propietaria
            </span>
            <span className="text-[11px] text-on-surface-variant font-medium flex items-center gap-1">
              <RefreshCw className="w-3 h-3 text-tertiary" /> hace 2 min
            </span>
          </div>
          <button
            aria-label="Actualizar datos"
            className="p-2 rounded-full bg-surface-variant/20 text-on-surface-variant hover:bg-surface-variant/30 active:scale-95 transition-all"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-on-surface leading-tight">
            Rendimiento del Negocio
          </h1>
          <p className="text-sm text-on-surface-variant mt-0.5">
            Métricas clave y ritmo de venta en tiempo real
          </p>
        </div>
      </div>

      {/* 2. Selector de Tiempo */}
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-surface-variant/20 border border-surface-variant/30 rounded-xl">
          {['Hoy', 'Esta Semana', 'Este Mes'].map((period) => (
            <button
              key={period}
              onClick={() => setActivePeriod(period as Period)}
              className={`py-2 text-center rounded-lg text-sm transition-all ${
                activePeriod === period
                  ? 'bg-surface text-primary font-bold shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface font-medium'
              }`}
            >
              {period}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between px-1">
          <span className="text-xs text-on-surface-variant flex items-center gap-1.5 font-medium">
            <Calendar className="w-3.5 h-3.5" /> Del 18 al 24 de Octubre
          </span>
          <span className="text-xs text-primary font-bold">vs. Semana anterior</span>
        </div>
      </div>

      {/* 3. Módulos Extraídos */}
      <KpiSummary />
      <WeeklyTrendChart />

      {/* 4. Top Productos (Ranking) */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between px-1">
          <div>
            <h2 className="text-lg font-bold text-on-surface leading-tight">Top Galletas</h2>
            <span className="text-xs text-on-surface-variant font-medium">
              Ranking por recaudación
            </span>
          </div>
          <button className="text-sm text-primary font-bold flex items-center hover:underline">
            Ver reporte <ChevronRight className="w-4 h-4 ml-0.5" />
          </button>
        </div>

        <div className="flex flex-col gap-3">
          {TOP_PRODUCTS.map((prod) => (
            <TopProductCard key={prod.id} product={prod} />
          ))}
        </div>
      </div>

      {/* 5. Acciones Finales */}
      <div className="flex flex-col gap-3 mt-2">
        <button className="w-full h-12 rounded-xl bg-surface-variant/20 border border-surface-variant/30 text-on-surface text-sm font-bold flex items-center justify-center gap-2 active:scale-95 transition-all">
          <Download className="w-4 h-4 text-primary" /> Descargar Reporte PDF
        </button>
        <button className="w-full h-12 rounded-xl bg-primary/10 text-primary text-sm font-bold flex items-center justify-center gap-2 active:scale-95 transition-all">
          <Flag className="w-4 h-4" /> Configurar Metas Semanales
        </button>
      </div>
    </div>
  );
}
