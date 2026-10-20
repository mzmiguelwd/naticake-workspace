import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Dummy values so env validation passes without a real .env or database.
    // Same values as the CI workflow (.github/workflows/ci-cd.yaml).
    env: {
      NODE_ENV: 'test',
      PORT: '3000',
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
      DIRECT_URL: 'postgresql://user:pass@localhost:5432/db',
      JWT_SECRET: 'test-only-secret-with-at-least-32-characters',
      CORS_ORIGINS: 'http://localhost:5173',
      LOG_LEVEL: 'silent',
    },
  },
});
