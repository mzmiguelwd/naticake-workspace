import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { AssignableRole, UpdateUserInput, User } from '../users.types';
import { listAssignableRoles } from '../users.api';

interface EditUserFormProps {
  user: User;
  onSubmit: (input: UpdateUserInput) => Promise<void>;
  onCancel: () => void;
}

export function EditUserForm({ user, onSubmit, onCancel }: EditUserFormProps) {
  const [name, setName] = useState(user.name);
  const [roleId, setRoleId] = useState(user.role.id);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ROLE_LABELS: Record<string, string> = {
    Admin: 'Administrador',
    Cashier: 'Cajero',
    Kitchen: 'Cocina',
  };

  const [roles, setRoles] = useState<AssignableRole[]>([]);
  const [rolesError, setRolesError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    listAssignableRoles()
      .then((data) => active && setRoles(data))
      .catch(() => active && setRolesError('No pudimos cargar los cargos.'));

    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaving(true);

    try {
      await onSubmit({
        name: name.trim(),
        roleId,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos actualizar el usuario.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div>
        <label
          htmlFor="edit-user-name"
          className="block text-xs font-semibold text-on-surface-variant mb-1.5"
        >
          Nombre completo
        </label>
        <input
          id="edit-user-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          maxLength={100}
          className="w-full bg-surface border border-surface-variant/40 rounded-xl px-3 py-3 text-sm text-on-surface outline-none focus:border-primary"
        />
      </div>

      <div>
        <label
          htmlFor="edit-user-role"
          className="block text-xs font-semibold text-on-surface-variant mb-1.5"
        >
          Cargo
        </label>
        <select
          id="edit-user-role"
          value={roleId}
          onChange={(event) => setRoleId(event.target.value)}
          required
          disabled={roles.length === 0 && !rolesError}
          className="w-full bg-surface border border-surface-variant/40 rounded-xl px-3 py-3 text-sm text-on-surface outline-none focus:border-primary"
        >
          {!roles.some((role) => role.id === user.role.id) && (
            <option value={user.role.id} disabled>
              {ROLE_LABELS[user.role.name] ?? user.role.name}
            </option>
          )}
          {roles.map((role) => (
            <option key={role.id} value={role.id}>
              {ROLE_LABELS[role.name] ?? role.name}
            </option>
          ))}
        </select>
        {rolesError && (
          <p role="alert" className="text-xs font-medium text-error mt-1">
            {rolesError}
          </p>
        )}
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-error">
          {error}
        </p>
      )}

      <div className="flex gap-2 justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="px-4 py-2.5 rounded-xl text-sm font-semibold border border-surface-variant/40 text-on-surface disabled:opacity-50"
        >
          Cancelar
        </button>

        <button
          type="submit"
          disabled={
            saving ||
            !name.trim() ||
            !roleId ||
            (name.trim() === user.name && roleId === user.role.id)
          }
          className="px-4 py-2.5 rounded-xl text-sm font-bold bg-primary text-on-primary disabled:opacity-50"
        >
          {saving ? 'Guardando...' : 'Guardar cambios'}
        </button>
      </div>
    </form>
  );
}
