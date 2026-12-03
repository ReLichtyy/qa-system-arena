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
  ArenaSocket.prototype.now = function () { return Date.now() + this.clockOffset; };

  // ==================== LocalRoom (práctica con bots) ====================
  var BOT_LOOKS = [
    { body: "bot", color: "#22C3E6", eyes: "visor", hat: "antenna", badge: "AI" },
    { body: "cloud", color: "#FFB020", eyes: "happy", hat: "cap", badge: "DEV" },
    { body: "chip", color: "#3DDC97", eyes: "dots", hat: "none", badge: "OPS" },
    { body: "bug", color: "#9B7BFF", eyes: "glasses", hat: "crown", badge: "QA" },
    { body: "server", color: "#FF7A45", eyes: "wink", hat: "headset", badge: "SEC" }
  ];

  function LocalRoom(deck, onState) {
    this.deck = deck;
    this.onState = onState;
    this.phase = "LOBBY";
    this.roundIndex = 0;
    this.roundStartedAt = 0;
    this.roundEndsAt = 0;
    this.votes = {};
    this.players = [];
    this.timer = null;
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
    this.phase = "DECISION";
    this.roundIndex = idx;
    this.votes = {};
    this.roundStartedAt = Date.now();
    this.roundEndsAt = this.roundStartedAt + (r.timeLimit || 25) * 1000;
    this.players.forEach(function (p) { p.lastChoice = null; p.lastDelta = 0; p.lastSpeedPts = 0; p.lastCrises = []; });
    clearTimeout(this.timer);
    (this.botTimers || []).forEach(clearTimeout);
    this.botTimers = [];
    var limit = r.timeLimit || 25;
    // Cada bot "piensa" su propio tiempo y vota durante el conteo
    this.players.forEach(function (p) {
      if (p.playerId === self.you) return;
      var pick = E.pickBotOption(p, r);
      var waitMs = Math.max(1500, (limit - pick.timeLeftSec) * 1000);
      self.botTimers.push(setTimeout(function () {
        if (self.phase !== "DECISION" || self.roundIndex !== idx) return;
        self.votes[p.playerId] = { optionIndex: pick.optionIndex, timeLeftSec: Math.max(0, (self.roundEndsAt - Date.now()) / 1000) };
        self.afterVote();
      }, waitMs));
    });
    this.timer = setTimeout(function () { self.resolve(); }, this.roundEndsAt - Date.now());
    this.emit();
  };
  LocalRoom.prototype.afterVote = function () {
    var self = this;
    var all = this.players.every(function (p) { return !!self.votes[p.playerId]; });
    if (all) {
      var endsAt = Math.min(this.roundEndsAt, Date.now() + 3000);
      if (endsAt < this.roundEndsAt) {
        this.roundEndsAt = endsAt;
        clearTimeout(this.timer);
        this.timer = setTimeout(function () { self.resolve(); }, endsAt - Date.now());
      }
    }
    this.emit();
  };
  LocalRoom.prototype.vote = function (optionIndex) {
    if (this.phase !== "DECISION" || this.votes[this.you]) return;
    var self = this;
    this.votes[this.you] = { optionIndex: optionIndex, timeLeftSec: Math.max(0, (this.roundEndsAt - Date.now()) / 1000) };
    this.afterVote();
  };
  LocalRoom.prototype.resolve = function () {
    if (this.phase !== "DECISION") return;
    clearTimeout(this.timer);
    (this.botTimers || []).forEach(clearTimeout);
    var self = this;
    var r = this.deck.rounds[this.roundIndex];
    // Si el tiempo se acaba sin que votes, los bots igual juegan
    this.players.forEach(function (p) {
      if (p.playerId !== self.you && !self.votes[p.playerId]) {
        var pick = E.pickBotOption(p, r);
        self.votes[p.playerId] = { optionIndex: pick.optionIndex, timeLeftSec: pick.timeLeftSec };
      }
    });
    this.players.forEach(function (p) {
      var v = self.votes[p.playerId];
      if (!v) { p.lastDelta = 0; p.lastChoice = null; p.lastSpeedPts = 0; p.lastCrises = []; p.rankMove = 0; return; }
      var res = E.applyChoice(p, r.options[v.optionIndex], v.timeLeftSec, r.timeLimit || 25);
      p.lastChoice = v.optionIndex;
      p.history[self.roundIndex] = v.optionIndex;
      p.lastSpeedPts = res.speedPts;
      p.lastCrises = res.newCrises.map(function (c) { return c.title; });
    });
    E.rankParticipants(this.players);
    this.phase = "REVEAL";
    this.roundEndsAt = 0;
    this.emit();
  };
  LocalRoom.prototype.next = function () {
    if (this.phase !== "REVEAL") return;
    if (this.roundIndex + 1 >= this.deck.rounds.length) { this.phase = "FINISHED"; this.emit(); }
    else this.startRound(this.roundIndex + 1);
  };
  LocalRoom.prototype.reset = function () {
    clearTimeout(this.timer);
    this.phase = "LOBBY";
    this.roundIndex = 0;
    this.votes = {};
    this.emit();
  };
  LocalRoom.prototype.emit = function () {
    var self = this;
    var r = this.deck.rounds[this.roundIndex];
    var ranked = this.players.slice().sort(function (a, b) { return a.rank - b.rank; });
    var reveal = this.phase === "REVEAL";
    var distribution = null;
    if (reveal) {
      var counts = r.options.map(function () { return 0; });
      var total = 0;
      Object.keys(this.votes).forEach(function (k) { counts[self.votes[k].optionIndex]++; total++; });
      distribution = counts.map(function (c) { return { count: c, pct: total ? Math.round(c / total * 100) : 0 }; });
    }
    var ranking = ranked.map(function (p) {
      var g = E.getGrade(p.score, p.resources);
      return {
        playerId: p.playerId, avatar: p.avatar, isHost: false, connected: true,
        resources: Object.assign({}, p.resources), score: p.score, lastDelta: p.lastDelta,
        rank: p.rank, rankMove: p.rankMove, voted: !!self.votes[p.playerId],
        lastChoice: reveal ? p.lastChoice : null, lastSpeedPts: reveal ? p.lastSpeedPts : 0,
        lastCrises: reveal ? p.lastCrises : [], diagnosis: { grade: g.code, title: g.label, note: "" },
        history: self.phase === "FINISHED" ? self.deck.rounds.map(function (rd, i) {
          var o = p.history[i];
          var opt = o == null ? null : rd.options[o];
          return { round: i, tag: rd.tag, option: o == null ? null : o, label: opt ? opt.label : null, archetype: opt ? opt.archetype : null };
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
  // Panel de detalle de un jugador (podio final): barras, grado y sus decisiones ronda a ronda
  function playerDetail(p, total, resources, isMe) {
    var dg = p.diagnosis || { grade: "B", title: "" };
    var bars = resources.map(function (res) {
      var v = p.resources[res.id];
      return '<div class="final-bar"><span>' + esc(res.label) + '</span><div class="res-track"><div class="res-fill" style="width:' + v + "%;background:" + barColor(v) + '"></div></div><span class="mono">' + v + "</span></div>";
    }).join("");
    var hist = (p.history || []).map(function (h) {
      var st = h.option == null ? null : OPTION_STYLES[h.option];
      return '<li class="hist-row">' +
        '<span class="hist-n">' + (h.round + 1) + "</span>" +
        (st ? '<span class="glyph sm ' + st.cls + '">' + st.glyph + "</span>" : '<span class="glyph sm none">··</span>') +
        '<span class="hist-txt"><b>' + esc(h.archetype || "Sin decisión") + "</b> " + esc(h.label || "Se acabó el tiempo") + "</span></li>";
    }).join("");
    return '<div class="detail-head">' + avatarHtml(p.avatar, "xl") +
      '<div class="detail-id"><div class="detail-name">' + esc(p.avatar && p.avatar.name) + (isMe ? " <small>tú</small>" : "") + "</div>" +
      '<div class="detail-rank"><span class="big-rank">#' + p.rank + " <small>de " + total + "</small></span>" +
      '<span class="mono detail-score">' + p.score + " pts</span></div>" +
      '<span class="grade ' + gradeCls(dg.grade) + '">' + esc(dg.grade) + " · " + esc(dg.title) + "</span></div></div>" +
      '<div class="final-bars">' + bars + "</div>" +
      (hist ? '<ol class="hist">' + hist + "</ol>" : "");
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
    toast: toast, loadDeck: loadDeck, playerDetail: playerDetail
  };
})(window);
