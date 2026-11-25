import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Vitest does not load .env. These values only satisfy the env validation.
    // The database URLs point at a closed port so a test that reaches Prisma by mistake
    // fails loudly instead of touching a real database.
    env: {
      NODE_ENV: 'test',
      PORT: '3000',
      DATABASE_URL: 'postgresql://user:pass@127.0.0.1:1/unreachable',
      DIRECT_URL: 'postgresql://user:pass@127.0.0.1:1/unreachable',
      JWT_SECRET: 'test-only-secret-with-at-least-32-characters',
      LOG_LEVEL: 'silent',
    },
  },
});
