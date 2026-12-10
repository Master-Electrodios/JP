import "dotenv/config";
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { db, pool } from "./index";
import {
  cheats,
  contactMessages,
  downloadLinks,
  externalLinks,
  posts,
  reports,
  reviews,
  siteSettings,
  staticPages,
  storeItems,
  transactions,
  upcomingItems,
  users,
} from "./schema";
import { DEFAULT_SITE_SETTINGS } from "../lib/constants";
import { sortCategoriesAlphabetically } from "../lib/utils";

async function seed() {
  console.log("Iniciando seed de Juegos Pirata...");

  // 1. Site Settings
  await db
    .insert(siteSettings)
    .values({
      id: 1,
      data: DEFAULT_SITE_SETTINGS,
    })
    .onConflictDoNothing();

  // 2. Static Pages
  await db
    .insert(staticPages)
    .values([
      {
        slug: "sobre-nosotros",
        title: "Sobre Nosotros",
        subtitle: "Si solo compras una licencia, piratear no es robar.",
        content: `## Nuestra Misión en Juegos Pirata

**Juegos Pirata** nació con un objetivo claro: ofrecer a la comunidad hispanohablante un portal organizado, rápido, limpio y sin laberintos para encontrar juegos de Windows, juegos de Android, títulos para jugar directamente en el navegador, programas para Windows y Linux, aplicaciones móviles, sistemas operativos y trucos de juegos.

### ¿Cómo funciona nuestra plataforma?

1. **Acceso libre para visitantes:** Todas las publicaciones cuentan con enlaces gratuitos para visitantes en servidores como Terabox, Mega, Upfiles, Katfile, Buzzheavier y Up-4ever.
2. **Servidores directos para Donadores:** Para mantener los servidores de respaldo y el ancho de banda, cada **$1 USD** de donación te otorga hasta **10 descargas directas** de juegos o programas en Mediafire, Pixeldrain, Gofile, MegaUP, Google Drive, Rapidgator y Blomp.
3. **Suscripción VIP Ilimitada:** Quienes apoyan el proyecto con un plan Mensual, Anual o De por Vida disfrutan de descargas directas completamente ilimitadas, sin esperas ni publicidad.

### Compromiso con la Comunidad

- Revisamos los **reportes de enlaces caídos** enviados por los usuarios para re-subir archivos lo antes posible.
- Publicamos la **Lista de Juegos por Subir** actualizada para que sepas qué viene en camino y puedas votar por tus favoritos.
- Mantenemos una colección organizada de **Trucos de Juegos** listos para copiar con un clic o descargar en archivo completo.

¿Tienes una sugerencia o necesitas un archivo específico? Escríbenos desde nuestra página de **Contacto**.`,
      },
      {
        slug: "privacidad",
        title: "Política de Privacidad",
        subtitle: "Transparencia, seguridad y control sobre tus datos en Juegos Pirata.",
        content: `## Política de Privacidad

Última actualización: 2026

En **Juegos Pirata** respetamos tu privacidad y nos comprometemos a proteger la información mínima necesaria para el funcionamiento de tu cuenta y de la plataforma.

### 1. Información que recopilamos
- **Visitantes sin cuenta:** No necesitas registrarte para explorar el catálogo, buscar publicaciones, copiar o descargar trucos ni acceder a enlaces de visitante.
- **Cuentas de Donadores y VIP:** Al registrarte almacenamos tu nombre de usuario, correo electrónico y contraseña cifrada (mediante hash seguro bcrypt). También registramos tu historial de donaciones, suscripciones, compras de la tienda y descargas directas para que puedas consultar tu resumen de actividad.
- **Formularios de Contacto, Opiniones y Reportes:** Cuando envías un comentario, un reporte de link caído o un mensaje de contacto, guardamos los datos que introduces voluntariamente para dar seguimiento a tu solicitud.

### 2. Cookies y Sesiones
Utilizamos únicamente una cookie técnica de sesión (\`HttpOnly\`) para mantener tu sesión iniciada de forma segura mientras navegas por tu cuenta o descargas archivos premium. No vendemos ni compartimos tus datos personales con terceros.

### 3. Enlaces Externos
Las publicaciones y la sección de enlaces recomendados pueden dirigir a servidores de alojamiento externos (como Terabox, Mega, Mediafire, Pixeldrain, Gofile, Google Drive, etc.). Cada servidor cuenta con sus propias políticas de privacidad y términos de servicio.

### 4. Solicitudes y Eliminación de Datos
Si deseas modificar tus datos, resolver dudas sobre una donación o solicitar la eliminación de tu cuenta o comentarios, ponte en contacto con nosotros a través de la sección **Contacto**.`,
      },
    ])
    .onConflictDoNothing();

  // 3. Users (Admin, Donor, VIP)
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@juegospirata.com").toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "PirataAdmin2026!";

  const existingAdmin = await db
    .select()
    .from(users)
    .where(eq(users.email, adminEmail))
    .limit(1);

  if (existingAdmin.length === 0) {
    await db.insert(users).values({
      username: "CapitanAdmin",
      email: adminEmail,
      passwordHash: await bcrypt.hash(adminPassword, 10),
      role: "admin",
      downloadCredits: 9999,
      vipPlan: "lifetime",
    });
  }

  const existingDonor = await db
    .select()
    .from(users)
    .where(eq(users.email, "donador@juegospirata.com"))
    .limit(1);

  if (existingDonor.length === 0) {
    const [donor] = await db
      .insert(users)
      .values({
        username: "MateoDonador",
        email: "donador@juegospirata.com",
        passwordHash: await bcrypt.hash("Donador2026!", 10),
        role: "donor",
        downloadCredits: 10,
        totalDonatedCents: 100,
      })
      .returning();

    await db.insert(transactions).values({
      userId: donor.id,
      kind: "donation",
      amountCents: 100,
      creditsAdded: 10,
      description: "Donación de $1.00 USD (+10 descargas directas)",
      paymentMethod: "demo",
      referenceCode: "DON-DEMO-1001",
      status: "completed",
    });
  }

  const existingVip = await db
    .select()
    .from(users)
    .where(eq(users.email, "vip@juegospirata.com"))
    .limit(1);

  if (existingVip.length === 0) {
    const [vipUser] = await db
      .insert(users)
      .values({
        username: "ValeriaVIP",
        email: "vip@juegospirata.com",
        passwordHash: await bcrypt.hash("Vip2026!", 10),
        role: "vip",
        downloadCredits: 0,
        totalDonatedCents: 7999,
        vipPlan: "lifetime",
      })
      .returning();

    await db.insert(transactions).values({
      userId: vipUser.id,
      kind: "subscription",
      plan: "lifetime",
      amountCents: 7999,
      creditsAdded: 0,
      description: "Suscripción VIP De por Vida (Descargas ilimitadas)",
      paymentMethod: "demo",
      referenceCode: "VIP-DEMO-9001",
      status: "completed",
    });
  }

  // 4. Posts across all 7 catalog sections
  const postCountRows = await db
    .select({ count: sql<number>`COUNT(*)::int` })
    .from(posts);

  if (Number(postCountRows[0]?.count ?? 0) === 0) {
    const seedPosts = [
      {
        slug: "sombra-de-obsidiana-pc",
        title: "Sombra de Obsidiana: Edición Completa",
        section: "juegos-windows",
        platform: "Windows 10 / 11 (64-bit)",
        coverUrl: "/images/cover-obsidian.jpg",
        primaryCategory: "SIMULACIÓN",
        secondaryCategories: sortCategoriesAlphabetically([
          "Terror",
          "FPS",
          "3D",
          "Monstruos",
          "Aventura",
          "Acción",
        ]),
        version: "v2.4.1 + Expansiones",
        language: "Español (Textos y Voces), Inglés, Portugués",
        fileSize: "18.4 GB",
        shortSummary:
          "Simulador inmersivo de supervivencia y terror en primera persona dentro de antiguas cavernas de obsidiana infestadas de criaturas.",
        description:
          "Sombra de Obsidiana es un intenso juego de simulación y supervivencia atmosférica en 3D donde encarnas a un explorador atrapado en un complejo subterráneo ancestral. Gestiona la energía de tu linterna carmesí, construye refugios tácticos, analiza artefactos antiguos y sobrevive a monstruos que reaccionan al sonido y a la luz.\n\nEsta Edición Completa incluye la campaña principal, el modo exploración libre, el paquete de texturas en alta resolución 4K, soporte completo para mandos y todos los parches de rendimiento publicados hasta la fecha.",
        requirements: {
          os: "Windows 10 / 11 de 64 bits",
          processor: "Intel Core i5-10400 / AMD Ryzen 5 3600",
          ram: "16 GB de RAM",
          graphics: "NVIDIA GeForce RTX 2060 6GB / AMD Radeon RX 5600 XT",
          directx: "Versión 12",
          storage: "25 GB de espacio disponible (SSD recomendado)",
          notes: "Compatible con DLSS / FSR y pantallas ultrawide 21:9.",
        },
        gallery: [
          "/images/cover-obsidian.jpg",
          "/images/hero-vault.jpg",
          "/images/cover-nebula.jpg",
        ],
        trailerUrl: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
        gameplayUrl: "https://www.youtube.com/watch?v=YE7VzlLtp-4",
        downloadTutorialUrl: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
        downloadInstructions:
          "1. Selecciona un servidor en la tabla de Visitantes (gratis) o VIP/Donador (directo sin esperas).\n2. Si usas un servidor de visitante como Terabox, Mega o Upfiles, espera a que termine el contador y presiona Descargar.\n3. Si eres Donador o VIP, haz clic en Desbloquear Enlace Directo para bajar el archivo a máxima velocidad sin acortadores.\n4. Guarda todos los archivos en una misma carpeta antes de extraer.",
        installTutorialUrl: "https://www.youtube.com/watch?v=YE7VzlLtp-4",
        installInstructions:
          "1. Descomprime el archivo .RAR / .7Z utilizando WinRAR o 7-Zip actualizado.\n2. Monta la imagen .ISO con clic derecho -> Montar (en Windows 10/11) o abre la carpeta extraída.\n3. Ejecuta el instalador como Administrador y elige tu disco de destino (preferiblemente SSD).\n4. Instala los paquetes complementarios de DirectX y Visual C++ si el asistente lo solicita.\n5. Inicia Sombra de Obsidiana desde el acceso directo del escritorio.",
        featured: true,
        viewsCount: 4820,
        downloadsCount: 1934,
        visitorHosts: ["Terabox", "Mega", "Upfiles", "Katfile", "Buzzheavier", "Up-4ever"],
        premiumHosts: ["Mediafire", "Pixeldrain", "Gofile", "MegaUP", "Google Drive", "Rapidgator", "Blomp"],
      },
      {
        slug: "nebula-drift-edicion-cosmica",
        title: "Nebula Drift: Edición Cósmica",
        section: "juegos-windows",
        platform: "Windows 10 / 11 (64-bit)",
        coverUrl: "/images/cover-nebula.jpg",
        primaryCategory: "ACCIÓN",
        secondaryCategories: sortCategoriesAlphabetically([
          "RPG",
          "Espacio",
          "Aventura",
          "3D",
          "Mundo Abierto",
          "Simulación",
        ]),
        version: "v1.9.3",
        language: "Español, Inglés, Francés, Alemán",
        fileSize: "12.8 GB",
        shortSummary:
          "RPG de combate espacial en mundo abierto con personalización profunda de naves, comercio galáctico y batallas orbitales.",
        description:
          "Explora más de 40 sistemas estelares en Nebula Drift: Edición Cósmica. Pilota cazas interceptores, mejora escudos y motores de curvatura, comercia recursos raros entre estaciones espaciales y lidera escuadrones en combates espaciales en tiempo real con física fluida.\n\nIncluye banda sonora original, modo foto cinematográfico, compatibilidad con joystick HOTAS y guardado local sin conexión obligatoria.",
        requirements: {
          os: "Windows 10 (64-bit) o superior",
          processor: "Intel Core i5-8400 / AMD Ryzen 3 3300X",
          ram: "8 GB de RAM (16 GB recomendado)",
          graphics: "NVIDIA GTX 1660 / AMD RX 580 8GB",
          directx: "Versión 11 / 12",
          storage: "16 GB de espacio disponible",
          notes: "Incluye modo de bajo consumo para laptops gaming.",
        },
        gallery: [
          "/images/cover-nebula.jpg",
          "/images/cover-arcade.jpg",
          "/images/hero-vault.jpg",
        ],
        trailerUrl: "https://www.youtube.com/watch?v=YE7VzlLtp-4",
        gameplayUrl: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
        downloadInstructions:
          "1. Elige tu servidor preferido (Visitante o Directo VIP/Donador).\n2. Descarga el archivo único comprimido en formato .7z.\n3. Verifica que el tamaño final sea 12.8 GB antes de abrir.",
        installInstructions:
          "1. Extrae el contenido con 7-Zip o WinRAR en C:\\Juegos\\NebulaDrift.\n2. Ejecuta Setup.exe y selecciona el idioma Español.\n3. Finaliza la instalación y ejecuta NebulaDrift.exe.",
        featured: true,
        viewsCount: 3690,
        downloadsCount: 1412,
        visitorHosts: ["Terabox", "Mega", "Buzzheavier", "Up-4ever"],
        premiumHosts: ["Mediafire", "Pixeldrain", "Gofile", "Google Drive", "MegaUP"],
      },
      {
        slug: "turbo-asfalto-nitro-android",
        title: "Turbo Asfalto Nitro (APK + OBB)",
        section: "juegos-android",
        platform: "Android 9.0 o superior",
        coverUrl: "/images/cover-cyber-race.jpg",
        primaryCategory: "CARRERAS",
        secondaryCategories: sortCategoriesAlphabetically([
          "3D",
          "Acción",
          "Arcade",
          "Conducción",
          "Offline",
        ]),
        version: "v4.2.0",
        language: "Español, Inglés, Multi-idioma",
        fileSize: "1.45 GB",
        shortSummary:
          "Carreras callejeras nocturnas a 60/120 FPS con físicas de derrape arcade, más de 35 vehículos y circuitos iluminados por neón.",
        description:
          "Domina autopistas bajo la lluvia y curvas imposibles en Turbo Asfalto Nitro. Diseñado específicamente para controles táctiles precisos y mandos Bluetooth en dispositivos Android. Compite en copas de temporada, personaliza la carrocería, vinilos, pintura y nitro de cada vehículo y juega completamente sin conexión a internet.",
        requirements: {
          os: "Android 9.0 Pie o superior (ARM64)",
          processor: "Snapdragon 665 / Helio G85 o equivalente",
          ram: "4 GB de RAM mínimo",
          graphics: "Adreno 610 / Mali-G52 compatible con OpenGL ES 3.2",
          directx: "OpenGL ES 3.2 / Vulkan 1.1",
          storage: "2.5 GB libres en memoria interna",
          notes: "No requiere acceso root. Funciona sin internet.",
        },
        gallery: ["/images/cover-cyber-race.jpg", "/images/hero-vault.jpg"],
        trailerUrl: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
        downloadInstructions:
          "1. Descarga el paquete ZIP desde tu celular o PC.\n2. Si descargas desde PC, transfiere el archivo a la carpeta Download de tu Android.",
        installInstructions:
          "1. Activa 'Instalar aplicaciones de orígenes desconocidos' en Ajustes de Android.\n2. Descomprime el archivo ZIP con ZArchiver.\n3. Instala el archivo .APK sin abrirlo aún.\n4. Copia la carpeta com.turboasfalto.nitro a Android/obb/.\n5. Abre el juego y disfruta.",
        featured: true,
        viewsCount: 2980,
        downloadsCount: 1620,
        visitorHosts: ["Terabox", "Mega", "Upfiles", "Katfile"],
        premiumHosts: ["Mediafire", "Pixeldrain", "Gofile", "Google Drive"],
      },
      {
        slug: "starblaze-2088-navegador",
        title: "Starblaze 2088 (Jugar Online)",
        section: "navegador",
        platform: "Navegador Web (HTML5 / PC y Móvil)",
        coverUrl: "/images/cover-arcade.jpg",
        primaryCategory: "ARCADE",
        secondaryCategories: sortCategoriesAlphabetically([
          "Acción",
          "Espacio",
          "Naves",
          "Retro",
          "Shooter",
        ]),
        version: "v3.1 WebGL",
        language: "Español",
        fileSize: "4.2 MB (Instantáneo)",
        shortSummary:
          "Shooter espacial retro-neón jugable directamente en esta página sin instalar nada. Usa las flechas o A/D y Espacio para disparar.",
        description:
          "¡Juega Starblaze 2088 al instante desde tu navegador! Pilota un interceptor de combate a través de oleadas infinitas de drones enemigos, recoge cristales dorados de potencia, acumula multiplicadores de combo y supera tu mejor puntuación.\n\nTambién puedes descargar la versión portátil offline HTML5 desde los enlaces inferiores para jugarla en cualquier momento sin conexión.",
        requirements: {
          os: "Cualquier SO (Windows, Linux, macOS, Android)",
          processor: "Cualquier procesador dual-core moderno",
          ram: "2 GB de RAM",
          graphics: "Aceleración HTML5 Canvas integrada",
          directx: "No requerido (Navegador Web)",
          storage: "Sin instalación (10 MB para versión offline)",
          notes: "Controles: Flechas / A-D o ratón para mover, Espacio o clic para disparar.",
        },
        gallery: ["/images/cover-arcade.jpg", "/images/cover-nebula.jpg"],
        browserGameUrl: "builtin:starblaze",
        downloadInstructions:
          "Puedes jugar directamente arriba sin descargar nada. Si prefieres la versión portátil sin internet, utiliza cualquiera de los enlaces de descarga.",
        installInstructions:
          "1. Descomprime Starblaze2088_Offline.zip.\n2. Haz doble clic en index.html para abrirlo en tu navegador favorito.",
        featured: true,
        viewsCount: 5410,
        downloadsCount: 980,
        visitorHosts: ["Mega", "Buzzheavier", "Up-4ever"],
        premiumHosts: ["Mediafire", "Pixeldrain", "Gofile", "Blomp"],
      },
      {
        slug: "blender-studio-43-windows",
        title: "Blender Studio 4.3 LTS + Pack de Addons",
        section: "programas-windows",
        platform: "Windows 10 / 11 (64-bit)",
        coverUrl: "/images/cover-studio-win.jpg",
        primaryCategory: "DISEÑO 3D",
        secondaryCategories: sortCategoriesAlphabetically([
          "Animación",
          "Edición",
          "Esculpido",
          "Modelado",
          "Render",
        ]),
        version: "v4.3.2 LTS",
        language: "Español, Inglés, Multi-idioma",
        fileSize: "840 MB",
        shortSummary:
          "Suite completa de creación 3D de código abierto para modelado, esculpido, animación, VFX, renderizado Cycles/EEVEE y edición de video.",
        description:
          "Blender 4.3 LTS ofrece todo el flujo de trabajo 3D profesional en un solo paquete ligero y potente: modelado poligonal, esculpido digital, rigging, animación, simulación de fluidos y física, Grease Pencil 3.0 para animación 2D/3D y el renovado motor en tiempo real EEVEE Next.\n\nEsta compilación incluye la versión instalable y portátil para Windows junto con una selección de pinceles, materiales PBR libres y atajos en español.",
        requirements: {
          os: "Windows 10 / 11 (64-bit)",
          processor: "CPU de 64 bits con 4 núcleos y soporte SSE4.2",
          ram: "8 GB de RAM (32 GB recomendado para escenas grandes)",
          graphics: "Tarjeta gráfica con 2 GB VRAM y OpenGL 4.3",
          directx: "OpenGL 4.3 / Vulkan / CUDA / OptiX",
          storage: "2 GB de espacio libre",
          notes: "Software libre y de código abierto (Licencia GPL).",
        },
        gallery: ["/images/cover-studio-win.jpg", "/images/cover-store-pack.jpg"],
        trailerUrl: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
        downloadInstructions:
          "1. Elige entre el enlace gratuito de Visitante o el enlace directo de alta velocidad VIP/Donador.\n2. Descarga el archivo único de 840 MB.",
        installInstructions:
          "1. Ejecuta blender-4.3.2-windows-x64.msi.\n2. Sigue los pasos del asistente de instalación.\n3. Al abrir, selecciona Español en la pantalla de bienvenida (o en Edit -> Preferences -> Interface).",
        featured: false,
        viewsCount: 2450,
        downloadsCount: 1120,
        visitorHosts: ["Terabox", "Mega", "Upfiles", "Katfile"],
        premiumHosts: ["Mediafire", "Pixeldrain", "Google Drive", "MegaUP", "Rapidgator"],
      },
      {
        slug: "godot-engine-43-linux",
        title: "Godot Engine 4.3 + Suite Dev Linux",
        section: "programas-linux",
        platform: "Linux x86_64 (Ubuntu, Debian, Fedora, Arch)",
        coverUrl: "/images/cover-linux-dev.jpg",
        primaryCategory: "DESARROLLO",
        secondaryCategories: sortCategoriesAlphabetically([
          "2D",
          "3D",
          "Motor de Juegos",
          "Open Source",
          "Programación",
        ]),
        version: "v4.3 Stable",
        language: "Español, Inglés, Multi-idioma",
        fileSize: "495 MB",
        shortSummary:
          "Motor de videojuegos multiplataforma 2D y 3D con soporte GDScript y C#, acompañado de plantillas de exportación para Linux.",
        description:
          "Crea tus propios videojuegos 2D y 3D directamente en GNU/Linux con Godot Engine 4.3. Cuenta con un sistema intuitivo de nodos y escenas, editor de código integrado con GDScript, renderizador Vulkan/OpenGL, física 2D/3D mejorada y exportación directa a Windows, Linux, Android y Navegador Web.",
        requirements: {
          os: "Ubuntu 22.04+, Debian 12+, Fedora 39+, Arch Linux",
          processor: "x86_64 con 2+ núcleos",
          ram: "4 GB de RAM (8 GB recomendado)",
          graphics: "GPU compatible con Vulkan 1.0 o OpenGL 3.3",
          directx: "Vulkan / OpenGL 3.3",
          storage: "1.5 GB libres (incluyendo plantillas de exportación)",
          notes: "Incluye binario ejecutable directo sin dependencias complejas.",
        },
        gallery: ["/images/cover-linux-dev.jpg", "/images/cover-os.jpg"],
        downloadInstructions:
          "1. Selecciona cualquier espejo disponible para bajar el paquete .tar.xz.\n2. Verifica la integridad del archivo tras completar la descarga.",
        installInstructions:
          "1. Extrae con: tar -xf Godot_v4.3_Linux_Pack.tar.xz\n2. Otorga permisos de ejecución: chmod +x Godot_v4.3-stable_linux.x86_64\n3. Ejecuta desde la terminal o haciendo doble clic.",
        featured: false,
        viewsCount: 1840,
        downloadsCount: 745,
        visitorHosts: ["Mega", "Buzzheavier", "Katfile"],
        premiumHosts: ["Pixeldrain", "Gofile", "Mediafire", "Blomp"],
      },
      {
        slug: "aether-player-toolkit-android",
        title: "Aether Media Player & Audio Toolkit",
        section: "aplicaciones-android",
        platform: "Android 8.0 o superior",
        coverUrl: "/images/cover-android-app.jpg",
        primaryCategory: "MULTIMEDIA",
        secondaryCategories: sortCategoriesAlphabetically([
          "Audio",
          "Ecualizador",
          "Productividad",
          "Reproductor",
          "Video",
        ]),
        version: "v5.8.0",
        language: "Español, Inglés, Portugués",
        fileSize: "92 MB",
        shortSummary:
          "Reproductor de audio Hi-Res y video 4K MKV con ecualizador paramétrico de 10 bandas, subtítulos automáticos y tema oscuro AMOLED.",
        description:
          "Aether Media Player combina potencia y ligereza para reproducir prácticamente cualquier formato de audio y video (FLAC, WAV, MP3, MKV, MP4, HEVC, AV1) en tu teléfono o tablet Android. Incluye gestos intuitivos para brillo y volumen, modo imagen en imagen (PiP), reproducción en segundo plano y ecualizador de 10 bandas sin anuncios.",
        requirements: {
          os: "Android 8.0 Oreo o superior",
          processor: "ARMv7 / ARM64",
          ram: "2 GB de RAM",
          graphics: "Aceleración por hardware estándar",
          directx: "No aplica",
          storage: "180 MB de espacio libre",
          notes: "Compatible también con Android TV y Chromecast.",
        },
        gallery: ["/images/cover-android-app.jpg"],
        downloadInstructions:
          "1. Haz clic en tu enlace de descarga preferido.\n2. Descarga el archivo AetherPlayer_v5.8.0.apk.",
        installInstructions:
          "1. Abre el archivo APK descargado desde tu gestor de archivos.\n2. Acepta el permiso de instalación y presiona Instalar.\n3. Concede permiso de acceso a archivos multimedia para escanear tu biblioteca.",
        featured: false,
        viewsCount: 2110,
        downloadsCount: 1290,
        visitorHosts: ["Terabox", "Upfiles", "Up-4ever", "Mega"],
        premiumHosts: ["Mediafire", "Pixeldrain", "Google Drive", "Gofile"],
      },
      {
        slug: "ubuntu-2404-lts-gaming-iso",
        title: "Ubuntu 24.04.1 LTS (Edición Escritorio ISO)",
        section: "sistemas-operativos",
        platform: "PC 64-bit (x86_64 ISO Booteable)",
        coverUrl: "/images/cover-os.jpg",
        primaryCategory: "SISTEMA OPERATIVO",
        secondaryCategories: sortCategoriesAlphabetically([
          "64-bit",
          "Escritorio",
          "ISO",
          "Linux",
          "LTS",
          "Open Source",
        ]),
        version: "24.04.1 LTS (Noble Numbat)",
        language: "Español, Inglés y +50 idiomas",
        fileSize: "5.7 GB",
        shortSummary:
          "Imagen ISO oficial con soporte a largo plazo hasta 2029, kernel Linux moderno, escritorio GNOME fluido y gran compatibilidad para gaming.",
        description:
          "Ubuntu 24.04.1 LTS ofrece un entorno de escritorio moderno, seguro, estable y rápido, ideal tanto para uso diario y programación como para ejecutar videojuegos mediante Proton y Vulkan. Incluye instalador renovado, drivers de hardware actualizados, soporte para PipeWire y 5 años de actualizaciones de seguridad estándar.",
        requirements: {
          os: "Instalación limpia o arranque dual (UEFI / Legacy)",
          processor: "Procesador dual-core de 2 GHz o superior (64-bit)",
          ram: "4 GB de RAM (8 GB recomendado)",
          graphics: "VGA con resolución 1024x768 o superior",
          directx: "Mesa / Vulkan / OpenGL",
          storage: "25 GB de espacio en disco duro o SSD",
          notes: "Se requiere memoria USB de al menos 8 GB para crear unidad booteable con Rufus o Ventoy.",
        },
        gallery: ["/images/cover-os.jpg", "/images/cover-linux-dev.jpg"],
        downloadInstructions:
          "1. Descarga la imagen ISO completa de 5.7 GB (recomendamos enlace directo VIP/Donador o gestor de descargas).\n2. Guarda el archivo .iso en tu PC.",
        installInstructions:
          "1. Conecta una memoria USB de 8 GB o más.\n2. Usa Rufus, balenaEtcher o Ventoy para grabar la imagen ISO en la USB.\n3. Reinicia tu PC, entra al menú de arranque (F12 / F11 / ESC) y selecciona la USB.\n4. Elige idioma Español y sigue el asistente gráfico de instalación.",
        featured: false,
        viewsCount: 3120,
        downloadsCount: 1580,
        visitorHosts: ["Terabox", "Mega", "Katfile", "Buzzheavier"],
        premiumHosts: ["Mediafire", "Pixeldrain", "Gofile", "MegaUP", "Google Drive", "Rapidgator", "Blomp"],
      },
      {
        slug: "pack-texturas-y-utilidades-pc",
        title: "OpenTTD & Classic Strategy Pack",
        section: "juegos-windows",
        platform: "Windows 7 / 10 / 11 (32 y 64-bit)",
        coverUrl: "/images/cover-store-pack.jpg",
        primaryCategory: "ESTRATEGIA",
        secondaryCategories: sortCategoriesAlphabetically([
          "Clásico",
          "Construcción",
          "Gestión",
          "Multijugador",
          "Simulación",
        ]),
        version: "v14.1 Completo",
        language: "Español, Inglés, Multi-idioma",
        fileSize: "420 MB",
        shortSummary:
          "Simulador clásico de transporte, trenes, logística y gestión empresarial optimizado para PCs modernos y de bajos recursos.",
        description:
          "Construye un imperio logístico conectando ciudades, industrias y puertos mediante redes ferroviarias, carreteras, aeropuertos y rutas marítimas. Esta compilación incluye gráficos de alta resolución, paquetes de sonidos mejorados y escenarios prediseñados listos para jugar en cualquier PC, incluso equipos de bajos recursos.",
        requirements: {
          os: "Windows 7 / 8 / 10 / 11",
          processor: "Pentium 4 / Intel Celeron o superior",
          ram: "1 GB de RAM",
          graphics: "Cualquier GPU integrada con resolución 1024x768",
          directx: "Versión 9.0c o superior",
          storage: "800 MB de espacio libre",
          notes: "Ideal para laptops y PCs de bajos recursos.",
        },
        gallery: ["/images/cover-store-pack.jpg", "/images/cover-studio-win.jpg"],
        downloadInstructions:
          "1. Descarga el archivo desde cualquiera de los servidores de visitante o VIP/Donador.",
        installInstructions:
          "1. Descomprime la carpeta en tu escritorio o disco D:.\n2. Ejecuta openttd.exe directamente (versión portable).",
        featured: false,
        viewsCount: 1490,
        downloadsCount: 685,
        visitorHosts: ["Mega", "Upfiles", "Up-4ever"],
        premiumHosts: ["Mediafire", "Pixeldrain", "Gofile"],
      },
    ];

    const createdPosts: Array<{ id: number; slug: string; title: string }> = [];

    for (const item of seedPosts) {
      const { visitorHosts, premiumHosts, ...postData } = item;
      const [inserted] = await db.insert(posts).values(postData).returning();
      createdPosts.push({ id: inserted.id, slug: inserted.slug, title: inserted.title });

      const linksToInsert = [
        ...visitorHosts.map((host, idx) => ({
          postId: inserted.id,
          tier: "visitor",
          hostName: host,
          label: idx < 2 ? "Enlace limitado (Gratis)" : "Enlace con publicidad",
          url: `https://example.com/visitante/${host.toLowerCase().replace(/[^a-z0-9]/g, "")}/${inserted.slug}`,
          sortOrder: idx,
        })),
        ...premiumHosts.map((host, idx) => ({
          postId: inserted.id,
          tier: "premium",
          hostName: host,
          label: "Descarga directa sin límites",
          url: `https://example.com/directo-vip/${host.toLowerCase().replace(/[^a-z0-9]/g, "")}/${inserted.slug}`,
          sortOrder: idx,
        })),
      ];

      await db.insert(downloadLinks).values(linksToInsert);
    }

    // Seed sample reviews
    if (createdPosts.length >= 4) {
      await db.insert(reviews).values([
        {
          postId: createdPosts[0].id,
          authorName: "Carlos_Gamer99",
          rating: 5,
          comment:
            "Excelente publicación, los enlaces de Pixeldrain y Mediafire bajaron al máximo de mi conexión. La guía de instalación está súper clara.",
        },
        {
          postId: createdPosts[0].id,
          authorName: "Lucía R.",
          rating: 5,
          comment:
            "Muy buena ambientación y corre fluido en mi PC con 16 GB de RAM. Gracias por incluir los textos y voces en español.",
        },
        {
          postId: createdPosts[1].id,
          authorName: "DiegoX",
          rating: 4,
          comment:
            "Lo bajé por Mega como visitante y sin problemas, aunque me animé a donar $1 para probar las 10 descargas directas.",
        },
        {
          postId: createdPosts[2].id,
          authorName: "Andrés Móvil",
          rating: 5,
          comment:
            "Probado en Android 13 y va a 60 FPS estables. Se agradece que traiga las instrucciones del OBB paso a paso.",
        },
        {
          postId: createdPosts[3].id,
          authorName: "Sofía_Retro",
          rating: 5,
          comment:
            "Qué vicio poder jugar Starblaze 2088 directamente en el navegador sin tener que bajar nada.",
        },
      ]);

      // Seed sample report for Admin panel
      await db.insert(reports).values([
        {
          postId: createdPosts[0].id,
          postTitle: createdPosts[0].title,
          postSlug: createdPosts[0].slug,
          hostLabel: "Katfile (Visitante)",
          reporterName: "Javier M.",
          reason: "link_caido",
          message:
            "Hola, el espejo de Katfile me muestra archivo temporalmente no disponible. Los demás funcionan bien.",
          status: "open",
        },
      ]);
    }
  }

  // 5. Cheats (Grouped by Game, Excel-ready format)
  const cheatCountRows = await db
    .select({ count: sql<number>`COUNT(*)::int` })
    .from(cheats);

  if (Number(cheatCountRows[0]?.count ?? 0) === 0) {
    await db.insert(cheats).values([
      {
        gameName: "Sombra de Obsidiana",
        code: "LUXAETERNA",
        purpose: "Linterna infinita",
        description: "Mantiene la batería de la linterna carmesí al 100% durante toda la exploración en las cavernas.",
      },
      {
        gameName: "Sombra de Obsidiana",
        code: "OBSIDIANSHIELD",
        purpose: "Modo invulnerable",
        description: "Evita recibir daño de los monstruos y trampas del subsuelo hasta volver a escribir el código.",
      },
      {
        gameName: "Sombra de Obsidiana",
        code: "CRAFTALL99",
        purpose: "Recursos máximos",
        description: "Añade 99 unidades de cada material de construcción y curación a tu inventario.",
      },
      {
        gameName: "Sombra de Obsidiana",
        code: "GHOSTWALK",
        purpose: "Sigilo total",
        description: "Las criaturas no detectan tus pasos ni el ruido de las herramientas durante 5 minutos.",
      },
      {
        gameName: "Nebula Drift",
        code: "HYPERDRIVE2026",
        purpose: "Combustible infinito",
        description: "Permite realizar saltos de curvatura entre sistemas estelares sin consumir células de plasma.",
      },
      {
        gameName: "Nebula Drift",
        code: "GALAXYCREDITS",
        purpose: "+100,000 Créditos",
        description: "Suma instantáneamente 100,000 créditos galácticos para comprar naves y mejoras.",
      },
      {
        gameName: "Nebula Drift",
        code: "TITANARMOR",
        purpose: "Escudos al máximo",
        description: "Repara el casco de la nave y recarga completamente los escudos energéticos.",
      },
      {
        gameName: "Nebula Drift",
        code: "UNLOCKFLEET",
        purpose: "Desbloquear naves",
        description: "Habilita todos los cazas interceptores y fragatas en el hangar de la estación orbital.",
      },
      {
        gameName: "Age of Empires II",
        code: "ROBIN HOOD",
        purpose: "+1,000 de Oro",
        description: "Escribe el código en el chat de la partida (Enter) para recibir 1,000 unidades de oro.",
      },
      {
        gameName: "Age of Empires II",
        code: "LUMBERJACK",
        purpose: "+1,000 de Madera",
        description: "Añade 1,000 unidades de madera al almacén de tu civilización de inmediato.",
      },
      {
        gameName: "Age of Empires II",
        code: "CHEESE STEAK JIMMY'S",
        purpose: "+1,000 de Comida",
        description: "Añade 1,000 unidades de alimento para crear aldeanos y tropas rápidamente.",
      },
      {
        gameName: "Age of Empires II",
        code: "ROCK ON",
        purpose: "+1,000 de Piedra",
        description: "Añade 1,000 unidades de piedra ideales para levantar castillos y murallas.",
      },
      {
        gameName: "Age of Empires II",
        code: "AEGIS",
        purpose: "Construcción instantánea",
        description: "Acelera al instante la construcción de edificios, recolección y entrenamiento de unidades.",
      },
      {
        gameName: "Turbo Asfalto Nitro",
        code: "NITROMAX",
        purpose: "Nitro ilimitado",
        description: "Recarga la barra de turbo de forma continua durante las carreras de exhibición.",
      },
      {
        gameName: "Turbo Asfalto Nitro",
        code: "NEONGARAGE",
        purpose: "Pinturas y vinilos VIP",
        description: "Desbloquea todos los kits de luces neón y colores metalizados en el taller.",
      },
      {
        gameName: "Turbo Asfalto Nitro",
        code: "DRIFTKING",
        purpose: "Doble puntaje de derrape",
        description: "Multiplica por dos los puntos obtenidos por derrapes en modo carrera libre.",
      },
    ]);
  }

  // 6. Upcoming List (Grouped by main title / file type)
  const upcomingCountRows = await db
    .select({ count: sql<number>`COUNT(*)::int` })
    .from(upcomingItems);

  if (Number(upcomingCountRows[0]?.count ?? 0) === 0) {
    await db.insert(upcomingItems).values([
      {
        groupName: "Juegos para PC",
        fileName: "0 A.D. Empires Ascendant v27",
        platform: "Windows 10/11",
        description: "Estrategia histórica en tiempo real 3D con 13 civilizaciones antiguas y modo campaña en español.",
        status: "in_progress",
        votesCount: 42,
      },
      {
        groupName: "Juegos para PC",
        fileName: "Xonotic Arena FPS 0.8.6",
        platform: "Windows 10/11",
        description: "Shooter competitivo de arena ultra rápido con más de 25 mapas oficiales y soporte multijugador.",
        status: "pending",
        votesCount: 31,
      },
      {
        groupName: "Juegos para PC",
        fileName: "SuperTuxKart 1.5 Edición Completa",
        platform: "Windows 10/11",
        description: "Carreras arcade de karts con modo historia, pantalla dividida local y multijugador online.",
        status: "pending",
        votesCount: 24,
      },
      {
        groupName: "Programas para Windows",
        fileName: "Krita 5.2.6 Studio (Ilustración Digital)",
        platform: "Windows 10/11",
        description: "Programa profesional de pintura digital, cómic y animación 2D con paquete de pinceles extra.",
        status: "in_progress",
        votesCount: 38,
      },
      {
        groupName: "Programas para Windows",
        fileName: "OBS Studio 31.0 + Plugins Streaming",
        platform: "Windows 10/11",
        description: "Grabación de pantalla y transmisión en vivo con escenas, filtros de audio y transiciones listas.",
        status: "pending",
        votesCount: 29,
      },
      {
        groupName: "Programas para Windows",
        fileName: "Audacity 3.7 + Efectos VST",
        platform: "Windows 10/11",
        description: "Editor y grabador de audio multipista ideal para podcasts, locuciones y producción musical.",
        status: "uploaded",
        votesCount: 19,
      },
      {
        groupName: "Juegos para Android",
        fileName: "Shattered Pixel Dungeon v2.5",
        platform: "Android 8.0+",
        description: "RPG roguelike clásico con mazmorras generadas proceduralmente, clases únicas y traducción al español.",
        status: "pending",
        votesCount: 35,
      },
      {
        groupName: "Juegos para Android",
        fileName: "Mindustry v146 (Estrategia & Fábricas)",
        platform: "Android 8.0+",
        description: "Híbrido de tower defense y automatización de fábricas con modo cooperativo y campaña completa.",
        status: "in_progress",
        votesCount: 27,
      },
      {
        groupName: "Programas para Linux",
        fileName: "Kdenlive 24.12 AppImage",
        platform: "Linux x86_64",
        description: "Editor de video no lineal multipista con efectos GPU, subtítulos y exportación en 4K.",
        status: "pending",
        votesCount: 22,
      },
      {
        groupName: "Programas para Linux",
        fileName: "GIMP 3.0 Release Candidate",
        platform: "Linux x86_64",
        description: "Nueva generación del editor de imágenes con soporte GTK3, edición no destructiva y perfiles CMYK.",
        status: "pending",
        votesCount: 18,
      },
      {
        groupName: "Sistemas Operativos",
        fileName: "Linux Mint 22.1 Cinnamon (ISO 64-bit)",
        platform: "Sistema Operativo ISO",
        description: "Distribución estable, ligera y familiar ideal para migrar desde Windows sin complicaciones.",
        status: "in_progress",
        votesCount: 47,
      },
      {
        groupName: "Sistemas Operativos",
        fileName: "Bazzite OS Gaming (ISO Steam Big Picture)",
        platform: "Sistema Operativo ISO",
        description: "Sistema operativo optimizado para convertir cualquier PC o consola portátil en centro de juegos.",
        status: "pending",
        votesCount: 33,
      },
    ]);
  }

  // 7. External Links (Enlaces a otras páginas)
  const extCountRows = await db
    .select({ count: sql<number>`COUNT(*)::int` })
    .from(externalLinks);

  if (Number(extCountRows[0]?.count ?? 0) === 0) {
    await db.insert(externalLinks).values([
      {
        title: "PCGamingWiki",
        url: "https://www.pcgamingwiki.com",
        description:
          "Enciclopedia imprescindible con soluciones técnicas, ajustes de pantalla panorámica, ubicación de partidas guardadas y parches de compatibilidad para juegos de PC.",
        category: "Guías y Soporte",
        badge: "Recomendada",
        sortOrder: 1,
      },
      {
        title: "ProtonDB",
        url: "https://www.protondb.com",
        description:
          "Consulta la compatibilidad y los mejores ajustes para ejecutar miles de juegos de Windows en GNU/Linux y Steam Deck.",
        category: "Linux Gaming",
        badge: "Comunidad",
        sortOrder: 2,
      },
      {
        title: "7-Zip Oficial",
        url: "https://www.7-zip.org",
        description:
          "Compresor y descompresor gratuito y de código abierto indispensable para extraer archivos .7z, .zip y .rar sin errores.",
        category: "Herramientas",
        badge: "Esencial",
        sortOrder: 3,
      },
      {
        title: "Ventoy — USB Multiboot",
        url: "https://www.ventoy.net",
        description:
          "Herramienta gratuita que te permite copiar múltiples imágenes ISO de Sistemas Operativos en una sola memoria USB y arrancarlas sin formatear cada vez.",
        category: "Sistemas Operativos",
        badge: "Utilidad",
        sortOrder: 4,
      },
      {
        title: "Itch.io — Juegos Indie",
        url: "https://itch.io",
        description:
          "Plataforma abierta repleta de juegos independientes, prototipos experimentales y títulos gratuitos para jugar desde el navegador.",
        category: "Juegos Indie",
        badge: "Catálogo",
        sortOrder: 5,
      },
      {
        title: "AlternativeTo",
        url: "https://alternativeto.net",
        description:
          "Descubre alternativas libres y gratuitas para cualquier programa de Windows, Linux, macOS o aplicación de Android.",
        category: "Software",
        badge: "Directorio",
        sortOrder: 6,
      },
    ]);
  }

  // 8. Store Items (Tienda virtual con archivos de pago)
  const storeCountRows = await db
    .select({ count: sql<number>`COUNT(*)::int` })
    .from(storeItems);

  if (Number(storeCountRows[0]?.count ?? 0) === 0) {
    await db.insert(storeItems).values([
      {
        slug: "mega-pack-assets-3d-texturas-4k",
        title: "Mega Pack Recursos 3D y Texturas PBR 4K",
        category: "Diseño & 3D",
        coverUrl: "/images/cover-store-pack.jpg",
        version: "v3.0 (2026)",
        fileSize: "4.6 GB",
        description:
          "Colección exclusiva con más de 250 materiales PBR 4K, modelos modulares sci-fi/fantasía y entornos HDRI listos para Blender, Godot y Unreal Engine.",
        features: [
          "250+ texturas PBR en resolución 4K",
          "80 modelos 3D listos para juegos (.FBX / .GLB / .BLEND)",
          "30 mapas de iluminación HDRI nocturnos y diurnos",
          "Descarga directa permanente desde tu cuenta",
        ],
        priceCents: 699,
        downloadUrl: "https://example.com/tienda-descarga/mega-pack-assets-3d-4k.zip",
        salesCount: 84,
      },
      {
        slug: "kit-optimizacion-windows-gaming",
        title: "Kit Pro de Optimización & Scripts PC Gaming",
        category: "Utilidades PC",
        coverUrl: "/images/cover-studio-win.jpg",
        version: "v2.5",
        fileSize: "320 MB",
        description:
          "Paquete curado de scripts seguros de limpieza, perfiles de energía de baja latencia, guía ilustrada de configuración GPU y respaldador de partidas guardadas.",
        features: [
          "Scripts de limpieza y reducción de latencia",
          "Guía PDF de 45 páginas en español",
          "Herramienta de copia de seguridad de saves",
          "Actualizaciones gratuitas incluidas",
        ],
        priceCents: 399,
        downloadUrl: "https://example.com/tienda-descarga/kit-optimizacion-pc-v25.zip",
        salesCount: 142,
      },
      {
        slug: "pack-overlays-obs-neon-streamer",
        title: "Pack Completo Overlays & Alertas OBS (Neón)",
        category: "Streaming",
        coverUrl: "/images/cover-arcade.jpg",
        version: "v1.8",
        fileSize: "1.1 GB",
        description:
          "Conjunto de escenas animadas en 60 FPS, transiciones stinger, marcos de cámara y alertas editables para Twitch, YouTube y Kick con estética oscura.",
        features: [
          "12 pantallas animadas (Inicio, Pausa, Fin, Just Chatting)",
          "Transiciones Stinger WebM con sonido",
          "Archivos editables + colección lista para importar en OBS",
          "Licencia para uso comercial en canales propios",
        ],
        priceCents: 549,
        downloadUrl: "https://example.com/tienda-descarga/pack-overlays-obs-neon.zip",
        salesCount: 63,
      },
      {
        slug: "coleccion-bandas-sonoras-retro-sfx",
        title: "Biblioteca 500+ Efectos SFX & Música Retro",
        category: "Audio & Juegos",
        coverUrl: "/images/cover-android-app.jpg",
        version: "v2.0",
        fileSize: "780 MB",
        description:
          "Más de 500 efectos de sonido y 40 pistas musicales synthwave, arcade y ambient oscuro sin copyright para tus videos, streams o videojuegos indie.",
        features: [
          "Formatos WAV sin pérdida y OGG optimizado",
          "500+ efectos de menú, combate, láser y ambiente",
          "40 loops musicales listos para videojuegos",
          "Uso libre en proyectos personales y comerciales",
        ],
        priceCents: 499,
        downloadUrl: "https://example.com/tienda-descarga/biblioteca-sfx-musica-retro.zip",
        salesCount: 51,
      },
    ]);
  }

  // 9. Sample Contact Messages
  const msgCountRows = await db
    .select({ count: sql<number>`COUNT(*)::int` })
    .from(contactMessages);

  if (Number(msgCountRows[0]?.count ?? 0) === 0) {
    await db.insert(contactMessages).values([
      {
        name: "Roberto Sánchez",
        contact: "roberto.s@ejemplo.com",
        message:
          "¡Excelente página! ¿Podrían subir la versión más reciente de Krita para Windows y Linux?",
        status: "unread",
      },
      {
        name: "Camila Torres",
        contact: "+54 9 11 5555-0192",
        message:
          "Hola, quiero consultar si el plan VIP Anual incluye acceso a los enlaces de Google Drive y Pixeldrain.",
        status: "read",
        adminNote: "Sí, todos los planes VIP incluyen acceso ilimitado a todos los espejos directos.",
      },
    ]);
  }

  console.log("Seed completado correctamente.");
}

seed()
  .then(async () => {
    await pool.end();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error("Error ejecutando seed:", err);
    await pool.end();
    process.exit(1);
  });
