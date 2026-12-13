import { type SubmitEvent, useState } from 'react';

import { Button } from '../../../components/ui/Button';
import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { PasswordInput } from '../../../components/ui/PasswordInput';
import { useFormSubmit } from '../../../hooks/useFormSubmit';
import {
  USER_ERROR_FIELDS,
  USER_PASSWORD_MAX_LENGTH,
  USER_PASSWORD_MIN_LENGTH,
  USERS_VIEW_MESSAGES,
} from '../users.constants';
import { useAssignableRoles } from '../users.hooks';
import type { UpdateUserInput, User } from '../users.types';
import { buildUserUpdate, type EditUserValues } from '../users.utils';
import { UserProfileFields } from './UserProfileFields';

const M = USERS_VIEW_MESSAGES.form;
const FIELD = `${FORM_CONTROL_CLASS} text-base`;

interface EditUserFormProps {
  user: User;
  onSubmit: (input: UpdateUserInput) => Promise<void>;
  onCancel: () => void;
}

/** Editar usuario: profile and an optional new password; the username cannot change. */
export function EditUserForm({ user, onSubmit, onCancel }: Readonly<EditUserFormProps>) {
  const [values, setValues] = useState<EditUserValues>({
    name: user.name,
    email: user.email ?? '',
    roleId: user.role.id,
    password: '',
  });
  const { roles, error: rolesError, isLoading: rolesLoading } = useAssignableRoles();
  const { saving, errors, submit } = useFormSubmit({
    fallbackMessage: M.updateFailed,
    codeToField: USER_ERROR_FIELDS,
  });
  const update = (patch: Partial<EditUserValues>) => setValues((curr) => ({ ...curr, ...patch }));
  const input = buildUserUpdate(user, values);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (input) void submit(() => onSubmit(input));
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <UserProfileFields
        idPrefix="edit-user"
        name={values.name}
        email={values.email}
        roleId={values.roleId}
        onChange={update}
        roles={roles}
        rolesLoading={rolesLoading}
        rolesError={rolesError}
        errors={errors.fields}
        disabled={saving}
        currentRole={user.role}
      />

      <div className="flex flex-col gap-4 border-t border-surface-variant/20 pt-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant/70">
          {M.credentials}
        </p>

        <FormField id="edit-user-username" label={M.username} hint={M.usernameLocked}>
          {(aria) => (
            <input
              {...aria}
              id="edit-user-username"
              type="text"
              value={user.username}
              disabled
              className={`${FIELD} cursor-not-allowed bg-surface-container-high/50 text-on-surface-variant`}
            />
          )}
        </FormField>

        <FormField
          id="edit-user-password"
          label={M.newPassword}
          hint={M.newPasswordHint}
          error={errors.fields.password}
        >
          {(aria) => (
            <PasswordInput
              {...aria}
              id="edit-user-password"
              value={values.password}
              onChange={(event) => update({ password: event.target.value })}
              disabled={saving}
              minLength={USER_PASSWORD_MIN_LENGTH}
              maxLength={USER_PASSWORD_MAX_LENGTH}
              autoComplete="new-password"
              placeholder={M.newPasswordPlaceholder}
              className={FIELD}
            />
          )}
        </FormField>
      </div>

      {errors.general && <InlineAlert message={errors.general} />}

      <div className="flex justify-end gap-2.5 border-t border-surface-variant/20 pt-4">
        <Button variant="secondary" onClick={onCancel} disabled={saving}>
          {M.cancel}
        </Button>
        <Button
          type="submit"
          disabled={saving || input === null}
          isLoading={saving}
          loadingText={M.saving}
        >
          {M.save}
        </Button>
      </div>
    </form>
  );
}
