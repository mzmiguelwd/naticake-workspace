import { type Env, parseEnv } from './env.js';

// Reads process.env once, when this module is first imported.
// The logger cannot be used here because it depends on this configuration,
// so a failure is reported with console.error.
function loadEnv(): Env {
  try {
    return parseEnv(process.env);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

/** Validated configuration. If any variable is missing or invalid, the process exits with code 1. */
export const env = loadEnv();
