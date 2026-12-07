import { type Env, geminiConfigFrom, parseEnv, whatsappConfigFrom } from './env.js';

export type { GeminiConfig, WhatsAppConfig } from './env.js';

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

/** WhatsApp Cloud API credentials, or null when the bot is not configured. */
export const whatsappConfig = whatsappConfigFrom(env);

/** Gemini API credentials, or null when the bot runs without an LLM. */
export const geminiConfig = geminiConfigFrom(env);
