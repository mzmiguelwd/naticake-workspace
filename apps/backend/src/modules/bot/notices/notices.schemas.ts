import { z } from 'zod';

import { NOTICES_VALIDATION_MESSAGES } from './notices.constants.js';

export const noticeOrderIdParamSchema = z.object({
  id: z.uuid(NOTICES_VALIDATION_MESSAGES.invalidOrderId),
});
