import type { FilterSelectOption } from '../../../../components/ui/FilterSelect';
import type { EventItem } from '../../../events/events.types';

export function buildEventOptions(events: EventItem[]): FilterSelectOption[] {
  return events.map((item) => ({
    value: item.id,
    label: item.location ? `${item.name} · ${item.location}` : item.name,
  }));
}

export function validateBulkSubmission(params: {
  itemCount: number;
  safeDiscount: number;
  subtotal: number;
  discountReason: string;
  total: number;
  totalPaid: number;
}): string | null {
  if (params.itemCount === 0) return 'Agrega al menos un producto vendido.';
  if (params.safeDiscount > params.subtotal) return 'El descuento no puede superar el subtotal.';
  if (params.safeDiscount > 0 && !params.discountReason.trim()) {
    return 'Indica el motivo del descuento o combo.';
  }
  if (params.total <= 0) return 'El total a registrar debe ser mayor a cero.';
  if (Math.round(params.totalPaid * 100) !== Math.round(params.total * 100)) {
    return 'El monto distribuido en pagos debe coincidir exactamente con el total.';
  }

  return null;
}
