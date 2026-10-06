import { useState } from "react";
import {
  RefreshCw,
  Calendar,
  ChevronRight,
  Download,
  Flag,
} from "lucide-react";
import type { Period, TopProduct } from "../../../types/index";

// Componentes modulares
import { KpiSummary } from "../components/KpiSummary";
import { WeeklyTrendChart } from "../components/WeeklyTrendChart";
import { TopProductCard } from "../components/TopProductCard";

// Mock Data
const TOP_PRODUCTS: TopProduct[] = [
  {
    id: "1",
    rank: 1,
    name: "Tarta Frutos Rojos",
    unitsSold: 48,
    revenue: 696000,
    catalogShare: 47,
    image: "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=150",
    isSpecial: false,
  },
  {
    id: "2",
    rank: 2,
    name: "Torta Chocolate 70%",
    unitsSold: 32,
    revenue: 576000,
    catalogShare: 39,
    image: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=150",
    isSpecial: false,
  },
  {
    id: "3",
    rank: 3,
    name: "Alfajor Artesanal DDL",
    unitsSold: 96,
    revenue: 230400,
    catalogShare: 16,
    image: "https://images.unsplash.com/photo-1621644793740-1a1b418b7631?w=150",
    isSpecial: false,
  },
  {
    id: "4",
    rank: 4,
    name: "Cheesecake Maracuyá",
    unitsSold: 38,
    revenue: 159600,
    catalogShare: 11,
    image: "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=150",
    isSpecial: false,
  },
  {
    id: "5",
    rank: 5,
    name: "Carrot Cake Especial",
    unitsSold: 29,
    revenue: 110200,
    catalogShare: 8,
    image: "",
    isSpecial: true,
  },
];

export function DashboardView() {
  const [activePeriod, setActivePeriod] = useState<Period>("Esta Semana");

  return (
    <div className="flex flex-col w-full px-margin-mobile pb-space-xl gap-space-md pt-space-xs">
      {/* 1. Header Contextual */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label-sm font-semibold tracking-wide">
              VISTA PROPIETARIA
            </span>
            <span className="font-label-sm text-on-surface-variant flex items-center gap-1">
              <RefreshCw className="w-3.5 h-3.5 text-tertiary" /> Sincronizado
              hace 2 min
            </span>
          </div>
          <button
            aria-label="Actualizar datos"
            className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-on-surface hover:bg-surface-container-high active:scale-95 transition-all"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
        <h1 className="text-headline-lg-mobile font-semibold tracking-tight mt-1 text-on-surface">
          Rendimiento del Negocio
        </h1>
        <p className="text-body-md text-on-surface-variant">
          Métricas clave y ritmo de venta en tiempo real
        </p>
      </div>

      {/* 2. Selector de Tiempo */}
      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-surface-container rounded-xl">
          {["Hoy", "Esta Semana", "Este Mes"].map((period) => (
            <button
              key={period}
              onClick={() => setActivePeriod(period as Period)}
              className={`py-2 text-center rounded-lg font-label-md transition-all ${activePeriod === period ? "bg-primary-container text-on-primary font-bold shadow-sm" : "text-on-surface-variant hover:text-on-surface"}`}
            >
              {period}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between px-1">
          <span className="font-label-sm text-on-surface-variant flex items-center gap-1">
            <Calendar className="w-4 h-4" /> Del 18 al 24 de Octubre
          </span>
          <span className="font-label-sm text-primary font-medium">
            vs. Semana anterior
          </span>
        </div>
      </div>

      {/* 3. Módulos Extraídos */}
      <KpiSummary />
      <WeeklyTrendChart />

      {/* 4. Top Productos (Ranking) */}
      <div className="flex flex-col gap-space-sm">
        <div className="flex items-center justify-between px-1">
          <div>
            <h2 className="font-headline-sm font-semibold text-on-surface">
              Top Postres & Tortas
            </h2>
            <span className="font-label-sm text-on-surface-variant">
              Ranking por recaudación semanal
            </span>
          </div>
          <button className="font-label-sm text-primary font-semibold flex items-center hover:underline">
            Ver reporte <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col gap-2">
          {TOP_PRODUCTS.map((prod) => (
            <TopProductCard key={prod.id} product={prod} />
          ))}
        </div>
      </div>

      {/* 5. Acciones Finales */}
      <div className="flex flex-col gap-2 pt-2">
        <button className="w-full h-13 py-3.5 px-4 rounded-xl bg-surface-container text-on-surface font-label-lg font-semibold flex items-center justify-center gap-2 hover:bg-surface-container-high transition-colors active:scale-95 shadow-sm">
          <Download className="w-5 h-5 text-primary" /> Descargar Reporte PDF
        </button>
        <button className="w-full h-13 py-3.5 px-4 rounded-xl bg-surface-container-lowest text-primary font-label-lg font-semibold flex items-center justify-center gap-2 hover:bg-surface-container-low transition-colors active:scale-95 shadow-sm">
          <Flag className="w-5 h-5" /> Configurar Metas Semanales
        </button>
      </div>
    </div>
  );
}
