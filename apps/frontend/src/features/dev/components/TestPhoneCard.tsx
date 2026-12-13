import { useState } from 'react';

import { Button } from '../../../components/ui/Button';
import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { DEV_MESSAGES, TEST_PHONE_LABEL_MAX_LENGTH } from '../dev.constants';
import type { TestPhone } from '../test-phones.types';

const M = DEV_MESSAGES.card;

interface TestPhoneCardProps {
  item: TestPhone;
  busy: boolean;
  /** Only one card edits or confirms a removal at a time. */
  mode: 'view' | 'edit' | 'remove';
  onModeChange: (mode: 'view' | 'edit' | 'remove') => void;
  onSaveLabel: (label: string) => Promise<boolean>;
  onRemove: () => Promise<boolean>;
}

/** A test phone with its label: edit the label, or remove it (its test history stays). */
export function TestPhoneCard({
  item,
  busy,
  mode,
  onModeChange,
  onSaveLabel,
  onRemove,
}: Readonly<TestPhoneCardProps>) {
  const [label, setLabel] = useState(item.label ?? '');
  const inputId = `edit-label-${item.phone}`;

  return (
    <article className="space-y-3 rounded-2xl border border-surface-variant/25 bg-surface-container-lowest p-4 shadow-sm">
      <p className="break-all font-bold text-on-surface">+{item.phone}</p>

      {mode === 'edit' ? (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            void onSaveLabel(label).then((ok) => ok && onModeChange('view'));
          }}
        >
          <FormField id={inputId} label={M.label}>
            {(aria) => (
              <input
                id={inputId}
                type="text"
                {...aria}
                value={label}
                onChange={(event) => setLabel(event.target.value)}
                maxLength={TEST_PHONE_LABEL_MAX_LENGTH}
                disabled={busy}
                className={FORM_CONTROL_CLASS}
              />
            )}
          </FormField>
          <div className="flex gap-2">
            <Button type="submit" size="sm" isLoading={busy}>
              {M.save}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={busy}
              onClick={() => onModeChange('view')}
            >
              {M.cancel}
            </Button>
          </div>
        </form>
      ) : (
        <>
          <p className="wrap-break-word text-sm text-on-surface-variant">
            {item.label || M.noLabel}
          </p>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="soft"
              disabled={busy}
              onClick={() => {
                setLabel(item.label ?? '');
                onModeChange('edit');
              }}
            >
              {M.editLabel}
            </Button>
            <Button
              size="sm"
              variant="dangerGhost"
              disabled={busy}
              onClick={() => onModeChange('remove')}
            >
              {M.remove}
            </Button>
          </div>
        </>
      )}

      {mode === 'remove' && (
        <div className="space-y-3 rounded-xl border border-error/20 bg-error/5 p-3.5 text-sm">
          <p className="text-on-surface">{M.removeQuestion}</p>
          <div className="flex gap-2">
            <Button size="sm" variant="danger" isLoading={busy} onClick={() => void onRemove()}>
              {M.confirmRemove}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={busy}
              onClick={() => onModeChange('view')}
            >
              {M.cancel}
            </Button>
          </div>
        </div>
      )}
    </article>
  );
}
