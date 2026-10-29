import { hash } from 'argon2';
import { describe, expect, it, vi } from 'vitest';

import type { AuthRepository, LoginUser } from './auth.repository.js';
import { createAuthService } from './auth.service.js';
import { createTokenIssuer } from './auth.tokens.js';

function createRepository(user: LoginUser | null): AuthRepository {
  return {
    findByEmail: vi.fn().mockResolvedValue(user),
    findByIdWithPermissions: vi.fn().mockResolvedValue(null),
    markLogin: vi.fn().mockResolvedValue(undefined),
    createRefreshToken: vi.fn().mockResolvedValue(undefined),
    findRefreshSession: vi.fn().mockResolvedValue(null),
    rotateRefreshToken: vi.fn().mockResolvedValue(undefined),
  };
}

async function createUser(password = 'Password123!', overrides: Partial<LoginUser> = {}) {
  return {
    id: 'user-1',
    email: 'staff@naticake.test',
    name: 'Staff Member',
    passwordHash: await hash(password),
    isActive: true,
    role: { id: 'role-1', name: 'Kitchen', systemRole: null },
    ...overrides,
  };
}

const testTokenIssuer = createTokenIssuer('test-secret-at-least-32-characters');

describe('auth service', () => {
  it('logs in an active user with the correct password', async () => {
    const user = await createUser();
    const repository = createRepository(user);

    const session = await createAuthService(
      repository,
      createTokenIssuer('test-secret-at-least-32-characters'),
    ).login({ email: user.email, password: 'Password123!' });

    expect(session.accessToken).toBeTruthy();
    expect(session.refreshToken).toBeTruthy();
    expect(session.expiresIn).toBe(15 * 60);
    expect(session.user).toEqual({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });
    expect(repository.markLogin).toHaveBeenCalledOnce();
    expect(repository.createRefreshToken).toHaveBeenCalledWith(
      expect.objectContaining({ userId: user.id, expiresAt: session.refreshExpiresAt }),
    );
  });

  it('uses invalid-credentials for an unknown email', async () => {
    const repository = createRepository(null);

    await expect(
      createAuthService(repository, testTokenIssuer).login({
        email: 'staff@naticake.test',
        password: 'Password123!',
      }),
    ).rejects.toMatchObject({
      status: 401,
      code: 'INVALID_CREDENTIALS',
      message: 'Credenciales inválidas',
    });
  });

  it('uses invalid-credentials for an incorrect password', async () => {
    const user = await createUser();
    const repository = createRepository(user);

    await expect(
      createAuthService(repository, testTokenIssuer).login({
        email: user.email,
        password: 'wrong-password',
      }),
    ).rejects.toMatchObject({
      status: 401,
      code: 'INVALID_CREDENTIALS',
      message: 'Credenciales inválidas',
    });
  });

  it('rejects inactive users', async () => {
    const user = await createUser('Password123!', { isActive: false });
    const repository = createRepository(user);

    await expect(
      createAuthService(repository, testTokenIssuer).login({
        email: user.email,
        password: 'Password123!',
      }),
    ).rejects.toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });
    expect(repository.markLogin).not.toHaveBeenCalled();
  });

  it('rotates a valid refresh session and issues a new access token', async () => {
    const user = await createUser();
    const repository = createRepository(user);
    vi.mocked(repository.findRefreshSession).mockResolvedValue({ id: 'refresh-1', user });

    const session = await createAuthService(repository, testTokenIssuer).refresh(
      'opaque-refresh-token',
    );

    expect(session.accessToken).toBeTruthy();
    expect(session.refreshToken).toBeTruthy();
    expect(session.user).toMatchObject({ id: user.id, email: user.email });
    expect(repository.findRefreshSession).toHaveBeenCalledWith(
      expect.stringMatching(/^[a-f0-9]{64}$/),
    );
    expect(repository.rotateRefreshToken).toHaveBeenCalledWith({
      refreshTokenId: 'refresh-1',
      tokenHash: expect.stringMatching(/^[a-f0-9]{64}$/),
      expiresAt: session.refreshExpiresAt,
    });
  });

  it('rejects a missing or unknown refresh token', async () => {
    const repository = createRepository(null);

    await expect(createAuthService(repository, testTokenIssuer).refresh('')).rejects.toMatchObject({
      status: 401,
      code: 'INVALID_REFRESH_TOKEN',
    });
    await expect(
      createAuthService(repository, testTokenIssuer).refresh('unknown-token'),
    ).rejects.toMatchObject({ status: 401, code: 'INVALID_REFRESH_TOKEN' });
  });
});
