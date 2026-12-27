/* Seltene Ereignisse mitten in einer Runde. Die Spiele sagen über run.ereignisse, was bei ihnen möglich ist.
   ?ereignis=1 löst die Supernova aus, ?ereignis=beben, muhnami, dunkel, ufo, mini, riese, zeitlupe oder kuhnado das jeweilige Ereignis. */
(() => {
  'use strict';
  const M = window.MUH, { el, C, art: A } = M, DAUER = 10, ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const probe = new URLSearchParams(location.search).get('ereignis'); // ?ereignis=1 löst es kurz nach dem Start aus

  // Zackiger Stern: n Zacken, r innen, z Länge der Zacken
  const zacken = (g, x, y, r, z, n, dreh, saat) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = dreh + i / (n * 2) * Math.PI * 2, q = i % 2 ? r : r + z * (0.45 + 0.55 * Math.abs(Math.sin(i * 12.9 + saat))); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };
  const blitz = (g, x, y, a, von, bis) => { g.beginPath(); for (let i = 0; i <= 7; i++) { const q = von + (bis - von) * i / 7, k = i && i < 7 ? (Math.random() - 0.5) * (bis - von) * 0.22 : 0; g.lineTo(x + Math.cos(a) * q - Math.sin(a) * k, y + Math.sin(a) * q + Math.cos(a) * k); } g.stroke(); };

  // Läuft unabhängig vom Spiel über der Zeichenfläche. aus() beendet die Runde. Die Wartezeit zählt erst ab dem Moment, in dem die Runde wirklich läuft.
  const supernova = (stage, opts, aus, tun) => {
    const d = +(opts.dauer || tun.dauer) || 0; let an = false, warte = probe ? 4 : d ? Math.min(d * M.rnd(0.35, 0.55), d - 13) : M.rnd(41, 76), t = 0, letzte = 0, raf = 0, puls = 0, c = null, g = null, tot = false;
    const X = 0.5, Y = 0.36;
    const stop = () => { tot = true; cancelAnimationFrame(raf); if (c) c.remove(); M.ruck = [0, 0]; };
    const lauf = (jetzt) => {
      if (tot) return; raf = requestAnimationFrame(lauf);
      const dt = M.paused ? 0 : Math.min(0.05, letzte ? (jetzt - letzte) / 1000 : 0); letzte = jetzt;
      if (!an && !(an = tun.bereit())) return;
      if ((warte -= dt) > 0) return;
      if (!c) { if (!tun.bereit()) { warte = 1; return; } passiert(); c = el('canvas.ereignis'); stage.append(c); g = c.getContext('2d'); }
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
      if (!ruhig) { g.strokeStyle = 'rgba(255,170,150,.9)'; g.lineWidth = 1.5 + u * 3; for (let i = 0; i < 2 + u * 7; i++) blitz(g, x, y, Math.random() * 7, r * 1.1, r * (1.5 + Math.random() * 0.7) + 14); const s = u * u * 9; M.ruck = [(Math.random() - 0.5) * s, (Math.random() - 0.5) * s]; }
      if (u > 0.9) { g.fillStyle = `rgba(255,225,215,${(u - 0.9) * 10})`; g.fillRect(0, 0, w, h); }
      if (t >= DAUER + 0.15) { stop(); M.sfx.knall(); aus(); }
    };
    raf = requestAnimationFrame(lauf);
    return { stop };
  };

  /* ---------- Ereignisse, nach denen es weitergeht ---------- */
  const CHANCE = 10, AB = 3; // jedes Ereignis etwa jede 10. Runde, frühestens im dritten Spiel. Nach jedem Ereignis dauert es mindestens ein Spiel länger bis zum nächsten
  // Weg einer Kuh durch den Wirbelsturm, u von 0 bis 1
  M.wirbel = ([x0, y0], [x1, y1], u) => { const e = M.ease(u), h = Math.sin(u * Math.PI), a = u * 21 + x0; return [M.lerp(x0, x1, e) * (1 - h * 0.6) + 805 * h * 0.6 + Math.cos(a) * 210 * h, M.lerp(y0, y1, e) - h * 120 + Math.sin(a) * 60 * h]; };
  const front = (t, x0, x1) => x0 - 150 + t / 4 * (x1 - x0 + 1500);
  const kuh = (g, farbe, x, y, s, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(A.sprite(farbe, 'dizzy', -1, 60), -s, -s * 1.35, s * 2, s * 1.5); g.restore(); };

  /* wann(t): ab hier greift das Ereignis ins Spiel ein. bild(g, t, info, x0, x1): malt darüber */
  const ART = {
    beben: { titel: 'Erdbeben!', dauer: 3, wann: (t) => t > 0.9, ton: () => M.sfx.grollen(0.9), bild(g, t, info, x0, x1) {
      const k = Math.min(1, t * 1.6), aus = Math.min(1, (3 - t) * 2), r = M.seeded('riss'); g.globalAlpha = aus;
      for (let j = 0; j < 3; j++) { let x = [430, 800, 1190][j], y = 900; const p = [[x, y]]; for (let i = 0; i < 9 * k; i++) p.push([x += (r() - 0.5) * 95, y -= 42 + r() * 26]); for (const [w, c] of [[15, C.ink], [6, '#8d5834']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p.forEach(([a, b]) => g.lineTo(a, b)); g.stroke(); } }
      for (let i = 0; i < 16; i++) { const q = (t * 0.9 + i * 0.137) % 1, x = M.lerp(x0, x1, (i * 0.618) % 1); g.globalAlpha = aus * (1 - q) * 0.8; A.blob(g, x, 880 - q * 190, 26 + q * 60, 20 + q * 42, '#d9c3a5'); } g.globalAlpha = 1;
    } },
    muhnami: { titel: 'Kuhmuhnami!', dauer: 4, wann: (t, x0, x1) => front(t, x0, x1) > 1390, ton: () => M.sfx.splash(), bild(g, t, info, x0, x1) {
      const f = front(t, x0, x1), h = 1250, top = 190; // Milchwelle von links nach rechts
      const form = (d) => { g.beginPath(); g.moveTo(f - h - 260, 960); g.quadraticCurveTo(f - h, 700 + d, f - h * 0.62, 470 + d); for (let i = 0; i <= 10; i++) { const u = i / 10; g.lineTo(f - h * 0.62 + u * h * 0.5, 470 + d - Math.sin(u * 1.57) * (470 - top) + Math.sin(t * 9 + i * 1.3) * 11 * Math.min(1, i / 3)); } g.bezierCurveTo(f + 90, top - 30 + d, f + 170, 300 + d, f + 60, 400 + d); g.bezierCurveTo(f + 70, 320 + d, f - 40, 300 + d, f - 60, 430 + d); g.quadraticCurveTo(f - 60, 720, f + 40, 960); g.closePath(); };
      form(0); g.fillStyle = '#fffaf3'; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 8; g.stroke();
      g.save(); g.clip(); for (const [d, c] of [[90, '#ffe9ef'], [210, '#ffd3df'], [350, '#ffc1d2']]) { form(d); g.fillStyle = c; g.fill(); }
      for (let i = 0; i < 7; i++) A.blob(g, f - 220 - i * 150, 560 + (i * 97) % 260, 70, 34, 'rgba(74,44,77,.13)', 0, 0.3); g.restore();
      (info.farben || []).slice(0, 14).forEach((c, i) => kuh(g, c, f - 130 - (i * 73) % 720, 420 + (i * 131) % 330 + Math.sin(t * 6 + i) * 22, 46, t * 3 + i));
      for (let i = 0; i < 12; i++) { const a = i * 2.4 + t * 7; A.blob(g, f + 30 + Math.cos(a) * 85, 330 + Math.sin(a) * 95, 11 + (i % 3) * 8, 11 + (i % 3) * 8, '#fff', 4); }
    } },
    dunkel: { titel: 'Stromausfall!', dauer: 10, ton: () => M.sfx.bad(), bild(g, t, info, x0, x1, y0, y1, tun) {
      const an = t < 0.5 ? (Math.floor(t * 14) % 2 ? 0.9 : 0.35) : t > 9.4 ? (Math.floor(t * 12) % 2 ? 0.2 : 0.8) : 0.965, [x, y, r = 190] = tun.dunkel();
      const d = g.createRadialGradient(x, y, r * 0.45, x, y, r); d.addColorStop(0, 'rgba(18,10,28,0)'); d.addColorStop(1, `rgba(18,10,28,${an})`); g.fillStyle = d; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    } },
    ufo: { titel: 'UFO-Alarm!', dauer: 8.6, wann: (t) => t > 1.6, ton: () => M.sfx.plop(), bild(g, t, info, x0, x1) {
      const seit = t - 1.6, da = seit > 0, z = info.x || 805, oben = 150, k = da ? Math.min(1, seit * 2) : 0;
      let x = t < 1.6 ? M.lerp(x0 - 250, 805, M.ease(t / 1.6)) : M.lerp(805, z, M.ease(k)); if (t > 7.4) x = M.lerp(z, x1 + 300, ((t - 7.4) / 1.2) ** 2); else x += Math.sin(t * 2.6) * 10;
      const strahl = da && seit < 1.1 ? 1 : da && seit > 4 && seit < 5.6 ? 1 : 0, u = info.y || 640, hub = !da ? 0 : seit < 1.1 ? seit / 1.1 : seit < 4 ? 1 : Math.max(0, 1 - (seit - 4));
      if (strahl) { g.beginPath(); g.moveTo(x - 70, oben + 20); g.lineTo(x + 70, oben + 20); g.lineTo(x + 230, u + 40); g.lineTo(x - 230, u + 40); g.closePath(); g.fillStyle = `rgba(255,240,120,${0.42 + Math.sin(t * 22) * 0.08})`; g.fill(); }
      if (da && hub < 1 && seit < 5.05) { const y = M.lerp(u, oben + 30, M.ease(hub)), s = 1 - hub * 0.6; if (info.aluna) { g.save(); g.translate(x, y); g.rotate(Math.sin(t * 9) * 0.3); A.cow(g, 0, 40 * s, 140 * s, { mood: 'dizzy', bell: C.sun, seed: 3, aluna: true }); g.restore(); } else (info.farben || []).slice(0, 14).forEach((c, i) => kuh(g, c, x + Math.cos(i * 2.4) * (1 - hub) * 170 * Math.sqrt((i + 1) / 14), y + Math.sin(i * 2.4) * 45 * (1 - hub), 44 * s, Math.sin(t * 8 + i) * 0.5)); }
      A.blob(g, x, oben - 40, 74, 62, '#d5f6ff', 6); A.blob(g, x, oben - 34, 34, 36, '#7ddb5a', 4.5); for (const d of [-1, 1]) A.blob(g, x + d * 12, oben - 40, 7, 11, C.ink); A.blob(g, x, oben, 165, 44, '#b98cff', 6.5); for (let i = -2; i < 3; i++) A.blob(g, x + i * 60, oben + 4, 13, 13, Math.floor(t * 6 + i + 9) % 2 ? C.sun : C.rose, 4);
    } },
    mini: { titel: 'Mini-Kühe!', dauer: 2.4, wann: (t) => t > 0.4, ton: () => M.sfx.plop() },
    riese: { titel: 'Riesenkuh!', dauer: 3.2, wann: (t) => t > 0.4, ton: () => M.sfx.muh() },
    zeitlupe: { titel: 'Zeitlupe!', dauer: 15, ton: () => M.sfx.muh(), bild(g, t, info, x0, x1, y0, y1) {
      const schnell = t > 10; M.tempo = schnell ? 2 : 0.5; const v = g.createRadialGradient(800, 450, 420, 800, 450, 1050); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, schnell ? 'rgba(255,120,60,.42)' : 'rgba(90,70,220,.42)'); g.fillStyle = v; g.fillRect(x0, y0, x1 - x0, y1 - y0);
      if (schnell && t < 12) titel(g, 'Und jetzt schnell!', t - 10);
    } },
    kuhnado: { titel: 'Kuhnado!', dauer: 4, wann: (t) => t > 0.7, ton: () => M.sfx.grollen(0.6), bild(g, t, info, x0, x1) {
      const x = t < 0.7 ? M.lerp(x0 - 300, 805, M.ease(t / 0.7)) : t > 3.5 ? M.lerp(805, x1 + 400, ((t - 3.5) / 0.5) ** 2) : 805 + Math.sin(t * 2) * 70;
      for (let i = 0; i < 12; i++) { const u = i / 11, w = 34 + u * u * 250, y = 800 - u * 610; A.blob(g, x + Math.sin(t * 7 + i * 0.55) * (10 + u * 30), y, w, 20 + u * 34, i % 2 ? 'rgba(196,205,222,.8)' : 'rgba(226,232,242,.8)', 4); }
      for (let i = 0; i < 12; i++) { const a = t * 9 + i * 1.7, u = (i * 0.37) % 1; A.blob(g, x + Math.cos(a) * (70 + u * 230), 780 - u * 540 + Math.sin(a) * 22, 6, 6, [C.leaf, '#8d5834', C.pink][i % 3], 2.5); }
    } },
  };
  const titel = (g, s, t) => { const k = Math.min(1, t * 7) * (1 + Math.max(0, 0.25 - t) * 0.8); g.globalAlpha = Math.min(1, (2 - t) * 3); if (t < 2 && k > 0.05) A.label(g, s, 805, 262, 96 * k, C.rose); g.globalAlpha = 1; };

  const klein = (stage, opts, name, tun) => {
    const E = ART[name], d = +(opts.dauer || tun.dauer) || 0; let warte = probe ? 7 : (d ? d * M.rnd(0.35, 0.6) : M.rnd(40, 75)), t = 0, letzte = 0, raf = 0, c = null, g = null, getan = false, info = {}, brumm = 0, tot = false;
    const schuetteln = (s) => { M.ruck = s && !ruhig ? [(Math.random() - 0.5) * s, (Math.random() - 0.5) * s] : [0, 0]; };
    const stop = () => { if (tot) return; tot = true; cancelAnimationFrame(raf); if (c) c.remove(); schuetteln(0); M.tempo = 1; };
    const lauf = (jetzt) => {
      if (tot) return; raf = requestAnimationFrame(lauf);
      const dt = M.paused ? 0 : Math.min(0.05, letzte ? (jetzt - letzte) / 1000 : 0); letzte = jetzt;
      if ((warte -= dt) > 0) return;
      if (!c) { if (!tun.bereit()) { warte = 1; return; } passiert(); c = el('canvas.ereignis'); stage.append(c); g = c.getContext('2d'); E.ton(); }
      const dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(stage.clientWidth * dpr), h = Math.round(stage.clientHeight * dpr); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      const s = Math.min(w / M.W, h / M.H), ox = (w - M.W * s) / 2, oy = (h - M.H * s) / 2, x0 = -ox / s, x1 = M.W - x0, y0 = -oy / s, y1 = M.H - y0;
      t += dt; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); if (t >= E.dauer) { stop(); return; }
      if (!getan && E.wann && E.wann(t, x0, x1)) { getan = true; if (!tun.bereit()) { stop(); return; } info = tun[name]() || {}; }
      if (name === 'beben' && dt) { schuetteln(22 * Math.min(1, t * 2, (3 - t))); if ((brumm -= dt) < 0) { brumm = 0.45; M.sfx.grollen(0.8); } }
      g.setTransform(s, 0, 0, s, ox, oy); g.lineJoin = g.lineCap = 'round';
      if (E.bild) E.bild(g, t, info, x0, x1, y0, y1, tun);
      titel(g, (tun.titel || {})[name] || E.titel, t); if (info.wer && t < 3.2) A.label(g, info.wer, 805, 340, 44);
    };
    raf = requestAnimationFrame(lauf); return { stop };
  };

  /* Sitzung: n = Spiele seit Beginn oder seit dem letzten Ereignis, e = Ereignisse bisher. Endet nach fünf Stunden Pause.
     Der Testmodus zählt für sich, damit Proben nichts verbrauchen. */
  const platz = () => (M.chat.testing ? 'sitzung.test' : 'sitzung'), sitzung = () => { const q = M.store.get(platz(), null); return q && Date.now() - q.z < 5 * 36e5 ? { n: q.n || 0, e: q.e || 0 } : { n: 0, e: 0 }; };
  const merken = (q) => M.store.set(platz(), { ...q, z: Date.now() });
  M.runde = () => { const q = sitzung(); q.n++; merken(q); };
  // Erst wenn wirklich etwas zu sehen ist, zählt es. Danach beginnt das Warten von vorn
  const passiert = () => { if (!probe) merken({ n: 0, e: sitzung().e + 1 }); };
  // tun.dauer: Rundenlänge, falls sie nicht in der Lobby gewählt wird. Die Supernova gibt es nur in Spielen, die sie aufführen
  M.ereignis = (stage, opts, aus, tun = {}) => {
    const nichts = { stop() {} }, los = (k) => (k === 'supernova' ? supernova(stage, opts, aus, tun) : klein(stage, opts, k, tun));
    if (probe) { const k = probe === '1' ? 'supernova' : probe; return tun[k] && (k === 'supernova' || ART[k]) ? los(k) : nichts; }
    const q = sitzung(); if (q.n < AB + q.e) return nichts;
    const dran = ['supernova', ...Object.keys(ART)].filter((k) => tun[k] && M.ei(CHANCE));
    return dran.length ? los(M.pick(dran)) : nichts;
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
      const kopf = (x, y, gr, name, i) => { x += Math.sin(t * 0.7 + i * 2) * 14; y += Math.cos(t * 0.6 + i) * 12; g.save(); g.setTransform(s, 0, 0, s, w / 2 - 800 * s, h / 2 - 450 * s); for (let k = 0; k < 3; k++) { const z = (t * 0.35 + k / 3 + i * 0.17) % 1; g.globalAlpha = (1 - z) * 0.5; A.blob(g, x + Math.sin(z * 6 + k) * 10, y - gr * 0.55 - z * gr * 0.8, gr * (0.1 + z * 0.14), gr * (0.08 + z * 0.12), '#6d5560'); } g.globalAlpha = 1; A.cowHead(g, x, y, gr, { mood: 'dizzy', spots: '#2b1a24', aluna: !i, tilt: Math.sin(t * 0.5 + i) * 0.3 }); A.blob(g, x - gr * 0.2, y - gr * 0.28, gr * 0.13, gr * 0.09, 'rgba(43,26,36,.55)'); if (name) A.label(g, name, x, y + gr * 0.72, Math.max(20, gr * 0.2), '#fff', '#3a0a18'); g.restore(); };
      leute.forEach((p, i) => { const links = i % 2, z = Math.floor(i / 2); kopf(links ? 285 - (z % 2) * 160 : 1315 + (z % 2) * 160, 150 + z * 118, 78, p.name, i + 1); });
      kopf(800, 190, 170, 'Aluna', 0);
    };
    raf = requestAnimationFrame(bild); return () => cancelAnimationFrame(raf);
  };
})();
