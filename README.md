# QA System Arena — ISW-622 UTN

Simulador competitivo en tiempo real de decisiones de arquitectura QA + IA (7 rondas sin respuestas "malas": *trade-offs* reales de ingeniería sobre **Calidad, Velocidad, Recursos y Reputación**).

- **Demo en vivo (GitHub Pages):** https://relichtyy.github.io/qa-system-arena/
- **Modo práctica local:** entra al link, crea tu personaje y juega contra 5 bots (sin servidor).
- **Modo multijugador en aula (Cloudflare Durable Objects):** despliega el Worker de docs/investigacion-pruebas-ia/juego (wrangler deploy) y configura window.QAFORGE_WS_BASE en config.js (o pasa ?ws=https://tu-worker.workers.dev).


## Pantallas

- `index.html`: jugador (crear personaje → lobby → decisión → revelación → podio). Ranking en panel lateral (botón *Ranking* o tecla R).
- `board.html`: proyector y controles del presentador (iniciar, revelar, siguiente ronda, reiniciar). Acceso con `board.html#admin=CLAVE`.
