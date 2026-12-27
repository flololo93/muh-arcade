/* Winziger Knopf unten links: zeigt den verbundenen Chat, um die Verbindung zu prüfen. */
(() => {
  'use strict';
  const M = window.MUH, { el, chat } = M, MAX = 60;
  addEventListener('DOMContentLoaded', () => {
    const liste = el('div.ml-liste'), kopf = el('p.ml-kopf'), fenster = el('div.ml-fenster', { hidden: true }, kopf, liste), knopf = el('button.ml-knopf', { 'aria-expanded': 'false' }, 'Chat anzeigen');
    let zahl = 0;
    const stand = () => { kopf.textContent = chat.testing ? `Testmodus, ${zahl} Nachrichten` : chat.status === 'verbunden' ? (zahl ? `#${chat.channel}, ${zahl} Nachrichten` : `Verbunden mit #${chat.channel}. Warte auf Nachrichten …`) : 'Nicht verbunden'; };
    chat.on('message', (m) => { zahl++; const unten = liste.scrollHeight - liste.scrollTop - liste.clientHeight < 40; liste.append(el('p', null, M.bunt(M.nm(m.user) + ': '), m.text)); while (liste.children.length > MAX) liste.firstChild.remove(); if (unten) liste.scrollTop = liste.scrollHeight; stand(); });
    let kanal = ''; chat.on('status', () => { if (chat.channel !== kanal) { kanal = chat.channel; zahl = 0; liste.replaceChildren(); } stand(); }); stand();
    knopf.onclick = () => { const auf = fenster.hidden; fenster.hidden = !auf; knopf.textContent = auf ? 'Chat ausblenden' : 'Chat anzeigen'; knopf.setAttribute('aria-expanded', auf); if (auf) { stand(); liste.scrollTop = liste.scrollHeight; } knopf.blur(); };
    document.body.append(el('div.mitlesen', null, fenster, knopf));
  });
})();
