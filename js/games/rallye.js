/* Kuh-Rallye: Aluna fährt, der Chat baut die Strecke zu. */
(() => {
  'use strict';
  const M = window.MUH, A = M.art, C = M.C;
  const LANES = 5, ROW = 430;                 // Abstand zweier Hindernisreihen in Streckeneinheiten
  const TOP = 318, LH = 98, CARX = 520;       // Lage der Spuren auf dem Bild
  const LEAD = 14;                            // so viele Sekunden im Voraus baut der Chat
  const laneY = (l) => TOP + LH * (l + 0.5);
  const LEVEL = {
    leicht: { v0: 380, v1: 580, sec: 60, hearts: 3, caps: [2, 1, 2], base: 0.6 },
    normal: { v0: 500, v1: 920, sec: 75, hearts: 2, caps: [3, 3, 3], base: 0.9 },
    schwer: { v0: 580, v1: 1100, sec: 80, hearts: 2, caps: [3, 3, 3], base: 0.9 },
  };
  const KIND = { heu: { dmg: 1 }, matsch: { dmg: 0.5 }, huhn: { dmg: 1 }, stier: { dmg: 1 }, eis: { dmg: 0 }, ufo: { dmg: 0 } };
  // Fürs Lenken im Testmodus: wie sehr man ein Feld meiden will
  const MEIDE = { heu: 1, matsch: 0.5, huhn: 1, stier: 1, eis: 0.45, ufo: 0.35 };
  const NEBEL = 2.1;                          // Länge einer Nebelbank in Reihen
  const NACH = [1.5, 3, 0.35];                // nach einem Treffer: Sekunden unverwundbar, dasselbe mit wenig Herzen, Bremswirkung
  const rekord = M.store.get('rallye.rekord', {}); // je Schwierigkeit und Streckenlänge, bleibt im Browser gespeichert
  const LANG = { kurz: 0.6, normal: 1, lang: 1.6 };

  /* Strecke als Raster [Reihe][Spur]. Regel für jedes Hindernis: Von jedem freien Feld führt in der
     nächsten Reihe ein freies Feld höchstens eine Spur weiter. Damit gibt es nie eine Sackgasse. */
  class Track {
    constructor(rows, caps) {
      this.caps = caps; this.last = rows - 3;
      this.rows = Array.from({ length: rows + 1 }, () => Array(LANES).fill(null));
    }
    free(r, l) { const c = this.rows[r] && this.rows[r][l]; return !c || c.kind === 'shaker'; }
    linked(r) { // jedes freie Feld in Reihe r hat einen freien Nachfolger
      if (r < 0 || r + 1 >= this.rows.length) return true;
      for (let l = 0; l < LANES; l++) if (this.free(r, l) && ![l - 1, l, l + 1].some((k) => k >= 0 && k < LANES && this.free(r + 1, k))) return false;
      return true;
    }
    put(r, l, cell) {
      if (r < 3 || r > this.last || l < 0 || l >= LANES) return false;
      const row = this.rows[r], old = row[l];
      if (old && (old.user || old.kind === 'shaker')) return false;
      if (cell.kind === 'shaker') {
        // Abstand halten. Ein Shaker aus dem Chat ersetzt vorgebaute in der Nähe, sonst gäbe es mit viel Chat viel mehr davon
        const near = [];
        for (let i = Math.max(0, r - 14); i <= Math.min(this.last, r + 14); i++) this.rows[i].forEach((c, k) => { if (c && c.kind === 'shaker' && !c.state) near.push([i, k, c]); });
        if (near.some(([, , c]) => c.user || !cell.user)) return false;
        for (const [i, k] of near) this.rows[i][k] = null;
        row[l] = cell; return true;
      }
      let drop = -1;
      if (!old && row.filter((c) => c && c.kind !== 'shaker').length >= this.caps[r % this.caps.length]) {
        drop = cell.user ? row.findIndex((c) => c && !c.user && c.kind !== 'shaker') : -1; // Chat verdrängt Vorgebautes
        if (drop < 0) return false;
      }
      const dropped = drop >= 0 ? row[drop] : null;
      if (dropped) row[drop] = null;
      row[l] = cell;
      if (this.linked(r - 1) && this.linked(r)) return true;
      row[l] = old; if (dropped) row[drop] = dropped;
      return false;
    }
    // Erste passende Reihe ab from in dieser Spur
    place(from, l, cell, reach = 12) {
      for (let r = from; r < from + reach; r++) if (this.put(r, l, cell)) return r;
      return -1;
    }
  }

  /* ---------- Bilder ---------- */
  const hay = (g, x, y, s = 1) => {
    g.save(); g.translate(x, y); g.scale(s, s);
    A.box(g, -38, -30, 76, 60, 14, '#ffd35c', 4.5);
    g.strokeStyle = '#d99a2b'; g.lineWidth = 3.5; g.beginPath();
    for (const [a, b, c, d] of [[-26, -14, -12, -18], [-4, -8, 12, -13], [16, 2, 28, -3], [-28, 8, -14, 3], [-6, 16, 10, 11]]) { g.moveTo(a, b); g.lineTo(c, d); }
    g.stroke();
    g.strokeStyle = C.rose; g.lineWidth = 6; g.beginPath(); g.moveTo(-17, -28); g.lineTo(-17, 28); g.moveTo(17, -28); g.lineTo(17, 28); g.stroke();
    g.restore();
  };
  const mud = (g, x, y, s = 1, t = 0) => {
    g.save(); g.translate(x, y); g.scale(s, s);
    for (const [line, f] of [[7, C.ink], [0, '#9a6748']]) for (const [dx, dy, rx, ry] of [[0, 4, 42, 20], [-24, -6, 20, 13], [22, -5, 22, 14]]) { if (line) A.blob(g, dx, dy, rx + 3, ry + 3, f); else A.blob(g, dx, dy, rx, ry, f); }
    A.blob(g, -12, -3, 14, 5, '#bd8a68'); A.blob(g, 17, 8, 5 + Math.sin(t * 5) * 2, 4 + Math.sin(t * 5) * 1.5, '#bd8a68');
    g.restore();
  };
  const hen = (g, x, y, s = 1, t = 0) => {
    const hop = Math.abs(Math.sin(t * 6)) * 7;
    g.save(); g.translate(x, y - hop); g.scale(s, s);
    g.strokeStyle = C.mango; g.lineWidth = 5; g.beginPath(); g.moveTo(-7, 22); g.lineTo(-7, 36); g.moveTo(8, 22); g.lineTo(8, 36); g.stroke();
    A.blob(g, 27, -10, 14, 9, '#fff', 4, -0.7);
    for (const dx of [-20, -11, -2]) A.blob(g, dx, -33, 6, 8, C.rose, 3);
    A.blob(g, 0, 0, 31, 28, '#fff', 4.5);
    A.blob(g, 11, 4, 14, 10, '#ffe3ea', 3.5, Math.sin(t * 14) * 0.4);
    A.blob(g, -13, -10, 4, 5, C.ink); A.blob(g, -14.5, -12, 1.6, 1.6, '#fff');
    g.beginPath(); g.moveTo(-26, -7); g.lineTo(-40, -1); g.lineTo(-26, 4); g.closePath(); g.fillStyle = C.mango; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 3.5; g.stroke();
    g.restore();
  };
  const heart = (g, x, y, s, fill) => { // fill 0, 0.5 oder 1
    const path = () => { g.beginPath(); g.moveTo(0, 15); g.bezierCurveTo(-30, -6, -14, -26, 0, -10); g.bezierCurveTo(14, -26, 30, -6, 0, 15); };
    g.save(); g.translate(x, y); g.scale(s, s);
    path(); g.fillStyle = '#fff'; g.fill();
    g.save(); path(); g.clip(); g.fillStyle = C.rose; g.fillRect(-30, -30, 60 * fill, 60); g.restore();
    path(); g.strokeStyle = C.ink; g.lineWidth = 4; g.stroke(); g.restore();
  };
  const ice = (g, x, y, t) => {
    g.save(); g.translate(x, y); g.beginPath(); g.moveTo(-58, 4); g.lineTo(-38, -26); g.lineTo(8, -32); g.lineTo(52, -20); g.lineTo(60, 8); g.lineTo(28, 30); g.lineTo(-30, 28); g.closePath();
    g.fillStyle = '#c9f3ff'; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 4.5; g.stroke();
    g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(-30, 0); g.lineTo(-10, -16); g.moveTo(-8, 10); g.lineTo(20, -14); g.stroke();
    const k = 6 + Math.sin(t * 5) * 3; g.lineWidth = 3; g.beginPath(); g.moveTo(36 - k, 4); g.lineTo(36 + k, 4); g.moveTo(36, 4 - k); g.lineTo(36, 4 + k); g.stroke(); g.restore();
  };
  const bull = (g, x, y, t, rennt) => {
    const w = rennt ? t * 22 : 0, hop = Math.abs(Math.sin(w)) * 5;
    g.save(); g.translate(x, y - hop);
    for (const [lx, p] of [[-4, 0], [12, 2], [34, 1], [48, 3]]) A.box(g, lx + Math.sin(w + p) * 6, 14, 12, 24 + hop, 4, '#8a4b33', 4);
    A.blob(g, 26, 2, 40, 25, '#a35a3c', 4.5);
    for (const d of [-1, 1]) { g.beginPath(); g.moveTo(-22 + d * 14, -24); g.quadraticCurveTo(-22 + d * 42, -26, -22 + d * 34, -50); g.quadraticCurveTo(-22 + d * 24, -34, -22 + d * 6, -32); g.closePath(); g.fillStyle = '#fff3cf'; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 4; g.stroke(); }
    A.blob(g, -22, -8, 27, 25, '#a35a3c', 4.5); A.blob(g, -22, 8, 21, 13, '#f0b59a', 4);
    A.blob(g, -30, 6, 3, 4, C.ink); A.blob(g, -14, 6, 3, 4, C.ink); A.blob(g, -32, -11, 4.5, 5.5, C.ink); A.blob(g, -12, -11, 4.5, 5.5, C.ink);
    g.strokeStyle = C.ink; g.lineWidth = 4.5; g.beginPath(); g.moveTo(-41, -22); g.lineTo(-27, -16); g.moveTo(-3, -22); g.lineTo(-17, -16); g.stroke();
    g.strokeStyle = C.sun; g.lineWidth = 4; g.beginPath(); g.arc(-22, 15, 7, 0.1, Math.PI - 0.1); g.stroke();
    g.restore();
  };
  const saucer = (g, x, y, t) => {
    const h = Math.sin(t * 5) * 3;
    g.beginPath(); g.moveTo(x - 24, y - 16); g.lineTo(x + 24, y - 16); g.lineTo(x + 46, y + 40); g.lineTo(x - 46, y + 40); g.closePath(); g.fillStyle = `rgba(255,240,120,${0.55 + Math.sin(t * 9) * 0.15})`; g.fill();
    A.blob(g, x, y - 34 + h, 24, 21, '#d5f6ff', 4); A.blob(g, x, y - 32 + h, 12, 12, '#7ddb5a', 3); A.blob(g, x - 4, y - 34 + h, 2.6, 4, C.ink); A.blob(g, x + 5, y - 34 + h, 2.6, 4, C.ink);
    A.blob(g, x, y - 18 + h, 50, 14, '#b98cff', 4.5); for (let i = -1; i < 2; i++) A.blob(g, x + i * 27, y - 17 + h, 5, 5, [C.sun, C.rose, C.mint][i + 1], 2.5);
  };
  const coin = (g, x, y, t) => { const k = Math.abs(Math.cos(t * 4 + x * 0.004)); A.blob(g, x, y, 5 + 12 * k, 17, C.sun, 4); if (k > 0.45) { A.blob(g, x, y, 10 * k, 11, '#ffe98a'); A.blob(g, x - 4 * k, y - 3, 2.5 * k, 3, C.mango); A.blob(g, x + 4 * k, y - 3, 2.5 * k, 3, C.mango); A.blob(g, x, y + 5, 5 * k, 3, C.mango); } };
  const cart = (g, x, y, t, o = {}) => {
    g.save(); g.translate(x, y); g.rotate(o.tilt || 0);
    A.blob(g, 0, 38, 74, 11, 'rgba(74,44,77,.22)');
    const b = o.ride ? Math.sin(t * 22) * 1.5 : 0;
    A.cowHead(g, 14, -42 + b, 78, { mood: o.mood, aluna: true, blink: t % 3.4 < 0.12 });
    A.box(g, -62, -8 + b, 122, 36, 14, o.schild ? C.mint : C.rose, 4.5);
    A.box(g, -46, 0 + b, 64, 12, 6, 'rgba(255,255,255,.45)');
    A.blob(g, 58, 8 + b, 8, 8, C.sun, 3.5);
    A.shaker(g, -47, -5 + b, 40, 0, -0.12);
    for (const wx of [-36, 36]) {
      A.blob(g, wx, 30, 17, 17, C.wood, 4.5);
      g.strokeStyle = C.ink; g.lineWidth = 3;
      for (let i = 0; i < 3; i++) { const a = (o.roll || 0) + i * Math.PI / 3; g.beginPath(); g.moveTo(wx - Math.cos(a) * 13, 30 - Math.sin(a) * 13); g.lineTo(wx + Math.cos(a) * 13, 30 + Math.sin(a) * 13); g.stroke(); }
    }
    if (o.schild) { const r = 1 + Math.sin(t * 5) * 0.02; A.blob(g, 0, -22, 92 * r, 82 * r, 'rgba(174,230,255,.32)', 6); A.blob(g, 0, -22, 88 * r, 78 * r, null); g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.ellipse(0, -22, 80, 70, 0, 3.5, 4.4); g.stroke(); }
    g.restore();
  };
  const road = (g, off) => {
    g.fillStyle = '#e9bd86'; g.fillRect(-1, TOP - 10, M.W + 2, LH * LANES + 20);
    for (let l = 0; l < LANES; l++) if (l % 2 === 0) { g.fillStyle = '#efc994'; g.fillRect(-1, TOP + l * LH, M.W + 2, LH); }
    g.strokeStyle = 'rgba(255,250,243,.85)'; g.lineWidth = 5; g.setLineDash([46, 44]); g.lineDashOffset = off % 90;
    for (let l = 1; l < LANES; l++) { g.beginPath(); g.moveTo(0, TOP + l * LH); g.lineTo(M.W, TOP + l * LH); g.stroke(); }
    g.setLineDash([]);
    g.fillStyle = C.ink; g.fillRect(-1, TOP - 14, M.W + 2, 5); g.fillRect(-1, TOP + LH * LANES + 9, M.W + 2, 5);
  };
  const mod = (a, n) => ((a % n) + n) % n;
  const scenery = (g, off, t, dx = 0) => { // dx: Verschiebung, wenn die Landschaft neben dem Spielbild weitergeht
    g.save(); g.beginPath(); g.rect(-1, -20, M.W + 2, 960); g.clip(); // nichts ragt in den Nachbarabschnitt
    let gr = g.createLinearGradient(0, 0, 0, 300); gr.addColorStop(0, C.sky); gr.addColorStop(1, C.sky2);
    g.fillStyle = gr; g.fillRect(-1, 0, M.W + 2, 320);
    for (let i = 0; i < 4; i++) for (const d of dx ? [-1900, 0, 1900] : [0]) A.cloud(g, mod(i * 480 - off * 0.04, 1900) - 150 - dx + d, 165 + (i * 37) % 50, 0.6 + (i % 3) * 0.2);
    for (let i = 0; i < 6; i++) A.blob(g, mod(i * 400 - off * 0.15, 2400) - 400, 300, 290, 60 + (i % 2) * 28, i % 2 ? '#a9e694' : '#9be086');
    g.fillStyle = C.grass; g.fillRect(-1, 262, M.W + 2, 60);
    g.fillStyle = C.grass2; g.fillRect(-1, TOP + LH * LANES + 14, M.W + 2, 100);
    for (let i = 0; i < 9; i++) { // Zaun
      const x = mod(i * 200 - off, 1800) - 100;
      A.box(g, x - 100, 276, 200, 9, 4, C.wood, 3); A.box(g, x - 8, 262, 16, 44, 5, C.wood, 3);
    }
    for (let i = 0; i < 12; i++) {
      const x = mod(i * 160 - off, 1920) - 100, y = 836 + (i * 29) % 40;
      for (let p = 0; p < 5; p++) A.blob(g, x + Math.cos(p * 1.257) * 7, y + Math.sin(p * 1.257) * 7, 5, 5, ['#fff', '#ffc1d6', '#fff0a8'][i % 3]);
      A.blob(g, x, y, 4, 4, C.mango);
    }
    g.restore();
  };
  const item = (g, c, x, y, t) => {
    if (c.kind === 'heu') hay(g, x, y, 1);
    else if (c.kind === 'matsch') mud(g, x, y + 8, 1, t);
    else if (c.kind === 'huhn') hen(g, x, y, 1, t + c.seed);
    else if (c.kind === 'eis') ice(g, x, y, t);
    else if (c.kind === 'stier') bull(g, x, y, t, c.rennt);
    else if (c.kind === 'ufo') saucer(g, x, y, t);
    else { A.blob(g, x, y, 46 + Math.sin(t * 6) * 3, 42, 'rgba(255,255,255,.6)'); A.shaker(g, x, y + 33, 70, c.seed | 0, Math.sin(t * 4) * 0.12); }
  };

  M.rallye = { Track, LANES, ROW, LEAD, LEVEL, run: null }; // für Tests

  M.games.push({
    id: 'rallye', cat: 'duell', order: 6, name: 'Kuh-Rallye',
    befehle: ['!heu 1', '!matsch 5', '!huhn 4', '!eis 2', '!stier 3', '!ufo 4', '!nebel', '!shaker 1'],
    tagline: 'Aluna rast durchs Dorf, und ihr stellt ihr alles in den Weg.',
    rules: [
      'Tretet vor dem Start bei. Bauen könnt ihr dann das ganze Rennen lang.',
      'Aluna wechselt die Spur mit den Pfeiltasten, W und S oder der Maus.',
      'Ihr baut mit !heu 3, !matsch 2 oder !huhn 4. Die Zahl ist die Spur von 1 bis 5.',
      '!eis 2 lässt Aluna rutschen, !stier 3 rennt quer in die Spur, !ufo 4 klaut Münzen, !nebel verdeckt die Strecke.',
      'Alles landet weit voraus auf der Karte. Ein Weg bleibt immer frei.',
      'Beinahe-Treffer bringen 3 Punkte, Treffer 2, Danebenfahren 1.',
      'Nette Mitspieler schicken mit !shaker 1 einen Schutzschild und einen Münzmagneten.',
      'Aluna sammelt Münzen und jagt den Rekord. Er bleibt in diesem Browser gespeichert, je Schwierigkeit und Streckenlänge.',
    ],
    options: [{ id: 'level', label: 'Schwierigkeit für Aluna', def: 'normal', choices: [['leicht', 'Leicht: langsam, 3 Herzen'], ['normal', 'Normal: 2 Herzen'], ['schwer', 'Schwer: schneller, 2 Herzen']] },
      { id: 'strecke', label: 'Strecke', def: 'normal', choices: [['kurz', 'Kurz'], ['normal', 'Normal'], ['lang', 'Lang']] }],
    icon(g) {
      g.fillStyle = C.sky; g.fillRect(0, 0, 320, 208);
      A.cloud(g, 70, 34, 0.7); A.blob(g, 250, 100, 170, 50, '#a9e694'); A.blob(g, 40, 100, 150, 36, '#9be086');
      g.fillStyle = '#e9bd86'; g.fillRect(0, 92, 320, 116); g.fillStyle = '#efc994'; g.fillRect(0, 92, 320, 58);
      g.strokeStyle = '#fff'; g.lineWidth = 4; g.setLineDash([24, 20]); g.beginPath(); g.moveTo(0, 150); g.lineTo(320, 150); g.stroke(); g.setLineDash([]);
      hen(g, 268, 116, 0.75, 0.2); hay(g, 268, 178, 0.75);
      g.save(); g.translate(110, 134); g.scale(1.25, 1.25); cart(g, 0, 0, 1, { mood: 'happy', tilt: -0.05 }); g.restore();
    },

    start({ stage, players, opts, finish }) {
      const L = LEVEL[opts.level] || LEVEL.normal;
      const length = (L.v0 + L.v1) / 2 * L.sec * (LANG[opts.strecke] || 1), rows = Math.round(length / ROW), goal = rows * ROW;
      const track = new Track(rows, L.caps);
      const mk = (kind, user) => ({ kind, user: user || null, seed: Math.random() * 9, state: '' });
      for (let r = 4; r <= track.last; r++) {
        if (r % 18 === 9) track.put(r, M.randInt(LANES), mk('shaker'));
        else { // fast so dicht wie erlaubt: der Chat ersetzt Vorgebautes, so bleibt es bei wenig und viel Beteiligung ähnlich schwer
          let want = L.caps[r % 3] - (Math.random() < L.base ? 0 : 1);
          for (let k = 0; k < 8 && want > 0; k++) if (track.put(r, M.randInt(LANES), mk(r > 14 && Math.random() < 0.16 ? M.pick(['eis', 'stier', 'ufo']) : M.pick(['heu', 'huhn', 'matsch'])))) want--;
        }
      }

      let time = -3, pos = 0, speed = L.v0, lane = 2, y = laneY(2), hearts = L.hearts, schild = false, magnet = 0, rutsch = 0, zuletzt = 1, safe = 0, bremse = 0, tilt = 0;
      let ruck = [0, 0], shake = 0, over = 0, won = false, beat = 4, passed = 0, notice = '', noticeT = 0;
      let mouseY = null, clock = 0;
      const leftAt = Array(LANES).fill(-9), floats = [], splats = [];
      const bits = M.particles();
      let muenzen = 0, bonus = 0, muenzReihe = 5, spurM = 2, folge = 0, pause = 0, autoFuhr = false;
      const coins = [], nebel = []; // coins: {x: Streckenlage, l: Spur, auch Bruchteile}
      const punkte = () => muenzen * 10 + Math.floor(Math.min(pos, goal) / 50) + bonus;
      const stufe = (LEVEL[opts.level] ? opts.level : 'normal') + (LANG[opts.strecke] && opts.strecke !== 'normal' ? ' ' + opts.strecke : '');
      // Münzen liegen nur auf Reihen, an denen der Chat nichts mehr ändern kann, und immer auf einem freien Weg
      const legeMuenzen = () => {
        while (muenzReihe + 1 < Math.min(horizon(), rows)) {
          const r = muenzReihe++, frei = [spurM - 1, spurM, spurM + 1].filter((l) => l >= 0 && l < LANES && track.free(r + 1, l));
          if (!track.free(r, spurM) || !frei.length) { const f = [0, 1, 2, 3, 4].filter((l) => track.free(r + 1, l)); spurM = M.pick(f); folge = 0; pause = 1; continue; }
          // gern dicht neben Hindernissen, das macht es spannend
          const reiz = (l) => [l - 1, l + 1].filter((k) => k >= 0 && k < LANES && !track.free(r + 1, k)).length + Math.random() * 1.6;
          const nach = frei.sort((a, b) => reiz(b) - reiz(a))[0];
          if (folge > 0) {
            folge--;
            for (let k = 0; k < 3; k++) { const u = k / 3; coins.push({ x: (r + u) * ROW, l: M.lerp(spurM, nach, u * u * (3 - 2 * u)) }); }
            if (!folge) pause = 2 + M.randInt(3);
          } else if (--pause <= 0) folge = 2 + M.randInt(3);
          spurM = nach;
        }
      };
      const chatters = new Map(); // id -> {name, points, next}
      const horizon = () => Math.ceil((pos + speed * LEAD + CARX) / ROW) + 1;
      const float = (text, x, fy, color) => floats.push({ text, x, y: fy, color, life: 1.3 });
      const score = (cell, n) => { if (cell.user) { const c = chatters.get(cell.user.id); if (c) c.points += n; } };
      const steer = (l) => { if (over || rutsch > 0) return; l = M.clamp(l, 0, LANES - 1); if (l !== lane) { zuletzt = Math.sign(l - lane); lane = l; } };

      const key = (e) => {
        if (e.target.closest && e.target.closest('input, select, textarea') || e.ctrlKey || e.altKey || e.metaKey) return;
        const k = e.key.toLowerCase();
        if (k.startsWith('arrow')) e.preventDefault();
        if (k === 'arrowup' || k === 'w') steer(lane - 1);
        else if (k === 'arrowdown' || k === 's') steer(lane + 1);
      };
      window.addEventListener('keydown', key);

      const end = (win) => {
        won = win; over = 0.001; rutsch = 0;
        if (win) bonus = 500 + hearts * 100;
        if (win) { bits.burst(CARX + 100, y - 40, { n: 90, speed: 460 }); } else { M.sfx.bad(); M.sfx.muh(); }
      };
      const report = () => {
        const top = [...chatters.values()].filter((c) => c.points > 0).sort((a, b) => b.points - a.points).slice(0, 10);
        const p = punkte(), alt = rekord[stufe] || 0, neu = !autoFuhr && p > alt;
        if (neu) { rekord[stufe] = p; M.store.set('rallye.rekord', rekord); }
        finish({
          win: won, title: neu && alt ? 'Neuer Rekord!' : won ? 'Im Ziel!' : 'Der Karren ist hin',
          text: `${p} Punkte mit ${muenzen} Münzen. ${neu ? (alt ? `Bisher waren es ${alt}. ` : 'Das ist der erste Rekord! ') : alt ? `Der Rekord liegt bei ${alt}. ` : ''}` + (won ? `Mit ${String(hearts).replace('.', ',')} von ${L.hearts} Herzen angekommen.` : `Nach ${Math.floor(pos / goal * 100)} % der Strecke war Schluss.`),
          lists: [{ title: 'Fieseste Streckenbauer', names: top.map((c) => `${c.name} (${c.points})`) }],
        });
      };

      const pass = (r) => { // Reihe r liegt hinter dem Karren
        track.rows[r].forEach((c, l) => {
          if (!c || c.state || c.kind === 'shaker') return;
          c.state = 'vorbei';
          const now = Math.round((y - laneY(0)) / LH);
          if (l !== now && time - leftAt[l] < 0.75) {
            score(c, 3); float(c.user ? `Knapp! ${c.user.name} +3` : 'Knapp!', CARX + 40, laneY(l) - 34, C.sun);
          } else if (Math.abs(l - now) === 1) score(c, 1);
        });
      };
      const collide = (c, l) => {
        if (c.kind === 'shaker') {
          c.state = 'weg'; schild = true; magnet = 8;
          score(c, 2); M.sfx.good();
          float(c.user ? `Schild von ${c.user.name}!` : 'Schutzschild!', CARX + 60, laneY(l) - 50, C.mint);
          bits.burst(CARX, y, { n: 30 }); return;
        }
        if (safe > 0 && c.kind !== 'eis') return;
        if (c.kind === 'eis') { // rutscht eine Spur weiter und lässt sich kurz nicht lenken
          c.state = 'glatt'; if (lane + zuletzt < 0 || lane + zuletzt >= LANES) zuletzt = -zuletzt;
          lane += zuletzt; rutsch = 0.45; score(c, 2); M.sfx.plop();
          float(c.user ? `Rutsch! ${c.user.name} +2` : 'Rutsch!', CARX + 60, laneY(l) - 50, '#c9f3ff'); return;
        }
        if (schild) {
          c.state = 'weg'; schild = false; safe = 0.8; score(c, 1); M.sfx.plop();
          float('Schild hält!', CARX + 60, laneY(l) - 50, C.mint); bits.burst(CARX + 60, laneY(l), { n: 26, colors: [C.sky, '#fff', C.mint] }); return;
        }
        for (const n of nebel) if (n.user && Math.abs(c.x0 - n.r - NEBEL / 2) < NEBEL) score(n, 2);
        if (c.kind === 'ufo') {
          c.state = 'glatt'; const weg = Math.min(muenzen, 8); muenzen -= weg; safe = 0.6; score(c, 2); M.sfx.bad();
          float(weg ? `${weg} Münzen weg!${c.user ? ' ' + c.user.name + ' +2' : ''}` : 'Nichts zu holen!', CARX + 60, laneY(l) - 50, '#d9c2ff'); bits.burst(CARX, laneY(l), { n: weg * 3, colors: [C.sun], gravity: -500 }); return;
        }
        c.state = 'weg'; hearts -= KIND[c.kind].dmg; safe = hearts <= 1.5 ? NACH[1] : NACH[0]; bremse = 1; shake = 0.35; score(c, 2);
        float(c.user ? `Erwischt! ${c.user.name} +2` : 'Autsch!', CARX + 60, laneY(l) - 50, '#ff9db8');
        if (c.kind === 'matsch') { M.sfx.splash(); for (let i = 0; i < 5; i++) splats.push({ x: M.rnd(500, 1450), y: M.rnd(330, 760), r: M.rnd(28, 58), life: 2.2 }); } else M.sfx.bad();
        bits.burst(CARX + 50, laneY(l), { n: 26, colors: c.kind === 'heu' ? ['#ffd35c', '#d99a2b'] : c.kind === 'huhn' ? ['#fff', '#ffe3ea'] : c.kind === 'stier' ? ['#a35a3c', '#fff3cf'] : ['#9a6748', '#bd8a68'] });
        if (hearts <= 0) { hearts = 0; end(false); }
      };

      const update = (dt) => {
        clock += dt; noticeT -= dt;
        if (over) { over += dt; speed *= Math.pow(won ? 0.5 : 0.05, dt); pos += speed * dt; if (over > 1.8 && over - dt <= 1.8) report(); return; }
        time += dt;
        if (time < 0) { if (Math.ceil(-time) < beat) { beat = Math.ceil(-time); M.sfx.tick(); } return; }
        const my = scene.mouse.y; // Maus zählt nur, wenn sie bewegt wird
        if (mouseY !== null && Math.abs(my - mouseY) > 3) { steer(Math.floor((my - TOP) / LH)); mouseY = my; } else if (mouseY === null) mouseY = my;
        magnet = Math.max(0, magnet - dt); safe = Math.max(0, safe - dt); rutsch = Math.max(0, rutsch - dt);
        bremse = Math.max(0, bremse - dt / 6); // nach einem Treffer kommt der Karren langsam wieder in Fahrt
        speed = (L.v0 + (L.v1 - L.v0) * pos / goal) * (1 - NACH[2] * bremse);
        legeMuenzen();
        const ty = laneY(lane), step = LH / 0.12 * dt, dy = M.clamp(ty - y, -step, step);
        y += dy; tilt = M.lerp(tilt, dy === 0 ? 0 : Math.sign(dy) * 0.16, Math.min(1, dt * 14));
        for (let l = 0; l < LANES; l++) if (Math.abs(y - laneY(l)) < LH * 0.55) leftAt[l] = time;
        pos += speed * dt;
        // Reihe r steht bei r*ROW, der Karren bei pos
        const near = Math.round(pos / ROW);
        for (const r of [near, near + 1]) if (track.rows[r] && Math.abs(r * ROW - pos) < 74) {
          track.rows[r].forEach((c, l) => { if (c && !c.state && !over && Math.abs(y - laneY(l)) < LH * 0.52) { c.x0 = r; collide(c, l); } });
        }
        for (let i = coins.length - 1; i >= 0; i--) {
          const m = coins[i], dx = m.x - pos;
          if (dx < -120) { coins.splice(i, 1); continue; }
          if (magnet > 0 && dx < 430) { const k = Math.min(1, dt * 9); m.l = M.lerp(m.l, (y - laneY(0)) / LH, k); m.x -= Math.max(0, dx) * k * 0.4; }
          if (Math.abs(m.x - pos) < 52 && Math.abs(laneY(m.l) - y) < 48) { coins.splice(i, 1); muenzen++; bits.burst(CARX + 20, laneY(m.l), { n: 4, colors: [C.sun, '#fff'], speed: 150 }); M.sfx.tick(); }
        }
        for (const n of nebel) if (!n.durch && pos > (n.r + NEBEL) * ROW) { n.durch = true; score(n, 1); }
        while (passed < rows && passed * ROW < pos - 78) pass(passed++);
        if (!over && pos >= goal) end(true);
      };

      const draw = (g, dt, t) => {
        g.save();
        ruck = [0, 0]; if (shake > 0) { shake -= dt; ruck = [Math.sin(t * 70) * 9 * shake * 3, Math.cos(t * 60) * 5 * shake * 3]; } g.translate(...ruck); { const m = g.getTransform(); g.canvas.wackeln = [m.e, m.f]; }
        scenery(g, pos, t); road(g, pos);
        for (let l = 0; l < LANES; l++) { A.blob(g, 448, laneY(l), 22, 22, 'rgba(255,250,243,.9)', 4); A.label(g, String(l + 1), 448, laneY(l) + 1, 27, C.ink, null); }
        const gx = goal - pos + CARX;
        if (gx < 1750 + CARX) {
          for (let i = 0; i < 20; i++) for (let k = 0; k < 2; k++) { g.fillStyle = (i + k) % 2 ? C.ink : '#fff'; g.fillRect(gx + k * 25, TOP + i * LH * LANES / 20, 25, LH * LANES / 20); }
          A.box(g, gx - 70, TOP - 78, 190, 58, 16, C.rose, 5); A.label(g, 'ZIEL', gx + 25, TOP - 48, 40, '#fff', C.ink);
        }
        const from = Math.max(0, Math.floor((pos - CARX - 120) / ROW)), to = Math.min(rows, Math.ceil((pos + M.W) / ROW));
        for (let r = from; r <= to; r++) track.rows[r].forEach((c, l) => {
          if (!c || c.state === 'weg') return;
          const x = r * ROW - pos + CARX; let iy = laneY(l);
          if (c.kind === 'stier') { // stürmt vom Rand herein und steht rechtzeitig vor dem Karren in seiner Spur
            const s = (r * ROW - pos) / speed, k = M.clamp((1.5 - s) / 0.8, 0, 1), rand = l < 2 || (l === 2 && c.seed > 4.5) ? LANES + 0.2 : -1.2;
            c.rennt = k > 0 && k < 1; iy = laneY(M.lerp(rand, l, M.ease(k)));
            if (s > 0.3) { const p = 0.5 + Math.sin(t * 14) * 0.25; A.box(g, x - 60, laneY(l) - 42, 120, 84, 18, `rgba(255,70,90,${p * 0.6})`, 0); A.label(g, '!', x, laneY(l), 62, '#fff', '#d3224a'); }
          }
          item(g, c, x, iy, t);
          if (c.user) A.label(g, M.nm(c.user), x, iy + 41, 20);
        });
        for (const m of coins) { const x = m.x - pos + CARX; if (x > -40 && x < M.W + 40) coin(g, x, laneY(m.l), t); }
        if (magnet > 0) for (let i = 0; i < 6; i++) { g.strokeStyle = [C.rose, C.mango, C.sun, C.mint, C.sky, C.berry][i]; g.lineWidth = 9; g.beginPath(); g.moveTo(CARX - 66, y - 24 + i * 9); g.lineTo(CARX - 230 + Math.sin(t * 20 + i) * 22, y - 24 + i * 9); g.stroke(); }
        if (!(safe > 0 && !over && Math.sin(t * 28) > 0.3)) cart(g, CARX, y, t, { tilt: over && !won ? 0.22 : rutsch > 0 ? Math.sin(rutsch * 28) * 0.3 : tilt, schild, ride: time > 0 && !over, roll: pos / 17, mood: over ? (won ? 'happy' : 'dizzy') : rutsch > 0 ? 'dizzy' : magnet > 0 ? 'happy' : safe > 0.8 ? 'dizzy' : 'normal' });
        for (const n of nebel) { // lichtet sich erst kurz vor dem Karren
          const x0 = (n.r - 0.45) * ROW - pos + CARX, w = NEBEL * ROW;
          if (x0 > M.W + 150 || x0 + w < CARX - 100) continue;
          for (let i = 0; i < 11; i++) for (let k = 0; k < 6; k++) {
            const x = x0 + (i + (k % 2) * 0.5) / 11 * w + Math.sin(t * 0.9 + i * 2 + k) * 14, a = M.clamp((x - CARX - 280) / 160, 0, 0.93);
            if (a > 0 && x < M.W + 100) { g.globalAlpha = a; A.blob(g, x, TOP + 20 + k * 90, 74, 58, k % 2 ? '#f3f6fb' : '#e4eaf4'); }
          }
          g.globalAlpha = 1;
          if (n.user) { const x = x0 + w / 2; if (x > CARX + 330) A.label(g, `Nebel von ${M.nm(n.user)}`, x, laneY(2), 30); }
        }
        bits.draw(g, dt);
        g.restore();
        for (let i = splats.length - 1; i >= 0; i--) { const s = splats[i]; if ((s.life -= dt) <= 0) { splats.splice(i, 1); continue; } g.globalAlpha = Math.min(0.75, s.life); A.blob(g, s.x, s.y, s.r, s.r * 0.8, '#9a6748'); A.blob(g, s.x + s.r, s.y + s.r * 0.6, s.r * 0.35, s.r * 0.3, '#9a6748'); g.globalAlpha = 1; }
        for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; if ((f.life -= dt) <= 0) { floats.splice(i, 1); continue; } f.y -= 45 * dt; g.globalAlpha = Math.min(1, f.life * 2); A.label(g, f.text, f.x, f.y, 34, f.color, C.ink, 'left'); g.globalAlpha = 1; }
        hud(g, t);
      };

      const hud = (g, t) => {
        // Karte der kommenden Strecke
        const X = 322, W = 936, Y = 14, H = 104, span = Math.max(horizon() - pos / ROW + 13, 30);
        A.box(g, X, Y, W, H, 20, 'rgba(255,250,243,.95)', 4);
        const mx = (r) => X + 58 + (r - pos / ROW) / span * (W - 80), my = (l) => Y + 14 + l * 19;
        const hx = mx(horizon());
        A.box(g, hx, Y + 5, X + W - hx - 6, H - 10, 14, 'rgba(47,214,181,.28)');
        g.strokeStyle = 'rgba(74,44,77,.15)'; g.lineWidth = 2; g.beginPath();
        for (let l = 0; l < LANES; l++) { g.moveTo(X + 50, my(l)); g.lineTo(X + W - 14, my(l)); } g.stroke();
        for (let r = Math.max(0, Math.ceil(pos / ROW)); r <= Math.min(rows, pos / ROW + span); r++) {
          track.rows[r].forEach((c, l) => {
            if (!c || c.state === 'weg') return;
            if (c.kind === 'shaker') A.shaker(g, mx(r), my(l) + 10, 23, c.seed | 0);
            else A.blob(g, mx(r), my(l), 7.5, 7.5, { heu: '#ffc93c', matsch: '#9a6748', huhn: '#fff', eis: '#8fe3ff', stier: '#ff4d6d', ufo: '#b06bff' }[c.kind], 2.5);
          });
          if (r === rows) { g.fillStyle = C.rose; g.fillRect(mx(r), Y + 6, 7, H - 12); }
        }
        for (const n of nebel) { const a = Math.max(X + 50, mx(n.r - 0.45)), b = Math.min(X + W - 8, mx(n.r - 0.45 + NEBEL)); if (b > a) A.box(g, a, Y + 6, b - a, H - 12, 12, 'rgba(140,155,190,.4)'); }
        A.cowHead(g, X + 32, Y + 14 + (y - laneY(0)) / LH * 19, 28, { aluna: true });
        A.label(g, 'Hier baut der Chat', Math.min(hx + 12, X + W - 205), Y + H + 20, 23, '#137a66', '#fff', 'left');
        if (noticeT > 0 && !over) A.label(g, notice, X + 8, Y + H + 20, 22, C.ink, '#fff', 'left');
        // Herzen und Fortschritt
        for (let i = 0; i < L.hearts; i++) heart(g, 462 + i * 52, 192, 1.1, M.clamp(hearts - i, 0, 1));
        A.box(g, 722, 176, 240, 30, 15, '#fff', 4); A.box(g, 726, 180, Math.max(22, 232 * M.clamp(pos / goal, 0, 1)), 22, 11, C.mint);
        A.label(g, `Noch ${Math.max(0, Math.ceil((goal - pos) / 50))} m`, 842, 192, 21);
        // Punkte, Münzen, Rekord
        A.box(g, 322, 172, 106, 40, 18, C.milk, 4); g.save(); g.translate(344, 192); coin(g, 0, 0, 0); g.restore(); A.label(g, String(muenzen), 367, 193, 27, C.ink, null, 'left');
        const p = punkte(), top = rekord[stufe] || 0;
        A.label(g, `${p} Punkte`, 722, 234, 28, C.ink, '#fff', 'left');
        A.label(g, !top ? 'Noch kein Rekord' : p > top && !autoFuhr ? 'Neuer Rekord!' : `Rekord: ${top}`, 1180, 234, 26, top && p > top ? '#c92f66' : C.ink, '#fff', 'right');
        // Befehle
        A.box(g, 430, 812, 750, 78, 20, 'rgba(255,250,243,.96)', 4);
        A.label(g, 'Aluna helfen: !shaker 1     (Zahl = Spur)', 805, 834, 25, '#c92f66', null);
        const say = '!heu 3   !matsch 2   !huhn 4   !eis 5   !stier 1   !ufo 3   !nebel';
        A.label(g, say, 805, 868, 26, C.ink, null);
        if (time < 0) A.label(g, String(Math.ceil(-time)), 800, 540, 230, C.sun, C.ink);
        else if (time < 0.9) A.label(g, 'Los!', 800, 540, 170, C.sun, C.ink);
      };

      const scene = M.scene(stage, (g, dt, t) => { update(dt); draw(g, dt, t); }, { rand(g, x0, x1, t) { for (const d of [-M.W, 0, M.W]) { if (!d && !ruck[0] && !M.ruck[0]) continue; g.save(); g.translate(d, 0); scenery(g, pos, t, d); road(g, pos + d); g.restore(); } } });

      const chat = (m) => {
        const hit = /^(heu|matsch|huhn|shaker|eis|stier|ufo|nebel)([1-5])?$/.exec(m.cmd);
        if (!hit || over || m.user.isStreamer) return;
        const arg = hit[2] || (/^[1-5]$/.test(m.args[0] || '') ? m.args[0] : '');
        if (!arg && m.args[0]) return; // Spur 9 gibt es nicht
        const l = arg ? arg - 1 : M.randInt(LANES);
        let c = chatters.get(m.user.id);
        if (!c) chatters.set(m.user.id, c = { name: m.user.name, points: 0, next: -99 });
        if (clock < c.next) return;
        let r = -1;
        if (hit[1] === 'nebel') { // höchstens alle 14 Reihen eine Bank, sonst sähe Aluna gar nichts mehr
          for (let k = horizon(); k < horizon() + 12 && r < 0; k++) if (k + NEBEL < track.last && !nebel.some((n) => Math.abs(n.r - k) < 14)) r = k;
          if (r >= 0) nebel.push({ r, user: m.user });
        } else r = track.place(horizon(), l, mk(hit[1], m.user));
        if (r < 0) return; // Platz voll: kostet keine Wartezeit
        c.next = clock + Math.max(8, chatters.size / 4); // großer Chat: jeder kommt mal dran
        notice = hit[1] === 'nebel' ? `${M.nm(m.user)} macht Nebel` : `${M.nm(m.user)}: ${{ heu: 'Heuballen', matsch: 'Matsch', huhn: 'Huhn', shaker: 'Shaker', eis: 'Eis', stier: 'Stier', ufo: 'UFO' }[hit[1]]} auf Spur ${l + 1}`; noticeT = 1.6;
      };

      /* Testmodus: lenkt mit steer() wie die Pfeiltasten. Sieht die Karte, je nach Stufe 2, 3 oder 5 Reihen voraus. */
      const bot = { row: -1, wait: 0, to: 2 };
      const autopilot = (dt, lv) => {
        if (lv < 0 || over || time < 0) return;
        autoFuhr = true; // zählt nicht für den Rekord
        const next = Math.max(0, Math.ceil((pos - 78) / ROW));
        if (next !== bot.row) {
          bot.row = next; bot.wait = [0.2, 0.12, 0.06][lv];
          const price = (r, l) => { const c = track.rows[r] && track.rows[r][l]; return !c || c.state ? 0 : c.kind === 'shaker' ? (schild ? 0 : -0.6) : MEIDE[c.kind]; };
          const lockt = (r, l) => (coins.some((m) => Math.abs(m.x - r * ROW) < 60 && Math.abs(m.l - l) < 0.4) ? -0.08 : 0);
          let cost = Array(LANES).fill(0);
          for (let r = next + [2, 3, 5][lv] - 1; r >= next; r--) {
            const after = cost;
            cost = after.map((_, l) => price(r, l) + lockt(r, l) + Math.min(...after.map((v, k) => v + Math.abs(k - l) * 0.12 + (Math.abs(k - l) > 1 ? 0.3 : 0))));
          }
          const real = cost.map((v, l) => v + Math.abs(l - lane) * 0.05);
          bot.to = real.indexOf(Math.min(...real));
          const trueb = nebel.some((n) => next >= n.r - 1 && next <= n.r + NEBEL) ? 1.6 : 1;
          if (Math.random() < [0.1, 0.06, 0.035][lv] * trueb) bot.to = M.clamp(lane + (Math.random() < 0.5 ? -1 : 1), 0, LANES - 1); // Fahrfehler
        }
        if ((bot.wait -= dt) <= 0 && lane !== bot.to) steer(bot.to);
      };

      M.rallye.run = { track, steer, state: () => ({ pos, lane, y, hearts, speed, time, over, won, horizon: horizon(), rows, chatters, muenzen, punkte: punkte(), coins, nebel, schild, rekord }) };
      return {
        autopilot,
        chat,
        demo: () => { const z = Math.random(); return z < 0.06 ? '!nebel' : (z < 0.16 ? '!shaker ' : '!' + M.pick(['heu', 'matsch', 'huhn', 'eis', 'stier', 'ufo']) + ' ') + (1 + M.randInt(LANES)); },
        ereignisse: { bereit: () => time > 1 && !over, dunkel: () => [CARX + 110, y - 20, 330], zeitlupe() {}, supernova() {} },
        stop() { scene.stop(); window.removeEventListener('keydown', key); M.rallye.run = null; },
      };
    },
  });
})();
