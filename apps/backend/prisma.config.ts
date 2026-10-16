import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

// El CLI de Prisma (migrate, generate, studio) usa DIRECT_URL:
// conexión directa o pooler en modo sesión (puerto 5432), nunca modo transacción (6543).
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: env('DIRECT_URL'),
  },
});
