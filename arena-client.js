// Cliente compartido — QA System Arena (ISW-622 UTN)
// - ArenaSocket: WebSocket al Durable Object con reconexión y corrección de reloj.
// - LocalRoom: emula el protocolo del servidor con bots (modo práctica sin servidor).
// - Helpers de UI comunes para index.html (jugador) y board.html (proyector).
(function (root) {
  "use strict";

  var E = root.QAArenaEngine;
  var Av = root.QAAvatars;
  var qs = new URLSearchParams(location.search);
  var API_BASE = (qs.get("ws") || qs.get("api") || root.QAFORGE_WS_BASE || "").replace(/\/$/, "");
  var ROOM = (qs.get("room") || "main").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 24) || "main";

  function wsUrl() {
    if (API_BASE) return API_BASE.replace(/^http/i, "ws") + "/ws?room=" + ROOM;
    return (location.protocol === "https:" ? "wss:" : "ws:") + "//" + location.host + "/ws?room=" + ROOM;
  }
  function canTryServer() {
    if (API_BASE) return true;
    if (location.protocol === "file:") return false;
    // GitHub Pages no tiene /ws: sin API_BASE no hay servidor que probar
    return !/github\.io$/i.test(location.hostname);
  }
  function randomId(prefix) {
    var bytes = new Uint8Array(12);
    (root.crypto || root.msCrypto).getRandomValues(bytes);
    return prefix + Array.prototype.map.call(bytes, function (b) { return b.toString(16).padStart(2, "0"); }).join("");
  }
  function storedId(key, prefix) {
    try {
      var id = localStorage.getItem(key);
      if (id && /^[a-zA-Z0-9_-]{6,64}$/.test(id)) return id;
      id = randomId(prefix);
      localStorage.setItem(key, id);
      return id;
    } catch (e) {
      return randomId(prefix);
    }
  }

  // ==================== ArenaSocket ====================
  function ArenaSocket(handlers) {
    this.h = handlers || {};
    this.ws = null;
    this.hello = null;
    this.everOpened = false;
    this.retry = 0;
    this.clockOffset = 0;
    this.closedByUser = false;
    this.pingTimer = null;
  }
  ArenaSocket.prototype.connect = function (hello) {
    var self = this;
    if (hello) this.hello = hello;
    this.closedByUser = false;
    if (this.ws && this.ws.readyState <= 1) {
      if (this.ws.readyState === 1 && this.hello) this.send(this.hello);
      return;
    }
    if (this.h.onStatus) this.h.onStatus("connecting");
    var ws;
    try { ws = new WebSocket(wsUrl()); } catch (e) { this.fail(); return; }
    this.ws = ws;
    var openTimer = setTimeout(function () { if (ws.readyState !== 1) { try { ws.close(); } catch (e) {} } }, 6000);
    ws.onopen = function () {
      clearTimeout(openTimer);
      self.everOpened = true;
      self.retry = 0;
      if (self.h.onStatus) self.h.onStatus("online");
      if (self.hello) self.send(self.hello);
      clearInterval(self.pingTimer);
      self.pingTimer = setInterval(function () { self.send({ type: "PING" }); }, 25000);
    };
    ws.onmessage = function (ev) {
      var msg;
      try { msg = JSON.parse(ev.data); } catch (e) { return; }
      if (msg.serverNow) self.clockOffset = msg.serverNow - Date.now();
      if (msg.type === "STATE_SYNC") { if (self.h.onState) self.h.onState(msg); }
      else if (msg.type === "ERROR" || msg.type === "HOST_AUTH_ERROR") { if (self.h.onError) self.h.onError(msg.message || "Error", msg.type); }
    };
    ws.onclose = function () {
      clearTimeout(openTimer);
      clearInterval(self.pingTimer);
      if (self.ws !== ws || self.closedByUser) return;
      self.fail();
    };
  };
  ArenaSocket.prototype.fail = function () {
    var self = this;
    if (!this.everOpened) { if (this.h.onStatus) this.h.onStatus("offline"); return; }
    if (this.h.onStatus) this.h.onStatus("connecting");
    this.retry = Math.min(this.retry + 1, 6);
    setTimeout(function () { self.connect(); }, 600 * this.retry);
  };
  ArenaSocket.prototype.send = function (obj) {
    if (obj && this.ws && this.ws.readyState === 1) { this.ws.send(JSON.stringify(obj)); return true; }
    return false;
  };
  // Cierra la conexión actual y abre otra con un saludo distinto (p. ej. salir de la sala -> WATCH)
  ArenaSocket.prototype.reconnect = function (hello) {
    var old = this.ws;
    this.ws = null;
    this.closedByUser = true;
    clearInterval(this.pingTimer);
    if (old) { try { old.close(1000, "rejoin"); } catch (e) {} }
    this.connect(hello);
  };
  ArenaSocket.prototype.now = function () { return Date.now() + this.clockOffset; };

  // ==================== LocalRoom (práctica con bots) ====================
  var BOT_LOOKS = [
    { body: "bot", color: "#22C3E6", eyes: "visor", hat: "antenna", badge: "AI" },
    { body: "cloud", color: "#FFB020", eyes: "happy", hat: "cap", badge: "DEV" },
    { body: "chip", color: "#3DDC97", eyes: "dots", hat: "none", badge: "OPS" },
    { body: "bug", color: "#9B7BFF", eyes: "glasses", hat: "crown", badge: "QA" },
    { body: "server", color: "#FF7A45", eyes: "wink", hat: "headset", badge: "SEC" }
  ];

  var REVEAL_AUTO_MS = 6000;

  function LocalRoom(deck, onState) {
    var self = this;
    this.deck = deck;
    this.onState = onState;
    this.phase = "LOBBY";
    this.roundIndex = 0;
    this.roundStartedAt = 0;
    this.roundEndsAt = 0;
    this.nextAt = 0;
    this.paused = false;
    this.pausedAt = 0;
    this.autoAdvance = true;
    this.botDue = [];
    this.votes = {};
    this.players = [];
    // Un solo reloj revisa todos los plazos: así pausar es correr las fechas, no cancelar timers
    this.loop = setInterval(function () { self.tick(); }, 150);
  }
  LocalRoom.prototype.now = function () { return Date.now(); };
  LocalRoom.prototype.join = function (playerId, avatar) {
    var deck = this.deck;
    function mk(id, av, strategy) {
      var res = E.createResources(deck.resources);
      return { playerId: id, avatar: av, strategy: strategy, resources: res, crises: {}, speedBonus: 0, penalties: 0,
        score: E.calcSystemScore(res, 0, 0), lastDelta: 0, rank: 0, rankMove: 0, lastChoice: null, lastSpeedPts: 0, lastCrises: [], history: [] };
    }
    this.you = playerId;
    this.players = [mk(playerId, avatar, null)].concat((deck.bots || []).map(function (b, i) {
      var look = BOT_LOOKS[i % BOT_LOOKS.length];
      return mk(b.id, { name: b.name, body: look.body, color: look.color, eyes: look.eyes, hat: look.hat, badge: look.badge }, b.strategy);
    }));
    E.rankParticipants(this.players);
    this.emit();
  };
  LocalRoom.prototype.updateAvatar = function (avatar) {
    var me = this.mine();
    if (me) { me.avatar = avatar; this.emit(); }
  };
  LocalRoom.prototype.mine = function () {
    var you = this.you;
    return this.players.filter(function (p) { return p.playerId === you; })[0];
  };
  LocalRoom.prototype.start = function () {
    var deck = this.deck;
    this.players.forEach(function (p) {
      p.resources = E.createResources(deck.resources); p.crises = {}; p.speedBonus = 0; p.penalties = 0;
      p.score = E.calcSystemScore(p.resources, 0, 0); p.rank = 0; p.rankMove = 0; p.lastDelta = 0; p.history = [];
    });
    E.rankParticipants(this.players);
    this.startRound(0);
  };
  LocalRoom.prototype.startRound = function (idx) {
    var self = this;
    var r = this.deck.rounds[idx];
    var limit = r.timeLimit || 25;
    this.phase = "DECISION";
    this.roundIndex = idx;
    this.votes = {};
    this.paused = false;
    this.nextAt = 0;
    this.roundStartedAt = Date.now();
    this.roundEndsAt = this.roundStartedAt + limit * 1000;
    this.players.forEach(function (p) { p.lastChoice = null; p.lastDelta = 0; p.lastSpeedPts = 0; p.lastCrises = []; });
    // Cada bot "piensa" su propio tiempo y vota durante el conteo
    this.botDue = this.players.filter(function (p) { return p.playerId !== self.you; }).map(function (p) {
      var pick = E.pickBotOption(p, r);
      return { id: p.playerId, optionIndex: pick.optionIndex, at: self.roundStartedAt + Math.max(1500, (limit - pick.timeLeftSec) * 1000) };
    });
    this.emit();
  };
  LocalRoom.prototype.tick = function () {
    if (this.paused) return;
    var now = Date.now();
    var self = this;
    if (this.phase === "DECISION") {
      var changed = false;
      this.botDue = this.botDue.filter(function (b) {
        if (b.at > now) return true;
        self.votes[b.id] = { optionIndex: b.optionIndex, timeLeftSec: Math.max(0, (self.roundEndsAt - now) / 1000) };
        changed = true;
        return false;
      });
      if (now >= this.roundEndsAt) this.resolve();
      else if (changed) this.afterVote();
    } else if (this.phase === "REVEAL" && this.autoAdvance && this.nextAt && now >= this.nextAt) {
      this.next();
    }
  };
  LocalRoom.prototype.afterVote = function () {
    var self = this;
    var all = this.players.every(function (p) { return !!self.votes[p.playerId]; });
    if (all) this.resolve();
    else this.emit();
  };
  LocalRoom.prototype.vote = function (optionIndex) {
    if (this.phase !== "DECISION" || this.paused || this.votes[this.you]) return;
    this.votes[this.you] = { optionIndex: optionIndex, timeLeftSec: Math.max(0, (this.roundEndsAt - Date.now()) / 1000) };
    this.afterVote();
  };
  LocalRoom.prototype.setPaused = function (on) {
    if ((this.phase !== "DECISION" && this.phase !== "REVEAL") || this.paused === on) return;
    var now = Date.now();
    if (on) { this.paused = true; this.pausedAt = now; }
    else {
      var shift = now - this.pausedAt;
      this.paused = false; this.pausedAt = 0;
      if (this.phase === "DECISION") {
        this.roundStartedAt += shift; this.roundEndsAt += shift;
        this.botDue.forEach(function (b) { b.at += shift; });
      } else if (this.autoAdvance) this.nextAt = this.nextAt ? this.nextAt + shift : now + REVEAL_AUTO_MS;
    }
    this.emit();
  };
  LocalRoom.prototype.setAuto = function (on) {
    this.autoAdvance = !!on;
    if (this.phase === "REVEAL") this.nextAt = on ? Date.now() + REVEAL_AUTO_MS : 0;
    this.emit();
  };
  LocalRoom.prototype.resolve = function () {
    if (this.phase !== "DECISION") return;
    var self = this;
    var r = this.deck.rounds[this.roundIndex];
    // Si se corta antes de que un bot vote, igual juega con su elección
    this.botDue.forEach(function (b) {
      if (!self.votes[b.id]) self.votes[b.id] = { optionIndex: b.optionIndex, timeLeftSec: 0 };
    });
    this.botDue = [];
    // Si no elegiste a tiempo, se elige un camino al azar por ti (sin bono de velocidad)
    if (!this.votes[this.you]) this.votes[this.you] = { optionIndex: Math.floor(Math.random() * r.options.length), timeLeftSec: 0, auto: true };
    this.players.forEach(function (p) {
      var v = self.votes[p.playerId];
      if (!v) { p.lastDelta = 0; p.lastChoice = null; p.lastSpeedPts = 0; p.lastCrises = []; p.rankMove = 0; p.lastAuto = false; return; }
      var res = E.applyChoice(p, r.options[v.optionIndex], v.timeLeftSec, r.timeLimit || 25);
      p.lastChoice = v.optionIndex;
      p.history[self.roundIndex] = { o: v.optionIndex, auto: !!v.auto };
      p.lastAuto = !!v.auto;
      p.lastSpeedPts = res.speedPts;
      p.lastCrises = res.newCrises.map(function (c) { return c.title; });
    });
    E.rankParticipants(this.players);
    this.phase = "REVEAL";
    this.roundEndsAt = 0;
    this.paused = false;
    this.nextAt = this.autoAdvance ? Date.now() + REVEAL_AUTO_MS : 0;
    this.emit();
  };
  LocalRoom.prototype.next = function () {
    if (this.phase !== "REVEAL") return;
    if (this.roundIndex + 1 >= this.deck.rounds.length) { this.phase = "FINISHED"; this.nextAt = 0; this.paused = false; this.emit(); }
    else this.startRound(this.roundIndex + 1);
  };
  LocalRoom.prototype.reset = function () {
    this.phase = "LOBBY";
    this.roundIndex = 0;
    this.votes = {};
    this.botDue = [];
    this.paused = false;
    this.nextAt = 0;
    this.emit();
  };
  LocalRoom.prototype.destroy = function () { clearInterval(this.loop); };
  LocalRoom.prototype.emit = function () {
    var self = this;
    var r = this.deck.rounds[this.roundIndex];
    var ranked = this.players.slice().sort(function (a, b) { return a.rank - b.rank; });
    var reveal = this.phase === "REVEAL";
    var distribution = null;
    if (reveal) {
      var counts = r.options.map(function () { return 0; });
      var total = 0;
      Object.keys(this.votes).forEach(function (k) { if (self.votes[k].auto) return; counts[self.votes[k].optionIndex]++; total++; });
      distribution = counts.map(function (c) { return { count: c, pct: total ? Math.round(c / total * 100) : 0 }; });
    }
    var ranking = ranked.map(function (p) {
      var g = E.getGrade(p.score, p.resources);
      return {
        playerId: p.playerId, avatar: p.avatar, isHost: false, connected: true,
        resources: Object.assign({}, p.resources), score: p.score, lastDelta: p.lastDelta,
        rank: p.rank, rankMove: p.rankMove, voted: !!self.votes[p.playerId],
        lastChoice: reveal ? p.lastChoice : null, lastSpeedPts: reveal ? p.lastSpeedPts : 0,
        lastCrises: reveal ? p.lastCrises : [], lastAuto: reveal ? !!p.lastAuto : false, diagnosis: { grade: g.code, title: g.label, note: "" },
        history: self.phase === "FINISHED" ? self.deck.rounds.map(function (rd, i) {
          var pk = p.history[i];
          var o = pk ? pk.o : null;
          var opt = o == null ? null : rd.options[o];
          return { round: i, tag: rd.tag, option: o, auto: pk ? pk.auto : false, label: opt ? opt.label : null, archetype: opt ? opt.archetype : null };
        }) : undefined
      };
    });
    var awards = null;
    if (this.phase === "FINISHED") {
      awards = E.computeAwards(ranked.map(function (p) { return { name: p.avatar.name, resources: p.resources, score: p.score, avatar: p.avatar }; }))
        .map(function (a) { return { id: a.id, icon: a.icon, title: a.title, winnerName: a.winner, value: a.value }; });
    }
    var publicRound = null;
    if (this.phase === "DECISION" || reveal) {
      publicRound = { id: r.id, tag: r.tag, title: r.title, prompt: r.prompt, code: r.code, timeLimit: r.timeLimit,
        options: r.options.map(function (o) { return reveal ? o : { label: o.label, tools: o.tools, text: o.text }; }) };
    }
    this.onState({
      type: "STATE_SYNC", local: true, serverNow: Date.now(), phase: this.phase,
      roundIndex: this.roundIndex, totalRounds: this.deck.rounds.length,
      roundStartedAt: this.roundStartedAt, roundEndsAt: this.roundEndsAt,
      paused: this.paused, pausedAt: this.pausedAt, autoAdvance: this.autoAdvance, nextAt: this.nextAt, revealMs: REVEAL_AUTO_MS,
      resources: this.deck.resources, round: publicRound, distribution: distribution,
      connectedCount: ranking.length,
      connectedPlayers: ranking.map(function (p) { return { playerId: p.playerId, avatar: p.avatar, isHost: false, isPlaying: true, voted: p.voted }; }),
      ranking: ranking, awards: awards, you: { playerId: this.you, isHost: false }
    });
  };

  // ==================== Helpers de UI ====================
  // Las 4 respuestas se distinguen por color Y por glifo de código (nunca solo por color)
  var OPTION_STYLES = [
    { cls: "o1", glyph: "{ }" },
    { cls: "o2", glyph: "< >" },
    { cls: "o3", glyph: "( )" },
    { cls: "o4", glyph: "[ ]" }
  ];

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function barColor(v) { return v >= 55 ? "var(--ok)" : v >= 25 ? "var(--warn)" : "var(--bad)"; }
  function gradeCls(code) { return code === "S+" ? "grade-s" : code === "A" ? "grade-a" : code === "B" ? "grade-b" : "grade-c"; }
  function avatarHtml(av, size, withBadge) { return Av.html(av, size, withBadge); }
  function deltaChips(resources, effects) {
    return (resources || []).map(function (r) {
      var v = Number((effects || {})[r.id]) || 0;
      var meta = E.RESOURCE_META[r.id] || { short: r.id.slice(0, 3).toUpperCase() };
      return '<span class="d-chip ' + (v > 0 ? "pos" : v < 0 ? "neg" : "neu") + '">' + meta.short + " " + (v > 0 ? "+" : "") + v + "</span>";
    }).join("");
  }
  function miniBars(resources, values) {
    return '<span class="mini-bars">' + (resources || []).map(function (r) {
      var v = values[r.id] || 0;
      var short = (E.RESOURCE_META[r.id] && E.RESOURCE_META[r.id].short) || r.id;
      return '<span class="mb" title="' + short + " " + v + '"><i style="height:' + Math.max(6, v) + "%;background:" + barColor(v) + '"></i></span>';
    }).join("") + "</span>";
  }
  function rankMove(m) {
    if (m > 0) return '<span class="mv up">▲' + m + "</span>";
    if (m < 0) return '<span class="mv down">▼' + Math.abs(m) + "</span>";
    return '<span class="mv same">–</span>';
  }
  function rankingRows(ranking, resources, meId, limit, selId, noDelta) {
    var list = limit ? ranking.slice(0, limit) : ranking;
    return list.map(function (p) {
      var d = p.lastDelta || 0;
      return '<li class="rank-li"><button type="button" class="rank-row' + (p.playerId === meId ? " me" : "") + (p.playerId === selId ? " sel" : "") + '" data-pid="' + esc(p.playerId) + '">' +
        '<span class="pos">' + p.rank + "</span>" +
        avatarHtml(p.avatar, "sm", false) +
        '<span class="nm">' + esc(p.avatar && p.avatar.name) + (p.playerId === meId ? ' <small>tú</small>' : "") + "</span>" +
        miniBars(resources, p.resources) +
        rankMove(p.rankMove || 0) +
        '<span class="sc">' + p.score + (d && !noDelta ? '<small class="' + (d > 0 ? "pos" : "neg") + '">' + (d > 0 ? "+" : "") + d + "</small>" : "") + "</span>" +
        "</button></li>";
    }).join("");
  }
  var PLACE = ["1.er lugar", "2.º lugar", "3.er lugar"];
  // Panel de detalle de un jugador (podio final): barras, grado y sus decisiones ronda a ronda
  function playerDetail(p, total, resources, isMe, rounds) {
    var dg = p.diagnosis || { grade: "B", title: "" };
    var medal = p.rank <= 3 ? " m" + p.rank : "";
    var bars = resources.map(function (res) {
      var v = p.resources[res.id];
      return '<div class="final-bar"><span>' + esc(res.label) + '</span><div class="res-track"><div class="res-fill" style="width:' + v + "%;background:" + barColor(v) + '"></div></div><span class="num">' + v + "</span></div>";
    }).join("");
    // Decisiones ronda a ronda: resumen de veredictos + una fila desplegable por ronda
    var VK = { "Óptima": "best", "Aceptable": "ok", "Riesgosa": "risk", "Alto riesgo": "danger" };
    var ORDER = ["Óptima", "Aceptable", "Riesgosa", "Alto riesgo"];
    var counts = {};
    (p.history || []).forEach(function (h) { var k = h.archetype || "Sin decisión"; counts[k] = (counts[k] || 0) + 1; });
    var sum = ORDER.concat(["Sin decisión"]).filter(function (k) { return counts[k]; }).map(function (k) {
      return '<span class="hx-sum-i v-' + (VK[k] || "none") + '"><b>' + counts[k] + "</b>" + esc(k) + "</span>";
    }).join("");
    var hist = (p.history || []).map(function (h) {
      var rd = rounds && rounds[h.round];
      var opt = rd && h.option != null ? rd.options[h.option] : null;
      var vk = VK[h.archetype] || "none";
      var fx = opt ? (resources || []).map(function (res) {
        var v = Number((opt.effects || {})[res.id]) || 0;
        return '<span class="hx-fx ' + (v < 0 ? "dn" : v > 0 ? "up" : "eq") + '">' + esc(res.label) + " <b>" + (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v) + "</b></span>";
      }).join("") : "";
      return '<li><details class="hx v-' + vk + '" data-r="' + h.round + '">' +
        '<summary><span class="hx-n">' + (h.round + 1) + "</span>" +
        '<span class="hx-t">' + esc((rd && rd.title) || h.label || "Ronda " + (h.round + 1)) + "</span>" +
        (h.auto ? '<span class="hist-auto" title="No eligió a tiempo: se eligió al azar">azar</span>' : "") +
        '<span class="hx-v">' + esc(h.archetype || "Sin decisión") + '</span><span class="hx-chev" aria-hidden="true"></span></summary>' +
        '<div class="hx-body">' +
          (h.label ? '<p class="hx-pick"><span>Elegiste</span>' + esc(h.label) + "</p>" : '<p class="hx-pick">Se acabó el tiempo sin elegir: las barras no cambiaron.</p>') +
          (opt && opt.feedback ? '<p class="hx-why">' + esc(opt.feedback) + "</p>" : "") +
          (fx ? '<div class="hx-fxs">' + fx + "</div>" : "") +
        "</div></details></li>";
    }).join("");
    return '<div class="detail-head' + medal + '">' +
      '<span class="detail-av">' + avatarHtml(p.avatar, "xl") + "</span>" +
      '<div class="detail-id">' +
        '<span class="detail-kicker">' + (PLACE[p.rank - 1] || p.rank + ".º lugar") + " · de " + total + "</span>" +
        '<div class="detail-name">' + esc(p.avatar && p.avatar.name) + (isMe ? " <small>tú</small>" : "") + "</div>" +
        '<div class="detail-meta"><span class="num detail-score">' + p.score + "<small>pts</small></span>" +
        '<span class="grade ' + gradeCls(dg.grade) + '">' + esc(dg.grade) + " · " + esc(dg.title) + "</span></div>" +
      "</div>" +
      '<span class="medal num">' + p.rank + "</span></div>" +
      '<div class="final-bars">' + bars + "</div>" +
      (hist ? '<div class="hx-wrap"><div class="hx-head"><span class="hx-title">Decisiones</span><span class="hx-sum">' + sum + "</span></div>" +
        '<ol class="hx-list">' + hist + "</ol></div>" : "");
  }
  // Repinta un panel sin cerrar las rondas que la persona dejó abiertas
  function setKeepOpen(host, html, sameKey) {
    var open = host.getAttribute("data-open-key") === sameKey
      ? Array.prototype.map.call(host.querySelectorAll("details[open]"), function (d) { return d.getAttribute("data-r"); }) : [];
    host.innerHTML = html;
    host.setAttribute("data-open-key", sameKey);
    open.forEach(function (r) { var d = host.querySelector('details[data-r="' + r + '"]'); if (d) d.open = true; });
  }
  // Podio: 2.º · 1.º · 3.º sobre bloques de medalla, con foco y confeti
  function podiumHtml(ranking, selId, meId) {
    var pods = ranking.slice(0, 3).map(function (p, i) {
      var dg = p.diagnosis || { grade: "" };
      return '<button type="button" class="pod p' + (i + 1) + (p.playerId === selId ? " sel" : "") + (p.playerId === meId ? " me" : "") +
        '" data-pid="' + esc(p.playerId) + '" aria-label="Ver resultado de ' + esc(p.avatar.name) + ", " + PLACE[i] + '">' +
        '<span class="pod-av">' + avatarHtml(p.avatar, "", true) + "</span>" +
        '<span class="pod-name">' + esc(p.avatar.name) + (p.playerId === meId ? " <small>tú</small>" : "") + "</span>" +
        '<span class="pod-pts num">' + p.score + "<small>pts · " + esc(dg.grade) + "</small></span>" +
        '<span class="pod-block"><b class="num">' + (i + 1) + "</b></span></button>";
    }).join("");
    return '<span class="spot" aria-hidden="true"></span>' + confettiHtml(26) + pods;
  }
  function confettiHtml(n) {
    var cols = ["var(--o1)", "var(--o2)", "var(--o3)", "var(--o4)", "var(--ok)", "#FFD23F"];
    var out = "";
    for (var i = 0; i < n; i++) {
      var x = (i * 37 + 11) % 100, d = (i * 0.29) % 3.4, dur = 3.2 + (i % 5) * 0.55, rot = (i * 47) % 360;
      out += '<i style="left:' + x + "%;background:" + cols[i % cols.length] + ";animation-delay:" + d.toFixed(2) + "s;animation-duration:" + dur.toFixed(2) + "s;--r:" + rot + 'deg"></i>';
    }
    return '<span class="confetti" aria-hidden="true">' + out + "</span>";
  }
  function awardsHtml(awards) {
    return (awards || []).map(function (a) {
      return '<div class="award"><span class="award-ico" aria-hidden="true">' + a.icon + '</span><div class="award-body"><div class="award-title">' + esc(a.title) +
        '</div><div class="award-win">' + esc(a.winnerName) + '</div></div><span class="award-val num">' + esc(String(a.value).replace("/100", "")) + "</span></div>";
    }).join("");
  }
  // Reloj activo de la sala: tiempo para decidir o cuenta a la siguiente ronda. Congelado si está en pausa.
  function clockInfo(s, now) {
    if (!s) return null;
    var at = s.paused && s.pausedAt ? s.pausedAt : now;
    if (s.phase === "DECISION" && s.roundEndsAt) {
      var limit = ((s.round && s.round.timeLimit) || 25) * 1000;
      return { kind: "decision", left: Math.max(0, s.roundEndsAt - at), total: limit, paused: !!s.paused };
    }
    if (s.phase === "REVEAL") {
      if (s.nextAt) return { kind: "next", left: Math.max(0, s.nextAt - at), total: s.revealMs || 6000, paused: !!s.paused, last: s.roundIndex + 1 >= s.totalRounds };
      return { kind: "manual", left: 0, total: 1, paused: !!s.paused, last: s.roundIndex + 1 >= s.totalRounds };
    }
    return null;
  }
  // Tarjetas de la revelación: enfoque, explicación, efecto por barra y % de la sala
  function revealHtml(o, resources, d) {
    var fx = (resources || []).map(function (r) {
      var v = Number((o.effects || {})[r.id]) || 0;
      var meta = E.RESOURCE_META[r.id] || { short: r.id.slice(0, 3).toUpperCase() };
      var cls = v > 0 ? "pos" : v < 0 ? "neg" : "neu";
      return '<span class="fx ' + cls + '"><small>' + meta.short + "</small><b>" + (v > 0 ? "+" : "") + v + '</b><i style="--w:' + Math.min(100, Math.abs(v) * 4) + '%"></i></span>';
    }).join("");
    return '<span class="rv-head"><span class="opt-arch">' + esc(o.archetype || "") + '</span><span class="rv-pct">' + d.pct + "<small>%</small></span></span>" +
      '<span class="rv-fb">' + esc(o.feedback || "") + "</span>" +
      '<span class="fx-row">' + fx + "</span>" +
      '<span class="dist"><span class="dist-track"><i style="width:' + d.pct + '%"></i></span><span class="dist-n">' + d.count + (d.count === 1 ? " persona" : " personas") + "</span></span>";
  }
  function toast(msg) {
    var t = document.createElement("div");
    t.className = "toast";
    t.setAttribute("role", "status");
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2300);
  }
  function loadDeck() {
    return fetch("./data/scenarios.json", { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("fetch"); return r.json(); })
      .catch(function () {
        if (root.QAFORGE_SCENARIOS) return root.QAFORGE_SCENARIOS;
        throw new Error("No se pudo cargar scenarios.json");
      });
  }

  root.ArenaClient = {
    API_BASE: API_BASE, ROOM: ROOM, qs: qs,
    canTryServer: canTryServer, storedId: storedId,
    ArenaSocket: ArenaSocket, LocalRoom: LocalRoom,
    OPTION_STYLES: OPTION_STYLES,
    esc: esc, barColor: barColor, gradeCls: gradeCls, avatarHtml: avatarHtml,
    deltaChips: deltaChips, miniBars: miniBars, rankMove: rankMove, rankingRows: rankingRows,
    toast: toast, loadDeck: loadDeck, playerDetail: playerDetail,
    clockInfo: clockInfo, revealHtml: revealHtml, setKeepOpen: setKeepOpen, podiumHtml: podiumHtml, awardsHtml: awardsHtml
  };
})(window);
