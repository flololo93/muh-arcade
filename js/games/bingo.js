/* Kuhfladen-Bingo: Jeder Name bekommt ein Feld auf der Wiese. Die Kuh entscheidet (gewonnen hat order[0]). */
(() => {
  'use strict';
  const M = window.MUH, { art: A, C } = M;
  const X0 = 430, Y0 = 150, FW = 750, FH = 620;

  const fladen = (g, x, y, k = 1) => {
    A.blob(g, x, y + 6 * k, 30 * k, 13 * k, '#7a4a2b', 4); A.blob(g, x, y - 4 * k, 21 * k, 11 * k, '#8d5834', 4); A.blob(g, x + 2 * k, y - 14 * k, 11 * k, 8 * k, '#a06a42', 4);
    g.fillStyle = C.ink; for (const d of [-1, 1]) A.blob(g, x + d * 7 * k, y - 1 * k, 2.6 * k, 3.6 * k, C.ink);
    g.strokeStyle = C.ink; g.lineWidth = 2.6 * k; g.beginPath(); g.arc(x, y + 4 * k, 4.5 * k, 0.2, Math.PI - 0.2); g.stroke();
  };
  const passt = (name, w, max) => Math.min(max, w * 1.72 / name.length);

  M.games.push({
    id: 'bingo', cat: 'los', order: 4, name: 'Kuhfladen-Bingo',
    tagline: 'Jeder hat ein Feld auf der Wiese. Wo lässt die Kuh was fallen?',
    rules: ['Jeder Name bekommt ein Feld.', 'Die Kuh spaziert los und bleibt irgendwann stehen.', 'Landet der Fladen auf deinem Feld, gewinnst du.'],
    icon(g) {
      g.fillStyle = C.grass; g.fillRect(0, 0, 320, 208);
      for (let i = 0; i < 24; i++) { g.fillStyle = (i + Math.floor(i / 6)) % 2 ? '#a9e694' : '#7fd070'; g.fillRect((i % 6) * 54, Math.floor(i / 6) * 52, 54, 52); }
      fladen(g, 82, 160, 1.15); A.cow(g, 190, 172, 128, { mood: 'happy', seed: 4, bell: C.sun });
    },
    start({ stage, order, finish }) {
      const n = order.length, cols = Math.max(1, Math.min(n, Math.round(Math.sqrt(n * FW / FH / 1.9)) || 1)), rows = Math.ceil(n / cols), cw = FW / cols, ch = FH / rows;
      const feld = M.shuffle(order), fx = M.particles();
      const mitte = (i) => { const r = Math.floor(i / cols), inRow = r === rows - 1 ? n - r * cols : cols; return { x: X0 + (i % cols + 0.5) * (FW / inRow), y: Y0 + (r + 0.5) * ch, w: FW / inRow }; };
      const zelle = (x, y) => { const r = M.clamp(Math.floor((y - Y0) / ch), 0, rows - 1), inRow = r === rows - 1 ? n - r * cols : cols; return r * cols + M.clamp(Math.floor((x - X0) / (FW / inRow)), 0, inRow - 1); };
      const ziel = feld.indexOf(order[0]), sieg = mitte(ziel);
      // Der Spaziergang: ein paar Schein-Stopps, dann das Siegerfeld. Der Punkt ist die Stelle unter dem Schwanz.
      const stopps = [{ x: X0 + FW / 2, y: Y0 + FH + 60 }];
      for (let i = 0; i < 5; i++) { let p, tries = 0; do p = mitte(Math.floor(Math.random() * n)); while (tries++ < 20 && Math.hypot(p.x - stopps[i].x, p.y - stopps[i].y) < 200); stopps.push(p); }
      stopps.push({ x: sieg.x + M.rnd(-0.22, 0.22) * sieg.w, y: sieg.y + M.rnd(-0.12, 0.2) * ch });
      const teile = []; let zeit = 1.5;
      for (let i = 1; i < stopps.length; i++) {
        const a = stopps[i - 1], b = stopps[i], geh = M.clamp(Math.hypot(b.x - a.x, b.y - a.y) / 210, 1.1, 3), steh = i === stopps.length - 1 ? 2.6 : M.rnd(0.7, 1.5);
        teile.push({ a, b, von: zeit, bis: zeit + geh, frei: zeit + geh + steh, bogen: M.rnd(-60, 60) }); zeit += geh + steh;
      }
      const PLUMPS = zeit, KS = M.clamp(Math.min(ch * 1.5, 150), 74, 150), zoomZiel = M.clamp(230 / Math.min(cw, ch * 2), 1.25, 9);
      const bild = M.el('canvas', { width: FW * 2, height: FH * 2 }), b = bild.getContext('2d'); b.scale(2, 2); b.translate(-X0, -Y0); b.lineJoin = 'round';
      const gleich = passt('x'.repeat(M.clamp(Math.max(...order.map((p) => p.name.length)), 8, 16)), cw * 0.9, 30);
      const male = () => {
        for (let i = 0; i < n; i++) {
          const m = mitte(i), r = Math.floor(i / cols);
          b.fillStyle = (i % cols + r) % 2 ? '#b4eba0' : '#8fdc7a'; b.fillRect(m.x - m.w / 2, m.y - ch / 2, m.w + 0.5, ch + 0.5);
          b.strokeStyle = 'rgba(255,255,255,.8)'; b.lineWidth = M.clamp(cw / 50, 0.6, 3); b.strokeRect(m.x - m.w / 2, m.y - ch / 2, m.w, ch);
          const s = Math.min(gleich * 1.35, passt(feld[i].name, m.w * 0.9, Math.min(30, ch * 0.5))); if (s >= 3) A.label(b, s > 8 ? M.nm(feld[i]) : feld[i].name, m.x, m.y + ch * 0.12, s, C.ink, s > 8 ? '#fff' : null);
        }
      };
      let gemalt = false, lag = false, fertig = false, muh = 0, letzte = -1;
      const scene = M.scene(stage, (g, dt, t) => {
        if (!gemalt) { gemalt = true; male(); }
        let teil = teile.find((q) => t < q.frei) || teile.at(-1); const u = M.clamp((t - teil.von) / (teil.bis - teil.von), 0, 1), e = u * u * (3 - 2 * u);
        const px = M.lerp(teil.a.x, teil.b.x, e), py = M.lerp(teil.a.y, teil.b.y, e) + Math.sin(e * Math.PI) * teil.bogen, geht = u > 0 && u < 1;
        const dir = teil.b.x >= teil.a.x ? 1 : -1, steht = t >= teil.bis && t < teil.frei, vorbei = t >= PLUMPS;
        if (steht && muh !== teil) { muh = teil; if (Math.random() < 0.6 || teil === teile.at(-1)) M.sfx.muh(); }
        const z = 1 + (zoomZiel - 1) * M.ease(M.clamp((t - teile.at(-1).bis - 0.4) / 2.6, 0, 1));
        A.meadow(g, t, 90);
        g.save(); g.beginPath(); if (z > 1.01) { g.rect(320, 130, 940, 740); g.clip(); }
        const mx = M.lerp(800, stopps.at(-1).x, Math.min(1, (z - 1) * 2)), my = M.lerp(460, stopps.at(-1).y, Math.min(1, (z - 1) * 2));
        g.translate(800, 460); g.scale(z, z); g.translate(-mx, -my);
        A.box(g, X0 - 8, Y0 - 8, FW + 16, FH + 16, 12, C.wood, 5); g.drawImage(bild, X0, Y0, FW, FH);
        const hier = zelle(px, py), m = mitte(hier);
        if (t > 1.5 && py < Y0 + FH) { g.fillStyle = vorbei ? 'rgba(255,216,77,.75)' : 'rgba(255,255,255,.45)'; g.fillRect(m.x - m.w / 2, m.y - ch / 2, m.w, ch); if (vorbei) { const s = passt(feld[hier].name, m.w * 0.9, ch * 0.4); A.label(g, M.nm(feld[hier]), m.x, m.y - ch * 0.25, s); } }
        const ks = KS / Math.pow(z, 0.75), weg = vorbei ? M.ease(M.clamp((t - PLUMPS - 0.3) / 1.6, 0, 1)) * ks * 1.3 : 0;
        const fall = M.clamp((t - PLUMPS) / 0.25, 0, 1); if (vorbei) fladen(g, px, py - (1 - fall) * ks * 0.4, ks / 120 * (0.6 + 0.4 * fall));
        A.cow(g, px + dir * (ks * 0.62 + weg), py + ks * 0.12, ks, { dir, t, seed: 4, bell: C.sun, walk: geht || (weg && weg < ks * 1.29) ? t * 11 : null, mood: vorbei ? 'happy' : 'normal' });
        g.restore();
        if (vorbei && !lag) { lag = true; M.sfx.splash(); M.sfx.win(); fx.burst(800, 440, { n: 70, speed: 460 }); }
        if (hier !== letzte && t > 1.5) { letzte = hier; if (!vorbei) M.sfx.tick(); }
        // Anzeige
        A.box(g, 480, 56, 640, 78, 26, vorbei ? C.sun : C.milk, 5);
        const text = t < 1.5 ? `${n} ${n === 1 ? 'Feld' : 'Felder'}` : feld[hier].name; A.label(g, t < 1.5 ? text : M.nm(feld[hier]), 800, 97, passt(text, 600, 46), C.ink, null);
        if (steht && !vorbei && t > teil.bis + 0.2) A.label(g, teil === teile.at(-1) ? 'Oh oh …' : 'Hmm …', 800, 820, 52, C.rose);
        if (t > PLUMPS + 1.6) M.platz23(g, [1, 2].map((k) => (order[k] ? order[k].name : null)), 800);
        fx.draw(g, dt);
        if (t > PLUMPS + 4.2 && !fertig) { fertig = true; finish({ winner: order[0] }); }
      });
      return { stop() { scene.stop(); } };
    },
  });
})();
