import { useState } from 'react';
import { Bot, RefreshCw, Save } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { toApiError } from '../../../hooks/useRequest';
import { toast } from '../../../lib/toast.store';
import { settingsApi } from '../settings.api';
import type { BusinessSettings, UpdateBusinessSettingsInput } from '../settings.types';
import { SettingsSection } from './SettingsSection';
import { Switch } from './Switch';

interface BotSettingsCardProps {
  settings: BusinessSettings;
  onSave: (input: UpdateBusinessSettingsInput) => Promise<void>;
}

const TTL_MIN = 10;
const TTL_MAX = 1440;
const POLICY_MIN = 5;
const POLICY_MAX = 300;

export function BotSettingsCard({ settings, onSave }: Readonly<BotSettingsCardProps>) {
  const [botEnabled, setBotEnabled] = useState(settings.botEnabled);
  const [ttl, setTtl] = useState(String(settings.paymentLinkTtlMinutes));
  const [policy, setPolicy] = useState(settings.deliveryPolicyText);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ttlNumber = Number(ttl);
  const ttlInvalid = !Number.isInteger(ttlNumber) || ttlNumber < TTL_MIN || ttlNumber > TTL_MAX;
  const policyTrimmed = policy.trim();
  const policyInvalid = policyTrimmed.length < POLICY_MIN || policyTrimmed.length > POLICY_MAX;

  const changes: UpdateBusinessSettingsInput = {};
  if (botEnabled !== settings.botEnabled) changes.botEnabled = botEnabled;
  if (!ttlInvalid && ttlNumber !== settings.paymentLinkTtlMinutes) {
    changes.paymentLinkTtlMinutes = ttlNumber;
  }
  if (!policyInvalid && policyTrimmed !== settings.deliveryPolicyText) {
    changes.deliveryPolicyText = policyTrimmed;
  }
  const isDirty = Object.keys(changes).length > 0;

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await onSave(changes);
    } catch (err) {
      setError(toApiError(err, 'No se pudo guardar la configuración.').message);
    } finally {
      setSaving(false);
    }
  };

  const handleSyncCatalog = async () => {
    setSyncing(true);
    try {
      const summary = await settingsApi.syncWhatsAppCatalog();
      toast.success(
        `Catálogo sincronizado: ${summary.upserted} producto(s) enviados${
          summary.removed ? `, ${summary.removed} eliminado(s)` : ''
        }.`,
      );
      if (summary.withoutImage.length > 0) {
        toast.warning(`Sin foto (WhatsApp no los mostrará): ${summary.withoutImage.join(', ')}.`);
      }
    } catch (err) {
      const apiError = toApiError(err, 'No se pudo sincronizar el catálogo.');
      toast.error(
        apiError.status === 404
          ? 'El catálogo de WhatsApp no está configurado en el servidor.'
          : apiError.message,
      );
    } finally {
      setSyncing(false);
    }
  };

  return (
    <SettingsSection
      icon={Bot}
      title="Bot de WhatsApp"
      description="Controla si el bot atiende y cómo cobra los pedidos."
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-surface-variant/30 px-3.5 py-2.5">
          <div>
            <p className="text-sm font-medium text-on-surface">
              {botEnabled ? 'Bot activo' : 'Bot en pausa'}
            </p>
            <p className="text-xs text-on-surface-variant">
              {botEnabled
                ? 'Responde mensajes y toma pedidos automáticamente.'
                : 'Los mensajes quedan guardados para que el equipo los atienda.'}
            </p>
          </div>
          <Switch
            checked={botEnabled}
            label="Bot activo"
            disabled={saving}
            onChange={setBotEnabled}
          />
        </div>

        <FormField
          id="payment-link-ttl"
          label="Minutos para pagar"
          hint="Si el cliente no paga en este tiempo, el link vence y el pedido se cancela."
          error={ttlInvalid ? `Debe estar entre ${TTL_MIN} y ${TTL_MAX} minutos.` : undefined}
        >
          {(aria) => (
            <input
              id="payment-link-ttl"
              type="number"
              inputMode="numeric"
              min={TTL_MIN}
              max={TTL_MAX}
              value={ttl}
              disabled={saving}
              onChange={(event) => setTtl(event.target.value)}
              className={`${FORM_CONTROL_CLASS} sm:w-40`}
              {...aria}
            />
          )}
        </FormField>

        <FormField
          id="delivery-policy"
          label="Mensaje sobre el domicilio"
          hint="El bot lo incluye al confirmar pedidos con domicilio."
          error={
            policyInvalid ? `Escribe entre ${POLICY_MIN} y ${POLICY_MAX} caracteres.` : undefined
          }
        >
          {(aria) => (
            <textarea
              id="delivery-policy"
              rows={3}
              maxLength={POLICY_MAX}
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
            <p className="text-sm font-medium text-on-surface">Catálogo de WhatsApp</p>
            <p className="text-xs text-on-surface-variant">
              Los cambios de productos se envían solos. Usa esto para la carga inicial o si algo
              quedó desactualizado.
            </p>
          </div>
          <Button
            variant="secondary"
            icon={RefreshCw}
            isLoading={syncing}
            loadingText="Sincronizando…"
            onClick={() => void handleSyncCatalog()}
          >
            Sincronizar
          </Button>
        </div>

        <div className="flex justify-end">
          <Button
            icon={Save}
            isLoading={saving}
            loadingText="Guardando…"
            disabled={!isDirty || ttlInvalid || policyInvalid}
            onClick={() => void handleSave()}
          >
            Guardar configuración
          </Button>
        </div>
      </div>
    </SettingsSection>
  );
}
