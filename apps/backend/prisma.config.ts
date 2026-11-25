import 'dotenv/config';

import { defineConfig, env } from 'prisma/config';

// The Prisma CLI (migrate, generate, studio) reads DIRECT_URL:
// a direct connection or the Supabase pooler in session mode (port 5432),
// never transaction mode (port 6543). The running app uses DATABASE_URL instead.
// env() throws if the variable is missing, and that includes `prisma generate`.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: env('DIRECT_URL'),
  },
});
