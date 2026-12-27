/* Doppelt gemuht: Der Chat kennt das Wort und gibt Tipps. Doppelte Tipps verpuffen, Aluna rät. */
(() => {
  'use strict';
  const M = window.MUH, { el, C } = M, A = M.art, G = M.geheim;
  const NOETIG = { 3: 2, 5: 4, 7: 5 }, ZEIGEN = 6, WISSEN = [20, 40, 75];
  const benutzt = new Set(); // damit sich bis zum Neuladen kein Wort wiederholt
  const CSS = `
.ei-clues{left:430px;width:750px;top:236px;height:404px;display:flex;flex-wrap:wrap;gap:14px;justify-content:center;align-content:center}
.ei-clue{font-size:36px;padding:6px 22px;border-radius:22px;background:var(--milk);animation:ei .35s backwards}
.ei-doppelt{left:430px;width:750px;top:236px;height:404px;display:flex;flex-wrap:wrap;gap:34px 40px;justify-content:center;align-content:center;pointer-events:none!important}
.ei-doppelt>div{position:relative;width:150px;height:84px;animation:ei-puff 2.2s both}
.ei-doppelt i{position:absolute;inset:0;border:4px solid var(--ink);border-radius:18px;background:#ffc2cf;display:grid;place-items:center;font:700 40px Fredoka,sans-serif;color:var(--rose-dark)}
.ei-doppelt i:first-child{animation:ei-links 2.2s both}.ei-doppelt i:nth-child(2){animation:ei-rechts 2.2s both}
.ei-doppelt b{position:absolute;left:50%;top:50%;translate:-50% -50%;rotate:-9deg;font-size:33px;padding:2px 14px;border:4px solid var(--ink);border-radius:14px;background:var(--sun);animation:ei-stempel 2.2s both}
@keyframes ei-links{0%,8%{transform:translateX(-46px) rotate(-8deg)}28%,100%{transform:translate(-7px,-5px) rotate(-3deg)}}
@keyframes ei-rechts{0%,8%{transform:translateX(46px) rotate(8deg)}28%,100%{transform:translate(7px,5px) rotate(4deg)}}
@keyframes ei-stempel{0%,28%{transform:scale(0)}36%{transform:scale(1.35)}43%,100%{transform:scale(1)}}
@keyframes ei-puff{0%{opacity:0;transform:scale(.6)}9%,84%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.7);filter:blur(9px)}}
@keyframes ei{from{transform:scale(.2) rotate(-12deg);opacity:0}}
.ei-guess{left:430px;width:750px;bottom:16px;display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:center;padding:14px 18px}
.ei-guess input{font-size:34px;width:380px}
.ei-stand{left:805px;top:138px;transform:translateX(-50%);font-size:28px}
.ei-schritte{left:430px;width:750px;bottom:14px;display:grid;grid-template-columns:repeat(3,1fr);gap:10px;text-align:center}
.ei-schritte>div{background:var(--milk);border:4px solid var(--ink);border-radius:20px;padding:6px 8px;font-size:20px;line-height:1.2}
.ei-schritte strong{display:block;font-size:32px;color:var(--rose-dark)}
.ei-word{font-size:84px!important;color:var(--rose-dark)}
`;
  M.games.push({
    id: 'einmal', cat: 'duell', order: 5, name: 'Doppelt gemuht', late: true, min: 0, offen: (m) => m.cmd === 'tipp',
    befehle: ['!tipp '],
    tagline: 'Gebt Aluna Tipps. Aber doppelte Tipps verpuffen!',
    rules: ['Aluna macht die Augen zu. Dann erscheint kurz das geheime Wort.', 'Schreibt ein einziges Wort als Tipp: !tipp Wort',
      'Schreiben zu viele dasselbe, verpufft der Tipp. Je mehr mitspielen, desto öfter darf ein Wort vorkommen.', 'Aluna rät mit zwei Versuchen pro Runde. Zum Sieg braucht sie 2 von 3, 4 von 5 oder 5 von 7 Wörtern.',
      'Aluna: Chat bitte ausblenden, sonst siehst du die Tipps zu früh.'],
    options: [{ id: 'zeit', label: 'Zeit für Tipps', def: '75', choices: [['45', '45 Sekunden'], ['75', '75 Sekunden'], ['120', '2 Minuten']] },
      { id: 'runden', label: 'Runden', def: '5', choices: [['3', '3 Runden'], ['5', '5 Runden'], ['7', '7 Runden']] }, M.vorlauf, M.merken(8, [5, 8, 12, 20, 30])],
    icon(g) {
      g.fillStyle = '#c9b6ff'; g.fillRect(0, 0, 320, 208);
      const tag = (x, y, w, rot, bad) => { g.save(); g.translate(x, y); g.rotate(rot); A.box(g, -w / 2, -21, w, 42, 13, bad ? '#ffc2cf' : C.milk, 4.5); A.box(g, -w / 2 + 18, -5, w - 36, 10, 5, bad ? C.rose : '#c9b9cb'); if (bad) { g.strokeStyle = C.ink; g.lineWidth = 6; g.beginPath(); g.moveTo(-w / 2 + 8, 14); g.lineTo(w / 2 - 8, -14); g.stroke(); } g.restore(); };
      tag(72, 46, 104, -0.1, true); tag(246, 42, 112, 0.09, true); tag(262, 104, 92, -0.06); tag(58, 108, 84, 0.08);
      A.cowHead(g, 160, 134, 112, {});
    },
    start({ stage, opts, finish }) {
      document.getElementById('ei-style') || document.head.append(el('style', { id: 'ei-style' }, CSS));
      const RUNDEN = +opts.runden || 5, noetig = NOETIG[RUNDEN];
      const VOR = +opts.vorlauf || 3, MERKEN = +opts.merken || 8;
      let frei = G.CARDS.filter((c) => !benutzt.has(c)); if (frei.length < RUNDEN) { benutzt.clear(); frei = G.CARDS; }
      const cards = M.shuffle(frei).slice(0, RUNDEN), dur = +opts.zeit;
      let round = 0, phase = 'bereit', clues = new Map(), points = 0, endAt = 0, mood = 'normal', tries = 2;
      const bot = { wait: 8, ask: null, said: [], know: null };
      let countEl, timeEl, limitEl; const helpers = new Map(), fx = M.particles();
      const sc = M.scene(stage, (g, dt, t) => {
        A.meadow(g, t, 330);
        if (phase !== 'raten') A.cow(g, 800, 780, 200, { t, aluna: true, seed: 6, mood, bell: C.mint });
        // Verdeckte Tipps liegen als Zettel auf der Wiese
        if (phase === 'sammeln') { const r = M.seeded('zettel' + round), n = Math.min(60, clues.size); for (let i = 0; i < n; i++) { const side = i % 2, x = side ? 960 + r() * 220 : 440 + r() * 220, y = 590 + r() * 180; g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 0.8); A.box(g, -34, -21, 68, 42, 9, C.milk, 4); A.label(g, '?', 0, 2, 27, C.rose, null); g.restore(); } }
        fx.draw(g, dt);
      });
      const board = G.board(stage), grenze = () => 1 + Math.floor(clues.size / 10);
      const schritt = (gross, klein) => el('div', null, el('strong', null, gross), klein);
      const wie = () => el('div.ei-schritte', null, schritt('Wort merken', '1. Es erscheint gleich'), schritt('!tipp Wort', '2. Aluna helfen'), schritt('Kreativ sein', '3. Zu Häufiges verpufft'));
      const show = (...k) => board.root.replaceChildren(el('div.g-pill.ei-stand', null, `Runde ${Math.min(round + 1, RUNDEN)} von ${RUNDEN}, ${points} geschafft`), ...k.filter(Boolean));

      const ready = () => {
        phase = 'bereit'; mood = 'normal';
        show(el('div.g-card.g-center', { style: { top: '385px' } }, el('h1', null, `Runde ${round + 1}`),
          el('p', null, 'Gleich erscheint hier das geheime Wort. Nur Aluna darf es nicht sehen!'),
          el('p', { style: { fontWeight: 600 } }, `Aluna: Blende den Chat aus, klick und mach die Augen ${VOR + 1 + MERKEN} Sekunden lang zu. Beim Muh darfst du wieder gucken.`),
          el('button.big', { onclick: augen }, 'Augen sind gleich zu')), wie());
      };
      const augen = () => {
        phase = 'augen'; let n = VOR; const gross = el('h1.ei-word', null, 'Augen zu!'), klein = el('p', { style: { fontSize: '40px', fontWeight: 700 } }, n);
        show(el('div.g-card.g-center', { style: { top: '400px' } }, gross, klein)); M.sfx.tick();
        const weiter = () => {
          if (phase !== 'augen') return; if (M.paused) { uhr = setTimeout(weiter, 500); return; }
          if (--n > 0) { klein.textContent = n; M.sfx.tick(); } else if (n === 0) { benutzt.add(cards[round]); gross.textContent = cards[round].word; klein.textContent = `Merkt es euch! (${MERKEN})`; } else if (n > -MERKEN) klein.textContent = `Merkt es euch! (${MERKEN + n})`; if (n <= -MERKEN) return collect();
          uhr = setTimeout(weiter, 1000);
        };
        uhr = setTimeout(weiter, 1000);
      };
      let uhr = 0;
      const collect = () => {
        phase = 'sammeln'; M.sfx.muh(); clues = new Map(); tries = 2; endAt = performance.now() + dur * 1000;
        countEl = el('strong', { style: { fontSize: '70px', lineHeight: 1 } }, '0'); timeEl = el('p', { style: { fontSize: '44px', fontWeight: 700 } });
        show(el('div.g-card.g-center', { style: { top: '370px', gap: '6px' } }, el('h1', null, 'Schreibt !tipp und ein Wort'), el('p', null, countEl, ' Tipps'), timeEl, limitEl = el('p', { style: { fontWeight: 600 } }),
          el('button', { onclick: reveal }, 'Schluss, zeig die Tipps')), wie());
        tick();
      };
      const tick = () => { if (phase !== 'sammeln') return; const s = (endAt - performance.now()) / 1000; timeEl.textContent = M.time(s); countEl.textContent = clues.size; const l = grenze(); limitEl.textContent = l === 1 ? 'Doppelte Tipps verpuffen' : `Mehr als ${l}-mal dasselbe Wort? Verpufft!`; if (s <= 0) reveal(); };
      const timer = setInterval(tick, 200);

      const reveal = () => {
        if (phase !== 'sammeln') return;
        phase = 'raten'; M.sfx.plop();
        const groups = new Map();
        for (const c of clues.values()) { const k = G.stem(c.text); if (!groups.has(k)) groups.set(k, { text: c.text, names: [] }); groups.get(k).names.push(c.name); }
        let limit = grenze();
        // In großen Chats lockern, bis wenigstens drei Tipps übrig sind, sonst gibt es nichts zu raten
        if (clues.size >= 8) { const sizes = [...groups.values()].map((x) => x.names.length).sort((a, b) => a - b); limit = Math.max(limit, sizes[Math.min(3, sizes.length - 1)]); }
        const ok = [...groups.values()].filter((x) => x.names.length <= limit), gone = groups.size - ok.length;
        // Von den erlaubten Tipps zuerst die, auf die mehrere gekommen sind: hält in großen Chats Unsinn draußen
        const list = M.shuffle(M.shuffle(ok).sort((a, b) => b.names.length - a.names.length).slice(0, ZEIGEN));
        const input = el('input', { placeholder: 'Dein Wort', 'aria-label': 'Dein Wort', autocomplete: 'off', spellcheck: false, maxLength: 40 }), msg = el('span', { role: 'status', style: { fontWeight: 600 } }, 'Zwei Versuche');
        // Doppelte Tipps knallen zusammen und verpuffen. Was darauf stand, darf Aluna nicht sehen.
        const doppelt = el('div.ei-doppelt', { 'aria-hidden': 'true' }, Array.from({ length: Math.min(gone, 6) }, (_, i) => el('div', { style: { animationDelay: i * 0.12 + 's' } }, el('i', null, '?'), el('i', null, '?'), el('b', null, limit > 1 ? 'Zu oft!' : 'Doppelt!'))));
        for (const x of doppelt.querySelectorAll('i,b')) x.style.animationDelay = x.parentNode.style.animationDelay;
        const pause = gone ? 2.2 + Math.min(gone, 6) * 0.12 : 0;
        if (gone) setTimeout(() => { doppelt.remove(); if (phase === 'raten') M.sfx.plop(); }, pause * 1000);
        show(gone && doppelt,
        el('div.ei-clues', null, list.length ? list.map((x, i) => el('button.ei-clue', { title: 'Klicken zum Ausblenden', style: { animationDelay: pause + i * 0.12 + 's' }, onclick: (e) => e.currentTarget.remove() }, x.text))
          : el('div.g-card', { style: { animation: 'ei .35s backwards', animationDelay: pause + 's' } }, 'Kein einziger Tipp hat überlebt. Viel Glück!')),
        el('form.ei-guess.g-card', { onsubmit: (e) => {
          e.preventDefault(); const v = input.value.trim(); if (!v) return;
          if (G.sameWord(v, cards[round])) return end(true, list);
          M.sfx.bad(); input.value = ''; input.focus();
          if (--tries <= 0) end(false, list); else msg.textContent = `„${v}“ ist es nicht. Noch ein Versuch!`;
        } }, input, el('button.big', null, 'Raten'), el('button', { type: 'button', onclick: () => end(false, list) }, 'Aufgeben'), msg));
        input.focus();
        bot.ask = { clues: list.map((x) => x.text), guess: (v) => { input.value = v; board.root.querySelector('.ei-guess').requestSubmit(); } };
      };
      const end = (won, list) => {
        phase = 'ende'; mood = won ? 'happy' : 'sad';
        if (won) { points++; M.sfx.good(); fx.burst(800, 600, { n: 90 }); for (const x of list) for (const n of x.names) helpers.set(n, (helpers.get(n) || 0) + 1); } else M.sfx.bad();
        const last = round + 1 >= RUNDEN, card = cards[round];
        show(el('div.g-card.g-center', { style: { top: '400px' } }, el('p', { style: { fontSize: '30px' } }, won ? 'Richtig!' : 'Leider nicht. Das Wort war'), el('h1.ei-word', null, card.word),
          el('button.big', { onclick: () => { round++; last ? over() : ready(); } }, last ? 'Zum Ergebnis' : 'Nächste Runde')));
      };
      const over = () => finish({ win: points >= noetig, title: `${points} von ${RUNDEN} Wörtern geschafft`, text: points >= noetig ? 'Aluna und der Chat denken wie eine Herde.' : `${noetig} hätten es sein müssen.`,
        lists: [{ title: 'Beste Tippgeber', names: [...helpers].sort((a, b) => b[1] - a[1]).map((x) => x[0]) }] });
      ready();

      /* Testmodus: sieht nur die Tipps, die überlebt haben, nie cards[round]. Als Wortschatz dient die offene Kartenliste
         (welche Begriffe zu welchem Wort passen), je nach Stufe zu WISSEN Prozent. Freie Einfälle versteht es nicht. */
      const autopilot = (dt, lv) => {
        if (lv < 0) return;
        if (bot.phase !== phase) { bot.phase = phase; bot.wait = { bereit: 8, raten: 4, ende: 4 }[phase] || 0; bot.said = []; }
        if ((bot.wait -= dt) > 0 || phase === 'sammeln') return;
        bot.wait = 3;
        if (phase !== 'raten') { const b = board.root.querySelector('button.big'); if (b) b.click(); return; }
        if (!bot.know || bot.lv !== lv) { bot.lv = lv; bot.know = G.CARDS.map((c) => ({ word: c.word, links: [...c.tabu, ...c.ideen].filter(() => Math.random() < WISSEN[lv] / 100).map(G.stem) })); }
        const seen = bot.ask.clues.map(G.stem);
        const rank = bot.know.filter((c) => !bot.said.includes(c.word)).map((c) => [c.links.filter((l) => seen.includes(l)).length + Math.random() * 0.5, c.word]).sort((a, b) => b[0] - a[0]);
        bot.said.push(rank[0][1]); bot.ask.guess(rank[0][1]);
      };

      return {
        autopilot,
        chat(m) {
          if (phase !== 'sammeln' || m.cmd !== 'tipp' || m.user.isStreamer || !m.args.length) return;
          const text = m.text.trim().split(/\s+/)[1];
          if (m.args.length > 1 || !/^[\p{L}\p{N}-]{2,20}$/u.test(text) || G.tooClose(text, cards[round])) return;
          clues.set(m.user.id, { name: m.user.name, text });
        },
        // Naheliegendes kommt oft, Ausgefallenes selten, manches passt gar nicht. Die meisten bleiben bei ihrem ersten Tipp.
        demo(user) {
          if (phase !== 'sammeln' || (clues.has(user.id) && Math.random() < 0.9)) return null;
          const c = Math.random() < 0.12 ? M.pick(G.CARDS) : cards[round], pool = [...c.tabu, ...c.ideen];
          return '!tipp ' + pool[Math.floor(Math.pow(Math.random(), 1.4) * pool.length)];
        },
        stop() { phase = 'aus'; clearTimeout(uhr); clearInterval(timer); sc.stop(); board.stop(); },
      };
    },
  });
})();
