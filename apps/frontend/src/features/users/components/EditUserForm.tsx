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
  roleLabel,
} from '../users.constants';
import { useAssignableRoles } from '../users.hooks';
import type { UpdateUserInput, User } from '../users.types';

interface EditUserFormProps {
  user: User;
  onSubmit: (input: UpdateUserInput) => Promise<void>;
  onCancel: () => void;
}

export function EditUserForm({ user, onSubmit, onCancel }: Readonly<EditUserFormProps>) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email ?? '');
  const [roleId, setRoleId] = useState(user.role.id);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const { roles, error: rolesError, isLoading: rolesLoading } = useAssignableRoles();
  const { saving, errors, submit } = useFormSubmit({
    fallbackMessage: 'No pudimos actualizar el usuario.',
    codeToField: USER_ERROR_FIELDS,
  });

  const trimmedName = name.trim();
  const normalizedEmail = email.trim() || null;
  const hasPassword = password.length > 0;
  const isPasswordValid = !hasPassword || password.length >= USER_PASSWORD_MIN_LENGTH;

  const hasChanges =
    trimmedName !== user.name ||
    roleId !== user.role.id ||
    normalizedEmail !== (user.email ?? null) ||
    hasPassword;

  const canSubmit = !saving && trimmedName !== '' && roleId !== '' && isPasswordValid && hasChanges;
  const currentRoleIsAssignable = roles.some((role) => role.id === user.role.id);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit(() =>
      onSubmit({
        name: trimmedName,
        email: normalizedEmail,
        roleId,
        ...(hasPassword ? { password } : {}),
      }),
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant/70">
          Información del usuario
        </p>

        <FormField id="edit-user-name" label="Nombre completo" error={errors.fields.name}>
          {(aria) => (
            <input
              {...aria}
              id="edit-user-name"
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
          id="edit-user-role"
          label="Cargo"
          error={errors.fields.roleId ?? rolesError ?? undefined}
        >
          {(aria) => (
            <select
              {...aria}
              id="edit-user-role"
              value={roleId}
              onChange={(event) => setRoleId(event.target.value)}
              required
              disabled={rolesLoading || saving}
              className={`${FORM_CONTROL_CLASS} text-base`}
            >
              {!currentRoleIsAssignable && (
                <option value={user.role.id} disabled>
                  {roleLabel(user.role.name)}
                </option>
              )}
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {roleLabel(role.name)}
                </option>
              ))}
            </select>
          )}
        </FormField>

        <FormField
          id="edit-user-email"
          label="Correo electrónico (opcional)"
          error={errors.fields.email}
        >
          {(aria) => (
            <input
              {...aria}
              id="edit-user-email"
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
          id="edit-user-username"
          label="Usuario de acceso"
          hint="El usuario de acceso no se puede modificar."
        >
          {(aria) => (
            <input
              {...aria}
              id="edit-user-username"
              type="text"
              value={user.username}
              disabled
              className={`${FORM_CONTROL_CLASS} cursor-not-allowed bg-surface-container-high/50 text-base text-on-surface-variant`}
            />
          )}
        </FormField>

        <FormField
          id="edit-user-password"
          label="Nueva contraseña (opcional)"
          hint={`Déjalo vacío para mantener la contraseña actual. ${USER_PASSWORD_HINT}`}
          error={errors.fields.password}
        >
          {(aria) => (
            <div className="relative flex items-center">
              <input
                {...aria}
                id="edit-user-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={saving}
                minLength={USER_PASSWORD_MIN_LENGTH}
                maxLength={USER_PASSWORD_MAX_LENGTH}
                autoComplete="new-password"
                placeholder="Solo si deseas cambiarla"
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
          Guardar cambios
        </Button>
      </div>
    </form>
  );
}
