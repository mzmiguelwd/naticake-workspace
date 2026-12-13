export type EventStatus = 'ACTIVE' | 'CLOSED';

export interface EventItem {
  id: string;
  name: string;
  location: string | null;
  notes: string | null;
  imageUrl: string | null;
  startsAt: string;
  endsAt: string;
  status: EventStatus;
  createdAt: string;
  updatedAt: string;
  totalSales: number;
  totalPaid: number;
  pendingBalance: number;
  _count: {
    orders: number;
  };
}

export interface CreateEventInput {
  name: string;
  location?: string | null;
  notes?: string | null;
  /** New photo as a data URL, or null to remove it; leave it out to keep the current one. */
  image?: string | null;
  startsAt: string;
  endsAt: string;
  status?: EventStatus;
}

export interface UpdateEventInput {
  name?: string;
  location?: string | null;
  notes?: string | null;
  /** New photo as a data URL, or null to remove it; leave it out to keep the current one. */
  image?: string | null;
  startsAt?: string;
  endsAt?: string;
  status?: EventStatus;
}
