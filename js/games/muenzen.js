/* Muhnzschieber: Münzautomat vom Jahrmarkt. Der Chat wirft Münzen ein, Aluna fängt mit dem Milcheimer, was über die Kante fällt. */
(() => {
  'use strict';
  const M = window.MUH, { art: A, C } = M, T = window.MUH_T || {};
  const L = 440, R = 1170, KANTE = 610, UNTEN = 800, PAUSE = 5, FALL = T.fall || 1.1, PUSTE = 9;
  const EIMER = 130, QUOTE = { leicht: 60, normal: T.quote || 73, schwer: 80 };

  const eimer = (g, x, y, w) => {
    g.strokeStyle = C.ink; g.lineWidth = 5; g.beginPath(); g.arc(x, y + 6, w * 0.44, Math.PI, 0); g.stroke();
    g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y); g.lineTo(x + w * 0.4, y + 66); g.lineTo(x - w * 0.4, y + 66); g.closePath(); g.fillStyle = '#dfeaf5'; g.fill(); g.stroke();
    A.box(g, x - w / 2 - 5, y - 7, w + 10, 15, 7, '#fff', 4); A.label(g, 'Aluna', x, y + 38, 26);
  };

  M.games.push({
    id: 'muenzen', cat: 'duell', order: 9, name: 'Muhnzschieber', befehle: ['!wurf'],
    tagline: 'Schiebt eure Münze über die Kante, am Eimer vorbei!',
    rules: ['Der Münzwerfer fährt langsam hin und her. Mit !wurf fällt deine Münze genau dort herunter.', 'Der Schieber drückt alle Münzen nach vorn, bis welche über die Kante fallen.',
      'Fällt deine Münze am Eimer vorbei, hast du gewonnen. Fängt Aluna sie, gehört sie ihr.', 'Für Aluna: Beweg den Eimer mit der Maus. Ein Klick pustet Münzen über dir zurück, dann brauchst du kurz Luft.', 'Aluna muss einen großen Teil der Münzen fangen, sonst gewinnt der Chat. Graue Münzen zählen nicht.'],
    options: [{ id: 'level', label: 'Schwierigkeit für Aluna', def: 'normal', choices: [['leicht', 'Leicht: 60 % fangen'], ['normal', 'Normal: 73 % fangen'], ['schwer', 'Schwer: 80 % fangen']] }, M.dauer(150, [90, 150, 210, 300])],
    icon(g) {
      g.fillStyle = '#ffd3df'; g.fillRect(0, 0, 320, 208); A.box(g, 40, 18, 240, 104, 14, '#7a55c7', 5); A.box(g, 52, 18, 216, 34, 6, '#c9a6ff', 4);
      [[80, 72], [118, 80], [156, 70], [196, 82], [236, 72], [100, 106], [142, 110], [216, 112], [178, 146]].forEach(([x, y], i) => { A.blob(g, x, y, 18, 18, i % 3 ? C.sun : C.mint, 4); A.cowHead(g, x, y + 1, 20); }); g.save(); g.scale(0.75, 0.75); eimer(g, 160, 208, 130); g.restore();
    },
    start({ stage, players, opts, finish }) {
      const breit = EIMER, quote = QUOTE[opts.level] || QUOTE.normal, fx = M.particles(), namen = new Map(players.map((p) => [p.id, p])), zuletzt = new Map(), gewinner = new Map(), bilder = new Map(), rad = 27;
      const DAUER = +opts.dauer || 150;
      let muenzen = [], faellt = [], rest = DAUER, start = 3.5, jetzt = 0, a = 0, c = 0, bx = 800, luft = 0, wind = 0, fertig = false, hausIn = 0, flut = 0, bot = null; const feed = [], pops = [];
      for (let y = 340; y < KANTE - 8; y += rad * 1.8) for (let x = L + rad; x < R - rad; x += rad * 2.05) if (Math.random() < 0.9) muenzen.push({ x: x + M.rnd(-7, 7), y: y + M.rnd(-7, 7), p: null, hoch: 0, zeig: 0 });
      const werferX = () => { const u = (jetzt / 22) % 2; return M.lerp(L + 40, R - 40, u < 1 ? u : 2 - u); }, schieber = () => 262 + 34 * (1 - Math.cos(jetzt * 1.25));
      const wirf = (p, x) => { muenzen.push({ x: M.clamp(x + M.rnd(-4, 4), L + rad, R - rad), y: schieber() + rad + M.rnd(4, 26), p, hoch: 1, zeig: p ? 4 : 0 }); if (p) M.sfx.plop(); };
      const bild = (p) => {
        const key = p ? p.color : '-'; let b = bilder.get(key);
        if (!b) { b = M.el('canvas', { width: 128, height: 128 }); const q = b.getContext('2d'); q.lineJoin = q.lineCap = 'round'; q.scale(2, 2); A.blob(q, 32, 32, 27, 27, p ? p.color : '#b9b3c4', 4); A.blob(q, 32, 32, 20, 20, p ? '#ffe89a' : '#d8d3de', 2.5); A.cowHead(q, 32, 33, 25, {}); bilder.set(key, b); }
        return b;
      };
      const pusten = () => { if (luft > 0 || start > 0 || fertig) return; luft = PUSTE; wind = 0.7; M.sfx.muh(); for (const m of muenzen) if (Math.abs(m.x - bx) < 125 && m.y > KANTE - 170) m.stoss = 0.35; };
      const schluss = () => {
        if (fertig) return; fertig = true; const win = a + c > 0 && a / (a + c) * 100 >= quote, top = [...gewinner].sort((x, y) => y[1] - x[1]).map(([id, k]) => namen.get(id).name + (k > 1 ? ` (${k}×)` : ''));
        finish({ win, title: win ? 'Alunas Eimer ist voll!' : 'Der Chat räumt ab!', text: `Aluna hat ${a} von ${a + c} Münzen gefangen, also ${a + c ? Math.floor(a / (a + c) * 100) : 0} %. Nötig waren ${quote} %.`, lists: [{ title: 'Gewonnen haben', names: top }] });
      };
      const scene = M.scene(stage, (g, dt, t) => {
        if (start > 0) start -= dt; else if (!fertig) { rest -= dt; if (rest <= 0) schluss(); }
        if (!fertig) jetzt += dt; luft = Math.max(0, luft - dt); wind = Math.max(0, wind - dt); flut = Math.max(0, flut - dt * 0.9);
        const P = schieber(), wx = werferX();
        // Ist wenig los, wirft das Haus graue Münzen nach, damit immer etwas in Bewegung ist
        if (start <= 0 && !fertig && (hausIn -= dt) <= 0) { hausIn = 0.75; if (flut < 0.8) wirf(null, M.rnd(L + 40, R - 40)); }
        // Münzen schieben: Die vordere weicht nach vorn aus, die hintere bleibt fast liegen, wie bei echter Reibung
        for (const m of muenzen) { m.hoch = Math.max(0, m.hoch - dt * 2.4); m.zeig = Math.max(0, m.zeig - dt); if (m.stoss > 0) { m.stoss -= dt; m.y -= 190 * dt; } if (m.y < P + rad) m.y = P + rad; }
        for (let k = 0; k < 3; k++) {
          muenzen.sort((p, q) => p.y - q.y);
          for (let i = 0; i < muenzen.length; i++) { const p = muenzen[i]; for (let j = i + 1; j < muenzen.length; j++) { const q = muenzen[j], dy = q.y - p.y; if (dy > rad * 2) break; const dx = q.x - p.x, d2 = dx * dx + dy * dy; if (d2 >= rad * rad * 3.8) continue; const d = Math.sqrt(d2) || 0.1, s = (rad * 1.95 - d) * 0.4, nx = dx / d, ny = dy / d; p.x -= nx * s * 0.5; q.x += nx * s * 0.5; q.y += Math.max(ny, 0.15) * s * 0.95; p.y -= ny * s * 0.05; } }
          for (const m of muenzen) { m.x = M.clamp(m.x, L + rad, R - rad); if (m.y < P + rad) m.y = P + rad; }
        }
        for (let i = muenzen.length - 1; i >= 0; i--) if (muenzen[i].y > KANTE) { const m = muenzen[i]; muenzen.splice(i, 1); faellt.push({ x: m.x, p: m.p, t: 0 }); }
        // Eimer
        const zielX = bot ? bot.x : scene.mouse.x; bx += M.clamp(M.clamp(zielX, L + breit / 2 - 20, R - breit / 2 + 20) - bx, -dt * (bot ? bot.v : 1500), dt * (bot ? bot.v : 1500));
        for (let i = faellt.length - 1; i >= 0; i--) {
          const f = faellt[i]; f.t += dt; if (f.t < FALL) continue; faellt.splice(i, 1); const drin = Math.abs(f.x - bx) < breit / 2 + 8;
          if (!f.p || fertig) continue;
          if (drin) { a++; feed.unshift({ s: `${f.p.name}: gefangen`, c: '#6b5570' }); M.sfx.tick(); }
          else { c++; gewinner.set(f.p.id, (gewinner.get(f.p.id) || 0) + 1); feed.unshift({ s: `${f.p.name} gewinnt!`, c: '#c92f66' }); pops.push({ s: M.nm(f.p), x: f.x, l: 1.8 }); fx.burst(f.x, UNTEN, { n: 22, speed: 260 }); M.sfx.good(); }
          feed.length = Math.min(feed.length, 5);
        }
        // Bild
        A.meadow(g, t, 120); A.box(g, L - 34, 118, R - L + 68, KANTE - 80, 30, '#7a55c7', 6); A.box(g, L - 6, 190, R - L + 12, KANTE - 176, 8, '#ffe3ec', 4);
        g.save(); g.beginPath(); g.rect(L - 3, 194, R - L + 6, KANTE + 60 - 194); g.clip();
        for (const m of muenzen) { const s = 1 + m.hoch * 0.5; g.save(); g.translate(m.x, m.y - m.hoch * 60); g.scale(s, s); g.drawImage(bild(m.p), -32, -32, 64, 64); g.restore(); }
        g.restore();
        A.box(g, L - 3, 192, R - L + 6, P - 192, 6, '#c9a6ff', 5); g.fillStyle = 'rgba(255,255,255,.35)'; for (let x = L + 20; x < R - 20; x += 60) g.fillRect(x, P - 16, 34, 6);
        A.box(g, L - 12, KANTE + 14, R - L + 24, 18, 8, C.sun, 4);
        g.setLineDash([9, 11]); g.strokeStyle = C.rose; g.lineWidth = 4; g.beginPath(); g.moveTo(wx, 182); g.lineTo(wx, P + 34); g.stroke(); g.setLineDash([]);
        A.box(g, wx - 34, 128, 68, 50, 14, C.berry, 5); A.cowHead(g, wx, 150, 44, { mood: 'happy' });
        const na = []; for (const m of muenzen.slice().sort((p, q) => q.y - p.y)) if (m.p && (m.zeig > 0 || m.y > KANTE - 75) && !na.some(([x, y]) => Math.abs(x - m.x) < 105 && Math.abs(y - m.y) < 20)) { na.push([m.x, m.y]); A.label(g, M.nm(m.p), M.clamp(m.x, L + 60, R - 60), m.y + 24, 16); }
        for (const f of faellt) { const u = f.t / FALL, y = M.lerp(KANTE + 10, UNTEN, u * u * 0.75 + u * 0.25); g.save(); g.translate(f.x, y); g.scale(Math.max(0.15, Math.abs(Math.cos(f.t * 7))), 1); g.drawImage(bild(f.p), -32, -32, 64, 64); g.restore(); if (f.p) A.label(g, M.nm(f.p), M.clamp(f.x, L + 60, R - 60), y - 38, 17); }
        if (wind > 0) for (let i = -2; i <= 2; i++) { const y = UNTEN - 40 - (0.7 - wind) * 420; g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.moveTo(bx + i * 44, y + 50); g.quadraticCurveTo(bx + i * 44 + 16, y + 25, bx + i * 44, y); g.stroke(); }
        eimer(g, bx, UNTEN, breit); fx.draw(g, dt);
        for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; if ((p.l -= dt) <= 0) { pops.splice(i, 1); continue; } A.label(g, p.s + ' gewinnt!', M.clamp(p.x, 580, 1030), 700 + p.l * 20, 30, C.rose); }
        const pro = a + c ? a / (a + c) : 1; A.box(g, 330, 14, 480, 62, 20, C.milk, 4); A.label(g, `Aluna fängt ${Math.floor(pro * 100)} %`, 350, 46, 26, C.ink, null, 'left'); A.box(g, 590, 34, 200, 22, 9, '#fff', 3); if (pro > 0.1) A.box(g, 590, 34, 200 * pro, 22, 9, pro * 100 >= quote ? C.mint : C.rose, 3); g.fillStyle = C.ink; g.fillRect(588 + quote * 2, 26, 5, 38);
        A.box(g, 1120, 14, 130, 62, 20, rest < 10 ? C.rose : C.milk, 4); A.label(g, M.time(rest), 1185, 46, 32, C.ink, null);
        A.box(g, 1270, 340, 316, 290, 24, C.milk, 4); A.label(g, 'Chat: !wurf', 1428, 374, 36, '#c92f66', null); A.label(g, `${players.length} Spieler`, 1428, 408, 20, C.ink, null);
        feed.forEach((f, i) => A.label(g, f.s, 1428, 446 + i * 27, Math.min(20, 520 / f.s.length), f.c, null));
        A.label(g, luft ? 'Aluna holt Luft …' : 'Aluna: Klick zum Pusten', 1428, 588, 19, C.ink, null); A.box(g, 1300, 602, 256, 14, 7, '#fff', 3); const k = 1 - luft / PUSTE; if (k > 0.06) A.box(g, 1300, 602, 256 * k, 14, 7, C.mint, 3);
        if (start > 0) A.label(g, start > 0.6 ? String(Math.ceil(start - 0.5)) : 'Los!', 800, 450, 150, C.rose);
      }, { down: () => { if (!M.paused && !bot) pusten(); } });
      return {
        chat(m) {
          if (m.cmd !== 'wurf' || start > 0 || fertig || m.user.isStreamer) return; const id = m.user.id, z = zuletzt.get(id);
          // In großen Chats etwas längere Pause, damit der Automat nicht überläuft
          let aktiv = 0; for (const x of zuletzt.values()) if (jetzt - x < 30) aktiv++;
          if (z != null && jetzt - z < Math.max(PAUSE, aktiv * (T.ruhe || 0.6))) return; if (muenzen.length > 260) return;
          namen.set(id, m.user); zuletzt.set(id, jetzt); flut = Math.min(2, flut + 1);
          // Bei wenigen fallen mehrere Münzen auf einmal
          for (let i = M.clamp(Math.floor((T.nach || 15) / (aktiv + 1) + Math.random()), 1, 4); i--;) wirf(m.user, werferX() + (i ? M.rnd(-70, 70) : 0));
        },
        autopilot(dt, lv) {
          if (lv < 0) { bot = null; return; } bot = bot || { x: 800, v: 0, denk: 0 }; bot.v = [330, 520, 900][lv]; if ((bot.denk -= dt) > 0) return; bot.denk = [0.45, 0.2, 0.08][lv];
          const f = faellt.filter((q) => q.p && Math.abs(q.x - bx) - breit / 2 < bot.v * (FALL - q.t)).sort((p, q) => q.t - p.t)[0]; if (f) bot.x = f.x;
          else if (lv) { const r = muenzen.filter((q) => q.p && q.y > KANTE - 45); if (r.length) bot.x = r.reduce((s, q) => s + q.x, 0) / r.length; }
          if (lv && !luft && muenzen.filter((q) => q.p && Math.abs(q.x - bx) < 125 && q.y > KANTE - 60).length > 2) pusten();
        },
        demo: () => '!wurf',
        ereignisse: { bereit: () => start <= 0 && !fertig, zeitlupe() {} },
        stop() { scene.stop(); },
      };
    },
  });
})();
