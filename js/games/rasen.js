/* Rasenmuher: Die Kühe des Chats marschieren auf fünf Bahnen zu Alunas Salat. Aluna mäht. Alles. Comic-Splatter, auf Wunsch als Konfetti. */
(() => {
  'use strict';
  const M = window.MUH, { art: A, C } = M, T = window.MUH_T || {};
  const L = 436, R = 1256, OBEN = 176, BAHN = 118, HEIM = 512, BEET = 540, S = 60;
  const fuss = (b) => OBEN + b * BAHN + 98; // hier stehen die Kühe von Bahn 0 bis 4
  const LEVEL = { leicht: { takt: 0.75, tempo: 64, gas: 0.85 }, normal: { takt: T.takt || 0.52, tempo: T.tempo || 83, gas: T.gas || 0.8 }, schwer: { takt: 0.46, tempo: 91, gas: 0.8 } };
  const HIN = 760, HER = 620, PANNE = 3, ZWERG = 9;
  const ROT = ['#d3122f', '#b30d26', '#ef2f49'], BUNT = ['#ff6b98', '#ffd84d', '#2fd6b5', '#a14bff', '#3d9df2'];
  const RUFE = [null, null, 'Doppelt gemäht!', 'Hackbraten!', 'Gulasch für alle!', 'Totales Muhssaker!'];

  // Ein Stück Kuh. art: kopf, bein, steak, knochen, auge, glocke, blume
  const stueck = (g, art, s, farbe) => {
    if (art === 'kopf') A.cowHead(g, 0, 0, s * 1.5, { mood: 'dizzy', spots: farbe });
    else if (art === 'bein') { A.box(g, -s * 0.17, -s * 0.5, s * 0.34, s, 5, C.milk, 4); A.box(g, -s * 0.17, s * 0.28, s * 0.34, s * 0.24, 3, C.ink); A.blob(g, 0, -s * 0.5, s * 0.17, s * 0.1, ROT[0], 3); }
    else if (art === 'steak') { A.blob(g, 0, 0, s * 0.5, s * 0.36, '#ffd9d2', 4); A.blob(g, 0, 0, s * 0.37, s * 0.25, '#d8455a'); A.blob(g, s * 0.1, 0, s * 0.11, s * 0.1, '#fff', 3); }
    else if (art === 'knochen') { for (const d of [-1, 1]) for (const e of [-1, 1]) A.blob(g, d * s * 0.36, e * s * 0.1, s * 0.13, s * 0.13, '#fff', 3.5); g.fillStyle = '#fff'; g.fillRect(-s * 0.36, -s * 0.08, s * 0.72, s * 0.16); }
    else if (art === 'auge') { A.blob(g, 0, 0, s * 0.2, s * 0.2, '#fff', 3.5); A.blob(g, s * 0.05, 0, s * 0.09, s * 0.09, C.ink); }
    else if (art === 'glocke') { A.blob(g, 0, 0, s * 0.22, s * 0.22, C.sun, 3.5); A.blob(g, 0, s * 0.18, s * 0.06, s * 0.06, C.ink); }
    else { for (let i = 0; i < 5; i++) A.blob(g, Math.cos(i * 1.257) * s * 0.2, Math.sin(i * 1.257) * s * 0.2, s * 0.16, s * 0.16, farbe, 3); A.blob(g, 0, 0, s * 0.13, s * 0.13, C.sun, 3); }
  };
  const salat = (g, x, y, s) => { for (const [dx, dy, r, c] of [[-0.3, 0, 0.32, '#5fbf4a'], [0.3, 0, 0.32, '#5fbf4a'], [0, -0.12, 0.38, '#8fdc5a'], [0, 0.02, 0.24, '#c9f08a']]) A.blob(g, x + dx * s, y + dy * s, r * s, r * s * 0.85, c, 3); };
  const zwerg = (g, x, y, s) => { A.blob(g, x, y - s * 0.2, s * 0.3, s * 0.24, '#3d6df2', 4); A.blob(g, x, y - s * 0.55, s * 0.22, s * 0.2, '#ffd9bd', 4); g.beginPath(); g.moveTo(x - s * 0.22, y - s * 0.52); g.quadraticCurveTo(x, y + s * 0.05, x + s * 0.22, y - s * 0.52); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 3.5; g.stroke(); g.beginPath(); g.moveTo(x - s * 0.25, y - s * 0.64); g.lineTo(x + s * 0.05, y - s * 1.15); g.lineTo(x + s * 0.25, y - s * 0.64); g.closePath(); g.fillStyle = '#e8364f'; g.fill(); g.stroke(); for (const d of [-1, 1]) A.blob(g, x + d * s * 0.08, y - s * 0.58, 2.5, 3, C.ink); A.blob(g, x, y - s * 0.5, s * 0.06, s * 0.05, C.rose, 2); };
  // Aufsitzmäher mit Aluna, Reifen auf y. rot: 0 bis 1, wie versaut er schon ist
  const maeher = (g, x, y, s, t, o = {}) => {
    g.save(); g.translate(x, y); g.scale(s / 100, s / 100); if (o.an) g.translate(Math.sin(t * 70) * 1.5, Math.sin(t * 53) * 1.5); if (o.panne) g.rotate(Math.sin(t * 40) * 0.04);
    A.box(g, -52, -52, 26, 30, 8, C.ink); A.cow(g, -20, -30, 84, { t, aluna: true, seed: 3, bell: C.sun, mood: o.mood }); // sitzt drauf
    g.save(); g.translate(16, -99); g.strokeStyle = C.ink; g.lineWidth = 4; A.blob(g, 0, 0, 34, 8, '#ffd98a', 4); A.box(g, -17, -20, 34, 20, 8, '#ffd98a', 4); g.fillStyle = C.rose; g.fillRect(-15, -7, 30, 6); g.restore();
    A.box(g, -56, -40, 92, 27, 9, '#e8364f', 4.5); A.box(g, 20, -52, 50, 38, 10, '#e8364f', 4.5); A.blob(g, 62, -36, 6, 7, C.sun, 3);
    A.box(g, 34, -16, 62, 16, 5, '#8d93a8', 4.5); g.fillStyle = '#fff'; g.strokeStyle = C.ink; g.lineWidth = 3; const k = o.an ? Math.floor(t * 40) % 2 * 5 : 0; g.beginPath(); for (let i = 0; i < 6; i++) { g.moveTo(38 + i * 10 - k, 0); g.lineTo(43 + i * 10 - k, 11); g.lineTo(48 + i * 10 - k, 0); } g.fill(); g.stroke();
    for (const [rx, r] of [[-34, 21], [28, 15]]) { A.blob(g, rx, -r + 4, r, r, C.ink); A.blob(g, rx, -r + 4, r * 0.5, r * 0.5, C.sun, 3); }
    if (o.rot) { const z = M.seeded('sau'); g.globalAlpha = 0.9; for (let i = 0; i < o.rot * 26; i++) { const x = -45 + z() * 135; A.blob(g, x, x > 64 ? -13 + z() * 10 : -38 + z() * 32, 3 + z() * 8, 2 + z() * 6, o.farben[i % o.farben.length]); } g.globalAlpha = 1; }
    if (o.panne) for (let i = 0; i < 3; i++) { const u = (t * 0.9 + i / 3) % 1; A.blob(g, 50 + Math.sin(i * 3 + t) * 12, -55 - u * 70, 9 + u * 14, 9 + u * 14, `rgba(80,70,90,${0.7 - u * 0.7})`); }
    g.restore();
  };

  M.games.push({
    id: 'rasen', cat: 'duell', order: 1.5, name: 'Rasenmuher', befehle: ['!1', '!2', '!3', '!4', '!5', '!zwerg 3'],
    tagline: 'Holt euch Alunas Salat! Aber Aluna hat einen Rasenmäher.',
    rules: ['Mit !1 bis !5 schickst du deine Kuh auf eine Bahn. Kommt sie beim Beet an, frisst sie einen Salat.', 'Gemäht? Einfach nochmal schicken, Kühe habt ihr genug. Sind viele dabei, laufen Kühe als Herde: Eine Herde frisst nur einen Salat.', 'Mit !zwerg 1 bis !zwerg 5 stellt ihr einen Gartenzwerg auf. Fährt Aluna dagegen, streikt der Mäher.',
      'Für Aluna: Mit der Maus oder den Pfeiltasten die Bahn wählen, mit Klick oder Leertaste losmähen. Nochmal klicken: früher umdrehen.', 'Ist der ganze Salat weg, gewinnt der Chat. Hält Aluna bis zum Ende durch, gewinnt sie.'],
    options: [{ id: 'level', label: 'Schwierigkeit für Aluna', def: 'normal', choices: [['leicht', 'Leicht: gemütliche Kühe'], ['normal', 'Normal'], ['schwer', 'Schwer: hungrige Kühe']] }, M.dauer(90, [60, 90, 120, 180]),
      { id: 'blut', label: 'Es spritzt', def: 'rot', choices: [['rot', 'Ketchup'], ['bunt', 'Konfetti']] }],
    icon(g) {
      A.meadow(g, 3, 44); const z = M.seeded('icon'); for (let i = 0; i < 26; i++) A.blob(g, 150 + z() * 160, 110 + z() * 90, 3 + z() * 13, 2 + z() * 6, ROT[i % 3]);
      maeher(g, 92, 188, 118, 1, { mood: 'happy', rot: 0.6, farben: ROT }); for (const [a, x, y, r, s] of [['kopf', 254, 62, 0.5, 42], ['bein', 206, 74, -0.7, 38], ['steak', 288, 124, 0.3, 36], ['auge', 214, 128, 0, 40], ['knochen', 246, 164, 0.6, 34]]) { g.save(); g.translate(x, y); g.rotate(r); stueck(g, a, s); g.restore(); }
    },
    start({ stage, players, opts, finish }) {
      const lv = LEVEL[opts.level] || LEVEL.normal, DAUER = +opts.dauer || 90, SALAT = Math.max(4, Math.round(DAUER / (T.salat || 9))), farben = opts.blut === 'bunt' ? BUNT : ROT, bunt = farben === BUNT, fx = M.particles();
      const namen = new Map(players.map((p) => [p.id, p])), will = new Map(), dran = new Map(), hack = new Map(), satt = new Map(), kuehe = [], teile = [], engel = [], pops = [], linse = [];
      // Flecken bleiben für den Rest der Runde auf dem Rasen
      const rasen = M.el('canvas', { width: R - L, height: BAHN * 5 + 30 }), rg = rasen.getContext('2d');
      const fleck = (x, y, r) => { rg.globalAlpha = 0.85; A.blob(rg, x - L, y - OBEN, r, r * 0.45, M.pick(farben)); for (let i = 0; i < 3; i++) A.blob(rg, x - L + M.rnd(-2, 2) * r, y - OBEN + M.rnd(-0.8, 0.8) * r, r * 0.22, r * 0.12, M.pick(farben)); rg.globalAlpha = 1; };
      // Es zählt, wer zuletzt wirklich Kühe geschickt hat: Bei wenigen schickt jeder mehrere, bei vielen kommen die Herden mit mehr Luft
      const aktive = M.aktive(), luft = () => M.clamp((aktive.zahl(jetzt) / 12) ** (T.hoch || 0.4), 1, 3);
      const mb = { x: HEIM, b: 2, y: fuss(2), art: 'heim', t: 0, serie: 0 }, gemaeht = Array(5).fill(HEIM);
      let bot = null, rest = DAUER, start = 3.5, blatt = SALAT, naechste = 0, zwergIn = 6, gnom = null, zwergStimmen = new Map(), tote = 0, wackel = 0, ende = 0, sieg = false, fertig = false, jetzt = 0, ziel = 2, mini = 0, fort = 0;
      const plus = (map, p) => map.set(p.id, (map.get(p.id) || 0) + 1), liste = (map) => [...map].sort((x, y) => y[1] - x[1]).slice(0, 12).map(([id, k]) => `${namen.get(id).name} (${k})`);
      const bahn = (y) => M.clamp(Math.floor((y - OBEN) / BAHN), 0, 4);
      const gas = () => { if (start > 0 || ende || M.paused || fort) return; if (mb.art === 'heim') { mb.art = 'hin'; mb.serie = 0; M.sfx.muh(); } else if (mb.art === 'hin' && mb.x > HEIM + 60) mb.art = 'her'; };
      const taste = (e) => { if (M.paused || /INPUT|SELECT/.test(e.target.tagName) || e.ctrlKey || e.metaKey) return; const k = e.key.toLowerCase(); if (k === ' ' || k === 'enter') { e.preventDefault(); if (!e.repeat) gas(); } else if (k === 'arrowup' || k === 'w') { e.preventDefault(); ziel = Math.max(0, ziel - 1); } else if (k === 'arrowdown' || k === 's') { e.preventDefault(); ziel = Math.min(4, ziel + 1); } };
      addEventListener('keydown', taste); let mausY = null;
      const maehen = (k) => {
        const x = k.x, y = fuss(k.b); k.tot = true; tote++; mb.serie++; plus(hack, k.p); wackel = Math.min(1, wackel + 0.45); M.sfx.splash(); if (mb.serie > 1) M.sfx.plop();
        for (const art of bunt ? ['kopf', 'blume', 'blume', 'blume', 'glocke', 'blume'] : ['kopf', 'bein', 'bein', 'bein', 'bein', 'steak', 'steak', 'knochen', 'auge', 'auge', 'glocke']) teile.push({ art, x: x + M.rnd(-20, 20), y: y - M.rnd(15, 60), vx: M.rnd(-120, 420), vy: M.rnd(-760, -260), rot: M.rnd(0, 6), vr: M.rnd(-13, 13), boden: y + M.rnd(-14, 16), s: M.rnd(26, 36), farbe: bunt ? M.pick(BUNT) : k.p.color, huepf: 2, l: 3 });
        for (let i = 0; i < 26; i++) teile.push({ art: 'tropfen', x, y: y - M.rnd(10, 60), vx: M.rnd(-200, 560), vy: M.rnd(-620, 40), rot: 0, vr: 0, boden: y + M.rnd(-22, 20), s: M.rnd(3, 10), farbe: M.pick(farben), huepf: 0, l: 2 });
        fleck(x + 10, y, M.rnd(26, 44)); engel.push({ p: k.p, x, y: y - 40 - (mb.serie % 4) * 24, t: 0 }); if (teile.length > 420) teile.splice(0, teile.length - 420);
        if (mb.serie >= 2) { const s = RUFE[Math.min(RUFE.length - 1, mb.serie)]; const alt = pops.find((p) => p.serie); if (alt) Object.assign(alt, { s, l: 1.5 }); else pops.push({ s, l: 1.5, serie: true }); }
        if (mb.serie >= 3 && linse.length < 9) for (let i = 0; i < 4; i++) linse.push({ x: M.rnd(470, 1140), y: M.rnd(190, 640), r: M.rnd(18, 46), l: 2.6, c: M.pick(farben) });
      };
      // Der Mäher erreicht eine Kuh: Mini-Kühe flutschen oft darunter durch, die Riesenkuh hält mehrere Treffer aus
      const treffen = (k) => {
        if (k.w || k.ufo > 0 || k.durch > jetzt) return;
        if (mini && Math.random() < 0.5) { k.durch = jetzt + 1.5; pops.push({ s: 'Drunter durch!', l: 1 }); return; }
        if (k.riese && --k.riese > 0) { mb.art = 'her'; k.x += 90; wackel = 1; M.sfx.muh(); pops.push({ s: k.riese === 1 ? 'Noch ein Treffer!' : `Noch ${k.riese} Treffer!`, l: 1.4 }); return; }
        maehen(k);
      };
      const scene = M.scene(stage, (g, dt, t) => {
        if (start > 0) start -= dt; const lebt = start <= 0 && !ende; wackel = Math.max(0, wackel - dt * 2.6);
        if (!bot && scene.mouse.y !== mausY) { mausY = scene.mouse.y; ziel = bahn(mausY); }
        if (lebt) {
          jetzt += dt; rest -= dt; mini = Math.max(0, mini - dt); fort = Math.max(0, fort - dt);
          if ((naechste -= dt) <= 0) { const alle = [...will].sort((x, y) => (dran.get(x[0]) || 0) - (dran.get(y[0]) || 0)); if (alle.length) { const b = alle[0][1].b, herde = { satt: false }, v = lv.tempo * M.rnd(0.88, 1.12), dabei = alle.filter(([, q]) => q.b === b).slice(0, M.clamp(Math.ceil(alle.length / 8), 1, 5)); dabei.forEach(([id, q], i) => { if (--q.n <= 0) will.delete(id); dran.set(id, jetzt + Math.random()); kuehe.push({ p: namen.get(id), b, x: R + 20 + i * 26, v, ph: Math.random() * 9, herde, mehr: i ? 0 : dabei.length - 1 }); }); naechste = lv.takt * luft() * M.lerp(1.15, 0.8, 1 - rest / DAUER) * M.rnd(0.7, 1.3); } }
          // Der Gartenzwerg kommt per Abstimmung, höchstens einer auf einmal
          if (!gnom && (zwergIn -= dt) <= 0 && zwergStimmen.size) { const z = Array(5).fill(0); for (const [, b] of zwergStimmen) z[b]++; const b = z.indexOf(Math.max(...z)), wer = M.pick([...zwergStimmen].filter(([, c]) => c === b))[0]; gnom = { b, x: M.rnd(700, 960), p: namen.get(wer), t: 0 }; zwergStimmen = new Map(); M.sfx.plop(); }
          if (gnom && (gnom.t += dt) > 14) { gnom = null; zwergIn = ZWERG; }
          for (const k of kuehe) { if (k.w) { if ((k.w.u += dt / 3) >= 1) k.w = null; continue; } if (k.ufo > 0) { k.ufo -= dt; continue; } k.x -= k.v * (mini ? 1.2 : 1) * dt; k.ph += dt * 9; if (k.x < BEET && !k.tot) { k.tot = true; plus(satt, k.p); if (k.herde.satt || ende) continue; k.herde.satt = true; blatt = Math.max(0, blatt - (k.riese ? 2 : 1)); pops.push({ s: `${M.nm(k.p)} frisst Salat!`, l: 1.6 }); M.sfx.bad(); if (blatt <= 0) { ende = 2.6; M.sfx.muh(); } } }
          if (rest <= 0 && !ende) { sieg = true; ende = 2.2; M.sfx.good(); }
        }
        mb.t += dt;
        if (mb.art === 'heim') { mb.x = HEIM; mb.b = ziel; mb.y += (fuss(mb.b) - mb.y) * Math.min(1, dt * 16); }
        else if (mb.art === 'hin') {
          mb.y = fuss(mb.b); mb.x += HIN * lv.gas * dt; gemaeht[mb.b] = Math.max(gemaeht[mb.b], mb.x);
          for (const k of kuehe) if (!k.tot && k.b === mb.b && k.x < mb.x + (k.riese ? 110 : 78) && k.x > mb.x - 50) treffen(k);
          if (gnom && gnom.b === mb.b && mb.x + 70 > gnom.x) { mb.art = 'panne'; mb.t = 0; mb.zettel = M.ei(5); fx.burst(gnom.x, fuss(gnom.b) - 30, { n: 40, colors: ['#e8364f', '#3d6df2', '#fff', '#8d93a8'] }); pops.push({ s: `Zwerg von ${M.nm(gnom.p)}!`, l: mb.zettel ? 0.8 : 2 }); gnom = null; zwergIn = ZWERG; wackel = 1; M.sfx.bad(); }
          else if (mb.x > R - 70) mb.art = 'her';
        } else if (mb.art === 'panne') { if (mb.t > PANNE) mb.art = 'her'; }
        else if ((mb.x -= HER * lv.gas * dt) <= HEIM) { mb.x = HEIM; mb.art = 'heim'; }
        for (let i = kuehe.length - 1; i >= 0; i--) if (kuehe[i].tot) kuehe.splice(i, 1);
        if (ende && (ende -= dt) <= 0 && !fertig) { fertig = true; finish({ win: sieg, title: sieg ? 'Sauber gemäht!' : 'Der Salat ist weg!', text: `${tote} ${tote === 1 ? 'Kuh wurde' : 'Kühe wurden'} gemäht. ${sieg ? `Vom Salat ${blatt === 1 ? 'ist 1 Kopf' : `sind ${blatt} Köpfe`} übrig.` : 'Guten Appetit, Chat!'}`, lists: [{ title: 'Satt geworden', names: liste(satt) }, { title: 'Hackfleisch', names: liste(hack) }] }); }
        // Bild
        g.save(); if (wackel > 0) g.translate(Math.sin(t * 61) * wackel * 9, Math.cos(t * 47) * wackel * 7);
        A.meadow(g, t, 120);
        for (let b = 0; b < 5; b++) { const y = OBEN + b * BAHN; g.fillStyle = b % 2 ? '#7fd06a' : '#93df7c'; g.fillRect(L, y, R - L, BAHN); if (gemaeht[b] > HEIM + 5) { g.fillStyle = 'rgba(225,255,170,.4)'; g.fillRect(BEET, y + 8, Math.min(R, gemaeht[b] + 70) - BEET, BAHN - 16); } }
        g.drawImage(rasen, L, OBEN);
        g.fillStyle = '#8d5834'; g.fillRect(L, OBEN, 40, BAHN * 5); g.strokeStyle = C.ink; g.lineWidth = 5; g.strokeRect(L, OBEN, R - L, BAHN * 5); for (let i = 0; i < blatt; i++) salat(g, L + 20, OBEN + 24 + i * (BAHN * 5 - 46) / Math.max(1, SALAT - 1), Math.min(40, 560 / SALAT));
        for (let b = 0; b < 5; b++) { A.box(g, 1128, OBEN + b * BAHN + 8, 40, 38, 11, C.milk, 4); A.label(g, String(b + 1), 1148, OBEN + b * BAHN + 28, 27, C.rose, null); }
        if (mb.art === 'heim' && lebt) { g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(BEET, OBEN + mb.b * BAHN + 3, R - BEET, BAHN - 6); }
        const na = [];
        for (let b = 0; b < 5; b++) {
          const y = fuss(b); if (gnom && gnom.b === b) { zwerg(g, gnom.x, y, 66 * Math.min(1, gnom.t * 4)); A.label(g, M.nm(gnom.p), gnom.x, y + 12, 16); }
          for (const k of kuehe) if (k.b === b && !(k.ufo > 0)) { const z = k.riese ? 2.2 : mini ? 0.55 : 1, [kx, ky] = k.w ? M.wirbel(k.w.von, [k.x, y], k.w.u) : [k.x, y], s = A.sprite(k.p.color, mb.art === 'hin' && mb.b === b && k.x > mb.x ? 'sad' : 'normal', Math.floor(k.ph) % 4, S); g.save(); g.translate(kx, ky); g.scale(-z, z); g.drawImage(s, -S, -S * 1.35, S * 2, S * 1.5); M.gesicht(g, k.p, S * 0.42, -S * 0.68, S * 0.56); g.restore(); if (!k.w && !na.some(([x, z]) => z === b && Math.abs(x - k.x) < 105)) { na.push([k.x, b]); A.label(g, M.nm(k.p) + (k.mehr ? ` +${k.mehr}` : ''), M.clamp(k.x, L + 60, R - 55), Math.max(150, y - 90 * z), 17); } }
          if (mb.b === b && !fort) maeher(g, mb.x, mb.y, 92, t, { an: mb.art === 'hin', panne: mb.art === 'panne', mood: mb.art === 'panne' ? 'sad' : ende && !sieg ? 'dizzy' : mb.art === 'hin' ? 'happy' : 'normal', rot: Math.min(1, tote / 25), farben });
          if (mb.b === b && mb.art === 'panne' && mb.zettel && mb.t > 0.8) { g.save(); g.translate(mb.x - 8, mb.y - 30); g.rotate(-0.09); A.box(g, -82, -30, 164, 60, 3, '#fff', 3); A.box(g, -14, -37, 28, 13, 2, 'rgba(255,216,77,.85)'); M.extra.techniker.forEach((s, i) => A.label(g, s, 0, -11 + i * 24, 23, C.ink, null)); g.restore(); }
          for (const q of teile) if (bahn(q.boden - 20) === b) { g.save(); g.translate(q.x, q.y); g.rotate(q.rot); g.globalAlpha = Math.min(1, q.l * 2); if (q.art === 'tropfen') A.blob(g, 0, 0, q.s, q.s, q.farbe); else stueck(g, q.art, q.s, q.farbe); g.restore(); }
        }
        for (let i = teile.length - 1; i >= 0; i--) {
          const q = teile[i]; q.l -= dt; if (q.l <= 0) { teile.splice(i, 1); continue; } if (q.liegt) continue;
          q.vy += 1500 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt;
          if (q.y > q.boden && q.vy > 0) { q.y = q.boden; if (q.art === 'tropfen') { if (q.x > L + 44 && q.x < R - 8) fleck(q.x, q.y, q.s * 0.9); teile.splice(i, 1); } else if (q.huepf-- > 0) { q.vy *= -0.45; q.vx *= 0.6; if (q.x > L + 44 && q.x < R - 8) fleck(q.x, q.y, 9); } else q.liegt = true; }
        }
        for (let i = engel.length - 1; i >= 0; i--) { const e = engel[i]; if ((e.t += dt) > 2.2) { engel.splice(i, 1); continue; } const x = e.x + Math.sin(e.t * 4) * 9, y = e.y - e.t * 62; g.globalAlpha = Math.min(1, (2.2 - e.t) * 1.2) * 0.85; for (const d of [-1, 1]) A.blob(g, x + d * 24, y - 6, 15, 8 + Math.sin(e.t * 16) * 4, '#fff', 3, d * -0.5); A.cowHead(g, x, y, 44, { mood: 'happy', spots: '#dfe6f2' }); g.strokeStyle = C.sun; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y - 36, 15, 5, 0, 0, 7); g.stroke(); A.label(g, M.nm(e.p), x, y + 30, 17); g.globalAlpha = 1; }
        fx.draw(g, dt); g.restore();
        for (let i = linse.length - 1; i >= 0; i--) { const q = linse[i]; if ((q.l -= dt) <= 0) { linse.splice(i, 1); continue; } g.globalAlpha = Math.min(0.75, q.l); A.blob(g, q.x, q.y, q.r, q.r * 0.9, q.c); A.box(g, q.x - q.r * 0.16, q.y, q.r * 0.32, q.r * (1 + (2.6 - q.l) * 1.3), q.r * 0.16, q.c); g.globalAlpha = 1; }
        for (let i = pops.length - 1; i >= 0; i--) if ((pops[i].l -= dt) <= 0) pops.splice(i, 1); pops.slice(-3).forEach((p, i) => A.label(g, p.s, 805, 235 + i * 56, p.serie ? 58 : 34, p.serie ? '#c4102b' : C.rose));
        // Anzeigen
        A.box(g, 330, 14, 250, 62, 20, C.milk, 4); salat(g, 366, 46, 40); A.label(g, `Noch ${blatt} Salat`, 398, 46, 27, C.ink, null, 'left'); A.box(g, 594, 14, 190, 62, 20, C.milk, 4); A.label(g, `Gemäht: ${tote}`, 689, 46, 26, C.ink, null);
        A.box(g, 1120, 14, 130, 62, 20, rest < 10 ? C.rose : C.milk, 4); A.label(g, M.time(rest), 1185, 46, 32, C.ink, null);
        A.box(g, 1270, 340, 316, 186, 24, C.milk, 4); A.label(g, mb.art === 'panne' ? 'Mäher streikt!' : mb.art === 'heim' ? 'Bereit zum Mähen' : 'Brumm brumm!', 1428, 374, 29, '#c92f66', null); A.label(g, will.size === 1 ? '1 Kuh wartet' : `${will.size} Kühe warten`, 1428, 412, 22, C.ink, null); A.label(g, 'Aluna: Maus wählt die Bahn,', 1428, 462, 20, C.ink, null); A.label(g, 'Klick gibt Gas', 1428, 490, 20, C.ink, null);
        A.box(g, 430, 826, 750, 58, 22, C.milk, 5); A.label(g, 'Chat:  !1  bis  !5  Kuh schicken     !zwerg 3', 805, 857, 29, '#c92f66', null);
        if (start > 0) A.label(g, start > 0.6 ? String(Math.ceil(start - 0.5)) : 'Los!', 805, 450, 150, C.rose);
      }, { down: () => { if (!bot) gas(); } });
      return {
        chat(m) {
          if (!namen.has(m.user.id) || ende) return; const z = +m.cmd; if (z >= 1 && z <= 5 && z % 1 === 0) { aktive.da(m.user.id, jetzt); will.set(m.user.id, { b: z - 1, n: M.clamp(Math.round((T.nach || 40) / aktive.zahl(jetzt)), 1, 10) }); return; }
          const q = /^zwerg([1-5])?$/.exec(m.cmd); if (q) { const b = +(q[1] || m.args[0]); if (b >= 1 && b <= 5 && b % 1 === 0) zwergStimmen.set(m.user.id, b - 1); }
        },
        // Mäht dort, wo es am dringendsten ist. Schwach übersieht viel und fährt gegen Zwerge.
        autopilot(dt, st) {
          if (st < 0) { bot = null; return; } bot = bot || { wait: 0 }; if (mb.art === 'hin' && st > 0 && (!kuehe.some((k) => k.b === mb.b && k.x > mb.x) || gnom && gnom.b === mb.b && mb.x + 115 > gnom.x)) { gas(); return; }
          if ((bot.wait -= dt) > 0 || mb.art !== 'heim' || start > 0) return;
          if (bot.plan != null) { bot.plan = null; gas(); bot.wait = [0.5, 0.25, 0.08][st]; return; }
          const wert = [0, 1, 2, 3, 4].map((b) => { const k = kuehe.filter((q) => q.b === b && !(st && gnom && gnom.b === b && q.x > gnom.x - 60)), nah = Math.min(9e3, ...k.map((q) => q.x)); if (!k.length || (!st && gnom && gnom.b === b && Math.random() < 0.3 && nah > 640)) return -1; return k.length * 0.25 + Math.max(0, (1100 - nah) / 200) ** 2 * 0.4 + Math.random() * [4, 1.2, 0.2][st]; }), b = wert.indexOf(Math.max(...wert)); if (wert[b] < 0.6) return; ziel = bot.plan = b; bot.wait = [0.55, 0.32, 0.16][st];
        },
        demo: () => (Math.random() < 0.1 ? '!zwerg ' : '!') + (1 + M.randInt(5)),
        ereignisse: {
          bereit: () => start <= 0 && !ende, zeitlupe() {}, supernova() {}, dunkel: () => [mb.x + 10, mb.y - 50, 210],
          mini() { mini = 12; },
          muhnami() { const farben = kuehe.map((k) => k.p.color); kuehe.length = teile.length = linse.length = engel.length = 0; gnom = null; zwergIn = ZWERG; rg.clearRect(0, 0, rasen.width, rasen.height); if (mb.art !== 'heim') mb.art = 'her'; return { farben }; },
          ufo() { const l = M.shuffle(kuehe.slice()); if (Math.random() < 0.5 || l.length < 2) { const x = mb.x, y = mb.y; fort = 5; mb.art = 'heim'; return { x, y, aluna: true }; } const h = l.slice(0, Math.ceil(l.length / 2)); for (const k of h) k.ufo = 5; return { x: 850, y: 560, farben: h.map((k) => k.p.color) }; },
          riese() { const p = M.shuffle([...will.keys()].map((id) => namen.get(id)))[0] || M.shuffle(kuehe.map((k) => k.p))[0] || M.shuffle([...namen.values()])[0]; if (!p) return; kuehe.push({ p, b: 1 + M.randInt(4), x: R + 30, v: lv.tempo * 0.6, ph: 0, herde: { satt: false }, mehr: 0, riese: 3 }); return { wer: M.nm(p) }; },
          kuhnado() { for (const k of kuehe) { k.w = { u: 0, von: [k.x, fuss(k.b)] }; k.b = M.randInt(5); k.x = M.rnd(740, R - 20); } },
        },
        stop() { scene.stop(); removeEventListener('keydown', taste); },
      };
    },
  });
  M.rasen = { maeher, stueck, zwerg, ROT };
})();
