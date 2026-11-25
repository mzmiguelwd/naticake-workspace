import { Dialog } from '../../../components/ui/Dialog';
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

export function UserFormDialog({
  user,
  isOpen,
  onClose,
  onSubmitCreate,
  onSubmitEdit,
}: Readonly<UserFormDialogProps>) {
  if (!isOpen) return null;

  return (
    <Dialog title={user ? 'Editar usuario' : 'Nuevo usuario'} size="md" onClose={onClose}>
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
