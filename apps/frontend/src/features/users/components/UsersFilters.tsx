import { STATUS_FILTER_OPTIONS, roleLabel, toStatusFilter } from '../users.constants';
import { useAssignableRoles } from '../users.hooks';
import type { UserListFilters, UserStatusFilter } from '../users.types';

interface UsersFiltersProps {
  filters: UserListFilters;
  onStatusChange: (status: UserStatusFilter | undefined) => void;
  onRoleChange: (roleId: string | undefined) => void;
}

const LABEL_CLASS = 'block text-xs font-semibold text-on-surface-variant mb-1.5';
const SELECT_CLASS =
  'w-full bg-surface-container-lowest border border-surface-variant/30 rounded-xl px-3 py-3 text-sm text-on-surface';

export function UsersFilters({
  filters,
  onStatusChange,
  onRoleChange,
}: Readonly<UsersFiltersProps>) {
  const { roles } = useAssignableRoles();

  return (
    <div className="px-4 pb-4 grid grid-cols-2 gap-3">
      <div>
        <label htmlFor="users-filter-status" className={LABEL_CLASS}>
          Estado
        </label>
        <select
          id="users-filter-status"
          value={filters.status ?? ''}
          onChange={(event) => onStatusChange(toStatusFilter(event.target.value))}
          className={SELECT_CLASS}
        >
          <option value="">Todos</option>
          {STATUS_FILTER_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="users-filter-role" className={LABEL_CLASS}>
          Cargo
        </label>
        <select
          id="users-filter-role"
          value={filters.roleId ?? ''}
          onChange={(event) => onRoleChange(event.target.value || undefined)}
          className={SELECT_CLASS}
        >
          <option value="">Todos los cargos</option>
          {roles.map((role) => (
            <option key={role.id} value={role.id}>
              {roleLabel(role.name)}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
