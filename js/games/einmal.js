/* Nur Einmal: Der Chat kennt das Wort und gibt Tipps. Zu häufige Tipps fallen weg, Aluna rät. */
(() => {
  'use strict';
  const M = window.MUH, { el, C } = M, A = M.art, G = M.geheim;
  const RUNDEN = G.EINMAL_RUNDEN, NOETIG = 3, ZEIGEN = 12;
  const CSS = `
.ei-clues{left:90px;right:90px;top:210px;height:380px;display:flex;flex-wrap:wrap;gap:20px;justify-content:center;align-content:center}
.ei-clue{font-size:38px;padding:12px 30px;border-radius:22px;background:var(--milk);animation:ei .35s backwards}
.ei-clue small{font-size:20px;margin-left:8px;color:var(--rose-dark)}
@keyframes ei{from{transform:scale(.2) rotate(-12deg);opacity:0}}
.ei-guess{left:50%;bottom:34px;transform:translateX(-50%);display:flex;gap:16px;align-items:center;white-space:nowrap}
.ei-guess input{font-size:34px;width:430px}
.ei-word{font-size:100px!important;color:var(--rose-dark)}
`;
  M.games.push({
    id: 'einmal', cat: 'duell', order: 5, name: 'Nur Einmal', noJoin: true,
    noJoinText: 'Mitmachen könnt ihr über den Link, der nach dem Start erscheint',
    tagline: 'Gebt Aluna Tipps. Aber was zu viele schreiben, verschwindet!',
    rules: ['Öffnet den Link und gebt den Code ein. Dort steht das geheime Wort.', 'Schreibt ein einziges Wort als Tipp: !tipp Wort',
      'Haben zu viele denselben Tipp, fällt er weg. Seid kreativ!', `Aluna rät mit zwei Versuchen pro Runde. ${NOETIG} von ${RUNDEN} Wörtern muss sie schaffen.`,
      'Aluna: Chat bitte ausblenden, sonst siehst du die Tipps zu früh.'],
    options: [{ id: 'zeit', label: 'Zeit für Tipps', def: '75', choices: [['45', '45 Sekunden'], ['75', '75 Sekunden'], ['120', '2 Minuten']] }],
    icon(g) {
      g.fillStyle = '#c9b6ff'; g.fillRect(0, 0, 320, 208);
      const tag = (x, y, w, rot, bad) => { g.save(); g.translate(x, y); g.rotate(rot); A.box(g, -w / 2, -21, w, 42, 13, bad ? '#ffc2cf' : C.milk, 4.5); A.box(g, -w / 2 + 18, -5, w - 36, 10, 5, bad ? C.rose : '#c9b9cb'); if (bad) { g.strokeStyle = C.ink; g.lineWidth = 6; g.beginPath(); g.moveTo(-w / 2 + 8, 14); g.lineTo(w / 2 - 8, -14); g.stroke(); } g.restore(); };
      tag(72, 46, 104, -0.1, true); tag(246, 42, 112, 0.09, true); tag(262, 104, 92, -0.06); tag(58, 108, 84, 0.08);
      A.cowHead(g, 160, 134, 112, {});
    },
    start({ stage, opts, finish }) {
      document.getElementById('ei-style') || document.head.append(el('style', { id: 'ei-style' }, CSS));
      const code = G.newCode('E'), cards = G.einmalCards(code), dur = +opts.zeit;
      let round = 0, phase = 'bereit', clues = new Map(), bad = 0, points = 0, endAt = 0, mood = 'normal', tries = 2;
      let countEl, timeEl; const helpers = new Map(), fx = M.particles();
      const sc = M.scene(stage, (g, dt, t) => {
        A.meadow(g, t, 330);
        if (phase !== 'raten') A.cow(g, 800, 860, 260, { t, seed: 6, mood, bell: C.mint });
        // Verdeckte Tipps liegen als Zettel auf der Wiese
        if (phase === 'sammeln') { const r = M.seeded('zettel' + round), n = Math.min(60, clues.size); for (let i = 0; i < n; i++) { const side = i % 2, x = side ? 1010 + r() * 500 : 90 + r() * 500, y = 520 + r() * 330; g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 0.8); A.box(g, -34, -21, 68, 42, 9, C.milk, 4); A.label(g, '?', 0, 2, 27, C.rose, null); g.restore(); } }
        fx.draw(g, dt);
      });
      const board = G.board(stage), link = G.linkBox(code); Object.assign(link.style, { left: '24px', top: '14px' });
      const show = (...k) => board.root.replaceChildren(link, el('div.g-pill', { style: { right: '24px', top: '16px', fontSize: '30px' } }, `Runde ${Math.min(round + 1, RUNDEN)} von ${RUNDEN}, ${points} geschafft`), ...k.filter(Boolean));

      const ready = () => {
        phase = 'bereit'; mood = 'normal';
        show(el('div.g-card.g-center', { style: { top: '340px' } }, el('h1', null, `Runde ${round + 1}`),
          el('p', null, 'Chat: Link öffnen, Code eingeben und die Runde auswählen.'),
          el('p', { style: { fontWeight: 600 } }, 'Aluna: Jetzt den Chat ausblenden und nicht auf den Link schauen!'),
          el('button.big', { onclick: collect }, 'Tipps sammeln')));
      };
      const collect = () => {
        phase = 'sammeln'; clues = new Map(); bad = 0; tries = 2; endAt = performance.now() + dur * 1000;
        countEl = el('strong', { style: { fontSize: '70px', lineHeight: 1 } }, '0'); timeEl = el('p', { style: { fontSize: '44px', fontWeight: 700 } });
        show(el('div.g-card.g-center', { style: { top: '300px', width: '860px', gap: '10px' } }, el('h1', null, 'Schreibt !tipp und ein Wort'), el('p', null, countEl, ' Tipps'), timeEl,
          el('button', { onclick: reveal }, 'Schluss, zeig die Tipps')));
        tick();
      };
      const tick = () => { if (phase !== 'sammeln') return; const s = (endAt - performance.now()) / 1000; timeEl.textContent = M.time(s); countEl.textContent = clues.size; if (s <= 0) reveal(); };
      const timer = setInterval(tick, 200);

      const reveal = () => {
        if (phase !== 'sammeln') return;
        phase = 'raten'; M.sfx.plop();
        const groups = new Map();
        for (const c of clues.values()) { const k = G.stem(c.text); if (!groups.has(k)) groups.set(k, { text: c.text, names: [] }); groups.get(k).names.push(c.name); }
        let limit = 1 + Math.floor(clues.size / 30);
        // In großen Chats lockern, bis wenigstens drei Tipps übrig sind, sonst gibt es nichts zu raten
        if (clues.size >= 20) { const sizes = [...groups.values()].map((x) => x.names.length).sort((a, b) => a - b); limit = Math.max(limit, sizes[Math.min(2, sizes.length - 1)]); }
        const ok = [...groups.values()].filter((x) => x.names.length <= limit), gone = groups.size - ok.length;
        const list = M.shuffle(ok).slice(0, ZEIGEN);
        const input = el('input', { placeholder: 'Dein Wort', 'aria-label': 'Dein Wort', autocomplete: 'off', spellcheck: false, maxLength: 40 }), msg = el('span', { role: 'status', style: { fontWeight: 600 } }, 'Zwei Versuche');
        show(el('div.g-pill', { style: { left: '50%', top: '116px', transform: 'translateX(-50%)' } },
          `${gone} ${gone === 1 ? 'Tipp war' : 'Tipps waren'} zu beliebt (erlaubt: ${limit}×)${bad ? `, ${bad} ungültig` : ''}`),
        el('div.ei-clues', null, list.length ? list.map((x, i) => el('button.ei-clue', { title: 'Klicken zum Ausblenden', style: { animationDelay: i * 0.12 + 's' }, onclick: (e) => e.currentTarget.remove() }, x.text, x.names.length > 1 && el('small', null, x.names.length + '×')))
          : el('div.g-card', null, 'Kein einziger Tipp hat überlebt. Viel Glück!')),
        el('form.ei-guess.g-card', { onsubmit: (e) => {
          e.preventDefault(); const v = input.value.trim(); if (!v) return;
          if (G.sameWord(v, cards[round])) return end(true, list);
          M.sfx.bad(); input.value = ''; input.focus();
          if (--tries <= 0) end(false, list); else msg.textContent = `„${v}“ ist es nicht. Noch ein Versuch!`;
        } }, el('span', null, 'Ich glaube, es ist'), input, el('button.big', null, 'Raten'), el('button', { type: 'button', onclick: () => end(false, list) }, 'Aufgeben'), msg));
        input.focus();
      };
      const end = (won, list) => {
        phase = 'ende'; mood = won ? 'happy' : 'sad';
        if (won) { points++; M.sfx.good(); fx.burst(800, 600, { n: 90 }); for (const x of list) for (const n of x.names) helpers.set(n, (helpers.get(n) || 0) + 1); } else M.sfx.bad();
        const last = round + 1 >= RUNDEN, card = cards[round];
        show(el('div.g-card.g-center', { style: { top: '340px' } }, el('p', { style: { fontSize: '30px' } }, won ? 'Richtig!' : 'Leider nicht. Das Wort war'), el('h1.ei-word', null, card.word),
          el('button.big', { onclick: () => { round++; last ? over() : ready(); } }, last ? 'Zum Ergebnis' : 'Nächste Runde')));
      };
      const over = () => finish({ win: points >= NOETIG, title: `${points} von ${RUNDEN} Wörtern geschafft`, text: points >= NOETIG ? 'Aluna und der Chat denken wie eine Herde.' : `${NOETIG} hätten es sein müssen.`,
        lists: [{ title: 'Beste Tippgeber', names: [...helpers].sort((a, b) => b[1] - a[1]).map((x) => x[0]) }] });
      ready();

      return {
        chat(m) {
          if (phase !== 'sammeln' || m.cmd !== 'tipp' || m.user.isStreamer || !m.args.length) return;
          const text = m.text.trim().split(/\s+/)[1];
          if (m.args.length > 1 || !/^[\p{L}\p{N}-]{2,20}$/u.test(text) || G.tooClose(text, cards[round])) { bad++; return; }
          clues.set(m.user.id, { name: m.user.name, text });
        },
        demo() {
          if (phase !== 'sammeln') return null;
          const pool = Math.random() < 0.6 ? cards[round].tabu : G.CARDS[Math.floor(Math.random() * G.CARDS.length)].tabu;
          return '!tipp ' + pool[Math.floor(Math.random() * pool.length)];
        },
        stop() { clearInterval(timer); sc.stop(); board.stop(); },
      };
    },
  });
})();
