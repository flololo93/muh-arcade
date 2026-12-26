/* UFO-Entführung: Die Kühe verschwinden in umgekehrter Losreihenfolge, order[0] bleibt übrig. */
(() => {
  'use strict';
  const M = window.MUH, C = M.C, A = M.art, TAU = Math.PI * 2;
  const short = (s, n = 16) => s.length > n ? s.slice(0, n - 1) + '…' : s;

  const ufo = (g, x, y, k, t, beam) => {
    g.save(); g.translate(x, y); g.scale(k, k);
    if (beam > 0) {
      const gr = g.createLinearGradient(0, 20, 0, 640 / k); gr.addColorStop(0, `rgba(255,240,140,${0.85 * beam})`); gr.addColorStop(1, `rgba(140,255,225,${0.15 * beam})`);
      g.fillStyle = gr; g.beginPath(); g.moveTo(-34, 20); g.lineTo(34, 20); g.lineTo(105, 640 / k); g.lineTo(-105, 640 / k); g.fill();
    }
    g.rotate(Math.sin(t * 2) * 0.06);
    A.blob(g, 0, -28, 50, 46, '#c6f6ff', 5); // Kuppel mit Alien-Kuh
    A.blob(g, -17, -72, 3, 11, '#9be86f', 3, -0.4); A.blob(g, 17, -72, 3, 11, '#9be86f', 3, 0.4);
    A.blob(g, 0, -34, 23, 24, '#9be86f', 4); A.blob(g, -9, -39, 5.5, 8, C.ink, 0, 0.2); A.blob(g, 9, -39, 5.5, 8, C.ink, 0, -0.2);
    A.blob(g, -11, -42, 2, 2, '#fff'); A.blob(g, 7, -42, 2, 2, '#fff'); A.blob(g, 0, -21, 12, 7, C.pink, 3);
    A.blob(g, -26, -48, 6, 14, 'rgba(255,255,255,.75)', 0, 0.5);
    A.blob(g, 0, 14, 48, 15, '#8a5fd0', 5); A.blob(g, 0, 0, 112, 25, '#c59bff', 5); A.blob(g, 0, -7, 88, 11, 'rgba(255,255,255,.35)');
    for (let i = -3; i <= 3; i++) A.blob(g, i * 29, 5 - Math.abs(i) * 1.5, 7, 7, Math.floor(t * 5 + i + 9) % 3 ? C.sun : C.rose, 3);
    g.restore();
  };

  M.games.push({
    id: 'ufo', cat: 'los', order: 2, name: 'UFO-Entführung', min: 1,
    tagline: 'Ein UFO klaut eine Kuh nach der anderen. Die letzte auf der Wiese gewinnt.',
    rules: [
      'Jeder Name ist eine Kuh auf der Wiese.',
      'Erst geht es schnell, bei den letzten drei wird es spannend.',
      'Wer übrig bleibt, wird vor dem Start ausgelost. Alle haben die gleiche Chance.',
    ],
    icon(g) {
      const gr = g.createLinearGradient(0, 0, 0, 208); gr.addColorStop(0, '#7b6ad8'); gr.addColorStop(1, '#ffc4dc'); g.fillStyle = gr; g.fillRect(0, 0, 320, 208);
      A.blob(g, 160, 235, 240, 75, C.grass, 4);
      g.save(); g.beginPath(); g.rect(0, 0, 320, 200); g.clip(); ufo(g, 160, 60, 0.75, 0.4, 1); g.restore();
      A.cow(g, 158, 172, 66, { seed: 2, mood: 'dizzy', t: 1 }); A.cow(g, 52, 196, 60, { seed: 4, t: 1 }); A.cow(g, 272, 198, 60, { seed: 5, dir: -1, t: 1, mood: 'happy' });
    },
    start({ stage, order, finish }) {
      const n = order.length, fx = M.particles();
      // Plätze werden gemischt vergeben, damit die Position nichts verrät
      const cows = order.map((p, k) => ({ p, k, out: Infinity, x: 0, y: 0, tx: 0, ty: 0, seed: k % 9, dir: Math.random() < 0.5 ? 1 : -1, gone: false }));
      const START = 2.2, early = Math.max(0, n - 3), T1 = early ? Math.min(19, 3 + early * 1.1) : 0;
      for (let i = 0; i < early; i++) cows[n - 1 - i].out = START + T1 * Math.pow((i + 1) / early, 1.9);
      let end = START + T1;
      if (n >= 3) { end += 5; cows[2].out = end; }
      if (n >= 2) { end += 5.5; cows[1].out = end; }
      if (n === 1) end = START + 3.5;
      const outs = cows.slice(1).reverse(); // Reihenfolge der Entführung

      let left = n, size = 40, layoutFor = Infinity, gone = 0, over = false, boom = false, lastSfx = 0;
      let u = { x: -200, y: 170 }, last = null, tease = null, teaseIn = 0;
      const layout = (first) => {
        const alive = cows.filter((c) => !c.gone).sort(() => Math.random() - 0.5), m = alive.length;
        const cols = m <= 3 ? m : Math.ceil(Math.sqrt(m * 2.6)), rows = Math.ceil(m / cols), top = m <= 3 ? 700 : m <= 12 ? 560 : 440, bot = m <= 3 ? 700 : 850;
        size = m <= 3 ? 190 : Math.min(125, Math.max(26, Math.min(1450 / cols * 0.72, 480 / rows * 1.15)));
        layoutFor = m;
        alive.forEach((c, i) => {
          const r = Math.floor(i / cols), inRow = Math.min(cols, m - r * cols);
          c.tx = 800 + ((i % cols) - (inRow - 1) / 2) * (m <= 3 ? 460 : 1480 / cols) + (m > 3 ? (r % 2 ? 0.22 : -0.22) * 1480 / cols : 0) + (Math.random() - 0.5) * (m > 12 ? 10 : 0);
          c.ty = rows < 2 ? bot : M.lerp(top, bot, r / (rows - 1));
          if (first) { c.x = c.tx; c.y = c.ty; }
        });
      };
      layout(true);
      const cache = new Map(); // fertige Kuhbilder, damit auch 1000 Kühe flüssig laufen
      const stamp = (seed, mood) => {
        const big = size > 90 ? 200 : 110, key = seed + mood + big;
        if (!cache.has(key)) { const c = M.el('canvas', { width: big * 1.9, height: big * 1.35 }), g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round'; A.cow(g, big * 0.88, big * 1.27, big, { seed, mood, t: 1 }); cache.set(key, { c, big }); }
        return cache.get(key);
      };
      const drawCow = (g, x, y, s, c, mood, rot = 0, hop = 0) => {
        if (s > 90) { g.save(); g.translate(x, y - hop - s / 2); g.rotate(rot); A.cow(g, 0, s / 2, s, { seed: c.seed, mood, dir: c.dir, t: clock, bell: C.sun }); g.restore(); return; }
        const im = stamp(c.seed, mood), k = s / im.big;
        g.save(); g.translate(x, y - hop - s / 2); g.rotate(rot); g.scale(c.dir * k, k); g.drawImage(im.c, -im.big * 0.88, -im.big * 0.77); g.restore();
      };
      let clock = 0;

      const scene = M.scene(stage, (g, dt, t) => {
        clock = t;
        while (gone < outs.length && t >= outs[gone].out) { const c = outs[gone++]; c.gone = true; left--; last = c; if (t - lastSfx > 0.12) { lastSfx = t; M.sfx.plop(); } }
        for (const m of [120, 40, 12, 3]) if (left <= m && layoutFor > m) { layout(false); break; }
        const next = outs[gone], gap = next ? next.out - (gone ? outs[gone - 1].out : START) : 0;
        const LIFT = Math.min(1.5, Math.max(0.55, gap * 0.45));
        const beaming = next && next.out - t < LIFT;

        // UFO: über dem Opfer, vorher neckt es zufällige Kühe
        let tx = 800, ty = 170;
        if (n === 1) { tx = t < end - 1.2 ? 800 : 2100; }
        else if (!next) { tx = 2100; ty = 60; }
        else if (t > 0.6) {
          let target = next;
          if (gap > 1.6 && next.out - t > LIFT + 0.65) {
            if ((teaseIn -= dt) <= 0 || !tease || tease.gone) { teaseIn = 0.85; const al = cows.filter((c) => !c.gone && c !== tease); tease = al[Math.floor(Math.random() * al.length)] || next; }
            target = tease;
          }
          tx = target.x; ty = left <= 3 ? 230 : 160;
        }
        u.x += (tx - u.x) * Math.min(1, dt * (left > 40 ? 3 : 5.5)); u.y += (ty - u.y) * Math.min(1, dt * 3);

        A.meadow(g, t, 300);
        const dusk = M.clamp(t / 2, 0, 1) * (next || n === 1 ? 1 : 0.2);
        g.fillStyle = `rgba(74,50,140,${0.28 * dusk})`; g.fillRect(0, 0, M.W, M.H);
        if (left > 1 || n === 1) {
          A.box(g, 30, 28, 330, 84, 26, C.milk, 4);
          A.label(g, left === 1 ? 'Nur eine Kuh da' : `Noch ${left} Kühe`, 195, 70, 38);
          if (last) { A.box(g, 1190, 28, 380, 84, 26, C.milk, 4); A.label(g, 'Entführt', 1380, 50, 20, '#c92f66', null); A.label(g, short(last.p.name, 20), 1380, 83, 30, C.ink, null); }
        }
        const uy = u.y + Math.sin(t * 2.4) * 9;
        const beam = beaming ? 1 : next && gap < 0.6 && t > START - 0.3 ? 0.75 : n === 1 && t > 1.5 && t < end - 1.3 ? 0.6 + 0.4 * Math.sin(t * 9) : 0;
        ufo(g, u.x, uy, 1.15, t, beam);

        const alive = cows.filter((c) => !c.gone); alive.sort((a, b) => a.y - b.y);
        for (const c of alive) {
          const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy), walk = d > 3;
          if (walk) { const s = Math.min(1, dt * 3.2); c.x += dx * s; c.y += dy * s; if (Math.abs(dx) > 20) c.dir = dx > 0 ? 1 : -1; }
          const lift = c.out - t < Math.min(LIFT, 1.5) ? 1 - Math.max(0, c.out - t) / LIFT : 0;
          const hop = walk ? Math.abs(Math.sin(t * 11 + c.seed)) * size * 0.1 : 0;
          if (lift > 0) { const e = lift * lift; c.lx = M.lerp(c.x, u.x, e); c.ly = M.lerp(c.y, uy + 60, e); c.lift = lift; continue; }
          drawCow(g, c.x, c.y, size, c, left === 1 ? 'happy' : left <= 3 && Math.abs(u.x - c.x) < 90 ? 'sad' : 'normal', 0, left === 1 ? Math.abs(Math.sin(t * 6)) * 40 : hop);
        }
        const names = left <= 60;
        if (names) for (const c of alive) if (!(c.lift > 0)) A.label(g, short(c.p.name, left > 12 ? 13 : 18), c.x, c.y + (left <= 3 ? 34 : 15), left <= 3 ? 40 : left <= 12 ? 27 : 18);
        for (const c of alive) if (c.lift > 0) {
          const s = size * (1 - c.lift * 0.6);
          drawCow(g, c.lx, c.ly, s, c, 'dizzy', Math.sin(t * 8 + c.seed) * 0.5 * c.lift);
          if (names || gap > 0.25) A.label(g, short(c.p.name), c.lx, c.ly + 22, left <= 3 ? 40 : 24);
        }

        if (t > end && !boom) { boom = true; M.sfx.muh(); M.sfx.win(); for (const x of [400, 800, 1200]) fx.burst(x, 420, { n: 60, speed: 460 }); }
        if (boom) {
          for (let i = 0; i < 6; i++) A.shaker(g, 230 + i * 228, 880, 95, i, Math.sin(t * 5 + i) * 0.18);
          A.box(g, 360, 150, 880, 170, 44, C.sun, 6); A.label(g, 'Die letzte Kuh auf der Wiese', 800, 192, 32, C.ink, null); A.label(g, short(cows[0].p.name, 25), 800, 258, 66);
          if (Math.random() < dt * 4) fx.burst(M.rnd(200, 1400), M.rnd(150, 450), { n: 22 });
        }
        fx.draw(g, dt);
        if (t > end + 3.2 && !over) { over = true; finish({ winner: order[0] }); }
      });
      return { stop: () => scene.stop(), shown: () => { const a = cows.filter((c) => !c.gone); return a.length === 1 ? a[0].p : null; }, info: () => ({ seconds: end }) };
    },
  });
})();
