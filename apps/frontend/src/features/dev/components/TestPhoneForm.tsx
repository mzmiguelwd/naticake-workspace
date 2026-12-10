import { useState } from 'react';

import { Button } from '../../../components/ui/Button';
import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import {
  DEV_MESSAGES,
  TEST_PHONE_INPUT_MAX_LENGTH,
  TEST_PHONE_LABEL_MAX_LENGTH,
} from '../dev.constants';

const M = DEV_MESSAGES.form;

interface TestPhoneFormProps {
  busy: boolean;
  /** Resolves true when the phone was registered, so the form clears. */
  onSubmit: (phone: string, label: string) => Promise<boolean>;
}

/** Registers a phone whose orders, customers and chats are kept as test data. */
export function TestPhoneForm({ busy, onSubmit }: Readonly<TestPhoneFormProps>) {
  const [phone, setPhone] = useState('');
  const [label, setLabel] = useState('');

  return (
    <form
      className="space-y-4 rounded-2xl border border-surface-variant/25 bg-surface-container-lowest p-5 shadow-sm"
      onSubmit={(event) => {
        event.preventDefault();
        void onSubmit(phone, label).then((ok) => {
          if (!ok) return;
          setPhone('');
          setLabel('');
        });
      }}
    >
      <div>
        <h2 className="text-base font-bold text-on-surface">{M.title}</h2>
        <p className="mt-0.5 text-xs text-on-surface-variant">{M.hint}</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField id="dev-test-phone" label={M.phone} hint={M.phoneHint}>
          {(aria) => (
            <input
              id="dev-test-phone"
              type="tel"
              {...aria}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder={M.phonePlaceholder}
              required
              maxLength={TEST_PHONE_INPUT_MAX_LENGTH}
              disabled={busy}
              className={FORM_CONTROL_CLASS}
            />
          )}
        </FormField>

        <FormField id="dev-test-label" label={M.label}>
          {(aria) => (
            <input
              id="dev-test-label"
              type="text"
              {...aria}
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              placeholder={M.labelPlaceholder}
              maxLength={TEST_PHONE_LABEL_MAX_LENGTH}
              disabled={busy}
              className={FORM_CONTROL_CLASS}
            />
          )}
        </FormField>
      </div>

      <div className="flex justify-end">
        <Button type="submit" isLoading={busy} loadingText={M.submitting}>
          {M.submit}
        </Button>
      </div>
    </form>
  );
}
