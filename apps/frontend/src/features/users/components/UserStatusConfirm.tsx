import { useFormSubmit } from '../../../lib/use-form-submit';
import { USERS_MESSAGES } from '../users.constants';
import type { User } from '../users.types';

interface UserStatusConfirmProps {
  user: User;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}

export function UserStatusConfirm({ user, onConfirm, onCancel }: Readonly<UserStatusConfirmProps>) {
  const { saving, errors, submit } = useFormSubmit({
    fallbackMessage: USERS_MESSAGES.statusChangeFailed,
  });

  const title = user.isActive ? '¿Desactivar este usuario?' : '¿Activar este usuario?';
  const description = user.isActive
    ? 'El usuario perderá el acceso al sistema.'
    : 'El usuario podrá volver a ingresar al sistema.';
  const confirmLabel = user.isActive ? 'Sí, desactivar' : 'Sí, activar';

  return (
    <div className="mt-3 p-3 rounded-xl bg-surface-container-low border border-surface-variant/30">
      <p className="text-sm font-semibold text-on-surface">{title}</p>
      <p className="text-xs text-on-surface-variant mt-1">{description}</p>

      {errors.general && (
        <p role="alert" className="text-xs font-medium text-error mt-2">
          {errors.general}
        </p>
      )}

      <div className="flex justify-end gap-2 mt-3">
        <button
          type="button"
          disabled={saving}
          onClick={onCancel}
          className="px-3 py-2 rounded-lg text-xs font-semibold text-on-surface-variant"
        >
          Cancelar
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => void submit(onConfirm)}
          className="px-3 py-2 rounded-lg text-xs font-bold bg-primary text-on-primary disabled:opacity-50"
        >
          {saving ? 'Procesando...' : confirmLabel}
        </button>
      </div>
    </div>
  );
}
