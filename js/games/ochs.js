/* Ochs am Berg: Der Chat schleicht den Berg hinauf. Wer läuft, wenn Aluna sich umdreht, purzelt zum letzten Zaun zurück. */
(() => {
  'use strict';
  const M = window.MUH, { art: A, C } = M;
  const OBEN = 300, UNTEN = 770, LAUF = 3, BLICK = 1.7, RUF = [3.2, 6.2]; // Unten am Berg dauert der Ruf länger als ein Lauf. Kurz vor dem Gipfel wird er kürzer: Wer erst beim Klick losrennt, wird meist erwischt
  const LEVEL = { leicht: { pause: 1.5 }, normal: { pause: 2.5 }, schwer: { pause: 4 } }, TAKT = (window.MUH_T || {}).takt || 18, SCHRITT = 20.4, T = window.MUH_T || {},  LAGER = [0, 20, 40, 60, 80];

  const ochse = (g, x, y, s, dreh, t, mood) => { // dreh 0 = schaut weg, 1 = schaut zum Chat
    A.blob(g, x, y + s * 0.5, s * 0.75, s * 0.16, 'rgba(74,44,77,.2)');
    A.blob(g, x, y + s * 0.1, s * 0.58, s * 0.45, C.milk, 5); A.blob(g, x - s * 0.25, y, s * 0.17, s * 0.14, C.spot); A.blob(g, x + s * 0.24, y + s * 0.2, s * 0.15, s * 0.12, C.spot);
    if (dreh > 0.5) { A.cowHead(g, x, y - s * 0.42, s * (0.85 + 0.15 * dreh), { mood, aluna: true }); if (!M.kopf) g.strokeStyle = C.ink; g.lineWidth = 6; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(x + d * s * 0.27, y - s * 0.68); g.lineTo(x + d * s * 0.05, y - s * 0.6); g.stroke(); } }
    else {
      for (const d of [-1, 1]) { A.blob(g, x + d * s * 0.2, y - s * 0.82, s * 0.07, s * 0.13, '#ffe9b0', 5, d * 0.45); A.blob(g, x + d * s * 0.42, y - s * 0.56 + Math.sin(t * 5 + d) * 2, s * 0.16, s * 0.09, C.milk, 5, d * 0.35); }
      A.blob(g, x, y - s * 0.44, s * 0.34, s * 0.38, C.milk, 5); A.blob(g, x + s * 0.12, y - s * 0.6, s * 0.14, s * 0.13, C.spot);
      g.strokeStyle = C.ink; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y + s * 0.05); g.quadraticCurveTo(x + Math.sin(t * 4) * s * 0.3, y + s * 0.2, x + Math.sin(t * 4) * s * 0.2, y + s * 0.42); g.stroke(); A.blob(g, x + Math.sin(t * 4) * s * 0.2, y + s * 0.45, 8, 11, C.spot, 3);
    }
  };

  M.games.push({
    id: 'ochs', cat: 'duell', order: 7, name: 'Ochs am Berg', befehle: ['!lauf', '!stopp'],
    tagline: 'Schleicht euch hoch! Aber wehe, Aluna dreht sich um.',
    rules: ['Mit !lauf rennt deine Kuh drei Sekunden bis zum nächsten Zaun. Dann verschnauft sie kurz.', 'Mit !stopp bleibt sie sofort stehen.', 'Aluna dreht sich um: Wer gerade läuft, purzelt zurück zum letzten Zaun.', 'Kommen genug Kühe oben an, gewinnt der Chat.', 'Für Aluna: Mit Klick oder Leertaste rufst du „Ochs am Berg, 1, 2, 3“. Irgendwann danach drehst du dich um.', 'Je näher die Kühe dem Gipfel kommen, desto schneller dreht Aluna sich um.'],
    options: [{ id: 'level', label: 'Schwierigkeit für Aluna', def: 'normal', choices: [['leicht', 'Leicht'], ['normal', 'Normal'], ['schwer', 'Schwer']] }, M.dauer(120, [90, 120, 180, 240])],
    icon(g) {
      A.meadow(g, 3, 60); g.fillStyle = '#9be086'; g.beginPath(); g.moveTo(40, 208); g.quadraticCurveTo(160, 0, 280, 208); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 4; g.stroke();
      ochse(g, 160, 82, 78, 1, 0, 'normal'); A.cow(g, 92, 196, 60, { seed: 2, walk: 1 }); A.cow(g, 226, 198, 60, { seed: 5, dir: -1, mood: 'dizzy' });
    },
    start({ stage, players, opts, finish }) {
      const DAUER = +opts.dauer || 120, n = players.length, L = { ...(LEVEL[opts.level] || LEVEL.normal), ...T }, size = n <= 12 ? 84 : n <= 40 ? 62 : n <= 120 ? 46 : n <= 250 ? 36 : 28;
      const platz = M.shuffle(players.map((_, i) => i)), kuehe = players.map((p, i) => ({ p, x: 450 + (platz[i] + 0.5) / n * 700, tief: (platz[i] * 7 % 5) * size * 0.1, weg: 0, lauf: 0, dizzy: 0, rast: 0, will: false, zurueck: 0, da: false, oft: 0, ph: i, zeig: 0 }));
      const byId = new Map(kuehe.map((k) => [k.p.id, k])), aktiv = new Map(), fx = M.particles(), bilder = new Map(), pops = [];
      let rest = DAUER, start = 3.9, phase = 'weg', seit = 9, drehs = 0, erwischt = 0, da = 0, laeufe = 0, ende = 0, fertig = false, stimmung = 'normal', nah = 0, ruf = 4, fort = 0, pos = null;
      // Das Ziel richtet sich danach, wie viele wirklich mitspielen
      const mitspieler = () => { let k = 0; for (const z of aktiv.values()) if (z > 1) k++; return k; };
      const noetig = () => Math.max(1, Math.round(mitspieler() * M.lerp(T.klein || 0.4, T.gross || 0.22, M.clamp((mitspieler() - 5) / (T.ab || 25), 0, 1)))), lager = (weg) => LAGER.filter((l) => l <= weg + 0.01).at(-1);
      // Schnelle Schreiber rasten länger: So bekommt jede Herde etwa gleich viele Läufe, und Alunas Timing entscheidet
      const rast = () => M.clamp(10 + laeufe / Math.max(1, aktiv.size) * TAKT * DAUER / 120 - (DAUER - rest), 3, 26);
      // Je höher die vorderste Kuh, desto schneller ist Aluna wieder bereit
      const eile = () => M.clamp((nah - 40) / 40, 0, 1), pause = () => L.pause * M.lerp(1, T.eile ?? 0.2, eile());
      const bereit = () => phase === 'weg' && seit >= pause() && start <= 0 && !ende && !fort;
      const umdrehen = () => { if (bereit()) { phase = 'wende'; seit = 0; drehs++; ruf = M.rnd(M.lerp(RUF[0], T.kurz || 2.2, eile()), M.lerp(RUF[1], T.lang || 3.4, eile())); M.sfx.tick(); } };
      const kuhBild = (farbe, mood, k) => {
        const key = farbe + mood + k; let c = bilder.get(key);
        if (!c) { if (bilder.size > 1500) bilder.clear(); c = M.el('canvas', { width: size * 4, height: size * 3 }); const q = c.getContext('2d'); q.lineJoin = q.lineCap = 'round'; A.cow(q, size * 2, size * 2.7, size * 2, { spots: farbe, mood, walk: k < 0 ? null : k * Math.PI / 2, t: 1, seed: 1 }); bilder.set(key, c); }
        return c;
      };
      const schluss = () => {
        if (fertig) return; fertig = true;
        const win = da < noetig(), flott = kuehe.filter((k) => k.da).map((k) => k.p.name), oft = kuehe.filter((k) => k.oft).sort((a, b) => b.oft - a.oft).slice(0, 10).map((k) => k.p.name);
        finish({ win, title: win ? 'Der Berg bleibt frei!' : 'Gipfel gestürmt!', text: `${da} ${da === 1 ? 'Kuh ist' : 'Kühe sind'} oben angekommen. Der Chat brauchte ${noetig()}.`, lists: [{ title: 'Oben angekommen', names: flott }, { title: 'Am häufigsten erwischt', names: oft }] });
      };
      const taste = (e) => { if ((e.key === ' ' || e.key === 'Enter') && !M.paused && !/INPUT|SELECT|BUTTON/.test(e.target.tagName)) { e.preventDefault(); if (!e.repeat) umdrehen(); } };
      addEventListener('keydown', taste);
      const scene = M.scene(stage, (g, dt, t) => {
        if (start > 0) start -= dt; else if (!ende) rest -= dt;
        seit += dt; if (fort) { fort = Math.max(0, fort - dt); phase = 'weg'; seit = 0; }
        if (phase === 'wende' && seit >= ruf) {
          phase = 'blick'; seit = 0; M.sfx.muh(); let k = 0;
          for (const q of kuehe) if (q.lauf > 0 && !q.da) { k++; q.oft++; q.lauf = 0; q.rast = rast(); q.dizzy = 2.2; q.zurueck = q.weg; q.zeig = 3; if (k < 25) fx.burst(q.x, UNTEN - q.weg / 100 * (UNTEN - OBEN) - size / 2, { n: 6, speed: 150 }); }
          erwischt += k; stimmung = k ? 'happy' : 'sad'; pops.push({ s: k ? `${k} erwischt!` : 'Niemand!', l: 1.6 }); k ? M.sfx.good() : M.sfx.bad();
        } else if (phase === 'blick' && seit >= M.lerp(BLICK, 1, eile())) { phase = 'weg'; seit = 0; stimmung = 'normal'; }
        nah = 0;
        for (const q of kuehe) {
          q.zeig = Math.max(0, q.zeig - dt);
          if (q.w || q.ufo > 0) { q.lauf = 0; q.ufo -= dt; if (q.w && (q.w.u += dt / 3) >= 1) q.w = null; continue; }
          if (q.rast > 0) q.rast -= dt;
          // Ein !lauf während der Rast wird gemerkt
          if (q.will && q.rast <= 0 && q.dizzy <= 0 && phase !== 'blick' && !q.da) { q.will = false; q.lauf = LAUF; q.zeig = 2.5; laeufe++; }
          if (q.dizzy > 0) { q.dizzy -= dt; const l = q.tiefer ?? lager(q.zurueck); q.weg = l + (q.zurueck - l) * M.clamp(q.dizzy / 1.4, 0, 1); if (q.dizzy <= 0) { q.weg = l; q.tiefer = null; } }
          else if (q.lauf > 0 && !ende) {
            q.lauf -= dt; q.ph += dt * 13; q.weg += SCHRITT / LAUF * dt; if (q.lauf <= 0) { q.weg = Math.min(100, Math.max(lager(q.weg), q.weg)); q.rast = rast(); }
            if (q.weg >= 100) { q.weg = 100; q.lauf = 0; q.da = true; da++; q.zeig = 5; M.sfx.good(); fx.burst(q.x, OBEN, { n: 26, speed: 260 }); pops.push({ s: M.nm(q.p) + ' ist oben!', l: 1.8 }); }
          }
          if (!q.da && q.weg > nah) nah = q.weg;
        }
        if (!ende && start <= 0 && (rest <= 0 || (da >= noetig() && aktiv.size))) { ende = 2; if (da >= noetig()) for (let i = 0; i < 5; i++) fx.burst(500 + i * 150, 350, { n: 30, speed: 380 }); }
        if (ende && (ende -= dt) <= 0) schluss();

        A.meadow(g, t, 150);
        g.fillStyle = '#a5e592'; g.beginPath(); g.moveTo(322, 930); g.lineTo(330, 900); g.bezierCurveTo(430, 520, 520, 250, 640, 235); g.lineTo(960, 235); g.bezierCurveTo(1080, 250, 1180, 520, 1280, 900); g.lineTo(1288, 930); g.closePath(); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 5; g.stroke();
        g.setLineDash([16, 12]); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(470, OBEN + 8); g.lineTo(1140, OBEN + 8); g.stroke(); g.setLineDash([]); A.label(g, 'ZIEL', 1105, OBEN - 16, 26, C.rose);
        for (const l of LAGER.slice(1)) { const f = l / 100, y = M.lerp(UNTEN, OBEN, f) + 6, b = 370 * M.lerp(1, 0.72, f); for (const [w, c] of [[12, C.ink], [6, C.wood]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(800 - b, y); g.lineTo(800 + b, y); for (let x = -b; x <= b + 1; x += b / 6) { g.moveTo(800 + x, y - 14); g.lineTo(800 + x, y + 10); } g.stroke(); } }
        if (!fort) ochse(g, 800, 220, 120, phase === 'weg' ? 0 : phase === 'wende' ? 0.2 : 1, phase === 'wende' ? t * 3 : t, stimmung);
        if (phase === 'blick') { g.fillStyle = 'rgba(255,107,152,.16)'; g.beginPath(); g.moveTo(790, 185); g.lineTo(430, 800); g.lineTo(1170, 800); g.lineTo(810, 185); g.fill(); }
        // Der Ruf verrät, dass sie sich bald umdreht, aber nicht wann
        if (phase === 'wende') { const w = ['Ochs', 'am', 'Berg', '1', '2', '3 …'], k = Math.min(w.length, 1 + Math.floor(seit / M.lerp(0.55, 0.33, eile()))); A.box(g, 905, 128, 270, 76, 24, C.milk, 5); A.label(g, w.slice(k > 3 ? 3 : 0, k).join(' '), 1040, 168, 34, C.rose, null); }
        pos = (q) => { const f = q.weg / 100, breit = M.lerp(1, 0.72, f); return [800 + (q.x - 800) * breit, M.lerp(UNTEN, OBEN, f) + q.tief * (1 - f), M.lerp(1, 0.78, f)]; };
        const namen = [];
        for (const q of kuehe.slice().sort((a, b) => b.weg - a.weg)) {
          if (q.ufo > 0) continue; let [x, y, k] = pos(q); if (q.w) [x, y] = M.wirbel(q.w.von, [x, y], q.w.u); const c = kuhBild(q.p.color, q.dizzy > 0 ? 'dizzy' : q.da ? 'happy' : 'normal', q.lauf > 0 ? Math.floor(q.ph) % 4 : -1);
          g.save(); g.translate(x, y); if (q.dizzy > 0) g.rotate(Math.sin(t * 20) * 0.15); g.scale(k, k); g.drawImage(c, -size, -size * 1.35, size * 2, size * 1.5); M.gesicht(g, q.p, size * 0.42, -size * 0.68, size * 0.56); g.restore();
          if (n <= 24 || q.zeig > 0) namen.push([q, x, y]);
        }
        const gesetzt = []; for (const [q, x, y] of namen.sort((a, b) => b[0].zeig - a[0].zeig)) { if (gesetzt.length > 26 || gesetzt.some(([a, b]) => Math.abs(a - x) < 130 && Math.abs(b - y) < 22)) continue; gesetzt.push([x, y]); A.label(g, M.nm(q.p), M.clamp(x, 490, 1110), y + 13, 18); }
        fx.draw(g, dt);
        // Anzeigen
        A.box(g, 330, 14, 300, 62, 20, C.milk, 4); A.label(g, `Oben: ${da}, nötig: ${noetig()}`, 480, 46, 26, C.ink, null);
        A.box(g, 1130, 14, 120, 62, 20, rest < 10 ? C.rose : C.milk, 4); A.label(g, M.time(rest), 1190, 46, 32, C.ink, null);
        const ok = bereit(), lad = M.clamp(phase === 'weg' ? seit / pause() : 0, 0, 1);
        A.box(g, 1284, 420, 290, 96, 26, ok ? C.sun : C.milk, 5); A.label(g, phase === 'wende' ? 'Aluna ruft …' : phase !== 'weg' ? 'Aluna schaut!' : ok ? 'Umdrehen!' : 'Pause …', 1429, 455, 34, C.ink, null); A.box(g, 1310, 482, 238, 16, 8, '#fff', 3); if (lad > 0.07) A.box(g, 1310, 482, 238 * lad, 16, 8, ok ? C.rose : C.pink, 3);
        A.label(g, 'Klick oder Leertaste', 1429, 540, 20);
        A.box(g, 470, 826, 660, 54, 20, C.milk, 4); A.label(g, 'Chat:  !lauf  =  3 Sekunden rennen     !stopp  =  stehen', 800, 854, 24, C.ink, null);
        for (let i = pops.length - 1; i >= 0; i--) if ((pops[i].l -= dt) <= 0) pops.splice(i, 1);
        pops.slice(-2).forEach((p, i) => { g.globalAlpha = Math.min(1, p.l * 2); A.label(g, p.s, 800, 400 + i * 60, 50, C.rose); g.globalAlpha = 1; });
        if (start > 0) { A.label(g, start > 0.9 ? String(Math.floor(start)) : 'Los!', 800, 520, 150, C.rose); }
      }, { down: () => { if (!M.paused) umdrehen(); } });
      let warte = 0, schnitt = 0;
      return {
        chat(m) {
          const q = byId.get(m.user.id); if (!q || q.da || ende || start > 0) return;
          if (m.cmd === 'lauf' || m.cmd === 'renn') { aktiv.set(q.p.id, (aktiv.get(q.p.id) || 0) + 1); if (q.lauf <= 0) q.will = true; }
          else if (m.cmd === 'stopp' || m.cmd === 'stop') { q.will = false; if (q.lauf > 0) { q.lauf = 0; q.rast = rast() / 2; } }
        },
        // Dreht sich um, wenn genug laufen. Schwach reagiert planlos, stark wartet auf den besten Moment.
        autopilot(dt, lv) {
          const l = kuehe.filter((q) => q.lauf > 0.2 && !q.da).length; schnitt += (l - schnitt) * Math.min(1, dt / 6);
          if (lv < 0 || !bereit()) { warte = 0; return; }
          warte += dt;
          if (lv === 0 ? Math.random() < dt / 4 : l && warte > 0.3 && (l >= schnitt * [0, 0.9, 1.35][lv] || warte > [0, 1.5, 3][lv])) umdrehen();
        },
        demo: () => (Math.random() < 0.88 ? '!lauf' : '!stopp'),
        ereignisse: {
          bereit: () => start <= 0 && !ende, zeitlupe() {}, supernova() {},
          beben() { for (const q of kuehe) if (!q.da && !q.w && !(q.ufo > 0)) { q.lauf = 0; q.will = false; q.tiefer = Math.max(0, lager(q.weg) - 20); q.zurueck = q.weg; q.dizzy = 2.2; } },
          ufo() { const l = M.shuffle(kuehe.filter((q) => !q.da)); if (Math.random() < 0.5 || !l.length) { fort = 5; return { x: 800, y: 240, aluna: true }; } const h = l.slice(0, Math.ceil(l.length / 2)); for (const q of h) q.ufo = 5; return { x: 800, y: 620, farben: h.map((q) => q.p.color) }; },
          // Die Plätze werden neu gemischt, insgesamt bleibt der Chat gleich weit
          kuhnado() { const l = kuehe.filter((q) => !q.da), wege = M.shuffle(l.map((q) => lager(q.weg))), xs = M.shuffle(l.map((q) => q.x)); l.forEach((q, i) => { q.w = { u: 0, von: pos(q).slice(0, 2) }; q.weg = wege[i]; q.x = xs[i]; q.dizzy = 0; q.tiefer = null; q.ufo = 0; q.lauf = 0; }); },
        },
        stop() { scene.stop(); removeEventListener('keydown', taste); },
      };
    },
  });
})();
