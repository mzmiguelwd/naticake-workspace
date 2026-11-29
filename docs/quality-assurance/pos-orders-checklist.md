# Plan de pruebas manuales — Registro de pedidos (Caja / POS)

## Precondiciones

- [ ] Usuario autenticado con rol **Cajero** o **Administrador** en `/pos`.
- [ ] Al menos **2 categorías** con productos activos (idealmente uno con foto/descripción y otro sin foto).
- [ ] Al menos **1 cliente** ya registrado en la base de datos.
- [ ] Al menos **1 evento activo** (para probar la sección _Evento o feria_).
- [ ] Probar tanto en **móvil** (iOS/Android) como en **escritorio**.

---

## 1. Catálogo, búsqueda y carrito (`LiveCheckoutTab` & `CheckoutDialog`)

| ID        | Caso de prueba                  | Pasos                                                                                                         | Resultado esperado                                                                                                                           | Estado |
| --------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| **CA-01** | Búsqueda y filtro por categoría | Escribir parte del nombre de un producto y alternar chips de categorías (`Todas`, categoría específica).      | Filtra en tiempo real sin perder el estado del carrito. Si no hay coincidencias, muestra `EmptyState`.                                       | [ ]    |
| **CA-02** | Detalle de producto             | Tocar el ícono `i` en una tarjeta y luego pulsar **+ Agregar**.                                               | Abre el modal con foto/placeholder, categoría, tiempo de preparación, precio y descripción. Al agregar, suma 1 al carrito y cierra el modal. | [ ]    |
| **CA-03** | Límites de cantidad             | Intentar agregar más de **50 unidades** de un mismo producto o superar **99 unidades** totales en el carrito. | El sistema bloquea el incremento al llegar a 50 por producto o 99 totales sin lanzar errores.                                                | [ ]    |
| **CA-04** | Edición dentro del modal        | Abrir **Ver pedido**, usar `-`, `+`, ícono de papelera y **Vaciar carrito**.                                  | Recalcula ítems y subtotal al instante. Al vaciar carrito, cierra el modal y oculta el botón flotante.                                       | [ ]    |
| **CA-05** | Desplazamiento del `Toaster`    | Crear un pedido y, mientras el toast sigue visible, agregar un producto al carrito.                           | El toast sube suavemente por encima del botón **Ver pedido** sin solaparse. Los últimos productos siguen siendo accesibles al hacer scroll.  | [ ]    |

---

## 2. Venta rápida en mostrador (Happy Path)

| ID        | Caso de prueba                     | Configuración                                                                                                                            | Resultado esperado                                                                                                                                                                                  | Estado |
| --------- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| **MO-01** | Venta inmediata pagada en efectivo | 1+ productos · Sin descuento · Cliente mostrador (vacío) · **En tienda** · **Ahora** · Pago total en **Efectivo** · **Entregado ahora**. | Modal se cierra, carrito queda vacío, aparece toast verde `Pedido #N registrado` (3 s) con enlace **Ver pedidos**. Al tocar **Ver pedidos**, navega a `/pos?tab=orders` y sube el scroll al inicio. | [ ]    |
| **MO-02** | Venta para cocina (`PENDING`)      | Igual que MO-01, pero seleccionando estado inicial **Por preparar**.                                                                     | Pedido se crea con estado `PENDING`, aparece en el tab **Pedidos** y se refleja en **Cocina (KDS)**.                                                                                                | [ ]    |

---

## 3. Descuentos y combos (`CheckoutDiscount`)

| ID        | Caso de prueba                   | Pasos                                                                                                 | Resultado esperado                                                                                                            | Estado |
| --------- | -------------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------ |
| **DS-01** | Atajo `Combo (-$1.000)`          | Con subtotal > `$1.000`, activar el botón **Combo (-$1.000)**.                                        | Aplica descuento de `$1.000`, asigna motivo `Combo`, actualiza el resumen del acordeón y recalcula el total a pagar.          | [ ]    |
| **DS-02** | Combo con subtotal insuficiente  | Con subtotal ≤ `$1.000`, abrir _Combo o descuento_.                                                   | El resumen indica `Sin descuento` y el botón **Combo (-$1.000)** aparece deshabilitado.                                       | [ ]    |
| **DS-03** | Modo "Dejar en…"                 | Seleccionar **Dejar en…**, ingresar un precio final menor al subtotal y confirmar (Enter o blur).     | Calcula automáticamente la diferencia como descuento y exige motivo.                                                          | [ ]    |
| **DS-04** | Modo "Descontar monto"           | Seleccionar **Descontar monto**, ingresar valor válido y elegir un chip rápido (`Cliente frecuente`). | Aplica el descuento exacto y actualiza el total.                                                                              | [ ]    |
| **DS-05** | Validación de motivo obligatorio | Aplicar un descuento > `$0`, borrar el motivo y pulsar **Confirmar pedido**.                          | Bloquea el envío, abre _Combo o descuento_, hace scroll y foco al campo de motivo y muestra `Indica el motivo del descuento.` | [ ]    |
| **DS-06** | Validación de total en cero      | Intentar dejar el descuento igual al subtotal (sin tarifa de domicilio) y confirmar.                  | Abre _Combo o descuento_, hace scroll y foco al campo de descuento y muestra `El total del pedido debe ser mayor a cero.`     | [ ]    |
| **DS-07** | Ajuste automático de pago único  | Agregar un pago por el total completo y luego aplicar un descuento.                                   | El pago único se reduce automáticamente para coincidir con el nuevo total (no queda sobrepago).                               | [ ]    |

---

## 4. Cliente (`CheckoutCustomer`)

| ID        | Caso de prueba                | Pasos                                                                                                                           | Resultado esperado                                                                                                 | Estado |
| --------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------ |
| **CL-01** | Búsqueda de cliente existente | Escribir al menos 3 caracteres (nombre o dígitos locales del celular, ej. `300`, sin escribir `57`) y seleccionar un resultado. | Anteponiendo `+57` automáticamente en búsquedas numéricas, muestra coincidencias y autocompleta teléfono y nombre. | [ ]    |
| **CL-02** | Cliente nuevo colombiano      | Ingresar indicativo `57` y 10 dígitos locales + nombre opcional.                                                                | Permite confirmar el pedido y registra/asocia el cliente en formato `+57XXXXXXXXXX`.                               | [ ]    |
| **CL-03** | Cliente internacional         | Cambiar indicativo (ej. `1` o `34`) e ingresar entre 8 y 15 dígitos totales.                                                    | Pasa validación E.164 y guarda correctamente.                                                                      | [ ]    |
| **CL-04** | Teléfono incompleto           | Ingresar menos de 10 dígitos con `+57` y confirmar.                                                                             | Abre el acordeón _Cliente_ y muestra `Ingresa un número celular colombiano de 10 dígitos.`                         | [ ]    |

---

## 5. Entrega a domicilio (`CheckoutDelivery`)

| ID        | Caso de prueba            | Pasos                                                                                                   | Resultado esperado                                                                                                      | Estado |
| --------- | ------------------------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------ |
| **EN-01** | Cambio a Domicilio        | Seleccionar **Domicilio** en _Entrega_.                                                                 | Cambia automáticamente el estado inicial a **Por preparar** y marca el teléfono como obligatorio (`Teléfono *`).        | [ ]    |
| **EN-02** | Domicilio completo        | Ingresar teléfono válido, dirección (≥ 10 caracteres), indicaciones opcionales y tarifa (ej. `$5.000`). | Suma `$5.000` al total a pagar y crea el pedido con método `DELIVERY`.                                                  | [ ]    |
| **EN-03** | Validaciones de domicilio | Dejar teléfono vacío, dirección < 10 caracteres o tarifa vacía y confirmar.                             | Bloquea envío, abre el acordeón con el primer error, hace scroll/foco al campo y muestra los mensajes correspondientes. | [ ]    |
| **EN-04** | Regresar a En tienda      | Estando en **Domicilio** con datos llenos, volver a seleccionar **En tienda**.                          | Limpia dirección, indicaciones y tarifa, y resta la tarifa del total a pagar.                                           | [ ]    |

---

## 6. Programación (`CheckoutSchedule`)

| ID        | Caso de prueba                     | Pasos                                                                                                              | Resultado esperado                                                                                                                       | Estado |
| --------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| **PR-01** | Pedido programado válido           | Seleccionar **Programar** y elegir una fecha/hora mayor al tiempo máximo de preparación del carrito (y ≤ 30 días). | El selector de fecha se ajusta sin desbordar el diálogo en iOS, cambia el estado inicial a **Por preparar** y crea el pedido programado. | [ ]    |
| **PR-02** | Tiempo de preparación insuficiente | Seleccionar una hora muy cercana (menor a `ahora + maxPrepTime`).                                                  | Muestra `Tiempo de preparación insuficiente.`                                                                                            | [ ]    |
| **PR-03** | Fecha mayor a 30 días              | Seleccionar una fecha a más de 30 días.                                                                            | Muestra `Máximo 30 días.`                                                                                                                | [ ]    |
| **PR-04** | Volver a "Entregado ahora"         | Con un pedido programado, pulsar **Entregado ahora** en _Estado inicial_.                                          | Revierte automáticamente _Programación_ a **Ahora (inmediato)** y limpia la fecha seleccionada.                                          | [ ]    |

---

## 7. Evento o feria (`CheckoutEvent`)

| ID        | Caso de prueba                | Pasos                                                             | Resultado esperado                                                                       | Estado |
| --------- | ----------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------ |
| **EV-01** | Evento activo preseleccionado | Abrir el checkout cuando existe al menos 1 evento activo.         | La sección _Evento o feria_ aparece visible con el primer evento activo preseleccionado. | [ ]    |
| **EV-02** | Venta general sin evento      | Cambiar el selector a **Sin evento (venta general)** y confirmar. | El pedido se registra sin `eventId`.                                                     | [ ]    |
| **EV-03** | Sin eventos activos           | Desactivar todos los eventos y abrir el checkout.                 | La sección _Evento o feria_ no se muestra.                                               | [ ]    |

---

## 8. Pagos y abonos (`CheckoutPayment`)

| ID        | Caso de prueba           | Pasos                                                                                              | Resultado esperado                                                                                         | Estado |
| --------- | ------------------------ | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------ |
| **PA-01** | Pago completo único      | Dejar el monto prellenado y elegir **Efectivo**, **Transf.** o **Tarjeta**.                        | Agrega el pago, muestra `Saldo pendiente: $0` en verde (`tertiary`) y oculta el bloque de agregar pago.    | [ ]    |
| **PA-02** | Pago mixto               | Editar el monto a la mitad → pulsar **Efectivo** → luego pulsar **Transf.** con el saldo restante. | Registra ambos métodos en `initialPayments` y deja el saldo en `$0`.                                       | [ ]    |
| **PA-03** | Abono parcial            | Registrar un pago menor al total y pulsar **Confirmar pedido**.                                    | Muestra `Saldo pendiente` en rojo (`error`), permite confirmar el pedido y guarda el abono parcial.        | [ ]    |
| **PA-04** | Sin pago inicial         | No agregar ningún pago y pulsar **Confirmar pedido**.                                              | Permite crear el pedido sin pagos (contra entrega / pendiente de pago).                                    | [ ]    |
| **PA-05** | Eliminar pago registrado | Pulsar el ícono de papelera en un pago ya agregado.                                                | Elimina el pago, recalcula el saldo pendiente y vuelve a mostrar el bloque de _Monto a abonar_ prellenado. | [ ]    |

---

## 9. UX móvil, resiliencia y estados de error

| ID        | Caso de prueba             | Pasos                                                                                         | Resultado esperado                                                                            | Estado |
| --------- | -------------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------ |
| **UX-01** | Sin auto-zoom en iOS       | Tocar el buscador, teléfono, nombre, dirección, tarifa, descuento y monto a abonar en iPhone. | Ningún campo provoca zoom automático del viewport.                                            | [ ]    |
| **UX-02** | Scroll interno en `Dialog` | Abrir varios acordeones en móvil dentro de _Resumen del pedido_.                              | La cabecera (`Resumen del pedido` + `X`) permanece fija y solo hace scroll el cuerpo interno. | [ ]    |
| **UX-03** | Prevención de doble envío  | Pulsar **Confirmar pedido** con red lenta (throttling).                                       | El botón cambia a `Procesando…` y queda deshabilitado hasta recibir respuesta.                | [ ]    |
| **UX-04** | Error de red o servidor    | Desconectar el backend o activar modo offline y pulsar **Confirmar pedido**.                  | Muestra `InlineAlert` con el error sin cerrar el modal ni perder los datos ingresados.        | [ ]    |
