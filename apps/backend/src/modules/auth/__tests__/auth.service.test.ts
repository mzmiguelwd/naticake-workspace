import { hash } from 'argon2';
import { describe, expect, it, vi } from 'vitest';

import { MILLISECONDS_PER_SECOND } from '../../../shared/time/time.constants.js';
import { ACCESS_TOKEN_TTL_SECONDS, REFRESH_GRACE_WINDOW_MS } from '../auth.constants.js';
import type { AuthRepository } from '../auth.repository.js';
import { createAuthService } from '../auth.service.js';
import { createTokenIssuer, hashRefreshToken } from '../auth.tokens.js';
import type { LoginUser, ReuseDetectedEvent, StoredRefreshToken } from '../auth.types.js';

const NOW = new Date('2030-01-01T00:00:00.000Z');
const ONE_DAY_MS = 24 * 60 * 60 * MILLISECONDS_PER_SECOND;
const clock = () => NOW;

const KITCHEN_ROLE = { id: 'role-1', name: 'Kitchen', systemRole: null } as const;

function createRepository(user: LoginUser | null = null): AuthRepository {
  return {
    findUserByUsername: vi.fn().mockResolvedValue(user),
    findUserWithPermissions: vi.fn().mockResolvedValue(null),
    updateLastLoginAt: vi.fn().mockResolvedValue(undefined),
    createRefreshToken: vi.fn().mockResolvedValue(undefined),
    findRefreshTokenByHash: vi.fn().mockResolvedValue(null),
    rotateRefreshToken: vi.fn().mockResolvedValue(true),
    isRefreshTokenActive: vi.fn().mockResolvedValue(true),
    revokeUserRefreshTokens: vi.fn().mockResolvedValue(undefined),
    revokeRefreshTokenByHash: vi.fn().mockResolvedValue(undefined),
  };
}

async function createUser(
  password = 'Password123!',
  overrides: Partial<LoginUser> = {},
): Promise<LoginUser> {
  return {
    id: 'user-1',
    username: 'staff',
    email: 'staff@naticake.test',
    name: 'Staff Member',
    passwordHash: await hash(password),
    isActive: true,
    role: KITCHEN_ROLE,
    ...overrides,
  };
}

function storedToken(overrides: Partial<StoredRefreshToken> = {}): StoredRefreshToken {
  return {
    id: 'refresh-1',
    userId: 'user-1',
    expiresAt: new Date(NOW.getTime() + ONE_DAY_MS),
    revokedAt: null,
    replacedById: null,
    user: {
      id: 'user-1',
      username: 'staff',
      email: 'staff@naticake.test',
      name: 'Staff Member',
      isActive: true,
      role: KITCHEN_ROLE,
    },
    ...overrides,
  };
}

/** A token that was rotated, so it has a replacement. */
const rotatedToken = (overrides: Partial<StoredRefreshToken> = {}) =>
  storedToken({
    revokedAt: new Date(NOW.getTime() - REFRESH_GRACE_WINDOW_MS - 1),
    replacedById: 'refresh-2',
    ...overrides,
  });

const testTokenIssuer = createTokenIssuer('test-secret-at-least-32-characters');

function buildService(
  repository: AuthRepository,
  onReuseDetected?: (event: ReuseDetectedEvent) => void,
) {
  return createAuthService(repository, testTokenIssuer, { now: clock, onReuseDetected });
}

const INVALID_REFRESH = { status: 401, code: 'INVALID_REFRESH_TOKEN' };

describe('login', () => {
  it('logs in an active user with the correct password', async () => {
    const user = await createUser();
    const repository = createRepository(user);

    const session = await buildService(repository).login({
      username: user.username,
      password: 'Password123!',
    });

    expect(session.accessToken).toBeTruthy();
    expect(session.refreshToken).toBeTruthy();
    expect(session.expiresIn).toBe(ACCESS_TOKEN_TTL_SECONDS);
    expect(session.user).toEqual({
      id: user.id,
      username: user.username,
      email: user.email,
      name: user.name,
      role: user.role,
    });
    expect(repository.updateLastLoginAt).toHaveBeenCalledWith(user.id);
    expect(repository.createRefreshToken).toHaveBeenCalledWith({
      userId: user.id,
      tokenHash: hashRefreshToken(session.refreshToken),
      expiresAt: session.refreshExpiresAt,
    });
  });

  it('never exposes the password hash or the active flag in the session user', async () => {
    const user = await createUser();

    const session = await buildService(createRepository(user)).login({
      username: user.username,
      password: 'Password123!',
    });

    expect(session.user).not.toHaveProperty('passwordHash');
    expect(session.user).not.toHaveProperty('isActive');
  });

  it.each([
    ['an unknown username', null, 'Password123!'],
    ['an incorrect password', 'user', 'wrong-password'],
    ['an inactive user', 'inactive', 'Password123!'],
  ])('answers invalid credentials for %s', async (_label, kind, password) => {
    const user =
      kind === null ? null : await createUser('Password123!', { isActive: kind !== 'inactive' });
    const repository = createRepository(user);

    await expect(
      buildService(repository).login({ username: 'staff', password }),
    ).rejects.toMatchObject({
      status: 401,
      code: 'INVALID_CREDENTIALS',
      message: 'Credenciales inválidas',
    });

    expect(repository.updateLastLoginAt).not.toHaveBeenCalled();
    expect(repository.createRefreshToken).not.toHaveBeenCalled();
  });
});

describe('refresh', () => {
  it('rotates a valid token and issues a new session', async () => {
    const repository = createRepository();
    vi.mocked(repository.findRefreshTokenByHash).mockResolvedValue(storedToken());

    const session = await buildService(repository).refresh('opaque-refresh-token');

    expect(session.accessToken).toBeTruthy();
    expect(session.refreshToken).not.toBe('opaque-refresh-token');
    expect(session.user).toMatchObject({ id: 'user-1', email: 'staff@naticake.test' });
    // Only the hash is looked up, never the plain token.
    expect(repository.findRefreshTokenByHash).toHaveBeenCalledWith(
      hashRefreshToken('opaque-refresh-token'),
    );
    expect(repository.rotateRefreshToken).toHaveBeenCalledWith({
      refreshTokenId: 'refresh-1',
      userId: 'user-1',
      tokenHash: hashRefreshToken(session.refreshToken),
      expiresAt: session.refreshExpiresAt,
    });
    expect(repository.revokeUserRefreshTokens).not.toHaveBeenCalled();
  });

  it('rejects a missing or unknown token', async () => {
    const service = buildService(createRepository());

    await expect(service.refresh('')).rejects.toMatchObject(INVALID_REFRESH);
    await expect(service.refresh('unknown-token')).rejects.toMatchObject(INVALID_REFRESH);
  });

  it('rejects an expired token without revoking the family', async () => {
    const repository = createRepository();
    vi.mocked(repository.findRefreshTokenByHash).mockResolvedValue(
      storedToken({ expiresAt: new Date(NOW.getTime() - MILLISECONDS_PER_SECOND) }),
    );

    await expect(buildService(repository).refresh('expired')).rejects.toMatchObject(
      INVALID_REFRESH,
    );
    expect(repository.rotateRefreshToken).not.toHaveBeenCalled();
    expect(repository.revokeUserRefreshTokens).not.toHaveBeenCalled();
  });

  it('rejects a token of an inactive user', async () => {
    const repository = createRepository();
    const token = storedToken();
    vi.mocked(repository.findRefreshTokenByHash).mockResolvedValue({
      ...token,
      user: { ...token.user, isActive: false },
    });

    await expect(buildService(repository).refresh('inactive')).rejects.toMatchObject(
      INVALID_REFRESH,
    );
    expect(repository.rotateRefreshToken).not.toHaveBeenCalled();
  });

  it('treats a rotated token presented after the grace window as reuse', async () => {
    const repository = createRepository();
    vi.mocked(repository.findRefreshTokenByHash).mockResolvedValue(rotatedToken());

    await expect(buildService(repository).refresh('rotated')).rejects.toMatchObject(
      INVALID_REFRESH,
    );
    expect(repository.revokeUserRefreshTokens).toHaveBeenCalledWith('user-1');
    expect(repository.createRefreshToken).not.toHaveBeenCalled();
    expect(repository.rotateRefreshToken).not.toHaveBeenCalled();
  });

  it('accepts a token rotated inside the grace window without revoking the family', async () => {
    const repository = createRepository();
    vi.mocked(repository.findRefreshTokenByHash).mockResolvedValue(
      rotatedToken({ revokedAt: new Date(NOW.getTime() - 5 * MILLISECONDS_PER_SECOND) }),
    );

    const session = await buildService(repository).refresh('rotated-by-other-tab');

    expect(session.accessToken).toBeTruthy();
    expect(repository.isRefreshTokenActive).toHaveBeenCalledWith('refresh-2');
    expect(repository.createRefreshToken).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-1',
        tokenHash: hashRefreshToken(session.refreshToken),
      }),
    );
    expect(repository.revokeUserRefreshTokens).not.toHaveBeenCalled();
  });

  it('accepts a token rotated exactly at the edge of the grace window', async () => {
    const repository = createRepository();
    vi.mocked(repository.findRefreshTokenByHash).mockResolvedValue(
      rotatedToken({ revokedAt: new Date(NOW.getTime() - REFRESH_GRACE_WINDOW_MS) }),
    );

    await expect(buildService(repository).refresh('edge')).resolves.toBeDefined();
  });

  it('never gives grace to a token revoked by logout (no replacement)', async () => {
    const repository = createRepository();
    vi.mocked(repository.findRefreshTokenByHash).mockResolvedValue(
      storedToken({ revokedAt: new Date(NOW.getTime() - MILLISECONDS_PER_SECOND) }),
    );

    await expect(buildService(repository).refresh('logged-out')).rejects.toMatchObject(
      INVALID_REFRESH,
    );
    expect(repository.revokeUserRefreshTokens).toHaveBeenCalledWith('user-1');
    expect(repository.createRefreshToken).not.toHaveBeenCalled();
  });

  it('gives no grace when the replacement token was already revoked', async () => {
    const repository = createRepository();
    vi.mocked(repository.findRefreshTokenByHash).mockResolvedValue(
      rotatedToken({ revokedAt: new Date(NOW.getTime() - MILLISECONDS_PER_SECOND) }),
    );
    vi.mocked(repository.isRefreshTokenActive).mockResolvedValue(false);

    await expect(buildService(repository).refresh('rotated')).rejects.toMatchObject(
      INVALID_REFRESH,
    );
    expect(repository.revokeUserRefreshTokens).toHaveBeenCalledWith('user-1');
  });

  it('falls back to grace when it loses the rotation race to a concurrent refresh', async () => {
    const repository = createRepository();
    vi.mocked(repository.findRefreshTokenByHash)
      .mockResolvedValueOnce(storedToken())
      .mockResolvedValueOnce(rotatedToken({ revokedAt: new Date(NOW.getTime() - 100) }));
    vi.mocked(repository.rotateRefreshToken).mockResolvedValue(false);

    const session = await buildService(repository).refresh('same-token');

    expect(session.accessToken).toBeTruthy();
    expect(repository.createRefreshToken).toHaveBeenCalledOnce();
    expect(repository.revokeUserRefreshTokens).not.toHaveBeenCalled();
  });

  it('rejects when the token disappears after losing the rotation race', async () => {
    const repository = createRepository();
    vi.mocked(repository.findRefreshTokenByHash)
      .mockResolvedValueOnce(storedToken())
      .mockResolvedValueOnce(null);
    vi.mocked(repository.rotateRefreshToken).mockResolvedValue(false);

    await expect(buildService(repository).refresh('gone')).rejects.toMatchObject(INVALID_REFRESH);
  });
});

describe('logout', () => {
  it('revokes the token by its hash', async () => {
    const repository = createRepository();

    await buildService(repository).logout('current-token');

    expect(repository.revokeRefreshTokenByHash).toHaveBeenCalledWith(
      hashRefreshToken('current-token'),
    );
  });

  it('does nothing without a token', async () => {
    const repository = createRepository();

    await expect(buildService(repository).logout('')).resolves.toBeUndefined();
    expect(repository.revokeRefreshTokenByHash).not.toHaveBeenCalled();
  });
});

describe('reuse detection event', () => {
  it('reports a rotated token reused outside the grace window', async () => {
    const repository = createRepository();
    vi.mocked(repository.findRefreshTokenByHash).mockResolvedValue(rotatedToken());
    const onReuseDetected = vi.fn();

    await expect(buildService(repository, onReuseDetected).refresh('rotated')).rejects.toThrow();

    expect(onReuseDetected).toHaveBeenCalledWith({
      userId: 'user-1',
      refreshTokenId: 'refresh-1',
      reason: 'rotated_token_reused',
    });
  });

  it('reports a token revoked without replacement with its own reason', async () => {
    const repository = createRepository();
    vi.mocked(repository.findRefreshTokenByHash).mockResolvedValue(
      rotatedToken({ replacedById: null }),
    );
    const onReuseDetected = vi.fn();

    await expect(buildService(repository, onReuseDetected).refresh('closed')).rejects.toThrow();

    expect(onReuseDetected).toHaveBeenCalledWith(
      expect.objectContaining({ reason: 'revoked_token_presented' }),
    );
  });

  it('reports nothing for a token accepted by the grace window', async () => {
    const repository = createRepository();
    vi.mocked(repository.findRefreshTokenByHash).mockResolvedValue(
      rotatedToken({ revokedAt: new Date(NOW.getTime() - MILLISECONDS_PER_SECOND) }),
    );
    const onReuseDetected = vi.fn();

    await buildService(repository, onReuseDetected).refresh('other-tab');

    expect(onReuseDetected).not.toHaveBeenCalled();
  });

  it('keeps the 401 and the revocation when the callback throws', async () => {
    const repository = createRepository();
    vi.mocked(repository.findRefreshTokenByHash).mockResolvedValue(rotatedToken());
    const onReuseDetected = vi.fn(() => {
      throw new Error('logger failure');
    });

    await expect(
      buildService(repository, onReuseDetected).refresh('rotated'),
    ).rejects.toMatchObject(INVALID_REFRESH);
    expect(repository.revokeUserRefreshTokens).toHaveBeenCalledWith('user-1');
  });
});
