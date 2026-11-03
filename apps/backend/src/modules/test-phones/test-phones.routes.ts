import { Router, type RequestHandler } from 'express';
import { authenticate, requirePermission } from '../auth/auth.middleware.js';
import type { TestPhonesController } from './test-phones.controller.js';

export function createTestPhonesRouter(
  controller: TestPhonesController,
  authentication: RequestHandler = authenticate,
) {
  const router = Router();
  router.use(authentication, requirePermission('sandbox:access'));
  router.get('/', controller.list);
  router.post('/', controller.create);
  router.patch('/:phone', controller.update);
  router.delete('/:phone', controller.remove);
  return router;
}
