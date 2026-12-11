import { PageHeader } from '../../components/ui/PageHeader';
import { ErrorState } from '../../components/ui/states/ErrorState';
import { ListSkeleton } from '../../components/ui/states/ListSkeleton';
import { BotSettingsCard } from './components/BotSettingsCard';
import { ExceptionsCard } from './components/ExceptionsCard';
import { UpcomingDaysCard } from './components/UpcomingDaysCard';
import { WeeklyHoursCard } from './components/WeeklyHoursCard';
import { useBusinessConfig } from './settings.hooks';
import { SETTINGS_MESSAGES } from './settings.constants';

/** Opening hours, special days, the resolved schedule and the WhatsApp bot settings. */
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
        </div>
      )}
    </div>
  );
}
