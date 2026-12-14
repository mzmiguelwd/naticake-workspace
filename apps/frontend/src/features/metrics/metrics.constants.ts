import type { MetricsPreset, SalesGroupBy } from './metrics.types';

/** One tab today; the bar keeps room for more reports (customers, kitchen times). */
export type MetricsTab = 'sales';
export const METRICS_TAB_IDS: readonly MetricsTab[] = ['sales'];
export const DEFAULT_METRICS_TAB: MetricsTab = 'sales';
export const METRICS_TAB_PARAM = 'tab';
export const METRICS_TAB_LABELS: Record<MetricsTab, string> = { sales: 'Ventas' };

export const PRESET_OPTIONS: { value: MetricsPreset; label: string }[] = [
  { value: 'day', label: 'Día' },
  { value: 'week', label: 'Semana' },
  { value: 'month', label: 'Mes' },
  { value: 'custom', label: 'Rango' },
];

export const GROUP_OPTIONS: { value: SalesGroupBy; label: string }[] = [
  { value: 'day', label: 'Por día' },
  { value: 'week', label: 'Por semana' },
  { value: 'month', label: 'Por mes' },
];

export type ProductSortMode = 'units' | 'revenue';
export const PRODUCT_SORT_OPTIONS: { value: ProductSortMode; label: string }[] = [
  { value: 'units', label: 'Unidades' },
  { value: 'revenue', label: 'Ingresos' },
];

/** Bars never shrink below this share of the track, so small values stay visible. */
export const MIN_PRODUCT_BAR_PCT = 8;
export const MIN_PAYMENT_BAR_PCT = 4;

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

/** Métricas (Spanish copy). */
export const METRICS_MESSAGES = {
  title: 'Métricas',
  subtitle: 'Resumen de ventas, recaudo, productos, combos y eventos.',
  tabsLabel: 'Secciones de métricas',
  loading: 'Cargando métricas',
  loadFailed: 'No pudimos cargar las métricas en este momento.',
  period: {
    label: 'Seleccionar periodo de métricas',
    refresh: 'Actualizar métricas',
    previousDay: 'Día anterior',
    nextDay: 'Día siguiente',
    selectedDay: 'Fecha seleccionada',
    previousWeek: 'Semana anterior',
    nextWeek: 'Semana siguiente',
    previousMonth: 'Mes anterior',
    nextMonth: 'Mes siguiente',
    selectedMonth: 'Mes seleccionado',
    from: 'Desde',
    to: 'Hasta',
  },
  kpis: {
    sold: 'Total vendido',
    net: (net: string) => `Neto: ${net}`,
    netWithDelivery: (net: string, fees: string) => `Neto: ${net} · Dom: ${fees}`,
    collected: 'Recaudado',
    collectedPct: (pct: number) => `${pct}% del total vendido`,
    pending: 'Por cobrar',
    discounts: (amount: string) => `Descuentos: ${amount}`,
    pendingHint: 'Saldo pendiente en pedidos',
    orders: 'Pedidos',
    avgTicket: (amount: string) => `Ticket prom: ${amount}`,
    cancelled: (count: number) => `${count} anul.`,
  },
  series: {
    title: 'Evolución de ventas',
    hint: 'Ventas netas en hora de Colombia',
    groupLabel: 'Agrupar ventas por periodo',
    deliveryFees: (amount: string) => `Domicilios: ${amount}`,
    empty: 'No hay ventas registradas en este periodo.',
  },
  products: {
    title: (count: number) => `Productos vendidos (${count})`,
    sortLabel: 'Ordenar productos vendidos',
    empty: 'Sin productos vendidos en este rango.',
    units: (units: number) => `${units} ${plural(units, 'ud', 'uds')}`,
  },
  combos: {
    title: 'Combos vendidos',
    empty: 'Sin combos vendidos en este rango.',
    combo: 'Combo',
    units: 'Unidades',
    discount: 'Descuento',
  },
  channels: {
    title: 'Ventas por canal y eventos',
    empty: 'Sin pedidos en este periodo.',
    event: 'Evento',
    store: 'Tienda',
    whatsapp: 'WhatsApp',
    sold: 'Vendido:',
    pending: 'Por cobrar:',
  },
  payments: {
    title: 'Recaudo por método de pago',
    empty: 'Sin pagos confirmados en este periodo.',
  },
  categories: {
    title: 'Ventas por categoría',
    empty: 'Sin categorías vendidas en este rango.',
    category: 'Categoría',
    units: 'Uds',
    gross: 'Bruto',
    share: '%',
  },
  discounts: { title: 'Descuentos por motivo' },
  orders: (count: number) => `${count} ${plural(count, 'pedido', 'pedidos')}`,
  paymentsCount: (count: number) => `${count} ${plural(count, 'pago', 'pagos')}`,
} as const;
