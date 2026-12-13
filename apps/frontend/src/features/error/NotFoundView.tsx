import { AlertCircle } from 'lucide-react';

import { ERROR_PAGE_MESSAGES } from './error.constants';
import { StatusPage } from './StatusPage';

/** A route that does not exist. */
export function NotFoundView() {
  return (
    <StatusPage icon={AlertCircle} tone="primary" fullScreen {...ERROR_PAGE_MESSAGES.notFound} />
  );
}
