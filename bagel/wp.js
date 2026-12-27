// Bagel kazanma olasılığı ve maçı belirleyen anlar.
// Puan geçmişi saatteki motorla (racket-app/source/Match.mc) aynı kurallarla yeniden oynatılır; her puandan önce
// maçı kazanma olasılığı, iki takımın kendi servisinde puan kazanma oranından (maçın kendi istatistiği, öncülle
// yumuşatılmış) Markov zinciriyle hesaplanır. Saatten veri yalnızca adresin # kısmında gelir.
var BagelWP = (function () {
  'use strict';
  function goldenAt(cf) { return [99, 1, 2, 3][cf[3]] || 99; }
  function need(cf) { return cf[1] === 0 ? 0 : Math.floor(cf[1] / 2) + 1; }

  // Motorun aynısı: her puandan önceki durum + son durum
  function replay(G, cf, first) {
    var st = { sets: [0, 0], games: [0, 0], pts: [0, 0], tb: 0, tbStart: 0, deuces: 0, played: 0, winner: -1 };
    var gA = goldenAt(cf), out = [];
    function server() {
      if (st.tb > 0) { var n = st.pts[0] + st.pts[1]; return (Math.floor((n + 1) / 2) % 2 === 0) ? st.tbStart : 1 - st.tbStart; }
      return (first + st.played) % 2;
    }
    function gamePoint(t) {
      var o = 1 - t, p = st.pts;
      if (st.tb > 0) return p[t] + 1 >= st.tb && p[t] + 1 - p[o] >= 2;
      if (p[t] >= 3 && p[o] >= 3) { if (p[t] > p[o]) return true; return p[t] === p[o] && st.deuces >= gA; }
      return p[t] >= 3;
    }
    function stake(t) {
      if (st.winner >= 0 || !gamePoint(t)) return 0;
      var g = st.games, now = st.tb > 0 || (g[t] + 1 >= cf[2] && g[t] + 1 - g[1 - t] >= 2);
      if (now) { var n = need(cf); return (n > 0 && st.sets[t] + 1 >= n) ? 3 : 2; }
      return 1;
    }
    function setWon(w) {
      st.sets[w]++; st.games = [0, 0];
      var n = need(cf);
      if (n > 0 && st.sets[w] >= n) { st.winner = w; return; }
      if (cf[4] === 1 && n > 1 && st.sets[0] === n - 1 && st.sets[1] === n - 1) { st.tb = 10; st.tbStart = (first + st.played) % 2; }
    }
    function gameWon(w) {
      var o = 1 - w, was = st.tb;
      st.pts = [0, 0]; st.deuces = 0; st.played++; st.tb = 0;
      if (was === 10) setWon(w);
      else if (was > 0) { st.games[w]++; setWon(w); }
      else {
        st.games[w]++;
        var g = cf[2];
        if (st.games[w] >= g && st.games[w] - st.games[o] >= 2) setWon(w);
        else if (st.games[0] === g && st.games[1] === g) { st.tb = 7; st.tbStart = server(); }
      }
    }
    function snap() {
      return { sets: st.sets.slice(), games: st.games.slice(), pts: st.pts.slice(), tb: st.tb, tbStart: st.tbStart,
        deuces: st.deuces, played: st.played, srv: server(), stake: [stake(0), stake(1)],
        dec: st.tb === 0 && st.winner < 0 && st.pts[0] === 3 && st.pts[1] === 3 && st.deuces >= gA && gA < 99, winner: st.winner };
    }
    for (var i = 0; i < G.length; i++) {
      out.push(snap());
      if (st.winner >= 0) break;
      var w = G[i] ? 0 : 1, o = 1 - w;
      st.pts[w]++;
      if (st.tb > 0) { if (st.pts[w] >= st.tb && st.pts[w] - st.pts[o] >= 2) gameWon(w); continue; }
      if (st.pts[0] >= 3 && st.pts[1] >= 3) {
        if (st.pts[0] === st.pts[1]) { st.deuces++; st.pts = [3, 3]; }
        else if (st.deuces >= gA || st.pts[w] - st.pts[o] >= 2) gameWon(w);
      } else if (st.pts[w] >= 4) gameWon(w);
    }
    out.push(snap());
    return out;
  }

  // p0: siz servisteyken puan kazanma, p1: rakip servisteyken sizin puan kazanmanız
  function model(cf, p0, p1) {
    var gA = goldenAt(cf), memo = {};
    function pt(s) { return s === 0 ? p0 : p1; }
    function gp(a, b, d, p) {
      var k = 'g' + a + ',' + b + ',' + d + ',' + p;
      if (k in memo) return memo[k];
      return (memo[k] = p * gnext(a + 1, b, d, p) + (1 - p) * gnext(a, b + 1, d, p));
    }
    function gnext(a, b, d, p) {
      if (a >= 3 && b >= 3) {
        if (a === b) { d++; if (d >= 8 && gA > 8) return p * p / (p * p + (1 - p) * (1 - p)); return gp(3, 3, d, p); }
        if (d >= gA || Math.abs(a - b) >= 2) return a > b ? 1 : 0;
        return gp(a, b, d, p);
      }
      if (a >= 4) return 1; if (b >= 4) return 0;
      return gp(a, b, d, p);
    }
    function tb(a, b, T, s0) {
      if (a >= T && a - b >= 2) return 1; if (b >= T && b - a >= 2) return 0;
      var k = 't' + a + ',' + b + ',' + T + ',' + s0;
      if (k in memo) return memo[k];
      if (a === b && a >= T + 2) { var w2 = p0 * p1, l2 = (1 - p0) * (1 - p1); return (memo[k] = w2 / (w2 + l2)); }
      var n = a + b, s = (Math.floor((n + 1) / 2) % 2 === 0) ? s0 : 1 - s0, p = pt(s);
      return (memo[k] = p * tb(a + 1, b, T, s0) + (1 - p) * tb(a, b + 1, T, s0));
    }
    var hold = gp(0, 0, 0, p0), brk = gp(0, 0, 0, p1), G = cf[2];
    function setp(g0, g1, s) {
      if (g0 >= G && g0 - g1 >= 2) return 1; if (g1 >= G && g1 - g0 >= 2) return 0;
      if (g0 === G && g1 === G) return tb(0, 0, 7, s);
      var k = 's' + g0 + ',' + g1 + ',' + s;
      if (k in memo) return memo[k];
      var gw = s === 0 ? hold : brk;
      return (memo[k] = gw * setp(g0 + 1, g1, 1 - s) + (1 - gw) * setp(g0, g1 + 1, 1 - s));
    }
    var setAvg = (setp(0, 0, 0) + setp(0, 0, 1)) / 2, n = need(cf);
    function match(s0, s1) {
      if (n === 0) return s0 > s1 ? 1 : 0;
      if (s0 >= n) return 1; if (s1 >= n) return 0;
      if (cf[4] === 1 && n > 1 && s0 === n - 1 && s1 === n - 1) return (tb(0, 0, 10, 0) + tb(0, 0, 10, 1)) / 2;
      return setAvg * match(s0 + 1, s1) + (1 - setAvg) * match(s0, s1 + 1);
    }
    return function (st) {
      if (st.winner >= 0) return st.winner === 0 ? 1 : 0;
      var s0 = st.sets[0], s1 = st.sets[1], Mw = match(s0 + 1, s1), Ml = match(s0, s1 + 1);
      if (n === 0) { Mw = 1; Ml = 0; }
      if (st.tb === 10) return tb(st.pts[0], st.pts[1], 10, st.tbStart);
      if (st.tb > 0) { var t = tb(st.pts[0], st.pts[1], st.tb, st.tbStart); return t * Mw + (1 - t) * Ml; }
      var p = pt(st.srv), gw;
      if (st.pts[0] >= 3 && st.pts[1] >= 3 && st.pts[0] === st.pts[1]) gw = gp(3, 3, st.deuces, p);
      else gw = gp(st.pts[0], st.pts[1], st.deuces, p);
      var ns = 1 - st.srv, a = setp(st.games[0] + 1, st.games[1], ns), b = setp(st.games[0], st.games[1] + 1, ns);
      var ps = gw * a + (1 - gw) * b;
      return ps * Mw + (1 - ps) * Ml;
    };
  }

  // sv: [siz servisinizde kazanılan, oynanan], rt: [rakip servisinde sizin kazandığınız, oynanan]
  function curve(G, cf, first, sv, rt, sport) {
    var pr = sport === 1 ? 0.62 : 0.60, k = 24;
    var p0 = ((sv[0] || 0) + k * pr) / ((sv[1] || 0) + k);
    var p1 = ((rt[0] || 0) + k * (1 - pr)) / ((rt[1] || 0) + k);
    var S = replay(G, cf, first), f = model(cf, p0, p1);
    return { states: S, p: S.map(f) };
  }

  // En büyük üç olasılık değişimi (zaman sırasıyla)
  function moments(c, G) {
    var d = [];
    for (var i = 0; i + 1 < c.p.length && i < G.length; i++) d.push({ i: i, d: c.p[i + 1] - c.p[i], st: c.states[i], won: G[i] === 1 });
    return d.sort(function (a, b) { return Math.abs(b.d) - Math.abs(a.d); }).slice(0, 3).sort(function (a, b) { return a.i - b.i; });
  }

  function ptText(st, t) {
    if (st.tb > 0) return String(st.pts[t]);
    return st.pts[t] >= 4 ? 'AD' : ['0', '15', '30', '40'][st.pts[t]];
  }

  // Anın türü: 'bpSaved' 'broke' 'broken' 'bpMissed' 'spWon' 'spSaved' 'spLost' 'spMissed' 'mpWon' 'mpSaved' 'mpLost' 'mpMissed' 'decWon' 'decLost' 'won' 'lost'
  function kind(m) {
    var st = m.st, w = m.won, su = st.stake[0], sr = st.stake[1];
    if (st.dec && su < 2 && sr < 2) return w ? 'decWon' : 'decLost';
    var mine = su > 0 && su >= sr, theirs = sr > 0 && sr > su, v = mine ? su : sr;
    if (mine || theirs) {
      var bp = v === 1 && st.tb === 0;
      if (bp) {
        if (mine && st.srv === 1) return w ? 'broke' : 'bpMissed';
        if (theirs && st.srv === 0) return w ? 'bpSaved' : 'broken';
      }
      if (v >= 2) { var p = v === 3 ? 'mp' : 'sp'; return mine ? (w ? p + 'Won' : p + 'Missed') : (w ? p + 'Saved' : p + 'Lost'); }
    }
    return w ? 'won' : 'lost';
  }

  return { replay: replay, curve: curve, moments: moments, ptText: ptText, kind: kind };
})();
if (typeof module !== 'undefined') module.exports = BagelWP;
