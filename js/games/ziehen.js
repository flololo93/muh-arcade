/* Tauziehen: Aluna hämmert auf die Tasten, der Chat schreibt !zieh. Die Kraft des Chats richtet sich danach, wie viele mitziehen. */
(() => {
  'use strict';
  const M = window.MUH, { art: A, C } = M;
  const TASTEN = ['A', 'S', 'D', 'F'], FARBEN = [C.rose, C.sun, C.mint, '#b78bff'], RUHE = 3;
  const LEVEL = { leicht: 0.8, normal: 1, schwer: 1.25 }, KRAFT = (window.MUH_T || {}).kraft || 12.3;

  const seil = (g, x1, x2, y, t) => { for (const [w, c] of [[17, C.ink], [10, '#f0c98b']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y); g.quadraticCurveTo((x1 + x2) / 2, y + Math.sin(t * 9) * 5, x2, y); g.stroke(); } };

  M.games.push({
    id: 'ziehen', cat: 'duell', order: 8, name: 'Tauziehen', befehle: ['!zieh'],
    tagline: 'Aluna gegen die ganze Herde. Wer landet im Matsch?',
    rules: ['Der Chat zieht mit !zieh, alle 3 Sekunden einmal pro Person.', 'Ist die Hauruck-Leiste voll, gibt es einen kräftigen Ruck.', 'Die Kraft passt sich an: Viele Mitspieler sind nicht automatisch stärker.', 'Für Aluna: Drück so schnell du kannst die Taste, die leuchtet (A, S, D, F oder klicken).'],
    options: [{ id: 'level', label: 'Schwierigkeit für Aluna', def: 'normal', choices: [['leicht', 'Leicht'], ['normal', 'Normal'], ['schwer', 'Schwer']] }, M.dauer(60, [30, 60, 90, 120])],
    icon(g) { A.meadow(g, 3, 70); A.blob(g, 160, 182, 46, 14, '#8d5834', 4); seil(g, 70, 250, 140, 0); A.cow(g, 66, 186, 100, { seed: 3, mood: 'happy', dir: 1, bell: C.sun }); A.cow(g, 240, 190, 74, { seed: 5, dir: -1 }); A.cow(g, 286, 190, 74, { seed: 8, dir: -1, spots: '#3d9df2' }); },
    start({ stage, players, opts, finish }) {
      const staerke = LEVEL[opts.level] || 1, fx = M.particles(), letzte = new Map(), zuege = new Map(), namen = new Map(players.map((p) => [p.id, p]));
      let lage = 0, tempo = 0, rest = +opts.dauer || 60, start = 3.9, ende = 0, fertig = false, taste = M.randInt(4), falsch = 0, treffer = 0, serie = 0, best = 0, ruckLeiste = new Set(), wackel = 0, sperre = 0, letzterRuck = -9;
      const zieher = [], pops = []; // lage: -100 Aluna gewinnt, +100 Chat gewinnt
      let jetzt = 0, riese = 0, riesin = null;
      const zugZeiten = [];
      const aktive = () => { let k = 0; for (const z of letzte.values()) if (jetzt - z < 20) k++; return k; };
      const drueck = (i) => {
        if (start > 0 || ende || sperre > 0) return;
        if (i === taste) {
          treffer++; serie++; best = Math.max(best, serie); tempo -= 5.4 + Math.min(serie, 20) * 0.05; M.sfx.tick();
          let neu; do neu = M.randInt(4); while (neu === taste); taste = neu;
          if (serie % 15 === 0) { pops.push({ s: `${serie} am Stück!`, l: 1.2, c: C.berry }); M.sfx.good(); }
        } else { falsch = 0.35; sperre = 0.35; serie = 0; M.sfx.bad(); }
      };
      const key = (e) => { const i = TASTEN.indexOf(e.key.toUpperCase()); if (i < 0 || e.repeat || e.ctrlKey || e.metaKey || M.paused || /INPUT|SELECT/.test(e.target.tagName)) return; e.preventDefault(); drueck(i); };
      addEventListener('keydown', key);
      const feld = (i) => [452 + i * 180, 640, 156, 130];
      const schluss = () => {
        if (fertig) return; fertig = true;
        const win = lage < 0, top = [...zuege].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([id, k]) => `${namen.get(id).name} (${k}×)`);
        finish({ win, title: win ? 'Der Chat landet im Matsch!' : 'Aluna landet im Matsch!', text: win ? `Aluna war stärker als ${zuege.size === 1 ? 'eine Kuh' : zuege.size + ' Kühe'} zusammen. Dafür hat sie ${treffer}-mal die richtige Taste gedrückt.` : `${zuege.size === 1 ? 'Eine Kuh hat' : zuege.size + ' Kühe haben zusammen'} stärker gezogen als Aluna.`, lists: [{ title: 'Am häufigsten gezogen', names: top }] });
      };
      const scene = M.scene(stage, (g, dt, t) => {
        jetzt = t;
        if (start > 0) start -= dt; else if (!ende) {
          rest -= dt; lage += tempo * dt; tempo *= Math.pow(0.12, dt);
          // Ohne Chat zieht die Herde von selbst ein wenig, damit es nie langweilig ist
          // Sonst zählt, wie fleißig jeder Aktive im Schnitt zieht. Gedämpft: Doppelt so schnell schreiben hilft, ist aber nicht doppelt so stark
          while (zugZeiten.length && t - zugZeiten[0] > 6) zugZeiten.shift();
          const k = aktive(), fleiss = k ? zugZeiten.length / 6 / k * 10 : 0.5;
          riese = Math.max(0, riese - dt); tempo += KRAFT * Math.pow(Math.min(fleiss, 3), 0.15) * staerke * dt * (riese ? 1.3 : 1);
          if (Math.abs(lage) >= 100 || rest <= 0) { ende = 2.4; lage = M.clamp(lage, -100, 100); M.sfx.splash(); fx.burst(800, 560, { n: 60, colors: ['#8d5834', '#7a4a2b', '#a06a42'], speed: 420 }); }
        } else if ((ende -= dt) <= 0) schluss();
        falsch = Math.max(0, falsch - dt); sperre = Math.max(0, sperre - dt); wackel = Math.max(0, wackel - dt);

        A.meadow(g, t, 200);
        g.save(); if (wackel) g.translate(Math.sin(t * 70) * 6 * wackel, 0);
        A.blob(g, 800, 540, 105, 24, '#7a4a2b', 5); A.blob(g, 780, 535, 50, 9, '#a06a42');
        const s = lage * 1.15, y = 445, aus = ende > 0, wA = aus && lage >= 0, wC = aus && lage < 0;
        seil(g, 560 + s, 1040 + s, y, t);
        g.save(); g.translate(800 + s, y); g.fillStyle = C.rose; g.strokeStyle = C.ink; g.lineWidth = 4; g.beginPath(); g.moveTo(-13, 4); g.lineTo(13, 4); g.lineTo(18, 48); g.lineTo(0, 36); g.lineTo(-18, 48); g.closePath(); g.fill(); g.stroke(); g.restore();
        const zug = start <= 0 && !aus;
        g.save(); g.translate(540 + s + (wA ? 160 : 0), 540); g.rotate(wA ? 0.5 : zug ? -0.1 - Math.sin(t * 14) * 0.03 : 0); A.cow(g, 0, 0, 190, { t, aluna: true, seed: 3, bell: C.sun, mood: wA ? 'dizzy' : wC ? 'happy' : 'normal' }); g.restore();
        A.label(g, 'Aluna', 540 + s, 566, 30);
        while (zieher.length > 7) zieher.shift();
        if (riese) { const sz = 300 * Math.min(1, riese * 2, (15 - riese) * 2); g.save(); g.translate(1130 + s - (wC ? 150 : 0), 545); g.rotate(wC ? -0.5 : 0.1 + Math.sin(t * 14) * 0.02); A.cow(g, 0, 0, sz, { t, seed: 9, dir: -1, spots: riesin.color }); g.restore(); A.label(g, M.nm(riesin), 1160 + s, 580, 26); }
        for (let i = 6; i >= 0; i--) {
          const q = zieher[zieher.length - 1 - i], x = 1000 + (i % 4) * 58 + (i > 3 ? 30 : 0) + s, yy = 540 - (i > 3 ? 42 : 0), neu = q ? M.clamp(1 - (t - q.t) * 2.5, 0, 1) : 0;
          g.save(); g.translate(x - (wC ? 150 : 0) + neu * 12, yy); g.rotate(wC ? -0.5 : zug ? 0.1 + neu * 0.12 : 0); A.cow(g, 0, 0, i > 3 ? 92 : 108, { t, seed: i + 5, dir: -1, spots: q ? q.p.color : C.spot, mood: wC ? 'dizzy' : wA ? 'happy' : 'normal' }); if (q) { const z = i > 3 ? 92 : 108; M.gesicht(g, q.p, -z * 0.42, -z * 0.68, z * 0.56); } g.restore();
        }
        zieher.slice(-3).forEach((q, i) => A.label(g, M.nm(q.p), 1040, 330 - (2 - i) * 32, 22 + (i === 2 ? 4 : 0), q.p.color));
        g.restore();
        fx.draw(g, dt);
        // Tasten
        for (let i = 0; i < 4; i++) {
          const [x, yy, w, h] = feld(i), an = i === taste && start <= 0 && !ende, d = an ? Math.sin(t * 16) * 4 : 0;
          A.box(g, x - d / 2, yy + (an ? -8 : 0) - d / 2, w + d, h + d, 26, an ? FARBEN[i] : falsch ? '#ffd0d8' : '#efe6ea', an ? 7 : 4); A.label(g, TASTEN[i], x + w / 2, yy + h / 2 + (an ? -6 : 2), an ? 84 : 52, an ? C.ink : '#8d7890', an ? '#fff' : null);
        }
        // Anzeigen
        A.box(g, 330, 20, 780, 44, 20, '#fff', 4); const m = 720 + lage * 3.9; A.box(g, 330, 20, Math.max(24, m - 330), 44, 20, C.sun, 4); A.label(g, 'Aluna', 385, 43, 22, C.ink, null); A.label(g, 'Chat', 1066, 43, 22, C.ink, null); A.cowHead(g, m, 42, 62, { mood: 'normal' });
        A.box(g, 1130, 14, 120, 58, 20, rest < 10 ? C.rose : C.milk, 4); A.label(g, M.time(rest), 1190, 44, 32, C.ink, null);
        const soll = Math.max(2, Math.ceil(aktive() * 0.6)), voll = Math.min(1, ruckLeiste.size / soll);
        A.box(g, 1284, 400, 290, 92, 24, C.milk, 4); A.label(g, 'Hauruck!', 1429, 430, 30, C.ink, null); A.box(g, 1306, 454, 246, 20, 9, '#fff', 3); if (voll > 0.08) A.box(g, 1306, 454, 246 * voll, 20, 9, C.berry, 3);
        A.box(g, 470, 806, 660, 64, 22, C.milk, 4); A.label(g, 'Chat:  !zieh', 800, 839, 38, '#c92f66', null);
        for (let i = pops.length - 1; i >= 0; i--) if ((pops[i].l -= dt) <= 0) pops.splice(i, 1);
        pops.slice(-2).forEach((p, i) => { g.globalAlpha = Math.min(1, p.l * 2); A.label(g, p.s, 800, 180 + i * 62, 56, p.c); g.globalAlpha = 1; });
        if (start > 0) A.label(g, start > 0.9 ? String(Math.floor(start)) : 'Zieh!', 800, 330, 150, C.rose);
      }, { down: (x, y) => { if (M.paused) return; for (let i = 0; i < 4; i++) { const [a, b, w, h] = feld(i); if (x > a && x < a + w && y > b - 10 && y < b + h) drueck(i); } } });
      let sammel = 0;
      const form = M.rnd(0.82, 1.18); // Tagesform des Autopiloten
      return {
        chat(m) {
          if (m.cmd !== 'zieh' || start > 0 || ende || m.user.isStreamer) return;
          const id = m.user.id, vor = letzte.get(id); if (vor != null && jetzt - vor < RUHE) return;
          namen.set(id, m.user); letzte.set(id, jetzt); zuege.set(id, (zuege.get(id) || 0) + 1); zieher.push({ p: m.user, t: jetzt });
          const k = aktive(); zugZeiten.push(jetzt); ruckLeiste.add(id);
          if (ruckLeiste.size >= Math.max(2, Math.ceil(k * 0.6)) && jetzt - letzterRuck > 8) { letzterRuck = jetzt; ruckLeiste = new Set(); tempo += 16 * staerke; wackel = 0.5; pops.push({ s: 'HAURUCK!', l: 1.3, c: C.rose }); M.sfx.muh(); }
        },
        autopilot(dt, lv) { if (lv < 0) return; sammel += dt * form * [1.9, 2.4, 2.9][lv]; while (sammel >= 1) { sammel -= 1; drueck(Math.random() < [0.12, 0.05, 0.02][lv] ? (taste + 1) % 4 : taste); } },
        demo: () => '!zieh',
        ereignisse: { bereit: () => start <= 0 && !ende && namen.size > 0, riese() { riesin = zieher.length ? M.pick(zieher).p : M.pick([...namen.values()]); riese = 15; return { wer: M.nm(riesin) }; }, zeitlupe() {}, supernova() {} },
        stop() { scene.stop(); removeEventListener('keydown', key); },
      };
    },
  });
})();
