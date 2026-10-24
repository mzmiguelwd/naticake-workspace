# Naticake — Plan de Backend (v1.0)

Plataforma de POS, KDS y bot de WhatsApp con IA para una repostería artesanal.
Este documento define la arquitectura, las decisiones técnicas y el orden de construcción del backend. Parte del `schema.prisma` v1.0.

---

## 1. Decisiones técnicas

| Tema         | Decisión                                         | Motivo                                                                                      |
| ------------ | ------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| Arquitectura | Monolito modular                                 | Un solo proceso, módulos aislados por dominio. Simple de operar y fácil de extraer después. |
| Lenguaje     | TypeScript                                       | Tipos de punta a punta con Prisma; crítico para la máquina de estados.                      |
| Framework    | Node.js + Express                                | Stack ya definido.                                                                          |
| ORM / BD     | Prisma + PostgreSQL (Supabase)                   | Stack ya definido.                                                                          |
| Validación   | Zod                                              | HTTP, webhooks y argumentos de tool calls del LLM.                                          |
| WhatsApp     | **Meta Cloud API**                               | Baileys es no oficial y puede provocar el baneo del número del negocio.                     |
| Colas / jobs | pg-boss                                          | Usa el mismo Postgres; evita montar Redis. Migrable a BullMQ si el volumen crece.           |
| Tiempo real  | Server-Sent Events (SSE)                         | El flujo del KDS es unidireccional (servidor → pantalla).                                   |
| Auth         | JWT corto + refresh en cookie `httpOnly`, argon2 | Estándar y simple.                                                                          |
| Logs         | pino                                             | Estructurados, con ID por request y por mensaje.                                            |
| Pruebas      | Vitest + Supertest                               | Prioridad: máquina de estados, filtro `isTest`, permisos.                                   |
| Despliegue   | Proceso persistente (Railway / Render / Fly.io)  | Workers y SSE no encajan bien en serverless puro.                                           |

---

## 2. Principios

- **Capas estrictas:** `routes → controllers → services → data access`.
  - Las reglas de negocio viven solo en los services.
  - Los controllers no tocan Prisma.
  - Los services no conocen Express.
- **Toda entrada se valida** con Zod, incluidos los argumentos que genera el LLM.
- **El backend es la autoridad.** Ocultar una pantalla en el frontend no protege nada; cada ruta valida permisos.
- **Efectos secundarios después del commit** (SSE, notificaciones), nunca dentro de la transacción.

---

## 3. Estructura de carpetas

```
backend/
├─ prisma/
│  ├─ schema.prisma
│  ├─ migrations/
│  └─ seed.ts                 # permisos + cargos iniciales
├─ src/
│  ├─ config/                 # env validado con Zod, constantes
│  ├─ core/
│  │  ├─ db/                  # prisma client + extensión isTest
│  │  ├─ context/             # AsyncLocalStorage (usuario, sandbox)
│  │  ├─ auth/                # JWT, hashing, middlewares
│  │  ├─ permissions/         # catálogo + requirePermission
│  │  ├─ errors/              # AppError + handler global
│  │  ├─ queue/               # pg-boss, definición de jobs
│  │  └─ realtime/            # hub SSE para el KDS
│  ├─ modules/
│  │  ├─ auth/
│  │  ├─ users/
│  │  ├─ roles/
│  │  ├─ catalog/             # products, categories
│  │  ├─ customers/
│  │  ├─ orders/              # service + OrderStateMachine
│  │  ├─ payments/
│  │  ├─ kds/
│  │  ├─ reports/
│  │  └─ bot/                 # webhook, orchestrator, tools, cliente WhatsApp
│  ├─ app.ts
│  └─ server.ts
└─ tests/
```

Cada módulo sigue la misma forma: `*.routes.ts`, `*.controller.ts`, `*.service.ts`, `*.schemas.ts` (Zod).

---

## 4. Aislamiento de datos de prueba (`isTest`)

Es la primera pieza de infraestructura a construir.

1. El middleware de autenticación abre un contexto con `AsyncLocalStorage` que guarda el usuario y si está en modo sandbox.
2. Una **Prisma Client Extension** lee ese contexto e inyecta el filtro `isTest` en toda consulta sobre `Order` y `Customer`:
   - `false` para todos los usuarios.
   - `true` solo para un usuario DEV con `sandbox:access` en modo sandbox.
3. Los jobs y el webhook del bot (sin usuario) resuelven el valor al crear el `Customer`: si el teléfono está en `TestPhone`, `isTest = true`.
4. `Order.isTest` debe coincidir con `Customer.isTest` (trigger o validación en el service).
5. Los pedidos de prueba no aparecen en el KDS real ni en reportes; los eventos SSE pasan por el mismo filtro.
6. Un job elimina registros `isTest` con más de N días.

**Test obligatorio:** ninguna ruta de KDS, reportes u órdenes devuelve datos de prueba a un usuario normal.

---

## 5. Autenticación y permisos (RBAC)

- **Login:** email + contraseña (argon2). Access token de 15 min; refresh token en cookie `httpOnly`.
- **Permisos fuera del JWT:** se cargan por request desde una caché en memoria con TTL corto. Un cambio de cargo surte efecto sin esperar a que expire el token.
- **Middleware:** `requirePermission('recurso:accion')` en cada ruta.
- **ADMIN** (`SystemRole.ADMIN`): bypass total.
- **DEV** (`SystemRole.DEV`): limitado a registros `isTest`.
- **Datos sensibles dentro de una misma vista:** se resuelven con permisos específicos. Si falta `orders:view_financials`, la API del KDS omite totales y pagos.
- **Reglas de integridad:** no se puede desactivar ni cambiar de cargo al último ADMIN activo.
- **Seguridad HTTP:** `helmet`, CORS restringido al dominio de la PWA, rate limit en login y webhook.
- **Seed:** los permisos se sincronizan desde el código en cada despliegue (idempotente).

### Catálogo de permisos

| Permiso                  | Descripción                           |
| ------------------------ | ------------------------------------- |
| `orders:view`            | Ver pedidos / cola del KDS            |
| `orders:create`          | Crear pedidos manuales (POS)          |
| `orders:cancel`          | Cancelar pedidos                      |
| `orders:advance_kitchen` | Mover `PAID → IN_PREPARATION → READY` |
| `orders:view_financials` | Ver totales y pagos                   |
| `payments:confirm`       | Confirmar o rechazar pagos            |
| `products:manage`        | CRUD de catálogo                      |
| `customers:view`         | Ver clientes e historial              |
| `chats:view`             | Ver conversaciones del bot            |
| `chats:handoff`          | Tomar el control de una conversación  |
| `reports:view`           | Ver reportes y métricas               |
| `users:manage`           | Gestionar usuarios                    |
| `roles:manage`           | Gestionar cargos (fase 2)             |
| `sandbox:access`         | Operar en modo sandbox                |

### Cargos iniciales (seed)

| Cargo          | Permisos                                                                                                                                       |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Admin (system) | Todos (bypass)                                                                                                                                 |
| Dev (system)   | `sandbox:access` + lectura/operación solo sobre `isTest`                                                                                       |
| Cajero         | `orders:view`, `orders:create`, `orders:cancel`, `orders:view_financials`, `payments:confirm`, `customers:view`, `chats:view`, `chats:handoff` |
| Cocina         | `orders:view`, `orders:advance_kitchen`                                                                                                        |

> La pantalla de gestión de cargos queda para la **fase 2** del producto. El schema ya la soporta.

---

## 6. Máquina de estados de pedidos

Vive en un único `OrderStateMachine` (`modules/orders`). Nada más puede cambiar `Order.status`.

```
PENDING_PAYMENT → PAID → IN_PREPARATION → READY → DELIVERED
      └────────────┴────────────┴────────────┴──→ CANCELLED  (antes de DELIVERED)
```

### Tabla de transiciones

| Desde                           | Hacia            | Permiso requerido                          | Guarda                      |
| ------------------------------- | ---------------- | ------------------------------------------ | --------------------------- |
| `PENDING_PAYMENT`               | `PAID`           | `payments:confirm`                         | Pagos `CONFIRMED` ≥ `total` |
| `PAID`                          | `IN_PREPARATION` | `orders:advance_kitchen`                   | —                           |
| `IN_PREPARATION`                | `READY`          | `orders:advance_kitchen`                   | —                           |
| `READY`                         | `DELIVERED`      | `orders:create` o equivalente de mostrador | —                           |
| cualquiera previo a `DELIVERED` | `CANCELLED`      | `orders:cancel`                            | Motivo obligatorio          |

### Contrato de `transition(orderId, to, actor)`

1. Valida la transición contra la tabla y el permiso del actor.
2. Evalúa las guardas.
3. Ejecuta en **una transacción**: actualiza el estado, la marca de tiempo (`paidAt`, `preparationStartedAt`, `readyAt`, ...) y escribe en `OrderStatusHistory`.
4. **Concurrencia optimista:** `updateMany` con `where: { id, status: from }`. Si dos usuarios actúan a la vez, solo uno gana; el otro recibe un error claro.
5. **Después del commit:** emite evento SSE al KDS y, en `READY`, encola el job de notificación por WhatsApp.

---

## 7. Bot de WhatsApp

### Proveedor

Meta Cloud API. Restricción clave: solo se puede responder libremente dentro de **24 h** desde el último mensaje del cliente. El aviso de "pedido listo" probablemente caiga fuera de esa ventana, por lo que se necesita una **plantilla de mensaje aprobada** por Meta.

### Flujo del webhook

1. Validar la firma `X-Hub-Signature-256`.
2. Responder `200` de inmediato.
3. Guardar el mensaje (`waMessageId` único evita duplicados) y encolar el procesamiento.
4. Un worker procesa los mensajes de cada conversación **en orden**, agrupando ráfagas de mensajes seguidos.

### Orquestador del LLM

El LLM no inventa datos: llama funciones del backend.

| Tool               | Función                             |
| ------------------ | ----------------------------------- |
| `get_menu`         | Devuelve el catálogo activo         |
| `update_cart`      | Agrega/quita productos del borrador |
| `set_delivery`     | Define modalidad, dirección y fecha |
| `create_order`     | Crea la orden en `PENDING_PAYMENT`  |
| `get_order_status` | Consulta el estado de un pedido     |
| `request_human`    | Pasa la sesión a `HANDOFF`          |

### Reglas que protegen al negocio

- **El LLM nunca calcula precios ni totales**; los calcula el backend desde la base de datos.
- Argumentos de cada tool validados con Zod. Un producto inexistente devuelve error, y el bot informa que no está disponible.
- `ChatSession.context` guarda el carrito y el paso actual. Al LLM se le envían los últimos N mensajes más ese contexto, no el historial completo.
- Con `HANDOFF` activo, el bot no responde.
- Si el LLM falla o hay timeout: mensaje de respaldo al cliente y aviso al staff.
- Las sesiones inactivas se cierran con un job (`expiresAt`).
- El menú es cerrado: el bot rechaza personalizaciones o adiciones.

---

## 8. Flujo de pagos

1. El bot crea la orden en `PENDING_PAYMENT` y entrega los datos de pago.
2. El cliente envía el comprobante (imagen). El backend lo descarga de Meta, lo guarda en Supabase Storage y crea un `Payment` en `PENDING`.
3. El cajero lo verifica en el POS y confirma o rechaza (`payments:confirm`).
4. Si los pagos `CONFIRMED` cubren el total, la orden pasa a `PAID` y entra al KDS.
5. Si se rechaza, se notifica al cliente para que reenvíe el comprobante.

A futuro, una pasarela (p. ej. Wompi) puede ejecutar el paso 3 vía webhook sin cambiar el modelo, porque `Payment` es independiente de `Order`.

---

## 9. Tiempo real (KDS)

- Endpoint `GET /kds/stream` con SSE.
- Eventos: `order.paid` (nuevo en cola), `order.updated`, `order.removed`.
- Refetch periódico de respaldo en el cliente por si la conexión se cae en la cocina.
- Los eventos pasan por el filtro `isTest`.

---

## 10. Jobs (pg-boss)

| Job                           | Descripción                                           |
| ----------------------------- | ----------------------------------------------------- |
| `bot.process-message`         | Procesa mensajes entrantes, en orden por conversación |
| `bot.notify-ready`            | Envía la plantilla de WhatsApp de "pedido listo"      |
| `bot.close-stale-sessions`    | Cierra sesiones inactivas                             |
| `maintenance.purge-test-data` | Elimina registros `isTest` antiguos                   |

---

## 11. Rutas principales

| Módulo    | Rutas clave                                                                  | Permiso            |
| --------- | ---------------------------------------------------------------------------- | ------------------ |
| Auth      | `POST /auth/login`, `/refresh`, `/logout`                                    | público            |
| Orders    | `GET/POST /orders`, `POST /orders/:id/transition`, `POST /orders/:id/cancel` | `orders:*`         |
| KDS       | `GET /kds/queue`, `GET /kds/stream`                                          | `orders:view`      |
| Payments  | `POST /orders/:id/payments/:pid/confirm` · `/reject`                         | `payments:confirm` |
| Catalog   | CRUD de productos y categorías                                               | `products:manage`  |
| Customers | `GET /customers`, historial                                                  | `customers:view`   |
| Chats     | `GET /chats`, `POST /chats/:id/handoff`                                      | `chats:*`          |
| Reports   | ventas, retención, tiempos de preparación                                    | `reports:view`     |
| Users     | CRUD de usuarios                                                             | `users:manage`     |
| Roles     | CRUD de cargos (fase 2)                                                      | `roles:manage`     |
| Bot       | `GET/POST /webhooks/whatsapp`                                                | firma de Meta      |

---

## 12. Transversales

- **Errores:** clase `AppError` (código + status) y handler global. Nunca se exponen errores internos al cliente.
- **Logs:** `pino` con ID de request y de mensaje de WhatsApp.
- **Configuración:** variables de entorno validadas con Zod al arrancar; si falta una, el proceso no inicia.
- **Ambientes:** local, staging (proyecto Supabase separado) y producción. Staging es el lugar por defecto para probar; el sandbox `isTest` en producción solo para validaciones finales que requieran el entorno real.
- **Pruebas:** Postgres de pruebas separado. Cobertura prioritaria: transiciones válidas e inválidas, concurrencia, filtro `isTest`, permisos por rol.

---

## 13. Plan de construcción

### Fase 0 — Fundamentos

- [ ] Proyecto TypeScript, ESLint, Prettier, scripts
- [ ] Configuración y validación de entorno
- [ ] Migración inicial de Prisma + SQL manual (CHECKs e índice parcial del KDS)
- [ ] Seed de permisos y cargos iniciales (Admin, Dev, Cajero, Cocina)
- [ ] Handler de errores y logger

### Fase 1 — Núcleo de seguridad

- [ ] Auth (login, refresh, logout)
- [ ] Contexto con `AsyncLocalStorage`
- [ ] Prisma extension de `isTest`
- [ ] `requirePermission` + caché de permisos
- [ ] Tests de aislamiento y permisos

### Fase 2 — Negocio

- [ ] Catálogo (productos y categorías)
- [ ] Clientes
- [ ] Órdenes + `OrderStateMachine` con historial
- [ ] Pagos (subida de comprobante, confirmar / rechazar)
- [ ] Tests de transiciones y concurrencia

### Fase 3 — Cocina

- [ ] Endpoint de cola del KDS
- [ ] Hub SSE y eventos
- [ ] Respuestas del KDS según permisos (sin financieros para Cocina)

### Fase 4 — Bot

- [ ] Webhook con verificación de firma e idempotencia
- [ ] Cola de mensajes con orden por conversación
- [ ] Orquestador del LLM y tools
- [ ] Manejo de `HANDOFF` y de fallos del LLM
- [ ] Plantilla aprobada y job de aviso "pedido listo"
- [ ] Registro de teléfonos de prueba (`TestPhone`)

### Fase 5 — Reportes y pulido

- [ ] Métricas de ventas, retención y tiempos de preparación
- [ ] Job de limpieza de datos `isTest`
- [ ] Observabilidad y alertas básicas
- [ ] Revisión de seguridad (rate limits, CORS, secretos)

### Fase 2 del producto (posterior)

- [ ] Pantalla de gestión de cargos y permisos
- [ ] Pasarela de pagos automática

---

## 14. Riesgos y puntos a vigilar

| Riesgo                                     | Mitigación                                                                 |
| ------------------------------------------ | -------------------------------------------------------------------------- |
| Baneo del número de WhatsApp               | Usar solo Meta Cloud API; respetar políticas y la ventana de 24 h          |
| El LLM inventa precios o productos         | Tools que consultan la BD; el LLM nunca calcula totales                    |
| Mezcla de datos de prueba y reales         | Extensión de Prisma + tests de aislamiento + coherencia `Order`/`Customer` |
| Doble clic / conflictos en cocina          | Concurrencia optimista en cada transición                                  |
| Webhooks duplicados de Meta                | `waMessageId` único + respuesta `200` inmediata                            |
| Pérdida de conexión SSE en cocina          | Refetch periódico de respaldo                                              |
| Quedarse sin administradores               | Bloquear desactivar o degradar al último ADMIN                             |
| Plantilla de WhatsApp no aprobada a tiempo | Iniciar el trámite con Meta al comenzar la Fase 4 (o antes)                |

---

## 15. Pendientes por definir

- Proveedor de despliegue (Railway, Render o Fly.io).
- Proveedor del LLM (OpenAI o Gemini) y modelo concreto, según costo y latencia.
- Textos y estructura de la plantilla de "pedido listo".
- Política de retención de datos de prueba (N días) y de conversaciones.
- Si los precios llevan IVA y deben desglosarse.

## Backend rules to implement (not enforced by the schema)

- Prisma Client Extension that injects `isTest = false` in every Order/Customer query; only the DEV session with `sandbox:access` uses `isTest = true`.
- `requirePermission('resource:action')` middleware on every route. `SystemRole.ADMIN` bypasses it; `SystemRole.DEV` is limited to `isTest`.
- KDS responses omit totals and payments without `orders:view_financials`.
- Prevent deactivating or changing the position of the last active ADMIN.
- Valid status transitions: PENDING_PAYMENT -> PAID -> IN_PREPARATION -> READY -> DELIVERED; CANCELLED from any status before DELIVERED.
- Cleanup job for `isTest` records older than N days.

## HT-03 — Contratos implementados de errores y logging

- Cada petición recibe un UUID interno, devuelto en `X-Request-Id`, incluido en
  `error.requestId` y en los logs asociados mediante `req.log`. No se reutiliza
  ni registra el identificador enviado por el cliente. Los eventos del proceso
  sin petición usan el logger compartido y no requieren un ID HTTP.
- Los errores HTTP usan `{ error: { code, message, details?, requestId } }`.
  Los códigos de `AppError` usan mayúsculas, números y guiones bajos, empezando
  por letra; los estados admitidos son enteros entre 400 y 599.
- `message` y `details` de errores 4xx son públicos: el llamador debe seleccionar
  exclusivamente información apropiada para el cliente. Los detalles se copian
  como datos JSON planos; valores incompatibles, ciclos o profundidad excesiva
  hacen que se omitan. Las claves sensibles conocidas (contraseñas, tokens,
  cookies, secretos y conexiones) se redactan también en detalles anidados, sin
  alterar nombres de campo ni mensajes de validación. Esto no detecta secretos
  arbitrarios en texto libre. La causa técnica se pasa mediante `options.cause`.
- Los 5xx, incluidos `AppError`, conservan el estado pero exponen únicamente
  `INTERNAL_ERROR` y un mensaje genérico, sin detalles internos. La causa y el
  stack permanecen en los logs, saneados.
- `/health` es una excepción deliberada: conserva exactamente `{ status, version }`
  tanto en 200 como en 503 para las comprobaciones de despliegue. El ID sigue en
  la cabecera y sus errores técnicos se registran con el mismo contexto.
- Pino sanea el registro JSON final antes de escribirlo, incluidos mensajes
  interpolados, excepciones, causas y bindings de loggers hijos. Los teléfonos
  se enmascaran según el contexto: en campos de teléfono se usa su semántica;
  en texto libre se reconocen formatos internacionales con `+` o prefijo `57`
  seguido de diez dígitos, admitiendo separadores. Las secuencias ambiguas sin
  ese contexto, fechas y UUID se preservan. Un identificador técnico que coincida
  con el formato telefónico admitido sigue siendo ambiguo: usar campos mínimos
  y explícitos. Las entradas con claves dinámicas de apariencia telefónica se
  omiten para no exponerlas ni crear colisiones al renombrarlas. Las claves sensibles se redactan a cualquier profundidad
  admitida y los subárboles excesivos se truncan sin volcar contenido original.
- Usar mensajes estáticos y contexto estructurado mínimo. No registrar cuerpos
  completos, conversaciones, credenciales ni conexiones. La redacción por claves
  y el reconocimiento de teléfonos no identifican secretos arbitrarios en prosa.
  No pasar datos sensibles a mensajes ni a claves dinámicas de objetos.
