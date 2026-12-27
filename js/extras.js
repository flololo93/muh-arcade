/* Kleinigkeiten für mehrere Spiele. Reine Anzeige, ändert nie etwas am Spiel. */
(() => {
  'use strict';
  const M = window.MUH, { art: A, C, el } = M;
  const TAG = new Date().getDay();
  M.ei = (n) => !!(window.MUH_T || {}).ei || Math.random() < 1 / n; // etwa jedes n-te Mal
  M.extra = { techniker: ['Der Techniker', 'ist informiert'], schere: 'Schere!', ups: 'Ups', schoen: 'Ist doch schön', ragebait: 'Ragebait!', trost: 'Du bist gut genug', parade: 'Einfach schöne Achseln', verloren: 'Lena hätte das geschafft', sieg: 'Duck Off', start: 'Ich komm mit 100 Sachen 80', bereit: 'So, Forza ist fertig runtergeladen', prozent: 'Zu 75 Prozent gewonnen', danke: 'Danke dafür, iBlali', post: 'Abmahnung ist raus', beule: 'Das gibt ne hasserfüllte Sprachnachricht', mittwoch: 'Es ist Mittwoch, meine Kühe', abflug: TAG === 0 ? 'Hoch die Hufe, Wochenende!' : null };

  // Zeile im Ergebnisfenster aller Duelle
  M.nebenbei = (sieg) => { const X = M.extra; return sieg ? M.ei(8) && M.pick([X.sieg, X.prozent]) : M.ei(3) && M.pick([X.verloren, X.verloren, X.trost, X.schere, X.beule, X.danke, X.post, X.ups, X.schoen]); };

  /* ---------- Zahlen ----------
     Nur alleinstehende Zahlen, also keine Uhrzeiten, Kommazahlen oder Namen. */
  const ZAHL = /(?<![\w.,:])(67|69|77)(?![\w:]|[.,]\d)/, bild = new Image(); bild.src = 'img/77.webp';
  const DAUER = 2200, gesehen = new Map(), oben = [], label = A.label;
  let zaehlt = -1e4, zaehlen = false; // letzter Countdown
  A.label = (g, text, x, y, size = 22, fill = C.ink, outline = '#fff', align = 'center') => {
    if (folgt) folgen(g, text, x, y, size);
    if (size >= 140 && /^[123]$/.test(text)) { const n = performance.now(); if (n - zaehlt > 2500) zaehlen = M.ei(30); zaehlt = n; if (zaehlen) label(g, M.extra.start, x, y - (y < 400 ? 108 : 135), 30, C.berry); }
    const m = typeof text === 'string' && !text.includes('\u0001') && g.canvas && g.canvas.classList.contains('scene') && ZAHL.exec(text);
    if (!m) return label(g, text, x, y, size, fill, outline, align);
    const jetzt = performance.now(); let q = gesehen.get(text);
    if (!q || jetzt - q.zuletzt > 1000) { if (gesehen.size > 60) gesehen.clear(); gesehen.set(text, q = { ab: jetzt, an: M.ei(10) }); }
    q.zuletzt = jetzt; const u = (jetzt - q.ab) / DAUER;
    if (!q.an || u >= 1) return label(g, text, x, y, size, fill, outline, align);
    g.font = `600 ${size}px Fredoka, sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'left';
    const vor = text.slice(0, m.index), ganz = g.measureText(text).width, ab = x - (align === 'center' ? ganz / 2 : align === 'right' ? ganz : 0), zx = ab + g.measureText(vor).width;
    if (m[1] !== '67') { const p = g.getTransform().transformPoint({ x: zx + g.measureText(m[1]).width, y }), k = g.canvas.width / M.W; oben.push({ art: m[1], x: p.x / k, y: p.y / k - size * 0.55, u }); return label(g, text, x, y, size, fill, outline, align); }
    const hub = Math.sin(u * Math.PI * 8) * size * 0.2 * (1 - u), stueck = [[vor, ab, 0], ['6', zx, hub], ['7', zx + g.measureText('6').width, -hub], [text.slice(m.index + 2), zx + g.measureText('67').width, 0]];
    if (outline) { g.lineJoin = 'round'; g.strokeStyle = outline; g.lineWidth = size * 0.28; for (const [s, a, d] of stueck) g.strokeText(s, a, y + d); }
    g.fillStyle = fill; for (const [s, a, d] of stueck) g.fillText(s, a, y + d); g.textAlign = align;
  };
  // Kommt nach dem Bild dran, damit nichts darüber gemalt wird
  M.nachBild = (g) => {
    for (const { art, x, y, u } of oben.splice(0)) {
      g.save(); g.translate(M.clamp(x + 26, 40, M.W - 40), M.clamp(y - 12, 30, M.H - 30)); g.rotate(0.14); g.globalAlpha = Math.min(1, u * 8, (1 - u) * 4); const k = Math.min(1, u * 8);
      if (art === '69') label(g, 'Nice', 6, 0, 24 * k, C.rose); else if (bild.complete && bild.naturalWidth) g.drawImage(bild, -26 * k, -26 * k, 58 * k, 58 * k);
      g.restore();
    }
  };
  // Dasselbe für Text in der Seite: gibt eine Liste für el() oder replaceChildren() zurück
  M.zahlen = (text) => {
    const m = ZAHL.exec(text); if (!m) return [text]; const z = m[1], an = M.ei(10);
    return [text.slice(0, m.index), !an ? z : el('span.z' + z, null, z === '67' ? [el('i', null, '6'), el('i', null, '7')] : [z, z === '77' && el('img', { src: bild.src, alt: '' })]), ...M.zahlen(text.slice(m.index + 2))];
  };

  /* ---------- Sticker aus Alunas Kanal ---------- */
  const STICKER = 'blink clap dance dancey danceuwu hamsti heya hihi love nod pet pikamuh point smirk sponge stare uwu2 wave wiu'.split(' ');
  const sticker = (klasse) => { const i = new Image(); i.src = `img/emotes/${M.pick(STICKER)}.webp`; i.alt = ''; i.className = 'sticker ' + klasse; return i; };
  M.sticker = (wo) => { if (wo && M.ei(3)) wo.append(sticker('fest')); };
  // Im Spiel hängt ab und zu einer für ein paar Sekunden neben dem Namen eines Zuschauers
  let folgt = null;
  const folgen = (g, text, x, y, size) => {
    if (typeof text !== 'string' || text[0] !== '\u0001' || text.indexOf('\u0002') !== text.length - 1 || !g.canvas || !g.canvas.classList.contains('scene')) return;
    const f = folgt, jetzt = performance.now(), k = g.canvas.width / M.W, p = g.getTransform().transformPoint({ x, y }), px = p.x / k, py = p.y / k;
    if (px < 120 || px > 1240 || py < 130 || py > 780) return;
    if (!f.name) { if (jetzt < f.ab || Math.random() > 0.03) return; f.name = text; f.bis = jetzt + 7000; f.bild = sticker('mit'); f.stage.append(f.bild); }
    if (text !== f.name) return;
    g.font = `600 ${size}px Fredoka, sans-serif`; const b = g.measureText(text.slice(8, -1)).width / 2, s = g.canvas.offsetWidth / M.W; f.da = jetzt;
    f.bild.style.width = 50 * s + 'px'; f.bild.style.transform = `translate(${g.canvas.offsetLeft + (px + b + 2) * s}px, ${g.canvas.offsetTop + (py - 38) * s}px)`;
  };
  M.begleiter = (game, stage) => {
    if (['undercover', 'kuehe'].includes(game.id) || !M.ei(3)) return { stop() {} }; // dort sind Namen geheim
    const f = folgt = { stage, name: '', ab: performance.now() + M.rnd(6000, 14000), bis: 0, da: 0, bild: null }, weg = () => { if (f.bild) f.bild.remove(); f.bild = null; f.name = ''; };
    const uhr = setInterval(() => { if (!f.name) return; const jetzt = performance.now(), fort = jetzt - f.da; f.bild.style.opacity = fort > 300 ? 0 : 1; if (jetzt > f.bis || fort > 1500) { f.ab = jetzt + (jetzt > f.bis ? M.rnd(18000, 32000) : 1000); weg(); } }, 100);
    return { stop() { clearInterval(uhr); weg(); if (folgt === f) folgt = null; } };
  };

  /* ---------- Auf dem Ergebnisfenster ---------- */
  M.obendrauf = (overlay, panel) => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !M.ei(10)) return;
    const img = new Image(), box = el('div.katze', { 'aria-hidden': 'true' }, ['U', 'I', 'A'].map((b) => el('b', null, b)), img); img.alt = '';
    // Sitzt auf der Oberkante; ist darüber kein Platz, bleibt sie weg
    const setzen = () => { const y = panel.offsetTop - box.offsetHeight + 4; box.style.top = y + 'px'; box.style.left = panel.offsetLeft + panel.offsetWidth - box.offsetWidth - 36 + 'px'; box.style.visibility = y < 0 ? 'hidden' : 'visible'; };
    img.onload = () => { overlay.append(box); const ro = new ResizeObserver(setzen); ro.observe(overlay); ro.observe(panel); setzen(); }; img.src = 'img/uia.webp';
  };

  /* ---------- Startseite ---------- */
  M.frosch = () => {
    if (TAG !== 3) return null;
    const c = el('canvas', { width: 144, height: 112 }), g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; g.translate(72, 108); g.scale(1.25, 1.25);
    for (const d of [-1, 1]) { A.blob(g, d * 31, -14, 17, 13, '#5fbf4a', 4); A.blob(g, d * 33, -3, 14, 5, '#5fbf4a', 3.5); }
    A.blob(g, 0, -28, 33, 27, '#7bd15f', 4); A.blob(g, 0, -17, 20, 13, '#e2f7b8');
    for (const d of [-1, 1]) { A.blob(g, d * 17, -58, 12, 12, '#7bd15f', 4); A.blob(g, d * 17, -58, 6.5, 7.5, '#fff', 2); A.blob(g, d * 16, -57, 3.5, 5, C.ink); A.blob(g, d * 24, -37, 5, 3, 'rgba(255,107,152,.55)'); }
    g.strokeStyle = C.ink; g.lineWidth = 3.5; g.beginPath(); g.arc(0, -46, 14, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
    return el('div.frosch', { tabIndex: 0, role: 'img', 'aria-label': M.extra.mittwoch }, c, el('span', null, M.extra.mittwoch));
  };
})();
