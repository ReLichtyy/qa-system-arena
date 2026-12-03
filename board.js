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
  function show(id) { ["bEmpty", "bLobby", "bRound", "bFinal"].forEach(function (s) { $(s).classList.toggle("hidden", s !== id); }); }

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
    $("hStart").classList.toggle("hidden", s.phase !== "LOBBY");
    $("hReveal").classList.toggle("hidden", s.phase !== "DECISION");
    $("hNext").classList.toggle("hidden", s.phase !== "REVEAL");
    $("hNext").textContent = s.roundIndex + 1 >= s.totalRounds ? "Mostrar podio" : "Siguiente ronda";
    if (s.phase === "LOBBY") renderLobby(s);
    else if (s.phase === "FINISHED") renderFinal(s);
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
        return '<div class="opt ' + st.cls + '"><div class="opt-top"><span class="glyph">' + st.glyph + '</span><span class="opt-title">' + esc(o.label) + "</span></div>" +
          '<div class="opt-tools">' + (o.tools || []).map(function (t) { return '<span class="tool">' + esc(t) + "</span>"; }).join("") + "</div>" +
          '<p class="opt-text">' + esc(o.text) + '</p><div class="opt-reveal"></div></div>';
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
        cards[i].querySelector(".opt-reveal").innerHTML = '<span class="opt-arch">' + esc(o.archetype || "") + "</span>" +
          '<div class="chips">' + C.deltaChips(s.resources, o.effects) + "</div>" +
          '<div class="dist"><span class="dist-track"><i style="width:' + d.pct + '%"></i></span>' + d.count + " · " + d.pct + "%</div>";
        var maxPct = Math.max.apply(null, (s.distribution || [{ pct: 0 }]).map(function (x) { return x.pct; }));
        cards[i].classList.toggle("top-pick", d.pct > 0 && d.pct === maxPct);
      }
      $("sideList").innerHTML = C.rankingRows(s.ranking, s.resources, null, 8);
    }
    var voted = s.ranking.filter(function (p) { return p.voted; });
    if (!reveal) {
      var allIn = voted.length === s.ranking.length && voted.length > 0;
      $("strip").innerHTML = '<div class="grow"><div class="strip-title">' + (allIn ? "Todos decidieron: revelando…" : "Cada quien decide en su pantalla") + '</div><div class="strip-sub">No hay respuestas malas: cada camino mueve distinto Calidad, Velocidad, Recursos y Reputación.</div></div>' +
        '<div class="voters">' + voted.slice(0, 12).map(function (p) { return Av.html(p.avatar, "", false); }).join("") + "</div>" +
        '<span class="vote-big">' + voted.length + "/" + s.ranking.length + "</span>" +
        '<div class="strip-clock"><b id="stripSec">–</b><span>s</span></div>';
    } else {
      var top = s.distribution ? s.distribution.reduce(function (best, d, i) { return d.count > best.c ? { c: d.count, i: i } : best; }, { c: -1, i: 0 }) : null;
      $("strip").innerHTML = '<div class="grow"><div class="strip-title">' + (top && top.c > 0 ? "La sala prefirió: " + esc(r.options[top.i].label) : "Nadie decidió en esta ronda") +
        '</div><div class="strip-sub">' + (top && top.c > 0 ? esc(r.options[top.i].feedback || "") : "") + "</div></div>";
    }
    tickTimer();
  }

  function tickTimer() {
    clearInterval(timerId);
    var t = $("timer");
    if (!state || state.phase !== "DECISION" || !state.roundEndsAt) {
      t.classList.add("off"); t.classList.remove("urgent"); $("timerSec").textContent = "–"; t.style.setProperty("--p", 0); $("countdown").style.setProperty("--p", 0); return;
    }
    t.classList.remove("off");
    var limit = (state.round && state.round.timeLimit) || 25;
    function step() {
      var left = Math.max(0, (state.roundEndsAt - sock.now()) / 1000);
      $("timerSec").textContent = Math.ceil(left);
      t.style.setProperty("--p", Math.min(1, left / limit));
      t.classList.toggle("urgent", left <= 6);
      $("countdown").style.setProperty("--p", Math.min(1, left / limit));
      $("countdown").classList.toggle("urgent", left <= 6);
      if ($("stripSec")) $("stripSec").textContent = Math.ceil(left);
      if (left <= 0) clearInterval(timerId);
    }
    step();
    timerId = setInterval(step, 200);
  }

  function renderFinal(s) {
    show("bFinal");
    var r = s.ranking;
    if (!selectedId || !r.some(function (p) { return p.playerId === selectedId; })) selectedId = r[0] && r[0].playerId;
    var sel = r.filter(function (p) { return p.playerId === selectedId; })[0];
    $("finalYou").innerHTML = sel ? C.playerDetail(sel, r.length, s.resources, false) : "<h2>Sin jugadores</h2>";
    $("podium").innerHTML = r.slice(0, 3).map(function (p, i) {
      return '<button type="button" class="pod p' + (i + 1) + (p.playerId === selectedId ? " sel" : "") + '" data-pid="' + esc(p.playerId) + '" aria-label="Ver resultado de ' + esc(p.avatar.name) + '">' +
        '<span class="bob">' + Av.html(p.avatar, "xl") + '</span><span class="pod-name">' + esc(p.avatar.name) + "</span>" +
        '<span class="pod-block"><b>' + (i + 1) + "</b><span>" + p.score + " pts · " + esc(p.diagnosis ? p.diagnosis.grade : "") + "</span></span></button>";
    }).join("");
    $("awards").innerHTML = (s.awards || []).map(function (a) {
      return '<div class="award"><div class="award-title">' + a.icon + " " + esc(a.title) + '</div><div class="award-win">' + esc(a.winnerName) + '</div><div class="award-val">' + esc(a.value) + "</div></div>";
    }).join("");
    $("finalList").innerHTML = C.rankingRows(r.slice(3), s.resources, null, 0, selectedId, true);
  }
  $("bFinal").addEventListener("click", function (e) {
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
  $("hReset").onclick = function () { if (window.confirm("¿Reiniciar la partida? Se borran los puntajes de esta sala.")) sock.send({ type: "HOST_RESET" }); };
  $("btnFull").onclick = function () {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(function () {});
    else document.exitFullscreen().catch(function () {});
  };
  document.addEventListener("keydown", function (e) {
    if (e.target && e.target.tagName === "INPUT") return;
    if (e.key === "Escape") $("hostModal").classList.add("hidden");
    if (!isHost || !state) return;
    if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
      e.preventDefault();
      if (state.phase === "LOBBY") sock.send({ type: "HOST_START" });
      else if (state.phase === "DECISION") sock.send({ type: "HOST_REVEAL" });
      else if (state.phase === "REVEAL") sock.send({ type: "HOST_NEXT" });
    }
  });

  boot();
})();
