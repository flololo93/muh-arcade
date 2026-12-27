/* Muhnkey Kong: Aluna klettert im Kuhkostüm die Baustelle hoch und rettet Kälbchen. Der Chat steht oben und wirft ihr alles entgegen. */
(() => {
  'use strict';
  const M = window.MUH, { art: A, C } = M, T = window.MUH_T || {};
  const L = 440, R = 1170, N = 6, GRAV = 1700, SPRUNG = 545, LAUF = 215, KLETTERN = 150, FEST = 46;
  const LEVEL = { leicht: { herzen: 5, takt: 1.15, voll: [0, 2, 4] }, normal: { herzen: T.herzen || 4, takt: T.takt || 1, voll: T.voll || [0, 1, 2, 3] }, schwer: { herzen: 3, takt: 0.9, voll: [0, 1, 2, 3, 4] } };
  const SPALTE = (R - L) / 7, spalteX = (k) => L + (k - 0.5) * SPALTE;
  // Etage 0 ist der Boden, 5 ganz oben. Ungerade fallen nach rechts ab, gerade nach links, am tiefen Ende ist eine Lücke.
  const von = (i) => (i && i % 2 === 0 ? L + 62 : L), bis = (i) => (i % 2 ? R - 62 : R), neig = (i) => (i ? (i % 2 ? 0.035 : -0.035) : 0);
  const boden = (i, x) => 768 - i * 108 + (x - 805) * neig(i), drauf = (i, x) => x >= von(i) && x <= bis(i);
  // [Etage unten, x]: am hohen Ende jeder Etage eine Leiter, dazu Abkürzungen in der Mitte
  const LEITERN = [[0, 1060], [1, 550], [2, 1060], [3, 550], [4, 1060], [0, 640], [1, 850], [2, 720], [3, 930]];
  const KALB = 690, BULLE = { id: '', name: 'Der Bulle', color: '#8a5233' }; // wirft selbst, wenn aus dem Chat nichts kommt

  // Aluna: Kuh im Klempner-Look mit roter Mütze und Schnurrbart
  const klempner = (g, x, y, s, o = {}) => {
    g.save(); g.translate(x, y); g.scale((o.dir || 1) * s / 100, s / 100); if (o.dreh) g.rotate(o.dreh); g.lineCap = g.lineJoin = 'round';
    const w = o.walk == null ? 0 : Math.sin(o.walk) * 13;
    for (const d of [-1, 1]) { A.box(g, d * 13 - 9 + d * w, -24, 18, 20, 5, '#3d6df2', 4); A.box(g, d * 13 - 11 + d * w, -9, 25, 11, 5, '#7a4a2b', 4); }
    g.strokeStyle = C.ink; g.lineWidth = 5; g.beginPath(); g.moveTo(-22, -34); g.quadraticCurveTo(-44, -36, -40, -56); g.stroke(); A.blob(g, -40, -58, 6, 7, C.spot, 3);
    for (const d of [-1, 1]) for (const [b, c] of [[17, C.ink], [10, C.milk]]) { g.strokeStyle = c; g.lineWidth = b; g.beginPath(); g.moveTo(d * 20, -46); g.lineTo(d * 34, o.hoch ? -72 + d * Math.sin(o.hoch) * 9 : -34 - d * w * 0.6); g.stroke(); }
    A.blob(g, 0, -38, 27, 25, C.milk, 4.5); A.blob(g, -13, -48, 8, 7, C.spot); A.box(g, -18, -42, 36, 28, 9, '#3d6df2', 4); for (const d of [-1, 1]) A.blob(g, d * 11, -36, 3.5, 3.5, C.sun, 2);
    if (o.rueck) { A.blob(g, 0, -78, 24, 24, C.milk, 4.5); A.blob(g, 8, -80, 9, 9, C.spot); } else A.cowHead(g, 2, -76, 58, { mood: o.mood, aluna: true });
    if (!o.rueck && !M.kopf) { g.fillStyle = C.ink; g.beginPath(); g.moveTo(4, -70); g.quadraticCurveTo(-8, -76, -18, -64); g.quadraticCurveTo(-8, -59, 4, -65); g.quadraticCurveTo(16, -59, 26, -64); g.quadraticCurveTo(16, -76, 4, -70); g.fill(); }
    g.beginPath(); g.arc(1, -92, 22, Math.PI, 0); g.closePath(); g.fillStyle = '#e8364f'; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 4.5; g.stroke(); if (!o.rueck) { A.box(g, 2, -96, 32, 8, 4, '#e8364f', 4); A.blob(g, 3, -103, 7, 6.5, '#fff', 2.5); }
    g.restore();
  };
  const kong = (g, x, y, s, t, wirft) => { // der Chat: ein riesiger, grimmiger Bulle
    g.save(); g.translate(x, y); g.scale(s / 100, s / 100); const F = '#8a5233';
    for (const d of [-1, 1]) A.box(g, d * 24 - 13, -22, 26, 22, 7, F, 4.5);
    A.blob(g, 0, -48, 46, 36, F, 5); A.blob(g, 0, -42, 28, 24, '#d9a066');
    for (const d of [-1, 1]) for (const [b, c] of [[27, C.ink], [18, F]]) { g.strokeStyle = c; g.lineWidth = b; g.beginPath(); g.moveTo(d * 38, -58); const h = wirft > 0 && d > 0 ? -98 : -28 + Math.sin(t * 6 + d) * 5; g.lineTo(d * 56, h); g.stroke(); }
    for (const d of [-1, 1]) A.blob(g, d * 30, -118, 8, 18, '#ffe9b0', 4.5, d * 0.7);
    A.blob(g, 0, -92, 35, 32, F, 5); A.blob(g, 0, -78, 27, 17, '#f0c294', 4.5); for (const d of [-1, 1]) { A.blob(g, d * 9, -81, 3.5, 5, C.ink); A.blob(g, d * 13, -98, 5, 6, C.ink); g.strokeStyle = C.ink; g.lineWidth = 5.5; g.beginPath(); g.moveTo(d * 24, -112); g.lineTo(d * 6, -104); g.stroke(); }
    g.lineWidth = 4; g.strokeStyle = C.sun; g.beginPath(); g.arc(0, -72, 7, 0.1, Math.PI - 0.1); g.stroke(); g.restore();
  };
  const fass = (g, x, y, r, rot, farbe) => { A.blob(g, x, y, r, r, C.wood, 4); A.blob(g, x, y, r * 0.62, r * 0.62, farbe || '#e9b27c', 3); g.strokeStyle = C.ink; g.lineWidth = 3; g.beginPath(); for (const d of [0, Math.PI / 2]) { g.moveTo(x + Math.cos(rot + d) * r * 0.6, y + Math.sin(rot + d) * r * 0.6); g.lineTo(x - Math.cos(rot + d) * r * 0.6, y - Math.sin(rot + d) * r * 0.6); } g.stroke(); };
  const kanne = (g, x, y, farbe) => { A.box(g, x - 14, y - 14, 28, 32, 6, '#dfe6f2', 4); A.box(g, x - 9, y - 25, 18, 12, 4, '#dfe6f2', 4); A.box(g, x - 14, y - 3, 28, 9, 2, farbe || C.rose, 3); };
  const huhn = (g, x, y, dir, t) => { g.save(); g.translate(x, y); g.scale(dir, 1); g.strokeStyle = C.mango; g.lineWidth = 4; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 4, -8); g.lineTo(d * 4 + Math.sin(t * 22) * d * 6, 0); g.stroke(); } A.blob(g, 0, -19, 18, 14, '#fff', 4); A.blob(g, 13, -32, 9, 9, '#fff', 4); A.blob(g, 12, -43, 5, 5, C.rose, 3); A.blob(g, 23, -31, 5, 3, C.mango, 2.5); A.blob(g, 16, -34, 2, 2.5, C.ink); A.blob(g, -5, -20, 9, 6, '#f1e4dc', 3, Math.sin(t * 22) * 0.4); g.restore(); };
  const gestell = (g, y0 = 0) => {
    for (const [i, x] of LEITERN) { const u = boden(i, x), o = boden(i + 1, x); for (const [b, c] of [[9, C.ink], [4, '#8fd9ff']]) { g.strokeStyle = c; g.lineWidth = b; g.beginPath(); for (const d of [-15, 15]) { g.moveTo(x + d, u); g.lineTo(x + d, o - 4); } for (let y = u - 12; y > o; y -= 17) { g.moveTo(x - 15, y); g.lineTo(x + 15, y); } g.stroke(); } }
    for (let i = 0; i < N; i++) { const a = von(i), b = bis(i), h = 18; g.beginPath(); g.moveTo(a, boden(i, a)); g.lineTo(b, boden(i, b)); g.lineTo(b, boden(i, b) + h); g.lineTo(a, boden(i, a) + h); g.closePath(); g.fillStyle = i ? '#ff8fae' : C.wood; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 4; g.stroke(); if (i) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); for (let x = a + 8, k = 0; x < b - 24; x += 26, k++) { g.moveTo(x, boden(i, x) + (k % 2 ? 4 : 14)); g.lineTo(x + 26, boden(i, x) + (k % 2 ? 14 : 4)); } g.stroke(); } }
  };

  M.games.push({
    id: 'kong', cat: 'duell', order: 6.5, name: 'Muhnkey Kong', befehle: ['!fass', '!huhn', '!kanne 1', '!kanne 4', '!kanne 7'],
    tagline: 'Aluna klettert hoch zum Kälbchen. Werft ihr alles entgegen!',
    rules: ['Aluna muss über die Leitern nach oben, um die Kälbchen zu retten.', 'Mit !fass rollt ein Fass die Balken hinunter. Mit !huhn rennt ein Huhn über eine Etage.', 'Mit !kanne 1 bis !kanne 7 fällt eine Milchkanne senkrecht in diese Spalte.',
      'Alle kommen reihum dran. Mehr Leute werfen nicht mehr Fässer.', 'Für Aluna: Pfeiltasten oder WASD zum Laufen und Klettern, Leertaste zum Springen. Der Shaker macht dich kurz unverwundbar.', 'Verliert Aluna alle Herzen oder läuft die Zeit ab, gewinnt der Chat.'],
    options: [{ id: 'level', label: 'Schwierigkeit für Aluna', def: 'normal', choices: [['leicht', 'Leicht: 5 Herzen, wenig Fässer'], ['normal', 'Normal: 4 Herzen'], ['schwer', 'Schwer: 3 Herzen, viele Fässer']] }, M.dauer(120, [60, 120, 180, 240])],
    icon(g) {
      g.fillStyle = '#8fb6ff'; g.fillRect(0, 0, 320, 208); A.cloud(g, 250, 32, 0.6);
      for (const [y, s] of [[92, 0.05], [186, -0.05]]) { g.save(); g.translate(160, y); g.rotate(s); A.box(g, -170, 0, 340, 17, 2, '#ff8fae', 4); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); for (let x = -160, k = 0; x < 160; x += 24, k++) { g.moveTo(x, k % 2 ? 4 : 13); g.lineTo(x + 24, k % 2 ? 13 : 4); } g.stroke(); g.restore(); }
      kong(g, 78, 88, 62, 0, 1); fass(g, 172, 74, 17, 0.5); fass(g, 226, 170, 18, 1); klempner(g, 118, 186, 86, { mood: 'happy', walk: 1 });
    },
    start({ stage, players, opts, finish }) {
      const lv = LEVEL[opts.level] || LEVEL.normal, DAUER = +opts.dauer || 120, ZIEL = Math.max(1, Math.round(DAUER / (T.je || 30))), aktive = M.aktive(), mal = () => M.clamp(Math.round((T.nach || 24) / aktive.zahl(jetzt)), 1, 5), fx = M.particles();
      const namen = new Map(players.map((p) => [p.id, p])), will = new Map(), dran = new Map(), treffer = new Map(), wuerfe = new Map(), dinge = [], pops = [], tasten = new Set();
      const a = { x: 500, y: boden(0, 500), vx: 0, vy: 0, etage: 0, luft: false, leiter: null, dir: 1, ph: 0 };
      let bot = null, rest = DAUER, start = 3.5, herzen = lv.herzen, kaelber = 0, heil = 0, stark = 0, shaker = null, naechster = 0, fassPause = 0, wurfT = 0, wurf = null, jubel = 0, ende = 0, sieg = false, fertig = false, jetzt = 0, still = 0;
      const neuerShaker = () => { const i = 1 + M.randInt(3); shaker = { i, x: M.rnd(L + 180, R - 180) }; }; neuerShaker();
      const plus = (map, p) => map.set(p.id, (map.get(p.id) || 0) + 1), liste = (map) => [...map].sort((x, y) => y[1] - x[1]).slice(0, 12).map(([id, k]) => `${namen.get(id).name} (${k})`);
      const KEYS = { ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ArrowUp: 'o', w: 'o', ArrowDown: 'u', s: 'u', ' ': 'j' };
      const springe = () => { if (a.luft || a.leiter || start > 0 || ende || jubel) return; a.luft = true; a.vy = -SPRUNG; M.sfx.plop(); };
      const runter = (e) => { const k = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (!k || /INPUT|SELECT/.test(e.target.tagName) || M.paused || e.ctrlKey || e.metaKey) return; e.preventDefault(); if (k === 'j') { if (!e.repeat) springe(); } else tasten.add(k); };
      const hoch = (e) => tasten.delete(KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]), weg = () => tasten.clear();
      addEventListener('keydown', runter); addEventListener('keyup', hoch); addEventListener('blur', weg);

      const neuesFass = (p, i, x, warte = 0) => dinge.push({ art: 'fass', p, x, y: boden(i, x), etage: i, dir: i % 2 ? 1 : -1, vy: 0, rot: 0, r: 17, leiter: null, warte });
      // Jeder Aufstieg beginnt mit Fässern auf den Etagen, sonst wäre der halbe Weg frei
      const fuellen = () => { dinge.length = 0; lv.voll.forEach((i) => neuesFass(BULLE, i, i === 0 ? M.rnd(960, 1100) : M.rnd(L + 120, R - 120))); }; fuellen();
      const wirf = ([id, w]) => {
        const p = namen.get(id); if (--w.n <= 0) will.delete(id); // in kleinen Runden fliegt jeder Wurf mehrfach
        dran.set(id, jetzt + Math.random()); plus(wuerfe, p);
        if (w.art === 'fass') { wurfT = 0.5; wurf = p; fassPause = T.fass || 2; neuesFass(p, 5, 545, 0.4); }
        else if (w.art === 'huhn') { const i = 1 + M.randInt(4), dir = Math.random() < 0.5 ? 1 : -1; dinge.push({ art: 'huhn', p, x: dir > 0 ? von(i) + 10 : bis(i) - 10, etage: i, dir, r: 15, warte: 0.9, y: 0 }); }
        else dinge.push({ art: 'kanne', p, x: spalteX(w.k), y: 150, r: 16, warte: 1.1 });
      };
      const getroffen = (d) => {
        if (stark > 0) { d.tot = true; fx.burst(d.x, d.y - 15, { n: 20 }); M.sfx.plop(); return; }
        if (heil > 0 || jubel || ende) return;
        if (T.log) (M.kongLog = M.kongLog || []).push([d.art, a.leiter ? 'Leiter' : a.luft ? 'Sprung' : 'Boden', d.leiter ? 'fL' : d.fall ? 'fF' : ''].join(' '));
        herzen--; heil = T.heil || 1.1; if (d.p !== BULLE) plus(treffer, d.p); d.tot = true; a.leiter = null; a.luft = true; a.vy = -260; fx.burst(a.x, a.y - 30, { n: 30 }); M.sfx.bad(); pops.push({ s: `${M.nm(d.p)} trifft!`, x: a.x, y: a.y - 90, l: 1.8 });
        if (herzen <= 0) { ende = 2.4; M.sfx.muh(); }
      };
      // Was auf der Etage darüber rollt, trifft weder beim Springen noch weit unten auf der Leiter
      const drueber = (d) => d.art !== 'kanne' && !d.leiter && !d.fall && (a.leiter ? d.etage > a.leiter[0] && a.y - d.y > 34 : d.y < boden(a.etage, a.x) - 70);
      const bewege = (dt) => {
        const k = bot ? bot.tasten : tasten, h = (k.has('r') ? 1 : 0) - (k.has('l') ? 1 : 0), v = (k.has('u') ? 1 : 0) - (k.has('o') ? 1 : 0);
        if (a.leiter) {
          const [i, x] = a.leiter, u = boden(i, x), o = boden(i + 1, x); a.x += (x - a.x) * Math.min(1, dt * 14); a.y += v * KLETTERN * dt; if (v) a.ph += dt * 12;
          if (a.y <= o) { a.y = o; a.etage = i + 1; a.leiter = null; } else if (a.y >= u) { a.y = u; a.etage = i; a.leiter = null; }
          return;
        }
        if (h) { a.dir = h; a.ph += dt * 13; } a.vx = h * LAUF; a.x = M.clamp(a.x + a.vx * dt, L + 14, R - 14);
        if (a.luft) {
          const vor = a.y; a.vy += GRAV * dt; a.y += a.vy * dt;
          if (a.vy > 0) for (let i = N - 1; i >= 0; i--) { const y = boden(i, a.x); if (drauf(i, a.x) && vor <= y + 3 && a.y >= y) { a.y = y; a.vy = 0; a.luft = false; a.etage = i; break; } }
          if (a.y > boden(0, a.x)) { a.y = boden(0, a.x); a.luft = false; a.vy = 0; a.etage = 0; }
        } else {
          if (!drauf(a.etage, a.x)) { a.luft = true; a.vy = 0; return; } a.y = boden(a.etage, a.x);
          if (v) { const l = LEITERN.find(([i, x]) => Math.abs(x - a.x) < 24 && (v < 0 ? i === a.etage : i + 1 === a.etage)); if (l) { a.leiter = l; a.y += v * 3; } }
        }
      };
      const rolle = (d, dt) => {
        if (d.warte > 0) { d.warte -= dt; if (d.art === 'huhn') d.y = boden(d.etage, d.x); return; }
        if (d.art === 'kanne') { d.y += 330 * dt; d.tot = d.tot || d.y > 768; if (d.y > 755) fx.burst(d.x, 760, { n: 8, speed: 150, colors: ['#fff'] }); return; }
        if (d.art === 'huhn') { d.x += d.dir * 150 * dt; d.y = boden(d.etage, d.x); if (!drauf(d.etage, d.x)) d.tot = true; return; }
        d.rot += d.dir * dt * 9;
        if (d.leiter) { d.y += 170 * dt; const y = boden(d.leiter[0], d.leiter[1]); if (d.y >= y) { d.y = y; d.etage = d.leiter[0]; d.leiter = null; d.dir = d.etage % 2 ? 1 : -1; } return; }
        if (d.fall) { d.vy += GRAV * 0.7 * dt; d.y += d.vy * dt; const y = boden(d.etage, d.x); if (d.y >= y) { d.y = y; d.vy = 0; d.fall = false; d.dir = d.etage % 2 ? 1 : -1; } return; }
        const alt = d.x; d.x += d.dir * 170 * dt; d.y = boden(d.etage, d.x);
        // Manchmal nimmt ein Fass die Leiter, aber nie auf Aluna drauf, die gerade darunter klettert
        for (const l of LEITERN) if (l[0] === d.etage - 1 && (alt - l[1]) * (d.x - l[1]) <= 0 && a.leiter !== l && Math.random() < 0.22) { d.leiter = l; d.x = l[1]; return; }
        if (!drauf(d.etage, d.x)) { if (d.etage === 0) d.tot = true; else { d.etage--; d.fall = true; d.vy = 0; d.x += d.dir * 12; } }
        if (d.etage === 0 && d.x < L + 12) d.tot = true;
      };

      const scene = M.scene(stage, (g, dt, t) => {
        if (start > 0) start -= dt; const lebt = start <= 0 && !ende;
        if (lebt) {
          jetzt += dt; if (!jubel) rest -= dt; heil = Math.max(0, heil - dt); stark = Math.max(0, stark - dt); wurfT = Math.max(0, wurfT - dt);
          fassPause -= dt; // zwischen zwei Fässern bleibt Platz für einen Sprung
          if ((naechster -= dt) <= 0) { const w = [...will].filter(([, q]) => q.art !== 'fass' || fassPause <= 0).sort((x, y) => (dran.get(x[0]) || 0) - (dran.get(y[0]) || 0))[0]; if (w) { wirf(w); still = 0; naechster = lv.takt * M.rnd(0.8, 1.2); } }
          if ((still += dt) > lv.takt * 3 && fassPause <= 0) { still = 0; wurfT = 0.5; wurf = null; fassPause = T.fass || 2; neuesFass(BULLE, 5, 545, 0.4); }
          if (jubel) { if ((jubel -= dt) <= 0) { jubel = 0; Object.assign(a, { x: 500, etage: 0, luft: false, leiter: null, vy: 0 }); a.y = boden(0, 500); heil = 0.75; fuellen(); neuerShaker(); } }
          else bewege(dt);
          for (let i = dinge.length - 1; i >= 0; i--) {
            const d = dinge[i]; rolle(d, dt); const my = d.art === 'kanne' ? d.y : d.y - d.r;
            if (!d.tot && !(d.warte > 0) && !drueber(d) && Math.abs(d.x - a.x) < d.r + 11 && my + d.r > a.y - FEST && my - d.r < a.y - 4) getroffen(d);
            if (d.tot) dinge.splice(i, 1);
          }
          if (shaker && !a.leiter && Math.abs(a.x - shaker.x) < 30 && Math.abs(a.y - boden(shaker.i, shaker.x)) < 50) { shaker = null; stark = T.stark || 2.6; M.sfx.good(); pops.push({ s: 'Shaker-Power!', x: a.x, y: a.y - 90, l: 1.4 }); }
          if (!jubel && !ende && a.etage === 5 && !a.leiter && a.x < KALB + 40) { kaelber++; M.sfx.win(); fx.burst(KALB, 200, { n: 80 }); jubel = 2; dinge.length = 0; if (kaelber >= ZIEL) { sieg = true; ende = 2.4; } }
          if (rest <= 0 && !ende) { ende = 1.8; M.sfx.bad(); }
        }
        if (ende && (ende -= dt) <= 0 && !fertig) { fertig = true; finish({ win: sieg, title: sieg ? 'Alle Kälbchen gerettet!' : herzen <= 0 ? 'Volltreffer, Aluna geht zu Boden!' : 'Die Zeit ist um!', text: `Aluna hat ${kaelber} von ${ZIEL} Kälbchen gerettet.`, lists: [{ title: 'Volltreffer', names: liste(treffer) }, { title: 'Fleißigste Werfer', names: liste(wuerfe) }] }); }
        // Bild
        A.meadow(g, t, 600); g.fillStyle = 'rgba(60,70,140,.16)'; g.fillRect(L - 14, 122, R - L + 28, 664);
        gestell(g);
        for (const d of dinge) if (d.art === 'kanne' && d.warte > 0) { g.fillStyle = 'rgba(255,107,152,.22)'; g.fillRect(d.x - 18, 130, 36, 638); }
        for (let k = 1; k <= 7; k++) A.label(g, String(k), spalteX(k), 806, 22, '#c92f66');
        if (shaker) A.shaker(g, shaker.x, boden(shaker.i, shaker.x) - 24 + Math.sin(t * 4) * 3, 44, 1);
        kong(g, 494, boden(5, 494) + 2, 78, t, wurfT); if (wurfT > 0 && wurf) A.label(g, M.nm(wurf), 530, 112 + 20, 20);
        A.cow(g, KALB, boden(5, KALB), 44, { t, seed: 4, mood: jubel ? 'happy' : 'sad', bell: C.sun }); if (!jubel) A.label(g, 'Hilfe!', KALB, boden(5, KALB) - 58, 18, C.rose);
        for (const d of dinge) {
          if (d.art === 'fass') fass(g, d.x, d.y - d.r, d.r, d.rot, d.p.color); else if (d.art === 'huhn') { if (!(d.warte > 0) || Math.floor(t * 8) % 2) huhn(g, d.x, d.y, d.dir, t); } else kanne(g, d.x, d.y, d.p.color);
        }
        if (heil <= 0 || Math.floor(t * 12) % 2 || ende) { if (stark > 0) A.blob(g, a.x, a.y - 30, 42 + Math.sin(t * 14) * 3, 42, `hsla(${t * 300 % 360},90%,70%,.55)`); klempner(g, a.x, a.y, 60, { dir: a.dir, walk: !a.leiter && !a.luft && a.vx && lebt ? a.ph : null, hoch: a.leiter ? a.ph + 0.01 : a.luft ? 0.01 : 0, rueck: !!a.leiter, mood: herzen <= 0 ? 'dizzy' : jubel ? 'happy' : 'normal', dreh: herzen <= 0 && ende ? -1.4 : 0 }); }
        const na = []; for (const d of dinge) { if (d.p === BULLE) continue; const y = (d.art === 'kanne' ? Math.max(150, d.y) : d.y) - 48; if (na.some(([x, z]) => Math.abs(x - d.x) < 105 && Math.abs(z - y) < 18)) continue; na.push([d.x, y]); A.label(g, M.nm(d.p), M.clamp(d.x, L + 50, R - 50), y, 16); }
        fx.draw(g, dt); for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; if ((p.l -= dt) <= 0) { pops.splice(i, 1); continue; } A.label(g, p.s, M.clamp(p.x, 600, 1010), Math.max(160, p.y - (1.8 - p.l) * 18), 32, C.rose); }
        // Anzeigen
        A.box(g, 330, 14, 190, 62, 20, C.milk, 4); for (let i = 0; i < lv.herzen; i++) { const x = 425 + (i - (lv.herzen - 1) / 2) * 34, y = 42; g.beginPath(); g.moveTo(x, y + 15); g.bezierCurveTo(x - 27, y - 5, x - 11, y - 21, x, y - 7); g.bezierCurveTo(x + 11, y - 21, x + 27, y - 5, x, y + 15); g.fillStyle = i < herzen ? C.rose : '#e4d9e2'; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 3.5; g.stroke(); }
        A.box(g, 535, 14, 240, 62, 20, C.milk, 4); A.label(g, `Gerettet: ${kaelber} von ${ZIEL}`, 655, 46, 25, C.ink, null); A.box(g, 1120, 14, 130, 62, 20, rest < 15 ? C.rose : C.milk, 4); A.label(g, M.time(rest), 1185, 46, 32, C.ink, null);
        A.box(g, 1270, 340, 316, 186, 24, C.milk, 4); A.label(g, 'Chat wirft', 1428, 372, 30, '#c92f66', null); A.label(g, will.size === 1 ? '1 Wurf wartet' : `${will.size} Würfe warten`, 1428, 408, 22, C.ink, null); A.label(g, 'Aluna: Pfeiltasten', 1428, 460, 21, C.ink, null); A.label(g, 'und Leertaste', 1428, 490, 21, C.ink, null);
        A.box(g, 430, 826, 750, 58, 22, C.milk, 5); A.label(g, 'Chat:  !fass    !huhn    !kanne 1  bis  !kanne 7', 805, 857, 30, '#c92f66', null);
        if (start > 0) A.label(g, start > 0.6 ? String(Math.ceil(start - 0.5)) : 'Los!', 805, 450, 150, C.rose);
      });
      return {
        chat(m) {
          if (!namen.has(m.user.id) || ende) return; let k = +m.args[0], art = m.cmd; const z = /^kanne([1-7])$/.exec(art); if (z) { art = 'kanne'; k = +z[1]; }
          if (art === 'fass' || art === 'huhn' || art === 'kanne') aktive.da(m.user.id, jetzt);
          if (art === 'fass' || art === 'huhn') will.set(m.user.id, { art, n: mal() }); else if (art === 'kanne') will.set(m.user.id, { art, n: mal(), k: k >= 1 && k <= 7 ? Math.floor(k) : 1 + M.randInt(7) });
        },
        // Läuft zur nächsten Leiter und springt über alles, was auf derselben Etage auf sie zukommt. Reagiert je nach Stufe mal zu spät.
        autopilot(dt, st) {
          if (st < 0) { if (bot) bot = null; return; } bot = bot || { tasten: new Set(), sieht: new Map() }; const k = bot.tasten; k.clear(); if (start > 0 || ende || jubel) return;
          const nah = dinge.filter((d) => !(d.warte > 0 && d.art !== 'kanne'));
          if (a.leiter) { const oben = nah.some((d) => d.art === 'fass' && d.etage === a.leiter[0] + 1 && Math.abs(d.x - a.x) < 75 && a.y - boden(a.leiter[0] + 1, a.x) < 65 && (a.x - d.x) * d.dir > -20); if (!oben || Math.random() > [0.7, 0.93, 1][st]) k.add('o'); return; }
          const zielX = a.etage === 5 ? KALB : LEITERN.filter(([i]) => i === a.etage).map(([, x]) => x).sort((x, y) => Math.abs(x - a.x) - Math.abs(y - a.x))[0], h = Math.sign(zielX - a.x);
          for (const d of nah) { if (d.art === 'kanne' || a.luft || Math.abs(d.y - a.y) > 32) continue; const ab = d.x - a.x, naeher = ab * d.dir < 0, tempo = 170 + (h === Math.sign(ab) ? LAUF : 0); if (naeher && Math.abs(ab) < tempo * 0.27) { if (!bot.sieht.has(d)) bot.sieht.set(d, Math.random() < [0.55, 0.8, 0.96][st]); if (bot.sieht.get(d)) springe(); } }
          const kippt = nah.find((d) => d.art === 'kanne' && d.y < a.y && Math.abs(d.x - a.x) < 95 && (d.warte < 0.5) && a.y - d.y < 330); if (kippt && !a.luft) { if (!bot.sieht.has(kippt)) bot.sieht.set(kippt, Math.random() < [0.4, 0.75, 0.95][st]); if (bot.sieht.get(kippt)) { const s = Math.abs(kippt.x - a.x) < 40 ? Math.sign(a.x - kippt.x) || -1 : Math.sign(kippt.x - a.x) === h ? 0 : h; if (s) k.add(s > 0 ? 'r' : 'l'); return; } }
          if (a.etage < 5 && Math.abs(zielX - a.x) < 10 && !a.luft) { k.add('o'); return; } k.add(h > 0 ? 'r' : 'l');
        },
        demo: () => { const r = Math.random(); return r < 0.55 ? '!fass' : r < 0.72 ? '!huhn' : '!kanne ' + (1 + M.randInt(7)); },
        ereignisse: {
          bereit: () => start <= 0 && !ende && !jubel, zeitlupe() {}, supernova() {}, dunkel: () => [a.x, a.y - 30, 200],
          muhnami() { const farben = dinge.map((d) => d.p.color); dinge.length = 0; return { farben }; },
          // Alles purzelt herunter, Aluna fällt eine Etage tiefer
          beben() { for (const d of dinge) fx.burst(d.x, d.y - 15, { n: 10 }); dinge.length = 0; if (a.leiter || a.etage > 0) { a.leiter = null; a.luft = true; a.vy = 60; a.y += 8; } },
        },
        stop() { scene.stop(); removeEventListener('keydown', runter); removeEventListener('keyup', hoch); removeEventListener('blur', weg); },
      };
    },
  });
  M.kong = { klempner, kong, fass, kanne };
})();
