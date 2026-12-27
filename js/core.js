/* Gemeinsame Helfer. Alles hängt am globalen Objekt MUH (klassische Skripte, kein Build nötig). */
window.MUH = { games: [] };
(() => {
  'use strict';
  const M = window.MUH;

  /* ---------- Echter Zufall (nur hierüber werden Gewinner bestimmt) ---------- */
  // Gleichverteilte Ganzzahl 0..n-1. Verwirft Werte am Rand, damit kein Modulo-Bias entsteht.
  M.randInt = (n) => {
    if (!Number.isInteger(n) || n < 1 || n > 0x100000000) throw new RangeError('randInt: ungültiges n ' + n);
    const limit = Math.floor(0x100000000 / n) * n;
    const buf = new Uint32Array(1);
    do crypto.getRandomValues(buf); while (buf[0] >= limit);
    return buf[0] % n;
  };
  // Fisher-Yates mit kryptografischem Zufall, gibt eine neue Liste zurück.
  M.shuffle = (list) => {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = M.randInt(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  M.pick = (list) => list[M.randInt(list.length)];

  /* ---------- Zufall aus einem Text (gleicher Text = gleiche Folge, auf jedem Gerät) ---------- */
  M.hash = (str) => {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677);
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    return a >>> 0;
  };
  M.seeded = (str) => {
    let s = M.hash(str);
    return () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  /* ---------- Kleinkram ---------- */
  // Zählt, wer in den letzten Sekunden wirklich mitgespielt hat. Danach richten sich die Spiele, nicht nach der Beitrittsliste
  M.aktive = (fenster = 35) => { const m = new Map(); return { da: (id, t) => m.set(id, t), zahl: (t) => { let n = 0; for (const z of m.values()) if (t - z < fenster) n++; return Math.max(1, n); } }; };
  M.clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  M.lerp = (a, b, t) => a + (b - a) * t;
  M.rnd = (lo, hi) => lo + Math.random() * (hi - lo); // nur für Optik und Spielverhalten, nie für Verlosungen
  M.ease = (t) => 1 - Math.pow(1 - t, 3);
  M.time = (s) => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  // el('div.klasse', {onclick, title, style:{}}, kind, 'text', ...). Texte werden nie als HTML gelesen.
  M.el = (spec, attrs, ...kids) => {
    const [tag, ...cls] = spec.split('.');
    const node = document.createElement(tag || 'div');
    if (cls.length) node.className = cls.join(' ');
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else if (k === 'style') Object.assign(node.style, v);
      else if (k in node && k !== 'list') node[k] = v;
      else node.setAttribute(k, v);
    }
    node.append(...kids.flat().filter((x) => x != null && x !== false));
    return node;
  };

  M.store = {
    get(key, def) { try { const v = localStorage.getItem('muh.' + key); return v == null ? def : JSON.parse(v); } catch { return def; } },
    set(key, val) { try { localStorage.setItem('muh.' + key, JSON.stringify(val)); } catch { /* privater Modus */ } },
  };

  // Auswahl „Rundenlänge“ in der Lobby. Im Spiel: +opts.dauer
  // Für Spiele, in denen Aluna kurz wegguckt: Countdown davor und wie lange etwas zu sehen ist
  const sek = (l) => l.map((s) => [String(s), s + ' Sekunden']);
  M.vorlauf = { id: 'vorlauf', label: 'Countdown', def: '3', choices: sek([3, 5, 10]) };
  M.merken = (def, sekunden, ...mehr) => ({ id: 'merken', label: 'Augen zu', def: String(def), choices: [...mehr, ...sek(sekunden)] });
  M.dauer = (def, sekunden) => ({ id: 'dauer', label: 'Rundenlänge', def: String(def), choices: sekunden.map((s) => [String(s), s < 60 ? s + ' Sekunden' : s === 60 ? '1 Minute' : `${Math.floor(s / 60)}${s % 60 ? '½' : ''} Minuten`]) });

  /* ---------- Aluna oder Aluner ----------
     Die Spiele schreiben immer „Aluna“. Ist die coole Kuh an, wird das Wort erst beim Anzeigen getauscht: auf Zeichenflächen und in der Seite.
     Nur das ganze Wort, damit Namen wie „AlunaFan“ bleiben, wie sie sind. */
  M.cool = M.store.get('cool', false);
  const tausch = (s) => s.includes('Alun') ? (M.cool ? s.replace(/\bAluna(?=s?\b)/g, 'Aluner') : s.replace(/\bAluner(?=s?\b)/g, 'Aluna')) : s;
  for (const k of ['fillText', 'strokeText', 'measureText']) { const alt = CanvasRenderingContext2D.prototype[k]; CanvasRenderingContext2D.prototype[k] = function (s, ...a) { return alt.call(this, M.cool && typeof s === 'string' ? tausch(s) : s, ...a); }; }
  const seiteTauschen = (n) => {
    if (n.nodeType === 3) { const s = tausch(n.data); if (s !== n.data) n.data = s; return; }
    if (n.nodeType !== 1 || n.tagName === 'SCRIPT' || n.tagName === 'STYLE') return;
    for (const a of ['title', 'aria-label', 'placeholder']) { const v = n.getAttribute(a); if (v && tausch(v) !== v) n.setAttribute(a, tausch(v)); }
    n.childNodes.forEach(seiteTauschen);
  };
  M.setCool = (an) => { M.cool = an; M.store.set('cool', an); seiteTauschen(document.documentElement); };
  new MutationObserver((l) => { if (M.cool) for (const m of l) { if (m.type === 'characterData') seiteTauschen(m.target); else m.addedNodes.forEach(seiteTauschen); } }).observe(document.documentElement, { childList: true, characterData: true, subtree: true });
  if (M.cool) seiteTauschen(document.documentElement);
  addEventListener('storage', (e) => { if (e.key === 'muh.cool') { M.cool = M.store.get('cool', false); seiteTauschen(document.documentElement); } });

  /* ---------- Töne (kurz, synthetisch, abschaltbar) ---------- */
  let ac = null;
  M.muted = M.store.get('muted', false);
  M.setMuted = (m) => { M.muted = m; M.store.set('muted', m); };
  const tone = (from, to, dur, type = 'sine', vol = 0.12, delay = 0) => {
    if (M.muted) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(from, t);
      o.frequency.exponentialRampToValueAtTime(to, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(ac.destination);
      o.start(t); o.stop(t + dur + 0.05);
    } catch { /* ohne Ton weiterspielen */ }
  };
  M.sfx = {
    plop: () => tone(300, 700, 0.12),
    good: () => { tone(520, 540, 0.12, 'triangle'); tone(780, 800, 0.18, 'triangle', 0.12, 0.1); },
    bad: () => tone(240, 90, 0.35, 'sawtooth', 0.06),
    tick: () => tone(900, 850, 0.04, 'square', 0.03),
    splash: () => tone(500, 120, 0.25, 'triangle'),
    muh: () => { tone(165, 210, 0.25, 'sawtooth', 0.05); tone(210, 120, 0.7, 'sawtooth', 0.06, 0.22); },
    grollen: (u) => tone(48 + u * 40, 32, 0.9, 'sawtooth', 0.03 + u * 0.09),
    knall: () => { tone(180, 28, 2.2, 'sawtooth', 0.16); tone(90, 24, 2.6, 'square', 0.08); },
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f * 1.01, 0.28, 'triangle', 0.12, i * 0.12)),
  };

  /* ---------- Zeichenfläche: immer 1600x900 Einheiten, skaliert passend ---------- */
  M.W = 1600; M.H = 900;
  M.ruck = [0, 0]; // Wackeln in Pixeln, gilt für Spielbild und Umgebung zugleich
  // frame(g, dt, t) wird pro Bild gerufen. Gibt {canvas, mouse:{x,y,down}, stop()} zurück.
  M.scene = (stage, frame, on = {}) => {
    // rand liegt hinter dem Spielbild und führt die Landschaft bis zum Fensterrand weiter
    const canvas = M.el('canvas.scene'), rand = M.el('canvas.rand'), rg = rand.getContext('2d'); let bx = 0, by = 0, takt = 0, fein = 1, ruhig = true;
    stage.append(rand, canvas);
    const g = canvas.getContext('2d');
    const mouse = { x: 800, y: 450, down: false };
    let scale = 1, raf = 0, last = 0, t = 0, dead = false;
    const fit = () => {
      const w = stage.clientWidth || 1, h = stage.clientHeight || 1;
      const s = Math.min(w / M.W, h / M.H), dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.style.width = M.W * s + 'px'; canvas.style.height = M.H * s + 'px';
      canvas.width = Math.max(1, Math.round(M.W * s * dpr)); canvas.height = Math.max(1, Math.round(M.H * s * dpr));
      scale = canvas.width / M.W; takt = 0; fein = dpr;
      rand.width = Math.round(w * dpr); rand.height = Math.round(h * dpr); bx = (rand.width - canvas.width) / 2; by = (rand.height - canvas.height) / 2;
    };
    const maler = () => on.rand || (canvas.wiese && on.rand !== false && ((q, x0, x1) => M.art.meadow(q, ...canvas.wiese, x0, x1)));
    const umgebung = (t, rx, ry) => {
      // Wackelt das Spiel seine Wiese selbst, wackelt die Umgebung genauso mit
      const v = on.rand ? canvas.wackeln : canvas.versatz; if (v) [rx, ry] = v;
      const still = !rx && !ry, vorher = ruhig; ruhig = still;
      if ((bx < 1.5 && by < 1.5) || (takt++ % 2 && still && vorher)) return;
      const W = canvas.width, H = canvas.height, w = rand.width, h = rand.height, malen = maler();
      rg.setTransform(1, 0, 0, 1, 0, 0);
      if (by > 1.5) { const z = still ? 3 : Math.ceil(8 + Math.abs(ry)); rg.drawImage(canvas, 0, z, W, 1, 0, 0, w, by + 2); rg.drawImage(canvas, 0, H - z - 1, W, 1, 0, h - by - 2, w, by + 2); }
      else if (malen) { rg.setTransform(scale, 0, 0, scale, bx + rx, by + ry); rg.lineJoin = rg.lineCap = 'round'; malen(rg, -bx / scale - 2, M.W + bx / scale + 2, t); }
      else { const x = Math.round(12 * scale); rg.drawImage(canvas, x, 0, 1, H, 0, by, bx + 2, H); rg.drawImage(canvas, W - x, 0, 1, H, w - bx - 2, by, bx + 2, H); }
    };
    const ro = new ResizeObserver(fit); ro.observe(stage); fit();
    const move = (e) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) / r.width * M.W; mouse.y = (e.clientY - r.top) / r.height * M.H;
    };
    const down = (e) => { if (e.button) return; move(e); mouse.down = true; on.down && on.down(mouse.x, mouse.y); };
    const up = (e) => { if (!mouse.down) return; move(e); mouse.down = false; on.up && on.up(mouse.x, mouse.y); };
    canvas.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    const loop = (now) => {
      if (dead) return;
      raf = requestAnimationFrame(loop);
      const dt = M.paused ? 0 : Math.min(0.05, last ? Math.min(0.05, (now - last) / 1000) * (M.tempo || 1) : 0); last = now; t += dt; // M.paused: Hilfe ist offen
      const rx = M.ruck[0] * fein, ry = M.ruck[1] * fein;
      // Beim Wackeln wird am Bildrand ein Streifen frei: Dort zeigt sich die Umgebung oder, ohne Umgebung, das vorige Bild
      g.setTransform(1, 0, 0, 1, 0, 0); if (ruhig || (bx > 1.5 && maler())) g.clearRect(0, 0, canvas.width, canvas.height);
      g.setTransform(scale, 0, 0, scale, rx, ry); canvas.versatz = null;
      g.lineJoin = g.lineCap = 'round';
      frame(g, dt, t);
      if (M.nachBild) { g.setTransform(scale, 0, 0, scale, rx, ry); M.nachBild(g); }
      umgebung(t, rx, ry);
    };
    raf = requestAnimationFrame(loop);
    return {
      canvas, mouse,
      stop() {
        dead = true; cancelAnimationFrame(raf); ro.disconnect();
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
        canvas.remove(); rand.remove();
      },
    };
  };
})();
