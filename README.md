# Juegos Pirata

Portal en español con Next.js App Router, PostgreSQL y Drizzle. Dominio de producción previsto: **https://juegospirata.com**.

## Desplegar con Hostinger KVM1 y Coolify

**Empieza por [DEPLOYMENT.md](./DEPLOYMENT.md).** La guía está escrita paso a paso y sin tecnicismos: indica de dónde sale cada valor.

Todo el proyecto (web + base de datos) vive dentro de **un solo recurso** en Coolify (`juegos-pirata`). No comparte base de datos, archivos ni claves con ningún otro proyecto: si se borra ese recurso, solo se borra Juegos Pirata.

- `Dockerfile`: compilación multietapa, dependencias bloqueadas, fuentes locales y servidor Next standalone sin root.
- `docker-compose.yml`: dos servicios propios — `jp-web` (la página) y `jp-db` (PostgreSQL 18 exclusivo del proyecto) — en una red privada, con volúmenes propios para la base (`jp-pgdata`) y las subidas (`jp-uploads`).
- `.env.example`: nombres de variables, sin secretos reales.
- `.github/workflows/publish.yml`: comprobaciones, prueba de la imagen con su propio PostgreSQL 18 aislado y publicación en GHCR.
- `drizzle/`, `deploy/bootstrap.ts`: migraciones versionadas, validaciones e inicialización idempotente.

En el panel privado, **Despliegue** muestra comprobaciones de esta instancia y permite descargar la guía/Compose. En la vista previa también ofrece el ZIP si se ha generado. La imagen de producción no incluye el archivo de fuentes.

## Funciones de la aplicación

Catálogo por plataforma y categorías, buscador, juego HTML5 integrado, portadas y galería, dos tipos de enlace, cuentas y créditos, VIP, tienda, importación desde Excel, opiniones, reportes, contacto y personalización desde administración. Las solicitudes económicas quedan pendientes hasta una verificación manual del ingreso; no se conecta ni se simula una pasarela bancaria.

Los videos se cargan pegando enlaces de YouTube u otras plataformas (tráiler, gameplay y tutoriales se incrustan solos). Las imágenes se suben desde el panel (JPG, PNG, WebP o GIF, máximo 5 MB) o pegando una URL pública.

## Desarrollo local (no usar en el VPS)

Node 22, PostgreSQL y una base desechable local llamada `app_db`. Define `DATABASE_URL` en un `.env` privado. Instala con `npm ci`, aplica el esquema con `npx drizzle-kit push`, y ejecuta `npx tsx src/db/seed.ts` si necesitas el catálogo de ejemplo. El seed solo acepta la base de desarrollo en loopback; para crear un administrador local opcional proporciona `ADMIN_EMAIL` y `ADMIN_PASSWORD` (16 caracteres o más, máximo 72 bytes). No existen contraseñas de fábrica en el paquete. Arranca con `npm run dev`.

Producción **no utiliza** ese seed ni schema push. El primer arranque crea páginas básicas, el arcade propio Starblaze y un administrador definido por el operador, sin datos ficticios ni enlaces de muestra. El catálogo de una instalación existente no se exporta junto con el código.

## Validación

`npx next typegen`, `npm exec tsc -- --noEmit --pretty false`, `npm run build`. Para probar la imagen en un equipo con Docker: `docker build -t juegos-pirata:test .` y `bash deploy/smoke-image.sh juegos-pirata:test`. La prueba levanta el mismo Compose (web + base propia) con nombres aleatorios y lo retira al terminar.
