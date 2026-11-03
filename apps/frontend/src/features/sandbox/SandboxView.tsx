import { useEffect, useState } from 'react';
import { FlaskConical } from 'lucide-react';
import { testPhonesApi, TestPhonesApiError } from './test-phones.api';
import type { TestPhone } from './test-phones.types';

export function SandboxView() {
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
    } else setError('No fue posible conectar. Intenta de nuevo.');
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
  const inputClass =
    'w-full rounded-xl border border-outline bg-surface-container-lowest px-3 py-2 text-on-surface';
  const buttonClass = 'rounded-xl bg-primary px-4 py-2 text-on-primary disabled:opacity-50';

  return (
    <section className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8">
      <header>
        <FlaskConical className="mb-2 h-8 w-8 text-primary" aria-hidden="true" />
        <h1 className="text-2xl font-bold text-on-surface">Sandbox de desarrollo</h1>
        <p className="mt-2 text-on-surface-variant">
          Gestiona los teléfonos autorizados para pruebas. Retirarlos conserva sus clientes, pedidos
          y conversaciones de prueba.
        </p>
      </header>
      {error && (
        <div role="alert" className="rounded-xl border border-primary p-3 text-primary">
          {error}
        </div>
      )}
      {notice && (
        <p role="status" className="text-tertiary">
          {notice}
        </p>
      )}
      {loading ? (
        <p role="status">Cargando teléfonos…</p>
      ) : denied || !loaded ? null : (
        <>
          <form
            className="space-y-4 rounded-2xl bg-surface-container-low p-5"
            onSubmit={(event) => {
              event.preventDefault();
              void perform(async () => {
                const item = await testPhonesApi.create(phone, label);
                setItems((previous) => [item, ...previous]);
                setPhone('');
                setLabel('');
              }, 'Teléfono registrado.');
            }}
          >
            <h2 className="text-lg font-bold">Registrar teléfono de prueba</h2>
            <label className="block">
              Teléfono internacional
              <input
                className={inputClass}
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="+57 300 123 4567"
                required
                maxLength={100}
                disabled={busy}
                aria-describedby="phone-help"
              />
            </label>
            <p id="phone-help" className="text-sm text-on-surface-variant">
              Incluye el indicativo del país. Entre 8 y 15 dígitos; se permiten espacios y un +
              inicial.
            </p>
            <label className="block">
              Etiqueta (opcional)
              <input
                className={inputClass}
                value={label}
                onChange={(event) => setLabel(event.target.value)}
                maxLength={100}
                disabled={busy}
              />
            </label>
            <button className={buttonClass} disabled={busy}>
              {busy ? 'Procesando…' : 'Registrar'}
            </button>
          </form>
          <div aria-busy={busy} className="space-y-3">
            <h2 className="text-lg font-bold">Teléfonos registrados</h2>
            {items.length === 0 && <p>Aún no hay teléfonos de prueba.</p>}
            {items.map((item) => (
              <article
                key={item.phone}
                className="space-y-3 rounded-2xl border border-outline/30 bg-surface-container-lowest p-4"
              >
                <p className="break-all font-bold">+{item.phone}</p>
                {editing === item.phone ? (
                  <form
                    className="space-y-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void perform(async () => {
                        const updated = await testPhonesApi.update(
                          item.phone,
                          editLabel.trim() || null,
                        );
                        setItems((previous) =>
                          previous.map((entry) => (entry.phone === item.phone ? updated : entry)),
                        );
                        setEditing(null);
                      }, 'Etiqueta actualizada.');
                    }}
                  >
                    <label>
                      Etiqueta
                      <input
                        className={inputClass}
                        value={editLabel}
                        onChange={(event) => setEditLabel(event.target.value)}
                        maxLength={100}
                        disabled={busy}
                        autoFocus
                      />
                    </label>
                    <div className="flex gap-3">
                      <button className={buttonClass} disabled={busy}>
                        Guardar
                      </button>
                      <button type="button" disabled={busy} onClick={() => setEditing(null)}>
                        Cancelar
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <p className="break-words text-on-surface-variant">
                      {item.label || 'Sin etiqueta'}
                    </p>
                    <div className="flex gap-4">
                      <button
                        disabled={busy}
                        className="text-primary"
                        onClick={() => {
                          setEditing(item.phone);
                          setEditLabel(item.label ?? '');
                          setRemoving(null);
                        }}
                      >
                        Editar etiqueta
                      </button>
                      <button
                        disabled={busy}
                        className="text-primary"
                        onClick={() => {
                          setRemoving(item.phone);
                          setEditing(null);
                        }}
                      >
                        Retirar
                      </button>
                    </div>
                  </>
                )}
                {removing === item.phone && (
                  <div className="space-y-2 rounded-xl bg-surface-container-low p-3">
                    <p>
                      ¿Retirar este teléfono? Su historial de prueba se conservará. Esto no lo
                      convierte en cliente real.
                    </p>
                    <div className="flex gap-3">
                      <button
                        className={buttonClass}
                        disabled={busy}
                        onClick={() =>
                          void perform(async () => {
                            await testPhonesApi.remove(item.phone);
                            setItems((previous) =>
                              previous.filter((entry) => entry.phone !== item.phone),
                            );
                            setRemoving(null);
                          }, 'Teléfono retirado. El historial se conserva.')
                        }
                      >
                        Confirmar retiro
                      </button>
                      <button disabled={busy} onClick={() => setRemoving(null)}>
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        </>
      )}
      {!loading && error && (
        <button className={buttonClass} disabled={busy} onClick={() => void load()}>
          Volver a cargar
        </button>
      )}
    </section>
  );
}
