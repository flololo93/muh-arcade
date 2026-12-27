/* Gemeinsame Figuren, damit alle Spiele gleich aussehen: weiche Formen, dicke dunkle Kontur, große Augen. */
(() => {
  'use strict';
  const M = window.MUH;
  const C = M.C = {
    ink: '#4a2c4d', milk: '#fffaf3', spot: '#5b3a5e', pink: '#ffb3c4', rose: '#ff6b98', sky: '#aee6ff', sky2: '#e6f8ff',
    grass: '#8fdc7a', grass2: '#6cc763', leaf: '#3f9d57', sun: '#ffd84d', mango: '#ff9f2e', berry: '#a14bff', mint: '#2fd6b5', wood: '#d9975b', wood2: '#b8743e',
  };
  const TAU = Math.PI * 2;
  const A = M.art = {};

  const blob = A.blob = (g, x, y, rx, ry, fill, line = 0, rot = 0) => {
    g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (line) { g.strokeStyle = C.ink; g.lineWidth = line; g.stroke(); }
  };
  A.box = (g, x, y, w, h, r, fill, line = 0) => {
    g.beginPath(); g.roundRect(x, y, w, h, r);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (line) { g.strokeStyle = C.ink; g.lineWidth = line; g.stroke(); }
  };
  // Text mit heller Kontur, überall lesbar
  A.label = (g, text, x, y, size = 22, fill = C.ink, outline = '#fff', align = 'center') => {
    g.font = `600 ${size}px Fredoka, sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round';
    if (outline) { g.strokeStyle = outline; g.lineWidth = size * 0.28; }
    if (typeof text === 'string' && text.includes('\u0001')) { // Namen in Chatfarbe, siehe M.nm
      const teile = M.teile(text), breit = teile.map(([s]) => g.measureText(s).width), ganz = breit.reduce((a, b) => a + b, 0), ab = x - (align === 'center' ? ganz / 2 : align === 'right' ? ganz : 0);
      g.textAlign = 'left'; for (const malen of outline ? [0, 1] : [1]) { let p = ab; teile.forEach(([s, f], i) => { if (malen) { g.fillStyle = f || fill; g.fillText(s, p, y); } else g.strokeText(s, p, y); p += breit[i]; }); }
      g.textAlign = align; return;
    }
    if (outline) g.strokeText(text, x, y);
    g.fillStyle = fill; g.fillText(text, x, y);
  };
  const eye = (g, x, y, r, mood, blink) => {
    g.strokeStyle = C.ink; g.lineWidth = r * 0.55;
    if (mood === 'happy' || blink) {
      g.beginPath(); g.arc(x, y + r * 0.4, r, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
    } else if (mood === 'dizzy') {
      g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke();
    } else {
      blob(g, x, y, r, r * 1.2, C.ink); blob(g, x - r * 0.3, y - r * 0.45, r * 0.38, r * 0.38, '#fff');
    }
  };

  /* Kuh von der Seite, Füße bei (x,y). size = ungefähre Höhe.
     o: {dir:1|-1, walk:Laufphase|null, mood:'normal'|'happy'|'dizzy'|'sad', spots:Farbe, bell:Farbe, seed, t:Zeit fürs Blinzeln, costume:true} */
  A.cow = (g, x, y, size = 100, o = {}) => {
    const s = size / 100, seed = o.seed || 0, spots = o.spots || C.spot, w = o.walk;
    const hop = w == null ? 0 : Math.abs(Math.sin(w)) * 4;
    g.save(); g.translate(x, y); g.scale(s * (o.dir === -1 ? -1 : 1), s); g.translate(0, -hop);
    const L = 4.5;
    // Schwanz
    g.strokeStyle = C.ink; g.lineWidth = L; g.beginPath(); g.moveTo(-42, -52);
    g.quadraticCurveTo(-64, -58 + Math.sin((o.t || 0) * 4 + seed) * 5, -60, -30); g.stroke();
    blob(g, -60, -27, 6, 8, spots, 3);
    // Beine
    [-30, -14, 14, 28].forEach((lx, i) => {
      const k = w == null ? 0 : Math.sin(w + (i % 2 ? Math.PI : 0)) * 7;
      A.box(g, lx - 6 + k, -26, 13, 26 + hop, 5, C.milk, L);
      A.box(g, lx - 6 + k, -8 + hop, 13, 8, 3, C.ink);
    });
    blob(g, -8, -24, 12, 8, C.pink, 3);
    // Körper mit Flecken
    blob(g, 0, -48, 45, 29, C.milk);
    g.save(); g.beginPath(); g.ellipse(0, -48, 45, 29, 0, 0, TAU); g.clip();
    const r = M.seeded('kuh' + seed);
    blob(g, -28 + r() * 8, -62 + r() * 8, 15 + r() * 6, 12 + r() * 5, spots, 0, r());
    blob(g, 2 + r() * 12, -40 + r() * 10, 13 + r() * 5, 10 + r() * 5, spots, 0, -r());
    blob(g, -34 + r() * 8, -32 + r() * 6, 9, 8, spots);
    g.restore(); blob(g, 0, -48, 45, 29, null, L);
    if (o.costume) { // Reißverschluss: diese Kuh ist verkleidet
      g.strokeStyle = C.rose; g.lineWidth = 3; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(-6, -76); g.lineTo(-2, -22); g.stroke(); g.setLineDash([]);
    }
    g.translate(42, -68 + (w == null ? Math.sin((o.t || 0) * 2 + seed) * 1.5 : 0));
    if (o.bell) { blob(g, -6, 27, 8, 8, o.bell, 3); blob(g, -6, 33, 2.5, 2.5, C.ink); }
    A.cowHead(g, 0, 0, 56, { mood: o.mood, spots, aluna: o.aluna, blink: ((o.t || 0) + seed * 1.7) % 4 < 0.12 });
    g.restore();
  };

  /* Kuhkopf von vorn, Mitte (x,y), size = Höhe. o: {mood, spots, blink, tilt} */
  const kopf = new Image(); kopf.src = 'img/kopf.webp';
  A.cowHead = (g, x, y, size = 100, o = {}) => {
    if (o.aluna && M.kopf && kopf.complete && kopf.naturalWidth) { // in manchen Runden trägt Alunas Kuh ein anderes Gesicht
      const s = size / 100, l = 4.5 / Math.max(0.45, s) * 0.62 + 1.5; g.save(); g.translate(x, y); g.rotate((o.tilt || 0) + (o.mood === 'dizzy' ? 0.3 : 0)); g.scale(s, s);
      for (const d of [-1, 1]) { blob(g, d * 24, -50, 8, 15, '#ffe9b0', l, d * 0.45); blob(g, d * 52, -26, 21, 12, C.milk, l, d * 0.35); blob(g, d * 53, -25, 12, 6.5, C.pink, 0, d * 0.35); }
      g.drawImage(kopf, -55.8, -53.8, 111.6, 96.4); g.restore(); return;
    }
    const s = size / 100, L = 4.5 / Math.max(0.45, s) * 0.62 + 1.5;
    g.save(); g.translate(x, y); g.rotate(o.tilt || 0); g.scale(s, s);
    for (const d of [-1, 1]) {
      blob(g, d * 24, -46, 8, 15, '#ffe9b0', L, d * 0.45);
      blob(g, d * 48, -20, 19, 11, C.milk, L, d * 0.35); blob(g, d * 48, -19, 11, 6, C.pink, 0, d * 0.35);
    }
    g.beginPath(); g.roundRect(-36, -46, 72, 84, 34); g.fillStyle = C.milk; g.fill();
    g.save(); g.clip(); blob(g, 26, -26, 22, 27, o.spots || C.spot, 0, 0.3); g.restore(); g.beginPath(); g.roundRect(-36, -46, 72, 84, 34);
    g.strokeStyle = C.ink; g.lineWidth = L; g.stroke();
    blob(g, 18, -10, 12, 13, C.milk); // helles Feld, damit das Auge auf dem Fleck lesbar bleibt
    eye(g, -17, -10, 7, o.mood, o.blink); eye(g, 18, -10, 7, o.mood, o.blink);
    blob(g, 0, 26, 38, 22, C.pink, L);
    blob(g, -14, 20, 4, 5.5, C.ink); blob(g, 14, 20, 4, 5.5, C.ink);
    blob(g, -31, 7, 7, 4.5, 'rgba(255,107,152,.45)'); blob(g, 31, 7, 7, 4.5, 'rgba(255,107,152,.45)');
    g.lineWidth = 4; g.beginPath();
    if (o.mood === 'sad' || o.mood === 'dizzy') g.arc(0, 40, 8, Math.PI * 1.15, Math.PI * 1.85); else g.arc(0, 29, 9, 0.15 * Math.PI, 0.85 * Math.PI);
    g.stroke(); g.restore();
  };

  /* Fisch, Mitte (x,y), size = Länge. o: {dir, phase, mood, cow:true für Kuhflecken} */
  A.fish = (g, x, y, size = 60, color = C.mango, o = {}) => {
    const s = size / 60, wag = Math.sin(o.phase || 0) * 6;
    g.save(); g.translate(x, y); g.rotate(o.rot || 0); g.scale(s * (o.dir === -1 ? -1 : 1), s);
    g.fillStyle = color; g.strokeStyle = C.ink; g.lineWidth = 3;
    g.beginPath(); g.moveTo(-18, 0); g.quadraticCurveTo(-32, -18 + wag, -36, -13 + wag); g.quadraticCurveTo(-29, wag * 0.6, -36, 13 + wag); g.quadraticCurveTo(-30, 16 + wag, -18, 0); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-8, -13); g.quadraticCurveTo(2, -29, 11, -13); g.fill(); g.stroke();
    blob(g, 0, 0, 25, 16, color);
    g.save(); g.beginPath(); g.ellipse(0, 0, 25, 16, 0, 0, TAU); g.clip();
    blob(g, 2, 13, 26, 9, 'rgba(255,255,255,.45)');
    if (o.cow) { blob(g, -12, -8, 8, 6, C.spot); blob(g, -2, 7, 7, 5, C.spot); }
    g.restore(); blob(g, 0, 0, 25, 16, null, 3);
    eye(g, 13, -4, 4.4, o.mood, false); blob(g, 17, 4, 3.5, 2.2, 'rgba(255,107,152,.55)');
    g.lineWidth = 2.2; g.beginPath(); g.arc(20, 1.5, 3.5, 0.2, 2); g.stroke();
    g.restore();
  };

  /* Fruchtiger Energy-Shaker (eigener Entwurf, keine echte Marke). Boden bei (x,y), size = Höhe. */
  A.shaker = (g, x, y, size = 80, flavor = 0, tilt = 0) => {
    const [a, b] = [['#ff5f9e', '#ffb03a'], ['#8f5bff', '#ff6fc3'], ['#19c9a7', '#c8f04a'], ['#3da5ff', '#7df0e0']][flavor % 4];
    const s = size / 80;
    g.save(); g.translate(x, y); g.rotate(tilt); g.scale(s, s);
    const gr = g.createLinearGradient(0, -60, 0, 0); gr.addColorStop(0, a); gr.addColorStop(1, b);
    g.beginPath(); g.moveTo(-20, -56); g.lineTo(20, -56); g.lineTo(15, -3); g.quadraticCurveTo(0, 3, -15, -3); g.closePath();
    g.fillStyle = gr; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 4; g.stroke();
    A.box(g, -23, -68, 46, 14, 5, '#fff', 4); A.box(g, 4, -80, 13, 13, 4, a, 4);
    blob(g, -12, -34, 3, 13, 'rgba(255,255,255,.6)', 0, 0.08);
    g.beginPath(); g.moveTo(5, -46); g.lineTo(-6, -28); g.lineTo(1, -28); g.lineTo(-3, -13); g.lineTo(10, -33); g.lineTo(3, -33); g.closePath();
    g.fillStyle = '#fff'; g.fill();
    g.restore();
  };

  /* Wiese mit Himmel, Sonne, Hügeln und Zaun. horizon = Höhe des Horizonts. */
  // x0 und x1: So weit reicht die Wiese, wenn sie über das Spielbild hinausgeht
  A.meadow = (g, t = 0, horizon = 300, x0 = 0, x1 = M.W) => {
    const W = M.W, H = M.H, weit = x0 < 0; let y0 = 0; if (g.canvas && g.canvas.classList.contains('scene')) { const m = g.getTransform(); g.canvas.wiese = [t, horizon]; g.canvas.versatz = [m.e, m.f]; if ((m.e || m.f) && Math.abs(m.a * W - g.canvas.width) < 2) { x0 -= 20; x1 += 20; y0 = -20; } }
    let gr = g.createLinearGradient(0, 0, 0, horizon); gr.addColorStop(0, C.sky); gr.addColorStop(1, C.sky2);
    g.fillStyle = gr; g.fillRect(x0, y0, x1 - x0, horizon + 40 - y0);
    blob(g, 1420, 95, 62, 62, 'rgba(255,216,77,.35)'); blob(g, 1420, 95, 46, 46, C.sun);
    for (let i = 0; i < 4; i++) for (const d of weit ? [-W - 300, 0, W + 300] : [0]) A.cloud(g, ((i * 470 + t * (6 + i * 2)) % (W + 300)) - 150 + d, 60 + (i * 53) % 110, 0.7 + (i % 3) * 0.25);
    for (let i = weit ? Math.floor(x0 / 420) : 0; i < (weit ? Math.ceil(x1 / 420) + 1 : 5); i++) blob(g, i * 420 - 40, horizon + 50, 330, 95 + (i & 1) * 30, i % 2 ? '#a9e694' : '#9be086');
    gr = g.createLinearGradient(0, horizon, 0, H); gr.addColorStop(0, C.grass); gr.addColorStop(1, C.grass2);
    g.fillStyle = gr; g.fillRect(x0, horizon + 28, x1 - x0, H);
    const r = M.seeded(weit ? 'rand' : 'wiese');
    for (let i = 0; i < 70; i++) {
      const q = r(), x = weit ? (q < 0.5 ? -12 - q * 1400 : W + 12 + (q - 0.5) * 1400) : q * W, y = horizon + 50 + r() * (H - horizon - 60), k = 0.6 + (y - horizon) / (H - horizon) * 0.7;
      if (i % 4 === 0) { for (let p = 0; p < 5; p++) blob(g, x + Math.cos(p * TAU / 5) * 6 * k, y + Math.sin(p * TAU / 5) * 6 * k, 4 * k, 4 * k, ['#fff', '#ffc1d6', '#fff0a8'][i % 3]); blob(g, x, y, 3.4 * k, 3.4 * k, C.mango); }
      else { g.strokeStyle = 'rgba(63,157,87,.45)'; g.lineWidth = 3 * k; g.beginPath(); g.moveTo(x - 6 * k, y - 9 * k); g.lineTo(x, y); g.lineTo(x + 6 * k, y - 9 * k); g.stroke(); }
    }
  };
  A.cloud = (g, x, y, k = 1) => { for (const [dx, dy, r] of [[-38, 8, 24], [-10, -6, 32], [24, 0, 27], [48, 10, 18]]) blob(g, x + dx * k, y + dy * k, r * k, r * 0.8 * k, 'rgba(255,255,255,.92)'); };

  /* Funken und Konfetti: const p = MUH.particles(); p.burst(x,y,{n,colors,speed,gravity}); p.draw(g,dt) */
  M.particles = () => {
    let list = [];
    return {
      burst(x, y, o = {}) {
        const colors = o.colors || [C.rose, C.sun, C.mint, C.berry, '#fff'];
        for (let i = 0; i < (o.n || 24); i++) {
          const a = Math.random() * TAU, v = (0.3 + Math.random()) * (o.speed || 260);
          list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.speed || 260) * 0.4, life: 0.7 + Math.random() * 0.7, c: colors[i % colors.length], r: 4 + Math.random() * 6, grav: o.gravity ?? 600, spin: Math.random() * 9 });
        }
        if (list.length > 900) list = list.slice(-900);
      },
      draw(g, dt) {
        list = list.filter((p) => (p.life -= dt) > 0);
        for (const p of list) {
          p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt;
          g.save(); g.globalAlpha = Math.min(1, p.life * 2); g.translate(p.x, p.y); g.rotate(p.spin * p.life);
          g.fillStyle = p.c; g.fillRect(-p.r / 2, -p.r / 2, p.r, p.r); g.restore();
        }
      },
    };
  };
  // Knopf oben links: doofe Kuh = Aluna, coole Kuh mit Sonnenbrille = Aluner
  A.knopfkuh = (g, cool) => {
    A.cowHead(g, 0, 0, 100, { tilt: cool ? 0.06 : -0.1, blink: false });
    g.save(); g.rotate(cool ? 0.06 : -0.1);
    if (cool) {
      g.strokeStyle = C.ink; g.lineWidth = 7; g.beginPath(); g.moveTo(-38, -17); g.lineTo(38, -17); g.stroke();
      for (const d of [-1, 1]) { g.beginPath(); g.roundRect(d * 19 - 16, -20, 32, 23, [3, 3, 13, 13]); g.fillStyle = C.ink; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(d * 19 - 9, -5); g.lineTo(d * 19 - 1, -14); g.stroke(); }
    } else {
      for (const [x, r, px, py] of [[-17, 15, 6, 4], [18, 12, -5, -4]]) { blob(g, x, -11, r, r, '#fff', 4); blob(g, x + px, -11 + py, 4.5, 4.5, C.ink); }
      // Breites Grinsen statt des kleinen Lächelns, die Zunge hängt aus dem Mundwinkel heraus
      blob(g, 0, 34, 12, 7, C.pink);
      g.beginPath(); g.moveTo(0, 40); g.lineTo(0, 50); g.bezierCurveTo(0, 60, 14, 60, 14, 50); g.lineTo(14, 33.3); g.arc(0, 22, 18, 0.216 * Math.PI, 0.5 * Math.PI); g.closePath(); g.fillStyle = C.rose; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 4; g.stroke();
      g.lineWidth = 2.5; g.beginPath(); g.moveTo(7, 42); g.lineTo(7, 49); g.stroke();
      g.lineWidth = 4.5; g.beginPath(); g.arc(0, 22, 18, 0.18 * Math.PI, 0.82 * Math.PI); g.stroke();
    }
    g.restore();
  };

  // Kleine Kühe als fertige Bilder, für Spiele mit vielen Kühen. Zeichnen: drawImage(c, -s, -s * 1.35, s * 2, s * 1.5), Füße bei 0.
  const lager = new Map();
  A.sprite = (farbe, mood, schritt, s) => {
    const key = [farbe, mood, schritt, s].join(); let c = lager.get(key);
    if (!c) { if (lager.size > 1500) lager.clear(); c = document.createElement('canvas'); c.width = s * 4; c.height = s * 3; const q = c.getContext('2d'); q.lineJoin = q.lineCap = 'round'; A.cow(q, s * 2, s * 2.7, s * 2, { spots: farbe, mood, walk: schritt < 0 ? null : schritt * Math.PI / 2, t: 1, seed: 1 }); lager.set(key, c); }
    return c;
  };
})();
