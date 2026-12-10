// No demo accounts, fake downloads, payment records or private hosting URLs.
export const initialPages = [
  { slug: "sobre-nosotros", title: "Sobre Nosotros", subtitle: "Si solo compras una licencia, piratear no es robar.",
    content: "## Juegos Pirata\nUna biblioteca en español de juegos, programas y aplicaciones para Windows, Android, Linux y navegador. En cada ficha encontrarás información técnica, requisitos y las opciones de acceso disponibles.\n\n### Nuestra comunidad\nPuedes recomendar títulos, compartir tus opiniones y avisarnos cuando un enlace deje de funcionar. Utiliza Contacto para hablar con el equipo.\n\n### Cómo apoyarnos\nCada dólar de donación confirmada concede 10 créditos. Las suscripciones VIP permiten descargas directas ilimitadas durante su vigencia. Consulta los detalles y el estado de tus solicitudes en Mi Cuenta." },
  { slug: "privacidad", title: "Política de Privacidad", subtitle: "Qué datos utilizamos y cómo contactar con el equipo.",
    content: "## Tus datos en Juegos Pirata\nPuedes consultar el catálogo sin crear una cuenta. Si te registras, guardamos tu usuario, correo y un hash de tu contraseña. Utilizamos una cookie técnica HttpOnly para mantener tu sesión.\n\n### Formularios y actividad\nConservamos los datos que envías en consultas, opiniones y reportes para atenderlos. Las opiniones y el nombre elegido se muestran públicamente. Los mensajes de contacto son privados. Registramos tus solicitudes de pago, derechos de acceso e historial de descargas para gestionar tu cuenta. No solicitamos datos de tarjeta.\n\n### Servicios externos\nLos servidores de descargas y reproductores externos aplican sus propias políticas.\n\n### Consultas\nUsa el formulario de Contacto si quieres consultar, corregir o solicitar la eliminación de tus datos." },
];

export const starterGame = {
  slug: "starblaze-2088-navegador", title: "Starblaze 2088", section: "navegador", platform: "Navegador Web (HTML5)",
  coverUrl: "/images/cover-arcade.jpg", primaryCategory: "ARCADE", secondaryCategories: ["Acción", "Espacio", "Retro"],
  version: "1.0", language: "Español", fileSize: "Sin instalación", featured: true,
  shortSummary: "Pilota tu nave y supera tu récord sin salir del navegador.",
  description: "Un arcade espacial integrado en Juegos Pirata. Esquiva los drones, suma puntos y conserva tus tres vidas. Tu mejor puntuación se guarda en este navegador.",
  requirements: { os: "Windows, Linux, macOS o Android", graphics: "Navegador con HTML5 Canvas", storage: "Sin instalación" },
  gallery: ["/images/cover-arcade.jpg"], browserGameUrl: "builtin:starblaze",
  downloadInstructions: "Pulsa Iniciar Juego en esta ficha. No necesitas descargar un archivo.",
  installInstructions: "No requiere instalación. Usa A/D o las flechas para moverte y Espacio para disparar.",
};
