/* Falsche Kühe: Zuschauer stecken in Kuhkostümen und stellen nachts Unfug an. Morgens sagt jemand aus, was zu sehen war.
   Jede Kuh, die am Tatort war UND zur Beschreibung passt, bekommt ein Fragezeichen. Viele Fragezeichen = verdächtig, nie sicher.
   Warum Mitlesen nichts bringt: Die Zuschauer werden jede Nacht neu auf die Täter-Kühe verteilt, und alle Kühe laufen
   erst nach der Befehlszeit los, mit derselben Bewegung. Der Chat verrät nur den Tatort, und der steht morgens ohnehin da. */
(() => {
  'use strict';
  const M = window.MUH, A = M.art, C = M.C, rnd = M.rnd;
  const any = (l) => l[Math.floor(Math.random() * l.length)];
  const NIGHTS = 5;
  const PLACES = [
    { id: 'stall', name: 'Stall', am: 'im Stall', x: 605, y: 252, alias: ['scheune'] },
    { id: 'brunnen', name: 'Brunnen', am: 'am Brunnen', x: 990, y: 252, alias: [] },
    { id: 'heu', name: 'Heu', am: 'im Heu', x: 1415, y: 452, alias: ['stroh', 'heuballen'] },
    { id: 'baum', name: 'Baum', am: 'am Baum', x: 605, y: 562, alias: ['apfelbaum'] },
    { id: 'teich', name: 'Teich', am: 'am Teich', x: 990, y: 562, alias: ['see', 'wasser'] },
  ];
  const TRAITS = {
    spots: [['violette Flecken', '#5b3a5e', 'violett'], ['braune Flecken', '#bf7238', 'braun'], ['blaue Flecken', '#4f86d9', 'blau']],
    bell: [['eine goldene Glocke', '#ffd84d', 'Goldglocke'], ['eine rosa Glocke', '#ff6b98', 'rosa Glocke'], ['eine türkise Glocke', '#2fd6b5', 'türkise Glocke'], ['keine Glocke', null, 'ohne Glocke']],
    deco: [['eine Blume', 'blume', 'Blume'], ['eine Schleife', 'schleife', 'Schleife'], ['nichts auf dem Kopf', null, 'Kopf frei']],
  };

  /* ---------- Regeln ohne Grafik (auch von tests/kuehe.test.js benutzt) ---------- */
  const L = {
    setup(n, level = 'normal') {
      const fakes = Math.min(6, n), few = fakes <= 2;
      return {
        level, fakes, herd: few ? 12 : fakes <= 4 ? 18 : 24, nights: few ? 3 : NIGHTS, shots: 1,
        target: Math.max(1, Math.round(fakes * { leicht: 0.34, normal: 0.5, schwer: 0.67 }[level])),
        decoys: { leicht: 0.6, normal: 0.75, schwer: 1.05 }[level], // echte Kühe mit Fragezeichen je falscher
        damage: 100 / (fakes * { leicht: 5.2, normal: 4.7, schwer: 4.4 }[level]),
      };
    },
    herd(cfg) {
      const flags = M.shuffle(Array.from({ length: cfg.herd }, (_, i) => i < cfg.fakes));
      // Merkmale gleichmäßig austeilen, bei echten wie bei falschen Kühen: So passt jede Beschreibung immer auf mehrere
      const deck = (n) => M.shuffle(Array.from({ length: cfg.herd }, (_, i) => i % n));
      const decks = [true, false].map(() => ({ spots: deck(3), bell: deck(4), deco: deck(3) }));
      return flags.map((fake, i) => ({
        i, fake, out: false, cleared: false, seed: Math.floor(Math.random() * 1e6), history: [], marks: 0, place: 0,
        traits: Object.fromEntries(Object.entries(decks[fake ? 0 : 1]).map(([k, d]) => [k, d.pop()])),
      }));
    },
    // Verteilt die Zuschauer jede Nacht neu auf die falschen Kühe: [{cow, crew:[id]}]. Wer gewählt hat, kommt zuerst dran.
    crews(cows, ids, votes = new Map()) {
      const list = M.shuffle(cows.filter((c) => c.fake && !c.out)).map((cow) => ({ cow, crew: [] }));
      const mixed = M.shuffle(ids);
      [...mixed.filter((id) => votes.has(id)), ...mixed.filter((id) => !votes.has(id))].forEach((id, i) => list.length && list[i % list.length].crew.push(id));
      return list;
    },
    // votes: Map id -> Ortsnummer oder -1 (schlafen). Der meistgewählte Ort wird Tatort.
    crime(votes) {
      const n = PLACES.map(() => 0);
      for (const v of votes.values()) if (v >= 0) n[v]++;
      const top = Math.max(...n);
      return top ? any(n.map((v, i) => (v === top ? i : -1)).filter((i) => i >= 0)) : -1;
    },
    sleeps(crew, votes) { const v = crew.filter((id) => votes.has(id)); return v.length > 0 && v.filter((id) => votes.get(id) < 0).length * 2 > v.length; },
    // Schickt alle Kühe los und liefert die Zeugenaussage. Ein Fragezeichen bekommt, wer am Tatort war UND zur Beschreibung passt.
    night(cfg, cows, crews, votes) {
      const spot = L.crime(votes), live = cows.filter((c) => !c.out), nr = live[0].history.length;
      const culprits = spot < 0 ? [] : crews.filter((e) => !L.sleeps(e.crew, votes)).map((e) => e.cow);
      const quiet = !culprits.length, scene = quiet ? Math.floor(Math.random() * 5) : spot; // ruhige Nacht: jemand hat dort nur geschnarcht
      const group = quiet ? [any(live.filter((c) => c.fake))] : culprits;
      const open = live.filter((c) => !c.fake && !c.cleared);
      // Aussage so wählen, dass immer mehrere infrage kommen: früh mindestens 3, später mindestens 2, darunter echte Kühe
      const need = nr < 2 ? 3 : 2; let best = null;
      for (const seen of M.shuffle(group)) for (const trait of M.shuffle(Object.keys(TRAITS))) {
        const value = seen.traits[trait]; if (!TRAITS[trait][value][1]) continue; // „nichts auf dem Kopf“ sagt kein Zeuge
        const fits = (c) => c.traits[trait] === value, bad = group.filter(fits), top = Math.max(...bad.map((c) => c.marks));
        const pool = M.shuffle(open.filter(fits));
        const tie = pool.findIndex((c) => c.marks >= top); if (tie > 0) pool.unshift(...pool.splice(tie, 1)); // eine gleich verdächtige echte Kuh geht immer mit
        const score = (pool.some((c) => c.marks >= top) ? 2 : 0) + (pool.length + bad.length >= need ? 3 : 0) + (pool.length ? 4 : 0);
        if (!best || score > best.score) best = { score, trait, value, bad, pool, fits };
      }
      const want = Math.max(1, need - best.bad.length, Math.floor(best.bad.length * cfg.decoys + Math.random()));
      const decoys = new Set(best.pool.slice(0, want)), marked = new Set([...best.bad, ...decoys]);
      const elsewhere = () => { let p; do p = Math.floor(Math.random() * 5); while (p === scene); return p; };
      for (const c of live) {
        if (group.includes(c) || decoys.has(c)) c.place = scene;
        else c.place = !best.fits(c) && Math.random() < (c.fake ? 0.2 : 0.5) ? scene : elsewhere();
        c.history.push({ place: c.place, there: c.place === scene, mark: marked.has(c) });
        if (marked.has(c)) c.marks++;
      }
      return { scene, quiet, culprits: quiet ? 0 : culprits.length, trait: best.trait, value: best.value, marked: marked.size };
    },
    // Auswahl einer Verdächtigen nur mit Sichtbarem: Fragezeichen und Nächte am Tatort. lv 0 schwach, 1 mittel, 2 stark
    suspect(cows, lv) {
      const list = cows.filter((c) => !c.out && !c.cleared);
      const score = (c) => lv === 0 ? (c.history.at(-1).mark ? 0.26 : 0) + Math.random() : c.marks + (lv > 1 ? 0.45 * c.history.filter((h) => h.there).length + Math.random() * 0.01 : Math.random() * 1.2);
      return list.map((c) => [score(c), c]).sort((a, b) => b[0] - a[0])[0][1];
    },
  };

  const cowAt = (g, c, x, y, size, o = {}) => {
    const spots = TRAITS.spots[c.traits.spots][1], bell = TRAITS.bell[c.traits.bell][1], deco = TRAITS.deco[c.traits.deco][1];
    A.cow(g, x, y, size, { spots, seed: c.seed % 97, ...o });
    g.save(); g.translate(x, y); g.scale(size / 100 * (o.dir === -1 ? -1 : 1), size / 100);
    if (bell) { A.blob(g, 34, -27, 11, 11, bell, 4); A.blob(g, 34, -19, 3, 3, C.ink); }
    if (deco === 'blume') { for (let p = 0; p < 5; p++) A.blob(g, 28 + Math.cos(p * 1.257) * 8, -96 + Math.sin(p * 1.257) * 8, 6.5, 6.5, '#ff8fb5', 2); A.blob(g, 28, -96, 5, 5, C.sun); }
    if (deco === 'schleife') { for (const d of [-1, 1]) A.blob(g, 41 + d * 12, -98, 12, 8, C.berry, 3.5, d * 0.4); A.blob(g, 41, -98, 5, 6, '#d6b3ff', 3); }
    g.restore();
  };

  const place = (g, p, t, mess) => {
    g.save(); g.translate(p.x, p.y); g.scale(0.78, 0.78);
    if (p.id === 'stall') {
      A.box(g, -95, -92, 190, 92, 6, '#ff7d7d', 5);
      g.beginPath(); g.moveTo(-112, -88); g.lineTo(-62, -146); g.lineTo(62, -146); g.lineTo(112, -88); g.closePath(); g.fillStyle = '#a8485f'; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 5; g.stroke();
      A.box(g, -34, -64, 68, 64, 4, C.milk, 5); g.beginPath(); g.moveTo(-34, -64); g.lineTo(34, 0); g.moveTo(34, -64); g.lineTo(-34, 0); g.stroke();
      A.blob(g, 0, -116, 14, 14, C.milk, 4);
    } else if (p.id === 'brunnen') {
      for (const d of [-1, 1]) A.box(g, d * 48 - 6, -112, 12, 80, 4, C.wood, 4);
      g.beginPath(); g.moveTo(-76, -100); g.lineTo(0, -148); g.lineTo(76, -100); g.closePath(); g.fillStyle = C.berry; g.fill(); g.lineWidth = 5; g.strokeStyle = C.ink; g.stroke();
      g.lineWidth = 3; g.beginPath(); g.moveTo(0, -100); g.lineTo(0, -66); g.stroke(); A.box(g, -12, -68, 24, 20, 5, C.wood, 4);
      A.box(g, -62, -44, 124, 46, 12, '#c9c3dd', 5); A.blob(g, 0, -42, 60, 13, '#7fd4ff', 5);
      for (const x of [-38, -4, 30]) A.box(g, x, -20, 22, 12, 5, '#b0a8ca');
    } else if (p.id === 'heu') {
      for (const [x, y] of [[-58, -30], [30, -30], [-14, -76]]) {
        A.box(g, x - 46, y - 28, 92, 56, 16, '#ffd561', 5); g.strokeStyle = '#d9982f'; g.lineWidth = 3;
        for (let k = -1; k < 2; k++) { g.beginPath(); g.moveTo(x - 30, y + k * 13); g.lineTo(x + 28, y + k * 13 + 4); g.stroke(); }
        A.box(g, x - 5, y - 28, 10, 56, 0, C.rose, 0);
      }
    } else if (p.id === 'baum') {
      A.box(g, -17, -66, 34, 68, 8, C.wood2, 5);
      for (const [x, y, r] of [[-46, -84, 36], [46, -84, 36], [0, -112, 46]]) A.blob(g, x, y, r, r * 0.86, '#4fb866', 5);
      A.blob(g, 0, -88, 52, 32, '#4fb866'); for (const [x, y] of [[-46, -84], [6, -120], [44, -94], [-6, -78]]) A.blob(g, x, y, 9, 9, '#ff5a6e', 3);
    } else {
      A.blob(g, 0, -42, 135, 42, '#bfeec0', 5); A.blob(g, 0, -42, 120, 33, '#6cc9ff', 4);
      A.blob(g, -30 + Math.sin(t) * 8, -50, 34, 5, 'rgba(255,255,255,.6)'); A.blob(g, 66, -34, 20, 8, C.leaf, 3); A.blob(g, 66, -42, 8, 7, '#ff9ec2', 3);
    }
    for (let i = 0; i < Math.min(mess, 6); i++) { // Spuren der Sabotage: Matsch
      const r = M.seeded(p.id + i), x = -80 + r() * 160, y = -80 + r() * 72;
      A.blob(g, x, y, 13, 10, '#8a5a3c', 3); A.blob(g, x + 15, y + 7, 5, 5, '#8a5a3c', 2); A.blob(g, x - 12, y - 9, 4, 4, '#8a5a3c', 2);
    }
    g.restore();
  };

  M.games.push({
    id: 'kuehe', versteckt: true, cat: 'duell', order: 2, name: 'Falsche Kühe', tagline: 'In der Herde stecken Zuschauer im Kuhkostüm. Wer war’s heute Nacht?',
    rules: [
      'Nachts stimmt der Chat ab, wo Unfug passiert: !stall, !brunnen, !heu, !baum oder !teich.',
      'Wer nicht auffallen will, schreibt !schlaf. Schläft die Mehrheit in einer Kuh, bleibt sie dem Tatort fern.',
      'Morgens erzählt eine Zeugen-Kuh, was zu sehen war. Kühe, die dort waren und dazu passen, bekommen ein Fragezeichen.',
      'Je mehr Fragezeichen, desto verdächtiger. Sicher ist es nie!',
      'Aluna darf jeden Morgen eine Kuh beschuldigen. Findet sie nicht genug Täter-Kühe, gewinnt der Chat.',
    ],
    min: 1,
    befehle: ['!stall', '!brunnen', '!heu', '!baum', '!teich', '!schlaf'],
    options: [{ id: 'level', label: 'Schwierigkeit für Aluna', def: 'normal', choices: [['leicht', 'Leicht'], ['normal', 'Normal'], ['schwer', 'Schwer']] }],
    logik: L,
    icon(g) {
      g.fillStyle = '#3d3578'; g.fillRect(0, 0, 320, 208); A.blob(g, 262, 42, 24, 24, '#fff3b8'); A.blob(g, 252, 36, 21, 21, '#3d3578');
      for (const [x, y] of [[40, 30], [110, 52], [180, 24], [220, 80]]) A.blob(g, x, y, 2.5, 2.5, '#fff');
      A.blob(g, 160, 215, 250, 70, '#5a9c74');
      A.cow(g, 85, 188, 92, { seed: 4 }); A.cow(g, 235, 190, 104, { seed: 9, costume: true, dir: -1, mood: 'happy' });
      A.label(g, '?', 160, 92, 56, C.sun, C.ink);
    },

    start({ stage, players, opts, finish }) {
      const cfg = L.setup(players.length, opts.level), cows = L.herd(cfg), parts = M.particles();
      const names = new Map(players.map((p) => [p.id, p.name]));
      let alive = players.map((p) => p.id), votes = new Map(), crews = [], caught = [], caughtCows = 0;
      let phase = 'intro', left = 25, nightNo = 0, damage = 0, shown = 0, shots = 0, dim = 0, report = null, sel = null, reveal = null, done = false, dark = 0, clock = 0;
      const mess = PLACES.map(() => 0);

      // 4 Spalten; die beiden vorderen Reihen gehören den Verdächtigen dieser Nacht, damit niemand ihre Fragezeichen verdeckt
      const slot = (pi, taken, vorn) => {
        const p = PLACES[pi], n = taken.length, frei = (l) => l.filter((i) => !taken.includes(i));
        const reihen = vorn ? [[12, 13, 14, 15], [8, 9, 10, 11]] : [[0, 1, 2, 3, 4, 5, 6, 7].slice(0, Math.max(4, n + 3)), [0, 1, 2, 3, 4, 5, 6, 7], [16, 17, 18, 19, 20, 21, 22, 23]];
        const s = any(reihen.map(frei).find((l) => l.length) || frei(Array.from({ length: 24 }, (_, i) => i))), row = Math.floor(s / 4); taken.push(s);
        return { x: Math.min(1540, p.x + (s % 4 - 1.65 + (row % 2) * 0.4 + (row > 3 ? 0.25 : 0)) * 86 + rnd(-5, 5)), y: p.y + [84, 116, 152, 196, 100, 132][row] + rnd(-3, 3) };
      };
      // Eine Bewegung hängt nur vom Zufall ab, nie davon, ob die Kuh falsch ist
      const go = (c, to, delay) => { c.from = { x: c.x, y: c.y }; c.to = to; c.wait = delay; c.dur = rnd(2.2, 3.2); c.p = 0; };
      const spread = (delay) => { const t = PLACES.map(() => []); for (const c of M.shuffle(cows)) if (!c.out) go(c, slot(c.place, t[c.place], c.history.at(-1).mark), delay()); };
      { const t = PLACES.map(() => []); for (const c of cows) { c.place = Math.floor(Math.random() * 5); Object.assign(c, slot(c.place, t[c.place]), { dir: any([1, -1]) }); } }

      const startNight = () => {
        nightNo++; phase = 'nacht'; left = 25; votes = new Map(); sel = null; report = null;
        for (const c of cows) c.roam = rnd(0, 8);
      };
      const endNight = () => { crews = L.crews(cows, alive, votes); report = L.night(cfg, cows, crews, votes); phase = 'marsch'; left = 6.6; spread(() => rnd(0, 3)); };
      const startMorning = () => {
        phase = 'daemmerung'; left = 8; M.sfx.muh();
        const p = PLACES[report.scene];
        if (!report.quiet) {
          mess[report.scene] += 3; damage = Math.min(100, damage + report.culprits * cfg.damage);
          parts.burst(p.x, p.y - 60, { n: 60, colors: ['#8a5a3c', '#6d452c', '#b98a5d'] });
        }
      };
      const end = (win, title, text) => {
        if (done) return; done = true; phase = 'ende'; sel = null;
        finish({ win, title, text, lists: [{ title: 'Enttarnt', names: caught.map((i) => names.get(i)) }, { title: 'Unentdeckt geblieben', names: alive.map((i) => names.get(i)) }] });
      };
      const next = () => {
        const falseLeft = cfg.fakes - caughtCows;
        if (caughtCows >= cfg.target) end(true, 'Die Herde ist wieder sicher!', cfg.target === 1 ? 'Aluna hat die Täter-Kuh gefunden.' : `Aluna hat ${caughtCows} Täter-Kühe gefunden.`);
        else if (damage >= 99.9) end(false, 'Der Hof ist ruiniert!', 'Die Täter-Kühe haben alles auf den Kopf gestellt.');
        else if (nightNo >= cfg.nights) end(false, 'Perfekt getarnt!', falseLeft === 1 ? 'Eine Täter-Kuh blieb unentdeckt.' : `${falseLeft} Täter-Kühe blieben unentdeckt.`);
        else startNight();
      };
      const afterReveal = () => {
        sel = null;
        if (caughtCows >= cfg.target || damage >= 99.9 || shots <= 0) next();
        else { phase = 'morgen'; left = 90; }
      };
      const accuse = (c) => {
        shots--; phase = 'urteil'; left = 5.5; reveal = { c, crew: [] };
        if (c.fake) {
          const e = crews.find((x) => x.cow === c); reveal.crew = e ? e.crew : [];
          alive = alive.filter((id) => !reveal.crew.includes(id));
        }
      };
      const openCostume = () => {
        reveal.open = true;
        if (reveal.c.fake) { reveal.c.out = true; caughtCows++; caught.push(...reveal.crew); M.sfx.good(); parts.burst(800, 430, { n: 90, speed: 480 }); }
        else { reveal.c.cleared = true; damage = Math.min(100, damage + 5); M.sfx.bad(); }
      };

      const BTN = { yes: [946, 788, 226, 50], skip: [946, 846, 226, 40], go: [655, 690, 300, 74] };
      const inside = (b, x, y) => x >= b[0] && x <= b[0] + b[2] && y >= b[1] && y <= b[1] + b[3];
      const down = (x, y) => {
        if (done) return;
        if (phase === 'intro' && inside(BTN.go, x, y)) { startNight(); return; }
        if (phase === 'daemmerung' && left < 6.5) { left = 0; return; } // Karte wegklicken
        if (phase !== 'morgen') return;
        if (inside(BTN.skip, x, y)) { shots = 0; next(); return; }
        if (sel && !sel.cleared && inside(BTN.yes, x, y)) { accuse(sel); return; }
        let best = null, bd = 48;
        for (const c of cows) { const d = Math.hypot(c.x - x, c.y - 36 - y); if (!c.out && d < bd) { bd = d; best = c; } }
        if (best) { sel = best; M.sfx.plop(); }
      };

      const button = (g, b, text, fill) => { A.box(g, b[0], b[1] + 5, b[2], b[3], 18, C.ink); A.box(g, ...b, 18, fill, 4); A.label(g, text, b[0] + b[2] / 2, b[1] + b[3] / 2 + 1, Math.min(26, b[3] * 0.5), C.ink, null); };

      const step = (dt) => {
        clock += dt; left -= dt; shown += (damage - shown) * Math.min(1, dt * 3);
        dark += ((phase === 'nacht' || phase === 'marsch' ? 1 : 0) - dark) * Math.min(1, dt * 2.2);
        dim += ((phase === 'morgen' || (phase === 'daemmerung' && left < 6) ? 1 : 0) - dim) * Math.min(1, dt * 3);
        for (const c of cows) {
          if (phase === 'nacht' && !c.to && (c.roam -= dt) <= 0 && left > 4) { // alle Kühe bummeln nachts gleich herum
            const p = any(PLACES); go(c, { x: p.x + rnd(-145, 145), y: p.y + rnd(66, 185) }, 0); c.roam = rnd(3, 11);
          }
          if (!c.to) continue;
          if ((c.wait -= dt) > 0) continue;
          c.p = Math.min(1, c.p + dt / c.dur);
          const e = c.p * c.p * (3 - 2 * c.p), nx = M.lerp(c.from.x, c.to.x, e);
          if (Math.abs(nx - c.x) > 0.05) c.dir = nx > c.x ? 1 : -1;
          c.x = nx; c.y = M.lerp(c.from.y, c.to.y, e); c.walk = c.p * 24;
          if (c.p >= 1) { c.to = null; c.walk = null; }
        }
        if (phase === 'urteil' && !reveal.open && left < 3.9) openCostume();
        if (left > 0 || done) return;
        if (phase === 'intro') startNight();
        else if (phase === 'nacht') endNight();
        else if (phase === 'marsch') startMorning();
        else if (phase === 'daemmerung') { if (damage >= 99.9) next(); else { phase = 'morgen'; left = 90; shots = cfg.shots; } }
        else if (phase === 'morgen') next();
        else if (phase === 'urteil') afterReveal();
      };

      const hud = (g) => {
        const banner = { intro: 'Falsche Kühe', nacht: nightNo === cfg.nights ? 'Letzte Nacht' : `Nacht ${nightNo}`, marsch: 'Die Herde zieht los', daemmerung: 'Wer war’s?', morgen: `Morgen ${nightNo}`, urteil: 'Alle Augen auf', ende: 'Feierabend' }[phase];
        A.box(g, 546, 14, 306, 62, 24, phase === 'nacht' || phase === 'marsch' ? '#574a9e' : C.sun, 5);
        A.label(g, banner + (phase === 'nacht' || phase === 'morgen' ? '  ' + M.time(left) : ''), 699, 46, 28, phase === 'nacht' || phase === 'marsch' ? '#fff' : C.ink, null);
        A.box(g, 320, 14, 218, 62, 20, C.milk, 4); A.label(g, 'Schaden am Hof', 336, 33, 20, C.ink, null, 'left');
        A.box(g, 336, 47, 186, 20, 10, '#eadfe6', 3); if (shown > 1) A.box(g, 336, 47, Math.max(20, 186 * shown / 100), 20, 10, shown > 70 ? '#ff5470' : C.mango, 3);
        const rest = cfg.target - caughtCows;
        A.box(g, 856, 14, 196, 62, 20, C.milk, 4); A.label(g, rest > 0 ? `Noch ${rest} Täter-${rest === 1 ? 'Kuh' : 'Kühe'}` : 'Alle nötigen', 954, 35, 19, C.ink, null);
        A.label(g, rest > 0 ? 'zu finden' : 'gefunden', 954, 59, 19, C.ink, null);
      };
      const tag = (g, x, y, text, fill, size = 25) => { g.font = `600 ${size}px Fredoka, sans-serif`; const w = g.measureText(text).width + 34; A.box(g, x - w / 2, y - size * 0.76, w, size * 1.52, 13, fill, 4); A.label(g, text, x, y + 1, size, C.ink, null); };
      const signs = (g) => {
        const n = PLACES.map(() => 0); if (phase === 'nacht') for (const v of votes.values()) if (v >= 0) n[v]++;
        const top = Math.max(1, ...n);
        PLACES.forEach((p, i) => {
          if (phase === 'nacht') tag(g, p.x, p.y - 19, `!${p.id}${n[i] ? '  ' + n[i] : ''}`, n[i] === top ? C.sun : C.milk);
          else if (report && phase !== 'marsch' && i === report.scene) tag(g, p.x, p.y - 19, report.quiet ? 'Hier hat’s geschnarcht' : 'Tatort', '#ff9db0', 28);
        });
      };
      // Große Zeichen für das gesehene Merkmal
      const merkmal = (g, k, v, x, y, z) => {
        const col = TRAITS[k][v][1]; g.save(); g.translate(x, y); g.scale(z, z);
        if (k === 'bell') { A.blob(g, 0, 0, 24, 24, col, 5); A.blob(g, 0, 16, 6, 6, C.ink); A.box(g, -14, -34, 28, 12, 6, col, 4); }
        else if (k === 'spots') for (const [a, b, q] of [[-13, -8, 15], [14, -12, 11], [8, 14, 14]]) A.blob(g, a, b, q, q * 0.8, col, 3);
        else if (col === 'blume') { for (let p = 0; p < 5; p++) A.blob(g, Math.cos(p * 1.257) * 16, Math.sin(p * 1.257) * 16, 13, 13, '#ff8fb5', 4); A.blob(g, 0, 0, 10, 10, C.sun, 3); }
        else { for (const d of [-1, 1]) A.blob(g, d * 20, 0, 20, 14, C.berry, 5, d * 0.4); A.blob(g, 0, 0, 8, 10, '#d6b3ff', 4); }
        g.restore();
      };
      const frage = (g, x, y, z, fresh) => { A.blob(g, x, y, z, z, fresh ? C.sun : '#fff', z * 0.17); A.label(g, '?', x, y + z * 0.08, z * 1.5, C.ink, null); };
      const mini = (g, i, x, y, z) => { g.save(); g.translate(x, y); g.scale(z, z); place(g, { ...PLACES[i], x: 0, y: 0 }, clock, 0); g.restore(); };
      const satz = () => (report.quiet ? `Ruhige Nacht. Aber ${PLACES[report.scene].am} hat jemand Falsches geschnarcht!` : `Heute Nacht wurde ${PLACES[report.scene].am} Unfug gemacht!`);
      const story = (g) => { // die ganze Aussage als Bild: Ort + Merkmal = Fragezeichen
        const v = report.value, k = report.trait, in_ = M.clamp((8 - left) * 3, 0, 1);
        g.save(); g.translate(805, 460); g.scale(0.6 + 0.4 * M.ease(in_), 0.6 + 0.4 * M.ease(in_)); g.translate(-805, -460);
        A.box(g, 436, 250, 738, 420, 34, C.milk, 6);
        A.label(g, satz(), 805, 300, report.quiet ? 26 : 32, C.ink, null);
        for (const x of [560, 805, 1050]) A.box(g, x - 92, 338, 184, 170, 26, x === 1050 ? '#fff0a8' : '#fff', 4);
        mini(g, report.scene, 560, 478, 0.72); merkmal(g, k, v, 805, 424, 1.7); frage(g, 1050, 424, 46 + Math.sin(clock * 5) * 4, true);
        A.label(g, '+', 682, 424, 56, C.rose, null); A.label(g, '=', 928, 424, 56, C.rose, null);
        A.label(g, 'war dort', 560, 536, 25, C.ink, null); A.label(g, 'gesehen:', 805, 530, 21, C.ink, null); A.label(g, TRAITS[k][v][0], 805, 557, 23, C.ink, null); A.label(g, 'verdächtig', 1050, 536, 25, C.ink, null);
        A.label(g, 'Je mehr Fragezeichen, desto verdächtiger. Aber nie sicher!', 805, 626, 25, C.ink, null);
        g.restore();
      };
      const bottom = (g) => {
        if (phase === 'nacht') {
          A.box(g, 430, 790, 750, 96, 24, C.milk, 5);
          A.label(g, 'Chat: Wo soll heute Nacht Unfug passieren?', 805, 820, 29, C.ink, null);
          A.label(g, 'Die meisten Stimmen gewinnen. Mit !schlaf fällst du nicht auf.', 805, 860, 22, C.ink, null);
        } else if (phase === 'morgen') {
          A.box(g, 384, 84, 842, 50, 20, '#fff', 4); // Aussage bleibt den ganzen Morgen stehen
          A.label(g, `${report.quiet ? 'Geschnarcht' : 'Unfug'} ${PLACES[report.scene].am}, gesehen: ${TRAITS[report.trait][report.value][0]}`, 780, 110, 25, C.ink, null);
          merkmal(g, report.trait, report.value, 1188, 110, 0.62); frage(g, 416, 110, 16, true);
          A.box(g, 430, 780, 750, 112, 24, C.milk, 5);
          if (sel) {
            cowAt(g, sel, 478, 882, 76, { t: clock });
            if (sel.cleared) A.label(g, 'Diese Kuh ist echt, versprochen!', 536, 836, 27, C.ink, null, 'left');
            else {
              A.label(g, ['spots', 'bell', 'deco'].map((k) => TRAITS[k][sel.traits[k]][2]).join(', '), 536, 803, 21, C.ink, null, 'left');
              sel.history.forEach((h, i) => { // Nächte als Bilder: rosa = war am Tatort
                const x = 536 + i * 79; A.box(g, x, 820, 74, 64, 12, h.there ? '#ffc4d0' : '#eef7ea', 3); mini(g, h.place, x + 37, 874, 0.3); if (h.mark) frage(g, x + 60, 834, 13, true);
              });
              button(g, BTN.yes, 'Beschuldigen!', C.rose);
            }
          } else { A.label(g, 'Klick eine Kuh mit vielen Fragezeichen an', 456, 818, 24, C.ink, null, 'left'); A.label(g, `Aluna darf noch ${shots} ${shots === 1 ? 'Kuh' : 'Kühe'} beschuldigen`, 456, 858, 24, C.ink, null, 'left'); }
          button(g, BTN.skip, 'Heute niemanden', '#d9d0ff');
        }
      };
      const verdict = (g) => {
        const { c, open, crew } = reveal, x = 805, y = 620;
        g.fillStyle = 'rgba(74,44,77,.6)'; g.fillRect(0, 88, 1600, 812);
        A.blob(g, x, y + 4, 250, 40, '#fff0a8');
        if (!open) { cowAt(g, c, x + Math.sin(clock * 40) * 4, y, 330, { t: clock }); A.label(g, 'Echt oder falsch?', x, 210, 60); return; }
        cowAt(g, c, x, y, 330, { t: clock, costume: c.fake, mood: c.fake ? 'dizzy' : 'sad' });
        A.label(g, c.fake ? 'Erwischt! Falsche Kuh!' : 'Muuuh! Ich bin echt!', x, 190, 64, c.fake ? '#c92f66' : C.ink);
        if (c.fake) {
          const list = crew.slice(0, 9).map((id) => names.get(id)); if (crew.length > 9) list.push(`und ${crew.length - 9} weitere`);
          A.label(g, crew.length > 1 ? 'Im Kostüm steckten' : 'Im Kostüm steckte', x, 680, 28);
          for (let i = 0; i < list.length; i += 3) A.label(g, list.slice(i, i + 3).join('   '), x, 722 + i / 3 * 42, 29, C.ink, '#fff');
        } else A.label(g, 'Jetzt ist sie beleidigt und tritt den Zaun um. Der Schaden steigt!', x, 700, 28);
      };
      const intro = (g) => {
        A.box(g, 432, 150, 746, 640, 36, C.milk, 6);
        A.label(g, 'So läuft’s', 805, 205, 50, C.ink, null);
        A.label(g, `${cfg.herd} Kühe, ${cfg.fakes === 1 ? 'eine davon ist' : cfg.fakes + ' davon sind'} verkleidete Zuschauer.`, 805, 262, 28, C.ink, null);
        [['Nachts', 'wählt der Chat einen Ort für Unfug.'], ['Morgens', 'bekommen verdächtige Kühe ein Fragezeichen.'], ['Dann', 'beschuldigt Aluna eine Kuh.']].forEach(([a, b], i) => {
          const y = 334 + i * 82; A.box(g, 470, y - 34, 670, 68, 20, '#fff', 4); tag(g, 548, y, a, [C.sky, C.sun, C.pink][i], 25); A.label(g, b, 632, y + 1, 26, C.ink, null, 'left');
        });
        A.label(g, `Aluna gewinnt, wenn sie in ${cfg.nights} Nächten ${cfg.target === 1 ? 'eine Täter-Kuh' : cfg.target + ' Täter-Kühe'} findet.`, 805, 592, 25, C.ink, null);
        A.cow(g, 545, 765, 125, { t: clock, seed: 3 }); A.cow(g, 1065, 765, 125, { t: clock, seed: 8, dir: -1, costume: true, mood: 'happy' });
        button(g, BTN.go, 'Erste Nacht', C.sun);
      };

      const scene = M.scene(stage, (g, dt, t) => {
        step(dt);
        A.meadow(g, t, 160);
        PLACES.forEach((p, i) => place(g, p, t, mess[i]));
        const drawn = cows.filter((c) => !c.out).sort((a, b) => a.y - b.y);
        for (const c of drawn) {
          if (c === sel && phase === 'morgen') A.blob(g, c.x, c.y - 2, 46, 15, C.sun, 4);
          const heute = report && c.history.length && c.history.at(-1).mark;
          g.globalAlpha = 1 - dim * (heute || c === sel ? 0 : c.marks && !c.cleared ? 0.35 : 0.6);
          cowAt(g, c, c.x, c.y, 70, { t, dir: c.dir, walk: c.walk });
          g.globalAlpha = 1;
          if (c.cleared) { A.blob(g, c.x - c.dir * 26, c.y - 70, 13, 13, '#4fc46b', 3); A.label(g, '✓', c.x - c.dir * 26, c.y - 69, 18, '#fff', null); }
        }
        if (dark > 0.01) {
          g.globalAlpha = dark; g.fillStyle = 'rgba(38,26,102,.56)'; g.fillRect(0, 0, 1600, 900);
          const r = M.seeded('sterne'); for (let i = 0; i < 45; i++) A.blob(g, r() * 1600, 90 + r() * 110, 1.6 + Math.sin(t * 2 + i), 1.6 + Math.sin(t * 2 + i), '#fff');
          A.blob(g, 1225, 172, 66, 66, '#7a76a6'); A.blob(g, 1225, 172, 40, 40, '#fff3b8'); A.blob(g, 1212, 166, 7, 7, '#eedd94'); A.blob(g, 1236, 186, 9, 9, '#eedd94');
          g.globalAlpha = 1;
        }
        if (phase !== 'intro') signs(g);
        if (dim > 0.05) for (const c of drawn) if (c.marks && !c.cleared) { // Fragezeichen bleiben über die Nächte und liegen über allen Kühen
          const heute = c.history.at(-1).mark, z = 15 * Math.min(1, dim * 1.2) * (heute ? 1 + Math.max(0, Math.sin(t * 4 + c.i)) * 0.12 : 1);
          for (let i = 0; i < c.marks; i++) frage(g, c.x + c.dir * 8 + (i - (c.marks - 1) / 2) * 25, c.y - 92, z, heute && i === c.marks - 1);
        }
        if (phase === 'intro') intro(g); else if (phase === 'urteil') verdict(g); else if (phase === 'daemmerung' && report) story(g); else bottom(g);
        parts.draw(g, dt); hud(g);
      }, { down, rand(g, x0, x1, t) { A.meadow(g, t, 160, x0, x1); if (dark > 0.01) { g.globalAlpha = dark; g.fillStyle = 'rgba(38,26,102,.56)'; g.fillRect(x0, 0, x1 - x0, 900); g.globalAlpha = 1; } } });

      /* Testmodus: klickt wie ein Mensch und nutzt nur Fragezeichen und die Nächte auf der Karte der Kühe, nie c.fake. */
      const bot = { wait: 3, target: null };
      const autopilot = (dt, lv) => {
        if (lv < 0 || done) return;
        if (phase !== 'morgen' && phase !== 'intro') { bot.wait = [4, 3, 2.5][lv]; bot.target = null; return; }
        if ((bot.wait -= dt) > 0) return;
        const press = (b) => down(b[0] + b[2] / 2, b[1] + b[3] / 2);
        if (phase === 'intro') { press(BTN.go); return; }
        if (bot.target) { if (sel !== bot.target) down(bot.target.x, bot.target.y - 36); if (sel) press(BTN.yes); bot.target = null; return; }
        bot.target = L.suspect(cows, lv);
        down(bot.target.x, bot.target.y - 36); bot.wait = [2, 2.5, 3][lv];
      };

      return {
        autopilot,
        chat(m) {
          if (phase !== 'nacht' || !m.cmd || !alive.includes(m.user.id)) return;
          const i = m.cmd === 'schlaf' || m.cmd === 'schlafen' ? -1 : PLACES.findIndex((p) => p.id === m.cmd || p.alias.includes(m.cmd));
          if (i >= 0 || m.cmd.startsWith('schlaf')) votes.set(m.user.id, i);
        },
        demo: () => (phase !== 'nacht' ? null : Math.random() < 0.1 ? '!schlaf' : '!' + any(PLACES).id),
        debug: () => ({ phase, left, cows, damage, caughtCows, cfg, shots, nightNo, skip: () => { left = 0.01; } }),
        stop() { scene.stop(); },
      };
    },
  });
})();
