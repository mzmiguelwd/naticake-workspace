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
