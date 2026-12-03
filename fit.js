// Escala proporcional para pantallas grandes (ISW-622 UTN)
// El diseño se afinó a 1366×637 (laptop). En monitores más grandes se amplía todo en la misma proporción
// con CSS zoom, y las unidades de viewport se recalculan (--vh/--vw) para que nada se agrande dos veces.
(function () {
  "use strict";
  var BASE_W = 1366, BASE_H = 637, MAX = 2.4;
  var root = document.documentElement;
  function fit() {
    var w = window.innerWidth, h = window.innerHeight;
    var z = Math.max(1, Math.min(MAX, w / BASE_W, h / BASE_H));
    z = Math.floor(z * 100) / 100;
    var vh = h / z, vw = w / z;
    root.style.zoom = z > 1 ? String(z) : "";
    root.style.setProperty("--z", z);
    root.style.setProperty("--vh", (vh / 100) + "px");
    root.style.setProperty("--vw", (vw / 100) + "px");
    // Las media queries de altura miran la ventana real; con zoom importa la altura "virtual"
    root.classList.toggle("fit-h700", z > 1 && vh <= 700);
    root.classList.toggle("fit-h760", z > 1 && vh <= 760);
  }
  fit();
  window.addEventListener("resize", fit);
})();
