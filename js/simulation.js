/* Testzuschauer, die sich wie ein echter Chat verhalten.
   Die Zahlen stammen aus vier Runden Murmelrennen in einem echten Stream. Übernommen wurden nur Mengen und Zeiten,
   keine Namen, Nachrichten oder IDs. Alle Namen und Texte hier sind erfunden. */
(() => {
  'use strict';
  const M = window.MUH, { chat } = M;
  M.SIM = {
    beitritt: { median: 11, p90: 28 },   // Sekunden vom Öffnen der Lobby bis zum Beitritt
    proMinute: { ruhe: 19, lobby: 70, spiel: 70, danach: 90 }, // Geplauder ohne Befehle, bei rund 100 Mitspielern
    danachSekunden: 30,
    // Die aktivsten 10 % schreiben zwei Drittel aller Nachrichten: Gewicht = Rang hoch minus steil
    steil: 1.1,
    // GESCHÄTZT, nicht gemessen: So viele Mitspieler schicken während des Spiels Befehle, und wie oft
    mitmachen: { wenig: 0.15, mittel: 0.3, viel: 0.6 },
    befehlAlle: { median: 12, p90: 35 },
  };
  const S = M.SIM;
  const RUHE = ['hahaha', 'Muuuh!', 'wie süß', 'LUL', 'KEKW', 'guten Abend', 'was gibt’s heute zu essen', 'so eine schöne Kuh', 'bin wieder da', 'das Outfit ist toll'];
  const SPIEL = ['los gehts', 'das war knapp', 'neeein', 'ich glaub an dich', 'hahaha', 'wo bin ich', 'schneller!', 'LUL', 'Muuuh!'];
  const DANACH = ['gg', 'GG', 'gg', 'nochmal!', 'Glückwunsch', 'nächste Runde bitte', 'so knapp', 'haha gg'];
  const einer = (l) => l[Math.floor(Math.random() * l.length)];
  // Zufällige Wartezeit mit gegebenem Median und 90-%-Wert (Lognormalverteilung)
  const warte = ({ median, p90 }) => {
    const z = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
    return median * Math.exp(z * Math.log(p90 / median) / 1.2816);
  };

  // Liefert eine Funktion schritt(dt). lage() = {phase:'ruhe'|'lobby'|'spiel'|'danach', runde:Kennung}
  M.simulation = (users, lage, stufe = 'mittel') => {
    const n = users.length, gewicht = users.map((_, i) => Math.pow(i + 1, -S.steil)), summe = gewicht.reduce((a, b) => a + b, 0);
    // Wer viel plaudert, soll nicht immer auch wer Befehle schickt sein
    const plauderer = users.slice().sort(() => Math.random() - 0.5);
    const waehle = () => { let r = Math.random() * summe; for (let i = 0; i < n; i++) if ((r -= gewicht[i]) <= 0) return plauderer[i]; return plauderer[0]; };
    let runde = null, plan = new Map(), t = 0;
    return (dt) => {
      const { phase, runde: r, sieger } = lage();
      if (r !== runde) {
        runde = r; t = 0; plan = new Map();
        if (phase === 'lobby') for (const u of users) plan.set(u, warte(S.beitritt));
        if (phase === 'spiel') for (const u of users) if (Math.random() < S.mitmachen[stufe]) plan.set(u, warte(S.befehlAlle));
      }
      if (phase === 'danach' && sieger && t < 4 && t + dt >= 4 && users.some((u) => u.id === sieger.id)) chat.say(sieger, 'Muuuh, ich bin da! Danke!');
      t += dt;
      if (chat.demo) for (const [u, wann] of plan) if (t >= wann) {
        const text = chat.demo(u);
        if (phase === 'lobby') plan.delete(u); else plan.set(u, t + warte(S.befehlAlle));
        if (text) chat.say(u, text);
      }
      const rate = S.proMinute[phase] / 60 * (phase === 'ruhe' ? 1 : Math.max(0.15, n / 100));
      if (Math.random() < rate * dt) chat.say(waehle(), einer(phase === 'danach' ? DANACH : phase === 'spiel' ? SPIEL : RUHE));
    };
  };
})();
