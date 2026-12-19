import { PageHeader } from '../../components/ui/PageHeader';
import { ErrorState } from '../../components/ui/states/ErrorState';
import { ListSkeleton } from '../../components/ui/states/ListSkeleton';
import { BotSettingsCard } from './components/BotSettingsCard';
import { ExceptionsCard } from './components/ExceptionsCard';
import { FortuneNotesCard } from './components/FortuneNotesCard';
import { StorefrontPageCard } from './components/StorefrontPageCard';
import { UpcomingDaysCard } from './components/UpcomingDaysCard';
import { WeeklyHoursCard } from './components/WeeklyHoursCard';
import { useBusinessConfig } from './settings.hooks';
import { SETTINGS_MESSAGES } from './settings.constants';

/**
 * Opening hours, special days, the resolved schedule, the WhatsApp bot settings and, grouped
 * at the end, what the public page shows (hero, address, social accounts, fortune cookie).
 */
export function SettingsView() {
  const {
    config,
    isLoading,
    error,
    retry,
    saveWeeklyHours,
    saveException,
    removeException,
    saveSettings,
    savePageSettings,
  } = useBusinessConfig();

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 pb-24">
      <PageHeader title={SETTINGS_MESSAGES.title} description={SETTINGS_MESSAGES.description} />

      {/* The skeleton only shows on the first load: reloads after saving keep the forms visible. */}
      {!config && isLoading && (
        <ListSkeleton variant="section" rows={3} label={SETTINGS_MESSAGES.loading} />
      )}

      {!config && !isLoading && error && <ErrorState message={error.message} onRetry={retry} />}

      {config && (
        <div className="space-y-5">
          {/* Keys reset each form to the saved values after a successful save + reload. */}
          <WeeklyHoursCard
            key={JSON.stringify(config.weeklyHours)}
            weeklyHours={config.weeklyHours}
            onSave={saveWeeklyHours}
          />
          <ExceptionsCard
            exceptions={config.exceptions}
            onSave={saveException}
            onRemove={removeException}
          />
          <UpcomingDaysCard days={config.upcoming} />
          <BotSettingsCard
            key={config.settings.updatedAt}
            settings={config.settings}
            onSave={saveSettings}
          />

          <section aria-labelledby="public-page-title" className="space-y-5 pt-3">
            <header>
              <h2 id="public-page-title" className="font-display text-xl font-bold text-on-surface">
                {SETTINGS_MESSAGES.pageGroup.title}
              </h2>
              <p className="text-sm text-on-surface-variant">
                {SETTINGS_MESSAGES.pageGroup.description}
              </p>
            </header>
            <StorefrontPageCard
              key={`page-${config.settings.updatedAt}`}
              settings={config.settings}
              onSave={savePageSettings}
            />
            <FortuneNotesCard
              key={`fortune-${config.settings.updatedAt}`}
              notes={config.settings.fortuneNotes}
              onSave={saveSettings}
            />
          </section>
        </div>
      )}
    </div>
  );
}
