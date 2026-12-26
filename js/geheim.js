/* Geheime Infos ohne Server: Bühne und Handyseite rechnen aus dem Rundencode (und dem Namen) dasselbe aus.
   Alunas Tabu-Wort geht nur direkt an das Fenster, das ihr Spiel geöffnet hat. */
(() => {
  'use strict';
  const M = window.MUH, { el } = M;
  const G = M.geheim = {};

  /* ---------- Rundencodes: genau drei Buchstaben. Der erste sagt, welches Spiel. ---------- */
  // Keine Vokale, damit keine Wörter entstehen, und nichts, was man verwechselt (I/L, O/Q, C/G, M/N, U/V, Y)
  const ABC = 'BDFGHKMPRSTVWXZ', ERSTE = { stall: 'BFKSW', einmal: 'DGHMT' };
  const PFUI = /SS|KK|HH|XX|SX|KZ|FTZ|FKT|FKF|FGT|SHT|WTF|GTF|KMS|BMS|BDM|BDS|STD|TDS|SDS|WHR|HRS|MTF|KPD|SPD|FDP|DKP|GHB|SHZ|SBH/;
  G.newCode = (spiel) => { let c; do c = M.pick(ERSTE[spiel]) + M.pick(ABC) + M.pick(ABC); while (PFUI.test(c)); return c; };
  // Groß, klein und Leerzeichen sind egal. Ungültig = ''.
  G.cleanCode = (input) => { const c = String(input || '').toUpperCase().replace(/[^A-Z]/g, ''); return c.length === 3 && [...c].every((x) => ABC.includes(x)) && G.codeGame(c) ? c : ''; };
  G.codeGame = (code) => Object.keys(ERSTE).find((k) => code && ERSTE[k].includes(code[0])) || '';
  G.cleanLogin = (name) => String(name || '').trim().toLowerCase().replace(/^@/, '');

  /* ---------- Wörter vergleichen ---------- */
  G.norm = (s) => String(s).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const ENDUNGEN = new Set(['', 's', 'n', 'e', 'en', 'er', 'es', 'ern', 'ns']);
  // Ist token das Wort der Karte (inkl. einfacher Beugung und eingetragener Formen)?
  G.sameWord = (token, card) => {
    const t = G.norm(token);
    return card.forms.some((f) => { const w = G.norm(f); return t.startsWith(w) && ENDUNGEN.has(t.slice(w.length)); });
  };
  G.saysWord = (text, card) => String(text).split(/[^\p{L}\p{N}]+/u).some((tok) => tok && G.sameWord(tok, card));
  // Stamm ohne Umlaute und Endung, um zu nahe Tipps auszusortieren
  G.stem = (s) => {
    const n = String(s).toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const cut = n.replace(/(ern|en|er|es|e|n|s)$/, '');
    return cut.length >= 3 ? cut : n;
  };
  G.tooClose = (clue, card) => {
    const c = G.stem(clue);
    return card.forms.some((f) => { const w = G.stem(f); return (w.length < 4 ? c.startsWith(w) : c.includes(w)) || (c.length >= 4 && w.includes(c)); });
  };

  /* ---------- Karten: "Wort/weitere Formen: fünf Tabuwörter | weitere erfundene Tipps (nur für Testzuschauer und Autopilot)" ---------- */
  G.CARDS = `Kuh/Kühe: Milch, Muh, Stall, Euter, Weide | Bauernhof, Hörner, Kalb, Flecken, Wiese, Glocke, Gras, melken
Käse: Milch, Maus, Pizza, Scheibe, Löcher | Gouda, gelb, Schweiz, Raclette, Toast, würzig, Fondue, Cheddar
Milch: Kuh, weiß, Glas, Müsli, trinken | Kalzium, Joghurt, flüssig, Karton, Frühstück, Cornflakes, Latte, Hafer
Kakao: Schokolade, heiß, Milch, Tasse, Winter | Marshmallow, Pulver, gemütlich, Sahne, Kindheit, umrühren, Nesquik, süß
Schokolade: süß, braun, Tafel, Kakao, naschen | Osterhase, Nougat, schmelzen, Adventskalender, Stück, Bitter, Milka, Glück
Pizza/Pizzen: Italien, Käse, Salami, rund, Lieferdienst | Ofen, Hefeteig, Ananas, Neapel, Karton, Tomate, belegen, Oregano
Döner: Fleisch, Brot, Soße, scharf, Imbiss | Drehspieß, Berlin, Türkei, Salat, Knoblauch, Mitternacht, Fladen, Zwiebeln
Nudel: Pasta, Spaghetti, Soße, kochen, Italien | lang, Bolognese, Gabel, Suppe, Weizen, Ramen, Pesto, Teig
Erdbeere: rot, Sommer, Frucht, Sahne, Marmelade | pflücken, Feld, Bowle, Torte, Punkte, süß, Beet, Joghurt
Wassermelone: grün, rot, Kerne, Sommer, Frucht | riesig, saftig, Melone, Freibad, spucken, Streifen, erfrischend, schwer
Eis: kalt, Kugel, Waffel, Sommer, schlecken | Becher, Vanille, Gefrierfach, Diele, Winter, schmelzen, Stracciatella, lecken
Popcorn: Kino, Mais, salzig, süß, Film | Tüte, Mikrowelle, knallen, Snack, Karamell, Jahrmarkt, Butter, Netflix
Pfannkuchen: Teig, Ei, Pfanne, flach, Sirup | wenden, Crêpe, Zimt, Apfelmus, Sonntag, stapeln, Mehl, Nutella
Kaffee: morgens, Tasse, Koffein, wach, Bohne | Espresso, Maschine, Montag, Büro, Barista, schwarz, Latte, Pause
Strohhalm/Strohhalme: trinken, Glas, saugen, Plastik, Röhre | Cocktail, bunt, Papier, Schildkröte, Becher, knicken, Limonade, schlürfen
Frühstück: morgens, Brötchen, essen, Müsli, Aufstehen | Marmelade, Rührei, Sonntag, Tisch, Croissant, Hotel, Hunger, Orangensaft
Zwiebel: weinen, schneiden, Schichten, Gemüse, scharf | Küche, Tränen, Knolle, Ringe, Döner, Lauch, braten, Geruch
Banane: gelb, krumm, Affe, Schale, Frucht | Minion, Obst, Tropen, Split, ausrutschen, Kalium, Staude, Milchshake
Keks: backen, Krümel, süß, Dose, Teig | Milch, Oreo, Krümelmonster, Butter, Oma, Glas, knusprig, Schoko
Kuchen: backen, Geburtstag, Kerzen, süß, Torte | Ofen, Sahne, Sonntag, Oma, Stück, Rührteig, Streusel, Hochzeit
Katze: Miau, Haustier, schnurren, Kratzbaum, Maus | Pfote, Fell, Schnurrhaare, kratzen, Kater, Thunfisch, Karton, arrogant
Hund/Hündin: bellen, Leine, Gassi, Haustier, Knochen | Wau, Pfote, Welpe, treu, Napf, Dackel, Schwanzwedeln, Stöckchen
Pferd: reiten, Sattel, Wiehern, Hufe, Stall | Galopp, Mähne, Koppel, Cowboy, Karotte, Pony, Hufeisen, Fohlen
Schwein: rosa, Grunzen, Schlamm, Schnitzel, Ringelschwanz | Bauernhof, Glück, Ferkel, Rüssel, Speck, Peppa, Sparen, Trüffel
Huhn/Hühner: Ei, Federn, Gackern, Hahn, Stall | Küken, Bauernhof, Korn, Nugget, Henne, Schnabel, Omelett, Stange
Schaf: Wolle, Mäh, Herde, zählen, weiß | Pullover, Lamm, blöken, Schäfer, Weide, Deich, Locken, einschlafen
Frosch/Frösche: grün, quaken, Teich, hüpfen, Prinz | Kröte, Zunge, Fliege, Kermit, Tümpel, Laich, Seerose, küssen
Pinguin: Eis, Frack, Vogel, watscheln, kalt | Antarktis, schwarzweiß, Fisch, Kolonie, Linux, tauchen, rutschen, Kaiser
Elefant: Rüssel, grau, groß, Afrika, Ohren | Stoßzähne, Zoo, Gedächtnis, Porzellanladen, Dumbo, trompeten, Safari, Benjamin
Hai: Meer, Zähne, Flosse, Angst, Film | Ozean, Surfer, gefährlich, Tauchen, Raubfisch, Käfig, Hammer, Blut
Einhorn/Einhörner: Pferd, Regenbogen, Glitzer, Fabelwesen, rosa | Horn, magisch, Mädchen, weiß, Zucker, Märchen, Kitsch, Zauberwald
Drache: Feuer, fliegen, Schuppen, Ritter, Schatz | Höhle, Game, Echse, Prinzessin, zähmen, Smaug, Flügel, Mythos
Biene: Honig, gelb, Stachel, Blüte, summen | Bienenstock, fleißig, Imker, Maja, Pollen, Wachs, Streifen, Königin
Schmetterling: Raupe, Flügel, bunt, fliegen, Bauch | Frühling, Kokon, Verwandlung, Wiese, zart, Sommer, Admiral, flattern
Spinne: Netz, Beine, Angst, Insekten, Ecke | Faden, acht, Keller, krabbeln, Tarantel, eklig, Peter, Fliege
Tastatur: tippen, Tasten, Computer, Maus, schreiben | QWERTZ, mechanisch, klackern, Buchstaben, Leertaste, Gaming, RGB, Tisch
Controller: Konsole, Knöpfe, zocken, Hände, Joystick | Playstation, Xbox, Vibration, Gamepad, werfen, Drift, Batterie, Sofa
Headset: Ohren, Mikrofon, hören, Kopf, sprechen | Gaming, Kabel, Discord, Bügel, laut, Musik, Bluetooth, Voicechat
Bildschirm: Monitor, Computer, gucken, Pixel, Fernseher | flimmern, schwarz, Zoll, HDMI, hell, Auflösung, Büro, Rahmen
Webcam: Kamera, Gesicht, Stream, filmen, Computer | Beleuchtung, Videocall, abkleben, Bild, Homeoffice, Linse, Autofokus, Ring
Emote: Chat, Smiley, Bildchen, Twitch, Abo | KEKW, lachen, Gesicht, bunt, Kappa, Symbol, Reaktion, animiert
Lag: Internet, langsam, ruckeln, Ping, Verbindung | Standbild, Router, Ausrede, verloren, Verzögerung, Server, nervig, Sterben
Bug: Fehler, Spiel, Programm, kaputt, Update | Glitch, Käfer, Patch, Entwickler, Absturz, Code, Bethesda, lustig
Endboss/Endbosse: Gegner, Ende, schwer, Kampf, Level | Lebensbalken, Musik, riesig, Phase, Finale, Dungeon, Bowser, sterben
Speedrun: schnell, Rekord, Zeit, Spiel, durchspielen | Glitch, Weltrekord, Mario, Uhr, Übung, Marathon, Abkürzung, Any
Schatz/Schätze: Truhe, Gold, Pirat, Karte, vergraben | Insel, Kiste, Juwelen, suchen, reich, Drache, Freundin, Münzen
Zombie: tot, Gehirn, beißen, langsam, Apokalypse | Untot, Virus, Horde, Friedhof, grün, Walking, stöhnen, Biss
Ritter: Rüstung, Schwert, Burg, Pferd, Mittelalter | Drachen, König, Turnier, Lanze, Helm, Tafelrunde, edel, Playmobil
Schwert: Klinge, Ritter, scharf, Kampf, Waffe | Metall, Excalibur, Schmied, fechten, Samurai, spitz, Scheide, Minecraft
Zauberer: Magie, Stab, Hut, Zauber, Merlin | Bart, Gandalf, Kaninchen, Harry, Umhang, Trank, Turm, Mana
Rakete: Weltall, Start, Mond, fliegen, Astronaut | NASA, Mars, Countdown, Silvester, Triebwerk, Elon, Galaxie, laut
Roboter: Maschine, Metall, Technik, programmieren, Beep | Wall-E, Zukunft, Staub, künstlich, Blech, Arme, Fabrik, Lego
Handy: Telefon, Apps, anrufen, Akku, Display | Selfie, Hülle, Touch, WhatsApp, klingeln, Hosentasche, laden, Whatsapp
Passwort/Passwörter: geheim, Login, Zeichen, vergessen, Konto | Sicherheit, Sternchen, Schlüssel, merken, ändern, Hacker, Buchstaben, Email
Internet: online, Netz, WLAN, surfen, Computer | Browser, Memes, Router, weltweit, Google, Kabel, Neuland, suchen
Bett: schlafen, Kissen, Decke, Matratze, müde | gemütlich, Traum, Nacht, Zimmer, Frame, kuscheln, Laken, Morgen
Kissen: weich, Kopf, Bett, schlafen, Schlacht | Federn, Sofa, bequem, Bezug, Nacht, kuscheln, Nacken, Daunen
Socke: Fuß, Paar, Schuh, stricken, verloren | Wolle, Loch, Waschmaschine, stinken, Sandale, Dobby, Zehen, warm
Regenschirm: nass, Wetter, aufspannen, Tropfen, vergessen | Regen, Rihanna, Griff, stehenlassen, windig, faltbar, trocken, Pfütze
Staubsauger: Boden, putzen, laut, Schmutz, Beutel | Teppich, Kabel, Katze, Samstag, saugen, Dyson, Haushalt, Krümel
Kühlschrank/Kühlschränke: kalt, Küche, Essen, Tür, Strom | Licht, Magnet, Joghurt, summen, Gemüsefach, Snack, nachts, groß
Badewanne: Wasser, Schaum, Ente, entspannen, nass | Kerzen, Quietscheente, Stöpsel, Kleopatra, warm, Feierabend, Salz, plantschen
Zahnbürste: Mund, putzen, Pasta, morgens, Borsten | elektrisch, Karies, zweimal, Becher, Zahnarzt, Minze, schrubben, abends
Spiegel: Gesicht, Glas, sehen, Bad, sieben | Schneewittchen, Selfie, Spieglein, verkehrt, Scherben, Friseur, Wand, eitel
Wecker: morgens, klingeln, aufstehen, Uhr, nervig | Snooze, Montag, früh, Alarm, Nachttisch, Schule, hassen, piepen
Brille: Augen, sehen, Gläser, Nase, Optiker | Streber, Harry, lesen, beschlagen, Sonne, Gestell, blind, Fielmann
Geschenk: Geburtstag, Schleife, auspacken, Weihnachten, Papier | Überraschung, Freude, Schachtel, Gutschein, schenken, Band, Socken, umtauschen
Weihnachten: Baum, Geschenke, Dezember, Plätzchen, Santa | Rentier, Stollen, Familie, Lichter, Advent, Schnee, Lebkuchen, Heiligabend
Halloween: Kürbis, Kostüm, gruselig, Süßes, Oktober | Geist, Gespenst, Klingeln, Hexe, Schminke, Skelett, Süßigkeiten, Grusel
Geburtstag: Kuchen, Geschenke, Kerzen, älter, Party | Luftballon, Jahr, singen, einladen, Überraschung, Glückwunsch, Hut, dreißig
Schneemann/Schneemänner: Winter, Karotte, kalt, Kugeln, bauen | Olaf, Schal, Garten, schmelzen, Zylinder, weiß, rollen, Frost
Regenbogen: bunt, Sonne, Farben, Himmel, Einhorn | Goldtopf, Kobold, Pride, Bogen, Wetter, Regen, sieben, Prisma
Gewitter: Blitz, Donner, Regen, laut, Wolken | Sturm, Angst, Hund, Sommer, Strom, Pokemon, dunkel, schwül
Strand/Strände: Meer, Sand, Urlaub, Sonne, Handtuch | Sandburg, Muscheln, Sonnenbrand, Bikini, Wellen, Volleyball, Palme, barfuß
Urlaub: reisen, Strand, Koffer, frei, Hotel | Mallorca, Pause, Sommer, Entspannung, Postkarte, Flieger, Pool, Balkonien
Flugzeug: fliegen, Pilot, Flughafen, Himmel, Flügel | Boeing, Stewardess, Turbulenzen, Ticket, Fensterplatz, Urlaub, Tomatensaft, landen
Fahrrad/Fahrräder: treten, Pedale, Helm, Reifen, Klingel | Sattel, Kette, Sport, Speiche, Holland, Drahtesel, Lenker, platt
Trampolin: springen, hüpfen, Garten, hoch, Netz | Kinder, Salto, Sprung, Federn, Sport, Turnen, Spaß, Hof
Gitarre: Saiten, Musik, spielen, Lagerfeuer, Rock | Akkord, zupfen, Hero, Solo, akustisch, Band, Wonderwall, Plektrum
Karaoke: singen, Mikrofon, Musik, Text, Bar | schief, Japan, betrunken, Bühne, Freunde, Party, Duett, peinlich
Traktor: Bauer, Feld, fahren, Reifen, Acker | Anhänger, laut, grün, ziehen
Heu: Gras, trocken, Scheune, Stroh, Ballen | Futter, Pferd, Sommer
Glocke: läuten, Kirche, Kuh, Hals, bimmeln | Turm, Ton, Ostern
Joghurt: Becher, Löffel, Milch, Frucht, Kühlregal | Müsli, natur, Deckel
Butter: Brot, streichen, Milch, Fett, gelb | Messer, schmelzen, Brezel
Sahne: Torte, schlagen, Milch, Kuchen, weiß | Kakao, süß, Sprühdose
Spaghetti: Nudeln, Italien, Tomatensoße, lang, Gabel | Bolognese, drehen, Teller
Pommes: Kartoffel, Ketchup, frittieren, Salz, Mayo | Freibad, rotweiß, Burger
Burger: Fleisch, Brötchen, Pommes, Käse, McDonalds | Salat, Patty, Fastfood
Sushi: Fisch, Reis, Japan, roh, Stäbchen | Lachs, Wasabi, Rolle
Suppe: Löffel, heiß, Teller, flüssig, Brühe | krank, Nudeln, Topf
Salat: grün, Gurke, Blätter, Dressing, gesund | Tomate, Schüssel, Essig
Tomate: rot, Ketchup, Gemüse, rund, Salat | Strauch, Soße, Pizza
Gurke: grün, Salat, Gemüse, sauer, lang | Glas, Scheibe, Wasser
Kartoffel: Pommes, Knolle, Püree, schälen, Erde | Chips, Acker, Klöße
Möhre: orange, Hase, Gemüse, Karotte, knabbern | Augen, Schneemann, Erde
Knoblauch: Vampir, Zehe, stinken, Geruch, würzen | Döner, Brot, Atem
Ananas: Pizza, Hawaii, gelb, Frucht, stachelig | Tropen, süß, Dose
Apfel/Äpfel: Baum, rot, Obst, Schneewittchen, Kern | Mus, Saft, grün
Zitrone: sauer, gelb, Frucht, Saft, Limo | Tequila, auspressen, Tee
Kirsche: rot, Kern, Baum, Frucht, Sommer | Paar, Saft, Torte
Marmelade: Brot, Erdbeere, Frühstück, süß, Glas | Toast, kochen, Oma
Honig: Biene, süß, Tee, gelb, Bär | klebrig, Brot, Glas
Nutella: Brot, Schokolade, Haselnuss, streichen, Glas | Frühstück, Löffel, braun
Waffel: Eisen, Puderzucker, Teig, Eis, süß | Kirschen, Herz, Duft
Lebkuchen: Weihnachten, Haus, Hexe, Gewürz, Nürnberg | Herz, Dezember, süß
Kaugummi: kauen, Blase, kleben, Minze, Mund | Schuh, Schule, Automat
Lolli: lutschen, Stiel, süß, Zucker, rund | Kind, Mund, bunt
Gummibärchen: Haribo, bunt, süß, Tüte, kauen | Goldbär, weich, naschen
Chips: Tüte, Kartoffel, knuspern, Paprika, Fernsehen | Sofa, salzig, krümeln
Brezel: Bayern, Salz, Bäcker, Knoten, Lauge | Bier, Butter, Oktoberfest
Toast: Brot, Scheibe, rösten, Frühstück, knusprig | Butter, viereckig, braun
Ei/Eier: Huhn, Ostern, Schale, Frühstück, kochen | gelb, Pfanne, Karton
Limonade: trinken, süß, Zitrone, Sprudel, Flasche | Sommer, kalt, Fanta
Tee: heiß, Beutel, Tasse, trinken, Kräuter | England, krank, Kanne
Maus/Mäuse: Käse, Katze, klein, Computer, grau | Falle, Loch, piepsen
Hamster: Rad, Backen, Käfig, klein, Haustier | nagen, Nacht, Fell
Hase: Ostern, Ohren, Möhre, hoppeln, Kaninchen | Fell, Wiese, schnell
Fuchs/Füchse: rot, schlau, Wald, Schwanz, Hühner | orange, Gans, Bau
Wolf/Wölfe: Rudel, heulen, Mond, Rotkäppchen, Wald | Schaf, böse, grau
Bär: Honig, braun, Wald, Winterschlaf, Tatze | groß, Teddy, Fell
Löwe: König, Mähne, Afrika, brüllen, Raubkatze | Zirkus, Zoo, Simba
Tiger: Streifen, orange, Raubkatze, Dschungel, Asien | Zoo, schwarz, gefährlich
Giraffe: Hals, lang, Flecken, Afrika, groß | Zoo, Blätter, gelb
Affe: Banane, klettern, Zoo, Baum, Schimpanse | lustig, Dschungel, Fell
Krokodil: Zähne, grün, Fluss, Maul, Reptil | gefährlich, Kasperle, Nil
Schildkröte: Panzer, langsam, alt, Reptil, Meer | Ninja, grün, Salat
Schlange: beißen, Gift, zischen, lang, warten | Kasse, Zunge, kriechen
Schnecke: langsam, Haus, Schleim, kriechen, Garten | Salat, Spur, Regen
Igel: Stacheln, Winterschlaf, Laub, klein, Garten | Kugel, Nacht, süß
Eule: Nacht, Harry, Vogel, Augen, weise | Wald, fliegen, Kopf
Papagei: bunt, sprechen, Vogel, Pirat, Feder | Käfig, Schulter, laut
Ente: Teich, quaken, Badewanne, Vogel, Brot | gelb, schwimmen, Donald
Delfin: Meer, springen, schlau, Flipper, schwimmen | Sprung, grau, Show
Wal: groß, Meer, Säugetier, blau, Fontäne | Orca, Free, schwimmen
Krake: Tentakel, Arme, acht, Meer, Tinte | Tintenfisch, Saugnapf, Paul
Qualle: Meer, glibberig, brennen, Strand, durchsichtig | Spongebob, schweben, Tentakel
Dinosaurier: ausgestorben, Rex, Urzeit, Jurassic, Fossil | Knochen, Meteorit, riesig
Panda: Bambus, China, schwarz, weiß, Bär | süß, Zoo, faul
Koala: Australien, Eukalyptus, schlafen, Baum, grau | faul, süß, klettern
Känguru: Australien, Beutel, springen, hüpfen, boxen | Baby, Schwanz, Schnapspralinen
Faultier: langsam, Baum, hängen, schlafen, träge | Krallen, Dschungel, süß
Waschbär: Maske, Müll, Pfoten, nachts, waschen | klauen, Dachboden, süß
Kamel: Wüste, Höcker, Wasser, reiten, Sand | Oase, spucken, heiß
Lama: Spucke, Wolle, Anden, Peru, Alpaka | Fell, frech, Fortnite
Marienkäfer: Punkte, rot, Glück, Insekt, klein | fliegen, schwarz, Läuse
Mücke: stechen, jucken, Sommer, Blut, summen | Nacht, Spray, See
Ameise: klein, Haufen, krabbeln, fleißig, Insekt | Straße, stark, Picknick
Vampir: Blut, Zähne, Knoblauch, Sarg, Fledermaus | Dracula, Nacht, Sonne
Hexe: Besen, Zauber, Warze, Kessel, Hut | Hänsel, Märchen, Katze
Geist: Laken, spuken, Schloss, weiß, unsichtbar | Buh, Halloween, Pacman
Meerjungfrau: Flosse, Arielle, Wasser, Fisch, singen | Haare, Muschel, Prinz
Prinzessin: Krone, Schloss, König, Kleid, Märchen | Peach, rosa, Kuss
König: Krone, Thron, Schloss, herrschen, Königin | Reich, Schach, Zepter
Pirat: Schiff, Schatz, Augenklappe, Säbel, Meer | Haken, Jack, Papagei
Ninja: Japan, schwarz, Schwert, leise, Kämpfer | Maske, Wurfstern, Schatten
Detektiv: Lupe, Fall, Sherlock, ermitteln, Spur | Conan, Mord, Hut
Superheld: Umhang, Marvel, retten, Kräfte, Batman | Maske, fliegen, Film
Clown: Nase, Zirkus, rot, lustig, schminken | Grusel, Schuhe, Ballon
Astronaut: Weltall, Mond, Rakete, Helm, Nasa | schwerelos, Anzug, Sterne
Alien: Ufo, Weltall, grün, Planet, außerirdisch | Antennen, Area, Film
Ufo: Alien, fliegen, Weltall, Untertasse, unbekannt | Licht, Kuh, Strahl
Mond: Nacht, Himmel, Sterne, Astronaut, rund | Käse, voll, Wolf
Sonne: warm, Himmel, gelb, scheinen, Sommer | Brille, hell, Brand
Stern: Himmel, Nacht, funkeln, leuchten, Mond | Schnuppe, Wunsch, gelb
Vulkan: Lava, ausbrechen, Berg, heiß, Asche | Island, rot, Rauch
Wüste: Sand, heiß, Kamel, trocken, Sahara | Oase, Durst, Kaktus
Kaktus/Kakteen: stachelig, Wüste, grün, Pflanze, Wasser | pieksen, Topf, Lied
Insel: Meer, Palme, einsam, Strand, Wasser | Schatz, Urlaub, Mallorca
Dschungel: Urwald, Tarzan, Affe, Lianen, Tropen | grün, Camp, feucht
Wald/Wälder: Bäume, Pilze, spazieren, grün, Reh | Förster, dunkel, Moos
Pilz: Wald, giftig, sammeln, Hut, Mario | Pizza, Champignon, Herbst
Schnee: kalt, weiß, Winter, Flocke, Ski | Ball, Schlitten, Dezember
Regen: nass, Wolke, Wetter, Tropfen, Schirm | Pfütze, grau, Herbst
Sturm/Stürme: Wind, Wetter, wehen, Blitz, stark | Baum, Dach, Orkan
Wolke: Himmel, Regen, weiß, weich, fliegen | grau, flauschig, Form
Blume: Garten, blühen, Vase, gießen, Rose | Strauß, Biene, Duft
Rose: rot, Dornen, Liebe, Blume, Valentinstag | Strauß, Duft, Bachelor
Minecraft: Blöcke, Creeper, bauen, Spitzhacke, Würfel | Steve, Diamant, Mojang
Mario: Luigi, Klempner, Nintendo, Peach, Pilz | Schnurrbart, rot, springen
Pokémon: Pikachu, fangen, Ball, Ash, Nintendo | Arena, Karten, Trainer
Tetris: Steine, Reihe, drehen, Blöcke, fallen | russisch, Musik, Gameboy
Sims: Leben, Haus, Pool, simulieren, bauen | Simoleons, Leiter, grün
Fortnite: Battle, Royale, bauen, Bus, Skin | Tanz, Epic, Insel
Among: Impostor, Crewmate, sus, Raumschiff, Verräter | vent, Meeting, Weltall
Konsole: Playstation, spielen, Controller, Xbox, Nintendo | Fernseher, Switch, zocken
Computer: Tastatur, Maus, Rechner, Bildschirm, PC | Technik, arbeiten, Laptop
Laptop: tragbar, Computer, klappen, Akku, Tastatur | Uni, Tasche, Mac
Mikrofon: sprechen, Ton, singen, laut, aufnehmen | Stream, Podcast, Bühne
Kopfhörer: Musik, Ohren, hören, Kabel, Headset | Bluetooth, laut, Bus
Twitch: Stream, lila, Chat, Follower, Sub | live, Emote, Aluna
Youtube: Video, Kanal, Abo, Klicken, Google | Daumen, Werbung, rot
Raid: Zuschauer, Stream, überfallen, schicken, Twitch | Ende, Kanal, WoW
Moderator: Chat, bannen, Schwert, aufpassen, Regeln | timeout, grün, Twitch
Meme: lustig, Bild, Internet, Witz, teilen | Reddit, Katze, Humor
Selfie: Foto, Handy, Arm, Kamera, Gesicht | Instagram, Stange, lächeln
Cosplay: Kostüm, Anime, verkleiden, Convention, Figur | nähen, Perücke, Messe
Anime: Japan, Zeichentrick, Manga, Naruto, Serie | Augen, Opening, Haare
Tattoo: Haut, Nadel, stechen, Farbe, Arm | Tinte, Motiv, Rose
Netflix: Serie, streamen, Filme, chillen, Abo | rot, Tudum, Folge
Kino: Film, Popcorn, Leinwand, Karten, dunkel | Sitz, Cola, Premiere
Fernseher: gucken, Bildschirm, Wohnzimmer, Sender, Fernbedienung | Sofa, Netflix, Programm
Sofa: sitzen, Wohnzimmer, gemütlich, Couch, Kissen | Fernsehen, liegen, Decke
Stuhl/Stühle: sitzen, Tisch, Beine, Lehne, Holz | Büro, kippeln, Gaming
Tisch: Stuhl, essen, Platte, Beine, Holz | Decke, Küche, Tennis
Lampe: Licht, hell, leuchten, Birne, Strom | Schalter, Decke, Ikea
Tür: öffnen, Klinke, schließen, Eingang, klopfen | Schloss, Holz, Klingel
Schlüssel: Schloss, Tür, öffnen, verlieren, Bund | Auto, Haus, Metall
Fenster: Glas, putzen, öffnen, rausschauen, Scheibe | Vorhang, Windows, Licht
Toilette: Klo, Papier, spülen, Bad, sitzen | Pinkeln, Deckel, Bürste
Dusche: nass, waschen, Bad, singen, Wasser | Shampoo, warm, morgens
Seife: waschen, Hände, Schaum, sauber, rutschig | Duft, Bad, Blase
Waschmaschine: Wäsche, Socken, schleudern, sauber, drehen | Trommel, Pulver, Keller
Mikrowelle: heiß, Essen, aufwärmen, piepen, Küche | Popcorn, drehen, schnell
Topf/Töpfe: kochen, Herd, Deckel, Küche, Suppe | Nudeln, Blumen, Metall
Messer: schneiden, scharf, Gabel, Küche, Besteck | Brot, Klinge, spitz
Schere: schneiden, Papier, Stein, scharf, Friseur | basteln, Haare, Spiel
Rucksack/Rucksäcke: tragen, Schule, Rücken, Wandern, Tasche | packen, Inventar, Reise
Koffer: Reise, packen, Urlaub, Flughafen, Rollen | Kleidung, schwer, Hotel
Hut/Hüte: Kopf, Zauberer, tragen, Cowboy, Krempe | Zylinder, Stroh, Sonne
Schuh: Füße, laufen, Socken, anziehen, binden | Paar, Absatz, Sneaker
Hose: anziehen, Beine, Jeans, Gürtel, Kleidung | kurz, Tasche, blau
Schlafanzug/Schlafanzüge: Bett, Nacht, gemütlich, Pyjama, anziehen | müde, Couch, Kuschel
Perücke: Haare, Kopf, falsch, Cosplay, verkleiden | Karneval, blond, Kostüm
Lippenstift: rot, Mund, schminken, küssen, Makeup | Kosmetik, Tasche, matt
Ring: Finger, Hochzeit, Gold, Verlobung, Schmuck | Sauron, Herr, Diamant
Diamant: Edelstein, teuer, glitzern, Ring, Minecraft | hart, blau, Schmuck
Geld: Euro, Bank, bezahlen, reich, Münzen | Scheine, sparen, kaufen
Supermarkt/Supermärkte: einkaufen, Kasse, Rewe, Wagen, Lebensmittel | Aldi, Regal, Liste
Schule: lernen, Lehrer, Noten, Klasse, Kinder | Pause, Tafel, Ferien
Hausaufgaben: Schule, Lehrer, vergessen, lernen, Heft | Mathe, Hund, abschreiben
Mathe: rechnen, Zahlen, Schule, plus, Formel | Taschenrechner, schwer, Pi
Bibliothek: Bücher, leise, lesen, ausleihen, Regal | Uni, lernen, Ausweis
Buch/Bücher: lesen, Seiten, Autor, Geschichte, Papier | Regal, Roman, Harry
Stift: schreiben, Papier, malen, Kugelschreiber, Mine | bunt, Federmappe, Tinte
Zahnarzt/Zahnärzte: Bohrer, Mund, Schmerzen, Angst, Karies | Praxis, putzen, Spritze
Krankenhaus/Krankenhäuser: Arzt, krank, Bett, Operation, Notfall | Pfleger, weiß, Spritze
Polizei: Verbrecher, Blaulicht, Streife, verhaften, Uniform | Handschellen, Auto, Notruf
Feuerwehr: löschen, Brand, Schlauch, rot, Leiter | Blaulicht, Helm, Katze
Auto: fahren, Reifen, Lenkrad, Straße, Motor | Tanken, Hupe, Stau
Bus/Busse: fahren, Haltestelle, Schule, Fahrer, Ticket | voll, gelb, Linie
Zug/Züge: Bahn, Schienen, Verspätung, Bahnhof, fahren | Lok, Ticket, Gleis
Schiff: Meer, Kapitän, Wasser, Hafen, Titanic | Anker, Segel, Boot
Achterbahn: Looping, schnell, Freizeitpark, schreien, Schienen | Europapark, Angst, übel
Zirkus: Clown, Zelt, Manege, Artist, Akrobat | Löwe, Popcorn, Tiere
Kegeln: Kugel, Bahn, neun, umwerfen, Verein | Bowling, Kneipe, rollen
Fußball/Fußbälle: Tor, Ball, Stadion, elf, WM | Verein, Rasen, Trikot
Schach: König, Dame, Brett, Bauer, matt | Turm, Figuren, denken
Puzzle: Teile, zusammensetzen, Bild, tausend, Rand | Geduld, Tisch, suchen
Würfel: sechs, Zahl, rollen, Spiel, Augen | Kniffel, eckig, Glück
Lego: Steine, bauen, bunt, treten, Dänemark | Kinder, Barfuß, Noppen
Feuerwerk: Silvester, Rakete, knallen, bunt, Himmel | laut, Böller, Neujahr
Ostern: Hase, Eier, suchen, bunt, Frühling | Nest, Schokolade, Lamm`
    .split('\n').map((line) => {
      const [forms, rest] = line.split(': '), [tabu, ideen] = rest.split(' | ');
      const f = forms.split('/');
      return { word: f[0], forms: f, tabu: tabu.split(', '), ideen: ideen.split(', ') };
    });

  /* ---------- Alunas geheimes Fenster ----------
     Das Wort steht nur im Speicher des Spiels. Es geht erst an das selbst geöffnete Fenster, wenn Aluna dort bestätigt hat. */
  for (const k of ['geheim.pw', 'geheim.code', 'tabu.recent']) try { localStorage.removeItem('muh.' + k); } catch { /* Reste früherer Versionen */ }
  // Bei file:// kennt der Browser keine Herkunft, dort zählt nur, welches Fenster es ist
  G.herkunft = location.protocol === 'file:' ? '*' : location.origin;
  let win = null, bestaetigt = false, karte = null;
  const senden = () => { if (win && !win.closed && bestaetigt) win.postMessage({ muh: 'karte', karte }, G.herkunft); };
  G.fenster = {
    bereit: () => !!win && !win.closed && bestaetigt,
    // false = Browser hat das Fenster blockiert
    oeffnen() {
      if (win && !win.closed) { win.focus(); return true; }
      bestaetigt = false; win = window.open('aluna.html', 'muh-geheim', 'popup,width=460,height=760');
      return !!win;
    },
    zeige(k) { karte = k; senden(); },
  };
  addEventListener('message', (e) => {
    if (!win || e.source !== win || !e.data) return;
    if (e.data.muh === 'neu') { bestaetigt = false; win.postMessage({ muh: 'hallo' }, G.herkunft); }
    if (e.data.muh === 'bereit') { bestaetigt = true; senden(); }
  });
  addEventListener('pagehide', () => { if (win && !win.closed) win.close(); });

  /* ---------- Lügenstall ---------- */
  G.STALL = [
    { id: 'buerste', name: 'Bürste', opts: ['flausch', 'borste', 'noppen', 'schwamm'] },
    { id: 'tempo', name: 'Tempo', opts: ['schnecke', 'trab', 'galopp', 'turbo'] },
    { id: 'wasser', name: 'Wasser', opts: ['eis', 'frisch', 'warm', 'dampf'] },
    { id: 'schaum', name: 'Schaum', opts: ['erdbeer', 'vanille', 'minze', 'mango'] },
    { id: 'massage', name: 'Massage', opts: ['kraulen', 'kreisen', 'klopfen', 'kitzeln'] },
  ];
  // Jeder Mitspieler kennt einen Regler. Ob er Aluna hilft oder sie anlügt, entscheidet er selbst.
  G.stallPlan = (code) => { const r = M.seeded('stall|' + code); return { right: G.STALL.map(() => Math.floor(r() * 4)) }; };
  G.stallRole = (code, login, plan = G.stallPlan(code)) => {
    const s = Math.floor(M.seeded('rolle|' + code + '|' + G.cleanLogin(login))() * 5);
    return { s, right: plan.right[s] };
  };
  // Sucht einen Code, bei dem sich die Mitspieler möglichst gleichmäßig auf die Regler verteilen
  G.stallCode = (logins) => {
    let best = null; const ideal = Math.floor(logins.length / 5);
    for (let i = 0; i < 150; i++) {
      const code = G.newCode('stall'), n = [0, 0, 0, 0, 0];
      for (const l of logins) n[G.stallRole(code, l, { right: n }).s]++;
      const missing = [0, 1, 2, 3, 4].filter((s) => !n[s]), score = Math.min(...n) - missing.length;
      if (!best || score > best.score) best = { code, score, missing };
      if (score >= ideal * 0.85 && (ideal || missing.length <= 5 - logins.length)) break;
    }
    return best;
  };

  /* ---------- Doppelt gemuht: Wörter einer Partie, gleich auf Bühne und Handy ---------- */
  G.EINMAL_RUNDEN = 5;
  G.einmalCards = (code) => {
    const r = M.seeded('einmal|' + code), a = G.CARDS.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a.slice(0, G.EINMAL_RUNDEN);
  };

  /* ---------- Bausteine für die Bühne ---------- */
  G.url = (code) => { const u = new URL('mitspielen.html', location.href); u.search = code ? '?code=' + code : ''; u.hash = ''; return u.href; };
  G.copy = async (text) => {
    try { await navigator.clipboard.writeText(text); return true; } catch { /* zweiter Weg */ }
    const ta = el('textarea', { value: text, style: { position: 'fixed', opacity: 0 } });
    document.body.append(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch { /* nein */ }
    ta.remove(); return ok;
  };
  G.linkBox = (code) => {
    const local = location.protocol === 'file:';
    const b = el('button', { onclick: async () => { b.textContent = await G.copy(G.url(code)) ? 'Kopiert, ab in den Chat!' : 'Kopieren ging nicht'; setTimeout(() => { b.textContent = 'Link kopieren'; }, 2500); } }, 'Link kopieren');
    const adresse = G.url().replace(/^https?:\/\//, '');
    return el('div.g-link', null, el('strong', null, code), el('div', null,
      el('span.g-url', { style: { fontSize: M.clamp(Math.floor(1120 / adresse.length), 17, 30) + 'px' } }, local ? 'Link klappt erst, wenn die Seite online ist' : adresse), el('div.g-link-fuss', null, b)));
  };
  // DOM-Fläche mit denselben 1600x900 Einheiten wie MUH.scene
  G.board = (stage) => {
    if (!document.getElementById('g-style')) document.head.append(el('style', { id: 'g-style' }, CSS));
    const b = el('div.g-board'); stage.append(b);
    const fit = () => { b.style.transform = `translate(-50%,-50%) scale(${Math.min(stage.clientWidth / M.W, stage.clientHeight / M.H)})`; };
    const ro = new ResizeObserver(fit); ro.observe(stage); fit();
    return { root: b, stop() { ro.disconnect(); b.remove(); } };
  };
  const CSS = `
.g-board{position:absolute;left:50%;top:50%;width:1600px;height:900px;z-index:5;pointer-events:none;font-size:24px}
.g-board>*{position:absolute;pointer-events:auto}
.g-card{background:var(--milk);border:4px solid var(--ink);border-radius:28px;padding:22px 30px}
.g-center{left:805px;top:50%;transform:translate(-50%,-50%);width:742px;max-height:640px;overflow:auto;text-align:center;display:grid;gap:18px;justify-items:center}
.g-center h1{font-size:46px}.g-center input{font-size:28px;width:480px}
.g-link{left:320px;top:12px;width:940px;height:112px;display:flex;align-items:center;gap:20px;background:var(--milk);border:4px solid var(--ink);border-radius:24px;padding:0 20px;white-space:nowrap}
.g-link strong{font-size:78px;letter-spacing:2px;line-height:1;color:var(--rose-dark)}.g-link>div{display:grid;gap:4px;min-width:0;flex:1}
.g-link .g-url{font-weight:600;line-height:1.25;overflow:hidden;text-overflow:ellipsis}.g-link-fuss{display:flex;gap:16px;align-items:center;font-size:20px}.g-link-fuss button{font-size:20px;padding:3px 14px}
.g-row{display:flex;flex-wrap:wrap;gap:14px;justify-content:center;align-items:center}
.g-pill{background:var(--milk);border:4px solid var(--ink);border-radius:99px;padding:4px 24px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
.g-err{color:#b3123b;font-weight:600}.g-err:empty{display:none}
`;
})();
