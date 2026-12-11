import { Dialog } from '../../../components/ui/Dialog';
import { USERS_VIEW_MESSAGES } from '../users.constants';
import type { CreateUserInput, UpdateUserInput, User } from '../users.types';
import { EditUserForm } from './EditUserForm';
import { UserForm } from './UserForm';

interface UserFormDialogProps {
  /** `null` creates a new user; a `User` edits it. */
  user: User | null;
  isOpen: boolean;
  onClose: () => void;
  onSubmitCreate: (input: CreateUserInput) => Promise<void>;
  onSubmitEdit: (userId: string, input: UpdateUserInput) => Promise<void>;
}

/** Nuevo usuario or Editar usuario, depending on whether a user is given. */
export function UserFormDialog({
  user,
  isOpen,
  onClose,
  onSubmitCreate,
  onSubmitEdit,
}: Readonly<UserFormDialogProps>) {
  if (!isOpen) return null;

  return (
    <Dialog
      title={user ? USERS_VIEW_MESSAGES.form.editTitle : USERS_VIEW_MESSAGES.form.createTitle}
      size="md"
      onClose={onClose}
    >
      {user ? (
        <EditUserForm
          user={user}
          onSubmit={(input) => onSubmitEdit(user.id, input)}
          onCancel={onClose}
        />
      ) : (
        <UserForm onSubmit={onSubmitCreate} onCancel={onClose} />
      )}
    </Dialog>
  );
}
