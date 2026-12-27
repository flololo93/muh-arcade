/* Muhntagsmaler: Aluna malt ein geheimes Wort, der Chat rät. Jeder Tipp füllt ihre Farbe wieder auf. */
(() => {
  'use strict';
  const M = window.MUH, { el, C } = M, A = M.art, G = M.geheim;
  const PX = 430, PY = 136, PW = 750, PH = 540, VOLL = 2600, ZIEL = { leicht: 4, normal: 6, schwer: 8 }, NACH = { leicht: 0.3, normal: 0.2, schwer: 0.13 };
  const FARBEN = ['#4a2c4d', '#e0457b', '#f29a2e', '#ffd84d', '#3fb56b', '#3d9df2', '#8a5a3c', '#ffffff'];
  const benutzt = new Set();
  // Dinge zum Anfassen lassen sich malen, Namen und Abstraktes kaum
  const RAUS = new Set(['Lag', 'Bug', 'Among', 'Raid', 'Moderator', 'Emote', 'Speedrun', 'Anime', 'Meme', 'Urlaub', 'Internet', 'Passwort', 'Karaoke', 'Netflix', 'Fortnite', 'Sims', 'Hausaufgaben', 'Cosplay', 'Twitch', 'Youtube', 'Mathe', 'Headset', 'Kino', 'Schule', 'Supermarkt', 'Kakao', 'Honig']);

  M.games.push({
    id: 'maler', cat: 'duell', order: 3.5, name: 'Muhntagsmaler', late: true, min: 0, offen: () => true, befehle: [],
    tagline: 'Aluna malt, ihr ratet. Und jeder Tipp füllt ihre Farbe auf!',
    rules: ['Aluna sieht ein geheimes Wort und malt es.', 'Schreibt einfach in den Chat, was ihr erkennt. Wer es zuerst schreibt, holt den Punkt.', 'Ihre Farbe ist knapp. Jeder Tipp von euch füllt den Eimer ein Stück auf, auch ein falscher. Also ratet, was das Zeug hält!', 'Aluna gewinnt, wenn ihr zusammen genug Wörter schafft, bevor die Zeit um ist.'],
    options: [{ id: 'level', label: 'Schwierigkeit für Aluna', def: 'normal', choices: [['leicht', 'Leicht'], ['normal', 'Normal'], ['schwer', 'Schwer']] }, M.dauer(240, [120, 240, 360])],
    icon(g) { g.fillStyle = '#bfe9ff'; g.fillRect(0, 0, 320, 208); A.box(g, 130, 22, 168, 138, 8, '#fff', 6); g.strokeStyle = '#e0457b'; g.lineWidth = 7; g.beginPath(); g.arc(214, 84, 32, 0, 7); g.moveTo(200, 76); g.lineTo(200, 80); g.moveTo(228, 76); g.lineTo(228, 80); g.moveTo(198, 97); g.quadraticCurveTo(214, 110, 230, 97); g.stroke(); A.cowHead(g, 80, 136, 124, { mood: 'happy' }); g.save(); g.translate(132, 170); g.rotate(0.7); A.box(g, -6, -52, 13, 70, 5, C.wood, 4); A.blob(g, 0, -60, 10, 16, '#e0457b', 4); g.restore(); },
    start({ stage, opts, finish }) {
      const DAUER = +opts.dauer || 240, ziel = Math.round((ZIEL[opts.level] || 6) * DAUER / 240), karten = G.CARDS.filter((c) => !RAUS.has(c.word)), fx = M.particles(), rater = new Map(), aktiv = new Map(), galerie = [], feed = [], pops = [];
      const papier = M.el('canvas', { width: PW * 2, height: PH * 2 }), z = papier.getContext('2d'); z.scale(2, 2); z.lineCap = z.lineJoin = 'round';
      let phase = 'vorher', card = null, punkte = 0, weiter = 4, rest = DAUER, farbe = FARBEN[0], dick = 8, tinte = VOLL, strich = null, striche = [], jetzt = 0, seit = 0, botAn = false, gemalt = false, fertig = false, endeIn = 0, trost = 0, spruch = '';
      const leeren = () => { z.fillStyle = '#fffdf7'; z.fillRect(0, 0, PW, PH); }, neuMalen = () => { leeren(); for (const s of striche) zeichne(s, 0); };
      const zeichne = (s, ab) => { z.strokeStyle = z.fillStyle = s.f; z.lineWidth = s.d; if (s.p.length === 1) { z.beginPath(); z.arc(s.p[0][0], s.p[0][1], s.d / 2, 0, 7); z.fill(); return; } z.beginPath(); const a = Math.max(0, ab - 1); z.moveTo(...s.p[a]); for (let i = a + 1; i < s.p.length; i++) z.lineTo(...s.p[i]); z.stroke(); };
      const aufheben = (wer) => { if (striche.length || botAn) { const k = M.el('canvas', { width: 300, height: 216 }); k.getContext('2d').drawImage(papier, 0, 0, 300, 216); galerie.push({ bild: k, wort: card.word, wer }); } };
      const neueKarte = () => { let frei = karten.filter((c) => !benutzt.has(c)); if (!frei.length) { benutzt.clear(); frei = karten; } card = M.pick(frei); benutzt.add(card); striche = []; strich = null; leeren(); tinte = Math.max(tinte, VOLL * 0.5); seit = 0; G.fenster.zeige({ word: card.word, tabu: [], malen: true }); };
      leeren();
      const xy = (e) => { const r = scene.canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * M.W, (e.clientY - r.top) / r.height * M.H]; };
      const punkt = (x, y) => { // malt, solange Farbe da ist
        const q = [M.clamp(x - PX, 0, PW), M.clamp(y - PY, 0, PH)], l = strich.p.at(-1), d = l ? Math.hypot(q[0] - l[0], q[1] - l[1]) : 6; if (l && d < 1.5) return; if (tinte < d) { strich = null; pops.push({ s: 'Farbe leer! Ratet mehr!', l: 1.8, c: C.rose }); M.sfx.bad(); return; } tinte -= d; strich.p.push(q); zeichne(strich, strich.p.length - 1); gemalt = true;
      };
      const KNOEPFE = [...FARBEN.map((f, i) => ({ x: 462 + i * 48, r: 20, f })), { x: 868, r: 20, d: 8 }, { x: 916, r: 20, d: 20 }];
      const runter = (x, y) => {
        if (phase !== 'runde' || M.paused) return;
        for (const k of KNOEPFE) if (Math.hypot(x - k.x, y - 712) < 24) { if (k.f) farbe = k.f; else dick = k.d; M.sfx.tick(); return; }
        if (y > 690 && y < 734 && x > 950 && x < 1064) { striche.pop(); neuMalen(); return; } if (y > 690 && y < 734 && x > 1070 && x < 1180) { striche = []; leeren(); return; }
        if (y > 752 && y < 800 && x > 950 && x < 1180) { if (weiter > 0) { weiter--; if (striche.length && M.ei(10)) { trost = 2.8; spruch = M.pick([M.extra.trost, M.extra.schoen, M.extra.schoen]); } aufheben(null); neueKarte(); } return; }
        if (x > PX && x < PX + PW && y > PY && y < PY + PH) { strich = { f: farbe === '#ffffff' ? '#fffdf7' : farbe, d: farbe === '#ffffff' ? dick * 2.2 : dick, p: [] }; punkt(x, y); if (strich) striche.push(strich); }
      };
      const troesten = (g, x, y, t) => { g.save(); g.globalAlpha = Math.min(1, trost * 2); A.cowHead(g, x, y, 64, { mood: 'happy', tilt: Math.sin(t * 3) * 0.08 }); A.label(g, spruch, x, y + 50, 21, C.berry); g.restore(); };
      const scene = M.scene(stage, (g, dt, t) => {
        trost = Math.max(0, trost - dt);
        jetzt += dt; if (phase === 'runde') { rest -= dt; seit += dt; tinte = Math.min(VOLL, tinte + dt * 8); if (rest <= 0) schluss(); } if (phase === 'gleich' && (endeIn -= dt) <= 0) schluss();
        g.fillStyle = '#d9f1ff'; g.fillRect(0, 0, 1600, 900); g.fillStyle = '#e9b27c'; g.fillRect(0, 700, 1600, 200); g.strokeStyle = C.wood2; g.lineWidth = 4; for (let x = 0; x < 1600; x += 130) { g.beginPath(); g.moveTo(x, 700); g.lineTo(x - 60, 900); g.stroke(); }
        if (phase === 'galerie') { A.label(g, 'Alunas Galerie', 805, 172, 54, C.rose); const b = galerie.slice(-9), s = b.length <= 4 ? 330 : 232, sp = b.length === 1 ? 1 : b.length <= 4 ? 2 : 3; b.forEach((q, i) => { const x = 805 + (i % sp - (sp - 1) / 2) * (s + 18), y = 320 + Math.floor(i / sp) * (s * 0.72 + 44) + (sp < 3 ? 20 : -20), h = s * 0.72; A.box(g, x - s / 2 - 8, y - h / 2 - 8, s + 16, h + 16, 6, C.wood, 4); g.drawImage(q.bild, x - s / 2, y - h / 2, s, h); A.label(g, q.wort, x, y + h / 2 + 6, 24, q.wer ? C.ink : '#8d7890'); }); if (trost) troesten(g, 1428, 450, t); return; }
        A.box(g, PX - 12, PY - 12, PW + 24, PH + 24, 12, C.wood, 6); g.drawImage(papier, PX, PY, PW, PH); if (trost) troesten(g, PX + PW - 115, PY + PH - 85, t);
        if (botAn && phase === 'runde') { const w = card.word, k = Math.min(w.length - 1, Math.floor(seit / 9)); A.label(g, `Autopilot kann nicht malen: ${w.slice(0, k)}${'_ '.repeat(w.length - k)}`, 805, 400, 34, C.berry); }
        for (const k of KNOEPFE) { const an = k.f ? k.f === farbe : k.d === dick; A.blob(g, k.x, 712, an ? 23 : k.r, an ? 23 : k.r, k.f || C.milk, an ? 7 : 4); if (k.d) A.blob(g, k.x, 712, k.d / 2 + 1, k.d / 2 + 1, C.ink); if (k.f === '#ffffff') A.label(g, 'weg', k.x, 713, 15, C.ink, null); }
        A.box(g, 950, 690, 114, 44, 14, C.milk, 4); A.label(g, 'Zurück', 1007, 713, 21, C.ink, null); A.box(g, 1070, 690, 110, 44, 14, C.milk, 4); A.label(g, 'Alles weg', 1125, 713, 21, C.ink, null); A.box(g, 950, 752, 230, 48, 14, weiter ? C.milk : '#d9cfd6', 4); A.label(g, `Anderes Wort (${weiter})`, 1065, 777, 22, C.ink, null);
        const f = tinte / VOLL; A.label(g, 'Farbe', 438, 777, 24, C.ink, null, 'left'); A.box(g, 512, 758, 420, 36, 14, '#fff', 4); if (f > 0.05) A.box(g, 512, 758, 420 * f, 36, 14, f < 0.2 ? C.rose : C.berry, 4);
        A.box(g, 430, 816, 750, 66, 22, C.sun, 5); A.label(g, f < 0.2 ? 'Alunas Farbe ist fast leer! Schnell raten!' : 'Was malt Aluna? Jeder Tipp füllt die Farbe auf', 805, 851, 30, C.ink, null);
        A.box(g, 330, 14, 150, 62, 20, rest < 20 ? C.rose : C.milk, 4); A.label(g, M.time(rest), 405, 46, 32, C.ink, null); A.box(g, 960, 14, 290, 62, 20, C.milk, 4); A.label(g, `${punkte} von ${ziel} Wörtern`, 1105, 46, 27, C.ink, null);
        A.box(g, 1270, 340, 316, 290, 24, C.milk, 4); if (!feed.length) A.label(g, 'Schreibt eure Tipps!', 1428, 480, 26, C.ink, null); feed.forEach((q, i) => A.label(g, q.s, 1428, 370 + i * 32, Math.min(21, 540 / q.n), q.c, null));
        fx.draw(g, dt); for (let i = pops.length - 1; i >= 0; i--) { if ((pops[i].l -= dt) <= 0) { pops.splice(i, 1); continue; } A.label(g, pops[i].s, 805, 420 - i * 60, 50, pops[i].c); }
      }, { down: runter, up: () => { strich = null; }, rand(g, x0, x1) { g.fillStyle = '#d9f1ff'; g.fillRect(x0, 0, x1 - x0, 900); g.fillStyle = '#e9b27c'; g.fillRect(x0, 700, x1 - x0, 200); g.strokeStyle = C.wood2; g.lineWidth = 4; for (let x = -1300; x < 3000; x += 130) { g.beginPath(); g.moveTo(x, 700); g.lineTo(x - 60, 900); g.stroke(); } } });
      const zieh = (e) => { if (strich && !M.paused && phase === 'runde') for (const q of e.getCoalescedEvents ? e.getCoalescedEvents() : [e]) if (strich) punkt(...xy(q)); }; addEventListener('pointermove', zieh); scene.canvas.style.touchAction = 'none';
      const board = G.board(stage), info = el('p', { role: 'status', style: { fontWeight: 600 } }), startB = el('button.big', { hidden: true, onclick: () => los() }, 'Los geht’s'), holB = el('button.big', { onclick: () => { info.textContent = G.fenster.oeffnen() ? 'Zieh das neue Fenster auf deinen anderen Monitor und bestätige es dort.' : 'Dein Browser hat das Fenster blockiert. Erlaube Pop-ups und klick nochmal.'; } }, 'Aluna: geheimes Fenster öffnen');
      const wiederB = el('button', { hidden: true, style: { left: '805px', top: '20px', transform: 'translateX(-50%)' }, onclick: () => G.fenster.oeffnen() }, 'Geheimes Fenster öffnen');
      board.root.append(el('div.g-card.g-center', null, el('h1', null, `Schafft ihr ${ziel} Bilder in ${DAUER / 60} Minuten?`), el('p', { style: { fontSize: '28px' } }, 'Aluna malt, der Chat rät. Jeder Tipp füllt ihre Farbe auf, auch ein falscher!'), info, holB, startB));
      const los = () => { board.root.replaceChildren(wiederB); phase = 'runde'; neueKarte(); };
      const timer = setInterval(() => { const b = G.fenster.bereit(); if (phase === 'vorher') { holB.hidden = b; startB.hidden = !b; if (b) info.textContent = 'Super! Das erste Wort kommt, wenn du startest.'; } wiederB.hidden = phase !== 'runde' || b || botAn; }, 250);
      const schluss = () => {
        if (phase === 'galerie' || fertig) return; if (phase === 'runde') { trost = striche.length && M.ei(6) ? 99 : 0; spruch = M.pick([M.extra.trost, M.extra.schoen, M.extra.schoen]); aufheben(null); } phase = 'galerie'; wiederB.hidden = true; const win = punkte >= ziel;
        const ab = () => { if (fertig) return; fertig = true; finish({ win, title: win ? 'Alle Bilder erkannt!' : 'Die Zeit ist um!', text: `${punkte} Bilder erkannt, ${ziel} waren nötig.`, lists: [{ title: 'Beste Augen', names: [...rater].sort((a, b) => b[1] - a[1]).map(([n, k]) => `${n} (${k})`) }] }); };
        if (!galerie.length) return ab(); board.root.append(el('button.big', { style: { left: '805px', bottom: '14px', transform: 'translateX(-50%)' }, onclick: ab }, 'Zum Ergebnis'));
      };
      let botZeit = 0;
      return {
        chat(m) {
          if (phase !== 'runde' || m.user.isStreamer || m.text[0] === '!' && m.cmd !== 'rate') return; aktiv.set(m.user.id, jetzt); let k = 0; for (const x of aktiv.values()) if (jetzt - x < 45) k++;
          tinte = Math.min(VOLL, tinte + VOLL * (NACH[opts.level] || NACH.normal) / Math.max(3.5, k)); // ein Tipp von jedem füllt nur einen Teil des Eimers
          if (G.saysWord(m.text, card)) {
            punkte++; rater.set(m.user.name, (rater.get(m.user.name) || 0) + 1); feed.unshift({ s: `${M.nm(m.user)}: ${card.word}!`, n: m.user.name.length + card.word.length + 3, c: '#1f8a5b' }); pops.push({ s: `${M.nm(m.user)}: ${card.word}!`, l: 2.2, c: C.rose }); fx.burst(805, 420, { n: 70 }); M.sfx.good(); aufheben(m.user.name); strich = null;
            if (punkte >= ziel) { phase = 'gleich'; endeIn = 1.8; } else neueKarte();
          } else feed.unshift({ s: `${M.nm(m.user)}: ${m.text.slice(0, 24)}`, n: m.user.name.length + 2 + Math.min(24, m.text.length), c: C.ink }); feed.length = Math.min(8, feed.length);
        },
        autopilot(dt, lv) { botAn = lv >= 0; if (!botAn) return; botZeit += dt; if (phase === 'vorher' && botZeit > 3) los(); if (phase === 'galerie' && !fertig && (endeIn += dt) > 5) board.root.querySelector('button.big')?.click(); },
        demo: () => (phase !== 'runde' ? null : Math.random() < 0.01 + seit / 420 ? card.word : M.pick(karten).word),
        stop() { clearInterval(timer); removeEventListener('pointermove', zieh); scene.stop(); board.stop(); G.fenster.zeige(null); },
      };
    },
  });
})();
