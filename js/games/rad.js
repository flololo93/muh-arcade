/* Glücksrad: dreht sich auf order[0]. Felder sind gemischt, alle gleich groß. */
(() => {
  'use strict';
  const M = window.MUH, C = M.C, A = M.art, TAU = Math.PI * 2;
  const COL = ['#ff8fb1', '#ffd84d', '#7fe3cf', '#c9a5ff', '#ffb066', '#9be07f', '#8fd0ff'];
  const short = (s, n = 16) => s.length > n ? s.slice(0, n - 1) + '…' : s;
  // Nachbarfelder nie gleich gefärbt, auch nicht am Übergang vom letzten zum ersten
  const colorOf = (i, n) => (i === n - 1 && n > 1 && i % COL.length === 0 ? COL[3] : COL[i % COL.length]);
  const RAD = 400;

  const paint = (list) => {
    const k = 2, c = M.el('canvas', { width: RAD * 2 * k + 40, height: RAD * 2 * k + 40 }), g = c.getContext('2d'), n = list.length, seg = TAU / n;
    g.translate(c.width / 2, c.height / 2); g.scale(k, k); g.lineJoin = 'round';
    for (let i = 0; i < n; i++) {
      g.beginPath(); if (n > 1) g.moveTo(0, 0); g.arc(0, 0, RAD, i * seg, (i + 1) * seg); g.closePath();
      g.fillStyle = colorOf(i, n); g.fill();
      if (n > 1 && n <= 250) { g.strokeStyle = C.ink; g.lineWidth = n <= 40 ? 4 : n <= 120 ? 2 : 0.8; g.stroke(); }
    }
    if (n <= 130) list.forEach((p, i) => {
      const fs = Math.min(40, seg * RAD * 0.62);
      g.save(); g.rotate((i + 0.5) * seg); A.label(g, short(p.name, 18), RAD - 16, 0, fs, C.ink, fs > 18 ? 'rgba(255,255,255,.7)' : null, 'right'); g.restore();
    });
    A.blob(g, 0, 0, RAD, RAD, null, 8);
    return c;
  };
  const pointer = (g, x, y, k, kick) => {
    g.save(); g.translate(x, y); g.rotate(kick); g.scale(k, k);
    g.beginPath(); g.moveTo(-50, 0); g.lineTo(22, -30); g.quadraticCurveTo(38, 0, 22, 30); g.closePath(); g.fillStyle = C.rose; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 6; g.stroke();
    A.blob(g, 14, 0, 8, 8, C.milk, 4); g.restore();
  };

  M.games.push({
    id: 'rad', cat: 'los', order: 3, name: 'Glücksrad', min: 1,
    tagline: 'Einmal drehen, ein Name bleibt stehen.',
    rules: ['Jeder Name bekommt genau ein Feld, und alle Felder sind gleich groß.', 'Die Felder werden vor jeder Drehung neu gemischt.', 'Wo das Rad anhält, wird vor dem Drehen ausgelost.'],
    icon(g) {
      g.fillStyle = C.sky; g.fillRect(0, 0, 320, 208); A.blob(g, 160, 230, 230, 60, C.grass, 4);
      const n = 10; for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(160, 104); g.arc(160, 104, 90, i * TAU / n + 0.3, (i + 1) * TAU / n + 0.3); g.closePath(); g.fillStyle = colorOf(i, n); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 3; g.stroke(); }
      A.blob(g, 160, 104, 90, 90, null, 5); A.blob(g, 160, 104, 40, 40, C.milk, 4); A.cowHead(g, 160, 106, 58, { mood: 'happy' }); pointer(g, 258, 104, 0.6, 0);
    },
    start({ stage, order, finish }) {
      const list = M.shuffle(order), n = list.length, seg = TAU / n, win = list.indexOf(order[0]);
      const at = 0.08 + 0.84 * (M.randInt(1e6) / 1e6); // zufällige Stelle im Feld
      const total = TAU * (n > 200 ? 5 : 7) - (win + at) * seg, D = 11, WAIT = 1, X = 480, Y = 450;
      let img = null, over = false, boom = false, idx = 0, prev = -1, kick = 0, lastTick = 0;
      const fx = M.particles();
      const scene = M.scene(stage, (g, dt, t) => {
        img = img || paint(list);
        const u = M.clamp((t - WAIT) / D, 0, 1), rot = total * (1 - Math.pow(1 - u, 4));
        const pos = ((-rot % TAU) + TAU) % TAU / seg; // Feld unter dem Zeiger (Zeiger steht rechts, Winkel 0)
        idx = Math.min(n - 1, Math.floor(pos));
        if (idx !== prev) { if (prev >= 0) { kick = -0.32; if (t - lastTick > 0.05) { lastTick = t; M.sfx.tick(); } } prev = idx; }
        kick *= Math.pow(0.001, dt);
        const stopped = u >= 1;

        A.meadow(g, t, 520);
        A.box(g, X - 30, Y + 300, 60, 160, 12, C.wood, 5); A.box(g, X - 190, 858, 380, 34, 14, C.wood2, 5);
        A.blob(g, X, Y, RAD + 24, RAD + 24, C.milk, 6);
        for (let i = 0; i < 24; i++) A.blob(g, X + Math.cos(i * TAU / 24) * (RAD + 13), Y + Math.sin(i * TAU / 24) * (RAD + 13), 7, 7, (Math.floor(t * (stopped ? 8 : 4)) + i) % 2 ? C.sun : C.rose, 2);
        g.save(); g.translate(X, Y); g.rotate(rot); g.drawImage(img, -RAD - 10, -RAD - 10, RAD * 2 + 20, RAD * 2 + 20); g.restore();
        A.blob(g, X, Y, 84, 84, C.milk, 6); A.cowHead(g, X, Y + 4, 122, { mood: stopped ? 'happy' : 'normal', tilt: Math.sin(t * 3) * 0.1, blink: t % 3 < 0.12 });
        pointer(g, X + RAD + 32, Y, 1.25, kick);

        // Lupe: die Namen rund um den Zeiger, auch bei 1000 Feldern lesbar
        const bx = 1000, bw = 560;
        A.box(g, bx, 90, bw, 720, 40, C.milk, 6);
        A.label(g, n === 1 ? 'Ein Name im Rad' : `${n} Namen im Rad`, bx + bw / 2, 132, 28, C.ink, null);
        g.save(); g.beginPath(); g.rect(bx + 8, 165, bw - 16, 632); g.clip();
        const frac = pos - idx, slow = n < 2 ? 0 : 0.5 - frac;
        for (let o = -4; o <= 4; o++) {
          if (!o || (n < 9 && Math.abs(o) > (n - 1) / 2)) continue;
          const i = ((idx + o) % n + n) % n, y = 480 - (o + slow) * 74 - Math.sign(o) * 34;
          A.box(g, bx + 60, y - 30, bw - 120, 60, 18, colorOf(i, n)); A.label(g, short(list[i].name, 20), bx + bw / 2, y, 28, C.ink, null);
        }
        g.restore();
        const pulse = stopped ? 1 + Math.sin(t * 9) * 0.03 : 1;
        g.save(); g.translate(bx + bw / 2, 480); g.scale(pulse, pulse);
        A.box(g, -bw / 2 - 14, -62, bw + 28, 124, 34, stopped ? C.sun : colorOf(idx, n), 6);
        const nm = short(list[idx].name, 25); A.label(g, nm, 0, 0, Math.min(62, 880 / nm.length)); g.restore();

        if (stopped && !boom) { boom = true; M.sfx.win(); for (const x of [500, 1000, 1300]) fx.burst(x, 400, { n: 60, speed: 480 }); }
        fx.draw(g, dt);
        if (t > WAIT + D + 2.4 && !over) { over = true; finish({ winner: order[0] }); }
      });
      return { stop: () => scene.stop(), shown: () => list[idx], info: () => ({ seconds: D }) };
    },
  });
})();
