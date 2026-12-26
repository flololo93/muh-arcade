/* Lügenstall: Nur der Chat weiß, wie die Kuhbürste eingestellt gehört. Manche lügen. */
(() => {
  'use strict';
  const M = window.MUH, { el, C } = M, A = M.art, G = M.geheim, S = G.STALL;
  const VERSUCHE = 3, DETEKTOR = 2;
  const FARBE = { flausch: '#ff9fc4', borste: '#d9975b', noppen: '#a98bff', schwamm: '#ffd84d', erdbeer: '#ffc2d4', vanille: '#fff3c4', minze: '#c4f5e4', mango: '#ffdca3' };
  const cap = (w) => w[0].toUpperCase() + w.slice(1);
  const CSS = `
/* Fünf Zeilen mit je vier Einstellungen, alles in MUH.frei.mitte; Knöpfe in MUH.frei.rechts */
.st-cols{left:430px;top:436px;width:752px;height:440px;display:grid;grid-template-rows:repeat(5,1fr);gap:6px}
.st-col{background:var(--milk);border:4px solid var(--ink);border-radius:18px;padding:4px 6px 4px 10px;display:grid;grid-template-columns:112px repeat(4,minmax(0,1fr));gap:6px;min-width:0}
.st-col h3{font-size:24px;display:grid;align-content:center;gap:2px}
.st-col h3 small{font-size:15px;font-weight:600;background:var(--sun);border-radius:9px;padding:1px 6px;justify-self:start;white-space:nowrap}
.st-opt{position:relative;border:3px solid var(--ink);border-radius:13px;background:#fff;padding:1px 8px;overflow:hidden;min-width:0;cursor:pointer;display:flex;flex-direction:column;justify-content:center}
.st-opt:hover{background:#fff0f4}.st-opt.an{background:var(--mint)}.st-opt.nein{opacity:.4}
.st-top{display:flex;justify-content:space-between;font-weight:700;font-size:23px;line-height:1.1}
.st-top button{all:unset;cursor:pointer;flex:1}.st-top button:focus-visible{outline:3px solid var(--berry)}
.st-names{display:flex;gap:4px;overflow:hidden;white-space:nowrap;height:25px}
.st-names button{border:2px solid var(--ink);border-radius:8px;padding:0 5px;font-size:16px;line-height:19px;max-width:100%;overflow:hidden;text-overflow:ellipsis;flex:0 1 auto;min-width:44px;background:#fff;font-weight:500}
.st-names button.wahr{background:#8be39b}.st-names button.falsch{background:#ff9c9c;text-decoration:line-through}
.st-side{left:1270px;top:340px;width:316px;height:290px;display:grid;gap:8px;align-content:center;justify-items:center;padding:12px;text-align:center;font-size:20px}
.st-zeit{font-size:46px;font-weight:700;line-height:1;font-variant-numeric:tabular-nums}
.st-det.an{background:var(--berry);color:#fff}
.st-say{left:430px;top:136px;width:236px;padding:12px 16px;font-size:23px;line-height:1.25;border-radius:22px}
`;
  M.games.push({
    id: 'stall', cat: 'duell', order: 4, name: 'Lügenstall', min: 1,
    tagline: 'Nur ihr wisst, wie die Kuh gebürstet werden will. Aber wer sagt die Wahrheit?',
    rules: ['Öffnet nach dem Start den Link und gebt Code und Twitch-Namen ein. Dort steht euer Geheimnis.',
      'Manche sollen Aluna helfen, andere sollen sie anlügen.', 'Schreibt euren Tipp in den Chat, zum Beispiel !flausch.',
      `Aluna hat ${VERSUCHE} Versuche, alle fünf Regler richtig einzustellen.`, `Ihr Lügendetektor prüft ${DETEKTOR} Tipps.`],
    options: [{ id: 'zeit', label: 'Zeit', def: '300', choices: [['180', '3 Minuten'], ['300', '5 Minuten'], ['480', '8 Minuten']] }],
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
      const tips = new Map(); // user.id -> {name, s, o, checked}
      let left = VERSUCHE, det = DETEKTOR, detOn = false, busy = false, over = false, dirty = true, half = 0, best = 0;
      let mood = 'normal', scrub = 0, wet = 0, joy = 0;
      const fx = M.particles(), start = performance.now();

      // Regler, die kein ehrlicher Mitspieler kennt: höchstens zwei bleiben halb offen, der Rest steht auf dem Zettel
      const giveHint = (s, exact) => { hint[s] = exact ? [plan.right[s]] : [plan.right[s], (plan.right[s] + 1 + M.randInt(3)) % 4]; dirty = true; };
      missing.forEach((s, i) => giveHint(s, i >= 2));

      const sc = M.scene(stage, (g, dt, t) => {
        g.fillStyle = '#e9b27c'; g.fillRect(0, 0, 1600, 900);
        g.strokeStyle = C.wood2; g.lineWidth = 5; for (let x = 60; x < 1600; x += 125) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 370); g.stroke(); }
        A.box(g, 80, 160, 220, 150, 20, C.sky, 7); A.cloud(g, 190, 235, 0.8);
        g.fillStyle = '#f6d684'; g.fillRect(0, 365, 1600, 535);
        const r = M.seeded('stroh'); g.strokeStyle = '#dcae4d'; g.lineWidth = 4;
        for (let i = 0; i < 60; i++) { const x = r() * 1600, y = 380 + r() * 70; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26, y - 9 + r() * 18); g.stroke(); }
        g.save(); g.translate(130, 0); // Kuh in die freie Mitte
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
      const say = el('div.g-card.st-say', { role: 'status' }, 'Chat: Link öffnen, Code eingeben, dann Tipp schreiben!');
      const tryB = el('button.big', { onclick: () => attempt() }), detB = el('button.st-det', { onclick: () => { detOn = !detOn; dirty = true; } });
      const cols = el('div.st-cols');
      const link = G.linkBox(code);
      board.root.append(link, say, el('div.g-card.st-side', null, timeEl, tryB, detB, el('span', null, 'Einstellungen links anklicken')), cols);

      const render = () => {
        dirty = false;
        tryB.textContent = `Bürsten! (${left})`; tryB.disabled = busy || over || pick.includes(null);
        detB.textContent = detOn ? 'Jetzt ein Feld anklicken' : `Lügendetektor (${det})`; detB.disabled = !det || over; detB.classList.toggle('an', detOn);
        const by = S.map((x) => x.opts.map(() => []));
        for (const t of tips.values()) by[t.s][t.o].push(t);
        cols.replaceChildren(...S.map((x, s) => {
          const h = hint[s];
          return el('div.st-col', null, el('h3', null, x.name, h && el('small', null, h.length === 1 ? 'Zettel: ' + cap(x.opts[h[0]]) : 'Zettel: 2 möglich')),
            x.opts.map((o, i) => {
              const list = by[s][i], choose = () => { if (busy || over) return;
                // Mit Lügendetektor: prüft jemanden, der diese Einstellung behauptet hat
                if (detOn) { const t = list.filter((q) => !q.checked); if (t.length) check(M.pick(t)); return; } pick[s] = i; M.sfx.tick(); dirty = true; };
              return el('div.st-opt' + (pick[s] === i ? '.an' : '') + (h && !h.includes(i) ? '.nein' : ''), { onclick: choose },
                el('div.st-top', null, el('button', { 'aria-pressed': pick[s] === i }, cap(o)), list.length ? String(list.length) : ''),
                el('div.st-names', null, [...list].sort((a, b) => (b.checked ? 1 : 0) - (a.checked ? 1 : 0)).slice(0, 2).map((t) =>
                  el('button' + (t.checked ? (t.o === plan.right[t.s] ? '.wahr' : '.falsch') : ''), { title: t.name, onclick: (e) => { if (!detOn) return; e.stopPropagation(); check(t); } }, t.name))));
            }));
        }));
      };
      const check = (t) => {
        if (t.checked || !det) return;
        t.checked = true; det--; detOn = false; dirty = true;
        const ok = t.o === plan.right[t.s];
        say.textContent = `Piep! ${t.name} ${ok ? 'sagt die Wahrheit.' : 'hat gelogen!'}`; ok ? M.sfx.good() : M.sfx.bad();
      };
      let wait = 0; const tried = []; // bisherige Versuche mit der angezeigten Trefferzahl
      const attempt = () => {
        if (busy || over) return;
        busy = true; left--; scrub = 2.6; mood = 'normal'; say.textContent = 'Schrubb, schrubb, schrubb …'; M.sfx.splash(); dirty = true;
        const n = pick.filter((o, s) => o === plan.right[s]).length;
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
        const all = [...tips.values()], ok = all.filter((t) => t.o === plan.right[t.s]), no = all.filter((t) => t.o !== plan.right[t.s]);
        wait = setTimeout(() => finish({
          win, title: win ? 'Eine glückliche Kuh!' : 'Die Kuh ist eingeschnappt', text: `Richtig war: ${S.map((x, s) => cap(x.opts[plan.right[s]])).join(', ')}`,
          lists: [{ title: 'Haben geholfen', names: ok.map((t) => t.name) }, { title: 'Haben geschwindelt', names: no.map((t) => t.name) }],
        }), 3500);
      };
      const timer = setInterval(() => {
        const rest = total - (performance.now() - start) / 1000;
        timeEl.textContent = M.time(rest);
        // Zählt, wer wirklich tippt, nicht wer beigetreten ist: Zur Halbzeit gibt es für jeden Regler ohne richtigen Tipp einen Zettel
        // mit zwei Möglichkeiten, im letzten Viertel genaue Zettel, bis höchstens zwei Regler offen sind.
        const ratlos = () => [0, 1, 2, 3, 4].filter((s) => !(hint[s] && hint[s].length === 1) && ![...tips.values()].some((t) => t.s === s && t.o === plan.right[s]));
        if (half < 1 && rest < total * 0.5) { half = 1; ratlos().forEach((s, i) => { if (!hint[s]) giveHint(s, tips.size < 10 && i > 1); }); }
        if (half < 2 && rest < total * 0.25) { half = 2; ratlos().slice(2).forEach((s) => giveHint(s, true)); }
        if (rest <= 0 && !busy) done(false);
        if (dirty) render();
      }, 200);
      render();

      /* Testmodus: kennt nur die gezählten Tipps, die Zettel, den Lügendetektor und „n von 5 stimmen“, nie plan oder Rollen.
         Stufe stark rechnet mit den bekannten Spielregeln: wenige lügen, bei einem Regler lügen viele dasselbe. */
      const bot = { wait: 1, size: -1, quiet: 0, since: 0 };
      const autopilot = (dt, lv) => {
        if (lv < 0 || over || busy) return;
        bot.since += dt;
        if ((bot.wait -= dt) > 0) return;
        bot.wait = 1; bot.quiet = tips.size === bot.size ? bot.quiet + 1 : 0; bot.size = tips.size;
        const gone = (performance.now() - start) / 1000, rest = total - gone;
        if (rest > left * 14 && (tried.length ? bot.since < 10 : gone < 45 || bot.quiet < 12)) return;
        if (gone < total / 2 && !tried.length && S.some((_, s) => !hint[s] && ![...tips.values()].some((t) => t.s === s))) return; // auf Zettel warten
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
          const fit = (s, r, q) => Math.max(...[0, 1, 2, 3].filter((l) => l !== r).map((l) => n[s].reduce((a, c, i) => a + c * Math.log(i === r ? 1 - q : i === l ? q * 0.8 : q * 0.1), 0)));
          const F = S.map((_, s) => [0, 1, 2, 3].map((r) => (open(s, r) ? [fit(s, r, G.LUEGE[0]), fit(s, r, G.LUEGE[1])] : [-1e9, -1e9])));
          let top = -Infinity;
          for (let k = 0; k < 1024; k++) {
            const c = [0, 1, 2, 3, 4].map((s) => (k >> (2 * s)) & 3);
            if (tried.some((t) => c.filter((o, s) => o === t.pick[s]).length !== t.n)) continue;
            const v = Math.max(...[0, 1, 2, 3, 4].map((p) => c.reduce((a, o, s) => a + F[s][o][s === p ? 1 : 0], 0))) + Math.random() * 0.01;
            if (v > top) { top = v; choice = c; }
          }
        } else if (tried.length) { // eine unsichere Einstellung tauschen
          const s = lv ? doubt[(tried.length - 1) % Math.max(1, doubt.length)] ?? M.randInt(5) : M.randInt(5), o = order(s);
          choice = [...tried.at(-1).pick]; choice[s] = o.find((x) => x !== choice[s]) ?? choice[s];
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
        demo(user) { const r = G.stallRole(code, user.login, plan); return !tips.has(user.id) && Math.random() < 0.6 ? '!' + S[r.s].opts[r.liar ? r.lie : r.right] : null; },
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
