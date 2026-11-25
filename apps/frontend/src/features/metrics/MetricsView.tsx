import { useState } from 'react';
import { Calendar, ChevronRight, Download, Flag, RefreshCw } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { FilterPills } from '../../components/ui/FilterPills';
import { PageHeader } from '../../components/ui/PageHeader';
import { KpiSummary } from './components/KpiSummary';
import { TopProductCard } from './components/TopProductCard';
import { WeeklyTrendChart } from './components/WeeklyTrendChart';
import type { Period, TopProduct } from './metrics.types';

const PERIOD_OPTIONS: { value: Period; label: string }[] = [
  { value: 'Hoy', label: 'Hoy' },
  { value: 'Esta Semana', label: 'Esta Semana' },
  { value: 'Este Mes', label: 'Este Mes' },
];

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
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 pb-24">
      <PageHeader
        title="Rendimiento del Negocio"
        description="Métricas clave y ritmo de venta en tiempo real."
        actions={
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 text-[11px] font-medium text-on-surface-variant">
              <RefreshCw className="h-3 w-3 text-tertiary" aria-hidden="true" />
              hace 2 min
            </span>
            <button
              type="button"
              aria-label="Actualizar datos"
              className="rounded-full bg-surface-variant/20 p-2 text-on-surface-variant transition-all hover:bg-surface-variant/30 active:scale-95"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        }
      />

      {/* Selector de tiempo */}
      <div className="flex flex-col gap-3">
        <FilterPills
          options={PERIOD_OPTIONS}
          value={activePeriod}
          onChange={setActivePeriod}
          ariaLabel="Filtrar métricas por periodo"
        />
        <div className="flex items-center justify-between px-1">
          <span className="flex items-center gap-1.5 text-xs font-medium text-on-surface-variant">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" /> Del 18 al 24 de Octubre
          </span>
          <span className="text-xs font-bold text-primary">vs. Semana anterior</span>
        </div>
      </div>

      {/* Módulos de métricas */}
      <KpiSummary />
      <WeeklyTrendChart />

      {/* Top Productos */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between px-1">
          <div>
            <h2 className="text-lg font-bold leading-tight text-on-surface">Top Galletas</h2>
            <span className="text-xs font-medium text-on-surface-variant">
              Ranking por recaudación
            </span>
          </div>
          <button
            type="button"
            className="flex items-center text-sm font-bold text-primary hover:underline"
          >
            Ver reporte <ChevronRight className="ml-0.5 h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-3">
          {TOP_PRODUCTS.map((prod) => (
            <TopProductCard key={prod.id} product={prod} />
          ))}
        </div>
      </div>

      {/* Acciones finales */}
      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <Button variant="secondary" icon={Download} className="h-12 w-full">
          Descargar Reporte PDF
        </Button>
        <Button variant="soft" icon={Flag} className="h-12 w-full">
          Configurar Metas Semanales
        </Button>
      </div>
    </div>
  );
}
