/* Kuh-Rallye: Aluna fährt, der Chat baut die Strecke zu. */
(() => {
  'use strict';
  const M = window.MUH, A = M.art, C = M.C;
  const LANES = 5, ROW = 340;                 // Abstand zweier Hindernisreihen in Streckeneinheiten
  const TOP = 318, LH = 98, CARX = 520;       // Lage der Spuren auf dem Bild
  const LEAD = 14;                            // so viele Sekunden im Voraus baut der Chat
  const laneY = (l) => TOP + LH * (l + 0.5);
  const LEVEL = {
    leicht: { v0: 380, v1: 580, sec: 60, hearts: 4, caps: [2, 1, 2], base: 0.6 },
    normal: { v0: 500, v1: 920, sec: 75, hearts: 3, caps: [3, 2, 2], base: 0.8 },
    schwer: { v0: 580, v1: 1100, sec: 80, hearts: 3, caps: [3, 3, 3], base: 0.9 },
  };
  const KIND = { heu: { dmg: 1 }, matsch: { dmg: 0.5 }, huhn: { dmg: 1 } };

  /* Strecke als Raster [Reihe][Spur]. Regel für jedes Hindernis: Von jedem freien Feld führt in der
     nächsten Reihe ein freies Feld höchstens eine Spur weiter. Damit gibt es nie eine Sackgasse. */
  class Track {
    constructor(rows, caps) {
      this.caps = caps; this.last = rows - 3;
      this.rows = Array.from({ length: rows + 1 }, () => Array(LANES).fill(null));
    }
    free(r, l) { const c = this.rows[r] && this.rows[r][l]; return !c || c.kind === 'shaker'; }
    linked(r) { // jedes freie Feld in Reihe r hat einen freien Nachfolger
      if (r < 0 || r + 1 >= this.rows.length) return true;
      for (let l = 0; l < LANES; l++) if (this.free(r, l) && ![l - 1, l, l + 1].some((k) => k >= 0 && k < LANES && this.free(r + 1, k))) return false;
      return true;
    }
    put(r, l, cell) {
      if (r < 3 || r > this.last || l < 0 || l >= LANES) return false;
      const row = this.rows[r], old = row[l];
      if (old && (old.user || old.kind === 'shaker')) return false;
      if (cell.kind === 'shaker') {
        // Abstand halten. Ein Shaker aus dem Chat ersetzt vorgebaute in der Nähe, sonst gäbe es mit viel Chat viel mehr davon
        const near = [];
        for (let i = Math.max(0, r - 9); i <= Math.min(this.last, r + 9); i++) this.rows[i].forEach((c, k) => { if (c && c.kind === 'shaker' && !c.state) near.push([i, k, c]); });
        if (near.some(([, , c]) => c.user || !cell.user)) return false;
        for (const [i, k] of near) this.rows[i][k] = null;
        row[l] = cell; return true;
      }
      let drop = -1;
      if (!old && row.filter((c) => c && c.kind !== 'shaker').length >= this.caps[r % this.caps.length]) {
        drop = cell.user ? row.findIndex((c) => c && !c.user && c.kind !== 'shaker') : -1; // Chat verdrängt Vorgebautes
        if (drop < 0) return false;
      }
      const dropped = drop >= 0 ? row[drop] : null;
      if (dropped) row[drop] = null;
      row[l] = cell;
      if (this.linked(r - 1) && this.linked(r)) return true;
      row[l] = old; if (dropped) row[drop] = dropped;
      return false;
    }
    // Erste passende Reihe ab from in dieser Spur
    place(from, l, cell, reach = 12) {
      for (let r = from; r < from + reach; r++) if (this.put(r, l, cell)) return r;
      return -1;
    }
  }

  /* ---------- Bilder ---------- */
  const hay = (g, x, y, s = 1) => {
    g.save(); g.translate(x, y); g.scale(s, s);
    A.box(g, -38, -30, 76, 60, 14, '#ffd35c', 4.5);
    g.strokeStyle = '#d99a2b'; g.lineWidth = 3.5; g.beginPath();
    for (const [a, b, c, d] of [[-26, -14, -12, -18], [-4, -8, 12, -13], [16, 2, 28, -3], [-28, 8, -14, 3], [-6, 16, 10, 11]]) { g.moveTo(a, b); g.lineTo(c, d); }
    g.stroke();
    g.strokeStyle = C.rose; g.lineWidth = 6; g.beginPath(); g.moveTo(-17, -28); g.lineTo(-17, 28); g.moveTo(17, -28); g.lineTo(17, 28); g.stroke();
    g.restore();
  };
  const mud = (g, x, y, s = 1, t = 0) => {
    g.save(); g.translate(x, y); g.scale(s, s);
    for (const [line, f] of [[7, C.ink], [0, '#9a6748']]) for (const [dx, dy, rx, ry] of [[0, 4, 42, 20], [-24, -6, 20, 13], [22, -5, 22, 14]]) { if (line) A.blob(g, dx, dy, rx + 3, ry + 3, f); else A.blob(g, dx, dy, rx, ry, f); }
    A.blob(g, -12, -3, 14, 5, '#bd8a68'); A.blob(g, 17, 8, 5 + Math.sin(t * 5) * 2, 4 + Math.sin(t * 5) * 1.5, '#bd8a68');
    g.restore();
  };
  const hen = (g, x, y, s = 1, t = 0) => {
    const hop = Math.abs(Math.sin(t * 6)) * 7;
    g.save(); g.translate(x, y - hop); g.scale(s, s);
    g.strokeStyle = C.mango; g.lineWidth = 5; g.beginPath(); g.moveTo(-7, 22); g.lineTo(-7, 36); g.moveTo(8, 22); g.lineTo(8, 36); g.stroke();
    A.blob(g, 27, -10, 14, 9, '#fff', 4, -0.7);
    for (const dx of [-20, -11, -2]) A.blob(g, dx, -33, 6, 8, C.rose, 3);
    A.blob(g, 0, 0, 31, 28, '#fff', 4.5);
    A.blob(g, 11, 4, 14, 10, '#ffe3ea', 3.5, Math.sin(t * 14) * 0.4);
    A.blob(g, -13, -10, 4, 5, C.ink); A.blob(g, -14.5, -12, 1.6, 1.6, '#fff');
    g.beginPath(); g.moveTo(-26, -7); g.lineTo(-40, -1); g.lineTo(-26, 4); g.closePath(); g.fillStyle = C.mango; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 3.5; g.stroke();
    g.restore();
  };
  const heart = (g, x, y, s, fill) => { // fill 0, 0.5 oder 1
    const path = () => { g.beginPath(); g.moveTo(0, 15); g.bezierCurveTo(-30, -6, -14, -26, 0, -10); g.bezierCurveTo(14, -26, 30, -6, 0, 15); };
    g.save(); g.translate(x, y); g.scale(s, s);
    path(); g.fillStyle = '#fff'; g.fill();
    g.save(); path(); g.clip(); g.fillStyle = C.rose; g.fillRect(-30, -30, 60 * fill, 60); g.restore();
    path(); g.strokeStyle = C.ink; g.lineWidth = 4; g.stroke(); g.restore();
  };
  const cart = (g, x, y, t, o = {}) => {
    g.save(); g.translate(x, y); g.rotate(o.tilt || 0);
    A.blob(g, 0, 38, 74, 11, 'rgba(74,44,77,.22)');
    const b = o.ride ? Math.sin(t * 22) * 1.5 : 0;
    A.cowHead(g, 14, -42 + b, 78, { mood: o.mood, blink: t % 3.4 < 0.12 });
    A.box(g, -62, -8 + b, 122, 36, 14, o.turbo ? C.mint : C.rose, 4.5);
    A.box(g, -46, 0 + b, 64, 12, 6, 'rgba(255,255,255,.45)');
    A.blob(g, 58, 8 + b, 8, 8, C.sun, 3.5);
    A.shaker(g, -47, -5 + b, 40, 0, -0.12);
    for (const wx of [-36, 36]) {
      A.blob(g, wx, 30, 17, 17, C.wood, 4.5);
      g.strokeStyle = C.ink; g.lineWidth = 3;
      for (let i = 0; i < 3; i++) { const a = (o.roll || 0) + i * Math.PI / 3; g.beginPath(); g.moveTo(wx - Math.cos(a) * 13, 30 - Math.sin(a) * 13); g.lineTo(wx + Math.cos(a) * 13, 30 + Math.sin(a) * 13); g.stroke(); }
    }
    g.restore();
  };
  const road = (g, off) => {
    g.fillStyle = '#e9bd86'; g.fillRect(0, TOP - 10, M.W, LH * LANES + 20);
    for (let l = 0; l < LANES; l++) if (l % 2 === 0) { g.fillStyle = '#efc994'; g.fillRect(0, TOP + l * LH, M.W, LH); }
    g.strokeStyle = 'rgba(255,250,243,.85)'; g.lineWidth = 5; g.setLineDash([46, 44]); g.lineDashOffset = off % 90;
    for (let l = 1; l < LANES; l++) { g.beginPath(); g.moveTo(0, TOP + l * LH); g.lineTo(M.W, TOP + l * LH); g.stroke(); }
    g.setLineDash([]);
    g.fillStyle = C.ink; g.fillRect(0, TOP - 14, M.W, 5); g.fillRect(0, TOP + LH * LANES + 9, M.W, 5);
  };
  const mod = (a, n) => ((a % n) + n) % n;
  const scenery = (g, off, t) => {
    let gr = g.createLinearGradient(0, 0, 0, 300); gr.addColorStop(0, C.sky); gr.addColorStop(1, C.sky2);
    g.fillStyle = gr; g.fillRect(0, 0, M.W, 320);
    for (let i = 0; i < 4; i++) A.cloud(g, mod(i * 480 - off * 0.04, 1900) - 150, 165 + (i * 37) % 50, 0.6 + (i % 3) * 0.2);
    for (let i = 0; i < 6; i++) A.blob(g, mod(i * 400 - off * 0.15, 2400) - 400, 300, 290, 60 + (i % 2) * 28, i % 2 ? '#a9e694' : '#9be086');
    g.fillStyle = C.grass; g.fillRect(0, 262, M.W, 60);
    g.fillStyle = C.grass2; g.fillRect(0, TOP + LH * LANES + 14, M.W, 100);
    for (let i = 0; i < 9; i++) { // Zaun
      const x = mod(i * 200 - off, 1800) - 100;
      A.box(g, x - 100, 276, 200, 9, 4, C.wood, 3); A.box(g, x - 8, 262, 16, 44, 5, C.wood, 3);
    }
    for (let i = 0; i < 12; i++) {
      const x = mod(i * 160 - off, 1920) - 100, y = 836 + (i * 29) % 40;
      for (let p = 0; p < 5; p++) A.blob(g, x + Math.cos(p * 1.257) * 7, y + Math.sin(p * 1.257) * 7, 5, 5, ['#fff', '#ffc1d6', '#fff0a8'][i % 3]);
      A.blob(g, x, y, 4, 4, C.mango);
    }
  };
  const item = (g, c, x, y, t) => {
    if (c.kind === 'heu') hay(g, x, y, 1);
    else if (c.kind === 'matsch') mud(g, x, y + 8, 1, t);
    else if (c.kind === 'huhn') hen(g, x, y, 1, t + c.seed);
    else { A.blob(g, x, y, 46 + Math.sin(t * 6) * 3, 42, 'rgba(255,255,255,.6)'); A.shaker(g, x, y + 33, 70, c.seed | 0, Math.sin(t * 4) * 0.12); }
  };

  M.rallye = { Track, LANES, ROW, LEAD, LEVEL, run: null }; // für Tests

  M.games.push({
    id: 'rallye', cat: 'duell', order: 6, name: 'Kuh-Rallye', late: true, min: 0,
    befehle: ['!muh', '!heu 1', '!heu 3', '!matsch 2', '!matsch 5', '!huhn 4', '!shaker 1'],
    tagline: 'Aluna rast durchs Dorf, und ihr stellt ihr alles in den Weg.',
    rules: [
      'Einmal beitreten, dann mitbauen. Das geht auch, wenn das Rennen schon läuft.',
      'Aluna wechselt die Spur mit den Pfeiltasten, W und S oder der Maus.',
      'Ihr baut mit !heu 3, !matsch 2 oder !huhn 4. Die Zahl ist die Spur von 1 bis 5.',
      'Alles landet weit voraus auf der Karte. Ein Weg bleibt immer frei.',
      'Beinahe-Treffer bringen 3 Punkte, Treffer 2, Danebenfahren 1.',
      'Nette Zuschauer schicken mit !shaker 1 einen Turbo.',
    ],
    options: [{ id: 'level', label: 'Schwierigkeit', def: 'normal', choices: [['leicht', 'Leicht'], ['normal', 'Normal'], ['schwer', 'Schwer']] }],
    icon(g) {
      g.fillStyle = C.sky; g.fillRect(0, 0, 320, 208);
      A.cloud(g, 70, 34, 0.7); A.blob(g, 250, 100, 170, 50, '#a9e694'); A.blob(g, 40, 100, 150, 36, '#9be086');
      g.fillStyle = '#e9bd86'; g.fillRect(0, 92, 320, 116); g.fillStyle = '#efc994'; g.fillRect(0, 92, 320, 58);
      g.strokeStyle = '#fff'; g.lineWidth = 4; g.setLineDash([24, 20]); g.beginPath(); g.moveTo(0, 150); g.lineTo(320, 150); g.stroke(); g.setLineDash([]);
      hen(g, 268, 116, 0.75, 0.2); hay(g, 268, 178, 0.75);
      g.save(); g.translate(110, 134); g.scale(1.25, 1.25); cart(g, 0, 0, 1, { mood: 'happy', tilt: -0.05 }); g.restore();
    },

    start({ stage, players, opts, finish, keyword = 'muh', alles = false }) {
      const L = LEVEL[opts.level] || LEVEL.normal;
      const length = (L.v0 + L.v1) / 2 * L.sec, rows = Math.round(length / ROW), goal = rows * ROW;
      const track = new Track(rows, L.caps);
      const mk = (kind, user) => ({ kind, user: user || null, seed: Math.random() * 9, state: '' });
      for (let r = 4; r <= track.last; r++) {
        if (r % 18 === 9) track.put(r, M.randInt(LANES), mk('shaker'));
        else { // fast so dicht wie erlaubt: der Chat ersetzt Vorgebautes, so bleibt es bei wenig und viel Beteiligung ähnlich schwer
          let want = L.caps[r % 3] - (Math.random() < L.base ? 0 : 1);
          for (let k = 0; k < 8 && want > 0; k++) if (track.put(r, M.randInt(LANES), mk(M.pick(['heu', 'huhn', 'matsch'])))) want--;
        }
      }

      let time = -3, pos = 0, speed = L.v0, lane = 2, y = laneY(2), hearts = L.hearts, turbo = 0, safe = 0, tilt = 0;
      let shake = 0, over = 0, won = false, beat = 4, passed = 0, notice = '', noticeT = 0;
      let mouseY = null, clock = 0;
      const leftAt = Array(LANES).fill(-9), floats = [], splats = [];
      const bits = M.particles();
      const chatters = new Map(); // id -> {name, points, next}
      const horizon = () => Math.ceil((pos + speed * LEAD + CARX) / ROW) + 1;
      const float = (text, x, fy, color) => floats.push({ text, x, y: fy, color, life: 1.3 });
      const score = (cell, n) => { if (cell.user) { const c = chatters.get(cell.user.id); if (c) c.points += n; } };
      const steer = (l) => { if (!over) lane = M.clamp(l, 0, LANES - 1); };

      const key = (e) => {
        if (e.target.closest && e.target.closest('input, select, textarea') || e.ctrlKey || e.altKey || e.metaKey) return;
        const k = e.key.toLowerCase();
        if (k.startsWith('arrow')) e.preventDefault();
        if (k === 'arrowup' || k === 'w') steer(lane - 1);
        else if (k === 'arrowdown' || k === 's') steer(lane + 1);
      };
      window.addEventListener('keydown', key);

      const end = (win) => {
        won = win; over = 0.001;
        if (win) { bits.burst(CARX + 100, y - 40, { n: 90, speed: 460 }); } else { M.sfx.bad(); M.sfx.muh(); }
      };
      const report = () => {
        const top = [...chatters.values()].filter((c) => c.points > 0).sort((a, b) => b.points - a.points).slice(0, 10);
        finish({
          win: won, title: won ? 'Im Ziel!' : 'Der Karren ist hin',
          text: won ? `Mit ${String(hearts).replace('.', ',')} von ${L.hearts} Herzen angekommen.` : `Nach ${Math.floor(pos / goal * 100)} % der Strecke war Schluss.`,
          lists: [{ title: 'Fieseste Streckenbauer', names: top.map((c) => `${c.name} (${c.points})`) }],
        });
      };

      const pass = (r) => { // Reihe r liegt hinter dem Karren
        track.rows[r].forEach((c, l) => {
          if (!c || c.state || c.kind === 'shaker') return;
          c.state = 'vorbei';
          const now = Math.round((y - laneY(0)) / LH);
          if (l !== now && time - leftAt[l] < 0.75) {
            score(c, 3); float(c.user ? `Knapp! ${c.user.name} +3` : 'Knapp!', CARX + 40, laneY(l) - 34, C.sun);
          } else if (Math.abs(l - now) === 1) score(c, 1);
        });
      };
      const collide = (c, l) => {
        if (c.kind === 'shaker') {
          c.state = 'weg'; turbo = 2.6; if (hearts <= 1.5) hearts += 0.5; // hilft nur, wenn es eng wird
          score(c, 2); M.sfx.good();
          float(c.user ? `Turbo von ${c.user.name}!` : 'Turbo!', CARX + 60, laneY(l) - 50, C.mint);
          bits.burst(CARX, y, { n: 30 }); return;
        }
        if (turbo > 0) { c.state = 'weg'; bits.burst(CARX + 60, laneY(l), { n: 18, colors: ['#ffd35c', '#fff'] }); M.sfx.plop(); return; }
        if (safe > 0) return;
        c.state = 'weg'; hearts -= KIND[c.kind].dmg; safe = 1.5; shake = 0.35; score(c, 2);
        float(c.user ? `Erwischt! ${c.user.name} +2` : 'Autsch!', CARX + 60, laneY(l) - 50, '#ff9db8');
        if (c.kind === 'matsch') { M.sfx.splash(); for (let i = 0; i < 5; i++) splats.push({ x: M.rnd(500, 1450), y: M.rnd(330, 760), r: M.rnd(28, 58), life: 2.2 }); } else M.sfx.bad();
        bits.burst(CARX + 50, laneY(l), { n: 26, colors: c.kind === 'heu' ? ['#ffd35c', '#d99a2b'] : c.kind === 'huhn' ? ['#fff', '#ffe3ea'] : ['#9a6748', '#bd8a68'] });
        if (hearts <= 0) { hearts = 0; end(false); }
      };

      const update = (dt) => {
        clock += dt; noticeT -= dt;
        if (over) { over += dt; speed *= Math.pow(won ? 0.5 : 0.05, dt); pos += speed * dt; if (over > 1.8 && over - dt <= 1.8) report(); return; }
        time += dt;
        if (time < 0) { if (Math.ceil(-time) < beat) { beat = Math.ceil(-time); M.sfx.tick(); } return; }
        const my = scene.mouse.y; // Maus zählt nur, wenn sie bewegt wird
        if (mouseY !== null && Math.abs(my - mouseY) > 3) { steer(Math.floor((my - TOP) / LH)); mouseY = my; } else if (mouseY === null) mouseY = my;
        turbo = Math.max(0, turbo - dt); if (turbo === 0) safe = Math.max(0, safe - dt); else safe = 0.7;
        speed = (L.v0 + (L.v1 - L.v0) * pos / goal) * (turbo > 0 ? 1.35 : 1);
        const ty = laneY(lane), step = LH / 0.12 * dt, dy = M.clamp(ty - y, -step, step);
        y += dy; tilt = M.lerp(tilt, dy === 0 ? 0 : Math.sign(dy) * 0.16, Math.min(1, dt * 14));
        for (let l = 0; l < LANES; l++) if (Math.abs(y - laneY(l)) < LH * 0.55) leftAt[l] = time;
        pos += speed * dt;
        // Reihe r steht bei r*ROW, der Karren bei pos
        const near = Math.round(pos / ROW);
        for (const r of [near, near + 1]) if (track.rows[r] && Math.abs(r * ROW - pos) < 74) {
          track.rows[r].forEach((c, l) => { if (c && !c.state && !over && Math.abs(y - laneY(l)) < LH * 0.52) collide(c, l); });
        }
        while (passed < rows && passed * ROW < pos - 78) pass(passed++);
        if (!over && pos >= goal) end(true);
      };

      const draw = (g, dt, t) => {
        g.save();
        if (shake > 0) { shake -= dt; g.translate(Math.sin(t * 70) * 9 * shake * 3, Math.cos(t * 60) * 5 * shake * 3); }
        scenery(g, pos, t); road(g, pos);
        for (let l = 0; l < LANES; l++) { A.blob(g, 448, laneY(l), 22, 22, 'rgba(255,250,243,.9)', 4); A.label(g, String(l + 1), 448, laneY(l) + 1, 27, C.ink, null); }
        const gx = goal - pos + CARX;
        if (gx < 1750 + CARX) {
          for (let i = 0; i < 20; i++) for (let k = 0; k < 2; k++) { g.fillStyle = (i + k) % 2 ? C.ink : '#fff'; g.fillRect(gx + k * 25, TOP + i * LH * LANES / 20, 25, LH * LANES / 20); }
          A.box(g, gx - 70, TOP - 78, 190, 58, 16, C.rose, 5); A.label(g, 'ZIEL', gx + 25, TOP - 48, 40, '#fff', C.ink);
        }
        const from = Math.max(0, Math.floor((pos - CARX - 120) / ROW)), to = Math.min(rows, Math.ceil((pos + M.W) / ROW));
        for (let r = from; r <= to; r++) track.rows[r].forEach((c, l) => {
          if (!c || c.state === 'weg') return;
          const x = r * ROW - pos + CARX; item(g, c, x, laneY(l), t);
          if (c.user) A.label(g, c.user.name, x, laneY(l) + 41, 20);
        });
        if (turbo > 0) for (let i = 0; i < 6; i++) { g.strokeStyle = [C.rose, C.mango, C.sun, C.mint, C.sky, C.berry][i]; g.lineWidth = 9; g.beginPath(); g.moveTo(CARX - 66, y - 24 + i * 9); g.lineTo(CARX - 230 + Math.sin(t * 20 + i) * 22, y - 24 + i * 9); g.stroke(); }
        if (!(safe > 0 && turbo === 0 && !over && Math.sin(t * 28) > 0.3)) cart(g, CARX, y, t, { tilt: over && !won ? 0.22 : tilt, turbo: turbo > 0, ride: time > 0 && !over, roll: pos / 17, mood: over ? (won ? 'happy' : 'dizzy') : turbo > 0 ? 'happy' : safe > 0.8 ? 'dizzy' : 'normal' });
        bits.draw(g, dt);
        g.restore();
        for (let i = splats.length - 1; i >= 0; i--) { const s = splats[i]; if ((s.life -= dt) <= 0) { splats.splice(i, 1); continue; } g.globalAlpha = Math.min(0.75, s.life); A.blob(g, s.x, s.y, s.r, s.r * 0.8, '#9a6748'); A.blob(g, s.x + s.r, s.y + s.r * 0.6, s.r * 0.35, s.r * 0.3, '#9a6748'); g.globalAlpha = 1; }
        for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; if ((f.life -= dt) <= 0) { floats.splice(i, 1); continue; } f.y -= 45 * dt; g.globalAlpha = Math.min(1, f.life * 2); A.label(g, f.text, f.x, f.y, 34, f.color, C.ink, 'left'); g.globalAlpha = 1; }
        hud(g, t);
      };

      const hud = (g, t) => {
        // Karte der kommenden Strecke
        const X = 322, W = 936, Y = 14, H = 104, span = Math.max(horizon() - pos / ROW + 13, 30);
        A.box(g, X, Y, W, H, 20, 'rgba(255,250,243,.95)', 4);
        const mx = (r) => X + 58 + (r - pos / ROW) / span * (W - 80), my = (l) => Y + 14 + l * 19;
        const hx = mx(horizon());
        A.box(g, hx, Y + 5, X + W - hx - 6, H - 10, 14, 'rgba(47,214,181,.28)');
        g.strokeStyle = 'rgba(74,44,77,.15)'; g.lineWidth = 2; g.beginPath();
        for (let l = 0; l < LANES; l++) { g.moveTo(X + 50, my(l)); g.lineTo(X + W - 14, my(l)); } g.stroke();
        for (let r = Math.max(0, Math.ceil(pos / ROW)); r <= Math.min(rows, pos / ROW + span); r++) {
          track.rows[r].forEach((c, l) => {
            if (!c || c.state === 'weg') return;
            if (c.kind === 'shaker') A.shaker(g, mx(r), my(l) + 10, 23, c.seed | 0);
            else A.blob(g, mx(r), my(l), 7.5, 7.5, { heu: '#ffc93c', matsch: '#9a6748', huhn: '#fff' }[c.kind], 2.5);
          });
          if (r === rows) { g.fillStyle = C.rose; g.fillRect(mx(r), Y + 6, 7, H - 12); }
        }
        A.cowHead(g, X + 32, Y + 14 + (y - laneY(0)) / LH * 19, 28, {});
        A.label(g, 'Hier baut der Chat', Math.min(hx + 12, X + W - 205), Y + H + 20, 23, '#137a66', '#fff', 'left');
        if (noticeT > 0 && !over) A.label(g, notice, X + 8, Y + H + 20, 22, C.ink, '#fff', 'left');
        // Herzen und Fortschritt
        for (let i = 0; i < L.hearts; i++) heart(g, 462 + i * 52, 192, 1.1, M.clamp(hearts - i, 0, 1));
        A.box(g, 722, 176, 240, 30, 15, '#fff', 4); A.box(g, 726, 180, Math.max(22, 232 * M.clamp(pos / goal, 0, 1)), 22, 11, C.mint);
        A.label(g, `Noch ${Math.max(0, Math.ceil((goal - pos) / 50))} m`, 842, 192, 21);
        // Befehle
        A.box(g, 430, 812, 750, 78, 20, 'rgba(255,250,243,.96)', 4);
        A.label(g, `Mitmachen: ${alles ? 'Schreib irgendwas' : '!' + keyword}`, 805, 834, 26, '#c92f66', null);
        const say = '!heu 3    !matsch 2    !huhn 4    !shaker 1    (Zahl = Spur)';
        A.label(g, say, 805, 868, 26, C.ink, null);
        if (time < 0) A.label(g, String(Math.ceil(-time)), 800, 540, 230, C.sun, C.ink);
        else if (time < 0.9) A.label(g, 'Los!', 800, 540, 170, C.sun, C.ink);
      };

      const scene = M.scene(stage, (g, dt, t) => { update(dt); draw(g, dt, t); });

      const chat = (m) => {
        const hit = /^(heu|matsch|huhn|shaker)([1-5])?$/.exec(m.cmd);
        if (!hit || over || m.user.isStreamer) return;
        const arg = hit[2] || (/^[1-5]$/.test(m.args[0] || '') ? m.args[0] : '');
        if (!arg && m.args[0]) return; // Spur 9 gibt es nicht
        const l = arg ? arg - 1 : M.randInt(LANES);
        let c = chatters.get(m.user.id);
        if (!c) chatters.set(m.user.id, c = { name: m.user.name, points: 0, next: -99 });
        if (clock < c.next) return;
        const r = track.place(horizon(), l, mk(hit[1], m.user));
        if (r < 0) return; // Platz voll: kostet keine Wartezeit
        c.next = clock + Math.max(8, chatters.size / 4); // großer Chat: jeder kommt mal dran
        notice = hit[1] === 'shaker' ? `${m.user.name} schickt einen Shaker auf Spur ${l + 1}` : `${m.user.name} baut auf Spur ${l + 1}`; noticeT = 1.6;
      };

      /* Testmodus: lenkt mit steer() wie die Pfeiltasten. Sieht die Karte, je nach Stufe 2, 3 oder 5 Reihen voraus. */
      const bot = { row: -1, wait: 0, to: 2 };
      const autopilot = (dt, lv) => {
        if (lv < 0 || over || time < 0) return;
        const next = Math.max(0, Math.ceil((pos - 78) / ROW));
        if (next !== bot.row) {
          bot.row = next; bot.wait = [0.2, 0.12, 0.06][lv];
          const price = (r, l) => { const c = track.rows[r] && track.rows[r][l]; return !c || c.state ? 0 : c.kind === 'shaker' ? (lv ? -0.6 : 0) : KIND[c.kind].dmg; };
          let cost = Array(LANES).fill(0);
          for (let r = next + [2, 3, 5][lv] - 1; r >= next; r--) {
            const after = cost;
            cost = after.map((_, l) => price(r, l) + Math.min(...after.map((v, k) => v + Math.abs(k - l) * 0.12 + (Math.abs(k - l) > 1 ? 0.3 : 0))));
          }
          const real = cost.map((v, l) => v + Math.abs(l - lane) * 0.05);
          bot.to = real.indexOf(Math.min(...real));
          if (Math.random() < [0.1, 0.06, 0.035][lv]) bot.to = M.clamp(lane + (Math.random() < 0.5 ? -1 : 1), 0, LANES - 1); // Fahrfehler
        }
        if ((bot.wait -= dt) <= 0 && lane !== bot.to) steer(bot.to);
      };

      M.rallye.run = { track, steer, state: () => ({ pos, lane, y, hearts, speed, time, over, won, horizon: horizon(), rows, chatters }) };
      return {
        autopilot,
        join(user) { if (noticeT <= 0) { notice = `${user.name} ist dabei`; noticeT = 1.6; } },
        chat,
        demo: () => (Math.random() < 0.12 ? '!shaker ' : '!' + M.pick(['heu', 'matsch', 'huhn']) + ' ') + (1 + M.randInt(LANES)),
        stop() { scene.stop(); window.removeEventListener('keydown', key); M.rallye.run = null; },
      };
    },
  });
})();
