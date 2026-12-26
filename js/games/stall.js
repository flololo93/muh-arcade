/* Lügenstall: Nur der Chat weiß, wie die Kuhbürste eingestellt gehört. Wer hilft und wer lügt, entscheidet jeder selbst. */
(() => {
  'use strict';
  const M = window.MUH, { el, C } = M, A = M.art, G = M.geheim, S = G.STALL;
  const VERSUCHE = 2, DETEKTOR = 1; // wahre Tipps, die der Detektor prüfen darf; entlarvte Lügner sind gratis
  const FARBE = { flausch: '#ff9fc4', borste: '#d9975b', noppen: '#a98bff', schwamm: '#ffd84d', erdbeer: '#ffc2d4', vanille: '#fff3c4', minze: '#c4f5e4', mango: '#ffdca3' };
  const cap = (w) => w[0].toUpperCase() + w.slice(1);
  const CSS = `
/* Fünf Zeilen mit je vier Einstellungen, alles in MUH.frei.mitte; Knöpfe in MUH.frei.rechts */
.st-cols{left:430px;top:330px;width:752px;height:544px;display:grid;grid-template-rows:repeat(5,minmax(0,1fr));gap:4px}
.st-col{background:var(--milk);border:4px solid var(--ink);border-radius:18px;padding:3px 4px 3px 8px;display:grid;grid-template-columns:100px repeat(4,minmax(0,1fr));gap:4px;min-width:0}
.st-col h3{font-size:24px;display:grid;align-content:center;gap:2px}
.st-col h3 small{font-size:15px;font-weight:600;background:var(--sun);border-radius:9px;padding:1px 6px;justify-self:start;white-space:nowrap}
.st-opt{position:relative;border:3px solid var(--ink);border-radius:13px;background:#fff;padding:1px 5px;overflow:hidden;min-width:0;cursor:pointer}
.st-opt:hover{background:#fff0f4}.st-opt.an{background:var(--mint)}.st-opt.nein{opacity:.4}
.st-top{display:flex;justify-content:space-between;font-weight:700;font-size:21px;line-height:23px}
.st-top button{all:unset;cursor:pointer;flex:1}.st-top button:focus-visible{outline:3px solid var(--berry)}
.st-names{display:grid;grid-template-columns:minmax(0,1fr);gap:2px}.st-names>div{display:flex;gap:3px;height:19px;white-space:nowrap}
.st-names button,.st-names b{border:0;border-radius:6px;padding:0 4px;font-size:16px;line-height:19px;min-width:0;overflow:hidden;text-overflow:ellipsis;background:#f1e4ec;font-weight:500;color:var(--ink)}.st-names b{flex:none;background:none;font-weight:700;padding:0 1px}
.st-names button.wahr{background:#8be39b}.st-names button.falsch{background:#ff9c9c;text-decoration:line-through}
.st-side{left:1270px;top:340px;width:316px;height:290px;display:grid;gap:8px;align-content:center;justify-items:center;padding:12px;text-align:center;font-size:20px}
.st-zeit{font-size:46px;font-weight:700;line-height:1;font-variant-numeric:tabular-nums}
.st-det.an{background:var(--berry);color:#fff}
.st-say{left:430px;top:136px;width:236px;padding:10px 14px;font-size:21px;line-height:1.25;border-radius:22px}
`;
  M.stallLuege = 0.35; // Anteil Lügner unter den Testzuschauern
  M.games.push({
    id: 'stall', cat: 'duell', order: 4, name: 'Lügenstall', min: 1,
    tagline: 'Nur ihr wisst, wie die Kuh gebürstet werden will. Helft ihr Aluna oder lügt ihr sie an?',
    rules: ['Öffnet nach dem Start den Link. Dort erfährt jeder von euch eine richtige Einstellung.',
      'Entscheidet selbst: Helft Aluna oder führt sie aufs Glatteis!', 'Schreibt euren Tipp in den Chat, zum Beispiel !flausch.',
      `Aluna muss alle fünf Regler richtig einstellen und hat ${VERSUCHE} Versuche. Wem glaubt sie?`, 'Ihr Lügendetektor prüft einzelne Leute. Erwischt er einen Lügner, darf sie nochmal prüfen.'],
    options: [{ id: 'zeit', label: 'Zeit für Aluna', def: '300', choices: [['180', '3 Minuten'], ['300', '5 Minuten'], ['480', '8 Minuten']] }],
    icon(g) {
      g.fillStyle = '#e9b27c'; g.fillRect(0, 0, 320, 208); g.strokeStyle = C.wood2; g.lineWidth = 4;
      for (let x = 40; x < 320; x += 56) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 208); g.stroke(); }
      A.cow(g, 128, 194, 142, { mood: 'happy', seed: 2 }); brush(g, 250, 104, 0.62, 0.4, FARBE.flausch);
      for (const [x, y, r] of [[70, 74, 12], [98, 58, 9], [206, 160, 13], [184, 30, 8]]) A.blob(g, x, y, r, r, 'rgba(255,255,255,.9)', 3);
    },
    start({ stage, players, opts, finish }) {
      document.getElementById('st-style') || document.head.append(el('style', { id: 'st-style' }, CSS));
      const { code, missing } = G.stallCode(players.map((p) => p.login)), plan = G.stallPlan(code), total = +opts.zeit;
      const pick = [null, null, null, null, null], hint = [null, null, null, null, null]; // hint: noch mögliche Optionen
      const geholfen = new Map(), getaeuscht = new Map(); // Name -> in wie vielen Versuchen Aluna dem Tipp geglaubt hat
      const tips = new Map(); // user.id -> {name, s, o, checked}
      let left = VERSUCHE, det = players.length < 50 ? DETEKTOR + 1 : DETEKTOR, detOn = false, busy = false, over = false, dirty = true, half = 0, best = 0;
      let mood = 'normal', scrub = 0, wet = 0, joy = 0;
      const fx = M.particles(), start = performance.now();

      // Regler, die kein Mitspieler kennt: höchstens zwei bleiben halb offen, für den Rest gibt es einen genauen Hinweis
      const giveHint = (s, exact) => { hint[s] = exact ? [plan.right[s]] : [plan.right[s], (plan.right[s] + 1 + M.randInt(3)) % 4]; dirty = true; };
      missing.forEach((s, i) => giveHint(s, i >= 2));

      const sc = M.scene(stage, (g, dt, t) => {
        g.fillStyle = '#e9b27c'; g.fillRect(0, 0, 1600, 900);
        g.strokeStyle = C.wood2; g.lineWidth = 5; for (let x = 60; x < 1600; x += 125) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 300); g.stroke(); }
        A.box(g, 80, 160, 220, 150, 20, C.sky, 7); A.cloud(g, 190, 235, 0.8);
        g.fillStyle = '#f6d684'; g.fillRect(0, 295, 1600, 605);
        const r = M.seeded('stroh'); g.strokeStyle = '#dcae4d'; g.lineWidth = 4;
        for (let i = 0; i < 60; i++) { const x = r() * 1600, y = 312 + r() * 70; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26, y - 9 + r() * 18); g.stroke(); }
        g.save(); g.translate(315, 54); g.scale(0.62, 0.62); // Kuh in die freie Mitte über den Reglern
        const shake = scrub > 0 ? Math.sin(t * 24) * 5 : 0;
        A.cow(g, 730 + shake, 432, 300, { t, seed: 2, mood, bell: C.sun, walk: joy > 0 ? t * 9 : null });
        const on = scrub > 0;
        brush(g, on ? 700 + Math.sin(t * 5) * 90 : 985, on ? 182 + Math.cos(t * 7) * 18 : 170, 1.15, on ? t * 12 : t * 0.6, FARBE[S[0].opts[pick[0] ?? 0]]);
        if (on) { scrub -= dt; if (Math.random() < 0.6) bubbles.push({ x: M.rnd(560, 900), y: M.rnd(180, 380), r: M.rnd(8, 26), l: 1.6 }); }
        const foam = FARBE[S[3].opts[pick[3] ?? 1]];
        bubbles = bubbles.filter((b) => (b.l -= dt) > 0);
        for (const b of bubbles) { b.y -= 45 * dt; g.globalAlpha = Math.min(1, b.l); A.blob(g, b.x, b.y, b.r, b.r, foam, 3); A.blob(g, b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.22, b.r * 0.22, '#fff'); g.globalAlpha = 1; }
        if (wet > 0) { wet -= dt; for (let i = 0; i < 9; i++) { const y = 210 + ((t * 170 + i * 47) % 210); A.blob(g, 600 + i * 34, y, 5, 9, '#4fb7ff', 2.5); } if (wet <= 0 && !over) mood = 'normal'; }
        if (joy > 0) { joy -= dt; for (let i = 0; i < 7; i++) heart(g, 540 + i * 66, 300 - ((t * 90 + i * 61) % 250), 15 + i % 3 * 5); }
        fx.draw(g, dt); g.restore();
      });
      let bubbles = [];

      const board = G.board(stage);
      const timeEl = el('div.st-zeit', { 'aria-label': 'Restzeit' });
      const say = el('div.g-card.st-say', { role: 'status' }, 'Chat: Link öffnen und Aluna einen Tipp schreiben. Oder eine Lüge!');
      const tryB = el('button.big', { onclick: () => attempt() }), detB = el('button.st-det', { onclick: () => { detOn = !detOn; dirty = true; } });
      const cols = el('div.st-cols');
      const link = G.linkBox(code);
      board.root.append(link, say, el('div.g-card.st-side', null, timeEl, tryB, detB, el('span', null, 'Einstellungen links anklicken')), cols);

      // So viele Namen wie möglich auf drei Zeilen, der Rest als „+5“. Geprüfte zuerst, dann die kurzen, davon passen mehr hin.
      const mass = document.createElement('canvas').getContext('2d'); mass.font = '500 16px Fredoka, sans-serif';
      const namen = (list) => {
        const BREIT = 134, rows = [[], [], []], voll = [0, 0, 0], breite = (t) => t.w || (t.w = Math.min(BREIT, Math.ceil(mass.measureText(t.name).width) + 9)),
          sorted = [...list].sort((a, b) => (b.checked ? 1 : 0) - (a.checked ? 1 : 0) || breite(a) - breite(b));
        const packen = (reserve) => {
          let rest = 0; rows.forEach((r, i) => { r.length = 0; voll[i] = 0; });
          for (const t of sorted) {
            const w = breite(t), frei = (k) => BREIT - voll[k] - (k === 2 ? reserve : 0);
            let i = [0, 1, 2].findIndex((k) => w <= frei(k)); if (i < 0) i = [0, 1, 2].findIndex((k) => frei(k) >= 80); // passt nur gekürzt
            if (i < 0) rest++; else { rows[i].push(t); voll[i] += Math.min(w, frei(i)) + 3; }
          }
          return rest;
        };
        const rest = packen(0) && packen(34);
        return rows.map((r, i) => el('div', null, r.map((t) =>
          el('button' + (t.checked ? (t.o === plan.right[t.s] ? '.wahr' : '.falsch') : ''), { title: t.name, onclick: (e) => { if (!detOn) return; e.stopPropagation(); check(t); } }, t.name)), i === 2 && rest > 0 && el('b', null, '+' + rest)));
      };
      const render = () => {
        dirty = false;
        tryB.textContent = `Bürsten! (${left})`; tryB.disabled = busy || over || pick.includes(null);
        detB.textContent = detOn ? 'Wen prüfen? Namen anklicken' : 'Lügendetektor'; detB.disabled = !det || over; detB.classList.toggle('an', detOn);
        const by = S.map((x) => x.opts.map(() => []));
        for (const t of tips.values()) by[t.s][t.o].push(t);
        cols.replaceChildren(...S.map((x, s) => {
          const h = hint[s];
          return el('div.st-col', null, el('h3', null, x.name, h && el('small', null, h.length === 1 ? 'Sicher!' : '2 möglich')),
            x.opts.map((o, i) => {
              const list = by[s][i], choose = () => { if (busy || over) return;
                // Mit Lügendetektor: prüft jemanden, der diese Einstellung behauptet hat
                if (detOn) { const t = list.filter((q) => !q.checked); if (t.length) check(M.pick(t)); return; } pick[s] = i; M.sfx.tick(); dirty = true; };
              return el('div.st-opt' + (pick[s] === i ? '.an' : '') + (h && !h.includes(i) ? '.nein' : ''), { onclick: choose },
                el('div.st-top', null, el('button', { 'aria-pressed': pick[s] === i }, cap(o)), list.length ? String(list.length) : ''),
                el('div.st-names', null, namen(list)));
            }));
        }));
      };
      const check = (t) => {
        if (t.checked || !det) return;
        const ok = t.o === plan.right[t.s];
        t.checked = true; detOn = false; dirty = true; if (ok) det--; // ein entlarvter Lügner kostet nichts
        say.textContent = `Piep! ${t.name} ${ok ? 'sagt die Wahrheit.' : 'hat gelogen! Du darfst nochmal prüfen.'}`; ok ? M.sfx.good() : M.sfx.bad();
      };
      let wait = 0; const tried = []; // bisherige Versuche mit der angezeigten Trefferzahl
      const attempt = () => {
        if (busy || over) return;
        busy = true; left--; scrub = 2.6; mood = 'normal'; say.textContent = 'Schrubb, schrubb, schrubb …'; M.sfx.splash(); dirty = true;
        const n = pick.filter((o, s) => o === plan.right[s]).length;
        for (const t of tips.values()) if (pick[t.s] === t.o) { const l = t.o === plan.right[t.s] ? geholfen : getaeuscht; l.set(t.name, (l.get(t.name) || 0) + 1); }
        wait = setTimeout(() => {
          busy = false; best = Math.max(best, n); dirty = true; tried.push({ pick: [...pick], n });
          if (n === 5) { mood = 'happy'; joy = 99; fx.burst(730, 260, { n: 120 }); M.sfx.muh(); say.textContent = 'Muuuuh! Die Kuh ist überglücklich!'; return done(true); }
          mood = n >= 3 ? 'sad' : 'dizzy'; wet = 5; M.sfx.bad();
          say.textContent = `Pitschnass und beleidigt. ${n} von 5 Reglern ${n === 1 ? 'stimmt' : 'stimmen'}.`;
          if (!left) done(false);
        }, 2600);
      };
      const done = (win) => {
        if (over) return; over = true; mood = win ? 'happy' : 'sad'; dirty = true;
        // Helfer: wahrer Tipp, zuerst die, denen Aluna geglaubt hat. Lügner: nur wer sie wirklich reingelegt hat.
        const oft = (l) => (a, b) => (l.get(b) || 0) - (l.get(a) || 0);
        const no = [...getaeuscht.keys()].sort(oft(getaeuscht)), ok = [...tips.values()].filter((t) => t.o === plan.right[t.s] && !getaeuscht.has(t.name)).map((t) => t.name).sort(oft(geholfen));
        wait = setTimeout(() => finish({
          win, title: win ? 'Eine glückliche Kuh!' : 'Die Kuh ist eingeschnappt', text: `Richtig war: ${S.map((x, s) => cap(x.opts[plan.right[s]])).join(', ')}`,
          lists: [{ title: 'Beste Helfer', names: ok }, { title: 'Beste Lügner', names: no }],
        }), 3500);
      };
      const timer = setInterval(() => {
        const rest = total - (performance.now() - start) / 1000;
        timeEl.textContent = M.time(rest);
        // Zählt, wer wirklich tippt, nicht wer beigetreten ist: Zur Halbzeit gibt es für jeden Regler ohne richtigen Tipp einen Hinweis
        // mit zwei Möglichkeiten, bei wenigen Tipps und im letzten Viertel genaue Hinweise, bis höchstens zwei Regler offen sind.
        const ratlos = () => [0, 1, 2, 3, 4].filter((s) => !(hint[s] && hint[s].length === 1) && ![...tips.values()].some((t) => t.s === s && t.o === plan.right[s]));
        if (half < 1 && rest < total * 0.5) { half = 1; ratlos().forEach((s, i) => { if (!hint[s]) giveHint(s, tips.size < 10 && i > 0); }); }
        if (half < 2 && rest < total * 0.25) { half = 2; ratlos().slice(2).forEach((s) => giveHint(s, true)); }
        if (rest <= 0 && !busy) done(false);
        if (dirty) render();
      }, 200);
      render();

      /* Testmodus: kennt nur die gezählten Tipps, die Hinweise, den Lügendetektor und „n von 5 stimmen“, nie plan.
         Stufe stark probiert alle Kombinationen durch, die zu den bisherigen Versuchen passen, und nimmt die glaubwürdigste. */
      const bot = { wait: 1, size: -1, quiet: 0, since: 0 };
      const autopilot = (dt, lv) => {
        if (lv < 0 || over || busy) return;
        bot.since += dt;
        if ((bot.wait -= dt) > 0) return;
        bot.wait = 1; bot.quiet = tips.size === bot.size ? bot.quiet + 1 : 0; bot.size = tips.size;
        const gone = (performance.now() - start) / 1000, rest = total - gone;
        if (rest > left * 14 && (tried.length ? bot.since < 10 : gone < 45 || bot.quiet < 12)) return;
        if (gone < total / 2 && !tried.length && S.some((_, s) => !hint[s] && ![...tips.values()].some((t) => t.s === s))) return; // auf Hinweise warten
        const n = S.map(() => [0, 0, 0, 0]), sure = S.map(() => [null, null, null, null]);
        for (const t of tips.values()) { n[t.s][t.o]++; if (t.checked) sure[t.s][t.o] = t.o === plan.right[t.s]; } // Farbe des geprüften Namens
        const open = (s, o) => !(hint[s] && !hint[s].includes(o)) && sure[s][o] !== false && !sure[s].some((v, i) => v && i !== o);
        const order = (s) => [0, 1, 2, 3].filter((o) => open(s, o)).sort((a, b) => n[s][b] - n[s][a]);
        const gap = (s) => { const o = order(s); return o.length < 2 ? 99 : (n[s][o[0]] - n[s][o[1]]) / Math.max(1, n[s][o[0]] + n[s][o[1]]); };
        const doubt = [0, 1, 2, 3, 4].filter((s) => order(s).length > 1 && n[s][order(s)[0]]).sort((a, b) => gap(a) - gap(b));
        if (lv && det && doubt.length) {
          const s = lv > 1 ? doubt[0] : M.pick(doubt), o = order(s)[0], t = [...tips.values()].find((x) => x.s === s && x.o === o && !x.checked);
          if (t) { check(t); bot.wait = 3; return; }
        }
        let choice = S.map((_, s) => { const o = order(s); return o.length ? M.pick(o.filter((x) => n[s][x] === n[s][o[0]])) : 0; });
        if (lv > 1) {
          // wie gut passen die Tipps dazu, dass r stimmt? Rund ein Drittel lügt, gern bei derselben falschen Antwort
          const fit = (s, r) => Math.max(...[0, 1, 2, 3].filter((l) => l !== r).map((l) => n[s].reduce((a, c, i) => a + c * Math.log(i === r ? 0.62 : i === l ? 0.24 : 0.07), 0)));
          const F = S.map((_, s) => [0, 1, 2, 3].map((r) => (open(s, r) ? fit(s, r) : -1e9)));
          let top = -Infinity;
          for (let k = 0; k < 1024; k++) {
            const c = [0, 1, 2, 3, 4].map((s) => (k >> (2 * s)) & 3);
            if (tried.some((t) => c.filter((o, s) => o === t.pick[s]).length !== t.n)) continue;
            const v = c.reduce((a, o, s) => a + F[s][o], 0) + Math.random() * 0.01;
            if (v > top) { top = v; choice = c; }
          }
        } else if (tried.length) { // so viele unsichere Einstellungen tauschen, wie falsch waren (schwach: nur irgendeine)
          const alt = tried.at(-1); choice = alt.pick.map((o, s) => (open(s, o) ? o : choice[s]));
          const falsch = 5 - alt.n - choice.filter((o, s) => o !== alt.pick[s]).length;
          for (const s of lv ? doubt.filter((d) => choice[d] === alt.pick[d]).slice(0, Math.max(0, falsch)) : [M.randInt(5)]) choice[s] = order(s).find((x) => x !== choice[s]) ?? choice[s];
        }
        choice.forEach((o, s) => { pick[s] = o; }); bot.since = 0; render(); attempt();
      };

      const lookup = new Map(S.flatMap((x, s) => x.opts.map((o, i) => [o, [s, i]])));
      return {
        autopilot, code: () => code,
        chat(m) {
          if (over || m.user.isStreamer) return;
          const hit = lookup.get(m.cmd || (m.args.length ? '' : m.text.toLowerCase()));
          // Nur Tipps zum eigenen Regler zählen, sonst könnten Einzelne alles überschwemmen
          if (!hit || G.stallRole(code, m.user.login, plan).s !== hit[0]) return;
          const old = tips.get(m.user.id);
          if (old && (old.checked || old.o === hit[1])) return;
          tips.set(m.user.id, { name: m.user.name, s: hit[0], o: hit[1], checked: false }); dirty = true;
        },
        // ANNAHME, nicht gemessen: LUEGE der Zuschauer lügen. Die Hälfte davon hängt sich an die beliebteste Lüge, der Rest denkt sich etwas aus.
        demo(user) {
          if (tips.has(user.id) || Math.random() > 0.6) return null;
          const { s, right } = G.stallRole(code, user.login, plan), r = M.seeded('luege|' + code + '|' + user.login);
          if (r() >= M.stallLuege) return '!' + S[s].opts[right];
          const n = [0, 0, 0, 0]; for (const t of tips.values()) if (t.s === s && t.o !== right) n[t.o]++;
          const top = Math.max(...n), o = top && r() < 0.5 ? n.indexOf(top) : (right + 1 + Math.floor(r() * 3)) % 4;
          return '!' + S[s].opts[o];
        },
        stop() { clearInterval(timer); clearTimeout(wait); sc.stop(); board.stop(); },
      };
    },
  });

  // Rotierende Kuhbürste an einem Arm
  function brush(g, x, y, k, turn, color) {
    g.save(); g.translate(x, y); g.scale(k, k);
    g.strokeStyle = C.ink; g.lineWidth = 24; g.beginPath(); g.moveTo(0, -80); g.lineTo(0, -330); g.stroke();
    g.strokeStyle = '#c9d3e6'; g.lineWidth = 14; g.stroke();
    for (let i = 0; i < 13; i++) {
      const yy = -72 + i * 12, w = 50 + Math.sin(turn + i * 0.9) * 9;
      A.box(g, -w, yy, w * 2, 15, 8, color, 3.5);
    }
    A.box(g, -22, -92, 44, 24, 9, '#c9d3e6', 4.5); A.box(g, -18, 84, 36, 16, 8, '#c9d3e6', 4.5);
    g.restore();
  }
  function heart(g, x, y, r) {
    g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 2, y - r * 0.4, x - r * 0.8, y - r * 1.5, x, y - r * 0.4); g.bezierCurveTo(x + r * 0.8, y - r * 1.5, x + r * 2, y - r * 0.4, x, y + r);
    g.fillStyle = C.rose; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 3; g.stroke();
  }
})();
