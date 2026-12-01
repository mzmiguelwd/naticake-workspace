import { useState, type SubmitEvent } from 'react';

import { Button } from '../../../components/ui/Button';
import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { useFormSubmit } from '../../../hooks/useFormSubmit';
import {
  USER_EMAIL_MAX_LENGTH,
  USER_ERROR_FIELDS,
  USER_NAME_MAX_LENGTH,
  USER_PASSWORD_HINT,
  USER_PASSWORD_MAX_LENGTH,
  USER_PASSWORD_MIN_LENGTH,
  USER_USERNAME_MAX_LENGTH,
  USER_USERNAME_MIN_LENGTH,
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
  const [username, setUsername] = useState('');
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
    username.trim().length >= USER_USERNAME_MIN_LENGTH &&
    password.length >= USER_PASSWORD_MIN_LENGTH &&
    roleId !== '';

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit(() =>
      onSubmit({
        name,
        username,
        email: email.trim() || null,
        password,
        roleId,
      }),
    );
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
            className={`${FORM_CONTROL_CLASS} text-base`}
            placeholder="Nombre del usuario"
          />
        )}
      </FormField>

      <FormField
        id="user-username"
        label="Nombre de usuario"
        hint="Se usa para iniciar sesión. Solo letras, números, puntos y guiones."
        error={errors.fields.username}
      >
        {(aria) => (
          <input
            {...aria}
            id="user-username"
            type="text"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
            minLength={USER_USERNAME_MIN_LENGTH}
            maxLength={USER_USERNAME_MAX_LENGTH}
            className={`${FORM_CONTROL_CLASS} text-base`}
            placeholder="Ej. natalia.caja"
          />
        )}
      </FormField>

      <FormField id="user-email" label="Correo electrónico (opcional)" error={errors.fields.email}>
        {(aria) => (
          <input
            {...aria}
            id="user-email"
            type="email"
            inputMode="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            maxLength={USER_EMAIL_MAX_LENGTH}
            className={`${FORM_CONTROL_CLASS} text-base`}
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
            className={`${FORM_CONTROL_CLASS} text-base`}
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

      {errors.general && <InlineAlert message={errors.general} />}

      <div className="flex justify-end gap-2.5 border-t border-surface-variant/20 pt-4">
        <Button variant="secondary" onClick={onCancel} disabled={saving}>
          Cancelar
        </Button>
        <Button type="submit" disabled={!canSubmit} isLoading={saving} loadingText="Guardando…">
          Crear usuario
        </Button>
      </div>
    </form>
  );
}
