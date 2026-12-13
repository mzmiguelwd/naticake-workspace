import { type RequestHandler, Router } from 'express';

import { createRequestRateLimiter, STAFF_ROUTE_RATE_LIMITS } from '../../shared/http/rate-limit.js';
import { createTransferPaymentsController } from './transfer-payments.controller.js';
import type { TransferPaymentsService } from './transfer-payments.service.js';

export const TRANSFER_PATHS = {
  forSession: '/',
  proof: '/:paymentId/proof',
  reject: '/:paymentId/reject',
  confirm: '/orders/:orderId/confirm',
} as const;

/** Guards are injected so tests can exercise the routes without real tokens. */
export interface TransferRouteGuards {
  authenticate: RequestHandler;
  /** transfers:verify: whoever answers chats (Caja and Cocina by default). */
  requireVerify: RequestHandler;
}

export function createTransferPaymentsRouter(
  service: TransferPaymentsService,
  guards: TransferRouteGuards,
): Router {
  const router = Router();
  const controller = createTransferPaymentsController(service);
  const verifiers = [
    createRequestRateLimiter(STAFF_ROUTE_RATE_LIMITS.transfers),
    guards.authenticate,
    guards.requireVerify,
  ];

  router.get(TRANSFER_PATHS.forSession, ...verifiers, controller.listForSession);
  router.get(TRANSFER_PATHS.proof, ...verifiers, controller.getProof);
  router.post(TRANSFER_PATHS.reject, ...verifiers, controller.reject);
  router.post(TRANSFER_PATHS.confirm, ...verifiers, controller.confirm);

  return router;
}
