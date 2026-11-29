import { useMemo, useState } from 'react';
import { Pencil, Plus, Power, Sparkles, Trash2 } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { FilterPills } from '../../components/ui/FilterPills';
import { PageHeader } from '../../components/ui/PageHeader';
import { SearchInput } from '../../components/ui/SearchInput';
import { EmptyState } from '../../components/ui/states/EmptyState';
import { ErrorState } from '../../components/ui/states/ErrorState';
import { LoadingState } from '../../components/ui/states/LoadingState';
import { toApiError } from '../../hooks/useRequest';
import { toast } from '../../lib/toast.store';
import { can, useAuthStore } from '../auth/auth.store';
import { formatCatalogPrice } from '../catalog/catalog.utils';
import { combosApi } from './combos.api';
import { useCombos } from './combos.hooks';
import type { ComboItem } from './combos.types';
import { ComboFormDialog } from './components/ComboFormDialog';

type ComboStatusFilter = 'ACTIVE' | 'PAUSED' | 'ALL';

const STATUS_OPTIONS = [
  { value: 'ACTIVE' as const, label: 'Activos' },
  { value: 'PAUSED' as const, label: 'Pausados' },
  { value: 'ALL' as const, label: 'Todos' },
];

const EMPTY_FILTER_MESSAGES: Record<ComboStatusFilter, string> = {
  ACTIVE: 'No hay combos activos en este momento.',
  PAUSED: 'No hay combos pausados.',
  ALL: 'No hay combos registrados.',
};

export function CombosView() {
  const auth = useAuthStore();
  const canManage = can(auth, 'combos:manage');

  const { combos, isLoading, error, refetch } = useCombos(false);
  const [statusFilter, setStatusFilter] = useState<ComboStatusFilter>('ACTIVE');
  const [searchQuery, setSearchQuery] = useState('');
  const [dialogCombo, setDialogCombo] = useState<ComboItem | null | undefined>(undefined);
  const [comboToDelete, setComboToDelete] = useState<ComboItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const hasSearchFilter = normalizedQuery.length > 0;

  const filteredCombos = useMemo(() => {
    return combos.filter((item) => {
      if (statusFilter === 'ACTIVE' && !item.isActive) return false;
      if (statusFilter === 'PAUSED' && item.isActive) return false;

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
      toast.success(combo.isActive ? 'Combo pausado' : 'Combo activado');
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
      toast.success('Combo eliminado');
      setComboToDelete(null);
      refetch();
    } catch (err: unknown) {
      setDeleteError(toApiError(err, 'No se pudo eliminar el combo.').message);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6">
      <PageHeader
        title="Combos"
        description="Administra los descuentos rápidos disponibles en Mostrador y Registro en bloque."
        actions={
          canManage && (
            <Button icon={Plus} onClick={() => setDialogCombo(null)} className="w-full sm:w-auto">
              Nuevo combo
            </Button>
          )
        }
      />

      {isLoading && combos.length === 0 && <LoadingState rows={4} />}

      {!isLoading && error && <ErrorState message={error} onRetry={refetch} />}

      {!isLoading && !error && combos.length === 0 && (
        <EmptyState
          icon={Sparkles}
          title="Aún no hay combos registrados"
          description="Crea tu primer combo para aplicarlo con un toque desde Caja."
        />
      )}

      {!isLoading && !error && combos.length > 0 && (
        <>
          {/* Search and status filters */}
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="w-full sm:max-w-xs">
              <SearchInput
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Buscar combo..."
                ariaLabel="Buscar combo por nombre o descripción"
              />
            </div>

            <FilterPills
              options={STATUS_OPTIONS}
              value={statusFilter}
              onChange={setStatusFilter}
              ariaLabel="Filtrar combos por estado"
            />
          </div>

          {filteredCombos.length === 0 ? (
            <EmptyState
              title={
                hasSearchFilter
                  ? 'No se encontraron combos con los filtros aplicados.'
                  : EMPTY_FILTER_MESSAGES[statusFilter]
              }
              action={
                hasSearchFilter && (
                  <Button size="sm" variant="secondary" onClick={() => setSearchQuery('')}>
                    Limpiar filtros
                  </Button>
                )
              }
            />
          ) : (
            <div className="space-y-3">
              {filteredCombos.map((combo) => {
                const isBusy = busyId === combo.id;
                return (
                  <article
                    key={combo.id}
                    className={`rounded-2xl border p-4 shadow-sm transition-opacity ${
                      combo.isActive
                        ? 'border-surface-variant/30 bg-surface-container-lowest'
                        : 'border-surface-variant/20 bg-surface-container-low/60 opacity-75'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="truncate text-base font-bold text-on-surface">
                            {combo.name}
                          </h2>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                              combo.isActive
                                ? 'bg-tertiary/15 text-tertiary'
                                : 'bg-surface-variant/30 text-on-surface-variant'
                            }`}
                          >
                            {combo.isActive ? 'Activo' : 'Pausado'}
                          </span>
                        </div>
                        {combo.description && (
                          <p className="mt-1 text-sm text-on-surface-variant">
                            {combo.description}
                          </p>
                        )}
                      </div>

                      <p className="shrink-0 text-lg font-black tabular-nums text-primary">
                        -${formatCatalogPrice(combo.discountAmount)}
                      </p>
                    </div>

                    {canManage && (
                      <div className="mt-3 flex items-center justify-end gap-1.5 border-t border-surface-variant/20 pt-3">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleToggleActive(combo)}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-on-surface disabled:opacity-50"
                        >
                          <Power className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{combo.isActive ? 'Pausar' : 'Activar'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setDialogCombo(combo)}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-on-surface disabled:opacity-50"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setDeleteError(null);
                            setComboToDelete(combo);
                          }}
                          aria-label={`Eliminar ${combo.name}`}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-error transition-colors hover:bg-error/10 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {dialogCombo !== undefined && (
        <ComboFormDialog
          combo={dialogCombo}
          onClose={() => setDialogCombo(undefined)}
          onSaved={() => {
            toast.success(dialogCombo ? 'Combo actualizado' : 'Combo creado');
            refetch();
          }}
        />
      )}

      {comboToDelete && (
        <ConfirmDialog
          title="Eliminar combo"
          description={
            <>
              ¿Seguro que deseas eliminar{' '}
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
