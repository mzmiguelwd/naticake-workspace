import { ShieldAlert } from 'lucide-react';

import { ERROR_PAGE_MESSAGES } from './error.constants';
import { StatusPage } from './StatusPage';

/** A screen the user's role cannot open. */
export function AccessDeniedView() {
  return <StatusPage icon={ShieldAlert} tone="error" {...ERROR_PAGE_MESSAGES.forbidden} />;
}
