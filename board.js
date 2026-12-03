// QA System Arena — proyector y controles del presentador (ISW-622 UTN)
(function () {
  "use strict";
  var C = window.ArenaClient;
  var Av = window.QAAvatars;
  var esc = C.esc;
  function $(id) { return document.getElementById(id); }

  var state = null;
  var sock = null;
  var isHost = false;
  var hostId = C.storedId("qa_arena_host_id_v1", "h_");
  var renderedKey = "";
  var timerId = null;
  var selectedId = null;
  // Qué se proyecta durante la revelación: "ranking" (solo leaderboard) o "answers" (respuestas + top)
  var between = (function () { try { return localStorage.getItem("qa_board_between") || "ranking"; } catch (e) { return "ranking"; } })();

  var playUrl = location.origin + location.pathname.replace(/board(\.html)?$/i, "");
  var params = [];
  if (C.qs.get("ws")) params.push("ws=" + encodeURIComponent(C.qs.get("ws")));
  if (C.ROOM !== "main") params.push("room=" + C.ROOM);
  if (params.length) playUrl += "?" + params.join("&");
  var shownUrl = playUrl.replace(/^https?:\/\//, "");
  $("joinUrl").textContent = shownUrl;
  $("lobbyUrl").textContent = shownUrl;
  $("roomLabel").textContent = "Proyector · sala " + C.ROOM;

  function setConn(kind, text) { $("conn").className = "conn " + kind; $("connText").textContent = text; }
  function show(id) { ["bEmpty", "bLobby", "bRound", "bBoard", "bFinal"].forEach(function (s) { $(s).classList.toggle("hidden", s !== id); }); }

  function hostKey() { try { return sessionStorage.getItem("qa_arena_host_key") || ""; } catch (e) { return ""; } }
  function setHostKey(k) { try { if (k) sessionStorage.setItem("qa_arena_host_key", k); else sessionStorage.removeItem("qa_arena_host_key"); } catch (e) {} }
  function hello() {
    var k = hostKey();
    return k ? { type: "JOIN", playerId: hostId, avatar: { name: "Presentador" }, hostKey: k, hostPlays: false } : { type: "WATCH" };
  }

  function boot() {
    var m = (location.hash || "").match(/admin=([^&]+)/i);
    if (m) { setHostKey(decodeURIComponent(m[1])); try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} }
    if (!C.canTryServer()) {
      setConn("", "Sin servidor");
      $("emptyMsg").textContent = "Esta pantalla necesita la sala en vivo. Configura la URL del Worker en config.js o agrega ?ws=URL_DEL_WORKER.";
      return;
    }
    sock = new C.ArenaSocket({
      onState: function (s) { state = s; isHost = !!(s.you && s.you.isHost); render(); },
      onStatus: function (st) {
        if (st === "online") setConn("online", "En vivo");
        else if (st === "connecting") setConn("connecting", "Reconectando");
        else { setConn("", "Sin servidor"); $("emptyMsg").textContent = "No se pudo conectar con la sala. Revisa que el Worker esté desplegado."; }
      },
      onError: function (msg, type) {
        C.toast(msg);
        if (type === "HOST_AUTH_ERROR") { setHostKey(""); sock.connect({ type: "WATCH" }); }
      }
    });
    sock.connect(hello());
  }

  function render() {
    var s = state;
    if (!s) return;
    $("btnHost").classList.toggle("hidden", isHost);
    $("hostBar").classList.toggle("hidden", !isHost);
    var live = s.phase === "DECISION" || s.phase === "REVEAL";
    $("hStart").classList.toggle("hidden", s.phase !== "LOBBY");
    $("hPause").classList.toggle("hidden", !live);
    $("hPause").textContent = s.paused ? "Continuar" : "Pausar";
    $("hPause").classList.toggle("primary", !!s.paused);
    $("hReveal").classList.toggle("hidden", s.phase !== "DECISION");
    $("hNext").classList.toggle("hidden", s.phase !== "REVEAL");
    $("hNext").textContent = s.roundIndex + 1 >= s.totalRounds ? "Mostrar podio" : "Siguiente ronda";
    $("hAuto").setAttribute("aria-pressed", s.autoAdvance !== false);
    $("btnView").classList.toggle("hidden", !live);
    $("btnView").textContent = "Entre rondas: " + (between === "ranking" ? "ranking" : "respuestas");
    if (s.phase !== "FINISHED") autoPodium.shown = false;
    if (s.phase === "LOBBY") renderLobby(s);
    else if (s.phase === "FINISHED") renderFinal(s);
    else if (s.phase === "REVEAL" && between === "ranking") renderBoard(s);
    else renderRound(s);
  }

  function renderLobby(s) {
    show("bLobby");
    var people = s.connectedPlayers.filter(function (p) { return p.isPlaying; });
    $("bCrowd").innerHTML = people.map(function (p) {
      return '<div class="crowd-item"><span class="bob" style="animation-delay:' + (Math.random() * 2).toFixed(2) + 's">' + Av.html(p.avatar, "") + "</span><span>" + esc(p.avatar.name) + "</span></div>";
    }).join("");
    $("bCount").textContent = people.length;
  }

  function renderRound(s) {
    show("bRound");
    var r = s.round;
    if (!r) return;
    var key = s.roundIndex + ":" + s.roundStartedAt;
    var reveal = s.phase === "REVEAL";
    if (key !== renderedKey) {
      renderedKey = key;
      $("steps").innerHTML = Array.apply(null, { length: s.totalRounds }).map(function (_, i) {
        return '<i class="' + (i < s.roundIndex ? "done" : i === s.roundIndex ? "now" : "") + '"></i>';
      }).join("");
      $("qNum").textContent = "Ronda " + (s.roundIndex + 1) + " de " + s.totalRounds;
      $("qTag").textContent = r.tag || "";
      $("qTitle").textContent = r.title;
      $("qPrompt").textContent = r.prompt;
      $("question").classList.toggle("has-code", !!r.code);
      $("qCode").classList.toggle("hidden", !r.code);
      $("qCode").textContent = r.code || "";
      $("options").innerHTML = r.options.map(function (o, i) {
        var st = C.OPTION_STYLES[i];
        return '<div class="opt ' + st.cls + '" data-g="' + st.glyph + '"><span class="opt-top"><span class="glyph">' + st.glyph + '</span><span class="opt-title">' + esc(o.label) + "</span></span>" +
          '<span class="opt-text">' + esc(o.text) + "</span>" +
          '<span class="opt-tools">' + (o.tools || []).map(function (t) { return '<span class="tool">' + esc(t) + "</span>"; }).join("") + "</span>" +
          '<span class="opt-reveal"></span></div>';
      }).join("");
    }
    $("options").classList.toggle("reveal", reveal);
    $("bRound").classList.toggle("with-side", reveal);
    $("side").classList.toggle("hidden", !reveal);
    var cards = $("options").children;
    if (reveal) {
      for (var i = 0; i < cards.length; i++) {
        var o = r.options[i];
        var d = (s.distribution && s.distribution[i]) || { pct: 0, count: 0 };
        var rv = cards[i].querySelector(".opt-reveal"), rk = d.count + ":" + d.pct;
        if (rv.getAttribute("data-k") !== rk) { rv.setAttribute("data-k", rk); rv.innerHTML = C.revealHtml(o, s.resources, d); }
        var maxPct = Math.max.apply(null, (s.distribution || [{ pct: 0 }]).map(function (x) { return x.pct; }));
        cards[i].classList.toggle("top-pick", d.pct > 0 && d.pct === maxPct);
      }
      $("sideList").innerHTML = C.rankingRows(s.ranking, s.resources, null, 8);
    }
    $("pauseVeil").classList.toggle("hidden", !(s.paused && !reveal));
    var voted = s.ranking.filter(function (p) { return p.voted; });
    if (!reveal) {
      var allIn = voted.length === s.ranking.length && voted.length > 0;
      $("strip").innerHTML = '<div class="grow"><div class="strip-title">' + (allIn ? "Todos decidieron: revelando…" : s.paused ? "Reloj en pausa" : "Cada quien decide en su pantalla") + '</div><div class="strip-sub">No hay respuestas malas: cada camino mueve distinto Calidad, Velocidad, Recursos y Reputación.</div></div>' +
        '<div class="voters">' + voted.slice(0, 12).map(function (p) { return Av.html(p.avatar, "", false); }).join("") + "</div>" +
        '<span class="vote-big">' + voted.length + "/" + s.ranking.length + "</span>" +
        '<div class="strip-clock"><b id="stripSec">–</b><span>s</span></div>';
    } else {
      var top = s.distribution ? s.distribution.reduce(function (best, d, i) { return d.count > best.c ? { c: d.count, i: i } : best; }, { c: -1, i: 0 }) : null;
      $("strip").innerHTML = '<div class="grow"><div class="strip-title">' + (top && top.c > 0 ? "La sala prefirió: " + esc(r.options[top.i].label) : "Nadie decidió en esta ronda") +
        '</div><div class="strip-sub">' + (top && top.c > 0 ? esc(r.options[top.i].feedback || "") : "") + "</div></div>" + nextClockHtml(s);
    }
    tickTimer();
  }

  function nextClockHtml(s) {
    var last = s.roundIndex + 1 >= s.totalRounds;
    var what = last ? "Podio" : "Ronda " + (s.roundIndex + 2);
    if (!s.nextAt) return '<span class="strip-sub">' + (s.paused ? "En pausa" : "Esperando al presentador") + "</span>";
    return '<div class="next-clock' + (s.paused ? " paused" : "") + '"><span>' + (s.paused ? "En pausa · " : "") + what + ' en</span><b id="stripSec">–</b><span>s</span></div>';
  }

  // Un solo reloj para la ronda y para la vista de leaderboard
  function tickTimer() {
    clearInterval(timerId);
    function step() {
      var ci = C.clockInfo(state, sock.now());
      paint(ci, $("timer"), $("timerSec"), $("timerLbl"), $("countdown"));
      paint(ci, $("lbTimer"), $("lbSec"), $("lbLbl"), null);
      if (!ci || ci.paused || ci.left <= 0) clearInterval(timerId);
    }
    step();
    timerId = setInterval(step, 200);
  }
  function paint(ci, t, num, lbl, cd) {
    var p = ci && ci.total ? Math.min(1, ci.left / ci.total) : 0;
    var sec = ci ? Math.ceil(ci.left / 1000) : 0;
    var kind = ci ? ci.kind : "off";
    var urgent = kind === "decision" && ci.left <= 6000 && !ci.paused;
    t.className = "timer k-" + kind + (ci && ci.paused ? " paused" : "") + (urgent ? " urgent" : "");
    num.textContent = !ci || kind === "manual" ? "–" : ci.paused ? "II" : sec;
    lbl.textContent = !ci ? "" : ci.paused ? "pausa" : kind === "next" ? (ci.last ? "podio" : "sigue") : kind === "manual" ? "espera" : "seg";
    t.style.setProperty("--p", kind === "manual" ? 0 : p);
    if (cd) { cd.style.setProperty("--p", kind === "manual" ? 0 : p); cd.className = "countdown k-" + kind + (urgent ? " urgent" : ""); }
    if ($("stripSec")) $("stripSec").textContent = sec;
  }

  // ---------- Leaderboard entre rondas ----------
  function renderBoard(s) {
    show("bBoard");
    var r = s.round;
    $("lbSteps").innerHTML = Array.apply(null, { length: s.totalRounds }).map(function (_, i) {
      return '<i class="' + (i <= s.roundIndex ? "done" : "") + '"></i>';
    }).join("");
    $("lbNum").textContent = "Después de la ronda " + (s.roundIndex + 1) + " de " + s.totalRounds;
    var top = s.distribution ? s.distribution.reduce(function (best, d, i) { return d.count > best.c ? { c: d.count, i: i } : best; }, { c: -1, i: 0 }) : null;
    $("lbPref").innerHTML = r && top && top.c > 0
      ? 'La sala prefirió <span class="glyph sm ' + C.OPTION_STYLES[top.i].cls + '">' + C.OPTION_STYLES[top.i].glyph + "</span> <b>" + esc(r.options[top.i].label) + "</b> · " + s.distribution[top.i].pct + "%"
      : "Nadie decidió en esta ronda";
    var last = s.roundIndex + 1 >= s.totalRounds;
    $("lbNextTxt").innerHTML = s.paused ? "<b>En pausa</b>" : s.nextAt ? (last ? "El <b>podio final</b> llega en" : "La <b>ronda " + (s.roundIndex + 2) + "</b> empieza en") : "Esperando al presentador";
    var list = s.ranking.slice(0, 10);
    $("lbList").classList.toggle("two", list.length > 5);
    $("lbList").innerHTML = list.map(function (p, i) {
      var d = p.lastDelta || 0;
      return '<li class="lb-row' + (i < 3 ? " top t" + (i + 1) : "") + '" style="animation-delay:' + (i * 60) + 'ms">' +
        '<span class="lb-pos">' + p.rank + "</span>" + Av.html(p.avatar, "md", true) +
        '<span class="lb-nm"><b>' + esc(p.avatar.name) + "</b>" + C.miniBars(s.resources, p.resources) + "</span>" +
        C.rankMove(p.rankMove || 0) +
        '<span class="lb-sc"><b>' + p.score + "</b>" + (d ? '<small class="' + (d > 0 ? "pos" : "neg") + '">' + (d > 0 ? "+" : "") + d + "</small>" : "<small>sin cambio</small>") + "</span></li>";
    }).join("") || '<li class="strip-sub">Sin jugadores todavía.</li>';
    tickTimer();
  }

  // Al terminar: el podio aparece solo en pantalla completa unos segundos y luego vuelve a la vista normal
  var autoPodium = { shown: false, timer: 0 };
  function autoPodiumFS() {
    if (autoPodium.shown) return;
    autoPodium.shown = true;
    setTimeout(function () {
      if (!state || state.phase !== "FINISHED") return;
      openPodiumFS();
      autoPodium.timer = setTimeout(closePodiumFS, 7000);
    }, 400);
  }
  function renderFinal(s) {
    autoPodiumFS();
    show("bFinal");
    var r = s.ranking;
    if (!selectedId || !r.some(function (p) { return p.playerId === selectedId; })) selectedId = r[0] && r[0].playerId;
    var sel = r.filter(function (p) { return p.playerId === selectedId; })[0];
    C.setKeepOpen($("finalYou"), sel
      ? C.playerDetail(sel, r.length, s.resources, false, (window.QAFORGE_SCENARIOS || {}).rounds) + '<div class="detail-foot">' +
        (r[0] && sel.playerId !== r[0].playerId ? '<button type="button" class="btn" data-pid="' + esc(r[0].playerId) + '">Volver al 1.er lugar</button>' : "") +
        '<span class="detail-hint">Toca cualquier personaje para ver su resultado</span></div>'
      : "<h2>Sin jugadores</h2>", sel ? sel.playerId : "");
    paintPodium($("podium"), r, false);
    var akey = r.slice(0, 3).map(function (p) { return p.playerId; }).join("|");
    if ($("awards").getAttribute("data-key") !== akey) { $("awards").setAttribute("data-key", akey); $("awards").innerHTML = C.awardsHtml(s.awards); }
    $("finalList").innerHTML = C.rankingRows(r.slice(3, 9), s.resources, null, 0, selectedId, true);
    if (!$("podiumFS").classList.contains("hidden")) paintPodium($("podiumBig"), r, true);
  }
  function paintPodium(host, r, big) {
    var key = r.slice(0, 3).map(function (p) { return p.playerId + p.score; }).join("|");
    if (host.getAttribute("data-key") === key) {
      Array.prototype.forEach.call(host.querySelectorAll(".pod"), function (el) { el.classList.toggle("sel", !big && el.getAttribute("data-pid") === selectedId); });
      return;
    }
    host.setAttribute("data-key", key);
    host.innerHTML = C.podiumHtml(r, big ? null : selectedId, null);
    if (!big) host.insertAdjacentHTML("beforeend", '<button type="button" class="pod-expand" title="Ver podio en pantalla completa (F)" aria-label="Ver podio en pantalla completa">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>');
    if (big) $("podiumBigRest").innerHTML = r.slice(3, 8).map(function (p) {
      return '<li><span class="num">' + p.rank + "</span>" + Av.html(p.avatar, "sm", false) + "<b>" + esc(p.avatar.name) + '</b><span class="num">' + p.score + "</span></li>";
    }).join("");
  }
  function openPodiumFS() {
    if (!state || state.phase !== "FINISHED") return;
    $("podiumBig").removeAttribute("data-key");
    paintPodium($("podiumBig"), state.ranking, true);
    $("podiumFS").classList.remove("hidden");
    if (document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(function () {});
  }
  function closePodiumFS() {
    clearTimeout(autoPodium.timer);
    $("podiumFS").classList.add("hidden");
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
  }
  $("btnPodiumFS").onclick = openPodiumFS;
  $("btnPodiumClose").onclick = closePodiumFS;
  // Salir de pantalla completa (Esc del navegador) cierra el podio, solo si llegó a entrar
  var fsEntered = false;
  document.addEventListener("fullscreenchange", function () {
    if (document.fullscreenElement) fsEntered = true;
    else if (fsEntered) { fsEntered = false; $("podiumFS").classList.add("hidden"); }
  });
  $("bFinal").addEventListener("click", function (e) {
    if (e.target.closest(".pod-expand")) { openPodiumFS(); return; }
    var b = e.target.closest("[data-pid]");
    if (!b || !state) return;
    selectedId = b.getAttribute("data-pid");
    renderFinal(state);
  });

  // ---------- Controles ----------
  $("btnHost").onclick = function () { $("hostModal").classList.remove("hidden"); $("inKey").focus(); };
  $("btnHostCancel").onclick = function () { $("hostModal").classList.add("hidden"); };
  function activateHost() {
    var k = $("inKey").value.trim();
    if (!k) return;
    setHostKey(k);
    $("inKey").value = "";
    $("hostModal").classList.add("hidden");
    if (sock) sock.connect(hello());
  }
  $("btnHostOk").onclick = activateHost;
  $("inKey").addEventListener("keydown", function (e) { if (e.key === "Enter") activateHost(); });
  $("hStart").onclick = function () { sock.send({ type: "HOST_START" }); };
  $("hReveal").onclick = function () { sock.send({ type: "HOST_REVEAL" }); };
  $("hNext").onclick = function () { sock.send({ type: "HOST_NEXT" }); };
  $("hPause").onclick = function () { if (state) sock.send({ type: "HOST_PAUSE", paused: !state.paused }); };
  $("hAuto").onclick = function () { if (state) sock.send({ type: "HOST_AUTO", auto: state.autoAdvance === false }); };
  function toggleView() {
    between = between === "ranking" ? "answers" : "ranking";
    try { localStorage.setItem("qa_board_between", between); } catch (e) {}
    renderedKey = "";
    render();
  }
  $("btnView").onclick = toggleView;
  $("hReset").onclick = function () { if (window.confirm("¿Reiniciar la partida? Se borran los puntajes de esta sala.")) sock.send({ type: "HOST_RESET" }); };
  $("btnFull").onclick = function () {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(function () {});
    else document.exitFullscreen().catch(function () {});
  };
  document.addEventListener("keydown", function (e) {
    if (e.target && e.target.tagName === "INPUT") return;
    if (e.key === "Escape") { $("hostModal").classList.add("hidden"); closePodiumFS(); }
    if (!state) return;
    if ((e.key === "f" || e.key === "F") && state.phase === "FINISHED") { openPodiumFS(); return; }
    if (e.key === "v" || e.key === "V") { toggleView(); return; }
    if (!isHost) return;
    if (e.key === "p" || e.key === "P" || e.key === " ") {
      e.preventDefault();
      if (state.phase === "DECISION" || state.phase === "REVEAL") sock.send({ type: "HOST_PAUSE", paused: !state.paused });
      return;
    }
    if (e.key === "a" || e.key === "A") { sock.send({ type: "HOST_AUTO", auto: state.autoAdvance === false }); return; }
    if (e.key === "Enter" || e.key === "ArrowRight") {
      e.preventDefault();
      if (state.phase === "LOBBY") sock.send({ type: "HOST_START" });
      else if (state.phase === "DECISION") sock.send({ type: "HOST_REVEAL" });
      else if (state.phase === "REVEAL") sock.send({ type: "HOST_NEXT" });
    }
  });

  boot();
})();
