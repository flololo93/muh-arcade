/* Kuhwippe: Der Chat wirft Kühe auf eine Wippe, Aluna rennt darauf hin und her und hält das Gleichgewicht. */
(() => {
  'use strict';
  const M = window.MUH, { art: A, C } = M, T = window.MUH_T || {};
  const PX = 805, PY = 640, HALB = 345, BLEIBT = 11, KIPP = 0.4;
  const KRAFT = { leicht: 0.75, normal: T.kraft || 0.55, schwer: 0.45 }; // Alunas Gewicht im Verhältnis zur Herde
  const WO = { __proto__: null, links: -0.68, mitte: 0, rechts: 0.68 };

  M.games.push({
    id: 'wippe', cat: 'duell', order: 12, name: 'Kuhwippe', befehle: ['!links', '!mitte', '!rechts'],
    tagline: 'Alle auf die Wippe! Wie lange hält Aluna das Gleichgewicht?',
    rules: ['Mit !links, !mitte oder !rechts plumpst deine Kuh auf die Wippe. Nach ein paar Sekunden hüpft sie wieder runter.', 'Sprecht euch ab und bringt die Wippe zum Kippen!', 'Für Aluna: Lauf mit der Maus auf der Wippe hin und her und halte sie gerade.', 'Immer nur eine Seite hilft euch nicht: Da kann Aluna gegenhalten. Wechselt gemeinsam die Seite und überrascht sie!', 'Kippt die Wippe oft genug um, gewinnt der Chat.'],
    options: [{ id: 'level', label: 'Schwierigkeit für Aluna', def: 'normal', choices: [['leicht', 'Leicht'], ['normal', 'Normal'], ['schwer', 'Schwer']] }, M.dauer(90, [60, 90, 120, 180])],
    icon(g) { A.meadow(g, 3, 80); g.beginPath(); g.moveTo(160, 134); g.lineTo(122, 204); g.lineTo(198, 204); g.closePath(); g.fillStyle = C.berry; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 5; g.stroke(); g.save(); g.translate(160, 134); g.rotate(0.14); A.box(g, -146, -9, 292, 18, 9, C.wood, 5); A.cow(g, -88, -6, 100, { mood: 'happy', seed: 3, bell: C.sun }); A.cow(g, 60, -6, 62, { seed: 5, dir: -1 }); A.cow(g, 116, -6, 62, { seed: 8, dir: -1, spots: '#3d9df2' }); A.cow(g, 88, -48, 58, { seed: 9, dir: -1, spots: '#e0457b' }); g.restore(); },
    start({ stage, players, opts, finish }) {
      const DAUER = +opts.dauer || 90, LEBEN = Math.max(2, Math.round(DAUER / 30));
      const kraft = KRAFT[opts.level] || KRAFT.normal, n = players.length, S = n <= 12 ? 36 : n <= 50 ? 29 : 23, namen = new Map(players.map((p) => [p.id, p])), da = new Map(), fx = M.particles(), kipper = new Map(), pops = [], faellt = [];
      let w = 0, v = 0, ax = 0, rest = DAUER, start = 3.5, leben = LEBEN, pause = 0, ende = 0, sieg = false, fertig = false, wind = 0, windZiel = 0, windIn = 6, dir = 1, bot = null, seitKipp = 0, fort = 0;
      const scene = M.scene(stage, (g, dt, t) => {
        if (start > 0) start -= dt; else if (!ende && !pause) { rest -= dt; if (rest <= 0) { sieg = true; ende = 1.8; M.sfx.good(); } }
        const lebt = start <= 0 && !ende && !pause; seitKipp += dt;
        if (lebt) {
          if ((windIn -= dt) <= 0) { windIn = M.rnd(5, 9); windZiel = windZiel ? 0 : M.rnd(0.12, 0.24) * (Math.random() < 0.5 ? -1 : 1); } wind += (windZiel - wind) * Math.min(1, dt * 2);
          let sum = 0, k = 0, abs = 0;
          for (const [id, q] of da) { if (q.ufo > 0) { q.ufo -= dt; continue; } q.t += dt; if (q.riese > 0) { q.riese -= dt; q.t = Math.min(q.t, 3); } if (q.fall > 0) { q.fall -= dt * 1.9; if (q.fall <= 0) { v += Math.sign(q.x) * 0.25 / Math.max(4, da.size); M.sfx.tick(); } continue; } if (Math.abs(w) > 0.1) q.x += Math.sin(w) * dt * 0.55; if (Math.abs(q.x) > 1 || q.t > BLEIBT) { if (Math.abs(q.x) > 1) faellt.push({ x: PX + Math.cos(w) * q.x * HALB, y: PY + Math.sin(w) * q.x * HALB, vx: Math.sign(q.x) * 130, vy: -120, p: q.p }); da.delete(id); continue; } const last = q.riese > 0 ? q.last : 1; sum += q.x * last; abs += Math.abs(q.x) * last; k += last; }
          const G = Math.max(T.min || 1.2, k * kraft * M.clamp((k / (T.mitte || 12)) ** (T.hoch || 0.12), 0.75, 1.5)), ziel = bot ? bot.x : (scene.mouse.x - PX) / HALB, alt = ax; ax += M.clamp(M.clamp(ziel, -0.97, 0.97) - ax, -dt * 2.1, dt * 2.1); if (Math.abs(ax - alt) > 0.002) dir = Math.sign(ax - alt);
          // Drängt der Chat nur auf eine Seite, reicht es, wenn Aluna ganz auf der anderen steht. Zum Kippen muss er die Seite wechseln.
          if (fort) { fort = Math.max(0, fort - dt); ax = 0; }
          const drang = sum / (k + G) + wind, einseitig = abs > 0 ? M.clamp((Math.abs(sum) / abs - 0.55) / 0.3, 0, 1) : 0, halt = sum * ax < 0 ? einseitig * M.clamp((Math.abs(ax) - 0.45) / 0.3, 0, 1) : 0;
          const m = (drang + G * ax / (k + G)) * (1 - halt), kipp = 0.7 - halt * 2.2; v += (m * 1.9 + w * kipp) * dt; v *= Math.pow(0.36, dt); w += v * dt;
          if (Math.abs(w) > KIPP) {
            const s = Math.sign(w); w = s * KIPP; leben--; pause = 2.6; v = 0; M.sfx.muh(); for (const q of da.values()) { if (q.fall <= 0 && q.x * s > 0.2) kipper.set(q.p.id, (kipper.get(q.p.id) || 0) + 1); faellt.push({ x: PX + Math.cos(w) * q.x * HALB, y: PY + Math.sin(w) * q.x * HALB - 20, vx: s * M.rnd(80, 420), vy: M.rnd(-520, -160), p: q.p }); } da.clear();
            pops.push({ s: 'Umgekippt!', l: 2 }); fx.burst(PX + s * 300, 760, { n: 50 }); if (leben <= 0) { ende = 2.4; M.sfx.good(); }
          }
        }
        if (pause && !ende) { pause = Math.max(0, pause - dt); if (pause < 1.3) { w *= Math.pow(0.02, dt); ax *= Math.pow(0.05, dt); } if (!pause) { w = v = 0; wind = windZiel = 0; windIn = 5; } }
        if (ende && (ende -= dt) <= 0 && !fertig) { fertig = true; finish({ win: sieg, title: sieg ? 'Perfekt ausbalanciert!' : 'Alle im Gras gelandet!', text: sieg ? `Aluna hat durchgehalten. Die Wippe kippte ${LEBEN - leben}-mal um, ${LEBEN}-mal hätte der Chat gebraucht.` : `Der Chat hat die Wippe ${LEBEN}-mal umgekippt.`, lists: [{ title: 'Beste Kipper', names: [...kipper].sort((x, y) => y[1] - x[1]).slice(0, 12).map(([id, k]) => `${namen.get(id).name} (${k})`) }] }); }
        // Bild
        A.meadow(g, t, 330); if (Math.abs(wind) > 0.04) { g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 6; for (let i = 0; i < 5; i++) { const x = 450 + ((t * 420 * Math.sign(wind) + i * 160) % 720 + 720) % 720, y = 250 + i * 47; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 40, y - 14, x + 84, y); g.stroke(); } A.label(g, 'Wind!', 805, 215, 30, '#3a7fc4'); }
        g.beginPath(); g.moveTo(PX, PY); g.lineTo(PX - 82, 792); g.lineTo(PX + 82, 792); g.closePath(); g.fillStyle = C.berry; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 6; g.stroke();
        g.save(); g.translate(PX, PY); g.rotate(w); A.box(g, -HALB - 14, -11, HALB * 2 + 28, 24, 11, C.wood, 5);
        const turm = new Map(), schild = []; let nr = 0;
        for (const q of [...da.values()].sort((x, y) => y.t - x.t)) {
          if (q.ufo > 0) continue; const z = q.riese > 0 ? 220 / S : 1;
          const b = Math.round(q.x * HALB / (S * 1.35)), h = turm.get(b) || 0; if (q.fall <= 0) turm.set(b, h + 1); const y = -9 - Math.min(h, 7) * S * 0.72 - Math.max(0, q.fall) ** 1.5 * 430, c = A.sprite(q.p.color, q.fall > 0 ? 'happy' : Math.abs(w) > 0.24 ? 'dizzy' : 'normal', -1, S);
          g.save(); g.translate(q.x * HALB, y); g.scale(q.x > 0 ? -z : z, z); if (q.t > BLEIBT - 0.6) g.globalAlpha = (BLEIBT - q.t) / 0.6; g.drawImage(c, -S, -S * 1.35, S * 2, S * 1.5); M.gesicht(g, q.p, S * 0.42, -S * 0.68, S * 0.56); g.restore(); if (n <= 14 || q.t < 2.2 || z > 1) schild.push([q, y - (z - 1) * S]); nr++;
        }
        if (!fort) A.cow(g, ax * HALB, -8, 138, { t, aluna: true, dir, seed: 3, bell: C.sun, mood: ende && !sieg || pause ? 'dizzy' : Math.abs(w) > 0.22 ? 'sad' : 'happy', walk: lebt && Math.abs((bot ? bot.x : (scene.mouse.x - PX) / HALB) - ax) > 0.03 ? t * 15 : null }); if (!fort) A.label(g, 'Aluna', ax * HALB, 30, 24);
        const na = []; for (const [q, y] of schild.reverse()) { const x = q.x * HALB, yy = y - S * 1.3; if (na.length > 14 || na.some(([a, b]) => Math.abs(a - x) < 105 && Math.abs(b - yy) < 19)) continue; na.push([x, yy]); A.label(g, M.nm(q.p), x, yy, 17); } g.restore();
        for (let i = faellt.length - 1; i >= 0; i--) { const f = faellt[i]; f.vy += 900 * dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.y > 960) { faellt.splice(i, 1); continue; } g.save(); g.translate(f.x, f.y); g.rotate(f.y * 0.015); g.drawImage(A.sprite(f.p.color, 'dizzy', -1, S), -S, -S * 1.35, S * 2, S * 1.5); g.restore(); }
        fx.draw(g, dt); for (let i = pops.length - 1; i >= 0; i--) { if ((pops[i].l -= dt) <= 0) { pops.splice(i, 1); continue; } A.label(g, pops[i].s, 805, 300, 84, C.rose); }
        A.box(g, 330, 14, 300, 62, 20, C.milk, 4); A.label(g, `Umgekippt: ${LEBEN - leben}, nötig: ${LEBEN}`, 480, 46, 25, C.ink, null);
        A.box(g, 1120, 14, 130, 62, 20, rest < 10 ? C.rose : C.milk, 4); A.label(g, M.time(rest), 1185, 46, 32, C.ink, null);
        A.box(g, 1270, 340, 316, 130, 24, C.milk, 4); A.label(g, `${nr} ${nr === 1 ? 'Kuh' : 'Kühe'}`, 1428, 378, 34, '#c92f66', null); A.label(g, 'auf der Wippe', 1428, 414, 23, C.ink, null); A.label(g, 'Aluna: Maus bewegen', 1428, 446, 20, C.ink, null);
        A.box(g, 430, 816, 750, 66, 22, C.milk, 5); A.label(g, 'Chat:  !links    !mitte    !rechts', 805, 851, 34, '#c92f66', null); if (start > 0) A.label(g, start > 0.6 ? String(Math.ceil(start - 0.5)) : 'Los!', 805, 420, 150, C.rose);
      });
      return {
        chat(m) { const p = namen.get(m.user.id); if (!p || !(m.cmd in WO) || start > 0 || ende || pause || da.has(p.id)) return; da.set(p.id, { p, x: M.clamp(WO[m.cmd] + M.rnd(-0.2, 0.2), -0.92, 0.92), fall: 1, t: 0 }); },
        autopilot(dt, lv) { if (lv < 0) { bot = null; return; } bot = bot || { x: 0, denk: 0 }; if ((bot.denk -= dt) > 0) return; bot.denk = [0.5, 0.25, 0.08][lv]; let s = 0, k = 0; for (const q of da.values()) if (q.fall <= 0) { s += q.x; k++; } if (T.steht) { bot.x = -Math.sign(s) * 0.97; return; } bot.x = M.clamp(-(w * [3, 5, 6][lv] + v * [1.2, 3, 4][lv]) - (lv ? s / Math.max(3, k * kraft) * [0, 0.6, 1][lv] : 0) + M.rnd(-1, 1) * [0.5, 0.22, 0.05][lv], -0.97, 0.97); },
        // Meist auf die Seite, zu der sich die Wippe schon neigt, wie eine Herde, die sich halbwegs abspricht
        demo: () => (T.nur ? '!' + T.nur : T.welle ? (Math.floor((DAUER - rest) / T.welle) % 2 ? '!rechts' : '!links') : Math.random() < 0.12 ? '!mitte' : Math.random() < 0.68 === w >= 0 ? '!rechts' : '!links'),
        ereignisse: {
          bereit: () => start <= 0 && !ende && !pause,
          zeitlupe() {}, supernova() {},
          beben() { for (const q of da.values()) faellt.push({ x: PX + Math.cos(w) * q.x * HALB, y: PY + Math.sin(w) * q.x * HALB - 20, vx: M.rnd(-320, 320), vy: M.rnd(-620, -260), p: q.p }); da.clear(); v += M.pick([-1, 1]) * 0.22; },
          ufo() { const l = M.shuffle([...da.values()]); if (Math.random() < 0.5 || l.length < 2) { const x = PX + ax * HALB; fort = 5; return { x, y: PY - 40, aluna: true }; } const h = l.slice(0, Math.ceil(l.length / 2)); for (const q of h) q.ufo = 5; return { x: PX, y: PY - 40, farben: h.map((q) => q.p.color) }; },
          riese() { let q = M.shuffle([...da.values()].filter((k) => !(k.ufo > 0)))[0]; if (!q) { const p = M.shuffle(players)[0]; if (!p) return; q = { p, x: M.pick([-0.5, 0.5]), fall: 1, t: 0 }; da.set(p.id, q); } q.riese = 15; q.last = Math.max(3, da.size * 0.3); return { wer: M.nm(q.p) }; },
        },
        stop() { scene.stop(); },
      };
    },
  });
})();
