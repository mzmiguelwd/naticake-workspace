import { z } from 'zod';

// Single source of truth for the environment variables the backend reads.
// Keep it in sync with apps/backend/.env.example and render.yaml.
// Note: an empty string is NOT treated as "unset", so a variable such as LOG_LEVEL=""
// fails validation instead of falling back to its default.

const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;
const NODE_ENVIRONMENTS = ['development', 'test', 'production'] as const;
const IMAGE_STORAGE_DRIVERS = ['local', 'supabase'] as const;

const DEFAULT_LOG_LEVEL = 'info';
const DEFAULT_NODE_ENV = 'development';
const DEFAULT_PORT = 3000;
const DEFAULT_IMAGE_STORAGE_DRIVER = 'local';
const MIN_JWT_SECRET_LENGTH = 32;
const MAX_PORT = 65_535;
const MAX_TRUSTED_PROXY_HOPS = 128;

const DEFAULT_WHATSAPP_GRAPH_API_VERSION = 'v27.0';
const PUSH_KEYS = ['VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'VAPID_SUBJECT'] as const;

const WHATSAPP_REQUIRED_KEYS = [
  'WHATSAPP_VERIFY_TOKEN',
  'WHATSAPP_APP_SECRET',
  'WHATSAPP_ACCESS_TOKEN',
  'WHATSAPP_PHONE_NUMBER_ID',
] as const;

// Google alias that always points to the current Flash model. Override with an exact model id.
const DEFAULT_GEMINI_MODEL = 'gemini-flash-latest';

const DEFAULT_LOCAL_IMAGE_DIR = 'uploads';
const DEFAULT_IMAGE_STORAGE_SUPABASE_BUCKET = 'menu-images';
const PAYMENT_GATEWAYS = ['wompi', 'fake'] as const;

const ISSUE_MESSAGES = {
  invalidOrigin: 'must be an exact origin such as https://example.com',
  requiredWithSupabase: 'is required when IMAGE_STORAGE_DRIVER is supabase',
  requiredInProduction: 'is required when NODE_ENV is production',
  whatsappIncomplete: 'is required when any WHATSAPP_* credential is set',
  pushIncomplete: 'is required when any VAPID_* key is set',
  requiredWithWompi: 'is required when PAYMENT_GATEWAY is wompi',
  requiredWithFakePayments: 'is required when PAYMENT_GATEWAY is fake (the tunnel URL)',
  wompiKeysWithoutGateway: 'is set but PAYMENT_GATEWAY is not wompi',
  fakePaymentsInProduction:
    'the fake payment gateway is not allowed in production (use TEST_PAYMENT_GATEWAY for test orders)',
  testGatewayWithFake: 'is redundant when PAYMENT_GATEWAY is fake',
  supabaseInProduction:
    'must be supabase when NODE_ENV is production (the local disk is ephemeral)',
} as const;

// An allowed origin must be exactly what a browser sends in the Origin header:
// scheme + host (+ port), with no path and no trailing slash.
function isExactOrigin(value: string): boolean {
  try {
    return new URL(value).origin === value;
  } catch {
    return false;
  }
}

const originList = z
  .string()
  .min(1)
  .transform((value) =>
    value
      .split(',')
      .map((origin) => origin.trim())
      .filter((origin) => origin.length > 0),
  )
  .pipe(z.array(z.string().refine(isExactOrigin, ISSUE_MESSAGES.invalidOrigin)).min(1));

const envSchema = z
  .object({
    LOG_LEVEL: z.enum(LOG_LEVELS).default(DEFAULT_LOG_LEVEL),
    // Version of the running build (usually the commit SHA). /health reports it as `version`,
    // and the deploy workflow waits for it to match. When unset, RENDER_GIT_COMMIT (set by
    // Render automatically) is used. Empty values are invalid: /health would report "".
    APP_VERSION: z.string().min(1).optional(),
    RENDER_GIT_COMMIT: z.string().min(1).optional(),
    NODE_ENV: z.enum(NODE_ENVIRONMENTS).default(DEFAULT_NODE_ENV),
    PORT: z.coerce.number().int().positive().max(MAX_PORT).default(DEFAULT_PORT),
    // Used by the application at runtime.
    DATABASE_URL: z.string().min(1),
    // Only the Prisma CLI needs it, but it is required here too so a missing value
    // fails at startup instead of at the next migration.
    DIRECT_URL: z.string().min(1),
    IMAGE_STORAGE_DRIVER: z.enum(IMAGE_STORAGE_DRIVERS).default(DEFAULT_IMAGE_STORAGE_DRIVER),
    IMAGE_STORAGE_LOCAL_DIR: z.string().min(1).default(DEFAULT_LOCAL_IMAGE_DIR),
    // Supabase Storage, used when IMAGE_STORAGE_DRIVER=supabase (always in production).
    IMAGE_STORAGE_SUPABASE_URL: z.url().optional(),
    IMAGE_STORAGE_SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
    IMAGE_STORAGE_SUPABASE_BUCKET: z.string().min(1).default(DEFAULT_IMAGE_STORAGE_SUPABASE_BUCKET),
    JWT_SECRET: z.string().min(MIN_JWT_SECRET_LENGTH),
    // Number of trusted proxy hops in front of the app. Required in production: a wrong value
    // breaks per-IP rate limiting. Outside production it is optional and the app uses 0.
    TRUST_PROXY_HOPS: z
      .string()
      .trim()
      .min(1)
      .transform(Number)
      .pipe(z.number().int().nonnegative().max(MAX_TRUSTED_PROXY_HOPS))
      .optional(),
    // Browser origins allowed to call cookie routes (POST /auth/refresh and /auth/logout).
    // Comma separated, e.g. "https://naticake.app". Optional outside production,
    // where the auth router falls back to the local Vite origins.
    ALLOWED_ORIGINS: originList.optional(),
    // --- WhatsApp Cloud API (Meta). All four credentials or none: without them the
    // webhook answers 503 and the bot stays off, so the rest of the API keeps working.
    // Token you invent and paste in Meta's webhook configuration (GET verification).
    WHATSAPP_VERIFY_TOKEN: z.string().min(1).optional(),
    // App secret from Meta (App settings > Basic). Signs every webhook POST.
    WHATSAPP_APP_SECRET: z.string().min(1).optional(),
    // Access token used to send messages (temporary or System User token).
    WHATSAPP_ACCESS_TOKEN: z.string().min(1).optional(),
    // Phone Number ID of the WhatsApp Business number (not the phone number itself).
    WHATSAPP_PHONE_NUMBER_ID: z.string().min(1).optional(),
    // Meta commerce catalog linked to the WhatsApp number (native cart). Optional: without it the
    // bot uses list messages. Products are synced from the app (needs catalog_management).
    WHATSAPP_CATALOG_ID: z.string().regex(/^\d+$/).optional(),
    // "link" Meta requires for each catalog item (store page, Instagram...).
    // Meta drops non-public links, and WhatsApp then treats the products as missing (131009).
    WHATSAPP_CATALOG_PRODUCT_LINK: z
      .url()
      .refine(isPublicHttpsUrl, 'must be a public https URL (not localhost or a LAN address)')
      .optional(),
    // --- Push notifications (Web Push, VAPID). All three or none: without them the staff gets
    // no notifications. Generate the pair once: npx web-push generate-vapid-keys.
    VAPID_PUBLIC_KEY: z.string().min(1).optional(),
    VAPID_PRIVATE_KEY: z.string().min(1).optional(),
    // Who runs the server, for the push services: mailto: or https: URL.
    VAPID_SUBJECT: z
      .string()
      .regex(/^(mailto:|https:\/\/)/, 'must start with mailto: or https://')
      .optional(),
    // Public privacy policy page (the web app's /privacidad). When set, the bot's greeting links to
    // it: Ley 1581 de 2012 asks to inform customers how their data is used.
    PRIVACY_POLICY_URL: z
      .url()
      .refine(isPublicHttpsUrl, 'must be a public https URL (not localhost or a LAN address)')
      .optional(),
    WHATSAPP_GRAPH_API_VERSION: z
      .string()
      .regex(/^v\d+\.\d+$/)
      .default(DEFAULT_WHATSAPP_GRAPH_API_VERSION),
    // --- Gemini (Google AI Studio). Without a key the bot answers a fixed greeting.
    GEMINI_API_KEY: z.string().min(1).optional(),
    GEMINI_MODEL: z.string().min(1).default(DEFAULT_GEMINI_MODEL),
    // Comma-separated models tried when the main one is overloaded (503) or times out.
    GEMINI_FALLBACK_MODELS: z
      .string()
      .min(1)
      .transform((value) =>
        value
          .split(',')
          .map((name) => name.trim())
          .filter((name) => name.length > 0),
      )
      .optional(),
    // Reasoning effort for Gemini 3+ models. "minimal"/"low" answer much faster.
    GEMINI_THINKING_LEVEL: z.enum(['minimal', 'low', 'medium', 'high']).optional(),
    // Per-attempt timeout in milliseconds.
    GEMINI_TIMEOUT_MS: z.coerce.number().int().min(5_000).max(120_000).default(30_000),
    // --- Online payments. Unset: WhatsApp orders are paid by bank transfer with a proof.
    // wompi: real gateway (needs the WOMPI_* keys). fake: simulated checkout page served by this
    // backend at <PUBLIC_API_URL>/webhooks/fake-pay/..., for local development only.
    PAYMENT_GATEWAY: z.enum(PAYMENT_GATEWAYS).optional(),
    // Simulated checkout for TEST orders only (test phones, Dev role), allowed in production so
    // the bot can be demonstrated end to end. Real customers never get it. Needs PUBLIC_API_URL.
    TEST_PAYMENT_GATEWAY: z.enum(['fake']).optional(),
    // Sandbox keys start with prv_test_ / test_events_.
    WOMPI_PRIVATE_KEY: z.string().min(1).optional(),
    WOMPI_EVENTS_SECRET: z.string().min(1).optional(),
    // Optional override; by default it is derived from the private key prefix.
    WOMPI_API_URL: z.url().optional(),
    // Public URL of this backend (the tunnel in development). Serves the fake checkout page and
    // turns local image paths (/uploads/...) into absolute URLs Meta can download.
    PUBLIC_API_URL: z.url().optional(),
  })
  .superRefine((env, ctx) => {
    const fail = (key: string, message: string): void => {
      ctx.addIssue({ code: 'custom', path: [key], message });
    };
    const isProduction = env.NODE_ENV === 'production';

    if (env.IMAGE_STORAGE_DRIVER === 'supabase') {
      if (!env.IMAGE_STORAGE_SUPABASE_URL) {
        fail('IMAGE_STORAGE_SUPABASE_URL', ISSUE_MESSAGES.requiredWithSupabase);
      }
      if (!env.IMAGE_STORAGE_SUPABASE_SERVICE_ROLE_KEY) {
        fail('IMAGE_STORAGE_SUPABASE_SERVICE_ROLE_KEY', ISSUE_MESSAGES.requiredWithSupabase);
      }
    }

    if (isProduction && env.IMAGE_STORAGE_DRIVER !== 'supabase') {
      fail('IMAGE_STORAGE_DRIVER', ISSUE_MESSAGES.supabaseInProduction);
    }

    // Without it, production would silently accept only localhost and refresh would answer 403.
    if (isProduction && env.ALLOWED_ORIGINS === undefined) {
      fail('ALLOWED_ORIGINS', ISSUE_MESSAGES.requiredInProduction);
    }
    if (isProduction && env.TRUST_PROXY_HOPS === undefined) {
      fail('TRUST_PROXY_HOPS', ISSUE_MESSAGES.requiredInProduction);
    }

    // The gateway is chosen explicitly; keys alone never turn payments on.
    if (env.PAYMENT_GATEWAY === 'wompi') {
      if (!env.WOMPI_PRIVATE_KEY) fail('WOMPI_PRIVATE_KEY', ISSUE_MESSAGES.requiredWithWompi);
      if (!env.WOMPI_EVENTS_SECRET) fail('WOMPI_EVENTS_SECRET', ISSUE_MESSAGES.requiredWithWompi);
    } else {
      for (const key of ['WOMPI_PRIVATE_KEY', 'WOMPI_EVENTS_SECRET'] as const) {
        if (env[key] !== undefined) fail(key, ISSUE_MESSAGES.wompiKeysWithoutGateway);
      }
    }
    if (env.PAYMENT_GATEWAY === 'fake') {
      if (isProduction) fail('PAYMENT_GATEWAY', ISSUE_MESSAGES.fakePaymentsInProduction);
      if (!env.PUBLIC_API_URL) fail('PUBLIC_API_URL', ISSUE_MESSAGES.requiredWithFakePayments);
    }
    if (env.TEST_PAYMENT_GATEWAY) {
      // PAYMENT_GATEWAY=fake already simulates every order: two fake checkouts would collide.
      if (env.PAYMENT_GATEWAY === 'fake') {
        fail('TEST_PAYMENT_GATEWAY', ISSUE_MESSAGES.testGatewayWithFake);
      }
      if (!env.PUBLIC_API_URL) fail('PUBLIC_API_URL', ISSUE_MESSAGES.requiredWithFakePayments);
    }

    const pushKeysSet = PUSH_KEYS.filter((key) => env[key] !== undefined);
    if (pushKeysSet.length > 0) {
      for (const key of PUSH_KEYS) {
        if (env[key] === undefined) fail(key, ISSUE_MESSAGES.pushIncomplete);
      }
    }

    const whatsappKeysSet = WHATSAPP_REQUIRED_KEYS.filter((key) => env[key] !== undefined);
    if (whatsappKeysSet.length > 0) {
      for (const key of WHATSAPP_REQUIRED_KEYS) {
        if (env[key] === undefined) fail(key, ISSUE_MESSAGES.whatsappIncomplete);
      }
    }
  });

/** Web Push keys when the three are set, otherwise null (no staff notifications). */
export function pushConfigFrom(
  env: Env,
): { publicKey: string; privateKey: string; subject: string } | null {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY || !env.VAPID_SUBJECT) return null;
  return {
    publicKey: env.VAPID_PUBLIC_KEY,
    privateKey: env.VAPID_PRIVATE_KEY,
    subject: env.VAPID_SUBJECT,
  };
}

/** WhatsApp credentials when all of them are configured, otherwise null (bot disabled). */
export function whatsappConfigFrom(env: Env): WhatsAppConfig | null {
  if (
    !env.WHATSAPP_VERIFY_TOKEN ||
    !env.WHATSAPP_APP_SECRET ||
    !env.WHATSAPP_ACCESS_TOKEN ||
    !env.WHATSAPP_PHONE_NUMBER_ID
  ) {
    return null;
  }

  return {
    verifyToken: env.WHATSAPP_VERIFY_TOKEN,
    appSecret: env.WHATSAPP_APP_SECRET,
    accessToken: env.WHATSAPP_ACCESS_TOKEN,
    phoneNumberId: env.WHATSAPP_PHONE_NUMBER_ID,
    graphApiVersion: env.WHATSAPP_GRAPH_API_VERSION,
  };
}

export interface WhatsAppConfig {
  verifyToken: string;
  appSecret: string;
  accessToken: string;
  phoneNumberId: string;
  graphApiVersion: string;
}

export interface WhatsAppCatalogConfig {
  catalogId: string;
  accessToken: string;
  graphApiVersion: string;
  /** Base used to make relative image paths absolute (null: relative images are skipped). */
  publicBaseUrl: string | null;
  productLink: string;
}

const PRIVATE_HOST =
  /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0$|\[?::1\]?$)|\.local$/i;

/** True for an https URL that Meta can reach (not localhost or a private LAN address). */
export function isPublicHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !PRIVATE_HOST.test(url.hostname);
  } catch {
    return false;
  }
}

/** Catalog sync settings, or null when no catalog (or no WhatsApp) is configured. */
export function whatsappCatalogConfigFrom(env: Env): WhatsAppCatalogConfig | null {
  if (!env.WHATSAPP_CATALOG_ID || !env.WHATSAPP_ACCESS_TOKEN) return null;

  const publicBaseUrl = env.PUBLIC_API_URL ?? null;
  return {
    catalogId: env.WHATSAPP_CATALOG_ID,
    accessToken: env.WHATSAPP_ACCESS_TOKEN,
    graphApiVersion: env.WHATSAPP_GRAPH_API_VERSION,
    publicBaseUrl,
    // Every product needs a public link: a local dev origin would leave it unsendable.
    productLink:
      [env.WHATSAPP_CATALOG_PRODUCT_LINK, ...(env.ALLOWED_ORIGINS ?? []), publicBaseUrl].find(
        (candidate): candidate is string => !!candidate && isPublicHttpsUrl(candidate),
      ) ?? 'https://www.whatsapp.com',
  };
}

export type Env = z.infer<typeof envSchema>;

/**
 * Validates a set of environment variables.
 * Throws an Error naming every missing or invalid variable (never their values).
 */
export function parseEnv(source: NodeJS.ProcessEnv): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const detail = result.error.issues
      .map((issue) => `  - ${issue.path.map(String).join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${detail}`);
  }
  return result.data;
}

/** Gemini credentials, or null when the LLM is not configured. */
export function geminiConfigFrom(env: Env): GeminiConfig | null {
  return env.GEMINI_API_KEY
    ? {
        apiKey: env.GEMINI_API_KEY,
        model: env.GEMINI_MODEL,
        fallbackModels: env.GEMINI_FALLBACK_MODELS ?? [],
        thinkingLevel: env.GEMINI_THINKING_LEVEL ?? null,
        timeoutMs: env.GEMINI_TIMEOUT_MS,
      }
    : null;
}

export interface GeminiConfig {
  apiKey: string;
  model: string;
  fallbackModels: string[];
  thinkingLevel: 'minimal' | 'low' | 'medium' | 'high' | null;
  timeoutMs: number;
}

export type PaymentsConfig =
  | { kind: 'wompi'; privateKey: string; eventsSecret: string; apiUrl?: string }
  | { kind: 'fake'; publicBaseUrl: string };

/** The gateway PAYMENT_GATEWAY names (parseEnv already checked its settings), or null. */
export function paymentsConfigFrom(env: Env): PaymentsConfig | null {
  if (env.PAYMENT_GATEWAY === 'wompi' && env.WOMPI_PRIVATE_KEY && env.WOMPI_EVENTS_SECRET) {
    return {
      kind: 'wompi',
      privateKey: env.WOMPI_PRIVATE_KEY,
      eventsSecret: env.WOMPI_EVENTS_SECRET,
      ...(env.WOMPI_API_URL ? { apiUrl: env.WOMPI_API_URL } : {}),
    };
  }
  if (env.PAYMENT_GATEWAY === 'fake' && env.PUBLIC_API_URL) {
    return { kind: 'fake', publicBaseUrl: env.PUBLIC_API_URL };
  }
  return null;
}

/** The simulated checkout for test orders only (TEST_PAYMENT_GATEWAY), or null. */
export function testPaymentsConfigFrom(env: Env): Extract<PaymentsConfig, { kind: 'fake' }> | null {
  return env.TEST_PAYMENT_GATEWAY === 'fake' && env.PUBLIC_API_URL
    ? { kind: 'fake', publicBaseUrl: env.PUBLIC_API_URL }
    : null;
}

/** Version reported by /health: APP_VERSION, else the commit Render sets, else "dev". */
export function appVersionFrom(env: Env): string {
  return env.APP_VERSION ?? env.RENDER_GIT_COMMIT ?? 'dev';
}
