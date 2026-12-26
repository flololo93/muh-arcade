/* „Wie geht das?“ für alle Spiele: Knopf in Lobby und Spiel, dazu eine Tafel mit drei bewegten Bildern.
   Neues Spiel? Eintrag in HILFE ergänzen. Ohne Eintrag gibt es keinen Knopf. */
(() => {
  'use strict';
  const M = window.MUH, { el } = M, A = M.art, C = M.C, TAU = Math.PI * 2;

  /* ---------- Bausteine für die Bilder (300x200 Einheiten) ---------- */
  const auf = (u, at, dur = 0.25) => { const k = M.clamp((u - at) / dur, 0, 1); return k <= 0 ? 0 : k < 1 ? k * (1 + 0.5 * (1 - k)) : 1; }; // ploppt auf
  const zeig = (g, x, y, k, fn) => { if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); fn(); g.restore(); };
  // Chatblase, Spitze zeigt nach unten links
  const blase = (g, x, y, text, k = 1, size = 28) => zeig(g, x, y, k, () => {
    g.font = `600 ${size}px Fredoka, sans-serif`; const w = g.measureText(text).width + 30, h = size + 20;
    g.beginPath(); g.moveTo(-w / 2 + 16, h / 2 - 5); g.lineTo(-w / 2 + 10, h / 2 + 16); g.lineTo(-w / 2 + 38, h / 2 - 5); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 4; g.stroke();
    A.box(g, -w / 2, -h / 2, w, h, 16, '#fff', 4); g.fillStyle = '#fff'; g.fillRect(-w / 2 + 18, h / 2 - 7, 17, 6);
    A.label(g, text, 0, 2, size, C.ink, null);
  });
  const wiese = (g, h = 90) => { g.fillStyle = C.sky; g.fillRect(0, 0, 300, 200); A.cloud(g, 235, 30, 0.6); g.fillStyle = C.grass; g.fillRect(0, h, 300, 200); };
  const wasser = (g) => { const gr = g.createLinearGradient(0, 0, 0, 200); gr.addColorStop(0, '#6fd9f2'); gr.addColorStop(1, '#3a7fc4'); g.fillStyle = gr; g.fillRect(0, 0, 300, 200); };
  const haken = (g, x, y) => {
    g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, y - 12); g.stroke();
    for (const [w, c] of [[10, C.ink], [5, '#e9eef5']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x, y + 8); g.arc(x - 10, y + 8, 10, 0, Math.PI * 0.95); g.stroke(); }
  };
  const koeder = (g, x, y) => { A.blob(g, x - 9, y + 14, 13, 10, C.pink, 3.5); A.blob(g, x - 12, y + 11, 3, 2, '#fff'); };
  const handy = (g, x, y, zeilen, k = 1) => zeig(g, x, y, k, () => {
    A.box(g, -56, -82, 112, 164, 18, C.ink); A.box(g, -48, -70, 96, 140, 9, C.milk);
    A.cowHead(g, 0, -40, 34, { mood: 'happy' });
    zeilen.forEach(([text, fill], i) => { A.box(g, -42, -12 + i * 38, 84, 31, 9, fill || '#fff', 3); A.label(g, text, 0, 4 + i * 38, 17, C.ink, null); });
  });
  const buerste = (g, x, y, t, k = 1) => {
    A.box(g, x - 8 * k, -20, 16 * k, y - 60 * k + 20, 4, '#b9b3cf', 4);
    for (let i = 0; i < 8; i++) A.box(g, x - (44 + Math.sin(t * 14 + i * 2) * 5) * k, y + (-58 + i * 15) * k, (88 + Math.sin(t * 14 + i * 2) * 10) * k, 13 * k, 6 * k, i % 2 ? '#ff8fb0' : C.pink, 3);
  };
  const heu = (g, x, y, s = 1) => { g.save(); g.translate(x, y); g.scale(s, s); A.box(g, -38, -30, 76, 60, 14, '#ffd35c', 4.5); g.strokeStyle = C.rose; g.lineWidth = 6; g.beginPath(); g.moveTo(-17, -28); g.lineTo(-17, 28); g.moveTo(17, -28); g.lineTo(17, 28); g.stroke(); g.restore(); };
  const matsch = (g, x, y, s = 1) => { for (const [p, f] of [[3, C.ink], [0, '#9a6748']]) for (const [dx, dy, rx, ry] of [[0, 4, 42, 20], [-24, -6, 20, 13], [22, -5, 22, 14]]) A.blob(g, x + dx * s, y + dy * s, (rx + p) * s, (ry + p) * s, f); };
  const huhn = (g, x, y, s, t) => {
    g.save(); g.translate(x, y - Math.abs(Math.sin(t * 6)) * 6); g.scale(s, s);
    g.strokeStyle = C.mango; g.lineWidth = 5; g.beginPath(); g.moveTo(-7, 22); g.lineTo(-7, 36); g.moveTo(8, 22); g.lineTo(8, 36); g.stroke();
    for (const dx of [-20, -11, -2]) A.blob(g, dx, -33, 6, 8, C.rose, 3);
    A.blob(g, 0, 0, 31, 28, '#fff', 4.5); A.blob(g, 11, 4, 14, 10, '#ffe3ea', 3.5); A.blob(g, -13, -10, 4, 5, C.ink);
    g.beginPath(); g.moveTo(-26, -7); g.lineTo(-40, -1); g.lineTo(-26, 4); g.closePath(); g.fillStyle = C.mango; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 3.5; g.stroke(); g.restore();
  };
  const wagen = (g, x, y, t, o = {}) => {
    g.save(); g.translate(x, y); g.scale(0.72, 0.72); A.cowHead(g, 14, -42, 78, { mood: o.mood }); A.box(g, -62, -8, 122, 36, 14, o.turbo ? C.mint : C.rose, 4.5); A.blob(g, 58, 8, 8, 8, C.sun, 3.5);
    for (const wx of [-36, 36]) { A.blob(g, wx, 30, 17, 17, C.wood, 4.5); g.strokeStyle = C.ink; g.lineWidth = 3; for (let i = 0; i < 3; i++) { const a = t * 9 + i * Math.PI / 3; g.beginPath(); g.moveTo(wx - Math.cos(a) * 13, 30 - Math.sin(a) * 13); g.lineTo(wx + Math.cos(a) * 13, 30 + Math.sin(a) * 13); g.stroke(); } }
    g.restore();
  };
  // Drei Spuren wie auf der Strecke, mit Nummern
  const spuren = (g, t, von) => {
    g.fillStyle = '#e9bd86'; g.fillRect(0, 0, 300, 200); g.fillStyle = '#efc994'; g.fillRect(0, 67, 300, 66);
    g.strokeStyle = '#fff'; g.lineWidth = 4; g.setLineDash([24, 20]); g.lineDashOffset = (t * 90) % 44; for (const y of [67, 133]) { g.beginPath(); g.moveTo(0, y); g.lineTo(300, y); g.stroke(); } g.setLineDash([]);
    [0, 1, 2].forEach((i) => { const y = 33 + i * 67; A.blob(g, 278, y, 15, 15, C.milk, 3.5); A.label(g, String(von + i), 278, y + 1, 20, C.ink, null); });
  };
  const ufo = (g, x, y, t, strahl) => {
    g.save(); g.translate(x, y); g.scale(0.62, 0.62);
    if (strahl) { g.fillStyle = 'rgba(255,240,140,.6)'; g.beginPath(); g.moveTo(-34, 10); g.lineTo(34, 10); g.lineTo(80, 215); g.lineTo(-80, 215); g.fill(); }
    A.blob(g, 0, -28, 50, 46, '#c6f6ff', 5); A.blob(g, 0, -34, 23, 24, '#9be86f', 4); A.blob(g, -9, -39, 5.5, 8, C.ink); A.blob(g, 9, -39, 5.5, 8, C.ink);
    A.blob(g, 0, 0, 112, 25, '#c59bff', 5); for (let i = -3; i <= 3; i++) A.blob(g, i * 29, 5 - Math.abs(i) * 1.5, 7, 7, Math.floor(t * 5 + i + 9) % 3 ? C.sun : C.rose, 3);
    g.restore();
  };
  const kugel = (g, x, y, r, farbe, rot) => { A.blob(g, x, y, r, r, farbe, 4); g.save(); g.translate(x, y); g.rotate(rot); A.cowHead(g, 0, 0, r * 1.25, {}); g.restore(); };
  const konfetti = (g, u) => { const r = M.seeded('konfetti'); for (let i = 0; i < 26; i++) { const x = r() * 300, v = 60 + r() * 90; g.fillStyle = [C.rose, C.sun, C.mint, C.berry][i % 4]; g.fillRect(x, (r() * 200 + u * v) % 210 - 8, 8, 8); } };

  /* ---------- Bilder, u läuft pro Durchgang von 0 bis 3 ---------- */
  const mitmachen = (figur) => (g, u, t) => { figur.grund(g); blase(g, 158, 42, figur.wort ? figur.wort() : '!muh', auf(u, 0.3)); zeig(g, 150, 132, auf(u, 1.1), () => { figur.mal(g, t); A.label(g, 'Du', 0, figur.y || 50, 26); }); };
  const kennwort = () => '!' + M.store.get('keyword', 'muh');
  const gewonnen = (g, u, t) => { wiese(g); konfetti(g, u); A.cow(g, 130, 186, 104, { mood: 'happy', t, seed: 2, bell: C.sun }); blase(g, 186, 42, 'Hier!', auf(u, 0.7)); };
  const los = (satz, figur, bild, ergebnis) => ({
    paused: true, ziel: 'Ein Name gewinnt. Alle haben die gleiche Chance.',
    schritte: (live) => [
      { bild: mitmachen({ ...figur, wort: kennwort }), titel: 'In den Lostopf', befehle: [kennwort()], text: live ? 'Gilt für die nächste Runde' : 'Einmal schreiben reicht' },
      { bild, titel: satz, text: ergebnis },
      { bild: gewonnen, titel: 'Gewonnen?', text: 'Schreib etwas in den Chat, damit Aluna dich sieht!' },
    ],
    aluna: 'Auf „Auslosen“ klicken. Mit „Weiter ohne …“ ziehst du danach den nächsten Namen.',
  });
  const nacht = (g) => { g.fillStyle = '#574a9e'; g.fillRect(0, 0, 300, 200); A.blob(g, 252, 34, 20, 20, '#fff3b8'); A.blob(g, 243, 29, 17, 17, '#574a9e'); g.fillStyle = '#4f8f73'; g.fillRect(0, 88, 300, 120); };
  const fischDu = { grund: wasser, mal: (g, t) => A.fish(g, 0, 0, 96, C.mango, { phase: t * 8, mood: 'happy' }) };
  const kuhDu = { grund: wiese, y: 52, mal: (g, t) => A.cow(g, 0, 34, 88, { t, seed: 3 }) };

  // knopf: Mitte oben des Knopfs im laufenden Spiel, dort wo jedes Spiel Platz lässt.
  // paused: Spielzeit hängt nur an MUH.scene und lässt sich sauber anhalten. countdown: danach 2 Sekunden Anlauf.
  const HILFE = {
    angeln: {
      knopf: [759, 20], paused: true, countdown: true, ziel: 'Lass dich nicht von Aluna fischen!',
      schritte: (live) => [
        { bild: mitmachen(fischDu), titel: 'Mitmachen', befehle: ['!muh'], text: live ? 'Gilt für die nächste Runde' : '' },
        { bild: (g, u, t) => { wasser(g); const h = M.clamp(u / 1.6, 0, 1), weg = M.ease(M.clamp((u - 1.1) / 0.6, 0, 1)); haken(g, 105, 30 + h * 110); koeder(g, 105, 30 + h * 110); A.fish(g, 108 + weg * 125, 152, 84, C.mango, { phase: t * (weg && weg < 1 ? 24 : 8), mood: weg === 1 ? 'happy' : 'normal' }); blase(g, 200, 50, '!rechts', auf(u, 0.6)); }, titel: 'Ausweichen', befehle: ['!links', '!rechts', '!hoch', '!tief'] },
        { bild: (g, u, t) => { wasser(g); const k = M.clamp((u - 0.8) / 0.7, 0, 1); haken(g, 205, 110); if (k < 1) koeder(g, 205, 110); A.fish(g, 70 + k * 92, 128, 84, C.mango, { phase: t * 12, mood: k === 1 ? 'happy' : 'normal' }); blase(g, 118, 48, '!klau', auf(u, 0.3)); if (k === 1) A.label(g, 'Schmatz!', 185, 180, 28, C.rose); }, titel: 'Trick benutzen', befehle: ['!versteck', '!klau'], text: 'Köder geklaut? 12 Sekunden sicher!' },
      ],
      aluna: 'Maustaste halten: Der Haken sinkt. Loslassen: Er zieht Fische hoch.',
    },
    kuehe: {
      knopf: [1163, 24], paused: true, ziel: 'Stellt nachts Unfug an und lasst euch nicht enttarnen!',
      schritte: (live) => [
        { bild: mitmachen({ ...kuhDu, mal: (g, t) => A.cow(g, 0, 34, 88, { t, seed: 3, costume: true }) }), titel: 'Mitmachen', befehle: ['!muh'], text: live ? 'Gilt für die nächste Runde' : 'Du steckst geheim in einer Kuh' },
        { bild: (g, u, t) => { nacht(g); const k = M.clamp((u - 0.9) / 1.3, 0, 1); g.fillStyle = '#6b3fd0'; g.beginPath(); g.moveTo(178, 104); g.lineTo(220, 70); g.lineTo(262, 104); g.closePath(); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 4; g.stroke(); A.box(g, 188, 104, 8, 50, 2, C.wood, 3); A.box(g, 244, 104, 8, 50, 2, C.wood, 3); A.box(g, 182, 142, 76, 32, 9, '#c9c3dd', 4); if (k === 1) for (const x of [205, 232]) A.blob(g, x, 140, 12, 9, '#9a6748', 3); A.cow(g, 50 + k * 80, 188, 78, { t, seed: 3, costume: true, walk: k && k < 1 ? t * 10 : null, mood: k === 1 ? 'happy' : 'normal' }); blase(g, 142, 42, '!brunnen', auf(u, 0.3)); }, titel: 'Tatort wählen', befehle: ['!stall', '!brunnen', '!heu', '!baum', '!teich'], text: '!schlaf: nicht auffallen' },
        { bild: (g, u, t) => { wiese(g); const k = u > 0.9, frage = (x, y) => { A.blob(g, x, y, 14, 14, C.sun, 3); A.label(g, '?', x, y + 1, 22, C.ink, null); }; A.cow(g, 62, 180, 74, { t, seed: 6 }); A.cow(g, 185, 184, 100, { t, seed: 3 }); if (k) { frage(72, 86); frage(186, 58); if (u > 1.5) frage(218, 58); } A.label(g, 'Wer war’s?', 150, 24, 28); }, titel: 'Morgens zittern', text: 'Verdächtige bekommen Fragezeichen' },
      ],
      aluna: 'Morgens eine Kuh mit vielen Fragezeichen anklicken und beschuldigen.',
    },
    tabu: {
      knopf: [1080, 36], ziel: 'Erratet das Wort, das Aluna erklärt!',
      schritte: () => [
        { bild: (g, u) => { wiese(g, 120); A.cowHead(g, 66, 138, 92, {}); blase(g, 180, 56, 'Rund, mit Käse …', auf(u, 0.4), 23); }, titel: 'Aluna erklärt', text: 'Nur sie sieht das geheime Wort' },
        { bild: (g, u) => { wiese(g, 120); blase(g, 110, 60, 'Torte?', auf(u, 0.2), 26); blase(g, 190, 128, 'Pizza!', auf(u, 0.9), 34); if (u > 1.6) A.label(g, 'Richtig!', 220, 176, 32, C.leaf); }, titel: 'Ihr ratet', text: 'Einfach in den Chat schreiben, ohne Befehl' },
        { bild: (g, u) => { wiese(g, 120); A.cowHead(g, 58, 138, 84, { mood: u > 1.3 ? 'sad' : 'normal' }); blase(g, 160, 42, '… aus Italien', auf(u, 0.2), 24); blase(g, 208, 128, '!tabu', auf(u, 1.1), 32); }, titel: 'Geschummelt?', befehle: ['!tabu'], text: 'Fünf Wörter darf sie nicht sagen. Welche, seht ihr danach' },
      ],
      aluna: 'Erklär das Wort aus deinem Fenster, ohne es oder eines der fünf Tabu-Wörter zu sagen. Schafft genug Wörter, bevor die Zeit um ist!',
    },
    stall: {
      knopf: [1080, 36], ziel: 'Führt Aluna aufs Glatteis!',
      schritte: () => [
        { bild: (g, u, t) => { wiese(g); A.cow(g, 80, 188, 100, { t, seed: 3 }); blase(g, 170, 50, 'Ich hatte ein Lama!', auf(u, 0.4), 22); }, titel: 'Erzählen', befehle: ['!story Ich hatte …'], text: 'Wahr oder frei erfunden' },
        { bild: (g, u) => { wiese(g, 120); blase(g, 100, 60, '!wahr', auf(u, 0.3)); blase(g, 200, 126, '!lüge', auf(u, 0.9)); }, titel: 'Abstimmen', befehle: ['!wahr', '!lüge'], text: 'Aluna sieht das. Helft ihr oder trickst sie aus!' },
        { bild: (g, u) => { wiese(g, 120); A.cowHead(g, 70, 132, 92, { mood: u > 1.4 ? 'dizzy' : 'normal' }); blase(g, 205, 70, u > 1.4 ? 'Gelogen!' : 'Wahr oder nicht?', auf(u, 0.2), 23); }, titel: 'Auflösen', befehle: ['!wahr', '!lüge'], text: 'Der Erzähler verrät es, wenn Aluna sich entschieden hat' },
      ],
      aluna: 'Frag den Erzähler aus. Drück dann heimlich W für wahr oder L für Lüge und verrate es nicht!',
    },
    einmal: {
      knopf: [1080, 36], ziel: 'Helft Aluna mit Wörtern, auf die nicht alle kommen!',
      schritte: () => [
        { bild: (g, u) => { wiese(g, 120); A.cowHead(g, 66, 134, 92, { mood: 'dizzy' }); A.box(g, 140, 40, 140, 66, 16, C.milk, 4); A.label(g, u > 0.8 ? 'Pizza' : 'Augen zu!', 210, 74, u > 0.8 ? 38 : 25, C.rose, null); }, titel: 'Augen zu!', text: 'Aluna guckt weg, ihr seht kurz das Wort' },
        { bild: (g, u) => { wiese(g, 120); blase(g, 150, 80, '!tipp Ofen', auf(u, 0.4), 34); }, titel: 'Tipp geben', befehle: ['!tipp Wort'], text: 'Ein einziges Wort' },
        { bild: (g, u) => { wiese(g, 120); if (u < 1.5) { blase(g, 90, 60, 'Käse', auf(u, 0.2)); blase(g, 200, 60, 'Käse', auf(u, 0.5)); } else A.label(g, 'Verpufft!', 150, 60, 36, C.rose); blase(g, 150, 140, 'Ofen', auf(u, 0.8)); }, titel: 'Nicht zu naheliegend', text: 'Was zu viele schreiben, verschwindet' },
      ],
      aluna: 'Blende den Chat aus. Augen zu, bis es muht. Danach errätst du das Wort aus den Tipps.',
    },
    rallye: {
      knopf: [1080, 172], paused: true, countdown: true, ziel: 'Stell Aluna Hindernisse in den Weg!',
      schritte: (live) => [
        { bild: mitmachen(kuhDu), titel: 'Mitmachen', befehle: ['!muh'], text: live ? 'Gilt für die nächste Runde' : 'Nur vor dem Start' },
        { bild: (g, u, t) => { spuren(g, t, 2); wagen(g, 62, 112, t); zeig(g, 215, 100, auf(u, 1.1), () => heu(g, 0, 0, 0.8)); blase(g, 160, 32, '!heu 3', auf(u, 0.3)); }, titel: 'Hindernis bauen', befehle: ['!heu 3', '!stier 2', '!ufo 4', '!nebel'], text: 'Auch !matsch, !huhn, !eis. Zahl = Spur 1 bis 5' },
        { bild: (g, u, t) => { spuren(g, t, 2); wagen(g, 62 + M.clamp(u - 1, 0, 0.6) * 130, 112, t, { mood: u > 1.6 ? 'happy' : 'normal' }); if (u > 1.6) A.blob(g, 140, 96, 76, 66, 'rgba(174,230,255,.4)', 5); if (u < 1.6) zeig(g, 200, 128, auf(u, 0.6), () => A.shaker(g, 0, 0, 52, 0)); blase(g, 165, 32, '!shaker 3', auf(u, 0.2)); }, titel: 'Oder nett sein', befehle: ['!shaker 3'], text: 'Gibt Aluna Schild und Münzmagnet' },
      ],
      aluna: 'Spur wechseln mit Pfeiltasten, W und S oder der Maus. Sammle Münzen, die Karte oben zeigt, was kommt.',
    },
    ochs: {
      knopf: [840, 24], paused: true, countdown: true, ziel: 'Kommt heimlich auf den Berg!',
      schritte: (live) => [
        { bild: mitmachen(kuhDu), titel: 'Mitmachen', befehle: ['!muh'], text: live ? 'Gilt für die nächste Runde' : 'Deine Kuh startet unten' },
        { bild: (g, u, t) => { wiese(g); const k = M.clamp(u - 0.6, 0, 1.4); A.cow(g, 80 + k * 90, 180 - k * 40, 92, { t, seed: 3, walk: k > 0 && k < 1.4 ? t * 13 : null }); blase(g, 90, 36, '!lauf', auf(u, 0.2)); }, titel: 'Loslaufen', befehle: ['!lauf', '!stopp'], text: '3 Sekunden rennen oder stehen bleiben' },
        { bild: (g, u, t) => { wiese(g); A.cowHead(g, 220, 74, 96, { mood: 'normal' }); const k = u > 1; A.cow(g, 90 - (k ? (u - 1) * 40 : 0), 186, 88, { t, seed: 3, walk: k ? null : t * 13, mood: k ? 'dizzy' : 'normal' }); if (k) A.label(g, 'Zurück!', 100, 60, 32, C.rose); }, titel: 'Aluna dreht sich um', text: 'Vorher ruft sie. Wer beim Umdrehen läuft, purzelt zum letzten Zaun' },
      ],
      aluna: 'Klick oder Leertaste: Du rufst „Ochs am Berg, 1, 2, 3“ und drehst dich irgendwann danach um. Wer dann läuft, ist dran.',
    },
    freistoss: {
      knopf: [845, 26], ziel: 'Schießt das Kuhbaby an Aluna vorbei!',
      schritte: () => [
        { bild: (g, u, t) => { wiese(g, 120); A.box(g, 40, 24, 220, 120, 6, 'rgba(255,255,255,.4)', 6); A.cowHead(g, 150, 100, 70, {}); A.label(g, '? ?', 150, 44, 30, C.rose); }, titel: 'Aluna wählt', text: 'Sie legt heimlich fest, welche Felder sie deckt' },
        { bild: (g, u) => { wiese(g, 120); blase(g, 90, 60, '!7', auf(u, 0.3), 34); blase(g, 205, 60, '!7', auf(u, 0.7), 34); blase(g, 150, 140, '!3', auf(u, 1.1), 28); }, titel: 'Ihr stimmt ab', befehle: ['!1', 'bis', '!8'], text: 'Das Feld mit den meisten Stimmen gewinnt' },
        { bild: (g, u) => { wiese(g, 120); A.box(g, 40, 24, 220, 120, 6, 'rgba(255,255,255,.4)', 6); const k = Math.min(1, u); A.cowHead(g, 150 - 70 * k, 175 - 60 * k, 44, { mood: 'happy' }); if (u > 1) A.label(g, 'TOR!', 175, 80, 46, C.rose); }, titel: 'Schuss!', text: 'Nach einem Tor ist das Feld gesperrt' },
      ],
      aluna: 'Drück heimlich die Zahlen der Felder, die du decken willst. Halte 2 von 5 Schüssen!',
    },
    undercover: {
      knopf: [890, 26], ziel: 'Fresst 4 Blumen, ohne aufzufallen!',
      schritte: (live) => [
        { bild: mitmachen(kuhDu), titel: 'Merk dir deine Kuh', befehle: ['!muh'], text: live ? 'Die Namen sind nur kurz zu sehen' : 'Nur vor dem Start. Dann siehst du kurz, wo du bist' },
        { bild: (g, u, t) => { wiese(g); A.blob(g, 232, 176, 11, 11, C.pink, 3); A.cow(g, 70 + Math.min(1, u / 1.8) * 100, 184, 92, { t, seed: 3, walk: u < 1.8 ? t * 11 : null }); blase(g, 120, 38, u < 1.8 ? '!rechts' : '!fressen', auf(u, 0.2)); }, titel: 'Laufen und fressen', befehle: ['!links', '!hoch', '!fressen'], text: 'Auch !rechts und !runter' },
        { bild: (g, u, t) => { wiese(g); A.cow(g, 80, 180, 80, { t, seed: 3 }); A.cow(g, 210, 184, 88, { t, seed: 6, mood: u > 1.3 ? 'dizzy' : 'normal' }); if (u > 1.3) { g.strokeStyle = C.wood; g.lineWidth = 7; g.beginPath(); g.ellipse(212, 140, 50, 18, 0, 0, 7); g.stroke(); } A.label(g, u > 1.3 ? 'Erwischt!' : 'Hmm …', 150, 40, 34, C.rose); }, titel: 'Nicht auffallen', text: 'Aluna fängt, wer sich seltsam benimmt' },
      ],
      aluna: 'Beobachte: Wer läuft zielstrebig von Blume zu Blume? Klick die Kuh an und wirf das Lasso. Echte Kühe kosten einen Fehlwurf.',
    },
    hauen: {
      knopf: [930, 26], paused: true, ziel: 'Klaut Möhren, ohne eine Beule zu kriegen!',
      schritte: (live) => [
        { bild: mitmachen(kuhDu), titel: 'Mitmachen', befehle: ['!muh'], text: live ? 'Gilt für die nächste Runde' : 'Nur vor dem Start' },
        { bild: (g, u) => { wiese(g, 80); A.blob(g, 150, 166, 70, 20, '#5b3a26', 4); if (u > 0.8) A.cowHead(g, 150, 124, 84, { mood: 'happy' }); blase(g, 80, 40, '!5', auf(u, 0.2), 34); }, titel: 'Loch aussuchen', befehle: ['!1', 'bis', '!9'], text: 'Deine Kuh guckt kurz heraus' },
        { bild: (g, u) => { wiese(g, 80); A.blob(g, 150, 166, 70, 20, '#5b3a26', 4); A.cowHead(g, 150, 124, 84, { mood: u > 1.2 ? 'dizzy' : 'happy' }); if (u > 1.2) A.label(g, 'Bonk!', 150, 44, 46, C.rose); }, titel: 'Oder Bonk!', text: 'Nicht getroffen? Eine Möhre für dich' },
      ],
      aluna: 'Klick auf die Kühe, bevor sie abtauchen. Finger weg vom Baby mit dem Helm!',
    },
    wippe: {
      knopf: [875, 26], paused: true, ziel: 'Bringt die Wippe zum Kippen!',
      schritte: (live) => [
        { bild: mitmachen(kuhDu), titel: 'Mitmachen', befehle: ['!muh'], text: live ? 'Gilt für die nächste Runde' : 'Nur vor dem Start' },
        { bild: (g, u, t) => { wiese(g, 110); g.save(); g.translate(150, 150); g.rotate(u > 1 ? 0.1 : 0); A.box(g, -120, -7, 240, 14, 7, C.wood, 4); A.cow(g, 70, -5 - Math.max(0, 1 - u) * 110, 66, { t, seed: 3 }); g.restore(); blase(g, 80, 40, '!rechts', auf(u, 0.1)); }, titel: 'Aufspringen', befehle: ['!links', '!mitte', '!rechts'], text: 'Nach ein paar Sekunden hüpfst du runter' },
        { bild: (g, u, t) => { wiese(g, 110); g.save(); g.translate(150, 150); g.rotate(Math.min(0.36, u * 0.2)); A.box(g, -120, -7, 240, 14, 7, C.wood, 4); for (const x of [40, 72, 102]) A.cow(g, x, -5, 56, { t, seed: x, mood: u > 1.8 ? 'dizzy' : 'normal' }); g.restore(); if (u > 1.8) A.label(g, 'Umgekippt!', 150, 44, 38, C.rose); }, titel: 'Zusammen kippen', text: 'Nur eine Seite? Da hält Aluna gegen. Wechselt gemeinsam!' },
      ],
      aluna: 'Beweg die Maus: Du läufst auf der Wippe und hältst sie gerade.',
    },
    maler: {
      knopf: [600, 26], paused: true, ziel: 'Erkennt, was Aluna malt!',
      schritte: () => [
        { bild: (g, u) => { wiese(g, 120); A.box(g, 80, 20, 180, 130, 8, '#fff', 5); g.strokeStyle = C.rose; g.lineWidth = 7; g.beginPath(); g.arc(170, 85, 38, 0, Math.min(6.3, u * 3)); g.stroke(); A.cowHead(g, 48, 150, 74, { mood: 'happy' }); }, titel: 'Aluna malt', text: 'Nur sie kennt das geheime Wort' },
        { bild: (g, u) => { wiese(g, 120); blase(g, 100, 60, 'Ball?', auf(u, 0.2), 28); blase(g, 195, 126, 'Pizza!', auf(u, 0.9), 34); }, titel: 'Ihr ratet', text: 'Einfach in den Chat schreiben, ohne Befehl' },
        { bild: (g, u) => { wiese(g, 120); A.box(g, 40, 80, 220, 40, 16, '#fff', 4); A.box(g, 40, 80, 40 + Math.min(1, u / 2) * 180, 40, 16, C.berry, 4); A.label(g, 'Farbe', 150, 50, 34, C.ink); }, titel: 'Farbe auffüllen', text: 'Jeder Tipp gibt Aluna neue Farbe, auch ein falscher' },
      ],
      aluna: 'Mal das Wort aus deinem Fenster, ohne Buchstaben und Zahlen. Geht die Farbe aus, muss der Chat mehr raten.',
    },
    rasen: {
      knopf: [950, 26], paused: true, ziel: 'Fresst Alunas Salat, bevor sie euch mäht!',
      schritte: (live) => [
        { bild: mitmachen(kuhDu), titel: 'Mitmachen', befehle: ['!muh'], text: live ? 'Gilt für die nächste Runde' : 'Nur vor dem Start' },
        { bild: (g, u, t) => { wiese(g); A.cow(g, 250 - Math.min(u, 2.2) * 62, 184, 88, { t, seed: 3, dir: -1, walk: t * 11 }); blase(g, 190, 40, '!3', auf(u, 0.2), 34); }, titel: 'Kuh losschicken', befehle: ['!1', 'bis', '!5'], text: 'Mit !zwerg 3 blockiert ihr den Mäher' },
        { bild: (g, u, t) => { wiese(g); const x = 40 + Math.min(1, u / 0.9) * 120; if (u < 0.6) A.cow(g, 215, 184, 76, { t, seed: 3, dir: -1, mood: 'sad' }); else for (const [a, dx, h, s] of [['kopf', 40, 118, 34], ['bein', 75, 90, 28], ['steak', 12, 130, 28], ['auge', 60, 62, 28], ['knochen', 88, 128, 28]]) { const z = u - 0.6; g.save(); g.translate(190 + dx * Math.min(1.1, z * 1.6), Math.min(182, 150 - h * z * 2.4 + 170 * z * z)); g.rotate(z * 5); M.rasen.stueck(g, a, s); g.restore(); } M.rasen.maeher(g, x, 186, 84, t, { an: true, mood: 'happy', rot: u > 0.6 ? 0.6 : 0, farben: M.rasen.ROT }); }, titel: 'Oh. Oh nein.', text: 'Gemäht? Einfach die nächste Kuh schicken' },
      ],
      aluna: 'Maus wählt die Bahn, Klick gibt Gas, nochmal klicken dreht früher um. Vorsicht vor Gartenzwergen!',
    },
    kong: {
      knopf: [950, 26], paused: true, ziel: 'Haltet Aluna auf, bevor sie oben ist!',
      schritte: (live) => [
        { bild: mitmachen(kuhDu), titel: 'Mitmachen', befehle: ['!muh'], text: live ? 'Gilt für die nächste Runde' : 'Nur vor dem Start' },
        { bild: (g, u, t) => { wiese(g, 150); g.save(); g.translate(150, 150); g.rotate(0.05); A.box(g, -160, 0, 320, 15, 2, '#ff8fae', 4); g.restore(); M.kong.kong(g, 62, 148, 78, t, u < 0.7 ? 1 : 0); M.kong.fass(g, 110 + u * 55, 132 + u * 3, 17, u * 6); blase(g, 190, 40, '!fass', auf(u, 0.2)); }, titel: 'Werfen', befehle: ['!fass', '!huhn', '!kanne 4'], text: 'Die Zahl ist die Spalte, 1 bis 7' },
        { bild: (g, u, t) => { wiese(g, 150); const x = M.clamp((u - 0.4) / 0.7, 0, 1); M.kong.klempner(g, 140, 172 - Math.sin(x * Math.PI) * 62, 92, { mood: 'happy' }); M.kong.fass(g, 285 - u * 130, 156, 17, -u * 6); }, titel: 'Aluna weicht aus', text: 'Trefft sie, bis alle Herzen weg sind' },
      ],
      aluna: 'Pfeiltasten oder WASD zum Laufen und Klettern, Leertaste zum Springen. Rette oben die Kälbchen!',
    },
    muenzen: {
      knopf: [965, 24], paused: true, ziel: 'Schiebt eure Münze über die Kante!',
      schritte: (live) => [
        { bild: mitmachen(kuhDu), titel: 'Mitmachen', befehle: ['!muh'], text: live ? 'Gilt für die nächste Runde' : 'Nur vor dem Start' },
        { bild: (g, u) => { wiese(g, 40); const x = 80 + (u / 3) * 140; A.box(g, x - 22, 14, 44, 26, 8, C.berry, 4); if (u > 1.1) A.blob(g, 131, Math.min(150, 40 + (u - 1.1) * 160), 17, 17, C.sun, 4); blase(g, 215, 100, '!wurf', auf(u, 0.7)); }, titel: 'Münze werfen', befehle: ['!wurf'], text: 'Sie fällt, wo der Werfer gerade steht. Denkt an die Verzögerung!' },
        { bild: (g, u) => { wiese(g, 40); A.box(g, 30, 60, 240, 34, 8, C.wood, 4); const y = 60 + Math.max(0, u - 0.6) * 90; A.blob(g, 90, Math.min(y, 220), 17, 17, C.sun, 4); A.box(g, 170, 150, 80, 40, 10, '#dfeaf5', 4); if (u > 2) A.label(g, 'Gewonnen!', 110, 130, 30, C.rose); }, titel: 'Gewinnen', text: 'Fällt deine Münze am Eimer vorbei, hast du gewonnen' },
      ],
      aluna: 'Fang die Münzen mit dem Eimer (Maus). Mit einem Klick pustest du Münzen über dir zurück.',
    },
    ziehen: {
      knopf: [720, 78], paused: true, countdown: true, ziel: 'Zieht Aluna gemeinsam in den Matsch!',
      schritte: (live) => [
        { bild: mitmachen(kuhDu), titel: 'Mitmachen', befehle: ['!muh'], text: live ? 'Gilt für die nächste Runde' : 'Nur vor dem Start' },
        { bild: (g, u, t) => { wiese(g); const k = Math.sin(u * 6) * 6; g.strokeStyle = C.ink; g.lineWidth = 12; g.beginPath(); g.moveTo(0, 130); g.lineTo(180 + k, 130); g.stroke(); g.strokeStyle = '#f0c98b'; g.lineWidth = 6; g.stroke(); A.cow(g, 205 + k, 184, 104, { t, seed: 3, dir: -1 }); blase(g, 150, 36, '!zieh', auf(u, 0.2)); }, titel: 'Ziehen', befehle: ['!zieh'], text: 'Alle 3 Sekunden einmal' },
        { bild: (g, u, t) => { wiese(g); A.box(g, 40, 50, 220, 30, 14, '#fff', 4); A.box(g, 40, 50, Math.max(28, 220 * Math.min(1, u / 1.8)), 30, 14, C.berry, 4); if (u > 1.8) A.label(g, 'HAURUCK!', 150, 130, 46, C.rose); }, titel: 'Hauruck!', text: 'Ziehen viele zusammen, gibt es einen Ruck' },
      ],
      aluna: 'Drück so schnell du kannst die Taste, die leuchtet: A, S, D, F oder anklicken.',
    },
    greifer: {
      knopf: [1225, 70],
      ...los('Greifer beobachten', { ...kuhDu }, (g, u, t) => { g.fillStyle = '#dff4ff'; g.fillRect(0, 0, 300, 200); for (const [x, c] of [[50, '#3d9df2'], [120, '#f29a2e'], [255, '#2ab7a9']]) A.cow(g, x, 188, 70, { spots: c, seed: x }); const k = M.clamp(u / 0.9, 0, 1), h = M.clamp((u - 1.2) / 1, 0, 1), y = 40 + (k - h) * 74; g.save(); A.cow(g, 188, 188 - h * 74, 74, { spots: C.rose, seed: 3, mood: h > 0 ? 'happy' : 'normal' }); g.beginPath(); g.rect(0, 0, 300, 200); g.clip(); M.greifer(g, 188, y - 6, M.clamp((u - 0.9) / 0.3, 0, 1), 1); g.restore(); }, 'Er holt Platz 3, 2 und zuletzt den Sieger'),
    },
    katapult: {
      knopf: [1225, 70],
      ...los('Kühe fliegen sehen', { ...kuhDu }, (g, u, t) => { wiese(g, 140); for (const [d, h, s, c] of [[120, 90, 0, '#3d9df2'], [175, 120, 0.1, C.rose], [90, 70, 0.2, '#f29a2e']]) { const k = M.clamp((u - s) / 1.6, 0, 1); g.save(); g.translate(60 + d * k, 150 - 4 * h * k * (1 - k)); if (k < 1) g.rotate(u * 5); A.cow(g, 0, 24, 58, { spots: c, seed: d, mood: k < 1 ? 'dizzy' : 'happy' }); g.restore(); } }, 'Wer am weitesten kommt, gewinnt'),
    },
    bingo: {
      knopf: [840, 4],
      ...los('Kuh beobachten', { ...kuhDu }, (g, u, t) => { for (let i = 0; i < 12; i++) { g.fillStyle = (i + Math.floor(i / 4)) % 2 ? '#b4eba0' : '#8fdc7a'; g.fillRect((i % 4) * 75, Math.floor(i / 4) * 67, 75, 67); } const k = M.clamp(u / 1.6, 0, 1); if (u > 1.8) { A.blob(g, 112, 170, 24, 11, '#7a4a2b', 4); A.blob(g, 112, 161, 15, 8, '#a06a42', 4); } A.cow(g, 40 + k * 130, 180, 96, { t, seed: 4, walk: k < 1 ? t * 11 : null, mood: u > 1.8 ? 'happy' : 'normal' }); }, 'Das Feld mit dem Fladen gewinnt'),
    },
    kugeln: {
      knopf: [800, 8],
      ...los('Kuhgeln anfeuern', { grund: wiese, y: 54, mal: (g, t) => kugel(g, 0, 0, 38, C.rose, Math.sin(t * 2) * 0.3) },
        (g, u, t) => { g.fillStyle = '#a9ea93'; g.fillRect(0, 0, 300, 200); for (const [w, c] of [[18, C.ink], [11, C.wood]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-10, 70); g.lineTo(210, 108); g.moveTo(310, 140); g.lineTo(70, 186); g.stroke(); } [[0, C.rose], [0.5, C.sun], [1, C.mint]].forEach(([d, c]) => { const v = (u - d * 0.8 + 3) % 3 / 1.5, x = v < 1 ? -20 + v * 240 : 220 - (v - 1) * 200, y = v < 1 ? 44 + v * 40 : 112 + (v - 1) * 44; kugel(g, x, y, 21, c, x / 21); }); }, 'Wer zuerst ins Ziel rollt, gewinnt'),
    },
    ufo: {
      knopf: [775, 6],
      ...los('Daumen drücken', { ...kuhDu }, (g, u, t) => { g.fillStyle = '#7b6ad8'; g.fillRect(0, 0, 300, 200); g.fillStyle = C.grass2; g.fillRect(0, 130, 300, 70); const k = M.clamp((u - 0.8) / 1.4, 0, 1); ufo(g, 150, 50, t, u > 0.5 && k < 1); A.cow(g, 60, 188, 62, { t, seed: 4 }); A.cow(g, 245, 188, 62, { t, seed: 5, dir: -1, mood: 'happy' }); if (k < 1) A.cow(g, 150, 184 - k * 100, 62 * (1 - k * 0.7), { t, seed: 2, mood: k ? 'dizzy' : 'normal' }); }, 'Die letzte Kuh auf der Wiese gewinnt'),
    },
    rad: {
      knopf: [840, 8],
      ...los('Rad beobachten', { ...kuhDu }, (g, u, t) => {
        wiese(g, 150); const rot = 6 * (1 - Math.pow(1 - M.clamp(u / 2.4, 0, 1), 3)), n = 8, F = [C.rose, C.sun, C.mint, '#c9a6ff'];
        for (let i = 0; i < n; i++) { g.beginPath(); g.moveTo(150, 102); g.arc(150, 102, 88, rot + i * TAU / n, rot + (i + 1) * TAU / n); g.closePath(); g.fillStyle = F[i % 4]; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 3; g.stroke(); }
        A.blob(g, 150, 102, 88, 88, null, 5); A.blob(g, 150, 102, 34, 34, C.milk, 4); A.cowHead(g, 150, 104, 48, { mood: 'happy' });
        g.beginPath(); g.moveTo(222, 102); g.lineTo(266, 86); g.lineTo(266, 118); g.closePath(); g.fillStyle = C.rose; g.fill(); g.lineWidth = 4; g.stroke();
      }, 'Der Name am Zeiger gewinnt'),
    },
  };

  /* ---------- Tafel ---------- */
  // Hält eine 1600x900-Fläche passend skaliert, solange sie im Dokument hängt
  const einpassen = (brett, box) => {
    const fit = () => { const s = Math.min(box.clientWidth / M.W, box.clientHeight / M.H) || 0.001; brett.style.transform = `translate(-50%, -50%) scale(${s})`; };
    const ro = new ResizeObserver(fit); ro.observe(box); fit();
    return () => ro.disconnect();
  };
  let offen = null;
  const oeffne = (game, stage) => {
    if (offen) return;
    const h = HILFE[game.id], live = !!stage, haelt = live && h.paused, vorher = document.activeElement;
    const schritte = h.schritte(live), bilder = [];
    let last = 0, t = 0, zu = false;
    if (haelt) M.paused = true;

    const knopf = el('button.hi-zu', { type: 'button', onclick: () => schliessen() }, 'Alles klar!');
    const tafel = el('div.hi-tafel', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Wie geht ' + game.name + '?' },
      el('h2', null, game.name), el('p.hi-ziel', null, h.ziel),
      el('ol.hi-schritte', null, schritte.map((s, i) => {
        const c = el('canvas', { width: 600, height: 400, 'aria-hidden': 'true' }); bilder.push([c.getContext('2d'), s.bild]);
        return el('li.hi-schritt', null, c, el('span.hi-nr', { 'aria-hidden': 'true' }, i + 1), el('div.hi-text', null, el('h3', null, s.titel),
          s.befehle && el('div.hi-befehle' + (s.befehle.length > 2 ? '.viele' : ''), null, s.befehle.map((b) => el('span.hi-befehl', null, b))), s.text && el('p', null, s.text)));
      })),
      el('p.hi-aluna', null, el('strong', null, 'Für Aluna: '), h.aluna),
      el('div.hi-fuss', null, live && el('span', null, haelt ? 'Das Spiel ist angehalten' : 'Das Spiel läuft weiter'), knopf));
    const brett = el('div.hi-brett', null, tafel), schleier = el('div.hi-schleier', { onpointerdown: (e) => { if (e.target === schleier || e.target === brett) schliessen(); } }, brett);
    document.getElementById('main').append(schleier);
    const passtNicht = einpassen(brett, schleier);

    const taste = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); schliessen(); }
      else if (e.key === 'Tab') { // Fokus bleibt in der Tafel
        const b = [...tafel.querySelectorAll('button')], i = b.indexOf(document.activeElement);
        e.preventDefault(); b[(i + (e.shiftKey ? b.length - 1 : 1)) % b.length].focus();
      }
      e.stopImmediatePropagation(); // das Spiel darunter bekommt keine Tasten
    };
    window.addEventListener('keydown', taste, true);

    const ende = () => { offen = null; M.paused = false; window.removeEventListener('keydown', taste, true); passtNicht(); schleier.remove(); };
    const schliessen = () => {
      if (zu) return; zu = true;
      if (!haelt || !h.countdown) { ende(); if (vorher && vorher.isConnected) vorher.focus({ preventScroll: true }); return; }
      let n = 3; const zahl = el('div.hi-weiter', null, n); brett.replaceChildren(zahl); schleier.style.background = 'transparent';
      const uhrwerk = setInterval(() => { if (--n && schleier.isConnected) { zahl.textContent = n; M.sfx.tick(); return; } clearInterval(uhrwerk); if (offen) ende(); }, 650);
    };
    const lauf = (now) => {
      if (!offen) return;
      if (!schleier.isConnected) { ende(); return; } // Ansicht gewechselt
      requestAnimationFrame(lauf);
      if (zu) return;
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now; t += dt;
      for (const [g, bild] of bilder) { g.setTransform(2, 0, 0, 2, 0, 0); g.lineJoin = g.lineCap = 'round'; bild(g, t % 3, t); }
    };
    offen = { schliessen }; requestAnimationFrame(lauf); knopf.focus({ preventScroll: true });
  };

  // Knopf für die Lobby (ohne stage) oder über dem laufenden Spiel (mit stage)
  M.hilfe = (game, stage) => {
    const h = HILFE[game.id]; if (!h) return null;
    const knopf = el('button.hi-knopf', { type: 'button', onclick: () => oeffne(game, stage) }, 'Wie geht das?');
    if (!stage) return knopf;
    knopf.style.left = h.knopf[0] + 'px'; knopf.style.top = h.knopf[1] + 'px';
    const brett = el('div.hi-buehne', null, knopf); stage.append(brett); einpassen(brett, stage);
    return brett;
  };
})();
