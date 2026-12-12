import type { Request, Response } from 'express';

import { getDataScope } from '../../shared/context/index.js';
import { httpErrors } from '../../shared/errors/app-error.js';
import { HTTP_STATUS } from '../../shared/http/http-status.js';
import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { hasPermission } from '../auth/index.js';
import {
  confirmTransferSchema,
  paymentIdParamSchema,
  rejectTransferSchema,
} from './transfer-payments.schemas.js';
import type { TransferPaymentsService } from './transfer-payments.service.js';

// authenticate always sets req.user; this guards against a route mounted without it.
function requireUser(req: Request) {
  if (!req.user) throw httpErrors.unauthorized();
  return req.user;
}

export function createTransferPaymentsController(service: TransferPaymentsService) {
  return {
    async listPending(req: Request, res: Response): Promise<void> {
      const user = requireUser(req);
      const proofs = await service.listPending(
        getDataScope(),
        hasPermission(user, PERMISSIONS.customersView),
      );
      res.status(HTTP_STATUS.ok).json(proofs);
    },

    /** The proof itself. Private: never cached by the browser or any proxy. */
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
      const { paymentId } = paymentIdParamSchema.parse(req.params);
      const body = confirmTransferSchema.parse(req.body);
      const result = await service.confirm({
        paymentId,
        amount: body.amount,
        reference: body.reference,
        reviewedById: user.id,
        scope: getDataScope(),
      });
      res.status(HTTP_STATUS.ok).json(result);
    },

    async reject(req: Request, res: Response): Promise<void> {
      const user = requireUser(req);
      const { paymentId } = paymentIdParamSchema.parse(req.params);
      const { reason } = rejectTransferSchema.parse(req.body);
      const result = await service.reject({
        paymentId,
        reason,
        reviewedById: user.id,
        scope: getDataScope(),
      });
      res.status(HTTP_STATUS.ok).json(result);
    },
  };
}
