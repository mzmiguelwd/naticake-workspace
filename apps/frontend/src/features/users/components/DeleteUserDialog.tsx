import { useState } from 'react';

import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { toApiError } from '../../../hooks/useRequest';
import { usersApi } from '../users.api';
import { USERS_ERROR_CODES, USERS_MESSAGES } from '../users.constants';
import type { User } from '../users.types';

interface DeleteUserDialogProps {
  user: User;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function DeleteUserDialog({ user, onClose, onSuccess }: Readonly<DeleteUserDialogProps>) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [blockedByActivity, setBlockedByActivity] = useState(false);

  const isBlockedActive = blockedByActivity && user.isActive;
  const isBlockedInactive = blockedByActivity && !user.isActive;

  let confirmLabel = 'Eliminar';
  if (isBlockedActive) confirmLabel = 'Desactivar usuario';
  if (isBlockedInactive) confirmLabel = 'Entendido';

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
      title={blockedByActivity ? 'No se puede eliminar' : 'Eliminar usuario'}
      description={
        <>
          {!blockedByActivity && (
            <>
              ¿Eliminar permanentemente a{' '}
              <strong className="font-bold text-on-surface">{user.name}</strong>? Esta acción solo
              es posible si el usuario no tiene actividad registrada y no se puede deshacer.
            </>
          )}
          {isBlockedActive && (
            <>
              <strong className="font-bold text-on-surface">{user.name}</strong> ya tiene actividad
              registrada y no se puede eliminar. ¿Deseas desactivarlo para revocar su acceso?
            </>
          )}
          {isBlockedInactive && (
            <>
              <strong className="font-bold text-on-surface">{user.name}</strong> ya tiene actividad
              registrada y debe conservarse en el historial. Su cuenta ya se encuentra inactiva y
              sin acceso al sistema.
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
