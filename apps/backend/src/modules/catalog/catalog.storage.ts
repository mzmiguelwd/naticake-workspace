import path from 'node:path';

export function getLocalImageDirectory(): string {
  const configuredDirectory = process.env.IMAGE_STORAGE_LOCAL_DIR ?? 'uploads';
  return path.resolve(process.cwd(), configuredDirectory);
}
