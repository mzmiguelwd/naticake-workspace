import { Pencil, Power, Trash2 } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { formatCatalogPrice } from '../../catalog/catalog.utils';
import type { ComboItem } from '../combos.types';
import { COMBOS_MESSAGES } from '../combos.constants';
import { CURRENCY_SYMBOL } from '../../../utils/currency';

const M = COMBOS_MESSAGES.card;

interface ComboCardProps {
  combo: ComboItem;
  canManage: boolean;
  isBusy: boolean;
  onEdit: (combo: ComboItem) => void;
  onToggleActive: (combo: ComboItem) => void;
  onDelete: (combo: ComboItem) => void;
}

/** A combo: name, status, description, discount and, for managers, edit, activate and delete. */
export function ComboCard({
  combo,
  canManage,
  isBusy,
  onEdit,
  onToggleActive,
  onDelete,
}: Readonly<ComboCardProps>) {
  const cardStyle = combo.isActive
    ? 'border-surface-variant/25 bg-surface-container-lowest shadow-sm'
    : 'border-dashed border-surface-variant/40 bg-surface-container-low/60';

  return (
    <article className={`rounded-2xl border p-4 transition-colors duration-200 ${cardStyle}`}>
      <div
        className={`flex items-start justify-between gap-3 transition-opacity duration-200 ${
          combo.isActive ? '' : 'opacity-75'
        }`}
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-base font-bold text-on-surface">{combo.name}</h2>
            <span
              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                combo.isActive
                  ? 'border border-tertiary/20 bg-tertiary/10 text-tertiary'
                  : 'border border-error/20 bg-error/10 text-error'
              }`}
            >
              {combo.isActive ? M.active : M.inactive}
            </span>
          </div>
          {combo.description && (
            <p className="mt-1 text-sm text-on-surface-variant">{combo.description}</p>
          )}
        </div>

        <p className="shrink-0 text-lg font-black tabular-nums text-primary">
          -{CURRENCY_SYMBOL}
          {formatCatalogPrice(combo.discountAmount)}
        </p>
      </div>

      {canManage && (
        <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-surface-variant/20 pt-3">
          <Button
            size="sm"
            variant="secondary"
            icon={Pencil}
            disabled={isBusy}
            onClick={() => onEdit(combo)}
          >
            {M.edit}
          </Button>
          <Button
            size="sm"
            variant={combo.isActive ? 'dangerGhost' : 'soft'}
            icon={Power}
            disabled={isBusy}
            onClick={() => onToggleActive(combo)}
          >
            {combo.isActive ? M.deactivate : M.activate}
          </Button>
          <Button
            size="sm"
            variant="dangerGhost"
            icon={Trash2}
            disabled={isBusy}
            onClick={() => onDelete(combo)}
          >
            {M.remove}
          </Button>
        </div>
      )}
    </article>
  );
}
