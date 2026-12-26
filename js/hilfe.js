/* „Wie geht das?“ für alle Spiele: Knopf in Lobby und Spiel, dazu eine Tafel mit drei bewegten Bildern.
   Neues Spiel? Eintrag in HILFE ergänzen. Ohne Eintrag gibt es keinen Knopf. */
(() => {
  'use strict';
  const M = window.MUH, { el } = M, A = M.art, C = M.C, TAU = Math.PI * 2;
  const DAUER = 15;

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
        { bild: (g, u, t) => { wasser(g); const k = M.clamp((u - 0.8) / 0.7, 0, 1); haken(g, 205, 110); if (k < 1) koeder(g, 205, 110); A.fish(g, 70 + k * 92, 128, 84, C.mango, { phase: t * 12, mood: k === 1 ? 'happy' : 'normal' }); blase(g, 118, 48, '!klau', auf(u, 0.3)); if (k === 1) A.label(g, 'Schmatz!', 185, 180, 28, C.rose); }, titel: 'Trick benutzen', befehle: ['!versteck', '!klau'], text: 'Abtauchen oder Köder klauen' },
      ],
      aluna: 'Maustaste halten: Der Haken sinkt. Loslassen: Er zieht Fische hoch.',
    },
    kuehe: {
      knopf: [1163, 24], paused: true, ziel: 'Stellt nachts Unfug an und lasst euch nicht enttarnen!',
      schritte: (live) => [
        { bild: mitmachen({ ...kuhDu, mal: (g, t) => A.cow(g, 0, 34, 88, { t, seed: 3, costume: true }) }), titel: 'Mitmachen', befehle: ['!muh'], text: live ? 'Gilt für die nächste Runde' : 'Du steckst geheim in einer Kuh' },
        { bild: (g, u, t) => { nacht(g); const k = M.clamp((u - 0.9) / 1.3, 0, 1); g.fillStyle = '#6b3fd0'; g.beginPath(); g.moveTo(178, 104); g.lineTo(220, 70); g.lineTo(262, 104); g.closePath(); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 4; g.stroke(); A.box(g, 188, 104, 8, 50, 2, C.wood, 3); A.box(g, 244, 104, 8, 50, 2, C.wood, 3); A.box(g, 182, 142, 76, 32, 9, '#c9c3dd', 4); if (k === 1) for (const x of [205, 232]) A.blob(g, x, 140, 12, 9, '#9a6748', 3); A.cow(g, 50 + k * 80, 188, 78, { t, seed: 3, costume: true, walk: k && k < 1 ? t * 10 : null, mood: k === 1 ? 'happy' : 'normal' }); blase(g, 142, 42, '!brunnen', auf(u, 0.3)); }, titel: 'Nachts Ort wählen', befehle: ['!stall', '!brunnen', '!heu', '!baum', '!teich'] },
        { bild: (g, u, t) => { wiese(g); const k = u > 1.5; A.cow(g, 60, 178, 74, { t, seed: 6 }); A.cow(g, 180, 182, 100, { t, seed: 3, costume: k, mood: k ? 'dizzy' : 'normal' }); if (k) A.label(g, 'Erwischt!', 170, 48, 38, C.rose); else { const x = M.lerp(290, 190, M.ease(M.clamp(u, 0, 1))); g.fillStyle = '#fff'; g.strokeStyle = C.ink; g.lineWidth = 4; g.beginPath(); g.moveTo(x, 120); g.lineTo(x, 164); g.lineTo(x + 11, 154); g.lineTo(x + 32, 154); g.closePath(); g.fill(); g.stroke(); } }, titel: 'Morgens zittern', text: 'Aluna sucht die falschen Kühe' },
      ],
      aluna: 'Morgens eine Kuh anklicken, ihre Nächte mit den Schildern vergleichen, dann anklagen.',
    },
    tabu: {
      knopf: [1150, 36], ziel: 'Schreib bloß nicht Alunas geheimes Wort!',
      schritte: () => [
        { bild: (g, u, t) => { wiese(g, 120); A.cowHead(g, 66, 138, 92, { mood: u > 1.4 ? 'happy' : 'normal' }); blase(g, 196, 62, u > 1.4 ? 'Ups!' : 'Lecker, Pizza', auf(u, 0.4), 23); if (u > 1.4) A.label(g, '+1 Aluna', 205, 152, 34, C.rose); }, titel: 'Mitmachen, aufpassen', befehle: ['!muh'], text: 'Schreibst du danach das Wort, punktet Aluna' },
        { bild: (g, u) => { wiese(g, 120); ['Käse', 'Ofen', '?'].forEach((w, i) => { A.box(g, 62 + i * 78, 20, 72, 54, 13, i < 2 ? C.milk : C.rose, 4); A.label(g, w, 98 + i * 78, 48, 23, i < 2 ? C.ink : '#fff', i < 2 ? null : C.ink); }); blase(g, 165, 122, '!rate Pizza', auf(u, 0.6), 26); if (u > 1.6) A.label(g, '+1 Chat', 165, 176, 32, C.leaf); }, titel: 'Wort erraten', befehle: ['!rate Wort'], text: 'Tabuwörter sind Hinweise' },
        { bild: (g, u) => { wiese(g, 120); A.cowHead(g, 58, 138, 84, { mood: u > 1.3 ? 'sad' : 'normal' }); blase(g, 160, 42, 'mit Käse …', auf(u, 0.2), 24); blase(g, 208, 128, '!tabu', auf(u, 1.1), 32); }, titel: 'Aluna erwischen', befehle: ['!tabu'], text: 'Wenn sie ein Tabuwort sagt' },
      ],
      aluna: 'Dein Wort steht nur im Geheimfenster. Bring den Chat dazu, es zu schreiben. 3 Punkte gewinnen.',
    },
    stall: {
      knopf: [1155, 72], ziel: 'Welche Bürste mag die Kuh? Hilf Aluna oder lüg sie an!',
      schritte: (live) => {
        const link = { bild: (g, u) => { g.fillStyle = '#e9b27c'; g.fillRect(0, 0, 300, 200); handy(g, 165, 100, [['S-7KQ', '#ffe9a8'], [u > 1 ? 'Dein Name' : '|']]); }, titel: 'Link öffnen', text: 'Code und Twitch-Namen eingeben' };
        const lesen = { bild: (g, u) => { g.fillStyle = '#e9b27c'; g.fillRect(0, 0, 300, 200); const l = u > 1.5; handy(g, 165, 100, [[l ? 'Lüg sie an!' : 'Sei ehrlich!', l ? '#ffc2cf' : '#c9f2bd'], ['Flausch']]); }, titel: 'Geheimnis lesen', text: 'Ehrlich sein oder lügen?' };
        const tipp = { bild: (g, u, t) => { g.fillStyle = '#e9b27c'; g.fillRect(0, 0, 300, 200); g.fillStyle = '#ffd97a'; g.fillRect(0, 160, 300, 40); buerste(g, 232, 92, t, 0.8); A.cow(g, 125, 190, 112, { t, seed: 2, mood: u > 1 ? 'happy' : 'normal' }); blase(g, 128, 40, '!flausch', auf(u, 0.3)); }, titel: 'Tipp schreiben', befehle: ['!flausch'], text: 'Deinen Tipp verrät der Link' };
        return live ? [link, lesen, tipp] : [{ bild: mitmachen(kuhDu), titel: 'Mitmachen', befehle: ['!muh'], text: 'Dann startet Aluna' }, { ...link, text: 'Dort steht dein Geheimnis' }, tipp];
      },
      aluna: '„Link kopieren“ und in den Chat stellen. In jeder Zeile ein Feld anklicken, dann „Bürsten!“. Du hast 3 Versuche.',
    },
    einmal: {
      knopf: [1155, 72], ziel: 'Hilf Aluna, das geheime Wort zu erraten!',
      schritte: () => [
        { bild: (g, u) => { g.fillStyle = '#c9b6ff'; g.fillRect(0, 0, 300, 200); handy(g, 165, 100, [['E-7KQ', '#ffe9a8'], [u > 1 ? 'Pizza' : '|']]); }, titel: 'Rein und Link öffnen', befehle: ['!muh'], text: 'Mit dem Code siehst du das Wort' },
        { bild: (g, u) => { wiese(g, 120); A.cowHead(g, 66, 142, 84, { mood: 'happy' }); blase(g, 180, 56, '!tipp Italien', auf(u, 0.4), 27); }, titel: 'Wort beschreiben', befehle: ['!tipp Wort'], text: 'Nur ein einziges Wort' },
        { bild: (g, u) => { g.fillStyle = '#c9b6ff'; g.fillRect(0, 0, 300, 200); const weg = u > 1.3; [['Käse', 88, 82], ['Käse', 212, 82], ['Italien', 150, 152]].forEach(([w, x, y], i) => { const bad = weg && i < 2; A.box(g, x - 56, y - 25, 112, 50, 14, bad ? '#ffc2cf' : C.milk, 4); A.label(g, w, x, y + 1, 27, C.ink, null); if (bad) { g.strokeStyle = C.rose; g.lineWidth = 7; g.beginPath(); g.moveTo(x - 46, y + 18); g.lineTo(x + 46, y - 18); g.stroke(); } }); }, titel: 'Sei kreativ', text: 'Zu oft gleiche Tipps fallen weg' },
      ],
      aluna: 'Chat ausblenden und den Link in den Chat stellen. Pro Runde hast du 2 Versuche.',
    },
    rallye: {
      knopf: [1080, 172], paused: true, countdown: true, ziel: 'Stell Aluna Hindernisse in den Weg!',
      schritte: () => [
        { bild: mitmachen(kuhDu), titel: 'Mitmachen', befehle: ['!muh'], text: 'Geht auch während des Rennens' },
        { bild: (g, u, t) => { spuren(g, t, 2); wagen(g, 62, 112, t); zeig(g, 215, 100, auf(u, 1.1), () => heu(g, 0, 0, 0.8)); blase(g, 160, 32, '!heu 3', auf(u, 0.3)); }, titel: 'Hindernis bauen', befehle: ['!heu 3', '!matsch 2', '!huhn 4'], text: 'Die Zahl ist die Spur, 1 bis 5' },
        { bild: (g, u, t) => { spuren(g, t * (u > 1.6 ? 3 : 1), 2); wagen(g, 62 + M.clamp(u - 1, 0, 0.6) * 130, 112, t, { mood: u > 1.6 ? 'happy' : 'normal', turbo: u > 1.6 }); if (u < 1.6) zeig(g, 200, 128, auf(u, 0.6), () => A.shaker(g, 0, 0, 52, 0)); blase(g, 165, 32, '!shaker 3', auf(u, 0.2)); }, titel: 'Oder nett sein', befehle: ['!shaker 3'], text: 'Gibt Aluna einen Turbo' },
      ],
      aluna: 'Spur wechseln mit Pfeiltasten, W und S oder der Maus. Auf der Karte oben siehst du, was kommt.',
    },
    kugeln: {
      knopf: [800, 8],
      ...los('Kugeln anfeuern', { grund: wiese, y: 54, mal: (g, t) => kugel(g, 0, 0, 38, C.rose, Math.sin(t * 2) * 0.3) },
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
    let rest = DAUER, bleibt = !live, /* in der Lobby nie von selbst schließen */ last = 0, t = 0, zu = false;
    if (haelt) M.paused = true;

    const balken = el('i'), uhr = el('div.hi-uhr', { title: 'Schließt von selbst' }, balken);
    const halt = el('button.hi-halt', { type: 'button', onclick: () => { bleibt = true; uhr.remove(); halt.remove(); knopf.focus(); } }, 'Offen lassen');
    const knopf = el('button.hi-zu', { type: 'button', onclick: () => schliessen() }, 'Alles klar!');
    const tafel = el('div.hi-tafel', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Wie geht ' + game.name + '?' },
      el('h2', null, game.name), el('p.hi-ziel', null, h.ziel),
      el('ol.hi-schritte', null, schritte.map((s, i) => {
        const c = el('canvas', { width: 600, height: 400, 'aria-hidden': 'true' }); bilder.push([c.getContext('2d'), s.bild]);
        return el('li.hi-schritt', null, c, el('span.hi-nr', { 'aria-hidden': 'true' }, i + 1), el('div.hi-text', null, el('h3', null, s.titel),
          s.befehle && el('div.hi-befehle' + (s.befehle.length > 2 ? '.viele' : ''), null, s.befehle.map((b) => el('span.hi-befehl', null, b))), s.text && el('p', null, s.text)));
      })),
      el('p.hi-aluna', null, el('strong', null, 'Für Aluna: '), h.aluna),
      el('div.hi-fuss', null, live && el('span', null, haelt ? 'Das Spiel ist angehalten' : 'Das Spiel läuft weiter'), live && uhr, live && halt, knopf));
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
      if (!bleibt) { rest -= dt; balken.style.width = Math.max(0, rest / DAUER * 100) + '%'; if (rest <= 0) schliessen(); }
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
