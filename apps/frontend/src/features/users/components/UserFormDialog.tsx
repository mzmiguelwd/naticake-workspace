import { useEffect, useRef } from 'react';
import { UserForm } from './UserForm';
import { EditUserForm } from './EditUserForm';
import type { CreateUserInput, UpdateUserInput, User } from '../users.types';
import { X } from 'lucide-react';

interface UserFormDialogProps {
  user: User | null; // null = Create, object = Edit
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
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (isOpen && !dialog?.open) {
      dialog?.showModal();
    } else if (!isOpen && dialog?.open) {
      dialog?.close();
    }
  }, [isOpen]);

  const title = user ? 'Editar Usuario' : 'Nuevo Usuario';

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-auto w-full max-w-md overflow-y-auto rounded-2xl bg-surface p-0 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm open:flex open:flex-col"
    >
      {/* Modal Header */}
      <div className="flex items-center justify-between border-b border-surface-variant/20 px-6 py-4">
        <h2 className="text-lg font-bold text-on-surface">{title}</h2>
        <button
          onClick={onClose}
          className="rounded-full p-2 text-on-surface-variant hover:bg-surface-variant/20 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Modal Content */}
      <div className="px-6 py-5">
        {user ? (
          <EditUserForm
            user={user}
            onSubmit={(input) => onSubmitEdit(user.id, input)}
            onCancel={onClose}
          />
        ) : (
          <UserForm onSubmit={onSubmitCreate} onCancel={onClose} />
        )}
      </div>
    </dialog>
  );
}
