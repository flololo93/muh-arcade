/* Kuhscheltier-Automat: Der Greifer holt Platz 3, 2 und 1 aus dem Automaten (gewonnen hat order[0]). Was er unterwegs fallen lässt, ist nur Show. */
(() => {
  'use strict';
  const M = window.MUH, { art: A, C } = M;
  const X0 = 440, X1 = 1170, OBEN = 178, UNTEN = 690, SCHACHT = 512, RUHE = 268, WAND = 590;

  const greifer = (g, x, y, zu, s = 1) => {
    g.strokeStyle = C.ink; g.lineWidth = 9; g.beginPath(); g.moveTo(x, OBEN + 8); g.lineTo(x, y - 26 * s); g.stroke(); g.strokeStyle = '#c3cbe0'; g.lineWidth = 3; g.stroke();
    for (const d of [-1, 0, 1]) for (const [w, c] of [[13 * s, C.ink], [6 * s, '#dfe6f2']]) { const k = M.lerp(46, 24, zu) * s * d; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x + d * 9 * s, y - 10 * s); g.quadraticCurveTo(x + k * 1.5, y + 16 * s, x + k * M.lerp(1, 0.75, zu), y + 52 * s); g.stroke(); }
    A.blob(g, x, y - 14 * s, 25 * s, 18 * s, C.rose, 5); A.blob(g, x - 7 * s, y - 20 * s, 6 * s, 4 * s, '#fff');
  };
  const kasten = (g, x, y, w, h) => { A.box(g, x, y, w, h, 34, '#a14bff', 6); A.box(g, x + 16, y + 44, w - 32, h - 150, 16, '#dff4ff', 5); };

  M.games.push({
    id: 'greifer', cat: 'los', order: 5, name: 'Kuhscheltier-Automat',
    tagline: 'Ein Greifer, ein Haufen Plüschkühe. Hält er dich fest?',
    rules: ['Jeder Name steckt in einer Plüschkuh.', 'Der Greifer holt erst Platz 3, dann Platz 2 und zum Schluss den Gewinner.', 'Fallen gelassen heißt nicht verloren: Jeder kann nochmal drankommen.'],
    icon(g) {
      g.fillStyle = '#ffd3df'; g.fillRect(0, 0, 320, 208); A.box(g, 44, 10, 232, 220, 24, '#a14bff', 6); A.box(g, 60, 30, 200, 150, 12, '#dff4ff', 5);
      for (const [x, y, s, c] of [[92, 176, 52, '#3d9df2'], [140, 178, 56, '#e0457b'], [232, 178, 54, '#2ab7a9'], [188, 180, 58, '#f29a2e']]) A.cow(g, x, y, s, { spots: c, seed: x });
      g.save(); g.translate(0, -120); g.restore(); A.cow(g, 164, 122, 62, { mood: 'happy', spots: '#7a5cf0', seed: 3 }); g.strokeStyle = C.ink; g.lineWidth = 6; g.beginPath(); g.moveTo(164, 32); g.lineTo(164, 46); g.stroke();
      for (const d of [-1, 1]) for (const [w, c] of [[10, C.ink], [4, '#dfe6f2']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(164 + d * 8, 54); g.quadraticCurveTo(164 + d * 54, 74, 164 + d * 33, 112); g.stroke(); } A.blob(g, 164, 52, 18, 12, C.rose, 4);
    },
    start({ stage, order, finish }) {
      const n = order.length, sieger = Math.min(3, n), fx = M.particles();
      // Passen nicht alle ins Bild, liegt der Rest darunter. Die drei Gezogenen und die Fallengelassenen sind immer zu sehen.
      const pannen = []; for (const k of [3, 1, 1]) if (n > 1 && k <= sieger) pannen.push({ p: M.pick(order.filter((_, i) => i < k || i >= sieger)), vor: k }); // wer schon gezogen ist, liegt nicht mehr drin
      const wichtig = [...new Set([...order.slice(0, 3), ...pannen.map((q) => q.p)])], V = Math.min(n, 170), rest = M.shuffle(order.filter((p) => !wichtig.includes(p))).slice(0, Math.max(0, V - wichtig.length)), zeigen = M.shuffle([...wichtig, ...rest]);
      const breit = X1 - 34 - WAND, s = M.clamp(Math.sqrt(breit * 285 / zeigen.length) * 0.8, 25, 70), sp = Math.max(1, Math.floor(breit / (s * 1.55))), S = Math.round(s), reihen = Math.ceil(zeigen.length / sp);
      const tiere = zeigen.map((p, i) => { const r = Math.floor(i / sp), inR = r === reihen - 1 ? zeigen.length - r * sp : sp; return { p, x: WAND + 12 + ((i % sp) + 0.5 + (r % 2 ? 0.18 : -0.18)) * (breit - 24) / inR, y: UNTEN - 4 - r * s * 1.02 - Math.random() * 5, rot: M.rnd(-0.28, 0.28), dir: Math.random() < 0.5 ? 1 : -1, r, raus: 0 }; });
      const von = new Map(tiere.map((q) => [q.p, q]));
      // Ablauf: für jeden Platz erst die Pannen, dann der echte Griff
      const griffe = []; let z = 2.2, x0 = SCHACHT;
      for (let k = sieger; k >= 1; k--) {
        for (const q of pannen.filter((e) => e.vor === k)) griffe.push({ tier: von.get(q.p), platz: 0, hoch: M.rnd(0.45, 0.95) });
        griffe.push({ tier: von.get(order[k - 1]), platz: k });
      }
      for (const q of griffe) { q.t0 = z; q.x0 = x0; q.hin = 1.1 + Math.random() * 0.5; q.ab = 1; q.zu = 0.45; q.auf = q.platz === 1 ? 2.1 : 1.3; q.weg = q.platz ? 1.2 : 0.9; q.ende = q.t0 + q.hin + q.ab + q.zu + q.auf + (q.platz ? q.weg + 1.5 : q.weg); z = q.ende; x0 = q.platz ? SCHACHT : q.tier.x; }
      const SCHLUSS = z; let fertig = false, idx = -1, gefallen = null, geklickt = '', raus = [];
      const plueschkuh = (g, q, x, y, rot, k = 1, mood = 'normal') => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(q.dir * k, k); g.drawImage(A.sprite(q.p.color, mood, -1, S), -S, -S * 1.35, S * 2, S * 1.5); M.gesicht(g, q.p, S * 0.42, -S * 0.68, S * 0.56); g.restore(); };
      const ton = (key, fn) => { if (geklickt !== key) { geklickt = key; fn(); } };
      const scene = M.scene(stage, (g, dt, t) => {
        const i = griffe.findIndex((q) => t < q.ende), q = i < 0 ? null : griffe[i]; if (i !== idx && i >= 0) { idx = i; gefallen = null; }
        let gx = SCHACHT, gy = RUHE, zu = 0, last = null, text = t < 2.2 ? (n === 1 ? 'Eine Plüschkuh' : `${n} Plüschkühe im Automaten`) : '', name = null, gold = false;
        if (q && t >= q.t0) {
          const T = q.tier, tief = T.y - S * 1.2 - 34; let u = t - q.t0;
          if (u < q.hin) { const e = u / q.hin, k = e * e * (3 - 2 * e); gx = M.lerp(q.x0, T.x, k) + Math.sin(e * Math.PI * 2) * 14; text = q.platz === 1 || (griffe[i + 1] && griffe[i + 1].platz === 1) || (griffe[i + 2] && griffe[i + 2].platz === 1 && !griffe[i + 1].platz) ? 'Jetzt geht es um den Sieg!' : `Wer holt Platz ${griffe.slice(i).find((e2) => e2.platz).platz}?`; }
          else if ((u -= q.hin) < q.ab) { gx = T.x; gy = M.lerp(RUHE, tief, 1 - (1 - u / q.ab) ** 2); text = '…'; ton('ab' + i, M.sfx.tick); }
          else if ((u -= q.ab) < q.zu) { gx = T.x; gy = tief; zu = u / q.zu; text = '…'; ton('zu' + i, M.sfx.plop); }
          else if ((u -= q.zu) < q.auf) {
            const e = u / q.auf; gx = T.x + Math.sin(t * 9) * 3; gy = M.lerp(tief, RUHE, e * e * (3 - 2 * e)); zu = 1; name = T.p;
            if (!q.platz && e > q.hoch) { if (!gefallen) { gefallen = { y: gy + 34 + S * 1.2, v: 0 }; q.ups = M.ei(5) ? M.extra.schere : 'Abgerutscht!'; M.sfx.bad(); } zu = Math.max(0, 1 - (e - q.hoch) * 8); text = q.ups; } else last = T;
          } else {
            u -= q.auf; zu = 1; const e = Math.min(1, u / q.weg);
            if (q.platz) { gx = M.lerp(T.x, SCHACHT, e * e * (3 - 2 * e)); gy = RUHE; name = T.p; if (e < 1) last = T; else { zu = 0; if (!T.platz) { T.platz = q.platz; T.fy = RUHE + 34 + S * 1.2; T.v = 0; raus.push(T); q.platz === 1 ? (M.sfx.win(), fx.burst(805, 420, { n: 140, speed: 620 })) : M.sfx.good(); fx.burst(SCHACHT, 620, { n: 40 }); } } gold = !!T.platz; if (T.platz) text = `Platz ${T.platz}`; }
            else { gx = T.x; gy = RUHE; zu = 0; text = q.ups || 'Abgerutscht!'; }
          }
        } else if (!q) { name = order[0]; gold = true; }
        if (gefallen && q) { const T = q.tier; gefallen.v += 1900 * dt; gefallen.y = Math.min(T.y, gefallen.y + gefallen.v * dt); }
        for (const T of raus) if (T.fy < 900) { T.v += 1700 * dt; T.fy += T.v * dt; }
        // Bild
        A.meadow(g, t, 330); kasten(g, X0 - 14, 124, X1 - X0 + 28, 762);
        for (let k = 0; k < 15; k++) A.blob(g, X0 + 18 + k * 49.5, 146, 8, 8, (k + Math.floor(t * 3)) % 2 ? C.sun : '#fff', 3);
        g.save(); g.beginPath(); g.rect(X0 + 6, 172, X1 - X0 - 12, UNTEN - 164); g.clip();
        A.box(g, X0 + 8, 178, X1 - X0 - 16, 12, 5, '#c3cbe0', 4); A.box(g, gx - 36, 170, 72, 26, 8, C.sun, 4);
        for (const T of tiere.slice().sort((a, b) => b.r - a.r)) if (T !== last && !T.platz && !(gefallen && q && q.tier === T)) { plueschkuh(g, T, T.x, T.y, T.rot); if (S > 45) A.label(g, M.nm(T.p, T.p.name.length > 13 ? T.p.name.slice(0, 12) + '…' : T.p.name), T.x, T.y - 8, 16); }
        if (gefallen && q) plueschkuh(g, q.tier, q.tier.x, gefallen.y, q.tier.rot + (gefallen.y < q.tier.y ? t * 6 : 0), 1, 'dizzy');
        if (last) plueschkuh(g, last, gx, gy + 34 + S * 1.2, Math.sin(t * 5) * 0.12, 1, 'happy'); greifer(g, gx, gy, zu, M.clamp(S / 46, 0.75, 1.2));
        A.box(g, WAND - 12, 470, 11, 240, 4, 'rgba(161,75,255,.55)', 4); for (const T of raus) if (T.fy < UNTEN + 90) plueschkuh(g, T, SCHACHT, T.fy, T.fy * 0.01, 1, 'happy');
        g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.moveTo(1010, 172); g.lineTo(1075, 172); g.lineTo(925, 700); g.lineTo(860, 700); g.fill(); g.restore();
        // Ausgabe unten: die Gezogenen
        A.box(g, X0 + 6, 736, X1 - X0 - 12, 134, 20, '#7d35d0', 5);
        for (let k = 3; k >= 1; k--) if (k <= sieger) { const x = [0, 805, 565, 1045][k], T = raus.find((e) => e.platz === k); A.box(g, x - 112, 748, 224, 110, 16, T ? (k === 1 ? C.sun : C.milk) : 'rgba(74,44,77,.45)', 4); A.label(g, k + '.', x - 88, 774, 28, T ? '#c92f66' : '#fff', null); if (T && T.fy > UNTEN + 60) { g.save(); g.translate(x, 830); g.scale(66 / S * 0.62, 66 / S * 0.62); g.drawImage(A.sprite(T.p.color, 'happy', -1, S), -S, -S * 1.35, S * 2, S * 1.5); g.restore(); const nm = T.p.name.length > 18 ? T.p.name.slice(0, 17) + '…' : T.p.name; A.label(g, M.nm(T.p, nm), x, 844, Math.min(24, 370 / nm.length)); } }
        // Anzeige
        A.box(g, 480, 48, 640, 92, 28, gold ? C.sun : C.milk, 5);
        if (name) { const nm = name.name.length > 25 ? name.name.slice(0, 24) + '…' : name.name; A.label(g, M.nm(name, nm), 800, text ? 106 : 96, Math.min(text ? 38 : 50, 1050 / nm.length), C.ink, gold ? '#fff' : null); if (text) A.label(g, text, 800, 70, 22, q && text === q.ups ? '#c92f66' : C.ink, null); } else A.label(g, text, 800, 96, 36, C.ink, null);
        fx.draw(g, dt); if (t > SCHLUSS + 1.6 && !fertig) { fertig = true; finish({ winner: order[0] }); }
      });
      return { stop() { scene.stop(); } };
    },
  });
  M.greifer = greifer;
})();
