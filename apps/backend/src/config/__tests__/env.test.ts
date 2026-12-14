import { readFileSync } from 'node:fs';
import { parseEnv as parseDotenv } from 'node:util';

import { describe, expect, it } from 'vitest';

import {
  appVersionFrom,
  geminiConfigFrom,
  isPublicHttpsUrl,
  parseEnv,
  paymentsConfigFrom,
  pushConfigFrom,
  testPaymentsConfigFrom,
  whatsappCatalogConfigFrom,
  whatsappConfigFrom,
} from '../env.js';

const valid = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/naticake',
  DIRECT_URL: 'postgresql://user:pass@localhost:5432/naticake',
  JWT_SECRET: 'x'.repeat(32),
};

// A complete production configuration: each production test removes or changes one thing.
const validProduction = {
  ...valid,
  NODE_ENV: 'production',
  IMAGE_STORAGE_DRIVER: 'supabase',
  IMAGE_STORAGE_SUPABASE_URL: 'https://storage.example.test',
  IMAGE_STORAGE_SUPABASE_SERVICE_ROLE_KEY: 'test-key',
  ALLOWED_ORIGINS: 'https://naticake.vercel.app',
  TRUST_PROXY_HOPS: '1',
};

describe('parseEnv', () => {
  it('accepts a minimal configuration and applies defaults', () => {
    const env = parseEnv(valid);

    expect(env.PORT).toBe(3000);
    expect(env.NODE_ENV).toBe('development');
    expect(env.LOG_LEVEL).toBe('info');
    expect(env.IMAGE_STORAGE_DRIVER).toBe('local');
    expect(env.RENDER_GIT_COMMIT).toBeUndefined();
    expect(env.TRUST_PROXY_HOPS).toBeUndefined();
    expect(env.ALLOWED_ORIGINS).toBeUndefined();
  });

  it('coerces numeric variables from strings', () => {
    const env = parseEnv({ ...valid, PORT: '8080', TRUST_PROXY_HOPS: '2' });

    expect(env.PORT).toBe(8080);
    expect(env.TRUST_PROXY_HOPS).toBe(2);
  });

  it.each(['DATABASE_URL', 'DIRECT_URL', 'JWT_SECRET'])(
    'rejects a configuration without %s and names the variable',
    (name) => {
      expect(() => parseEnv({ ...valid, [name]: undefined })).toThrow(new RegExp(name));
    },
  );

  it.each([
    'DATABASE_URL',
    'DIRECT_URL',
    'JWT_SECRET',
    'PORT',
    'LOG_LEVEL',
    'NODE_ENV',
    'TRUST_PROXY_HOPS',
  ])('does not treat an empty %s as unset', (name) => {
    expect(() => parseEnv({ ...valid, [name]: '' })).toThrow(new RegExp(name));
  });

  it.each([
    ['JWT_SECRET', 'too-short'],
    ['PORT', 'abc'],
    ['PORT', '0'],
    ['PORT', '65536'],
    ['LOG_LEVEL', 'verbose'],
    ['NODE_ENV', 'staging'],
    ['TRUST_PROXY_HOPS', '-1'],
    ['IMAGE_STORAGE_DRIVER', 'remote'],
    ['RENDER_GIT_COMMIT', ''],
    ['APP_VERSION', ''],
    ['PAYMENT_GATEWAY', 'stripe'],
  ])('rejects %s set to %j', (name, value) => {
    expect(() => parseEnv({ ...valid, [name]: value })).toThrow(new RegExp(name));
  });

  it('never includes variable values in the error message', () => {
    const secret = 'short-secret-value';

    expect(() => parseEnv({ ...valid, JWT_SECRET: secret })).toThrow(/JWT_SECRET/);
    expect(() => parseEnv({ ...valid, JWT_SECRET: secret })).not.toThrow(new RegExp(secret));
  });

  describe('Supabase image storage', () => {
    it('requires both credentials when the supabase driver is selected', () => {
      const attempt = () => parseEnv({ ...valid, IMAGE_STORAGE_DRIVER: 'supabase' });

      expect(attempt).toThrow(/IMAGE_STORAGE_SUPABASE_URL/);
      expect(attempt).toThrow(/IMAGE_STORAGE_SUPABASE_SERVICE_ROLE_KEY/);
    });

    it('does not require the credentials with the local driver', () => {
      expect(() => parseEnv({ ...valid, IMAGE_STORAGE_DRIVER: 'local' })).not.toThrow();
    });
  });

  describe('ALLOWED_ORIGINS', () => {
    it('is parsed into a trimmed list', () => {
      const env = parseEnv({
        ...valid,
        ALLOWED_ORIGINS: 'https://naticake.vercel.app, http://localhost:5173',
      });

      expect(env.ALLOWED_ORIGINS).toEqual(['https://naticake.vercel.app', 'http://localhost:5173']);
    });

    it.each(['', 'naticake.vercel.app', 'https://naticake.vercel.app/', 'https://a.app/path'])(
      'rejects "%s" because it is not an exact origin',
      (value) => {
        expect(() => parseEnv({ ...valid, ALLOWED_ORIGINS: value })).toThrow(/ALLOWED_ORIGINS/);
      },
    );
  });

  describe('production', () => {
    it('accepts a complete configuration', () => {
      const env = parseEnv(validProduction);

      expect(env.ALLOWED_ORIGINS).toEqual(['https://naticake.vercel.app']);
      expect(env.TRUST_PROXY_HOPS).toBe(1);
    });

    it.each(['ALLOWED_ORIGINS', 'TRUST_PROXY_HOPS'])('requires %s', (name) => {
      expect(() => parseEnv({ ...validProduction, [name]: undefined })).toThrow(new RegExp(name));
    });

    it('accepts TRUST_PROXY_HOPS set to 0 (explicit, not missing)', () => {
      expect(parseEnv({ ...validProduction, TRUST_PROXY_HOPS: '0' }).TRUST_PROXY_HOPS).toBe(0);
    });

    it('rejects the local image driver because the disk is ephemeral', () => {
      expect(() => parseEnv({ ...validProduction, IMAGE_STORAGE_DRIVER: 'local' })).toThrow(
        /IMAGE_STORAGE_DRIVER/,
      );
    });
  });

  // Keeps the documented template from drifting away from the schema.
  it('leaves WhatsApp disabled when no credential is set', () => {
    expect(whatsappConfigFrom(parseEnv(valid))).toBeNull();
  });

  it('requires all WhatsApp credentials once one is set', () => {
    expect(() => parseEnv({ ...valid, WHATSAPP_VERIFY_TOKEN: 'token' })).toThrow(
      /WHATSAPP_APP_SECRET/,
    );
  });

  it('turns push notifications on only with the three VAPID values', () => {
    expect(pushConfigFrom(parseEnv(valid))).toBeNull();
    expect(() => parseEnv({ ...valid, VAPID_PUBLIC_KEY: 'public' })).toThrow(/VAPID_PRIVATE_KEY/);
    expect(() =>
      parseEnv({
        ...valid,
        VAPID_PUBLIC_KEY: 'public',
        VAPID_PRIVATE_KEY: 'private',
        VAPID_SUBJECT: 'naticake.app',
      }),
    ).toThrow(/VAPID_SUBJECT/);

    const env = parseEnv({
      ...valid,
      VAPID_PUBLIC_KEY: 'public',
      VAPID_PRIVATE_KEY: 'private',
      VAPID_SUBJECT: 'mailto:dev@naticake.app',
    });
    expect(pushConfigFrom(env)).toEqual({
      publicKey: 'public',
      privateKey: 'private',
      subject: 'mailto:dev@naticake.app',
    });
  });

  it('builds the WhatsApp config with the default Graph API version', () => {
    const env = parseEnv({
      ...valid,
      WHATSAPP_VERIFY_TOKEN: 'verify',
      WHATSAPP_APP_SECRET: 'secret',
      WHATSAPP_ACCESS_TOKEN: 'token',
      WHATSAPP_PHONE_NUMBER_ID: '123',
    });

    expect(whatsappConfigFrom(env)).toEqual({
      verifyToken: 'verify',
      appSecret: 'secret',
      accessToken: 'token',
      phoneNumberId: '123',
      graphApiVersion: 'v27.0',
    });
  });

  describe('WhatsApp catalog product link', () => {
    const catalogEnv = {
      ...valid,
      WHATSAPP_CATALOG_ID: '1043365248818299',
      WHATSAPP_ACCESS_TOKEN: 'token',
      WHATSAPP_VERIFY_TOKEN: 'verify',
      WHATSAPP_APP_SECRET: 'secret',
      WHATSAPP_PHONE_NUMBER_ID: '123',
    };

    it('tells public https URLs from local and LAN ones', () => {
      expect(isPublicHttpsUrl('https://naticake.vercel.app')).toBe(true);
      expect(isPublicHttpsUrl('https://x.trycloudflare.com')).toBe(true);
      expect(isPublicHttpsUrl('http://naticake.vercel.app')).toBe(false);
      expect(isPublicHttpsUrl('https://localhost:5173')).toBe(false);
      expect(isPublicHttpsUrl('https://192.168.1.6:5173')).toBe(false);
      expect(isPublicHttpsUrl('https://172.20.0.1')).toBe(false);
      expect(isPublicHttpsUrl('not a url')).toBe(false);
    });

    it('skips local dev origins and uses the first public candidate', () => {
      const env = parseEnv({
        ...catalogEnv,
        ALLOWED_ORIGINS: 'http://localhost:5173,http://192.168.1.6:5173',
        PUBLIC_API_URL: 'https://tunnel.trycloudflare.com',
      });
      expect(whatsappCatalogConfigFrom(env)?.productLink).toBe('https://tunnel.trycloudflare.com');
    });

    it('prefers the configured link', () => {
      const env = parseEnv({
        ...catalogEnv,
        WHATSAPP_CATALOG_PRODUCT_LINK: 'https://naticake.vercel.app',
        PUBLIC_API_URL: 'https://tunnel.trycloudflare.com',
      });
      expect(whatsappCatalogConfigFrom(env)?.productLink).toBe('https://naticake.vercel.app');
    });

    it('rejects a configured link Meta cannot reach', () => {
      expect(() =>
        parseEnv({ ...catalogEnv, WHATSAPP_CATALOG_PRODUCT_LINK: 'http://localhost:5173' }),
      ).toThrow(/WHATSAPP_CATALOG_PRODUCT_LINK/);
    });
  });

  describe('online payments', () => {
    const wompiKeys = { WOMPI_PRIVATE_KEY: 'prv_test_x', WOMPI_EVENTS_SECRET: 'test_events_x' };

    it('turns no gateway on by default', () => {
      expect(paymentsConfigFrom(parseEnv(valid))).toBeNull();
    });

    it('uses Wompi only when PAYMENT_GATEWAY says so, and requires its keys', () => {
      expect(
        paymentsConfigFrom(parseEnv({ ...valid, PAYMENT_GATEWAY: 'wompi', ...wompiKeys })),
      ).toEqual({
        kind: 'wompi',
        privateKey: 'prv_test_x',
        eventsSecret: 'test_events_x',
      });
      expect(() => parseEnv({ ...valid, PAYMENT_GATEWAY: 'wompi' })).toThrow(/WOMPI_PRIVATE_KEY/);
      // Keys alone never turn payments on: the gateway is chosen explicitly.
      expect(() => parseEnv({ ...valid, ...wompiKeys })).toThrow(/PAYMENT_GATEWAY is not wompi/);
    });

    it('serves the fake gateway at PUBLIC_API_URL, never in production', () => {
      const tunnel = 'https://tunnel.trycloudflare.com';
      expect(
        paymentsConfigFrom(parseEnv({ ...valid, PAYMENT_GATEWAY: 'fake', PUBLIC_API_URL: tunnel })),
      ).toEqual({ kind: 'fake', publicBaseUrl: tunnel });
      expect(() => parseEnv({ ...valid, PAYMENT_GATEWAY: 'fake' })).toThrow(/PUBLIC_API_URL/);
      expect(() =>
        parseEnv({ ...validProduction, PAYMENT_GATEWAY: 'fake', PUBLIC_API_URL: tunnel }),
      ).toThrow(/not allowed in production/);
    });

    it('allows the test-orders checkout in production, with PUBLIC_API_URL', () => {
      const api = 'https://naticake-backend.onrender.com';
      expect(
        testPaymentsConfigFrom(
          parseEnv({ ...validProduction, TEST_PAYMENT_GATEWAY: 'fake', PUBLIC_API_URL: api }),
        ),
      ).toEqual({ kind: 'fake', publicBaseUrl: api });
      expect(testPaymentsConfigFrom(parseEnv(valid))).toBeNull();
      expect(() => parseEnv({ ...valid, TEST_PAYMENT_GATEWAY: 'fake' })).toThrow(/PUBLIC_API_URL/);
      expect(() =>
        parseEnv({
          ...valid,
          PAYMENT_GATEWAY: 'fake',
          TEST_PAYMENT_GATEWAY: 'fake',
          PUBLIC_API_URL: api,
        }),
      ).toThrow(/TEST_PAYMENT_GATEWAY/);
    });
  });

  it('reports APP_VERSION, else the commit Render sets, else "dev"', () => {
    expect(appVersionFrom(parseEnv(valid))).toBe('dev');
    expect(appVersionFrom(parseEnv({ ...valid, RENDER_GIT_COMMIT: 'abc123' }))).toBe('abc123');
    expect(
      appVersionFrom(parseEnv({ ...valid, APP_VERSION: '1.2.0', RENDER_GIT_COMMIT: 'abc123' })),
    ).toBe('1.2.0');
  });

  it('builds the Gemini config with defaults and parsed fallbacks', () => {
    const env = parseEnv({
      ...valid,
      GEMINI_API_KEY: 'key',
      GEMINI_FALLBACK_MODELS: 'a, b,,',
      GEMINI_THINKING_LEVEL: 'low',
    });

    expect(geminiConfigFrom(env)).toEqual({
      apiKey: 'key',
      model: 'gemini-flash-latest',
      fallbackModels: ['a', 'b'],
      thinkingLevel: 'low',
      timeoutMs: 30_000,
    });
  });

  it('.env.example is valid once the secrets are filled in', () => {
    const example = parseDotenv(
      readFileSync(new URL('../../../.env.example', import.meta.url), 'utf8'),
    );

    expect(() => parseEnv({ ...example, JWT_SECRET: 'x'.repeat(32) })).not.toThrow();
  });
});
