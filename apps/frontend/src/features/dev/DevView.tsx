import { Activity, FlaskConical, type LucideIcon, Phone } from 'lucide-react';
import { useState } from 'react';

import { InlineAlert } from '../../components/ui/InlineAlert';
import { PageHeader } from '../../components/ui/PageHeader';
import { EmptyState } from '../../components/ui/states/EmptyState';
import { ErrorState } from '../../components/ui/states/ErrorState';
import { LoadingState } from '../../components/ui/states/LoadingState';
import { ApiStatus } from './ApiStatus';
import { TestPhoneCard } from './components/TestPhoneCard';
import { TestPhoneForm } from './components/TestPhoneForm';
import { DEV_MESSAGES as M, type DevTab } from './dev.constants';
import { useTestPhones } from './useTestPhones';

const TABS: { id: DevTab; icon: LucideIcon }[] = [
  { id: 'phones', icon: FlaskConical },
  { id: 'health', icon: Activity },
];

type CardMode = { phone: string; mode: 'edit' | 'remove' } | null;

/** Developer tools: test phones (their data is kept apart as test data) and the API health. */
export function DevView() {
  const [activeTab, setActiveTab] = useState<DevTab>('phones');
  const phones = useTestPhones();
  const [cardMode, setCardMode] = useState<CardMode>(null);

  const renderPhones = () => {
    if (phones.loading) return <LoadingState rows={3} />;
    if (!phones.loaded && phones.error) {
      if (phones.denied) return <InlineAlert message={phones.error} />;
      return <ErrorState message={phones.error} onRetry={() => void phones.reload()} />;
    }
    if (phones.denied) return null;

    return (
      <>
        <TestPhoneForm busy={phones.busy} onSubmit={phones.create} />

        <div aria-busy={phones.busy} className="space-y-3">
          <h2 className="text-base font-bold text-on-surface">{M.list.title}</h2>
          {phones.items.length === 0 ? (
            <EmptyState
              icon={Phone}
              title={M.list.emptyTitle}
              description={M.list.emptyDescription}
            />
          ) : (
            phones.items.map((item) => (
              <TestPhoneCard
                key={item.phone}
                item={item}
                busy={phones.busy}
                mode={cardMode?.phone === item.phone ? cardMode.mode : 'view'}
                onModeChange={(mode) =>
                  setCardMode(mode === 'view' ? null : { phone: item.phone, mode })
                }
                onSaveLabel={(label) => phones.updateLabel(item.phone, label)}
                onRemove={() => phones.remove(item.phone)}
              />
            ))
          )}
        </div>
      </>
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col px-4 py-6 pb-24">
      <PageHeader title={M.title} description={M.description} />

      <nav
        role="tablist"
        aria-label={M.tabsLabel}
        className="mb-6 flex gap-6 border-b border-surface-variant/25"
      >
        {TABS.map(({ id, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(id)}
              className={`relative flex items-center gap-2 px-1 pb-3 text-sm font-bold transition-colors ${
                isActive ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {M.tabs[id]}
              {isActive && (
                <span className="absolute bottom-0 left-0 h-0.5 w-full rounded-t-full bg-primary" />
              )}
            </button>
          );
        })}
      </nav>

      {activeTab === 'health' ? (
        <ApiStatus />
      ) : (
        <div className="space-y-6">
          {phones.error && phones.loaded && <InlineAlert message={phones.error} />}
          {phones.notice && (
            <output className="block rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
              {phones.notice}
            </output>
          )}
          {renderPhones()}
        </div>
      )}
    </div>
  );
}
