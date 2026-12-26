/* Aluna blendet über dem Spiel Webcam, Chat und Logos ein. Hier stehen die Flächen dafür (Einheiten 1600x900) und die Vorschau.
   Regel für alle Spiele: Alles, was man lesen oder anklicken muss, liegt in MUH.frei. Figuren dürfen auch dahinter laufen. */
(() => {
  'use strict';
  const M = window.MUH, { el } = M;
  // Aus der Aufzeichnung vom 25.12. gemessen, mit etwas Rand
  const STANDARD = { webcam: ['Webcam', 0, 130, 310, 290], chat: ['Chat', 0, 420, 420, 450], ziel: ['Ziel', 1270, 0, 330, 330], logos: ['Logos', 1190, 640, 410, 230] };
  // Freie Rechtecke [x, y, breite, höhe]
  M.frei = {
    oben: [320, 14, 940, 110],    // Anzeigen: Punkte, Zeit, Runde
    mitte: [430, 130, 750, 740],  // Tafeln, Dialoge, Ansagen
    unten: [430, 790, 750, 96],   // Befehle für den Chat
    rechts: [1270, 340, 316, 290], // schmale Listen
  };
  let an = false, brett = null;

  const zeigen = () => {
    if (brett) { brett.remove(); brett = null; }
    const main = document.getElementById('main');
    if (!an || !main) return;
    brett = el('div.zonen');
    const passe = () => {
      const w = main.clientWidth, h = main.clientHeight, s = Math.min(w / M.W, h / M.H), r = main.getBoundingClientRect();
      Object.assign(brett.style, { left: r.left + (w - M.W * s) / 2 + 'px', top: r.top + (h - M.H * s) / 2 + 'px', width: M.W * s + 'px', height: M.H * s + 'px' });
    };
    for (const [name, x, y, w, h] of Object.values(STANDARD)) brett.append(el('div.zone', { style: { left: x / 16 + '%', top: y / 9 + '%', width: w / 16 + '%', height: h / 9 + '%' } }, el('span', null, name)));
    document.body.append(brett); passe();
    const ro = new ResizeObserver(() => brett && passe()); ro.observe(main);
  };
  M.zonenVorschau = (v) => { an = v; zeigen(); };
})();
