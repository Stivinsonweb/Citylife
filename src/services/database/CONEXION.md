# Conectar otro gestor de base de datos

La app ya **no incluye** el cliente de Supabase. Los datos viven en **AsyncStorage** hasta que implementen un backend.

## Qué implementar en el servidor

Cada servicio en `src/services/` tiene la lógica local que debe replicar la API:

| Módulo app | Servicio local | Tablas principales (`schema.postgresql.sql`) |
|------------|----------------|-----------------------------------------------|
| Auth / usuarios | `authService.ts` | `users` |
| Publicaciones | `postsService.ts` | `posts`, `post_comments`, `post_reactions`, `polls`, … |
| Chat | `chatService.ts` | `conversations`, `messages` |
| Notificaciones | `notificationService.ts` | `notifications` |
| Amigos / bloqueos | `friendsService.ts`, `blockService.ts` | `friendships`, `user_blocks` |
| Reportes | `incidentReportService.ts` | `incident_reports`, `incident_report_recipients` |
| Eventos | `eventsService.ts` | `events` |
| Turismo | `tourismListingService.ts` | `tourism_listings` |
| Wallet | `walletStore.ts` | `wallets`, `wallet_transactions` |
| Comercio | `merchantService.ts` | `merchant_stores`, `merchant_products` |

## Variables de entorno (cuando exista API)

Copiar `.env.example` → `.env`:

```env
EXPO_PUBLIC_API_URL=https://tu-api.ejemplo.com
EXPO_PUBLIC_API_KEY=opcional_si_usan_api_key
```

## Punto de integración en código

1. Crear `src/services/api/apiClient.ts` (fetch con `EXPO_PUBLIC_API_URL`).
2. Crear adaptadores por dominio, p. ej. `src/services/api/postsApi.ts`.
3. En cada `*Service.ts`, llamar la API si `isApiConfigured()`; si no, mantener AsyncStorage (comportamiento actual).

Referencia de configuración: `src/config/database.ts`.

## Imágenes de publicaciones

Subir archivos al almacenamiento del proveedor (S3, Cloudinary, Storage del host) y guardar en `posts.image_url` solo la **URL pública**, no base64.

`postImageService.ts` ya comprime fotos para el modo local.
