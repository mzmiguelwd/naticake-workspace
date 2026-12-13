import { useEffect, useState } from 'react';

import { DEV_MESSAGES as M } from './dev.constants';
import { testPhonesApi, TestPhonesApiError } from './test-phones.api';
import type { TestPhone } from './test-phones.types';
import { HTTP_STATUS } from '../../lib/http-status';

/** The API message plus each field message, as one line. */
export function testPhonesErrorMessage(cause: unknown): string {
  if (!(cause instanceof TestPhonesApiError)) return M.connectionFailed;
  return [cause.message, ...cause.fields.map((field) => field.message)].join('. ');
}

/** Test phones: load, register, relabel and remove, with one busy flag and one message line. */
export function useTestPhones() {
  const [items, setItems] = useState<TestPhone[]>([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [denied, setDenied] = useState(false);

  const showError = (cause: unknown) => {
    if (cause instanceof TestPhonesApiError) setDenied(cause.status === HTTP_STATUS.forbidden);
    setError(testPhonesErrorMessage(cause));
  };

  useEffect(() => {
    let active = true;
    testPhonesApi
      .list()
      .then((data) => {
        if (!active) return;
        setItems(data);
        setLoaded(true);
      })
      .catch((cause: unknown) => {
        if (active) showError(cause);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const reload = async () => {
    setLoading(true);
    setError('');
    try {
      setItems(await testPhonesApi.list());
      setLoaded(true);
      setDenied(false);
    } catch (cause) {
      showError(cause);
    } finally {
      setLoading(false);
    }
  };

  /** Runs one change; resolves true when it worked, so the form can reset. */
  const perform = async (operation: () => Promise<void>, message: string) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await operation();
      setNotice(message);
      return true;
    } catch (cause) {
      showError(cause);
      return false;
    } finally {
      setBusy(false);
    }
  };

  return {
    items,
    loading,
    loaded,
    busy,
    error,
    notice,
    denied,
    reload,
    create: (phone: string, label: string) =>
      perform(async () => {
        const item = await testPhonesApi.create(phone, label);
        setItems((previous) => [item, ...previous]);
      }, M.created),
    updateLabel: (phone: string, label: string) =>
      perform(async () => {
        const updated = await testPhonesApi.update(phone, label.trim() || null);
        setItems((previous) =>
          previous.map((entry) => (entry.phone === updated.phone ? updated : entry)),
        );
      }, M.updated),
    remove: (phone: string) =>
      perform(async () => {
        await testPhonesApi.remove(phone);
        setItems((previous) => previous.filter((entry) => entry.phone !== phone));
      }, M.removed),
  };
}
