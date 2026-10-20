// POS

export type OrderStatus = 'pending' | 'prep' | 'ready';

export interface OrderItem {
  id: string;
  quantity: number;
  name: string;
  details?: string;
  modifications?: string;
  checked?: boolean;
}

export interface Order {
  id: string;
  displayId: string;
  customerName: string;
  customerPhone: string;
  status: OrderStatus;
  timeAgo: string;
  deliveryType: 'pickup' | 'table' | 'scheduled';
  deliveryDetail: string;
  items: OrderItem[];
}

// SALES

export type SaleMode = 'single' | 'batch';
export type PaymentMethod = 'cash' | 'card' | 'transfer';

export interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  details?: string;
}

export interface QuickProduct {
  id: string;
  name: string;
  price: number;
  tag: string;
  tagColor?: string;
  img: string;
}

// DASHBOARD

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
