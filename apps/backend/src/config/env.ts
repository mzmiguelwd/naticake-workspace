import { z } from 'zod';

// Single source of truth for the environment variables the backend reads.
// Keep it in sync with apps/backend/.env.example and render.yaml.
// Note: an empty string is NOT treated as "unset", so a variable such as LOG_LEVEL=""
// fails validation instead of falling back to its default.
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
  .pipe(
    z
      .array(
        z.string().refine(isExactOrigin, 'must be an exact origin such as https://example.com'),
      )
      .min(1),
  );

const envSchema = z
  .object({
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    // Commit SHA of the running build. Render sets it automatically; locally it is unset.
    // /health reports it as `version`, and the deploy workflow waits for it to match.
    // An empty value is invalid: it would make /health report an empty version.
    RENDER_GIT_COMMIT: z.string().min(1).optional(),
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    // Used by the application at runtime.
    DATABASE_URL: z.string().min(1),
    // Only the Prisma CLI needs it, but it is required here too so a missing value
    // fails at startup instead of at the next migration.
    DIRECT_URL: z.string().min(1),
    IMAGE_STORAGE_DRIVER: z.enum(['local', 'supabase']).default('local'),
    IMAGE_STORAGE_LOCAL_DIR: z.string().min(1).optional(),
    SUPABASE_URL: z.string().url().optional(),
    SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
    SUPABASE_STORAGE_BUCKET: z.string().min(1).optional(),
    JWT_SECRET: z.string().min(32),
    // Number of trusted proxy hops in front of the app. Required in production: a wrong value
    // breaks per-IP rate limiting. Outside production it is optional and the app uses 0.
    TRUST_PROXY_HOPS: z.coerce.number().int().nonnegative().max(128).optional(),
    // Browser origins allowed to call cookie routes (POST /auth/refresh and /auth/logout).
    // Comma separated, e.g. "https://naticake.vercel.app". Optional outside production,
    // where the auth router falls back to the local Vite origins.
    ALLOWED_ORIGINS: originList.optional(),
  })
  .superRefine((env, ctx) => {
    if (env.IMAGE_STORAGE_DRIVER === 'supabase') {
      for (const key of ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'] as const) {
        if (!env[key]) {
          ctx.addIssue({
            code: 'custom',
            path: [key],
            message: `is required when IMAGE_STORAGE_DRIVER is supabase`,
          });
        }
      }
    }

    // Without it, production would silently accept only localhost and refresh would answer 403.
    if (env.NODE_ENV === 'production' && env.ALLOWED_ORIGINS === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['ALLOWED_ORIGINS'],
        message: 'is required when NODE_ENV is production',
      });
    }
    if (env.NODE_ENV === 'production' && env.TRUST_PROXY_HOPS === undefined) {
      ctx.addIssue({
        code: 'custom',
        path: ['TRUST_PROXY_HOPS'],
        message: 'is required when NODE_ENV is production',
      });
    }
  });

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
