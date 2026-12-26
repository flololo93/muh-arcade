/* Tabu-Falle: Aluna bringt den Chat dazu, ein geheimes Wort zu schreiben. Ihre Tabu-Wörter sind zugleich Hinweise für den Chat. */
(() => {
  'use strict';
  const M = window.MUH, { el, C } = M, A = M.art, G = M.geheim;
  const ZIEL = 3, DAUER = 240, TAKT = 30, FENSTER = 20, TIPPS = 2, AKTIV = 180;
  const CSS = `
.tb-words{left:430px;top:262px;width:750px;display:flex;flex-wrap:wrap;justify-content:center;gap:12px}
.tb-w{width:240px;height:96px;display:grid;place-items:center;text-align:center;border:4px solid var(--ink);border-radius:24px;background:var(--milk);font-size:33px;font-weight:700}
.tb-w.zu{background:var(--rose);color:var(--milk);font-size:54px;-webkit-text-stroke:7px var(--ink);paint-order:stroke fill}
.tb-w small{display:block;font-size:18px;font-weight:600}
.tb-w.neu{animation:tb .5s}@keyframes tb{0%{transform:rotateY(90deg)}}
.tb-alarm{left:430px;top:476px;display:grid;gap:12px;justify-items:center;background:var(--sun);width:750px;text-align:center;z-index:3}
.tb-alarm h2{font-size:32px}
.tb-reveal{font-size:84px!important;color:var(--rose-dark)}
.tb-foot{left:430px;width:750px;bottom:16px;display:grid;grid-template-columns:repeat(3,1fr);gap:10px;text-align:center}
.tb-foot>div{background:var(--milk);border:4px solid var(--ink);border-radius:20px;padding:6px 8px;font-size:20px;line-height:1.2}
.tb-foot strong{display:block;font-size:32px;color:var(--rose-dark)}
.tb-kopf{left:430px;top:136px;width:750px;padding:8px 14px;text-align:center;font-size:23px;line-height:1.25}.tb-kopf h2{font-size:34px}
.tb-seiten{display:grid;grid-template-columns:1fr 1fr;gap:14px;text-align:left;font-size:23px;line-height:1.25}
.tb-seiten>div{border:3px solid var(--ink);border-radius:20px;padding:10px 16px;background:#ffe3ec}.tb-seiten>div+div{background:#dff5ff}
.tb-seiten h2{font-size:30px}.tb-seiten p+p{margin-top:8px}.tb-seiten b{color:var(--rose-dark)}
.tb-punkt{font-size:36px;font-weight:700;border:4px solid var(--ink);border-radius:20px;padding:8px 22px;line-height:1.15;overflow-wrap:anywhere;max-width:100%;background:#bfe9ff}.tb-punkt.a{background:#ffc4d6}
.tb-auf{left:805px;top:480px;transform:translateX(-50%);z-index:2}
`;
  const benutzt = new Set(); // Wörter seit dem Laden der Seite, damit sich keins wiederholt. Wird nirgends gespeichert.
  const PLAUDER = ['Meinst du vielleicht {}?', 'Ich mag {}', 'Bei {} denke ich an Oma', 'hatte heute schon {} lol', '{}!'];

  M.games.push({
    id: 'tabu', cat: 'duell', order: 3, name: 'Tabu-Falle', late: true, min: 0,
    befehle: ['!rate ', '!tabu'],
    tagline: 'Aluna entlockt euch ein geheimes Wort',
    rules: ['Tretet mit !muh bei, auch mitten in der Runde.',
      'Aluna plaudert mit euch über ein geheimes Wort. Schreibt es jemand von euch, bekommt sie den Punkt.',
      'Ihr bekommt den Punkt, wenn ihr das Wort mit !rate erratet oder die Zeit abläuft.',
      'Die Tabu-Wörter darf Aluna nicht sagen. Tut sie es doch, schreibt !tabu und der Punkt gehört euch.',
      `Wer zuerst ${ZIEL} Punkte hat, gewinnt.`],
    icon(g) {
      g.fillStyle = '#ffd3df'; g.fillRect(0, 0, 320, 208);
      A.box(g, 150, 26, 142, 92, 20, C.milk, 5); g.beginPath(); g.moveTo(166, 114); g.lineTo(140, 138); g.lineTo(196, 116); g.fillStyle = C.milk; g.fill(); g.strokeStyle = C.ink; g.stroke();
      A.label(g, '???', 221, 72, 50, C.rose, null);
      A.cowHead(g, 88, 128, 118, { mood: 'happy', tilt: -0.08 });
    },
    start({ stage, players, finish, keyword = 'muh', alles = false }) {
      document.getElementById('tb-style') || document.head.append(el('style', { id: 'tb-style' }, CSS));
      const fx = M.particles();
      let mood = 'normal', phase = 'vorher', card = null, runde = 0, startAt = 0, dead = false;
      const score = { a: 0, c: 0 }, hooked = [], guessers = [];
      const active = new Map(players.map((p) => [p.id, performance.now() / 1000])); // Mitspieler -> letzte Nachricht
      const neu = new Set(); // mit ihrer ersten Nachricht beigetreten, die zählt noch nicht
      // Schwellen richten sich danach, wer in den letzten Minuten wirklich geschrieben hat
      const aktive = () => { const t = now(); let n = 0; for (const at of active.values()) if (t - at < AKTIV) n++; return Math.max(1, n); };
      let guesses = new Map(), right = new Set(), votes = new Map(), alarm = null, muteUntil = 0, shown = 0, timeEl, rateEl, wordsEl, aufB;
      const sc = M.scene(stage, (g, dt, t) => {
        A.meadow(g, t, 330);
        A.cow(g, 800, 735, 230, { t, seed: 4, mood, bell: C.sun });
        fx.draw(g, dt);
      });
      const bot = { wait: 3, line: 0 }; let botAn = false;
      const board = G.board(stage), root = board.root;
      const now = () => performance.now() / 1000;
      const show = (...kids) => root.replaceChildren(...kids.filter(Boolean));
      // Das Wort geht nur an Alunas Fenster, und erst wenn sie dort bestätigt hat, dass es auf dem anderen Monitor liegt
      const zeigen = () => G.fenster.zeige(card && { word: card.word, tabu: card.tabu, shown: phase === 'runde' ? Math.max(1, shown) : 1 });
      const noetig = () => M.clamp(Math.ceil(aktive() / 20), 1, 15); // in großen Chats müssen mehrere richtig raten

      /* ---------- Vor der Runde ---------- */
      let startB = null, holB = null, infoEl = null;
      const ready = () => {
        phase = 'vorher'; mood = 'normal'; runde++; neueKarte();
        startB = el('button.big', { onclick: begin }, 'Runde starten'); infoEl = el('p', { role: 'status', style: { fontWeight: 600 } });
        holB = el('button.big', { onclick: () => { infoEl.textContent = G.fenster.oeffnen() ? 'Zieh das neue Fenster auf deinen anderen Monitor und bestätige es dort.' : 'Dein Browser hat das Fenster blockiert. Erlaube Pop-ups und klick nochmal.'; } }, 'Aluna: geheimes Wort holen');
        const wechsel = el('button.tb-wechsel', { onclick: neueKarte }, 'Anderes Wort');
        show(scoreEl(), el('div.g-card.g-center', { style: { gap: '16px' } }, el('h1', null, `Runde ${runde}`),
          el('div.tb-seiten', null,
            el('div', null, el('h2', null, 'Aluna'), el('p', null, 'Bring den Chat dazu, dein geheimes Wort zu ', el('b', null, 'schreiben'), '.'), el('p', null, 'Rede darüber, aber sag weder das Wort noch die Tabu-Wörter.')),
            el('div', null, el('h2', null, 'Chat'), el('p', null, 'Plaudert mit Aluna, aber schreibt das geheime Wort ', el('b', null, 'nicht'), '!'), el('p', null, 'Punkt für euch: Wort erraten, Aluna beim Tabu-Wort erwischen oder durchhalten.'))),
          infoEl, el('div.g-row', null, holB, startB, wechsel)));
        bereit();
      };
      const bereit = () => { // Knöpfe passend zum Fenster
        const b = G.fenster.bereit();
        holB.hidden = b; startB.hidden = !b; root.querySelector('.tb-wechsel').hidden = !b;
        if (b) infoEl.textContent = 'Dein Wort steht im anderen Fenster.';
      };
      const neueKarte = () => {
        const frei = G.CARDS.filter((c) => !benutzt.has(c)); if (!frei.length) benutzt.clear();
        card = M.pick(frei.length ? frei : G.CARDS); benutzt.add(card); shown = 0; zeigen();
      };
      const scoreEl = () => el('div.g-pill', { style: { left: '700px', top: '34px', transform: 'translateX(-50%)', fontSize: '36px' } }, `Aluna ${score.a} : ${score.c} Chat`);

      /* ---------- Runde ---------- */
      const begin = () => {
        phase = 'runde'; startAt = now(); shown = 0; guesses = new Map(); right = new Set(); votes = new Map(); alarm = null; muteUntil = 0;
        timeEl = el('div.g-pill', { style: { left: '330px', top: '34px', fontSize: '36px' } });
        rateEl = el('span'); wordsEl = el('div.tb-words');
        aufB = el('button.tb-auf', { hidden: true, onclick: () => G.fenster.oeffnen() }, 'Aluna: Fenster mit dem Wort öffnen');
        show(scoreEl(), timeEl,
          el('div.g-card.tb-kopf', null,
            el('h2', null, 'Schreibt nicht Alunas geheimes Wort!'), el('p', null, 'Diese Tabu-Wörter passen dazu. Aluna darf sie nicht sagen.')),
          wordsEl, aufB, el('div.tb-foot', null, el('div', null, el('strong', null, alles ? 'Schreib was' : '!' + keyword), 'Mitmachen'), el('div', null, el('strong', null, '!rate Wort'), rateEl), el('div', null, el('strong', null, '!tabu'), 'Tabu-Wort gesagt')));
        tick();
      };
      const drawWords = () => wordsEl.replaceChildren(...card.tabu.map((w, i) => i < shown
        ? el('div.tb-w' + (i === shown - 1 ? '.neu' : ''), null, w) : el('div.tb-w.zu', null, el('div', null, '?'))));
      const tick = () => {
        if (phase === 'vorher') return bereit();
        if (phase !== 'runde') return;
        const t = now() - startAt, n = Math.min(5, 1 + Math.floor(t / TAKT));
        if (n !== shown) { shown = n; drawWords(); zeigen(); M.sfx.plop(); }
        timeEl.textContent = M.time(DAUER - t);
        const k = noetig(); rateEl.textContent = k === 1 ? 'Geheimes Wort erraten' : `${k} müssen es erraten`;
        aufB.hidden = botAn || !!alarm || G.fenster.bereit();
        if (alarm) {
          alarm.count.textContent = `Ohne Antwort bekommt der Chat den Punkt: ${Math.max(0, Math.ceil(alarm.until - now()))}`;
          if (now() > alarm.until) return end('c', 'Aluna hat ein Tabu-Wort gesagt');
        }
        if (t >= DAUER && !alarm) end('c', 'Die Zeit ist um');
      };
      const timer = setInterval(tick, 250);

      const raise = (n) => {
        M.sfx.bad();
        const count = el('p');
        const box = el('div.g-card.tb-alarm', null, el('h2', null, `${n} rufen !tabu`), el('p', { style: { fontWeight: 600 } }, 'Aluna, hast du ein Tabu-Wort gesagt?'), count,
          el('div.g-row', null, el('button.big', { onclick: () => end('c', 'Aluna hat ein Tabu-Wort gesagt') }, 'Ja, ups'),
            el('button', { onclick: () => { alarm = null; votes.clear(); muteUntil = now() + 25; box.remove(); } }, 'Nein, weiter')));
        alarm = { until: now() + 20, count }; root.append(box); tick();
      };
      const end = (who, text, zitat) => {
        if (phase !== 'runde') return;
        phase = 'ende'; score[who]++; alarm = null;
        mood = who === 'a' ? 'happy' : 'dizzy'; fx.burst(800, 640, { n: 70 }); who === 'a' ? M.sfx.muh() : M.sfx.good();
        const done = score.a >= ZIEL || score.c >= ZIEL;
        show(scoreEl(), el('div.g-card.g-center', { style: { top: '400px' } }, el('p.tb-punkt' + (who === 'a' ? '.a' : ''), null, (who === 'a' ? 'Punkt für Aluna: ' : 'Punkt für den Chat: ') + text),
          zitat && el('p', { style: { fontSize: '30px', overflowWrap: 'anywhere' } }, `„${zitat}“`),
          el('p', null, 'Das geheime Wort war'), el('h1.tb-reveal', null, card.word),
          el('button.big', { onclick: done ? over : ready }, done ? 'Zum Ergebnis' : 'Nächste Runde')));
      };
      const over = () => finish({ win: score.a >= ZIEL, title: score.a >= ZIEL ? 'Alle in die Falle getappt!' : 'Der Chat war zu schlau!', text: `Endstand ${score.a} zu ${score.c}`,
        lists: [{ title: 'Haben das Wort geschrieben', names: hooked }, { title: 'Haben das Wort erraten', names: [...new Set(guessers)] }] });

      ready();

      /* Testmodus: Ein Programm kann nicht locken wie Aluna. Es klickt sich durch die Runde, widerspricht !tabu
         (es sagt ja nie ein Tabu-Wort), und gibt als Ersatz erlaubte Buchstabenhinweise in einer Sprechblase. */
      const autopilot = (dt, lv) => {
        botAn = lv >= 0;
        if (!botAn || dead) return;
        if (bot.phase !== phase) { bot.phase = phase; bot.wait = phase === 'runde' ? 8 : 4; bot.line = 0; }
        if (alarm) { // erst lesen, dann widersprechen
          if ((bot.reply = (bot.reply || 0) + dt) < 3) return;
          bot.reply = 0; const b = root.querySelector('.tb-alarm button:not(.big)'); if (b) b.click(); return;
        }
        if ((bot.wait -= dt) > 0) return;
        bot.wait = 2;
        if (phase === 'vorher') return begin(); // braucht kein Fenster
        if (phase === 'ende') { const b = root.querySelector('button.big'); if (b) b.click(); return; }
        const w = card.word, lines = ['Traut euch, schreibt einfach drauflos!', `Mein Wort hat ${w.length} Buchstaben.`, `Es endet auf „${w.at(-1)}“.`, `Es fängt mit „${w[0]}“ an.`, `Die ersten beiden Buchstaben sind „${w.slice(0, 2)}“.`];
        const text = lines[Math.min(bot.line++, [1, 3, 4][lv])];
        root.querySelector('.tb-bot')?.remove();
        root.append(el('div.g-card.tb-bot', { style: { left: '930px', top: '500px', width: '250px', padding: '10px 16px' } }, el('strong', null, 'Autopilot: '), text));
        bot.wait = [40, 28, 18][lv];
      };

      return {
        autopilot,
        join(user) { active.set(user.id, now()); if (alles) neu.add(user.id); },
        chat(m) {
          if (m.user.isStreamer) return;
          active.set(m.user.id, now());
          const ersteNachricht = neu.delete(m.user.id);
          if (phase !== 'runde') return;
          const n = aktive();
          if (m.cmd === 'rate') {
            const used = guesses.get(m.user.id) || 0;
            if (!m.args.length || used >= TIPPS) return;
            guesses.set(m.user.id, used + 1);
            // auch „!rate die Kuh“, aber keine Listen
            if (m.args.length <= 2 && G.saysWord(m.args.at(-1), card)) {
              right.add(m.user.name);
              if (right.size >= noetig()) { guessers.push(...right); end('c', `${[...right].slice(0, 3).join(', ')}${right.size > 3 ? ' und andere haben' : right.size > 1 ? ' haben' : ' hat'} das Wort erraten`); }
            }
          } else if (m.cmd === 'tabu') {
            if (alarm || now() < muteUntil) return;
            votes.set(m.user.id, now());
            for (const [id, at] of votes) if (now() - at > FENSTER) votes.delete(id);
            if (votes.size >= M.clamp(Math.ceil(n * 0.12), Math.min(2, n), 25)) raise(votes.size);
          } else if (!ersteNachricht && m.text[0] !== '!' && G.saysWord(m.text, card)) {
            hooked.push(m.user.name); end('a', `${m.user.name} hat das Wort geschrieben`, m.text.slice(0, 90));
          }
        },
        demo() {
          if (phase !== 'runde') return null;
          // Je mehr Tabuwörter zu sehen sind, desto eher errät jemand das Wort oder verplappert sich damit
          const klug = Math.random() < [0, 0.03, 0.07, 0.13, 0.2, 0.3][shown], w = klug ? card.word : M.pick(G.CARDS).word, r = Math.random();
          return r < 0.3 ? '!rate ' + w : r < 0.31 ? '!tabu' : r < 0.36 ? PLAUDER[Math.floor(Math.random() * PLAUDER.length)].replace('{}', w) : null;
        },
        stop() { dead = true; clearInterval(timer); sc.stop(); board.stop(); G.fenster.zeige(null); },
      };
    },
  });
})();
