import { Briefcase } from 'lucide-react';

import { FilterPills } from '../../../components/ui/FilterPills';
import { FilterSelect } from '../../../components/ui/FilterSelect';
import { SearchInput } from '../../../components/ui/SearchInput';
import { roleLabel } from '../users.constants';
import { useAssignableRoles } from '../users.hooks';
import type { UserListFilters, UserStatusFilter } from '../users.types';

type StatusPillValue = UserStatusFilter | 'all';

const STATUS_PILL_OPTIONS: { value: StatusPillValue; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'active', label: 'Activos' },
  { value: 'inactive', label: 'Inactivos' },
];

interface UsersFiltersProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  filters: UserListFilters;
  onStatusChange: (status: UserStatusFilter | undefined) => void;
  onRoleChange: (roleId: string | undefined) => void;
}

export function UsersFilters({
  searchQuery,
  onSearchChange,
  filters,
  onStatusChange,
  onRoleChange,
}: Readonly<UsersFiltersProps>) {
  const { roles } = useAssignableRoles();

  const roleOptions = roles.map((role) => ({
    value: role.id,
    label: roleLabel(role.name),
  }));

  const currentStatus: StatusPillValue = filters.status ?? 'all';

  return (
    <div className="mb-4 space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput
          value={searchQuery}
          onChange={onSearchChange}
          placeholder="Buscar por nombre, usuario o correo…"
          ariaLabel="Buscar usuarios"
        />

        <FilterSelect
          icon={Briefcase}
          value={filters.roleId ?? ''}
          onChange={(value) => onRoleChange(value || undefined)}
          options={roleOptions}
          placeholder="Todos los cargos"
          ariaLabel="Filtrar por cargo"
          className="sm:w-56"
        />
      </div>

      <FilterPills
        value={currentStatus}
        onChange={(value) => onStatusChange(value === 'all' ? undefined : value)}
        options={STATUS_PILL_OPTIONS}
        ariaLabel="Filtrar usuarios por estado"
      />
    </div>
  );
}
