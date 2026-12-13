import { z } from 'zod';

/** GET /kds/stream?ticket=...: EventSource cannot send headers, so the ticket is the auth. */
export const streamQuerySchema = z.strictObject({
  ticket: z.string().trim().min(1),
});
