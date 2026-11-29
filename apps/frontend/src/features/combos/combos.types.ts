export interface ComboItem {
  id: string;
  name: string;
  description: string | null;
  discountAmount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateComboPayload {
  name: string;
  description?: string | null;
  discountAmount: number;
  isActive?: boolean;
}

export interface UpdateComboPayload {
  name?: string;
  description?: string | null;
  discountAmount?: number;
  isActive?: boolean;
}
