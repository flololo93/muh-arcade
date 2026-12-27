/* Lügenstall: Zuschauer erzählen etwas über sich, wahr oder gelogen. Aluna fragt nach und legt sich heimlich fest. */
(() => {
  'use strict';
  const M = window.MUH, { el, C } = M, A = M.art, G = M.geheim;
  const ANTWORT = 60;
  const CSS = `
.st-mitte{left:430px;top:136px;width:750px;max-height:372px;overflow:hidden;display:flex;flex-direction:column;gap:8px}
.st-mitte .st-kopf{position:static;flex:none;min-height:110px}
.st-kopf{left:430px;top:136px;width:750px;min-height:150px;padding:14px 20px;text-align:center;display:grid;gap:6px;align-content:center}
.st-kopf h2{font-size:32px;color:var(--rose-dark);overflow-wrap:anywhere}.st-kopf .satz{font-size:34px;font-weight:600;line-height:1.2;overflow-wrap:anywhere}
.st-kopf .lang{font-size:27px}.st-kopf .roman{font-size:21px}.st-kopf .buch{font-size:17px}
.st-antwort{display:flex;flex-direction:column;gap:6px;align-items:flex-start}
.st-antwort p{background:#fff;border:3px solid var(--ink);border-radius:18px;padding:5px 16px;font-size:20px;max-width:100%;overflow-wrap:anywhere;line-height:1.2;opacity:.75}
.st-antwort p:first-child{opacity:1;background:var(--sun);font-size:27px;font-weight:600;animation:st-neu .45s}.st-antwort p.roman:first-child{font-size:20px}.st-antwort p.buch:first-child{font-size:16px}
.st-antwort p:not(:first-child){white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@keyframes st-neu{0%{transform:scale(.6)}60%{transform:scale(1.06)}}
.st-neben{left:1270px;top:340px;width:316px;padding:14px;text-align:center;display:grid;gap:10px;font-size:21px;line-height:1.25;justify-items:center}
.st-neben kbd{font:700 30px Fredoka,sans-serif;background:var(--sun);border:3px solid var(--ink);border-radius:12px;padding:0 14px}
.st-fuss{left:430px;width:750px;bottom:14px;padding:10px 16px;text-align:center;font-size:25px}.st-fuss b{color:var(--rose-dark);font-size:29px}
`;
  const GESCHICHTEN = ['Ich habe mal eine Kuh auf die Nase geküsst', 'Ich kann mit den Ohren wackeln', 'Ich habe noch nie Pizza Hawaii gegessen', 'Mein Hamster hieß Napoleon', 'Ich war schon mal im Fernsehen', 'Ich schlafe jede Nacht mit Socken', 'Ich habe einen Pokal im Gummistiefel-Weitwurf', 'Ich bin mal in einen Gartenteich gefallen',
    'Ich kann das Alphabet rückwärts', 'Ich habe drei Jahre lang Alphorn gespielt', 'Ich habe Angst vor Schmetterlingen', 'Ich esse Pommes nur mit Vanilleeis', 'Ich habe mal eine Wette gegen meine Oma verloren', 'Ich wurde schon mal von einer Gans verfolgt', 'Ich habe einen Zwilling', 'Ich habe noch nie Star Wars gesehen'];
  const WAHR = new Set(['wahr', 'wahrheit', 'stimmt']), LUEGE = new Set(['lüge', 'luege', 'gelogen', 'lüg']);

  M.games.push({
    id: 'stall', cat: 'duell', order: 4, name: 'Lügenstall', late: true, min: 0, befehle: ['!story ', '!wahr', '!lüge'],
    offen: (m) => ['story', 'geschichte'].includes(m.cmd) || WAHR.has(m.cmd) || LUEGE.has(m.cmd),
    tagline: 'Erzählt Aluna etwas über euch. Wahr oder gelogen?',
    rules: ['Schreibt etwas über euch: !story Ich habe mal eine Kuh geküsst. Wahr oder frei erfunden!', 'Eine Geschichte wird ausgelost. Aluna darf nachfragen, ihr antwortet normal im Chat.',
      'Alle anderen stimmen mit !wahr oder !lüge ab. Ihr dürft Aluna in die Irre führen.', 'Aluna legt sich heimlich fest. Erst dann verrät der Erzähler mit !wahr oder !lüge, was stimmt.', 'Bis Aluna sich entschieden hat, dürft ihr eure Stimme jederzeit ändern.', 'Wer zuerst genug Punkte hat, gewinnt.'],
    options: [{ id: 'punkte', label: 'Punkte zum Sieg', def: '3', choices: [['1', '1 Punkt'], ['2', '2 Punkte'], ['3', '3 Punkte'], ['5', '5 Punkte']] }],
    icon(g) {
      g.fillStyle = '#e9b27c'; g.fillRect(0, 0, 320, 208); g.strokeStyle = C.wood2; g.lineWidth = 4;
      for (let x = 40; x < 320; x += 56) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 208); g.stroke(); }
      A.cow(g, 118, 194, 142, { mood: 'happy', seed: 2 }); A.box(g, 180, 20, 130, 60, 18, C.milk, 4.5); A.label(g, 'Schwöre!', 245, 51, 23, C.rose, null);
    },
    start({ stage, opts, finish }) {
      const ZIEL = +opts.punkte || 3;
      document.getElementById('st-style') || document.head.append(el('style', { id: 'st-style' }, CSS));
      const fx = M.particles(), pool = new Map(), dran = new Set(), score = { a: 0, c: 0 }, luegner = [], spuer = new Map(), now = () => performance.now() / 1000;
      let phase = 'sammeln', fall = null, stimmen = new Map(), tipp = null, seit = 0, mood = 'normal', nadel = 0, auf = null, dead = false;
      const sc = M.scene(stage, (g, dt, t) => {
        g.fillStyle = '#e9b27c'; g.fillRect(0, 0, 1600, 900); g.strokeStyle = C.wood2; g.lineWidth = 5; for (let x = 60; x < 1600; x += 125) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 560); g.stroke(); }
        g.fillStyle = '#f6d684'; g.fillRect(0, 555, 1600, 345); const r = M.seeded('stroh'); g.strokeStyle = '#dcae4d'; g.lineWidth = 4;
        for (let i = 0; i < 60; i++) { const x = r() * 1600, y = 575 + r() * 300; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26, y - 9 + r() * 18); g.stroke(); }
        g.fillStyle = 'rgba(255,246,190,.5)'; g.beginPath(); g.moveTo(800, 0); g.lineTo(560, 730); g.lineTo(1010, 730); g.fill(); A.blob(g, 785, 730, 225, 34, 'rgba(255,246,190,.7)');
        // Lügendetektor: zeigt, was die Zuschauer glauben. Auch die können lügen!
        const w = [...stimmen.values()].filter(Boolean).length, n = stimmen.size, ziel = n ? (n - 2 * w) / n : 0; nadel += (ziel - nadel) * Math.min(1, dt * 3);
        A.box(g, 985, 470, 190, 196, 24, '#8fb8d9', 5); g.beginPath(); g.arc(1080, 580, 74, Math.PI, 0); g.closePath(); g.fillStyle = C.milk; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 4; g.stroke();
        A.label(g, 'wahr', 1036, 566, 17, '#1f8a5b', null); A.label(g, 'Lüge', 1126, 566, 17, '#c92f66', null);
        const a = nadel * 1.2 + (fall && phase !== 'ende' ? Math.sin(t * 11) * 0.05 : 0); g.strokeStyle = C.rose; g.lineWidth = 6; g.beginPath(); g.moveTo(1080, 580); g.lineTo(1080 + Math.sin(a) * 58, 580 - Math.cos(a) * 58); g.stroke(); A.blob(g, 1080, 580, 9, 9, C.ink);
        A.label(g, 'Das glaubt der Chat', 1080, 612, 17, C.ink, null); A.label(g, `${w} : ${n - w}`, 1080, 640, 26, C.ink, null);
        A.cow(g, 770, 735, 235, { t, seed: 2, mood, bell: C.sun, spots: fall ? fall.user.color : undefined }); fx.draw(g, dt);
        // Keine Auflösung: Es regnet durchs Stalldach, und die Kuh weint
        if (phase === 'schade') { g.fillStyle = 'rgba(60,80,150,.35)'; g.fillRect(0, 0, 1600, 900); g.strokeStyle = 'rgba(205,228,255,.8)'; g.lineWidth = 4; g.beginPath(); for (let i = 0; i < 70; i++) { const x = (i * 197) % 1600, y = (i * 131 + t * 900) % 960 - 30; g.moveTo(x, y); g.lineTo(x - 5, y + 26); } g.stroke(); for (let i = 0; i < 4; i++) { const u = (t * 0.8 + i / 4) % 1; A.blob(g, 848 + (i % 2) * 42, 580 + u * 130, 7, 10, '#7cc4ff', 3); } }
      });
      const board = G.board(stage), root = board.root, show = (...k) => root.replaceChildren(...k.filter(Boolean));
      const punkte = () => el('div.g-pill', { style: { left: '700px', top: '34px', transform: 'translateX(-50%)', fontSize: '36px' } }, `Aluna ${score.a} : ${score.c} Chat`);
      const fuss = (...k) => el('div.g-card.st-fuss', null, ...k);
      let zahlB, antwortEl, uhrEl;

      const sammeln = () => {
        phase = 'sammeln'; fall = null; stimmen = new Map(); tipp = null; mood = 'normal'; seit = now();
        zahlB = el('button.big', { onclick: naechste }); zahl();
        show(punkte(), el('div.g-card.st-kopf', null, el('p.satz', null, 'Erzählt Aluna etwas über euch!'), el('p', { style: { fontSize: '26px' } }, 'Ob es stimmt oder frei erfunden ist, verratet ihr nicht.')),
          el('div.g-card.st-neben', null, zahlB), fuss(el('b', null, '!story'), ' Ich habe mal eine Kuh geküsst'));
      };
      const zahl = () => { const n = pool.size; zahlB.disabled = !n; zahlB.textContent = n ? 'Geschichte ziehen' : 'Wartet auf Geschichten'; zahlB.nextSibling?.remove(); if (n && zahlB.parentNode) zahlB.after(el('span', null, n === 1 ? '1 Geschichte im Topf' : `${n} Geschichten im Topf`)); };
      const naechste = () => {
        // Wer noch nicht dran war, kommt zuerst
        const alle = [...pool.values()], frisch = alle.filter((x) => !dran.has(x.user.id)); if (!alle.length) return;
        fall = M.pick(frisch.length ? frisch : alle); pool.delete(fall.user.id); dran.add(fall.user.id); phase = 'verhoer'; stimmen = new Map(); tipp = null; seit = now(); M.sfx.muh();
        antwortEl = el('div.st-antwort', { role: 'status' });
        show(punkte(), el('div.st-mitte', null, karte(), antwortEl), el('div.g-card.st-neben', null, el('strong', null, 'Aluna, entscheide heimlich:'), el('div', null, el('kbd', null, 'W'), ' wahr'), el('div', null, el('kbd', null, 'L'), ' Lüge'), el('button', { style: { fontSize: '19px' }, onclick: sammeln }, 'Andere Geschichte')),
          fuss('Glaubt ihr das?  ', el('b', null, '!wahr'), '  oder  ', el('b', null, '!lüge'), '  (umentscheiden geht)'));
      };
      const karte = () => el('div.g-card.st-kopf', null, el('h2', null, M.bunt(M.nm(fall.user) + ' erzählt:')), el('p.satz' + (fall.text.length > 300 ? '.buch' : fall.text.length > 150 ? '.roman' : fall.text.length > 75 ? '.lang' : ''), null, `„${fall.text}“`));
      const festlegen = (wahr) => {
        if (phase !== 'verhoer' || dead) return; tipp = wahr; phase = 'aufloesung'; seit = now(); M.sfx.good();
        uhrEl = el('strong', { style: { fontSize: '40px' } });
        show(punkte(), el('div.st-mitte', null, karte(), antwortEl), el('div.g-card.st-neben', null, el('strong', null, 'Aluna hat sich entschieden!'), uhrEl, el('button', { style: { fontSize: '19px' }, onclick: schade }, 'Überspringen')),
          fuss(...M.bunt(M.nm(fall.user) + ', sag die Wahrheit:  '), el('b', null, '!wahr'), '  oder  ', el('b', null, '!lüge')));
      };
      // Der Erzähler hat nichts verraten. Meldet er sich doch noch, gilt es trotzdem.
      const schade = () => {
        if (phase !== 'aufloesung') return; phase = 'schade'; mood = 'sad'; seit = now(); M.sfx.bad();
        show(punkte(), el('div.g-card.st-kopf', null, el('p.satz', null, 'Wir werden es nie erfahren …'), el('p', { style: { fontSize: '26px' } }, M.bunt(M.nm(fall.user) + ' hat das Geheimnis für sich behalten.'))),
          el('div.g-card.st-neben', null, el('strong', null, 'Diesmal gibt es keinen Punkt'), el('button.big', { onclick: sammeln }, 'Weiter')), fuss(...M.bunt(M.nm(fall.user) + ', noch da?  '), el('b', null, '!wahr'), '  oder  ', el('b', null, '!lüge')));
      };
      const aufloesen = (wahr) => {
        phase = 'ende'; seit = now(); const richtig = tipp === wahr; score[richtig ? 'a' : 'c']++; mood = richtig ? 'dizzy' : 'happy';
        if (!richtig && !wahr) luegner.push(fall.user.name);
        for (const [id, v] of stimmen) if (v === wahr) { const s = spuer.get(id) || { name: namen.get(id), k: 0 }; s.k++; spuer.set(id, s); }
        richtig ? M.sfx.good() : M.sfx.bad(); fx.burst(780, 560, { n: 80 }); const done = score.a >= ZIEL || score.c >= ZIEL;
        show(punkte(), karte(), el('div.g-card.st-neben', null, el('strong', { style: { fontSize: '34px', color: 'var(--rose-dark)' } }, wahr ? 'Das ist wahr!' : 'Gelogen!'), el('span', null, `Aluna sagte: ${tipp ? 'wahr' : 'Lüge'}`),
          el('button.big', { onclick: done ? over : sammeln }, done ? 'Zum Ergebnis' : 'Weiter')), fuss(el('b', null, richtig ? 'Punkt für Aluna' : 'Punkt für den Chat')));
      };
      const namen = new Map();
      const over = () => { const win = score.a >= ZIEL; finish({ win, title: win ? 'Aluna durchschaut euch alle!' : 'Aluna fällt auf alles rein!', text: `Endstand ${score.a} zu ${score.c}`,
        lists: [{ title: 'Beste Lügner', names: luegner }, { title: 'Beste Spürnasen', names: [...spuer.values()].sort((a, b) => b.k - a.k).slice(0, 10).map((s) => `${s.name} (${s.k})`) }] }); };
      const taste = (e) => { if (e.repeat || e.ctrlKey || e.metaKey || M.paused || /INPUT|SELECT/.test(e.target.tagName)) return; const k = e.key.toLowerCase(); if (k === 'w') festlegen(true); if (k === 'l') festlegen(false); };
      addEventListener('keydown', taste);
      const timer = setInterval(() => { if (phase !== 'aufloesung' || M.paused) return; const r = ANTWORT - (now() - seit); uhrEl.textContent = Math.max(0, Math.ceil(r)); if (r <= 0) schade(); }, 250);
      sammeln();
      const bot = { wait: 6, phase: '' };
      return {
        chat(m) {
          if (m.user.isStreamer) return; const id = m.user.id; namen.set(id, m.user.name);
          if (m.cmd === 'story' || m.cmd === 'geschichte') { const text = m.text.trim().replace(/^!\S+\s*/, '').slice(0, 500); if (text.length < 6 || (fall && phase !== 'ende' && phase !== 'schade' && fall.user.id === id)) return; pool.set(id, { user: m.user, text }); if (phase === 'sammeln') zahl(); return; }
          const v = WAHR.has(m.cmd) ? true : LUEGE.has(m.cmd) ? false : null;
          if (!fall) return;
          if (id === fall.user.id) { if ((phase === 'aufloesung' || phase === 'schade') && v !== null) aufloesen(v); else if (v === null && m.text[0] !== '!' && (phase === 'verhoer' || phase === 'aufloesung')) { antwortEl.prepend(el('p' + (m.text.length > 300 ? '.buch' : m.text.length > 90 ? '.roman' : ''), null, M.bunt(M.nm(m.user) + ': '), m.text)); while (antwortEl.children.length > 3) antwortEl.lastChild.remove(); M.sfx.plop(); } }
          else if (v !== null && phase === 'verhoer') stimmen.set(id, v);
        },
        // Glaubt meist der Mehrheit
        autopilot(dt, lv) {
          if (lv < 0) return; if (bot.phase !== phase) { bot.phase = phase; bot.wait = { sammeln: 8, verhoer: 18, ende: 5, schade: 5 }[phase] || 1; }
          if ((bot.wait -= dt) > 0) return; bot.wait = 2;
          if (phase === 'sammeln') { if (pool.size) naechste(); } else if (phase === 'verhoer') { const w = [...stimmen.values()].filter(Boolean).length; festlegen(Math.random() < [0, 0.4, 0.9][lv] ? w * 2 >= stimmen.size : Math.random() < 0.5); }
          else if (phase === 'ende' || phase === 'schade') root.querySelector('button.big')?.click();
        },
        demo(u) {
          if (fall && fall.user.id === u.id) return phase === 'aufloesung' ? (fall.wahr ?? (fall.wahr = Math.random() < 0.5) ? '!wahr' : '!lüge') : phase === 'verhoer' ? ['Ehrlich, so war das!', 'Frag meine Mama', 'Ich schwöre auf meine Glocke'][Math.floor(Math.random() * 3)] : null;
          if (phase === 'verhoer') { const w = fall.wahr ?? (fall.wahr = Math.random() < 0.5); return (Math.random() < 0.62 ? w : !w) ? '!wahr' : '!lüge'; }
          return !pool.has(u.id) && Math.random() < 0.5 ? '!story ' + GESCHICHTEN[Math.floor(Math.random() * GESCHICHTEN.length)] : null;
        },
        stop() { dead = true; clearInterval(timer); removeEventListener('keydown', taste); sc.stop(); board.stop(); },
      };
    },
  });
})();
