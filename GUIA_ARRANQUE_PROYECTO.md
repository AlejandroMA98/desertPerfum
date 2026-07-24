# Guia para arrancar Desert Perfum

Este documento explica como levantar el backend FastAPI y el frontend Angular del proyecto, incluyendo la configuracion necesaria para PayPal Sandbox.

## Estructura del proyecto

```text
Proyecto tienda/Desert Perfum Angular/
  Backend DesertPerfum/   Backend FastAPI + MySQL + PayPal
  desertPerfum/           Frontend Angular
```

## Requisitos

- MySQL/MariaDB activo.
- Base de datos `desertpermum` creada.
- Tabla `productos` con datos.
- Python 3.12 o compatible.
- Node.js y npm.
- Angular CLI disponible por `npx ng` o desde `node_modules`.
- Credenciales PayPal Sandbox configuradas.

## 1. Configurar backend

Archivo:

```text
Backend DesertPerfum/.env
```

Debe contener:

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=desertpermum
PRODUCTS_TABLE=productos

PAYPAL_ENV=sandbox
PAYPAL_CURRENCY=MXN
PAYPAL_CLIENT_ID=TU_CLIENT_ID_SANDBOX
PAYPAL_CLIENT_SECRET=TU_CLIENT_SECRET_SANDBOX
PAYPAL_WEBHOOK_ID=TU_WEBHOOK_ID_SANDBOX
PAYPAL_VERIFY_WEBHOOK_SIGNATURE=true
PAYPAL_WAIT_FOR_WEBHOOK_CONFIRMATION=true
PAYPAL_WEBHOOK_CONFIRMATION_TIMEOUT_SECONDS=15
```

Importante: `PAYPAL_CLIENT_SECRET` solo va en el backend. No debe colocarse en Angular ni compartirse publicamente.

Para pruebas locales con el simulador de webhooks, puedes poner temporalmente
`PAYPAL_VERIFY_WEBHOOK_SIGNATURE=false`. En Sandbox real y produccion debe quedarse
en `true`.

`PAYPAL_WAIT_FOR_WEBHOOK_CONFIRMATION=true` hace que el endpoint de captura espere
unos segundos el evento `PAYMENT.CAPTURE.COMPLETED` antes de responder al frontend.
Si el webhook llega correctamente, Angular limpia el carrito y navega a
`/pago-exitoso/:orderId`. Si no llega dentro del tiempo configurado, muestra un
mensaje de verificacion pendiente y no navega automaticamente.

## 2. Instalar dependencias del backend

Desde PowerShell:

```powershell
cd "C:\Users\aluca\Downloads\Proyecto tienda\Desert Perfum Angular\Backend DesertPerfum"
python -m pip install fastapi uvicorn sqlalchemy pymysql pydantic
```

Si ya las tienes instaladas, este paso se puede omitir.

## 3. Arrancar backend

Desde PowerShell:

```powershell
cd "C:\Users\aluca\Downloads\Proyecto tienda\Desert Perfum Angular\Backend DesertPerfum"
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

El backend debe quedar disponible en:

```text
http://127.0.0.1:8000
```

Prueba rapida:

```powershell
Invoke-RestMethod http://127.0.0.1:8000/
```

Respuesta esperada:

```json
{"status":"ok"}
```

## 4. Configurar frontend

Archivos:

```text
desertPerfum/src/environments/environment.ts
desertPerfum/src/environments/environment.prod.ts
```

Configuracion esperada:

```ts
export const environment = {
  production: false,
  apiUrl: 'http://127.0.0.1:8000/api',
  paypalClientId: 'TU_CLIENT_ID_SANDBOX',
  paypalCurrency: 'MXN'
};
```

En `environment.prod.ts`, `production` debe quedarse en `true`, pero el `apiUrl`, `paypalClientId` y `paypalCurrency` deben existir tambien.

## 5. Instalar dependencias del frontend

Desde PowerShell:

```powershell
cd "C:\Users\aluca\Downloads\Proyecto tienda\Desert Perfum Angular\desertPerfum"
npm install
```

Si `node_modules` ya existe y no hay errores, este paso puede omitirse.

## 6. Arrancar frontend

Desde otra ventana de PowerShell:

```powershell
cd "C:\Users\aluca\Downloads\Proyecto tienda\Desert Perfum Angular\desertPerfum"
npm start
```

El frontend debe quedar disponible en:

```text
http://localhost:4200
```

## 7. Verificar flujo PayPal Sandbox

1. Arranca MySQL.
2. Arranca backend en `http://127.0.0.1:8000`.
3. Arranca frontend en `http://localhost:4200`.
4. Entra al frontend.
5. Agrega un producto al carrito.
6. Abre el carrito.
7. Debe aparecer el boton de PayPal.
8. Haz clic en PayPal.
9. Inicia sesion con la cuenta Personal Sandbox, no con tu cuenta real.
10. Aprueba el pago.

Despues de aprobar, el backend debe:

- Capturar la orden en PayPal.
- Registrar la compra en `ordenes_compra`.
- Registrar los productos en `ordenes_compra_items`.
- Registrar logs en `paypal_api_logs`.
- Registrar/actualizar cliente en `clientes`.
- Descontar stock en `productos`.

Webhook disponible para PayPal:

```text
POST http://127.0.0.1:8000/api/paypal/webhook
```

En PayPal Developer, registra esa ruta usando una URL publica HTTPS. Para local
puedes exponer el backend con ngrok o una herramienta similar y configurar:

```text
https://TU_DOMINIO_PUBLICO/api/paypal/webhook
```

### Exponer backend local con ngrok

Instalar ngrok en Windows:

```powershell
winget install ngrok.ngrok
```

Si ngrok pide autenticacion, crea/verifica una cuenta en:

```text
https://dashboard.ngrok.com/signup
```

Luego copia tu authtoken desde:

```text
https://dashboard.ngrok.com/get-started/your-authtoken
```

Y ejecuta:

```powershell
ngrok config add-authtoken TU_TOKEN
```

Si aparece un error indicando que la version es vieja, actualiza:

```powershell
ngrok update
```

o:

```powershell
winget upgrade ngrok.ngrok
```

Con el backend corriendo en `http://localhost:8000`, abre otra terminal y ejecuta:

```powershell
ngrok http 8000
```

Ngrok mostrara algo parecido a:

```text
Forwarding https://chitchat-flop-uselessly.ngrok-free.dev -> http://localhost:8000
```

La URL que se registra en PayPal debe quedar asi:

```text
https://chitchat-flop-uselessly.ngrok-free.dev/api/paypal/webhook
```

Mantener abierta la terminal de ngrok durante las pruebas. Para revisar si PayPal
esta pegando al webhook, abrir:

```text
http://127.0.0.1:4040
```

Eventos recomendados:

```text
PAYMENT.CAPTURE.COMPLETED
PAYMENT.CAPTURE.DENIED
PAYMENT.CAPTURE.FAILED
PAYMENT.CAPTURE.PENDING
PAYMENT.CAPTURE.REFUNDED
PAYMENT.CAPTURE.REVERSED
```

## 8. Consultas utiles de MySQL

Ver ultimas ordenes:

```sql
SELECT id, paypal_order_id, paypal_capture_id, estado, moneda, total, fecha_pago
FROM ordenes_compra
ORDER BY id DESC
LIMIT 10;
```

Ver items de una orden:

```sql
SELECT orden_id, producto_id, nombre_producto, cantidad, precio_unitario, subtotal
FROM ordenes_compra_items
ORDER BY id DESC
LIMIT 10;
```

Ver logs de PayPal:

```sql
SELECT id, orden_id, paypal_order_id, accion, estado, http_status, fecha_creacion
FROM paypal_api_logs
ORDER BY id DESC
LIMIT 20;
```

Ver stock de un producto:

```sql
SELECT ID, NOMBRE, STOCK, PRECIO
FROM productos
WHERE ID = 1;
```

## 9. Antes de pasar PayPal a produccion

En desarrollo el proyecto puede usar `PAYPAL_ENV=sandbox`. En ese modo los pagos
son de prueba y no llegan a una cuenta bancaria real.

Para produccion:

1. Crear una app PayPal Live desde la cuenta PayPal del dueno del negocio.
2. Usar las credenciales Live de esa app en el backend:

```env
PAYPAL_ENV=live
PAYPAL_CLIENT_ID=CLIENT_ID_LIVE_DEL_DUENO
PAYPAL_CLIENT_SECRET=SECRET_LIVE_DEL_DUENO
PAYPAL_WEBHOOK_ID=WEBHOOK_ID_LIVE
PAYPAL_VERIFY_WEBHOOK_SIGNATURE=true
```

3. Usar el mismo `CLIENT_ID_LIVE_DEL_DUENO` en Angular:

```ts
paypalClientId: 'CLIENT_ID_LIVE_DEL_DUENO'
```

4. Verificar en PayPal que el dueno tenga cuenta bancaria/CLABE asociada y
   validada. Esa cuenta bancaria se administra en PayPal, no en el codigo.
5. Configurar el webhook Live hacia:

```text
https://TU_DOMINIO_PUBLICO/api/paypal/webhook
```

6. Hacer un pago real de bajo monto y confirmar:

- Respuesta de captura con `status: COMPLETED`.
- `paypal_capture_id` guardado en la base de datos.
- `CAPTURE_ORDER SUCCESS` en `paypal_api_logs`.
- `WEBHOOK_PAYMENT.CAPTURE.COMPLETED SUCCESS` si el webhook esta activo.
- Transaccion visible en la cuenta PayPal Live del dueno.
- Transferencia posterior a la cuenta bancaria/CLABE asociada en PayPal.

Flujo esperado:

```text
Comprador -> PayPal Checkout -> cuenta PayPal comerciante del dueno -> banco/CLABE asociada en PayPal
```

Referencia PayPal Mexico:

- https://www.paypal.com/mx/cshelp/article/%C2%BFc%C3%B3mo-hago-para-recibir-fondos-por-medio-de-paypal-help667
- https://www.paypal.com/mx/cshelp/article/%C2%BFc%C3%B3mo-puedo-retirar-fondos-y-transferirlos-a-mi-cuenta-bancaria-help394

## 10. Problemas comunes

### PayPal responde `invalid_client`

El `PAYPAL_CLIENT_ID` y el `PAYPAL_CLIENT_SECRET` no pertenecen a la misma aplicacion REST Sandbox, o se copio una credencial de modo Live en ambiente Sandbox.

### No aparece el boton PayPal

Revisar:

- `paypalClientId` en `environment.ts`.
- Que el frontend haya sido reiniciado despues del cambio.
- Que haya productos en el carrito.
- Que exista conexion a internet para cargar el SDK de PayPal.

### Error en consola `xoplatform/logger/api/logger?disableSetCookie=true`

Durante pruebas Sandbox puede aparecer una peticion fallida o marcada en rojo hacia:

```text
https://www.sandbox.paypal.com/xoplatform/logger/api/logger?disableSetCookie=true
```

Esa llamada pertenece al SDK de PayPal y se usa para telemetria/logs internos del
boton. No es el endpoint de pago del proyecto ni el webhook. Si la compra registra
`CAPTURE_ORDER SUCCESS` y `WEBHOOK_PAYMENT.CAPTURE.COMPLETED SUCCESS`, se puede
ignorar para el flujo de Desert Perfum.

Solo investigarlo como problema real si tambien falla alguna de estas llamadas:

```text
POST /api/paypal/orders
POST /api/paypal/orders/{orderId}/capture
POST /api/paypal/webhook
```

### El frontend no carga productos

Revisar que el backend responda:

```text
http://127.0.0.1:8000/api/productos
```

### Error de CORS

El backend permite:

```text
http://localhost:4200
http://127.0.0.1:4200
```

Si se usa otro puerto o dominio, debe agregarse en `app/main.py`.

## Comandos rapidos

Backend:

```powershell
cd "C:\Users\aluca\Downloads\Proyecto tienda\Desert Perfum Angular\Backend DesertPerfum"
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Frontend:

```powershell
cd "C:\Users\aluca\Downloads\Proyecto tienda\Desert Perfum Angular\desertPerfum"
npm start
```
