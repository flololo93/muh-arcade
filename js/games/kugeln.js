/* Kuhgelrennen: echtes Physikrennen.
   Ablauf: 1. app.js lost die Reihenfolge aus (order). 2. Das Rennen wird mit namenlosen, gleichen Kugeln
   vorausberechnet und aufgezeichnet. 3. Die Kugel auf Platz k bekommt order[k]. 4. Die Aufzeichnung läuft ab.
   So kann weder Startplatz noch Strecke jemanden bevorzugen. */
(() => {
  'use strict';
  const M = window.MUH, C = M.C, A = M.art, TAU = Math.PI * 2;
  const MAX = 200, CW = 1000, DT = 1 / 120, REC = 3; // REC: jeder dritte Schritt wird aufgezeichnet

  /* ---------- Strecke ---------- */
  const buildCourse = () => {
    const segs = [], pegs = [], spins = [], gates = [], signs = [];
    const R = Math.random;
    const plank = (x1, y1, x2, y2) => {
      const o = { x1, y1, x2, y2, r: 9 }, l = Math.hypot(x2 - x1, y2 - y1);
      // Bretter an der Wand reichen hinter die Wand, damit dort keine Lücke bleibt
      if (x1 <= 0 || x1 >= CW) { o.x1 -= (x2 - x1) / l * 90; o.y1 -= (y2 - y1) / l * 90; }
      segs.push(o);
    };
    // Keile an beiden Wänden schicken Randläufer zurück ins Hindernis
    const keile = (yy, w) => { plank(0, yy, w, yy + w * 0.6); plank(CW, yy, CW - w, yy + w * 0.6); };
    let y = 330;
    const gate = () => { gates.push({ y, open: null, first: null }); y += 90; };
    const S = {
      blumen() {
        for (let row = 0; row < 7; row++) for (let i = 0; i <= 8; i++) {
          const x = 60 + i * 110 + (row % 2 ? 55 : 0);
          // Randblumen so weit von der Wand, dass auch die größte Kugel nicht klemmt
          pegs.push({ x: x > 970 ? 995 : x < 70 ? 80 : x > 930 ? 920 : x + (R() - 0.5) * 14, y: y + 40 + row * 105, r: 13, e: 0.5, kind: 'daisy', c: (row + i) % 3 });
        }
        for (const row of [1, 3, 5]) pegs.push({ x: 5, y: y + 40 + row * 105, r: 13, e: 0.5, kind: 'daisy', c: row % 3 });
        y += 7 * 105 + 60;
      },
      rutschen() {
        const flip = R() < 0.5;
        for (let i = 0; i < 4; i++) {
          const left = (i % 2 === 0) !== flip, yy = y + 20 + i * 265;
          if (left) plank(0, yy, 820, yy + 220); else plank(1000, yy, 180, yy + 220);
        }
        y += 4 * 265 + 40;
      },
      buersten() {
        y += 40; for (let row = 0; row < 3; row++) keile(y - 100 + row * 320, row % 2 ? 165 : 80);
        for (let row = 0; row < 3; row++) for (let i = 0; i < (row % 2 ? 2 : 3); i++)
          spins.push({ x: (row % 2 ? 330 : 170) + i * (row % 2 ? 340 : 330), y: y + 130 + row * 320, len: 122, w: (i % 2 ? -1 : 1) * (1.5 + R() * 0.9), p: R() * TAU, c: [C.rose, C.mint, C.berry][(row + i) % 3] });
        y += 3 * 320 - 20;
      },
      trichter() {
        plank(0, y + 20, 415, y + 250); plank(1000, y + 20, 585, y + 250);
        pegs.push({ x: 500 + (R() < 0.5 ? -8 : 8), y: y + 440, r: 76, e: 0.7, kind: 'can' });
        pegs.push({ x: 250, y: y + 560, r: 34, e: 0.9, kind: 'flower' }, { x: 750, y: y + 560, r: 34, e: 0.9, kind: 'flower' });
        y += 660;
      },
      flipper() {
        for (let row = 0; row < 4; row++) for (let i = 0; i < (row % 2 ? 4 : 5); i++)
          pegs.push({ x: (row % 2 ? 200 : 100) + i * 200 + (R() - 0.5) * 24, y: y + 90 + row * 190, r: 36, e: 0.95, kind: 'flower', c: (row + i) % 3 });
        for (const row of [1, 3]) for (const x of [0, 1000]) pegs.push({ x, y: y + 90 + row * 190, r: 58, e: 0.95, kind: 'flower', c: row % 3 });
        y += 4 * 190 + 50;
      },
      bretter() {
        for (let row = 0; row < 5; row++) for (let i = 0; i < 3; i++) {
          const x = 170 + i * 330 + (row % 2 ? -75 : 75), a = (0.28 + R() * 0.3) * (x < 200 ? 1 : x > 800 ? -1 : R() < 0.5 ? -1 : 1), l = 88; // am Rand immer nach innen geneigt
          plank(x - Math.cos(a) * l, y + 60 + row * 150 - Math.sin(a) * l, x + Math.cos(a) * l, y + 60 + row * 150 + Math.sin(a) * l);
        }
        y += 5 * 150 + 60;
      },
    };
    const NAME = { blumen: 'Blumenwiese', rutschen: 'Rutschen', buersten: 'Kuhbürsten', trichter: 'Trichter', flipper: 'Flipperwiese', bretter: 'Bretterbude' };
    const add = (k) => { signs.push({ y: y + 10, text: NAME[k] }); S[k](); };
    gate(); gates[0].start = true;
    const mid = Object.keys(S).filter((k) => k !== 'trichter').sort(() => R() - 0.5);
    add(mid[0]); add(mid[1]); gate(); add('trichter'); add(mid[2]); add(mid[3]); gate();
    add(mid[4]); add('trichter'); add('blumen');
    y += 120;
    const finish = y;
    // Objekte nach Höhenband einsortieren, damit jede Kugel nur ihre Umgebung prüft
    const H = finish + 700, band = 80, bands = Array.from({ length: Math.ceil(H / band) + 2 }, () => ({ s: [], p: [], w: [] }));
    const put = (lo, hi, key, o) => { for (let i = Math.max(0, Math.floor((lo - 45) / band)); i <= Math.min(bands.length - 1, Math.floor((hi + 45) / band)); i++) bands[i][key].push(o); };
    segs.forEach((o) => put(Math.min(o.y1, o.y2), Math.max(o.y1, o.y2), 's', o));
    pegs.forEach((o) => put(o.y - o.r, o.y + o.r, 'p', o));
    spins.forEach((o) => put(o.y - o.len, o.y + o.len, 'w', o));
    return { segs, pegs, spins, gates, signs, finish, H, band, bands };
  };

  /* ---------- Physik ---------- */
  const simulate = (n) => {
    const K = buildCourse();
    const rad = n <= 20 ? 27 : n <= 60 ? 23 : n <= 120 ? 19 : 15;
    const x = new Float64Array(n), y = new Float64Array(n), vx = new Float64Array(n), vy = new Float64Array(n);
    const best = new Float64Array(n), bestT = new Float64Array(n), ghost = new Float64Array(n), ox = new Float64Array(n), oy = new Float64Array(n), done = new Uint8Array(n);
    const per = Math.floor((CW - 30) / (rad * 2 + 4));
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / per), inRow = Math.min(per, n - row * per);
      x[i] = CW / 2 + (i % per - (inRow - 1) / 2) * (rad * 2 + 4) + (Math.random() - 0.5) * 3;
      y[i] = K.gates[0].y - 14 - rad - row * (rad * 2 + 3); best[i] = y[i];
    }
    const cell = rad * 2 + 1, cols = Math.ceil(CW / cell) + 2, rows = Math.ceil((K.H + 400) / cell) + 4;
    const head = new Int32Array(cols * rows).fill(-1), next = new Int32Array(n), cellOf = new Int32Array(n);
    const frames = [], places = [];
    const stau = Math.min(450, 110 + n / per * rad * 4); // so hoch stapeln sich Kugeln vor einem Gatter
    let vorn = 0, vornT = 0; // weiteste Kugel. Nur wenn das ganze Rennen steht, darf eine Kugel durchfallen
    let step = 0, endAt = Infinity;
    const hit = (i, px, py, min, e, svx, svy) => {
      const dx = x[i] - px, dy = y[i] - py, d2 = dx * dx + dy * dy;
      if (d2 >= min * min) return;
      const d = Math.sqrt(d2) || 0.01, nx = d2 ? dx / d : 1, ny = dy / d;
      x[i] = px + nx * min; y[i] = py + ny * min;
      const v = (vx[i] - svx) * nx + (vy[i] - svy) * ny;
      if (v < 0) { let j = -(1 + e) * v; if (e > 1) j = Math.max(j, 330 - v); vx[i] += nx * j; vy[i] += ny * j; }
    };
    const segHit = (i, x1, y1, x2, y2, r, e, w, cx, cy) => {
      const ex = x2 - x1, ey = y2 - y1, t = M.clamp(((x[i] - x1) * ex + (y[i] - y1) * ey) / (ex * ex + ey * ey), 0, 1);
      const px = x1 + ex * t, py = y1 + ey * t;
      hit(i, px, py, rad + r, e, w ? -(py - cy) * w : 0, w ? (px - cx) * w : 0);
    };
    // Brett: Auf welcher Seite war die Kugel vorher? Dort bleibt sie, egal wie sehr die anderen drücken
    const brett = (i, o) => {
      const ex = o.x2 - o.x1, ey = o.y2 - o.y1, l = Math.hypot(ex, ey), nx = -ey / l, ny = ex / l;
      const vor = (ox[i] - o.x1) * nx + (oy[i] - o.y1) * ny, d = (x[i] - o.x1) * nx + (y[i] - o.y1) * ny, t = ((x[i] - o.x1) * ex + (y[i] - o.y1) * ey) / (l * l), tv = ((ox[i] - o.x1) * ex + (oy[i] - o.y1) * ey) / (l * l);
      if (t > 0 && t < 1 && tv > 0 && tv < 1 && vor * d < 0) { const s = Math.sign(vor); x[i] += (s * 0.5 - d) * nx; y[i] += (s * 0.5 - d) * ny; }
      segHit(i, o.x1, o.y1, o.x2, o.y2, o.r, 0.3, 0);
    };
    const one = () => {
      const t = step * DT, rescue = t > 70; // Notbremse: danach fallen alle frei ins Ziel
      for (const g of K.gates) if (g.open == null) {
        if (g.start) { if (t > 0.5) g.open = t; continue; }
        let c = 0; for (let i = 0; i < n; i++) if (y[i] > g.y - 230) c++;
        if (c && g.first == null) g.first = t;
        if (g.first != null && ((c >= n * 0.75 && t > g.first + 0.9) || t > g.first + 4)) g.open = t;
      }
      const shut = K.gates.filter((g) => g.open == null);
      for (let i = 0; i < n; i++) {
        vy[i] += 760 * DT; vx[i] *= 1 - 0.5 * DT; vy[i] *= 1 - 0.5 * DT;
        const sp = Math.hypot(vx[i], vy[i]); if (sp > 640) { vx[i] *= 640 / sp; vy[i] *= 640 / sp; }
        ox[i] = x[i]; oy[i] = y[i];
        x[i] += vx[i] * DT; y[i] += vy[i] * DT;
        if (y[i] > K.H - rad) { y[i] = K.H - rad; vy[i] *= -0.3; }
      }
      // Kugel gegen Kugel
      for (let i = 0; i < n; i++) {
        const c = cellOf[i] = M.clamp(Math.floor(x[i] / cell), 0, cols - 1) + cols * M.clamp(Math.floor((y[i] + 400) / cell), 0, rows - 1);
        next[i] = head[c]; head[c] = i;
      }
      for (let i = 0; i < n; i++) {
        const c = cellOf[i];
        for (const o of [0, 1, cols - 1, cols, cols + 1]) {
          for (let j = c + o < head.length ? (o ? head[c + o] : next[i]) : -1; j >= 0; j = next[j]) {
            const dx = x[j] - x[i], dy = y[j] - y[i], d2 = dx * dx + dy * dy;
            if (d2 >= 4 * rad * rad || d2 === 0) continue;
            const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, push = (2 * rad - d) / 2;
            x[i] -= nx * push; y[i] -= ny * push; x[j] += nx * push; y[j] += ny * push;
            const v = (vx[j] - vx[i]) * nx + (vy[j] - vy[i]) * ny;
            if (v < 0) { const k = -0.75 * v; vx[i] -= nx * k; vy[i] -= ny * k; vx[j] += nx * k; vy[j] += ny * k; }
          }
        }
      }
      for (let i = 0; i < n; i++) head[cellOf[i]] = -1;
      // Kugel gegen Strecke
      for (let i = 0; i < n; i++) {
        if (ghost[i] > 0) ghost[i] -= DT;
        else if (!rescue) {
          const b = K.bands[M.clamp(Math.floor(y[i] / K.band), 0, K.bands.length - 1)];
          for (const o of b.p) hit(i, o.x, o.y, rad + o.r, o.e, 0, 0);
          for (const o of b.s) brett(i, o);
          for (const o of b.w) for (let a = 0; a < 2; a++) {
            const an = o.p + o.w * t + a * Math.PI / 2, cx = Math.cos(an) * o.len, cy = Math.sin(an) * o.len;
            segHit(i, o.x - cx, o.y - cy, o.x + cx, o.y + cy, 11, 0.4, o.w, o.x, o.y);
          }
        }
        for (const g of shut) if (y[i] > g.y - rad - 9 && y[i] < g.y + 60) { y[i] = g.y - rad - 9; if (vy[i] > 0) vy[i] *= -0.25; }
        if (x[i] < rad) { x[i] = rad; vx[i] = Math.abs(vx[i]) * 0.5; } else if (x[i] > CW - rad) { x[i] = CW - rad; vx[i] = -Math.abs(vx[i]) * 0.5; }
        // Festgeklemmt? Schubsen. Durchfallen nur als letzte Rettung, wenn niemand mehr vorankommt
        if (y[i] > best[i] + 25 || shut.some((g) => y[i] > g.y - stau && y[i] < g.y)) { best[i] = Math.max(best[i], y[i]); bestT[i] = t; if (best[i] > vorn + 20) { vorn = best[i]; vornT = t; } }
        else if (!done[i]) {
          const s = t - bestT[i];
          if (s > 6 && t - vornT > 6) { ghost[i] = 0.5; bestT[i] = t; race.geister++; race.orte.push([Math.round(x[i]), Math.round(y[i])]); } else if (s > 1.1 && step % 60 === 0 && Math.hypot(vx[i], vy[i]) < 70) { vx[i] += (Math.random() - 0.5) * 600; vy[i] -= 160; }
        }
        if (!done[i] && y[i] >= K.finish) { done[i] = 1; places.push({ i, t }); if (places.length === 1) endAt = t + 6; if (places.length === Math.min(3, n)) endAt = Math.min(endAt, t + 1.5); }
      }
      if (step % REC === 0) { const f = new Float32Array(n * 2); for (let i = 0; i < n; i++) { f[i * 2] = x[i]; f[i * 2 + 1] = y[i]; } frames.push(f); }
      step++;
      return t < endAt;
    };
    const race = { K, rad, frames, places, ready: false, geister: 0, orte: [],
      // rechnet höchstens ms Millisekunden weiter
      work(ms) {
        if (race.ready) return;
        const stop = performance.now() + ms;
        while (performance.now() < stop) for (let k = 0; k < 10; k++) if (!one()) {
          const fin = new Set(places.map((p) => p.i));
          race.rank = [...places.map((p) => p.i), ...[...Array(n).keys()].filter((i) => !fin.has(i)).sort((a, b) => y[b] - y[a])];
          race.winT = places[0].t; race.ready = true; return;
        }
      } };
    return race;
  };

  /* ---------- Bilder ---------- */
  const sprite = (color, seed) => {
    const c = M.el('canvas', { width: 96, height: 96 }), g = c.getContext('2d');
    A.blob(g, 48, 48, 44, 44, color, 5);
    g.save(); g.beginPath(); g.arc(48, 48, 33, 0, TAU); g.clip(); g.fillStyle = C.milk; g.fillRect(0, 0, 96, 96);
    const r = M.seeded('kugel' + seed);
    A.blob(g, 28 + r() * 8, 27, 15, 12, C.spot, 0, r()); A.blob(g, 72, 42 + r() * 10, 10, 13, C.spot, 0, r());
    A.blob(g, 48, 68, 23, 15, C.pink, 3); g.restore();
    A.blob(g, 41, 65, 2.6, 3.6, C.ink); A.blob(g, 55, 65, 2.6, 3.6, C.ink);
    for (const ex of [37, 59]) { A.blob(g, ex, 45, 6.5, 7.5, '#fff'); A.blob(g, ex, 45, 5, 6, C.ink); A.blob(g, ex - 1.5, 43, 1.8, 1.8, '#fff'); }
    A.blob(g, 30, 19, 13, 6, 'rgba(255,255,255,.65)', 0, -0.6);
    return c;
  };
  const short = (s, n = 14) => s.length > n ? s.slice(0, n - 1) + '…' : s;
  const PASTEL = ['#fff', '#ffc1d6', '#fff0a8'];
  const flower = (g, x, y, r, col) => {
    for (let p = 0; p < 6; p++) A.blob(g, x + Math.cos(p * TAU / 6) * r * 0.62, y + Math.sin(p * TAU / 6) * r * 0.62, r * 0.42, r * 0.42, col, 3);
    A.blob(g, x, y, r * 0.62, r * 0.62, col); A.blob(g, x, y, r * 0.4, r * 0.4, C.sun, 3);
  };
  // Was immer gleich aussieht, wird nur einmal gemalt und danach als fertiges Bild gezeigt
  const fertige = new Map();
  const stempel = (g, name, x, y, w, h, male) => {
    let c = fertige.get(name);
    if (!c) { c = M.el('canvas', { width: Math.ceil(w * 2), height: Math.ceil(h * 2) }); const q = c.getContext('2d'); q.scale(2, 2); q.translate(w / 2, h / 2); q.lineJoin = q.lineCap = 'round'; male(q); fertige.set(name, c); }
    g.drawImage(c, x - w / 2, y - h / 2, w, h);
  };
  const blume = (g, x, y, r, col) => { const w = r * 2.3 + 10; stempel(g, 'blume' + r + col, x, y, w, w, (q) => flower(q, 0, 0, r, col)); };
  const drawCourse = (g, K, top, bot, t) => {
    const vis = (y, p = 130) => y > top - p && y < bot + p;
    A.box(g, 0, top - 30, CW, bot - top + 60, 0, '#a9ea93');
    for (let y = Math.floor(top / 160) * 160; y < bot; y += 160) {
      g.fillStyle = (y / 160) % 2 ? 'rgba(255,255,255,.13)' : 'rgba(0,0,0,0)'; g.fillRect(0, y, CW, 160);
    }
    for (const s of K.signs) if (vis(s.y)) A.label(g, s.text, CW / 2, s.y, 40, 'rgba(47,125,69,.55)', null);
    if (vis(K.finish)) {
      for (let i = 0; i < 25; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? C.ink : '#fff'; g.fillRect(i * 40, K.finish + j * 26, 40, 26); }
      A.label(g, 'ZIEL', CW / 2, K.finish + 100, 70, C.rose);
    }
    for (const o of K.segs) if (vis(o.y1, 250)) {
      for (const [w, c] of [[24, C.ink], [16, C.wood]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(o.x1, o.y1); g.lineTo(o.x2, o.y2); g.stroke(); }
      g.strokeStyle = C.wood2; g.lineWidth = 2; g.beginPath(); g.moveTo(o.x1, o.y1 + 2); g.lineTo(o.x2, o.y2 + 2); g.stroke();
    }
    for (const o of K.pegs) if (vis(o.y)) {
      if (o.kind === 'daisy') blume(g, o.x, o.y, o.r + 3, PASTEL[o.c]);
      else if (o.kind === 'can') { A.blob(g, o.x, o.y, o.r, o.r, '#dfeaf5', 5); A.cowHead(g, o.x, o.y, 78, { mood: 'happy' }); }
      else blume(g, o.x, o.y, o.r + 5, [C.pink, '#c9a5ff', '#8fe9d5'][o.c || 0]);
    }
    for (const o of K.spins) if (vis(o.y)) {
      g.save(); g.translate(o.x, o.y); g.rotate(o.p + o.w * t);
      for (let a = 0; a < 2; a++) {
        for (const [w, c] of [[28, C.ink], [20, o.c]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-o.len, 0); g.lineTo(o.len, 0); g.stroke(); }
        g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 4; g.setLineDash([3, 11]); g.beginPath(); g.moveTo(-o.len, 0); g.lineTo(o.len, 0); g.stroke(); g.setLineDash([]);
        g.rotate(Math.PI / 2);
      }
      g.restore(); A.blob(g, o.x, o.y, 17, 17, C.sun, 4);
    }
    for (const o of K.gates) if (vis(o.y)) {
      const k = o.open == null ? 0 : M.clamp((t - o.open) * 4, 0, 1);
      for (const d of [0, 1]) {
        g.save(); g.translate(d ? CW : 0, o.y); g.rotate((d ? -1 : 1) * k * 1.35); g.scale(d ? -1 : 1, 1);
        stempel(g, 'zaun', 250, 4, 520, 50, (q) => {
          q.translate(-250, -4); A.box(q, 0, -9, 500, 8, 3, C.milk, 3); A.box(q, 0, 7, 500, 8, 3, C.milk, 3);
          for (let i = 0; i < 9; i++) A.box(q, 20 + i * 57, -14, 13, 36, 4, C.milk, 3);
        });
        g.restore();
      }
    }
  };

  M.games.push({
    id: 'kugeln', cat: 'los', order: 1, name: 'Kuhgelrennen', min: 1,
    tagline: 'Alle Namen rollen als Kuhgeln ins Tal.',
    rules: [
      'Wer zuerst unten ist, gewinnt.',
      `Bei mehr als ${MAX} Namen entscheidet eine Vorrunde, wer startet.`,
    ],
    icon(g) {
      g.fillStyle = '#a9ea93'; g.fillRect(0, 0, 320, 208);
      for (const [w, c] of [[20, C.ink], [13, C.wood]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-10, 70); g.lineTo(215, 125); g.moveTo(330, 140); g.lineTo(110, 200); g.stroke(); }
      flower(g, 275, 50, 24, C.pink); flower(g, 30, 170, 20, '#fff');
      [[60, 45, 62, C.rose, 1], [150, 62, 70, C.sun, 2], [262, 112, 62, C.mint, 3]].forEach(([x, y, s, c, k]) => g.drawImage(sprite(c, k), x - s / 2, y - s / 2, s, s));
    },
    simulate, // für Tests
    start({ stage, players, order, finish }) {
      const field = order.slice(0, MAX), n = field.length, qualify = order.length > MAX;
      const race = simulate(n), { K, rad } = race;
      const intro = qualify ? 6 : 3.2, fx = M.particles();
      const crowd = qualify ? order.slice(0, 400).sort(() => Math.random() - 0.5) : [];
      let phase = 'intro', rt = 0, owner = null, sprites = null, ranks = [], rankIn = 0, won = 0, lastTick = -1, opened = 0, over = false, fertig = 0;
      let leadY = 0, tailY = 0, finale = false, pos = () => ({ x: 500, y: 400 }), zeilen = [], wunsch = null;
      const FIT = 750 / CW; // ganze Streckenbreite passt in die freie Mitte
      const kam = M.kamera({
        stage, anker: [805, 450], zmin: 0.16, zmax: 2.4, uebersicht: true, bleiben: true,
        ziel(modus, i) {
          if (modus === 'folge' && phase === 'race') { const p = pos(i); return { x: M.lerp(500, p.x, 0.75), y: p.y - 20, z: 1.2 }; }
          if (modus === 'uebersicht') { const z = Math.min(FIT, 640 / (leadY - tailY + 260)); return { x: 500, y: (leadY + tailY) / 2, z }; }
          return { x: 500, y: M.clamp(leadY - 110 / FIT, 330, K.finish - 150 / FIT), z: FIT };
        },
        gewaehlt(i) { if (phase === 'race') return false; wunsch = field.findIndex((p) => p.id === i); kam.sage(`${field[wunsch].name} wird ab dem Start verfolgt`); return true; },
        grenzen(c) { const h = 375 / c.z; c.x = h >= 560 ? 500 : M.clamp(c.x, h - 60, CW + 60 - h); c.y = M.clamp(c.y, 0, K.finish + 300); },
        klick(wx, wy, sx, sy, z) {
          const [lx, ly, lw] = M.frei.rechts, row = Math.floor((sy - ly - 42) / 40);
          if (phase !== 'race') return null;
          if (sx > lx && sx < lx + lw && row >= 0 && row < zeilen.length) return zeilen[row];
          let best = null, bd = Math.max(rad, 26 / z);
          for (let i = 0; i < n; i++) { const p = pos(i), d = Math.hypot(p.x - wx, p.y - wy); if (d < bd) { bd = d; best = i; } }
          return best;
        },
        liste: () => order.map((p, k) => ({ id: owner ? race.rank[k] : p.id, name: p.name, info: k >= MAX ? (phase === 'race' ? `${p.name} ist in der Vorrunde ausgeschieden` : 'Die Vorrunde läuft noch') : null })),
        schritt: (i, r) => { if (phase !== 'race' || !ranks.length) return null; const k = i == null ? (r > 0 ? -1 : 0) : ranks.indexOf(i); return ranks[(k + r + n) % n]; },
      });
      // Alle Kugeln liegen auf einem gemeinsamen Bild und werden schon im Vorspann nach und nach gemalt
      const blatt = M.el('canvas', { width: 20 * 100, height: Math.ceil(n / 20) * 100 }), bg = blatt.getContext('2d'); let gemalt = 0, platz = null;
      const malen = () => { const i = gemalt++; bg.drawImage(sprite(field[i].color, i), i % 20 * 100 + 2, Math.floor(i / 20) * 100 + 2); };
      const kugel = (g, i, x, y, s) => { const k = platz[i]; g.drawImage(sprites, k % 20 * 100 + 2, Math.floor(k / 20) * 100 + 2, 96, 96, x, y, s, s); };
      const lastX = new Float32Array(n), spin = new Float32Array(n);

      const scene = M.scene(stage, (g, dt, t) => {
        let f0 = race.frames[0], f1 = f0, mix = 0;
        if (phase === 'intro') {
          race.work(12); for (let i = 0; i < 4 && gemalt < n; i++) malen();
          const left = Math.ceil(intro - t);
          if (left !== lastTick && left > 0 && left <= 3) { lastTick = left; M.sfx.tick(); }
          if (t > intro && race.ready) {
            // Jetzt erst treffen Namen und Kugeln aufeinander: Platz k gehört order[k]
            owner = []; race.rank.forEach((ball, k) => { owner[ball] = field[k]; });
            while (gemalt < n) malen(); sprites = blatt; platz = owner.map((p) => field.indexOf(p));
            for (let i = 0; i < n; i++) lastX[i] = race.frames[0][i * 2];
            phase = 'race'; M.sfx.muh();
            // Schon vor dem Start gesucht? Dann ab jetzt verfolgen
            if (wunsch != null) kam.folgen(race.rank[wunsch]);
          }
        }
        if (!f0) return;
        if (phase === 'race') {
          // Zeitlupe auf den letzten Metern
          const lead = race.winT - rt;
          rt += dt * (lead > 0 && lead < 1.1 ? 0.4 : 1);
          const at = Math.min(race.frames.length - 1.001, rt / (DT * REC)), k = Math.floor(at);
          f0 = race.frames[k]; f1 = race.frames[k + 1] || f0; mix = at - k;
          const open = K.gates.filter((o) => o.open != null && o.open <= rt).length;
          if (open > opened) { opened = open; if (open > 1) M.sfx.muh(); }
        }
        const px = (i) => M.lerp(f0[i * 2], f1[i * 2], mix), py = (i) => M.lerp(f0[i * 2 + 1], f1[i * 2 + 1], mix);
        const crossed = race.ready && phase === 'race' ? race.places.filter((p) => p.t <= rt).map((p) => p.i) : [];
        if ((rankIn -= dt) <= 0) {
          rankIn = 0.2; const s = new Set(crossed);
          ranks = [...crossed, ...[...Array(n).keys()].filter((i) => !s.has(i)).sort((a, b) => f0[b * 2 + 1] - f0[a * 2 + 1])];
        }
        leadY = 0; let lastY = Infinity; for (let i = 0; i < n; i++) { const y = py(i); leadY = Math.max(leadY, y); lastY = Math.min(lastY, y); }
        tailY = lastY; pos = (i) => ({ x: px(i), y: py(i) });
        // Zum Finale zurück zur Spitze, außer Aluna will bei ihrem Namen bleiben
        if (phase === 'race' && !finale && race.winT - rt < 2.6) { finale = true; if (!kam.bleibt) kam.auto(); }
        kam.update(dt);
        const cam = kam.cam, top = cam.y - 450 / cam.z, bot = cam.y + 450 / cam.z, big = phase === 'race' ? kam.id : null;
        const br = Math.max(rad, 6.5 / cam.z); // in der Übersicht nicht zu winzig

        // Umgebung
        g.fillStyle = C.grass2; g.fillRect(0, 0, M.W, M.H);
        g.save(); kam.anwenden(g);
        for (let y = Math.floor(top / 48) * 48; y < bot + 40; y += 48) for (const bx of [-24, CW + 24]) { const q = (y / 48) % 2 ? C.leaf : '#55b36b'; stempel(g, 'hecke' + q, bx, y, 76, 68, (b) => A.blob(b, 0, 0, 34, 30, q)); }
        g.save(); g.beginPath(); g.rect(-5, top - 10, CW + 10, bot - top + 20); g.clip();
        drawCourse(g, K, top, bot, phase === 'race' ? rt : 0);
        if (phase === 'race') {
          for (let i = 0; i < n; i++) {
            const x = px(i), y = py(i); spin[i] += (x - lastX[i]) / rad * 0.7; lastX[i] = x;
            if (y < top - 60 || y > bot + 60) continue;
            g.save(); g.translate(x, y); g.rotate(spin[i]); kugel(g, i, -br - 1.5, -br - 1.5, br * 2 + 3); g.restore(); M.gesicht(g, players[i], x, y, br * 1.5);
          }
          if (big != null) {
            const x = px(big), y = py(big), r = br + (9 + Math.sin(t * 7) * 3) / cam.z;
            for (const [w, c] of [[11, C.ink], [6, C.sun]]) { g.strokeStyle = c; g.lineWidth = w / cam.z; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); }
          }
        } else {
          for (let i = 0; i < n; i++) A.blob(g, px(i), py(i), rad, rad, C.milk, 3);
        }
        fx.draw(g, dt); g.restore();
        g.strokeStyle = C.ink; g.lineWidth = 6; g.beginPath(); g.moveTo(0, top - 9); g.lineTo(0, bot + 9); g.moveTo(CW, top - 9); g.lineTo(CW, bot + 9); g.stroke();
        g.restore();

        // Namen in Bildschirmgröße: der verfolgte zuerst, dann die vorderen, überlappende weglassen
        if (phase === 'race') {
          const list = (n <= 40 ? ranks : ranks.slice(0, 14)).filter((i) => i !== big), used = [];
          if (big != null) list.unshift(big);
          list.forEach((i) => {
            const me = i === big, fs = me ? 32 : i === ranks[0] ? 26 : 20, name = short(owner[i].name, me ? 20 : 14), w = name.length * fs * 0.3;
            let [x, y] = kam.bild(px(i), py(i)); if (!me && (x < 420 || x > 1192)) return; // Kugel liegt hinter den Einblendungen
            y -= br * cam.z + (me ? 32 : 14); x = M.clamp(x, 425 + w, 1185 - w);
            if (y < 60 || y > 900 || used.some((u) => Math.abs(u.x - x) < u.w + w && Math.abs(u.y - y) < 23)) return;
            used.push({ x, y, w }); A.label(g, M.nm(owner[i], name), x, y, fs, me ? '#c92f66' : C.ink);
          });
        }

        // Streckenplan, schmal neben der Rangliste
        const my = (y) => 150 + 440 * M.clamp(y / K.finish, 0, 1);
        A.box(g, 1200, 130, 58, 494, 22, C.milk, 4); A.box(g, 1220, 146, 18, 448, 9, '#c9f2ba', 3); A.label(g, 'Ziel', 1229, 609, 17, '#c92f66', null);
        for (const o of K.gates) A.box(g, 1212, my(o.y) - 3, 34, 6, 3, C.wood, 2);
        if (phase === 'race') {
          for (let k = Math.min(n, 30) - 1; k >= 0; k--) { const i = ranks[k]; A.blob(g, 1229 + (k ? ((k * 37) % 26) - 13 : 0), my(py(i)), k ? 5 : 9, k ? 5 : 9, owner[i].color, 2); }
          if (big != null) { A.blob(g, 1229, my(py(big)), 13, 13, C.sun, 3); A.blob(g, 1229, my(py(big)), 7, 7, owner[big].color, 2); }
        }
        // Rangliste, Zeilen sind anklickbar
        const [lx, ly, lw, lh] = M.frei.rechts;
        A.box(g, lx, ly, lw, lh, 24, C.milk, 4); A.label(g, 'Vorne', lx + lw / 2, ly + 24, 24);
        zeilen = [];
        if (phase === 'race') {
          zeilen = ranks.slice(0, 6); const mine = big == null ? -1 : ranks.indexOf(big);
          if (mine >= 6) zeilen[5] = big;
          zeilen.forEach((i, k) => {
            const y = ly + 62 + k * 40, me = i === big, rk = me ? mine : k;
            if (me || !k) A.box(g, lx + 8, y - 19, lw - 16, 38, 13, me ? C.pink : C.sun);
            A.label(g, String(rk + 1), lx + 34, y, 22, C.ink, null); kugel(g, i, lx + 58, y - 15, 30);
            A.label(g, M.nm(owner[i], short(owner[i].name, 17)), lx + 96, y, 21, C.ink, me || !k ? '#fff' : null, 'left');
          });
          if (big != null && !won) {
            A.box(g, 480, 60, 650, 66, 26, C.pink, 5); kugel(g, big, 494, 70, 46);
            const nm = short(owner[big].name, 22); A.label(g, M.nm(owner[big], nm), 556, 94, Math.min(38, 640 / nm.length), C.ink, '#fff', 'left'); A.label(g, 'Platz ' + (mine + 1), 1108, 94, 32, '#c92f66', '#fff', 'right');
          }
        }

        if (phase === 'intro') {
          g.fillStyle = 'rgba(74,44,77,.45)'; g.fillRect(0, 0, M.W, M.H);
          A.box(g, 430, 250, 750, 420, 40, C.milk, 6);
          if (qualify && t < intro - 3) {
            A.label(g, 'Vorrunde', 805, 315, 54, '#c92f66');
            for (let i = 0; i < 24; i++) {
              const p = crowd[(i + Math.floor(t * 7) * 24) % crowd.length];
              A.label(g, M.nm(p, short(p.name, 13)), 530 + (i % 4) * 183, 385 + Math.floor(i / 4) * 33, 20, C.ink, null);
            }
            A.label(g, `${n} von ${order.length} dürfen starten`, 805, 625, 25, C.ink, null);
          } else {
            A.label(g, String(Math.max(1, Math.ceil(intro - t))), 805, 395, 190, C.rose);
            A.label(g, n === 1 ? 'Eine Kuhgel, freie Bahn' : `${n} Kuhgeln am Start`, 805, 570, 44);
          }
        }
        if (crossed.length && !won) { won = t; M.sfx.win(); for (const x of [150, 500, 850]) fx.burst(x, K.finish - 60, { n: 60, speed: 480 }); }
        if (won) { const p = owner[crossed[0]]; A.box(g, 430, 70, 750, 150, 40, C.sun, 6); A.label(g, 'Erster im Ziel', 805, 105, 28, C.ink, null); const nm = short(p.name, 25); A.label(g, M.nm(p, nm), 805, 165, Math.min(58, 1150 / nm.length)); }
        // Platz 2 und 3 erscheinen, sobald sie im Ziel sind, spätestens am Ende der Aufzeichnung
        const zuEnde = rt >= (race.frames.length - 1) * DT * REC;
        if (won) M.platz23(g, [1, 2].map((k) => (k < n && (k < crossed.length || zuEnde) ? owner[race.rank[k]].name : null)), 234);
        if (zuEnde && !fertig) fertig = t;
        if (won && fertig && t > won + 2.8 && t > fertig + 0.8 && !over) { over = true; finish({ winner: order[0] }); }
      }, { rand(g, x0, x1) { g.fillStyle = C.grass2; g.fillRect(x0, 0, x1 - x0, 900); if (phase === 'intro') { g.fillStyle = 'rgba(74,44,77,.45)'; g.fillRect(x0, 0, x1 - x0, 900); } } });
      return {
        stop: () => { kam.stop(); scene.stop(); }, kam,
        // für Tests: wer hat im Bild gewonnen, und wie lange lief das Rennen
        shown: () => (owner && race.places.length ? owner[race.places[0].i] : null),
        info: () => ({ seconds: race.winT, frames: race.frames.length }),
      };
    },
    simulate, // für Tests
  });
})();
