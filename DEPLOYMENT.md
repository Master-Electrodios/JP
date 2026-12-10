# Desplegar Juegos Pirata en juegospirata.com

**Destino:** Hostinger KVM1 · Ubuntu 24.04 · Coolify ya instalado · PostgreSQL `postgres:18-alpine` existente. Esta guía no requiere reinstalar Docker, Coolify, PostgreSQL, Nginx ni Certbot. El proyecto está preparado; subir el repositorio, crear los recursos, configurar DNS y pulsar Deploy son acciones del propietario.

## Qué se va a crear (y qué no)

```text
Navegador → https://juegospirata.com:443 → proxy EXISTENTE de Coolify
                                            └─ jp-web:3000 (solo interno)
                                               ├─ red privada → PostgreSQL existente:5432
                                               │                 └─ base juegospirata / rol jp_app
                                               └─ volumen propio jp-uploads → /app/data/uploads
```

Solo se añade **un contenedor de aplicación** al VPS. No reutilices las tablas, claves o volúmenes de las otras dos webs. Si cada una tiene su propio Postgres, escoge **una sola instancia**, con margen, en este mismo servidor; el Compose no crea otra. La imagen PostgreSQL de las pruebas está en GitHub Actions, no en el Compose de producción.

## 1 · Inventario y copia antes de empezar

- Según la captura había 17 % de CPU, 38 % de memoria y 10 de 50 GB de disco usados. Son una referencia, no una garantía de capacidad. Comprueba `free -h`, `df -h /`, `docker stats --no-stream` y las cargas de las dos webs en hora punta. Reserva espacio para imágenes y copias.
- Haz un backup verificable de la instancia PostgreSQL elegida y conserva una copia fuera del VPS. Los snapshots del proveedor son complementarios, no sustituyen una restauración probada.
- En Coolify localiza la base elegida y anota **solo el hostname y puerto internos** de su URL (normalmente un nombre/UUID y 5432). No copies el usuario, la clave ni el nombre de base de otra web a esta aplicación.
- Comprueba la red exacta del contenedor PostgreSQL en el servidor: `docker inspect --format '{{range $name, $_ := .NetworkSettings.Networks}}{{println $name}}{{end}}' NOMBRE_REAL_DEL_CONTENEDOR_PG`. Si muestra `coolify`, puede usarse esa red. Si está en una red privada de un stack, usa ese nombre para `JP_DB_NETWORK`. El Compose declara esta red como **externa**: solo incorpora el nuevo `jp-web`; no recrea ni reconfigura la red o los contenedores existentes. No uses la red genérica `bridge` sin resolución DNS; usa la red bridge propia del recurso.
- Para `DATABASE_URL` usa el **nombre único resoluble en esa red**; no una IP efímera ni un alias ambiguo como `db` si hay más de un PostgreSQL accesible con ese nombre. No uses `localhost`, `127.0.0.1`, la IP pública o una URL del proxy para la base.

## 2 · Crear la base y el rol exclusivos (una sola vez)

Abre la terminal de **la instancia PostgreSQL elegida** en Coolify. Conéctate con `psql -X -U "$POSTGRES_USER" -d postgres` (utiliza el administrador real de esa instancia). Necesitas permisos de creación de rol y base únicamente para este paso, nunca para la aplicación.

Revisa `deploy/create-database.psql`. Puedes copiar su contenido a esa consola **psql interactiva** o, desde un terminal con el archivo disponible, ejecutar `docker cp deploy/create-database.psql CONTENEDOR_PG:/tmp/jp-create.psql` y después `docker exec -it CONTENEDOR_PG psql -X -U ADMIN_REAL_PG -d postgres -f /tmp/jp-create.psql`.

El archivo:
1. Se detiene sin modificar nada si `jp_app` o `juegospirata` ya existen. Si es tu segundo despliegue de este proyecto, **omite este paso**. Ante un conflicto de nombres ajeno, no elimines ni reasignes el recurso existente.
2. Crea `jp_app` sin superusuario, creación de bases/roles, replicación ni herencia; límite de 12 conexiones. Crea la base `juegospirata` propiedad de ese rol y retira el acceso público **solo a esta nueva base**.
3. Pide la clave dos veces con `\password jp_app` y después habilita su login. Usa una clave aleatoria exclusiva, por ejemplo 32 bytes hexadecimales generados en tu gestor de contraseñas o con `openssl rand -hex 32`. No compartas esa clave ni la registres en Git.

**No cambies** `POSTGRES_DB`, `POSTGRES_USER`, `PGDATA`, versión, contraseña global o montaje de las bases en uso. En la imagen oficial de PostgreSQL 18 el volumen corresponde a `/var/lib/postgresql` (habitualmente datos en `18/docker`), no al montaje histórico de versiones anteriores. No muevas los volúmenes existentes.

## 3 · Publicar la imagen fuera del KVM1

1. Sube los archivos del proyecto a un repositorio privado de GitHub, incluyendo `package-lock.json`, `drizzle/`, `deploy/`, el Dockerfile y `.github/workflows/publish.yml`. No subas `.env`, `data/`, `node_modules/`, `.next/`, backups ni archivos de clientes. Si partes del ZIP, descomprímelo y conserva los directorios que empiezan por punto.
2. En **Actions → Publicar imagen para Coolify**, ejecuta **Run workflow**. También se ejecuta con un push a `main`. Si tu organización restringe GHCR, permite al `GITHUB_TOKEN` del workflow escribir *packages*. No necesita secretos de producción, claves SSH ni tokens de Coolify.
3. El runner Ubuntu 24.04 construye la imagen Linux/amd64 con Node 22 y prueba el contenedor con PostgreSQL 18 Alpine aislado: primer arranque, permisos, autenticación, pagos pendientes, aprobación única y lectura de una subida tras reemplazar el contenedor. Solo después publica la imagen.
4. Copia la referencia `ghcr.io/organizacion/repositorio@sha256:…` del **Summary** (preferible para producción) o la etiqueta `ghcr.io/organizacion/repositorio:sha-COMMIT_COMPLETO`. Ese valor es `JP_IMAGE`. **No hay una imagen publicada de antemano** y no se utiliza `latest`.
5. Si GHCR es privado, autentica Docker en el servidor como el usuario **que Coolify emplea para el despliegue**. Usa una credencial solo de lectura de ese paquete (`read:packages`) con `docker login ghcr.io --username TU_USUARIO --password-stdin`. Introduce el token por entrada estándar, no en el Compose ni en los comandos de build. No hace falta ninguna credencial GHCR dentro de `jp-web`.

**Sin GitHub Actions:** desde tu propio equipo o un *build server* con Docker Buildx, construye para `linux/amd64` con `docker buildx build --platform linux/amd64 --load -t REGISTRO/REPO:VERSION .`, prueba con `bash deploy/smoke-image.sh REGISTRO/REPO:VERSION` en un host amd64, y publica con `docker push REGISTRO/REPO:VERSION`. Verifica `uname -m` en el VPS (`x86_64` para el flujo incluido). Evita compilar en el mismo KVM1 que sirve las dos webs.

## 4 · Coolify: un recurso para Juegos Pirata

En el proyecto y entorno **Production**, elige **New Resource → Docker Compose Empty** en el mismo VPS. Ponle un nombre propio, por ejemplo `juegospirata-produccion`. Pega **todo** `docker-compose.yml` y guarda antes de desplegar. Con este método Coolify solo descarga la imagen; no uses Nixpacks, build commands ni `docker compose up` manualmente en paralelo.

### Variables del recurso

| Variable | Valor / alcance |
|---|---|
| `JP_IMAGE` | Referencia real de la imagen publicada en el paso 3. Interpolación del Compose. |
| `JP_DB_NETWORK` | Nombre **existente** de la red del PostgreSQL elegido, comprobado en el paso 1. |
| `DATABASE_URL` | `postgresql://jp_app:CLAVE_URL_ENCODED@HOST_INTERNO_PG:5432/juegospirata`. Secreto de ejecución, no de build. |
| `SITE_URL` | `https://juegospirata.com` (sin `:3000`); se usa para metadatos y sitemap, no configura DNS. |
| `ADMIN_EMAIL` | Tu email real de administrador. Obligatorio en una instalación nueva. |
| `ADMIN_PASSWORD` | Contraseña inicial **distinta** de la de PostgreSQL: al menos 16 caracteres y máximo 72 bytes. Usa una aleatoria. |
| `DB_POOL_MAX` | `4` por defecto. El proceso limita este valor entre 1 y 8. |

`.env.example` es una **plantilla**, no contiene valores de producción. En Coolify introduce los secretos en las variables del recurso. No marques secretos como públicos ni disponibles en build. Si la clave de PostgreSQL contiene `@ : / ? # %` u otros caracteres reservados, codifica **solo la contraseña** con percent-encoding; más sencillo: usa hex aleatorio. En claves con `$`, evita la expansión de Compose usando el modo literal de tu versión de Coolify o genera una clave aleatoria hexadecimal. No pases credenciales a un codificador web.

- **Red:** el Compose conserva la red del recurso para el proxy y añade explícitamente `pg-interno` con el nombre externo `JP_DB_NETWORK`. No necesitas reiniciar las otras webs ni activar su acceso público. Si la versión de Coolify no muestra `JP_DB_NETWORK` como campo, créalo manualmente. Revisa en el Compose generado que el nombre externo sea el de la red real, no un nombre con prefijo nuevo. No apliques el modo Raw.
- **Puerto interno:** `3000`, en `0.0.0.0`. Deja vacío **Ports mappings**. No añadas `3000:3000`, `5432:5432`, `80:80` o `443:443`. Otros contenedores pueden usar su propio 3000 sin colisión.
- **Volumen:** `jp-uploads` montado en `/app/data/uploads`. Coolify puede prefijar el nombre con el identificador del recurso: conserva el mismo volumen en las actualizaciones. El usuario `node` (UID/GID 1000:1000 en la imagen) debe poder escribir. El volumen nuevo hereda el directorio preparado por la imagen. Si usas un bind mount, asigna permisos solo a ese directorio; no uses `chmod 777`. No montes todo `/app`, `public/` o `.next/`.
- **Recursos iniciales solo para `jp-web`:** 0,65 CPU, 512 MiB RAM, heap de Node hasta 320 MiB y 128 procesos/hilos. Logs Docker de hasta 3 × 5 MB. Los límites no reservan recursos ni alteran Postgres u otras webs. Mide antes de subirlos. Los instaladores de juegos deben permanecer en sus hosts de descarga, no en el disco del KVM1.

**Alternativa si usas recursos «Docker Image» en vez de Compose:** crea solo ese recurso (no ambos), selecciona la misma *destination* que el PostgreSQL cuando esté en la red de destino y configura la imagen publicada, **Ports Exposes = 3000**, las variables de ejecución anteriores y un volumen nuevo con destino `/app/data/uploads`. Aplica los límites de CPU/memoria en Coolify y activa la sonda de la imagen o HTTP `GET /api/health` en 3000. En ese modo la imagen se introduce en el campo de imagen, no en `JP_IMAGE`; la red la selecciona la *destination*, no `JP_DB_NETWORK`. Si PostgreSQL está en la red privada de otro stack, utiliza la receta Compose anterior en vez de modificar el stack ajeno.

## 5 · DNS y HTTPS

En la zona DNS **autoritativa** de `juegospirata.com` (Hostinger hPanel si usas sus DNS), crea/actualiza únicamente `A @ → IPv4 pública de tu VPS`. No alteres DNS de las otras webs, MX o TXT de correo. Publica `AAAA` solo si IPv6 llega correctamente al mismo proxy. `www` es opcional: `CNAME www → juegospirata.com`, añade también ese dominio en Coolify y configura redirección a **sin www** si lo deseas.

En los dominios del servicio **`jp-web`** selecciona **HTTPS**, host `juegospirata.com`, puerto del contenedor `3000`. En interfaces con un único campo para un servicio Compose, el valor equivalente es **`https://juegospirata.com:3000`**. Ese sufijo guía al proxy; los visitantes acceden a **https://juegospirata.com**, por 443 **sin** `:3000`.

El proxy existente de Coolify (Traefik/Caddy) gestiona TLS/Let's Encrypt. Verifica 80 y 443/TCP entrantes y que el dominio no esté asignado a otro recurso. No arranques un proxy adicional ni abras 5432/3000 en hPanel. «0 reglas» en la captura no permite deducir por sí solo qué filtra el servidor: revisa el firewall del proveedor y el del sistema. Antes de ajustar reglas conserva tu acceso SSH y de gestión de Coolify; no apliques una política global que bloquee los otros servicios. Si hay un CDN, verifica también el origen y la ruta de validación del certificado.

## 6 · Primer arranque y comprobación

Pulsa **Deploy**. El inicializador espera un tiempo limitado por PostgreSQL, comprueba la identidad del rol, el propietario de la base y los permisos del volumen. Solo acepta `jp_app` sobre `juegospirata`. Una base con tablas ajenas y sin historial reconocido provoca un error **antes de migrar**. Un bloqueo de PostgreSQL serializa los despliegues concurrentes. El migrador aplica solo las migraciones pendientes del repositorio y verifica el historial `jp_migrations.history`.

La primera instalación añade un administrador, los ajustes, las páginas informativas y el arcade propio *Starblaze 2088*. **No importa el catálogo ficticio** con enlaces a `example.com`, cuentas de prueba, opiniones de ejemplo o cobros simulados. No ejecuta `drizzle-kit push`, `--force`, ni `src/db/seed.ts`. Las siguientes ejecuciones no sobrescriben contraseñas, contenido, ajustes o subidas.

1. Espera a que el recurso esté **healthy**. Sonda interna: `GET /api/health`, cada 30 s; devuelve 200 con `{"ok":true}` si puede consultar el esquema, 503 si no. Hay 60 s de margen de arranque.
2. Desde fuera del VPS: `curl -fsS https://juegospirata.com/api/health`. Abre `/`, `/sitemap.xml` y una publicación. Verifica el certificado en un navegador, no con `curl -k`. Comprueba también las otras dos webs, sin cambiar sus configuraciones.
3. Entra en `/panel-secreto` con el email y contraseña que tú definiste. El panel no figura en la navegación pública. **Despliegue** muestra la versión real de PostgreSQL, la base dedicada, el historial y el acceso de escritura. No muestra contraseñas.
4. Guarda las credenciales en tu gestor. Tras validar el acceso, **retira `ADMIN_PASSWORD` y `ADMIN_EMAIL` del recurso y redespliega**. El rol admin ya existe en la base. Cambiar estas variables no cambia su contraseña. No borres la base para recuperar una cuenta.
5. Sube una portada y comprueba que responde en `/uploads/…` antes y después del redespliegue; publica enlaces reales de archivos que puedas distribuir. Personaliza textos, contacto, instrucciones de cobro y privacidad. Adapta el texto legal al responsable real antes de abrir al público.
6. Con una cuenta normal, una solicitud de donación/plan/compra queda **pendiente** con una referencia en Mi Cuenta. No hay cobro real ni pasarela integrada. Confirma el ingreso en tu banco/proveedor y **solo entonces** aprueba desde **Verificar pagos**. La aprobación acredita una vez; las peticiones públicas no compran acceso. Rechazar no entrega beneficios. Comprueba el control VIP con un visitante sin sesión.

## 7 · Copias, actualizaciones y vuelta atrás

- **Base:** activa backups diarios en el recurso PostgreSQL de Coolify. Comprueba expresamente que `juegospirata` está seleccionada; un backup de la base inicial de otra web no la incluye. Guarda copias cifradas fuera del servidor. Como alternativa, desde un terminal de administración con credenciales seguras y cliente PG18, `docker exec CONTENEDOR_PG pg_dump -U ADMIN_REAL_PG -d juegospirata -Fc > juegospirata-FECHA.dump`. Usa `umask 077`; no guardes dumps en la carpeta pública del sitio. Conserva aparte la definición/credencial de `jp_app`: un dump de una sola base no incluye roles del clúster.
- **Archivos:** respalda por separado el contenido del volumen `jp-uploads` (obtén su nombre real en Persistent Storage). No se incluye en `pg_dump`. Para una copia coherente detén temporalmente las escrituras de **este sitio**, captura DB + volumen y reanuda; no es necesario parar PostgreSQL o las otras dos apps. Conserva también los secretos en un gestor y la referencia exacta de la imagen.
- **Prueba de restauración:** levanta un PostgreSQL 18 de prueba **aislado**, configura allí un rol `jp_app` y base `juegospirata` vacíos. Con el dump copiado al contenedor, `pg_restore --exit-on-error --no-owner --no-acl --role=jp_app -U ADMIN_PRUEBA -d juegospirata /tmp/copia.dump`; conserva el historial de migraciones. Restaura los archivos en **un volumen nuevo** y verifica cuentas, fichas y subidas con la misma imagen. Nunca pruebes una restauración sobre una de las bases activas.
- **Nueva versión:** si cambia el esquema, genera una migración nueva con `npx drizzle-kit generate --name=descripcion`, revisa su SQL y versiona los archivos de `drizzle/`. No edites migraciones aplicadas. Revisa operaciones con bloqueo y planifica una ventana si cambian tablas grandes. Haz backup, ejecuta Actions, cambia **solo `JP_IMAGE`** al digest probado y redespliega manteniendo base y volumen. No habilites previews de PR con credenciales productivas.
- **Rollback:** si el esquema no cambió, vuelve al digest anterior y despliega. Si el historial tiene migraciones más recientes, el arranque de la imagen antigua se detendrá. No existen migraciones descendentes automáticas: aplica una corrección progresiva o restaura el backup DB + archivos en un entorno aislado y conmuta tras verificar. Restaurar puede perder escrituras posteriores a la copia.
- **Evita** `docker compose down -v`, borrado de volúmenes, `docker system prune --volumes`, cambios globales de firewall, reinstalaciones y `drizzle-kit push --force` en producción. Ninguna de estas operaciones forma parte de este despliegue.

## Diagnóstico rápido

| Síntoma | Comprobación segura |
|---|---|
| Fallo al descargar imagen | Comprueba la etiqueta/digest real, arquitectura, acceso `read:packages` y el login Docker del usuario de despliegue. |
| Red externa inexistente / ENOTFOUND | Revisa `JP_DB_NETWORK` y hostname. Inspecciona las redes reales de ambos contenedores. Desde `jp-web`, si está en ejecución: `node -e "require('node:dns').lookup(new URL(process.env.DATABASE_URL).hostname,(err,ip)=>console.log(err?.code||ip))"`. No imprimas la URL completa. |
| Fallo de identidad o base ocupada | Verifica base, rol, owner y que se trate de una instalación vacía o un backup con el historial correcto. No apuntes al usuario `postgres` ni reutilices una base de otra web. |
| No arranca en el paso de administrador | Define las dos variables iniciales con valores reales. El bootstrap nunca convierte un visitante existente en administrador ni restablece contraseñas. |
| Error en subidas | Revisa destino y permisos del volumen, UID 1000 y espacio libre. Solo JPG, PNG, GIF o WebP válidos, máximo 5 MB. |
| 502 / No available server | Revisa logs, salud, puerto destino 3000, red del proxy y escucha en `0.0.0.0`. No publiques un puerto para sortear el proxy. |
| Fallo de certificado | Revisa `A`/`AAAA`, propagación DNS, puertos 80/443 y asignación del dominio en Coolify. |
| OOM / salida 137 / lentitud | Mide picos de las tres webs y Postgres con `docker stats`. No aumentes límites o concurrencia sin margen. Programa backups en horarios de baja carga. |

Referencias oficiales: [Docker Compose en Coolify](https://coolify.io/docs/applications/build-packs/docker-compose) · [Redes de servicios](https://coolify.io/docs/services/configuration/networking) · [Dominios y TLS](https://coolify.io/docs/knowledge-base/domains) · [PostgreSQL](https://coolify.io/docs/databases/postgresql) · [Imagen oficial PostgreSQL 18](https://hub.docker.com/_/postgres) · [Next.js standalone](https://nextjs.org/docs/app/api-reference/config/next-config-js/output).
