import { getRequestContext } from './request-context.store.js';

/** Which data a request may touch: Dev only sees test data, everyone else only real data. */
export type DataScope = { isTest: boolean };

/** The only place the scope is derived. Repositories receive it; they never compute it. */
export function getDataScope(): DataScope {
  return { isTest: getRequestContext().isTest };
}
