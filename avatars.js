// Bitlings — personajes pequeños de software para QA System Arena (ISW-622 UTN)
// SVG puro, sin dependencias. El servidor valida las mismas opciones (src/index.js · AVATAR_OPTIONS).
(function (root) {
  "use strict";

  var INK = "#1B1A3A";

  var OPTIONS = {
    body: [
      { id: "monitor", label: "Monitor" },
      { id: "bug", label: "Bug" },
      { id: "server", label: "Servidor" },
      { id: "bot", label: "Bot" },
      { id: "cloud", label: "Nube" },
      { id: "chip", label: "Chip" }
    ],
    color: [
      { id: "#FF4F8B", label: "Rosa" },
      { id: "#FFB020", label: "Ámbar" },
      { id: "#22C3E6", label: "Cian" },
      { id: "#9B7BFF", label: "Violeta" },
      { id: "#3DDC97", label: "Menta" },
      { id: "#FF7A45", label: "Naranja" }
    ],
    eyes: [
      { id: "dots", label: "Puntos" },
      { id: "happy", label: "Feliz" },
      { id: "visor", label: "Visor" },
      { id: "glasses", label: "Lentes" },
      { id: "wink", label: "Guiño" }
    ],
    hat: [
      { id: "none", label: "Nada" },
      { id: "headset", label: "Headset" },
      { id: "cap", label: "Gorra" },
      { id: "crown", label: "Corona" },
      { id: "antenna", label: "Antena" },
      { id: "beanie", label: "Gorro" }
    ],
    badge: [
      { id: "QA", label: "QA" },
      { id: "DEV", label: "DEV" },
      { id: "OPS", label: "OPS" },
      { id: "AI", label: "AI" },
      { id: "SEC", label: "SEC" }
    ]
  };

  function pickValid(key, value) {
    var list = OPTIONS[key];
    for (var i = 0; i < list.length; i++) if (list[i].id === value) return value;
    return list[0].id;
  }

  function normalize(av) {
    av = av || {};
    return {
      name: String(av.name || "").slice(0, 22),
      body: pickValid("body", av.body),
      color: pickValid("color", av.color),
      eyes: pickValid("eyes", av.eyes),
      hat: pickValid("hat", av.hat),
      badge: pickValid("badge", av.badge)
    };
  }

  function random(name) {
    function any(key) { var l = OPTIONS[key]; return l[Math.floor(Math.random() * l.length)].id; }
    return { name: name || "", body: any("body"), color: any("color"), eyes: any("eyes"), hat: any("hat"), badge: any("badge") };
  }

  // Geometría de cada cuerpo: dónde va la cara y dónde se apoya el sombrero
  var BODY = {
    monitor: { face: [32, 29], top: 12, half: 22, faceInk: "#8BF0FF", screen: true },
    bug: { face: [32, 36], top: 21, half: 15, faceInk: INK },
    server: { face: [32, 22], top: 9, half: 16, faceInk: INK },
    bot: { face: [32, 31], top: 14, half: 20, faceInk: INK },
    cloud: { face: [32, 39], top: 19, half: 14, faceInk: INK },
    chip: { face: [32, 32], top: 15, half: 17, faceInk: INK }
  };

  var S = 'stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"';
  var HI = 'fill="#FFFFFF" opacity="0.32"';      // brillo (luz desde arriba a la izquierda)
  var SH = 'fill="' + INK + '" opacity="0.16"';  // sombra propia

  // Aclara (+) u oscurece (-) un color hex: da volumen sin gradientes (los id de gradiente chocarían entre SVGs)
  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16);
    var r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    function f(c) { return Math.max(0, Math.min(255, Math.round(amt > 0 ? c + (255 - c) * amt : c * (1 + amt)))); }
    return "#" + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1);
  }

  function bodySvg(id, color) {
    var dark = shade(color, -0.28);
    var limb = 'stroke="' + shade(color, -0.12) + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
    switch (id) {
      case "monitor":
        return '<rect x="26" y="45" width="12" height="7" fill="' + dark + '" ' + S + '/>' +
          '<rect x="17" y="50.5" width="30" height="6" rx="3" fill="' + color + '" ' + S + '/>' +
          '<rect x="9" y="12" width="46" height="35" rx="8" fill="' + color + '" ' + S + '/>' +
          '<path d="M13 16 Q13 14.5 15 14.5 H40" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.45"/>' +
          '<rect x="14.5" y="17" width="35" height="24.5" rx="4.5" fill="#1E1F4B"/>' +
          '<path d="M17 38 L33 19 H39 L23 38 Z" fill="#FFFFFF" opacity="0.06"/>' +
          '<path d="M17 21 H22 M17 24.5 H20" stroke="#8BF0FF" stroke-width="1.4" stroke-linecap="round" opacity="0.45"/>' +
          '<circle class="bl-led" cx="49.5" cy="44" r="1.5" fill="#3DDC97"/>';
      case "bug":
        return '<path d="M18 31 L9 26 M17 39 L7 40 M19 47 L10 53 M46 31 L55 26 M47 39 L57 40 M45 47 L54 53" fill="none" ' + limb + '/>' +
          '<path d="M27 22 Q23 12 16 11 M37 22 Q41 12 48 11" fill="none" ' + limb + '/>' +
          '<circle cx="16" cy="11" r="2.6" fill="' + color + '" ' + S + '/><circle cx="48" cy="11" r="2.6" fill="' + color + '" ' + S + '/>' +
          '<ellipse cx="32" cy="38" rx="16.5" ry="18" fill="' + color + '" ' + S + '/>' +
          '<path d="M32 46 V55.5" stroke="' + INK + '" stroke-width="2" stroke-linecap="round" opacity="0.45"/>' +
          '<circle cx="23.5" cy="48" r="2.6" ' + SH + '/><circle cx="40.5" cy="48" r="2.6" ' + SH + '/><circle cx="27" cy="53" r="1.6" ' + SH + '/><circle cx="37" cy="53" r="1.6" ' + SH + '/>' +
          '<ellipse cx="25" cy="27" rx="5" ry="3" ' + HI + ' transform="rotate(-30 25 27)"/>';
      case "server":
        return '<rect x="15" y="9" width="34" height="47" rx="7" fill="' + color + '" ' + S + '/>' +
          '<rect x="18" y="12" width="4" height="20" rx="2" ' + HI + '/>' +
          '<path d="M15 36 H49 M15 46 H49" ' + S + '/>' +
          '<rect x="16.3" y="37.3" width="31.4" height="7.4" fill="' + dark + '" opacity="0.35"/>' +
          '<circle class="bl-led" cx="21.5" cy="41" r="1.9" fill="#3DDC97" stroke="' + INK + '" stroke-width="1"/>' +
          '<circle class="bl-led b" cx="21.5" cy="51" r="1.9" fill="#FFD23F" stroke="' + INK + '" stroke-width="1"/>' +
          '<path d="M27 41 H42 M27 51 H38" stroke="' + INK + '" stroke-width="2" stroke-linecap="round" opacity="0.4"/>';
      case "bot":
        return '<rect x="6.5" y="25" width="7" height="14" rx="3.5" fill="' + dark + '" ' + S + '/>' +
          '<rect x="50.5" y="25" width="7" height="14" rx="3.5" fill="' + dark + '" ' + S + '/>' +
          '<rect x="25" y="47" width="14" height="8" rx="2" fill="' + dark + '" ' + S + '/>' +
          '<rect x="12" y="14" width="40" height="35" rx="12" fill="' + color + '" ' + S + '/>' +
          '<rect x="17" y="20" width="30" height="22" rx="8" fill="#FFFFFF" opacity="0.38"/>' +
          '<path d="M16 19 Q17 16.5 21 16.5" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.6"/>' +
          '<circle cx="16" cy="45" r="1.2" fill="' + INK + '" opacity="0.4"/><circle cx="48" cy="45" r="1.2" fill="' + INK + '" opacity="0.4"/>';
      case "cloud":
        return '<path d="M17 53 C7.5 53 4.5 42.5 11 37.5 C8 29 16.5 22 23.5 26 C25.5 16.5 39.5 14.5 42.5 24 C49.5 20 58.5 27 54.5 35.5 C61.5 39.5 58.5 53 48 53 Z" fill="' + color + '" ' + S + '/>' +
          '<path d="M14 36 C13 31 17 27.5 21 29 M27 25 C29 20.5 35 19.5 38 23" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" opacity="0.5"/>' +
          '<path d="M12 49 C20 51.5 44 51.5 54 48" fill="none" stroke="' + INK + '" stroke-width="2" stroke-linecap="round" opacity="0.14"/>';
      case "chip":
        return '<path d="M22 15 V8.5 M32 15 V8.5 M42 15 V8.5 M22 49 V55.5 M32 49 V55.5 M42 49 V55.5 M15 22 H8.5 M15 32 H8.5 M15 42 H8.5 M49 22 H55.5 M49 32 H55.5 M49 42 H55.5" ' + limb + '/>' +
          '<rect x="15" y="15" width="34" height="34" rx="7" fill="' + color + '" ' + S + '/>' +
          '<rect x="19.5" y="19.5" width="25" height="25" rx="4" fill="none" stroke="' + INK + '" stroke-width="1.6" opacity="0.28"/>' +
          '<circle cx="20.5" cy="44" r="1.6" fill="' + INK + '" opacity="0.45"/>' +
          '<path d="M18.5 22 Q18.5 18.5 22 18.5 H30" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.55"/>';
    }
    return "";
  }

  function eye(x, y, ink, glow) {
    return '<circle cx="' + x + '" cy="' + y + '" r="3.5" fill="' + ink + '"/>' +
      (glow ? "" : '<circle cx="' + (x - 1.1) + '" cy="' + (y - 1.2) + '" r="1.15" fill="#FFFFFF"/>');
  }

  function eyesSvg(id, cx, cy, ink, glow) {
    var l = cx - 7, r = cx + 7;
    switch (id) {
      case "happy":
        return '<path d="M' + (l - 3.6) + " " + (cy + 1.6) + " Q" + l + " " + (cy - 4.2) + " " + (l + 3.6) + " " + (cy + 1.6) +
          " M" + (r - 3.6) + " " + (cy + 1.6) + " Q" + r + " " + (cy - 4.2) + " " + (r + 3.6) + " " + (cy + 1.6) + '" fill="none" stroke="' + ink + '" stroke-width="2.7" stroke-linecap="round"/>';
      case "visor":
        return '<rect x="' + (cx - 14) + '" y="' + (cy - 5) + '" width="28" height="10" rx="5" fill="' + INK + '" stroke="#FFFFFF" stroke-opacity="0.25"/>' +
          '<g class="bl-scan"><rect x="' + (cx - 10) + '" y="' + (cy - 1.7) + '" width="7.5" height="3.4" rx="1.7" fill="#22C3E6"/>' +
          '<rect x="' + (cx + 2.5) + '" y="' + (cy - 1.7) + '" width="7.5" height="3.4" rx="1.7" fill="#22C3E6"/></g>' +
          '<path d="M' + (cx - 11) + " " + (cy - 3) + " H" + (cx - 5) + '" stroke="#FFFFFF" stroke-width="1.2" stroke-linecap="round" opacity="0.35"/>';
      case "glasses":
        return '<circle cx="' + l + '" cy="' + cy + '" r="5.4" fill="#FFFFFF" fill-opacity="0.92" stroke="' + INK + '" stroke-width="2.2"/>' +
          '<circle cx="' + r + '" cy="' + cy + '" r="5.4" fill="#FFFFFF" fill-opacity="0.92" stroke="' + INK + '" stroke-width="2.2"/>' +
          '<path d="M' + (l + 5.4) + " " + cy + " H" + (r - 5.4) + '" stroke="' + INK + '" stroke-width="2.2"/>' +
          '<g class="bl-eyes"><circle cx="' + (l + 0.6) + '" cy="' + cy + '" r="2.1" fill="' + INK + '"/><circle cx="' + (r + 0.6) + '" cy="' + cy + '" r="2.1" fill="' + INK + '"/></g>' +
          '<path d="M' + (l - 3) + " " + (cy - 2.4) + " L" + (l - 1) + " " + (cy - 3.6) + '" stroke="#FFFFFF" stroke-width="1.3" stroke-linecap="round"/>';
      case "wink":
        return eye(l, cy, ink, glow) +
          '<path d="M' + (r - 3.6) + " " + (cy + 0.5) + " Q" + r + " " + (cy - 2.5) + " " + (r + 3.6) + " " + (cy + 0.5) + '" fill="none" stroke="' + ink + '" stroke-width="2.6" stroke-linecap="round"/>';
      default:
        return '<g class="bl-eyes">' + eye(l, cy, ink, glow) + eye(r, cy, ink, glow) + "</g>";
    }
  }

  function mouthSvg(id, cx, cy, ink) {
    var y = cy + 7;
    if (id === "happy") {
      return '<path d="M' + (cx - 4.6) + " " + (y - 0.6) + " Q" + cx + " " + (y + 6) + " " + (cx + 4.6) + " " + (y - 0.6) + ' Z" fill="' + ink + '" stroke="' + ink + '" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<path d="M' + (cx - 2) + " " + (y + 2.6) + " Q" + cx + " " + (y + 1.4) + " " + (cx + 2) + " " + (y + 2.6) + '" fill="none" stroke="#FF6FA0" stroke-width="1.6" stroke-linecap="round"/>';
    }
    return '<path d="M' + (cx - 4) + " " + y + " Q" + cx + " " + (y + 4) + " " + (cx + 4) + " " + y + '" fill="none" stroke="' + ink + '" stroke-width="2.4" stroke-linecap="round"/>';
  }

  function cheeks(cx, cy) {
    return '<ellipse cx="' + (cx - 11.5) + '" cy="' + (cy + 5.5) + '" rx="3" ry="1.8" fill="#FF6FA0" opacity="0.55"/>' +
      '<ellipse cx="' + (cx + 11.5) + '" cy="' + (cy + 5.5) + '" rx="3" ry="1.8" fill="#FF6FA0" opacity="0.55"/>';
  }

  function hatSvg(id, top, half) {
    var cx = 32;
    switch (id) {
      case "headset":
        return '<path d="M' + (cx - half - 1) + " " + (top + 12) + " Q" + (cx - half - 1) + " " + (top - 9) + " " + cx + " " + (top - 9) +
          " Q" + (cx + half + 1) + " " + (top - 9) + " " + (cx + half + 1) + " " + (top + 12) + '" fill="none" stroke="#8C91C7" stroke-width="3.2" stroke-linecap="round"/>' +
          '<rect x="' + (cx - half - 5) + '" y="' + (top + 6) + '" width="8" height="12" rx="3.5" fill="#FF4F8B" stroke="' + INK + '" stroke-width="2.4"/>' +
          '<rect x="' + (cx + half - 3) + '" y="' + (top + 6) + '" width="8" height="12" rx="3.5" fill="#FF4F8B" stroke="' + INK + '" stroke-width="2.4"/>' +
          '<path d="M' + (cx - half - 1) + " " + (top + 17) + " Q" + (cx - half + 2) + " " + (top + 27) + " " + (cx - half + 10) + " " + (top + 27) + '" fill="none" stroke="' + INK + '" stroke-width="2.2" stroke-linecap="round"/>' +
          '<circle cx="' + (cx - half + 11) + '" cy="' + (top + 27) + '" r="2.2" fill="' + INK + '"/>';
      case "cap":
        return '<path d="M' + (cx - 13) + " " + (top + 1) + " Q" + (cx - 13) + " " + (top - 12) + " " + cx + " " + (top - 12) + " Q" + (cx + 13) + " " + (top - 12) + " " + (cx + 13) + " " + (top + 1) + ' Z" fill="#22C3E6" ' + S + "/>" +
          '<path d="M' + (cx - 7) + " " + (top - 6) + " Q" + (cx - 5) + " " + (top - 9.5) + " " + (cx - 1) + " " + (top - 10) + '" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" opacity="0.6"/>' +
          '<circle cx="' + cx + '" cy="' + (top - 12) + '" r="1.8" fill="' + INK + '"/>' +
          '<path d="M' + (cx + 5) + " " + (top + 1) + " Q" + (cx + 16) + " " + (top - 1) + " " + (cx + 25) + " " + (top + 2) + '" fill="none" stroke="' + INK + '" stroke-width="4.2" stroke-linecap="round"/>';
      case "crown":
        return '<path d="M' + (cx - 12) + " " + (top + 1) + " L" + (cx - 13) + " " + (top - 11) + " L" + (cx - 6) + " " + (top - 5) + " L" + cx + " " + (top - 14) +
          " L" + (cx + 6) + " " + (top - 5) + " L" + (cx + 13) + " " + (top - 11) + " L" + (cx + 12) + " " + (top + 1) + ' Z" fill="#FFD23F" ' + S + "/>" +
          '<circle cx="' + cx + '" cy="' + (top - 3) + '" r="2" fill="#FF4F8B"/><circle cx="' + (cx - 7.5) + '" cy="' + (top - 2) + '" r="1.4" fill="#22C3E6"/><circle cx="' + (cx + 7.5) + '" cy="' + (top - 2) + '" r="1.4" fill="#22C3E6"/>' +
          '<path class="bl-spark" d="M' + (cx + 15) + " " + (top - 16) + " v5 m-2.5 -2.5 h5" + '" stroke="#FFD23F" stroke-width="1.6" stroke-linecap="round"/>';
      case "antenna":
        return '<path d="M' + cx + " " + top + " V" + (top - 10) + '" stroke="#8C91C7" stroke-width="2.6" stroke-linecap="round"/>' +
          '<circle class="bl-glow" cx="' + cx + '" cy="' + (top - 12.5) + '" r="6.5" fill="#FF4F8B" opacity="0.25"/>' +
          '<circle cx="' + cx + '" cy="' + (top - 12.5) + '" r="4" fill="#FF4F8B" stroke="' + INK + '" stroke-width="2.4"/>' +
          '<circle cx="' + (cx - 1.3) + '" cy="' + (top - 13.8) + '" r="1.1" fill="#FFFFFF"/>';
      case "beanie":
        return '<path d="M' + (cx - 13) + " " + (top + 2) + " Q" + (cx - 13) + " " + (top - 13) + " " + cx + " " + (top - 13) + " Q" + (cx + 13) + " " + (top - 13) + " " + (cx + 13) + " " + (top + 2) + ' Z" fill="#9B7BFF" ' + S + "/>" +
          '<path d="M' + (cx - 5) + " " + (top - 11) + " V" + (top - 3) + " M" + cx + " " + (top - 12.5) + " V" + (top - 3) + " M" + (cx + 5) + " " + (top - 11) + " V" + (top - 3) + '" stroke="' + INK + '" stroke-width="1.4" opacity="0.3"/>' +
          '<rect x="' + (cx - 14.5) + '" y="' + (top - 2) + '" width="29" height="6" rx="3" fill="#FFFFFF" ' + S + "/>" +
          '<circle cx="' + cx + '" cy="' + (top - 15) + '" r="3.8" fill="#FFFFFF" ' + S + "/>";
    }
    return "";
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function svg(av) {
    var a = normalize(av);
    var b = BODY[a.body];
    var fx = b.face[0], fy = b.face[1];
    var glow = !!b.screen;                       // en el monitor la cara "brilla" en la pantalla
    var eyeInk = (a.eyes === "glasses" || a.eyes === "visor") ? INK : b.faceInk;
    var face = '<g class="bl-face">' + eyesSvg(a.eyes, fx, fy, eyeInk, glow) +
      (a.eyes === "visor" ? "" : mouthSvg(a.eyes, fx, fy, b.faceInk)) +
      (glow || a.eyes === "visor" ? "" : cheeks(fx, fy)) + "</g>";
    return '<svg viewBox="0 -6 64 67" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<ellipse class="bl-shadow" cx="32" cy="59" rx="17" ry="2.4" fill="#05061A" opacity="0.35"/>' +
      '<g class="bl-body">' + bodySvg(a.body, a.color) + face + hatSvg(a.hat, b.top, b.half) + "</g></svg>";
  }

  // Desfase estable por nombre: cada personaje parpadea a su propio ritmo
  function phase(name) {
    var h = 0;
    for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 997;
    return -(h % 50) / 10;
  }

  // <span class="bit [size]"> svg + etiqueta de rol </span>
  function html(av, size, withBadge) {
    var a = normalize(av);
    return '<span class="bit' + (size ? " " + size : "") + '" data-body="' + a.body + '" style="--d:' + phase(a.name + a.body) + 's" title="' + esc(a.name) + '">' + svg(a) +
      (withBadge === false ? "" : '<i class="bit-badge">' + esc(a.badge) + "</i>") + "</span>";
  }

  root.QAAvatars = { OPTIONS: OPTIONS, normalize: normalize, random: random, svg: svg, html: html };
})(window);
