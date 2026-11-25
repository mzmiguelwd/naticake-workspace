import type { RequestHandler } from 'express';

import { createTestPhonesController } from './test-phones.controller.js';
import { createTestPhonesRepository } from './test-phones.repository.js';
import { createTestPhonesRouter } from './test-phones.routes.js';
import { createTestPhonesService } from './test-phones.service.js';
import type { TestPhonesRepository } from './test-phones.types.js';

export interface TestPhonesModuleOptions {
  repository?: TestPhonesRepository;
  authentication?: RequestHandler;
}
export function createTestPhonesModule(options: TestPhonesModuleOptions = {}) {
  return createTestPhonesRouter(
    createTestPhonesController(
      createTestPhonesService(options.repository ?? createTestPhonesRepository()),
    ),
    options.authentication,
  );
}
