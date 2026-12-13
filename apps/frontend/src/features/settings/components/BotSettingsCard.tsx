import { useState } from 'react';
import { Bot, RefreshCw, Save } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { toApiError } from '../../../lib/api-error';
import { toast } from '../../../lib/toast.store';
import { settingsApi } from '../settings.api';
import { SETTINGS_LIMITS, SETTINGS_MESSAGES } from '../settings.constants';
import type { BusinessSettings, UpdateBusinessSettingsInput } from '../settings.types';
import { botSettingsChanges } from '../settings.utils';
import { SettingsSection } from './SettingsSection';
import { Switch } from '../../../components/ui/Switch';
import { HTTP_STATUS } from '../../../lib/http-status';

interface BotSettingsCardProps {
  settings: BusinessSettings;
  onSave: (input: UpdateBusinessSettingsInput) => Promise<void>;
}

const M = SETTINGS_MESSAGES.bot;

/**
 * Turns the bot on or off, sets the payment window, the transfer instructions and the delivery
 * message, and syncs the catalog.
 */
export function BotSettingsCard({ settings, onSave }: Readonly<BotSettingsCardProps>) {
  const [botEnabled, setBotEnabled] = useState(settings.botEnabled);
  const [ttl, setTtl] = useState(String(settings.paymentWindowMinutes));
  const [policy, setPolicy] = useState(settings.deliveryPolicyText);
  const [instructions, setInstructions] = useState(settings.transferInstructions ?? '');
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { changes, ttlInvalid, policyInvalid, instructionsInvalid, isDirty } = botSettingsChanges(
    settings,
    { botEnabled, ttl, policy, instructions },
  );

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await onSave(changes);
    } catch (err) {
      setError(toApiError(err, M.saveFailed).message);
    } finally {
      setSaving(false);
    }
  };

  const handleSyncCatalog = async () => {
    setSyncing(true);
    try {
      const summary = await settingsApi.syncWhatsAppCatalog();
      toast.success(M.synced(summary.upserted, summary.removed));
      if (summary.withoutImage.length > 0) {
        toast.warning(M.withoutImage(summary.withoutImage.join(', ')));
      }
    } catch (err) {
      const apiError = toApiError(err, M.syncFailed);
      toast.error(
        apiError.status === HTTP_STATUS.notFound ? M.syncNotConfigured : apiError.message,
      );
    } finally {
      setSyncing(false);
    }
  };

  return (
    <SettingsSection icon={Bot} title={M.title} description={M.description}>
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-surface-variant/30 px-3.5 py-2.5">
          <div>
            <p className="text-sm font-medium text-on-surface">
              {botEnabled ? M.active : M.paused}
            </p>
            <p className="text-xs text-on-surface-variant">
              {botEnabled ? M.activeHint : M.pausedHint}
            </p>
          </div>
          <Switch
            checked={botEnabled}
            label={M.active}
            disabled={saving}
            onChange={setBotEnabled}
          />
        </div>

        <FormField
          id="payment-link-ttl"
          label={M.ttl}
          hint={M.ttlHint}
          error={ttlInvalid ? M.ttlRange : undefined}
        >
          {(aria) => (
            <input
              id="payment-link-ttl"
              type="number"
              inputMode="numeric"
              min={SETTINGS_LIMITS.paymentWindowMin}
              max={SETTINGS_LIMITS.paymentWindowMax}
              value={ttl}
              disabled={saving}
              onChange={(event) => setTtl(event.target.value)}
              className={`${FORM_CONTROL_CLASS} sm:w-40`}
              {...aria}
            />
          )}
        </FormField>

        <FormField
          id="transfer-instructions"
          label={M.instructions}
          hint={M.instructionsHint}
          error={instructionsInvalid ? M.instructionsRange : undefined}
        >
          {(aria) => (
            <textarea
              id="transfer-instructions"
              rows={4}
              maxLength={SETTINGS_LIMITS.transferInstructionsMax}
              value={instructions}
              placeholder={M.instructionsPlaceholder}
              disabled={saving}
              onChange={(event) => setInstructions(event.target.value)}
              className={FORM_CONTROL_CLASS}
              {...aria}
            />
          )}
        </FormField>

        <FormField
          id="delivery-policy"
          label={M.policy}
          hint={M.policyHint}
          error={policyInvalid ? M.policyRange : undefined}
        >
          {(aria) => (
            <textarea
              id="delivery-policy"
              rows={3}
              maxLength={SETTINGS_LIMITS.deliveryPolicyMax}
              value={policy}
              disabled={saving}
              onChange={(event) => setPolicy(event.target.value)}
              className={FORM_CONTROL_CLASS}
              {...aria}
            />
          )}
        </FormField>

        {error && <InlineAlert message={error} />}

        <div className="flex flex-col gap-2 rounded-xl border border-surface-variant/30 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-on-surface">{M.catalogTitle}</p>
            <p className="text-xs text-on-surface-variant">{M.catalogHint}</p>
          </div>
          <Button
            variant="secondary"
            icon={RefreshCw}
            isLoading={syncing}
            loadingText={M.syncing}
            onClick={() => void handleSyncCatalog()}
          >
            {M.sync}
          </Button>
        </div>

        <div className="flex justify-end">
          <Button
            icon={Save}
            isLoading={saving}
            loadingText={SETTINGS_MESSAGES.saving}
            disabled={!isDirty || ttlInvalid || policyInvalid || instructionsInvalid}
            onClick={() => void handleSave()}
          >
            {M.save}
          </Button>
        </div>
      </div>
    </SettingsSection>
  );
}
