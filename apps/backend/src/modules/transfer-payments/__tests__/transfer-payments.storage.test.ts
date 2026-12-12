import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { createProofStorage, resolveProofStorageConfig } from '../transfer-payments.storage.js';

let directory: string | null = null;

afterEach(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
  directory = null;
});

describe('local proof storage', () => {
  it('stores a proof under a generated key and reads it back with its type', async () => {
    directory = await mkdtemp(path.join(tmpdir(), 'proofs-'));
    const storage = createProofStorage({ driver: 'local', directory });

    const key = await storage.save(Buffer.from('%PDF-1.7'), 'application/pdf');

    expect(key).toMatch(/^[0-9a-f-]{36}\.pdf$/);
    await expect(storage.read(key)).resolves.toEqual({
      data: Buffer.from('%PDF-1.7'),
      mimeType: 'application/pdf',
    });
  });

  it('never reads a key it did not generate', async () => {
    directory = await mkdtemp(path.join(tmpdir(), 'proofs-'));
    const storage = createProofStorage({ driver: 'local', directory });

    for (const key of ['../secret.pdf', 'x.exe', '0b7c2d43-3a1e-4bb6-9d51-6a3a9c2a0c11.pdf']) {
      await expect(storage.read(key)).resolves.toBeNull();
    }
  });
});

describe('proof storage config', () => {
  it('uses the private bucket with the image credentials on Supabase', () => {
    expect(
      resolveProofStorageConfig({
        IMAGE_STORAGE_DRIVER: 'supabase',
        IMAGE_STORAGE_SUPABASE_URL: 'https://project.supabase.co',
        IMAGE_STORAGE_SUPABASE_SERVICE_ROLE_KEY: 'service-role',
        PAYMENT_PROOFS_LOCAL_DIR: 'payment-proofs',
        PAYMENT_PROOFS_SUPABASE_BUCKET: 'payment-proofs',
      }),
    ).toEqual({
      driver: 'supabase',
      url: 'https://project.supabase.co',
      serviceRoleKey: 'service-role',
      bucket: 'payment-proofs',
    });
  });
});
