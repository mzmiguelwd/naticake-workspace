import { Plus, Users } from 'lucide-react';
import { useState } from 'react';

import { Pagination } from '../../components/ui/Pagination';
import { LoadingState } from '../../components/ui/states/LoadingState';
import { UserCard } from './components/UserCard';
import { UserFormDialog } from './components/UserFormDialog';
import { UsersFilters } from './components/UsersFilters';
import { UserStatusConfirm } from './components/UserStatusConfirm';
import { usersApi } from './users.api';
import { USERS_MESSAGES } from './users.constants';
import { useUsersList } from './users.hooks';
import type { CreateUserInput, UpdateUserInput, User } from './users.types';

/** Admins are protected from the UI: they cannot be edited or deactivated from here. */
const canManageUser = (user: User): boolean => user.role.systemRole !== 'ADMIN';

export function UsersView() {
  const { users, filters, isLoading, error, reload, setStatus, setRole, setPage, goToFirstPage } =
    useUsersList();

  const [statusPanelUserId, setStatusPanelUserId] = useState<string | null>(null);
  const [formDialog, setFormDialog] = useState<{ isOpen: boolean; user: User | null }>({
    isOpen: false,
    user: null,
  });
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  function openCreate() {
    setSuccessMessage(null);
    setFormDialog({ isOpen: true, user: null });
  }

  function openEdit(user: User) {
    setSuccessMessage(null);
    setFormDialog({ isOpen: true, user });
  }

  function completeAction(message: string) {
    setFormDialog({ isOpen: false, user: null });
    setStatusPanelUserId(null);
    setSuccessMessage(message);
    reload();
  }

  async function createUser(input: CreateUserInput) {
    await usersApi.create(input);
    goToFirstPage();
    completeAction(USERS_MESSAGES.created);
  }

  async function updateUser(userId: string, input: UpdateUserInput) {
    await usersApi.update(userId, input);
    completeAction(USERS_MESSAGES.updated);
  }

  async function toggleStatus(user: User) {
    await usersApi.updateStatus(user.id, { isActive: !user.isActive });
    completeAction(user.isActive ? USERS_MESSAGES.deactivated : USERS_MESSAGES.activated);
  }

  const hasResults = !isLoading && !error && users !== null;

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
          onClick={openCreate}
          className="flex items-center gap-1.5 bg-primary text-on-primary px-4 py-2.5 rounded-xl font-bold text-sm shadow-sm active:scale-95 transition-transform"
        >
          <Plus className="w-4 h-4" />
          Nuevo
        </button>
      </div>

      {successMessage && (
        <div className="mx-4 mb-3 rounded-xl bg-tertiary/10 px-4 py-3 text-sm font-semibold text-tertiary animate-in fade-in slide-in-from-top-2">
          {successMessage}
        </div>
      )}

      <UsersFilters filters={filters} onStatusChange={setStatus} onRoleChange={setRole} />

      <div className="px-4 pb-24 flex flex-col gap-3">
        {isLoading && <LoadingState rows={8} />}

        {!isLoading && error && (
          <div className="p-5 rounded-2xl bg-surface-container-lowest border border-error/30">
            <p className="text-sm font-semibold text-error">{error}</p>
            <button type="button" onClick={reload} className="mt-3 text-sm font-bold text-primary">
              Reintentar
            </button>
          </div>
        )}

        {hasResults && users.data.length === 0 && (
          <div className="py-12 flex flex-col items-center text-center">
            <Users className="w-12 h-12 text-surface-variant mb-3" />
            <p className="font-bold text-on-surface">No hay usuarios</p>
            <p className="text-sm text-on-surface-variant mt-1">
              No encontramos usuarios para estos filtros.
            </p>
          </div>
        )}

        {hasResults &&
          users.data.map((user) => (
            <UserCard
              key={user.id}
              user={user}
              canManage={canManageUser(user)}
              onEdit={() => openEdit(user)}
              onToggleStatus={() => {
                setSuccessMessage(null);
                setStatusPanelUserId(user.id);
              }}
            >
              {statusPanelUserId === user.id && (
                <UserStatusConfirm
                  user={user}
                  onConfirm={() => toggleStatus(user)}
                  onCancel={() => setStatusPanelUserId(null)}
                />
              )}
            </UserCard>
          ))}

        {hasResults && (
          <Pagination
            page={users.pagination.page}
            totalPages={users.pagination.totalPages}
            onChange={setPage}
          />
        )}
      </div>

      <UserFormDialog
        user={formDialog.user}
        isOpen={formDialog.isOpen}
        onClose={() => setFormDialog({ isOpen: false, user: null })}
        onSubmitCreate={createUser}
        onSubmitEdit={updateUser}
      />
    </div>
  );
}
