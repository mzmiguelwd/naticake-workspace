import type { ReactNode } from 'react';

interface MasterDetailLayoutProps {
  /** Something is selected: on phones the detail replaces the list. */
  hasSelection: boolean;
  /** Title, search and filters above the list (hidden on phones while the detail is open). */
  header?: ReactNode;
  list: ReactNode;
  /** The selected item, or a hint to pick one (seen on desktop only). */
  detail: ReactNode;
}

/**
 * Browse a list and work on one item without losing the list
 * (docs/architecture/ui-patterns.md): side by side on desktop with a sticky detail; on phones
 * the detail takes the screen and its back button returns to the list. Keep the selected id in
 * the URL with `usePanelParam`.
 */
export function MasterDetailLayout({
  hasSelection,
  header,
  list,
  detail,
}: Readonly<MasterDetailLayoutProps>) {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 pb-24">
      {header && <div className={hasSelection ? 'hidden lg:block' : 'block'}>{header}</div>}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div
          className={`flex-col gap-3 lg:col-span-6 xl:col-span-5 ${hasSelection ? 'hidden lg:flex' : 'flex'}`}
        >
          {list}
        </div>

        <div
          className={`lg:sticky lg:top-24 lg:col-span-6 xl:col-span-7 ${hasSelection ? 'flex' : 'hidden lg:flex'}`}
        >
          {detail}
        </div>
      </div>
    </div>
  );
}
