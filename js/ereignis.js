/* Seltene Ereignisse mitten in einer Runde. Bisher eines: Es wächst zehn Sekunden lang und beendet dann die Runde für alle. */
(() => {
  'use strict';
  const M = window.MUH, { el, C, art: A } = M, DAUER = 10, ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const probe = new URLSearchParams(location.search).get('ereignis'); // ?ereignis=1 löst es kurz nach dem Start aus

  // Zackiger Stern: n Zacken, r innen, z Länge der Zacken
  const zacken = (g, x, y, r, z, n, dreh, saat) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = dreh + i / (n * 2) * Math.PI * 2, q = i % 2 ? r : r + z * (0.45 + 0.55 * Math.abs(Math.sin(i * 12.9 + saat))); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };
  const blitz = (g, x, y, a, von, bis) => { g.beginPath(); for (let i = 0; i <= 7; i++) { const q = von + (bis - von) * i / 7, k = i && i < 7 ? (Math.random() - 0.5) * (bis - von) * 0.22 : 0; g.lineTo(x + Math.cos(a) * q - Math.sin(a) * k, y + Math.sin(a) * q + Math.cos(a) * k); } g.stroke(); };

  // Läuft unabhängig vom Spiel über der Zeichenfläche. aus() beendet die Runde.
  M.ereignis = (stage, opts, aus) => {
    if (!probe && !M.ei(100)) return { stop() {} };
    const d = +opts.dauer || 0; let warte = probe ? 8 : d ? Math.min(d * M.rnd(0.35, 0.55) + 4, d - 13) : M.rnd(45, 80), t = 0, letzte = 0, raf = 0, puls = 0, c = null, g = null, tot = false;
    const X = 0.5, Y = 0.36;
    const stop = () => { tot = true; cancelAnimationFrame(raf); if (c) c.remove(); for (const s of stage.querySelectorAll('.scene')) s.style.translate = ''; };
    const lauf = (jetzt) => {
      if (tot) return; raf = requestAnimationFrame(lauf);
      const dt = M.paused ? 0 : Math.min(0.05, letzte ? (jetzt - letzte) / 1000 : 0); letzte = jetzt;
      if ((warte -= dt) > 0) return;
      if (!c) { c = el('canvas.ereignis'); stage.append(c); g = c.getContext('2d'); }
      const w = Math.round(stage.clientWidth), h = Math.round(stage.clientHeight); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      t += dt; const u = Math.min(1, t / DAUER), gross = Math.hypot(w, h) * 0.62, r = 5 + 14 * Math.min(1, t) + gross * u ** 2.8, x = w * X, y = h * Y;
      if ((puls -= dt) <= 0) { puls = 0.8 - u * 0.45; M.sfx.grollen(u); }
      g.clearRect(0, 0, w, h); g.fillStyle = `rgba(40,0,14,${0.5 * u})`; g.fillRect(0, 0, w, h);
      const hof = g.createRadialGradient(x, y, r * 0.4, x, y, r * 2.6 + 40); hof.addColorStop(0, 'rgba(255,60,40,.85)'); hof.addColorStop(0.4, 'rgba(230,20,40,.42)'); hof.addColorStop(1, 'rgba(160,0,30,0)'); g.fillStyle = hof; g.fillRect(0, 0, w, h);
      // Druckwellen
      for (let i = 0; i < 3; i++) { const k = (t * 0.55 + i / 3) % 1; g.strokeStyle = `rgba(255,70,60,${(1 - k) * 0.6 * Math.min(1, u * 3)})`; g.lineWidth = 2 + 7 * u; g.beginPath(); g.arc(x, y, r * (1 + k * 1.7) + 6, 0, 7); g.stroke(); }
      g.lineJoin = 'round'; const atmen = 1 + Math.sin(t * 9) * 0.03;
      zacken(g, x, y, r * atmen, r * 0.5 + 5, 22, t * 0.25, Math.floor(t * 7)); g.fillStyle = '#c1121f'; g.fill(); g.strokeStyle = C.ink; g.lineWidth = Math.min(7, 2 + r * 0.05); g.stroke();
      zacken(g, x, y, r * 0.8 * atmen, r * 0.32, 18, -t * 0.4, Math.floor(t * 9) + 5); g.fillStyle = '#ff3b30'; g.fill();
      const kern = g.createRadialGradient(x, y, 0, x, y, r * 0.8); kern.addColorStop(0, '#fff3e6'); kern.addColorStop(0.35, '#ffb199'); kern.addColorStop(1, 'rgba(255,59,48,0)'); g.fillStyle = kern; g.beginPath(); g.arc(x, y, r * 0.8, 0, 7); g.fill();
      if (!ruhig) { g.strokeStyle = 'rgba(255,170,150,.9)'; g.lineWidth = 1.5 + u * 3; for (let i = 0; i < 2 + u * 7; i++) blitz(g, x, y, Math.random() * 7, r * 1.1, r * (1.5 + Math.random() * 0.7) + 14); const s = u * u * 9; for (const q of stage.querySelectorAll('.scene')) q.style.translate = `${(Math.random() - 0.5) * s}px ${(Math.random() - 0.5) * s}px`; }
      if (u > 0.9) { g.fillStyle = `rgba(255,225,215,${(u - 0.9) * 10})`; g.fillRect(0, 0, w, h); }
      if (t >= DAUER + 0.15) { stop(); M.sfx.knall(); aus(); }
    };
    raf = requestAnimationFrame(lauf);
    return { stop };
  };

  // Schlussbild: Alle sind verglüht, niemand gewinnt
  M.verglueht = (stage, players, knoepfe) => {
    const leute = M.shuffle(players).slice(0, 12), c = el('canvas'), box = el('div.verglueht', null, c, el('div.vg-text', null, el('h1', null, 'Supernova Rot'), el('p', null, 'Niemand gewinnt. Aluna und der ganze Chat sind verglüht.'), el('div.btns', null, knoepfe), el('small', null, 'Mit Grüßen von Jay Riddle und Nysa')));
    stage.replaceChildren(box); const g = c.getContext('2d'), sterne = Array.from({ length: 110 }, () => [Math.random(), Math.random(), 0.6 + Math.random() * 1.8, Math.random() * 7]), funken = Array.from({ length: 46 }, () => [Math.random(), Math.random(), 0.02 + Math.random() * 0.05, 1 + Math.random() * 3]);
    let raf = 0, t = 0, letzte = 0;
    const bild = (jetzt) => {
      raf = requestAnimationFrame(bild); const dt = Math.min(0.05, letzte ? (jetzt - letzte) / 1000 : 0); letzte = jetzt; t += dt;
      const w = Math.round(box.clientWidth), h = Math.round(box.clientHeight); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const s = Math.min(w / 1600, h / 900);
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#12030b'; g.fillRect(0, 0, w, h);
      for (const [x, y, r, k] of [[0.5, 0.3, 0.62, 0.5], [0.26, 0.66, 0.42, 0.3], [0.78, 0.7, 0.46, 0.34]]) { const v = g.createRadialGradient(w * x, h * y, 0, w * x, h * y, w * r); v.addColorStop(0, `rgba(214,24,44,${k + Math.sin(t + x * 9) * 0.05})`); v.addColorStop(1, 'rgba(90,0,24,0)'); g.fillStyle = v; g.fillRect(0, 0, w, h); }
      for (const [x, y, r, p] of sterne) { g.globalAlpha = 0.45 + 0.4 * Math.sin(t * 1.6 + p); g.fillStyle = '#ffe3dc'; g.beginPath(); g.arc(x * w, y * h, r * s + 0.4, 0, 7); g.fill(); } g.globalAlpha = 1;
      for (const f of funken) { f[1] -= f[2] * dt; if (f[1] < -0.02) f[1] = 1.02; g.fillStyle = '#ff6a4d'; g.beginPath(); g.arc(f[0] * w + Math.sin(t + f[0] * 20) * 8, f[1] * h, f[3] * s, 0, 7); g.fill(); }
      g.lineJoin = g.lineCap = 'round';
      const kopf = (x, y, gr, name, i) => { x += Math.sin(t * 0.7 + i * 2) * 14; y += Math.cos(t * 0.6 + i) * 12; g.save(); g.setTransform(s, 0, 0, s, w / 2 - 800 * s, h / 2 - 450 * s); for (let k = 0; k < 3; k++) { const z = (t * 0.35 + k / 3 + i * 0.17) % 1; g.globalAlpha = (1 - z) * 0.5; A.blob(g, x + Math.sin(z * 6 + k) * 10, y - gr * 0.55 - z * gr * 0.8, gr * (0.1 + z * 0.14), gr * (0.08 + z * 0.12), '#6d5560'); } g.globalAlpha = 1; A.cowHead(g, x, y, gr, { mood: 'dizzy', spots: '#2b1a24', tilt: Math.sin(t * 0.5 + i) * 0.3 }); A.blob(g, x - gr * 0.2, y - gr * 0.28, gr * 0.13, gr * 0.09, 'rgba(43,26,36,.55)'); if (name) A.label(g, name, x, y + gr * 0.72, Math.max(20, gr * 0.2), '#fff', '#3a0a18'); g.restore(); };
      leute.forEach((p, i) => { const links = i % 2, z = Math.floor(i / 2); kopf(links ? 285 - (z % 2) * 160 : 1315 + (z % 2) * 160, 150 + z * 118, 78, p.name, i + 1); });
      kopf(800, 190, 170, 'Aluna', 0);
    };
    raf = requestAnimationFrame(bild); return () => cancelAnimationFrame(raf);
  };
})();
