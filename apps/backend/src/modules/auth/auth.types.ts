import type { SystemRole } from '../../generated/prisma/client.js';

export type AuthRole = {
  id: string;
  name: string;
  systemRole: SystemRole | null;
};

/** A user as the session flow needs it: never includes the password hash. */
export type SessionUser = {
  id: string;
  username: string;
  email: string | null;
  name: string;
  isActive: boolean;
  role: AuthRole;
};

/** Only the login flow reads the password hash. */
export type LoginUser = SessionUser & { passwordHash: string };

export type StoredRefreshToken = {
  id: string;
  userId: string;
  expiresAt: Date;
  revokedAt: Date | null;
  /** Set only when the token was rotated; revoked-by-logout tokens keep it null. */
  replacedById: string | null;
  user: SessionUser;
};

export type UserWithPermissions = SessionUser & { permissions: string[] };

/** The user returned to the client after signing in: no `isActive`, no password hash. */
export type AuthenticatedUser = Omit<SessionUser, 'isActive'>;

export type AuthSession = {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
  refreshExpiresAt: Date;
  user: AuthenticatedUser;
};

export type ReuseReason = 'rotated_token_reused' | 'revoked_token_presented';

export type ReuseDetectedEvent = {
  userId: string;
  refreshTokenId: string;
  reason: ReuseReason;
};
