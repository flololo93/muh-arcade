/* Falsche Kühe: Zuschauer stecken in Kuhkostümen und sabotieren nachts den Hof. Morgens klagt Aluna an.
   Warum Mitlesen nichts bringt: Die Zuschauer werden jede Nacht neu auf die falschen Kühe verteilt, und alle Kühe
   (echte wie falsche) laufen erst nach der Befehlszeit los, mit derselben Zufallsverteilung für Start, Dauer und Platz.
   Der Chat verrät also höchstens, wie viele Täterinnen an einem Ort waren, und genau das steht morgens auf dem Schild. */
(() => {
  'use strict';
  const M = window.MUH, A = M.art, C = M.C, rnd = M.rnd;
  const any = (l) => l[Math.floor(Math.random() * l.length)];
  const NIGHTS = 5;
  const PLACES = [
    { id: 'stall', am: 'Im Stall', x: 270, y: 330, alias: ['scheune'] },
    { id: 'brunnen', am: 'Am Brunnen', x: 800, y: 330, alias: [] },
    { id: 'heu', am: 'Im Heu', x: 1330, y: 330, alias: ['stroh', 'heuballen'] },
    { id: 'baum', am: 'Am Baum', x: 500, y: 600, alias: ['apfelbaum'] },
    { id: 'teich', am: 'Am Teich', x: 1100, y: 600, alias: ['see', 'wasser'] },
  ];
  const TRAITS = {
    spots: [['violette Flecken', '#5b3a5e'], ['braune Flecken', '#bf7238'], ['blaue Flecken', '#4f86d9']],
    bell: [['eine goldene Glocke', '#ffd84d'], ['eine rosa Glocke', '#ff6b98'], ['eine türkise Glocke', '#2fd6b5'], ['keine Glocke', null]],
    deco: [['eine Blume am Kopf', 'blume'], ['eine Schleife am Kopf', 'schleife'], ['nichts auf dem Kopf', null]],
  };

  /* ---------- Regeln ohne Grafik (auch von tests/kuehe.test.js benutzt) ---------- */
  const L = {
    setup(n, level = 'normal') {
      const fakes = Math.min(8, n);
      return {
        fakes, herd: fakes === 1 ? 10 : fakes <= 3 ? 14 : fakes <= 5 ? 18 : 24, nights: NIGHTS,
        shots: (fakes >= 6 ? 2 : 1) + (level === 'leicht' ? 1 : 0),
        target: Math.max(1, Math.ceil(fakes * (level === 'schwer' ? 0.75 : 0.6))),
        damage: 100 / (fakes * (level === 'schwer' ? 3.4 : 4.2)),
      };
    },
    herd(cfg) {
      const flags = M.shuffle(Array.from({ length: cfg.herd }, (_, i) => i < cfg.fakes));
      return flags.map((fake, i) => ({
        i, fake, out: false, cleared: false, seed: Math.floor(Math.random() * 1e6), history: [], place: 0,
        traits: { spots: Math.floor(Math.random() * 3), bell: Math.floor(Math.random() * 4), deco: Math.floor(Math.random() * 3) },
      }));
    },
    // Verteilt lebende Zuschauer zufällig auf lebende falsche Kühe: [{cow, crew:[id]}]
    crews(cows, ids) {
      const list = M.shuffle(cows.filter((c) => c.fake && !c.out)).map((cow) => ({ cow, crew: [] }));
      M.shuffle(ids).forEach((id, i) => list.length && list[i % list.length].crew.push(id));
      return list;
    },
    // votes: Map id -> Ortsnummer oder -1 (schlafen). Mehrheit entscheidet, Gleichstand zufällig.
    order(crew, votes) {
      const n = new Map();
      for (const id of crew) if (votes.has(id)) n.set(votes.get(id), (n.get(votes.get(id)) || 0) + 1);
      if (!n.size) return -1;
      const top = Math.max(...n.values());
      return any([...n].filter(([, v]) => v === top).map(([k]) => k));
    },
    // Legt für alle Kühe das Ziel fest. Echte Kühe laufen teils den Täterinnen nach, mindestens zwei pro Tatort.
    night(cows, crews, votes) {
      const count = PLACES.map(() => 0), culprits = [];
      for (const { cow, crew } of crews) {
        const o = L.order(crew, votes);
        cow.place = o < 0 ? Math.floor(Math.random() * 5) : o;
        if (o >= 0) { count[o]++; culprits.push(cow); }
      }
      const sum = culprits.length;
      const real = M.shuffle(cows.filter((c) => !c.fake && !c.out));
      const must = M.shuffle(count.flatMap((c, i) => (c ? [i, i] : [])));
      for (const cow of real) {
        if (must.length) { cow.place = must.pop(); continue; }
        let r = Math.random(), p = 0;
        while (p < 4 && (r -= 0.1 + (sum ? 0.5 * count[p] / sum : 0.1)) > 0) p++;
        cow.place = p;
      }
      const alive = cows.filter((c) => !c.out), total = PLACES.map((_, i) => alive.filter((c) => c.place === i).length);
      for (const c of alive) c.history.push({ place: c.place, bad: count[c.place], of: total[c.place] });
      // Eule: ein Merkmal einer falschen Kuh, bevorzugt einer Täterin
      const seen = any(culprits.length ? culprits : cows.filter((c) => c.fake && !c.out));
      const trait = any(Object.keys(TRAITS));
      return { count, total, clue: { trait, value: seen.traits[trait], place: culprits.length ? seen.place : -1 } };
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
    g.save(); g.translate(p.x, p.y);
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
    id: 'kuehe', cat: 'duell', order: 2, name: 'Falsche Kühe', tagline: 'In der Herde stecken Zuschauer im Kuhkostüm. Wer ist echt, wer ist verkleidet?',
    rules: [
      'Nachts schickt der Chat seine falschen Kühe zur Sabotage: !stall, !brunnen, !heu, !baum oder !teich. Mit !schlaf bleibt sie brav.',
      'Niemand weiß, in welcher Kuh er steckt. Jede Nacht werden die Kostüme neu verteilt.',
      'Morgens zeigen Schilder, wie viele Täterinnen an jedem Ort waren, und die Eule verrät ein Merkmal.',
      'Aluna klickt eine Kuh an und klagt sie an. Wird der Hof ruiniert oder bleiben zu viele unentdeckt, gewinnt der Chat.',
    ],
    min: 1,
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
      let phase = 'intro', left = 20, nightNo = 0, damage = 0, shown = 0, shots = 0, report = null, sel = null, reveal = null, done = false, dark = 0, clock = 0;
      const mess = PLACES.map(() => 0);

      const slot = (pi, taken) => {
        const n = taken.length, p = PLACES[pi];
        const free = Array.from({ length: 24 }, (_, i) => i).filter((i) => !taken.includes(i) && i < Math.max(12, n + 6));
        const s = any(free); taken.push(s);
        return { x: M.clamp(p.x + (s % 6 - 2.75 + (Math.floor(s / 6) % 2) * 0.5) * 78 + rnd(-6, 6), 62, 1538), y: p.y + 82 + Math.floor(s / 6) * 41 + rnd(-4, 4) };
      };
      // Eine Bewegung hängt nur vom Zufall ab, nie davon, ob die Kuh falsch ist
      const go = (c, to, delay) => { c.from = { x: c.x, y: c.y }; c.to = to; c.wait = delay; c.dur = rnd(2.2, 3.2); c.p = 0; };
      const spread = (delay) => { const t = PLACES.map(() => []); for (const c of M.shuffle(cows)) if (!c.out) go(c, slot(c.place, t[c.place]), delay()); };
      { const t = PLACES.map(() => []); for (const c of cows) { c.place = Math.floor(Math.random() * 5); Object.assign(c, slot(c.place, t[c.place]), { dir: any([1, -1]) }); } }

      const startNight = () => {
        nightNo++; phase = 'nacht'; left = 25; votes = new Map(); sel = null; report = null;
        crews = L.crews(cows, alive);
        for (const c of cows) c.roam = rnd(0, 8);
      };
      const endNight = () => { report = L.night(cows, crews, votes); phase = 'marsch'; left = 6.6; spread(() => rnd(0, 3)); };
      const startMorning = () => {
        phase = 'daemmerung'; left = 4; M.sfx.muh();
        report.count.forEach((n, i) => {
          if (!n) return;
          mess[i] += n; damage = Math.min(100, damage + n * cfg.damage);
          parts.burst(PLACES[i].x, PLACES[i].y - 60, { n: 14 * n, colors: ['#8a5a3c', '#6d452c', '#b98a5d'] });
        });
      };
      const end = (win, title, text) => {
        if (done) return; done = true; phase = 'ende'; sel = null;
        finish({ win, title, text, lists: [{ title: 'Enttarnt', names: caught.map((i) => names.get(i)) }, { title: 'Unentdeckt geblieben', names: alive.map((i) => names.get(i)) }] });
      };
      const next = () => {
        const falseLeft = cfg.fakes - caughtCows;
        if (caughtCows >= cfg.target) end(true, 'Die Herde ist wieder sicher!', `${caughtCows} von ${cfg.fakes} falschen Kühen enttarnt.`);
        else if (damage >= 99.9) end(false, 'Der Hof ist ruiniert!', 'Die falschen Kühe haben alles auf den Kopf gestellt.');
        else if (nightNo >= cfg.nights) end(false, 'Perfekt getarnt!', falseLeft === 1 ? 'Eine falsche Kuh blieb unentdeckt.' : `${falseLeft} falsche Kühe blieben unentdeckt.`);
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

      const BTN = { yes: [1030, 822, 250, 62], skip: [1300, 822, 270, 62], go: [650, 690, 300, 74] };
      const inside = (b, x, y) => x >= b[0] && x <= b[0] + b[2] && y >= b[1] && y <= b[1] + b[3];
      const down = (x, y) => {
        if (done) return;
        if (phase === 'intro' && inside(BTN.go, x, y)) { startNight(); return; }
        if (phase !== 'morgen') return;
        if (inside(BTN.skip, x, y)) { shots = 0; next(); return; }
        if (sel && !sel.cleared && inside(BTN.yes, x, y)) { accuse(sel); return; }
        let best = null, bd = 48;
        for (const c of cows) { const d = Math.hypot(c.x - x, c.y - 36 - y); if (!c.out && d < bd) { bd = d; best = c; } }
        if (best) { sel = best; M.sfx.plop(); }
      };

      const button = (g, b, text, fill) => { A.box(g, b[0], b[1] + 5, b[2], b[3], 18, C.ink); A.box(g, ...b, 18, fill, 4); A.label(g, text, b[0] + b[2] / 2, b[1] + b[3] / 2 + 1, 26, C.ink, null); };

      const step = (dt) => {
        clock += dt; left -= dt; shown += (damage - shown) * Math.min(1, dt * 3);
        dark += ((phase === 'nacht' || phase === 'marsch' ? 1 : 0) - dark) * Math.min(1, dt * 2.2);
        for (const c of cows) {
          if (phase === 'nacht' && !c.to && (c.roam -= dt) <= 0 && left > 4) { // alle Kühe bummeln nachts gleich herum
            const p = any(PLACES); go(c, { x: p.x + rnd(-190, 190), y: p.y + rnd(80, 185) }, 0); c.roam = rnd(3, 11);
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
        const banner = { intro: 'Falsche Kühe', nacht: `Nacht ${nightNo} von ${cfg.nights}`, marsch: 'Die Herde sucht ihren Platz', daemmerung: 'Kikeriki!', morgen: `Morgen ${nightNo}: Wer war’s?`, urteil: 'Die Anklage', ende: 'Feierabend' }[phase];
        A.box(g, 545, 14, 510, 66, 24, phase === 'nacht' || phase === 'marsch' ? '#574a9e' : C.sun, 5);
        A.label(g, banner + (phase === 'nacht' || phase === 'morgen' ? '  ' + M.time(left) : ''), 800, 49, 32, phase === 'nacht' || phase === 'marsch' ? '#fff' : C.ink, null);
        A.box(g, 20, 14, 400, 66, 20, C.milk, 4); A.label(g, 'Schaden am Hof', 38, 34, 20, C.ink, null, 'left');
        A.box(g, 38, 48, 364, 20, 10, '#eadfe6', 3); if (shown > 1) A.box(g, 38, 48, Math.max(20, 364 * shown / 100), 20, 10, shown > 70 ? '#ff5470' : C.mango, 3);
        A.box(g, 1180, 14, 400, 66, 20, C.milk, 4); A.label(g, `Enttarnt: ${caughtCows} von ${cfg.target} nötigen`, 1380, 35, 23, C.ink, null);
        A.label(g, `${cfg.fakes - caughtCows} falsche ${cfg.fakes - caughtCows === 1 ? 'Kuh' : 'Kühe'} noch in der Herde`, 1380, 62, 18, C.ink, null);
      };
      const signs = (g) => PLACES.forEach((p, i) => {
        const morning = report && phase !== 'marsch' && phase !== 'nacht', n = morning ? report.count[i] : 0;
        const text = morning ? (n ? `${n} ${n === 1 ? 'Täterin' : 'Täterinnen'}` : 'Alles ruhig') : '!' + p.id;
        g.font = '600 25px Fredoka, sans-serif'; const w = g.measureText(text).width + 34;
        A.box(g, p.x - w / 2, p.y - 38, w, 38, 13, morning ? (n ? '#ff9db0' : '#c9f2bd') : C.milk, 4); A.label(g, text, p.x, p.y - 18, 25, C.ink, null);
      });
      const bottom = (g) => {
        if (phase === 'nacht') {
          A.box(g, 180, 818, 1240, 70, 24, C.milk, 5);
          A.label(g, `Chat: !stall  !brunnen  !heu  !baum  !teich  oder  !schlaf      ${votes.size} von ${alive.length} haben gewählt`, 800, 854, 28, C.ink, null);
        } else if (phase === 'daemmerung' || phase === 'morgen') {
          const c = report.clue, txt = TRAITS[c.trait][c.value][0];
          const say = c.place >= 0 ? `Eule: „${PLACES[c.place].am} sah ich eine Täterin. Sie hat ${txt}.“` : `Eule: „Eine falsche Kuh hat geschnarcht. Sie hat ${txt}.“`;
          A.box(g, 400, 92, 800, 46, 18, '#fff', 4); A.label(g, say, 800, 116, 23, C.ink, null);
          A.blob(g, 392, 112, 24, 27, C.wood, 4); for (const d of [-1, 1]) { A.blob(g, 392 + d * 9, 106, 9, 9, '#fff', 3); A.blob(g, 392 + d * 9, 106, 4, 4, C.ink); } A.blob(g, 392, 117, 4, 5, C.mango, 2);
          if (phase === 'daemmerung') return;
          A.box(g, 20, 804, 1560, 92, 24, C.milk, 5);
          if (sel) {
            cowAt(g, sel, 88, 884, 74, { t: clock });
            A.label(g, sel.cleared ? 'Geprüft: Diese Kuh ist echt' : ['spots', 'bell', 'deco'].map((k) => TRAITS[k][sel.traits[k]][0]).join(', '), 160, 827, 21, C.ink, null, 'left');
            sel.history.forEach((h, i) => {
              const x = 160 + i * 172; A.box(g, x, 843, 164, 44, 12, h.bad ? '#ffd0d9' : '#dff5d8', 3);
              A.label(g, `Nacht ${i + 1}: ${PLACES[h.place].id[0].toUpperCase() + PLACES[h.place].id.slice(1)}`, x + 82, 856, 16, C.ink, null); A.label(g, h.bad ? `${h.bad} von ${h.of} falsch` : 'ruhig', x + 82, 875, 17, C.ink, null);
            });
            if (!sel.cleared) button(g, BTN.yes, 'Anklagen!', C.rose);
          } else A.label(g, `Klick eine Kuh an, um ihre Nächte zu sehen. ${shots === 1 ? 'Eine Anklage' : shots + ' Anklagen'} heute.`, 60, 851, 29, C.ink, null, 'left');
          button(g, BTN.skip, 'Weiter zur Nacht', '#d9d0ff');
        }
      };
      const verdict = (g) => {
        const { c, open, crew } = reveal, x = 800, y = 620;
        g.fillStyle = 'rgba(74,44,77,.6)'; g.fillRect(0, 88, 1600, 812);
        A.blob(g, x, y + 4, 250, 40, '#fff0a8');
        if (!open) { cowAt(g, c, x + Math.sin(clock * 40) * 4, y, 330, { t: clock }); A.label(g, 'Echt oder falsch?', x, 210, 60); return; }
        cowAt(g, c, x, y, 330, { t: clock, costume: c.fake, mood: c.fake ? 'dizzy' : 'sad' });
        A.label(g, c.fake ? 'Erwischt! Falsche Kuh!' : 'Muuuh! Ich bin echt!', x, 190, 64, c.fake ? '#c92f66' : C.ink);
        if (c.fake) {
          const list = crew.slice(0, 9).map((id) => names.get(id)); if (crew.length > 9) list.push(`und ${crew.length - 9} weitere`);
          A.label(g, crew.length > 1 ? 'Im Kostüm steckten' : 'Im Kostüm steckte', x, 680, 28);
          for (let i = 0; i < list.length; i += 5) A.label(g, list.slice(i, i + 5).join('   '), x, 725 + i / 5 * 46, 34, C.ink, '#fff');
        } else A.label(g, 'Die Kuh ist beleidigt und tritt den Zaun um: 5 Schaden', x, 700, 32);
      };
      const intro = (g) => {
        A.box(g, 300, 150, 1000, 640, 36, C.milk, 6);
        A.label(g, 'So läuft’s', 800, 205, 50, C.ink, null);
        [`${cfg.herd} Kühe, ${cfg.fakes === 1 ? 'eine davon ist' : cfg.fakes + ' davon sind'} verkleidet.`, 'Nachts wählt der Chat, wo sabotiert wird.', 'Morgens steht auf den Schildern, wie viele Täterinnen dort waren.',
          'Wer war jede Nacht am falschen Ort? Klick die Kuh an!', `Enttarne ${cfg.target === 1 ? 'sie' : cfg.target + ' falsche Kühe'} in ${cfg.nights} Nächten.`].forEach((s, i) => A.label(g, s, 800, 280 + i * 48, 30, C.ink, null));
        A.cow(g, 430, 760, 170, { t: clock, seed: 3 }); A.cow(g, 1170, 760, 170, { t: clock, seed: 8, dir: -1, costume: true, mood: 'happy' });
        button(g, BTN.go, 'Erste Nacht', C.sun);
      };

      const scene = M.scene(stage, (g, dt, t) => {
        step(dt);
        A.meadow(g, t, 190);
        PLACES.forEach((p, i) => place(g, p, t, mess[i]));
        const drawn = cows.filter((c) => !c.out).sort((a, b) => a.y - b.y);
        for (const c of drawn) {
          if (c === sel && phase === 'morgen') A.blob(g, c.x, c.y - 2, 46, 15, C.sun, 4);
          cowAt(g, c, c.x, c.y, 74, { t, dir: c.dir, walk: c.walk });
          if (c.cleared) { A.blob(g, c.x - c.dir * 26, c.y - 70, 13, 13, '#4fc46b', 3); A.label(g, '✓', c.x - c.dir * 26, c.y - 69, 18, '#fff', null); }
        }
        if (dark > 0.01) {
          g.globalAlpha = dark; g.fillStyle = 'rgba(38,26,102,.56)'; g.fillRect(0, 0, 1600, 900);
          const r = M.seeded('sterne'); for (let i = 0; i < 45; i++) A.blob(g, r() * 1600, 90 + r() * 110, 1.6 + Math.sin(t * 2 + i), 1.6 + Math.sin(t * 2 + i), '#fff');
          A.blob(g, 1420, 118, 86, 86, '#7a76a6'); A.blob(g, 1420, 124, 52, 52, '#fff3b8'); A.blob(g, 1402, 118, 8, 8, '#eedd94'); A.blob(g, 1434, 142, 11, 11, '#eedd94');
          g.globalAlpha = 1;
        }
        if (phase !== 'intro') signs(g);
        if (phase === 'intro') intro(g); else if (phase === 'urteil') verdict(g); else bottom(g);
        parts.draw(g, dt); hud(g);
      }, { down });

      return {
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
