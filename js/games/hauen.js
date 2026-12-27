/* Hau die Kuh: Zuschauer gucken aus Löchern und klauen Möhren. Aluna haut mit dem Quietschehammer drauf. */
(() => {
  'use strict';
  const M = window.MUH, { art: A, C } = M, T = window.MUH_T || {};
  const LAHM = { leicht: 1.3, normal: 1, schwer: 0.8 }, QUOTE = { leicht: 60, normal: T.quote || 75, schwer: 88 }, OBEN = [1.3, T.oben || 0.7], TAKT = [0.9, T.takt || 0.42]; // am Anfang gemütlich, am Ende hektisch
  const LOCH = Array.from({ length: 9 }, (_, i) => ({ x: 545 + (i % 3) * 260, y: 345 + Math.floor(i / 3) * 190 }));
  const moehre = (g, x, y, s, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); for (const d of [-0.35, 0, 0.35]) A.blob(g, Math.sin(d) * s * 0.6, -s * 0.75, s * 0.13, s * 0.36, C.leaf, 3, d); g.beginPath(); g.moveTo(-s * 0.34, -s * 0.42); g.quadraticCurveTo(0, -s * 0.66, s * 0.34, -s * 0.42); g.lineTo(0, s * 0.75); g.closePath(); g.fillStyle = C.mango; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 4; g.stroke(); g.restore(); };
  const hammer = (g, x, y, k) => { g.save(); g.translate(x + 62, y + 34); g.rotate(-0.15 - k * 1.1); A.box(g, -8, -92, 17, 112, 8, C.wood, 4); A.box(g, -62, -140, 124, 62, 20, C.rose, 5); A.box(g, -62, -140, 24, 62, 10, C.sun, 5); A.box(g, 38, -140, 24, 62, 10, C.sun, 5); g.restore(); };
  const bild = new Image(); bild.src = 'img/bonk.webp'; // zwei Bilder nebeneinander: davor und danach
  const loch = (g, l) => A.blob(g, l.x, l.y, 92, 30, '#5b3a26', 5), rand = (g, l) => { g.beginPath(); g.ellipse(l.x, l.y, 95, 33, 0, 0, Math.PI); g.lineTo(l.x - 95, l.y + 34); g.lineTo(l.x + 95, l.y + 34); g.fillStyle = C.grass; };

  M.games.push({
    id: 'hauen', cat: 'duell', order: 11, name: 'Hau die Kuh', befehle: ['!1', '!2', '!3', '!4', '!5', '!6', '!7', '!8', '!9'],
    tagline: 'Guckt aus dem Loch, klaut Möhren und passt auf den Hammer auf!',
    rules: ['Such dir mit !1 bis !9 ein Loch aus. Dort guckt deine Kuh kurz heraus.', 'Trifft Aluna dich nicht, hast du eine Möhre geklaut.', 'Für Aluna: Klick auf die Kühe, bevor sie verschwinden. Aber hau nie das Kuhbaby mit dem Helm, das zählt für den Chat!', 'Aluna muss einen großen Teil der Kühe erwischen, sonst gewinnt der Chat.'],
    options: [{ id: 'level', label: 'Schwierigkeit für Aluna', def: 'normal', choices: [['leicht', 'Leicht: langsame Kühe, 60 % treffen'], ['normal', 'Normal: 75 % treffen'], ['schwer', 'Schwer: flinke Kühe, 88 % treffen']] }, M.dauer(90, [60, 90, 120, 180])],
    icon(g) { A.meadow(g, 3, 70); A.blob(g, 110, 176, 74, 24, '#5b3a26', 5); A.cowHead(g, 110, 136, 104, { mood: 'dizzy' }); A.blob(g, 262, 180, 46, 15, '#5b3a26', 4); moehre(g, 262, 152, 34, 0.2); g.save(); g.scale(0.8, 0.8); hammer(g, 165, 150, 0.1); g.restore(); },
    start({ stage, players, opts, finish }) {
      const DAUER = +opts.dauer || 90, lahm = LAHM[opts.level] || 1;
      const quote = QUOTE[opts.level] || 75, namen = new Map(players.map((p) => [p.id, p])), will = new Map(), dran = new Map(), fx = M.particles(), diebe = new Map(), beulen = new Map(), pops = [];
      const kuh = Array(9).fill(null); let rest = DAUER, start = 3.5, naechste = 0, a = 0, c = 0, schlag = 0, hx = 805, hy = 500, ruhe = 0, babyIn = 9, ende = 0, fertig = false, jetzt = 0, seite = 0, gezeigt = false, mini = 0;
      const plus = (map, p) => map.set(p.id, (map.get(p.id) || 0) + 1), top = (map) => [...map].sort((x, y) => y[1] - x[1]).slice(0, 12).map(([id, k]) => `${namen.get(id).name} (${k})`);
      const hau = (x, y) => {
        hx = x; hy = y; if (M.paused || start > 0 || ende || ruhe > 0) return; schlag = 0.22;
        const i = LOCH.findIndex((l, j) => kuh[j] && !kuh[j].aus && kuh[j].t > 0.08 && Math.abs(l.x - x) < (mini ? 58 : 92) && y > l.y - (mini ? 100 : 135) && y < l.y + 34);
        if (i < 0) { ruhe = 0.32; M.sfx.tick(); return; }
        const k = kuh[i]; k.aus = 0.55; ruhe = 0.12; fx.burst(LOCH[i].x, LOCH[i].y - 90, { n: 18, speed: 240 });
        if (k.p) { a++; plus(beulen, k.p); M.sfx.plop(); if (!gezeigt && M.ei(30)) { gezeigt = true; seite = 5.4; } pops.push({ s: 'Bonk!', x: LOCH[i].x, y: LOCH[i].y - 140, l: 0.8, c: C.rose }); } else { c++; M.sfx.bad(); pops.push({ s: 'Nicht das Baby!', x: LOCH[i].x, y: LOCH[i].y - 140, l: 1.6, c: C.berry }); }
      };
      const scene = M.scene(stage, (g, dt, t) => {
        if (start > 0) start -= dt; else if (!ende) { rest -= dt; jetzt += dt; if (rest <= 0) ende = 1.6; }
        if (ende && (ende -= dt) <= 0 && !fertig) { fertig = true; const pro = a + c ? Math.floor(a / (a + c) * 100) : 0, win = a + c > 0 && pro >= quote; finish({ win, title: win ? 'Die Möhren sind sicher!' : 'Alle Möhren geklaut!', text: `Aluna hat ${pro} % erwischt, nötig waren ${quote} %.`, lists: [{ title: 'Möhrendiebe', names: top(diebe) }, { title: 'Meiste Beulen', names: top(beulen) }] }); }
        mini = Math.max(0, mini - dt); ruhe = Math.max(0, ruhe - dt); schlag = Math.max(0, schlag - dt);
        // Höchstens alle paar Zehntel eine neue Kuh, egal wie viele mitspielen. Wer länger nicht dran war, kommt zuerst.
        if (start <= 0 && !ende && (naechste -= dt) <= 0) {
          const f = 1 - rest / DAUER; naechste = M.lerp(...TAKT, f) * lahm; babyIn -= 1; const frei = kuh.map((k, i) => (k ? -1 : i)).filter((i) => i >= 0);
          if (babyIn <= 0 && frei.length) { babyIn = 7 + M.randInt(5); kuh[M.pick(frei)] = { p: null, t: 0, aus: 0 }; }
          else { const w = [...will].filter(([, z]) => !kuh[z]).sort((x, y) => (dran.get(x[0]) || 0) - (dran.get(y[0]) || 0))[0]; if (w) { will.delete(w[0]); dran.set(w[0], jetzt + Math.random()); kuh[w[1]] = { p: namen.get(w[0]), t: 0, aus: 0 }; } }
        }
        A.meadow(g, t, 210);
        for (let i = 0; i < 9; i++) {
          const l = LOCH[i], k = kuh[i]; loch(g, l);
          if (k) {
            if (k.aus) k.aus -= dt; else k.t += dt; const u = k.t / (M.lerp(...OBEN, 1 - rest / DAUER) * lahm), hoch = k.aus ? 0.72 : M.clamp(Math.min(u / 0.16, (1 - u) / 0.14), 0, 1);
            g.save(); g.beginPath(); g.rect(l.x - 130, l.y - 220, 260, 220); g.ellipse(l.x, l.y, 90, 28, 0, 0, Math.PI); g.clip(); const y = l.y + 70 - hoch * 118, z = mini ? 0.55 : 1;
            if (k.p) { A.cowHead(g, l.x, y, 118 * z, { mood: k.aus ? 'dizzy' : 'happy', spots: k.p.color }); A.blob(g, l.x + 40 * z, y - 48 * z, 9 * z, 9 * z, k.p.color, 3); if (hoch > 0.7) M.gesicht(g, k.p, l.x, y - 6 * z, 82 * z); if (!k.aus) moehre(g, l.x + 62 * z, y + 22 * z, 30 * z, 0.7); } else { A.cowHead(g, l.x, y + 14, 88, { mood: k.aus ? 'sad' : 'happy' }); g.beginPath(); g.arc(l.x, y - 6, 38, Math.PI, 0); g.closePath(); g.fillStyle = C.sun; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 4; g.stroke(); }
            g.restore(); if (hoch > 0.3) A.label(g, k.p ? M.nm(k.p) : 'Baby', l.x, l.y - 118, 23, k.p ? C.ink : C.berry);
            if (k.aus < 0 || u >= 1) { if (!k.aus && k.p && !ende) { c++; plus(diebe, k.p); pops.push({ s: '+1 Möhre', x: l.x, y: l.y - 70, l: 1, c: C.mango }); M.sfx.tick(); } kuh[i] = null; }
          }
          A.box(g, l.x - 24, l.y + 18, 48, 42, 13, C.milk, 4); A.label(g, String(i + 1), l.x, l.y + 40, 30, C.rose, null);
        }
        fx.draw(g, dt); for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; if ((p.l -= dt) <= 0) { pops.splice(i, 1); continue; } A.label(g, p.s, p.x, p.y - (1 - p.l) * 20, 34, p.c); }
        hx = botAn ? hx : scene.mouse.x; hy = botAn ? hy : scene.mouse.y; hammer(g, hx, hy, schlag > 0 ? Math.sin(schlag / 0.22 * Math.PI) : 0);
        const pro = a + c ? a / (a + c) : 1; A.box(g, 330, 14, 410, 62, 20, C.milk, 4); A.label(g, `Erwischt ${Math.floor(pro * 100)} %`, 350, 46, 26, C.ink, null, 'left'); A.box(g, 555, 34, 170, 22, 9, '#fff', 3); if (pro > 0.12) A.box(g, 555, 34, 170 * pro, 22, 9, pro * 100 >= quote ? C.mint : C.rose, 3); g.fillStyle = C.ink; g.fillRect(553 + quote * 1.7, 26, 5, 38);
        A.box(g, 1120, 14, 130, 62, 20, rest < 10 ? C.rose : C.milk, 4); A.label(g, M.time(rest), 1185, 46, 32, C.ink, null);
        A.box(g, 1270, 340, 316, 150, 24, C.milk, 4); A.label(g, 'Chat: !1 bis !9', 1428, 374, 33, '#c92f66', null); A.label(g, `${c} ${c === 1 ? 'Möhre' : 'Möhren'} geklaut`, 1428, 418, 24, C.ink, null); A.label(g, `${will.size} ${will.size === 1 ? 'Kuh wartet' : 'Kühe warten'}`, 1428, 456, 22, C.ink, null);
        if (seite > 0) { // neben dem Feld, damit keine Kuh verdeckt wird
          const u = 5.4 - seite, v = u % 1.8, k = Math.min(1, u * 9, seite * 9), w = 316, h = 171, nach = v > 0.8, r = nach ? Math.sin((v - 0.8) * 40) * 0.07 * Math.exp((0.8 - v) * 7) : 0; // dreimal: 0,8 s davor, 1 s danach
          seite -= dt;
          if (bild.complete && bild.naturalWidth) { g.save(); g.translate(1428, 596); g.rotate(r); g.scale(k, k); g.save(); g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 24); g.clip(); g.drawImage(bild, nach ? 498 : 0, 0, 498, 269, -w / 2, -h / 2, w, h); g.restore(); g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 24); g.strokeStyle = C.ink; g.lineWidth = 4; g.stroke(); g.restore(); }
        }
        if (start > 0) A.label(g, start > 0.6 ? String(Math.ceil(start - 0.5)) : 'Los!', 805, 470, 150, C.rose);
      }, { down: (x, y) => { if (!botAn) hau(x, y); } });
      let botAn = false; const bot = { wait: 0 };
      return {
        chat(m) { const z = +m.cmd; if (ende || !namen.has(m.user.id) || !(z >= 1 && z <= 9)) return; will.set(m.user.id, z - 1); },
        autopilot(dt, lv) {
          botAn = lv >= 0; if (!botAn || (bot.wait -= dt) > 0) return; const r = [0.55, 0.42, 0.32][lv], i = kuh.findIndex((k) => k && !k.aus && k.t > r && (k.p || Math.random() < [0.02, 0.008, 0][lv])); if (i < 0) return; bot.wait = [0.72, 0.52, 0.36][lv]; if (Math.random() < [0.65, 0.82, 0.95][lv]) hau(LOCH[i].x, LOCH[i].y - 40); else hau(LOCH[i].x + 125, LOCH[i].y);
        },
        demo: () => '!' + (1 + M.randInt(9)),
        ereignisse: { bereit: () => start <= 0 && !ende, mini() { mini = 12; }, zeitlupe() {}, supernova() {}, muhnami() { const farben = []; kuh.forEach((k, i) => { if (k) { farben.push(k.p ? k.p.color : C.sun); kuh[i] = null; } }); return { farben }; } },
        stop() { scene.stop(); },
      };
    },
  });
})();
