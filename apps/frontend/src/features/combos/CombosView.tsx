import { useMemo, useState } from 'react';
import { Plus, Sparkles } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { FilterPills } from '../../components/ui/FilterPills';
import { PageHeader } from '../../components/ui/PageHeader';
import { SearchInput } from '../../components/ui/SearchInput';
import { EmptyState } from '../../components/ui/states/EmptyState';
import { ErrorState } from '../../components/ui/states/ErrorState';
import { ListSkeleton } from '../../components/ui/states/ListSkeleton';
import { toApiError } from '../../hooks/useRequest';
import { toast } from '../../lib/toast.store';
import { can, useAuthStore } from '../auth/auth.store';
import { combosApi } from './combos.api';
import {
  COMBO_STATUS_FILTERS,
  COMBOS_MESSAGES,
  COMBOS_PERMISSION_MANAGE,
  type ComboStatusFilter,
} from './combos.constants';
import { useCombos } from './combos.hooks';
import type { ComboItem } from './combos.types';
import { filterCombos } from './combos.utils';
import { ComboCard } from './components/ComboCard';
import { ComboFormDialog } from './components/ComboFormDialog';

const M = COMBOS_MESSAGES;

/** Quick discounts for the counter and bulk records: search, filter, create, edit, delete. */
export function CombosView() {
  const auth = useAuthStore();
  const canManage = can(auth, COMBOS_PERMISSION_MANAGE);

  const { combos, isLoading, error, refetch } = useCombos(false);
  const [statusFilter, setStatusFilter] = useState<ComboStatusFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [dialogCombo, setDialogCombo] = useState<ComboItem | null | undefined>(undefined);
  const [comboToDelete, setComboToDelete] = useState<ComboItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const hasSearchFilter = searchQuery.trim().length > 0;
  const hasActiveFilters = hasSearchFilter || statusFilter !== 'ALL';
  const filteredCombos = useMemo(
    () => filterCombos(combos, statusFilter, searchQuery),
    [combos, statusFilter, searchQuery],
  );

  const handleToggleActive = async (combo: ComboItem) => {
    setBusyId(combo.id);
    try {
      await combosApi.update(combo.id, { isActive: !combo.isActive });
      toast.success(combo.isActive ? M.toasts.deactivated : M.toasts.activated);
      refetch();
    } catch (err: unknown) {
      toast.error(toApiError(err, M.toasts.toggleFailed).message);
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!comboToDelete) return;
    setDeleteError(null);
    setIsDeleting(true);
    try {
      await combosApi.remove(comboToDelete.id);
      toast.success(M.toasts.deleted);
      setComboToDelete(null);
      refetch();
    } catch (err: unknown) {
      setDeleteError(toApiError(err, M.toasts.deleteFailed).message);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
  };

  const countLabel = M.count(
    hasActiveFilters ? filteredCombos.length : combos.length,
    hasActiveFilters,
  );

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 pb-24">
      <PageHeader
        title={M.title}
        description={M.description}
        actions={
          canManage && (
            <Button icon={Plus} onClick={() => setDialogCombo(null)} className="w-full sm:w-auto">
              {M.create}
            </Button>
          )
        }
      />

      {isLoading && combos.length === 0 && (
        <ListSkeleton variant="card" rows={3} label={M.loading} />
      )}

      {!isLoading && error && <ErrorState message={error} onRetry={refetch} />}

      {!isLoading && !error && combos.length === 0 && (
        <EmptyState
          icon={Sparkles}
          title={M.emptyTitle}
          description={canManage ? M.emptyManage : M.emptyView}
        />
      )}

      {!isLoading && !error && combos.length > 0 && (
        <>
          <div className="mb-4 space-y-3">
            <SearchInput
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder={M.searchPlaceholder}
              ariaLabel={M.searchLabel}
            />

            <FilterPills
              options={COMBO_STATUS_FILTERS}
              value={statusFilter}
              onChange={setStatusFilter}
              ariaLabel={M.statusLabel}
            />
          </div>

          <p className="mb-3 text-xs font-semibold tabular-nums text-on-surface-variant">
            {countLabel}
          </p>

          {filteredCombos.length === 0 ? (
            <EmptyState
              icon={Sparkles}
              title={
                hasSearchFilter
                  ? M.noMatchesTitle
                  : (COMBO_STATUS_FILTERS.find((item) => item.value === statusFilter)?.empty ?? '')
              }
              description={hasActiveFilters ? M.noMatchesDescription : undefined}
              action={
                hasActiveFilters && (
                  <Button size="sm" variant="secondary" onClick={handleClearFilters}>
                    {M.clearFilters}
                  </Button>
                )
              }
            />
          ) : (
            <div className="space-y-3">
              {filteredCombos.map((combo) => (
                <ComboCard
                  key={combo.id}
                  combo={combo}
                  canManage={canManage}
                  isBusy={busyId === combo.id}
                  onEdit={setDialogCombo}
                  onToggleActive={(target) => void handleToggleActive(target)}
                  onDelete={(target) => {
                    setDeleteError(null);
                    setComboToDelete(target);
                  }}
                />
              ))}
            </div>
          )}
        </>
      )}

      {dialogCombo !== undefined && (
        <ComboFormDialog
          combo={dialogCombo}
          onClose={() => setDialogCombo(undefined)}
          onSaved={() => {
            toast.success(dialogCombo ? M.toasts.updated : M.toasts.created);
            refetch();
          }}
        />
      )}

      {comboToDelete && (
        <ConfirmDialog
          title={M.delete.title}
          description={
            <>
              {M.delete.question.before}{' '}
              <strong className="font-bold text-on-surface">{comboToDelete.name}</strong>
              {M.delete.question.after}
            </>
          }
          confirmLabel={M.delete.confirm}
          variant="danger"
          isConfirming={isDeleting}
          error={deleteError}
          onConfirm={() => void handleConfirmDelete()}
          onClose={() => {
            if (!isDeleting) {
              setComboToDelete(null);
              setDeleteError(null);
            }
          }}
        />
      )}
    </div>
  );
}
