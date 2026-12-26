/* Geheime Infos ohne Server: Beide Seiten rechnen aus Rundencode (+ Name oder Passwort) dasselbe aus. */
(() => {
  'use strict';
  const M = window.MUH, { el } = M;
  const G = M.geheim = {};

  /* ---------- Rundencodes, z. B. "S-7KQ". Der erste Buchstabe sagt, welches Spiel. ---------- */
  const ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // ohne 0/O und 1/I
  G.newCode = (prefix) => prefix + '-' + Array.from({ length: 3 }, () => M.pick(ABC)).join('');
  // Akzeptiert auch "s7kq" oder "S 7KQ". Ungültig = ''.
  G.cleanCode = (input) => {
    const c = String(input || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    return /^[TSE][2-9A-HJ-NP-Z]{3}$/.test(c) ? c[0] + '-' + c.slice(1) : '';
  };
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
    return card.forms.some((f) => { const w = G.stem(f); return c.includes(w) || (c.length >= 4 && w.includes(c)); });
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
Karaoke: singen, Mikrofon, Musik, Text, Bar | schief, Japan, betrunken, Bühne, Freunde, Party, Duett, peinlich`
    .split('\n').map((line) => {
      const [forms, rest] = line.split(': '), [tabu, ideen] = rest.split(' | ');
      const f = forms.split('/');
      return { word: f[0], forms: f, tabu: tabu.split(', '), ideen: ideen.split(', ') };
    });

  /* ---------- Tabu-Karte: Passwort + Code. Das Passwort steht nirgends im Quelltext. ---------- */
  const enc = new TextEncoder();
  let keyFor = null, key = null;
  G.canCrypt = () => !!(window.crypto && crypto.subtle);
  G.tabuIndex = async (password, code) => {
    if (keyFor !== password) {
      const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
      key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('muh-arcade-tabu-v1'), iterations: 300000 },
        base, { name: 'HMAC', hash: 'SHA-256', length: 256 }, false, ['sign']);
      keyFor = password;
    }
    const mac = new DataView(await crypto.subtle.sign('HMAC', key, enc.encode(code)));
    return mac.getUint32(0) % G.CARDS.length;
  };
  G.password = () => M.store.get('geheim.pw', '');
  G.setPassword = (pw) => { M.store.set('geheim.pw', pw); G.announce(); };
  // Meldet dem Geheimfenster im selben Browser den aktuellen Code (Passwort wird nie gesendet)
  let bc = null; try { bc = new BroadcastChannel('muh-geheim'); } catch { /* egal, localStorage reicht */ }
  G.announce = (code) => { if (code !== undefined) M.store.set('geheim.code', code); if (bc) bc.postMessage('neu'); };
  G.follow = (fn) => { if (bc) bc.onmessage = fn; addEventListener('storage', fn); setInterval(fn, 1500); };

  /* ---------- Lügenstall ---------- */
  G.STALL = [
    { id: 'buerste', name: 'Bürste', opts: ['flausch', 'borste', 'noppen', 'schwamm'] },
    { id: 'tempo', name: 'Tempo', opts: ['schnecke', 'trab', 'galopp', 'turbo'] },
    { id: 'wasser', name: 'Wasser', opts: ['eis', 'frisch', 'warm', 'dampf'] },
    { id: 'schaum', name: 'Schaum', opts: ['erdbeer', 'vanille', 'minze', 'mango'] },
    { id: 'massage', name: 'Massage', opts: ['kraulen', 'kreisen', 'klopfen', 'kitzeln'] },
  ];
  G.LUEGE = [0.29, 0.64]; // Anteil Schwindler: normal und bei der einen Einstellung mit Verschwörung
  // Pro Runde: richtige Einstellung, gemeinsame Lüge und eine Einstellung mit Verschwörung (dort lügen viele)
  G.stallPlan = (code) => {
    const r = M.seeded('stall|' + code);
    const right = G.STALL.map(() => Math.floor(r() * 4));
    return { right, lie: right.map((x) => (x + 1 + Math.floor(r() * 3)) % 4), plot: Math.floor(r() * 5) };
  };
  G.stallRole = (code, login, plan = G.stallPlan(code)) => {
    const r = M.seeded('rolle|' + code + '|' + G.cleanLogin(login));
    const s = Math.floor(r() * 5);
    return { s, liar: r() < (s === plan.plot ? G.LUEGE[1] : G.LUEGE[0]), right: plan.right[s], lie: plan.lie[s] };
  };
  // Sucht einen Code, bei dem die Mitspieler möglichst alle Einstellungen ehrlich abdecken
  G.stallCode = (logins) => {
    let best = null;
    const want = Math.min(5, logins.length), tries = Math.max(60, Math.min(2500, Math.floor(400000 / Math.max(1, logins.length))));
    for (let i = 0; i < tries; i++) {
      const code = G.newCode('S'), plan = G.stallPlan(code), honest = new Set(); let liars = 0;
      for (const l of logins) { const x = G.stallRole(code, l, plan); if (x.liar) liars++; else honest.add(x.s); }
      const score = honest.size * 10 + (liars > 0 && logins.length > 3 ? 5 : 0);
      if (!best || score > best.score) best = { code, score, missing: [0, 1, 2, 3, 4].filter((s) => !honest.has(s)) };
      if (honest.size >= want && (liars > 0 || logins.length < 6)) break;
    }
    return best;
  };

  /* ---------- Nur Einmal: Wörter einer Partie, gleich auf Bühne und Handy ---------- */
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
      el('span.g-url', { style: { fontSize: M.clamp(Math.floor(1120 / adresse.length), 17, 30) + 'px' } }, local ? 'Link klappt erst, wenn die Seite online ist' : adresse), el('div.g-link-fuss', null, el('span', null, 'Hier Code eingeben'), b)));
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
