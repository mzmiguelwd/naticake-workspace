/** HTTP statuses the app reacts to, in one place. */
export const HTTP_STATUS = {
  /** No HTTP answer at all: the network failed or the error did not come from the API. */
  noResponse: 0,
  noContent: 204,
  unauthorized: 401,
  forbidden: 403,
  notFound: 404,
  conflict: 409,
  tooManyRequests: 429,
  /** From here up the server failed, so the request may or may not have been applied. */
  serverError: 500,
} as const;
