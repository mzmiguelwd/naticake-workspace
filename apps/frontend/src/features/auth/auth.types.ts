/** Mirrors the backend contract (apps/backend/src/modules/auth/auth.types.ts). */

export type SystemRole = 'ADMIN' | 'DEV';

export type AuthRole = {
  id: string;
  name: string;
  systemRole: SystemRole | null;
};

export type AuthUser = {
  id: string;
  username: string;
  email: string | null;
  name: string;
  role: AuthRole;
};

/** The refresh token travels only in an HttpOnly cookie, so it is not part of the body. */
export type LoginResponse = {
  accessToken: string;
  expiresIn: number;
  user: AuthUser;
};

export type MeResponse = {
  user: Pick<AuthUser, 'id' | 'username' | 'email' | 'name'>;
  role: AuthRole;
  permissions: string[];
};
