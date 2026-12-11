import { useMemo, useState } from 'react';
import { Plus, Users } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { PageHeader } from '../../components/ui/PageHeader';
import { Pagination } from '../../components/ui/Pagination';
import { EmptyState } from '../../components/ui/states/EmptyState';
import { ErrorState } from '../../components/ui/states/ErrorState';
import { ListSkeleton } from '../../components/ui/states/ListSkeleton';
import { toApiError } from '../../hooks/useRequest';
import { toast } from '../../lib/toast.store';
import { useAuthStore } from '../auth/auth.store';
import { UserCard } from './components/UserCard';
import { UserFormDialog } from './components/UserFormDialog';
import { UsersFilters } from './components/UsersFilters';
import { usersApi } from './users.api';
import { DeleteUserDialog } from './components/DeleteUserDialog';
import { USERS_MESSAGES, USERS_VIEW_MESSAGES } from './users.constants';
import { useUsersList } from './users.hooks';
import type { CreateUserInput, UpdateUserInput, User } from './users.types';
import { canChangeUserStatus, canEditUser, filterUsersOnPage } from './users.utils';

const M = USERS_VIEW_MESSAGES;

/** The team's accounts: create, edit, activate or deactivate and delete (when there is no activity). */
export function UsersView() {
  const currentUser = useAuthStore((state) => state.user);
  const { users, filters, isLoading, error, reload, setStatus, setRole, setPage, goToFirstPage } =
    useUsersList();

  const [userToToggle, setUserToToggle] = useState<User | null>(null);
  const [isToggling, setIsToggling] = useState(false);
  const [toggleError, setToggleError] = useState<string | null>(null);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [formDialog, setFormDialog] = useState<{ isOpen: boolean; user: User | null }>({
    isOpen: false,
    user: null,
  });

  function openCreate() {
    setFormDialog({ isOpen: true, user: null });
  }

  function openEdit(user: User) {
    setFormDialog({ isOpen: true, user });
  }

  function completeAction(message: string) {
    setFormDialog({ isOpen: false, user: null });
    setUserToToggle(null);
    setUserToDelete(null);
    toast.success(message);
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
  const isSearching = searchQuery.trim().length > 0;
  const hasActiveFilters =
    isSearching || filters.status !== undefined || filters.roleId !== undefined;
  const visibleUsers = useMemo(
    () => filterUsersOnPage(users?.data ?? [], searchQuery),
    [users, searchQuery],
  );
  const countLabel = isSearching ? M.pageResults(visibleUsers.length) : M.count(total);

  const question = userToToggle?.isActive ? M.toggle.deactivateQuestion : M.toggle.activateQuestion;

  function handleClearFilters() {
    setSearchQuery('');
    setStatus(undefined);
    setRole(undefined);
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 pb-24">
      <PageHeader
        title={M.title}
        description={M.description}
        actions={
          <Button icon={Plus} onClick={openCreate} className="w-full sm:w-auto">
            {M.create}
          </Button>
        }
      />

      <UsersFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        filters={filters}
        onStatusChange={setStatus}
        onRoleChange={setRole}
      />

      {hasResults && (
        <p className="mb-3 text-xs font-semibold tabular-nums text-on-surface-variant">
          {countLabel}
        </p>
      )}

      <div className="flex flex-col gap-3">
        {isLoading && <ListSkeleton variant="row" rows={6} label={M.loading} />}

        {!isLoading && error && <ErrorState message={error} onRetry={reload} />}

        {hasResults && visibleUsers.length === 0 && (
          <EmptyState
            icon={Users}
            title={hasActiveFilters ? M.noMatchesTitle : M.emptyTitle}
            description={hasActiveFilters ? M.noMatchesDescription : M.emptyDescription}
            action={
              hasActiveFilters && (
                <Button size="sm" variant="secondary" onClick={handleClearFilters}>
                  {M.clearFilters}
                </Button>
              )
            }
          />
        )}

        {hasResults &&
          visibleUsers.map((user) => (
            <UserCard
              key={user.id}
              user={user}
              isCurrentUser={user.id === currentUser?.id}
              canEdit={canEditUser(user)}
              canToggleStatus={canChangeUserStatus(user, currentUser?.id)}
              onEdit={() => openEdit(user)}
              onToggleStatus={() => {
                setToggleError(null);
                setUserToToggle(user);
              }}
              canDelete={canChangeUserStatus(user, currentUser?.id)}
              onDelete={() => {
                setUserToDelete(user);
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
          title={userToToggle.isActive ? M.toggle.deactivateTitle : M.toggle.activateTitle}
          description={
            <>
              {question.before}{' '}
              <strong className="font-bold text-on-surface">{userToToggle.name}</strong>
              {question.after}
            </>
          }
          confirmLabel={userToToggle.isActive ? M.toggle.deactivate : M.toggle.activate}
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

      {userToDelete && (
        <DeleteUserDialog
          user={userToDelete}
          onClose={() => setUserToDelete(null)}
          onSuccess={completeAction}
        />
      )}
    </div>
  );
}
