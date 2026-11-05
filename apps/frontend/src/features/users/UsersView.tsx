import { Plus, Users } from 'lucide-react';
import { useState } from 'react';

import { Pagination } from '../../components/ui/Pagination';
import { LoadingState } from '../../components/ui/states/LoadingState';
import { EditUserForm } from './components/EditUserForm';
import { UserCard } from './components/UserCard';
import { UserForm } from './components/UserForm';
import { UsersFilters } from './components/UsersFilters';
import { UserStatusConfirm } from './components/UserStatusConfirm';
import { usersApi } from './users.api';
import { USERS_MESSAGES } from './users.constants';
import { useUsersList } from './users.hooks';
import type { CreateUserInput, UpdateUserInput, User } from './users.types';

/** Only one inline panel is open at a time, so it is a single state instead of three flags. */
type Panel =
  | { kind: 'none' }
  | { kind: 'create' }
  | { kind: 'edit'; userId: string }
  | { kind: 'status'; userId: string };

const NO_PANEL: Panel = { kind: 'none' };

const isOpenFor = (panel: Panel, kind: 'edit' | 'status', userId: string): boolean =>
  panel.kind === kind && panel.userId === userId;

/** Admins are protected from the UI: they cannot be edited or deactivated from here. */
const canManageUser = (user: User): boolean => user.role.systemRole !== 'ADMIN';

export function UsersView() {
  const { users, filters, isLoading, error, reload, setStatus, setRole, setPage, goToFirstPage } =
    useUsersList();
  const [panel, setPanel] = useState<Panel>(NO_PANEL);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  function openPanel(next: Panel) {
    setSuccessMessage(null);
    setPanel(next);
  }

  function completeAction(message: string) {
    setPanel(NO_PANEL);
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
          onClick={() => openPanel({ kind: 'create' })}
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

      {panel.kind === 'create' && (
        <div className="mx-4 mb-4 rounded-2xl bg-surface-container-lowest border border-surface-variant/30 p-4">
          <h2 className="text-base font-bold text-on-surface mb-4">Nuevo usuario</h2>
          <UserForm onSubmit={createUser} onCancel={() => setPanel(NO_PANEL)} />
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
              onEdit={() => openPanel({ kind: 'edit', userId: user.id })}
              onToggleStatus={() => openPanel({ kind: 'status', userId: user.id })}
            >
              {isOpenFor(panel, 'edit', user.id) && (
                <div className="mt-4 pt-4 border-t border-surface-variant/20">
                  <h3 className="text-sm font-bold text-on-surface mb-3">Editar usuario</h3>
                  <EditUserForm
                    user={user}
                    onSubmit={(input) => updateUser(user.id, input)}
                    onCancel={() => setPanel(NO_PANEL)}
                  />
                </div>
              )}

              {isOpenFor(panel, 'status', user.id) && (
                <UserStatusConfirm
                  user={user}
                  onConfirm={() => toggleStatus(user)}
                  onCancel={() => setPanel(NO_PANEL)}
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
    </div>
  );
}
