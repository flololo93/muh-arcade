# Muh-Arcade

Browserspiele für Aluna Hime und ihren Twitch-Chat. Reine statische Seiten: kein Server, kein Login, kein Build.

## Benutzen

1. `index.html` öffnen (oder die GitHub-Pages-Adresse), Kanalnamen eintragen, **Verbinden**. Der Kanal wird gemerkt.
   Direktlink: `index.html?channel=KANALNAME`
2. Spiel wählen, Fenster in OBS als Fenster- oder Browseraufnahme zeigen.
3. Der Chat macht mit `!muh` mit. Bei Verlosungen lässt sich das Kennwort ändern.

**Testmodus** (oben rechts) schickt erfundene Zuschauer in den Chat. Beim Ausschalten fliegen sie aus der Lobby.
In der grünen Leiste darunter:

- **Testchat öffnen:** zweites Fenster, in dem du selbst als ein oder mehrere erfundene Zuschauer schreibst. Beide Fenster nebeneinander
  legen, denn ein verdecktes Spielfenster hält der Browser an. Die Streamverzögerung (0 bis 15 s) hält deine Nachrichten zurück.
- **Mitspieler:** wie viele erfundene Mitspieler mitlaufen. „keine“, wenn nur du den Chat spielst.
- **Aluna spielt:** ein Autopilot in drei Stufen übernimmt Alunas Seite, sobald die Runde läuft. Er sieht nur, was auch sie sieht.
  In der Tabu-Falle kann er nicht locken wie ein Mensch und gibt stattdessen Buchstabenhinweise. In Doppelt gemuht versteht er nur Tipps,
  die als Tabu-Wort auf einer Karte stehen. Bei beiden sagt die Siegquote deshalb wenig über echte Runden.
- **Messwerte:** Dauer, Ergebnis, Beteiligung und Befehle jeder Testrunde, Siegquoten je Spiel, mit Kopierknopf.

## Verlosungen

Der Gewinner wird mit `crypto.getRandomValues` ermittelt, bevor die Animation beginnt. Jeder Account steht genau einmal
im Lostopf. Jede Ziehung wird beim Start in „Letzte Ziehungen“ eingetragen, auch wenn sie abgebrochen wird.
Nachprüfen: `tests/zufall.html` öffnen.

## Auf GitHub Pages stellen

Ordnerinhalt in ein Repository schieben, dann *Settings → Pages → Deploy from a branch → main / (root)*.

## Geheime Rollen und Wörter

Der Chat öffnet `mitspielen.html` und gibt Rundencode (drei Buchstaben) und Twitch-Namen ein (Lügenstall, Doppelt gemuht).
In der Tabu-Falle öffnet das Spiel ein eigenes Fenster für Aluna. Es zeigt erst etwas, wenn sie bestätigt, dass es auf dem
anderen Monitor liegt. Gespeichert wird nichts. Lügenstall und Doppelt gemuht beruhen auf Fairness: Wer den Code kennt,
kann das Wort oder fremde Hinweise nachsehen.

## Entwickeln

Neue Spiele: siehe `docs/SPIEL-API.md`. Schrift: Fredoka (SIL Open Font License, `assets/fredoka-LICENSE.txt`).
