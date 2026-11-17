import { Router, type RequestHandler } from 'express';
import { authenticate, requirePermission } from '../auth/index.js';
import type { TestPhonesController } from './test-phones.controller.js';
import { PERMISSIONS } from '../../shared/permissions/permissions.js';

export function createTestPhonesRouter(
  controller: TestPhonesController,
  authentication: RequestHandler = authenticate,
) {
  const router = Router();
  router.use(authentication, requirePermission(PERMISSIONS.sandboxAccess));
  router.get('/', controller.list);
  router.post('/', controller.create);
  router.patch('/:phone', controller.update);
  router.delete('/:phone', controller.remove);
  return router;
}
