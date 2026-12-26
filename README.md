# Muh-Arcade

Browserspiele für Aluna Hime und ihren Twitch-Chat. Reine statische Seiten: kein Server, kein Login, kein Build.

## Benutzen

1. `index.html` öffnen (oder die GitHub-Pages-Adresse), Kanalnamen eintragen, **Verbinden**. Der Kanal wird gemerkt.
   Direktlink: `index.html?channel=KANALNAME`
2. Spiel wählen, Fenster in OBS als Fenster- oder Browseraufnahme zeigen.
3. Der Chat macht vor dem Start mit `!muh` mit. In Tabu, Muhntagsmaler, Lügenstall, Doppelt gemuht und Baby-Freistoß schreibt jeder einfach mit. Bei Verlosungen lässt sich das Kennwort ändern.

**Testmodus** (oben rechts) schickt erfundene Zuschauer in den Chat. Beim Ausschalten fliegen sie aus der Lobby.
In der grünen Leiste darunter:

- **Testchat öffnen:** zweites Fenster, in dem du selbst als ein oder mehrere erfundene Zuschauer schreibst. Beide Fenster nebeneinander
  legen, denn ein verdecktes Spielfenster hält der Browser an. Die Streamverzögerung (0 bis 15 s) hält deine Nachrichten zurück.
- **Mitspieler:** wie viele erfundene Mitspieler mitlaufen. „keine“, wenn nur du den Chat spielst.
- **Aluna spielt:** ein Autopilot in drei Stufen übernimmt Alunas Seite, sobald die Runde läuft. Er sieht nur, was auch sie sieht.
  In Tabu gibt er statt Erklärungen nur Buchstabenhinweise, in Doppelt gemuht versteht er nur Tipps, die auf einer Wortkarte stehen.
  Bei beiden sagt die Siegquote deshalb wenig über echte Runden.
- **Messwerte:** Dauer, Ergebnis, Beteiligung und Befehle jeder Testrunde, Siegquoten je Spiel, mit Kopierknopf.

## Verlosungen

Der Gewinner wird mit `crypto.getRandomValues` ermittelt, bevor die Animation beginnt. Jeder Account steht genau einmal
im Lostopf. Jede Ziehung wird beim Start in „Letzte Ziehungen“ eingetragen, auch wenn sie abgebrochen wird.
Nachprüfen: `tests/zufall.html` öffnen.

## Auf GitHub Pages stellen

Ordnerinhalt in ein Repository schieben, dann *Settings → Pages → Deploy from a branch → main / (root)*.

## Alunas geheimes Fenster

In Tabu und Muhntagsmaler öffnet sich ein eigenes Fenster für Aluna. Es zeigt erst etwas, wenn sie bestätigt, dass es auf dem anderen
Monitor liegt. Gespeichert wird nichts. Alle anderen Spiele brauchen weder Fenster noch Code.

## Entwickeln

Neue Spiele: siehe `docs/SPIEL-API.md`. Schrift: Fredoka (SIL Open Font License, `assets/fredoka-LICENSE.txt`).
