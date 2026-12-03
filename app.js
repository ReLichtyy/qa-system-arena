// QA System Arena — pantalla del jugador (ISW-622 UTN)
// Flujo: crear personaje -> lobby -> [decisión -> revelación] x N -> podio.
// Servidor: WebSocket al Durable Object ArenaRoom. Sin servidor: práctica local contra 5 bots.
(function () {
  "use strict";

  var C = window.ArenaClient;
  var Av = window.QAAvatars;
  var E = window.QAArenaEngine;
  var esc = C.esc;
  function $(id) { return document.getElementById(id); }

  var deck = null;
  var mode = null;            // "server" | "local"
  var sock = null;
  var room = null;            // LocalRoom
  var state = null;
  var joined = false;
  var editing = false;
  var myId = C.storedId("qa_arena_player_id_v3", "u_");
  var myVote = loadVote();    // { key, idx }
  var avatar = loadAvatar();
  var renderedKey = "";
  var timerId = null;
  var selectedId = null;      // jugador seleccionado en el podio final

  // ---------- Persistencia ----------
  function loadAvatar() {
    try {
      var raw = JSON.parse(localStorage.getItem("qa_arena_avatar_v3") || "null");
      if (raw) return Av.normalize(raw);
    } catch (e) {}
    return Av.random("");
  }
  function saveAvatar() { try { localStorage.setItem("qa_arena_avatar_v3", JSON.stringify(avatar)); } catch (e) {} }
  function loadVote() { try { return JSON.parse(sessionStorage.getItem("qa_arena_vote") || "null"); } catch (e) { return null; } }
  function saveVote(v) { myVote = v; try { sessionStorage.setItem("qa_arena_vote", JSON.stringify(v)); } catch (e) {} }
  function roundKey(s) { return C.ROOM + ":" + s.roundIndex + ":" + s.roundStartedAt; }

  // ---------- Constructor de personaje ----------
  function renderBuilder() {
    $("stage").innerHTML = Av.html(avatar, "lg");
    $("inName").value = avatar.name;
    pickGroup("pkBody", "body", function (o) { return Av.html(Object.assign({}, avatar, { body: o.id, hat: "none" }), "", false); });
    pickGroup("pkColor", "color", null, true);
    pickGroup("pkEyes", "eyes", function (o) { return Av.html(Object.assign({}, avatar, { eyes: o.id, hat: "none" }), "", false); });
    pickGroup("pkHat", "hat", function (o) { return Av.html(Object.assign({}, avatar, { hat: o.id }), "", false); });
    pickGroup("pkBadge", "badge", function (o) { return esc(o.label); });
  }
  function pickGroup(hostId, key, contentFn, isSwatch) {
    $(hostId).innerHTML = Av.OPTIONS[key].map(function (o) {
      var on = avatar[key] === o.id;
      return '<button type="button" class="pick' + (isSwatch ? " sw" : "") + '" data-k="' + key + '" data-v="' + esc(o.id) + '"' +
        (isSwatch ? ' style="--sw:' + o.id + '"' : "") + ' aria-pressed="' + on + '" aria-label="' + esc(o.label) + '" title="' + esc(o.label) + '">' +
        (contentFn ? contentFn(o) : "") + "</button>";
    }).join("");
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".pick");
    if (!b) return;
    avatar[b.getAttribute("data-k")] = b.getAttribute("data-v");
    avatar.name = $("inName").value.trim();
    renderBuilder();
  });
  $("btnRandom").onclick = function () { avatar = Av.random($("inName").value.trim()); renderBuilder(); };

  function submitJoin() {
    var name = $("inName").value.trim();
    if (!name) { $("inName").focus(); C.toast("Escribe tu nombre para entrar"); return; }
    avatar.name = name;
    avatar = Av.normalize(avatar);
    saveAvatar();
    if (editing) {
      editing = false;
      if (mode === "server") sock.send({ type: "UPDATE_AVATAR", avatar: avatar });
      else room.updateAvatar(avatar);
      C.toast("Personaje actualizado");
      render();
      return;
    }
    joined = true;
    try { sessionStorage.setItem("qa_arena_joined", C.ROOM); } catch (e) {}
    if (mode === "server") sock.connect({ type: "JOIN", playerId: myId, avatar: avatar });
    else startLocal();
    render();
  }
  $("btnJoin").onclick = submitJoin;
  $("inName").addEventListener("keydown", function (e) { if (e.key === "Enter") submitJoin(); });
  // Salir de la sala y volver al inicio (antes el F5 o el logo te reincorporaban sin opción)
  function leave() {
    if (!joined && !editing) return;
    joined = false; editing = false;
    renderedKey = ""; selectedId = null;
    try { sessionStorage.removeItem("qa_arena_joined"); } catch (e) {}
    toggleDrawer(false);
    clearInterval(timerId);
    if (mode === "server") sock.reconnect({ type: "WATCH" });
    else { if (room) room.destroy(); room = null; state = null; }
    render();
    $("inName").focus();
  }
  $("btnLeave").onclick = leave;
  document.querySelector(".brand").addEventListener("click", function (e) {
    if (!joined) return;
    e.preventDefault();
    leave();
  });
  $("btnEdit").onclick = function () { editing = true; showScreen("scJoin"); $("btnJoin").textContent = "Guardar cambios"; renderBuilder(); };

  // ---------- Conexión ----------
  function setConn(kind, text) {
    $("conn").className = "conn " + kind + (kind === "online" ? " hidden" : "");
    $("connText").textContent = text;
  }
  function startLocal() {
    mode = "local";
    setConn("local", "Práctica con bots");
    room = new C.LocalRoom(deck, onState);
    room.join(myId, avatar);
  }
  function boot() {
    $("roomLabel").textContent = "Sala " + C.ROOM;
    if (C.API_BASE) $("boardLink").href = "./board.html?ws=" + encodeURIComponent(C.API_BASE) + "&room=" + C.ROOM;
    else if (C.ROOM !== "main") $("boardLink").href = "./board.html?room=" + C.ROOM;
    renderBuilder();
    if (!C.canTryServer()) { goOffline(); return; }
    mode = "server";
    $("joinNote").textContent = "Conectando con la sala…";
    sock = new C.ArenaSocket({
      onState: onState,
      onStatus: function (st) {
        if (st === "online") setConn("online", "En vivo");
        else if (st === "connecting") setConn("connecting", "Reconectando");
        else goOffline();
      },
      onError: function (msg) { C.toast(msg); }
    });
    var rejoin = false;
    try { rejoin = sessionStorage.getItem("qa_arena_joined") === C.ROOM && !!avatar.name; } catch (e) {}
    if (rejoin) { joined = true; sock.connect({ type: "JOIN", playerId: myId, avatar: avatar }); }
    else sock.connect({ type: "WATCH" });
  }
  function goOffline() {
    if (mode === "local") return;
    mode = "local";
    setConn("local", "Práctica con bots");
    $("joinNote").textContent = "No hay sala en vivo: jugarás una práctica contra 5 bots.";
    if (joined) startLocal();
  }

  // ---------- Render principal ----------
  function showScreen(id) {
    ["scJoin", "scLobby", "scRound", "scFinal"].forEach(function (s) { $(s).classList.toggle("hidden", s !== id); });
  }
  function me() {
    if (!state) return null;
    return state.ranking.filter(function (p) { return p.playerId === myId; })[0] || null;
  }
  function onState(s) {
    state = s;
    render();
  }
  function render() {
    var s = state;
    $("rankCount").textContent = s ? s.ranking.length : 0;
    $("btnLeave").classList.toggle("hidden", !joined);
    renderDrawer();
    if (!joined || editing) {
      showScreen("scJoin");
      $("btnJoin").textContent = editing ? "Guardar cambios" : "Entrar a la sala";
      if (s && mode === "server" && !editing) {
        $("joinNote").textContent = s.phase === "LOBBY"
          ? s.connectedCount + (s.connectedCount === 1 ? " persona" : " personas") + " en la sala"
          : "La partida ya empezó: entras en la ronda " + (s.roundIndex + 1) + ".";
      }
      hud(false);
      return;
    }
    if (!s) return;
    var mine = me();
    hud(s.phase !== "LOBBY", mine);
    if (s.phase !== "FINISHED") autoPodium.shown = false;
    if (s.phase === "LOBBY") renderLobby(s);
    else if (s.phase === "FINISHED") renderFinal(s, mine);
    else renderRound(s, mine);
  }

  function hud(show, mine) {
    $("hud").classList.toggle("hidden", !show || !mine);
    $("scorePill").classList.toggle("hidden", !show || !mine);
    if (!show || !mine || !deck) return;
    if (!$("hud").children.length) {
      $("hud").innerHTML = deck.resources.map(function (r) {
        var meta = E.RESOURCE_META[r.id] || { short: r.id };
        return '<div class="res" id="res-' + r.id + '"><div class="res-top" data-short="' + meta.short + '"><span>' + esc(r.label) +
          '</span><b id="rv-' + r.id + '"></b></div><div class="res-track"><div class="res-fill" id="rf-' + r.id + '"></div></div></div>';
      }).join("");
    }
    var showFx = state && state.phase === "REVEAL" && mine.lastChoice != null && state.round;
    var fxs = showFx ? (state.round.options[mine.lastChoice] || {}).effects || {} : {};
    deck.resources.forEach(function (r) {
      var v = mine.resources[r.id];
      var d = Number(fxs[r.id]) || 0;
      var lost = d < 0 ? Math.min(100 - v, -d) : 0;
      $("rv-" + r.id).innerHTML = v + (d ? '<span class="res-d ' + (d > 0 ? "up" : "down") + '">' + (d > 0 ? "+" : "−") + Math.abs(d) + "</span>" : "");
      var tr = $("res-" + r.id).querySelector(".res-track");
      tr.style.setProperty("--v", v + "%");
      tr.style.setProperty("--lost", lost + "%");
      tr.classList.toggle("has-loss", lost > 0);
      $("rf-" + r.id).style.width = v + "%";
      $("rf-" + r.id).style.backgroundColor = C.barColor(v);
      $("res-" + r.id).classList.toggle("alert", v < 20);
    });
    $("scorePill").textContent = mine.score + " pts";
  }
  // ---------- Lobby ----------
  function renderLobby(s) {
    showScreen("scLobby");
    var people = s.connectedPlayers.filter(function (p) { return p.isPlaying; });
    $("crowd").innerHTML = people.map(function (p) {
      return '<div class="crowd-item' + (p.playerId === myId ? " me" : "") + '">' +
        '<span class="bob" style="animation-delay:' + (Math.random() * 2).toFixed(2) + 's">' + Av.html(p.avatar, "") + "</span>" +
        "<span>" + esc(p.avatar.name) + "</span></div>";
    }).join("");
    $("lobbyCount").textContent = people.length + (people.length === 1 ? " jugador" : " jugadores");
    $("lobbyRoom").textContent = C.ROOM;
    var local = mode === "local";
    $("btnStartLocal").classList.toggle("hidden", !local);
    $("lobbyTitle").textContent = local ? "Tu práctica está lista" : "Ya estás dentro";
    $("lobbySub").textContent = local
      ? "Vas a jugar " + deck.rounds.length + " rondas contra 5 bots, cada uno con su propia estrategia."
      : "La partida empieza cuando el presentador la inicie. Mientras, puedes cambiar tu personaje.";
  }
  $("btnStartLocal").onclick = function () { if (room) room.start(); };

  // ---------- Ronda ----------
  function highlight(code) {
    var stash = [];
    function hold(cls, m) { stash.push('<span class="' + cls + '">' + m + "</span>"); return "\u0000" + (stash.length - 1) + "\u0000"; }
    var s = esc(code);
    s = s.replace(/\/\/[^\n]*/g, function (m) { return hold("c", m); });
    s = s.replace(/&quot;[^\n]*?&quot;/g, function (m) { return hold("s", m); });
    s = s.replace(/\[[A-Za-z][A-Za-z0-9_]*\]/g, function (m) { return hold("a", m); });
    s = s.replace(/\b(await|var|const|let|new|return|if|foreach|async|true|false|null|trigger|expect)\b/g, function (m) { return hold("k", m); });
    return s.replace(/\u0000(\d+)\u0000/g, function (_, i) { return stash[+i]; });
  }

  function renderRound(s, mine) {
    showScreen("scRound");
    var r = s.round;
    if (!r) return;
    var key = roundKey(s);
    var reveal = s.phase === "REVEAL";
    var votedIdx = myVote && myVote.key === key ? myVote.idx : null;

    if (renderedKey !== key) {
      renderedKey = key;
      $("qTitle").textContent = r.title;
      $("qPrompt").textContent = r.prompt;
      var hasCode = !!r.code;
      $("question").classList.toggle("has-code", hasCode);
      $("qCode").classList.toggle("hidden", !hasCode);
      if (hasCode) $("qCode").innerHTML = highlight(r.code);
      $("options").innerHTML = r.options.map(function (o, i) {
        var st = C.OPTION_STYLES[i];
        return '<button type="button" class="opt ' + st.cls + '" data-i="' + i + '" aria-keyshortcuts="' + (i + 1) + '">' +
          '<span class="opt-top"><span class="glyph" aria-hidden="true">' + st.glyph + '</span><span class="opt-title">' + esc(o.label) + "</span></span>" +
          '<span class="opt-tools">' + (o.tools || []).map(function (t) { return '<span class="tool">' + esc(t) + "</span>"; }).join("") + "</span>" +
          '<span class="opt-reveal"></span></button>';
      }).join("");
    }

    $("scRound").classList.toggle("is-reveal", reveal);
    $("question").classList.toggle("hidden", reveal);
    $("options").classList.toggle("hidden", reveal);
    $("revealView").classList.toggle("hidden", !reveal);
    if (reveal) renderReveal(s, r, mine, key);

    var opts = $("options");
    var buttons = opts.querySelectorAll(".opt");
    opts.classList.toggle("reveal", reveal);
    opts.classList.toggle("locked", !reveal && votedIdx != null);
    $("pauseVeil").classList.toggle("hidden", !s.paused);
    $("pauseMsg").textContent = mode === "local" ? "Pausaste la práctica" : "El presentador pausó el reloj";
    Array.prototype.forEach.call(buttons, function (b, i) {
      b.disabled = reveal || votedIdx != null || !!s.paused;
      var picked = reveal ? (mine && mine.lastChoice === i) : votedIdx === i;
      b.classList.toggle("picked", picked);
      var tag = b.querySelector(".you-tag");
      var tagTxt = reveal && mine && mine.lastAuto ? "Al azar" : "Tu decisión";
      if (picked && !tag) b.insertAdjacentHTML("beforeend", '<span class="you-tag">' + tagTxt + "</span>");
      else if (picked && tag.textContent !== tagTxt) tag.textContent = tagTxt;
      if (!picked && tag) tag.remove();
      if (reveal) {
        var o = r.options[i];
        var d = (s.distribution && s.distribution[i]) || { pct: 0, count: 0 };
        var rv = b.querySelector(".opt-reveal"), rk = d.count + ":" + d.pct;
        if (rv.getAttribute("data-k") !== rk) { rv.setAttribute("data-k", rk); rv.innerHTML = C.revealHtml(o, s.resources, d); }
        b.setAttribute("aria-label", o.label + ". " + d.pct + "% de la sala");
        var maxPct = Math.max.apply(null, (s.distribution || [{ pct: 0 }]).map(function (x) { return x.pct; }));
        b.classList.toggle("top-pick", d.pct > 0 && d.pct === maxPct);
      }
    });

    renderStrip(s, mine, votedIdx);
    tickTimer();
  }

  // Fin de ronda: tu decisión en grande (veredicto, explicación, downgrades) + lo que eligió la sala
  var BUG = '<svg class="ic-bug" aria-hidden="true"><use href="#ic-bug"/></svg>';
  var VERDICT = { "Óptima": "best", "Aceptable": "ok", "Riesgosa": "risk", "Alto riesgo": "danger" };
  function renderReveal(s, r, mine, key) {
    var host = $("revealView");
    var dist = s.distribution || [];
    var picked = mine && mine.lastChoice != null ? mine.lastChoice : null;
    var rk = key + "|" + picked + "|" + dist.map(function (d) { return d.count; }).join(",") + "|" + (mine ? mine.score : "");
    if (host.getAttribute("data-k") === rk) return;
    host.setAttribute("data-k", rk);

    var crises = (mine && mine.lastCrises) || [];
    var alert = crises.length
      ? '<div class="rv-alert" role="alert"><span class="rv-alert-ic">' + BUG + '</span><div class="grow"><b>Incidente: ' + esc(crises.join(" · ")) +
        "</b><small>" + (crises.length === 1 ? "Una de tus barras llegó a 0." : "Varias de tus barras llegaron a 0.") + "</small></div>" +
        '<span class="rv-pen">\u2212' + 200 * crises.length + " pts</span></div>"
      : "";

    var mineHtml;
    if (picked != null) {
      var o = r.options[picked];
      var st = C.OPTION_STYLES[picked];
      var vk = VERDICT[o.archetype] || "ok";
      var imp = deck.resources.map(function (res) {
        var v = Number((o.effects || {})[res.id]) || 0;
        var cls = v < 0 ? "dn" : v > 0 ? "up" : "eq";
        return '<div class="imp ' + cls + '"><small>' + esc(res.label) + "</small><b>" + (v < 0 ? BUG + "\u2212" + Math.abs(v) : v > 0 ? "\u25B2+" + v : "0") +
          "</b><em>" + (v < 0 ? "Downgrade" : v > 0 ? "Mejora" : "Sin cambio") + "</em></div>";
      }).join("");
      mineHtml = '<div class="rv-mine ' + st.cls + '">' +
        '<span class="rv-lbl">' + (mine.lastAuto ? '<span class="auto-tag">Se acabó el tiempo · elegido al azar</span>' : "Tu decisión") + "</span>" +
        "<h3>" + esc(o.label) + "</h3>" +
        '<span class="verdict v-' + vk + '">' + (vk === "risk" || vk === "danger" ? BUG : vk === "best" ? "\u2713" : "") + esc(o.archetype || "") + "</span>" +
        '<p class="rv-why">' + esc(o.feedback || "") + "</p>" +
        '<div class="impact">' + imp + "</div></div>";
    } else {
      mineHtml = '<div class="rv-mine none"><span class="rv-lbl">Tu decisión</span><h3>Se acabó el tiempo</h3>' +
        '<p class="rv-why">No elegiste en esta ronda, así que tus barras no cambiaron.</p></div>';
    }

    var rows = r.options.map(function (o, i) {
      var st = C.OPTION_STYLES[i];
      var d = dist[i] || { pct: 0, count: 0 };
      var best = o.archetype === "Óptima";
      var tag = best ? '<span class="tagm best">\u2713 Mejor camino</span>' : i === picked ? '<span class="tagm you">Tú</span>' : "";
      return '<div class="rrow ' + st.cls + (best ? " best" : "") + (i === picked ? " me" : "") + '" title="' + esc(o.label) + '">' +
        '<span class="glyph" aria-hidden="true">' + st.glyph + '</span><span class="rr-t">' + esc(o.archetype || "") + tag + "</span>" +
        '<span class="rr-pc">' + d.pct + '%</span><span class="rr-bar"><i style="width:' + d.pct + '%"></i></span></div>';
    }).join("");

    host.innerHTML = alert + '<div class="rv-grid">' + mineHtml +
      '<div class="rv-room"><span class="rv-lbl">Qué eligió la sala</span>' + rows + "</div></div>";
  }

  function renderStrip(s, mine, votedIdx) {
    var el = $("strip");
    el.classList.remove("hidden", "mini");
    if (s.phase === "DECISION" && s.paused && votedIdx == null) {
      el.innerHTML = '<div class="grow"><div class="strip-title">Reloj en pausa</div><div class="strip-sub">' +
        (mode === "local" ? "Continúa cuando quieras: el tiempo que queda no se pierde." : "Puedes leer el caso con calma. Las respuestas se abren cuando el presentador continúe.") + "</div></div>" +
        (mode === "local" ? '<button class="btn primary" id="btnPause" type="button">Continuar</button>' : "") +
        '<div class="strip-clock paused" aria-live="off"><b id="stripSec">–</b><span>s</span></div>';
      bindLocalControls();
      return;
    }
    if (s.phase === "DECISION") {
      // Durante la decisión no hay franja: el tiempo vive en el anillo. En práctica local solo queda el botón de pausa.
      el.classList.toggle("hidden", mode !== "local");
      el.classList.toggle("mini", mode === "local");
      el.innerHTML = mode === "local" ? '<span class="grow"></span>' + localPause(s) : "";
      bindLocalControls();
      return;
    }
    // REVEAL: cuenta automática a la siguiente ronda (o espera al presentador si la desactivó)
    var last = s.roundIndex + 1 >= s.totalRounds;
    var nextWhat = last ? "Podio" : "Ronda " + (s.roundIndex + 2);
    var clock = s.nextAt
      ? '<div class="next-clock' + (s.paused ? " paused" : "") + '" aria-live="off"><span>' + (s.paused ? "En pausa · " : "") + nextWhat + ' en</span><b id="stripSec">–</b><span>s</span></div>'
      : '<span class="strip-sub">' + (s.paused ? "En pausa" : last ? "El presentador mostrará el podio" : "El presentador abrirá la siguiente ronda") + "</span>";
    var action = clock + (mode === "local"
      ? '<button class="btn sm" id="btnPause" type="button">' + (s.paused ? "Continuar" : "Pausar") + "</button>" +
        '<button class="btn primary" id="btnNext" type="button">' + (last ? "Ver podio" : "Siguiente") + "</button>"
      : "");
    if (mine && mine.lastChoice != null) {
      var d = mine.lastDelta || 0;
      el.innerHTML = '<span class="pts ' + (d >= 0 ? "pos" : "neg") + '">' + (d >= 0 ? "+" : "\u2212") + Math.abs(d) + " pts</span>" +
        '<span class="grow strip-sub">Puesto ' + mine.rank + " " + C.rankMove(mine.rankMove || 0) + "</span>" + action;
    } else {
      el.innerHTML = '<span class="grow strip-sub">Sin cambios en esta ronda</span>' + action;
    }
    bindLocalControls();
  }
  function localPause(s) {
    return mode === "local" ? '<button class="btn sm" id="btnPause" type="button">' + (s.paused ? "Continuar" : "Pausar") + "</button>" : "";
  }
  function bindLocalControls() {
    var nb = $("btnNext");
    if (nb) nb.onclick = function () { room.next(); };
    var pb = $("btnPause");
    if (pb) pb.onclick = function () { room.setPaused(!state.paused); };
  }

  $("options").addEventListener("click", function (e) {
    var b = e.target.closest(".opt");
    if (b && !b.disabled) vote(+b.getAttribute("data-i"));
  });
  function vote(i) {
    if (!state || state.phase !== "DECISION" || state.paused) return;
    var key = roundKey(state);
    if (myVote && myVote.key === key) return;
    saveVote({ key: key, idx: i });
    if (mode === "server") sock.send({ type: "VOTE", optionIndex: i });
    else room.vote(i);
    render();
  }

  function tickTimer() {
    clearInterval(timerId);
    function step() {
      var now = mode === "server" ? sock.now() : Date.now();
      var ci = C.clockInfo(state, now);
      paintClock(ci);
      if (!ci || ci.paused || ci.left <= 0) clearInterval(timerId);
    }
    step();
    timerId = setInterval(step, 200);
  }
  // Anillo + barra superior + segundos de la franja: tiempo para decidir o cuenta a la siguiente ronda
  function paintClock(ci) {
    var t = $("timer"), cd = $("countdown"), ss = $("stripSec");
    var p = ci && ci.total ? Math.min(1, ci.left / ci.total) : 0;
    var sec = ci ? Math.ceil(ci.left / 1000) : 0;
    var kind = ci ? ci.kind : "off";
    t.className = "timer k-" + kind + (ci && ci.paused ? " paused" : "") + (kind === "decision" && ci.left <= 6000 && !ci.paused ? " urgent" : "");
    $("timerSec").textContent = !ci || kind === "manual" ? "–" : ci.paused ? "II" : sec;
    $("timerLbl").textContent = !ci ? "" : ci.paused ? "pausa" : kind === "next" ? (ci.last ? "podio" : "sigue") : kind === "manual" ? "espera" : "seg";
    t.style.setProperty("--p", kind === "manual" ? 0 : p);
    cd.style.setProperty("--p", kind === "manual" ? 0 : p);
    cd.className = "countdown k-" + kind + (t.classList.contains("urgent") ? " urgent" : "");
    if (ss) ss.textContent = sec;
  }

  // ---------- Final ----------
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
  function renderFinal(s, mine) {
    autoPodiumFS();
    showScreen("scFinal");
    var r = s.ranking;
    // Siempre arranca mostrando al 1.er lugar; abajo, el botón para ver el tuyo
    if (!selectedId || !r.some(function (p) { return p.playerId === selectedId; })) selectedId = r[0] && r[0].playerId;
    var sel = r.filter(function (p) { return p.playerId === selectedId; })[0];
    var foot = "";
    if (mine) {
      foot = sel && sel.playerId === myId
        ? (r[0].playerId !== myId ? '<button type="button" class="btn" data-pid="' + esc(r[0].playerId) + '">Ver al 1.er lugar</button>' : "") + '<span class="detail-hint">Ganaste la partida.</span>'
        : '<button type="button" class="btn primary" data-pid="' + esc(myId) + '">Ver mi resultado · #' + mine.rank + "</button>" + '<span class="detail-hint">o toca cualquier personaje</span>';
      if (sel && sel.playerId === myId && r[0].playerId !== myId) foot = foot.replace("Ganaste la partida.", "Toca a otra persona para comparar.");
    }
    C.setKeepOpen($("finalYou"), sel
      ? C.playerDetail(sel, r.length, s.resources, sel.playerId === myId, deck && deck.rounds) + '<div class="detail-foot">' + foot + "</div>"
      : "<h2>Partida terminada</h2><p class='final-diag'>Espera la próxima partida.</p>", sel ? sel.playerId : "");
    paintPodium($("podium"), r, false);
    var akey = r.slice(0, 3).map(function (p) { return p.playerId; }).join("|");
    if ($("awards").getAttribute("data-key") !== akey) { $("awards").setAttribute("data-key", akey); $("awards").innerHTML = C.awardsHtml(s.awards); }
    var rest = r.slice(3, 9);
    $("finalList").innerHTML = C.rankingRows(rest, s.resources, myId, 0, selectedId, true) +
      (r.length > 9 ? '<li class="rank-more"><button type="button" class="btn sm ghost" id="btnMore9">+' + (r.length - 9) + " más · ver ranking completo</button></li>" : "");
    var m9 = $("btnMore9"); if (m9) m9.onclick = function (e) { e.stopPropagation(); toggleDrawer(true); };
    $("btnAgain").classList.toggle("hidden", mode !== "local");
    if (!$("podiumFS").classList.contains("hidden")) paintPodium($("podiumBig"), r, true);
  }
  // El podio se construye una vez por resultado (la animación de subida no se repite al seleccionar)
  function paintPodium(host, r, big) {
    var key = r.slice(0, 3).map(function (p) { return p.playerId + p.score; }).join("|");
    if (host.getAttribute("data-key") === key) {
      Array.prototype.forEach.call(host.querySelectorAll(".pod"), function (el) { el.classList.toggle("sel", !big && el.getAttribute("data-pid") === selectedId); });
      return;
    }
    host.setAttribute("data-key", key);
    host.innerHTML = C.podiumHtml(r, big ? null : selectedId, myId);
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
    $("btnPodiumClose").focus();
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
  $("scFinal").addEventListener("click", function (e) {
    if (e.target.closest(".pod-expand")) { openPodiumFS(); return; }
    var b = e.target.closest("[data-pid]");
    if (!b || !state) return;
    selectedId = b.getAttribute("data-pid");
    renderFinal(state, me());
  });
  $("btnAgain").onclick = function () { renderedKey = ""; selectedId = null; $("podium").removeAttribute("data-key"); if (room) room.start(); };
  $("drawerList").addEventListener("click", function (e) {
    var b = e.target.closest("[data-pid]");
    if (!b || !state || state.phase !== "FINISHED") return;
    selectedId = b.getAttribute("data-pid");
    toggleDrawer(false);
    renderFinal(state, me());
  });
  $("btnFinalRanking").onclick = function () { toggleDrawer(true); };
  $("btnCopy").onclick = function () {
    var m = me();
    if (!m) return;
    var txt = "QA System Arena · " + m.avatar.name + ": puesto " + m.rank + " de " + state.ranking.length + ", " + m.score + " pts (" +
      (m.diagnosis ? m.diagnosis.grade + " " + m.diagnosis.title : "") + ")";
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { C.toast("Resultado copiado"); }, function () { window.prompt("Copia tu resultado:", txt); });
    else window.prompt("Copia tu resultado:", txt);
  };

  // ---------- Ranking popout ----------
  function renderDrawer() {
    if (!state) return;
    $("drawerList").innerHTML = state.ranking.length
      ? C.rankingRows(state.ranking, state.resources, myId, 0, null, state.phase === "FINISHED")
      : '<li class="strip-sub">Todavía no hay jugadores en la sala.</li>';
  }
  function toggleDrawer(open) {
    var on = open == null ? !document.body.classList.contains("drawer-open") : open;
    document.body.classList.toggle("drawer-open", on);
    $("btnRanking").setAttribute("aria-expanded", on);
    if (on) $("btnCloseDrawer").focus();
  }
  $("btnRanking").onclick = function () { toggleDrawer(); };
  $("btnCloseDrawer").onclick = function () { toggleDrawer(false); $("btnRanking").focus(); };
  $("drawerBg").onclick = function () { toggleDrawer(false); };

  // ---------- Teclado ----------
  document.addEventListener("keydown", function (e) {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
    if (e.key === "Escape") { toggleDrawer(false); closePodiumFS(); return; }
    if ((e.key === "f" || e.key === "F") && state && state.phase === "FINISHED") { openPodiumFS(); return; }
    if (e.key === "r" || e.key === "R") { toggleDrawer(); return; }
    if (!state || !joined) return;
    if (state.phase === "DECISION" && /^[1-4]$/.test(e.key)) vote(+e.key - 1);
    else if (state.phase === "REVEAL" && mode === "local" && e.key === "Enter") { e.preventDefault(); room.next(); }
    if (mode === "local" && room && (e.key === "p" || e.key === "P" || e.key === " ") && (state.phase === "DECISION" || state.phase === "REVEAL")) { e.preventDefault(); room.setPaused(!state.paused); }
  });

  C.loadDeck().then(function (d) { deck = d; boot(); }).catch(function (err) { C.toast(err.message); });
})();
