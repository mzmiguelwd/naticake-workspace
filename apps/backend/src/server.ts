import { env } from './config/index.js';
import { createApp } from './app.js';
import { prisma } from './shared/db/prisma.js';
import { pingDatabase } from './shared/db/raw/health.js';
import { logger } from './shared/logger/index.js';

const app = createApp({ checkDatabase: pingDatabase, logger });

const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT, nodeEnv: env.NODE_ENV }, 'Naticake API escuchando');
});

function shutdown(signal: string) {
  logger.info({ signal }, 'Señal recibida, cerrando el servidor');
  server.close(() => {
    void prisma.$disconnect().finally(() => process.exit(0));
  });
  setTimeout(() => process.exit(1), 30_000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  logger.fatal({ err: reason }, 'Promesa rechazada sin manejar');
  process.exit(1);
});
process.on('uncaughtException', (err) => {
  logger.fatal({ err }, 'Excepción sin capturar');
  process.exit(1);
});
