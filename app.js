// Cliente Frontend — QA System Arena (WebSocket Durable Object + Fallback Local con Bots)
// Módulos: AvatarBuilder + Lobby, ResourceHUD, DecisionStage (72%), RankingSidebar colapsable (28%), SystemSummary.

(function () {
  "use strict";

  var Av = window.QAAvatars;
  var En = window.QAArenaEngine;
  var qs = new URLSearchParams(location.search);
  var ROOM = (qs.get("room") || "main").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 24) || "main";

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function toast(msg) {
    var t = document.createElement("div");
    t.className = "toast";
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2300);
  }
  function barColor(v) { return v >= 55 ? "var(--emerald)" : v >= 25 ? "var(--ochre)" : "var(--crimson)"; }

  // Resaltado de sintaxis liviano sin librerías externas (marcadores sin dígitos para no colisionar con números)
  function highlightCode(raw) {
    var s = esc(raw);
    var stash = [];
    function keyFor(i) {
      var a = String.fromCharCode(65 + Math.floor(i / 26));
      var b = String.fromCharCode(65 + (i % 26));
      return "\u0001T" + a + b + "\u0001";
    }
    function hold(html) {
      var k = keyFor(stash.length);
      stash.push(html);
      return k;
    }
    s = s.replace(/(\/\/[^\n]*|#[^\n]*)/g, function (m) { return hold('<span class="tok-com">' + m + '</span>'); });
    s = s.replace(/("[^"\n]*?"|`[^`\n]*?`|'[^'\n]*?')/g, function (m) { return hold('<span class="tok-str">' + m + '</span>'); });
    s = s.replace(/(\[[A-Za-z0-9_]+(?:\([^\]\n]*\))?\])/g, function (m) { return hold('<span class="tok-attr">' + m + '</span>'); });
    s = s.replace(/\b(await|var|const|let|foreach|for|in|if|return|async|new|true|false|null|trigger|variables|expect)\b/g, '<span class="tok-kw">$1</span>');
    s = s.replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="tok-num">$1</span>');
    for (var pass = 0; pass < 3 && /\u0001T[A-Z]{2}\u0001/.test(s); pass++) {
      s = s.replace(/\u0001T([A-Z]{2})\u0001/g, function (_, code) {
        var idx = (code.charCodeAt(0) - 65) * 26 + (code.charCodeAt(1) - 65);
        return stash[idx] || "";
      });
    }
    return s;
  }

  function getOrCreatePlayerId() {
    var k = "qa_arena_player_id_v2";
    try {
      var v = localStorage.getItem(k);
      if (v && /^[a-zA-Z0-9_-]{6,64}$/.test(v)) return v;
      var arr = new Uint8Array(10);
      (window.crypto || window.msCrypto).getRandomValues(arr);
      v = "u_" + Array.prototype.map.call(arr, function (b) { return b.toString(16).padStart(2, "0"); }).join("");
      localStorage.setItem(k, v);
      return v;
    } catch {
      return "u_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
    }
  }

  function loadSavedAvatar() {
    try {
      var raw = JSON.parse(localStorage.getItem("qa_arena_avatar_v2") || "null");
      if (raw && typeof raw === "object") {
        return {
          name: raw.name || "",
          color: raw.color || Av.COLORS[0].id,
          head: raw.head || "classic",
          accessory: raw.accessory || "none",
          badge: raw.badge || "QA"
        };
      }
    } catch {}
    return { name: "", color: Av.COLORS[0].id, head: "classic", accessory: "none", badge: "QA" };
  }

  function saveAvatar(a) {
    try { localStorage.setItem("qa_arena_avatar_v2", JSON.stringify(a)); } catch {}
  }

  function resolveWsEndpoint() {
    var base = (qs.get("ws") || window.QAFORGE_WS_BASE || "").trim().replace(/\/$/, "");
    if (base) {
      var wsBase = base.replace(/^https:/i, "wss:").replace(/^http:/i, "ws:");
      return wsBase + "/ws?room=" + encodeURIComponent(ROOM);
    }
    if (location.protocol === "http:" || location.protocol === "https:") {
      // Si es GitHub Pages sin QAFORGE_WS_BASE configurado, no intenta conectar a github.io/ws
      if (/github\.io$/i.test(location.hostname)) return null;
      var proto = location.protocol === "https:" ? "wss:" : "ws:";
      return proto + "//" + location.host + "/ws?room=" + encodeURIComponent(ROOM);
    }
    return null;
  }

  // ==================== ESTADO DEL CLIENTE ====================
  var playerId = getOrCreatePlayerId();
  var myAvatar = loadSavedAvatar();
  var hostKeyMem = "";
  var hostPlaysPref = false;
  var joinedLive = false;
  var localMode = false;
  var ws = null;
  var everConnected = false;
  var wsFailCount = 0;
  var reconnectTimer = null;
  var latestState = null;
  var myPendingChoice = null;
  var prevResources = null;
  var lastRevealedRound = -1;
  var timerRaf = null;
  var clockOffsetMs = 0;

  // Extrae #host=CLAVE (Quick-Access) y limpia la URL al instante para proyectar sin exponerla
  (function checkHostHash() {
    var m = (location.hash || "").match(/host=([^&]+)/i);
    if (m) {
      hostKeyMem = decodeURIComponent(m[1]);
      try { sessionStorage.setItem("qa_arena_host_key", hostKeyMem); } catch {}
      try { history.replaceState(null, "", location.pathname + location.search); } catch {}
    } else {
      try { hostKeyMem = sessionStorage.getItem("qa_arena_host_key") || ""; } catch {}
    }
  })();

  $("roomLabel").textContent = "Sala: " + ROOM + " · ISW-622 UTN";

  // ==================== 1. AVATAR BUILDER ====================
  function renderAvatarBuilder() {
    $("inNick").value = myAvatar.name;
    $("avatarPreview").innerHTML = Av.render(myAvatar, 84);

    $("pickColors").innerHTML = Av.COLORS.map(function (c) {
      return '<button type="button" class="swatch' + (myAvatar.color === c.id ? " on" : "") + '" style="background:' + c.id + '" title="' + esc(c.name) + '" data-color="' + c.id + '"></button>';
    }).join("");

    $("pickHeads").innerHTML = Av.HEADS.map(function (h) {
      return '<button type="button" class="pick-chip' + (myAvatar.head === h.id ? " on" : "") + '" data-head="' + h.id + '">' + esc(h.label) + '</button>';
    }).join("");

    $("pickAccessories").innerHTML = Av.ACCESSORIES.map(function (a) {
      return '<button type="button" class="pick-chip' + (myAvatar.accessory === a.id ? " on" : "") + '" data-acc="' + a.id + '">' + esc(a.label) + '</button>';
    }).join("");

    $("pickBadges").innerHTML = Av.BADGES.map(function (b) {
      return '<button type="button" class="pick-chip mono' + (myAvatar.badge === b ? " on" : "") + '" data-badge="' + b + '">' + b + '</button>';
    }).join("");

    $("pickColors").querySelectorAll("[data-color]").forEach(function (el) {
      el.onclick = function () { myAvatar.color = el.getAttribute("data-color"); onAvatarEdit(); };
    });
    $("pickHeads").querySelectorAll("[data-head]").forEach(function (el) {
      el.onclick = function () { myAvatar.head = el.getAttribute("data-head"); onAvatarEdit(); };
    });
    $("pickAccessories").querySelectorAll("[data-acc]").forEach(function (el) {
      el.onclick = function () { myAvatar.accessory = el.getAttribute("data-acc"); onAvatarEdit(); };
    });
    $("pickBadges").querySelectorAll("[data-badge]").forEach(function (el) {
      el.onclick = function () { myAvatar.badge = el.getAttribute("data-badge"); onAvatarEdit(); };
    });
  }

  function onAvatarEdit() {
    myAvatar.name = ($("inNick").value || "").trim().slice(0, 22);
    saveAvatar(myAvatar);
    renderAvatarBuilder();
    if (joinedLive && ws && ws.readyState === 1) {
      sendWs({ type: "UPDATE_AVATAR", avatar: normalizedAvatar() });
    }
  }

  function normalizedAvatar() {
    return {
      name: (myAvatar.name || "").trim() || "Jugador",
      color: myAvatar.color,
      head: myAvatar.head,
      accessory: myAvatar.accessory,
      badge: myAvatar.badge
    };
  }

  // ==================== WEBSOCKET CLIENT ====================
  function setConnBadge(mode, text) {
    var b = $("connBadge");
    b.className = "conn-badge " + mode;
    $("connText").textContent = text;
  }

  function sendWs(payload) {
    if (localMode) {
      LocalSim.handleMessage(payload);
      return;
    }
    if (ws && ws.readyState === 1) {
      ws.send(JSON.stringify(payload));
    }
  }

  function connectWebSocket() {
    var endpoint = resolveWsEndpoint();
    if (!endpoint) {
      setConnBadge("local", "Sin Worker configurado · Usa 'Probar con 5 bots'");
      $("btnJoinRoom").textContent = "Entrar en modo local (5 bots)";
      return;
    }

    clearTimeout(reconnectTimer);
    setConnBadge("", "Conectando a sala…");
    try {
      ws = new WebSocket(endpoint);
    } catch {
      setConnBadge("local", "No se pudo abrir WebSocket · Usa modo bots");
      return;
    }

    ws.onopen = function () {
      everConnected = true;
      wsFailCount = 0;
      setConnBadge("live", "En vivo · Sala " + ROOM);
      if (joinedLive || hostKeyMem || myAvatar.name) {
        joinedLive = true;
        sendWs({
          type: "JOIN",
          playerId: playerId,
          avatar: normalizedAvatar(),
          hostKey: hostKeyMem || undefined,
          hostPlays: hostPlaysPref
        });
      } else {
        // Espectador en el lobby: recibe la lista de conectados en vivo mientras arma su avatar
        sendWs({ type: "WATCH" });
      }
    };

    ws.onmessage = function (ev) {
      var msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      if (msg.type === "STATE_SYNC") {
        if (msg.serverNow) clockOffsetMs = msg.serverNow - Date.now();
        applyStateSync(msg);
      } else if (msg.type === "HOST_AUTH_ERROR") {
        hostKeyMem = "";
        try { sessionStorage.removeItem("qa_arena_host_key"); } catch {}
        $("hostErr").textContent = msg.message || "Clave incorrecta.";
        $("hostErr").classList.remove("hidden");
      } else if (msg.type === "ERROR") {
        toast(msg.message || "Error en sala");
      }
    };

    ws.onclose = function () {
      if (localMode) return;
      if (!everConnected) {
        wsFailCount++;
        if (wsFailCount >= 2) {
          ws = null;
          setConnBadge("local", "Modo estático · Usa 'Probar con 5 bots'");
          $("btnJoinRoom").textContent = "Entrar en modo local (5 bots)";
          return;
        }
      }
      setConnBadge("", "Reconectando…");
      reconnectTimer = setTimeout(connectWebSocket, 1800);
    };
  }

  // ==================== SIMULADOR LOCAL CON 5 BOTS (PARA GITHUB PAGES OFFLINE) ====================
  var LocalSim = (function () {
    var deck = null;
    var state = { phase: "LOBBY", roundIndex: 0, roundStartedAt: 0, roundEndsAt: 0, players: [], votes: {} };
    var roundTimer = null;

    var botAvatars = [
      { color: "#0F766E", head: "crown", accessory: "glasses", badge: "QA" },
      { color: "#DC2626", head: "cap", accessory: "headset", badge: "DEV" },
      { color: "#B45309", head: "helmet", accessory: "none", badge: "OPS" },
      { color: "#6D28D9", head: "visor", accessory: "antenna", badge: "AI" },
      { color: "#0369A1", head: "classic", accessory: "glasses", badge: "SEC" }
    ];

    function initDeck() {
      return fetch("./data/scenarios.json", { cache: "no-store" })
        .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
        .catch(function () { return window.QAFORGE_SCENARIOS; })
        .then(function (d) { deck = d; });
    }

    function diagnose(score, res) {
      var vals = Object.keys(res).map(function (k) { return res[k]; });
      var minVal = Math.min.apply(null, vals);
      if (minVal === 0 || score < 1000) return { grade: "C", title: "Sistema en Crisis", note: "Al menos un pilar colapsó por falta de equilibrio." };
      if (score >= 1700 && minVal >= 55) return { grade: "S+", title: "Arquitectura Sólida (Production Ready)", note: "Equilibrio alto en calidad, entrega, costo y confianza." };
      if (res.velocidad >= 80 && (res.calidad < 45 || res.reputacion < 45)) return { grade: "B", title: "MVP Veloz pero Frágil", note: "Entregaste muy rápido, pero acumulaste riesgo técnico y reputacional." };
      if (res.calidad >= 85 && (res.recursos < 40 || res.velocidad < 45)) return { grade: score >= 1350 ? "A" : "B", title: "Sobreingeniería Costosa", note: "Gran blindaje técnico, pero a costa de presupuesto o plazos." };
      if (score >= 1350 && minVal >= 35) return { grade: "A", title: "Arquitectura Estable", note: "Buen balance general con margen de mejora." };
      return { grade: "B", title: "Sistema con Deuda Técnica", note: "Lanzaste a tiempo, pero queda deuda técnica." };
    }

    function makePlayer(id, avatar, isHost, strategy) {
      var res = En.createResources(deck.resources);
      var sc = En.calcSystemScore(res, 0, 0);
      return {
        playerId: id, avatar: avatar, isHost: isHost, isPlaying: true, connected: true, strategy: strategy || null,
        resources: res, crises: {}, speedBonus: 0, penalties: 0, score: sc, lastDelta: 0, prevRank: 0, rank: 0,
        lastChoice: null, lastSpeedPts: 0, lastCrises: []
      };
    }

    function startLocal() {
      localMode = true;
      if (ws) { try { ws.close(); } catch {} ws = null; }
      clearTimeout(reconnectTimer);
      setConnBadge("local", "Modo Práctica Local · 5 Bots");
      initDeck().then(function () {
        var youP = makePlayer(playerId, normalizedAvatar(), true, null);
        var bots = (deck.bots || []).map(function (b, i) {
          var av = Object.assign({ name: b.name }, botAvatars[i % botAvatars.length]);
          return makePlayer(b.id, av, false, b.strategy);
        });
        state = { phase: "LOBBY", roundIndex: 0, roundStartedAt: 0, roundEndsAt: 0, players: [youP].concat(bots), votes: {} };
        hostPlaysPref = true;
        emit();
      });
    }

    function startRound(idx) {
      clearTimeout(roundTimer);
      var r = deck.rounds[idx];
      var now = Date.now();
      state.phase = "DECISION";
      state.roundIndex = idx;
      state.roundStartedAt = now;
      state.roundEndsAt = now + (r.timeLimit || 25) * 1000;
      state.votes = {};
      state.players.forEach(function (p) { p.lastChoice = null; p.lastDelta = 0; p.lastSpeedPts = 0; p.lastCrises = []; });
      emit();

      // Bots envían sus decisiones de forma escalonada para que el sidebar se anime en vivo
      state.players.forEach(function (p) {
        if (!p.strategy) return;
        var delay = 2200 + Math.round(Math.random() * 6500);
        setTimeout(function () {
          if (state.phase !== "DECISION" || state.roundIndex !== idx) return;
          var pick = En.pickBotOption(p, r);
          state.votes[p.playerId] = { optionIndex: pick.optionIndex, elapsedMs: delay };
          checkAllVoted();
        }, delay);
      });

      roundTimer = setTimeout(function () { if (state.phase === "DECISION") resolveRound(); }, (r.timeLimit || 25) * 1000);
    }

    function checkAllVoted() {
      var active = state.players.filter(function (p) { return p.isPlaying && p.connected; });
      if (active.length && active.every(function (p) { return Boolean(state.votes[p.playerId]); })) {
        resolveRound();
      } else {
        emit();
      }
    }

    function resolveRound() {
      clearTimeout(roundTimer);
      var r = deck.rounds[state.roundIndex];
      var limitSec = r.timeLimit || 25;
      state.players.forEach(function (p) {
        if (!p.isPlaying) return;
        var v = state.votes[p.playerId];
        if (!v) return;
        var out = En.applyChoice(p, r.options[v.optionIndex], Math.max(0, limitSec - v.elapsedMs / 1000), limitSec);
        p.lastChoice = v.optionIndex;
        p.lastSpeedPts = out.speedPts;
        p.lastCrises = out.newCrises.map(function (c) { return c.title; });
      });
      var ranked = state.players.filter(function (p) { return p.isPlaying; }).sort(function (a, b) { return b.score - a.score; });
      ranked.forEach(function (p, i) { p.prevRank = p.rank || (i + 1); p.rank = i + 1; });
      state.phase = "REVEAL";
      state.roundEndsAt = 0;
      emit();
    }

    function emit() {
      var r = deck.rounds[state.roundIndex] || null;
      var dist = null;
      if (state.phase === "REVEAL" && r) {
        var counts = r.options.map(function () { return 0; });
        var tot = 0;
        Object.keys(state.votes).forEach(function (pid) { counts[state.votes[pid].optionIndex]++; tot++; });
        dist = counts.map(function (c) { return { count: c, pct: tot ? Math.round((c / tot) * 100) : 0 }; });
      }
      var ranking = state.players.filter(function (p) { return p.isPlaying; }).sort(function (a, b) { return b.score - a.score; }).map(function (p, i) {
        var rk = i + 1;
        return {
          playerId: p.playerId, avatar: p.avatar, isHost: p.isHost, connected: p.connected,
          resources: p.resources, score: p.score, lastDelta: p.lastDelta, rank: rk,
          rankMove: p.prevRank ? p.prevRank - rk : 0, voted: Boolean(state.votes[p.playerId]),
          lastChoice: state.phase === "REVEAL" ? p.lastChoice : null,
          lastSpeedPts: state.phase === "REVEAL" ? p.lastSpeedPts : 0,
          lastCrises: state.phase === "REVEAL" ? p.lastCrises : [],
          diagnosis: diagnose(p.score, p.resources)
        };
      });
      var awards = null;
      if (state.phase === "FINISHED" && ranking.length) {
        var titles = { calidad: ["🎯", "Máxima Calidad"], velocidad: ["⚡", "Entrega más Rápida"], recursos: ["💰", "Más Rentable"], reputacion: ["🛡️", "Mayor Reputación"] };
        awards = deck.resources.map(function (resDef) {
          var best = ranking.slice().sort(function (a, b) { return (b.resources[resDef.id] - a.resources[resDef.id]) || (b.score - a.score); })[0];
          return { id: resDef.id, icon: titles[resDef.id][0], title: titles[resDef.id][1], winnerName: best.avatar.name, winnerAvatar: best.avatar, value: best.resources[resDef.id] + "/100" };
        });
      }
      applyStateSync({
        type: "STATE_SYNC",
        serverNow: Date.now(),
        phase: state.phase,
        roundIndex: state.roundIndex,
        totalRounds: deck.rounds.length,
        roundStartedAt: state.roundStartedAt,
        roundEndsAt: state.roundEndsAt,
        resources: deck.resources,
        round: r && (state.phase === "DECISION" || state.phase === "REVEAL") ? {
          id: r.id, tag: r.tag, title: r.title, prompt: r.prompt, code: r.code, timeLimit: r.timeLimit,
          options: r.options.map(function (o) { return state.phase === "REVEAL" ? o : { label: o.label, tools: o.tools, text: o.text }; })
        } : null,
        distribution: dist,
        connectedCount: state.players.length,
        connectedPlayers: state.players.map(function (p) { return { playerId: p.playerId, avatar: p.avatar, isHost: p.isHost, isPlaying: p.isPlaying, voted: Boolean(state.votes[p.playerId]) }; }),
        ranking: ranking,
        awards: awards,
        you: { playerId: playerId, isHost: true, myChoice: state.votes[playerId] ? state.votes[playerId].optionIndex : null }
      });
    }

    function handleMessage(msg) {
      if (!deck) return;
      var youP = state.players.find(function (p) { return p.playerId === playerId; });
      if (msg.type === "UPDATE_AVATAR" && youP) { youP.avatar = msg.avatar; emit(); }
      else if (msg.type === "HOST_TOGGLE_PLAY" && youP) { youP.isPlaying = Boolean(msg.isPlaying); emit(); }
      else if (msg.type === "HOST_START") { startRound(0); }
      else if (msg.type === "HOST_REVEAL" && state.phase === "DECISION") { resolveRound(); }
      else if (msg.type === "HOST_NEXT" && state.phase === "REVEAL") {
        if (state.roundIndex + 1 >= deck.rounds.length) { state.phase = "FINISHED"; emit(); }
        else startRound(state.roundIndex + 1);
      } else if (msg.type === "HOST_RESET") { startLocal(); }
      else if (msg.type === "VOTE" && state.phase === "DECISION") {
        state.votes[playerId] = { optionIndex: msg.optionIndex, elapsedMs: Math.max(0, Date.now() - state.roundStartedAt) };
        checkAllVoted();
      }
    }

    return { startLocal: startLocal, handleMessage: handleMessage };
  })();

  // ==================== RENDERIZADO DE ESTADO (STATE_SYNC) ====================
  function applyStateSync(st) {
    latestState = st;
    var amHost = Boolean(st.you && st.you.isHost);
    if (!localMode && st.you && st.you.playerId === playerId) joinedLive = true;
    var myEntry = (st.ranking || []).find(function (r) { return r.playerId === playerId; }) || null;
    var myConn = (st.connectedPlayers || []).find(function (c) { return c.playerId === playerId; }) || null;

    if (st.phase === "DECISION" && (!myEntry || !myEntry.voted)) {
      // Mantiene selección local limpia en nueva ronda
      if (lastRevealedRound !== st.roundIndex) myPendingChoice = null;
    }

    // Host bar visibility
    $("hostStrip").classList.toggle("hidden", !amHost);
    $("btnHostModal").classList.toggle("hidden", amHost || localMode);
    if (amHost && !$("hostModalBg").classList.contains("hidden")) {
      $("hostModalBg").classList.add("hidden");
      $("inHostKey").value = "";
      $("hostErr").classList.add("hidden");
    }
    if (amHost) {
      $("chkHostPlays").checked = myConn ? myConn.isPlaying : hostPlaysPref;
      $("btnHostStart").classList.toggle("hidden", st.phase !== "LOBBY");
      $("btnHostReveal").classList.toggle("hidden", st.phase !== "DECISION");
      $("btnHostNext").classList.toggle("hidden", st.phase !== "REVEAL");
      $("btnHostNext").textContent = (st.roundIndex + 1 >= st.totalRounds) ? "Ver Podio Final →" : "Siguiente ronda →";
      var votedCount = (st.ranking || []).filter(function (p) { return p.voted; }).length;
      var activeCount = (st.ranking || []).filter(function (p) { return p.connected; }).length;
      $("hostProgressNote").textContent = st.phase === "LOBBY"
        ? (st.connectedCount + " en sala")
        : st.phase === "DECISION"
          ? ("Votos: " + votedCount + " / " + activeCount)
          : st.phase === "REVEAL" ? "Ronda cerrada · revisando trade-offs" : "Partida finalizada";
    }

    // Mostrar vista según fase
    $("viewLobby").classList.toggle("hidden", st.phase !== "LOBBY");
    $("viewArena").classList.toggle("hidden", st.phase !== "DECISION" && st.phase !== "REVEAL");
    $("viewSummary").classList.toggle("hidden", st.phase !== "FINISHED");
    $("resourceHud").classList.toggle("hidden", st.phase !== "DECISION" && st.phase !== "REVEAL");

    if (st.phase === "LOBBY") {
      renderLobby(st);
      stopTimerLoop();
      prevResources = null;
      lastRevealedRound = -1;
    } else if (st.phase === "DECISION" || st.phase === "REVEAL") {
      renderResourceHud(st, myEntry);
      renderDecisionStage(st, myEntry);
      renderRankingSidebar(st);
      if (st.phase === "DECISION") startTimerLoop(st);
      else stopTimerLoop(true);
    } else if (st.phase === "FINISHED") {
      stopTimerLoop();
      renderSummary(st, myEntry);
    }
  }

  function renderLobby(st) {
    var list = st.connectedPlayers || [];
    $("lobbyCount").textContent = list.length + (list.length === 1 ? " persona dentro" : " personas dentro");
    $("btnJoinRoom").classList.toggle("hidden", joinedLive || localMode);
    $("btnSaveAvatar").classList.toggle("hidden", !(joinedLive || localMode));

    if (!list.length) {
      $("lobbyRoster").innerHTML = '<div class="lobby-empty">Aún no hay personas dentro. Personaliza tu avatar y entra a la sala.</div>';
      return;
    }
    $("lobbyRoster").innerHTML = '<div class="roster-grid">' + list.map(function (p) {
      var isYou = p.playerId === playerId;
      var cls = "roster-card" + (isYou ? " is-you" : "") + (p.isHost && !p.isPlaying ? " is-host" : "");
      var sub = p.isHost ? (p.isPlaying ? "Host · Jugando" : "Host · Moderador") : ("Rol " + esc(p.avatar.badge));
      return '<div class="' + cls + '">' +
        Av.render(p.avatar, 42) +
        '<div class="roster-info"><div class="roster-name">' + esc(p.avatar.name) + (isYou ? " (Tú)" : "") + '</div><div class="roster-role">' + sub + '</div></div>' +
      '</div>';
    }).join("") + '</div>';
  }

  function renderResourceHud(st, myEntry) {
    $("hudRound").textContent = (st.roundIndex + 1) + " / " + st.totalRounds;
    var res = myEntry ? myEntry.resources : { calidad: 55, velocidad: 55, recursos: 55, reputacion: 55 };
    $("hudScore").textContent = myEntry ? myEntry.score : "MOD";

    var animateDeltas = st.phase === "REVEAL" && myEntry && prevResources && lastRevealedRound !== st.roundIndex;
    if (st.phase === "REVEAL") lastRevealedRound = st.roundIndex;

    ["calidad", "velocidad", "recursos", "reputacion"].forEach(function (k) {
      var v = res[k] != null ? res[k] : 55;
      var pill = $("hud-" + k);
      $("val-" + k).textContent = myEntry ? v : "–";
      var fill = $("fill-" + k);
      fill.style.width = (myEntry ? v : 0) + "%";
      fill.style.backgroundColor = barColor(v);
      pill.classList.toggle("alert", Boolean(myEntry && v < 20));

      if (animateDeltas) {
        var d = v - (prevResources[k] || 0);
        if (d !== 0) {
          var pop = document.createElement("span");
          pop.className = "delta-pop " + (d > 0 ? "up" : "down");
          pop.textContent = (d > 0 ? "+" : "") + d;
          pill.appendChild(pop);
          setTimeout(function () { pop.remove(); }, 1850);
        }
      }
    });

    if (st.phase === "DECISION" && myEntry) {
      prevResources = Object.assign({}, myEntry.resources);
    }
  }

  function startTimerLoop(st) {
    stopTimerLoop();
    var totalMs = Math.max(1000, (st.round && st.round.timeLimit ? st.round.timeLimit : 25) * 1000);
    function tick() {
      var now = Date.now() + clockOffsetMs;
      var leftMs = Math.max(0, (st.roundEndsAt || 0) - now);
      var sec = Math.ceil(leftMs / 1000);
      $("hudTimer").textContent = sec + " s";
      var pct = Math.max(0, Math.min(100, (leftMs / totalMs) * 100));
      $("hudTimerBar").style.width = pct + "%";
      var urgent = leftMs <= 6000;
      $("hudTimerBox").classList.toggle("urgent", urgent);
      $("hudTimerBar").style.backgroundColor = urgent ? "var(--crimson)" : "var(--cobalt)";
      if (leftMs > 0) timerRaf = requestAnimationFrame(tick);
    }
    tick();
  }

  function stopTimerLoop(isReveal) {
    if (timerRaf) { cancelAnimationFrame(timerRaf); timerRaf = null; }
    if (isReveal) {
      $("hudTimer").textContent = "Cerrada";
      $("hudTimerBar").style.width = "0%";
      $("hudTimerBox").classList.remove("urgent");
    }
  }

  function renderDecisionStage(st, myEntry) {
    var r = st.round;
    if (!r) return;
    $("stageTag").textContent = r.tag || "Escenario";
    $("stageTitle").textContent = r.title;
    $("stagePrompt").textContent = r.prompt;
    $("stagePhaseNote").textContent = st.phase === "DECISION"
      ? (myEntry ? "Elige con clic o teclas 1–4" : "Modo Moderador (observando votos)")
      : "Resultados de la ronda · Trade-offs revelados";

    if (r.code) {
      $("stageCode").innerHTML = highlightCode(r.code);
      $("stageCode").classList.remove("hidden");
    } else {
      $("stageCode").classList.add("hidden");
    }

    var voted = Boolean(myEntry && myEntry.voted);
    var serverChoice = st.you && st.you.myChoice != null ? st.you.myChoice : null;
    var myChoice = st.phase === "REVEAL"
      ? (myEntry ? myEntry.lastChoice : null)
      : (serverChoice != null ? serverChoice : myPendingChoice);
    var canVote = st.phase === "DECISION" && Boolean(myEntry) && !voted;

    var host = $("matrixHost");
    host.innerHTML = "";
    r.options.forEach(function (opt, idx) {
      var isPicked = myChoice === idx;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "opt-tile" + (isPicked ? " selected" : (st.phase === "REVEAL" ? " other-reveal" : ""));
      btn.disabled = !canVote;

      var revealHtml = "";
      if (st.phase === "REVEAL") {
        var dist = (st.distribution && st.distribution[idx]) || { count: 0, pct: 0 };
        var eff = opt.effects || {};
        var chips = [["calidad", "CAL"], ["velocidad", "VEL"], ["recursos", "REC"], ["reputacion", "REP"]].map(function (k) {
          var v = Number(eff[k[0]]) || 0;
          var cls = v > 0 ? "pos" : v < 0 ? "neg" : "neu";
          return '<span class="d-chip ' + cls + '">' + k[1] + ' ' + (v > 0 ? "+" : "") + v + '</span>';
        }).join("");
        revealHtml =
          '<div class="vote-share">' +
            '<div class="share-top"><span>' + dist.pct + '% eligió este camino (' + dist.count + ')</span><span>' + esc(opt.archetype || "") + '</span></div>' +
            '<div class="share-track"><div class="share-fill" style="width:' + dist.pct + '%"></div></div>' +
            '<div class="deltas-row">' + chips + '</div>' +
          '</div>';
      }

      btn.innerHTML =
        '<div class="opt-top"><span class="opt-key">' + (idx + 1) + '</span><div class="opt-title">' + esc(opt.label) + '</div></div>' +
        '<div class="opt-tools">' + (opt.tools || []).map(function (t) { return '<span class="tool-pill">' + esc(t) + '</span>'; }).join("") + '</div>' +
        '<div class="opt-desc">' + esc(opt.text) + '</div>' +
        revealHtml;

      if (canVote) {
        btn.onclick = function () {
          myPendingChoice = idx;
          sendWs({ type: "VOTE", optionIndex: idx });
          // Feedback inmediato en la tarjeta elegida
          Array.prototype.forEach.call(host.children, function (c, ci) { c.classList.toggle("selected", ci === idx); });
        };
      }
      host.appendChild(btn);
    });

    // Indicador de espera tras votar
    var votedCnt = (st.ranking || []).filter(function (p) { return p.voted; }).length;
    var activeCnt = (st.ranking || []).filter(function (p) { return p.connected; }).length;
    $("votedWaitNote").classList.toggle("hidden", !(st.phase === "DECISION" && voted));
    $("votedCounter").textContent = votedCnt + " de " + activeCnt + " enviaron";

    // Tarjeta de Trade-offs en REVEAL
    var rev = $("revealCard");
    if (st.phase === "REVEAL") {
      rev.classList.remove("hidden");
      if (myEntry && myEntry.lastChoice != null && r.options[myEntry.lastChoice]) {
        var chosen = r.options[myEntry.lastChoice];
        var eff = chosen.effects || {};
        var gained = [];
        var sacrificed = [];
        [["calidad", "Calidad"], ["velocidad", "Velocidad"], ["recursos", "Recursos"], ["reputacion", "Reputación"]].forEach(function (k) {
          var v = Number(eff[k[0]]) || 0;
          if (v > 0) gained.push(k[1] + " +" + v);
          else if (v < 0) sacrificed.push(k[1] + " " + v);
        });
        $("revealTitle").textContent = "Tu camino: " + chosen.label + " (" + (chosen.archetype || "Estrategia") + ")";
        var sign = myEntry.lastDelta >= 0 ? "+" : "";
        $("revealPts").textContent = sign + myEntry.lastDelta + " pts" + (myEntry.lastSpeedPts > 0 ? " (+" + myEntry.lastSpeedPts + " rapidez)" : "");
        $("revealSplit").innerHTML =
          '<div class="tf-box"><strong>Qué ganaste</strong>' + (gained.length ? esc(gained.join(" · ")) : "Sin subidas directas") + '</div>' +
          '<div class="tf-box"><strong>Qué sacrificaste</strong>' + (sacrificed.length ? esc(sacrificed.join(" · ")) : "Ningún sacrificio") + '</div>';
        $("revealFeedback").textContent = chosen.feedback || "";
        if (myEntry.lastCrises && myEntry.lastCrises.length) {
          $("revealCrisis").textContent = "Incidente crítico (-200 pts): " + myEntry.lastCrises.join(", ");
          $("revealCrisis").classList.remove("hidden");
        } else {
          $("revealCrisis").classList.add("hidden");
        }
      } else {
        $("revealTitle").textContent = myEntry ? "Sin voto enviado en esta ronda" : "Resumen de la ronda (Vista Host)";
        $("revealPts").textContent = myEntry ? "+0 pts" : "";
        $("revealSplit").innerHTML = "";
        $("revealFeedback").textContent = myEntry
          ? "El reloj cerró antes de elegir; tus barras se mantuvieron sin cambios."
          : "Revisa el porcentaje elegido en cada opción y pulsa 'Siguiente ronda' cuando termines de comentar.";
        $("revealCrisis").classList.add("hidden");
      }
    } else {
      rev.classList.add("hidden");
    }
  }

  function miniBarsHtml(res) {
    return '<div class="mini-bars-4">' + [["calidad", "CAL"], ["velocidad", "VEL"], ["recursos", "REC"], ["reputacion", "REP"]].map(function (k) {
      var v = res[k[0]] != null ? res[k[0]] : 0;
      return '<div class="mb"><span>' + k[1] + ' ' + v + '</span><div class="mb-track"><div class="mb-fill" style="width:' + v + '%;background:' + barColor(v) + '"></div></div></div>';
    }).join("") + '</div>';
  }

  function renderRankingSidebar(st) {
    var list = st.ranking || [];
    $("sidebarTitle").textContent = "Ranking en vivo (" + list.length + ")";
    if (!list.length) {
      $("sidebarList").innerHTML = '<div style="padding:18px;text-align:center;color:var(--muted);font-size:0.84rem">Sin participantes activos.</div>';
      return;
    }

    $("sidebarList").innerHTML = list.map(function (p) {
      var isYou = p.playerId === playerId;
      var cls = "rank-item" + (isYou ? " is-you" : "") + (!p.connected ? " offline" : "");
      var mvCls = p.rankMove > 0 ? "up" : p.rankMove < 0 ? "down" : "same";
      var mvTxt = p.rankMove > 0 ? ("▲ +" + p.rankMove) : p.rankMove < 0 ? ("▼ " + p.rankMove) : "=";
      var statusHtml = st.phase === "DECISION"
        ? (p.voted ? '<div class="ri-status sent">✓ decisión enviada</div>' : '<div class="ri-status">pensando…</div>')
        : ('<div class="ri-status">' + esc(p.diagnosis ? p.diagnosis.grade : "") + (p.lastDelta ? (" · " + (p.lastDelta >= 0 ? "+" : "") + p.lastDelta) : "") + '</div>');

      return '<div class="' + cls + '">' +
        '<div class="ri-top">' +
          '<div class="ri-pos">#' + p.rank + '</div>' +
          Av.render(p.avatar, 36) +
          '<div class="ri-main"><div class="ri-name">' + esc(p.avatar.name) + (isYou ? " (Tú)" : "") + '</div>' + statusHtml + '</div>' +
          '<div class="ri-score-col"><div class="ri-score">' + p.score + '</div><div class="ri-mv ' + mvCls + '">' + mvTxt + '</div></div>' +
        '</div>' +
        miniBarsHtml(p.resources) +
      '</div>';
    }).join("");
  }

  function gradeClass(g) {
    return g === "S+" ? "grade-s" : g === "A" ? "grade-a" : g === "B" ? "grade-b" : "grade-c";
  }

  function renderSummary(st, myEntry) {
    var list = st.ranking || [];
    $("summaryTotal").textContent = list.length + " sistemas";

    var top3 = list.slice(0, 3);
    var posLabels = ["1.º Mejor Sistema", "2.º Lugar", "3.º Lugar"];
    $("summaryPodium").innerHTML = top3.map(function (p, i) {
      var g = p.diagnosis || { grade: "A", title: "Estable" };
      return '<div class="pod p' + (i + 1) + '">' +
        '<div style="font-size:0.78rem;font-weight:800;color:var(--muted)">' + posLabels[i] + '</div>' +
        Av.render(p.avatar, i === 0 ? 72 : 58) +
        '<div style="font-family:Space Grotesk,sans-serif;font-weight:700;font-size:1.05rem">' + esc(p.avatar.name) + '</div>' +
        '<div class="pod-score">' + p.score + ' <span style="font-size:0.84rem;color:var(--muted)">pts</span></div>' +
        '<span class="grade-pill ' + gradeClass(g.grade) + '">' + esc(g.grade) + ' · ' + esc(g.title.split(" (")[0]) + '</span>' +
      '</div>';
    }).join("");

    var target = myEntry || list[0];
    if (target) {
      var dg = target.diagnosis || { grade: "A", title: "Arquitectura Estable", note: "" };
      $("summaryYourGrade").innerHTML = '<span class="grade-pill ' + gradeClass(dg.grade) + '">Grado ' + esc(dg.grade) + ' · #' + target.rank + ' de ' + list.length + ' (' + target.score + ' pts)</span>';
      $("summaryYourTitle").textContent = dg.title;
      $("summaryYourNote").textContent = dg.note;
      $("summaryYourBars").innerHTML = miniBarsHtml(target.resources);
      renderSummary.copyText = "QA System Arena · " + target.avatar.name + " — " + target.score + " pts (" + dg.grade + " " + dg.title + " · CAL " + target.resources.calidad + " / VEL " + target.resources.velocidad + " / REC " + target.resources.recursos + " / REP " + target.resources.reputacion + ")";
    }

    $("btnSummaryAgainLocal").classList.toggle("hidden", !localMode);

    $("summaryAwards").innerHTML = (st.awards || []).map(function (a) {
      return '<div class="award-card">' +
        Av.render(a.winnerAvatar, 46) +
        '<div class="award-info"><small>' + a.icon + ' ' + esc(a.title) + '</small><strong>' + esc(a.winnerName) + '</strong><span>' + esc(a.value) + '</span></div>' +
      '</div>';
    }).join("");

    $("summaryTableBody").innerHTML = list.map(function (p) {
      var g = p.diagnosis || { grade: "A", title: "" };
      var isYou = p.playerId === playerId;
      return '<tr class="' + (isYou ? "is-you" : "") + '">' +
        '<td style="font-family:Space Grotesk,sans-serif;font-weight:700;color:var(--cobalt)">#' + p.rank + '</td>' +
        '<td><div style="display:flex;align-items:center;gap:9px">' + Av.render(p.avatar, 34) + '<strong>' + esc(p.avatar.name) + (isYou ? " (Tú)" : "") + '</strong></div></td>' +
        '<td><span class="grade-pill ' + gradeClass(g.grade) + '">' + esc(g.grade) + '</span> <span style="font-size:0.82rem;color:var(--muted)">' + esc(g.title) + '</span></td>' +
        '<td class="hide-sm">' + miniBarsHtml(p.resources) + '</td>' +
        '<td style="text-align:right;font-family:Space Grotesk,sans-serif;font-weight:700;font-size:1.05rem">' + p.score + '</td>' +
      '</tr>';
    }).join("");
  }

  // ==================== EVENTOS UI ====================
  $("inNick").addEventListener("input", function () {
    myAvatar.name = $("inNick").value.trim().slice(0, 22);
    saveAvatar(myAvatar);
  });

  $("btnJoinRoom").addEventListener("click", function () {
    myAvatar.name = ($("inNick").value || "").trim().slice(0, 22) || "Jugador";
    saveAvatar(myAvatar);
    if (!resolveWsEndpoint() || (!everConnected && wsFailCount >= 2)) {
      LocalSim.startLocal();
      return;
    }
    joinedLive = true;
    if (ws && ws.readyState === 1) {
      sendWs({ type: "JOIN", playerId: playerId, avatar: normalizedAvatar(), hostKey: hostKeyMem || undefined, hostPlays: hostPlaysPref });
      toast("Entraste a la sala en vivo");
    } else {
      toast("Conectando a la sala en vivo…");
      if (!ws || ws.readyState > 1) connectWebSocket();
    }
  });

  $("btnSaveAvatar").addEventListener("click", function () {
    myAvatar.name = ($("inNick").value || "").trim().slice(0, 22) || "Jugador";
    saveAvatar(myAvatar);
    sendWs({ type: "UPDATE_AVATAR", avatar: normalizedAvatar() });
    toast("Personaje actualizado");
  });

  $("btnSoloBots").addEventListener("click", function () { LocalSim.startLocal(); });

  // Sidebar colapsable suave
  function toggleSidebar() {
    var layout = $("viewArena");
    var collapsed = layout.classList.toggle("collapsed");
    $("btnToggleSidebar").textContent = collapsed ? "⟨" : "⟩";
  }
  $("btnToggleSidebar").addEventListener("click", toggleSidebar);
  $("collapsedExpand").addEventListener("click", toggleSidebar);

  // Host modal & controles
  $("btnHostModal").addEventListener("click", function () {
    $("hostErr").classList.add("hidden");
    $("hostModalBg").classList.remove("hidden");
    $("inHostKey").focus();
  });
  $("btnHostCancel").addEventListener("click", function () { $("hostModalBg").classList.add("hidden"); });
  $("btnHostConfirm").addEventListener("click", function () {
    var k = $("inHostKey").value.trim();
    if (!k) return;
    $("hostErr").classList.add("hidden");
    hostKeyMem = k;
    try { sessionStorage.setItem("qa_arena_host_key", k); } catch {}
    if (!joinedLive && ws && ws.readyState === 1) {
      sendWs({ type: "JOIN", playerId: playerId, avatar: normalizedAvatar(), hostKey: k, hostPlays: hostPlaysPref });
    } else {
      sendWs({ type: "HOST_AUTH", hostKey: k, hostPlays: hostPlaysPref });
    }
  });
  $("inHostKey").addEventListener("keydown", function (e) { if (e.key === "Enter") $("btnHostConfirm").click(); });

  $("chkHostPlays").addEventListener("change", function () {
    hostPlaysPref = $("chkHostPlays").checked;
    sendWs({ type: "HOST_TOGGLE_PLAY", isPlaying: hostPlaysPref });
  });
  $("btnHostStart").addEventListener("click", function () { sendWs({ type: "HOST_START" }); });
  $("btnHostReveal").addEventListener("click", function () { sendWs({ type: "HOST_REVEAL" }); });
  $("btnHostNext").addEventListener("click", function () { sendWs({ type: "HOST_NEXT" }); });
  $("btnHostReset").addEventListener("click", function () { sendWs({ type: "HOST_RESET" }); });
  $("btnCopyHostLink").addEventListener("click", function () {
    var k = hostKeyMem || window.prompt("Ingresa tu ADMIN_KEY para copiar el link de Host:", "");
    if (!k) return;
    var url = location.origin + location.pathname + location.search + "#host=" + encodeURIComponent(k);
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { toast("Link Host copiado ⭐"); });
    else window.prompt("Guarda este link privado de Host:", url);
  });

  $("btnCopySummary").addEventListener("click", function () {
    var txt = renderSummary.copyText || "";
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { toast("Resultado copiado"); });
    else window.prompt("Copia tu resultado:", txt);
  });
  $("btnSummaryAgainLocal").addEventListener("click", function () { LocalSim.startLocal(); });

  // Atajos de teclado (1-4 votan en DECISION; S colapsa sidebar)
  document.addEventListener("keydown", function (e) {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
    if (latestState && latestState.phase === "DECISION" && /^[1-4]$/.test(e.key)) {
      var idx = parseInt(e.key, 10) - 1;
      var btn = $("matrixHost").children[idx];
      if (btn && !btn.disabled) btn.click();
    } else if (latestState && (latestState.phase === "DECISION" || latestState.phase === "REVEAL") && e.key.toLowerCase() === "s") {
      toggleSidebar();
    }
  });

  renderAvatarBuilder();
  connectWebSocket();
})();
