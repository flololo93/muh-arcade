/* Liest den Twitch-Chat anonym mit (nur lesen, kein Login) und kann Testzuschauer simulieren. */
(() => {
  'use strict';
  const M = window.MUH;
  const BOTS = new Set(['nightbot', 'streamelements', 'streamlabs', 'moobot', 'fossabot', 'wizebot', 'sery_bot',
    'soundalerts', 'botrixoficial', 'kofistreambot', 'tangiabot', 'own3d', 'mixitupapp', 'pokemoncommunitygame', 'blerp', 'streamstickers']);
  const FARBEN = ['#ff6b8b', '#ff9f43', '#e8b400', '#3fbf6b', '#22b8b0', '#3d9df2', '#7a6cf0', '#c45fe0', '#f0569a', '#8a9a2b'];
  M.colorFor = (name) => FARBEN[M.hash(name) % FARBEN.length];

  /* ---------- Namen in der Farbe, die sie im Chat haben ---------- */
  const farbeVon = new Map(), lesbar = new Map();
  const hell = (rgb) => { const [r, g, b] = rgb.map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  // Dunkelt helle Farben so weit ab, dass man sie auf Weiß gut lesen kann. Der Farbton bleibt.
  M.lesbar = (hex) => {
    if (!lesbar.has(hex)) { let c = /^#[0-9a-f]{6}$/i.test(hex) ? [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) : [74, 44, 77]; while (1.05 / (hell(c) + 0.05) < 4.5) c = c.map((v) => v * 0.96); lesbar.set(hex, '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')); }
    return lesbar.get(hex);
  };
  // wer: Zuschauer oder Name, auch mit Zähler wie in „Berta (3)“
  M.farbe = (wer) => { if (wer.color) return M.lesbar(wer.color); const n = wer.replace(/ \(\d+×?\)$/, ''); return M.lesbar(farbeVon.get(n) || M.colorFor(n.toLowerCase())); };
  // Markiert einen Namen in einem Text: A.label und M.bunt zeigen nur diesen Teil in der Farbe des Zuschauers
  M.nm = (wer, zeig = wer.name || wer) => '\u0001' + M.farbe(wer) + zeig + '\u0002';
  M.teile = (text) => String(text).split(/(\u0001[^\u0002]*\u0002?)/).filter(Boolean).map((s) => s[0] === '\u0001' ? [s.slice(8).replace('\u0002', ''), s.slice(1, 8)] : [s, null]);
  M.bunt = (text) => M.teile(text).map(([s, f]) => f ? M.el('bdi', { style: { color: f } }, s) : s);
  M.kurz = (text, n) => { let frei = n, out = ''; for (const [s, f] of M.teile(text)) { if (frei <= 0) break; const k = s.length > frei ? s.slice(0, frei - 1) + '…' : s; frei = s.length > frei ? 0 : frei - s.length; out += f ? '\u0001' + f + k + '\u0002' : k; } return out; };

  const unescapeTag = (v) => v.replace(/\\(.)/g, (_, c) => ({ s: ' ', ':': ';', r: '\r', n: '\n' }[c] || c));

  // Zerlegt eine IRC-Zeile in {tags, prefix, command, params}
  M.parseIrc = (line) => {
    const tags = {};
    let rest = line, prefix = '';
    if (rest[0] === '@') {
      const i = rest.indexOf(' ');
      for (const part of rest.slice(1, i).split(';')) {
        const e = part.indexOf('=');
        tags[e < 0 ? part : part.slice(0, e)] = e < 0 ? '' : unescapeTag(part.slice(e + 1));
      }
      rest = rest.slice(i + 1).trimStart();
    }
    if (rest[0] === ':') { const i = rest.indexOf(' '); prefix = rest.slice(1, i); rest = rest.slice(i + 1); }
    const t = rest.indexOf(' :');
    const params = (t < 0 ? rest : rest.slice(0, t)).split(' ').filter(Boolean);
    if (t >= 0) params.push(rest.slice(t + 2));
    return { tags, prefix, command: params.shift() || '', params };
  };

  // Macht aus einer Zeile eine Nachricht für die Spiele (oder null).
  M.toMessage = (irc, channel) => {
    if (irc.command !== 'PRIVMSG') return null;
    const login = irc.prefix.split('!')[0].toLowerCase();
    // Unsichtbare Zeichen entfernen, die Erweiterungen wie 7TV an doppelte Nachrichten hängen
    const text = (irc.params[1] || '').replace(/^\x01ACTION |\x01$/g, '').replace(/[\u{E0000}-\u{E007F}\u034f\u200b-\u200d\u2060\ufeff]/gu, '').trim();
    if (!login || !text || BOTS.has(login)) return null;
    const words = text.toLowerCase().split(/\s+/);
    return {
      user: {
        id: irc.tags['user-id'] || login, login, name: irc.tags['display-name'] || login,
        color: irc.tags.color || M.colorFor(login), isStreamer: login === channel, isTest: false,
      },
      text, cmd: words[0][0] === '!' ? words[0].slice(1) : '', args: words.slice(1),
    };
  };

  /* ---------- Verteiler ---------- */
  const subs = { message: new Set(), status: new Set(), ban: new Set(), testoff: new Set() };
  const emit = (type, data) => { if (type === 'message') farbeVon.set(data.user.name, data.user.color); for (const fn of [...subs[type]]) fn(data); };
  const chat = M.chat = {
    channel: '', status: 'aus', testing: false, demo: null,
    on(type, fn) { subs[type].add(fn); return () => subs[type].delete(fn); },
    inject: (msg) => emit('message', msg),
    // Nachricht eines erfundenen Zuschauers (Testchat). Außerhalb des Testmodus wird sie verworfen.
    say(user, text) {
      if (!chat.testing || !text) return false;
      const words = text.toLowerCase().split(/\s+/);
      emit('message', { user: { ...user, isStreamer: false, isTest: true }, text, cmd: words[0][0] === '!' ? words[0].slice(1) : '', args: words.slice(1) });
      return true;
    },
  };
  const setStatus = (s) => { chat.status = s; emit('status', s); };

  /* ---------- Verbindung ---------- */
  let ws = null, retry = 0, timer = 0, joinTimer = 0, gehoert = 0, gefragt = 0;
  chat.disconnect = () => {
    clearTimeout(timer); clearTimeout(joinTimer);
    if (ws) { ws.onclose = ws.onmessage = ws.onopen = null; ws.close(); ws = null; }
    setStatus('aus');
  };
  chat.connect = (input) => {
    const channel = String(input || '').trim().toLowerCase().replace(/^(https?:\/\/)?(www\.|m\.)?twitch\.tv\//, '').replace(/^[@#]/, '').split(/[/?]/)[0];
    chat.disconnect();
    chat.channel = channel;
    if (!/^[a-z0-9_]{2,25}$/.test(channel)) { setStatus('ungültig'); return; }
    M.store.set('channel', channel);
    open();
  };
  const open = () => {
    setStatus('verbinde');
    const sock = ws = new WebSocket('wss://irc-ws.chat.twitch.tv:443'); gehoert = Date.now(); gefragt = 0;
    sock.onopen = () => {
      sock.send('CAP REQ :twitch.tv/tags twitch.tv/commands');
      sock.send('PASS SCHMOOPIIE');
      sock.send('NICK justinfan' + (10000 + M.randInt(80000)));
      sock.send('JOIN #' + chat.channel);
      // Unbekannte Kanäle beantwortet Twitch einfach gar nicht
      joinTimer = setTimeout(() => setStatus('nicht gefunden'), 8000);
    };
    sock.onmessage = (ev) => {
      gehoert = Date.now(); gefragt = 0;
      for (const line of String(ev.data).split('\r\n')) {
        if (!line) continue;
        const irc = M.parseIrc(line);
        if (irc.command === 'PING') sock.send('PONG :' + (irc.params[0] || 'tmi.twitch.tv'));
        else if (irc.command === 'ROOMSTATE') { clearTimeout(joinTimer); retry = 0; if (chat.status !== 'verbunden') setStatus('verbunden'); }
        else if (irc.command === 'RECONNECT') sock.close();
        else if (irc.command === 'CLEARCHAT' && irc.params[1]) emit('ban', { login: irc.params[1].toLowerCase(), id: irc.tags['target-user-id'] || '', auszeit: +irc.tags['ban-duration'] || 0 }); // auszeit 0: für immer
        else { const msg = M.toMessage(irc, chat.channel); if (msg && !chat.testing) emit('message', msg); }
      }
    };
    sock.onclose = () => verloren(sock);
  };
  const verloren = (sock) => {
    sock.onclose = sock.onmessage = sock.onopen = null; sock.close(); ws = null;
    clearTimeout(joinTimer);
    setStatus('getrennt');
    timer = setTimeout(open, Math.min(30000, 1000 * 2 ** retry++));
  };
  // Nach Ruhezustand oder Netzwechsel merkt der Browser oft lange nicht, dass die Leitung tot ist. Ist es still, fragen wir nach
  setInterval(() => {
    if (!ws || ws.readyState !== 1) return;
    const jetzt = Date.now();
    if (gefragt) { if (jetzt - gefragt > 10000) verloren(ws); }
    else if (jetzt - gehoert > 30000) { gefragt = jetzt; ws.send('PING :muh'); }
  }, 5000);

  /* ---------- Testzuschauer ---------- */
  const A = ['Milch', 'Glocken', 'Wiesen', 'Flecken', 'Heu', 'Sahne', 'Kuschel', 'Turbo', 'Mitternachts', 'Klee', 'Butter', 'Schoko'];
  const B = ['Berta', 'Mieze', 'Baron', 'Hilde', 'Peter', 'Kalb', 'Ritter', 'Fee', 'Toast', 'Emma', 'Horst', 'Lotte'];
  const PLAUSCH = ['hahaha', 'Muuuh!', 'gg', 'wie süß', 'LUL', 'los gehts', 'das war knapp', 'nochmal!', 'ich glaub an dich', 'KEKW', 'so eine schöne Kuh'];
  let users = [], testTimer = 0;
  // Ohne perSecond verhält sich die Menge wie in js/simulation.js; mit perSecond feuern alle gleichmäßig (Belastungstest)
  chat.setTest = (on, count = 100, perSecond = 0) => {
    clearInterval(testTimer);
    const was = chat.testing;
    chat.testing = on;
    if (!on) { if (was) emit('testoff'); return; }
    users = Array.from({ length: count }, (_, i) => {
      const name = A[i % A.length] + B[Math.floor(i / A.length + i) % B.length] + (i >= 12 ? i : '');
      return { id: 'test:' + i, login: name.toLowerCase(), name, color: M.colorFor(name.toLowerCase()), isStreamer: false, isTest: true };
    });
    if (!users.length) return;
    if (!perSecond) {
      let ruheKennung = {};
      const lage = () => {
        const p = M.test.place;
        if (!p) return { phase: 'ruhe', runde: ruheKennung };
        if (p.ende) { p.seit = p.seit || Date.now(); return { phase: Date.now() - p.seit < M.SIM.danachSekunden * 1000 ? 'danach' : 'ruhe', runde: p, sieger: p.sieger }; }
        return { phase: p.run ? 'spiel' : 'lobby', runde: p };
      };
      const schritt = M.simulation(users, lage, M.test.aktiv);
      testTimer = setInterval(() => schritt(0.1), 100);
      return;
    }
    testTimer = setInterval(() => {
      const user = users[Math.floor(Math.random() * users.length)];
      // chat.demo(user) liefert passenden Text für das laufende Spiel; sonst wird geplaudert
      const text = (chat.demo && Math.random() < 0.85 && chat.demo(user)) || PLAUSCH[Math.floor(Math.random() * PLAUSCH.length)];
      const words = text.toLowerCase().split(/\s+/);
      emit('message', { user, text, cmd: words[0][0] === '!' ? words[0].slice(1) : '', args: words.slice(1) });
    }, 1000 / perSecond);
  };
})();
