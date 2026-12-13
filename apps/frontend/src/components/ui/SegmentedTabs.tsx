import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export interface SegmentedTab<Tab extends string> {
  id: Tab;
  label: string;
  /** Shorter label for phones; defaults to the label. */
  shortLabel?: string;
  icon: LucideIcon;
  /** Small count or marker after the label. */
  badge?: ReactNode;
}

interface SegmentedTabsProps<Tab extends string> {
  /** Prefix of the tab and panel ids (`${idPrefix}-tab-…`, `${idPrefix}-panel-…`). */
  idPrefix: string;
  tabs: SegmentedTab<Tab>[];
  activeTab: Tab;
  onSelect: (tab: Tab) => void;
  ariaLabel: string;
  /** Same max width as the page content (e.g. max-w-4xl). */
  widthClass: string;
}

interface TabPanelProps {
  idPrefix: string;
  tab: string;
  className?: string;
  children: ReactNode;
}

/** The content of the active tab, linked to its tab button for screen readers. */
export function TabPanel({ idPrefix, tab, className, children }: Readonly<TabPanelProps>) {
  return (
    <div
      id={`${idPrefix}-panel-${tab}`}
      role="tabpanel"
      aria-labelledby={`${idPrefix}-tab-${tab}`}
      className={className}
    >
      {children}
    </div>
  );
}

/**
 * Sticky segmented control under the top bar (Caja, Métricas). The highlight slides to the active
 * tab. The offset matches the fixed header height plus the iOS safe area.
 */
export function SegmentedTabs<Tab extends string>({
  idPrefix,
  tabs,
  activeTab,
  onSelect,
  ariaLabel,
  widthClass,
}: Readonly<SegmentedTabsProps<Tab>>) {
  const activeIndex = Math.max(
    0,
    tabs.findIndex((tab) => tab.id === activeTab),
  );

  return (
    <div className="sticky top-[calc(4rem+env(safe-area-inset-top))] z-30 border-b border-surface-variant/20 bg-surface/95 py-2.5 shadow-sm backdrop-blur-md">
      <div className={`mx-auto w-full px-4 ${widthClass}`}>
        <div
          role="tablist"
          aria-label={ariaLabel}
          className="relative flex rounded-xl border border-outline-variant/40 bg-surface-container-high/80 p-1"
        >
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 p-1">
            <div
              className="h-full rounded-lg bg-surface-container-lowest shadow-sm ring-1 ring-black/5 transition-transform duration-300 ease-out"
              style={{
                width: `${100 / tabs.length}%`,
                transform: `translateX(${activeIndex * 100}%)`,
              }}
            />
          </div>

          {tabs.map(({ id, label, shortLabel, icon: Icon, badge }) => {
            const isActive = id === activeTab;
            return (
              <button
                key={id}
                id={`${idPrefix}-tab-${id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={`${idPrefix}-panel-${id}`}
                onClick={() => onSelect(id)}
                className={`relative z-10 flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-sm font-bold transition-all active:scale-[0.97] ${
                  isActive ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <Icon
                  aria-hidden="true"
                  className={`h-4 w-4 transition-transform ${isActive ? 'scale-110' : ''}`}
                />
                {shortLabel ? (
                  <>
                    <span className="hidden sm:inline">{label}</span>
                    <span className="sm:hidden">{shortLabel}</span>
                  </>
                ) : (
                  <span>{label}</span>
                )}
                {badge}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
