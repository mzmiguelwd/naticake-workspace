import { parseEnv } from './env.js';

function loadEnv() {
  try {
    return parseEnv(process.env);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

/** Validated configuration. If anything is missing, the process exits with code 1. */
export const env = loadEnv();
