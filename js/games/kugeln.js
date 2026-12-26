/* Kuhgelrennen: echtes Physikrennen.
   Ablauf: 1. app.js lost die Reihenfolge aus (order). 2. Das Rennen wird mit namenlosen, gleichen Kugeln
   vorausberechnet und aufgezeichnet. 3. Die Kugel auf Platz k bekommt order[k]. 4. Die Aufzeichnung läuft ab.
   So kann weder Startplatz noch Strecke jemanden bevorzugen. */
(() => {
  'use strict';
  const M = window.MUH, C = M.C, A = M.art, TAU = Math.PI * 2;
  const MAX = 200, CW = 1000, CX = 300, DT = 1 / 120, REC = 3; // REC: jeder dritte Schritt wird aufgezeichnet

  /* ---------- Strecke ---------- */
  const buildCourse = () => {
    const segs = [], pegs = [], spins = [], gates = [], signs = [];
    const R = Math.random;
    const plank = (x1, y1, x2, y2) => segs.push({ x1, y1, x2, y2, r: 9 });
    let y = 330;
    const gate = () => { gates.push({ y, open: null, first: null }); y += 90; };
    const S = {
      blumen() {
        for (let row = 0; row < 7; row++) for (let i = 0; i <= 8; i++) {
          const x = 60 + i * 110 + (row % 2 ? 55 : 0);
          if (x < 970) pegs.push({ x: x + (R() - 0.5) * 14, y: y + 40 + row * 105, r: 13, e: 0.5, kind: 'daisy', c: (row + i) % 3 });
        }
        y += 7 * 105 + 60;
      },
      rutschen() {
        const flip = R() < 0.5;
        for (let i = 0; i < 4; i++) {
          const left = (i % 2 === 0) !== flip, yy = y + 20 + i * 225;
          if (left) plank(0, yy, 820, yy + 165); else plank(1000, yy, 180, yy + 165);
        }
        y += 4 * 225 + 40;
      },
      buersten() {
        for (let row = 0; row < 3; row++) for (let i = 0; i < (row % 2 ? 2 : 3); i++)
          spins.push({ x: (row % 2 ? 330 : 170) + i * (row % 2 ? 340 : 330), y: y + 130 + row * 260, len: 108, w: (i % 2 ? -1 : 1) * (1.5 + R() * 0.9), p: R() * TAU, c: [C.rose, C.mint, C.berry][(row + i) % 3] });
        y += 3 * 260 + 40;
      },
      trichter() {
        plank(0, y + 20, 415, y + 250); plank(1000, y + 20, 585, y + 250);
        pegs.push({ x: 500 + (R() < 0.5 ? -8 : 8), y: y + 440, r: 58, e: 0.7, kind: 'can' });
        pegs.push({ x: 250, y: y + 560, r: 34, e: 0.9, kind: 'flower' }, { x: 750, y: y + 560, r: 34, e: 0.9, kind: 'flower' });
        y += 660;
      },
      flipper() {
        for (let row = 0; row < 4; row++) for (let i = 0; i < (row % 2 ? 3 : 4); i++)
          pegs.push({ x: (row % 2 ? 250 : 125) + i * 250 + (R() - 0.5) * 40, y: y + 90 + row * 190, r: 36, e: 1.15, kind: 'flower', c: (row + i) % 3 });
        y += 4 * 190 + 50;
      },
      bretter() {
        for (let row = 0; row < 5; row++) for (let i = 0; i < 3; i++) {
          const x = 170 + i * 330 + (row % 2 ? -75 : 75), a = (0.28 + R() * 0.3) * (R() < 0.5 ? -1 : 1), l = 88;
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
    const best = new Float64Array(n), bestT = new Float64Array(n), ghost = new Float64Array(n), done = new Uint8Array(n);
    const per = Math.floor((CW - 30) / (rad * 2 + 4));
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / per), inRow = Math.min(per, n - row * per);
      x[i] = CW / 2 + (i % per - (inRow - 1) / 2) * (rad * 2 + 4) + (Math.random() - 0.5) * 3;
      y[i] = K.gates[0].y - 14 - rad - row * (rad * 2 + 3); best[i] = y[i];
    }
    const cell = rad * 2 + 1, cols = Math.ceil(CW / cell) + 2, rows = Math.ceil((K.H + 400) / cell) + 4;
    const head = new Int32Array(cols * rows).fill(-1), next = new Int32Array(n), cellOf = new Int32Array(n);
    const frames = [], places = [];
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
    const one = () => {
      const t = step * DT, rescue = t > 52; // Notbremse: danach fallen alle frei ins Ziel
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
          for (const o of b.s) segHit(i, o.x1, o.y1, o.x2, o.y2, o.r, 0.3, 0);
          for (const o of b.w) for (let a = 0; a < 2; a++) {
            const an = o.p + o.w * t + a * Math.PI / 2, cx = Math.cos(an) * o.len, cy = Math.sin(an) * o.len;
            segHit(i, o.x - cx, o.y - cy, o.x + cx, o.y + cy, 11, 0.4, o.w, o.x, o.y);
          }
        }
        for (const g of shut) if (y[i] > g.y - rad - 9 && y[i] < g.y + 60) { y[i] = g.y - rad - 9; if (vy[i] > 0) vy[i] *= -0.25; }
        if (x[i] < rad) { x[i] = rad; vx[i] = Math.abs(vx[i]) * 0.5; } else if (x[i] > CW - rad) { x[i] = CW - rad; vx[i] = -Math.abs(vx[i]) * 0.5; }
        // Festgeklemmt? Erst schubsen, dann kurz durchfallen lassen
        if (y[i] > best[i] + 25 || shut.some((g) => y[i] > g.y - 450 && y[i] < g.y)) { best[i] = Math.max(best[i], y[i]); bestT[i] = t; }
        else if (!done[i]) {
          const s = t - bestT[i];
          if (s > 3) { ghost[i] = 0.5; bestT[i] = t; } else if (s > 1.1 && step % 60 === 0) { vx[i] += (Math.random() - 0.5) * 600; vy[i] -= 160; }
        }
        if (!done[i] && y[i] >= K.finish) { done[i] = 1; places.push({ i, t }); if (places.length === 1) endAt = t + 3; }
      }
      if (step % REC === 0) { const f = new Float32Array(n * 2); for (let i = 0; i < n; i++) { f[i * 2] = x[i]; f[i * 2 + 1] = y[i]; } frames.push(f); }
      step++;
      return t < endAt;
    };
    const race = { K, rad, frames, places, ready: false,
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
  const drawCourse = (g, K, cam, t) => {
    const top = cam - 80, bot = cam + 980, vis = (y, p = 130) => y > top - p && y < bot + p;
    A.box(g, 0, cam - 30, CW, 960, 0, '#a9ea93');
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
      if (o.kind === 'daisy') flower(g, o.x, o.y, o.r + 3, PASTEL[o.c]);
      else if (o.kind === 'can') { A.blob(g, o.x, o.y, o.r, o.r, '#dfeaf5', 5); A.cowHead(g, o.x, o.y, 78, { mood: 'happy' }); }
      else flower(g, o.x, o.y, o.r + 5, [C.pink, '#c9a5ff', '#8fe9d5'][o.c || 0]);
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
        A.box(g, 0, -9, 500, 8, 3, C.milk, 3); A.box(g, 0, 7, 500, 8, 3, C.milk, 3);
        for (let i = 0; i < 9; i++) A.box(g, 20 + i * 57, -14, 13, 36, 4, C.milk, 3);
        g.restore();
      }
    }
  };

  M.games.push({
    id: 'kugeln', cat: 'los', order: 1, name: 'Kuhgelrennen', min: 1,
    tagline: 'Alle Namen rollen als Kuh-Kugeln ins Tal. Wer zuerst unten ist, gewinnt.',
    rules: [
      'Die Reihenfolge wird vor dem Start ausgelost. Die Physik entscheidet also nicht, wer Glück hat.',
      'Erst wird das Rennen mit lauter gleichen Kugeln ohne Namen berechnet, dann bekommt jeder Platz seinen ausgelosten Namen.',
      `Bei mehr als ${MAX} Namen lost eine Vorrunde aus, wer auf die Strecke darf. Auch dort haben alle die gleiche Chance.`,
    ],
    icon(g) {
      g.fillStyle = '#a9ea93'; g.fillRect(0, 0, 320, 208);
      for (const [w, c] of [[20, C.ink], [13, C.wood]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-10, 70); g.lineTo(215, 125); g.moveTo(330, 140); g.lineTo(110, 200); g.stroke(); }
      flower(g, 275, 50, 24, C.pink); flower(g, 30, 170, 20, '#fff');
      [[60, 45, 62, C.rose, 1], [150, 62, 70, C.sun, 2], [262, 112, 62, C.mint, 3]].forEach(([x, y, s, c, k]) => g.drawImage(sprite(c, k), x - s / 2, y - s / 2, s, s));
    },
    start({ stage, players, order, finish }) {
      const field = order.slice(0, MAX), n = field.length, qualify = order.length > MAX;
      const race = simulate(n), { K, rad } = race;
      const intro = qualify ? 6 : 3.2, fx = M.particles();
      const crowd = qualify ? order.slice(0, 400).sort(() => Math.random() - 0.5) : [];
      let phase = 'intro', rt = 0, cam = 0, owner = null, sprites = null, ranks = [], rankIn = 0, won = 0, lastTick = -1, opened = 0, over = false;
      const lastX = new Float32Array(n), spin = new Float32Array(n);

      const scene = M.scene(stage, (g, dt, t) => {
        let f0 = race.frames[0], f1 = f0, mix = 0;
        if (phase === 'intro') {
          race.work(12);
          const left = Math.ceil(intro - t);
          if (left !== lastTick && left > 0 && left <= 3) { lastTick = left; M.sfx.tick(); }
          if (t > intro && race.ready) {
            // Jetzt erst treffen Namen und Kugeln aufeinander: Platz k gehört order[k]
            owner = []; race.rank.forEach((ball, k) => { owner[ball] = field[k]; });
            sprites = owner.map((p, i) => sprite(p.color, i));
            for (let i = 0; i < n; i++) lastX[i] = race.frames[0][i * 2];
            phase = 'race'; M.sfx.muh();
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
        let leadY = 0; for (let i = 0; i < n; i++) leadY = Math.max(leadY, py(i));
        cam += (M.clamp(leadY - 560, -60, K.finish - 640) - cam) * Math.min(1, dt * 5);

        // Umgebung
        g.fillStyle = C.grass2; g.fillRect(0, 0, M.W, M.H);
        for (let i = 0; i < 26; i++) {
          const gy = ((i * 137 - cam) % 1040 + 1040) % 1040 - 60;
          for (const bx of [CX - 24, CX + CW + 24]) A.blob(g, bx, gy, 34, 30, i % 2 ? C.leaf : '#55b36b');
        }
        g.save(); g.translate(CX, -cam); g.beginPath(); g.rect(-5, cam - 10, CW + 10, 920); g.clip();
        drawCourse(g, K, cam, phase === 'race' ? rt : 0);
        if (phase === 'race') {
          for (let i = 0; i < n; i++) {
            const x = px(i), y = py(i); spin[i] += (x - lastX[i]) / rad * 0.7; lastX[i] = x;
            if (y < cam - 60 || y > cam + 960) continue;
            g.save(); g.translate(x, y); g.rotate(spin[i]); g.drawImage(sprites[i], -rad - 1.5, -rad - 1.5, rad * 2 + 3, rad * 2 + 3); g.restore();
          }
          const named = n <= 40 ? ranks : ranks.slice(0, 14);
          const used = []; // vordere Namen zuerst, überlappende weglassen
          for (let k = 0; k < named.length; k++) {
            const i = named[k], y = py(i) - rad - 13, fs = k < 3 ? 25 : 19, name = short(owner[i].name), w = name.length * fs * 0.3, x = M.clamp(px(i), 70, CW - 70);
            if (y < cam - 20 || y > cam + 920 || used.some((u) => Math.abs(u.x - x) < u.w + w && Math.abs(u.y - y) < 23)) continue;
            used.push({ x, y, w }); A.label(g, name, x, y, fs);
          }
        } else {
          for (let i = 0; i < n; i++) A.blob(g, px(i), py(i), rad, rad, C.milk, 3);
        }
        fx.draw(g, dt); g.restore();
        g.strokeStyle = C.ink; g.lineWidth = 6; g.beginPath(); g.moveTo(CX, 0); g.lineTo(CX, 900); g.moveTo(CX + CW, 0); g.lineTo(CX + CW, 900); g.stroke();

        // Streckenplan links
        A.box(g, 24, 24, 220, 852, 26, C.milk, 4); A.label(g, 'Strecke', 134, 60, 28);
        A.box(g, 122, 100, 24, 720, 12, '#c9f2ba', 3); A.label(g, 'Ziel', 134, 846, 24, '#c92f66', null);
        for (const o of K.gates) { const y = 100 + 720 * o.y / K.finish; A.box(g, 108, y - 3, 52, 6, 3, C.wood, 2); }
        if (phase === 'race') for (let k = Math.min(n, 30) - 1; k >= 0; k--) {
          const i = ranks[k], y = 100 + 720 * M.clamp(py(i) / K.finish, 0, 1);
          A.blob(g, 134 + (k ? ((k * 37) % 44) - 22 : 0), y, k ? 7 : 12, k ? 7 : 12, owner[i].color, 2.5);
        }
        // Rangliste rechts
        A.box(g, 1346, 24, 240, 852, 26, C.milk, 4); A.label(g, 'Vorne', 1466, 60, 28);
        if (phase === 'race') ranks.slice(0, 14).forEach((i, k) => {
          const y = 112 + k * 53;
          if (!k) A.box(g, 1356, y - 24, 220, 48, 15, C.sun);
          A.label(g, String(k + 1), 1376, y, 22, C.ink, null); g.drawImage(sprites[i], 1390, y - 15, 30, 30);
          A.label(g, short(owner[i].name, 13), 1427, y, 20, C.ink, null, 'left');
        });

        if (phase === 'intro') {
          g.fillStyle = 'rgba(74,44,77,.45)'; g.fillRect(CX, 0, CW, 900);
          A.box(g, 400, 250, 800, 420, 40, C.milk, 6);
          if (qualify && t < intro - 3) {
            A.label(g, 'Vorrunde', 800, 315, 54, '#c92f66');
            for (let i = 0; i < 24; i++) {
              const p = crowd[(i + Math.floor(t * 7) * 24) % crowd.length];
              A.label(g, short(p.name, 13), 500 + (i % 4) * 200, 385 + Math.floor(i / 4) * 33, 20, C.ink, null);
            }
            A.label(g, `${n} von ${order.length} Namen werden zugelost, alle mit gleicher Chance`, 800, 625, 25, C.ink, null);
          } else {
            A.label(g, String(Math.max(1, Math.ceil(intro - t))), 800, 395, 190, C.rose);
            A.label(g, n === 1 ? 'Eine Kugel, freie Bahn' : `${n} Kugeln am Start`, 800, 545, 40);
            A.label(g, 'Die Reihenfolge ist ausgelost, das Rennen zeigt sie', 800, 605, 25, C.ink, null);
          }
        }
        if (crossed.length && !won) { won = t; M.sfx.win(); for (const x of [150, 500, 850]) fx.burst(x, K.finish - 60, { n: 60, speed: 480 }); }
        if (won) { const p = owner[crossed[0]]; A.box(g, 380, 90, 840, 150, 40, C.sun, 6); A.label(g, 'Erster im Ziel', 800, 125, 28, C.ink, null); A.label(g, short(p.name, 25), 800, 185, 58); }
        if (won && t > won + 2.8 && !over) { over = true; finish({ winner: order[0] }); }
      });
      return {
        stop: () => scene.stop(),
        // für Tests: wer hat im Bild gewonnen, und wie lange lief das Rennen
        shown: () => (owner && race.places.length ? owner[race.places[0].i] : null),
        info: () => ({ seconds: race.winT, frames: race.frames.length }),
      };
    },
    simulate, // für Tests
  });
})();
