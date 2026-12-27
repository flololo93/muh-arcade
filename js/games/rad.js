/* Glücksrad: dreht sich auf order[0]. Felder sind gemischt, alle gleich groß. */
(() => {
  'use strict';
  const M = window.MUH, C = M.C, A = M.art, TAU = Math.PI * 2;
  const COL = ['#ff8fb1', '#ffd84d', '#7fe3cf', '#c9a5ff', '#ffb066', '#9be07f', '#8fd0ff'];
  const short = (s, n = 16) => s.length > n ? s.slice(0, n - 1) + '…' : s;
  // Nachbarfelder nie gleich gefärbt, auch nicht am Übergang vom letzten zum ersten
  const colorOf = (i, n) => (i === n - 1 && n > 1 && i % COL.length === 0 ? COL[3] : COL[i % COL.length]);
  const RAD = 346;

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
      g.save(); g.rotate((i + 0.5) * seg); A.label(g, fs > 14 ? M.nm(p, short(p.name, 18)) : short(p.name, 18), RAD - 16, 0, fs, C.ink, fs > 14 ? '#fff' : null, 'right'); g.restore();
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
    rules: ['Alle Felder sind gleich groß.', 'Der Name am Zeiger gewinnt.'],
    icon(g) {
      g.fillStyle = C.sky; g.fillRect(0, 0, 320, 208); A.blob(g, 160, 230, 230, 60, C.grass, 4);
      const n = 10; for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(160, 104); g.arc(160, 104, 90, i * TAU / n + 0.3, (i + 1) * TAU / n + 0.3); g.closePath(); g.fillStyle = colorOf(i, n); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 3; g.stroke(); }
      A.blob(g, 160, 104, 90, 90, null, 5); A.blob(g, 160, 104, 40, 40, C.milk, 4); A.cowHead(g, 160, 106, 58, { mood: 'happy' }); pointer(g, 258, 104, 0.6, 0);
    },
    start({ stage, order, finish }) {
      const list = M.shuffle(order), n = list.length, seg = TAU / n, win = list.indexOf(order[0]);
      const at = 0.08 + 0.84 * (M.randInt(1e6) / 1e6); // zufällige Stelle im Feld
      const total = TAU * (n > 200 ? 5 : 7) - (win + at) * seg - Math.PI / 2, D = 11, WAIT = 1, X = 805, Y = 650, TOP = Y - RAD - 24;
      let img = null, over = false, boom = false, idx = 0, prev = -1, kick = 0, lastTick = 0;
      const fx = M.particles();
      let mark = null, zeilen = [], winkel = 0, zoom = 1;
      // Hier nur Suche und Markieren, die Kamera fährt von selbst
      const kam = M.kamera({
        stage, anker: [800, 450], zmin: 1, zmax: 1, nurSuche: true,
        ziel: () => ({ x: 800, y: 450, z: 1 }), gewaehlt: (i) => { mark = i; return true; },
        klick(wx, wy, sx, sy) {
          const [lx, ly, lw, lh] = M.frei.rechts;
          if (sx > lx && sx < lx + lw && sy > ly && sy < ly + lh) { const z = sy > ly + 46 && zeilen.find(([y]) => Math.abs(y - sy) < 24); return z ? z[1] : null; }
          // Zum Schluss ist das Rad um den Zeiger vergrößert: Klick auf die normale Größe zurückrechnen
          const dx = (sx - X) / zoom, dy = (sy - TOP) / zoom + TOP - Y, d = Math.hypot(dx, dy);
          return d > 90 && d < RAD ? Math.floor((((Math.atan2(dy, dx) - winkel) % TAU) + TAU) % TAU / seg) % n : null;
        },
        liste: () => list.map((p, i) => ({ id: i, name: p.name })),
      });
      const scene = M.scene(stage, (g, dt, t) => {
        img = img || paint(list);
        const u = M.clamp((t - WAIT) / D, 0, 1), rot = total * (1 - Math.pow(1 - u, 4));
        const pos = (((-Math.PI / 2 - rot) % TAU) + TAU) % TAU / seg; // Feld unter dem Zeiger (Zeiger steht oben)
        winkel = rot; idx = Math.min(n - 1, Math.floor(pos));
        if (idx !== prev) { if (prev >= 0) { kick = -0.32; if (t - lastTick > 0.05) { lastTick = t; M.sfx.tick(); } } prev = idx; }
        kick *= Math.pow(0.001, dt);
        const stopped = u >= 1;

        A.meadow(g, t, 520);
        // Zum Schluss fährt der Blick langsam an den Zeiger heran
        const e = M.clamp((u - 0.62) / 0.33, 0, 1); zoom = 1 + (n > 60 ? 1 : 0.55) * e * e * (3 - 2 * e);
        g.save(); g.translate(X, TOP); g.scale(zoom, zoom); g.translate(-X, -TOP);
        A.blob(g, X, Y, RAD + 24, RAD + 24, C.milk, 6);
        for (let i = 0; i < 24; i++) A.blob(g, X + Math.cos((i + 0.5) * TAU / 24) * (RAD + 13), Y + Math.sin((i + 0.5) * TAU / 24) * (RAD + 13), 7, 7, (Math.floor(t * (stopped ? 8 : 4)) + i) % 2 ? C.sun : C.rose, 2);
        g.save(); g.translate(X, Y); g.rotate(rot); g.drawImage(img, -RAD - 10, -RAD - 10, RAD * 2 + 20, RAD * 2 + 20);
        if (mark != null) { // gesuchter Name: Feld umrandet, bei schmalen Feldern mit Fähnchen
          g.beginPath(); if (n > 1) g.moveTo(0, 0); g.arc(0, 0, RAD, mark * seg, (mark + 1) * seg); g.closePath(); g.strokeStyle = C.ink; g.lineWidth = 11; g.stroke(); g.strokeStyle = C.sun; g.lineWidth = 6; g.stroke();
          const a = (mark + 0.5) * seg; A.blob(g, Math.cos(a) * (RAD + 13), Math.sin(a) * (RAD + 13), 17, 17, C.rose, 5);
        }
        g.restore();
        A.blob(g, X, Y, 78, 78, C.milk, 6); A.cowHead(g, X, Y + 4, 114, { mood: stopped ? 'happy' : 'normal', tilt: Math.sin(t * 3) * 0.1, blink: t % 3 < 0.12 });
        g.restore();
        g.save(); g.translate(X, TOP - 28); g.rotate(-Math.PI / 2); pointer(g, 0, 0, 1.1, kick); g.restore();

        // Name unter dem Zeiger, groß
        const pulse = stopped ? 1 + Math.sin(t * 9) * 0.02 : 1;
        g.save(); g.translate(X, 122); g.scale(pulse, pulse);
        A.box(g, -365, -58, 730, 116, 34, stopped ? C.sun : colorOf(idx, n), 6);
        const nm = short(list[idx].name, 25); A.label(g, M.nm(list[idx], nm), 0, 3, Math.min(62, 1080 / nm.length)); g.restore();

        // Nachbarfelder als schmale Liste, anklickbar
        const [lx, ly, lw, lh] = M.frei.rechts;
        A.box(g, lx, ly, lw, lh, 26, C.milk, 4); A.label(g, mark != null ? 'Markiert: ' + M.nm(list[mark], short(list[mark].name, 16)) : n === 1 ? 'Ein Name im Rad' : `${n} Namen im Rad`, lx + lw / 2, ly + 25, mark != null ? 21 : 23, mark != null ? '#c92f66' : C.ink, null);
        g.save(); g.beginPath(); g.rect(lx + 4, ly + 46, lw - 8, lh - 52); g.clip();
        const slow = n < 2 ? 0 : 0.5 - (pos - idx); zeilen = [];
        for (let o = -3; o <= 3; o++) {
          if (n < 7 && Math.abs(o) > (n - 1) / 2) continue;
          const i = ((idx + o) % n + n) % n, y = ly + 168 - (o + slow) * 50; zeilen.push([y, i]);
          A.box(g, lx + 14, y - 21, lw - 28, 42, 13, colorOf(i, n), o ? (i === mark ? 4 : 0) : 5); A.label(g, M.nm(list[i], short(list[i].name, 18)), lx + lw / 2, y, 22, C.ink, '#fff');
        }
        g.restore();

        if (stopped && !boom) { boom = true; M.sfx.win(); for (const x of [500, 800, 1100]) fx.burst(x, 400, { n: 60, speed: 480 }); }
        fx.draw(g, dt);
        if (t > WAIT + D + 1) M.platz23(g, [1, 2].map((k) => (order[k] ? order[k].name : null)), 188, 325);
        if (t > WAIT + D + 3.4 && !over) { over = true; finish({ winner: order[0] }); }
      });
      return { stop: () => { kam.stop(); scene.stop(); }, kam, marke: () => mark, shown: () => list[idx], info: () => ({ seconds: D }) };
    },
  });
})();
