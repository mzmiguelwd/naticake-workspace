import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import {
  roleLabel,
  USER_EMAIL_MAX_LENGTH,
  USER_NAME_MAX_LENGTH,
  USERS_VIEW_MESSAGES,
} from '../users.constants';
import type { AssignableRole, User } from '../users.types';
import { FormSelect } from '../../../components/ui/FormSelect';

const M = USERS_VIEW_MESSAGES.form;
const FIELD = `${FORM_CONTROL_CLASS} text-base`;

interface UserProfileFieldsProps {
  /** Prefix of the input ids ("user" or "edit-user"). */
  idPrefix: string;
  name: string;
  email: string;
  roleId: string;
  onChange: (patch: Partial<{ name: string; email: string; roleId: string }>) => void;
  roles: AssignableRole[];
  rolesLoading: boolean;
  rolesError: string | null;
  errors: Record<string, string | undefined>;
  disabled: boolean;
  /** A role the user has but that can no longer be assigned: shown so the select is not empty. */
  currentRole?: User['role'];
}

/** Name, role and email, shared by Nuevo usuario and Editar usuario. */
export function UserProfileFields({
  idPrefix,
  name,
  email,
  roleId,
  onChange,
  roles,
  rolesLoading,
  rolesError,
  errors,
  disabled,
  currentRole,
}: Readonly<UserProfileFieldsProps>) {
  const showCurrentRole = currentRole && !roles.some((role) => role.id === currentRole.id);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant/70">
        {M.profile}
      </p>

      <FormField id={`${idPrefix}-name`} label={M.name} error={errors.name}>
        {(aria) => (
          <input
            {...aria}
            id={`${idPrefix}-name`}
            value={name}
            onChange={(event) => onChange({ name: event.target.value })}
            required
            disabled={disabled}
            maxLength={USER_NAME_MAX_LENGTH}
            className={FIELD}
            placeholder={M.namePlaceholder}
          />
        )}
      </FormField>

      <FormField
        id={`${idPrefix}-role`}
        label={M.role}
        error={errors.roleId ?? rolesError ?? undefined}
      >
        {(aria) => (
          <FormSelect
            {...aria}
            id={`${idPrefix}-role`}
            value={roleId}
            onChange={(event) => onChange({ roleId: event.target.value })}
            required
            disabled={rolesLoading || disabled}
            className="text-base"
          >
            {currentRole ? (
              showCurrentRole && (
                <option value={currentRole.id} disabled>
                  {roleLabel(currentRole.name)}
                </option>
              )
            ) : (
              <option value="">{rolesLoading ? M.loadingRoles : M.pickRole}</option>
            )}
            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {roleLabel(role.name)}
              </option>
            ))}
          </FormSelect>
        )}
      </FormField>

      <FormField id={`${idPrefix}-email`} label={M.email} error={errors.email}>
        {(aria) => (
          <input
            {...aria}
            id={`${idPrefix}-email`}
            type="email"
            inputMode="email"
            value={email}
            onChange={(event) => onChange({ email: event.target.value })}
            disabled={disabled}
            maxLength={USER_EMAIL_MAX_LENGTH}
            className={FIELD}
            placeholder={M.emailPlaceholder}
          />
        )}
      </FormField>
    </div>
  );
}
