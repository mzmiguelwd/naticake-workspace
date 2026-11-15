# Naticake — Product Backlog (v1.0)

| Campo           | Valor                                                                        |
| --------------- | ---------------------------------------------------------------------------- |
| Fecha           | 31 de octubre de 2026                                                        |
| Documentos base | `schema.prisma` · `docs/backend_architecture.md` · `docs/backend_roadmap.md` |
| Alcance         | POS, KDS, API backend y bot de WhatsApp con IA                               |
| Estimación      | Story Points (Fibonacci). Valores preliminares: se refinan en planning poker |

---

## 1. Introducción

### 1.1 Propósito

Este documento define el backlog de producto de Naticake: épicas, historias de usuario (HU) e historias técnicas (HT). Cada historia es suficientemente específica para que, al revisarla, quede claro **qué se debe construir, qué necesita antes y qué desbloquea**.

### 1.2 Convención de redacción (IEEE 830)

Cada historia incluye requisitos redactados según las características de calidad de IEEE 830:

- **Identificador único** y trazable (`RF-HU10-3` = requisito funcional 3 de la historia HU-10; `RNF-` para no funcionales).
- **Formato imperativo:** "El sistema deberá…". Un requisito expresa una sola condición (atómico).
- **Verificable:** incluye valores medibles (límites, tiempos, códigos de respuesta) y se respalda con al menos un escenario Gherkin.
- **No ambiguo y consistente** con las reglas de negocio (RN) del §1.5.

> Nota: IEEE 830-1998 fue reemplazada por ISO/IEC/IEEE 29148:2011, que conserva estas mismas características de calidad.

### 1.3 Actores

| Actor       | Descripción                                                       |
| ----------- | ----------------------------------------------------------------- |
| **Admin**   | Dueño. Acceso total (bypass de permisos).                         |
| **Cajero**  | Staff de mostrador: pedidos, pagos, entregas, chats.              |
| **Cocina**  | Staff de cocina: opera el KDS.                                    |
| **Dev**     | Soporte técnico. Opera solo en modo sandbox sobre datos `isTest`. |
| **Cliente** | Persona que interactúa por WhatsApp.                              |
| **Sistema** | Procesos automáticos (jobs, webhooks, bot).                       |

> En la base de datos los cargos iniciales se llaman `Admin`, `Dev`, `Cashier` y `Kitchen` (identificadores en inglés). Los nombres en español de esta tabla son el lenguaje de negocio.

### 1.4 Definiciones

| Término         | Significado                                                                              |
| --------------- | ---------------------------------------------------------------------------------------- |
| POS             | Punto de venta (vistas del mostrador en la PWA)                                          |
| KDS             | Kitchen Display System: pantalla de cocina                                               |
| E.164           | Formato internacional de teléfono. En Naticake se almacena sin `+` (ej. `573001234567`)  |
| Sandbox         | Modo en el que un Dev opera exclusivamente sobre registros con `isTest = true`           |
| Ventana de 24 h | Periodo tras el último mensaje del cliente en que Meta permite responder con texto libre |
| SP              | Story Points                                                                             |

### 1.5 Reglas de negocio (referenciadas en las historias)

| ID    | Regla                                                                                                                |
| ----- | -------------------------------------------------------------------------------------------------------------------- |
| RN-01 | **Menú cerrado:** solo productos terminados del catálogo; sin adiciones ni personalizaciones.                        |
| RN-02 | **Pago anticipado:** un pedido ingresa al KDS solo con pagos confirmados que cubran el 100% del total.               |
| RN-03 | **Logística obligatoria:** todo pedido define modalidad de entrega (`PICKUP` o `DELIVERY`).                          |
| RN-04 | **Teléfono como identidad:** el teléfono (E.164) es la llave primaria del cliente.                                   |
| RN-05 | **Flujo estricto:** `PENDING_PAYMENT → PAID → IN_PREPARATION → READY → DELIVERED`; `CANCELLED` antes de `DELIVERED`. |
| RN-06 | **Aislamiento de pruebas:** los datos `isTest` nunca se mezclan con los reales.                                      |
| RN-07 | **Mínimo privilegio:** cada cargo accede solo a lo que sus permisos autorizan; el backend es la autoridad.           |

### 1.6 Convenciones transversales

- Zona horaria de negocio: `America/Bogota`. La API usa ISO 8601 en UTC; la UI muestra hora local.
- Moneda: COP. La API maneja decimales con 2 posiciones; la UI muestra `$45.000`.
- Idioma de la UI y del bot: español.
- Prioridad por MoSCoW: **Must**, **Should**, **Could**.

---

## 2. Ajustes respecto a los documentos previos

Al detallar las historias aparecieron decisiones que **modifican o completan** `schema.prisma` v1.0 y el plan de backend v1.0 (hoy dividido en `backend_architecture.md` y `backend_roadmap.md`). Quedan incorporadas en este backlog.

**Estado:** A-1 a A-5 ya están aplicados en el schema y en el seed. A-6 y A-7 siguen pendientes de implementar. Los permisos reales del cargo `Dev` (hoy solo `sandbox:access`) son una decisión abierta en el roadmap.

| #   | Ajuste                                                                                                                                         | Motivo                                                                                                                                                  | Historia donde se implementa |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| A-1 | Nuevo permiso `orders:deliver` (el catálogo pasa de 14 a **15** permisos)                                                                      | El plan decía "`orders:create` o equivalente" para entregar; es ambiguo y debe ser explícito                                                            | HT-05, HU-13                 |
| A-2 | Modelo `RefreshToken` (`id`, `userId`, `tokenHash`, `expiresAt`, `revokedAt`, `createdAt`, `replacedById`)                                     | El logout y la rotación de tokens requieren poder revocar                                                                                               | HU-02                        |
| A-3 | Campo `OrderStatusHistory.reason String?`                                                                                                      | El plan exige motivo obligatorio al cancelar; no había dónde guardarlo                                                                                  | HT-11, HU-12                 |
| A-4 | Campo `Payment.rejectionReason String?`                                                                                                        | Registrar y comunicar el motivo de rechazo                                                                                                              | HU-16                        |
| A-5 | Campo `ChatMessage.sentById String?` (FK a `User`)                                                                                             | Distinguir mensajes enviados por un humano durante un traspaso                                                                                          | HU-27                        |
| A-6 | Los permisos del cargo **Dev** solo son efectivos con sandbox activo. Puede confirmar pagos y mover estados **únicamente de pedidos `isTest`** | Permite probar el flujo completo sin riesgo; refina la tabla de permisos del plan. La restricción la impone el servidor sobre los datos, no el cliente. | HT-05, HU-04                 |
| A-7 | Un usuario sin `orders:view_financials` solo lista pedidos en `PAID`, `IN_PREPARATION` y `READY` y sin montos                                  | Cocina no necesita ver pedidos sin pagar ni dinero                                                                                                      | HU-11                        |

Todas las migraciones son **aditivas** (no destructivas).

**Parámetros de negocio pendientes de definir** (se necesitan antes de las historias indicadas): `DELIVERY_FEE_DEFAULT` y `BUSINESS_HOURS` (HU-22), `PAYMENT_INSTRUCTIONS` (HU-23), plantilla `pedido_listo` aprobada por Meta (HU-26).

---

## 3. Plantilla de historia

Todas las historias siguen esta estructura:

```
### ID — Título
Ficha: épica · tipo · actor · prioridad · SP · alcance (BE/FE)
Requiere: historias que deben estar terminadas antes
Habilita: historias que se desbloquean al terminar esta
Historia: Como… quiero… para…
Requisitos (IEEE 830): RF / RNF numerados
Criterios de aceptación: escenarios Gherkin (Dado / Y / Cuando / Entonces)
Estados de carga: comportamiento del sistema durante carga, vacío, error, etc.
DoR / DoD adicional: solo si la historia necesita algo más que lo global
```

---

## 4. Definition of Ready (DoR) global

Una historia puede entrar a un sprint solo si cumple **todo** lo siguiente:

1. Tiene el formato _Como / Quiero / Para_ y el actor está identificado.
2. Sus requisitos (RF/RNF) son atómicos, medibles y consistentes con las reglas de negocio.
3. Tiene al menos un escenario Gherkin de camino feliz y uno de error.
4. Las historias de la línea **Requiere** están terminadas (cumplen DoD) o existe un stub acordado.
5. Los permisos involucrados están identificados y existen en el catálogo.
6. Los estados de carga aplicables están definidos (§6).
7. Para historias con API: contrato (rutas, cuerpos, códigos de error) acordado. Para historias con UI: boceto o wireframe aprobado.
8. Los datos de prueba necesarios están definidos.
9. Está estimada en **8 SP o menos**. Si supera 8, se divide.
10. No tiene preguntas abiertas pendientes con el Product Owner.
11. Si depende de un tercero (Meta, proveedor de LLM, pasarela), el acceso o aprobación necesarios están listos o en trámite con fecha.

---

## 5. Definition of Done (DoD) global

Una historia está terminada solo si cumple **todo** lo siguiente:

**Código y calidad**

1. Código integrado vía Pull Request con al menos 1 aprobación de revisión.
2. `lint`, `typecheck` y el pipeline de CI en verde.
3. Entradas validadas con Zod; ningún `any` sin justificar.
4. Sin secretos en el código; configuración por variables de entorno validadas.

**Pruebas** 5. Cada escenario Gherkin tiene una prueba automatizada asociada (o verificación manual documentada si es solo de UI). 6. Cobertura de líneas ≥ 80% en los services de la historia. 7. Prueba negativa de permisos (respuesta `403`) en cada ruta protegida. 8. Si toca `Order`, `Customer` o derivados: prueba de aislamiento `isTest` (RN-06).

**Datos y operación** 9. Migraciones documentadas y probadas sobre una BD con datos. 10. Logs sin datos personales en claro (teléfonos enmascarados). 11. Especificación OpenAPI actualizada.

**Experiencia** 12. Estados de carga de la historia implementados y verificados (§6). 13. UI utilizable por teclado, con contraste suficiente y responsive según §6 (RNF-G6).

**Entrega** 14. Desplegada en **producción** (no hay staging) y validada por el Product Owner contra los criterios de aceptación, usando datos `isTest` en modo sandbox. 15. Documentación (`README`, `docs/backend_architecture.md`, `docs/backend_roadmap.md`) actualizada si cambia algo. 16. Sin defectos críticos o altos abiertos asociados.

### Requisitos no funcionales globales (aplican a todas las historias)

| ID     | Requisito                                                                                                                       |
| ------ | ------------------------------------------------------------------------------------------------------------------------------- |
| RNF-G1 | El sistema deberá responder las lecturas en p95 ≤ 500 ms y las escrituras en p95 ≤ 800 ms con 50 usuarios concurrentes.         |
| RNF-G2 | El sistema deberá devolver todo error con el formato definido en HT-03.                                                         |
| RNF-G3 | El sistema deberá exponer fechas en ISO 8601 UTC y mostrarlas en `America/Bogota`.                                              |
| RNF-G4 | El sistema deberá mostrar montos en COP con separador de miles (`$45.000`).                                                     |
| RNF-G5 | El sistema no deberá registrar teléfonos completos en logs; los enmascarará dejando los últimos 4 dígitos.                      |
| RNF-G6 | La UI deberá ser utilizable desde 360 px de ancho (móvil) y el KDS desde 768 px (tablet), con accesibilidad básica WCAG 2.1 AA. |

---

## 6. Catálogo de estados de carga del sistema

Cada historia referencia estos estados por código y puede especificar valores propios.

| Código    | Estado                          | Comportamiento esperado                                                                                                                                                                        |
| --------- | ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **EC-01** | Carga inicial                   | Al abrir una vista que consulta datos, se muestra un _skeleton_ con la forma del contenido en ≤ 100 ms, sin saltos de diseño. Si tarda más de 10 s, pasa a EC-03.                              |
| **EC-02** | Vacío                           | Mensaje descriptivo y, cuando aplica, la acción principal para crear el primer registro.                                                                                                       |
| **EC-03** | Error recuperable               | Mensaje legible (sin detalles técnicos), código de referencia (`requestId`) y botón **Reintentar**. Los datos previos siguen visibles si existían.                                             |
| **EC-04** | Acción en curso                 | El control que dispara la acción se deshabilita con indicador de progreso; se evita el doble envío. Tiempo máximo 15 s antes de pasar a EC-03. En cargas de archivos se muestra el porcentaje. |
| **EC-05** | Sin permiso (403)               | Pantalla "No tienes acceso a esta sección". El ítem no aparece en el menú de navegación.                                                                                                       |
| **EC-06** | Sesión expirada (401)           | Intento silencioso de renovar la sesión; si falla, redirige al login conservando la ruta de destino.                                                                                           |
| **EC-07** | Sin conexión / reconectando     | Banner persistente "Sin conexión. Reintentando…". Reintentos con espera creciente (1 s, 2 s, 4 s… máx. 30 s). Al reconectar, la vista se resincroniza y el banner desaparece.                  |
| **EC-08** | Éxito                           | Confirmación visible (aviso de 3 s) y datos refrescados sin recargar la página.                                                                                                                |
| **EC-09** | Conflicto de concurrencia (409) | Mensaje "Este registro cambió mientras lo editabas", refresco automático del dato y opción de reintentar.                                                                                      |
| **EC-10** | Procesamiento del bot           | Si el LLM no responde en 20 s, el cliente recibe un mensaje de respaldo y el caso queda marcado para atención humana (ver HT-15).                                                              |

---

## 7. Hitos y resumen de épicas

### 7.1 Épicas

| Épica | Nombre                         | Objetivo                                                       | SP      |
| ----- | ------------------------------ | -------------------------------------------------------------- | ------- |
| EP-01 | Fundamentos técnicos           | Base de proyecto, base de datos, errores, logs y CI/CD         | 16      |
| EP-02 | Seguridad y control de acceso  | Login, sesiones, permisos por cargo y gestión de usuarios      | 33      |
| EP-03 | Aislamiento de datos de prueba | Sandbox seguro para que los devs prueben en producción         | 17      |
| EP-04 | Catálogo                       | Menú cerrado administrable                                     | 10      |
| EP-05 | Clientes                       | Identidad por teléfono e historial                             | 6       |
| EP-06 | Pedidos                        | Máquina de estados y ciclo de vida del pedido                  | 26      |
| EP-07 | Pagos                          | Pago 100% anticipado verificado por el mostrador               | 12      |
| EP-08 | Cocina (KDS)                   | Cola en tiempo real y avance de preparación                    | 15      |
| EP-09 | Bot de WhatsApp                | Conversación, cotización, pedido, comprobante y notificaciones | 57      |
| EP-10 | Reportes y operación           | Métricas, limpieza de datos de prueba y observabilidad         | 17      |
|       | **Total**                      |                                                                | **209** |

### 7.2 Hitos sugeridos

| Hito                                      | Contenido                         | Resultado verificable                                                                                             |
| ----------------------------------------- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **M1 — Cimientos seguros**                | EP-01, EP-02, EP-03               | Un usuario inicia sesión, ve solo lo que su cargo permite y un dev puede operar en sandbox sin tocar datos reales |
| **M2 — Operación manual (MVP operativo)** | EP-04, EP-05, EP-06, EP-07, EP-08 | La tienda opera sin bot: el cajero crea pedidos, confirma pagos y cocina trabaja desde el KDS                     |
| **M3 — Bot de WhatsApp**                  | EP-09                             | El cliente cotiza, pide, paga y recibe el aviso de "listo" por WhatsApp                                           |
| **M4 — Inteligencia y operación**         | EP-10                             | Reportes, purga de datos de prueba y alertas                                                                      |

> **Nota de orden:** HT-13 (colas) conviene construirla antes de HU-19, porque "marcar como listo" publica un trabajo en esa cola. Está en M3 por temática, pero se adelanta a M2.

---

# ÉPICA EP-01 — Fundamentos técnicos

**Objetivo:** dejar listo el esqueleto del proyecto, la base de datos con sus reglas de integridad, el manejo uniforme de errores y el pipeline de entrega.

---

### HT-01 — Inicialización del proyecto y configuración validada

| Campo          | Valor                      |
| -------------- | -------------------------- |
| Épica / Tipo   | EP-01 · Técnica            |
| Actor          | Equipo de desarrollo       |
| Prioridad / SP | Must · 3                   |
| Alcance        | BE                         |
| **Requiere**   | —                          |
| **Habilita**   | HT-02, HT-03, HT-04, HT-07 |

**Historia:** Como equipo de desarrollo, quiero un proyecto TypeScript estructurado con configuración validada al arranque, para que todos los módulos partan de una base consistente y falle rápido ante una mala configuración.

**Requisitos (IEEE 830)**

- **RF-HT01-1** El sistema deberá estar escrito en TypeScript con `strict: true`.
- **RF-HT01-2** El sistema deberá validar con Zod, al arrancar, todas las variables de entorno requeridas (`DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET` de al menos 32 caracteres, `NODE_ENV`, `PORT`, `LOG_LEVEL`, y las de WhatsApp y LLM cuando existan) y terminar el proceso con código de salida distinto de 0 si falta o es inválida alguna. `RENDER_GIT_COMMIT` es opcional, pero si está definida no puede estar vacía. Un valor vacío cuenta como inválido, no como ausente.
- **RF-HT01-3** El sistema deberá organizar el código según la estructura de carpetas definida en `docs/backend_architecture.md` §3.
- **RF-HT01-4** El sistema deberá exponer los scripts `dev`, `build`, `start`, `lint`, `typecheck` y `test`.
- **RF-HT01-5** El sistema deberá exponer `GET /health` que responda `200` con `{ "status": "ok", "version": "<sha>" }` si la base de datos responde en menos de 3 s, o `503` con `{ "status": "degraded", "version": "<sha>" }` si no. La respuesta nunca incluirá el motivo del fallo.
- **RF-HT01-6** El sistema deberá reportar en `version` el SHA del commit en ejecución (`RENDER_GIT_COMMIT`) o `dev` en local.

**Criterios de aceptación**

```gherkin
Escenario: Arranque correcto
  Dado que todas las variables de entorno requeridas están definidas y son válidas
  Cuando se ejecuta "npm run start"
  Entonces el servidor queda escuchando en el puerto configurado
  Y GET /health responde 200 con status "ok"

Escenario: Variable de entorno faltante
  Dado que la variable "DATABASE_URL" no está definida
  Cuando se ejecuta "npm run start"
  Entonces el proceso termina con código de salida distinto de 0
  Y el mensaje de error nombra la variable faltante
  Y no se abre ningún puerto

Escenario: Base de datos inaccesible
  Dado que el servidor está en ejecución
  Y la base de datos no responde
  Cuando se consulta GET /health
  Entonces la respuesta es 503 con status "degraded" y la versión en ejecución
```

**Estados de carga:** el servidor valida el entorno antes de abrir el puerto; si falla, el proceso termina. La conexión a la base de datos es perezosa: `/health` refleja el estado listo o degradado.

---

### HT-02 — Migración inicial y restricciones SQL de integridad

| Campo          | Valor                      |
| -------------- | -------------------------- |
| Épica / Tipo   | EP-01 · Técnica            |
| Actor          | Equipo de desarrollo / DBA |
| Prioridad / SP | Must · 5                   |
| Alcance        | BE (BD)                    |
| **Requiere**   | HT-01                      |
| **Habilita**   | HT-05, HT-10, HT-11, HT-13 |

**Historia:** Como DBA, quiero que las reglas críticas del negocio queden garantizadas en la base de datos y no solo en el código, para que ningún error de aplicación pueda violar RN-02 ni RN-03.

**Requisitos (IEEE 830)**

- **RF-HT02-1** El sistema deberá aplicar una migración inicial que cree todas las tablas, enums e índices de `schema.prisma` v1.0.
- **RF-HT02-2** La base de datos deberá rechazar un `Order` con `status` distinto de `PENDING_PAYMENT` y `CANCELLED` cuya columna `paidAt` sea nula (CHECK).
- **RF-HT02-3** La base de datos deberá rechazar un `Order` con `deliveryMethod = DELIVERY` y `deliveryAddress` nulo (CHECK).
- **RF-HT02-4** La base de datos deberá rechazar `OrderItem.quantity <= 0` y `Order.total <= 0` (CHECK).
- **RF-HT02-5** La base de datos deberá contar con un índice parcial sobre `orders("scheduledFor")` para `status IN ('PAID','IN_PREPARATION') AND "isTest" = false`.
- **RF-HT02-6** La base de datos deberá rechazar, mediante _trigger_, un `Order` cuyo `isTest` difiera del `isTest` de su `Customer`.
- **RF-HT02-7** El sistema deberá aplicar las migraciones con `prisma migrate deploy` y conservar el SQL manual versionado en la carpeta de migraciones.
- **RF-HT02-8** El sistema deberá habilitar Row Level Security, sin políticas, en todas las tablas del esquema `public`, y toda migración que cree una tabla deberá habilitarla.
- **RF-HT02-9** El repositorio deberá incluir `prisma/sql/verify_init.sql`, que comprueba las reglas de integridad y falla si alguna no se cumple.

**Criterios de aceptación**

```gherkin
Escenario: Pedido en cocina sin fecha de pago
  Dado una base de datos migrada
  Cuando se inserta un Order con status "PAID" y paidAt nulo
  Entonces la base de datos rechaza la operación por violar la restricción de pago

Escenario: Domicilio sin dirección
  Dado una base de datos migrada
  Cuando se inserta un Order con deliveryMethod "DELIVERY" y deliveryAddress nulo
  Entonces la base de datos rechaza la operación

Escenario: Incoherencia de pruebas entre pedido y cliente
  Dado un Customer con isTest verdadero
  Cuando se inserta un Order asociado con isTest falso
  Entonces la base de datos rechaza la operación

Escenario: Migración sobre base vacía
  Dado una base de datos vacía
  Cuando se ejecuta "prisma migrate deploy"
  Entonces se crean todas las tablas, restricciones, índices y el trigger sin errores
```

**Estados de carga:** el despliegue no inicia la nueva versión hasta que la migración termina con éxito (ver HT-04).

---

### HT-03 — Manejo centralizado de errores y logging

| Campo          | Valor                      |
| -------------- | -------------------------- |
| Épica / Tipo   | EP-01 · Técnica            |
| Actor          | Equipo de desarrollo       |
| Prioridad / SP | Must · 3                   |
| Alcance        | BE                         |
| **Requiere**   | HT-01                      |
| **Habilita**   | HU-01, HT-06, HT-13, HT-17 |

**Historia:** Como desarrollador, quiero un formato único de errores y logs estructurados, para que el frontend sepa interpretar fallos y el equipo pueda diagnosticar sin exponer datos sensibles.

**Requisitos (IEEE 830)**

- **RF-HT03-1** El sistema deberá definir una clase `AppError` con `code` (cadena en mayúsculas), `status` HTTP, `message` y `details` opcional.
- **RF-HT03-2** El sistema deberá responder todo error con `{ "error": { "code", "message", "details", "requestId" } }`, donde `details` es opcional y se omite cuando no hay. Excepción: `/health` responde `{ status, version }`.
- **RF-HT03-3** El sistema deberá responder los errores no controlados con `500`, mensaje genérico y sin traza de pila.
- **RF-HT03-4** El sistema deberá asignar un `requestId` único a cada solicitud, incluirlo en la respuesta (cabecera `X-Request-Id`) y en cada línea de log.
- **RF-HT03-5** El sistema deberá registrar logs estructurados con pino y enmascarar los teléfonos (RNF-G5). El enmascarado actúa sobre el registro ya serializado, incluido el `message` de los errores: por campo cuando la clave es de teléfono y, en texto libre, para formatos con `+`, prefijo `57` o celular colombiano de 10 dígitos que empieza por 3.
- **RF-HT03-6** El sistema deberá responder los errores de validación Zod con `422` y `details` por campo.

**Criterios de aceptación**

```gherkin
Escenario: Error de negocio controlado
  Dado un servicio que lanza AppError con code "PRODUCT_UNAVAILABLE" y status 422
  Cuando se invoca la ruta correspondiente
  Entonces la respuesta tiene status 422
  Y el cuerpo contiene error.code "PRODUCT_UNAVAILABLE" y un requestId

Escenario: Error inesperado
  Dado un servicio que lanza una excepción no controlada
  Cuando se invoca la ruta
  Entonces la respuesta es 500 con mensaje genérico
  Y el cuerpo no contiene traza de pila ni detalles internos
  Y el log del servidor sí registra la traza con el mismo requestId

Escenario: Enmascaramiento de teléfonos en logs
  Dado una solicitud que incluye el teléfono "573001234567"
  Cuando se registra el log de la solicitud
  Entonces el log contiene "********4567" y nunca el número completo
```

**Estados de carga:** no aplica (sin UI). El `requestId` se muestra en la UI dentro de EC-03.

---

### HT-04 — Pipeline CI/CD

| Campo          | Valor                                                           |
| -------------- | --------------------------------------------------------------- |
| Épica / Tipo   | EP-01 · Técnica                                                 |
| Actor          | Equipo de desarrollo                                            |
| Prioridad / SP | Must · 5                                                        |
| Alcance        | Infraestructura                                                 |
| **Requiere**   | HT-01                                                           |
| **Habilita**   | Todas las historias (compuerta de calidad en cada Pull Request) |

**Historia:** Como equipo, quiero un pipeline automático que valide cada cambio y despliegue de forma ordenada, para llegar a producción sin pasos manuales propensos a error.

**Requisitos (IEEE 830)**

- **RF-HT04-1** El sistema deberá contar con dos ambientes: local (Postgres en Docker) y producción (Render y Supabase). No existe staging: las pruebas en producción se aíslan con `isTest` y el cargo Dev (RN-06).
- **RF-HT04-2** El pipeline deberá ejecutar en cada Pull Request: verificación de formato, `lint`, `typecheck`, pruebas y `build`; un fallo bloqueará el merge mediante el check requerido `Lint, test and build`.
- **RF-HT04-3** El pipeline deberá desplegar a producción al integrar a `main`, después de un `ci` en verde, mediante el deploy hook de Render (el auto-deploy de Render está desactivado).
- **RF-HT04-4** El despliegue deberá ejecutarse dentro del environment `production` de GitHub, que contiene los secretos `DIRECT_URL` y `RENDER_DEPLOY_HOOK_URL`, y nunca dos despliegues a la vez.
- **RF-HT04-5** El despliegue deberá ejecutar `prisma migrate deploy` antes de disparar el hook y abortar si falla. Toda migración deberá ser compatible con la versión anterior del código.
- **RF-HT04-6** El despliegue deberá esperar a que `GET /health` reporte el SHA del commit integrado, y fallar si no ocurre en unos 10 minutos.
- **RF-HT04-7** Los secretos deberán gestionarse como variables del proveedor o secretos del environment, nunca en el repositorio.
- **RF-HT04-8** El pipeline deberá aplicar las migraciones y ejecutar `verify_init.sql` sobre un Postgres limpio en cada Pull Request.

**Criterios de aceptación**

```gherkin
Escenario: Pull Request con pruebas fallidas
  Dado un Pull Request con una prueba que falla
  Cuando se ejecuta el pipeline
  Entonces el pipeline termina en rojo
  Y el merge queda bloqueado

Escenario: Despliegue a producción
  Dado un merge a la rama "main" con el job "ci" en verde
  Cuando se ejecuta el job "deploy"
  Entonces se aplican las migraciones pendientes
  Y se dispara el deploy hook de Render
  Y el job termina cuando GET /health reporta el SHA del commit integrado

Escenario: Migración fallida durante despliegue
  Dado un despliegue cuya migración falla
  Cuando se ejecuta "prisma migrate deploy"
  Entonces el despliegue se aborta sin disparar el hook
  Y la versión anterior sigue sirviendo tráfico

Escenario: Build fallido en Render
  Dado un despliegue cuyo build falla en Render
  Cuando el job espera la nueva versión
  Entonces /health sigue reportando el SHA anterior
  Y el job termina en rojo
```

**Estados de carga:** no aplica (sin UI). El estado del despliegue se refleja en GitHub Actions y en la pestaña Events de Render.

> **Plan Free de Render:** el servicio se duerme tras 15 minutos sin tráfico y el primer request tarda cerca de un minuto. El paso de espera lo tolera. Antes del bot (EP-09) hay que pasar al plan Starter (ver `docs/backend_roadmap.md`).

---

# ÉPICA EP-02 — Seguridad y control de acceso

**Objetivo:** autenticar al staff, autorizar por permisos asociados a cargos (RN-07) y administrar usuarios. La gestión de cargos desde la UI queda para una fase posterior; las tablas ya existen.

---

### HT-05 — Seed idempotente de permisos, cargos y administrador inicial

| Campo          | Valor               |
| -------------- | ------------------- |
| Épica / Tipo   | EP-02 · Técnica     |
| Actor          | Sistema             |
| Prioridad / SP | Must · 3            |
| Alcance        | BE                  |
| **Requiere**   | HT-02               |
| **Habilita**   | HU-01, HT-06, HU-03 |

**Historia:** Como administrador del sistema, quiero que los permisos y cargos iniciales se creen desde el código mediante un seed idempotente, para que el catálogo y la base de datos partan alineados.

> **Estado:** permisos y cargos están implementados en `prisma/seed.ts` (se ejecuta a mano con `npm run db:seed --workspace=@naticake/backend`; los despliegues no lo ejecutan). El **administrador inicial (RF-HT05-4) está pendiente**: requiere argon2 y el módulo de usuarios.

**Requisitos (IEEE 830)**

- **RF-HT05-1** El sistema deberá definir en código el catálogo de **15 permisos**: `orders:view`, `orders:create`, `orders:cancel`, `orders:advance_kitchen`, `orders:deliver`, `orders:view_financials`, `payments:confirm`, `products:manage`, `customers:view`, `chats:view`, `chats:handoff`, `reports:view`, `users:manage`, `roles:manage`, `sandbox:access`.
- **RF-HT05-2** El sistema deberá sincronizar la tabla `permissions` en cada ejecución: insertar los nuevos y actualizar las descripciones. _(Pendiente: eliminar los permisos que ya no existan en el catálogo; hoy se retiran a mano.)_
- **RF-HT05-3** El sistema deberá crear los cargos iniciales una sola vez, sin sobrescribir lo que un administrador edite después. Los nombres son identificadores en inglés; las descripciones están en español:
  - **Admin** (`systemRole = ADMIN`): sin filas de permisos; el código aplica bypass.
  - **Dev** (`systemRole = DEV`): hoy solo `sandbox:access`. _(Decisión abierta: ampliarlo según el ajuste A-6; ver `docs/backend_roadmap.md`.)_
  - **Cashier (Cajero):** `orders:view`, `orders:create`, `orders:cancel`, `orders:deliver`, `payments:confirm`, `customers:view`, `chats:view`, `chats:handoff`. _(Decisión abierta: `orders:view_financials`.)_
  - **Kitchen (Cocina):** `orders:view`, `orders:advance_kitchen`.
- **RF-HT05-4** _(Pendiente)_ El sistema deberá crear un usuario Admin inicial a partir de `INITIAL_ADMIN_EMAIL` e `INITIAL_ADMIN_PASSWORD` únicamente si no existe ningún usuario con cargo Admin.
- **RF-HT05-5** El sistema deberá permitir ejecutar el seed N veces sin duplicar registros. Si un cargo por defecto se renombra o borra desde la aplicación, la siguiente ejecución lo vuelve a crear.

**Criterios de aceptación**

```gherkin
Escenario: Primera ejecución
  Dado una base de datos recién migrada
  Cuando se ejecuta el seed
  Entonces existen 15 permisos y 4 cargos (Admin, Dev, Cashier y Kitchen)
  # Pendiente (RF-HT05-4): Y existe un usuario Admin con el email configurado

Escenario: Segunda ejecución
  Dado que el seed ya se ejecutó
  Cuando se ejecuta de nuevo
  Entonces no se crean permisos ni cargos duplicados

Escenario: Permiso nuevo en el código
  Dado que el catálogo del código incluye un permiso que no está en la base de datos
  Cuando se ejecuta el seed
  Entonces el permiso se inserta
  Y los cargos existentes conservan sus asignaciones
  Y ningún cargo existente recibe el permiso nuevo de forma automática

Escenario: Permiso retirado del código
  Dado que la base de datos tiene un permiso que ya no existe en el código
  Cuando se ejecuta el seed
  Entonces el permiso permanece en la base de datos
  # Pendiente (RF-HT05-2): el seed deberá eliminarlo junto con sus asignaciones a cargos
```

**Estados de carga:** no aplica (sin UI). El seed imprime el host de la base de datos (sin credenciales) y un resumen con el total de permisos y cargos. Si falta `DATABASE_URL`, termina con error antes de conectarse.

---

### HU-01 — Inicio de sesión del staff

| Campo          | Valor                       |
| -------------- | --------------------------- |
| Épica / Tipo   | EP-02 · Historia de usuario |
| Actor          | Admin, Cajero, Cocina, Dev  |
| Prioridad / SP | Must · 5                    |
| Alcance        | BE + FE                     |
| **Requiere**   | HT-03, HT-05, HT-07         |
| **Habilita**   | HU-02, HT-06, HT-08         |

**Historia:** Como miembro del staff, quiero iniciar sesión con mi correo y contraseña, para acceder a las funciones que corresponden a mi cargo.

**Requisitos (IEEE 830)**

- **RF-HU01-1** El sistema deberá exponer `POST /auth/login` con `email` y `password`.
- **RF-HU01-2** El sistema deberá verificar la contraseña con argon2 y comprobar que el usuario esté activo.
- **RF-HU01-3** El sistema deberá responder un _access token_ JWT con vigencia de 15 minutos y un _refresh token_ en cookie `HttpOnly; Secure; SameSite=Strict; Path=/api/auth`, con vigencia de 7 días.
- **RF-HU01-4** El sistema deberá responder `401` con el mensaje "Credenciales inválidas" tanto para correo inexistente como para contraseña errónea o usuario inactivo (sin revelar cuál fue la causa).
- **RF-HU01-5** El sistema deberá limitar a 5 intentos fallidos por combinación IP + correo en 15 minutos y responder `429` con `Retry-After` al exceder. La IP se toma con `trust proxy` configurado (RF-HT07-3).
- **RF-HU01-6** El sistema deberá actualizar `lastLoginAt` en cada login exitoso.
- **RF-HU01-7** La UI deberá dirigir al usuario, tras el login, a su pantalla de inicio según permisos: Cocina → `/kds`, Cajero → `/pos`, Admin → `/dashboard`, Dev → `/sandbox`.
- **RF-HU01-8** La UI deberá guardar el access token solo en memoria (nunca en `localStorage`) y, al cargar la página, intentar obtener uno nuevo con `POST /auth/refresh`.

Nota: el primer usuario Admin depende de RF-HT05-4 (pendiente). La pantalla de inicio de cada cargo se decidirá por permisos y se cruzará con las rutas reales del frontend.

**Criterios de aceptación**

```gherkin
Escenario: Login exitoso
  Dado un usuario activo con cargo "Cocina" y credenciales correctas
  Cuando envía su correo y contraseña a POST /auth/login
  Entonces recibe un access token de 15 minutos
  Y recibe la cookie httpOnly con el refresh token
  Y la UI lo lleva a "/kds"

Escenario: Credenciales inválidas
  Dado un correo que no existe en el sistema
  Cuando se intenta iniciar sesión
  Entonces la respuesta es 401 con el mensaje "Credenciales inválidas"
  Y el mensaje es idéntico al de una contraseña incorrecta

Escenario: Usuario desactivado
  Dado un usuario con isActive falso y credenciales correctas
  Cuando intenta iniciar sesión
  Entonces la respuesta es 401 con el mensaje "Credenciales inválidas"

Escenario: Bloqueo por intentos fallidos
  Dado que ya hubo 5 intentos fallidos con el mismo correo desde la misma IP en 15 minutos
  Cuando se realiza un sexto intento, aunque la contraseña sea correcta
  Entonces la respuesta es 429 con la cabecera Retry-After
```

**Estados de carga**

- **EC-04:** el botón "Ingresar" muestra "Ingresando…" y se deshabilita hasta recibir respuesta.
- **EC-03:** credenciales inválidas se muestran junto al formulario sin borrar el correo; el `429` muestra "Demasiados intentos, intenta en X minutos".
- **EC-07:** si no hay red, mensaje "Sin conexión" con opción de reintentar.

---

### HU-02 — Renovación y cierre de sesión

| Campo          | Valor                       |
| -------------- | --------------------------- |
| Épica / Tipo   | EP-02 · Historia de usuario |
| Actor          | Admin, Cajero, Cocina, Dev  |
| Prioridad / SP | Must · 5                    |
| Alcance        | BE + FE                     |
| **Requiere**   | HU-01, HT-07                |
| **Habilita**   | HT-08, HU-03                |

**Historia:** Como miembro del staff, quiero que mi sesión se renueve sola mientras trabajo y poder cerrarla de forma segura, para no tener que reingresar cada 15 minutos ni dejar sesiones abiertas en equipos compartidos.

**Requisitos (IEEE 830)**

- **RF-HU02-1** El sistema deberá incorporar el modelo `RefreshToken` (ajuste A-2) y almacenar solo el _hash_ del token.
- **RF-HU02-2** El sistema deberá exponer `POST /auth/refresh`, que valide la cabecera `Origin` (RF-HT07-6), valide el refresh token, emita un nuevo access token y **rote** el refresh token (el anterior queda revocado).
- **RF-HU02-3** El sistema deberá detectar la reutilización de un refresh token ya rotado, revocar todos los tokens del usuario y responder `401`.
- **RF-HU02-4** El sistema deberá exponer `POST /auth/logout`, que revoque el refresh token actual y borre la cookie. Tras un cierre de sesión voluntario, la UI no conserva la ruta anterior y el siguiente inicio de sesión lleva al aterrizaje del cargo; solo una sesión caducada conserva la ruta de destino.
- **RF-HU02-5** La UI deberá renovar el access token automáticamente al recibir 401 por expiración, compartiendo una sola solicitud de refresh entre las peticiones simultáneas, reintentar la solicitud original una vez y, si el refresh es rechazado, cerrar la sesión local y redirigir a `/login` conservando la ruta de destino (EC-06). Un fallo de red durante la renovación no cierra la sesión. _Estado: implementado en el cliente (`apiFetch`, `authStore.refreshSession`); la prueba de punta a punta depende de HU-03, porque aún no hay una ruta protegida que valide el access token._
- **RF-HU02-6** El sistema deberá rechazar con `401` los refresh tokens vencidos o revocados.
- **RF-HU02-7** El sistema deberá evitar que dos solicitudes simultáneas de refresh con el mismo token (por ejemplo, dos pestañas) se interpreten como reutilización: un token rotado hace menos de 10 segundos se acepta una vez más, siempre que su reemplazo siga activo, y emite una sesión nueva sin revocar los demás tokens del usuario. Un token rotado hace más de 10 segundos, o revocado por cierre de sesión, se trata como reutilización (RF-HU02-3).

**Criterios de aceptación**

```gherkin
Escenario: Renovación silenciosa
  Dado un usuario con sesión cuyo access token venció
  Cuando la UI recibe 401 en una consulta
  Entonces llama a POST /auth/refresh
  Y reintenta la consulta original con el nuevo token
  Y el usuario no ve interrupciones

Escenario: Reutilización de un token rotado
  Dado un refresh token que ya fue rotado
  Cuando alguien lo presenta de nuevo
  Entonces la respuesta es 401
  Y todos los refresh tokens de ese usuario quedan revocados

Escenario: Cierre de sesión
  Dado un usuario con sesión activa
  Cuando ejecuta POST /auth/logout
  Entonces su refresh token queda revocado
  Y la cookie se elimina
  Y la UI lo lleva a /login

Escenario: Refresh token vencido
  Dado un refresh token con más de 7 días
  Cuando se llama a POST /auth/refresh
  Entonces la respuesta es 401
```

**Estados de carga**

- **EC-06:** durante la renovación silenciosa no se muestra ningún indicador; solo si falla se redirige al login con la ruta de destino preservada.
- **EC-04:** "Cerrar sesión" muestra progreso breve y deshabilita el botón.

---

### HT-06 — Middleware de autenticación, autorización y caché de permisos

| Campo          | Valor                                     |
| -------------- | ----------------------------------------- |
| Épica / Tipo   | EP-02 · Técnica                           |
| Actor          | Sistema                                   |
| Prioridad / SP | Must · 5                                  |
| Alcance        | BE                                        |
| **Requiere**   | HU-01, HT-05, HT-03                       |
| **Habilita**   | HT-08, HU-03, HT-09 y toda ruta protegida |

**Historia:** Como arquitecto, quiero un único punto de autorización por permisos, para que cada ruta declare qué permiso exige y nadie pueda saltarse RN-07.

**Requisitos (IEEE 830)**

- **RF-HT06-1** El sistema deberá exponer un middleware `authenticate` que valide el JWT (solo con el algoritmo HS256 y `JWT_SECRET`) y rechace con `401` y `code: "UNAUTHORIZED"` tokens ausentes, vencidos, manipulados o firmados con otro algoritmo.
- **RF-HT06-2** El sistema deberá exponer `requirePermission(clave | claves[])` y responder `403` con `code: "FORBIDDEN"` cuando el usuario no tenga el permiso.
- **RF-HT06-3** El sistema deberá cargar usuario, cargo y permisos desde una caché en memoria con TTL de 60 s. _(La caché es por proceso: con más de una instancia habrá que moverla a un almacén compartido o eliminarla.)_
- **RF-HT06-4** El sistema deberá invalidar la caché del usuario inmediatamente cuando se modifique su cargo, los permisos de su cargo o su estado de activación, en la misma instancia que atiende el cambio.
- **RF-HT06-5** El sistema deberá responder `401` a un usuario desactivado aunque su access token siga vigente.
- **RF-HT06-6** El sistema deberá aplicar bypass de permisos al cargo con `systemRole = ADMIN`. El bypass no omite la autenticación ni la comprobación de usuario activo.
- **RF-HT06-7** El sistema deberá tratar al cargo con `systemRole = DEV` como un cargo operativo que siempre trabaja en el sandbox: el middleware de permisos lo autoriza únicamente con los permisos asignados a su cargo, y los módulos de datos deberán forzar `isTest = true` en toda consulta y escritura de un usuario Dev (ajuste A-6). No existe cabecera ni parámetro del cliente que active o desactive el sandbox.
- **RF-HT06-8** El sistema deberá obtener usuario, cargo y permisos mediante un repository, sin importar Prisma desde el middleware (regla de arquitectura en `docs/backend_architecture.md`).

**Criterios de aceptación**

```gherkin
Escenario: Usuario sin el permiso
  Dado un usuario con cargo "Cocina"
  Cuando llama a una ruta que exige "payments:confirm"
  Entonces la respuesta es 403 con code "FORBIDDEN"

Escenario: Bypass del administrador
  Dado un usuario con cargo Admin
  Cuando llama a cualquier ruta protegida
  Entonces la solicitud se autoriza sin consultar permisos asignados

Escenario: Cambio de cargo
  Dado un usuario cuyo cargo cambia de "Cajero" a "Cocina"
  Cuando hace su siguiente solicitud
  Entonces los permisos del nuevo cargo se aplican de inmediato

Escenario: Token manipulado
  Dado un JWT con la firma alterada
  Cuando se envía a una ruta protegida
  Entonces la respuesta es 401

Escenario: Usuario desactivado con token vigente
  Dado un usuario desactivado cuyo access token aún no vence
  Cuando hace una solicitud
  Entonces la respuesta es 401

Escenario: Dev solo opera con datos de prueba
  Dado un usuario Dev con el permiso exigido por la ruta
  Cuando llama a una ruta operativa
  Entonces la solicitud se autoriza
  Y toda consulta o modificación se limita a registros con isTest verdadero

Escenario: Admin desactivado con token vigente
  Dado un usuario Admin desactivado cuyo access token aún no vence
  Cuando hace una solicitud
  Entonces la respuesta es 401
```

**Estados de carga:** el `403` y `401` alimentan los estados EC-05 y EC-06 del frontend.

---

### HT-07 — Endurecimiento HTTP (helmet, límites de tasa y validación de Origin)

| Campo          | Valor           |
| -------------- | --------------- |
| Épica / Tipo   | EP-02 · Técnica |
| Actor          | Sistema         |
| Prioridad / SP | Must · 2        |
| Alcance        | BE              |
| **Requiere**   | HT-01           |
| **Habilita**   | HT-14           |

**Historia:** Como responsable de seguridad, quiero cabeceras seguras, límites de tasa y validación del origen en las rutas con cookies, para reducir la superficie de ataque sin depender de CORS.

**Requisitos (IEEE 830)**

- **RF-HT07-1** El sistema deberá aplicar `helmet` con sus valores seguros por defecto y una Content-Security-Policy restrictiva (`default-src 'self'`, `frame-ancestors 'self'`).
- **RF-HT07-2** El sistema no deberá habilitar CORS: el navegador solo habla con su propio origen a través de `/api` (proxy de Vite en local, rewrite de `vercel.json` en producción).
- **RF-HT07-3** El sistema deberá configurar `trust proxy` para identificar la IP real del cliente detrás de Vercel y Render. `TRUST_PROXY_HOPS` es obligatoria en producción. El valor actual (1 en render.yaml) está pendiente de medir con el tráfico real de Vercel y Render antes de servir clientes.
- **RF-HT07-4** El sistema deberá limitar a 100 solicitudes por minuto por IP en la API general y responder `429` al excederse. `/health` queda excluido del límite.
- **RF-HT07-5** El sistema deberá permitir configurar límites propios por ruta (login, refresh y webhook).
- **RF-HT07-6** El sistema deberá validar la cabecera `Origin` en `POST /auth/refresh` y `POST /auth/logout` contra la lista de orígenes permitidos (variable `ALLOWED_ORIGINS`, obligatoria en producción, orígenes exactos separados por comas) y rechazar con `403` `FORBIDDEN_ORIGIN` los orígenes no esperados, incluidos los malformados. Una solicitud sin `Origin` se permite, porque la cookie es `SameSite=Strict`.

**Criterios de aceptación**

```gherkin
Escenario: Refresh desde un origen no esperado
  Dado una solicitud a POST /auth/refresh con un Origin que no es el del frontend
  Cuando el sistema valida la cabecera
  Entonces la respuesta es 403
  Y no se rota el refresh token

Escenario: Aplicación sin CORS
  Dado una solicitud con un Origin ajeno
  Cuando se consulta cualquier ruta
  Entonces la respuesta no incluye cabeceras Access-Control-Allow-*

Escenario: Exceso de solicitudes
  Dado una IP que hizo 100 solicitudes en un minuto
  Cuando hace la solicitud 101
  Entonces la respuesta es 429 con la cabecera Retry-After

Escenario: Cabeceras de seguridad
  Dado cualquier respuesta de la API
  Entonces incluye las cabeceras de helmet, entre ellas X-Content-Type-Options "nosniff"
```

**Estados de carga:** no aplica (sin UI).

---

### HT-08 — Shell de la PWA: navegación por permisos y componentes de estados

| Campo          | Valor                                                |
| -------------- | ---------------------------------------------------- |
| Épica / Tipo   | EP-02 · Técnica                                      |
| Actor          | Admin, Cajero, Cocina, Dev                           |
| Prioridad / SP | Must · 8                                             |
| Alcance        | FE                                                   |
| **Requiere**   | HU-02, HT-06                                         |
| **Habilita**   | HU-03, HU-04 y toda historia con interfaz de usuario |

**Historia:** Como usuario del staff, quiero una aplicación que me muestre solo las secciones que puedo usar y que se comporte igual ante cargas, vacíos y errores, para trabajar sin confusión.

**Requisitos (IEEE 830)**

- **RF-HT08-1** La UI deberá mantener en un almacén global (Zustand, solo en memoria, sin persistencia) el usuario, su cargo y sus permisos, obtenidos de `GET /auth/me` tras iniciar sesión, restaurar la sesión y renovarla. Si `GET /auth/me` falla, la sesión se mantiene sin permisos y se ofrece reintentar. El cargo Admin se trata como "todo permitido" (`can()`), porque el servidor no le asigna filas de permisos.
- **RF-HT08-2** La UI deberá declarar en cada ruta de React Router el permiso requerido y mostrar EC-05 si el usuario no lo tiene. Los permisos de cada ruta se declaran en un único lugar (`routes/navigation.ts`), y `/kds` exige `orders:advance_kitchen`. Una ruta que solo requiere sesión (`/profile`) no declara permiso.
- **RF-HT08-3** La UI deberá construir el menú de navegación solo con las rutas permitidas, a partir de la misma declaración de permisos que usa el router.
- **RF-HT08-4** La UI deberá ofrecer componentes reutilizables para los estados EC-01 a EC-09 y una página interna de demostración (`/states`) disponible únicamente fuera de producción. _Pendiente (HU-04): el paso a EC-03 tras 10 s en EC-01 y tras 15 s en EC-04, con cancelación de la petición (`AbortController`) e idempotencia en las acciones que modifican datos._
- **RF-HT08-5** La UI deberá ser instalable como PWA y mostrar EC-07 cuando no haya conexión. _Pendiente: los reintentos con espera creciente y la resincronización al reconectar dependen de la capa de datos (HU-04); la instalabilidad (iconos PNG de 192 y 512 px) está por comprobar con Lighthouse._
- **RF-HT08-6** El sistema deberá exponer `GET /auth/me` con usuario, cargo (incluido `systemRole`), lista de permisos y un indicador `sandbox` derivado del cargo: es verdadero solo para Dev, que siempre trabaja en el sandbox, y el cliente no puede activarlo ni desactivarlo. La respuesta no se almacena en caché (`Cache-Control: no-store`) y el Admin recibe una lista de permisos vacía.

**Criterios de aceptación**

```gherkin
Escenario: Menú según cargo
  Dado un usuario con cargo "Cocina"
  Cuando abre la aplicación
  Entonces el menú muestra solo "KDS"
  Y no muestra "Pagos" ni "Catálogo"

Escenario: Acceso directo a una ruta no permitida
  Dado un usuario sin el permiso "products:manage"
  Cuando escribe la URL "/catalogo" en el navegador
  Entonces ve la pantalla "No tienes acceso a esta sección"

Escenario: Sin conexión
  Dado un usuario con la aplicación abierta
  Cuando se pierde la conexión
  Entonces aparece el banner "Sin conexión. Reintentando…"
  Y al volver la conexión el banner desaparece y los datos se refrescan

Escenario: Sesión expirada
  Dado un usuario cuya sesión no se puede renovar
  Cuando intenta cargar una vista
  Entonces es redirigido a /login
  Y tras iniciar sesión vuelve a la vista que quería abrir
```

**Estados de carga:** esta historia **implementa** el catálogo del §6; el criterio de terminado incluye una página interna de demostración de los 9 estados.

---

### HU-03 — Gestión de usuarios del staff

| Campo          | Valor                                              |
| -------------- | -------------------------------------------------- |
| Épica / Tipo   | EP-02 · Historia de usuario                        |
| Actor          | Admin (`users:manage`)                             |
| Prioridad / SP | Must · 5                                           |
| Alcance        | BE + FE                                            |
| **Requiere**   | HT-06, HU-02, HT-08                                |
| **Habilita**   | Alta de Cajeros y Cocina para operar HU-10 a HU-19 |

**Historia:** Como administrador, quiero crear, editar y desactivar usuarios y asignarles un cargo, para controlar quién opera el sistema y con qué alcance.

**Requisitos (IEEE 830)**

- **RF-HU03-1** El sistema deberá listar usuarios con paginación de 20 por página y filtros por cargo y estado.
- **RF-HU03-2** El sistema deberá crear usuarios con nombre, correo único (sin distinguir mayúsculas), contraseña de al menos 12 caracteres y un cargo existente.
- **RF-HU03-3** El sistema deberá permitir editar nombre y cargo, y activar o desactivar usuarios; no habrá eliminación física.
- **RF-HU03-4** El sistema no deberá permitir desactivar, ni cambiar de cargo, al último usuario Admin activo (`409`, `code: "LAST_ADMIN"`).
- **RF-HU03-5** El sistema deberá revocar todos los refresh tokens de un usuario al desactivarlo y al cambiarle el cargo, e invalidar su caché de permisos.
- **RF-HU03-6** El sistema no deberá listar usuarios con cargo Dev ni permitir asignar ese cargo desde esta funcionalidad; los usuarios Dev se crean con un comando de consola (`npm run user:create-dev`).
- **RF-HU03-7** El sistema deberá responder `409` si el correo ya existe.

**Criterios de aceptación**

```gherkin
Escenario: Crear usuario
  Dado un administrador autenticado
  Cuando crea un usuario con nombre, correo nuevo, contraseña de 12 caracteres y cargo "Cajero"
  Entonces el usuario queda creado y activo
  Y aparece en el listado

Escenario: Correo duplicado
  Dado un usuario existente con el correo "ana@naticake.com"
  Cuando el administrador intenta crear otro con "ANA@naticake.com"
  Entonces la respuesta es 409
  Y no se crea el usuario

Escenario: Proteger al último administrador
  Dado que solo existe un usuario Admin activo
  Cuando se intenta desactivarlo o cambiarle el cargo
  Entonces la respuesta es 409 con code "LAST_ADMIN"

Escenario: Desactivar a un usuario con sesión abierta
  Dado un Cajero con sesión activa
  Cuando el administrador lo desactiva
  Entonces sus refresh tokens quedan revocados
  Y su siguiente solicitud recibe 401

Escenario: Un Cajero intenta acceder
  Dado un usuario con cargo "Cajero"
  Cuando llama a GET /users
  Entonces la respuesta es 403
```

**Estados de carga**

- **EC-01:** la tabla muestra 8 filas _skeleton_.
- **EC-02:** sin resultados con filtros: "No hay usuarios que coincidan" + botón "Limpiar filtros".
- **EC-04:** el botón "Guardar" se deshabilita durante la creación o edición.
- **EC-03/EC-08:** error con "Reintentar"; éxito con aviso "Usuario creado".

---

# ÉPICA EP-03 — Aislamiento de datos de prueba

**Objetivo:** que un desarrollador pueda validar funcionalidades en producción creando registros de prueba que **nunca** se mezclen con los del negocio real (RN-06).

---

### HT-09 — Contexto de solicitud con `AsyncLocalStorage`

| Campo          | Valor           |
| -------------- | --------------- |
| Épica / Tipo   | EP-03 · Técnica |
| Actor          | Sistema         |
| Prioridad / SP | Must · 3        |
| Alcance        | BE              |
| **Requiere**   | HT-06           |
| **Habilita**   | HT-10, HU-04    |

**Historia:** Como arquitecto, quiero que el usuario y el modo sandbox estén disponibles en cualquier capa sin pasarlos como parámetros, para que la capa de datos pueda filtrar de forma automática.

**Requisitos (IEEE 830)**

- **RF-HT09-1** El sistema deberá abrir, tras `authenticate`, un contexto con `{ userId, systemRole, isSandbox, requestId }` accesible desde cualquier servicio.
- **RF-HT09-2** El sistema deberá aislar el contexto por solicitud: dos solicitudes concurrentes no compartirán valores.
- **RF-HT09-3** Los _jobs_, webhooks y procesos sin usuario deberán abrir un contexto explícito `{ actor: "system", isSandbox: false }`; leer el contexto fuera de uno abierto lanzará error.

**Criterios de aceptación**

```gherkin
Escenario: Solicitudes concurrentes
  Dado dos solicitudes simultáneas de usuarios distintos, una con sandbox activo y otra sin él
  Cuando ambas consultan el contexto desde un servicio
  Entonces cada una obtiene únicamente su propio valor de isSandbox

Escenario: Job del sistema
  Dado un job que se ejecuta sin usuario
  Cuando abre su contexto con actor "system"
  Entonces el servicio lee isSandbox falso

Escenario: Lectura sin contexto
  Dado código que se ejecuta fuera de un contexto abierto
  Cuando intenta leer el contexto
  Entonces se lanza un error explícito y no se asume ningún valor por defecto
```

**Estados de carga:** no aplica (sin UI).

---

### HT-10 — Extensión de Prisma para aislamiento `isTest`

| Campo          | Valor                                                         |
| -------------- | ------------------------------------------------------------- |
| Épica / Tipo   | EP-03 · Técnica                                               |
| Actor          | Sistema                                                       |
| Prioridad / SP | Must · 8                                                      |
| Alcance        | BE                                                            |
| **Requiere**   | HT-09, HT-02                                                  |
| **Habilita**   | HU-04, HU-05, HU-08, HT-11, HT-12, HU-28, HU-29, HU-30, HT-16 |

**Historia:** Como responsable del negocio, quiero que toda consulta sobre pedidos y clientes se filtre automáticamente según el modo, para que ningún dato de prueba aparezca en la operación real ni al revés.

**Requisitos (IEEE 830)**

- **RF-HT10-1** El sistema deberá interceptar, para `Order` y `Customer`, las operaciones `find*`, `count`, `aggregate`, `groupBy`, `update*` y `delete*`, e inyectar `isTest = contexto.isSandbox`.
- **RF-HT10-2** El sistema deberá aplicar el mismo aislamiento a los modelos derivados `OrderItem`, `Payment`, `OrderStatusHistory` y `ChatSession` mediante filtro por relación (`order.isTest` o `customer.isTest`).
- **RF-HT10-3** El sistema deberá asignar `isTest` en las creaciones a partir del contexto, salvo que el proceso del sistema lo indique explícitamente (p. ej. webhook con teléfono de prueba, HU-08).
- **RF-HT10-4** El sistema deberá responder `404` (no `403`) cuando se pida por ID un registro del otro modo, para no revelar su existencia.
- **RF-HT10-5** El sistema deberá prohibir `$queryRaw` y `$executeRaw` fuera de una carpeta designada (`core/db/raw`), mediante regla de lint.
- **RF-HT10-6** El sistema deberá contar con una suite de pruebas de aislamiento con datos reales y de prueba mezclados, que verifique cada ruta de listado, detalle, KDS, SSE y reportes.

**Criterios de aceptación**

```gherkin
Escenario: Usuario normal no ve datos de prueba
  Dado 3 pedidos reales y 2 pedidos de prueba en la base de datos
  Cuando un Cajero lista los pedidos
  Entonces recibe únicamente los 3 pedidos reales

Escenario: Dev en sandbox ve solo datos de prueba
  Dado 3 pedidos reales y 2 pedidos de prueba
  Cuando un Dev con sandbox activo lista los pedidos
  Entonces recibe únicamente los 2 pedidos de prueba

Escenario: Consulta por ID del otro modo
  Dado un pedido de prueba con id "X"
  Cuando un Cajero solicita GET /orders/X
  Entonces la respuesta es 404

Escenario: Creación hereda el modo
  Dado un Dev con sandbox activo
  Cuando crea un pedido
  Entonces el pedido y su cliente quedan con isTest verdadero

Escenario: Consulta SQL cruda fuera de la carpeta permitida
  Dado código que usa $queryRaw en un módulo de negocio
  Cuando se ejecuta el lint
  Entonces el lint falla
```

**Estados de carga:** no aplica (sin UI).

**DoD adicional:** la suite de aislamiento (RF-HT10-6) forma parte del pipeline y bloquea el merge si falla.

---

### HU-04 — Activar y desactivar el modo sandbox

| Campo          | Valor                                                                 |
| -------------- | --------------------------------------------------------------------- |
| Épica / Tipo   | EP-03 · Historia de usuario                                           |
| Actor          | Dev (`sandbox:access`)                                                |
| Prioridad / SP | Must · 3                                                              |
| Alcance        | BE + FE                                                               |
| **Requiere**   | HT-10, HT-06, HT-08                                                   |
| **Habilita**   | HU-05 y la validación en producción de todas las historias operativas |

**Historia:** Como desarrollador, quiero activar un modo sandbox con indicador visible, para probar el sistema en producción con datos de prueba sin riesgo para la operación real.

**Requisitos (IEEE 830)**

- **RF-HU04-1** El sistema deberá exponer `POST /sandbox/enable` y `POST /sandbox/disable`, que devuelvan un nuevo access token con la marca `sandbox` correspondiente.
- **RF-HU04-2** El sistema deberá rechazar con `403` ambas rutas a usuarios sin `sandbox:access`.
- **RF-HU04-3** Un Dev con sandbox desactivado deberá recibir `403` en todos los módulos operativos (pedidos, pagos, clientes, chats, reportes, KDS).
- **RF-HU04-4** La UI deberá mostrar mientras el sandbox esté activo una barra superior persistente, de color distintivo, con el texto "MODO SANDBOX — datos de prueba" y un control para salir.
- **RF-HU04-5** La UI deberá prefijar con "T-" el número de los pedidos de prueba (ej. `T-105`).
- **RF-HU04-6** El sistema deberá registrar en log cada activación y desactivación con el usuario y la hora.

**Criterios de aceptación**

```gherkin
Escenario: Activación del sandbox
  Dado un Dev autenticado con el sandbox desactivado
  Cuando llama a POST /sandbox/enable
  Entonces recibe un nuevo access token con sandbox verdadero
  Y la UI muestra la barra "MODO SANDBOX — datos de prueba"

Escenario: Usuario sin permiso
  Dado un Cajero autenticado
  Cuando llama a POST /sandbox/enable
  Entonces la respuesta es 403

Escenario: Dev fuera del sandbox
  Dado un Dev con el sandbox desactivado
  Cuando intenta listar pedidos
  Entonces la respuesta es 403

Escenario: Operación dentro del sandbox
  Dado un Dev con el sandbox activo
  Cuando crea un pedido desde el POS
  Entonces el pedido se muestra como "T-<número>"
  Y no aparece para ningún usuario fuera del sandbox
```

**Estados de carga**

- **EC-04:** el interruptor se deshabilita durante el cambio y la UI recarga las vistas al terminar.
- **EC-03:** si falla, el modo anterior se conserva y se muestra el error.

---

### HU-05 — Gestionar teléfonos de prueba

| Campo          | Valor                       |
| -------------- | --------------------------- |
| Épica / Tipo   | EP-03 · Historia de usuario |
| Actor          | Dev (`sandbox:access`)      |
| Prioridad / SP | Must · 3                    |
| Alcance        | BE + FE                     |
| **Requiere**   | HU-04                       |
| **Habilita**   | HU-08, HT-14, HT-16         |

**Historia:** Como desarrollador, quiero registrar los teléfonos que se usarán para probar el bot, para que mis conversaciones por WhatsApp real generen clientes y pedidos de prueba.

**Requisitos (IEEE 830)**

- **RF-HU05-1** El sistema deberá permitir crear, listar y eliminar registros `TestPhone` (teléfono y etiqueta opcional) con sandbox activo.
- **RF-HU05-2** El sistema deberá normalizar el teléfono a E.164 sin `+` y rechazar con `422` los formatos inválidos (8 a 15 dígitos).
- **RF-HU05-3** El sistema deberá rechazar con `409` (`code: "PHONE_IN_USE_BY_REAL_CUSTOMER"`) el registro de un teléfono que ya pertenezca a un cliente real.
- **RF-HU05-4** El sistema deberá rechazar con `409` un teléfono ya registrado como de prueba.
- **RF-HU05-5** Eliminar un `TestPhone` no deberá borrar al `Customer` asociado ni sus pedidos.

**Criterios de aceptación**

```gherkin
Escenario: Registrar un teléfono de prueba
  Dado un Dev con sandbox activo
  Cuando registra el teléfono "+57 300 123 4567" con la etiqueta "Celular de Juan"
  Entonces se guarda como "573001234567"

Escenario: Teléfono de un cliente real
  Dado un cliente real con el teléfono "573009998877"
  Cuando un Dev intenta registrarlo como teléfono de prueba
  Entonces la respuesta es 409 con code "PHONE_IN_USE_BY_REAL_CUSTOMER"

Escenario: Formato inválido
  Dado un teléfono con letras "abc123"
  Cuando se intenta registrar
  Entonces la respuesta es 422

Escenario: Eliminar un teléfono de prueba
  Dado un teléfono de prueba con un cliente de prueba asociado
  Cuando el Dev lo elimina de la lista
  Entonces el cliente y sus pedidos de prueba se conservan
```

**Estados de carga:** **EC-01** al listar; **EC-02** "Aún no hay teléfonos de prueba"; **EC-04** al guardar o eliminar; **EC-08** al terminar.

---

# ÉPICA EP-04 — Catálogo

**Objetivo:** mantener el menú cerrado de productos terminados (RN-01) y ofrecerlo al POS y al bot.

---

### HU-06 — Gestionar categorías y productos

| Campo          | Valor                       |
| -------------- | --------------------------- |
| Épica / Tipo   | EP-04 · Historia de usuario |
| Actor          | Admin (`products:manage`)   |
| Prioridad / SP | Must · 8                    |
| Alcance        | BE + FE                     |
| **Requiere**   | HT-06, HT-08                |
| **Habilita**   | HU-07, HU-10                |

**Historia:** Como administrador, quiero crear y mantener las categorías y los productos del menú, para que el POS y el bot ofrezcan siempre el catálogo vigente.

**Requisitos (IEEE 830)**

- **RF-HU06-1** El sistema deberá permitir crear, editar y eliminar categorías con nombre único (1 a 60 caracteres) y `sortOrder` entero.
- **RF-HU06-2** El sistema deberá permitir crear y editar productos con: nombre (1 a 120 caracteres), descripción opcional (hasta 500), precio mayor que 0 con 2 decimales, categoría obligatoria, `prepTimeMinutes` entero entre 1 y 480 (por defecto 40) e imagen opcional.
- **RF-HU06-3** El sistema deberá aceptar imágenes JPG, PNG o WebP de hasta 2 MB, almacenarlas en Supabase Storage y rechazar otros formatos o tamaños con `422`.
- **RF-HU06-4** El sistema deberá permitir activar o desactivar un producto (`isActive`) para marcarlo como agotado o fuera de menú.
- **RF-HU06-5** El sistema no deberá eliminar físicamente un producto con `OrderItem` asociados; responderá `409` sugiriendo desactivarlo.
- **RF-HU06-6** El sistema no deberá eliminar una categoría que tenga productos (`409`).
- **RF-HU06-7** Un cambio de precio no deberá alterar `unitPrice` de pedidos existentes.
- **RF-HU06-8** Por RN-01, el sistema no deberá ofrecer campos de personalización, adiciones ni variantes por producto, y rechazará con `422` cualquier campo no definido.

**Criterios de aceptación**

```gherkin
Escenario: Crear un producto
  Dado una categoría "Tortas" existente
  Cuando el administrador crea el producto "Torta de zanahoria" con precio 65000
  Entonces el producto queda activo con prepTimeMinutes 40
  Y aparece en el catálogo

Escenario: Precio inválido
  Dado el formulario de un producto
  Cuando se envía con precio 0
  Entonces la respuesta es 422 con el error en el campo "price"

Escenario: Eliminar un producto con historial
  Dado un producto que aparece en pedidos anteriores
  Cuando el administrador intenta eliminarlo
  Entonces la respuesta es 409
  Y el mensaje sugiere desactivarlo

Escenario: Cambio de precio no afecta pedidos previos
  Dado un pedido creado con "Torta de zanahoria" a 65000
  Cuando el administrador cambia el precio a 70000
  Entonces el pedido existente conserva 65000

Escenario: Imagen demasiado pesada
  Dado una imagen de 3 MB
  Cuando se intenta subir
  Entonces la respuesta es 422 y el producto no cambia

Escenario: Campo de personalización
  Dado una solicitud de creación con el campo "extras"
  Cuando se envía
  Entonces la respuesta es 422 por campo no permitido
```

**Estados de carga**

- **EC-01:** tabla y tarjetas _skeleton_.
- **EC-02:** "Aún no hay productos" + botón "Crear primer producto".
- **EC-04:** barra de progreso al subir la imagen y botón "Guardar" deshabilitado.
- **EC-03/EC-08/EC-09:** error con reintento, éxito y conflicto de edición simultánea.

---

### HU-07 — Consultar el menú vigente

| Campo          | Valor                                       |
| -------------- | ------------------------------------------- |
| Épica / Tipo   | EP-04 · Historia de usuario                 |
| Actor          | Cajero, Admin (también lo reutiliza el bot) |
| Prioridad / SP | Must · 2                                    |
| Alcance        | BE + FE                                     |
| **Requiere**   | HU-06                                       |
| **Habilita**   | HU-10, HU-20                                |

**Historia:** Como cajero, quiero ver el menú vigente con precios y disponibilidad, para armar pedidos correctos en el mostrador.

**Requisitos (IEEE 830)**

- **RF-HU07-1** El sistema deberá exponer `GET /menu`, accesible con `orders:create` o `products:manage`.
- **RF-HU07-2** El sistema deberá devolver únicamente productos con `isActive = true`, agrupados por categoría, ordenados por `sortOrder` de categoría y luego por nombre.
- **RF-HU07-3** Cada producto deberá incluir `id`, nombre, descripción, precio, imagen y `prepTimeMinutes`.
- **RF-HU07-4** El servicio de menú deberá ser reutilizable por el bot sin duplicar lógica.
- **RF-HU07-5** El sistema deberá responder en p95 ≤ 300 ms.

**Contrato de respuesta:** `GET /menu` devuelve una lista (vacía cuando no hay resultados) de productos activos. Cada producto incluye `id`, `name`, `description`, `price`, `imageUrl`, `prepTimeMinutes` y `category` (`id`, `name`, `sortOrder`). El resultado se ordena por `category.sortOrder` y luego por nombre del producto. La disponibilidad de esta historia significa que el producto está activo en el menú; no representa existencias físicas.

**Criterios de aceptación**

```gherkin
Escenario: Solo productos activos
  Dado 5 productos activos y 2 desactivados
  Cuando un Cajero consulta GET /menu
  Entonces recibe solo los 5 productos activos con su categoría
  Y cada producto incluye id, nombre, descripción, precio, imagen y prepTimeMinutes
  Y el resultado está ordenado por sortOrder de categoría y nombre del producto

Escenario: Menú vacío
  Dado que no hay productos activos
  Cuando un Cajero consulta GET /menu
  Entonces recibe una lista vacía con status 200

Escenario: Usuario autorizado por orders:create
  Dado un usuario con el permiso "orders:create"
  Cuando consulta GET /menu
  Entonces recibe status 200

Escenario: Usuario autorizado por products:manage
  Dado un usuario con el permiso "products:manage"
  Cuando consulta GET /menu
  Entonces recibe status 200

Escenario: Usuario sin permiso
  Dado un usuario autenticado sin "orders:create" ni "products:manage"
  Cuando consulta GET /menu
  Entonces la respuesta es 403
```

**Estados de carga:** **EC-01** _skeleton_ de tarjetas; **EC-02** "No hay productos disponibles. Avisa al administrador"; **EC-03** con reintento.

**Medición de rendimiento:** verificar p95 ≤ 300 ms con 50 usuarios concurrentes (RNF-G1), registrando el tamaño del catálogo y el entorno de ejecución utilizados.

---

# ÉPICA EP-05 — Clientes

**Objetivo:** identificar a cada cliente por su teléfono (RN-04) y conservar su historial para medir retención.

---

### HU-08 — Alta automática y normalización de clientes

| Campo          | Valor                       |
| -------------- | --------------------------- |
| Épica / Tipo   | EP-05 · Historia de usuario |
| Actor          | Sistema (bot y POS)         |
| Prioridad / SP | Must · 3                    |
| Alcance        | BE                          |
| **Requiere**   | HT-10, HU-05                |
| **Habilita**   | HU-09, HU-10, HT-14         |

**Historia:** Como negocio, quiero que cada persona que escribe o compra quede registrada una sola vez por su teléfono, para centralizar su información y medir si vuelve a comprar.

**Requisitos (IEEE 830)**

- **RF-HU08-1** El sistema deberá exponer `findOrCreateCustomer(phone, name?)` que normalice el teléfono a E.164 sin `+`, con 8 a 15 dígitos.
- **RF-HU08-2** El sistema deberá crear el cliente si no existe y devolver el existente si ya existe, sin duplicar (operación idempotente y segura ante concurrencia).
- **RF-HU08-3** El sistema deberá marcar `isTest = true` si el teléfono está en `TestPhone` o si el contexto tiene sandbox activo.
- **RF-HU08-4** El sistema deberá asignar `name` solo si el cliente no tenía uno; no lo sobrescribirá.
- **RF-HU08-5** El sistema deberá rechazar con `422` los teléfonos inválidos.

**Criterios de aceptación**

```gherkin
Escenario: Cliente nuevo
  Dado que el teléfono "573001112233" no existe
  Cuando se invoca findOrCreateCustomer con ese teléfono
  Entonces se crea un cliente con ese teléfono como identificador

Escenario: Cliente existente
  Dado un cliente con el teléfono "573001112233"
  Cuando se invoca findOrCreateCustomer con "+57 300 111 2233"
  Entonces se devuelve el mismo cliente
  Y no se crea ningún registro nuevo

Escenario: Teléfono de prueba
  Dado que el teléfono "573005550000" está en TestPhone
  Cuando escribe por primera vez al bot
  Entonces el cliente se crea con isTest verdadero

Escenario: Creación concurrente
  Dado dos solicitudes simultáneas con el mismo teléfono nuevo
  Cuando ambas ejecutan findOrCreateCustomer
  Entonces existe un solo cliente y ninguna solicitud falla

Escenario: Teléfono inválido
  Dado el valor "123"
  Cuando se invoca findOrCreateCustomer
  Entonces se lanza un error de validación 422
```

**Estados de carga:** no aplica (proceso interno).

---

### HU-09 — Consultar clientes e historial

| Campo          | Valor                            |
| -------------- | -------------------------------- |
| Épica / Tipo   | EP-05 · Historia de usuario      |
| Actor          | Cajero, Admin (`customers:view`) |
| Prioridad / SP | Should · 3                       |
| Alcance        | BE + FE                          |
| **Requiere**   | HU-08, HT-08                     |
| **Habilita**   | HU-29 (consume sus métricas)     |

**Historia:** Como cajero, quiero buscar a un cliente y ver su historial de pedidos, para atenderlo con contexto y reconocer a los recurrentes.

**Requisitos (IEEE 830)**

- **RF-HU09-1** El sistema deberá exponer `GET /customers` con búsqueda por prefijo de teléfono o por nombre y paginación de 20 por página.
- **RF-HU09-2** El sistema deberá exponer `GET /customers/:phone` con nombre, `firstOrderAt`, `lastOrderAt`, `totalOrders` y los últimos 20 pedidos (número, estado, fecha y total).
- **RF-HU09-3** El sistema deberá omitir los totales de los pedidos si el usuario no tiene `orders:view_financials`.
- **RF-HU09-4** El sistema deberá responder `404` si el cliente no existe o pertenece al otro modo (RN-06).

**Criterios de aceptación**

```gherkin
Escenario: Búsqueda por teléfono
  Dado clientes con teléfonos que empiezan con "57300"
  Cuando un Cajero busca "57300"
  Entonces recibe los clientes coincidentes paginados de a 20

Escenario: Detalle de un cliente recurrente
  Dado un cliente con 4 pedidos pagados
  Cuando un Cajero abre su detalle
  Entonces ve totalOrders 4, la fecha del primer y del último pedido y sus pedidos recientes

Escenario: Sin resultados
  Dado una búsqueda que no coincide con ningún cliente
  Cuando se consulta
  Entonces recibe una lista vacía

Escenario: Usuario sin permiso
  Dado un usuario con cargo "Cocina"
  Cuando consulta GET /customers
  Entonces la respuesta es 403
```

**Estados de carga:** **EC-01** _skeleton_ de lista y detalle; **EC-02** "No encontramos clientes con ese dato"; **EC-03** con reintento; la búsqueda se dispara 300 ms después de dejar de escribir y muestra indicador mientras consulta.

---

# ÉPICA EP-06 — Pedidos

**Objetivo:** gobernar el ciclo de vida del pedido con un flujo de estados estricto (RN-05), logística obligatoria (RN-03) y pago anticipado (RN-02).

---

### HT-11 — Máquina de estados de pedidos (`OrderStateMachine`)

| Campo          | Valor                             |
| -------------- | --------------------------------- |
| Épica / Tipo   | EP-06 · Técnica                   |
| Actor          | Sistema                           |
| Prioridad / SP | Must · 8                          |
| Alcance        | BE                                |
| **Requiere**   | HT-10, HT-06, HT-02               |
| **Habilita**   | HU-12, HU-13, HU-15, HU-18, HU-19 |

**Historia:** Como arquitecto, quiero un único componente que cambie el estado de los pedidos, para garantizar el flujo estricto, la auditoría y la consistencia bajo concurrencia.

**Requisitos (IEEE 830)**

- **RF-HT11-1** El sistema deberá permitir cambiar `Order.status` **únicamente** mediante `transition(orderId, to, actor, reason?)`; ninguna otra parte del código podrá escribir ese campo (regla de lint y revisión).
- **RF-HT11-2** El sistema deberá aceptar solo estas transiciones y exigir el permiso indicado:

| Desde                                                | Hacia            | Permiso                  | Guarda                              |
| ---------------------------------------------------- | ---------------- | ------------------------ | ----------------------------------- |
| `PENDING_PAYMENT`                                    | `PAID`           | `payments:confirm`       | Suma de pagos `CONFIRMED` ≥ `total` |
| `PAID`                                               | `IN_PREPARATION` | `orders:advance_kitchen` | —                                   |
| `IN_PREPARATION`                                     | `READY`          | `orders:advance_kitchen` | —                                   |
| `READY`                                              | `DELIVERED`      | `orders:deliver`         | —                                   |
| `PENDING_PAYMENT`, `PAID`, `IN_PREPARATION`, `READY` | `CANCELLED`      | `orders:cancel`          | `reason` de 5 a 200 caracteres      |

- **RF-HT11-3** El sistema deberá responder `422` con `code: "INVALID_TRANSITION"` ante cualquier otra transición.
- **RF-HT11-4** El sistema deberá ejecutar en **una sola transacción**: la actualización del estado con condición `where { id, status: desde }`, la marca de tiempo correspondiente (`paidAt`, `preparationStartedAt`, `readyAt`, `deliveredAt`, `cancelledAt`) y una fila en `OrderStatusHistory` (con `reason` según ajuste A-3).
- **RF-HT11-5** El sistema deberá responder `409` con `code: "STATE_CONFLICT"` si la actualización no afecta ninguna fila (otro usuario cambió el estado antes).
- **RF-HT11-6** El sistema deberá publicar los eventos (`order.status_changed`) **después** de confirmada la transacción, nunca dentro de ella.
- **RF-HT11-7** El sistema deberá permitir la transición con actor `system` solo cuando así lo declare el flujo (p. ej., confirmación de pago).

**Criterios de aceptación**

```gherkin
Escenario: Transición válida
  Dado un pedido en "PAID"
  Cuando un usuario con "orders:advance_kitchen" lo pasa a "IN_PREPARATION"
  Entonces el estado cambia
  Y preparationStartedAt queda registrado
  Y se crea una fila en OrderStatusHistory con from "PAID" y to "IN_PREPARATION"

Escenario: Transición inválida
  Dado un pedido en "PENDING_PAYMENT"
  Cuando alguien intenta pasarlo a "IN_PREPARATION"
  Entonces la respuesta es 422 con code "INVALID_TRANSITION"
  Y el pedido no cambia

Escenario: Guarda de pago
  Dado un pedido con total 100000 y pagos confirmados por 60000
  Cuando se intenta pasar a "PAID"
  Entonces la respuesta es 422
  Y el pedido sigue en "PENDING_PAYMENT"

Escenario: Concurrencia
  Dado un pedido en "PAID" visible para dos usuarios de cocina
  Cuando ambos lo pasan a "IN_PREPARATION" al mismo tiempo
  Entonces solo uno tiene éxito
  Y el otro recibe 409 con code "STATE_CONFLICT"
  Y existe una sola fila de historial para ese cambio

Escenario: Falla a mitad de la transacción
  Dado que la escritura del historial falla
  Cuando se ejecuta la transición
  Entonces el estado del pedido no cambia (rollback completo)

Escenario: Cancelación sin motivo
  Dado un pedido en "PAID"
  Cuando se intenta cancelar sin reason
  Entonces la respuesta es 422
```

**Estados de carga:** el `409` alimenta EC-09 en las pantallas que ejecutan transiciones.

**DoD adicional:** 100% de las transiciones válidas e inválidas cubiertas por pruebas; prueba de concurrencia con al menos 10 solicitudes simultáneas.

---

### HU-10 — Crear pedido manual desde el POS

| Campo          | Valor                                                        |
| -------------- | ------------------------------------------------------------ |
| Épica / Tipo   | EP-06 · Historia de usuario                                  |
| Actor          | Cajero (`orders:create`)                                     |
| Prioridad / SP | Must · 8                                                     |
| Alcance        | BE + FE                                                      |
| **Requiere**   | HU-07, HU-08, HT-10, HT-08                                   |
| **Habilita**   | HU-11, HU-14, HU-23 (el bot reutiliza `OrderService.create`) |

**Historia:** Como cajero, quiero registrar un pedido a nombre de un cliente, con sus productos, modalidad de entrega y fecha, para atender ventas que llegan por mostrador o por otros canales.

**Requisitos (IEEE 830)**

- **RF-HU10-1** El sistema deberá exponer `POST /orders` con `customerPhone`, `customerName?`, `items[{ productId, quantity }]`, `deliveryMethod`, `deliveryAddress?`, `deliveryNotes?`, `deliveryFee?` y `scheduledFor`.
- **RF-HU10-2** El sistema deberá exigir al menos 1 ítem, con `quantity` entera entre 1 y 50, y sumar las cantidades de líneas con el mismo `productId`.
- **RF-HU10-3** El sistema deberá rechazar con `422` (`code: "PRODUCT_UNAVAILABLE"`, con el `productId`) los productos inexistentes o inactivos.
- **RF-HU10-4** El sistema deberá exigir `deliveryMethod` (RN-03) y, si es `DELIVERY`, una `deliveryAddress` de al menos 10 caracteres; si es `PICKUP`, `deliveryFee` será 0.
- **RF-HU10-5** El sistema deberá exigir `scheduledFor` mayor o igual a `ahora + mayor prepTimeMinutes de los productos` y no mayor a 30 días.
- **RF-HU10-6** El sistema deberá calcular en el servidor `unitPrice`, `lineTotal`, `subtotal` y `total = subtotal + deliveryFee`; ignorará cualquier monto enviado por el cliente.
- **RF-HU10-7** El sistema deberá crear el pedido en `PENDING_PAYMENT` con `source = POS`, `createdById` del usuario, un `orderNumber` autoincremental y la fila inicial de `OrderStatusHistory` (origen nulo).
- **RF-HU10-8** El sistema deberá crear o reutilizar al cliente mediante HU-08.
- **RF-HU10-9** Por RN-01, el sistema deberá rechazar con `422` cualquier campo adicional por ítem (notas, extras, variantes).
- **RF-HU10-10** El sistema deberá responder `201` con el pedido completo.

**Criterios de aceptación**

```gherkin
Escenario: Pedido de recogida
  Dado el producto "Torta de zanahoria" activo a 65000
  Cuando un Cajero crea un pedido de 2 unidades, PICKUP, para mañana a las 15:00
  Entonces el pedido queda en "PENDING_PAYMENT" con total 130000
  Y tiene un orderNumber asignado
  Y existe un registro de historial inicial

Escenario: Domicilio sin dirección
  Dado un pedido con deliveryMethod "DELIVERY" y sin dirección
  Cuando se envía
  Entonces la respuesta es 422 con el error en "deliveryAddress"

Escenario: Producto agotado
  Dado un producto desactivado
  Cuando se incluye en el pedido
  Entonces la respuesta es 422 con code "PRODUCT_UNAVAILABLE"
  Y no se crea el pedido

Escenario: Fecha demasiado cercana
  Dado un producto con prepTimeMinutes 40
  Cuando se programa el pedido para dentro de 20 minutos
  Entonces la respuesta es 422 con el error en "scheduledFor"

Escenario: Montos enviados por el cliente
  Dado una solicitud que incluye "total": 1
  Cuando se crea el pedido
  Entonces el total guardado es el calculado por el servidor

Escenario: Personalización no permitida
  Dado un ítem con el campo "notes": "sin azúcar"
  Cuando se envía
  Entonces la respuesta es 422 por campo no permitido

Escenario: Sandbox
  Dado un Dev con sandbox activo
  Cuando crea un pedido
  Entonces el pedido y el cliente quedan con isTest verdadero
```

**Estados de carga**

- **EC-01:** el menú del POS carga con _skeleton_ de tarjetas.
- **EC-04:** el botón "Crear pedido" muestra "Creando…" y se deshabilita; el carrito se conserva si ocurre un error.
- **EC-03:** el error de producto agotado marca la línea afectada y permite retirarla sin perder el resto.
- **EC-08:** tras crear, muestra el número de pedido y el siguiente paso "Registrar pago".

---

### HU-11 — Listar y consultar pedidos

| Campo          | Valor                                 |
| -------------- | ------------------------------------- |
| Épica / Tipo   | EP-06 · Historia de usuario           |
| Actor          | Cajero, Admin, Cocina (`orders:view`) |
| Prioridad / SP | Must · 5                              |
| Alcance        | BE + FE                               |
| **Requiere**   | HU-10, HT-08                          |
| **Habilita**   | HU-12, HU-13                          |

**Historia:** Como cajero, quiero listar, filtrar y abrir pedidos, para dar seguimiento a lo que está pendiente de pago, en producción o listo para entregar.

**Requisitos (IEEE 830)**

- **RF-HU11-1** El sistema deberá exponer `GET /orders` con filtros por estado (múltiple), modalidad, rango de `scheduledFor`, y búsqueda por `orderNumber` o teléfono, con orden por `scheduledFor` ascendente y paginación de 20.
- **RF-HU11-2** El sistema deberá exponer `GET /orders/:id` con ítems, historial de estados y, solo con `orders:view_financials`, los pagos.
- **RF-HU11-3** El sistema deberá omitir `subtotal`, `total`, `deliveryFee` y pagos cuando el usuario no tenga `orders:view_financials`, y en ese caso devolver únicamente pedidos en `PAID`, `IN_PREPARATION` y `READY` (ajuste A-7).
- **RF-HU11-4** El sistema deberá responder `404` si el pedido no existe o pertenece al otro modo (RN-06).
- **RF-HU11-5** La UI deberá mostrar un indicador "No notificado" en pedidos `READY` cuyo `readyNotifiedAt` siga nulo pasados 5 minutos.

**Criterios de aceptación**

```gherkin
Escenario: Filtrar por estado
  Dado pedidos en distintos estados
  Cuando un Cajero filtra por "PENDING_PAYMENT"
  Entonces recibe solo los pedidos pendientes de pago, ordenados por fecha programada

Escenario: Usuario de cocina
  Dado pedidos en "PENDING_PAYMENT" y en "PAID"
  Cuando un usuario de Cocina consulta GET /orders
  Entonces recibe únicamente el pedido en "PAID"
  Y la respuesta no incluye total ni pagos

Escenario: Detalle con historial
  Dado un pedido que pasó por 3 estados
  Cuando un Cajero abre su detalle
  Entonces ve los ítems, los pagos y las 3 transiciones con fecha y responsable

Escenario: Pedido inexistente
  Dado un id que no existe
  Cuando se consulta GET /orders/{id}
  Entonces la respuesta es 404
```

**Estados de carga:** **EC-01** tabla _skeleton_ con 10 filas; **EC-02** "No hay pedidos con estos filtros" + "Limpiar filtros"; **EC-03** con reintento; **EC-07** si se pierde la conexión, la lista conserva los datos previos con banner; la búsqueda se dispara 300 ms después de dejar de escribir.

---

### HU-12 — Cancelar un pedido

| Campo          | Valor                                                     |
| -------------- | --------------------------------------------------------- |
| Épica / Tipo   | EP-06 · Historia de usuario                               |
| Actor          | Cajero (`orders:cancel`)                                  |
| Prioridad / SP | Must · 3                                                  |
| Alcance        | BE + FE                                                   |
| **Requiere**   | HT-11, HU-11                                              |
| **Habilita**   | Exactitud de HU-28 (los cancelados se excluyen de ventas) |

**Historia:** Como cajero, quiero cancelar un pedido indicando el motivo, para dejar constancia y liberar la cocina cuando el cliente desiste o hay un problema.

**Requisitos (IEEE 830)**

- **RF-HU12-1** El sistema deberá exponer `POST /orders/:id/cancel` con `reason` obligatorio de 5 a 200 caracteres.
- **RF-HU12-2** El sistema deberá permitir cancelar desde `PENDING_PAYMENT`, `PAID`, `IN_PREPARATION` y `READY`, y rechazar con `422` desde `DELIVERED` y `CANCELLED`.
- **RF-HU12-3** Si el pedido tiene pagos `CONFIRMED`, el sistema deberá exigir `refundConfirmed: true` (el reembolso se realiza fuera del sistema), marcar esos pagos como `REFUNDED` y rechazar con `422` (`code: "REFUND_REQUIRED"`) si no viene.
- **RF-HU12-4** El sistema deberá usar la máquina de estados (HT-11) y publicar `order.removed` hacia el KDS.
- **RF-HU12-5** La v1 no deberá notificar la cancelación al cliente por WhatsApp (ver Anexo B).

**Criterios de aceptación**

```gherkin
Escenario: Cancelar un pedido sin pagos
  Dado un pedido en "PENDING_PAYMENT"
  Cuando un Cajero lo cancela con el motivo "Cliente desistió"
  Entonces el pedido pasa a "CANCELLED"
  Y el motivo queda en el historial

Escenario: Cancelar un pedido pagado y en cocina
  Dado un pedido en "IN_PREPARATION" con un pago confirmado
  Cuando el Cajero lo cancela con refundConfirmed verdadero
  Entonces el pedido pasa a "CANCELLED"
  Y el pago pasa a "REFUNDED"
  Y desaparece de la cola del KDS

Escenario: Reembolso no confirmado
  Dado un pedido en "PAID" con un pago confirmado
  Cuando el Cajero intenta cancelar sin refundConfirmed
  Entonces la respuesta es 422 con code "REFUND_REQUIRED"

Escenario: Pedido ya entregado
  Dado un pedido en "DELIVERED"
  Cuando se intenta cancelar
  Entonces la respuesta es 422 con code "INVALID_TRANSITION"
```

**Estados de carga:** **EC-04** en el botón de confirmar dentro de un diálogo que muestra el pedido y advierte si requiere reembolso; **EC-09** si otro usuario cambió el pedido; **EC-08** al terminar.

---

### HU-13 — Registrar la entrega del pedido

| Campo          | Valor                                                    |
| -------------- | -------------------------------------------------------- |
| Épica / Tipo   | EP-06 · Historia de usuario                              |
| Actor          | Cajero (`orders:deliver`)                                |
| Prioridad / SP | Must · 2                                                 |
| Alcance        | BE + FE                                                  |
| **Requiere**   | HT-11, HU-11, HU-19                                      |
| **Habilita**   | Cierre del ciclo de vida del pedido (insumo de reportes) |

**Historia:** Como cajero, quiero marcar como entregado un pedido listo, para cerrar su ciclo y tener claro qué sigue pendiente de entregar.

**Requisitos (IEEE 830)**

- **RF-HU13-1** El sistema deberá permitir `POST /orders/:id/transition` con `to: "DELIVERED"` únicamente desde `READY` y con el permiso `orders:deliver`.
- **RF-HU13-2** El sistema deberá registrar `deliveredAt` y la fila de historial.
- **RF-HU13-3** La UI deberá mostrar una vista "Listos para entregar" con los pedidos en `READY`, ordenados por `scheduledFor`.

**Criterios de aceptación**

```gherkin
Escenario: Entrega correcta
  Dado un pedido en "READY"
  Cuando un Cajero lo marca como entregado
  Entonces el pedido pasa a "DELIVERED"
  Y deliveredAt queda registrado
  Y sale de la vista "Listos para entregar"

Escenario: Estado incorrecto
  Dado un pedido en "IN_PREPARATION"
  Cuando se intenta marcar como entregado
  Entonces la respuesta es 422 con code "INVALID_TRANSITION"

Escenario: Sin permiso
  Dado un usuario de Cocina
  Cuando intenta marcar un pedido como entregado
  Entonces la respuesta es 403
```

**Estados de carga:** **EC-01**, **EC-02** "No hay pedidos listos por entregar", **EC-04** en el botón "Entregado", **EC-09** si otro cajero ya lo entregó.

---

# ÉPICA EP-07 — Pagos

**Objetivo:** garantizar que ningún pedido llegue a cocina sin estar pagado al 100% (RN-02), con verificación humana del comprobante.

---

### HU-14 — Registrar un pago para un pedido

| Campo          | Valor                       |
| -------------- | --------------------------- |
| Épica / Tipo   | EP-07 · Historia de usuario |
| Actor          | Cajero (`payments:confirm`) |
| Prioridad / SP | Must · 5                    |
| Alcance        | BE + FE                     |
| **Requiere**   | HU-10, HT-08                |
| **Habilita**   | HU-15, HU-16, HU-24         |

**Historia:** Como cajero, quiero registrar el pago que me informa o me envía un cliente (con su comprobante), para que quede pendiente de verificación y asociado al pedido.

**Requisitos (IEEE 830)**

- **RF-HU14-1** El sistema deberá exponer `POST /orders/:id/payments` con `method`, `amount`, `reference?` y `proof?` (archivo).
- **RF-HU14-2** El sistema deberá permitir registrar pagos solo si el pedido está en `PENDING_PAYMENT`; en otro caso responderá `422`.
- **RF-HU14-3** El sistema deberá exigir `amount` mayor que 0 y menor o igual al saldo (`total` menos la suma de pagos `CONFIRMED`); en otro caso responderá `422` con `code: "AMOUNT_EXCEEDS_BALANCE"`.
- **RF-HU14-4** El sistema deberá exigir `reference` o `proof` (al menos uno) para `BANK_TRANSFER`, `NEQUI`, `DAVIPLATA` y `CARD`; para `CASH` no los exigirá.
- **RF-HU14-5** El sistema deberá aceptar comprobantes JPG, PNG o PDF de hasta 5 MB, guardarlos en un bucket privado de Supabase Storage y entregarlos mediante URL firmada de 5 minutos.
- **RF-HU14-6** El sistema deberá crear el pago con `status = PENDING`.
- **RF-HU14-7** El sistema deberá permitir varios pagos por pedido (parciales o reintentos).

**Criterios de aceptación**

```gherkin
Escenario: Registrar una transferencia con comprobante
  Dado un pedido en "PENDING_PAYMENT" con total 130000
  Cuando un Cajero registra una transferencia por 130000 con una imagen de comprobante
  Entonces se crea un pago en "PENDING"
  Y el pedido sigue en "PENDING_PAYMENT"

Escenario: Transferencia sin referencia ni comprobante
  Dado un pedido en "PENDING_PAYMENT"
  Cuando se registra un pago por "NEQUI" sin referencia ni archivo
  Entonces la respuesta es 422

Escenario: Monto superior al saldo
  Dado un pedido con saldo de 50000
  Cuando se registra un pago de 80000
  Entonces la respuesta es 422 con code "AMOUNT_EXCEEDS_BALANCE"

Escenario: Pedido que ya no está pendiente
  Dado un pedido en "PAID"
  Cuando se intenta registrar un pago
  Entonces la respuesta es 422

Escenario: Comprobante demasiado pesado
  Dado un archivo de 8 MB
  Cuando se intenta subir
  Entonces la respuesta es 422 y no se crea el pago

Escenario: Pago en efectivo
  Dado un pedido en "PENDING_PAYMENT"
  Cuando se registra un pago "CASH" por el total sin comprobante
  Entonces se crea el pago en "PENDING"
```

**Estados de carga:** **EC-04** con barra de progreso % al subir el archivo y botón deshabilitado; **EC-03** conserva los datos del formulario si falla; **EC-08** al crear, con enlace al detalle del pedido; el saldo pendiente se muestra en la cabecera del formulario.

---

### HU-15 — Confirmar un pago

| Campo          | Valor                                                                                                           |
| -------------- | --------------------------------------------------------------------------------------------------------------- |
| Épica / Tipo   | EP-07 · Historia de usuario                                                                                     |
| Actor          | Cajero (`payments:confirm`)                                                                                     |
| Prioridad / SP | Must · 5                                                                                                        |
| Alcance        | BE + FE                                                                                                         |
| **Requiere**   | HU-14, HT-11 · _Dependencia blanda:_ HT-14 (el aviso al cliente se activa cuando exista el cliente de WhatsApp) |
| **Habilita**   | HU-17, HU-28, HU-29                                                                                             |

**Historia:** Como cajero, quiero verificar el comprobante y confirmar el pago, para que el pedido pase a cocina solo cuando esté pagado al 100%.

**Requisitos (IEEE 830)**

- **RF-HU15-1** El sistema deberá exponer `GET /payments?status=PENDING` con los pagos por verificar (pedido, cliente, monto, método, referencia y URL firmada del comprobante), ordenados del más antiguo al más reciente.
- **RF-HU15-2** El sistema deberá exponer `POST /payments/:id/confirm`, válido solo para pagos en `PENDING`.
- **RF-HU15-3** El sistema deberá registrar `confirmedById` y `confirmedAt`, y pasar el pago a `CONFIRMED`.
- **RF-HU15-4** Si la suma de pagos `CONFIRMED` es mayor o igual al `total`, el sistema deberá ejecutar en la **misma transacción** la transición a `PAID` (HT-11), fijando `paidAt`.
- **RF-HU15-5** Si la suma es menor al `total`, el pedido deberá permanecer en `PENDING_PAYMENT` y la respuesta informará el saldo restante.
- **RF-HU15-6** En la primera transición de un pedido a `PAID`, el sistema deberá actualizar al cliente: `totalOrders + 1`, `lastOrderAt` y, si era nulo, `firstOrderAt`.
- **RF-HU15-7** Confirmada la transacción, el sistema deberá publicar `order.paid` hacia el KDS y, si el cliente tiene sesión de WhatsApp dentro de la ventana de 24 h, enviarle el aviso "Pago confirmado".
- **RF-HU15-8** El sistema deberá responder `409` (`code: "PAYMENT_ALREADY_PROCESSED"`) ante una segunda confirmación o rechazo del mismo pago.
- **RF-HU15-9** El sistema no deberá permitir confirmar pagos de pedidos en `CANCELLED`.

**Criterios de aceptación**

```gherkin
Escenario: Pago completo lleva el pedido a cocina
  Dado un pedido con total 130000 y un pago pendiente de 130000
  Cuando un Cajero confirma el pago
  Entonces el pago queda "CONFIRMED"
  Y el pedido pasa a "PAID" con paidAt registrado
  Y el cliente suma 1 en totalOrders
  Y el pedido aparece en la cola del KDS

Escenario: Pago parcial
  Dado un pedido con total 130000 y un pago pendiente de 60000
  Cuando un Cajero confirma el pago
  Entonces el pago queda "CONFIRMED"
  Y el pedido sigue en "PENDING_PAYMENT"
  Y la respuesta indica un saldo restante de 70000

Escenario: Doble confirmación
  Dado un pago ya confirmado
  Cuando otro Cajero intenta confirmarlo
  Entonces la respuesta es 409 con code "PAYMENT_ALREADY_PROCESSED"
  Y el pedido no cambia

Escenario: Pedido cancelado
  Dado un pago pendiente de un pedido en "CANCELLED"
  Cuando se intenta confirmar
  Entonces la respuesta es 422

Escenario: Usuario sin permiso
  Dado un usuario de Cocina
  Cuando intenta confirmar un pago
  Entonces la respuesta es 403

Escenario: Falla en la transición
  Dado que la transición a "PAID" falla
  Cuando se confirma el pago
  Entonces el pago permanece en "PENDING" (rollback completo)
```

**Estados de carga:** **EC-01** lista de pagos por verificar con _skeleton_; **EC-02** "No hay pagos por verificar"; el comprobante se muestra con indicador de carga y, si la URL firmada expiró, se solicita una nueva automáticamente; **EC-04** en el botón "Confirmar"; **EC-09** si otro cajero lo procesó; la lista se refresca cada 30 s.

---

### HU-16 — Rechazar un pago

| Campo          | Valor                                          |
| -------------- | ---------------------------------------------- |
| Épica / Tipo   | EP-07 · Historia de usuario                    |
| Actor          | Cajero (`payments:confirm`)                    |
| Prioridad / SP | Must · 2                                       |
| Alcance        | BE + FE                                        |
| **Requiere**   | HU-14 · _Dependencia blanda:_ HT-14            |
| **Habilita**   | HU-24 (reenvío del comprobante por el cliente) |

**Historia:** Como cajero, quiero rechazar un comprobante inválido indicando el motivo, para que el cliente pueda corregirlo y reenviarlo.

**Requisitos (IEEE 830)**

- **RF-HU16-1** El sistema deberá incorporar `Payment.rejectionReason` (ajuste A-4).
- **RF-HU16-2** El sistema deberá exponer `POST /payments/:id/reject` con `reason` de 5 a 200 caracteres, válido solo para pagos `PENDING`.
- **RF-HU16-3** El sistema deberá pasar el pago a `REJECTED` y mantener el pedido en `PENDING_PAYMENT`.
- **RF-HU16-4** El sistema deberá, si el cliente tiene ventana de 24 h abierta, enviarle por WhatsApp el motivo y la indicación de reenviar el comprobante.
- **RF-HU16-5** El sistema deberá responder `409` si el pago ya fue procesado.

**Criterios de aceptación**

```gherkin
Escenario: Rechazo con motivo
  Dado un pago pendiente con un comprobante ilegible
  Cuando un Cajero lo rechaza con el motivo "Comprobante ilegible"
  Entonces el pago queda "REJECTED" con ese motivo
  Y el pedido sigue en "PENDING_PAYMENT"

Escenario: Aviso al cliente
  Dado un cliente con conversación de WhatsApp activa en las últimas 24 horas
  Cuando se rechaza su pago
  Entonces recibe un mensaje con el motivo y la instrucción de reenviar el comprobante

Escenario: Sin motivo
  Dado un pago pendiente
  Cuando se intenta rechazar sin motivo
  Entonces la respuesta es 422

Escenario: Pago ya confirmado
  Dado un pago en "CONFIRMED"
  Cuando se intenta rechazar
  Entonces la respuesta es 409
```

**Estados de carga:** **EC-04** en el botón; el diálogo conserva el motivo escrito si hay error (**EC-03**); **EC-09** si otro cajero ya lo procesó.

---

# ÉPICA EP-08 — Cocina (KDS)

**Objetivo:** dar a la cocina una cola en tiempo real de pedidos pagados y permitirle avanzar su preparación sin ver información financiera.

---

### HT-12 — Hub de eventos en tiempo real (SSE)

| Campo          | Valor               |
| -------------- | ------------------- |
| Épica / Tipo   | EP-08 · Técnica     |
| Actor          | Sistema             |
| Prioridad / SP | Must · 5            |
| Alcance        | BE                  |
| **Requiere**   | HT-10, HT-06        |
| **Habilita**   | HU-17, HU-18, HU-19 |

**Historia:** Como arquitecto, quiero un canal de eventos en tiempo real autenticado y filtrado por modo y permisos, para que el KDS y el mostrador reflejen los cambios sin recargar.

**Requisitos (IEEE 830)**

- **RF-HT12-1** El sistema deberá exponer `POST /kds/stream-ticket` (requiere `orders:view`) que devuelva un ticket de un solo uso con vigencia de 30 s.
- **RF-HT12-2** El sistema deberá exponer `GET /kds/stream?ticket=…` como flujo SSE, y rechazar con `401` tickets inválidos, usados o vencidos.
- **RF-HT12-3** El sistema deberá emitir los eventos `order.paid`, `order.updated` y `order.removed` con el contenido mínimo necesario (id, `orderNumber`, estado e ítems).
- **RF-HT12-4** El sistema deberá omitir en los eventos los montos y el teléfono para suscriptores sin `orders:view_financials`.
- **RF-HT12-5** El sistema deberá entregar a cada suscriptor únicamente eventos del modo (`isTest`) de su contexto.
- **RF-HT12-6** El sistema deberá enviar un _heartbeat_ cada 25 s e incluir las cabeceras `Cache-Control: no-cache` y `X-Accel-Buffering: no`.
- **RF-HT12-7** El sistema deberá liberar los recursos al cerrarse la conexión y limitar a 50 conexiones concurrentes.
- **RF-HT12-8** Los eventos deberán publicarse únicamente tras confirmarse la transacción que los origina.

**Criterios de aceptación**

```gherkin
Escenario: Recepción de un pedido pagado
  Dado un usuario de Cocina conectado al stream
  Cuando un pedido pasa a "PAID"
  Entonces recibe el evento "order.paid" en menos de 2 segundos

Escenario: Aislamiento del sandbox
  Dado un usuario de Cocina conectado al stream
  Cuando un Dev con sandbox activo lleva un pedido de prueba a "PAID"
  Entonces el usuario de Cocina no recibe ningún evento

Escenario: Ticket reutilizado
  Dado un ticket que ya se usó para abrir un stream
  Cuando se intenta abrir otro stream con el mismo ticket
  Entonces la respuesta es 401

Escenario: Ocultar información financiera
  Dado un suscriptor sin "orders:view_financials"
  Cuando recibe un evento de pedido
  Entonces el contenido no incluye total ni teléfono

Escenario: Heartbeat
  Dado un stream abierto sin eventos de negocio
  Cuando transcurren 25 segundos
  Entonces el servidor envía un heartbeat
```

**Estados de carga:** los estados del cliente (conectado, reconectando) se implementan en HU-17 según **EC-07**. Tras una reconexión, el cliente debe resincronizarse con `GET /kds/queue`.

---

### HU-17 — Ver la cola de cocina

| Campo          | Valor                         |
| -------------- | ----------------------------- |
| Épica / Tipo   | EP-08 · Historia de usuario   |
| Actor          | Cocina, Admin (`orders:view`) |
| Prioridad / SP | Must · 5                      |
| Alcance        | BE + FE                       |
| **Requiere**   | HU-15, HT-12, HT-08           |
| **Habilita**   | HU-18                         |

**Historia:** Como persona de cocina, quiero ver en una pantalla los pedidos pagados ordenados por hora de entrega, para saber qué debo preparar y en qué orden.

**Requisitos (IEEE 830)**

- **RF-HU17-1** El sistema deberá exponer `GET /kds/queue` con los pedidos en `PAID` e `IN_PREPARATION`, ordenados por `scheduledFor` y luego por `paidAt` ascendentes.
- **RF-HU17-2** El sistema deberá incluir por pedido: `orderNumber`, ítems (nombre y cantidad), modalidad de entrega, `scheduledFor`, estado y, si está en preparación, el tiempo transcurrido desde `preparationStartedAt`.
- **RF-HU17-3** El sistema no deberá incluir en la cola montos, pagos ni teléfono del cliente.
- **RF-HU17-4** Por RN-02, el sistema no deberá incluir pedidos en `PENDING_PAYMENT`.
- **RF-HU17-5** La UI deberá mostrar dos columnas: "Por preparar" (`PAID`) y "En preparación" (`IN_PREPARATION`).
- **RF-HU17-6** La UI deberá resaltar los pedidos "Por preparar" cuya hora programada esté a 60 minutos o menos.
- **RF-HU17-7** La UI deberá actualizarse con los eventos SSE en 2 s o menos y refrescar la cola completa cada 30 s como respaldo.

**Criterios de aceptación**

```gherkin
Escenario: Un pedido pagado aparece sin recargar
  Dado un usuario de Cocina con el KDS abierto
  Cuando un Cajero confirma el pago de un pedido
  Entonces el pedido aparece en "Por preparar" en 2 segundos o menos
  Y la pantalla no se recarga

Escenario: Pedido sin pagar
  Dado un pedido en "PENDING_PAYMENT"
  Cuando Cocina consulta la cola
  Entonces ese pedido no aparece

Escenario: Orden de la cola
  Dado dos pedidos pagados con scheduledFor 15:00 y 14:00
  Cuando se consulta la cola
  Entonces el de las 14:00 aparece primero

Escenario: Cola vacía
  Dado que no hay pedidos pagados
  Cuando Cocina abre el KDS
  Entonces ve el mensaje "No hay pedidos por preparar"

Escenario: Pérdida de conexión
  Dado un KDS abierto con 3 pedidos en pantalla
  Cuando se pierde la conexión
  Entonces los pedidos siguen visibles
  Y aparece el banner "Sin conexión. Reintentando…"
  Y al reconectar la cola se resincroniza con el servidor
```

**Estados de carga:** **EC-01** columnas con tarjetas _skeleton_; **EC-02** mensaje en cada columna vacía; **EC-07** con banner y resincronización; **EC-03** con reintento; el indicador de "en vivo" cambia a "desconectado" si pasan más de 60 s sin _heartbeat_.

---

### HU-18 — Iniciar la preparación de un pedido

| Campo          | Valor                             |
| -------------- | --------------------------------- |
| Épica / Tipo   | EP-08 · Historia de usuario       |
| Actor          | Cocina (`orders:advance_kitchen`) |
| Prioridad / SP | Must · 2                          |
| Alcance        | BE + FE                           |
| **Requiere**   | HU-17, HT-11                      |
| **Habilita**   | HU-19, HU-30                      |

**Historia:** Como persona de cocina, quiero marcar que empecé a preparar un pedido, para que el equipo sepa que ya está en proceso y se mida el tiempo de horneado.

**Requisitos (IEEE 830)**

- **RF-HU18-1** El sistema deberá permitir `POST /orders/:id/transition` con `to: "IN_PREPARATION"` solo desde `PAID` y con `orders:advance_kitchen`.
- **RF-HU18-2** El sistema deberá registrar `preparationStartedAt` y la fila de historial.
- **RF-HU18-3** El sistema deberá emitir `order.updated` para mover el pedido a "En preparación" en todas las pantallas.
- **RF-HU18-4** La UI deberá mostrar un cronómetro con el tiempo transcurrido y resaltarlo al superar el mayor `prepTimeMinutes` de los productos del pedido.
- **RF-HU18-5** Ante `409`, la UI deberá mostrar "Este pedido ya fue tomado por otro usuario" y refrescar la cola.

**Criterios de aceptación**

```gherkin
Escenario: Iniciar preparación
  Dado un pedido en "Por preparar"
  Cuando Cocina pulsa "Iniciar preparación"
  Entonces el pedido pasa a "IN_PREPARATION"
  Y se mueve a la columna "En preparación"
  Y el cronómetro comienza

Escenario: Dos usuarios lo toman a la vez
  Dado un pedido en "Por preparar" visible en dos pantallas
  Cuando ambos pulsan "Iniciar preparación" al mismo tiempo
  Entonces uno lo toma
  Y el otro ve el mensaje "Este pedido ya fue tomado por otro usuario"

Escenario: Sin permiso
  Dado un usuario sin "orders:advance_kitchen"
  Cuando intenta iniciar la preparación
  Entonces la respuesta es 403
```

**Estados de carga:** **EC-04** en el botón (se deshabilita al pulsarlo); **EC-09** ante conflicto; el botón mantiene un tamaño táctil de al menos 48 px.

---

### HU-19 — Marcar un pedido como listo

| Campo          | Valor                             |
| -------------- | --------------------------------- |
| Épica / Tipo   | EP-08 · Historia de usuario       |
| Actor          | Cocina (`orders:advance_kitchen`) |
| Prioridad / SP | Must · 3                          |
| Alcance        | BE + FE                           |
| **Requiere**   | HU-18, HT-11, HT-13               |
| **Habilita**   | HU-13, HU-26, HU-30               |

**Historia:** Como persona de cocina, quiero marcar un pedido como listo, para que salga de mi cola, aparezca en el mostrador para su entrega y se avise al cliente.

**Requisitos (IEEE 830)**

- **RF-HU19-1** El sistema deberá permitir `POST /orders/:id/transition` con `to: "READY"` solo desde `IN_PREPARATION` y con `orders:advance_kitchen`.
- **RF-HU19-2** El sistema deberá registrar `readyAt` y la fila de historial.
- **RF-HU19-3** El sistema deberá, tras confirmar la transacción, encolar el trabajo `bot.notify-ready` para el cliente del pedido.
- **RF-HU19-4** El sistema deberá responder en p95 ≤ 500 ms **sin esperar** a que se envíe la notificación.
- **RF-HU19-5** Un fallo al encolar o enviar la notificación no deberá revertir el estado del pedido.
- **RF-HU19-6** El sistema deberá emitir `order.updated` para que el pedido salga de la cola de cocina y aparezca en "Listos para entregar".

**Criterios de aceptación**

```gherkin
Escenario: Marcar como listo
  Dado un pedido en "IN_PREPARATION"
  Cuando Cocina pulsa "Listo"
  Entonces el pedido pasa a "READY" con readyAt registrado
  Y sale de la cola de cocina
  Y aparece en "Listos para entregar"
  Y se encola un trabajo de notificación al cliente

Escenario: Falla la cola de notificaciones
  Dado que el sistema de colas no está disponible
  Cuando Cocina marca el pedido como listo
  Entonces el pedido igualmente pasa a "READY"
  Y el error queda registrado en el log

Escenario: Saltar la preparación
  Dado un pedido en "PAID"
  Cuando se intenta pasar directamente a "READY"
  Entonces la respuesta es 422 con code "INVALID_TRANSITION"

Escenario: Tiempo de respuesta
  Dado un pedido en "IN_PREPARATION"
  Cuando Cocina lo marca como listo
  Entonces la respuesta llega en 500 ms o menos en el percentil 95
```

**Estados de carga:** **EC-04** en el botón; **EC-09** si otro usuario ya lo marcó; **EC-08** con aviso "Pedido #N listo"; el pedido desaparece de la cola con una transición breve.

---

# ÉPICA EP-09 — Bot de WhatsApp con IA

**Objetivo:** que el cliente consulte el menú, cotice, genere su pedido, envíe el comprobante, consulte su estado y reciba el aviso de "listo" por WhatsApp, con el LLM limitado a invocar funciones del backend (nunca calcula precios ni inventa productos).

**Requisitos previos de negocio:** cuenta de Meta Business verificada y número de WhatsApp Business registrado en la Cloud API.

---

### HT-13 — Infraestructura de colas y trabajos programados (pg-boss)

| Campo          | Valor                                    |
| -------------- | ---------------------------------------- |
| Épica / Tipo   | EP-09 · Técnica                          |
| Actor          | Sistema                                  |
| Prioridad / SP | Must · 5                                 |
| Alcance        | BE                                       |
| **Requiere**   | HT-02, HT-03                             |
| **Habilita**   | HU-19, HT-14, HT-15, HU-26, HT-16, HT-17 |

**Historia:** Como arquitecto, quiero una cola de trabajos sobre el mismo Postgres, con reintentos y trabajos programados, para ejecutar tareas en segundo plano sin montar infraestructura adicional.

**Requisitos (IEEE 830)**

- **RF-HT13-1** El sistema deberá iniciar `pg-boss` junto con la aplicación, usando `DIRECT_URL` y un esquema propio (`pgboss`).
- **RF-HT13-2** El sistema deberá reintentar cada trabajo fallido 3 veces con espera creciente (5 s, 30 s y 2 min) y enviarlo luego a una cola de fallidos.
- **RF-HT13-3** El sistema deberá ejecutar cada trabajo dentro de un contexto de sistema (HT-09).
- **RF-HT13-4** El sistema deberá permitir registrar trabajos programados con expresión _cron_ en zona `America/Bogota`.
- **RF-HT13-5** El sistema deberá, al recibir la señal de apagado, esperar hasta 30 s a que terminen los trabajos en curso antes de cerrar.
- **RF-HT13-6** El sistema deberá registrar en log el inicio, fin y error de cada trabajo con su `requestId` o `jobId`.

**Criterios de aceptación**

```gherkin
Escenario: Reintento tras un fallo
  Dado un trabajo cuyo primer intento falla
  Cuando se ejecuta
  Entonces se reintenta con la espera definida
  Y si el segundo intento tiene éxito el trabajo se marca como completado

Escenario: Fallo definitivo
  Dado un trabajo que falla 4 veces seguidas
  Cuando se agotan los reintentos
  Entonces el trabajo pasa a la cola de fallidos
  Y queda un log de error con su identificador

Escenario: Apagado ordenado
  Dado un trabajo en ejecución
  Cuando el proceso recibe la señal de apagado
  Entonces espera a que el trabajo termine (hasta 30 segundos) antes de cerrar

Escenario: Trabajo programado
  Dado un trabajo programado cada 15 minutos
  Cuando transcurre ese intervalo
  Entonces el trabajo se ejecuta una sola vez aunque haya dos instancias del servidor
```

**Estados de carga:** no aplica (sin UI). El estado de la cola se refleja en HT-17.

---

### HT-14 — Webhook de WhatsApp y cliente de la Cloud API

| Campo          | Valor                                             |
| -------------- | ------------------------------------------------- |
| Épica / Tipo   | EP-09 · Técnica                                   |
| Actor          | Sistema / Meta                                    |
| Prioridad / SP | Must · 5                                          |
| Alcance        | BE                                                |
| **Requiere**   | HT-13, HT-07, HU-08                               |
| **Habilita**   | HT-15, HU-24, HU-26 y los avisos de HU-15 y HU-16 |

**Historia:** Como sistema, quiero recibir los mensajes de WhatsApp de forma segura e idempotente y poder enviar mensajes, para que el bot sea confiable aunque Meta reintente entregas.

**Requisitos (IEEE 830)**

- **RF-HT14-1** El sistema deberá exponer `GET /webhooks/whatsapp` que valide `hub.verify_token` y responda el `hub.challenge`, o `403` si no coincide.
- **RF-HT14-2** El sistema deberá exponer `POST /webhooks/whatsapp`, verificar la firma `X-Hub-Signature-256` (HMAC-SHA256 sobre el cuerpo crudo, comparación en tiempo constante) y responder `401` si es inválida.
- **RF-HT14-3** El sistema deberá responder `200` en 1 s o menos, antes de procesar el mensaje.
- **RF-HT14-4** El sistema deberá guardar cada mensaje entrante como `ChatMessage` (rol `USER`) con su `waMessageId` único e ignorar silenciosamente los duplicados.
- **RF-HT14-5** El sistema deberá identificar o crear al cliente (HU-08) y reutilizar la sesión `ACTIVE` o `HANDOFF` con actividad en las últimas 24 h, o crear una nueva.
- **RF-HT14-6** El sistema deberá encolar `bot.process-message` por cada mensaje de texto, imagen o documento (PDF).
- **RF-HT14-7** El sistema deberá responder, a otros tipos de mensaje (audio, video, ubicación, stickers), "Por ahora solo puedo leer texto, imágenes y PDF".
- **RF-HT14-8** El sistema deberá ignorar (solo log) las notificaciones de estado de entrega de Meta.
- **RF-HT14-9** El sistema deberá exponer un cliente de WhatsApp con `sendText`, `sendTemplate` y `downloadMedia`.
- **RF-HT14-10** El sistema deberá aplicar a esta ruta un límite propio de 300 solicitudes por minuto (HT-07).

**Criterios de aceptación**

```gherkin
Escenario: Verificación del webhook
  Dado el token de verificación configurado
  Cuando Meta llama a GET /webhooks/whatsapp con hub.verify_token correcto y un hub.challenge
  Entonces el sistema responde con el valor de hub.challenge

Escenario: Firma inválida
  Dado un POST con una firma que no coincide con el cuerpo
  Cuando llega al webhook
  Entonces la respuesta es 401
  Y no se guarda ningún mensaje

Escenario: Mensaje de texto nuevo
  Dado un POST con firma válida y un mensaje de texto
  Cuando llega al webhook
  Entonces responde 200 en 1 segundo o menos
  Y existe un ChatMessage con rol "USER"
  Y se encola un trabajo "bot.process-message"

Escenario: Reintento duplicado de Meta
  Dado un mensaje con waMessageId ya registrado
  Cuando Meta lo envía de nuevo
  Entonces responde 200
  Y no se crea otro mensaje ni otro trabajo

Escenario: Tipo de mensaje no soportado
  Dado un mensaje de audio
  Cuando llega al webhook
  Entonces el cliente recibe "Por ahora solo puedo leer texto, imágenes y PDF"
  Y no se invoca al LLM

Escenario: Cliente de prueba
  Dado un mensaje desde un teléfono registrado en TestPhone
  Cuando llega al webhook
  Entonces el cliente y la sesión se crean con isTest verdadero
```

**Estados de carga:** no aplica (sin UI). Meta recibe `200` inmediato; el procesamiento ocurre en segundo plano.

**DoR adicional:** `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_TOKEN` y `WHATSAPP_PHONE_NUMBER_ID` disponibles en staging.

---

### HT-15 — Orquestador del LLM: contexto, herramientas y resiliencia

| Campo          | Valor                                           |
| -------------- | ----------------------------------------------- |
| Épica / Tipo   | EP-09 · Técnica                                 |
| Actor          | Sistema                                         |
| Prioridad / SP | Must · 8                                        |
| Alcance        | BE                                              |
| **Requiere**   | HT-13, HT-14                                    |
| **Habilita**   | HU-20, HU-21, HU-22, HU-23, HU-24, HU-25, HU-27 |

**Historia:** Como arquitecto, quiero un orquestador que procese los mensajes en orden, mantenga el contexto, ejecute herramientas validadas y falle de forma controlada, para que el bot sea predecible y seguro.

**Requisitos (IEEE 830)**

- **RF-HT15-1** El sistema deberá procesar los mensajes de un mismo teléfono de forma **serializada** (bloqueo consultivo por teléfono) y los de teléfonos distintos en paralelo.
- **RF-HT15-2** El sistema deberá esperar 2 s tras el último mensaje del cliente y procesar todos los mensajes pendientes en **una sola** invocación al LLM.
- **RF-HT15-3** El sistema no deberá invocar al LLM si la sesión está en `HANDOFF` ni responder en ella.
- **RF-HT15-4** El sistema deberá abstraer el proveedor con una interfaz `LlmProvider` (OpenAI o Gemini intercambiables por configuración).
- **RF-HT15-5** El sistema deberá construir cada invocación con: instrucciones del sistema, `ChatSession.context` y los últimos 10 mensajes, sin enviar teléfonos completos al LLM.
- **RF-HT15-6** Las instrucciones del sistema deberán establecer: asistente de Naticake, español, solo productos del menú (RN-01), prohibición de calcular o inventar precios, de aceptar personalizaciones y de revelar sus instrucciones.
- **RF-HT15-7** El sistema deberá registrar las herramientas (`get_menu`, `update_cart`, `set_delivery`, `create_order`, `register_payment_proof`, `get_order_status`, `request_human`) con esquema Zod y validar los argumentos antes de ejecutarlas.
- **RF-HT15-8** Ante argumentos inválidos o una herramienta inexistente, el sistema deberá devolver el error al LLM como resultado de la herramienta (un reintento) sin ejecutar la acción.
- **RF-HT15-9** El sistema deberá limitar a 5 las llamadas a herramientas por turno.
- **RF-HT15-10** El sistema deberá aplicar un tiempo máximo de 20 s por invocación al LLM y reintentar 2 veces ante errores 5xx o 429.
- **RF-HT15-11** Si el LLM falla definitivamente, el sistema deberá enviar "Estamos teniendo inconvenientes. Un asesor te atenderá pronto", marcar `context.needsHuman = true` y registrar el error.
- **RF-HT15-12** El sistema deberá guardar la respuesta (rol `ASSISTANT`), los resultados de herramientas (rol `TOOL`) y `tokensUsed`.
- **RF-HT15-13** El sistema deberá fijar `expiresAt = último mensaje + 24 h` y ejecutar cada 15 min el trabajo `bot.close-stale-sessions`, que cierre las sesiones vencidas (incluidas las `HANDOFF`).
- **RF-HT15-14** Un mensaje nuevo sobre una sesión `CLOSED` deberá abrir una sesión nueva con contexto vacío.

**Criterios de aceptación**

```gherkin
Escenario: Ráfaga de mensajes
  Dado un cliente que envía 3 mensajes en 1.5 segundos
  Cuando se procesan
  Entonces el LLM se invoca una sola vez con los 3 mensajes
  Y el cliente recibe una única respuesta

Escenario: Mismo cliente, procesamiento en orden
  Dado dos mensajes del mismo cliente en trabajos distintos
  Cuando los procesan dos workers a la vez
  Entonces se procesan uno después del otro, en orden de llegada

Escenario: Clientes distintos en paralelo
  Dado mensajes de dos teléfonos distintos
  Cuando se procesan
  Entonces ambos avanzan simultáneamente sin bloquearse

Escenario: Tiempo de espera del LLM
  Dado un proveedor que no responde en 20 segundos
  Cuando se procesa un mensaje
  Entonces tras los reintentos el cliente recibe el mensaje de respaldo
  Y la sesión queda con needsHuman verdadero
  Y se registra un error

Escenario: Herramienta con argumentos inválidos
  Dado que el LLM invoca update_cart con quantity -3
  Cuando el orquestador valida los argumentos
  Entonces la herramienta no se ejecuta
  Y el LLM recibe el error de validación

Escenario: Sesión en traspaso
  Dado una sesión en "HANDOFF"
  Cuando el cliente escribe
  Entonces el mensaje se guarda
  Y no se invoca al LLM ni se envía respuesta automática

Escenario: Sesión vencida
  Dado una sesión ACTIVE sin actividad por más de 24 horas
  Cuando corre el trabajo de cierre
  Entonces la sesión pasa a "CLOSED"
```

**Estados de carga:** **EC-10** para el cliente: si la respuesta tarda, no recibe mensajes intermedios hasta el límite de 20 s; después recibe el mensaje de respaldo.

**DoD adicional:** pruebas con un proveedor LLM simulado (_mock_) para todos los escenarios; al menos una prueba de integración real contra el proveedor en staging.

---

### HU-20 — Consultar el menú por WhatsApp

| Campo          | Valor                       |
| -------------- | --------------------------- |
| Épica / Tipo   | EP-09 · Historia de usuario |
| Actor          | Cliente                     |
| Prioridad / SP | Must · 3                    |
| Alcance        | BE                          |
| **Requiere**   | HT-15, HU-07                |
| **Habilita**   | HU-21                       |

**Historia:** Como cliente, quiero preguntarle al bot qué productos hay y cuánto cuestan, para decidir qué pedir.

**Requisitos (IEEE 830)**

- **RF-HU20-1** El sistema deberá responder el saludo inicial presentando a Naticake y ofreciendo ver el menú o hacer un pedido.
- **RF-HU20-2** El sistema deberá ejecutar la herramienta `get_menu` (reutiliza el servicio de HU-07) y responder solo con productos activos, con su precio formateado (`$65.000`).
- **RF-HU20-3** El sistema deberá dividir la respuesta en varios mensajes si supera 1.500 caracteres.
- **RF-HU20-4** El sistema no deberá ofrecer ni confirmar productos que no estén en el menú activo (RN-01).
- **RF-HU20-5** Ante una solicitud de personalización o adición (por ejemplo "sin azúcar", "con otro relleno"), el sistema deberá responder que el menú es cerrado y proponer productos del menú.
- **RF-HU20-6** Ante consultas ajenas al negocio, el sistema deberá redirigir amablemente a pedidos y menú.

**Criterios de aceptación**

```gherkin
Escenario: Cliente pide el menú
  Dado un cliente que escribe "Hola, ¿qué tortas tienen?"
  Cuando el bot procesa el mensaje
  Entonces responde con los productos activos y sus precios
  Y no menciona productos desactivados

Escenario: Producto que no existe
  Dado un cliente que pregunta por "cheesecake de maracuyá" que no está en el menú
  Cuando el bot responde
  Entonces indica que no lo tiene disponible
  Y ofrece productos del menú

Escenario: Solicitud de personalización
  Dado un cliente que pide "la torta de zanahoria sin nueces"
  Cuando el bot responde
  Entonces explica que el menú es cerrado y no admite modificaciones
  Y ofrece alternativas del menú

Escenario: Tema ajeno al negocio
  Dado un cliente que pregunta por el clima
  Cuando el bot responde
  Entonces redirige amablemente hacia el menú y los pedidos

Escenario: Menú sin productos activos
  Dado que no hay productos activos
  Cuando el cliente pide el menú
  Entonces el bot informa que por ahora no hay productos disponibles
```

**Estados de carga:** **EC-10** (mensaje de respaldo ante demora o fallo del LLM).

---

### HU-21 — Armar el carrito y cotizar por WhatsApp

| Campo          | Valor                       |
| -------------- | --------------------------- |
| Épica / Tipo   | EP-09 · Historia de usuario |
| Actor          | Cliente                     |
| Prioridad / SP | Must · 5                    |
| Alcance        | BE                          |
| **Requiere**   | HU-20                       |
| **Habilita**   | HU-22                       |

**Historia:** Como cliente, quiero agregar y quitar productos y conocer el total antes de comprometerme, para saber cuánto pagaré.

**Requisitos (IEEE 830)**

- **RF-HU21-1** El sistema deberá ejecutar `update_cart` con `action` (`add`, `remove`, `set`), `productId` y `quantity`, y guardar el carrito en `ChatSession.context.cart`.
- **RF-HU21-2** El sistema deberá exigir cantidades enteras entre 1 y 50 y productos activos; en otro caso devolverá el error a la herramienta.
- **RF-HU21-3** El sistema deberá calcular en el servidor el subtotal con los precios actuales.
- **RF-HU21-4** La herramienta deberá devolver un resumen ya formateado (`formattedSummary`) con líneas, cantidades y subtotal, y el bot deberá reproducirlo sin recalcular ni modificar cifras.
- **RF-HU21-5** El sistema deberá conservar el carrito mientras la sesión esté activa.

**Criterios de aceptación**

```gherkin
Escenario: Agregar productos y cotizar
  Dado un cliente que dice "quiero 2 tortas de zanahoria y 1 brownie"
  Cuando el bot ejecuta update_cart
  Entonces responde con el resumen del carrito y el subtotal calculado por el sistema

Escenario: Quitar un producto
  Dado un carrito con 2 productos
  Cuando el cliente pide quitar el brownie
  Entonces el carrito queda con un producto y el subtotal se recalcula

Escenario: Producto agotado
  Dado un producto desactivado
  Cuando el cliente intenta agregarlo
  Entonces el bot informa que no está disponible
  Y el carrito no cambia

Escenario: Cantidad inválida
  Dado un cliente que pide 0 unidades
  Cuando el bot procesa la solicitud
  Entonces la herramienta devuelve un error de validación
  Y el bot pide una cantidad válida

Escenario: Cambio de precio durante la conversación
  Dado un carrito armado con precio 65000 y luego el administrador lo cambia a 70000
  Cuando el cliente pide la cotización de nuevo
  Entonces el subtotal usa el precio vigente de 70000
```

**Estados de carga:** **EC-10**.

---

### HU-22 — Definir modalidad, dirección y fecha de entrega

| Campo          | Valor                       |
| -------------- | --------------------------- |
| Épica / Tipo   | EP-09 · Historia de usuario |
| Actor          | Cliente                     |
| Prioridad / SP | Must · 5                    |
| Alcance        | BE                          |
| **Requiere**   | HU-21                       |
| **Habilita**   | HU-23                       |

**Historia:** Como cliente, quiero indicar si recojo o necesito domicilio, dónde y para cuándo, para que mi pedido salga en el momento y lugar correctos.

**Requisitos (IEEE 830)**

- **RF-HU22-1** El sistema deberá ejecutar `set_delivery` con `method` (`PICKUP` o `DELIVERY`), `address?`, `notes?` y `scheduledFor`, y guardarlo en `context`.
- **RF-HU22-2** Por RN-03, el bot deberá preguntar la modalidad si el cliente no la indicó y no permitirá avanzar sin ella.
- **RF-HU22-3** El sistema deberá exigir una dirección de al menos 10 caracteres si la modalidad es `DELIVERY`.
- **RF-HU22-4** El sistema deberá interpretar las fechas en lenguaje natural en zona `America/Bogota` y exigir `scheduledFor` mayor o igual a `ahora + mayor prepTimeMinutes del carrito`, no mayor a 30 días y dentro de `BUSINESS_HOURS`.
- **RF-HU22-5** El bot deberá repetir al cliente la fecha interpretada en formato legible ("viernes 16 de octubre, 3:00 p. m.") y pedir confirmación si hubo ambigüedad.
- **RF-HU22-6** El sistema deberá aplicar `DELIVERY_FEE_DEFAULT` como costo de domicilio y 0 para `PICKUP`.

**Criterios de aceptación**

```gherkin
Escenario: Domicilio con dirección y fecha
  Dado un carrito con productos
  Cuando el cliente dice "domicilio a la Calle 5 # 38-20 para mañana a las 3 pm"
  Entonces el sistema guarda DELIVERY con esa dirección y la fecha interpretada
  Y el bot confirma la fecha en formato legible

Escenario: Falta la modalidad
  Dado un cliente que dice "es para mañana a las 3"
  Cuando el bot procesa el mensaje
  Entonces pregunta si prefiere recoger o domicilio
  Y no permite confirmar el pedido todavía

Escenario: Domicilio sin dirección
  Dado un cliente que elige domicilio sin dar dirección
  Cuando el bot continúa
  Entonces solicita la dirección

Escenario: Fecha con tiempo insuficiente
  Dado un carrito con tiempo de preparación de 40 minutos
  Cuando el cliente pide el pedido para dentro de 15 minutos
  Entonces el bot explica que necesita más tiempo y propone la primera hora disponible

Escenario: Fecha ambigua
  Dado un cliente que dice "para el viernes"
  Cuando el bot interpreta
  Entonces pregunta la hora antes de guardar la fecha
```

**Estados de carga:** **EC-10**.

**DoR adicional:** `DELIVERY_FEE_DEFAULT` y `BUSINESS_HOURS` definidos por el negocio.

---

### HU-23 — Confirmar el pedido y entregar los datos de pago

| Campo          | Valor                       |
| -------------- | --------------------------- |
| Épica / Tipo   | EP-09 · Historia de usuario |
| Actor          | Cliente                     |
| Prioridad / SP | Must · 5                    |
| Alcance        | BE                          |
| **Requiere**   | HU-22, HU-10                |
| **Habilita**   | HU-24, HU-25                |

**Historia:** Como cliente, quiero confirmar mi pedido y recibir cómo pagar, para dejarlo listo a falta del pago.

**Requisitos (IEEE 830)**

- **RF-HU23-1** El sistema deberá ejecutar `create_order` solo si el carrito tiene al menos un producto, hay una entrega definida y el cliente confirmó de forma explícita el resumen final.
- **RF-HU23-2** El sistema deberá crear el pedido reutilizando el servicio de HU-10 con `source = WHATSAPP`, `createdById` nulo y `chatSessionId` de la sesión.
- **RF-HU23-3** El sistema deberá responder con el número de pedido, el resumen, la entrega, el total y las instrucciones de pago (`PAYMENT_INSTRUCTIONS`).
- **RF-HU23-4** Por RN-02, el mensaje deberá aclarar que el pedido entra a producción solo cuando el pago esté confirmado al 100%.
- **RF-HU23-5** El sistema deberá vaciar el carrito y guardar `context.pendingOrderId`.
- **RF-HU23-6** El sistema deberá evitar pedidos duplicados: una segunda confirmación sobre el mismo carrito no creará otro pedido.
- **RF-HU23-7** Si algún producto dejó de estar disponible entre el carrito y la confirmación, el sistema no creará el pedido, informará cuál y actualizará el carrito.

**Criterios de aceptación**

```gherkin
Escenario: Confirmación exitosa
  Dado un carrito con productos y una entrega definida
  Cuando el cliente responde "sí, confirmo" al resumen final
  Entonces se crea un pedido en "PENDING_PAYMENT" con source "WHATSAPP"
  Y el cliente recibe el número de pedido, el total y las instrucciones de pago
  Y el mensaje indica que el pago debe ser del 100% para iniciar la preparación

Escenario: Sin confirmación explícita
  Dado un carrito completo
  Cuando el cliente solo dice "ok, gracias"
  Entonces el bot pide confirmar el pedido de forma explícita
  Y no se crea ningún pedido

Escenario: Confirmación duplicada
  Dado un pedido recién creado desde el carrito
  Cuando el cliente vuelve a escribir "sí, confirmo"
  Entonces no se crea un segundo pedido
  Y el bot recuerda el pedido existente

Escenario: Falta la entrega
  Dado un carrito sin modalidad de entrega definida
  Cuando el LLM intenta ejecutar create_order
  Entonces la herramienta devuelve un error
  Y el bot solicita la modalidad

Escenario: Producto agotado entre el carrito y la confirmación
  Dado un producto del carrito que el administrador desactivó
  Cuando el cliente confirma
  Entonces el pedido no se crea
  Y el bot informa qué producto no está disponible y actualiza el carrito
```

**Estados de carga:** **EC-10**; si la creación tarda, el mensaje de confirmación solo se envía cuando el pedido existe, nunca antes.

**DoR adicional:** `PAYMENT_INSTRUCTIONS` definidas (medios de pago y datos de cuenta).

---

### HU-24 — Recibir el comprobante de pago por WhatsApp

| Campo          | Valor                                           |
| -------------- | ----------------------------------------------- |
| Épica / Tipo   | EP-09 · Historia de usuario                     |
| Actor          | Cliente                                         |
| Prioridad / SP | Must · 5                                        |
| Alcance        | BE                                              |
| **Requiere**   | HU-23, HU-14, HT-14                             |
| **Habilita**   | HU-15, HU-16 (alimenta su cola de verificación) |

**Historia:** Como cliente, quiero enviar mi comprobante por el mismo chat, para que el negocio lo verifique y mi pedido pase a cocina.

**Requisitos (IEEE 830)**

- **RF-HU24-1** El sistema deberá reconocer imágenes y PDF enviados por el cliente como posible comprobante y descargarlos con `downloadMedia` dentro de la vigencia de la URL de Meta.
- **RF-HU24-2** El sistema deberá asociar el comprobante al pedido `PENDING_PAYMENT` del cliente: si hay uno, lo usa; si hay varios, el bot pregunta por el número; si no hay ninguno, informa que no tiene pedidos por pagar.
- **RF-HU24-3** El sistema deberá ejecutar `register_payment_proof` con `orderNumber` y `method`, preguntando el método si no se puede deducir.
- **RF-HU24-4** El sistema deberá crear el pago `PENDING` mediante el servicio de HU-14, por el saldo pendiente del pedido.
- **RF-HU24-5** El sistema deberá rechazar archivos mayores a 5 MB o de formato distinto a imagen o PDF, pidiendo reenviarlo.
- **RF-HU24-6** Si el pedido ya tiene un pago `PENDING`, el sistema no deberá crear otro; informará que el comprobante está en revisión. Si el último fue `REJECTED`, sí aceptará uno nuevo.
- **RF-HU24-7** El bot deberá responder "Recibimos tu comprobante. Lo estamos verificando" y no afirmar que el pago fue aprobado.
- **RF-HU24-8** El pedido solo deberá aparecer como pagado cuando un cajero confirme (HU-15).

**Criterios de aceptación**

```gherkin
Escenario: Comprobante con un pedido pendiente
  Dado un cliente con un pedido en "PENDING_PAYMENT"
  Cuando envía una imagen del comprobante e indica que pagó por Nequi
  Entonces se crea un pago "PENDING" por el saldo del pedido con el comprobante almacenado
  Y el bot responde que lo están verificando
  Y el pago aparece en la lista de pagos por verificar del mostrador

Escenario: Varios pedidos pendientes
  Dado un cliente con dos pedidos en "PENDING_PAYMENT"
  Cuando envía un comprobante sin indicar cuál
  Entonces el bot pregunta a qué número de pedido corresponde

Escenario: Sin pedidos por pagar
  Dado un cliente sin pedidos pendientes de pago
  Cuando envía una imagen
  Entonces el bot indica que no tiene pedidos pendientes de pago

Escenario: Archivo no soportado
  Dado un cliente que envía un documento de Word
  Cuando el bot lo recibe
  Entonces pide reenviar el comprobante como imagen o PDF

Escenario: Comprobante duplicado en revisión
  Dado un pedido con un pago en "PENDING"
  Cuando el cliente envía otro comprobante
  Entonces no se crea un segundo pago
  Y el bot indica que el comprobante anterior está en revisión

Escenario: Nuevo intento tras un rechazo
  Dado un pedido cuyo último pago fue rechazado
  Cuando el cliente envía un nuevo comprobante
  Entonces se crea un nuevo pago "PENDING"
```

**Estados de carga:** **EC-10**; si la descarga del archivo falla, el bot pide reenviarlo y se registra el error.

---

### HU-25 — Consultar el estado del pedido por WhatsApp

| Campo          | Valor                       |
| -------------- | --------------------------- |
| Épica / Tipo   | EP-09 · Historia de usuario |
| Actor          | Cliente                     |
| Prioridad / SP | Should · 3                  |
| Alcance        | BE                          |
| **Requiere**   | HU-23                       |
| **Habilita**   | —                           |

**Historia:** Como cliente, quiero preguntar por mi pedido, para saber en qué punto está sin llamar al negocio.

**Requisitos (IEEE 830)**

- **RF-HU25-1** El sistema deberá ejecutar `get_order_status` con `orderNumber` opcional; si se omite, usará el pedido más reciente del cliente que no esté `DELIVERED` ni `CANCELLED`.
- **RF-HU25-2** El sistema deberá consultar únicamente pedidos del teléfono del cliente; ante otro número responderá que no lo encuentra.
- **RF-HU25-3** El sistema deberá traducir el estado a lenguaje amigable: `PENDING_PAYMENT` ("Esperando tu pago"), `PAID` ("Pago confirmado, en cola de preparación"), `IN_PREPARATION` ("Estamos horneando tu pedido"), `READY` ("Tu pedido está listo"), `DELIVERED` ("Entregado") y `CANCELLED` ("Cancelado").
- **RF-HU25-4** La respuesta deberá incluir la fecha y hora programadas y la modalidad de entrega.

**Criterios de aceptación**

```gherkin
Escenario: Pedido en preparación
  Dado un cliente con un pedido en "IN_PREPARATION"
  Cuando pregunta "¿cómo va mi pedido?"
  Entonces el bot responde que lo están horneando
  Y menciona la fecha y hora programadas

Escenario: Pedido de otro cliente
  Dado el pedido número 105 que pertenece a otro teléfono
  Cuando un cliente pregunta por el pedido 105
  Entonces el bot responde que no encuentra ese pedido

Escenario: Cliente sin pedidos activos
  Dado un cliente cuyos pedidos están todos entregados o cancelados
  Cuando pregunta por su pedido
  Entonces el bot indica que no tiene pedidos en curso
```

**Estados de carga:** **EC-10**.

---

### HU-26 — Notificar al cliente que su pedido está listo

| Campo          | Valor                       |
| -------------- | --------------------------- |
| Épica / Tipo   | EP-09 · Historia de usuario |
| Actor          | Sistema → Cliente           |
| Prioridad / SP | Must · 5                    |
| Alcance        | BE                          |
| **Requiere**   | HU-19, HT-13, HT-14         |
| **Habilita**   | —                           |

**Historia:** Como cliente, quiero recibir un aviso por WhatsApp cuando mi pedido esté listo, para ir a recogerlo o esperar el domicilio.

**Requisitos (IEEE 830)**

- **RF-HU26-1** El sistema deberá procesar `bot.notify-ready` enviando un mensaje al teléfono del cliente.
- **RF-HU26-2** El sistema deberá enviar texto libre si el cliente escribió en las últimas 24 h, y en caso contrario la plantilla aprobada `pedido_listo` con las variables nombre, número de pedido y modalidad.
- **RF-HU26-3** El sistema deberá registrar `readyNotifiedAt` y un `ChatMessage` de rol `SYSTEM` al enviar con éxito.
- **RF-HU26-4** El sistema deberá reintentar según HT-13 y, agotados los reintentos, registrar un error y dejar `readyNotifiedAt` nulo.
- **RF-HU26-5** El sistema no deberá enviar la notificación dos veces para el mismo pedido.

**Criterios de aceptación**

```gherkin
Escenario: Cliente dentro de la ventana de 24 horas
  Dado un cliente que escribió hace 3 horas y un pedido que pasa a "READY"
  Cuando se procesa el trabajo de notificación
  Entonces recibe un mensaje de texto indicando que su pedido está listo
  Y el pedido queda con readyNotifiedAt registrado

Escenario: Cliente fuera de la ventana
  Dado un cliente que escribió hace 2 días
  Cuando se procesa el trabajo de notificación
  Entonces se envía la plantilla "pedido_listo" con sus variables

Escenario: Falla de Meta con recuperación
  Dado que el envío falla en el primer intento
  Cuando se reintenta y el segundo intento tiene éxito
  Entonces el cliente recibe un solo mensaje

Escenario: Falla definitiva
  Dado que se agotan los reintentos
  Cuando el trabajo pasa a fallidos
  Entonces readyNotifiedAt permanece nulo
  Y el POS muestra "No notificado" en ese pedido pasados 5 minutos

Escenario: Trabajo duplicado
  Dado un pedido con readyNotifiedAt ya registrado
  Cuando el trabajo se ejecuta otra vez
  Entonces no se envía un segundo mensaje
```

**Estados de carga:** no aplica para el cliente; el estado "No notificado" se refleja en el POS (HU-11).

**DoR adicional:** plantilla `pedido_listo` creada y **aprobada por Meta**.

---

### HU-27 — Traspaso a un humano (handoff)

| Campo          | Valor                                           |
| -------------- | ----------------------------------------------- |
| Épica / Tipo   | EP-09 · Historia de usuario                     |
| Actor          | Cliente, Cajero (`chats:view`, `chats:handoff`) |
| Prioridad / SP | Must · 8                                        |
| Alcance        | BE + FE                                         |
| **Requiere**   | HT-15, HT-08                                    |
| **Habilita**   | —                                               |

**Historia:** Como cliente, quiero poder hablar con una persona cuando el bot no me resuelve, y como cajero, quiero tomar la conversación, para no perder una venta ni frustrar al cliente.

**Requisitos (IEEE 830)**

- **RF-HU27-1** El sistema deberá incorporar `ChatMessage.sentById` (ajuste A-5).
- **RF-HU27-2** El sistema deberá pasar la sesión a `HANDOFF` cuando el cliente lo pida (herramienta `request_human`), cuando `needsHuman` sea verdadero (HT-15) o cuando un cajero la tome.
- **RF-HU27-3** El sistema deberá responder al cliente "Un asesor te contactará pronto" al iniciar el traspaso.
- **RF-HU27-4** El sistema deberá exponer `GET /chats?status=HANDOFF` (con `chats:view`) con cliente, último mensaje y tiempo de espera, ordenado del más antiguo al más reciente.
- **RF-HU27-5** El sistema deberá exponer `GET /chats/:id/messages` con el historial paginado.
- **RF-HU27-6** El sistema deberá exponer `POST /chats/:id/handoff` (tomar la conversación) y `POST /chats/:id/release` (devolverla al bot), ambos con `chats:handoff`.
- **RF-HU27-7** El sistema deberá exponer `POST /chats/:id/messages` que envíe un texto por WhatsApp (dentro de la ventana de 24 h) y lo guarde como `ASSISTANT` con `sentById`; fuera de la ventana responderá `422` (`code: "WINDOW_CLOSED"`).
- **RF-HU27-8** La UI deberá mostrar una bandeja de conversaciones con un contador de casos en espera.

**Criterios de aceptación**

```gherkin
Escenario: El cliente pide hablar con una persona
  Dado un cliente en conversación con el bot
  Cuando escribe "quiero hablar con un asesor"
  Entonces la sesión pasa a "HANDOFF"
  Y el cliente recibe "Un asesor te contactará pronto"
  Y la conversación aparece en la bandeja del mostrador

Escenario: El bot se silencia
  Dado una sesión en "HANDOFF"
  Cuando el cliente escribe un mensaje
  Entonces el mensaje se guarda
  Y el bot no responde

Escenario: El cajero responde
  Dado una conversación en "HANDOFF" con ventana de 24 horas abierta
  Cuando un Cajero envía un mensaje desde el POS
  Entonces el cliente lo recibe por WhatsApp
  Y queda guardado con el identificador del cajero

Escenario: Ventana cerrada
  Dado una conversación cuya última actividad del cliente fue hace 30 horas
  Cuando un Cajero intenta enviar un mensaje de texto libre
  Entonces la respuesta es 422 con code "WINDOW_CLOSED"

Escenario: Devolver al bot
  Dado una conversación en "HANDOFF"
  Cuando un Cajero la libera
  Entonces la sesión pasa a "ACTIVE"
  Y el bot vuelve a responder los siguientes mensajes del cliente

Escenario: Sin permiso
  Dado un usuario de Cocina
  Cuando intenta abrir la bandeja de conversaciones
  Entonces la respuesta es 403
```

**Estados de carga:** **EC-01** bandeja con _skeleton_; **EC-02** "No hay conversaciones esperando"; **EC-04** al enviar un mensaje (con el texto en estado "enviando…"); **EC-03** con reintento si falla el envío; **EC-07** con banner; la bandeja se refresca cada 15 s.

---

# ÉPICA EP-10 — Reportes y operación

**Objetivo:** dar al dueño métricas confiables del negocio y mantener el sistema sano (datos de prueba limpios, alertas).

**Regla común de reportes:** todos respetan RN-06 (los usuarios normales no ven `isTest`; un Dev en sandbox ve solo datos de prueba) y agrupan por días en zona `America/Bogota`.

---

### HU-28 — Reporte de ventas

| Campo          | Valor                                                                           |
| -------------- | ------------------------------------------------------------------------------- |
| Épica / Tipo   | EP-10 · Historia de usuario                                                     |
| Actor          | Admin (`reports:view`)                                                          |
| Prioridad / SP | Should · 5                                                                      |
| Alcance        | BE + FE                                                                         |
| **Requiere**   | HU-15, HT-10, HT-08 _(blando: HU-12, para excluir cancelados con datos reales)_ |
| **Habilita**   | —                                                                               |

**Historia:** Como dueño, quiero ver cuánto vendo por periodo y qué productos se venden más, para tomar decisiones de producción y compras.

**Requisitos (IEEE 830)**

- **RF-HU28-1** El sistema deberá exponer `GET /reports/sales?from&to&groupBy=day|week|month`.
- **RF-HU28-2** El sistema deberá considerar los pedidos con `paidAt` dentro del rango y estado `PAID`, `IN_PREPARATION`, `READY` o `DELIVERED`, excluyendo `CANCELLED`.
- **RF-HU28-3** El sistema deberá devolver: ingresos (suma de `total`), número de pedidos, ticket promedio, serie temporal según `groupBy`, los 5 productos más vendidos (por cantidad e ingresos), y el desglose por método de pago (pagos `CONFIRMED`) y por modalidad de entrega.
- **RF-HU28-4** El sistema deberá rechazar con `422` rangos con `from` posterior a `to` o mayores a 366 días.
- **RF-HU28-5** El sistema deberá devolver ceros (no error) cuando no haya ventas en el rango.
- **RF-HU28-6** El sistema deberá responder en p95 ≤ 2 s para rangos de hasta 366 días.

**Criterios de aceptación**

```gherkin
Escenario: Rango con ventas
  Dado 10 pedidos pagados en octubre por un total de 1.200.000
  Cuando el administrador consulta del 1 al 31 de octubre agrupado por día
  Entonces ve ingresos 1.200.000, 10 pedidos y ticket promedio 120.000
  Y la serie tiene un punto por día

Escenario: Pedidos cancelados
  Dado un pedido pagado y luego cancelado dentro del rango
  Cuando se consulta el reporte
  Entonces ese pedido no suma a los ingresos ni al conteo

Escenario: Rango sin ventas
  Dado un rango sin pedidos pagados
  Cuando se consulta
  Entonces los ingresos y pedidos son 0 y la serie está en cero

Escenario: Rango demasiado amplio
  Dado un rango de 400 días
  Cuando se consulta
  Entonces la respuesta es 422

Escenario: Aislamiento de pruebas
  Dado pedidos de prueba pagados en el rango
  Cuando el administrador consulta el reporte
  Entonces los pedidos de prueba no se incluyen
```

**Estados de carga:** **EC-01** _skeleton_ de tarjetas de cifras y del gráfico; **EC-02** "No hay ventas en este periodo"; **EC-03** con reintento; **EC-04** al aplicar filtros (los datos previos se atenúan, no desaparecen); **EC-05** si no tiene permiso.

---

### HU-29 — Métricas de retención de clientes

| Campo          | Valor                       |
| -------------- | --------------------------- |
| Épica / Tipo   | EP-10 · Historia de usuario |
| Actor          | Admin (`reports:view`)      |
| Prioridad / SP | Should · 3                  |
| Alcance        | BE + FE                     |
| **Requiere**   | HU-09, HU-15                |
| **Habilita**   | —                           |

**Historia:** Como dueño, quiero saber cuántos clientes nuevos y recurrentes tengo y con qué frecuencia vuelven, para medir si mis clientes regresan (RN-04).

**Requisitos (IEEE 830)**

- **RF-HU29-1** El sistema deberá exponer `GET /reports/retention?from&to`.
- **RF-HU29-2** El sistema deberá calcular **clientes nuevos** como los clientes cuyo `firstOrderAt` cae dentro del rango.
- **RF-HU29-3** El sistema deberá calcular **clientes recurrentes** como los clientes con `firstOrderAt` anterior a `from` y al menos un pedido que pasó a `PAID` dentro del rango.
- **RF-HU29-4** El sistema deberá calcular la **tasa de recompra** como clientes con `totalOrders ≥ 2` dividido entre clientes con `totalOrders ≥ 1`, sobre todo el histórico.
- **RF-HU29-5** El sistema deberá calcular el **intervalo promedio entre pedidos pagados consecutivos**, en días, para clientes con al menos 2 pedidos.
- **RF-HU29-6** El sistema deberá listar los 10 clientes con más pedidos pagados en el rango; el teléfono completo solo se mostrará con `customers:view`, y en caso contrario enmascarado.
- **RF-HU29-7** El sistema deberá aplicar las mismas reglas de rango de HU-28 (RF-HU28-4 y RF-HU28-5).

**Criterios de aceptación**

```gherkin
Escenario: Clientes nuevos y recurrentes
  Dado 5 clientes cuyo primer pedido pagado ocurrió dentro de octubre
  Y 3 clientes con primer pedido anterior que compraron de nuevo en octubre
  Cuando se consulta el rango del 1 al 31 de octubre
  Entonces ve 5 clientes nuevos y 3 recurrentes

Escenario: Tasa de recompra
  Dado 40 clientes con al menos un pedido, de los cuales 10 tienen 2 o más
  Cuando se consulta el reporte
  Entonces la tasa de recompra es 25%

Escenario: Sin clientes con recompra
  Dado que ningún cliente tiene más de un pedido
  Cuando se consulta el reporte
  Entonces el intervalo promedio se muestra como "Sin datos" y no como 0

Escenario: Teléfonos enmascarados
  Dado un usuario con "reports:view" pero sin "customers:view"
  Cuando consulta el top de clientes
  Entonces los teléfonos aparecen enmascarados
```

**Estados de carga:** igual que HU-28; el valor "Sin datos" se usa donde no hay base de cálculo.

---

### HU-30 — Tiempos de preparación

| Campo          | Valor                       |
| -------------- | --------------------------- |
| Épica / Tipo   | EP-10 · Historia de usuario |
| Actor          | Admin (`reports:view`)      |
| Prioridad / SP | Should · 3                  |
| Alcance        | BE + FE                     |
| **Requiere**   | HU-18, HU-19                |
| **Habilita**   | —                           |

**Historia:** Como dueño, quiero medir cuánto esperan los pedidos en cola y cuánto tardan en hornearse, para detectar cuellos de botella y verificar que cumplimos la hora prometida.

**Requisitos (IEEE 830)**

- **RF-HU30-1** El sistema deberá exponer `GET /reports/preparation-times?from&to` sobre pedidos con `readyAt` dentro del rango, excluyendo `CANCELLED`.
- **RF-HU30-2** El sistema deberá devolver, en minutos, promedio, mediana y percentil 90 de: **tiempo en cola** (`preparationStartedAt − paidAt`) y **tiempo de horneado** (`readyAt − preparationStartedAt`).
- **RF-HU30-3** El sistema deberá devolver el porcentaje de pedidos con `readyAt ≤ scheduledFor`.
- **RF-HU30-4** El sistema deberá aplicar las reglas de rango de HU-28.

**Criterios de aceptación**

```gherkin
Escenario: Medición del horneado
  Dado un pedido iniciado a las 10:00 y marcado listo a las 10:42
  Cuando se consulta el reporte del día
  Entonces incluye 42 minutos en el tiempo de horneado

Escenario: Cumplimiento de la hora prometida
  Dado 10 pedidos listos, de los cuales 9 lo estuvieron antes de su hora programada
  Cuando se consulta el reporte
  Entonces el cumplimiento es 90%

Escenario: Rango sin pedidos listos
  Dado un rango sin pedidos listos
  Cuando se consulta el reporte
  Entonces las métricas se muestran como "Sin datos"

Escenario: Pedidos cancelados
  Dado un pedido cancelado que llegó a "READY"
  Cuando se consulta el reporte
  Entonces no se incluye en las métricas
```

**Estados de carga:** igual que HU-28.

---

### HT-16 — Purga programada de datos de prueba

| Campo          | Valor               |
| -------------- | ------------------- |
| Épica / Tipo   | EP-10 · Técnica     |
| Actor          | Sistema             |
| Prioridad / SP | Should · 3          |
| Alcance        | BE                  |
| **Requiere**   | HT-10, HT-13, HU-05 |
| **Habilita**   | —                   |

**Historia:** Como equipo, quiero que los datos de prueba se eliminen solos pasado un tiempo, para que producción no acumule basura.

**Requisitos (IEEE 830)**

- **RF-HT16-1** El sistema deberá ejecutar a diario a las 03:00 (`America/Bogota`) el trabajo `maintenance.purge-test-data`.
- **RF-HT16-2** El sistema deberá eliminar los pedidos `isTest = true` con más de `TEST_DATA_RETENTION_DAYS` días (por defecto 30), junto con sus ítems, pagos e historial, y los comprobantes de Storage asociados.
- **RF-HT16-3** El sistema deberá eliminar después las sesiones de chat (y sus mensajes) de clientes de prueba con más de ese tiempo sin actividad.
- **RF-HT16-4** El sistema deberá eliminar por último los clientes `isTest = true` que ya no tengan pedidos ni sesiones.
- **RF-HT16-5** El sistema no deberá tocar nunca registros con `isTest = false`; esto se verificará con una prueba de integración.
- **RF-HT16-6** El sistema deberá registrar en log la cantidad eliminada por tipo.

**Criterios de aceptación**

```gherkin
Escenario: Purga de pedidos antiguos de prueba
  Dado un pedido de prueba de hace 45 días con ítems y pagos
  Cuando corre el trabajo de purga
  Entonces el pedido, sus ítems, pagos e historial se eliminan

Escenario: Datos recientes
  Dado un pedido de prueba de hace 5 días
  Cuando corre el trabajo de purga
  Entonces el pedido se conserva

Escenario: Protección de datos reales
  Dado pedidos reales de hace 90 días y pedidos de prueba de hace 90 días
  Cuando corre el trabajo de purga
  Entonces todos los pedidos reales se conservan intactos

Escenario: Cliente de prueba con actividad
  Dado un cliente de prueba que aún tiene un pedido reciente
  Cuando corre el trabajo de purga
  Entonces el cliente no se elimina

Escenario: Registro de resultados
  Dado una ejecución de la purga
  Cuando termina
  Entonces el log indica cuántos pedidos, sesiones y clientes se eliminaron
```

**Estados de carga:** no aplica (sin UI).

---

### HT-17 — Observabilidad y alertas básicas

| Campo          | Valor                |
| -------------- | -------------------- |
| Épica / Tipo   | EP-10 · Técnica      |
| Actor          | Equipo de desarrollo |
| Prioridad / SP | Should · 3           |
| Alcance        | BE / Infraestructura |
| **Requiere**   | HT-03, HT-13         |
| **Habilita**   | —                    |

**Historia:** Como equipo, quiero enterarme de fallos antes que los clientes, para reaccionar a tiempo cuando la cocina o el bot dejen de funcionar.

**Requisitos (IEEE 830)**

- **RF-HT17-1** El sistema deberá reportar errores no controlados a un servicio de seguimiento de errores, sin incluir datos personales.
- **RF-HT17-2** El sistema deberá contar con un monitor externo que consulte `GET /health` cada minuto y alerte tras 2 fallos consecutivos.
- **RF-HT17-3** El sistema deberá alertar cuando la cola de trabajos fallidos tenga al menos 1 elemento.
- **RF-HT17-4** El sistema deberá alertar cuando el webhook rechace más de 20 solicitudes con firma inválida en 5 minutos.
- **RF-HT17-5** Las alertas deberán llegar por un canal definido (correo o mensajería del equipo) e incluir ambiente y `requestId` o `jobId`.

**Criterios de aceptación**

```gherkin
Escenario: Caída del servicio
  Dado que GET /health falla 2 veces consecutivas
  Cuando el monitor lo detecta
  Entonces el equipo recibe una alerta indicando el ambiente

Escenario: Trabajo fallido
  Dado un trabajo que agotó sus reintentos
  Cuando pasa a la cola de fallidos
  Entonces se emite una alerta con su identificador

Escenario: Intentos de firma inválida
  Dado 25 solicitudes con firma inválida al webhook en 5 minutos
  Cuando se supera el umbral
  Entonces se emite una alerta de posible abuso

Escenario: Privacidad
  Dado un error que involucra el teléfono de un cliente
  Cuando se reporta al servicio de errores
  Entonces el reporte no contiene el teléfono completo
```

**Estados de carga:** no aplica (sin UI).

---

# ANEXO A — Matriz de dependencias y estimación

| ID    | Título                                | Épica | Prioridad | SP  | Requiere                   | Habilita                                                      |
| ----- | ------------------------------------- | ----- | --------- | --- | -------------------------- | ------------------------------------------------------------- |
| HT-01 | Proyecto y configuración validada     | EP-01 | Must      | 3   | —                          | HT-02, HT-03, HT-04, HT-07                                    |
| HT-02 | Migración inicial y SQL de integridad | EP-01 | Must      | 5   | HT-01                      | HT-05, HT-10, HT-11, HT-13                                    |
| HT-03 | Errores y logging                     | EP-01 | Must      | 3   | HT-01                      | HU-01, HT-06, HT-13, HT-17                                    |
| HT-04 | Pipeline CI/CD                        | EP-01 | Must      | 5   | HT-01                      | Todas                                                         |
| HT-05 | Seed de permisos y cargos             | EP-02 | Must      | 3   | HT-02                      | HU-01, HT-06, HU-03                                           |
| HU-01 | Inicio de sesión                      | EP-02 | Must      | 5   | HT-03, HT-05, HT-07        | HU-02, HT-06, HT-08                                           |
| HU-02 | Renovación y cierre de sesión         | EP-02 | Must      | 5   | HU-01, HT-07               | HT-08, HU-03                                                  |
| HT-06 | Autenticación, autorización y caché   | EP-02 | Must      | 5   | HU-01, HT-05, HT-03        | HT-08, HU-03, HT-09 y toda ruta protegida                     |
| HT-07 | Endurecimiento HTTP                   | EP-02 | Must      | 2   | HT-01                      | HU-01, HU-02, HT-14                                           |
| HT-08 | Shell de la PWA                       | EP-02 | Must      | 8   | HU-02, HT-06               | HU-03, HU-04 y toda UI                                        |
| HU-03 | Gestión de usuarios                   | EP-02 | Must      | 5   | HT-06, HU-02, HT-08        | Alta de Cajeros y Cocina (HU-10 a HU-19)                      |
| HT-09 | Contexto de solicitud                 | EP-03 | Must      | 3   | HT-06                      | HT-10, HU-04                                                  |
| HT-10 | Extensión Prisma `isTest`             | EP-03 | Must      | 8   | HT-09, HT-02               | HU-04, HU-05, HU-08, HT-11, HT-12, HU-28, HU-29, HU-30, HT-16 |
| HU-04 | Modo sandbox                          | EP-03 | Must      | 3   | HT-10, HT-06, HT-08        | HU-05                                                         |
| HU-05 | Teléfonos de prueba                   | EP-03 | Must      | 3   | HU-04                      | HU-08, HT-14, HT-16                                           |
| HU-06 | Categorías y productos                | EP-04 | Must      | 8   | HT-06, HT-08               | HU-07, HU-10                                                  |
| HU-07 | Consultar menú                        | EP-04 | Must      | 2   | HU-06                      | HU-10, HU-20                                                  |
| HU-08 | Alta automática de clientes           | EP-05 | Must      | 3   | HT-10, HU-05               | HU-09, HU-10, HT-14                                           |
| HU-09 | Consultar clientes                    | EP-05 | Should    | 3   | HU-08, HT-08               | HU-29                                                         |
| HT-11 | Máquina de estados                    | EP-06 | Must      | 8   | HT-10, HT-06, HT-02        | HU-12, HU-13, HU-15, HU-18, HU-19                             |
| HU-10 | Crear pedido en POS                   | EP-06 | Must      | 8   | HU-07, HU-08, HT-10, HT-08 | HU-11, HU-14, HU-23                                           |
| HU-11 | Listar y consultar pedidos            | EP-06 | Must      | 5   | HU-10, HT-08               | HU-12, HU-13                                                  |
| HU-12 | Cancelar pedido                       | EP-06 | Must      | 3   | HT-11, HU-11               | HU-28 (exactitud)                                             |
| HU-13 | Registrar entrega                     | EP-06 | Must      | 2   | HT-11, HU-11, HU-19        | —                                                             |
| HU-14 | Registrar pago                        | EP-07 | Must      | 5   | HU-10, HT-08               | HU-15, HU-16, HU-24                                           |
| HU-15 | Confirmar pago                        | EP-07 | Must      | 5   | HU-14, HT-11               | HU-17, HU-28, HU-29                                           |
| HU-16 | Rechazar pago                         | EP-07 | Must      | 2   | HU-14                      | HU-24 (reenvío)                                               |
| HT-12 | Hub SSE                               | EP-08 | Must      | 5   | HT-10, HT-06               | HU-17, HU-18, HU-19                                           |
| HU-17 | Ver cola de cocina                    | EP-08 | Must      | 5   | HU-15, HT-12, HT-08        | HU-18                                                         |
| HU-18 | Iniciar preparación                   | EP-08 | Must      | 2   | HU-17, HT-11               | HU-19, HU-30                                                  |
| HU-19 | Marcar pedido listo                   | EP-08 | Must      | 3   | HU-18, HT-11, HT-13        | HU-13, HU-26, HU-30                                           |
| HT-13 | Colas y trabajos (pg-boss)            | EP-09 | Must      | 5   | HT-02, HT-03               | HU-19, HT-14, HT-15, HU-26, HT-16, HT-17                      |
| HT-14 | Webhook y cliente WhatsApp            | EP-09 | Must      | 5   | HT-13, HT-07, HU-08        | HT-15, HU-24, HU-26                                           |
| HT-15 | Orquestador del LLM                   | EP-09 | Must      | 8   | HT-13, HT-14               | HU-20 a HU-25, HU-27                                          |
| HU-20 | Menú por WhatsApp                     | EP-09 | Must      | 3   | HT-15, HU-07               | HU-21                                                         |
| HU-21 | Carrito y cotización                  | EP-09 | Must      | 5   | HU-20                      | HU-22                                                         |
| HU-22 | Modalidad, dirección y fecha          | EP-09 | Must      | 5   | HU-21                      | HU-23                                                         |
| HU-23 | Confirmar pedido y datos de pago      | EP-09 | Must      | 5   | HU-22, HU-10               | HU-24, HU-25                                                  |
| HU-24 | Comprobante por WhatsApp              | EP-09 | Must      | 5   | HU-23, HU-14, HT-14        | HU-15, HU-16 (alimenta su cola)                               |
| HU-25 | Estado del pedido por WhatsApp        | EP-09 | Should    | 3   | HU-23                      | —                                                             |
| HU-26 | Aviso de pedido listo                 | EP-09 | Must      | 5   | HU-19, HT-13, HT-14        | —                                                             |
| HU-27 | Traspaso a humano                     | EP-09 | Must      | 8   | HT-15, HT-08               | —                                                             |
| HU-28 | Reporte de ventas                     | EP-10 | Should    | 5   | HU-15, HT-10, HT-08        | —                                                             |
| HU-29 | Retención de clientes                 | EP-10 | Should    | 3   | HU-09, HU-15               | —                                                             |
| HU-30 | Tiempos de preparación                | EP-10 | Should    | 3   | HU-18, HU-19               | —                                                             |
| HT-16 | Purga de datos de prueba              | EP-10 | Should    | 3   | HT-10, HT-13, HU-05        | —                                                             |
| HT-17 | Observabilidad y alertas              | EP-10 | Should    | 3   | HT-03, HT-13               | —                                                             |

**Totales:** 47 historias (17 técnicas y 30 de usuario) · 209 SP · 40 Must y 7 Should.

### Ruta crítica

`HT-01 → HT-02 → HT-05 → HU-01 → HT-06 → HT-09 → HT-10 → HT-11 → HU-10 → HU-14 → HU-15 → HU-17 → HU-18 → HU-19 → HU-26`

Es la cadena más larga: cualquier retraso en ella retrasa el hito M2 (operación manual) y, por arrastre, el aviso de "pedido listo" del bot.

---

# ANEXO B — Fuera de alcance de esta versión

Ideas detectadas durante el análisis, **no incluidas** en las 47 historias:

| Idea                                         | Nota                                                                     |
| -------------------------------------------- | ------------------------------------------------------------------------ |
| Pantalla de gestión de cargos y permisos     | Acordada para una segunda fase; el schema ya la soporta (`roles:manage`) |
| Pasarela de pagos automática (p. ej. Wompi)  | Ejecutaría la confirmación de HU-15 vía webhook sin cambiar el modelo    |
| Expiración automática de pedidos sin pago    | Requiere definir la política (p. ej. 24 h)                               |
| Aviso de cancelación al cliente por WhatsApp | Requiere plantilla aprobada; hoy HU-12 no notifica                       |
| Recordatorio de pago pendiente               | Requiere plantilla aprobada                                              |
| Direcciones guardadas por cliente            | Hoy la dirección es un dato del pedido                                   |
| Exportación CSV de reportes                  | Extensión de HU-28 a HU-30                                               |
| Capacidad de horneado por franja horaria     | Evitar sobrecargar la cocina                                             |
| Impresión de comanda                         | Alternativa o complemento del KDS                                        |
| Campañas de recompra a clientes recurrentes  | Requiere consentimiento (opt-in) y plantillas de marketing               |
| Retirar permisos del catálogo desde el seed  | Hoy el seed no borra permisos; se retiran a mano (RF-HT05-2)             |
| Asignar permisos nuevos a cargos existentes  | El seed no modifica cargos ya creados; hoy se hace a mano o con SQL      |

### Decisiones de negocio aún abiertas

| Decisión                                                                      | Afecta a            |
| ----------------------------------------------------------------------------- | ------------------- |
| Tarifa de domicilio (`DELIVERY_FEE_DEFAULT`)                                  | HU-22               |
| Horario de atención (`BUSINESS_HOURS`)                                        | HU-22               |
| Datos e instrucciones de pago (`PAYMENT_INSTRUCTIONS`)                        | HU-23               |
| Plantilla `pedido_listo` y su aprobación por Meta                             | HU-26               |
| Proveedor y modelo del LLM                                                    | HT-15               |
| IVA: si los precios lo incluyen o se desglosa                                 | HU-06, HU-10, HU-28 |
| Política de reembolsos                                                        | HU-12               |
| Retención de datos de prueba (`TEST_DATA_RETENTION_DAYS`) y de conversaciones | HT-16               |

## HU-05 — Implementación incremental

La gestión de TestPhone está implementada en backend y `/sandbox`: alta, listado,
edición de etiqueta y retiro, con autenticación y `sandbox:access` (bypass ADMIN).
No requiere interruptor, migración ni seed. Las referencias previas a activación
manual no aplican a esta implementación: Dev trabaja siempre con datos de prueba.

Los contratos, decisiones y límites de integración con HU-08 y HT-10 se documentan
en [HU-05 — Registro de teléfonos de prueba](backend_architecture.md#hu-05--registro-de-teléfonos-de-prueba).
La clasificación del bot y la carrera con creación de clientes siguen pendientes;
no se consideran implementadas por completar este registro.

### Nota de implementación — HU-08

Se incorpora el servicio backend interno `findOrCreateCustomer(phone, name?)` para
RF-HU08-1 a RF-HU08-5. Reutiliza `normalizePhone`, conserva nombres con contenido y
clasificación histórica, y coordina el alta con HU-05 mediante un bloqueo transaccional
compartido por teléfono. No se añaden endpoints ni UI. El contrato, los conflictos de
ámbito y los límites de HT-10 están en `backend_architecture.md`, sección HU-08.
Las pruebas con dependencias simuladas no sustituyen la comprobación física de
concurrencia en PostgreSQL, pendiente de autorización local. HU-09, HU-10 y HT-14
deben consumir este servicio cuando se implementen o integren sus flujos.
