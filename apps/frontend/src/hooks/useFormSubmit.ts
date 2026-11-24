import { useState } from 'react';

import { type FormErrors, NO_ERRORS, toFormErrors } from '../lib/form-errors';

interface Options {
  fallbackMessage: string;
  codeToField?: Readonly<Record<string, string>>;
}

export function useFormSubmit({ fallbackMessage, codeToField }: Options) {
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<FormErrors>(NO_ERRORS);

  async function submit(action: () => Promise<void>): Promise<void> {
    setErrors(NO_ERRORS);
    setSaving(true);

    try {
      await action();
    } catch (error) {
      setErrors(toFormErrors(error, fallbackMessage, codeToField));
    } finally {
      setSaving(false);
    }
  }

  return { saving, errors, submit };
}
