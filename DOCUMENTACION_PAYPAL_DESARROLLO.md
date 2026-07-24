# Documentacion tecnica del desarrollo PayPal

Este documento describe la integracion de PayPal Sandbox implementada en Desert Perfum. Sirve como referencia para mantenimiento, ajustes futuros, pruebas y migracion a produccion.

## Objetivo de la integracion

La integracion permite que el cliente pague el carrito con PayPal. El navegador nunca define el total final de la compra. Angular solo envia productos y cantidades; el backend consulta precios reales en MySQL, crea la orden en PayPal, captura el pago, registra la compra y descuenta inventario.

## Flujo general

```text
Angular carrito
  -> envia productId + quantity
Backend FastAPI
  -> consulta productos/precios/stock en MySQL
  -> crea orden en PayPal Orders API
  -> guarda orden CREATED en MySQL
Angular PayPal SDK
  -> muestra boton PayPal
  -> cliente aprueba pago con cuenta Sandbox
Angular
  -> solicita captura al backend
Backend FastAPI
  -> captura orden en PayPal
  -> guarda capture id
  -> registra cliente
  -> registra logs
  -> descuenta stock
  -> espera confirmacion webhook
PayPal Webhook
  -> envia PAYMENT.CAPTURE.COMPLETED al backend
Backend FastAPI
  -> registra WEBHOOK_PAYMENT.CAPTURE.COMPLETED SUCCESS
  -> responde webhookConfirmed=true
Angular
  -> cierra carrito
  -> redirige a pago exitoso
Vista pago exitoso
  -> consulta detalle de orden
  -> muestra resumen al cliente
```

## Arquitectura

```text
Proyecto tienda/Desert Perfum Angular/
  Backend DesertPerfum/
    app/
      core/config.py
      main.py
      api/v1/router.py
      modules/payments/
        model.py
        paypal_client.py
        router.py
        schema.py
        service.py
      modules/products/
        model.py
        router.py
        service.py
        repository.py

  desertPerfum/
    src/app/
      core/services/
        cart.service.ts
        checkout.service.ts
      shared/components/
        cart-drawer/
        paypal-checkout/
      features/checkout/pages/
        payment-success-page/
      app-routing.module.ts
      app.module.ts
    src/environments/
      environment.ts
      environment.prod.ts
```

### Diagrama de arquitectura

```mermaid
flowchart LR
  subgraph Frontend["Frontend Angular - desertPerfum"]
    Cart["Cart Drawer"]
    PayPalButton["paypal-checkout.component"]
    CheckoutService["checkout.service.ts"]
    SuccessPage["payment-success-page"]
  end

  subgraph Backend["Backend FastAPI - Backend DesertPerfum"]
    ApiRouter["api/v1/router.py"]
    PaymentsRouter["payments/router.py"]
    PaymentService["payments/service.py"]
    PayPalClient["payments/paypal_client.py"]
    Models["payments/model.py"]
  end

  subgraph Database["MySQL"]
    Products["productos"]
    Orders["ordenes_compra"]
    OrderItems["ordenes_compra_items"]
    Customers["clientes"]
    PayPalLogs["paypal_api_logs"]
  end

  subgraph PayPal["PayPal Sandbox/Live"]
    PayPalSdk["JavaScript SDK"]
    OrdersApi["Orders API"]
    WebhookApi["Webhook Events"]
    VerifyApi["Verify Webhook Signature API"]
  end

  Cart --> PayPalButton
  PayPalButton --> PayPalSdk
  PayPalButton --> CheckoutService
  CheckoutService --> ApiRouter
  ApiRouter --> PaymentsRouter
  PaymentsRouter --> PaymentService
  PaymentService --> PayPalClient
  PaymentService --> Products
  PaymentService --> Orders
  PaymentService --> OrderItems
  PaymentService --> Customers
  PaymentService --> PayPalLogs
  PayPalClient --> OrdersApi
  WebhookApi --> PaymentsRouter
  PayPalClient --> VerifyApi
  SuccessPage --> CheckoutService
```

### Diagrama de flujo PayPal con webhook

```mermaid
sequenceDiagram
  autonumber
  participant C as Cliente
  participant A as Angular
  participant B as Backend FastAPI
  participant DB as MySQL
  participant P as PayPal Orders API
  participant W as PayPal Webhook

  C->>A: Agrega productos y aprueba PayPal
  A->>B: POST /api/paypal/orders
  B->>DB: Consulta precios y stock reales
  B->>P: POST /v2/checkout/orders
  P-->>B: orderId CREATED
  B->>DB: Guarda orden CREATED e items
  B-->>A: orderId
  A->>P: Cliente aprueba pago en SDK
  A->>B: POST /api/paypal/orders/{orderId}/capture
  B->>P: POST /v2/checkout/orders/{orderId}/capture
  P-->>B: status COMPLETED + captureId
  B->>DB: Guarda CAPTURE_ORDER SUCCESS y marca orden COMPLETED
  B->>DB: Descuenta stock y registra cliente
  B->>DB: Espera WEBHOOK_PAYMENT.CAPTURE.COMPLETED
  W->>B: POST /api/paypal/webhook
  B->>DB: Guarda WEBHOOK_PAYMENT.CAPTURE.COMPLETED SUCCESS
  DB-->>B: Webhook confirmado
  B-->>A: webhookConfirmed=true
  A->>A: Limpia carrito y navega a /pago-exitoso/:orderId
  A->>B: GET /api/paypal/orders/{orderId}
  B->>DB: Consulta resumen de orden
  B-->>A: Detalle de compra
```

### Diagrama de estados de pago

```mermaid
stateDiagram-v2
  [*] --> CREATED: Backend crea orden PayPal
  CREATED --> COMPLETED: Capture PayPal COMPLETED
  COMPLETED --> WEBHOOK_CONFIRMED: PAYMENT.CAPTURE.COMPLETED recibido
  COMPLETED --> WEBHOOK_PENDING: No llega webhook dentro del timeout
  CREATED --> CAPTURE_FAILED: PayPal no completa captura
  WEBHOOK_CONFIRMED --> SuccessPage: Angular navega a pago exitoso
  WEBHOOK_PENDING --> PendingMessage: Angular muestra verificacion pendiente
  CAPTURE_FAILED --> ErrorMessage: Angular muestra error de pago
  WEBHOOK_CONFIRMED --> REFUNDED: PAYMENT.CAPTURE.REFUNDED
  WEBHOOK_CONFIRMED --> REVERSED: PAYMENT.CAPTURE.REVERSED
```

## Configuracion

### Backend

Archivo:

```text
Backend DesertPerfum/.env
```

Variables usadas:

```env
PAYPAL_ENV=sandbox
PAYPAL_CURRENCY=MXN
PAYPAL_CLIENT_ID=TU_CLIENT_ID_SANDBOX
PAYPAL_CLIENT_SECRET=TU_CLIENT_SECRET_SANDBOX
```

Notas:

- `PAYPAL_CLIENT_SECRET` solo debe existir en backend.
- `PAYPAL_ENV=sandbox` usa `https://api-m.sandbox.paypal.com`.
- `PAYPAL_ENV=live` usa `https://api-m.paypal.com`.
- Para produccion se debe usar una app PayPal Live, no credenciales Sandbox.

### Frontend

Archivos:

```text
desertPerfum/src/environments/environment.ts
desertPerfum/src/environments/environment.prod.ts
```

Variables usadas:

```ts
export const environment = {
  production: false,
  apiUrl: 'http://127.0.0.1:8000/api',
  paypalClientId: 'TU_CLIENT_ID_SANDBOX',
  paypalCurrency: 'MXN'
};
```

Notas:

- `paypalClientId` se usa en el navegador para cargar el SDK de PayPal.
- El `Client Secret` nunca debe estar en Angular.

## Base de datos

### Tablas usadas

La integracion usa estas tablas:

```text
clientes
ordenes_compra
ordenes_compra_items
paypal_api_logs
productos
```

### `ordenes_compra`

Guarda la orden general de compra.

Campos principales:

```text
id
cliente_id
paypal_order_id
paypal_capture_id
paypal_payer_id
estado
moneda
subtotal
envio
impuestos
total
nombre_cliente
email_cliente
fecha_creacion
fecha_pago
fecha_update
```

Estados esperados:

```text
CREATED
COMPLETED
CAPTURE_FAILED
```

PayPal puede devolver otros estados, por ejemplo:

```text
APPROVED
VOIDED
PAYER_ACTION_REQUIRED
```

### `ordenes_compra_items`

Guarda los productos comprados.

Campos principales:

```text
id
orden_id
producto_id
nombre_producto
cantidad
precio_unitario
subtotal
fecha_creacion
```

El precio unitario se guarda al momento de crear la orden. Esto conserva historico aunque el precio del producto cambie despues.

### `clientes`

Guarda la informacion del comprador PayPal.

Campos principales:

```text
id
nombre
email
telefono
paypal_payer_id
fecha_creacion
fecha_update
```

El cliente se crea o reutiliza al capturar el pago, usando `paypal_payer_id` o `email`.

### `paypal_api_logs`

Guarda bitacora de peticiones y respuestas hacia PayPal.

Campos principales:

```text
id
orden_id
paypal_order_id
paypal_capture_id
accion
metodo_http
endpoint
request_payload
response_payload
http_status
estado
mensaje_error
fecha_creacion
```

Acciones usadas:

```text
CREATE_ORDER
CAPTURE_ORDER
```

Estados usados:

```text
SUCCESS
ERROR
```

## Backend FastAPI

### `app/core/config.py`

Responsabilidades:

- Leer `.env`.
- Configurar MySQL.
- Configurar PayPal.
- Resolver URL base de PayPal segun ambiente.

Propiedad importante:

```py
settings.paypal_base_url
```

Devuelve:

```text
https://api-m.sandbox.paypal.com
```

o:

```text
https://api-m.paypal.com
```

### `app/modules/payments/paypal_client.py`

Responsabilidades:

- Solicitar access token OAuth a PayPal.
- Crear orden PayPal.
- Capturar orden PayPal.
- Traducir errores HTTP de PayPal a `PayPalClientError`.

Metodos principales:

```py
create_order(payload)
capture_order(order_id)
```

Endpoints PayPal usados:

```text
POST /v1/oauth2/token
POST /v2/checkout/orders
POST /v2/checkout/orders/{order_id}/capture
```

### `app/modules/payments/service.py`

Es la capa principal de negocio.

Responsabilidades:

- Recibir `productId` y `quantity`.
- Agrupar cantidades repetidas.
- Consultar productos reales en MySQL.
- Validar precio existente.
- Validar stock suficiente.
- Calcular total real.
- Crear payload de PayPal.
- Guardar orden en `ordenes_compra`.
- Guardar items en `ordenes_compra_items`.
- Guardar logs en `paypal_api_logs`.
- Capturar pago.
- Guardar cliente en `clientes`.
- Descontar stock.
- Entregar detalle de orden.

Metodos principales:

```py
create_paypal_order(cart_items)
capture_paypal_order(paypal_order_id)
get_paypal_order(paypal_order_id)
```

### `app/modules/payments/router.py`

Expone endpoints HTTP.

#### Obtener configuracion publica PayPal

```http
GET /api/paypal/config
```

Respuesta:

```json
{
  "clientId": "...",
  "currency": "MXN",
  "environment": "sandbox"
}
```

#### Crear orden

```http
POST /api/paypal/orders
```

Body:

```json
{
  "items": [
    {
      "productId": 1,
      "quantity": 1
    }
  ]
}
```

Respuesta:

```json
{
  "orderId": "4BU164494C1348832",
  "total": "4380.00",
  "currency": "MXN"
}
```

#### Capturar orden

```http
POST /api/paypal/orders/{orderId}/capture
```

Respuesta:

```json
{
  "orderId": "4BU164494C1348832",
  "captureId": "23763805RC219760W",
  "status": "COMPLETED",
  "total": "4380.00",
  "currency": "MXN"
}
```

#### Obtener detalle de orden

```http
GET /api/paypal/orders/{orderId}
```

#### Recibir webhook PayPal

```http
POST /api/paypal/webhook
```

El endpoint recibe eventos enviados por PayPal y verifica la firma con:

```text
POST /v1/notifications/verify-webhook-signature
```

Variables requeridas:

```env
PAYPAL_WEBHOOK_ID=TU_WEBHOOK_ID_SANDBOX_O_LIVE
PAYPAL_VERIFY_WEBHOOK_SIGNATURE=true
PAYPAL_WAIT_FOR_WEBHOOK_CONFIRMATION=true
PAYPAL_WEBHOOK_CONFIRMATION_TIMEOUT_SECONDS=15
```

En pruebas locales con simulador se puede desactivar temporalmente:

```env
PAYPAL_VERIFY_WEBHOOK_SIGNATURE=false
```

`PAYPAL_WAIT_FOR_WEBHOOK_CONFIRMATION=true` activa la espera del webhook despues
de capturar la orden. El endpoint `/api/paypal/orders/{orderId}/capture` espera
hasta `PAYPAL_WEBHOOK_CONFIRMATION_TIMEOUT_SECONDS` segundos para encontrar en
`paypal_api_logs` un `WEBHOOK_PAYMENT.CAPTURE.COMPLETED` exitoso de esa orden.

Este comportamiento se usa para que Angular solo mande al cliente a pago exitoso
cuando el pago fue capturado y tambien confirmado por webhook.

##### Configurar ngrok para pruebas locales

PayPal no puede enviar eventos a `localhost` o `127.0.0.1`. Para probar el
webhook localmente se debe exponer el backend con una URL publica HTTPS.

Instalar ngrok:

```powershell
winget install ngrok.ngrok
```

Si PowerShell muestra:

```text
ngrok : El termino 'ngrok' no se reconoce...
```

cerrar y volver a abrir PowerShell. Si persiste, instalar manualmente desde:

```text
https://ngrok.com/download
```

Configurar cuenta y authtoken:

1. Crear/verificar cuenta en `https://dashboard.ngrok.com/signup`.
2. Abrir `https://dashboard.ngrok.com/get-started/your-authtoken`.
3. Copiar y ejecutar el comando:

```powershell
ngrok config add-authtoken TU_TOKEN
```

Si aparece:

```text
ERR_NGROK_121
Your ngrok-agent version is too old
```

actualizar ngrok:

```powershell
ngrok update
```

o:

```powershell
winget upgrade ngrok.ngrok
```

Verificar version:

```powershell
ngrok version
```

Con el backend corriendo en `http://localhost:8000`, ejecutar en otra terminal:

```powershell
ngrok http 8000
```

Ngrok mostrara una salida similar:

```text
Forwarding https://chitchat-flop-uselessly.ngrok-free.dev -> http://localhost:8000
```

La URL publica del webhook queda:

```text
https://chitchat-flop-uselessly.ngrok-free.dev/api/paypal/webhook
```

Esa URL se registra en PayPal Developer, dentro de la app REST Sandbox, seccion
`Webhooks`.

Durante la prueba, mantener abierta la terminal donde corre ngrok. Para revisar
si PayPal envio el evento, abrir el inspector local:

```text
http://127.0.0.1:4040
```

Si aparece un `POST /api/paypal/webhook`, PayPal si llego a ngrok y al backend.

Eventos manejados:

```text
PAYMENT.CAPTURE.COMPLETED
PAYMENT.CAPTURE.DENIED
PAYMENT.CAPTURE.DECLINED
PAYMENT.CAPTURE.FAILED
PAYMENT.CAPTURE.PENDING
PAYMENT.CAPTURE.REFUNDED
PAYMENT.CAPTURE.REVERSED
```

Comportamiento:

- Si llega `PAYMENT.CAPTURE.COMPLETED` y la orden local no esta completada,
  valida monto y moneda, guarda `paypal_capture_id`, marca `COMPLETED`, asigna
  `fecha_pago` y descuenta stock.
- Si la orden ya esta `COMPLETED`, el webhook se procesa como idempotente y no
  descuenta stock de nuevo.
- Si llega un evento de reembolso o reverso, actualiza el estado local a
  `REFUNDED` o `REVERSED`.
- Todos los eventos se registran en `paypal_api_logs` con accion
  `WEBHOOK_*`.

##### Flujo con confirmacion webhook hacia Angular

Flujo actual:

```text
Angular onApprove
  -> POST /api/paypal/orders/{orderId}/capture
Backend
  -> captura orden en PayPal
  -> guarda CAPTURE_ORDER SUCCESS
  -> espera WEBHOOK_PAYMENT.CAPTURE.COMPLETED hasta 15 segundos
PayPal
  -> POST /api/paypal/webhook
Backend webhook
  -> guarda WEBHOOK_PAYMENT.CAPTURE.COMPLETED SUCCESS
Backend capture
  -> responde webhookConfirmed=true
Angular
  -> limpia carrito
  -> cierra carrito
  -> navega a /pago-exitoso/:orderId
```

Respuesta del endpoint de captura cuando el webhook confirma correctamente:

```json
{
  "orderId": "5W2788511B2942645",
  "captureId": "2BP39353RN946140J",
  "status": "COMPLETED",
  "total": "2999.00",
  "currency": "MXN",
  "webhookConfirmed": true,
  "verificationStatus": "WEBHOOK_CONFIRMED",
  "verificationMessage": "Pago confirmado por webhook PayPal."
}
```

Respuesta cuando PayPal capturo el pago, pero el webhook no llego dentro del
tiempo configurado:

```json
{
  "orderId": "5J654276XF292014L",
  "captureId": "1T7232474H797403T",
  "status": "COMPLETED",
  "total": "7999.00",
  "currency": "MXN",
  "webhookConfirmed": false,
  "verificationStatus": "WEBHOOK_PENDING",
  "verificationMessage": "El pago fue capturado, pero aun no recibimos la confirmacion del webhook."
}
```

En `WEBHOOK_PENDING`, Angular no navega automaticamente a pago exitoso y muestra
el mensaje de verificacion pendiente. El carrito no se limpia en ese punto para
evitar comunicar una compra como finalizada sin confirmacion de webhook.

Estados de verificacion usados por el frontend:

```text
CAPTURE_CONFIRMED   Captura confirmada sin esperar webhook.
WEBHOOK_CONFIRMED   Captura y webhook confirmados.
WEBHOOK_PENDING     Captura completada, webhook aun no observado.
WEBHOOK_ERROR       PayPal envio webhook con error para esa orden.
```

Nota tecnica: la espera del webhook refresca la transaccion de lectura en cada
intento para evitar que MySQL mantenga una lectura antigua durante el polling.

Respuesta:

```json
{
  "id": 2,
  "orderId": "4BU164494C1348832",
  "captureId": "23763805RC219760W",
  "status": "COMPLETED",
  "paymentMethod": "PayPal Sandbox",
  "currency": "MXN",
  "subtotal": "4380.00",
  "shipping": "0.00",
  "taxes": "0.00",
  "total": "4380.00",
  "customer": {
    "name": "John Doe",
    "email": "sb-gudbg51335399@personal.example.com",
    "paypalPayerId": "7T9DX3VFKDHKL"
  },
  "items": [
    {
      "productId": 1,
      "productName": "Sauvage Elixir",
      "quantity": 1,
      "unitPrice": "4380.00",
      "subtotal": "4380.00"
    }
  ],
  "createdAt": "2026-05-23T20:53:38",
  "paidAt": "2026-05-23T20:58:18"
}
```

## Frontend Angular

### `cart.service.ts`

Responsabilidades:

- Mantener items del carrito.
- Abrir/cerrar drawer.
- Vaciar carrito.
- Actualizar cantidades.

Metodos importantes:

```ts
addProduct(product)
updateQuantity(productId, quantity)
clear()
open()
close()
```

### `checkout.service.ts`

Responsabilidades:

- Crear orden PayPal desde Angular.
- Capturar orden PayPal.
- Consultar detalle de orden para la vista de pago exitoso.

Metodos:

```ts
createPayPalOrder(items)
capturePayPalOrder(orderId)
getPayPalOrder(orderId)
```

Importante:

Angular envia:

```ts
{
  productId: number;
  quantity: number;
}
```

No envia precio ni total final.

### `paypal-checkout.component`

Archivos:

```text
src/app/shared/components/paypal-checkout/paypal-checkout.component.ts
src/app/shared/components/paypal-checkout/paypal-checkout.component.html
src/app/shared/components/paypal-checkout/paypal-checkout.component.scss
```

Responsabilidades:

- Cargar PayPal JavaScript SDK.
- Renderizar botones PayPal.
- Crear orden llamando al backend.
- Capturar orden llamando al backend.
- Cerrar y limpiar carrito al completar pago.
- Mostrar overlay con spinner durante 3 segundos.
- Redirigir a `/pago-exitoso/:orderId`.

Comportamiento despues de pago exitoso:

```text
CAPTURE_ORDER COMPLETED
  -> cartService.clear()
  -> cartService.close()
  -> muestra spinner 3 segundos
  -> router.navigate(['/pago-exitoso', orderId])
```

### `payment-success-page`

Archivos:

```text
src/app/features/checkout/pages/payment-success-page/payment-success-page.component.ts
src/app/features/checkout/pages/payment-success-page/payment-success-page.component.html
src/app/features/checkout/pages/payment-success-page/payment-success-page.component.scss
```

Ruta:

```text
/pago-exitoso/:orderId
```

Responsabilidades:

- Cerrar carrito al cargar.
- Leer `orderId` desde URL.
- Consultar `GET /api/paypal/orders/{orderId}`.
- Mostrar resumen completo de compra.
- Animar entrada de la pantalla y secciones.

Datos mostrados:

- Estado del pago.
- Forma de pago.
- Folio PayPal.
- Capture ID.
- Fecha de pago.
- Nombre del cliente.
- Correo del cliente.
- ID comprador PayPal.
- Productos.
- Cantidades.
- Precio unitario.
- Subtotal.
- Envio.
- Impuestos.
- Total pagado.

### Rutas Angular

Archivo:

```text
src/app/app-routing.module.ts
```

Ruta agregada:

```ts
{ path: 'pago-exitoso/:orderId', component: PaymentSuccessPageComponent }
```

## Seguridad

Reglas importantes:

- El `Client Secret` solo vive en backend.
- Angular nunca debe calcular el total confiable.
- El backend siempre consulta precios reales.
- El backend valida stock antes de crear orden.
- El backend descuenta stock solo despues de captura `COMPLETED`.
- No guardar tokens OAuth completos en base de datos.
- No exponer payloads con secretos.
- No usar credenciales Sandbox en produccion.

## Pruebas manuales

### Crear orden sin capturar

```powershell
cd "C:\Users\aluca\Downloads\Proyecto tienda\Desert Perfum Angular\Backend DesertPerfum"

$body = @{
  items = @(
    @{
      productId = 1
      quantity = 1
    }
  )
} | ConvertTo-Json -Depth 4

Invoke-RestMethod `
  -Uri "http://127.0.0.1:8000/api/paypal/orders" `
  -Method Post `
  -ContentType "application/json" `
  -Body $body
```

Resultado esperado:

```json
{
  "orderId": "...",
  "total": "4380.00",
  "currency": "MXN"
}
```

### Ver detalle de una orden

```powershell
Invoke-RestMethod "http://127.0.0.1:8000/api/paypal/orders/ORDER_ID"
```

### Probar flujo completo en navegador

1. Arrancar backend.
2. Arrancar frontend.
3. Agregar producto al carrito.
4. Abrir carrito.
5. Presionar PayPal.
6. Iniciar sesion con cuenta Personal Sandbox.
7. Confirmar pago.
8. Ver spinner de 3 segundos.
9. Confirmar redireccion a `/pago-exitoso/:orderId`.
10. Revisar orden en MySQL.

## Consultas MySQL de verificacion

### Ultimas ordenes

```sql
SELECT id, cliente_id, paypal_order_id, paypal_capture_id, estado, moneda, total, fecha_pago
FROM ordenes_compra
ORDER BY id DESC
LIMIT 10;
```

### Items comprados

```sql
SELECT orden_id, producto_id, nombre_producto, cantidad, precio_unitario, subtotal
FROM ordenes_compra_items
ORDER BY id DESC
LIMIT 20;
```

### Logs PayPal

```sql
SELECT id, orden_id, paypal_order_id, paypal_capture_id, accion, http_status, estado, mensaje_error, fecha_creacion
FROM paypal_api_logs
ORDER BY id DESC
LIMIT 20;
```

### Cliente registrado

```sql
SELECT id, nombre, email, paypal_payer_id, fecha_creacion
FROM clientes
ORDER BY id DESC
LIMIT 10;
```

### Stock de producto

```sql
SELECT ID, NOMBRE, STOCK, PRECIO
FROM productos
WHERE ID = 1;
```

## Errores comunes

### `invalid_client`

PayPal rechazo las credenciales.

Revisar:

- `PAYPAL_ENV=sandbox`.
- `PAYPAL_CLIENT_ID` de app REST Sandbox.
- `PAYPAL_CLIENT_SECRET` de la misma app.
- No mezclar credenciales Live con Sandbox.

### No aparece el boton PayPal

Revisar:

- `paypalClientId` configurado en Angular.
- Frontend reiniciado despues de cambiar environment.
- Carrito con productos.
- Conexion a internet para cargar SDK.
- Consola del navegador.

### Peticion `xoplatform/logger/api/logger?disableSetCookie=true` en rojo

En DevTools puede aparecer una peticion del SDK de PayPal hacia:

```text
https://www.sandbox.paypal.com/xoplatform/logger/api/logger?disableSetCookie=true
```

Esta peticion no pertenece al backend de Desert Perfum. Es una llamada interna
del SDK JavaScript de PayPal para telemetria/logs del boton y puede verse afectada
por cookies, extensiones de privacidad, politicas del navegador, bloqueadores o el
comportamiento propio de Sandbox.

No debe considerarse un fallo del pago si los endpoints principales fueron
exitosos:

```text
POST /api/paypal/orders                   -> CREATE_ORDER SUCCESS
POST /api/paypal/orders/{orderId}/capture -> CAPTURE_ORDER SUCCESS
POST /api/paypal/webhook                  -> WEBHOOK_PAYMENT.CAPTURE.COMPLETED SUCCESS
```

Para diagnosticar un pago real, priorizar:

- Respuesta de `POST /api/paypal/orders/{orderId}/capture`.
- Estado de la orden en `ordenes_compra.estado`.
- `paypal_capture_id` guardado.
- Logs `CAPTURE_ORDER` y `WEBHOOK_*` en `paypal_api_logs`.
- Inspector de ngrok `http://127.0.0.1:4040` durante pruebas locales.

### La orden se crea pero no captura

Revisar:

- Cuenta Personal Sandbox usada para pagar.
- Logs `paypal_api_logs`.
- Estado de PayPal.
- Respuesta de `CAPTURE_ORDER`.

### No descuenta stock

Revisar:

- Que la orden tenga `estado = COMPLETED`.
- Que exista item en `ordenes_compra_items`.
- Que `productos.ID` coincida con `producto_id`.
- Que no haya error registrado en `paypal_api_logs`.

### El carrito queda abierto en pago exitoso

Ya fue corregido:

- `paypal-checkout.component.ts` llama `cartService.close()`.
- `payment-success-page.component.ts` tambien cierra el carrito al iniciar.

## Cambios frecuentes y donde hacerlos

### Cambiar moneda

Backend:

```env
PAYPAL_CURRENCY=MXN
```

Frontend:

```ts
paypalCurrency: 'MXN'
```

Tambien verificar que la cuenta PayPal acepte esa moneda.

### Agregar envio

Modificar:

```text
app/modules/payments/service.py
```

Puntos:

- Calcular `shipping`.
- Agregarlo a `PaymentOrder`.
- Agregar `shipping` en `amount.breakdown` del payload PayPal.
- Actualizar vista de pago exitoso si se requiere desglose adicional.

### Agregar impuestos

Modificar:

```text
app/modules/payments/service.py
```

Puntos:

- Calcular `taxes`.
- Agregar `tax_total` al payload PayPal.
- Guardar `impuestos`.
- Mostrarlo en vista de pago exitoso.

### Agregar envio/direccion del comprador

Posibles fuentes:

- Datos retornados por PayPal en capture.
- Formulario propio antes del pago.

Archivos a tocar:

```text
app/modules/payments/schema.py
app/modules/payments/model.py
app/modules/payments/service.py
payment-success-page.component.*
```

### Migrar a produccion

1. Crear app PayPal Live.
2. Confirmar que la app PayPal Live pertenece a la cuenta PayPal del dueno del
   negocio. Las credenciales Live de esa app determinan a que cuenta PayPal
   comerciante llegan los cobros.
3. Verificar en la cuenta PayPal del dueno que exista una cuenta bancaria/CLABE
   asociada y validada. La cuenta bancaria no se configura en Angular ni en el
   backend; se configura dentro de PayPal.
4. Cambiar backend:

```env
PAYPAL_ENV=live
PAYPAL_CLIENT_ID=CLIENT_ID_LIVE
PAYPAL_CLIENT_SECRET=SECRET_LIVE
```

5. Cambiar Angular:

```ts
paypalClientId: 'CLIENT_ID_LIVE'
```

6. Revisar URL publica del backend y CORS.
7. Verificar HTTPS.
8. Configurar webhook Live en PayPal apuntando al backend publico:

```text
https://TU_DOMINIO_PUBLICO/api/paypal/webhook
```

9. Actualizar `PAYPAL_WEBHOOK_ID` con el ID del webhook Live.
10. Mantener `PAYPAL_VERIFY_WEBHOOK_SIGNATURE=true` en produccion.
11. Hacer pago real de bajo monto.

### Confirmar que los pagos llegan al dueno

El dinero no se envia directamente desde Angular a una cuenta bancaria. El flujo
real es:

```text
Comprador -> PayPal Checkout -> cuenta PayPal comerciante del dueno -> banco/CLABE asociada en PayPal
```

Puntos de verificacion:

- `PAYPAL_ENV=live` debe estar activo en el backend.
- `PAYPAL_CLIENT_ID` y `PAYPAL_CLIENT_SECRET` deben ser credenciales Live de la
  app creada desde la cuenta PayPal del dueno.
- `paypalClientId` en Angular debe ser el mismo `CLIENT_ID_LIVE`.
- Al capturar el pago, PayPal debe responder `status: COMPLETED`.
- En la base de datos debe guardarse `paypal_capture_id`.
- En `paypal_api_logs` debe existir `CAPTURE_ORDER SUCCESS`.
- Si el webhook esta activo, tambien debe existir
  `WEBHOOK_PAYMENT.CAPTURE.COMPLETED SUCCESS`.
- El dueno debe ver la transaccion en su cuenta PayPal Live.
- En Mexico, PayPal transfiere los fondos recibidos a la cuenta bancaria/CLABE
  asociada en PayPal. El retiro a banco suele tardar 1 a 3 dias habiles; puede
  variar por revision o por el banco.

Fuentes PayPal:

- https://developer.paypal.com/docs/api/orders/v2/
- https://www.paypal.com/mx/cshelp/article/%C2%BFc%C3%B3mo-hago-para-recibir-fondos-por-medio-de-paypal-help667
- https://www.paypal.com/mx/cshelp/article/%C2%BFc%C3%B3mo-puedo-retirar-fondos-y-transferirlos-a-mi-cuenta-bancaria-help394

## Checklist antes de modificar PayPal

- Ejecutar `npm run build`.
- Ejecutar `python -m compileall app`.
- Probar creacion de orden.
- Probar captura en Sandbox.
- Verificar `ordenes_compra`.
- Verificar `ordenes_compra_items`.
- Verificar `clientes`.
- Verificar `paypal_api_logs`.
- Verificar descuento de stock.
- Verificar vista `/pago-exitoso/:orderId`.

## Comandos de validacion

Backend:

```powershell
cd "C:\Users\aluca\Downloads\Proyecto tienda\Desert Perfum Angular\Backend DesertPerfum"
python -m compileall app
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Frontend:

```powershell
cd "C:\Users\aluca\Downloads\Proyecto tienda\Desert Perfum Angular\desertPerfum"
npm run build
npm start
```

## Estado validado

Durante el desarrollo se valido una compra Sandbox con:

```text
Estado: COMPLETED
Forma de pago: PayPal Sandbox
Cliente: John Doe
Producto: Sauvage Elixir
Total: 4380.00 MXN
Logs: CREATE_ORDER SUCCESS, CAPTURE_ORDER SUCCESS
Stock: decrementado correctamente
```
