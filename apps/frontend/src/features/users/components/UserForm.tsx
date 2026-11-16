import { useState } from 'react';
import type { SubmitEvent } from 'react';

import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { useFormSubmit } from '../../../lib/use-form-submit';
import {
  USER_ERROR_FIELDS,
  USER_NAME_MAX_LENGTH,
  USER_PASSWORD_HINT,
  USER_PASSWORD_MAX_LENGTH,
  USER_PASSWORD_MIN_LENGTH,
  roleLabel,
} from '../users.constants';
import { useAssignableRoles } from '../users.hooks';
import type { CreateUserInput } from '../users.types';

interface UserFormProps {
  onSubmit: (input: CreateUserInput) => Promise<void>;
  onCancel: () => void;
}

export function UserForm({ onSubmit, onCancel }: Readonly<UserFormProps>) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [roleId, setRoleId] = useState('');
  const { roles, error: rolesError, isLoading: rolesLoading } = useAssignableRoles();
  const { saving, errors, submit } = useFormSubmit({
    fallbackMessage: 'No pudimos crear el usuario.',
    codeToField: USER_ERROR_FIELDS,
  });

  const canSubmit =
    !saving &&
    name.trim() !== '' &&
    email.trim() !== '' &&
    password.length >= USER_PASSWORD_MIN_LENGTH &&
    roleId !== '';

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit(() => onSubmit({ name, email, password, roleId }));
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <FormField id="user-name" label="Nombre completo" error={errors.fields.name}>
        {(aria) => (
          <input
            {...aria}
            id="user-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            maxLength={USER_NAME_MAX_LENGTH}
            className={FORM_CONTROL_CLASS}
            placeholder="Nombre del usuario"
          />
        )}
      </FormField>

      <FormField id="user-email" label="Correo electrónico" error={errors.fields.email}>
        {(aria) => (
          <input
            {...aria}
            id="user-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            className={FORM_CONTROL_CLASS}
            placeholder="usuario@ejemplo.com"
          />
        )}
      </FormField>

      <FormField
        id="user-password"
        label="Contraseña"
        hint={USER_PASSWORD_HINT}
        error={errors.fields.password}
      >
        {(aria) => (
          <input
            {...aria}
            id="user-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            minLength={USER_PASSWORD_MIN_LENGTH}
            maxLength={USER_PASSWORD_MAX_LENGTH}
            autoComplete="new-password"
            className={FORM_CONTROL_CLASS}
          />
        )}
      </FormField>

      <FormField
        id="user-role"
        label="Cargo"
        error={errors.fields.roleId ?? rolesError ?? undefined}
      >
        {(aria) => (
          <select
            {...aria}
            id="user-role"
            value={roleId}
            onChange={(event) => setRoleId(event.target.value)}
            required
            disabled={rolesLoading}
            className={FORM_CONTROL_CLASS}
          >
            <option value="">Selecciona un cargo</option>
            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {roleLabel(role.name)}
              </option>
            ))}
          </select>
        )}
      </FormField>

      {errors.general && (
        <p role="alert" className="text-sm text-error font-medium">
          {errors.general}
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
          disabled={!canSubmit}
          className="px-4 py-2.5 rounded-xl text-sm font-bold bg-primary text-on-primary disabled:opacity-50"
        >
          {saving ? 'Guardando...' : 'Crear usuario'}
        </button>
      </div>
    </form>
  );
}
