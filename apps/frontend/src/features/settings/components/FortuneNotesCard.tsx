import { Cookie, Save } from 'lucide-react';
import { useState } from 'react';

import { Button } from '../../../components/ui/Button';
import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { toApiError } from '../../../lib/api-error';
import { SETTINGS_MESSAGES } from '../settings.constants';
import type { UpdateBusinessSettingsInput } from '../settings.types';
import { parseFortuneNotes } from '../settings.utils';
import { SettingsSection } from './SettingsSection';

interface FortuneNotesCardProps {
  notes: string[];
  onSave: (input: UpdateBusinessSettingsInput) => Promise<void>;
}

const M = SETTINGS_MESSAGES.fortune;

/** The notes of the fortune cookie on the public page, one per line. */
export function FortuneNotesCard({ notes, onSave }: Readonly<FortuneNotesCardProps>) {
  const saved = notes.join('\n');
  const [text, setText] = useState(saved);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsed = parseFortuneNotes(text);
  const isDirty = parsed.notes.join('\n') !== saved;

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      await onSave({ fortuneNotes: parsed.notes });
    } catch (err) {
      setError(toApiError(err, M.saveFailed).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsSection icon={Cookie} title={M.title} description={M.description}>
      <div className="space-y-4">
        <FormField
          id="fortune-notes"
          label={M.label}
          hint={`${M.hint} ${M.count(parsed.notes.length)}.`}
          error={parsed.valid ? undefined : M.invalid}
        >
          {(aria) => (
            <textarea
              id="fortune-notes"
              rows={6}
              value={text}
              disabled={saving}
              onChange={(event) => setText(event.target.value)}
              className={FORM_CONTROL_CLASS}
              {...aria}
            />
          )}
        </FormField>

        {error && <InlineAlert message={error} />}

        <div className="flex justify-end">
          <Button
            icon={Save}
            isLoading={saving}
            loadingText={SETTINGS_MESSAGES.saving}
            disabled={!isDirty || !parsed.valid}
            onClick={() => void handleSave()}
          >
            {M.save}
          </Button>
        </div>
      </div>
    </SettingsSection>
  );
}
