import { request } from '../../lib/http';
import type { StorefrontData } from './storefront.types';

export const storefrontApi = {
  /** Public: no sign-in needed. */
  get: () => request<StorefrontData>('/storefront'),
};
