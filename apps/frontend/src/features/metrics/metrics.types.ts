export type Period = 'Hoy' | 'Esta Semana' | 'Este Mes';

export interface KPI {
  value: number;
  label: string;
  trend: number; // Porcentaje positivo o negativo
  trendLabel: string;
}

export interface TopProduct {
  id: string;
  name: string;
  rank: number;
  unitsSold: number;
  revenue: number;
  catalogShare: number;
  image: string;
  isSpecial?: boolean;
}
