import type { Request, Response } from 'express';

import { getDataScope } from '../../shared/context/index.js';
import { httpErrors } from '../../shared/errors/app-error.js';
import { HTTP_STATUS } from '../../shared/http/http-status.js';
import {
  confirmTransferSchema,
  orderIdParamSchema,
  paymentIdParamSchema,
  rejectTransferSchema,
  sessionQuerySchema,
} from './transfer-payments.schemas.js';
import type { TransferPaymentsService } from './transfer-payments.service.js';

// authenticate always sets req.user; this guards against a route mounted without it.
function requireUser(req: Request) {
  if (!req.user) throw httpErrors.unauthorized();
  return req.user;
}

export function createTransferPaymentsController(service: TransferPaymentsService) {
  return {
    async listForSession(req: Request, res: Response): Promise<void> {
      const { sessionId } = sessionQuerySchema.parse(req.query);
      res.status(HTTP_STATUS.ok).json(await service.listForSession(sessionId, getDataScope()));
    },

    /** Streamed from WhatsApp for this request; never cached by the browser or any proxy. */
    async getProof(req: Request, res: Response): Promise<void> {
      const { paymentId } = paymentIdParamSchema.parse(req.params);
      const file = await service.getProofFile(paymentId, getDataScope());
      res
        .status(HTTP_STATUS.ok)
        .set({
          'Content-Type': file.mimeType,
          'Content-Disposition': 'inline',
          'Cache-Control': 'private, no-store',
          'X-Content-Type-Options': 'nosniff',
        })
        .send(file.data);
    },

    async confirm(req: Request, res: Response): Promise<void> {
      const user = requireUser(req);
      const { orderId } = orderIdParamSchema.parse(req.params);
      const body = confirmTransferSchema.parse(req.body);
      const result = await service.confirm({
        orderId,
        amount: body.amount,
        reference: body.reference,
        reviewedById: user.id,
        scope: getDataScope(),
      });
      res.status(HTTP_STATUS.ok).json(result);
    },

    async reject(req: Request, res: Response): Promise<void> {
      requireUser(req);
      const { paymentId } = paymentIdParamSchema.parse(req.params);
      const { reason } = rejectTransferSchema.parse(req.body);
      res
        .status(HTTP_STATUS.ok)
        .json(await service.reject({ paymentId, reason, scope: getDataScope() }));
    },
  };
}
