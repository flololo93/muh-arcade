/* Muhndercover: Zuschauer stecken in Kühen und müssen unauffällig Blumen fressen. Aluna beobachtet die Herde und wirft das Lasso. */
(() => {
  'use strict';
  const M = window.MUH, { art: A, C } = M, T = window.MUH_T || {};
  const X0 = 460, X1 = 1150, Y0 = 215, Y1 = 765, BLUMEN = 14, SATT = T.satt || 4, S = 44;
  const LASSOS = { leicht: 0.6, normal: T.lasso ?? 0.4, schwer: 0.2 }; // Fehlwürfe je verkleideter Kuh, dazu zwei
  const FARBEN = ['#4a2c4d', '#8a5a3c', '#e0457b', '#3d9df2', '#2ab7a9', '#f29a2e', '#7a5cf0', '#7d8b2f'];
  const TUN = { __proto__: null, links: [-1, 0], rechts: [1, 0], hoch: [0, -1], runter: [0, 1], tief: [0, 1], fressen: null, friss: null };

  const blume = (g, x, y, k, c) => { g.strokeStyle = '#3d9b57'; g.lineWidth = 4 * k; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 14 * k); g.stroke(); for (let i = 0; i < 5; i++) A.blob(g, x + Math.cos(i * 1.257) * 8 * k, y - 20 * k + Math.sin(i * 1.257) * 8 * k, 6 * k, 6 * k, c, 2); A.blob(g, x, y - 20 * k, 5 * k, 5 * k, C.sun, 2); };

  M.games.push({
    id: 'undercover', cat: 'duell', order: 2, name: 'Muhndercover', befehle: ['!links', '!rechts', '!hoch', '!runter', '!fressen'],
    tagline: 'Benehmt euch wie eine echte Kuh, sonst fliegt das Lasso!',
    rules: ['Jeder steckt in einer Kuh. Welche deine ist, siehst du nur kurz am Anfang, wenn Aluna die Augen zuhat. Sind viele dabei, teilt ihr euch eine Kuh.', 'Lauf mit !links, !rechts, !hoch und !runter. Mit !fressen frisst du eine Blume, die direkt neben dir steht.',
      `Wer ${SATT} Blumen gefressen hat, ist satt und in Sicherheit. Aber auch echte Kühe laufen und fressen.`, 'Für Aluna: Beobachte die Herde und klick eine Kuh an, um das Lasso zu werfen. Du hast nur wenige Fehlwürfe.', 'Wird die Hälfte der verkleideten Kühe satt, gewinnt der Chat. Kühe, deren Zuschauer nichts schreiben, zählen nicht mit.'],
    options: [{ id: 'level', label: 'Schwierigkeit für Aluna', def: 'normal', choices: [['leicht', 'Leicht: viele Fehlwürfe'], ['normal', 'Normal'], ['schwer', 'Schwer: wenige Fehlwürfe']] }, M.dauer(180, [120, 180, 300]), M.vorlauf, M.merken('auto', [5, 10, 15, 20, 30, 45], ['auto', 'Automatisch'])],
    icon(g) { A.meadow(g, 3, 60); A.cow(g, 74, 128, 74, { seed: 2 }); A.cow(g, 250, 124, 70, { seed: 5, dir: -1 }); A.cow(g, 160, 196, 118, { seed: 3, mood: 'happy', spots: '#e0457b' }); g.fillStyle = C.ink; for (const x of [190, 214]) A.blob(g, x, 116, 12, 9, C.ink); g.fillRect(190, 112, 24, 5); blume(g, 262, 196, 1.3, C.pink); },
    start({ stage, players, opts, finish }) {
      const DAUER = +opts.dauer || 180;
      const misch = M.shuffle(players), F = Math.min(misch.length, 16), echte = Math.max(12, Math.round(F * 1.3));
      // Nur Kühe, deren Zuschauer wirklich mitspielen, zählen fürs Ziel
      const wach = new Set(), ziel = () => Math.max(Math.min(2, F), Math.ceil(wach.size * (T.ziel || 0.5)));
      const kuehe = [], blumen = [], fx = M.particles(), pops = [], von = new Map(), plan = [];
      const platz = () => { for (let k = 0; ; k++) { const x = M.rnd(X0, X1), y = M.rnd(Y0, Y1); if (k > 60 || !kuehe.some((q) => Math.hypot(q.x - x, (q.y - y) * 1.4) < 62)) return [x, y]; } };
      for (let i = 0; i < F + echte; i++) { const [x, y] = platz(); kuehe.push({ x, y, zx: x, zy: y, dir: Math.random() < 0.5 ? 1 : -1, farbe: M.pick(FARBEN), crew: null, satt: 0, frisst: 0, denk: M.rnd(1, 6), lust: 0, weg: 0, ph: Math.random() * 9 }); }
      const falsch = M.shuffle(kuehe).slice(0, F); falsch.forEach((k) => { k.crew = []; }); misch.forEach((p, i) => { falsch[i % F].crew.push(p); von.set(p.id, falsch[i % F]); });
      // Teilen sich viele eine Kuh, wechseln die Namen durch, damit jeder seinen sieht
      const seiten = Math.ceil(Math.max(...falsch.map((k) => k.crew.length)) / 2), MERKEN = +opts.merken || Math.max(12, seiten * 4), VOR = +opts.vorlauf || 3;
      const neueBlume = () => { let x, y, k = 0; do { x = M.rnd(X0, X1); y = M.rnd(Y0 + 10, Y1); } while (k++ < 40 && blumen.some((b) => Math.hypot(b.x - x, b.y - y) < 90)); blumen.push({ x, y, da: 0, c: M.pick([C.pink, '#fff', '#c9a5ff', '#ffb35c']) }); };
      for (let i = 0; i < BLUMEN; i++) neueBlume();
      let phase = 'bereit', seit = 0, rest = DAUER, fehl = 2 + Math.round(F * (LASSOS[opts.level] ?? LASSOS.normal)), satt = 0, erwischt = 0, lasso = null, ende = 0, sieg = false, fertig = false, uhr = -1; const namenSatt = [], namenErw = [];
      const schritt = (k, tun) => { if (k.weg) return; if (!TUN[tun]) { k.frisst = 1.7; k.zx = k.x; k.zy = k.y; return; } const [dx, dy] = TUN[tun], w = M.rnd(85, 125); k.zx = M.clamp(k.x + dx * w, X0, X1); k.zy = M.clamp(k.y + dy * w * 0.8, Y0, Y1); if (dx) k.dir = dx; };
      const beenden = (w) => { if (ende) return; sieg = w; ende = 3.2; (w ? M.sfx.good : M.sfx.bad)(); };
      const pruefe = () => { if (satt >= ziel()) beenden(false); else if (F - erwischt < ziel() || seit > 45 && wach.size && satt + kuehe.filter((k) => !k.weg && wach.has(k)).length < ziel()) beenden(true); };
      const wirf = (k) => {
        if (phase !== 'spiel' || lasso || ende || k.weg) return; lasso = { k, t: 0 }; M.sfx.tick();
      };
      const gefangen = (k) => {
        k.weg = 1; k.wegT = 0; if (k.crew) { erwischt++; const n = k.crew.map((p) => M.nm(p)); namenErw.push(...k.crew.map((p) => p.name)); pops.push({ s: n.slice(0, 3).join(', ') + (n.length > 3 ? ` +${n.length - 3}` : ''), x: k.x, y: k.y - 70, l: 3, c: C.rose }); fx.burst(k.x, k.y - 20, { n: 40 }); M.sfx.good(); }
        else { fehl--; k.weg = 0; k.wackel = 1.2; pops.push({ s: 'Echte Kuh!', x: k.x, y: k.y - 70, l: 2, c: C.ink }); M.sfx.muh(); if (fehl < 0) beenden(false); }
        pruefe();
      };
      const klick = (x, y) => {
        if (M.paused) return;
        if (phase === 'bereit') { if (x > 620 && x < 990 && y > 560 && y < 640) { phase = 'augen'; seit = 0; uhr = -1; } return; }
        const k = kuehe.filter((q) => !q.weg && !q.w).map((q) => [Math.hypot(q.x - x, q.y - 22 - y), q]).sort((a, b) => a[0] - b[0])[0]; if (k && k[0] < 46) wirf(k[1]);
      };
      const scene = M.scene(stage, (g, dt, t) => {
        seit += dt;
        if (phase === 'augen') { const s = Math.floor(seit); if (s !== uhr) { uhr = s; if (s < VOR) M.sfx.tick(); } if (seit > VOR + MERKEN) { phase = 'spiel'; seit = 0; M.sfx.muh(); } }
        const lebt = phase === 'spiel' && !ende;
        if (lebt) { rest -= dt; if (rest <= 0) beenden(true); }
        if (ende && (ende -= dt) <= 0 && !fertig) { fertig = true; finish({ win: sieg, title: sieg ? 'Tarnung aufgeflogen!' : fehl < 0 ? 'Aluna fängt die Falschen!' : 'Die Herde ist satt!', text: `${erwischt} von ${F} verkleideten Kühen erwischt, ${satt} wurden satt. Der Chat brauchte ${ziel()} satte Kühe.`, lists: [{ title: 'Satt geworden', names: namenSatt }, { title: 'Erwischt', names: namenErw }] }); }
        if (lebt) for (let i = plan.length - 1; i >= 0; i--) if (plan[i].um <= seit) { const p = plan.splice(i, 1)[0]; schritt(p.k, p.tun); }
        for (const k of kuehe) {
          if (k.weg) { k.wegT += dt; continue; } if (k.w) { if ((k.w.u += dt / 3) >= 1) k.w = null; continue; } k.wackel = Math.max(0, (k.wackel || 0) - dt);
          const dx = k.zx - k.x, dy = k.zy - k.y, d = Math.hypot(dx, dy); k.laeuft = d > 3 && k.frisst <= 0; if (k.laeuft) { const v = Math.min(d, 62 * dt); k.x += dx / d * v; k.y += dy / d * v; k.ph += dt * 9; }
          if (k.frisst > 0 && (k.frisst -= dt) <= 0) {
            const b = blumen.map((q) => [Math.hypot(q.x - k.x, (q.y - k.y) * 1.2), q]).sort((p, q) => p[0] - q[0])[0];
            if (lebt && b && b[0] < 62 && b[1].da > 0.9) { blumen.splice(blumen.indexOf(b[1]), 1); neueBlume(); k.gefressen = (k.gefressen || 0) + 1; if (k.crew && ++k.satt >= SATT) { satt++; k.weg = 2; k.wegT = 0; namenSatt.push(...k.crew.map((p) => p.name)); pops.push({ s: M.nm(k.crew[0]) + ' ist satt!', x: k.x, y: k.y - 70, l: 3, c: '#1f8a5b' }); fx.burst(k.x, k.y - 20, { n: 40 }); M.sfx.plop(); pruefe(); } }
          }
          // Echte Kühe machen dasselbe wie die Zuschauer: herumlaufen, grasen und manchmal zielstrebig eine Blume holen
          if (!k.crew && lebt && (k.denk -= dt) <= 0) {
            k.denk = M.rnd(3, 11); const b = blumen.map((q) => [Math.hypot(q.x - k.x, q.y - k.y), q]).sort((p, q) => p[0] - q[0])[0];
            if (k.lust > 0 && b[0] < 55) { schritt(k, 'fressen'); k.lust--; } else if (k.lust > 0) { const x = b[1].x - k.x, y = b[1].y - k.y; schritt(k, Math.abs(x) > Math.abs(y) ? (x > 0 ? 'rechts' : 'links') : y > 0 ? 'runter' : 'hoch'); } else { if (Math.random() < (T.lust ?? 0.03)) k.lust = 1; schritt(k, M.pick(['links', 'rechts', 'hoch', 'runter', 'fressen'])); }
          }
        }
        if (lasso && (lasso.t += dt) > 0.55) { const k = lasso.k; lasso = null; if (!k.weg) gefangen(k); }
        // Bild
        A.meadow(g, t, 170); for (const b of blumen) { b.da = Math.min(1, b.da + dt * 0.7); blume(g, b.x, b.y, b.da * 1.05, b.c); }
        const augen = phase === 'augen' && seit > VOR;
        for (const k of kuehe.slice().sort((p, q) => p.y - q.y)) {
          if (k.weg && k.wegT > 1) continue; const c = A.sprite(k.farbe, k.weg === 1 ? 'dizzy' : k.weg === 2 ? 'happy' : 'normal', k.laeuft ? Math.floor(k.ph) % 4 : -1, S);
          g.save(); g.globalAlpha = k.weg ? 1 - k.wegT : 1; const [kx, ky] = k.w ? M.wirbel(k.w.von, [k.x, k.y], k.w.u) : [k.x, k.y]; g.translate(kx, ky - (k.weg ? k.wegT * 70 : 0)); g.scale(k.dir, 1); if (k.wackel) g.rotate(Math.sin(t * 25) * 0.15); if (k.frisst > 0) { g.translate(6, 0); g.rotate(0.16 + Math.sin(t * 11) * 0.05); } g.drawImage(c, -S, -S * 1.35, S * 2, S * 1.5); g.restore();
          if (k.frisst > 0) for (let i = 0; i < 3; i++) A.blob(g, k.x + k.dir * (34 + i * 6), k.y - 4 - ((t * 40 + i * 9) % 18), 3, 3, C.leaf);
        }
        if (augen || ende) {
          const da = kuehe.filter((k) => k.crew && !k.weg), na = [], seite = augen ? Math.floor((seit - VOR) / (MERKEN / seiten)) : 0;
          g.strokeStyle = C.rose; g.lineWidth = 4; for (const k of da) { g.beginPath(); g.ellipse(k.x, k.y - 26, 50, 42, 0, 0, 7); g.stroke(); }
          for (const k of da) for (const p of k.crew.slice((seite % Math.ceil(k.crew.length / 2)) * 2).slice(0, 2)) { let y = k.y + 14; while (na.some(([a, b]) => Math.abs(a - k.x) < 150 && Math.abs(b - y) < 20)) y += 20; na.push([k.x, y]); A.label(g, M.nm(p), k.x, y, 19); }
        }
        if (lasso) { const u = M.ease(Math.min(1, lasso.t / 0.45)), x = M.lerp(805, lasso.k.x, u), y = M.lerp(880, lasso.k.y - 20, u); g.strokeStyle = C.ink; g.lineWidth = 11; for (const [w, c] of [[11, C.ink], [6, '#f0c98b']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(805, 900); g.quadraticCurveTo(805, y - 60, x, y + 20); g.stroke(); g.beginPath(); g.ellipse(x, y, 46, 22, 0, 0, 7); g.stroke(); } }
        fx.draw(g, dt); for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; if ((p.l -= dt) <= 0) { pops.splice(i, 1); continue; } A.label(g, p.s, M.clamp(p.x, 560, 1050), p.y - (3 - p.l) * 10, 30, p.c); }
        // Anzeigen
        A.box(g, 330, 14, 330, 62, 20, C.milk, 4); A.label(g, `Satt: ${satt}, nötig: ${ziel()}`, 495, 46, 28, C.ink, null); A.box(g, 1120, 14, 130, 62, 20, rest < 15 ? C.rose : C.milk, 4); A.label(g, M.time(rest), 1185, 46, 32, C.ink, null);
        A.box(g, 1270, 340, 316, 170, 24, C.milk, 4); A.label(g, `${F - erwischt - satt} verkleidet`, 1428, 374, 30, '#c92f66', null); A.label(g, `${erwischt} erwischt`, 1428, 412, 24, C.ink, null); A.label(g, fehl < 0 ? 'Lasso ist weg' : fehl === 1 ? 'Noch 1 Fehlwurf' : `Noch ${fehl} Fehlwürfe`, 1428, 446, 24, C.ink, null); A.label(g, 'Aluna: Kuh anklicken', 1428, 482, 20, C.ink, null);
        A.box(g, 430, 816, 750, 66, 22, augen ? C.sun : C.milk, 5); A.label(g, phase === 'spiel' ? '!links  !rechts  !hoch  !runter  !fressen' : augen ? `Merkt euch eure Kuh! (${Math.ceil(VOR + MERKEN - seit)})` : 'Gleich seht ihr eure Kuh', 805, 851, 31, C.ink, null);
        if (phase === 'bereit') { A.box(g, 470, 300, 670, 370, 34, C.milk, 6); A.label(g, 'Aluna, Augen zu!', 805, 362, 56, C.rose, null); ['Der Chat sieht gleich, wer in welcher Kuh steckt.', `Klick und guck ${VOR + 1 + MERKEN} Sekunden lang weg.`, 'Beim Muh darfst du wieder hinsehen.'].forEach((s, i) => A.label(g, s, 805, 424 + i * 38, 27, C.ink, null)); A.box(g, 620, 566, 370, 74, 24, C.sun, 5); A.label(g, 'Augen sind gleich zu', 805, 604, 32, C.ink, null); }
        if (phase === 'augen' && seit < VOR) A.label(g, `Augen zu! ${VOR - Math.floor(seit)}`, 805, 450, 110, C.rose);
      }, { down: klick });
      const bot = { wait: 0, sah: new Map() };
      return {
        chat(m) {
          const k = von.get(m.user.id); if (!k || k.weg || phase !== 'spiel' || ende || !(m.cmd in TUN)) return; wach.add(k); if (plan.filter((p) => p.k === k).length > 1) return;
          // Etwas Verzögerung und zwei echte Kühe, die dasselbe tun: So verrät der Chat nicht, wer wer ist
          const um = seit + M.rnd(0.3, 2); plan.push({ k, tun: m.cmd, um }); const e = kuehe.filter((q) => !q.crew && !q.weg); for (let i = 0; i < 2 && kuehe.length; i++) if (Math.random() < 0.6) plan.push({ k: M.pick(e), tun: m.cmd, um: seit + M.rnd(0.3, 2) });
        },
        // Nutzt nur, was man sieht: welche Kuh schon wie viele Blumen gefressen hat
        autopilot(dt, lv) {
          if (lv < 0) return; if (phase === 'bereit') { if ((bot.wait += dt) > 2) { klick(805, 600); bot.wait = 0; } return; } if (phase !== 'spiel' || ende || lasso) return;
          for (const k of kuehe) if ((k.gefressen || 0) > (bot.sah.get(k) || 0) + (k.verpasst || 0)) { if (Math.random() < [0.35, 0.6, 0.9][lv]) bot.sah.set(k, (bot.sah.get(k) || 0) + 1); else k.verpasst = (k.verpasst || 0) + 1; }
          if ((bot.wait += dt) < 3) return; bot.wait = 0; const o = [...bot.sah].filter(([k]) => !k.weg && !k.wackelte).sort((p, q) => q[1] - p[1])[0]; if (!o || (o[1] < 2 && (lv && fehl < 3 || Math.random() > [0.6, 0.45, 0.6][lv]))) return; o[0].wackelte = !o[0].crew; wirf(o[0]);
        },
        demo(u) {
          const k = von.get(u.id); if (phase !== 'spiel' || !k || k.weg) return null; if (Math.random() < 0.15) return '!' + M.pick(['links', 'rechts', 'hoch', 'runter']);
          const b = blumen.map((q) => [Math.hypot(q.x - k.x, q.y - k.y), q]).sort((p, q) => p[0] - q[0])[0]; if (b[0] < 58) return '!fressen'; const x = b[1].x - k.x, y = b[1].y - k.y; return '!' + (Math.abs(x) > Math.abs(y) ? (x > 0 ? 'rechts' : 'links') : y > 0 ? 'runter' : 'hoch');
        },
        // Alle Kühe landen woanders. Man sieht sie dabei fliegen, wer aufpasst, behält seine im Blick
        ereignisse: { bereit: () => phase === 'spiel' && !ende && !lasso, supernova() {}, kuhnado() { for (const k of kuehe) if (!k.weg) { k.w = { u: 0, von: [k.x, k.y] }; k.x = -999; } for (const k of kuehe) if (!k.weg) { [k.x, k.y] = platz(); k.zx = k.x; k.zy = k.y; k.frisst = 0; } } },
        stop() { scene.stop(); },
      };
    },
  });
})();
