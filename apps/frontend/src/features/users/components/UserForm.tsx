import { Eye, EyeOff } from 'lucide-react';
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
  const [showPassword, setShowPassword] = useState(false);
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
        name: name.trim(),
        username: username.trim(),
        email: email.trim() || null,
        password,
        roleId,
      }),
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant/70">
          Información del usuario
        </p>

        <FormField id="user-name" label="Nombre completo" error={errors.fields.name}>
          {(aria) => (
            <input
              {...aria}
              id="user-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              disabled={saving}
              maxLength={USER_NAME_MAX_LENGTH}
              className={`${FORM_CONTROL_CLASS} text-base`}
              placeholder="Ej. Natalia Burbano"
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
              disabled={rolesLoading || saving}
              className={`${FORM_CONTROL_CLASS} text-base`}
            >
              <option value="">{rolesLoading ? 'Cargando cargos…' : 'Selecciona un cargo'}</option>
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {roleLabel(role.name)}
                </option>
              ))}
            </select>
          )}
        </FormField>

        <FormField
          id="user-email"
          label="Correo electrónico (opcional)"
          error={errors.fields.email}
        >
          {(aria) => (
            <input
              {...aria}
              id="user-email"
              type="email"
              inputMode="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={saving}
              maxLength={USER_EMAIL_MAX_LENGTH}
              className={`${FORM_CONTROL_CLASS} text-base`}
              placeholder="Ej. natalia@naticake.com"
            />
          )}
        </FormField>
      </div>

      <div className="flex flex-col gap-4 border-t border-surface-variant/20 pt-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant/70">
          Credenciales de acceso
        </p>

        <FormField
          id="user-username"
          label="Usuario de acceso"
          hint="Con este usuario iniciará sesión. Solo letras, números, puntos y guiones."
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
              disabled={saving}
              minLength={USER_USERNAME_MIN_LENGTH}
              maxLength={USER_USERNAME_MAX_LENGTH}
              className={`${FORM_CONTROL_CLASS} text-base`}
              placeholder="Ej. natalia.caja"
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
            <div className="relative flex items-center">
              <input
                {...aria}
                id="user-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                disabled={saving}
                minLength={USER_PASSWORD_MIN_LENGTH}
                maxLength={USER_PASSWORD_MAX_LENGTH}
                autoComplete="new-password"
                placeholder="Crea una contraseña segura"
                className={`${FORM_CONTROL_CLASS} pr-12 text-base`}
              />
              <button
                type="button"
                disabled={saving}
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute right-1 flex h-10 w-10 items-center justify-center rounded-lg text-outline transition-all hover:text-on-surface active:scale-95 disabled:opacity-50"
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Eye className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
            </div>
          )}
        </FormField>
      </div>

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
