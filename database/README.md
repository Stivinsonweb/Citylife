# Base de datos CityLife

Esquema PostgreSQL para conectar CityLife con **cualquier gestor** (PostgreSQL local, Neon, Railway, AWS RDS, Supabase, etc.).

## Archivos

| Archivo | Uso |
|---------|-----|
| `schema.postgresql.sql` | **Principal.** Crea tablas, tipos, índices y triggers. Ejecútalo primero. |
| `reference/supabase-auth-sync.sql` | Opcional. Solo si el proveedor usa **Supabase Auth** (`auth.users` → `public.users`). |
| `reference/supabase-rls.sql` | Opcional. Políticas RLS estilo Supabase. |
| `reference/supabase-storage-posts.sql` | Opcional. Bucket de imágenes de publicaciones (Supabase Storage). |

## Pasos para el equipo de backend

1. Crear una base PostgreSQL vacía.
2. Ejecutar `schema.postgresql.sql` en el SQL Editor o con `psql`.
3. Si usan Supabase como host, aplicar los scripts de `reference/` según necesidad.
4. Exponer una **API REST o GraphQL** que implemente las operaciones que hoy hace la app en AsyncStorage (ver `src/services/database/CONEXION.md`).
5. Configurar variables en `.env` (copiar desde `.env.example`).

## Credenciales demo (solo app local)

- Usuario: `City`
- Contraseña: `1234567890`
- Correo: `city@citylife.co`

La app funciona **offline** con AsyncStorage hasta que conecten la API.
