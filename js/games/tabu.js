/* Tabu: Aluna erklärt geheime Wörter, der Chat rät. Fünf Wörter pro Karte darf sie nicht sagen. */
(() => {
  'use strict';
  const M = window.MUH, { el, C } = M, A = M.art, G = M.geheim;
  const WEITER = 3;
  const CSS = `
.tb-seiten{display:grid;grid-template-columns:1fr 1fr;gap:14px;text-align:left;font-size:25px;line-height:1.25}
.tb-seiten>div{border:3px solid var(--ink);border-radius:20px;padding:10px 16px;background:#ffe3ec}.tb-seiten>div+div{background:#dff5ff}
.tb-seiten h2{font-size:32px}
.tb-kopf{left:430px;top:136px;width:750px;padding:12px 14px;text-align:center}.tb-kopf h2{font-size:44px}.tb-kopf p{font-size:26px}
.tb-tipps{left:430px;top:300px;width:750px;display:flex;flex-wrap:wrap;gap:10px;justify-content:center;max-height:190px;overflow:hidden}
.tb-tipps span{background:var(--milk);border:3px solid var(--ink);border-radius:16px;padding:2px 14px;font-size:24px;max-width:360px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tb-letztes{left:1270px;top:340px;width:316px;padding:12px 14px;text-align:center;font-size:19px;line-height:1.25;display:grid;gap:6px;max-height:290px;overflow:hidden}
.tb-letztes h2{font-size:30px;color:var(--rose-dark);overflow-wrap:anywhere}.tb-letztes button{font-size:19px;padding:3px 12px}
.tb-knopf{left:805px;bottom:18px;transform:translateX(-50%)}
.tb-pop{left:805px;top:500px;transform:translateX(-50%);font-size:44px!important;font-weight:700;z-index:3;animation:tbp .4s}@keyframes tbp{0%{scale:.2}70%{scale:1.15}}
`;
  const ZIEL = { leicht: 4, normal: 6, schwer: 8 };
  const benutzt = new Set(); // damit sich bis zum Neuladen kein Wort wiederholt

  M.games.push({
    id: 'tabu', cat: 'duell', order: 3, name: 'Tabu', late: true, min: 0, offen: () => true,
    befehle: ['!tabu'],
    tagline: 'Aluna erklärt, ihr ratet. Aber fünf Wörter sind tabu!',
    rules: ['Aluna sieht ein geheimes Wort und erklärt es euch.', 'Schreibt einfach in den Chat, was ihr vermutet. Wer es zuerst schreibt, holt den Punkt.',
      'Fünf Wörter darf Aluna dabei nicht sagen. Welche, seht ihr danach. Hat sie geschummelt? Schreibt !tabu.', 'Aluna gewinnt, wenn ihr zusammen genug Wörter schafft, bevor die Zeit um ist.'],
    options: [{ id: 'level', label: 'Schwierigkeit für Aluna', def: 'normal', choices: [['leicht', 'Leicht'], ['normal', 'Normal'], ['schwer', 'Schwer']] }, M.dauer(180, [120, 180, 300])],
    icon(g) {
      g.fillStyle = '#ffd3df'; g.fillRect(0, 0, 320, 208);
      A.box(g, 150, 26, 142, 92, 20, C.milk, 5); g.beginPath(); g.moveTo(166, 114); g.lineTo(140, 138); g.lineTo(196, 116); g.fillStyle = C.milk; g.fill(); g.strokeStyle = C.ink; g.stroke();
      A.label(g, '???', 221, 72, 50, C.rose, null);
      A.cowHead(g, 88, 128, 118, { mood: 'happy', tilt: -0.08 });
    },
    start({ stage, opts, finish }) {
      document.getElementById('tb-style') || document.head.append(el('style', { id: 'tb-style' }, CSS));
      const DAUER = +opts.dauer || 180, ziel = Math.round((ZIEL[opts.level] || 6) * DAUER / 180), fx = M.particles(), now = () => performance.now() / 1000, rater = new Map();
      let phase = 'vorher', card = null, punkte = 0, weiter = WEITER, endeUm = 0, seit = 0, letztes = null, mood = 'normal', moodBis = 0, rufe = new Set(), tipps = [], botAn = false, pause = null, fertigUm = 0;
      let timeEl, standEl, tippEl, seiteEl, weiterB, holB, startB, infoEl, fensterB;
      const sc = M.scene(stage, (g, dt, t) => { A.meadow(g, t, 330); if (now() > moodBis) mood = 'normal'; A.cow(g, 800, 760, 230, { t, aluna: true, seed: 4, mood, bell: C.sun }); fx.draw(g, dt); });
      const board = G.board(stage), root = board.root, show = (...k) => root.replaceChildren(...k.filter(Boolean));
      const zeigen = () => G.fenster.zeige(card && { word: card.word, tabu: card.tabu });
      const neueKarte = () => {
        let frei = G.CARDS.filter((c) => !benutzt.has(c)); if (!frei.length) { benutzt.clear(); frei = G.CARDS; }
        card = M.pick(frei); benutzt.add(card); seit = now(); zeigen();
      };
      const holen = () => { infoEl.textContent = G.fenster.oeffnen() ? 'Zieh das neue Fenster auf deinen anderen Monitor und bestätige es dort.' : 'Dein Browser hat das Fenster blockiert. Erlaube Pop-ups und klick nochmal.'; };

      infoEl = el('p', { role: 'status', style: { fontWeight: 600 } });
      holB = el('button.big', { onclick: holen }, 'Aluna: geheimes Fenster öffnen');
      startB = el('button.big', { hidden: true, onclick: () => begin() }, 'Los geht’s');
      show(el('div.g-card.g-center', { style: { gap: '18px' } }, el('h1', null, `Schafft ihr ${ziel} Wörter in ${DAUER / 60} Minuten?`),
        el('div.tb-seiten', null, el('div', null, el('h2', null, 'Aluna'), el('p', null, 'Erklär das geheime Wort. Sag weder das Wort noch die fünf Tabu-Wörter.')),
          el('div', null, el('h2', null, 'Chat'), el('p', null, 'Schreibt einfach, was ihr vermutet. Ohne Befehl!'))), infoEl, holB, startB));

      const begin = () => {
        phase = 'runde'; endeUm = now() + DAUER;
        timeEl = el('div.g-pill', { style: { left: '330px', top: '34px', fontSize: '36px' } }); standEl = el('div.g-pill', { style: { left: '720px', top: '34px', transform: 'translateX(-50%)', fontSize: '36px' } });
        tippEl = el('div.tb-tipps'); seiteEl = el('div.g-card.tb-letztes', { hidden: true });
        weiterB = el('button.tb-knopf', { onclick: () => { if (weiter > 0) { weiter--; merke(null); neueKarte(); tick(); } } });
        fensterB = el('button.tb-knopf', { hidden: true, style: { bottom: '80px' }, onclick: () => G.fenster.oeffnen() }, 'Aluna: geheimes Fenster öffnen');
        show(timeEl, standEl, el('div.g-card.tb-kopf', null, el('h2', null, 'Welches Wort erklärt Aluna?'), el('p', null, 'Schreibt eure Vermutung einfach in den Chat')), tippEl, seiteEl, weiterB, fensterB);
        neueKarte(); tick();
      };
      // Rechts steht das letzte Wort mit seinen Tabu-Wörtern. So kann der Chat Aluna nachträglich erwischen.
      const merke = (wer) => { letztes = { card, wer, um: now() }; rufe = new Set(); tipps = []; tippEl.replaceChildren(); seite(); };
      const seite = () => {
        seiteEl.hidden = !letztes; if (!letztes) return;
        const offen = letztes.wer && !letztes.ok, viele = offen && rufe.size > 0; // schon der erste Ruf erscheint, Aluna entscheidet
        const neu = JSON.stringify([letztes.card.word, letztes.wer, offen, viele && rufe.size]); if (seiteEl.dataset.k === neu) return; seiteEl.dataset.k = neu;
        seiteEl.replaceChildren(...[el('span', null, letztes.wer ? M.bunt(`${M.nm(letztes.wer)} hat es erraten`) : 'Übersprungen'), el('h2', null, letztes.card.word), el('span', null, 'Tabu war: ' + letztes.card.tabu.join(', ')),
          offen && !viele && el('strong', null, 'Hat sie eins gesagt? !tabu'),
          viele && el('strong', null, `${rufe.size} ${rufe.size === 1 ? 'ruft' : 'rufen'} !tabu`), viele && el('div.g-row', null, el('button', { onclick: () => { punkte--; if (phase === 'fertig') { phase = 'runde'; endeUm += now() - fertigUm; neueKarte(); } const w = letztes.wer; rater.set(w.name, rater.get(w.name) - 1); letztes.wer = null; M.sfx.bad(); tick(); } }, 'Ups, Punkt weg'), el('button', { onclick: () => { letztes.ok = true; seite(); } }, 'Stimmt nicht'))].filter(Boolean));
      };
      const tick = () => {
        if (phase === 'vorher') { const b = G.fenster.bereit(); holB.hidden = b; startB.hidden = !b; if (b) infoEl.textContent = 'Super! Das erste Wort kommt, wenn du startest.'; return; }
        // Nach dem letzten Wort bleibt kurz Zeit für !tabu
        if (phase === 'fertig') { seite(); if (now() - fertigUm > (rufe.size && !letztes.ok ? 20 : 6)) schluss(); return; }
        if (phase !== 'runde') return;
        if (M.paused) { pause = pause || now(); return; } if (pause) { endeUm += now() - pause; pause = null; }
        timeEl.textContent = M.time(endeUm - now()); standEl.textContent = `${punkte} von ${ziel} Wörtern`;
        weiterB.textContent = `Anderes Wort (noch ${weiter})`; weiterB.disabled = !weiter; fensterB.hidden = botAn || G.fenster.bereit(); seite();
        if (now() >= endeUm) schluss();
      };
      const schluss = () => {
        if (phase === 'ende') return; phase = 'ende'; const win = punkte >= ziel;
        const beste = [...rater].filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]);
        finish({ win, title: win ? 'Alle Wörter geschafft!' : 'Die Zeit ist um!', text: `${punkte} Wörter erraten, ${ziel} waren nötig. Das letzte Wort war „${card.word}“.`, lists: [{ title: 'Beste Rater', names: beste.map(([n, k]) => `${n} (${k})`) }] });
      };
      const timer = setInterval(tick, 200);
      const bot = { wait: 3, line: 0, card: null };
      return {
        autopilot(dt, lv) {
          botAn = lv >= 0; if (!botAn || (bot.wait -= dt) > 0) return; bot.wait = 2;
          if (rufe.size && letztes.wer && !letztes.ok) { letztes.ok = true; seite(); }
          if (phase === 'vorher') return begin();
          if (phase !== 'runde') return;
          if (bot.card !== card) { bot.card = card; bot.line = 0; }
          const w = card.word, text = [`Mein Wort hat ${w.length} Buchstaben.`, `Es endet auf „${w.at(-1)}“.`, `Es fängt mit „${w[0]}“ an.`, `Es fängt mit „${w.slice(0, 2)}“ an.`][Math.min(3, bot.line++)];
          root.querySelector('.tb-bot')?.remove(); root.append(el('div.g-card.tb-bot', { style: { left: '930px', top: '520px', width: '250px', padding: '10px 16px' } }, el('strong', null, 'Autopilot: '), text)); bot.wait = 8;
        },
        chat(m) {
          if (m.user.isStreamer) return;
          if (m.cmd === 'tabu') { if ((phase === 'runde' || phase === 'fertig') && letztes && letztes.wer && !letztes.ok) { if (!rufe.size) M.sfx.tick(); rufe.add(m.user.id); seite(); } return; }
          if (phase !== 'runde') return;
          if (G.saysWord(m.text, card)) {
            punkte++; rater.set(m.user.name, (rater.get(m.user.name) || 0) + 1); mood = 'happy'; moodBis = now() + 2; M.sfx.good(); fx.burst(800, 600, { n: 60 });
            const pop = el('div.g-pill.tb-pop', null, M.bunt(M.nm(m.user) + ': '), card.word + '!'); root.append(pop); setTimeout(() => pop.remove(), 2200);
            merke(m.user); if (punkte >= ziel) { phase = 'fertig'; fertigUm = now(); standEl.textContent = `${punkte} von ${ziel} Wörtern`; } else { neueKarte(); tick(); }
          } else if (m.text[0] !== '!' && m.text.length <= 40) { tippEl.prepend(el('span', null, M.bunt(M.nm(m.user) + ': '), m.text)); while (tippEl.children.length > 9) tippEl.lastChild.remove(); }
        },
        demo() {
          if (phase !== 'runde') return null;
          return Math.random() < 0.004 ? '!tabu' : Math.random() < 0.015 + (now() - seit) / 500 ? card.word : M.pick(G.CARDS).word;
        },
        stop() { clearInterval(timer); sc.stop(); board.stop(); G.fenster.zeige(null); },
      };
    },
  });
})();
