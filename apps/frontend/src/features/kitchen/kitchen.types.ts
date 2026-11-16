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
