import { useEffect, useState } from 'react';
import { Activity, FlaskConical, Phone } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { FORM_CONTROL_CLASS, FormField } from '../../components/ui/FormField';
import { InlineAlert } from '../../components/ui/InlineAlert';
import { PageHeader } from '../../components/ui/PageHeader';
import { EmptyState } from '../../components/ui/states/EmptyState';
import { ErrorState } from '../../components/ui/states/ErrorState';
import { LoadingState } from '../../components/ui/states/LoadingState';
import { ApiStatus } from './ApiStatus';
import { testPhonesApi, TestPhonesApiError } from './test-phones.api';
import type { TestPhone } from './test-phones.types';

type DevTab = 'phones' | 'health';

function replacePhone(items: TestPhone[], updated: TestPhone): TestPhone[] {
  return items.map((entry) => (entry.phone === updated.phone ? updated : entry));
}

function removePhone(items: TestPhone[], phone: string): TestPhone[] {
  return items.filter((entry) => entry.phone !== phone);
}

interface TestPhoneCardProps {
  item: TestPhone;
  busy: boolean;
  isEditing: boolean;
  isRemoving: boolean;
  editLabel: string;
  onEditLabelChange: (value: string) => void;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onSaveEdit: () => void;
  onStartRemove: () => void;
  onCancelRemove: () => void;
  onConfirmRemove: () => void;
}

function TestPhoneCard({
  item,
  busy,
  isEditing,
  isRemoving,
  editLabel,
  onEditLabelChange,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onStartRemove,
  onCancelRemove,
  onConfirmRemove,
}: Readonly<TestPhoneCardProps>) {
  return (
    <article className="space-y-3 rounded-2xl border border-surface-variant/25 bg-surface-container-lowest p-4 shadow-sm">
      <p className="break-all font-bold text-on-surface">+{item.phone}</p>

      {isEditing ? (
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            onSaveEdit();
          }}
        >
          <FormField id={`edit-label-${item.phone}`} label="Etiqueta">
            {(aria) => (
              <input
                id={`edit-label-${item.phone}`}
                type="text"
                {...aria}
                value={editLabel}
                onChange={(event) => onEditLabelChange(event.target.value)}
                maxLength={100}
                disabled={busy}
                className={FORM_CONTROL_CLASS}
              />
            )}
          </FormField>
          <div className="flex gap-2">
            <Button type="submit" size="sm" isLoading={busy}>
              Guardar
            </Button>
            <Button size="sm" variant="secondary" disabled={busy} onClick={onCancelEdit}>
              Cancelar
            </Button>
          </div>
        </form>
      ) : (
        <>
          <p className="wrap-break-word text-sm text-on-surface-variant">
            {item.label || 'Sin etiqueta'}
          </p>
          <div className="flex gap-2">
            <Button size="sm" variant="soft" disabled={busy} onClick={onStartEdit}>
              Editar etiqueta
            </Button>
            <Button size="sm" variant="dangerGhost" disabled={busy} onClick={onStartRemove}>
              Retirar
            </Button>
          </div>
        </>
      )}

      {isRemoving && (
        <div className="space-y-3 rounded-xl border border-error/20 bg-error/5 p-3.5 text-sm">
          <p className="text-on-surface">
            ¿Retirar este teléfono? Su historial de prueba se conservará. Esto no lo convierte en
            cliente real.
          </p>
          <div className="flex gap-2">
            <Button size="sm" variant="danger" isLoading={busy} onClick={onConfirmRemove}>
              Confirmar retiro
            </Button>
            <Button size="sm" variant="secondary" disabled={busy} onClick={onCancelRemove}>
              Cancelar
            </Button>
          </div>
        </div>
      )}
    </article>
  );
}

export function DevView() {
  const [activeTab, setActiveTab] = useState<DevTab>('phones');
  const [items, setItems] = useState<TestPhone[]>([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [denied, setDenied] = useState(false);

  const [phone, setPhone] = useState('');
  const [label, setLabel] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [removing, setRemoving] = useState<string | null>(null);

  function showError(cause: unknown) {
    if (cause instanceof TestPhonesApiError) {
      setDenied(cause.status === 403);
      setError([cause.message, ...cause.fields.map((field) => field.message)].join('. '));
    } else {
      setError('No fue posible conectar. Intenta de nuevo.');
    }
  }

  async function load() {
    setLoading(true);
    setError('');
    try {
      setItems(await testPhonesApi.list());
      setLoaded(true);
      setDenied(false);
    } catch (cause) {
      showError(cause);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    testPhonesApi
      .list()
      .then((data) => {
        if (active) {
          setItems(data);
          setLoaded(true);
        }
      })
      .catch((cause: unknown) => {
        if (active) showError(cause);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function perform(operation: () => Promise<void>, message: string) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await operation();
      setNotice(message);
    } catch (cause) {
      showError(cause);
    } finally {
      setBusy(false);
    }
  }

  const handleCreate = () => {
    void perform(async () => {
      const item = await testPhonesApi.create(phone, label);
      setItems((previous) => [item, ...previous]);
      setPhone('');
      setLabel('');
    }, 'Teléfono registrado.');
  };

  const handleUpdate = (targetPhone: string) => {
    void perform(async () => {
      const updated = await testPhonesApi.update(targetPhone, editLabel.trim() || null);
      setItems((previous) => replacePhone(previous, updated));
      setEditing(null);
    }, 'Etiqueta actualizada.');
  };

  const handleRemove = (targetPhone: string) => {
    void perform(async () => {
      await testPhonesApi.remove(targetPhone);
      setItems((previous) => removePhone(previous, targetPhone));
      setRemoving(null);
    }, 'Teléfono retirado. El historial se conserva.');
  };

  const renderPhonesContent = () => {
    if (loading) return <LoadingState rows={3} />;

    if (!loaded && error) {
      if (denied) return <InlineAlert message={error} />;
      return <ErrorState message={error} onRetry={() => void load()} />;
    }

    if (denied) return null;

    return (
      <>
        <form
          className="space-y-4 rounded-2xl border border-surface-variant/25 bg-surface-container-lowest p-5 shadow-sm"
          onSubmit={(event) => {
            event.preventDefault();
            handleCreate();
          }}
        >
          <div>
            <h2 className="text-base font-bold text-on-surface">Registrar teléfono de prueba</h2>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              Retirarlos conserva sus clientes, pedidos y conversaciones de prueba.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              id="dev-test-phone"
              label="Teléfono internacional *"
              hint="Incluye indicativo (8 a 15 dígitos)."
            >
              {(aria) => (
                <input
                  id="dev-test-phone"
                  type="tel"
                  {...aria}
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="+57 300 123 4567"
                  required
                  maxLength={100}
                  disabled={busy}
                  className={FORM_CONTROL_CLASS}
                />
              )}
            </FormField>

            <FormField id="dev-test-label" label="Etiqueta (opcional)">
              {(aria) => (
                <input
                  id="dev-test-label"
                  type="text"
                  {...aria}
                  value={label}
                  onChange={(event) => setLabel(event.target.value)}
                  placeholder="Ej. QA WhatsApp"
                  maxLength={100}
                  disabled={busy}
                  className={FORM_CONTROL_CLASS}
                />
              )}
            </FormField>
          </div>

          <div className="flex justify-end">
            <Button type="submit" isLoading={busy} loadingText="Procesando…">
              Registrar
            </Button>
          </div>
        </form>

        <div aria-busy={busy} className="space-y-3">
          <h2 className="text-base font-bold text-on-surface">Teléfonos registrados</h2>

          {items.length === 0 ? (
            <EmptyState
              icon={Phone}
              title="Aún no hay teléfonos de prueba"
              description="Registra un número arriba para habilitar pedidos de prueba."
            />
          ) : (
            items.map((item) => (
              <TestPhoneCard
                key={item.phone}
                item={item}
                busy={busy}
                isEditing={editing === item.phone}
                isRemoving={removing === item.phone}
                editLabel={editLabel}
                onEditLabelChange={setEditLabel}
                onStartEdit={() => {
                  setEditing(item.phone);
                  setEditLabel(item.label ?? '');
                  setRemoving(null);
                }}
                onCancelEdit={() => setEditing(null)}
                onSaveEdit={() => handleUpdate(item.phone)}
                onStartRemove={() => {
                  setRemoving(item.phone);
                  setEditing(null);
                }}
                onCancelRemove={() => setRemoving(null)}
                onConfirmRemove={() => handleRemove(item.phone)}
              />
            ))
          )}
        </div>
      </>
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col px-4 py-6 pb-24">
      <PageHeader
        title="Panel de desarrollo"
        description="Gestiona teléfonos autorizados para pruebas y verifica el estado del backend."
      />

      <nav
        role="tablist"
        aria-label="Herramientas de desarrollo"
        className="mb-6 flex gap-6 border-b border-surface-variant/25"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'phones'}
          onClick={() => setActiveTab('phones')}
          className={`relative flex items-center gap-2 px-1 pb-3 text-sm font-bold transition-colors ${
            activeTab === 'phones'
              ? 'text-primary'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <FlaskConical className="h-4 w-4" aria-hidden="true" />
          Teléfonos de prueba
          {activeTab === 'phones' && (
            <span className="absolute bottom-0 left-0 h-0.5 w-full rounded-t-full bg-primary" />
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'health'}
          onClick={() => setActiveTab('health')}
          className={`relative flex items-center gap-2 px-1 pb-3 text-sm font-bold transition-colors ${
            activeTab === 'health'
              ? 'text-primary'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <Activity className="h-4 w-4" aria-hidden="true" />
          Estado de la API
          {activeTab === 'health' && (
            <span className="absolute bottom-0 left-0 h-0.5 w-full rounded-t-full bg-primary" />
          )}
        </button>
      </nav>

      {activeTab === 'health' ? (
        <ApiStatus />
      ) : (
        <div className="space-y-6">
          {error && loaded && <InlineAlert message={error} />}

          {notice && (
            <output className="block rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
              {notice}
            </output>
          )}

          {renderPhonesContent()}
        </div>
      )}
    </div>
  );
}
