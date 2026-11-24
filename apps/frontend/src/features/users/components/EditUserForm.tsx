import { useState } from 'react';
import type { SubmitEvent } from 'react';

import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { useFormSubmit } from '../../../hooks/useFormSubmit';
import { USER_ERROR_FIELDS, USER_NAME_MAX_LENGTH, roleLabel } from '../users.constants';
import { useAssignableRoles } from '../users.hooks';
import type { UpdateUserInput, User } from '../users.types';

interface EditUserFormProps {
  user: User;
  onSubmit: (input: UpdateUserInput) => Promise<void>;
  onCancel: () => void;
}

export function EditUserForm({ user, onSubmit, onCancel }: Readonly<EditUserFormProps>) {
  const [name, setName] = useState(user.name);
  const [roleId, setRoleId] = useState(user.role.id);
  const { roles, error: rolesError, isLoading: rolesLoading } = useAssignableRoles();
  const { saving, errors, submit } = useFormSubmit({
    fallbackMessage: 'No pudimos actualizar el usuario.',
    codeToField: USER_ERROR_FIELDS,
  });

  const trimmedName = name.trim();
  const hasChanges = trimmedName !== user.name || roleId !== user.role.id;
  const canSubmit = !saving && trimmedName !== '' && roleId !== '' && hasChanges;
  const currentRoleIsAssignable = roles.some((role) => role.id === user.role.id);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit(() => onSubmit({ name: trimmedName, roleId }));
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <FormField id="edit-user-name" label="Nombre completo" error={errors.fields.name}>
        {(aria) => (
          <input
            {...aria}
            id="edit-user-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            maxLength={USER_NAME_MAX_LENGTH}
            className={FORM_CONTROL_CLASS}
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
            disabled={rolesLoading}
            className={FORM_CONTROL_CLASS}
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

      {errors.general && (
        <p role="alert" className="text-sm font-medium text-error">
          {errors.general}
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
          disabled={!canSubmit}
          className="px-4 py-2.5 rounded-xl text-sm font-bold bg-primary text-on-primary disabled:opacity-50"
        >
          {saving ? 'Guardando...' : 'Guardar cambios'}
        </button>
      </div>
    </form>
  );
}
