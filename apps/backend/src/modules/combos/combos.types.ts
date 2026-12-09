export interface ComboDto {
  id: string;
  name: string;
  description: string | null;
  /** Fixed discount in COP applied once per combo unit. */
  discountAmount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
