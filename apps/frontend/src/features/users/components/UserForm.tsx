import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { AssignableRole, CreateUserInput } from '../users.types';
import { listAssignableRoles } from '../users.api';

interface UserFormProps {
  onSubmit: (input: CreateUserInput) => Promise<void>;
  onCancel: () => void;
}

export function UserForm({ onSubmit, onCancel }: UserFormProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [roleId, setRoleId] = useState('');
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
      await onSubmit({ name, email, password, roleId });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos crear el usuario.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div>
        <label htmlFor="user-name" className="block text-sm font-semibold mb-1.5">
          Nombre completo
        </label>
        <input
          id="user-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          maxLength={100}
          className="w-full rounded-xl border border-surface-variant/40 bg-surface-container-lowest px-3 py-3 text-sm"
          placeholder="Nombre del usuario"
        />
      </div>

      <div>
        <label htmlFor="user-email" className="block text-sm font-semibold mb-1.5">
          Correo electrónico
        </label>
        <input
          id="user-email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          className="w-full rounded-xl border border-surface-variant/40 bg-surface-container-lowest px-3 py-3 text-sm"
          placeholder="usuario@ejemplo.com"
        />
      </div>

      <div>
        <label htmlFor="user-password" className="block text-sm font-semibold mb-1.5">
          Contraseña
        </label>
        <input
          id="user-password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          minLength={12}
          autoComplete="new-password"
          className="w-full rounded-xl border border-surface-variant/40 bg-surface-container-lowest px-3 py-3 text-sm"
          placeholder="Mínimo 12 caracteres"
        />
        <p className="text-xs text-on-surface-variant mt-1">
          Debe contener al menos 12 caracteres.
        </p>
      </div>

      <div>
        <label htmlFor="user-role" className="block text-sm font-semibold mb-1.5">
          Cargo
        </label>
        <select
          id="user-role"
          value={roleId}
          onChange={(event) => setRoleId(event.target.value)}
          required
          className="w-full rounded-xl border border-surface-variant/40 bg-surface-container-lowest px-3 py-3 text-sm"
        >
          <option value="">Selecciona un cargo</option>
          {roles.map((role) => (
            <option key={role.id} value={role.id}>
              {ROLE_LABELS[role.name] ?? role.name}
            </option>
          ))}
        </select>
        {rolesError && (
          <p role="alert" className="text-sm text-error font-medium">
            {rolesError}
          </p>
        )}
      </div>

      {error && (
        <p role="alert" className="text-sm text-error font-medium">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="px-4 py-2.5 rounded-xl text-sm font-semibold border border-surface-variant/40"
        >
          Cancelar
        </button>

        <button
          type="submit"
          disabled={saving || !name.trim() || !email.trim() || password.length < 12 || !roleId}
          className="px-4 py-2.5 rounded-xl text-sm font-bold bg-primary text-on-primary disabled:opacity-50"
        >
          {saving ? 'Guardando...' : 'Crear usuario'}
        </button>
      </div>
    </form>
  );
}
