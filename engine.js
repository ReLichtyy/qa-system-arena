// Motor compartido — QA System Arena (ISW-622 UTN)
// Sin dependencias externas · Funciona en GitHub Pages (con Bots) y conectado a Cloudflare Workers.

(function (root) {
  "use strict";

  var RESOURCE_META = {
    calidad: { label: "Calidad", short: "CAL", icon: "🎯", crisis: "Caída en Producción" },
    velocidad: { label: "Velocidad", short: "VEL", icon: "⚡", crisis: "Deadline Incumplido" },
    recursos: { label: "Recursos", short: "REC", icon: "💰", crisis: "Bancarrota de QA" },
    reputacion: { label: "Reputación", short: "REP", icon: "🛡️", crisis: "Crisis de Reputación" }
  };

  function clamp(v, min, max) {
    return Math.max(min == null ? 0 : min, Math.min(max == null ? 100 : max, v));
  }

  function createResources(defs) {
    var obj = {};
    (defs || []).forEach(function (r) {
      obj[r.id] = clamp(r.initial != null ? r.initial : 55, 0, 100);
    });
    return obj;
  }

  function sumResources(res) {
    return Object.keys(res).reduce(function (acc, k) { return acc + (res[k] || 0); }, 0);
  }

  function minMaxResources(res) {
    var vals = Object.keys(res).map(function (k) { return res[k] || 0; });
    return {
      min: vals.length ? Math.min.apply(null, vals) : 0,
      max: vals.length ? Math.max.apply(null, vals) : 0
    };
  }

  function calcBalanceBonus(res) {
    var mm = minMaxResources(res);
    var gap = mm.max - mm.min;
    if (mm.min >= 55) return Math.max(0, Math.round(250 - gap * 5));
    if (mm.min >= 40) return Math.max(0, Math.round(120 - gap * 3));
    if (mm.min >= 25) return Math.max(0, Math.round(45 - gap));
    return 0;
  }

  function calcNetImpact(effects) {
    return Object.keys(effects || {}).reduce(function (acc, k) {
      return acc + (Number(effects[k]) || 0);
    }, 0);
  }

  function calcSpeedBonus(effects, timeLeftSec, timeLimitSec) {
    if (!timeLimitSec || timeLeftSec <= 0) return 0;
    // Solo premia velocidad cuando la decisión tiene impacto neto >= 0 (evita clics al azar)
    if (calcNetImpact(effects) < 0) return 0;
    var ratio = clamp(timeLeftSec / timeLimitSec, 0, 1);
    return Math.round(50 * ratio);
  }

  function calcSystemScore(res, speedTotal, penaltyTotal) {
    var raw = sumResources(res) * 5;
    var balance = calcBalanceBonus(res);
    return Math.max(0, Math.round(raw + balance + (speedTotal || 0) - (penaltyTotal || 0)));
  }

  function getGrade(score, res) {
    var mm = minMaxResources(res);
    if (score >= 1700 && mm.min >= 55) return { code: "S+", label: "Production Ready", cls: "grade-s" };
    if (score >= 1350 && mm.min >= 35) return { code: "A", label: "Arquitectura Sólida", cls: "grade-a" };
    if (score >= 1000) return { code: "B", label: "Con Deuda Técnica", cls: "grade-b" };
    return { code: "C", label: "Sistema en Crisis", cls: "grade-c" };
  }

  // Aplica efectos de una opción a un participante (jugador o bot) y registra incidentes críticos
  function applyChoice(participant, option, timeLeftSec, timeLimitSec) {
    var effects = option.effects || {};
    var deltas = {};
    var newCrises = [];

    Object.keys(participant.resources).forEach(function (k) {
      var d = Number(effects[k]) || 0;
      deltas[k] = d;
      var before = participant.resources[k];
      var after = clamp(before + d, 0, 100);
      participant.resources[k] = after;
      if (after === 0 && !participant.crises[k]) {
        participant.crises[k] = true;
        participant.penalties += 200;
        newCrises.push({
          resource: k,
          title: (RESOURCE_META[k] && RESOURCE_META[k].crisis) || ("Crisis en " + k)
        });
      }
    });

    var speedPts = calcSpeedBonus(effects, timeLeftSec, timeLimitSec);
    participant.speedBonus += speedPts;

    var prevScore = participant.score;
    participant.score = calcSystemScore(participant.resources, participant.speedBonus, participant.penalties);
    participant.lastDelta = participant.score - prevScore;
    participant.lastSpeedPts = speedPts;
    participant.lastChoiceLabel = option.label;
    participant.lastArchetype = option.archetype || "";
    participant.grade = getGrade(participant.score, participant.resources);

    return {
      deltas: deltas,
      speedPts: speedPts,
      scoreDelta: participant.lastDelta,
      newCrises: newCrises
    };
  }

  // Elección inteligente de bots según su personalidad y estado actual de barras
  function pickBotOption(bot, round) {
    var opts = round.options || [];
    var weights = opts.map(function (opt, idx) {
      var e = opt.effects || {};
      var w = 10;
      if (bot.strategy === "balanced") {
        w += calcNetImpact(e) * 1.4;
        // Evita hundir barras que estén bajas
        Object.keys(bot.resources).forEach(function (k) {
          if (bot.resources[k] < 45 && (e[k] || 0) < 0) w += (e[k] || 0) * 1.5;
        });
      } else if (bot.strategy === "speed") {
        w += (e.velocidad || 0) * 2.2 + (e.recursos || 0) * 0.7;
      } else if (bot.strategy === "cheap") {
        w += (e.recursos || 0) * 2.4 + (e.velocidad || 0) * 0.6;
      } else if (bot.strategy === "overengineer") {
        w += (e.calidad || 0) * 2.1 + (e.reputacion || 0) * 1.3;
      } else if (bot.strategy === "reputation") {
        w += (e.reputacion || 0) * 2.2 + (e.calidad || 0) * 1.2;
      }
      // Pequeña variación aleatoria para que cada partida se sienta distinta
      w += (Math.random() * 14) - 7;
      return { idx: idx, w: w };
    });

    weights.sort(function (a, b) { return b.w - a.w; });
    var pickedIdx = weights[0].idx;
    var limit = round.timeLimit || 25;
    var used = Math.max(4, Math.min(limit - 2, Math.round(5 + Math.random() * (limit * 0.55))));
    return {
      optionIndex: pickedIdx,
      option: opts[pickedIdx],
      timeLeftSec: limit - used
    };
  }

  function rankParticipants(list) {
    var sorted = list.slice().sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return sumResources(b.resources) - sumResources(a.resources);
    });
    sorted.forEach(function (p, i) {
      var newRank = i + 1;
      p.rankMove = p.rank ? (p.rank - newRank) : 0;
      p.rank = newRank;
    });
    return sorted;
  }

  function computeAwards(rankedList) {
    if (!rankedList || !rankedList.length) return [];
    function bestBy(key) {
      return rankedList.slice().sort(function (a, b) {
        if ((b.resources[key] || 0) !== (a.resources[key] || 0)) {
          return (b.resources[key] || 0) - (a.resources[key] || 0);
        }
        return b.score - a.score;
      })[0];
    }
    var q = bestBy("calidad");
    var v = bestBy("velocidad");
    var r = bestBy("recursos");
    var rep = bestBy("reputacion");
    return [
      { id: "calidad", icon: "🎯", title: "Máxima Calidad", winner: q.name, value: q.resources.calidad + "/100" },
      { id: "velocidad", icon: "⚡", title: "Entrega más Rápida", winner: v.name, value: v.resources.velocidad + "/100" },
      { id: "recursos", icon: "💰", title: "Más Rentable", winner: r.name, value: r.resources.recursos + "/100" },
      { id: "reputacion", icon: "🛡️", title: "Mayor Reputación", winner: rep.name, value: rep.resources.reputacion + "/100" }
    ];
  }

  root.QAArenaEngine = {
    RESOURCE_META: RESOURCE_META,
    clamp: clamp,
    createResources: createResources,
    sumResources: sumResources,
    minMaxResources: minMaxResources,
    calcBalanceBonus: calcBalanceBonus,
    calcNetImpact: calcNetImpact,
    calcSpeedBonus: calcSpeedBonus,
    calcSystemScore: calcSystemScore,
    getGrade: getGrade,
    applyChoice: applyChoice,
    pickBotOption: pickBotOption,
    rankParticipants: rankParticipants,
    computeAwards: computeAwards
  };
})(window);
