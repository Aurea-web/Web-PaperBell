# Web-PaperBell

Frontend Next.js 16 (App Router) de la web de Año Nuevo 2027: salas multi-enlace con deseos sellados hasta la medianoche y moderación posterior.

## Desarrollo

Requisitos: Node/npm y el stack local de `Supabase-NYE` levantado (`supabase start` desde `Supabase-NYE/`, puertos 55321/55322/55323).

```bash
cp .env.example .env.local   # completar claves del proyecto Supabase-NYE
npm run dev                  # http://localhost:3000
npm run lint
npx tsc --noEmit
npm run build
```

## Entorno de desarrollo (un comando)

Desde la raíz del repo, en PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\dev.ps1 up
```

`scripts/dev.ps1` abre Docker Desktop si hace falta, levanta `Supabase-NYE`, sincroniza `.env.local` desde `supabase status -o env` (solo completa claves faltantes o de ejemplo; no pisa Turnstile ni valores propios), carga las salas demo si faltan, compila si hay cambios y deja todo corriendo con los links listos.

| Comando | Qué hace |
|---|---|
| `up` | Docker + Supabase + seed demo (si falta) + Next compilado (`next build` si hay cambios, luego `next start`) + links de las salas demo. |
| `reset` | `supabase db reset` (wipe local + migraciones + seed) y deja la web arriba. |
| `seed` | Borra y recrea **solo** las salas `dev-*` (rearma fechas relativas, p. ej. la cuenta regresiva de 3 min). |
| `status` | Puertos, estado de Docker/Supabase/Next, salud HTTP y cantidad de salas demo. |
| `logs [-Follow]` | Últimas líneas de `.dev/next.log` (y `.dev/next.err.log`); `-Follow` sigue el log en vivo. |
| `down [-Docker]` | Apaga Next y Supabase (`supabase stop --no-backup`); con `-Docker` también cierra Docker Desktop. |

Salas demo (seed local en `Supabase-NYE/supabase/seed.sql`, token de admin fijo `dev-admin-2027`): `dev-sellada` (+2 días, con deseos), `dev-cuenta-regresiva` (+3 min desde el seed), `dev-revelada` (deseos visibles, uno oculto y reportes), `dev-vacia` (sin deseos), `dev-cerrada` (`is_open=false`) y `dev-muchos` (55 deseos para paginación). Admin de cualquiera: `http://localhost:3000/<slug>/admin#token=dev-admin-2027`.

Notas:

- Sin hot reload en este entorno: el repo vive en un share UNC de WSL y ahí `next dev` con Turbopack entra en panic (`\?\UNC\...`) y el watcher de webpack falla con `EISDIR` (probado). Por eso `up` usa build + `next start`; tras cambiar código, `down` + `up` recompila solo si hay cambios de código.
- El seed es **solo local**: `supabase/seed.sql` recrea las salas `dev-*` y `db reset` borra la DB local. Nunca correr `db reset --linked` contra beta/producción.
- `seed.sql` está en ASCII a propósito (textos demo sin acentos) para evitar doble encoding según el locale del `psql` que lo ejecute.

Variables:

- `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: cliente público (RLS).
- `NEXT_PUBLIC_SITE_URL`: URL pública del sitio para `metadataBase` (Open Graph). Sin configurar usa `http://localhost:3000`.
- `SUPABASE_SECRET_KEY`: solo servidor (Route Handlers). Nunca usar prefijo `NEXT_PUBLIC_`.
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY`: opcionales; si no están, Turnstile se omite.
- `RATE_LIMIT_SECRET`: opcional; si falta se usa `SUPABASE_SECRET_KEY` para el HMAC del rate limit.

## Rutas

- `/` — landing inmersiva con la escena 3D “Cielo” (sobre, ciudad y fuegos artificiales “2027”), creación de sala (`POST /api/rooms`) en `#crear` y sección `#como-funciona`.
- `/[slug]` — sala pública: cuenta regresiva, envío de deseos (`POST /api/rooms/[slug]/wishes`), reportes de visitantes (`POST /api/rooms/[slug]/wishes/[wishId]/report`), un acceso directo al formulario para crear la sala propia tras dejar un deseo (`/#crear`), y feed de deseos desbloqueados. Sellada muestra el sobre cerrado; revelada lo abre y muestra los deseos como burbujas flotantes repartidas en la pantalla: 4 burbujas por carta (`lib/wish-cards.ts`), sin repetir deseos entre cartas. Al abrir una burbuja se muestra el diálogo accesible para leer el mensaje completo y reportarlo; al completar una carta aparece la siguiente con 4 deseos distintos. El enlace “Leer los N mensajes de tu carta” abre un modal con todos los mensajes agrupados por carta (carga las páginas faltantes si la sala tiene más de 50 deseos).
- `/[slug]/admin` — panel del creador: se ingresa con el token de la sala (`/<slug>/admin#token=...` al crearla; también acepta pegar el token en el formulario). Permite abrir/cerrar la sala y ocultar/mostrar deseos (`GET`/`PATCH /api/rooms/[slug]/admin`, `PATCH /api/rooms/[slug]/admin/wishes/[wishId]`), con su conteo de reportes. La autenticación es por header `Authorization: Bearer <token>` contra el hash guardado en `room_credentials`.

## Diseño y escena 3D

- Sistema visual “Cielo” (azul medianoche, papel crema y dorado de fuegos artificiales) definido como tokens en `app/globals.css`; tipografías `Geist` (sans), `Instrument Serif` (títulos) y `Noto Color Emoji` (iconos de deseos) cargadas con `next/font/google` en `app/layout.tsx`.
- Escena Three.js (`three`, `@react-three/fiber`, `@react-three/drei`) en `components/scene/`: cielo estrellado, ciudad, fuegos artificiales ambientales, “2027” en partículas y sobre interactivo. Se monta solo en cliente desde `components/SceneStage.tsx` con `dynamic(..., { ssr: false })` y un error boundary.
- Fallback sin WebGL o con `prefers-reduced-motion`: `components/SkyDecor.tsx` (cielo con estrellas y halos en CSS) y las animaciones CSS de burbujas/diálogo se desactivan con `@media (prefers-reduced-motion: reduce)`; `useSceneFallback()` oculta las ayudas que mencionan el sobre 3D.
- Iconografía con `lucide-react`. Las animaciones de burbujas y diálogo están implementadas a mano en `app/globals.css` (no se usan `shadcn`, `base-ui` ni `tw-animate-css`).
- La referencia de diseño vive en `Diseño-PaperBell/` (fuera de esta app); no se porta su copy “Cielo”, el desbloqueo por código falso ni la donación.

## Compartir (OG)

- Cada sala expone metadata Open Graph/Twitter dinámica (`generateMetadata` en `app/[slug]/page.tsx`, título y descripción según estado/conteo vía `lib/server/room-metadata.ts`) y su imagen en `/[slug]/opengraph-image` (1200×630, generada con `next/og`; sin sala válida cae a una imagen genérica). La home usa `/opengraph-image`.
- Botón "Compartir sala" (`components/ShareButton.tsx`): usa `navigator.share` si existe y si no copia el enlace. Está en la sala pública y en la tarjeta de sala recién creada.
- `app/robots.ts` permite todo menos `/api/`; el panel de administración lleva `noindex`.

## Notas Next 16

- `next.config.ts` usa `cacheComponents`; el acceso a `params` en `app/[slug]/page.tsx` está dentro de `<Suspense>` a propósito para permitir el prerender parcial. No agregar `export const runtime` en Route Handlers (incompatible con `cacheComponents`).
- Tailwind v4 se carga con el loader `@tailwindcss/turbopack` definido en `next.config.ts`; no hay PostCSS.
