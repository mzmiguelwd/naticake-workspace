import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';

import { MILLISECONDS_PER_SECOND } from '../../../shared/time/time.constants.js';
import {
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_TTL_SECONDS,
  TOKEN_AUDIENCE,
  TOKEN_ISSUER,
} from '../auth.constants.js';
import { createTokenIssuer, hashRefreshToken, verifyAccessToken } from '../auth.tokens.js';
import type { AuthenticatedUser } from '../auth.types.js';

const JWT_SECRET = 'test-secret-at-least-32-characters';

const user: AuthenticatedUser = {
  id: 'user-1',
  username: 'staff',
  email: 'staff@naticake.test',
  name: 'Staff Member',
  role: { id: 'role-1', name: 'Admin', systemRole: 'ADMIN' },
};

const issuer = createTokenIssuer(JWT_SECRET);

describe('access token', () => {
  it('is verifiable and carries the user data', () => {
    const before = Math.floor(Date.now() / MILLISECONDS_PER_SECOND);
    const { accessToken } = issuer.createSession(user);

    // verifyAccessToken asserts validity and returns the typed domain payload
    const payload = verifyAccessToken(accessToken, JWT_SECRET);
    expect(payload.sub).toBe(user.id);
    expect(payload.username).toBe(user.username);
    expect(payload.role).toBe('Admin');
    expect(payload.systemRole).toBe('ADMIN');

    // Decode raw token to test standard JWT claims (iss, aud, iat)
    // which are validated by jsonwebtoken but stripped from our domain schema
    const rawPayload = jwt.decode(accessToken) as jwt.JwtPayload;
    expect(rawPayload.iss).toBe(TOKEN_ISSUER);
    expect(rawPayload.aud).toBe(TOKEN_AUDIENCE);
    expect(rawPayload.iat).toBeGreaterThanOrEqual(before);
  });

  it('expires after the configured lifetime', () => {
    const { accessToken } = issuer.createSession(user);
    const rawPayload = jwt.decode(accessToken) as jwt.JwtPayload;

    expect((rawPayload.exp ?? 0) - (rawPayload.iat ?? 0)).toBe(ACCESS_TOKEN_TTL_SECONDS);
  });

  it('never contains the password hash or the refresh token', () => {
    const tokens = issuer.createSession(user);
    const payload = jwt.decode(tokens.accessToken) as Record<string, unknown>;

    expect(payload).not.toHaveProperty('passwordHash');
    expect(JSON.stringify(payload)).not.toContain(tokens.refreshToken);
  });

  it('rejects a token signed with another secret', () => {
    const { accessToken } = issuer.createSession(user);

    expect(() => verifyAccessToken(accessToken, 'another-secret-at-least-32-characters')).toThrow();
  });

  it('rejects a token with another issuer or audience', () => {
    const wrongIssuer = jwt.sign({}, JWT_SECRET, { subject: user.id, issuer: 'other' });
    const wrongAudience = jwt.sign({}, JWT_SECRET, {
      subject: user.id,
      issuer: TOKEN_ISSUER,
      audience: 'other',
    });

    expect(() => verifyAccessToken(wrongIssuer, JWT_SECRET)).toThrow();
    expect(() => verifyAccessToken(wrongAudience, JWT_SECRET)).toThrow();
  });
});

describe('refresh token', () => {
  it('is opaque, url-safe and valid for the configured lifetime', () => {
    const before = Date.now();
    const tokens = issuer.createSession(user);

    expect(tokens.refreshToken).toMatch(/^[A-Za-z0-9_-]{86}$/);
    expect(tokens.refreshExpiresAt.getTime()).toBeGreaterThanOrEqual(
      before + REFRESH_TOKEN_TTL_SECONDS * MILLISECONDS_PER_SECOND,
    );
  });

  it('is different on every session', () => {
    expect(issuer.createSession(user).refreshToken).not.toBe(
      issuer.createSession(user).refreshToken,
    );
  });

  it('is stored as a deterministic SHA-256 hash', () => {
    expect(hashRefreshToken('opaque-refresh-token')).toBe(
      '862f58013a2bd2d34eba271c56252c0e69b4715133aea31b0d0ebbb1470c3d6e',
    );
  });
});
