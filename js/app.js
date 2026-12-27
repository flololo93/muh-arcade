/* Startseite, Lobby, Ablauf und Ergebnisanzeige. Die Spiele melden sich über MUH.games.push({...}) an. */
(() => {
  'use strict';
  const M = window.MUH, { el, chat, store } = M;
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const TEXT = { aus: 'Nicht verbunden', verbinde: 'Verbinde …', verbunden: 'Verbunden', getrennt: 'Getrennt, neuer Versuch …', 'nicht gefunden': 'Kanal nicht gefunden', 'ungültig': 'Kanalname ungültig' };

  let view = null; // aktuelle Ansicht: {stop()}
  const show = (build) => {
    if (view && view.stop) view.stop();
    view = null; chat.demo = null; M.test.place = null;
    document.body.classList.remove('spielt');
    $('main').replaceChildren();
    view = build($('main')) || {};
  };

  /* ---------- Kopfzeile ---------- */
  const status = () => {
    $('status').textContent = TEXT[chat.status];
    $('status').dataset.s = chat.status;
    $('testbanner').hidden = !chat.testing;
    document.body.classList.toggle('testet', chat.testing);
    $('test').setAttribute('aria-pressed', chat.testing);
  };
  const initBar = () => {
    $('channel').value = params.get('channel') || store.get('channel', '') || 'alunahime';
    $('connect').addEventListener('submit', (e) => { e.preventDefault(); chat.connect($('channel').value); });
    $('test').onclick = () => { M.test.toggle(); status(); };
    const mute = () => { $('mute').textContent = M.muted ? 'Ton an' : 'Ton aus'; };
    // blur bei allen dreien: Die Leertaste gehört dem Spiel
    $('mute').onclick = () => { M.setMuted(!M.muted); mute(); $('mute').blur(); }; mute();
    $('full').onclick = () => { $('full').blur(); (document.fullscreenElement ? document.exitFullscreen() : $('main').requestFullscreen()).catch(() => {}); };
    const kuh = () => { const g = $('cool').firstElementChild.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 96, 88); g.translate(48, 46); g.scale(0.68, 0.68); g.lineJoin = g.lineCap = 'round'; M.art.knopfkuh(g, M.cool); $('cool').setAttribute('aria-pressed', M.cool); $('cool').title = M.cool ? 'Aluner' : 'Aluna'; };
    $('cool').onclick = () => { M.setCool(!M.cool); kuh(); M.sfx.plop(); $('cool').blur(); }; kuh();
    chat.on('status', status); status();
  };

  const drawIcon = (game, size = 220) => {
    const c = el('canvas', { width: size * 2, height: size * 1.3 });
    const g = c.getContext('2d'); g.scale(size * 2 / 320, size * 2 / 320); g.lineJoin = g.lineCap = 'round';
    try { game.icon(g); } catch (e) { console.error(e); } // Zeichenfläche 320x208
    return c;
  };

  /* ---------- Startseite ---------- */
  const home = () => show((root) => {
    const section = (cat, title, sub) => el('section.shelf.' + cat, null,
      el('h2', null, title), el('p', null, sub),
      el('div.cards', null, M.games.filter((x) => x.cat === cat && !x.versteckt).map((game) =>
        el('a.card', { href: '#' + game.id }, drawIcon(game), el('h3', null, game.name), el('p', null, game.tagline)))));
    root.append(el('div.home', null,
      section('duell', 'Aluna gegen den Chat', 'Eine gegen alle. Mitspielen geht direkt im Chat.'),
      section('los', 'Verlosung', 'Ein Name gewinnt. Jeder Account hat genau die gleiche Chance.')));
    M.sticker(M.pick([...root.querySelectorAll('.shelf')]));
    const frosch = M.frosch(); if (frosch) root.querySelector('.shelf.los').append(frosch);
  });

  /* ---------- Lobby ---------- */
  const lobby = (game, keep) => show((root) => {
    const players = new Map((keep || []).map((p) => [p.id, p]));
    const isDraw = game.cat === 'los';
    const opts = {};
    let keyword = isDraw ? store.get('keyword', 'muh') : 'muh';
    const count = el('strong.count', null, '0'), chips = el('div.chips'), start = el('button.big', { onclick: go }, isDraw ? 'Auslosen' : 'Los geht’s');
    const min = game.min ?? 1, fertig = el('span', { hidden: true }, M.extra.bereit); let gewuerfelt = false;
    const word = el('span.word', null, '!' + keyword);
    const call = el('p.call', null, 'Schreib ', word, ' in den Chat');
    // Spiele mit late: true brauchen keinen Beitritt: Mehr Mitspieler machen sie nicht schwerer, jeder schreibt einfach mit
    const frei = !!game.late;

    const chip = (p) => el('span.chip' + (p.isTest ? '.test' : ''), { style: { '--c': M.farbe(p), color: M.farbe(p) }, title: 'Klicken zum Entfernen', onclick: () => { players.delete(p.id); render(); } }, p.name);
    const render = () => {
      if (count.dataset.n !== String(players.size)) { count.dataset.n = players.size; count.replaceChildren(...M.zahlen(String(players.size))); }
      chips.replaceChildren(...[...players.values()].slice(-140).reverse().map(chip));
      start.disabled = players.size < min;
      if (players.size >= 50 && !gewuerfelt) { gewuerfelt = true; fertig.hidden = !M.ei(15); }
      hint.textContent = !frei && players.size < min ? (min === 1 ? 'Wartet auf Mitspieler' : `Mindestens ${min} nötig`) : '';
    };
    const hint = el('p.hint');

    const off = [
      chat.on('message', (m) => {
        if (frei || m.cmd !== keyword || players.has(m.user.id)) return;
        if (m.user.isStreamer) return;
        players.set(m.user.id, m.user); M.sfx.plop(); render();
      }),
      chat.on('ban', (b) => { for (const p of players.values()) if (p.id === b.id || p.login === b.login) players.delete(p.id); render(); }),
      chat.on('testoff', () => { for (const p of [...players.values()]) if (p.isTest) players.delete(p.id); render(); }),
    ];
    chat.demo = frei ? null : () => '!' + keyword;
    M.test.place = { game, keyword: () => (frei ? '' : keyword) };

    const options = (game.options || []).map((o) => {
      const saved = store.get('opt.' + game.id + '.' + o.id, o.def);
      opts[o.id] = o.choices.some(([v]) => v === saved) ? saved : o.def;
      const sel = el('select', { onchange: () => { opts[o.id] = o.choices[sel.selectedIndex][0]; store.set('opt.' + game.id + '.' + o.id, opts[o.id]); } },
        o.choices.map(([v, label]) => el('option', { selected: v === opts[o.id] }, label)));
      return el('label.opt', null, o.label, sel);
    });
    if (isDraw) options.push(el('label.opt', null, 'Kennwort', el('input', {
      value: keyword, maxLength: 20, oninput: (e) => {
        keyword = e.target.value.trim().toLowerCase().replace(/^!/, '').split(/\s/)[0] || 'muh';
        store.set('keyword', keyword); word.textContent = '!' + keyword;
      },
    })));

    function go() {
      if (players.size < min) return;
      play(game, frei ? [] : [...players.values()], { ...opts });
    }
    const log = isDraw && store.get('log', []);
    root.append(el('div.lobby.' + game.cat, null,
      el('div.info', null, drawIcon(game), el('div', null, el('a.back', { href: '#' }, 'Alle Spiele'), el('h1', null, game.name), el('p.tag', null, game.tagline))),
      el('div.join' + (frei ? '.frei' : ''), null, frei ? el('p.call', null, 'Schreibt einfach mit, sobald es losgeht') : call,
        !frei && el('p.num', null, count, isDraw ? ' im Lostopf' : ' dabei', !isDraw && el('small', null, ' (nur vor dem Start)')),
        !frei && chips,
        el('div.go', null, start, M.hilfe(game), hint, !frei && el('button.quiet', { onclick: () => { players.clear(); render(); M.test.place = { ...M.test.place }; } }, 'Liste leeren')),
        el('div.opts', null, options), el('div.ecke', null, fertig, M.extra.abflug && M.ei(4) ? el('span', null, M.extra.abflug) : null),
        log && log.length > 0 && el('details.log', null, el('summary', null, 'Letzte Ziehungen'), el('p', null, 'Nur in diesem Browser gespeichert, höchstens 30.'),
          el('ol', null, log.map((x) => el('li', null, `${x.when}: ${x.name}${x.weitere && x.weitere.length ? `, dann ${x.weitere.join(' und ')}` : ''} (${x.of} im Lostopf, ${x.game})${x.test ? ', Test' : ''}`))))),
      el('div.info.regeln', null, el('ul.rules', null, game.rules.map((r) => el('li', null, r))))));
    render(); M.sticker(root.querySelector(frei ? '.go' : '.num'));
    return { stop: () => off.forEach((f) => f()) };
  });

  /* ---------- Spiel läuft ---------- */
  const play = (game, players, opts) => show((root) => {
    const stage = el('div.stage'); root.append(stage);
    document.body.classList.add('spielt');
    let ended = false, run = null, offMsg = null, probe = null;
    const finish = (res) => { if (ended) return; ended = true; ereignis.stop(); begleiter.stop(); M.test.place = { game, run, ende: true, sieger: res.winner }; result(stage, game, players, res, probe, order, gebannt); };
    // Wer nach dem Start gebannt wird, gewinnt nichts mehr und kommt nicht in die nächste Runde. Eine Auszeit auf Zeit zählt hier nicht, die verteilen auch Bots
    const gebannt = new Set(), rein = (l) => l.filter((p) => !gebannt.has(p.id));
    const offBan = chat.on('ban', (b) => {
      const p = !b.auszeit && players.find((q) => q.id === b.id || q.login === b.login); if (!p) return;
      gebannt.add(p.id);
      const log = store.get('log', []), x = order && log.find((q) => q.when === wann && q.game === game.name);
      if (x) { const l = rein(order); x.name = l.length ? l[0].name : 'niemand'; x.weitere = l.slice(1, 3).map((q) => q.name); store.set('log', log); }
      if (stage._neu) stage._neu();
    });
    // Verlosung: Reihenfolge steht hier fest, bevor irgendeine Animation beginnt. order[0] gewinnt.
    let order = null, wann = '';
    if (game.cat === 'los') {
      order = M.shuffle(players);
      const w = order[0];
      wann = new Date().toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'medium' });
      store.set('log', [{ when: wann, name: w.name, weitere: order.slice(1, 3).map((p) => p.name), of: players.length, game: game.name, test: w.isTest }, ...store.get('log', [])].slice(0, 30));
    }
    M.runde(); M.tempo = 1; M.kopf = game.cat === 'duell' && M.ei(10);
    run = game.start({ stage, players, order, opts, finish }) || {};
    M.hilfe(game, stage);
    probe = M.test.probe(game, players, opts, run);
    M.test.place = { game, run };
    const begleiter = M.begleiter(game, stage); let nachspiel = null;
    // Sehr selten endet ein Duell mittendrin für alle: kein Gewinner, eigenes Schlussbild
    const ereignis = game.cat === 'duell' ? M.ereignis(stage, opts, () => {
      if (ended) return; ended = true; begleiter.stop(); if (run.stop) run.stop(); run = {}; chat.demo = null; M.test.place = { game, run, ende: true };
      nachspiel = M.verglueht(stage, rein(players), [el('button.big', { onclick: () => lobby(game, rein(players)) }, 'Nochmal'), el('a.quiet', { href: '#' }, 'Alle Spiele')]);
    }, run.ereignisse) : { stop() {} };
    const dabei = new Set(players.map((p) => p.id));
    offMsg = chat.on('message', (m) => {
      // late: true: Wer zum ersten Mal passend mitschreibt, ist dabei. Alle anderen Spiele hören nur auf Mitspieler vom Start.
      if (!m.user.isStreamer && !ended && !dabei.has(m.user.id)) {
        if (!game.late || !(game.offen ? game.offen(m) : (game.befehle || []).some((b) => b.trim().split(' ')[0] === '!' + m.cmd))) return;
        dabei.add(m.user.id); players.push(m.user); if (run.join) run.join(m.user);
      }
      if (!ended) { probe.msg(m); if (run.chat) run.chat(m); } });
    chat.demo = run.demo || null;
    return { stop() { M.kopf = false; ereignis.stop(); begleiter.stop(); if (nachspiel) nachspiel(); offMsg(); offBan(); probe.stop(); if (run.stop) run.stop(); if (stage._off) stage._off(); } };
  });

  /* res für Duelle: {win:true|false (Aluna gewinnt?), title, text, lists:[{title, names:[...]}]}; für Verlosungen: nichts */
  const result = (stage, game, players, res = {}, probe, order, gebannt) => {
    M.sfx.win();
    const rein = (l) => l.filter((p) => !gebannt.has(p.id));
    const again = (list) => () => lobby(game, list && rein(list));
    const panel = el('div.panel'), zeile = M.nebenbei(res.win), measured = probe.summary(res);
    let bauen; // Inhalt der Tafel. Läuft nochmal, wenn jemand gebannt wird, während sie offen ist
    if (game.cat === 'los') {
      let w = null, said = null;
      const platz = (p, i) => p && el('div.platz', null, el('span', null, `Platz ${i}`), el('strong', { style: { color: M.farbe(p) } }, p.name));
      stage._off = chat.on('message', (m) => { if (w && m.user.id === w.id) said.replaceChildren(...M.bunt(M.nm(w) + ': '), m.text); });
      bauen = () => {
        const l = rein(order), alt = w; w = l[0];
        if (!w) return [el('h1', null, 'Niemand mehr im Lostopf'), el('div.btns', null, el('button.big', { onclick: again() }, 'Neuer Lostopf'), el('a.quiet', { href: '#' }, 'Alle Spiele'))];
        if (w !== alt) said = el('p.said', null, M.bunt(`${M.nm(w)}, bist du da? Schreib was in den Chat!`));
        return [el('p.kicker', null, 'Gewonnen hat'), el('h1.winner', { style: { color: M.farbe(w) } }, w.name), w !== order[0] && el('p', null, M.bunt(`${M.nm(w)} rückt nach.`)),
          l.length > 1 && el('div.plaetze', null, platz(l[1], 2), platz(l[2], 3)), said,
          el('div.btns', null, el('button.big', { onclick: again(players.filter((p) => p.id !== w.id)) }, 'Weiter ohne ' + w.name),
            el('button.quiet', { onclick: again(players) }, 'Gleicher Lostopf'), el('button.quiet', { onclick: again() }, 'Neuer Lostopf'), el('a.quiet', { href: '#' }, 'Alle Spiele'))];
      };
    } else {
      const text = res.text && el('p', null, M.zahlen(res.text));
      bauen = () => {
        const weg = new Set(players.filter((p) => gebannt.has(p.id)).map((p) => p.name)), da = (n) => !weg.has(n.replace(/ \(\d+×?\)$/, ''));
        return [el('p.kicker', null, el('span', null, res.win ? 'Aluna gewinnt' : 'Der Chat gewinnt', zeile ? el('span.neben', null, zeile) : null)), el('h1', null, res.title), text,
          ...(res.lists || []).map((l) => ({ title: l.title, names: l.names.filter(da) })).filter((l) => l.names.length).map((l) => el('div.reslist', null, el('h3', null, l.title),
            el('div.chips', null, l.names.slice(0, 40).map((n) => el('span.chip', { style: { '--c': M.farbe(n), color: M.farbe(n) } }, n)), l.names.length > 40 && el('span', null, `und ${l.names.length - 40} weitere`)))),
          el('div.btns', null, el('button.big', { onclick: again(players) }, 'Nochmal'), el('a.quiet', { href: '#' }, 'Alle Spiele'))];
      };
    }
    stage._neu = () => panel.replaceChildren(...[...bauen(), measured].filter(Boolean)); stage._neu();
    const overlay = el('div.overlay', null, panel); stage.append(overlay); M.obendrauf(overlay, panel);
  };

  /* ---------- Start ---------- */
  const route = () => {
    const game = M.games.find((x) => x.id === location.hash.slice(1));
    if (game) { lobby(game); $('main').scrollTop = 0; scrollTo(0, 0); } else home();
  };
  addEventListener('DOMContentLoaded', () => {
    M.games.sort((a, b) => (a.order || 0) - (b.order || 0));
    initBar();
    if (params.has('test')) chat.setTest(true, +params.get('test') || 100, +params.get('tempo') || 0);
    else if (params.get('channel')) chat.connect(params.get('channel'));
    status(); route();
    addEventListener('hashchange', route);
    $('home').onclick = () => { if (!location.hash) home(); };
    document.fonts && document.fonts.load('600 20px Fredoka').catch(() => {});
  });
})();
