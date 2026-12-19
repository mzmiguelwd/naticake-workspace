import { Save, Store } from 'lucide-react';
import { useState } from 'react';

import { Button } from '../../../components/ui/Button';
import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { toApiError } from '../../../lib/api-error';
import { SETTINGS_MESSAGES } from '../settings.constants';
import type {
  BusinessSettings,
  HeroPhotoSlot,
  UpdateBusinessSettingsInput,
} from '../settings.types';
import {
  pageSettingsChanges,
  pageSettingsValues,
  type PageSettingsField,
  type PageSettingsValues,
  photoPreview,
} from '../settings.utils';
import { PagePhotoField } from './PagePhotoField';
import { SettingsSection } from './SettingsSection';

interface StorefrontPageCardProps {
  settings: BusinessSettings;
  onSave: (requests: UpdateBusinessSettingsInput[]) => Promise<void>;
}

const M = SETTINGS_MESSAGES.page;

const PHOTO_SLOTS: readonly HeroPhotoSlot[] = ['left', 'main', 'right'];

/** The text fields of the card, in the order they are shown. */
const TEXT_FIELDS: readonly {
  field: PageSettingsField;
  label: string;
  hint?: string;
  prefix?: string;
}[] = [
  { field: 'heroTitle', label: M.heroTitle },
  { field: 'heroTagline', label: M.heroTagline },
  { field: 'storePlace', label: M.storePlace },
  { field: 'storePlaceDetail', label: M.storePlaceDetail, hint: M.storePlaceDetailHint },
  { field: 'storeCity', label: M.storeCity },
  { field: 'instagramHandle', label: M.instagram, hint: M.socialHint, prefix: '@' },
  { field: 'tiktokHandle', label: M.tiktok, hint: M.socialHint, prefix: '@' },
];

/** The public page's hero photos and phrases, where the shop is and its social accounts. */
export function StorefrontPageCard({ settings, onSave }: Readonly<StorefrontPageCardProps>) {
  const [values, setValues] = useState<PageSettingsValues>(() => pageSettingsValues(settings));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { requests, errors, isDirty } = pageSettingsChanges(settings, values);
  const hasErrors = Object.keys(errors).length > 0;

  const setField = (field: PageSettingsField, value: string) =>
    setValues((current) => ({ ...current, [field]: value }));

  const setPhoto = (slot: HeroPhotoSlot, change: string | null) =>
    setValues((current) => ({
      ...current,
      photos: { ...current.photos, [slot]: { ...current.photos[slot], change } },
    }));

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await onSave(requests);
    } catch (err) {
      setError(toApiError(err, M.saveFailed).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsSection icon={Store} title={M.title} description={M.description}>
      <div className="space-y-5">
        <div>
          <span className="mb-3 block text-sm font-semibold text-on-surface">{M.photos}</span>
          <div className="flex justify-center gap-4 sm:gap-6">
            {PHOTO_SLOTS.map((slot) => (
              <PagePhotoField
                key={slot}
                label={M.slots[slot]}
                previewUrl={photoPreview(values.photos[slot])}
                disabled={saving}
                onSelectDataUrl={(dataUrl) => setPhoto(slot, dataUrl)}
                onRemove={() => setPhoto(slot, null)}
                onError={setError}
              />
            ))}
          </div>
          <p className="mt-3 text-center text-xs text-on-surface-variant">{M.photosHint}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {TEXT_FIELDS.map(({ field, label, hint, prefix }) => (
            <FormField
              key={field}
              id={`page-${field}`}
              label={label}
              hint={hint}
              error={errors[field]}
            >
              {(aria) => (
                <div className="relative">
                  {prefix && (
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant">
                      {prefix}
                    </span>
                  )}
                  <input
                    id={`page-${field}`}
                    value={values[field]}
                    disabled={saving}
                    onChange={(event) => setField(field, event.target.value)}
                    className={`${FORM_CONTROL_CLASS} ${prefix ? 'pl-8' : ''}`}
                    {...aria}
                  />
                </div>
              )}
            </FormField>
          ))}
        </div>

        {error && <InlineAlert message={error} />}

        <div className="flex justify-end">
          <Button
            icon={Save}
            isLoading={saving}
            loadingText={SETTINGS_MESSAGES.saving}
            disabled={!isDirty || hasErrors}
            onClick={() => void handleSave()}
          >
            {M.save}
          </Button>
        </div>
      </div>
    </SettingsSection>
  );
}
