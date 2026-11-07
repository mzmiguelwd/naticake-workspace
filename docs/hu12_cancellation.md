# HU-12 — Cancelar un pedido

## Contrato HTTP

Ambas rutas requieren `authenticate` y `orders:cancel` (ADMIN mantiene bypass).

- `GET /orders/cancellation-context?orderNumber=1042`: número entero positivo hasta 2147483647. No admite parámetros adicionales. Devuelve `id`, `orderNumber`,
  `status`, `requiresRefundConfirmation`; no incluye teléfono, importes ni pagos.
- `POST /orders/:id/cancel`: UUID y cuerpo estricto `{ reason, refundConfirmed? }`.
  El motivo se recorta antes de validar 5–200 caracteres; la confirmación es booleano
  estricto. Devuelve `id`, `orderNumber`, `status: CANCELLED`, `cancelledAt` ISO UTC.

El backend no lleva prefijo `/api`; el navegador utiliza el proxy existente.
No se implementan listados, creación ni detalle general de HU-11.

## Reglas y errores

Se cancela desde PENDING_PAYMENT, PAID, IN_PREPARATION o READY. DELIVERED y CANCELLED
producen `422 INVALID_TRANSITION`. Cualquier pago CONFIRMED, incluso parcial, exige
`refundConfirmed: true`; en su ausencia se responde `422 REFUND_REQUIRED`.
Todos los CONFIRMED pasan a REFUNDED. PENDING, REJECTED y REFUNDED permanecen intactos.
No se eliminan relaciones ni se alteran importes, referencias o timestamps anteriores.

La confirmación declara que el operador ya devolvió externamente todos los pagos
confirmados. No ejecuta ni verifica transferencias. Una devolución externa no puede
revertirse mediante rollback PostgreSQL; si la cancelación falla, se debe conciliar.
El esquema actual no registra responsable, fecha o referencia de cada reembolso;
el historial registra el responsable y la fecha de la cancelación.

Otros errores: `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND`,
`422 VALIDATION_ERROR` y `409 STATE_CONFLICT`. Se conserva el contrato global con
`requestId`; los fallos inesperados devuelven un 500 genérico.

## Seguridad local e integración HT-10

El servicio exige contexto de usuario autenticado. El ámbito se deriva únicamente de
`systemRole`: DEV opera con `isTest=true`; todos los demás, incluido ADMIN, con false.
Ni X-Sandbox, ni el flag de contexto isSandbox, ni query/body seleccionan el ámbito.
DEV sigue necesitando el permiso, que no se añade al seed.
Las lecturas y actualizaciones de pedido filtran isTest; pagos se filtran por relación.
El historial se inserta únicamente para el pedido autorizado dentro de la transacción.
Un pedido ausente y uno de otro ámbito responden igual.

No se modifica autenticación, AsyncLocalStorage ni se crea extensión Prisma.
El middleware global acepta X-Sandbox para su contexto; ese comportamiento no autoriza
esta operación y requiere coordinación con responsables de autenticación/HT-10.
HT-10 deberá preservar esta política o acordar su sustitución; una extensión que imponga
el contexto actual sin reconciliarlo puede causar incompatibilidades, especialmente DEV.

## Núcleo de transiciones y concurrencia

`executeTransition` centraliza validación, escritura condicional, efectos persistentes
asociados e historial usando un puerto de transacción. Solo la transición CANCELLED
está implementada; HT-11 permanece parcial. Las historias futuras deben ampliar esta
vía y sus guardas/timestamps, sin escribir estado desde servicios alternos.

El repositorio ejecuta lectura de pedido y pagos, actualización condicionada por
id/isTest/estado observado, reembolsos e historial dentro de Serializable. Cancelación
e historial usan la misma fecha del servidor. Cualquier fallo aborta la transacción.
P2034 se convierte en STATE_CONFLICT y no se reintenta. Un pedido ya terminal al leerlo
produce 422; una colisión posterior produce 409 cuando la detecta la condición o Prisma.

HU-15 debe rechazar pagos de pedidos cancelados y coordinar su validación y escrituras
con la transacción del pedido. Serializable no evita escrituras posteriores de otro
flujo que ignore las reglas. No se implementa HU-15.

## Interfaz

Panel adicional en POS, visible con orders:cancel, búsqueda real por número y diálogo
con motivo y confirmación externa. Se reutilizan apiFetch, permisos, AsyncButton y
estilos. No hay cancelación optimista. Un bloqueo síncrono evita envíos duplicados.
Tras fallo se exige nueva búsqueda; ante red/500 el resultado se considera incierto.
apiFetch mantiene su renovación existente tras 401; no se añade reintento por red/500.

El guard de /pos sigue exigiendo orders:create: un cargo solo con orders:cancel no
accede a esta pantalla. HU-11 podrá reutilizar API y diálogo desde su listado/detalle.
No se cambia navegación ni se sustituyen prototipos existentes de POS o cocina.

## Evento y otras historias

El puerto opcional `PublishOrderRemoved` recibe, después del commit,
`{ type: 'order.removed', id, orderNumber, status: 'CANCELLED', isTest }`.
No se configura transporte ficticio: sin adaptador no se publica. Si un adaptador falla,
se registra un error sin contenido sensible y la cancelación sigue siendo exitosa.
No hay garantía durable de entrega; un cierre entre commit y publicación puede perderla.

HT-12 conectará el puerto a SSE y filtrará por ámbito. HU-17 excluirá CANCELLED de su
cola y resincronizará tras reconexión. El KDS actual no se actualiza por esta historia.
No se implementan SSE, /kds/queue ni notificaciones WhatsApp. HU-28 debe excluir pedidos
cancelados según sus reglas de ventas. Ninguna de estas historias se declara terminada.

## Verificación y límites

Tests de dominio/HTTP validan estados, permisos, contexto, validación y errores con
dobles. Tests de repositorio verifican operaciones y opciones de transacción; no prueban
rollback físico o aislamiento PostgreSQL. Tests frontend verifican API y coordinador de
interacciones; no sustituyen pruebas del DOM, accesibilidad y revisión visual móvil.

Antes de ejecutar integración se requiere autorización y verificar un destino desechable.
Pendiente sobre PostgreSQL 17: persistencia conjunta, rollback ante fallo de historial,
conservación de relaciones, diez cancelaciones simultáneas con un solo historial,
serialización frente a cambios de estado/pagos y aislamiento real/prueba.
No usar bases reales/compartidas ni el .env del proyecto para estas pruebas.

La suite PostgreSQL de CI existente valida migraciones y verify_init.sql; no prueba
estas operaciones de negocio. No se requieren migraciones ni dependencias nuevas.

### Resultado de la verificación de implementación

El 7 de noviembre de 2026 se ejecutó `npm run check` con Node 24.18.0 y URLs
ficticias para la generación de Prisma, sin operaciones contra PostgreSQL:
formato, ESLint, TypeScript, 405 pruebas backend, 74 pruebas frontend y builds de
ambos workspaces finalizaron correctamente. `git diff --check` también pasó.
Las pruebas nuevas de HU-12 suman 50 backend y 36 frontend.

No se ejecutaron pruebas físicas PostgreSQL ni una revisión interactiva en navegador.
Las pruebas del diálogo comprueban el HTML renderizado; el coordinador verifica
validación, bloqueo de duplicados y recuperación, sin simular un navegador completo.
