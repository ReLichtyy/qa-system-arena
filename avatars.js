// AvatarBuilder SVG ligero — { name, color, head, accessory, badge } (~120 bytes en JSON)
// Renderizado 100% vectorial en cliente sin imágenes externas.

(function (root) {
  "use strict";

  var COLORS = [
    { id: "#1D4ED8", name: "Cobalto" },
    { id: "#0F766E", name: "Esmeralda" },
    { id: "#6D28D9", name: "Violeta" },
    { id: "#B45309", name: "Ámbar" },
    { id: "#DC2626", name: "Carmesí" },
    { id: "#0369A1", name: "Cian" }
  ];

  var HEADS = [
    { id: "classic", label: "Clásico" },
    { id: "helmet", label: "Casco Ops" },
    { id: "visor", label: "Visor IA" },
    { id: "cap", label: "Gorra QA" },
    { id: "crown", label: "Líder" }
  ];

  var ACCESSORIES = [
    { id: "none", label: "Limpio" },
    { id: "glasses", label: "Lentes" },
    { id: "headset", label: "Headset" },
    { id: "antenna", label: "Antena" }
  ];

  var BADGES = ["QA", "DEV", "OPS", "AI", "SEC"];

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function renderAvatarSvg(avatar, size) {
    var a = avatar || {};
    var color = a.color || "#1D4ED8";
    var head = a.head || "classic";
    var acc = a.accessory || "none";
    var badge = a.badge || "QA";
    var s = size || 56;

    // Fondo suave derivado del color + torso + cara geométrica limpia
    var headExtra = "";
    if (head === "helmet") {
      headExtra =
        '<path d="M18 35 C18 16, 46 16, 46 35 Z" fill="' + esc(color) + '"/>' +
        '<rect x="15" y="32" width="34" height="4" rx="2" fill="#0F172A"/>';
    } else if (head === "visor") {
      headExtra =
        '<path d="M19 32 C19 18, 45 18, 45 32 Z" fill="#1E293B"/>' +
        '<rect x="21" y="29" width="22" height="8" rx="4" fill="#38BDF8" stroke="#0F172A" stroke-width="1.5"/>';
    } else if (head === "cap") {
      headExtra =
        '<path d="M19 30 C19 18, 45 18, 45 30 Z" fill="' + esc(color) + '"/>' +
        '<path d="M17 29 H49 C49 32 45 33 41 33 H17 Z" fill="#0F172A"/>';
    } else if (head === "crown") {
      headExtra =
        '<path d="M21 24 L24 14 L32 20 L40 14 L43 24 Z" fill="#FACC15" stroke="#854D0E" stroke-width="1.5" stroke-linejoin="round"/>';
    } else {
      headExtra =
        '<path d="M20 30 C20 19, 44 19, 44 30 C41 25, 23 25, 20 30 Z" fill="#1E293B"/>';
    }

    var accExtra = "";
    if (acc === "glasses" && head !== "visor") {
      accExtra =
        '<rect x="21" y="32" width="9" height="6" rx="2" fill="none" stroke="#0F172A" stroke-width="1.8"/>' +
        '<rect x="34" y="32" width="9" height="6" rx="2" fill="none" stroke="#0F172A" stroke-width="1.8"/>' +
        '<line x1="30" y1="35" x2="34" y2="35" stroke="#0F172A" stroke-width="1.8"/>';
    } else if (acc === "headset") {
      accExtra =
        '<path d="M16 35 C16 17, 48 17, 48 35" fill="none" stroke="#0F172A" stroke-width="2.5"/>' +
        '<rect x="13" y="31" width="5" height="9" rx="2.5" fill="' + esc(color) + '"/>' +
        '<rect x="46" y="31" width="5" height="9" rx="2.5" fill="' + esc(color) + '"/>';
    } else if (acc === "antenna") {
      accExtra =
        '<line x1="32" y1="18" x2="32" y2="8" stroke="#0F172A" stroke-width="2"/>' +
        '<circle cx="32" cy="7" r="3" fill="' + esc(color) + '" stroke="#0F172A" stroke-width="1.2"/>';
    }

    var eyes = head === "visor"
      ? ""
      : '<circle cx="26" cy="35" r="1.9" fill="#0F172A"/><circle cx="38" cy="35" r="1.9" fill="#0F172A"/>' +
        '<path d="M28 41 Q32 44 36 41" fill="none" stroke="#0F172A" stroke-width="1.8" stroke-linecap="round"/>';

    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<rect x="1" y="1" width="62" height="62" rx="16" fill="#F8FAFC" stroke="' + esc(color) + '" stroke-width="2"/>' +
      '<path d="M14 62 C15 50, 22 46, 32 46 C42 46, 49 50, 50 62 Z" fill="' + esc(color) + '"/>' +
      '<circle cx="32" cy="34" r="13" fill="#FDE6D2" stroke="#0F172A" stroke-width="1.5"/>' +
      headExtra +
      eyes +
      accExtra +
      '<rect x="37" y="47" width="24" height="14" rx="5" fill="#0F172A"/>' +
      '<text x="49" y="57" text-anchor="middle" fill="#FFFFFF" font-family="JetBrains Mono, Consolas, monospace" font-size="8.5" font-weight="700">' + esc(badge) + '</text>' +
    '</svg>';
  }

  root.QAAvatars = {
    COLORS: COLORS,
    HEADS: HEADS,
    ACCESSORIES: ACCESSORIES,
    BADGES: BADGES,
    render: renderAvatarSvg
  };
})(window);
