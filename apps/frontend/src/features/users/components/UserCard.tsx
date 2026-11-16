import { ChefHat, CreditCard, Pencil, Power, ShieldCheck, UserRound } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { roleLabel } from '../users.constants';
import type { User } from '../users.types';

interface UserCardProps {
  user: User;
  canManage: boolean;
  onEdit: () => void;
  onToggleStatus: () => void;
  /** Inline panel (edit form or status confirmation) shown under the card. */
  children?: ReactNode;
}

const ROLE_ICONS: Record<string, LucideIcon> = {
  Admin: ShieldCheck,
  Kitchen: ChefHat,
  Cashier: CreditCard,
};

export function UserCard({
  user,
  canManage,
  onEdit,
  onToggleStatus,
  children,
}: Readonly<UserCardProps>) {
  const RoleIcon = ROLE_ICONS[user.role.name] ?? UserRound;

  return (
    <div className="bg-surface-container-lowest rounded-2xl p-3 border border-surface-variant/20 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
          <UserRound className="w-5 h-5 text-primary" />
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-on-surface truncate">{user.name}</p>
          <p className="text-xs text-on-surface-variant truncate">{user.email}</p>
          <div className="flex items-center gap-1 mt-1">
            <RoleIcon className="w-3 h-3" />
            <span className="text-[10px] font-semibold text-on-surface-variant">
              {roleLabel(user.role.name)}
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

      {canManage && (
        <div className="flex justify-end gap-2 mt-3 pt-3 border-t border-surface-variant/20">
          <button
            type="button"
            onClick={onEdit}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-primary bg-primary/5"
          >
            <Pencil className="w-3.5 h-3.5" />
            Editar
          </button>
          <button
            type="button"
            onClick={onToggleStatus}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-on-surface-variant bg-surface-container-low"
          >
            <Power className="w-3.5 h-3.5" />
            {user.isActive ? 'Desactivar' : 'Activar'}
          </button>
        </div>
      )}

      {children}
    </div>
  );
}
