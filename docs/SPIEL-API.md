# Ein Spiel hinzufügen

Eine Datei in `js/games/`, eingebunden in `index.html` vor `js/app.js`. Kein Build, keine Abhängigkeiten.

```js
MUH.games.push({
  id: 'angeln', cat: 'duell',        // 'duell' = Aluna gegen Chat, 'los' = Verlosung
  order: 1, name: '…', tagline: '…', rules: ['…'],
  min: 1,                            // Mindestzahl Mitspieler
  noJoin: false, noJoinText: '…',    // true: ohne Beitritt, der ganze Chat spielt mit
  options: [{ id: 'level', label: 'Schwierigkeit', def: 'normal', choices: [['leicht', 'Leicht'], ['normal', 'Normal']] }],
  icon(g) {},                        // Kartenbild, 320x208 Einheiten
  start({ stage, players, order, opts, finish }) {
    // stage: DOM-Element; players: [{id, login, name, color, isStreamer, isTest}]
    // order: nur Verlosungen, order[0] ist der bereits feststehende Gewinner
    return {
      chat(m) {},                    // m = {user, text, cmd, args}; cmd ohne "!" und klein, sonst ''
      demo(user) { return '!hoch'; },// Text eines Testzuschauers, oder null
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
