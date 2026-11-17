import type { ReactNode } from 'react';

import { FIELD_LABEL_CLASS } from '../catalog.constants';

type CatalogFieldProps = { label: string; children: ReactNode };

/** The input goes inside the label, so it is associated without ids. */
export function CatalogField({ label, children }: Readonly<CatalogFieldProps>) {
  return (
    <label className="block">
      <span className={FIELD_LABEL_CLASS}>{label}</span>
      {children}
    </label>
  );
}
