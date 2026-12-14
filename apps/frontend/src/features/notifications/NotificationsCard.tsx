import { Bell, BellOff } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '../../components/ui/Button';
import { toast } from '../../lib/toast.store';
import { NOTIFICATIONS_MESSAGES as M } from './notifications.constants';
import {
  currentSubscription,
  disableNotifications,
  enableNotifications,
} from './notifications.client';
import { currentPushEnvironment, pushSupport } from './notifications.utils';

type CardState = 'checking' | 'off' | 'on' | 'working';

/** Perfil: turn the proof notifications on or off for this device. */
export function NotificationsCard() {
  const [support] = useState(() => pushSupport(currentPushEnvironment()));
  const [state, setState] = useState<CardState>('checking');
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (support !== 'supported') return;
    let current = true;
    void currentSubscription()
      .then((subscription) => {
        if (current) setState(subscription ? 'on' : 'off');
      })
      .catch(() => {
        if (current) setState('off');
      });
    return () => {
      current = false;
    };
  }, [support]);

  const turnOn = async () => {
    setState('working');
    setProblem(null);
    try {
      const result = await enableNotifications();
      if (result === 'enabled') {
        setState('on');
        toast.success(M.enabledToast);
        return;
      }
      setProblem(result === 'denied' ? M.denied : M.notConfigured);
      setState('off');
    } catch {
      setProblem(M.failed);
      setState('off');
    }
  };

  const turnOff = async () => {
    setState('working');
    try {
      await disableNotifications();
      toast.success(M.disabledToast);
    } finally {
      setState('off');
    }
  };

  const status =
    support === 'needs-install'
      ? M.needsInstall
      : support === 'unsupported'
        ? M.unsupported
        : state === 'on'
          ? M.enabled
          : null;

  return (
    <section className="rounded-2xl border border-surface-variant/25 bg-surface-container-lowest p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Bell className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-bold text-on-surface">{M.title}</h2>
          <p className="mt-1 text-sm text-on-surface-variant">{M.description}</p>
          {status && <p className="mt-2 text-sm font-medium text-on-surface">{status}</p>}
          {problem && (
            <p role="alert" className="mt-2 text-sm font-medium text-error">
              {problem}
            </p>
          )}

          {support === 'supported' && (
            <div className="mt-4">
              {state === 'on' ? (
                <Button variant="secondary" icon={BellOff} onClick={() => void turnOff()}>
                  {M.disable}
                </Button>
              ) : (
                <Button
                  icon={Bell}
                  onClick={() => void turnOn()}
                  disabled={state === 'working' || state === 'checking'}
                >
                  {state === 'working' ? M.working : M.enable}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
