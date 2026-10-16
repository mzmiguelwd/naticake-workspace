import { parseEnv } from './env.js';

function loadEnv() {
  try {
    return parseEnv(process.env);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

/** Configuración validada. Si falta algo, el proceso termina con código 1. */
export const env = loadEnv();
