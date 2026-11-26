import type { Router } from 'express';
import type { Logger } from 'pino';

import { env } from '../../config/index.js';
import { createAuthController } from './auth.controller.js';
import { authenticate } from './auth.middleware.js';
import { createLoginRateLimiter } from './auth.rate-limit.js';
import { type AuthRepository, authRepository } from './auth.repository.js';
import { createAuthRouter } from './auth.routes.js';
import { createAuthService } from './auth.service.js';
import { createTokenIssuer } from './auth.tokens.js';
import type { ReuseDetectedEvent } from './auth.types.js';

export type AuthModuleOptions = {
  repository?: AuthRepository;
  /** Browser origins allowed to call cookie routes. Defaults to the local Vite origins. */
  allowedOrigins?: string[];
  /** Used to record security events such as refresh token reuse. */
  logger?: Logger;
};

/** A rotated token being reused is a likely theft (warn); a revoked one is noise (info). */
function logReuse(logger: Logger | undefined, event: ReuseDetectedEvent): void {
  const message = 'Refresh token reuse detected, user sessions revoked';

  if (event.reason === 'rotated_token_reused') logger?.warn(event, message);
  else logger?.info(event, message);
}

export function createAuthModule({
  repository = authRepository,
  allowedOrigins,
  logger,
}: AuthModuleOptions = {}): Router {
  const service = createAuthService(repository, createTokenIssuer(env.JWT_SECRET), {
    onReuseDetected: (event) => logReuse(logger, event),
  });

  return createAuthRouter(
    createAuthController(service, { secureCookies: env.NODE_ENV !== 'development' }),
    createLoginRateLimiter(),
    authenticate,
    allowedOrigins,
  );
}
