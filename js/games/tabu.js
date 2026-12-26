/* Tabu-Falle: Aluna lockt den Chat dazu, ein geheimes Wort zu schreiben. Ihre Tabuwörter sind zugleich Hinweise für den Chat. */
(() => {
  'use strict';
  const M = window.MUH, { el, C } = M, A = M.art, G = M.geheim;
  const ZIEL = 3, DAUER = 240, TAKT = 30, FENSTER = 20, EINSPRUECHE = 2, TIPPS = 2;
  const CSS = `
.tb-words{left:60px;top:270px;width:1480px;display:grid;grid-template-columns:repeat(5,1fr);gap:20px}
.tb-w{height:150px;display:grid;place-items:center;text-align:center;border:4px solid var(--ink);border-radius:24px;background:var(--milk);font-size:36px;font-weight:700}
.tb-w.zu{background:var(--rose);color:var(--milk);font-size:64px;-webkit-text-stroke:7px var(--ink);paint-order:stroke fill}
.tb-w small{display:block;font-size:18px;font-weight:600}
.tb-w.neu{animation:tb .5s}@keyframes tb{0%{transform:rotateY(90deg)}}
.tb-alarm{left:50%;top:445px;transform:translateX(-50%);display:grid;gap:12px;justify-items:center;background:var(--sun);width:960px;text-align:center;z-index:3}
.tb-alarm h2{font-size:36px}
.tb-reveal{font-size:110px!important;color:var(--rose-dark)}
.tb-foot{left:60px;bottom:26px;right:60px;display:flex;justify-content:space-between;align-items:center;gap:20px}
`;
  const PLAUDER = ['Meinst du vielleicht {}?', 'Ich mag {}', 'Bei {} denke ich an Oma', 'hatte heute schon {} lol', '{}!'];

  M.games.push({
    id: 'tabu', cat: 'duell', order: 3, name: 'Tabu-Falle', noJoin: true,
    noJoinText: 'Alle im Chat spielen automatisch mit',
    tagline: 'Aluna lockt euch ein geheimes Wort aus der Nase.',
    rules: ['Aluna hat ein geheimes Wort. Schreibt es jemand im Chat, bekommt sie den Punkt.',
      'Alle 30 Sekunden erscheint ein Tabuwort. Aluna darf es nicht sagen, und für euch ist es ein Hinweis.',
      'Mit !rate und dem Wort könnt ihr raten, zweimal pro Runde.',
      'Aluna sagt ein Tabuwort? Schreibt !tabu.', `Wer zuerst ${ZIEL} Punkte hat, gewinnt.`],
    icon(g) {
      g.fillStyle = '#ffd3df'; g.fillRect(0, 0, 320, 208);
      A.box(g, 150, 26, 142, 92, 20, C.milk, 5); g.beginPath(); g.moveTo(166, 114); g.lineTo(140, 138); g.lineTo(196, 116); g.fillStyle = C.milk; g.fill(); g.strokeStyle = C.ink; g.stroke();
      A.label(g, '???', 221, 72, 50, C.rose, null);
      A.cowHead(g, 88, 128, 118, { mood: 'happy', tilt: -0.08 });
    },
    start({ stage, finish }) {
      document.getElementById('tb-style') || document.head.append(el('style', { id: 'tb-style' }, CSS));
      const fx = M.particles();
      let mood = 'normal', phase = 'setup', card = null, code = '', startAt = 0, dead = false;
      const score = { a: 0, c: 0 }, hooked = [], guessers = [];
      const active = new Set();
      let guesses = new Map(), right = new Set(), votes = new Map(), objections = EINSPRUECHE, alarm = null, muteUntil = 0, shown = 0, timeEl, tipEl, wordsEl;
      const sc = M.scene(stage, (g, dt, t) => {
        A.meadow(g, t, 330);
        A.cow(g, 800, 810, 250, { t, seed: 4, mood, bell: C.sun });
        fx.draw(g, dt);
      });
      const board = G.board(stage), root = board.root;
      const now = () => performance.now() / 1000;
      const show = (...kids) => root.replaceChildren(...kids.filter(Boolean));
      const openSecret = () => window.open('aluna.html', 'muh-geheim', 'width=440,height=720');

      /* ---------- Vorbereitung ---------- */
      const setup = () => {
        phase = 'setup';
        if (!G.canCrypt()) return show(el('div.g-card.g-center', null, el('h1', null, 'Hier geht das leider nicht'), el('p', null, 'Die Tabu-Falle braucht eine sichere Seite. Öffne sie über https.')));
        const a = el('input', { type: 'password', autocomplete: 'new-password', placeholder: 'Mindestens 8 Zeichen', 'aria-label': 'Passwort' });
        const b = el('input', { type: 'password', autocomplete: 'new-password', placeholder: 'Nochmal eingeben', 'aria-label': 'Passwort wiederholen' });
        const err = el('p.g-err', { role: 'alert' });
        show(el('form.g-card.g-center', { onsubmit: (e) => {
          e.preventDefault();
          if (a.value.length < 8) err.textContent = 'Das Passwort braucht mindestens 8 Zeichen.';
          else if (a.value !== b.value) err.textContent = 'Die beiden Eingaben sind verschieden.';
          else { G.setPassword(a.value); ready(); }
        } }, el('h1', null, 'Aluna, denk dir ein Passwort aus'),
        el('p', null, 'Nur damit lässt sich dein geheimes Wort anzeigen. Es bleibt in diesem Browser. Willst du die Karte am Handy sehen, gibst du es dort auch ein. Nimm keins, das du woanders benutzt.'),
        a, b, err, el('button.big', null, 'Speichern')));
        a.focus();
      };
      const ready = async () => {
        phase = 'warten'; mood = 'normal'; card = null;
        show(el('div.g-card.g-center', null, el('h1', null, 'Karte wird gemischt …')));
        // Code suchen, dessen Karte zuletzt nicht dran war
        const recent = M.store.get('tabu.recent', []); let idx = 0;
        for (let i = 0; i < 60; i++) { code = G.newCode('T'); idx = await G.tabuIndex(G.password(), code); if (!recent.includes(idx)) break; }
        if (dead) return;
        M.store.set('tabu.recent', [idx, ...recent].slice(0, 40));
        card = G.CARDS[idx]; G.announce(code);
        show(el('div.g-card.g-center', null, el('h1', null, 'Aluna, schau auf deine Karte'),
          el('p', null, 'Das Geheimfenster darf nicht im Stream zu sehen sein. Am Handy: aluna.html öffnen und diesen Code eingeben.'),
          el('p', { style: { fontSize: '80px', fontWeight: 700, lineHeight: 1 } }, code),
          el('div.g-row', null, el('button', { onclick: openSecret }, 'Geheimfenster öffnen'), el('button', { onclick: ready }, 'Andere Karte'), el('button', { onclick: setup }, 'Passwort ändern')),
          el('button.big', { onclick: begin }, 'Karte gesehen, Runde starten')), scoreEl());
      };
      const scoreEl = () => el('div.g-pill', { style: { left: '50%', top: '22px', transform: 'translateX(-50%)', fontSize: '34px' } }, `Aluna ${score.a} : ${score.c} Chat`);

      /* ---------- Runde ---------- */
      const begin = () => {
        phase = 'runde'; startAt = now(); shown = 0; guesses = new Map(); right = new Set(); votes = new Map(); objections = EINSPRUECHE; alarm = null; muteUntil = 0;
        timeEl = el('div.g-pill', { style: { right: '60px', top: '22px', fontSize: '34px' } });
        tipEl = el('span.g-pill', null, 'Noch keine Tipps');
        wordsEl = el('div.tb-words');
        show(scoreEl(), timeEl, el('div.g-pill', { style: { left: '60px', top: '22px' } }, 'Code ' + code),
          el('div.g-card', { style: { left: '50%', top: '104px', transform: 'translateX(-50%)', padding: '8px 40px', textAlign: 'center', width: '1100px' } },
            el('h2', { style: { fontSize: '44px' } }, 'Schreibt bloß nicht das geheime Wort!'), el('p', null, 'Diese Wörter darf Aluna nicht sagen. Sie verraten euch, worum es geht.')),
          wordsEl, el('div.tb-foot', null, tipEl, el('span.g-pill', null, 'Raten: !rate Wort'), el('span.g-pill', null, 'Aluna hat’s gesagt: !tabu')));
        tick();
      };
      const drawWords = () => wordsEl.replaceChildren(...card.tabu.map((w, i) => i < shown
        ? el('div.tb-w' + (i === shown - 1 ? '.neu' : ''), null, w) : el('div.tb-w.zu', null, el('div', null, '?'))));
      const tick = () => {
        if (phase !== 'runde') return;
        const t = now() - startAt, n = Math.min(5, 1 + Math.floor(t / TAKT));
        if (n !== shown) { shown = n; drawWords(); M.sfx.plop(); }
        timeEl.textContent = M.time(DAUER - t);
        if (alarm) {
          alarm.count.textContent = `Ohne Antwort zählt es in ${Math.max(0, Math.ceil(alarm.until - now()))} Sekunden`;
          if (now() > alarm.until) return end('c', 'Erwischt! Aluna hat ein Tabuwort gesagt.');
        }
        if (t >= DAUER && !alarm) end('c', 'Die Zeit ist um, niemand ist reingefallen.');
      };
      const timer = setInterval(tick, 250);

      const raise = (n) => {
        M.sfx.bad();
        const count = el('p');
        const box = el('div.g-card.tb-alarm', null, el('h2', null, 'Tabu! Hat Aluna ein verbotenes Wort gesagt?'), el('p', null, `${n} aus dem Chat haben es gemeldet.`), count,
          el('div.g-row', null, el('button.big', { onclick: () => end('c', 'Erwischt! Aluna hat ein Tabuwort gesagt.') }, 'Stimmt, ups'),
            objections > 0 && el('button', { onclick: () => { objections--; alarm = null; votes.clear(); muteUntil = now() + 25; box.remove(); } }, `Einspruch (noch ${objections})`)));
        alarm = { until: now() + 20, count }; root.append(box); tick();
      };
      const end = (who, text) => {
        if (phase !== 'runde') return;
        phase = 'ende'; score[who]++; alarm = null;
        mood = who === 'a' ? 'happy' : 'dizzy'; fx.burst(800, 640, { n: 70 }); who === 'a' ? M.sfx.muh() : M.sfx.good();
        const done = score.a >= ZIEL || score.c >= ZIEL;
        show(scoreEl(), el('div.g-card.g-center', { style: { top: '360px' } }, el('p', { style: { fontSize: '30px' } }, 'Das geheime Wort war'), el('h1.tb-reveal', null, card.word),
          el('p', { style: { fontSize: '32px', fontWeight: 600, overflowWrap: 'anywhere' } }, text), el('p', null, who === 'a' ? 'Punkt für Aluna' : 'Punkt für den Chat'),
          el('button.big', { onclick: done ? over : ready }, done ? 'Zum Ergebnis' : 'Nächste Karte')));
      };
      const over = () => finish({ win: score.a >= ZIEL, title: score.a >= ZIEL ? 'Alle in die Falle getappt!' : 'Der Chat war zu schlau!', text: `Endstand ${score.a} zu ${score.c}`,
        lists: [{ title: 'In die Falle getappt', names: hooked }, { title: 'Wort erraten', names: [...new Set(guessers)] }] });

      G.password() && G.canCrypt() ? ready() : setup();
      return {
        chat(m) {
          if (m.user.isStreamer) return;
          active.add(m.user.id);
          if (phase !== 'runde') return;
          const n = active.size;
          if (m.cmd === 'rate') {
            const used = guesses.get(m.user.id) || 0;
            if (!m.args.length || used >= TIPPS) return;
            guesses.set(m.user.id, used + 1);
            const sum = [...guesses.values()].reduce((a, b) => a + b, 0);
            tipEl.textContent = sum === 1 ? '1 Tipp abgegeben' : `${sum} Tipps abgegeben`;
            if (m.args.length === 1 && G.saysWord(m.args[0], card)) {
              right.add(m.user.name);
              // In großen Chats müssen mehrere richtig liegen, sonst gewinnt blindes Durchraten
              if (right.size >= M.clamp(Math.ceil(n / 20), 1, 15)) { guessers.push(...right); end('c', `Erraten von ${[...right].slice(0, 3).join(', ')}${right.size > 3 ? ' und weiteren' : ''}`); }
            }
          } else if (m.cmd === 'tabu') {
            if (alarm || now() < muteUntil) return;
            votes.set(m.user.id, now());
            for (const [id, at] of votes) if (now() - at > FENSTER) votes.delete(id);
            if (votes.size >= M.clamp(Math.ceil(n * 0.12), Math.min(2, n), 25)) raise(votes.size);
          } else if (m.text[0] !== '!' && G.saysWord(m.text, card)) {
            hooked.push(m.user.name); end('a', `${m.user.name} ist reingefallen: „${m.text.slice(0, 90)}“`);
          }
        },
        demo() {
          if (phase !== 'runde') return null;
          const r = Math.random(), w = G.CARDS[Math.floor(Math.random() * G.CARDS.length)].word;
          return r < 0.12 ? '!rate ' + w : r < 0.13 ? '!tabu' : r < 0.25 ? PLAUDER[Math.floor(Math.random() * PLAUDER.length)].replace('{}', w) : null;
        },
        stop() { dead = true; clearInterval(timer); sc.stop(); board.stop(); G.announce(''); },
      };
    },
  });
})();
