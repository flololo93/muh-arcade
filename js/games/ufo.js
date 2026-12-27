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
    tagline: 'Ein UFO klaut eine Kuh nach der anderen.',
    rules: [
      'Die letzte Kuh auf der Wiese gewinnt.',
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
      let clock = 0, takt = 0;
      let u = { x: -200, y: 170 }, last = null, tease = null, teaseIn = 0;
      const layout = (first) => {
        const alive = cows.filter((c) => !c.gone).sort(() => Math.random() - 0.5), m = alive.length;
        const eng = m <= 40, breit = eng ? 730 : 1480; // bis 40 Kühe mit Namen: nur in der freien Mitte
        const cols = m <= 3 ? m : m <= 12 ? Math.min(4, m) : Math.ceil(Math.sqrt(m * (eng ? 1.35 : 2.6))), rows = Math.ceil(m / cols), top = m <= 3 ? 700 : m <= 12 ? 500 : 440, bot = m <= 3 ? 700 : m <= 12 ? 745 : eng ? 780 : 850;
        size = m <= 3 ? 170 : Math.min(125, Math.max(26, Math.min(breit / cols * 0.7, 480 / rows * (eng ? 0.95 : 1.15))));
        layoutFor = m;
        alive.forEach((c, i) => {
          c.reihe = i % cols;
          const r = Math.floor(i / cols), inRow = Math.min(cols, m - r * cols);
          c.tx = 805 + ((i % cols) - (inRow - 1) / 2) * (m <= 3 ? 255 : (eng ? breit * 0.94 : breit) / cols) + (m > 3 ? (r % 2 ? 0.2 : -0.2) * breit / cols : 0) + (Math.random() - 0.5) * (m > 12 ? 10 : 0);
          c.ty = rows < 2 ? bot : M.lerp(top, bot, r / (rows - 1));
          if (first) { c.x = c.tx; c.y = c.ty; }
        });
      };
      layout(true);
      const spaeter = () => { const o = outs[gone]; return o ? o.out - clock : 99; };
      const kam = M.kamera({
        stage, anker: [800, 450], zmin: 1, zmax: 3,
        // Kurz vor jeder ruhigen Entführung und bei den letzten drei zurück zum ganzen Bild
        ziel: (modus, k) => { const c = cows[k]; return modus === 'folge' && c && left > 3 && !(takt > 0.9 && spaeter() < 1.4) ? { x: c.x, y: c.y - 70, z: Math.min(2.6, Math.max(1.35, 95 / size)) } : { x: 800, y: 450, z: 1 }; },
        grenzen(c) { c.x = M.clamp(c.x, 0, M.W); c.y = M.clamp(c.y, 450 / c.z, 1010 - 450 / c.z); if (c.z < 1.02) c.y = Math.min(c.y, 450); },
        klick(wx, wy, sx, sy, z) { let best = null, bd = Math.max(size * 0.6, 26 / z); for (const c of cows) { if (c.gone) continue; const d = Math.hypot(c.x - wx, c.y - size * 0.5 - wy); if (d < bd) { bd = d; best = c.k; } } return best; },
        liste: () => cows.map((c) => ({ id: c.k, name: c.p.name, info: c.gone ? `${c.p.name} wurde schon entführt` : null })),
        schritt(k, r) { const al = cows.filter((c) => !c.gone).sort((a, b) => a.ty - b.ty || a.tx - b.tx); const i = al.findIndex((c) => c.k === k); return al.length ? al[(i < 0 ? (r > 0 ? 0 : al.length - 1) : i + r + al.length) % al.length].k : null; },
      });
      const cache = new Map(); // fertige Kuhbilder, damit auch 1000 Kühe flüssig laufen
      const stamp = (seed, mood) => {
        const big = size > 90 ? 200 : 110, key = seed + mood + big;
        if (!cache.has(key)) { const c = M.el('canvas', { width: big * 1.9, height: big * 1.35 }), g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round'; A.cow(g, big * 0.88, big * 1.27, big, { seed, mood, t: 1 }); cache.set(key, { c, big }); }
        return cache.get(key);
      };
      const drawCow = (g, x, y, s, c, mood, rot = 0, hop = 0) => {
        if (s > 90) { g.save(); g.translate(x, y - hop - s / 2); g.rotate(rot); A.cow(g, 0, s / 2, s, { seed: c.seed, mood, dir: c.dir, t: clock, bell: C.sun }); M.gesicht(g, c.p, c.dir * s * 0.42, -s * 0.18, s * 0.56); g.restore(); return; }
        const im = stamp(c.seed, mood), k = s / im.big;
        g.save(); g.translate(x, y - hop - s / 2); g.rotate(rot); g.scale(c.dir * k, k); g.drawImage(im.c, -im.big * 0.88, -im.big * 0.77); M.gesicht(g, c.p, im.big * 0.42, -im.big * 0.18, im.big * 0.56); g.restore();
      };

      let dusk = 0;
      const scene = M.scene(stage, (g, dt, t) => {
        clock = t;
        while (gone < outs.length && t >= outs[gone].out) { const c = outs[gone++]; c.gone = true; left--; last = c;
          if (kam.id === c.k) { kam.auto(); kam.sage(`${c.p.name} wurde entführt`); }
          if (t - lastSfx > 0.12) { lastSfx = t; M.sfx.plop(); } }
        for (const m of [120, 40, 12, 3]) if (left <= m && layoutFor > m) { layout(false); break; }
        const next = outs[gone], gap = next ? next.out - (gone ? outs[gone - 1].out : START) : 0;
        takt = gap; if (left === 1 && n > 1 && kam.modus !== 'auto') kam.auto();
        kam.update(dt); const cam = kam.cam, wer = kam.id == null || cows[kam.id].gone ? null : cows[kam.id];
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
          tx = target.x; ty = left <= 3 ? 250 : 215;
        }
        u.x += (tx - u.x) * Math.min(1, dt * (left > 40 ? 3 : 5.5)); u.y += (ty - u.y) * Math.min(1, dt * 3);

        g.save(); kam.anwenden(g);
        const vl = cam.x - 800 / cam.z, vr = cam.x + 800 / cam.z;
        if (vl < 0 || vr > M.W) A.meadow(g, t, 300, -M.W, M.W * 2);
        A.meadow(g, t, 300); g.fillStyle = C.grass2; g.fillRect(-M.W, M.H - 1, M.W * 3, 200);
        dusk = M.clamp(t / 2, 0, 1) * (next || n === 1 ? 1 : 0.2);
        g.fillStyle = `rgba(74,50,140,${0.28 * dusk})`; g.fillRect(vl - 5, -200, vr - vl + 10, 1400);
        const uy = u.y + Math.sin(t * 2.4) * 9;
        const beam = beaming ? 1 : next && gap < 0.6 && t > START - 0.3 ? 0.75 : n === 1 && t > 1.5 && t < end - 1.3 ? 0.6 + 0.4 * Math.sin(t * 9) : 0;
        ufo(g, u.x, uy, 1.15, t, beam);
        if (wer && !(wer.lift > 0)) { A.blob(g, wer.x, wer.y - 2, size * 0.75 + Math.sin(t * 6) * 3, size * 0.2 + 2, 'rgba(255,216,77,.75)', 4 / cam.z); }

        const alive = cows.filter((c) => !c.gone); alive.sort((a, b) => a.y - b.y);
        for (const c of alive) {
          const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy), walk = d > 3;
          if (walk) { const s = Math.min(1, dt * 3.2); c.x += dx * s; c.y += dy * s; if (Math.abs(dx) > 20) c.dir = dx > 0 ? 1 : -1; }
          const lift = c.out - t < Math.min(LIFT, 1.5) ? 1 - Math.max(0, c.out - t) / LIFT : 0;
          const hop = walk ? Math.abs(Math.sin(t * 11 + c.seed)) * size * 0.1 : 0;
          if (lift > 0) { const e = lift * lift; c.lx = M.lerp(c.x, u.x, e); c.ly = M.lerp(c.y, uy + 60, e); c.lift = lift; continue; }
          drawCow(g, c.x, c.y, size, c, left === 1 ? 'happy' : left <= 3 && Math.abs(u.x - c.x) < 90 ? 'sad' : 'normal', 0, left === 1 ? Math.abs(Math.sin(t * 6)) * 40 : hop);
        }
        const names = left <= 40;
        if (names) for (const c of alive) if (!(c.lift > 0) && c !== wer) A.label(g, M.nm(c.p, short(c.p.name, left > 12 ? 11 : left > 3 ? 14 : 15)), c.x, c.y + (left <= 3 ? 32 : left > 12 ? 9 + (c.reihe % 2) * 15 : 13), left <= 3 ? 32 : left <= 12 ? 23 : 16);
        for (const c of alive) if (c.lift > 0) {
          const s = size * (1 - c.lift * 0.6);
          drawCow(g, c.lx, c.ly, s, c, 'dizzy', Math.sin(t * 8 + c.seed) * 0.5 * c.lift);
          if (names || gap > 0.25) A.label(g, M.nm(c.p, short(c.p.name)), c.lx, c.ly + 22, left <= 3 ? 36 : 24);
        }

        fx.draw(g, dt); g.restore();
        // Ab hier fest auf dem Bildschirm
        if (!boom) {
          A.box(g, 430, 60, 300, 66, 24, C.milk, 4); A.label(g, left === 1 ? 'Nur eine Kuh da' : `Noch ${left} Kühe`, 580, 94, 32);
          if (last) { A.box(g, 746, 60, 434, 66, 24, C.milk, 4); A.label(g, 'Entführt', 766, 94, 21, '#c92f66', null, 'left'); const nm = short(last.p.name, 20); A.label(g, M.nm(last.p, nm), 1012, 94, Math.min(28, 500 / nm.length), C.ink, null); }
        }
        if (wer && !boom) {
          const [ux, us] = kam.bild(u.x, uy), nm = short(wer.p.name, 20), w = nm.length * 10;
          let [nx, ny] = kam.bild(wer.x, wer.y - size - 6);
          if (!(wer.lift > 0)) A.label(g, M.nm(wer.p, nm), M.clamp(nx, 425 + w, 1185 - w), M.clamp(ny - 16, 160, 760), 36, '#c92f66');
          // UFO außerhalb des Bildes? Pfeil am Rand zeigt hin
          if (next && (ux < 430 || ux > 1180 || us < 60)) {
            const a = Math.atan2(us - 430, ux - 805), hx = M.clamp(805 + Math.cos(a) * 900, 485, 1125), hy = M.clamp(430 + Math.sin(a) * 900, 190, 660);
            A.blob(g, hx, hy, 46, 46, C.milk, 5); ufo(g, hx, hy + 6, 0.3, t, 0);
            g.save(); g.translate(hx, hy); g.rotate(a); g.beginPath(); g.moveTo(52, -15); g.lineTo(74, 0); g.lineTo(52, 15); g.closePath(); g.fillStyle = C.rose; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 4; g.stroke(); g.restore();
          }
        }
        if (t > end && !boom) { boom = true; M.sfx.muh(); M.sfx.win(); for (const x of [500, 800, 1100]) fx.burst(x, 420, { n: 60, speed: 460 }); }
        if (boom) {
          for (let i = 0; i < 6; i++) A.shaker(g, 480 + i * 130, 880, 95, i, Math.sin(t * 5 + i) * 0.18);
          A.box(g, 430, 140, 750, 160, 44, C.sun, 6); A.label(g, 'Die letzte Kuh auf der Wiese', 805, 178, 30, C.ink, null); const nm = short(cows[0].p.name, 25); A.label(g, M.nm(cows[0].p, nm), 805, 242, Math.min(62, 1150 / nm.length));
          M.platz23(g, [1, 2].map((k) => (cows[k] ? cows[k].p.name : null)), 314);
          if (Math.random() < dt * 4) fx.burst(M.rnd(200, 1400), M.rnd(150, 450), { n: 22 });
        }
        if (t > end + 3.2 && !over) { over = true; finish({ winner: order[0] }); }
      }, { rand(g, x0, x1, t) { // dieselbe Wiese aus Sicht der Kamera
        g.save(); kam.anwenden(g); const { x, z } = kam.cam, a = Math.min(-1, x + (x0 - 805) / z), b = x + (x1 - 795) / z; A.meadow(g, t, 300, a, b); g.fillStyle = C.grass2; g.fillRect(a, M.H - 1, b - a, 200); g.fillStyle = `rgba(74,50,140,${0.28 * dusk})`; g.fillRect(a, -200, b - a, 1400); g.restore();
      } });
      return { stop: () => { kam.stop(); scene.stop(); }, kam, shown: () => { const a = cows.filter((c) => !c.gone); return a.length === 1 ? a[0].p : null; }, info: () => ({ seconds: end }) };
    },
  });
})();
