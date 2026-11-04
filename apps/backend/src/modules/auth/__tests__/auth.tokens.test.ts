import { describe, expect, it } from 'vitest';

import {
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_TTL_SECONDS,
  createTokenIssuer,
  hashRefreshToken,
  verifyAccessToken,
} from '../auth.tokens.js';

const JWT_SECRET = 'test-secret-at-least-32-characters';
const user = {
  id: 'user-1',
  email: 'staff@naticake.test',
  name: 'Staff Member',
  role: { id: 'role-1', name: 'Admin', systemRole: 'ADMIN' as const },
};

describe('auth tokens', () => {
  it('creates a verifiable access token valid for 15 minutes', () => {
    const before = Math.floor(Date.now() / 1_000);
    const tokens = createTokenIssuer(JWT_SECRET).createSession(user);
    const payload = verifyAccessToken(tokens.accessToken, JWT_SECRET);

    expect(payload.sub).toBe(user.id);
    expect(payload.email).toBe(user.email);
    expect(payload.role).toBe('Admin');
    expect(payload.systemRole).toBe('ADMIN');
    expect(payload.exp).toBeDefined();
    expect(payload.iat).toBeDefined();
    expect(payload.exp! - payload.iat!).toBe(ACCESS_TOKEN_TTL_SECONDS);
    expect(payload.iat!).toBeGreaterThanOrEqual(before);
  });

  it('creates an opaque refresh token valid for seven days', () => {
    const before = Date.now();
    const tokens = createTokenIssuer(JWT_SECRET).createSession(user);

    expect(tokens.refreshToken).toMatch(/^[A-Za-z0-9_-]{86}$/);
    expect(tokens.refreshExpiresAt.getTime()).toBeGreaterThanOrEqual(
      before + REFRESH_TOKEN_TTL_SECONDS * 1_000,
    );
  });

  it('produces a deterministic SHA-256 hash of the refresh token', () => {
    const refreshToken = 'opaque-refresh-token';

    expect(hashRefreshToken(refreshToken)).toBe(
      '862f58013a2bd2d34eba271c56252c0e69b4715133aea31b0d0ebbb1470c3d6e',
    );
  });

  it('rejects an access token signed with another secret', () => {
    const tokens = createTokenIssuer(JWT_SECRET).createSession(user);

    expect(() =>
      verifyAccessToken(tokens.accessToken, 'another-secret-at-least-32-characters'),
    ).toThrow();
  });
});
