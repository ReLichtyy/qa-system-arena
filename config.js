// Configuración de conexión al Cloudflare Worker (Durable Object ArenaRoom)
// - Si corres con `npm run dev` o desplegado en Cloudflare Workers, déjalo vacío ("").
// - Si publicas el frontend en GitHub Pages, pega aquí la URL de tu Worker desplegado:
//   Ej.: window.QAFORGE_WS_BASE = "https://qaforge-system-arena.tu-subdominio.workers.dev";
// - También puedes sobreescribirla por URL: ?ws=https://tu-worker.workers.dev&room=main
window.QAFORGE_WS_BASE = window.QAFORGE_WS_BASE || "";
