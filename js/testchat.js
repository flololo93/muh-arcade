/* Zweites Fenster im Testmodus: Hier schreibt der Tester als erfundene Zuschauer. Das Spielfenster prüft, ob der Testmodus an ist. */
(() => {
  'use strict';
  const M = window.MUH, { el, store } = M, G = M.geheim, $ = (id) => document.getElementById(id);
  const START = ['TestKuh1', 'TestKuh2', 'TestKuh3'];
  let ids = store.get('test.ids', START), me = store.get('test.me', ids[0]), stand = null, lastSeen = 0, drawn = '';
  if (!ids.includes(me)) me = ids[0];

  /* ---------- Verbindung zum Spielfenster ---------- */
  const origin = location.protocol === 'file:' ? '*' : location.origin, seen = new Set();
  let bc = null; try { bc = new BroadcastChannel('muh-testchat'); } catch { /* dann nur postMessage */ }
  const post = (data) => {
    data = { ...data, von: 'testchat', nr: Math.random() };
    if (bc) bc.postMessage(data);
    if (window.opener && !window.opener.closed) window.opener.postMessage(data, origin);
  };
  const receive = (d) => {
    if (!d || d.von !== 'spiel' || seen.has(d.nr)) return;
    seen.add(d.nr); if (seen.size > 500) seen.delete(seen.values().next().value);
    if (d.type === 'stand') { stand = d; lastSeen = Date.now(); draw(); }
    if (d.type === 'zeile') line(d.name, d.text, d.color, d.eigen);
  };
  if (bc) bc.onmessage = (e) => receive(e.data);
  addEventListener('message', (e) => { if (window.opener && e.source === window.opener && (origin === '*' || e.origin === origin)) receive(e.data); });

  /* ---------- Verlauf ---------- */
  const line = (name, text, color, mine, cls = '') => {
    const log = $('log'), bottom = log.scrollHeight - log.scrollTop - log.clientHeight < 60;
    const p = el('p' + (mine ? '.ich' : '') + cls, null, el('b', null, name + ': '), text); p.style.setProperty('--c', color);
    log.append(p); while (log.children.length > 400) log.firstChild.remove();
    if (bottom) log.scrollTop = log.scrollHeight;
    return p;
  };
  const send = (text) => {
    text = text.trim(); if (!text) return;
    if (!stand || !stand.testing) { line('Testchat', 'Nicht gesendet: Im Spiel ist der Testmodus aus.', '#b3123b', false); return; }
    const wait = +$('delay').value * 1000;
    for (const name of $('alle').checked ? ids : [me]) {
      const p = wait ? line(name, text + ' (unterwegs)', M.colorFor(name.toLowerCase()), true, '.weg') : null;
      setTimeout(() => { if (p) p.remove(); post({ type: 'text', name, text }); }, wait);
    }
  };

  /* ---------- Bedienung ---------- */
  const quick = (text) => el('button', { type: 'button', onclick: () => { if (text.endsWith(' ')) { $('text').value = text; $('text').focus(); } else send(text); } }, text.trim());
  const draw = () => {
    const live = Date.now() - lastSeen < 4000, on = live && stand.testing;
    document.body.classList.toggle('aus', !on);
    $('stand').textContent = !live ? 'Kein Spielfenster gefunden' : !stand.testing ? 'Testmodus ist im Spiel ausgeschaltet'
      : (stand.ort === 'start' ? 'Verbunden, noch kein Spiel gewählt' : `${stand.name}, ${stand.ort === 'lobby' ? 'Lobby' : 'Runde läuft'}`) + (stand.pilot ? `, Aluna spielt ${stand.pilot}` : '');
    const key = JSON.stringify([on, stand && [stand.ort, stand.id, stand.join, stand.code], me, ids]); if (key === drawn) return; drawn = key;
    let cmds = !on ? [] : stand.ort === 'lobby' ? (stand.join ? [stand.join] : []) : stand.ort === 'spiel' ? stand.befehle : [];
    $('rolle').replaceChildren();
    if (on && stand.ort === 'spiel' && stand.code && 'SE'.includes(stand.code[0])) {
      if (stand.id === 'stall') cmds = G.STALL[G.stallRole(stand.code, me).s].opts.map((o) => '!' + o); // nur der eigene Regler zählt
      const url = new URL(G.url(stand.code)); url.searchParams.set('name', me);
      $('rolle').append(el('a', { href: url.href, target: 'muh-mitspielen' }, `Geheimnis von ${me} öffnen (Code ${stand.code})`));
    }
    $('quick').replaceChildren(...cmds.map(quick), ...(on ? ['gg', 'hahaha'].map(quick) : []));
    $('ids').replaceChildren(...ids.map((n) => el('button', { type: 'button', 'aria-pressed': String(n === me), onclick: () => { me = n; store.set('test.me', n); draw(); } }, n)),
      ids.length > 1 && el('button.x', { type: 'button', onclick: () => { ids = ids.filter((n) => n !== me); me = ids[0]; store.set('test.ids', ids); store.set('test.me', me); draw(); } }, `${me} entfernen`) || '');
  };
  $('form').onsubmit = (e) => { e.preventDefault(); send($('text').value); $('text').value = ''; };
  $('neu').onsubmit = (e) => {
    e.preventDefault(); const n = $('name').value.trim();
    if (!/^[a-z0-9_]{2,25}$/i.test(n)) { $('name').setCustomValidity('2 bis 25 Zeichen: Buchstaben, Ziffern und _'); $('name').reportValidity(); return; }
    if (!ids.some((x) => x.toLowerCase() === n.toLowerCase())) ids = [...ids, n];
    me = ids.find((x) => x.toLowerCase() === n.toLowerCase()); $('name').value = ''; store.set('test.ids', ids); store.set('test.me', me); draw();
  };
  $('name').oninput = () => $('name').setCustomValidity('');
  $('delay').value = store.get('test.delay', 10);
  const sek = () => { $('sek').textContent = $('delay').value + ' s'; store.set('test.delay', +$('delay').value); }; $('delay').oninput = sek; sek();
  setInterval(() => { post({ type: 'hallo' }); draw(); }, 1000); post({ type: 'hallo' }); draw();
})();
