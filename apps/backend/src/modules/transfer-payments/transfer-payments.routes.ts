import { type RequestHandler, Router } from 'express';

import { createTransferPaymentsController } from './transfer-payments.controller.js';
import type { TransferPaymentsService } from './transfer-payments.service.js';

export const TRANSFER_PATHS = {
  pending: '/',
  proof: '/:paymentId/proof',
  confirm: '/:paymentId/confirm',
  reject: '/:paymentId/reject',
} as const;

/** Guards are injected so tests can exercise the routes without real tokens. */
export interface TransferRouteGuards {
  authenticate: RequestHandler;
  /** payments:confirm: whoever confirms payments in Caja reviews the proofs. */
  requireConfirmPayment: RequestHandler;
}

export function createTransferPaymentsRouter(
  service: TransferPaymentsService,
  guards: TransferRouteGuards,
): Router {
  const router = Router();
  const controller = createTransferPaymentsController(service);
  const reviewers = [guards.authenticate, guards.requireConfirmPayment];

  router.get(TRANSFER_PATHS.pending, ...reviewers, controller.listPending);
  router.get(TRANSFER_PATHS.proof, ...reviewers, controller.getProof);
  router.post(TRANSFER_PATHS.confirm, ...reviewers, controller.confirm);
  router.post(TRANSFER_PATHS.reject, ...reviewers, controller.reject);

  return router;
}
