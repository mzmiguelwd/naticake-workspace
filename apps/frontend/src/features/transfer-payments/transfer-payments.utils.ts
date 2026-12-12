import { PROOF_LIMITS } from './transfer-payments.constants';

/** Cents-safe parse of the amount field: a positive number up to the order balance. */
export function parseConfirmAmount(text: string, balance: number): number | null {
  const amount = Number(text.replace(/[.\s]/g, '').replace(',', '.'));
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const rounded = Math.round(amount * 100) / 100;
  return rounded <= balance ? rounded : null;
}

export function isValidRejectReason(reason: string): boolean {
  const length = reason.trim().length;
  return length >= PROOF_LIMITS.rejectReasonMin && length <= PROOF_LIMITS.rejectReasonMax;
}

export const isPdf = (blob: Blob) => blob.type === 'application/pdf';
