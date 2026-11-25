import { type RequestHandler, Router } from 'express';

import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { authenticate, requirePermission } from '../auth/index.js';
import type { TestPhonesController } from './test-phones.controller.js';

export function createTestPhonesRouter(
  controller: TestPhonesController,
  authentication: RequestHandler = authenticate,
) {
  const router = Router();
  router.use(authentication, requirePermission(PERMISSIONS.devAccess));
  router.get('/', controller.list);
  router.post('/', controller.create);
  router.patch('/:phone', controller.update);
  router.delete('/:phone', controller.remove);
  return router;
}
