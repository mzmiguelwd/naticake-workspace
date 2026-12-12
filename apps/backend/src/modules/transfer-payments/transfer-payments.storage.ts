import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type { Env } from '../../config/env.js';
import { HTTP_STATUS } from '../../shared/http/http-status.js';
import {
  PROOF_MIME_TYPES,
  PROOF_STORAGE_TIMEOUT_MS,
  type ProofMimeType,
} from './transfer-payments.constants.js';

/** Private storage of transfer proofs: nothing here is ever served by URL. */
export interface ProofStorage {
  /** Stores the file and returns its key (`<uuid>.<ext>`). */
  save(data: Buffer, mimeType: ProofMimeType): Promise<string>;
  /** The file and its type, or null when the key is unknown. */
  read(key: string): Promise<{ data: Buffer; mimeType: ProofMimeType } | null>;
}

export type ProofStorageConfig =
  | { driver: 'local'; directory: string }
  | { driver: 'supabase'; url: string; serviceRoleKey: string; bucket: string };

export type ProofStorageEnv = Pick<
  Env,
  | 'IMAGE_STORAGE_DRIVER'
  | 'IMAGE_STORAGE_SUPABASE_URL'
  | 'IMAGE_STORAGE_SUPABASE_SERVICE_ROLE_KEY'
  | 'PAYMENT_PROOFS_LOCAL_DIR'
  | 'PAYMENT_PROOFS_SUPABASE_BUCKET'
>;

/** Keys are generated here, so anything else (`../x`, other extensions) is refused. */
const KEY_PATTERN = /^[0-9a-f-]{36}\.(jpg|png|webp|pdf)$/;
const MIME_BY_EXTENSION = Object.fromEntries(
  Object.entries(PROOF_MIME_TYPES).map(([mime, extension]) => [extension, mime]),
) as Record<string, ProofMimeType>;

const newKey = (mimeType: ProofMimeType) => `${randomUUID()}.${PROOF_MIME_TYPES[mimeType]}`;
const mimeOf = (key: string): ProofMimeType | null =>
  KEY_PATTERN.test(key) ? (MIME_BY_EXTENSION[key.split('.').pop() ?? ''] ?? null) : null;

function createLocalProofStorage(directory: string): ProofStorage {
  return {
    async save(data, mimeType) {
      const key = newKey(mimeType);
      await mkdir(directory, { recursive: true });
      await writeFile(path.join(directory, key), data, { flag: 'wx' });
      return key;
    },
    async read(key) {
      const mimeType = mimeOf(key);
      if (!mimeType) return null;
      try {
        return { data: await readFile(path.join(directory, key)), mimeType };
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
        throw error;
      }
    },
  };
}

function createSupabaseProofStorage(config: {
  url: string;
  serviceRoleKey: string;
  bucket: string;
}): ProofStorage {
  const objectApi = `${config.url.replace(/\/+$/, '')}/storage/v1/object/${encodeURIComponent(config.bucket)}`;
  const authorization = { Authorization: `Bearer ${config.serviceRoleKey}` };
  const timeout = () => AbortSignal.timeout(PROOF_STORAGE_TIMEOUT_MS);

  return {
    async save(data, mimeType) {
      const key = newKey(mimeType);
      const response = await fetch(`${objectApi}/${key}`, {
        method: 'POST',
        headers: { ...authorization, 'Content-Type': mimeType },
        body: new Uint8Array(data),
        signal: timeout(),
      });
      if (!response.ok) throw new Error(`Supabase Storage answered ${response.status}`);
      return key;
    },
    async read(key) {
      const mimeType = mimeOf(key);
      if (!mimeType) return null;
      // Private bucket: only the service role can read, and only the API holds it.
      const response = await fetch(`${objectApi}/${key}`, {
        headers: authorization,
        signal: timeout(),
      });
      if (response.status === HTTP_STATUS.notFound || response.status === HTTP_STATUS.badRequest) {
        return null;
      }
      if (!response.ok) throw new Error(`Supabase Storage answered ${response.status}`);
      return { data: Buffer.from(await response.arrayBuffer()), mimeType };
    },
  };
}

export function createProofStorage(config: ProofStorageConfig): ProofStorage {
  return config.driver === 'local'
    ? createLocalProofStorage(config.directory)
    : createSupabaseProofStorage(config);
}

/** Proofs follow the image driver, in their own private place. Composition root only. */
export function resolveProofStorageConfig(source: ProofStorageEnv): ProofStorageConfig {
  if (source.IMAGE_STORAGE_DRIVER === 'local') {
    return {
      driver: 'local',
      directory: path.resolve(process.cwd(), source.PAYMENT_PROOFS_LOCAL_DIR),
    };
  }
  // env.ts already rejects a supabase driver without these two values.
  if (!source.IMAGE_STORAGE_SUPABASE_URL || !source.IMAGE_STORAGE_SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('Supabase proof storage is not configured');
  }
  return {
    driver: 'supabase',
    url: source.IMAGE_STORAGE_SUPABASE_URL,
    serviceRoleKey: source.IMAGE_STORAGE_SUPABASE_SERVICE_ROLE_KEY,
    bucket: source.PAYMENT_PROOFS_SUPABASE_BUCKET,
  };
}
