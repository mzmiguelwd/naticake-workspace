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
import { useCombos } from './combos.hooks';
import type { ComboItem } from './combos.types';
import { ComboCard } from './components/ComboCard';
import { ComboFormDialog } from './components/ComboFormDialog';

type ComboStatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

const STATUS_OPTIONS = [
  { value: 'ALL' as const, label: 'Todos' },
  { value: 'ACTIVE' as const, label: 'Activos' },
  { value: 'INACTIVE' as const, label: 'Inactivos' },
];

const EMPTY_FILTER_MESSAGES: Record<ComboStatusFilter, string> = {
  ALL: 'No hay combos registrados.',
  ACTIVE: 'No hay combos activos en este momento.',
  INACTIVE: 'No hay combos inactivos.',
};

export function CombosView() {
  const auth = useAuthStore();
  const canManage = can(auth, 'combos:manage');

  const { combos, isLoading, error, refetch } = useCombos(false);
  const [statusFilter, setStatusFilter] = useState<ComboStatusFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [dialogCombo, setDialogCombo] = useState<ComboItem | null | undefined>(undefined);
  const [comboToDelete, setComboToDelete] = useState<ComboItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const hasSearchFilter = normalizedQuery.length > 0;
  const hasActiveFilters = hasSearchFilter || statusFilter !== 'ALL';

  const filteredCombos = useMemo(() => {
    return combos.filter((item) => {
      if (statusFilter === 'ACTIVE' && !item.isActive) return false;
      if (statusFilter === 'INACTIVE' && item.isActive) return false;

      if (normalizedQuery) {
        const haystack = [item.name, item.description ?? ''].join(' ').toLowerCase();
        if (!haystack.includes(normalizedQuery)) return false;
      }

      return true;
    });
  }, [combos, statusFilter, normalizedQuery]);

  const handleToggleActive = async (combo: ComboItem) => {
    setBusyId(combo.id);
    try {
      await combosApi.update(combo.id, { isActive: !combo.isActive });
      toast.success(
        combo.isActive ? 'Combo desactivado correctamente.' : 'Combo activado correctamente.',
      );
      refetch();
    } catch (err: unknown) {
      toast.error(toApiError(err, 'No se pudo actualizar el combo.').message);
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
      toast.success('Combo eliminado correctamente.');
      setComboToDelete(null);
      refetch();
    } catch (err: unknown) {
      setDeleteError(toApiError(err, 'No se pudo eliminar el combo.').message);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setStatusFilter('ALL');
  };

  let countLabel = `${combos.length} combo${combos.length === 1 ? '' : 's'}`;
  if (hasActiveFilters) {
    countLabel = `${filteredCombos.length} resultado${filteredCombos.length === 1 ? '' : 's'}`;
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 pb-24">
      <PageHeader
        title="Combos"
        description="Administra los descuentos rápidos disponibles en mostrador y registro en bloque."
        actions={
          canManage && (
            <Button icon={Plus} onClick={() => setDialogCombo(null)} className="w-full sm:w-auto">
              Nuevo combo
            </Button>
          )
        }
      />

      {isLoading && combos.length === 0 && (
        <ListSkeleton variant="card" rows={3} label="Cargando combos" />
      )}

      {!isLoading && error && <ErrorState message={error} onRetry={refetch} />}

      {!isLoading && !error && combos.length === 0 && (
        <EmptyState
          icon={Sparkles}
          title="Aún no hay combos registrados"
          description={
            canManage
              ? 'Crea tu primer combo para aplicarlo con un toque desde caja.'
              : 'Aún no hay combos disponibles.'
          }
        />
      )}

      {!isLoading && !error && combos.length > 0 && (
        <>
          <div className="mb-4 space-y-3">
            <SearchInput
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Buscar por nombre o descripción…"
              ariaLabel="Buscar combos"
            />

            <FilterPills
              options={STATUS_OPTIONS}
              value={statusFilter}
              onChange={setStatusFilter}
              ariaLabel="Filtrar combos por estado"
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
                  ? 'No se encontraron combos con los filtros aplicados.'
                  : EMPTY_FILTER_MESSAGES[statusFilter]
              }
              description={
                hasActiveFilters
                  ? 'Prueba ajustando la búsqueda o cambiando el filtro de estado.'
                  : undefined
              }
              action={
                hasActiveFilters && (
                  <Button size="sm" variant="secondary" onClick={handleClearFilters}>
                    Limpiar filtros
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
            toast.success(
              dialogCombo ? 'Combo actualizado correctamente.' : 'Combo creado correctamente.',
            );
            refetch();
          }}
        />
      )}

      {comboToDelete && (
        <ConfirmDialog
          title="Eliminar combo"
          description={
            <>
              ¿Eliminar permanentemente{' '}
              <strong className="font-bold text-on-surface">{comboToDelete.name}</strong>? Los
              pedidos anteriores conservarán su descuento histórico.
            </>
          }
          confirmLabel="Eliminar"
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
