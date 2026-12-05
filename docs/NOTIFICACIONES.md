# Notificaciones en NUTRICA

## Android (APK)
Recordatorios **locales** con `expo-notifications`: se programan en el teléfono (disparador semanal por día y hora), funcionan sin internet y sin servidor. Canal "Recordatorios de comidas". Android 13+ pide permiso la primera vez que activás un recordatorio.

## iPhone y web (PWA)
- **Con la app abierta:** los recordatorios se muestran a la hora indicada (temporizadores dentro de la app + notificación del sistema si diste permiso).
- **Con la app cerrada:** la web no puede programar notificaciones locales. Hace falta **Web Push**, que necesita un servidor que envíe el aviso a la hora indicada.
- iPhone: Web Push solo funciona con iOS/iPadOS **16.4 o superior** y con NUTRICA **agregada a la pantalla de inicio** (abierta desde el ícono, no desde Safari).

## Activar Web Push gratis (opcional)
NUTRICA ya incluye el Service Worker (`public/sw.js`, eventos `push` y `notificationclick`) y el código de suscripción (`src/services/notifications.web.ts`). Falta un servidor emisor, que se puede alojar gratis en Cloudflare Workers (plan gratuito, sin tarjeta):

1. Crear cuenta gratuita en https://dash.cloudflare.com (no requiere medio de pago).
2. Generar claves VAPID: `npx web-push generate-vapid-keys`.
3. Desplegar un Worker con un endpoint `POST /subscribe` (guarda la suscripción y los horarios en Workers KV) y un disparador cron cada 5 minutos que envíe los avisos pendientes.
4. Compilar la PWA con:
   ```
   EXPO_PUBLIC_PUSH_SERVER_URL=https://<tu-worker>.workers.dev
   EXPO_PUBLIC_VAPID_PUBLIC_KEY=<clave pública>
   npm run build:web
   ```
La clave VAPID **privada** queda solo en el Worker (secreto), nunca en la app.

Sin ese paso, la app funciona igual y lo informa en Perfil → Recordatorios.
