import { describe, expect, it } from 'vitest';
import { parseEnv } from './env.js';

const valid = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/naticake',
  DIRECT_URL: 'postgresql://user:pass@localhost:5432/naticake',
  JWT_SECRET: 'x'.repeat(32),
  CORS_ORIGINS: 'http://localhost:5173, http://localhost:4173',
};

describe('parseEnv', () => {
  it('acepta una configuración válida y aplica los valores por defecto', () => {
    const env = parseEnv(valid);
    expect(env.PORT).toBe(3000);
    expect(env.NODE_ENV).toBe('development');
    expect(env.CORS_ORIGINS).toEqual(['http://localhost:5173', 'http://localhost:4173']);
  });

  it('rechaza una configuración sin DATABASE_URL y nombra la variable', () => {
    expect(() => parseEnv({ ...valid, DATABASE_URL: undefined })).toThrowError(/DATABASE_URL/);
  });

  it('rechaza un JWT_SECRET de menos de 32 caracteres', () => {
    expect(() => parseEnv({ ...valid, JWT_SECRET: 'corto' })).toThrowError(/JWT_SECRET/);
  });

  it('rechaza un PORT que no es numérico', () => {
    expect(() => parseEnv({ ...valid, PORT: 'abc' })).toThrowError(/PORT/);
  });
});
