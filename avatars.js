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
    monitor: { face: [32, 29], top: 12, half: 22, faceInk: "#FFFFFF" },
    bug: { face: [32, 37], top: 21, half: 15, faceInk: INK },
    server: { face: [32, 22], top: 9, half: 16, faceInk: INK },
    bot: { face: [32, 31], top: 14, half: 20, faceInk: INK },
    cloud: { face: [32, 38], top: 18, half: 14, faceInk: INK },
    chip: { face: [32, 32], top: 15, half: 17, faceInk: INK }
  };

  var S = 'stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"';

  function bodySvg(id, color) {
    switch (id) {
      case "monitor":
        return '<rect x="26" y="45" width="12" height="7" fill="' + color + '" ' + S + '/>' +
          '<rect x="18" y="50.5" width="28" height="6" rx="3" fill="' + color + '" ' + S + '/>' +
          '<rect x="9" y="12" width="46" height="35" rx="8" fill="' + color + '" ' + S + '/>' +
          '<rect x="14.5" y="17" width="35" height="24.5" rx="4.5" fill="' + INK + '"/>';
      case "bug":
        return '<path d="M18 30 L9 25 M17 38 L7 38 M18 46 L9 52 M46 30 L55 25 M47 38 L57 38 M46 46 L55 52" fill="none" ' + S + '/>' +
          '<path d="M27 22 Q23 13 17 12 M37 22 Q41 13 47 12" fill="none" ' + S + '/>' +
          '<ellipse cx="32" cy="38" rx="16" ry="17.5" fill="' + color + '" ' + S + '/>';
      case "server":
        return '<rect x="15" y="9" width="34" height="47" rx="7" fill="' + color + '" ' + S + '/>' +
          '<path d="M15 36 H49 M15 46 H49" ' + S + '/>' +
          '<circle cx="21.5" cy="41" r="1.8" fill="' + INK + '"/><circle cx="21.5" cy="51" r="1.8" fill="' + INK + '"/>' +
          '<path d="M27 41 H42 M27 51 H42" stroke="' + INK + '" stroke-width="2" stroke-linecap="round" opacity="0.4"/>';
      case "bot":
        return '<rect x="7" y="26" width="6" height="12" rx="3" fill="' + color + '" ' + S + '/>' +
          '<rect x="51" y="26" width="6" height="12" rx="3" fill="' + color + '" ' + S + '/>' +
          '<rect x="26" y="47" width="12" height="7" fill="' + color + '" ' + S + '/>' +
          '<rect x="12" y="14" width="40" height="35" rx="11" fill="' + color + '" ' + S + '/>' +
          '<rect x="17" y="20" width="30" height="22" rx="7" fill="#FFFFFF" opacity="0.35"/>';
      case "cloud":
        return '<path d="M17 52 C8 52 5 42 11 37 C8 29 16 22 23 26 C25 17 39 15 42 24 C49 20 58 27 54 35 C61 39 58 52 48 52 Z" fill="' + color + '" ' + S + '/>';
      case "chip":
        return '<path d="M22 15 V9 M32 15 V9 M42 15 V9 M22 49 V55 M32 49 V55 M42 49 V55 M15 22 H9 M15 32 H9 M15 42 H9 M49 22 H55 M49 32 H55 M49 42 H55" ' + S + '/>' +
          '<rect x="15" y="15" width="34" height="34" rx="7" fill="' + color + '" ' + S + '/>' +
          '<rect x="20" y="20" width="24" height="24" rx="4" fill="none" stroke="' + INK + '" stroke-width="1.6" opacity="0.3"/>';
    }
    return "";
  }

  function eyesSvg(id, cx, cy, ink) {
    var l = cx - 7, r = cx + 7;
    switch (id) {
      case "happy":
        return '<path d="M' + (l - 3.5) + " " + (cy + 1.5) + " Q" + l + " " + (cy - 4) + " " + (l + 3.5) + " " + (cy + 1.5) +
          " M" + (r - 3.5) + " " + (cy + 1.5) + " Q" + r + " " + (cy - 4) + " " + (r + 3.5) + " " + (cy + 1.5) + '" fill="none" stroke="' + ink + '" stroke-width="2.6" stroke-linecap="round"/>';
      case "visor":
        return '<rect x="' + (cx - 13) + '" y="' + (cy - 4.5) + '" width="26" height="9" rx="4.5" fill="' + INK + '" stroke="#FFFFFF" stroke-opacity="0.25"/>' +
          '<rect x="' + (cx - 9) + '" y="' + (cy - 1.6) + '" width="7" height="3.2" rx="1.6" fill="#22C3E6"/>' +
          '<rect x="' + (cx + 2) + '" y="' + (cy - 1.6) + '" width="7" height="3.2" rx="1.6" fill="#22C3E6"/>';
      case "glasses":
        return '<circle cx="' + l + '" cy="' + cy + '" r="5.2" fill="#FFFFFF" fill-opacity="0.9" stroke="' + INK + '" stroke-width="2.2"/>' +
          '<circle cx="' + r + '" cy="' + cy + '" r="5.2" fill="#FFFFFF" fill-opacity="0.9" stroke="' + INK + '" stroke-width="2.2"/>' +
          '<path d="M' + (l + 5.2) + " " + cy + " H" + (r - 5.2) + '" stroke="' + INK + '" stroke-width="2.2"/>' +
          '<circle cx="' + l + '" cy="' + cy + '" r="2" fill="' + INK + '"/><circle cx="' + r + '" cy="' + cy + '" r="2" fill="' + INK + '"/>';
      case "wink":
        return '<circle cx="' + l + '" cy="' + cy + '" r="3.1" fill="' + ink + '"/>' +
          '<path d="M' + (r - 3.5) + " " + cy + " H" + (r + 3.5) + '" stroke="' + ink + '" stroke-width="2.6" stroke-linecap="round"/>';
      default:
        return '<circle cx="' + l + '" cy="' + cy + '" r="3.1" fill="' + ink + '"/><circle cx="' + r + '" cy="' + cy + '" r="3.1" fill="' + ink + '"/>';
    }
  }

  function mouthSvg(cx, cy, ink) {
    var y = cy + 7;
    return '<path d="M' + (cx - 4) + " " + y + " Q" + cx + " " + (y + 4) + " " + (cx + 4) + " " + y + '" fill="none" stroke="' + ink + '" stroke-width="2.4" stroke-linecap="round"/>';
  }

  function hatSvg(id, top, half) {
    var cx = 32;
    switch (id) {
      case "headset":
        return '<path d="M' + (cx - half - 1) + " " + (top + 12) + " Q" + (cx - half - 1) + " " + (top - 9) + " " + cx + " " + (top - 9) +
          " Q" + (cx + half + 1) + " " + (top - 9) + " " + (cx + half + 1) + " " + (top + 12) + '" fill="none" stroke="' + INK + '" stroke-width="3.2" stroke-linecap="round"/>' +
          '<rect x="' + (cx - half - 5) + '" y="' + (top + 6) + '" width="8" height="12" rx="3.5" fill="#FF4F8B" stroke="' + INK + '" stroke-width="2.4"/>' +
          '<rect x="' + (cx + half - 3) + '" y="' + (top + 6) + '" width="8" height="12" rx="3.5" fill="#FF4F8B" stroke="' + INK + '" stroke-width="2.4"/>';
      case "cap":
        return '<path d="M' + (cx - 13) + " " + (top + 1) + " Q" + (cx - 13) + " " + (top - 12) + " " + cx + " " + (top - 12) + " Q" + (cx + 13) + " " + (top - 12) + " " + (cx + 13) + " " + (top + 1) + ' Z" fill="#22C3E6" ' + S + "/>" +
          '<path d="M' + (cx + 6) + " " + (top + 1) + " H" + (cx + 24) + '" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>';
      case "crown":
        return '<path d="M' + (cx - 12) + " " + (top + 1) + " L" + (cx - 13) + " " + (top - 11) + " L" + (cx - 6) + " " + (top - 5) + " L" + cx + " " + (top - 14) +
          " L" + (cx + 6) + " " + (top - 5) + " L" + (cx + 13) + " " + (top - 11) + " L" + (cx + 12) + " " + (top + 1) + ' Z" fill="#FFD23F" ' + S + "/>";
      case "antenna":
        return '<path d="M' + cx + " " + top + " V" + (top - 10) + '" stroke="' + INK + '" stroke-width="2.6" stroke-linecap="round"/>' +
          '<circle cx="' + cx + '" cy="' + (top - 12) + '" r="4" fill="#FF4F8B" stroke="' + INK + '" stroke-width="2.4"/>';
      case "beanie":
        return '<path d="M' + (cx - 13) + " " + (top + 2) + " Q" + (cx - 13) + " " + (top - 13) + " " + cx + " " + (top - 13) + " Q" + (cx + 13) + " " + (top - 13) + " " + (cx + 13) + " " + (top + 2) + ' Z" fill="#9B7BFF" ' + S + "/>" +
          '<rect x="' + (cx - 14.5) + '" y="' + (top - 2) + '" width="29" height="6" rx="3" fill="#FFFFFF" ' + S + "/>" +
          '<circle cx="' + cx + '" cy="' + (top - 15) + '" r="3.6" fill="#FFFFFF" ' + S + "/>";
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
    var mouthInk = b.faceInk;
    var eyeInk = (a.eyes === "glasses" || a.eyes === "visor") ? INK : b.faceInk;
    var face = eyesSvg(a.eyes, fx, fy, eyeInk) + (a.eyes === "visor" ? "" : mouthSvg(fx, fy, mouthInk));
    return '<svg viewBox="0 -6 64 66" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      bodySvg(a.body, a.color) + face + hatSvg(a.hat, b.top, b.half) + "</svg>";
  }

  // <span class="bit [size]"> svg + etiqueta de rol </span>
  function html(av, size, withBadge) {
    var a = normalize(av);
    return '<span class="bit' + (size ? " " + size : "") + '" title="' + esc(a.name) + '">' + svg(a) +
      (withBadge === false ? "" : '<i class="bit-badge">' + esc(a.badge) + "</i>") + "</span>";
  }

  root.QAAvatars = { OPTIONS: OPTIONS, normalize: normalize, random: random, svg: svg, html: html };
})(window);
