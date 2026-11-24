import { Filter, ShieldAlert } from 'lucide-react';

import { FilterSelect } from '../../../components/ui/FilterSelect';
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

  const roleOptions = roles.map((role) => ({
    value: role.id,
    label: roleLabel(role.name),
  }));

  return (
    <div className="flex flex-col gap-3 px-4 pb-4 sm:flex-row sm:items-center">
      <FilterSelect
        icon={Filter}
        value={filters.status ?? ''}
        onChange={(value) => onStatusChange(toStatusFilter(value))}
        options={STATUS_FILTER_OPTIONS}
        placeholder="Cualquier estado"
        ariaLabel="Filtrar por estado"
        className="flex-1 sm:w-1/2"
      />

      <FilterSelect
        icon={ShieldAlert}
        value={filters.roleId ?? ''}
        onChange={(value) => onRoleChange(value || undefined)}
        options={roleOptions}
        placeholder="Todos los cargos"
        ariaLabel="Filtrar por cargo"
        className="flex-1 sm:w-1/2"
      />
    </div>
  );
}
