/* Aluna blendet über dem Spiel Webcam, Chat und Logos ein. Hier stehen die freien Flächen (Einheiten 1600x900).
   Regel für alle Spiele: Alles, was man lesen oder anklicken muss, liegt in MUH.frei. Figuren dürfen auch dahinter laufen. */
(() => {
  'use strict';
  const M = window.MUH;
  // Freie Rechtecke [x, y, breite, höhe]
  M.frei = {
    oben: [320, 14, 940, 110],    // Anzeigen: Punkte, Zeit, Runde
    mitte: [430, 130, 750, 740],  // Tafeln, Dialoge, Ansagen
    unten: [430, 790, 750, 96],   // Befehle für den Chat
    rechts: [1270, 340, 316, 290], // schmale Listen
  };
})();
