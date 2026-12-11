import { useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { CATALOG_MESSAGES, CATALOG_VIEW_MESSAGES } from '../catalog.constants';
import { getErrorMessage } from '../catalog.forms';
import type { Category } from '../catalog.types';

type ReorderCategoriesDialogProps = {
  categories: Category[];
  onSave: (orderedIds: number[]) => Promise<void>;
  onClose: () => void;
};

const M = CATALOG_VIEW_MESSAGES.reorderDialog;
const F = CATALOG_VIEW_MESSAGES.form;

/** Sets the order of the categories in the menu with up and down arrows. */
export function ReorderCategoriesDialog({
  categories,
  onSave,
  onClose,
}: Readonly<ReorderCategoriesDialogProps>) {
  const [ordered, setOrdered] = useState<Category[]>(() => [...categories]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasChanges = ordered.some((category, index) => category.id !== categories[index]?.id);

  const move = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= ordered.length) return;

    setOrdered((current) => {
      const next = [...current];
      const [item] = next.splice(index, 1);
      next.splice(targetIndex, 0, item);
      return next;
    });
  };

  const handleSave = async () => {
    setSubmitting(true);
    setError(null);

    try {
      await onSave(ordered.map((category) => category.id));
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, CATALOG_MESSAGES.categorySaveFailed));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog title={M.title} size="md" onClose={onClose}>
      <div className="space-y-4">
        <p className="text-xs text-on-surface-variant">{M.hint}</p>

        <ul className="space-y-2">
          {ordered.map((category, index) => (
            <li
              key={category.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-surface-variant/25 bg-surface-container-lowest px-3 py-2"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-variant/25 text-xs font-bold tabular-nums text-on-surface-variant">
                  {index + 1}
                </span>
                <span className="truncate text-sm font-semibold text-on-surface">
                  {category.name}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  disabled={submitting || index === 0}
                  onClick={() => move(index, -1)}
                  aria-label={M.moveUp(category.name)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-surface-variant/30 text-on-surface-variant transition-colors hover:bg-surface-variant/20 hover:text-on-surface active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={submitting || index === ordered.length - 1}
                  onClick={() => move(index, 1)}
                  aria-label={M.moveDown(category.name)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-surface-variant/30 text-on-surface-variant transition-colors hover:bg-surface-variant/20 hover:text-on-surface active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>

        {error && <InlineAlert message={error} />}

        <div className="flex justify-end gap-2.5 border-t border-surface-variant/20 pt-4">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            {F.cancel}
          </Button>
          <Button
            onClick={() => void handleSave()}
            disabled={!hasChanges}
            isLoading={submitting}
            loadingText={F.saving}
          >
            {M.save}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
