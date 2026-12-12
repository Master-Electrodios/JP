# Desplegar Juegos Pirata en juegospirata.com

Guía paso a paso, sin conocimientos de programación. Solo hay que seguir los pasos en orden y copiar cada valor desde el lugar que indica.

## La idea en palabras simples

Todo Juegos Pirata (la página web **y** su base de datos) va dentro de **un solo recurso** en Coolify. Ese recurso se llama `juegos-pirata` y no comparte nada con Jomerarte ni con Juegos Ganso: ni base de datos, ni archivos, ni claves.

```text
Visitante → https://juegospirata.com → Coolify (proxy)
                                          └─ jp-web  (la página, puerto interno 3000)
                                               └─ jp-db   (su base de datos propia, red privada)
                                               └─ jp-uploads (las imágenes que subes desde el panel)
```

Si algún día borras el recurso `juegos-pirata` de Coolify, se borra solo Juegos Pirata. Las otras dos webs ni se enteran.

**Recursos que consume:** la base de datos propia usa aproximadamente 150–300 MB de memoria. Tu servidor tiene margen de sobra (según tu captura: 2,4 GB libres). No hace falta tocar nada de las otras webs.

---

## Antes de empezar (requisitos)

- [ ] Tu VPS con Coolify funcionando (ya lo tienes).
- [ ] El dominio `juegospirata.com` (ya lo tienes).
- [ ] Acceso a GitHub con este repositorio: `Master-Electrodios/JP` (ya lo tienes).
- [ ] Un lugar para guardar 2 claves que vas a inventar: tu gestor de contraseñas o una nota privada.

No hay que instalar nada más en el servidor. No se compila nada en el VPS.

---

## Paso 1 — Publicar la imagen en GitHub (de aquí sale `JP_IMAGE`)

La página no se compila en tu servidor: la compila GitHub y la guarda como una "imagen" (una foto empaquetada de la web). Coolify después solo la descarga.

1. Entra a **github.com/Master-Electrodios/JP**.
2. Ve a la pestaña **Actions** (arriba del repositorio).
3. En la lista de la izquierda elige **"Publicar imagen para Coolify"**.
4. Pulsa el botón **"Run workflow"** (a la derecha) y luego el botón verde **"Run workflow"**.
   - Si ya hiciste un push a `main`, también se ejecuta solo.
5. Espera a que termine: el círculo debe quedar en verde ✓. Tarda unos minutos.
6. Abre esa ejecución terminada y baja hasta el final, donde dice **Summary**. Verás dos líneas parecidas a estas:

   ```text
   JP_IMAGE para Coolify: ghcr.io/Master-Electrodios/JP:sha-abc123...
   Referencia inmutable (recomendada): ghcr.io/Master-Electrodios/JP@sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08
   ```

7. **Copia la segunda línea completa** (la que tiene `@sha256:`) y guárdala en una nota. Ese texto es el valor de `JP_IMAGE`.

> **¿Qué es ese texto tan largo?** Es simplemente la dirección exacta de la imagen ya compilada. La parte `@sha256:...` funciona como un número de serie: garantiza que Coolify descargue siempre la misma versión, aunque mañana se publique otra. No hay que escribirlo a mano: se copia tal cual de GitHub.

---

## Paso 2 — Crear el recurso en Coolify

1. Entra a Coolify y elige el proyecto donde quieres que viva Juegos Pirata (puedes crear uno nuevo, por ejemplo "Juegos Pirata").
2. **New Resource → Docker Compose Empty**.
3. Nombre del recurso: `juegos-pirata`.
4. En el campo del Compose, pega **todo** el contenido del archivo `docker-compose.yml` del repositorio.
   - Lo encuentras en GitHub: repositorio → archivo `docker-compose.yml` → botón de copiar.
   - También puedes descargarlo desde el panel de administración de una instalación ya funcionando (sección **Despliegue**).
5. Pulsa **Guardar**. Todavía **no** pulses Deploy.

> Este Compose ya incluye la base de datos (`jp-db`). No hay que crear ninguna base a mano ni tocar las de las otras webs.

---

## Paso 3 — Cargar las variables (de dónde sale cada valor)

En el recurso `juegos-pirata`, ve a **Environment Variables** y carga estas variables. Cada una indica de dónde sale:

| Variable | Qué poner | De dónde sale |
|---|---|---|
| `JP_IMAGE` | La línea copiada en el Paso 1 (la de `@sha256:`) | GitHub Actions → Summary |
| `PG_PASSWORD` | Una clave larga **inventada por ti**, solo letras y números (sin ñ, sin símbolos), mínimo 24 caracteres | La inventas tú. Es la clave de la base de datos de Juegos Pirata. Guárdala en tu gestor de contraseñas |
| `ADMIN_EMAIL` | Tu correo electrónico | Tu correo de siempre |
| `ADMIN_PASSWORD` | Una clave **inventada por ti**, mínimo 16 caracteres | La inventas tú. Es la clave para entrar al panel `/panel-secreto`. Debe ser distinta de `PG_PASSWORD` |
| `SITE_URL` | `https://juegospirata.com` | Tu dominio. Ya viene por defecto: si el campo queda vacío, no pasa nada |
| `DB_POOL_MAX` | *(no tocar)* | Ya viene `4` por defecto |

**Aclaraciones importantes:**

- **`DATABASE_URL` ya no se escribe.** Antes había que armarla a mano; ahora el Compose la construye solo usando `PG_PASSWORD`. No la busques en ningún lado.
- **No hay que crear la base de datos a mano.** La base `jp-db` se crea sola dentro del recurso usando `PG_PASSWORD`.
- Si Coolify pregunta si una variable es secreta, marca `PG_PASSWORD` y `ADMIN_PASSWORD` como secretas.
- El archivo `.env.example` del repositorio es solo una plantilla con los nombres; no contiene valores reales.

---

## Paso 4 — Dominio y HTTPS

1. En **Hostinger (hPanel)**, abre la zona DNS de `juegospirata.com` y comprueba que exista un registro:
   - Tipo: **A** · Nombre: `@` (o vacío) · Valor: la **IP pública de tu VPS**.
   - Si ya apunta al VPS, no toques nada. No cambies los registros de las otras webs ni los de correo.
2. En Coolify, dentro del recurso `juegos-pirata`, servicio **`jp-web`**, ve a **Domains** y agrega:
   - Dominio: `juegospirata.com`
   - HTTPS: **activado**
   - Puerto del contenedor: `3000`
3. **No** abras los puertos 3000 ni 5432 en el firewall de Hostinger. El proxy de Coolify ya se encarga de todo.

---

## Paso 5 — Desplegar y entrar por primera vez

1. Pulsa **Deploy** y espera a que el servicio `jp-web` marque **healthy**. La primera vez puede tardar 1–2 minutos porque la base de datos se crea sola.
2. Abre en el navegador:
   - `https://juegospirata.com` (la página)
   - `https://juegospirata.com/api/health` (debe responder `{"ok":true}`)
3. Entra al panel: `https://juegospirata.com/panel-secreto` con el `ADMIN_EMAIL` y la `ADMIN_PASSWORD` que inventaste.
4. Cuando confirmes que entras bien, vuelve a Coolify y **borra las variables `ADMIN_EMAIL` y `ADMIN_PASSWORD`** del recurso, y pulsa **Deploy** de nuevo.
   - Esas dos variables solo sirven para crear la cuenta la primera vez. La cuenta ya quedó guardada en la base de datos.

---

## Paso 6 — Cómo cargar videos e imágenes

### Videos (solo se pegan los links)

Al crear o editar una publicación en el panel, pega el enlace de YouTube (o de otra plataforma de video) en estos campos:

- **Video Trailer**
- **Video Gameplay**
- **Tutorial de descarga**
- **Tutorial de instalación**

La página muestra el video incrustado automáticamente. **No hay que subir ningún archivo de video al servidor.**

### Imágenes (portada y galería)

En el campo **"Imagen de portada (URL o subir archivo)"** tienes dos opciones:

- **Recomendada — subir desde tu computadora:** pulsa el botón **"Subir archivo"** y elige la imagen (JPG, PNG, WebP o GIF, máximo 5 MB). Queda guardada en el servidor, dentro del volumen `jp-uploads`, y se ve al instante, sin redesplegar nada.
- **Alternativa — pegar una URL:** pega la dirección pública de la imagen. Si la subiste a GitHub, pega la URL pública del archivo.

> **Ojo con subir imágenes al repositorio de GitHub como archivos del proyecto:** en ese caso quedan dentro del código y solo se ven después de publicar una imagen nueva (Paso 1) y redesplegar. Para el uso diario es mucho más práctico subirlas desde el panel.

---

## Paso 7 — Copias de seguridad (hazlo simple)

- **Base de datos:** en Coolify, recurso `juegos-pirata` → servicio `jp-db` → **Backups** → activa la copia diaria. Comprueba que la base sea `juegospirata`.
- **Imágenes subidas:** están en el volumen `jp-uploads`. De vez en cuando, descárgalo desde **Persistent Storage** de Coolify y guárdalo en tu computadora.
- **Claves:** guarda `PG_PASSWORD` y `ADMIN_PASSWORD` en tu gestor de contraseñas. Sin `PG_PASSWORD` no se puede restaurar la base.

---

## Paso 8 — Actualizaciones

Cuando el código cambie:

1. Repite el **Paso 1** (GitHub Actions) y copia la **nueva** referencia `@sha256:`.
2. En Coolify, cambia **solo** `JP_IMAGE` por la nueva.
3. **Deploy**.

La base de datos y las imágenes subidas se conservan. No hace falta tocar nada más.

---

## Si algo sale mal

| Síntoma | Qué revisar |
|---|---|
| Coolify no puede descargar la imagen | Que `JP_IMAGE` sea la línea completa copiada del Summary (con `@sha256:`), sin espacios de más |
| La página tarda mucho en arrancar la primera vez | Es normal: la base se está creando. Espera 2 minutos y mira los logs de `jp-web` |
| `jp-web` no arranca y habla de `ADMIN_EMAIL` / `ADMIN_PASSWORD` | En la primera instalación esas dos variables deben tener valores reales |
| Error al subir una imagen | Que sea JPG, PNG, WebP o GIF y pese menos de 5 MB |
| La página no carga (error 502) | Que el dominio esté asignado al servicio `jp-web` con puerto `3000` y HTTPS activado |
| El certificado no se emite | Que el registro DNS `A` apunte a la IP del VPS y que los puertos 80/443 estén abiertos |

---

## Para borrar Juegos Pirata sin tocar nada más

Coolify → recurso `juegos-pirata` → **Delete**. Se borran la web, su base de datos y las imágenes subidas de este proyecto. Jomerarte y Juegos Ganso no se ven afectados porque no comparten nada con este recurso.

> Si el contenido te importa, haz primero la copia de seguridad del Paso 7: al borrar el recurso también se borran sus datos.
