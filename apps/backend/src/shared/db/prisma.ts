import { PrismaPg } from '@prisma/adapter-pg';

import { env } from '../../config/index.js';
import { PrismaClient } from '../../generated/prisma/client.js';

// The application connects with DATABASE_URL (Session pooler in production).
// Migrations and `prisma generate` use DIRECT_URL, read by prisma.config.ts.
// Only repositories, server.ts and this folder may import this client (see eslint.config.js).
const adapter = new PrismaPg({ connectionString: env.DATABASE_URL });

export const prisma = new PrismaClient({ adapter });
