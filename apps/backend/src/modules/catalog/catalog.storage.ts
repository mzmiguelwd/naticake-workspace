import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type { Env } from '../../config/env.js';
import { HTTP_STATUS } from '../../shared/http/http-status.js';
import {
  IMAGE_EXTENSIONS,
  type ImageMimeType,
  SUPABASE_PRODUCTS_FOLDER,
  SUPABASE_REQUEST_TIMEOUT_MS,
  UPLOADS_PUBLIC_PREFIX,
} from './catalog.constants.js';
import { catalogErrors } from './catalog.errors.js';
import type { UploadedImage } from './catalog.types.js';

export type ImageStorageConfig =
  | { driver: 'local'; directory: string }
  | { driver: 'supabase'; url: string; serviceRoleKey: string; bucket: string };

export interface ImageStorage {
  /** Stores the image and returns the URL clients will use. */
  save(image: UploadedImage, folder?: string): Promise<string>;
  /** Removes an image this storage created. URLs it does not own are ignored. */
  remove(url: string): Promise<void>;
}

export type ImageStorageEnv = Pick<
  Env,
  | 'IMAGE_STORAGE_DRIVER'
  | 'IMAGE_STORAGE_LOCAL_DIR'
  | 'IMAGE_STORAGE_SUPABASE_URL'
  | 'IMAGE_STORAGE_SUPABASE_SERVICE_ROLE_KEY'
  | 'IMAGE_STORAGE_SUPABASE_BUCKET'
>;

const objectNameFor = (mimeType: ImageMimeType): string =>
  `${randomUUID()}.${IMAGE_EXTENSIONS[mimeType]}`;

function createLocalStorage(directory: string): ImageStorage {
  const urlPrefix = `${UPLOADS_PUBLIC_PREFIX}/`;

  return {
    async save({ mimeType, data }) {
      const objectName = objectNameFor(mimeType);

      try {
        await mkdir(directory, { recursive: true });
        await writeFile(path.join(directory, objectName), data, { flag: 'wx' });
      } catch (cause) {
        throw catalogErrors.imageUploadFailed(cause);
      }

      return `${urlPrefix}${objectName}`;
    },

    async remove(url) {
      if (!url.startsWith(urlPrefix)) return;

      // basename keeps a crafted URL from escaping the uploads directory.
      await unlink(path.join(directory, path.basename(url))).catch(
        (error: NodeJS.ErrnoException) => {
          if (error.code !== 'ENOENT') throw error;
        },
      );
    },
  };
}

function createSupabaseStorage(config: {
  url: string;
  serviceRoleKey: string;
  bucket: string;
}): ImageStorage {
  let baseUrl = config.url;
  while (baseUrl.endsWith('/')) {
    baseUrl = baseUrl.slice(0, -1);
  }
  const bucketPath = encodeURIComponent(config.bucket);
  const objectApi = `${baseUrl}/storage/v1/object/${bucketPath}`;
  const publicPrefix = `${baseUrl}/storage/v1/object/public/${bucketPath}/`;
  const authorization = { Authorization: `Bearer ${config.serviceRoleKey}` };
  const timeout = () => AbortSignal.timeout(SUPABASE_REQUEST_TIMEOUT_MS);

  return {
    async save({ mimeType, data }, folder = SUPABASE_PRODUCTS_FOLDER) {
      const objectPath = `${folder}/${objectNameFor(mimeType)}`;
      const response = await fetch(`${objectApi}/${objectPath}`, {
        method: 'POST',
        headers: { ...authorization, 'Content-Type': mimeType },
        body: new Uint8Array(data),
        signal: timeout(),
      }).catch((cause: unknown) => {
        throw catalogErrors.imageUploadFailed(cause);
      });

      if (!response.ok) {
        throw catalogErrors.imageUploadFailed(
          new Error(`Supabase Storage answered ${response.status}`),
        );
      }

      return `${publicPrefix}${objectPath}`;
    },

    async remove(url) {
      if (!url.startsWith(publicPrefix)) return;

      const objectPath = url.slice(publicPrefix.length);
      if (!objectPath || objectPath.includes('..')) return;

      const response = await fetch(`${objectApi}/${objectPath}`, {
        method: 'DELETE',
        headers: authorization,
        signal: timeout(),
      });

      if (!response.ok && response.status !== HTTP_STATUS.notFound) {
        throw new Error(`Supabase Storage answered ${response.status}`);
      }
    },
  };
}

export function createImageStorage(config: ImageStorageConfig): ImageStorage {
  return config.driver === 'local'
    ? createLocalStorage(config.directory)
    : createSupabaseStorage(config);
}

/** Reads the storage settings from the validated env. Called by the composition root only. */
export function resolveImageStorageConfig(source: ImageStorageEnv): ImageStorageConfig {
  if (source.IMAGE_STORAGE_DRIVER === 'local') {
    return {
      driver: 'local',
      directory: path.resolve(process.cwd(), source.IMAGE_STORAGE_LOCAL_DIR),
    };
  }

  // env.ts already rejects a supabase driver without these two values.
  if (!source.IMAGE_STORAGE_SUPABASE_URL || !source.IMAGE_STORAGE_SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('Supabase image storage is not configured');
  }

  return {
    driver: 'supabase',
    url: source.IMAGE_STORAGE_SUPABASE_URL,
    serviceRoleKey: source.IMAGE_STORAGE_SUPABASE_SERVICE_ROLE_KEY,
    bucket: source.IMAGE_STORAGE_SUPABASE_BUCKET,
  };
}

/** Used when no storage is configured (tests): uploads fail, removals are ignored. */
export const unconfiguredImageStorage: ImageStorage = {
  save: () => Promise.reject(catalogErrors.imageUploadFailed()),
  remove: () => Promise.resolve(),
};
