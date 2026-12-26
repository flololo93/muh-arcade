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

  /* ---------- Karten: "Wort/weitere Formen: fünf Tabuwörter" ---------- */
  G.CARDS = `Kuh/Kühe: Milch, Muh, Stall, Euter, Weide
Käse: Milch, Maus, Pizza, Scheibe, Löcher
Milch: Kuh, weiß, Glas, Müsli, trinken
Kakao: Schokolade, heiß, Milch, Tasse, Winter
Schokolade: süß, braun, Tafel, Kakao, naschen
Pizza/Pizzen: Italien, Käse, Salami, rund, Lieferdienst
Döner: Fleisch, Brot, Soße, scharf, Imbiss
Nudel: Pasta, Spaghetti, Soße, kochen, Italien
Erdbeere: rot, Sommer, Frucht, Sahne, Marmelade
Wassermelone: grün, rot, Kerne, Sommer, Frucht
Eis: kalt, Kugel, Waffel, Sommer, schlecken
Popcorn: Kino, Mais, salzig, süß, Film
Pfannkuchen: Teig, Ei, Pfanne, flach, Sirup
Kaffee: morgens, Tasse, Koffein, wach, Bohne
Strohhalm/Strohhalme: trinken, Glas, saugen, Plastik, Röhre
Frühstück: morgens, Brötchen, essen, Müsli, Aufstehen
Zwiebel: weinen, schneiden, Schichten, Gemüse, scharf
Banane: gelb, krumm, Affe, Schale, Frucht
Keks: backen, Krümel, süß, Dose, Teig
Kuchen: backen, Geburtstag, Kerzen, süß, Torte
Katze: Miau, Haustier, schnurren, Kratzbaum, Maus
Hund/Hündin: bellen, Leine, Gassi, Haustier, Knochen
Pferd: reiten, Sattel, Wiehern, Hufe, Stall
Schwein: rosa, Grunzen, Schlamm, Schnitzel, Ringelschwanz
Huhn/Hühner: Ei, Federn, Gackern, Hahn, Stall
Schaf: Wolle, Mäh, Herde, zählen, weiß
Frosch/Frösche: grün, quaken, Teich, hüpfen, Prinz
Pinguin: Eis, Frack, Vogel, watscheln, kalt
Elefant: Rüssel, grau, groß, Afrika, Ohren
Hai: Meer, Zähne, Flosse, Angst, Film
Einhorn/Einhörner: Pferd, Regenbogen, Glitzer, Fabelwesen, rosa
Drache: Feuer, fliegen, Schuppen, Ritter, Schatz
Biene: Honig, gelb, Stachel, Blüte, summen
Schmetterling: Raupe, Flügel, bunt, fliegen, Bauch
Spinne: Netz, Beine, Angst, Insekten, Ecke
Tastatur: tippen, Tasten, Computer, Maus, schreiben
Controller: Konsole, Knöpfe, zocken, Hände, Joystick
Headset: Ohren, Mikrofon, hören, Kopf, sprechen
Bildschirm: Monitor, Computer, gucken, Pixel, Fernseher
Webcam: Kamera, Gesicht, Stream, filmen, Computer
Emote: Chat, Smiley, Bildchen, Twitch, Abo
Lag: Internet, langsam, ruckeln, Ping, Verbindung
Bug: Fehler, Spiel, Programm, kaputt, Update
Endboss/Endbosse: Gegner, Ende, schwer, Kampf, Level
Speedrun: schnell, Rekord, Zeit, Spiel, durchspielen
Schatz/Schätze: Truhe, Gold, Pirat, Karte, vergraben
Zombie: tot, Gehirn, beißen, langsam, Apokalypse
Ritter: Rüstung, Schwert, Burg, Pferd, Mittelalter
Schwert: Klinge, Ritter, scharf, Kampf, Waffe
Zauberer: Magie, Stab, Hut, Zauber, Merlin
Rakete: Weltall, Start, Mond, fliegen, Astronaut
Roboter: Maschine, Metall, Technik, programmieren, Beep
Handy: Telefon, Apps, anrufen, Akku, Display
Passwort/Passwörter: geheim, Login, Zeichen, vergessen, Konto
Internet: online, Netz, WLAN, surfen, Computer
Bett: schlafen, Kissen, Decke, Matratze, müde
Kissen: weich, Kopf, Bett, schlafen, Schlacht
Socke: Fuß, Paar, Schuh, stricken, verloren
Regenschirm: nass, Wetter, aufspannen, Tropfen, vergessen
Staubsauger: Boden, putzen, laut, Schmutz, Beutel
Kühlschrank/Kühlschränke: kalt, Küche, Essen, Tür, Strom
Badewanne: Wasser, Schaum, Ente, entspannen, nass
Zahnbürste: Mund, putzen, Pasta, morgens, Borsten
Spiegel: Gesicht, Glas, sehen, Bad, sieben
Wecker: morgens, klingeln, aufstehen, Uhr, nervig
Brille: Augen, sehen, Gläser, Nase, Optiker
Geschenk: Geburtstag, Schleife, auspacken, Weihnachten, Papier
Weihnachten: Baum, Geschenke, Dezember, Plätzchen, Santa
Halloween: Kürbis, Kostüm, gruselig, Süßes, Oktober
Geburtstag: Kuchen, Geschenke, Kerzen, älter, Party
Schneemann/Schneemänner: Winter, Karotte, kalt, Kugeln, bauen
Regenbogen: bunt, Sonne, Farben, Himmel, Einhorn
Gewitter: Blitz, Donner, Regen, laut, Wolken
Strand/Strände: Meer, Sand, Urlaub, Sonne, Handtuch
Urlaub: reisen, Strand, Koffer, frei, Hotel
Flugzeug: fliegen, Pilot, Flughafen, Himmel, Flügel
Fahrrad/Fahrräder: treten, Pedale, Helm, Reifen, Klingel
Trampolin: springen, hüpfen, Garten, hoch, Netz
Gitarre: Saiten, Musik, spielen, Lagerfeuer, Rock
Karaoke: singen, Mikrofon, Musik, Text, Bar`
    .split('\n').map((line) => {
      const [forms, tabu] = line.split(': ');
      const f = forms.split('/');
      return { word: f[0], forms: f, tabu: tabu.split(', ') };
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
  // Pro Runde: richtige Einstellung, gemeinsame Lüge und eine Einstellung mit Verschwörung (dort lügen viele)
  G.stallPlan = (code) => {
    const r = M.seeded('stall|' + code);
    const right = G.STALL.map(() => Math.floor(r() * 4));
    return { right, lie: right.map((x) => (x + 1 + Math.floor(r() * 3)) % 4), plot: Math.floor(r() * 5) };
  };
  G.stallRole = (code, login, plan = G.stallPlan(code)) => {
    const r = M.seeded('rolle|' + code + '|' + G.cleanLogin(login));
    const s = Math.floor(r() * 5);
    return { s, liar: r() < (s === plan.plot ? 0.55 : 0.17), right: plan.right[s], lie: plan.lie[s] };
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
    return el('div.g-link', null, el('span', null, 'Code'), el('strong', null, code),
      el('span.g-url', null, local ? 'Link klappt erst, wenn die Seite online ist' : G.url().replace(/^https?:\/\//, '')), b);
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
.g-center{left:50%;top:50%;transform:translate(-50%,-50%);width:1000px;max-height:800px;overflow:auto;text-align:center;display:grid;gap:18px;justify-items:center}
.g-center h1{font-size:56px}.g-center input{font-size:28px;width:480px}
.g-link{display:flex;align-items:center;gap:14px;background:var(--milk);border:4px solid var(--ink);border-radius:20px;padding:6px 18px;white-space:nowrap}
.g-link strong{font-size:42px;letter-spacing:2px;line-height:1.1}.g-link .g-url{font-size:20px;max-width:620px;overflow:hidden;text-overflow:ellipsis}
.g-row{display:flex;flex-wrap:wrap;gap:14px;justify-content:center;align-items:center}
.g-pill{background:var(--milk);border:4px solid var(--ink);border-radius:99px;padding:4px 24px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
.g-err{color:#b3123b;font-weight:600}.g-err:empty{display:none}
`;
})();
