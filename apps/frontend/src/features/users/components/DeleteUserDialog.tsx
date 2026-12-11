import { useState } from 'react';

import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { toApiError } from '../../../hooks/useRequest';
import { usersApi } from '../users.api';
import { USERS_ERROR_CODES, USERS_MESSAGES, USERS_VIEW_MESSAGES } from '../users.constants';

const M = USERS_VIEW_MESSAGES.delete;
import type { User } from '../users.types';

interface DeleteUserDialogProps {
  user: User;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

/**
 * Deletes an account with no activity. One with activity is kept for the history: if it is active,
 * the dialog offers to deactivate it instead.
 */
export function DeleteUserDialog({ user, onClose, onSuccess }: Readonly<DeleteUserDialogProps>) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [blockedByActivity, setBlockedByActivity] = useState(false);

  const isBlockedActive = blockedByActivity && user.isActive;
  const isBlockedInactive = blockedByActivity && !user.isActive;

  let confirmLabel: string = M.confirm;
  if (isBlockedActive) confirmLabel = M.deactivate;
  if (isBlockedInactive) confirmLabel = M.understood;

  async function handleConfirm() {
    if (isBlockedInactive) {
      onClose();
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      if (isBlockedActive) {
        await usersApi.updateStatus(user.id, { isActive: false });
        onSuccess(USERS_MESSAGES.deactivated);
        return;
      }

      await usersApi.remove(user.id);
      onSuccess(USERS_MESSAGES.deleted);
    } catch (err) {
      const apiError = toApiError(
        err,
        blockedByActivity ? USERS_MESSAGES.statusChangeFailed : USERS_MESSAGES.deleteFailed,
      );

      if (apiError.code === USERS_ERROR_CODES.userHasActivity) {
        setBlockedByActivity(true);
        return;
      }

      setError(apiError.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <ConfirmDialog
      title={blockedByActivity ? M.blockedTitle : M.title}
      description={
        <>
          {!blockedByActivity && (
            <>
              {M.question.before} <strong className="font-bold text-on-surface">{user.name}</strong>
              {M.question.after}
            </>
          )}
          {isBlockedActive && (
            <>
              <strong className="font-bold text-on-surface">{user.name}</strong>
              {M.blockedActive}
            </>
          )}
          {isBlockedInactive && (
            <>
              <strong className="font-bold text-on-surface">{user.name}</strong>
              {M.blockedInactive}
            </>
          )}
        </>
      }
      confirmLabel={confirmLabel}
      variant={isBlockedInactive ? 'primary' : 'danger'}
      isConfirming={isSubmitting}
      error={error}
      onConfirm={() => void handleConfirm()}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
    />
  );
}
