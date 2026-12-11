import { type SubmitEvent, useState } from 'react';

import { Button } from '../../../components/ui/Button';
import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { PasswordInput } from '../../../components/ui/PasswordInput';
import { useFormSubmit } from '../../../hooks/useFormSubmit';
import {
  USER_ERROR_FIELDS,
  USER_PASSWORD_HINT,
  USER_PASSWORD_MAX_LENGTH,
  USER_PASSWORD_MIN_LENGTH,
  USER_USERNAME_MAX_LENGTH,
  USER_USERNAME_MIN_LENGTH,
  USERS_VIEW_MESSAGES,
} from '../users.constants';
import { useAssignableRoles } from '../users.hooks';
import type { CreateUserInput } from '../users.types';
import { buildCreateUserInput, canCreateUser, type NewUserValues } from '../users.utils';
import { UserProfileFields } from './UserProfileFields';

const M = USERS_VIEW_MESSAGES.form;
const FIELD = `${FORM_CONTROL_CLASS} text-base`;

interface UserFormProps {
  onSubmit: (input: CreateUserInput) => Promise<void>;
  onCancel: () => void;
}

/** Nuevo usuario: profile, then the username and password they sign in with. */
export function UserForm({ onSubmit, onCancel }: Readonly<UserFormProps>) {
  const [values, setValues] = useState<NewUserValues>({
    name: '',
    username: '',
    email: '',
    password: '',
    roleId: '',
  });
  const { roles, error: rolesError, isLoading: rolesLoading } = useAssignableRoles();
  const { saving, errors, submit } = useFormSubmit({
    fallbackMessage: M.createFailed,
    codeToField: USER_ERROR_FIELDS,
  });
  const update = (patch: Partial<NewUserValues>) => setValues((curr) => ({ ...curr, ...patch }));

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit(() => onSubmit(buildCreateUserInput(values)));
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <UserProfileFields
        idPrefix="user"
        name={values.name}
        email={values.email}
        roleId={values.roleId}
        onChange={update}
        roles={roles}
        rolesLoading={rolesLoading}
        rolesError={rolesError}
        errors={errors.fields}
        disabled={saving}
      />

      <div className="flex flex-col gap-4 border-t border-surface-variant/20 pt-4">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant/70">
          {M.credentials}
        </p>

        <FormField
          id="user-username"
          label={M.username}
          hint={M.usernameHint}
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
              value={values.username}
              onChange={(event) => update({ username: event.target.value })}
              required
              disabled={saving}
              minLength={USER_USERNAME_MIN_LENGTH}
              maxLength={USER_USERNAME_MAX_LENGTH}
              className={FIELD}
              placeholder={M.usernamePlaceholder}
            />
          )}
        </FormField>

        <FormField
          id="user-password"
          label={M.password}
          hint={USER_PASSWORD_HINT}
          error={errors.fields.password}
        >
          {(aria) => (
            <PasswordInput
              {...aria}
              id="user-password"
              value={values.password}
              onChange={(event) => update({ password: event.target.value })}
              required
              disabled={saving}
              minLength={USER_PASSWORD_MIN_LENGTH}
              maxLength={USER_PASSWORD_MAX_LENGTH}
              autoComplete="new-password"
              placeholder={M.passwordPlaceholder}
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
          disabled={saving || !canCreateUser(values)}
          isLoading={saving}
          loadingText={M.saving}
        >
          {M.create}
        </Button>
      </div>
    </form>
  );
}
