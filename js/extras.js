/* Kleinigkeiten für mehrere Spiele. Reine Anzeige, ändert nie etwas am Spiel. */
(() => {
  'use strict';
  const M = window.MUH, { art: A, C, el } = M;
  const TAG = new Date().getDay();
  M.ei = (n) => !!(window.MUH_T || {}).ei || Math.random() < 1 / n; // etwa jedes n-te Mal
  M.extra = { techniker: ['Der Techniker', 'ist informiert'], schere: 'Schere!', ragebait: 'Ragebait!', trost: 'Du bist gut genug', parade: 'Einfach schöne Achseln', verloren: 'Lena hätte das geschafft', sieg: 'Duck Off', start: 'Ich komm mit 100 Sachen 80', bereit: 'So, Forza ist fertig runtergeladen', prozent: 'Zu 75 Prozent gewonnen', danke: 'Danke dafür, iBlali', post: 'Abmahnung ist raus', beule: 'Das gibt ne hasserfüllte Sprachnachricht', mittwoch: 'Es ist Mittwoch, meine Kühe', abflug: TAG === 0 ? 'Hoch die Hufe, Wochenende!' : null };

  // Zeile im Ergebnisfenster aller Duelle
  M.nebenbei = (sieg) => { const X = M.extra; return sieg ? M.ei(3) && M.pick([X.sieg, X.sieg, X.parade, X.beule, X.prozent]) : M.ei(3) && M.pick([X.verloren, X.verloren, X.trost, X.schere, X.beule, X.danke, X.post, X.techniker.join(' ')]); };

  /* ---------- Zahlen ----------
     Nur alleinstehende Zahlen, also keine Uhrzeiten, Kommazahlen oder Namen. */
  const ZAHL = /(?<![\w.,:])(67|69|77)(?![\w:]|[.,]\d)/, bild = new Image(); bild.src = 'img/77.webp';
  const DAUER = 2200, gesehen = new Map(), oben = [], label = A.label;
  let zaehlt = -1e4, zaehlen = false; // letzter Countdown
  A.label = (g, text, x, y, size = 22, fill = C.ink, outline = '#fff', align = 'center') => {
    if (size >= 140 && /^[123]$/.test(text)) { const n = performance.now(); if (n - zaehlt > 2500) zaehlen = M.ei(15); zaehlt = n; if (zaehlen) label(g, M.extra.start, x, y - (y < 400 ? 108 : 135), 30, C.berry); }
    const m = typeof text === 'string' && !text.includes('\u0001') && g.canvas && g.canvas.classList.contains('scene') && ZAHL.exec(text);
    if (!m) return label(g, text, x, y, size, fill, outline, align);
    const jetzt = performance.now(); let q = gesehen.get(text);
    if (!q || jetzt - q.zuletzt > 1000) { if (gesehen.size > 60) gesehen.clear(); gesehen.set(text, q = { ab: jetzt, an: m[1] === '67' || M.ei(2) }); }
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
    const m = ZAHL.exec(text); if (!m) return [text]; const z = m[1], an = z === '67' || M.ei(2);
    return [text.slice(0, m.index), !an ? z : el('span.z' + z, null, z === '67' ? [el('i', null, '6'), el('i', null, '7')] : [z, z === '77' && el('img', { src: bild.src, alt: '' })]), ...M.zahlen(text.slice(m.index + 2))];
  };

  /* ---------- Auf dem Ergebnisfenster ----------
     a ist die Blickrichtung: 0 schaut nach vorn, Pi nach hinten. */
  const katze = (g, a) => {
    const an = (w, r) => [Math.sin(a + w) * r, Math.cos(a + w)], s = Math.sin(a), v = Math.cos(a), kx = s * 11, F = '#a9b0bf', D = '#7b8396';
    const schwanz = () => { const [x] = an(Math.PI, 1); for (const [w, c] of [[13, C.ink], [7, D]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x * 16, -20); g.quadraticCurveTo(x * 40, -18, x * 36, -48); g.stroke(); } };
    const kopf = () => {
      for (const w of [-1.45, 1.45]) { const [x, z] = an(w, 15); g.fillStyle = F; g.strokeStyle = C.ink; g.lineWidth = 3.5; g.beginPath(); g.moveTo(kx + x - 9, -68); g.lineTo(kx + x * 1.25, -89); g.lineTo(kx + x + 9, -68); g.closePath(); g.fill(); g.stroke(); if (v > 0.1 || z > 0.3) A.blob(g, kx + x * 1.1, -74, 3.5, 6, C.pink); }
      A.blob(g, kx, -56, 26, 21, F, 3.5);
      for (const w of [-0.28, 0, 0.28, Math.PI - 0.3, Math.PI, Math.PI + 0.3]) { const [x, z] = an(w, 21); if (z > 0.5) A.blob(g, kx + x, -70, 2.2 * z, 5, D); }
      const [mx, mz] = an(0, 24); if (mz > 0.1) { A.blob(g, kx + mx * 0.9, -48, 11 * mz, 7.5, '#fff'); A.blob(g, kx + mx, -52, 3.4 * mz, 2.4, C.rose); g.strokeStyle = C.ink; g.lineWidth = 2; g.beginPath(); g.ellipse(kx + mx, -46, 3.6 * mz, 3.4, 0, 0, 7); g.fillStyle = '#8a3350'; g.fill(); g.stroke(); }
      for (const w of [-0.55, 0.55]) { const [x, z] = an(w, 24); if (z > 0.1) { A.blob(g, kx + x, -59, 5.4 * z, 6.4, C.ink); A.blob(g, kx + x - 1.5 * z, -61.5, 1.9 * z, 2.2, '#fff'); } }
    };
    if (v > 0) schwanz(); else kopf();
    for (const w of [2.6, -2.6, 0.55, -0.55]) { const [x, z] = an(w, 15); A.blob(g, x, -5 + z * 2, 6.5, 7, z > 0 ? '#fff' : F, 3); }
    A.blob(g, 0, -24, 19 + Math.abs(s) * 8, 18, F, 3.5);
    for (const w of [Math.PI - 0.5, Math.PI, Math.PI + 0.5, 1.3, -1.3]) { const [x, z] = an(w, 19); if (z > 0.5) A.blob(g, x, -29, 2.6 * z, 8, D); }
    if (v > 0.1) A.blob(g, s * 17, -21, 10 * v, 11, '#fff'); if (v > 0) kopf(); else schwanz();
  };
  M.katze = (g, a) => katze(g, a);
  M.obendrauf = (overlay, panel) => {
    if (!M.ei(10)) return; const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const c = el('canvas.katze', { width: 400, height: 208, 'aria-hidden': 'true' }), g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; overlay.append(c);
    const bild = (ms) => {
      if (!c.isConnected) return; const t = ms / 1000, y = panel.offsetTop - 97;
      c.style.left = panel.offsetLeft + panel.offsetWidth - 236 + 'px'; c.style.top = y + 'px'; c.style.visibility = y < 0 ? 'hidden' : '';
      g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, 200, 104);
      const dran = ruhig ? -1 : Math.floor(t * 5) % 3; ['U', 'I', 'A'].forEach((b, i) => label(g, b, 22 + i * 30, i === dran ? 42 : 52, i === dran ? 38 : 27, i === dran ? C.rose : C.berry));
      g.save(); g.translate(148, 99); katze(g, ruhig ? 0 : t * 10); g.restore(); if (!ruhig) requestAnimationFrame(bild);
    };
    requestAnimationFrame(bild);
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
