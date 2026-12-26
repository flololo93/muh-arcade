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
  let zonen = M.store.get('zonen', null) || structuredClone(STANDARD), an = false, brett = null;

  const zeigen = () => {
    if (brett) { brett.remove(); brett = null; }
    const main = document.getElementById('main');
    if (!an || !main) return;
    brett = el('div.zonen');
    const passe = () => {
      const w = main.clientWidth, h = main.clientHeight, s = Math.min(w / M.W, h / M.H), r = main.getBoundingClientRect();
      Object.assign(brett.style, { left: r.left + (w - M.W * s) / 2 + 'px', top: r.top + (h - M.H * s) / 2 + 'px', width: M.W * s + 'px', height: M.H * s + 'px' });
      return s;
    };
    for (const z of Object.values(zonen)) {
      const setze = () => Object.assign(box.style, { left: z[1] / 16 + '%', top: z[2] / 9 + '%', width: z[3] / 16 + '%', height: z[4] / 9 + '%' });
      const zieh = (groesse) => (e) => {
        e.preventDefault(); e.stopPropagation();
        const s = passe(), x0 = e.clientX, y0 = e.clientY, a = z.slice();
        const weiter = (m) => {
          const dx = (m.clientX - x0) / s, dy = (m.clientY - y0) / s;
          if (groesse) { z[3] = M.clamp(a[3] + dx, 60, M.W - z[1]); z[4] = M.clamp(a[4] + dy, 40, M.H - z[2]); }
          else { z[1] = M.clamp(a[1] + dx, 0, M.W - z[3]); z[2] = M.clamp(a[2] + dy, 0, M.H - z[4]); }
          setze();
        };
        const los = () => { removeEventListener('pointermove', weiter); removeEventListener('pointerup', los); M.store.set('zonen', zonen); };
        addEventListener('pointermove', weiter); addEventListener('pointerup', los);
      };
      const box = el('div.zone', null, el('span', { title: 'Ziehen zum Verschieben', onpointerdown: zieh(false) }, z[0]), el('i', { title: 'Ziehen für die Größe', onpointerdown: zieh(true) }));
      setze(); brett.append(box);
    }
    brett.append(el('button.zurueck', { onclick: () => { zonen = structuredClone(STANDARD); M.store.set('zonen', zonen); zeigen(); } }, 'Flächen zurücksetzen'));
    document.body.append(brett); passe();
    const ro = new ResizeObserver(() => brett && passe()); ro.observe(main);
  };
  M.zonenVorschau = (v) => { an = v; zeigen(); };
})();
