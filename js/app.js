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
    view = null; chat.demo = null;
    $('main').replaceChildren();
    view = build($('main')) || {};
  };

  /* ---------- Kopfzeile ---------- */
  const status = () => {
    $('status').textContent = TEXT[chat.status];
    $('status').dataset.s = chat.status;
    $('testbanner').hidden = !chat.testing;
    $('test').setAttribute('aria-pressed', chat.testing);
  };
  const initBar = () => {
    $('channel').value = params.get('channel') || store.get('channel', '');
    $('connect').addEventListener('submit', (e) => { e.preventDefault(); chat.connect($('channel').value); });
    $('test').onclick = () => { chat.setTest(!chat.testing); status(); };
    const mute = () => { $('mute').textContent = M.muted ? 'Ton an' : 'Ton aus'; };
    $('mute').onclick = () => { M.setMuted(!M.muted); mute(); }; mute();
    $('full').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : $('main').requestFullscreen()).catch(() => {});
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
      el('div.cards', null, M.games.filter((x) => x.cat === cat).map((game) =>
        el('a.card', { href: '#' + game.id }, drawIcon(game), el('h3', null, game.name), el('p', null, game.tagline)))));
    root.append(el('div.home', null,
      section('duell', 'Aluna gegen den Chat', 'Eine gegen alle. Mitspielen geht direkt im Chat.'),
      section('los', 'Verlosung', 'Ein Name gewinnt. Jeder Account hat genau die gleiche Chance.')));
  });

  /* ---------- Lobby ---------- */
  const lobby = (game, keep) => show((root) => {
    const players = new Map((keep || []).map((p) => [p.id, p]));
    const isDraw = game.cat === 'los';
    const opts = {};
    let keyword = isDraw ? store.get('keyword', 'muh') : 'muh';
    const count = el('strong.count', null, '0'), chips = el('div.chips'), start = el('button.big', { onclick: go }, isDraw ? 'Auslosen' : 'Los geht’s');
    const min = game.noJoin ? 0 : game.min || 1;
    const word = el('span.word', null, '!' + keyword);

    const chip = (p) => el('span.chip' + (p.isTest ? '.test' : ''), { style: { '--c': p.color }, title: 'Klicken zum Entfernen', onclick: () => { players.delete(p.id); render(); } }, p.name);
    const render = () => {
      count.textContent = players.size;
      chips.replaceChildren(...[...players.values()].slice(-140).reverse().map(chip));
      start.disabled = players.size < min;
      hint.textContent = players.size < min ? (min === 1 ? 'Wartet auf Mitspieler' : `Mindestens ${min} nötig`) : '';
    };
    const hint = el('p.hint');
    const ownBox = el('input', { type: 'checkbox', checked: store.get('own', false), onchange: (e) => store.set('own', e.target.checked) });

    const off = [
      chat.on('message', (m) => {
        if (game.noJoin || m.cmd !== keyword || players.has(m.user.id)) return;
        if (m.user.isStreamer && !ownBox.checked) return;
        players.set(m.user.id, m.user); M.sfx.plop(); render();
      }),
      chat.on('ban', (b) => { for (const p of players.values()) if (p.id === b.id || p.login === b.login) players.delete(p.id); render(); }),
      chat.on('testoff', () => { for (const p of [...players.values()]) if (p.isTest) players.delete(p.id); render(); }),
    ];
    chat.demo = () => '!' + keyword;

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
    if (!game.noJoin) options.push(el('label.opt.check', null, ownBox, 'Eigener Account darf mitmachen'));

    function go() {
      if (players.size < min) return;
      play(game, [...players.values()], { ...opts });
    }
    const log = isDraw && store.get('log', []);
    root.append(el('div.lobby.' + game.cat, null,
      el('div.info', null, el('a.back', { href: '#' }, 'Alle Spiele'), drawIcon(game), el('h1', null, game.name), el('p.tag', null, game.tagline),
        el('ul.rules', null, game.rules.map((r) => el('li', null, r)))),
      el('div.join', null,
        game.noJoin ? el('p.call', null, game.noJoinText || 'Alle im Chat sind automatisch dabei.') : el('p.call', null, 'Schreib ', word, ' in den Chat'),
        !game.noJoin && el('p.num', null, count, isDraw ? ' im Lostopf' : ' dabei'),
        !game.noJoin && chips,
        el('div.go', null, start, hint, !game.noJoin && el('button.quiet', { onclick: () => { players.clear(); render(); } }, 'Liste leeren')),
        el('div.opts', null, options),
        log && log.length > 0 && el('details.log', null, el('summary', null, 'Letzte Ziehungen'),
          el('ol', null, log.map((x) => el('li', null, `${x.when}: ${x.name} (1 von ${x.of}, ${x.game})${x.test ? ', Test' : ''}`)))))));
    render();
    return { stop: () => off.forEach((f) => f()) };
  });

  /* ---------- Spiel läuft ---------- */
  const play = (game, players, opts) => show((root) => {
    const stage = el('div.stage'); root.append(stage);
    let ended = false, run = null, offMsg = null;
    const finish = (res) => { if (ended) return; ended = true; result(stage, game, players, res); };
    // Verlosung: Reihenfolge steht hier fest, bevor irgendeine Animation beginnt. order[0] gewinnt.
    let order = null;
    if (game.cat === 'los') {
      order = M.shuffle(players);
      const w = order[0];
      store.set('log', [{ when: new Date().toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'medium' }), name: w.name, of: players.length, game: game.name, test: w.isTest }, ...store.get('log', [])].slice(0, 30));
    }
    run = game.start({ stage, players, order, opts, finish }) || {};
    offMsg = chat.on('message', (m) => { if (!ended && run.chat) run.chat(m); });
    chat.demo = run.demo || null;
    return { stop() { offMsg(); if (run.stop) run.stop(); if (stage._off) stage._off(); } };
  });

  /* res für Duelle: {win:true|false (Aluna gewinnt?), title, text, lists:[{title, names:[...]}]}; für Verlosungen: nichts */
  const result = (stage, game, players, res = {}) => {
    M.sfx.win();
    const again = (list) => () => lobby(game, list);
    const panel = el('div.panel');
    if (game.cat === 'los') {
      const w = res.winner;
      const said = el('p.said', null, `Wartet auf eine Nachricht von ${w.name} …`);
      stage._off = chat.on('message', (m) => { if (m.user.id === w.id) said.textContent = `${w.name}: ${m.text}`; });
      panel.append(el('p.kicker', null, 'Gewonnen hat'), el('h1.winner', null, w.name), w.isTest && el('p.testnote', null, 'Testzuschauer'),
        el('p', null, players.length === 1 ? 'War allein im Lostopf' : `Eine Chance von 1 zu ${players.length}`), said,
        el('div.btns', null, el('button.big', { onclick: again(players.filter((p) => p.id !== w.id)) }, 'Weiter ohne ' + w.name),
          el('button.quiet', { onclick: again(players) }, 'Gleicher Lostopf'), el('button.quiet', { onclick: again() }, 'Neuer Lostopf')));
    } else {
      panel.append(el('p.kicker', null, res.win ? 'Aluna gewinnt' : 'Der Chat gewinnt'), el('h1', null, res.title), res.text && el('p', null, res.text),
        ...(res.lists || []).filter((l) => l.names.length).map((l) => el('div.reslist', null, el('h3', null, l.title),
          el('div.chips', null, l.names.slice(0, 40).map((n) => el('span.chip', { style: { '--c': M.colorFor(n) } }, n)), l.names.length > 40 && el('span', null, `und ${l.names.length - 40} weitere`)))),
        el('div.btns', null, el('button.big', { onclick: again(players) }, 'Nochmal'), el('a.quiet', { href: '#' }, 'Alle Spiele')));
    }
    stage.append(el('div.overlay', null, panel));
  };

  /* ---------- Start ---------- */
  const route = () => {
    const game = M.games.find((x) => x.id === location.hash.slice(1));
    if (game) lobby(game); else home();
  };
  addEventListener('DOMContentLoaded', () => {
    M.games.sort((a, b) => (a.order || 0) - (b.order || 0));
    initBar();
    if (params.has('test')) chat.setTest(true, +params.get('test') || 40, +params.get('tempo') || 6);
    else if ($('channel').value) chat.connect($('channel').value);
    status(); route();
    addEventListener('hashchange', route);
    $('home').onclick = () => { if (!location.hash) home(); };
    document.fonts && document.fonts.load('600 20px Fredoka').catch(() => {});
  });
})();
