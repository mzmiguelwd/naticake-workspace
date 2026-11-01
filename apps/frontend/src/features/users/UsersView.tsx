import { useEffect, useState } from 'react';
import {
  Plus,
  Users,
  UserRound,
  ShieldCheck,
  ChefHat,
  CreditCard,
  Pencil,
  Power,
} from 'lucide-react';

import { LoadingState } from '../../components/ui/states/LoadingState';
import { createUser, getUsers, updateUser, updateUserStatus } from './users.api';
import { EditUserForm } from './components/EditUserForm';
import { UserForm } from './components/UserForm';
import type {
  CreateUserInput,
  PaginatedUsers,
  UpdateUserInput,
  User,
  UsersFilters,
} from './users.types';

export function UsersView() {
  const [users, setUsers] = useState<PaginatedUsers | null>(null);
  const [filters, setFilters] = useState<UsersFilters>({ page: 1 });
  const [selectedRole, setSelectedRole] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [confirmingUser, setConfirmingUser] = useState<User | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadUsers() {
      setLoading(true);
      setError(null);

      try {
        const result = await getUsers(filters);

        if (!cancelled) setUsers(result);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'No pudimos cargar los usuarios.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadUsers();

    return () => {
      cancelled = true;
    };
  }, [filters, reloadKey]);

  async function handleCreateUser(input: CreateUserInput) {
    await createUser(input);

    setShowForm(false);
    setSuccessMessage('Usuario creado correctamente.');
    setFilters((current) => ({ ...current, page: 1 }));
    setReloadKey((current) => current + 1);
  }

  async function handleUpdateUser(input: UpdateUserInput) {
    if (!editingUser) return;

    await updateUser(editingUser.id, input);

    setEditingUser(null);
    setSuccessMessage('Usuario actualizado correctamente.');
    setReloadKey((current) => current + 1);
  }

  async function handleChangeStatus() {
    if (!confirmingUser || updatingStatus) return;

    setUpdatingStatus(true);
    setStatusError(null);

    try {
      await updateUserStatus(confirmingUser.id, {
        isActive: !confirmingUser.isActive,
      });

      setSuccessMessage(
        confirmingUser.isActive
          ? 'Usuario desactivado correctamente.'
          : 'Usuario activado correctamente.',
      );

      setConfirmingUser(null);
      setReloadKey((current) => current + 1);
    } catch (err) {
      setStatusError(
        err instanceof Error ? err.message : 'No pudimos cambiar el estado del usuario.',
      );
    } finally {
      setUpdatingStatus(false);
    }
  }

  return (
    <div className="flex flex-col w-full bg-surface min-h-full">
      <div className="px-4 pt-4 pb-3 flex items-center justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-on-surface">Gestión de personal</h1>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            {users?.pagination.total ?? 0} usuarios registrados
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setSuccessMessage(null);
            setShowForm(true);
          }}
          className="flex items-center gap-1.5 bg-primary text-on-primary px-3.5 py-2.5 rounded-xl font-bold text-sm shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Nuevo
        </button>
      </div>

      {successMessage && (
        <div className="mx-4 mb-3 rounded-xl bg-tertiary/10 px-4 py-3 text-sm font-semibold text-tertiary">
          {successMessage}
        </div>
      )}

      {showForm && (
        <div className="mx-4 mb-4 rounded-2xl bg-surface-container-lowest border border-surface-variant/30 p-4">
          <h2 className="text-base font-bold text-on-surface mb-4">Nuevo usuario</h2>

          <UserForm
            onSubmit={handleCreateUser}
            onCancel={() => setShowForm(false)}
          />
        </div>
      )}

      <div className="px-4 pb-4 grid grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="user-status"
            className="block text-xs font-semibold text-on-surface-variant mb-1.5"
          >
            Estado
          </label>

          <select
            id="user-status"
            value={filters.status ?? 'all'}
            onChange={(event) => {
              const status = event.target.value;

              setFilters({
                page: 1,
                ...(status !== 'all' && {
                  status: status as 'active' | 'inactive',
                }),
                ...(selectedRole && { roleId: selectedRole }),
              });
            }}
            className="w-full bg-surface-container-lowest border border-surface-variant/30 rounded-xl px-3 py-3 text-sm text-on-surface"
          >
            <option value="all">Todos</option>
            <option value="active">Activos</option>
            <option value="inactive">Inactivos</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="user-role"
            className="block text-xs font-semibold text-on-surface-variant mb-1.5"
          >
            Cargo
          </label>

          <select
            id="user-role"
            value={selectedRole}
            onChange={(event) => {
              const roleId = event.target.value;
              setSelectedRole(roleId);

              setFilters((current) => ({
                page: 1,
                ...(current.status && { status: current.status }),
                ...(roleId && { roleId }),
              }));
            }}
            className="w-full bg-surface-container-lowest border border-surface-variant/30 rounded-xl px-3 py-3 text-sm text-on-surface"
          >
            <option value="">Todos los cargos</option>
            <option value="d471ca72-5640-42d9-829f-a75e86b8b75f">Cajero</option>
            <option value="c7fa2dc3-573c-4594-b969-b7dfbfd4cd42">Cocina</option>
          </select>
        </div>
      </div>

      <div className="px-4 pb-24 flex flex-col gap-3">
        {loading && (
          <LoadingState rows={8} />
        )}

        {!loading && error && (
          <div className="p-5 rounded-2xl bg-surface-container-lowest border border-error/30">
            <p className="text-sm font-semibold text-error">{error}</p>
            <button
              type="button"
              onClick={() => setFilters((current) => ({ ...current }))}
              className="mt-3 text-sm font-bold text-primary"
            >
              Reintentar
            </button>
          </div>
        )}

        {!loading && !error && users?.data.length === 0 && (
          <div className="py-12 flex flex-col items-center text-center">
            <Users className="w-12 h-12 text-surface-variant mb-3" />
            <p className="font-bold text-on-surface">No hay usuarios</p>
            <p className="text-sm text-on-surface-variant mt-1">
              No encontramos usuarios para estos filtros.
            </p>
          </div>
        )}

        {!loading &&
          !error &&
          users?.data.map((user) => (
            <div
              key={user.id}
              className="bg-surface-container-lowest rounded-2xl p-3 border border-surface-variant/20 shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                  <UserRound className="w-5 h-5 text-primary" />
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-on-surface truncate">{user.name}</p>
                  <p className="text-xs text-on-surface-variant truncate">{user.email}</p>
                  <div className="flex items-center gap-1 mt-1">
                    {user.role.systemRole === 'ADMIN' ? (
                      <ShieldCheck className="w-3 h-3" />
                    ) : user.role.name.toLowerCase().includes('cocin') ? (
                      <ChefHat className="w-3 h-3" />
                    ) : (
                      <CreditCard className="w-3 h-3" />
                    )}
                    <span className="text-[10px] font-semibold text-on-surface-variant">
                      {user.role.name}
                    </span>
                  </div>
                </div>

                <span
                  className={`text-[10px] font-bold px-2 py-1 rounded-lg ${
                    user.isActive ? 'bg-tertiary/10 text-tertiary' : 'bg-error/10 text-error'
                  }`}
                >
                  {user.isActive ? 'Activo' : 'Inactivo'}
                </span>
              </div>

              {user.role.systemRole !== 'ADMIN' && (
                <div className="flex justify-end gap-2 mt-3 pt-3 border-t border-surface-variant/20">
                  <button
                    type="button"
                    onClick={() => {
                      setSuccessMessage(null);
                      setEditingUser(user);
                      setShowForm(false);
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-primary bg-primary/5"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Editar
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSuccessMessage(null);
                      setStatusError(null);
                      setConfirmingUser(user);
                      setEditingUser(null);
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-on-surface-variant bg-surface-container-low"
                  >
                    <Power className="w-3.5 h-3.5" />
                    {user.isActive ? 'Desactivar' : 'Activar'}
                  </button>
                </div>
              )}

              {editingUser?.id === user.id && (
                <div className="mt-4 pt-4 border-t border-surface-variant/20">
                  <h3 className="text-sm font-bold text-on-surface mb-3">Editar usuario</h3>

                  <EditUserForm
                    user={user}
                    onSubmit={handleUpdateUser}
                    onCancel={() => setEditingUser(null)}
                  />
                </div>
              )}

              {confirmingUser?.id === user.id && (
                <div className="mt-3 p-3 rounded-xl bg-surface-container-low border border-surface-variant/30">
                  <p className="text-sm font-semibold text-on-surface">
                    {user.isActive ? '¿Desactivar este usuario?' : '¿Activar este usuario?'}
                  </p>

                  <p className="text-xs text-on-surface-variant mt-1">
                    {user.isActive
                      ? 'El usuario perderá el acceso al sistema.'
                      : 'El usuario podrá volver a ingresar al sistema.'}
                  </p>

                  {statusError && (
                    <p role="alert" className="text-xs font-medium text-error mt-2">
                      {statusError}
                    </p>
                  )}

                  <div className="flex justify-end gap-2 mt-3">
                    <button
                      type="button"
                      disabled={updatingStatus}
                      onClick={() => {
                        setConfirmingUser(null);
                        setStatusError(null);
                      }}
                      className="px-3 py-2 rounded-lg text-xs font-semibold text-on-surface-variant"
                    >
                      Cancelar
                    </button>

                    <button
                      type="button"
                      disabled={updatingStatus}
                      onClick={() => void handleChangeStatus()}
                      className="px-3 py-2 rounded-lg text-xs font-bold bg-primary text-on-primary disabled:opacity-50"
                    >
                      {updatingStatus
                        ? 'Procesando...'
                        : user.isActive
                          ? 'Sí, desactivar'
                          : 'Sí, activar'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}

        {!loading && !error && users && users.pagination.totalPages > 1 && (
          <div className="flex items-center justify-between gap-3 pt-3">
            <button
              type="button"
              disabled={filters.page <= 1}
              onClick={() =>
                setFilters((current) => ({
                  ...current,
                  page: current.page - 1,
                }))
              }
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-surface-container-lowest border border-surface-variant/30 disabled:opacity-40"
            >
              Anterior
            </button>

            <span className="text-xs font-medium text-on-surface-variant">
              Página {users.pagination.page} de {users.pagination.totalPages}
            </span>

            <button
              type="button"
              disabled={filters.page >= users.pagination.totalPages}
              onClick={() =>
                setFilters((current) => ({
                  ...current,
                  page: current.page + 1,
                }))
              }
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-surface-container-lowest border border-surface-variant/30 disabled:opacity-40"
            >
              Siguiente
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
