import type { Router } from 'express';

import { createAuthController } from './auth.controller.js';
import { authRepository, type AuthRepository } from './auth.repository.js';
import { createAuthRouter } from './auth.routes.js';
import { createAuthService } from './auth.service.js';
import { createTokenIssuer } from './auth.tokens.js';
import { env } from '../../config/index.js';

export interface AuthModuleOptions {
  repository?: AuthRepository;
  /** Browser origins allowed to call cookie routes. Defaults to the local Vite origins. */
  allowedOrigins?: string[];
}

export function createAuthModule({
  repository = authRepository,
  allowedOrigins,
}: AuthModuleOptions = {}): Router {
  const tokenIssuer = createTokenIssuer(env.JWT_SECRET);
  return createAuthRouter(
    createAuthController(createAuthService(repository, tokenIssuer)),
    undefined,
    allowedOrigins,
  );
}
