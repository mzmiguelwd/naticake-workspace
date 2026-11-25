import { useState } from 'react';
import { Plus, Users } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { PageHeader } from '../../components/ui/PageHeader';
import { Pagination } from '../../components/ui/Pagination';
import { EmptyState } from '../../components/ui/states/EmptyState';
import { ErrorState } from '../../components/ui/states/ErrorState';
import { LoadingState } from '../../components/ui/states/LoadingState';
import { toApiError } from '../../hooks/useRequest';
import { UserCard } from './components/UserCard';
import { UserFormDialog } from './components/UserFormDialog';
import { UsersFilters } from './components/UsersFilters';
import { usersApi } from './users.api';
import { USERS_MESSAGES } from './users.constants';
import { useUsersList } from './users.hooks';
import type { CreateUserInput, UpdateUserInput, User } from './users.types';

/** Admins are protected from the UI: they cannot be edited or deactivated from here. */
const canManageUser = (user: User): boolean => user.role.systemRole !== 'ADMIN';

export function UsersView() {
  const { users, filters, isLoading, error, reload, setStatus, setRole, setPage, goToFirstPage } =
    useUsersList();

  const [userToToggle, setUserToToggle] = useState<User | null>(null);
  const [isToggling, setIsToggling] = useState(false);
  const [toggleError, setToggleError] = useState<string | null>(null);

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
    setUserToToggle(null);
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

  async function handleConfirmToggle() {
    if (!userToToggle) return;
    setToggleError(null);
    setIsToggling(true);

    try {
      await usersApi.updateStatus(userToToggle.id, { isActive: !userToToggle.isActive });
      completeAction(userToToggle.isActive ? USERS_MESSAGES.deactivated : USERS_MESSAGES.activated);
    } catch (err) {
      setToggleError(toApiError(err, USERS_MESSAGES.statusChangeFailed).message);
    } finally {
      setIsToggling(false);
    }
  }

  const hasResults = !isLoading && !error && users !== null;
  const total = users?.pagination.total ?? 0;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 pb-24">
      <PageHeader
        title="Gestión de personal"
        description={`${total} usuario${total === 1 ? '' : 's'} registrado${total === 1 ? '' : 's'}.`}
        actions={
          <Button icon={Plus} onClick={openCreate} className="w-full sm:w-auto">
            Nuevo
          </Button>
        }
      />

      {successMessage && (
        <output className="mb-4 block rounded-xl bg-tertiary/10 px-4 py-3 text-sm font-semibold text-tertiary">
          {successMessage}
        </output>
      )}

      <UsersFilters filters={filters} onStatusChange={setStatus} onRoleChange={setRole} />

      <div className="flex flex-col gap-3">
        {isLoading && <LoadingState rows={6} />}

        {!isLoading && error && <ErrorState message={error} onRetry={reload} />}

        {hasResults && users.data.length === 0 && (
          <EmptyState
            icon={Users}
            title="No hay usuarios"
            description="No encontramos usuarios para estos filtros."
          />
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
                setToggleError(null);
                setUserToToggle(user);
              }}
            />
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

      {userToToggle && (
        <ConfirmDialog
          title={userToToggle.isActive ? 'Desactivar usuario' : 'Activar usuario'}
          description={
            userToToggle.isActive
              ? `¿Desactivar a ${userToToggle.name}? Perderá el acceso al sistema.`
              : `¿Activar a ${userToToggle.name}? Podrá volver a ingresar al sistema.`
          }
          confirmLabel={userToToggle.isActive ? 'Desactivar' : 'Activar'}
          variant={userToToggle.isActive ? 'danger' : 'primary'}
          isConfirming={isToggling}
          error={toggleError}
          onConfirm={() => void handleConfirmToggle()}
          onClose={() => {
            if (!isToggling) {
              setUserToToggle(null);
              setToggleError(null);
            }
          }}
        />
      )}
    </div>
  );
}
