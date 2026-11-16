export const LABEL_MAX_LENGTH = 100;

/**
 * Logged only: the error handler never sends these to the client (a generic 500 is sent),
 * and the raw Prisma error is dropped on purpose because it can contain phones or labels.
 */
export const TEST_PHONES_FAILURES = {
  list: 'Could not list test phones',
  create: 'Could not register the test phone',
  updateLabel: 'Could not update the test phone',
  remove: 'Could not remove the test phone',
} as const;
