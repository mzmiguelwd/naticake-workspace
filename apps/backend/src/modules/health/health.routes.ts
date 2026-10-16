import { Router } from 'express';

export type DatabaseCheck = () => Promise<void>;

const DB_TIMEOUT_MS = 3_000;

async function withTimeout(promise: Promise<void>, ms: number): Promise<void> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error('Tiempo de espera agotado consultando la base de datos')),
      ms,
    );
  });
  try {
    await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

export function createHealthRouter(checkDatabase: DatabaseCheck): Router {
  const router = Router();

  router.get('/', async (req, res) => {
    try {
      await withTimeout(checkDatabase(), DB_TIMEOUT_MS);
      res.status(200).json({ status: 'ok' });
    } catch (err) {
      req.log.error({ err }, 'Health check: la base de datos no responde');
      res.status(503).json({ status: 'degraded' });
    }
  });

  return router;
}
