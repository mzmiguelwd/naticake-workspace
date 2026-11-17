import { describe, expect, it } from 'vitest';
import { parseEnv } from '../env.js';

const valid = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/naticake',
  DIRECT_URL: 'postgresql://user:pass@localhost:5432/naticake',
  JWT_SECRET: 'x'.repeat(32),
};

const validProduction = {
  ...valid,
  NODE_ENV: 'production',
  IMAGE_STORAGE_DRIVER: 'supabase',
  SUPABASE_URL: 'https://storage.example.test',
  SUPABASE_SERVICE_ROLE_KEY: 'test-key',
};

describe('parseEnv', () => {
  it('accepts a valid configuration and applies defaults', () => {
    const env = parseEnv(valid);
    expect(env.PORT).toBe(3000);
    expect(env.NODE_ENV).toBe('development');
    expect(env.LOG_LEVEL).toBe('info');
    expect(env.IMAGE_STORAGE_DRIVER).toBe('local');
  });

  it('requires Supabase credentials only when Supabase image storage is selected', () => {
    expect(() => parseEnv({ ...valid, IMAGE_STORAGE_DRIVER: 'supabase' })).toThrow(/SUPABASE_URL/);
    expect(() =>
      parseEnv({
        ...valid,
        IMAGE_STORAGE_DRIVER: 'supabase',
        SUPABASE_URL: 'https://storage.example.test',
        SUPABASE_SERVICE_ROLE_KEY: 'test-service-role-key',
      }),
    ).not.toThrow();
    expect(() =>
      parseEnv({
        ...valid,
        IMAGE_STORAGE_DRIVER: 'remote',
      }),
    ).toThrow(/IMAGE_STORAGE_DRIVER/);
  });

  it('treats RENDER_GIT_COMMIT as optional', () => {
    expect(parseEnv(valid).RENDER_GIT_COMMIT).toBeUndefined();
    expect(parseEnv({ ...valid, RENDER_GIT_COMMIT: 'abc123' }).RENDER_GIT_COMMIT).toBe('abc123');
  });

  it('rejects an empty RENDER_GIT_COMMIT', () => {
    expect(() => parseEnv({ ...valid, RENDER_GIT_COMMIT: '' })).toThrow(/RENDER_GIT_COMMIT/);
  });

  it('rejects a configuration without DATABASE_URL and names the variable', () => {
    expect(() => parseEnv({ ...valid, DATABASE_URL: undefined })).toThrow(/DATABASE_URL/);
  });

  it('rejects a configuration without DIRECT_URL and names the variable', () => {
    expect(() => parseEnv({ ...valid, DIRECT_URL: undefined })).toThrow(/DIRECT_URL/);
  });

  it('rejects a configuration without JWT_SECRET and names the variable', () => {
    expect(() => parseEnv({ ...valid, JWT_SECRET: undefined })).toThrow(/JWT_SECRET/);
  });

  it('defaults TRUST_PROXY_HOPS to undefined', () => {
    expect(parseEnv(valid).TRUST_PROXY_HOPS).toBeUndefined();
  });

  it('accepts a valid number of trusted proxy hops', () => {
    expect(parseEnv({ ...valid, TRUST_PROXY_HOPS: '1' }).TRUST_PROXY_HOPS).toBe(1);
  });

  it('rejects a negative TRUST_PROXY_HOPS value', () => {
    expect(() => parseEnv({ ...valid, TRUST_PROXY_HOPS: '-1' })).toThrow(/TRUST_PROXY_HOPS/);
  });

  it('rejects a JWT_SECRET shorter than 32 characters', () => {
    expect(() => parseEnv({ ...valid, JWT_SECRET: 'too-short' })).toThrow(/JWT_SECRET/);
  });

  it('rejects a PORT that is not numeric', () => {
    expect(() => parseEnv({ ...valid, PORT: 'abc' })).toThrow(/PORT/);
  });

  it('rejects an unknown LOG_LEVEL', () => {
    expect(() => parseEnv({ ...valid, LOG_LEVEL: 'verbose' })).toThrow(/LOG_LEVEL/);
  });

  it('rejects an unknown NODE_ENV', () => {
    expect(() => parseEnv({ ...valid, NODE_ENV: 'staging' })).toThrow(/NODE_ENV/);
  });

  it.each(['DATABASE_URL', 'DIRECT_URL', 'JWT_SECRET', 'PORT', 'LOG_LEVEL', 'NODE_ENV'])(
    'does not treat an empty %s as unset',
    (name) => {
      expect(() => parseEnv({ ...valid, [name]: '' })).toThrow(new RegExp(name));
    },
  );

  it('never includes variable values in the error message', () => {
    const secret = 'short-secret-value';
    let message = '';
    try {
      parseEnv({ ...valid, JWT_SECRET: secret });
    } catch (error) {
      message = error instanceof Error ? error.message : '';
    }
    expect(message).toContain('JWT_SECRET');
    expect(message).not.toContain(secret);
  });

  it('leaves ALLOWED_ORIGINS undefined outside production', () => {
    expect(parseEnv(valid).ALLOWED_ORIGINS).toBeUndefined();
  });

  it('parses ALLOWED_ORIGINS into a trimmed list', () => {
    const env = parseEnv({
      ...valid,
      ALLOWED_ORIGINS: 'https://naticake.vercel.app, http://localhost:5173',
    });
    expect(env.ALLOWED_ORIGINS).toEqual(['https://naticake.vercel.app', 'http://localhost:5173']);
  });

  it.each(['', 'naticake.vercel.app', 'https://naticake.vercel.app/', 'https://a.app/path'])(
    'rejects an invalid ALLOWED_ORIGINS: "%s"',
    (value) => {
      expect(() => parseEnv({ ...valid, ALLOWED_ORIGINS: value })).toThrow(/ALLOWED_ORIGINS/);
    },
  );

  it('requires ALLOWED_ORIGINS in production', () => {
    expect(() => parseEnv({ ...validProduction, TRUST_PROXY_HOPS: '1' })).toThrow(
      /ALLOWED_ORIGINS/,
    );
    expect(
      parseEnv({
        ...validProduction,
        ALLOWED_ORIGINS: 'https://naticake.vercel.app',
        TRUST_PROXY_HOPS: '1',
      }).ALLOWED_ORIGINS,
    ).toEqual(['https://naticake.vercel.app']);
  });

  it('requires TRUST_PROXY_HOPS in production', () => {
    const production = {
      ...validProduction,
      ALLOWED_ORIGINS: 'https://naticake.vercel.app',
    };
    expect(() => parseEnv(production)).toThrow(/TRUST_PROXY_HOPS/);
    expect(parseEnv({ ...production, TRUST_PROXY_HOPS: '2' }).TRUST_PROXY_HOPS).toBe(2);
  });

  it('leaves TRUST_PROXY_HOPS undefined outside production', () => {
    expect(parseEnv(valid).TRUST_PROXY_HOPS).toBeUndefined();
  });
});
