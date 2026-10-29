import type { Router } from 'express';
import type { Logger } from 'pino';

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
  /** Used to record security events such as refresh token reuse. */
  logger?: Logger;
}

export function createAuthModule({
  repository = authRepository,
  allowedOrigins,
  logger,
}: AuthModuleOptions = {}): Router {
  const tokenIssuer = createTokenIssuer(env.JWT_SECRET);
  const service = createAuthService(repository, tokenIssuer, {
    onReuseDetected: (event) => {
      const log = event.reason === 'rotated_token_reused' ? logger?.warn : logger?.info;
      log?.call(logger, event, 'Refresh token reuse detected, user sessions revoked');
    },
  });
  return createAuthRouter(createAuthController(service), undefined, allowedOrigins);
}
