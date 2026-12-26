# Ein Spiel hinzufügen

Eine Datei in `js/games/`, eingebunden in `index.html` vor `js/app.js`. Kein Build, keine Abhängigkeiten.

```js
MUH.games.push({
  id: 'angeln', cat: 'duell',        // 'duell' = Aluna gegen Chat, 'los' = Verlosung
  order: 1, name: '…', tagline: '…', rules: ['…'],
  min: 1,                            // Mindestzahl Mitspieler
  late: false,                       // true: Beitritt auch während der Runde; das Spiel bekommt join(user) und nur Nachrichten von Mitspielern
  options: [{ id: 'level', label: 'Schwierigkeit', def: 'normal', choices: [['leicht', 'Leicht'], ['normal', 'Normal']] }],
  befehle: ['!hoch', '!tipp '],      // Schnelltasten im Testchat; Leerzeichen am Ende = Text wird ergänzt
  icon(g) {},                        // Kartenbild, 320x208 Einheiten
  start({ stage, players, order, opts, finish }) {
    // stage: DOM-Element; players: [{id, login, name, color, isStreamer, isTest}]
    // order: nur Verlosungen, order[0] ist der bereits feststehende Gewinner
    return {
      join(user) {},                 // nur bei late: true
      chat(m) {},                    // m = {user, text, cmd, args}; cmd ohne "!" und klein, sonst ''
      demo(user) { return '!hoch'; },// Text eines Testzuschauers, oder null
      autopilot(dt, level) {},       // Duelle, optional: Testmodus, alle 50 ms; level 0 bis 2, -1 = loslassen. Nur sichtbares Wissen nutzen!
      code() { return ''; },         // optional: Rundencode für den Testchat
      stop() {},                     // ALLES aufräumen: scene.stop(), Timer, Listener
    };
  },
});
```

Duelle enden mit `finish({ win, title, text, lists: [{ title, names }] })`, `win` = Aluna gewinnt.
Verlosungen enden mit `finish({ winner: order[0] })`.

Hilfen: `MUH.scene` (Canvas, immer 1600x900), `MUH.art` (Kuh, Fisch, Shaker, Wiese, Text), `MUH.particles`,
`MUH.sfx`, `MUH.el`, `MUH.store`. Zufall für Gewinner nur über `MUH.randInt` / `MUH.shuffle`, nie `Math.random`.

Zuschauer sehen den Stream 2 bis 10 Sekunden verzögert: Chatbefehle dürfen keine schnellen Reaktionen verlangen.
Ein Spiel muss mit 1 und mit 500 Mitspielern funktionieren.

## Alunas Einblendungen

Über dem Spiel liegen Webcam und Chat (links), ein Zielzähler (rechts oben) und Logos (rechts unten). Was man lesen oder
anklicken muss, gehört in die freien Rechtecke aus `MUH.frei` (`oben`, `mitte`, `unten`, `rechts`, siehe `js/layout.js`).
Figuren dürfen überall sein. Im Testmodus zeigt die Vorschau die verdeckten Flächen.

Verlosungen können `MUH.kamera` (`js/kamera.js`) nutzen: ziehen, zoomen, Namen anklicken und suchen. Die Kamera ändert nur den
Blick, nie das Ergebnis.
