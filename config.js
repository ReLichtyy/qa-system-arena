// Conexión al Cloudflare Worker (Durable Object ArenaRoom) — QA System Arena
// - Servido desde el propio Worker (wrangler dev / workers.dev): se usa el mismo origen.
// - Servido desde GitHub Pages: se conecta a este Worker desplegado.
// - Se puede sobreescribir por URL: ?ws=https://otro-worker.workers.dev&room=main
window.QAFORGE_WS_BASE = window.QAFORGE_WS_BASE || (/github\.io$/i.test(location.hostname) ? "https://qaforge-system-arena.chessdeska.workers.dev" : "");
