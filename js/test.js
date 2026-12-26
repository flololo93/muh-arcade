/* Werkzeuge für den Testmodus: Leiste mit Testchat, Zuschauerzahl und Autopilot, dazu Messwerte nach jeder Runde.
   Außerhalb des Testmodus tut diese Datei nichts. */
(() => {
  'use strict';
  const M = window.MUH, { el, chat, store } = M;
  const STUFEN = ['schwach', 'mittel', 'stark'];
  const T = M.test = { level: store.get('test.autopilot', -1), crowd: store.get('test.crowd', 100), aktiv: store.get('test.aktiv', 'mittel'), place: null };
  T.toggle = () => chat.setTest(!chat.testing, T.crowd);

  /* ---------- Leiste ---------- */
  const choose = (label, options, value, fn) => {
    const s = el('select', { onchange: () => fn(options[s.selectedIndex][0]) }, options.map(([v, text]) => el('option', { selected: v === value }, text)));
    return el('label', null, label, s);
  };
  let list = null;
  const closeList = () => { if (list) { list.remove(); list = null; } };
  addEventListener('DOMContentLoaded', () => {
    document.getElementById('testbanner').replaceChildren(
      el('span', null, 'Testmodus: Die Mitspieler sind erfunden'),
      el('button', { onclick: openChat }, 'Testchat öffnen'),
      choose('Mitspieler', [0, 10, 40, 100, 200, 400].map((n) => [n, n ? String(n) : 'keine']), T.crowd, (n) => {
        T.crowd = n; store.set('test.crowd', n); chat.setTest(false); chat.setTest(true, n);
      }),
      choose('Spielen aktiv', [['wenig', 'wenige (15 %)'], ['mittel', 'mittel (30 %)'], ['viel', 'viele (60 %)']], T.aktiv, (v) => { T.aktiv = v; store.set('test.aktiv', v); chat.setTest(false); chat.setTest(true, T.crowd); }),
      choose('Aluna spielt', [[-1, 'selbst'], ...STUFEN.map((s, i) => [i, 'automatisch, ' + s])], T.level, (v) => { T.level = v; store.set('test.autopilot', v); }),
      el('button', { onclick: (e) => { const v = e.target.getAttribute('aria-pressed') !== 'true'; e.target.setAttribute('aria-pressed', v); M.zonenVorschau(v); } }, 'Einblendungen zeigen'),
      el('button', { onclick: () => { if (list) closeList(); else document.getElementById('main').parentElement.append(list = el('div.testlist', null, el('div.panel', null, overview(), el('button.big', { onclick: closeList }, 'Schließen')))); } }, 'Messwerte'));
  });

  /* ---------- Testchat im zweiten Fenster ---------- */
  // BroadcastChannel und, falls der Browser ihn bei file:// sperrt, zusätzlich postMessage. Doppeltes fällt über die Nummer weg.
  let win = null, bc = null, lastPing = 0;
  const seen = new Set(), origin = location.protocol === 'file:' ? '*' : location.origin;
  try { bc = new BroadcastChannel('muh-testchat'); } catch { /* dann nur postMessage */ }
  const openChat = () => { win = open('testchat.html', 'muh-testchat', 'width=430,height=780'); };
  const post = (data) => {
    data = { ...data, von: 'spiel', nr: Math.random() };
    if (bc) bc.postMessage(data);
    if (win && !win.closed) win.postMessage(data, origin);
  };
  const state = () => {
    const p = T.place || {}, run = p.run;
    post({ type: 'stand', testing: chat.testing, ort: p.game ? (run ? 'spiel' : 'lobby') : 'start', id: p.game ? p.game.id : '', name: p.game ? p.game.name : '', befehle: (p.game && p.game.befehle) || [],
      join: p.game && !run ? '!' + p.keyword() : '', code: run && run.code ? run.code() : '', pilot: T.level >= 0 ? STUFEN[T.level] : '' });
  };
  const receive = (d) => {
    if (!d || d.von !== 'testchat' || typeof d.nr !== 'number' || seen.has(d.nr)) return;
    seen.add(d.nr); if (seen.size > 500) seen.delete(seen.values().next().value);
    lastPing = Date.now();
    if (d.type === 'hallo') return state();
    if (d.type !== 'text' || !chat.testing) return;
    const login = String(d.name || '').trim().toLowerCase(), text = String(d.text || '').trim().slice(0, 500);
    if (!/^[a-z0-9_]{2,25}$/.test(login)) return;
    chat.say({ id: 'test:ich:' + login, login, name: String(d.name).trim(), color: M.colorFor(login) }, text);
  };
  if (bc) bc.onmessage = (e) => receive(e.data);
  addEventListener('message', (e) => { if (win && e.source === win && (origin === '*' || e.origin === origin)) receive(e.data); });
  chat.on('message', (m) => { if (m.user.isTest && Date.now() - lastPing < 4000) post({ type: 'zeile', name: m.user.name, login: m.user.login, color: m.user.color, text: m.text, eigen: m.user.id.startsWith('test:ich:') }); });

  /* ---------- Messwerte ---------- */
  const zeit = (s) => M.time(s) + ' min';
  const cmds = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => `!${k} ${n}×`).join(', ') || 'keine';
  const line = (r) => `${r.wann} | ${r.spiel}${r.opt ? ` (${r.opt})` : ''} | Aluna: ${r.aluna} | ${r.sieger} | ${zeit(r.dauer)} | ${r.aktiv} von ${r.von} aktiv | ${r.nachrichten} Nachrichten | ${cmds(r.befehle)} | ${r.titel}`;
  const rates = (log) => {
    const by = new Map();
    for (const r of log) if (r.sieger !== 'Verlosung') { const k = `${r.spiel}, Aluna ${r.aluna}`; const x = by.get(k) || [0, 0]; x[0] += r.sieger === 'Aluna' ? 1 : 0; x[1]++; by.set(k, x); }
    return [...by].sort().map(([k, [w, n]]) => `${k}: gewinnt ${w} von ${n} (${Math.round(w / n * 100)} %)`);
  };
  const overview = () => {
    const box = el('div.messwerte'), log = store.get('test.log', []);
    const copy = el('button', { onclick: async () => {
      const text = ['Siegquoten', ...rates(log), '', 'Runden', ...log.map(line)].join('\n');
      copy.textContent = await M.geheim.copy(text) ? 'Kopiert!' : 'Kopieren ging nicht'; setTimeout(() => { copy.textContent = 'Kopieren'; }, 2000);
    } }, 'Kopieren');
    box.append(el('h2', null, 'Messwerte aus dem Testmodus'),
      ...(log.length ? [el('ul', null, rates(log).map((r) => el('li', null, r))), el('div.runden-log', null, log.slice(0, 40).map((r) => el('p', null, line(r)))),
        el('div.btns', null, copy, el('button', { onclick: () => { store.set('test.log', []); box.replaceWith(overview()); } }, 'Alle löschen'))] : [el('p', null, 'Noch keine Runde im Testmodus gespielt.')]));
    return box;
  };

  // Begleitet eine laufende Runde. app.js ruft msg() je Nachricht, summary() am Ende, stop() beim Verlassen.
  T.probe = (game, players, opts, run) => {
    const start = performance.now(), used = {}, active = new Set(), all = new Set(), ids = new Set(players.map((p) => p.id));
    let n = 0, on = false, over = false, autoSeen = -1, last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now(), dt = Math.min(1, (now - last) / 1000); last = now;
      const want = chat.testing && !over && run.autopilot && T.level >= 0;
      if (want) { on = true; autoSeen = Math.max(autoSeen, T.level); run.autopilot(dt, T.level); } else if (on) { on = false; run.autopilot(0, -1); }
    }, 50);
    return {
      msg(m) {
        if (m.user.isStreamer) return;
        n++; all.add(m.user.id);
        if (m.cmd) { used[m.cmd] = (used[m.cmd] || 0) + 1; if (game.late || ids.has(m.user.id)) active.add(m.user.id); }
      },
      summary(res) {
        over = true;
        if (on) run.autopilot(0, -1);
        if (!chat.testing) return null;
        const r = {
          wann: new Date().toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }), spiel: game.name, opt: Object.values(opts).join(', '),
          aluna: game.cat === 'los' ? 'zieht' : autoSeen < 0 ? 'selbst' : STUFEN[autoSeen], sieger: game.cat === 'los' ? 'Verlosung' : res.win ? 'Aluna' : 'Chat', titel: res.title || '',
          dauer: Math.round((performance.now() - start) / 1000), aktiv: active.size, von: players.length, nachrichten: n, befehle: used,
        };
        store.set('test.log', [r, ...store.get('test.log', [])].slice(0, 200));
        const total = store.get('test.log', []).filter((x) => x.spiel === r.spiel && x.aluna === r.aluna), wins = total.filter((x) => x.sieger === 'Aluna').length;
        return el('div.messung', null, el('strong', null, 'Testmodus'), el('span', null, `Dauer ${zeit(r.dauer)}`), el('span', null, `${r.aktiv} von ${r.von} mit Befehlen dabei`), el('span', null, `Befehle: ${cmds(used)}`),
          game.cat !== 'los' && el('span', null, `Aluna (${r.aluna}) gewann bisher ${wins} von ${total.length}`), el('button', { onclick: (e) => { const o = e.target.closest('.panel').querySelector('.messwerte'); o ? o.remove() : e.target.closest('.messung').after(overview()); } }, 'Alle Messwerte'));
      },
      stop() { clearInterval(timer); },
    };
  };
})();
