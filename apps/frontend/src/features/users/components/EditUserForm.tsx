import { useState } from 'react';
import type { FormEvent } from 'react';
import type { UpdateUserInput, User } from '../users.types';

interface EditUserFormProps {
  user: User;
  onSubmit: (input: UpdateUserInput) => Promise<void>;
  onCancel: () => void;
}

const CASHIER_ROLE_ID = 'd471ca72-5640-42d9-829f-a75e86b8b75f';
const KITCHEN_ROLE_ID = 'c7fa2dc3-573c-4594-b969-b7dfbfd4cd42';

export function EditUserForm({ user, onSubmit, onCancel }: EditUserFormProps) {
  const [name, setName] = useState(user.name);
  const [roleId, setRoleId] = useState(user.role.id);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
          className="w-full bg-surface border border-surface-variant/40 rounded-xl px-3 py-3 text-sm text-on-surface outline-none focus:border-primary"
        >
          <option value={CASHIER_ROLE_ID}>Cajero</option>
          <option value={KITCHEN_ROLE_ID}>Cocina</option>
        </select>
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
