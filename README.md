# Gestoría Automotor Online (MVP)

Web de autogestión para consultar **multas** y **deuda de patentes** de un vehículo por su dominio, pagar con **Mercado Pago** y recibir el **informe en PDF** en la página y por mail.

> Estado: MVP. Los precios son **de ejemplo** y el proveedor de datos es **simulado** hasta tener credenciales del agregador.

## Flujo

1. El cliente ingresa el dominio (Mercosur o formato anterior, autos y motos).
2. Elige el servicio: multas, patentes o paquete para vender.
3. Carga su correo (y provincia si consulta patentes) y acepta términos.
4. `POST /api/orders` crea el pedido con el precio **leído de la base** y una preferencia de Checkout Pro.
5. Mercado Pago notifica a `POST /api/webhooks/mercadopago`:
   - se valida la firma `x-signature` (`MP_WEBHOOK_SECRET`);
   - se consulta el pago a la API de MP (nunca se confía en el redirect ni en el cuerpo del webhook);
   - se controla monto y moneda;
   - el pedido se **reclama de forma atómica** (`UPDATE ... WHERE status IN (...)`), así que notificaciones repetidas no ejecutan dos veces la consulta. `mp_payment_id` además es `unique`.
6. Después de responder 200, se consulta al proveedor, se guarda el resultado, se genera el PDF y se envía el mail.
7. `/pedido/[id]?t=token` muestra el estado y el informe; el link es privado por token.
8. `/admin`: pedidos, KPIs (conversión, ingresos, margen estimado), edición de precios y reintento de pedidos fallidos.

## Correr local (modo demo, sin credenciales)

```bash
npm install
npm run dev
```

- http://localhost:3000 : flujo completo con checkout simulado.
- http://localhost:3000/admin : contraseña `admin` en desarrollo.

En modo demo la base es en memoria (se borra al reiniciar), el pago se simula con botones y los mails se escriben en la consola.

## Activar servicios reales (en sandbox)

Copiar `.env.example` a `.env.local` y completar:

| Variable | Para qué |
| --- | --- |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Base de datos. Ejecutar `supabase/migrations/0001_init.sql` en el SQL Editor. |
| `MP_ACCESS_TOKEN` | Credencial **de prueba** de Mercado Pago. Activa Checkout Pro y desactiva el checkout demo. |
| `MP_WEBHOOK_SECRET` | Clave secreta de Webhooks en el panel de MP (evento *Pagos*). |
| `APP_BASE_URL` | URL pública; el webhook debe ser accesible desde internet (en local, usar un túnel como ngrok o cloudflared). |
| `RESEND_API_KEY`, `EMAIL_FROM` | Envío del informe por mail. |
| `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET` | Acceso al panel. Obligatorio en producción. |

## Conectar el proveedor real

Toda la app usa la interfaz `VehicleDataProvider` (`src/lib/providers/types.ts`). Para sumar el agregador (por ejemplo Chasis):

1. Crear `src/lib/providers/<nombre>.ts` que implemente `consultarMultas` y `consultarPatentes` devolviendo los tipos de `src/lib/types.ts`.
2. Agregar el caso en `src/lib/providers/index.ts` y configurar `DATA_PROVIDER=<nombre>`.
3. Poner `esSimulado = false` para que el informe deje de mostrar la marca de agua.

## Scripts

```bash
npm run dev        # desarrollo
npm test           # tests (vitest)
npm run lint
npm run typecheck
npm run build
```

## Estructura

```
src/app/                     páginas y API (Next.js App Router)
  api/orders                 crear pedido / estado / PDF
  api/webhooks/mercadopago   webhook idempotente
  api/demo/pay               pago simulado (sólo modo demo)
  admin                      panel
src/lib/
  catalog.ts                 servicios y precios iniciales (ejemplo)
  fulfillment.ts             aplicar pago, ejecutar consultas, PDF y mail
  payments/                  Mercado Pago y validación de firma
  providers/                 interfaz + proveedor mock
  report/pdf.ts              informe PDF
  store/                     Supabase o memoria
supabase/migrations          esquema SQL
tests/                       tests unitarios y del webhook
```

## Pendiente para producción

- Credenciales del agregador e implementación real del proveedor.
- Precios definitivos y textos legales revisados por un abogado.
- Deploy en Vercel con variables de entorno de producción y credenciales productivas de MP.
- Informe de dominio, denuncia de venta y paquete para comprar (requieren convenio DNRPA o mandatario).
