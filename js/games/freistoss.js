/* Baby-Freistoß: Aluna steht im Tor und legt heimlich fest, welche Felder sie deckt. Dann stimmt der Chat ab, wohin geschossen wird. */
(() => {
  'use strict';
  const M = window.MUH, { art: A, C } = M, T = window.MUH_T || {};
  const SCHUESSE = 5, HALTEN = 2, DECKT = { leicht: 3, normal: 2, schwer: 1 };
  const TX = 470, TY = 215, TW = 670, TH = 330;
  // Feld 1 bis 8, wie sie im Tor stehen. Die Mitte hat nur oben und „stehen bleiben“
  const F = [['links oben', 0, 0], ['Mitte oben', 1, 0], ['rechts oben', 2, 0], ['links Mitte', 0, 1], ['Mitte', 1, 1.35], ['rechts Mitte', 2, 1], ['links unten', 0, 2], ['rechts unten', 2, 2]]
    .map(([name, s, z]) => ({ name, x: TX + TW * (s + 0.5) / 3, y: TY + TH * (z + 0.5) / 3 }));

  // Das Kuhbaby: zusammengerollt, mit Helm, und es hat sichtlich Spaß
  const baby = (g, x, y, r, rot = 0, flug = false) => {
    g.save(); g.translate(x, y); g.rotate(rot);
    for (const [dx, dy] of [[-0.62, 0.72], [-0.2, 0.92], [0.3, 0.9], [0.7, 0.66]]) A.blob(g, dx * r, dy * r, r * 0.2, r * 0.24, C.spot, 3);
    g.strokeStyle = C.ink; g.lineWidth = Math.max(3, r * 0.13); g.beginPath(); g.moveTo(-r * 0.85, 0); g.quadraticCurveTo(-r * 1.35, -r * 0.2, -r * 1.2, -r * 0.65); g.stroke(); A.blob(g, -r * 1.2, -r * 0.7, r * 0.15, r * 0.2, C.spot, 2);
    A.blob(g, 0, r * 0.1, r * 0.95, r * 0.85, C.milk, 4); A.blob(g, -r * 0.45, r * 0.05, r * 0.27, r * 0.24, C.spot);
    A.cowHead(g, r * 0.22, -r * 0.18, r * 1.45, { mood: flug ? 'happy' : 'normal' });
    g.beginPath(); g.arc(r * 0.22, -r * 0.52, r * 0.62, Math.PI, 0); g.closePath(); g.fillStyle = C.rose; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 4; g.stroke(); A.blob(g, r * 0.22, -r * 0.86, r * 0.13, r * 0.13, C.sun, 2.5);
    g.restore();
  };
  const tor = (g, x, y, w, h, wackel = 0) => {
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2.5; g.beginPath(); const s = w / 22;
    for (let i = 0; i <= 22; i++) { g.moveTo(x + i * s, y); g.quadraticCurveTo(x + i * s + Math.sin(i + wackel * 30) * wackel * 14, y + h / 2, x + i * s, y + h); } for (let j = 0; j * s <= h; j++) { g.moveTo(x, y + j * s); g.lineTo(x + w, y + j * s); } g.stroke();
    for (const [l, c] of [[22, C.ink], [13, '#fff']]) { g.strokeStyle = c; g.lineWidth = l * Math.min(1, w / 400 + 0.2); g.beginPath(); g.moveTo(x, y + h + 6); g.lineTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h + 6); g.stroke(); }
  };
  const torwart = (g, x, y, s, haende, mood, trikot = 'Aluna') => {
    for (const [hx, hy] of haende) { for (const [l, c] of [[s * 0.25, C.ink], [s * 0.19, C.milk]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.moveTo(x, y - s * 0.05); g.lineTo(hx, hy); g.stroke(); } }
    for (const d of [-1, 1]) A.box(g, x + d * s * 0.22 - s * 0.1, y + s * 0.35, s * 0.2, s * 0.42, 8, C.milk, 5);
    A.blob(g, x, y + s * 0.1, s * 0.46, s * 0.44, C.mint, 5); A.label(g, trikot, x, y + s * 0.26, s * (trikot.length > 1 ? 0.2 : 0.34), trikot === '5' ? C.rose : C.ink, trikot === '5' ? '#fff' : null); A.cowHead(g, x, y - s * 0.42, s * 0.86, { mood, aluna: true });
    for (const [hx, hy] of haende) { A.blob(g, hx, hy, s * 0.24, s * 0.22, C.sun, 5); A.blob(g, hx, hy, s * 0.12, s * 0.1, C.mango); }
  };

  M.games.push({
    id: 'freistoss', cat: 'duell', order: 10, name: 'Baby-Freistoß', late: true, min: 0, befehle: ['!1', '!2', '!3', '!4', '!5', '!6', '!7', '!8'],
    tagline: 'Schießt das Kuhbaby ins Tor, vorbei an der großen Aluna!',
    rules: ['Aluna legt heimlich fest, welche Felder sie deckt.', 'Dann stimmt ihr mit !1 bis !8 ab. Das Feld mit den meisten Stimmen wird geschossen.', 'Nach einem Tor ist dieses Feld gesperrt. Es wird also immer schwerer!',
      `Es gibt ${SCHUESSE} Schüsse. Hält Aluna mindestens ${HALTEN}, gewinnt sie.`],
    options: [{ id: 'level', label: 'Schwierigkeit für Aluna', def: 'normal', choices: [['leicht', 'Leicht: deckt 3 Felder'], ['normal', 'Normal: deckt 2 Felder'], ['schwer', 'Schwer: deckt 1 Feld']] },
      { id: 'zeit', label: 'Zeit zum Abstimmen', def: '20', choices: [['10', '10 Sekunden'], ['15', '15 Sekunden'], ['20', '20 Sekunden'], ['30', '30 Sekunden'], ['45', '45 Sekunden'], ['60', '1 Minute']] }],
    icon(g) { A.meadow(g, 3, 110); tor(g, 40, 28, 240, 130); torwart(g, 160, 118, 66, [[78, 66], [236, 72]], 'happy', '1'); baby(g, 86, 172, 27, -0.2, true); },
    start({ stage, opts, finish }) {
      const ZEIT = +opts.zeit || 20;
      const deckt = T.deckt || DECKT[opts.level] || 2, fx = M.particles(), zu = new Set(), schuetzen = new Map();
      let phase = 'wahl', seit = 0, wahl = [], stimmen = new Map(), schuss = 0, gehalten = 0, tore = 0, ziel = 0, drin = false, zeit = ZEIT, held = null, wackel = 0, fertig = false, zahlen = [], lob = false;
      const verlauf = [];
      const offen = () => F.map((_, i) => i + 1).filter((z) => !zu.has(z)), braucht = () => Math.min(deckt, offen().length - 1);
      const decke = (z) => { if (phase !== 'wahl' || zu.has(z) || wahl.includes(z) || !(z >= 1 && z <= 8)) return; wahl.push(z); M.sfx.tick(); if (wahl.length >= braucht()) { phase = 'stimmen'; seit = 0; zeit = ZEIT; stimmen = new Map(); M.sfx.muh(); } };
      const schiessen = () => {
        zahlen = F.map((_, i) => [...stimmen.values()].filter((s) => s.z === i + 1).length); const max = Math.max(...zahlen), beste = offen().filter((z) => zahlen[z - 1] === max);
        ziel = beste[M.randInt(beste.length)]; held = M.pick([...stimmen.values()].filter((s) => s.z === ziel)).user; drin = !wahl.includes(ziel); phase = 'anlauf'; seit = 0;
      };
      const ergebnis = () => {
        phase = 'jubel'; seit = 0; schuss++; lob = !drin && wahl.some((z) => z <= 3) && M.ei(3); verlauf.push(drin); const f = F[ziel - 1];
        if (drin) { tore++; wackel = 1; zu.add(ziel); schuetzen.set(held.name, (schuetzen.get(held.name) || 0) + 1); M.sfx.win(); fx.burst(f.x, f.y, { n: 70, speed: 420 }); } else { gehalten++; M.sfx.plop(); fx.burst(f.x, f.y, { n: 24, speed: 200 }); }
      };
      const vorbei = () => schuss >= SCHUESSE || gehalten >= HALTEN || tore > SCHUESSE - HALTEN;
      const taste = (e) => { if (e.repeat || e.ctrlKey || e.metaKey || M.paused || /INPUT|SELECT/.test(e.target.tagName)) return; decke(+e.key); };
      addEventListener('keydown', taste);
      const scene = M.scene(stage, (g, dt, t) => {
        seit += dt; wackel = Math.max(0, wackel - dt * 0.8);
        if (phase === 'stimmen') { zeit -= dt; if (zeit <= 0) { if (stimmen.size) schiessen(); else zeit = 5; } }
        if (phase === 'anlauf' && seit > 1.6) { phase = 'flug'; seit = 0; M.sfx.plop(); }
        if (phase === 'flug' && seit > 0.65) ergebnis();
        if (phase === 'jubel' && seit > 4 && !fertig) {
          if (vorbei()) { fertig = true; const win = gehalten >= HALTEN; finish({ win, title: win ? 'Starke Paraden, Aluna!' : 'Der Chat trifft und trifft!', text: `Aluna hat ${gehalten} von ${schuss} Schüssen gehalten, ${HALTEN} waren nötig.`, lists: [{ title: 'Torschützen', names: [...schuetzen].map(([k, v]) => k + (v > 1 ? ` (${v})` : '')) }] }); }
          else { phase = 'wahl'; seit = 0; wahl = []; }
        }
        // Bild
        A.meadow(g, t, 330); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.moveTo(400, 572); g.lineTo(1210, 572); g.lineTo(1214, 580); g.lineTo(396, 580); g.fill();
        tor(g, TX, TY, TW, TH, wackel);
        const zeigen = phase === 'wahl' || phase === 'stimmen', max = Math.max(1, ...zahlen);
        if (zeigen) F.forEach((f, i) => { if (i === 4) return; feld(g, f, i, 1); });
        const flug = phase === 'flug' ? M.clamp(seit / 0.4, 0, 1) : phase === 'jubel' ? 1 : 0, k = M.ease(flug), H = wahl.map((z) => F[z - 1]);
        const mx = H.length ? H.reduce((s, f) => s + f.x, 0) / H.length : 805, kx = M.lerp(805, M.lerp(805, mx, 0.55), k), ky = 455 - Math.sin(k * Math.PI) * 26, ruhe = [[kx - 102, ky + 6], [kx + 102, ky + 6], [kx, ky + 40]];
        torwart(g, kx, ky, 150, flug ? H.map((f, i) => [M.lerp(ruhe[i][0], f.x, k), M.lerp(ruhe[i][1], f.y, k)]) : ruhe.slice(0, 2), phase === 'jubel' ? (drin ? 'sad' : 'happy') : 'normal', zeigen && !zu.has(5) ? '5' : 'Aluna');
        const f = ziel && F[ziel - 1], b = phase === 'flug' ? M.clamp(seit / 0.55, 0, 1) : phase === 'jubel' ? 1 : 0, bx = f ? M.lerp(805, f.x, b) : 805, by = f ? M.lerp(735, f.y, b) - Math.sin(b * Math.PI) * 50 : 735;
        const fall = phase === 'jubel' && drin ? Math.min(545 - by, seit * seit * 500) : 0; baby(g, bx, by + Math.max(0, fall), M.lerp(46, 36, b) + (b ? 0 : Math.sin(t * 4) * 1.2), phase === 'flug' ? b * Math.PI * 4 : 0, b > 0);
        if (phase === 'anlauf') A.label(g, 'Hui!', bx + 70, by - 62, 28, C.berry);
        const an = phase === 'anlauf' ? M.clamp((seit - 0.6) / 1, 0, 1) : b ? 1 : 0; A.cow(g, M.lerp(560, 700, an), 776, 130, { t, seed: 6, spots: held && !zeigen ? held.color : undefined, bell: C.sun, walk: phase === 'anlauf' && seit > 0.6 ? t * 14 : null, mood: phase === 'jubel' && drin ? 'happy' : 'normal' });
        if (held && !zeigen) A.label(g, M.nm(held), M.lerp(560, 700, an), 795, 23);
        if (!zeigen) { F.forEach((q, i) => { if (zahlen[i]) A.label(g, `${zahlen[i]}`, q.x + 78, q.y - 34, 22 + 14 * zahlen[i] / max, i + 1 === ziel ? C.rose : C.ink); }); }
        if (phase === 'jubel') A.label(g, drin ? 'TOR!' : 'Gehalten!', 805, 655, 90 * Math.min(1, 0.4 + seit * 3), drin ? C.rose : '#1f8a5b');
        if (phase === 'jubel' && lob && seit > 0.7) { const s = kx > 805 ? -1 : 1; g.save(); g.translate(kx + s * 205, ky + 62); g.rotate(-0.06 * s); g.globalAlpha = Math.min(1, (seit - 0.7) * 3); A.label(g, M.extra.parade, 0, 0, 23, C.berry); g.restore(); }
        fx.draw(g, dt);
        // Anzeigen
        A.box(g, 330, 14, 400, 66, 22, C.milk, 4); A.label(g, `Schuss ${Math.min(SCHUESSE, schuss + (phase === 'jubel' ? 0 : 1))} von ${SCHUESSE}`, 430, 48, 25, C.ink, null);
        for (let i = 0; i < SCHUESSE; i++) { A.blob(g, 550 + i * 36, 47, 14, 14, verlauf[i] == null ? '#fff' : verlauf[i] ? C.rose : C.mint, 4); }
        A.box(g, 960, 14, 290, 66, 22, C.milk, 4); A.label(g, `Gehalten: ${gehalten}, nötig: ${HALTEN}`, 1105, 48, 25, C.ink, null);
        A.box(g, 440, 816, 730, 66, 22, phase === 'stimmen' ? C.sun : C.milk, 5);
        A.label(g, { wahl: 'Aluna sucht sich ihre Ecken aus', stimmen: `Wohin schießen wir? !1 bis !8   (${Math.max(0, Math.ceil(zeit))})`, anlauf: `Schuss: ${held ? M.nm(held) : ''}!`, flug: `Schuss: ${held ? M.nm(held) : ''}!`, jubel: drin ? 'Dieses Feld ist jetzt gesperrt' : 'Das Feld bleibt offen' }[phase], 805, 851, 32, C.ink, null);
        A.box(g, 1270, 340, 316, 170, 24, C.milk, 4);
        if (phase === 'wahl') { A.label(g, 'Aluna, drück heimlich', 1428, 372, 25, C.ink, null); A.label(g, braucht() === 1 ? 'eine Zahl' : braucht() + ' Zahlen', 1428, 408, 34, '#c92f66', null); for (let i = 0; i < braucht(); i++) A.blob(g, 1428 + (i - (braucht() - 1) / 2) * 54, 462, 19, 19, i < wahl.length ? C.mint : '#fff', 4); }
        else if (phase === 'stimmen') { A.label(g, 'Aluna ist bereit!', 1428, 376, 27, C.ink, null); A.label(g, String(stimmen.size), 1428, 428, 56, '#c92f66', null); A.label(g, stimmen.size === 1 ? 'Stimme' : 'Stimmen', 1428, 478, 24, C.ink, null); }
        else if (phase !== 'jubel') A.label(g, 'Hält sie ihn?', 1428, 425, 34, C.ink, null);
        else { A.label(g, 'Aluna deckt', 1428, 380, 27, C.ink, null); wahl.forEach((z, i) => A.label(g, F[z - 1].name, 1428, 418 + i * 30, 25, '#1f8a5b', null)); }
      });
      const feld = (g, f, i) => { const weg = zu.has(i + 1); if (weg) { baby(g, f.x, f.y, 25, 0, true); return; } A.box(g, f.x - 38, f.y - 34, 76, 68, 20, 'rgba(255,250,240,.88)', 4); A.label(g, String(i + 1), f.x, f.y + 3, 48, C.rose, null); };
      let warte = 0; const kennt = Array(8).fill(1);
      return {
        chat(m) { const z = +m.cmd; if (phase !== 'stimmen' || m.user.isStreamer || !(z >= 1 && z <= 8) || zu.has(z)) return; stimmen.set(m.user.id, { z, user: m.user }); },
        // schwach rät, mittel und stark setzen zunehmend auf die Ecken, die der Chat gern nimmt
        autopilot(dt, lv) { if (lv < 0 || phase !== 'wahl') { warte = 0; return; } if ((warte += dt) < 1.2) return; warte = 0.6; const o = offen().filter((z) => !wahl.includes(z)), gern = [1, 3, 7, 8].filter((z) => o.includes(z)); decke(M.pick(lv && gern.length && Math.random() < [0, 0.5, 0.95][lv] ? gern : o)); },
        demo() { if (phase !== 'stimmen') return null; const o = offen(), gern = [1, 3, 7, 8].filter((z) => o.includes(z)); return '!' + M.pick(gern.length && Math.random() < 0.55 ? gern : o); },
        ereignisse: { bereit: () => !fertig, zeitlupe() {} },
        stop() { scene.stop(); removeEventListener('keydown', taste); },
      };
    },
  });
})();
