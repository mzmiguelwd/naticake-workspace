import { Filter, ChevronDown, ShieldAlert } from 'lucide-react';
import { STATUS_FILTER_OPTIONS, roleLabel, toStatusFilter } from '../users.constants';
import { useAssignableRoles } from '../users.hooks';
import type { UserListFilters, UserStatusFilter } from '../users.types';

interface UsersFiltersProps {
  filters: UserListFilters;
  onStatusChange: (status: UserStatusFilter | undefined) => void;
  onRoleChange: (roleId: string | undefined) => void;
}

export function UsersFilters({
  filters,
  onStatusChange,
  onRoleChange,
}: Readonly<UsersFiltersProps>) {
  const { roles } = useAssignableRoles();

  return (
    <div className="px-4 pb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
      {/* Filter: Estado */}
      <div className="relative flex-1 sm:w-1/2">
        <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-variant/70 pointer-events-none" />
        <select
          value={filters.status ?? ''}
          onChange={(event) => onStatusChange(toStatusFilter(event.target.value))}
          className="w-full appearance-none rounded-2xl border border-surface-variant/30 bg-surface-container-lowest py-2.5 pl-9 pr-10 text-sm text-on-surface shadow-sm transition-all focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
          aria-label="Filtrar por estado"
        >
          <option value="">Cualquier estado</option>
          {STATUS_FILTER_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-variant/70 pointer-events-none" />
      </div>

      {/* Filter: Cargo */}
      <div className="relative flex-1 sm:w-1/2">
        <ShieldAlert className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-variant/70 pointer-events-none" />
        <select
          value={filters.roleId ?? ''}
          onChange={(event) => onRoleChange(event.target.value || undefined)}
          className="w-full appearance-none rounded-2xl border border-surface-variant/30 bg-surface-container-lowest py-2.5 pl-9 pr-10 text-sm text-on-surface shadow-sm transition-all focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
          aria-label="Filtrar por cargo"
        >
          <option value="">Todos los cargos</option>
          {roles.map((role) => (
            <option key={role.id} value={role.id}>
              {roleLabel(role.name)}
            </option>
          ))}
        </select>
        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-variant/70 pointer-events-none" />
      </div>
    </div>
  );
}
