/* Zuschauer-Angeln: Aluna fischt den Chat aus dem See. */
(() => {
  'use strict';
  const M = window.MUH, { art: A, C, clamp, rnd } = M;
  const LI = 440, RE = 1240;                 // Schwimmbereich zwischen Alunas Einblendungen
  const TAU = Math.PI * 2, SURF = 252, FLOOR = 850, WEED = 775, TIP = 118, TOP = SURF + 26;
  // Rundenlänge nach Fischzahl, gemessen mit dem Autopiloten: [Fische, Sekunden]
  const DAUER = [[1, 18], [5, 24], [12, 27], [20, 28], [40, 28], [70, 39], [100, 43], [200, 72], [400, 99], [1000, 143]];
  const dauer = (n) => { const q = DAUER.findIndex(([k]) => k >= n), i = q < 0 ? DAUER.length - 1 : Math.max(1, q), [a, s] = DAUER[i - 1], [b, u] = DAUER[i]; return Math.round(s + (u - s) * clamp((n - a) / (b - a), 0, 1)); };
  const BLASE = 12; // so viele Sekunden schützt ein geklauter Köder
  const QUOTA = { leicht: 0.5, normal: 0.62, schwer: 0.7 };

  // Die Anglerkuh im Boot, Wasserlinie bei (x,y)
  const boat = (g, x, y, o) => {
    g.save(); g.translate(x, y); g.rotate(Math.sin(o.t * 1.6) * 0.025 + o.lean);
    // Angel (hinter der Kuh)
    g.strokeStyle = C.ink; g.lineWidth = 9; g.beginPath(); g.moveTo(26, -48); g.quadraticCurveTo(80, -130, TIP, -112 + o.pull * 14); g.stroke();
    g.strokeStyle = C.wood; g.lineWidth = 4; g.stroke();
    // Körper im Ringelshirt
    A.box(g, -34, -74, 68, 76, 26, C.rose, 5);
    g.save(); g.beginPath(); g.roundRect(-32, -72, 64, 72, 24); g.clip(); g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) g.fillRect(-40, -56 + i * 18, 80, 7); g.restore();
    A.blob(g, 27, -48, 12, 10, C.milk, 4);
    A.cowHead(g, 0, -112, 88, { mood: o.mood, aluna: true, blink: o.t % 3.7 < 0.12, tilt: Math.sin(o.t * 1.6) * 0.05 });
    // Strohhut
    A.blob(g, 0, -150, 48, 11, C.sun, 4); g.beginPath(); g.ellipse(0, -153, 27, 24, 0, Math.PI, TAU); g.closePath(); g.fillStyle = C.sun; g.fill(); g.stroke();
    g.strokeStyle = C.rose; g.lineWidth = 6; g.beginPath(); g.moveTo(-25, -157); g.quadraticCurveTo(0, -151, 25, -157); g.stroke();
    // Rumpf
    const hull = new Path2D('M-112-28Q0-8 112-28Q96 34 52 36L-52 36Q-96 34-112-28Z');
    g.fillStyle = C.milk; g.fill(hull); g.save(); g.clip(hull); A.blob(g, -58, 4, 25, 17, C.spot, 0, 0.3); A.blob(g, 34, 22, 21, 14, C.spot); A.blob(g, 88, -10, 14, 16, C.spot); g.restore();
    g.strokeStyle = C.ink; g.lineWidth = 6; g.stroke(hull);
    g.restore();
  };

  const weed = (g, x, y, h, t, c) => {
    const s = Math.sin(t * 1.3 + x) * 12;
    g.lineWidth = 15; g.strokeStyle = C.ink; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - 20, y - h * 0.35, x + 20 + s, y - h * 0.65, x + s, y - h); g.stroke();
    g.lineWidth = 9; g.strokeStyle = c; g.stroke();
  };

  const WEIT = 700; // so weit reicht der See links und rechts über das Spielbild hinaus
  const backdrop = () => {
    const c = M.el('canvas', { width: M.W + 2 * WEIT, height: M.H }), g = c.getContext('2d'); g.translate(WEIT, 0);
    A.meadow(g, 12, 120, -WEIT, M.W + WEIT); g.save(); g.beginPath(); g.rect(0, 0, M.W, M.H); g.clip(); A.meadow(g, 12, 120); g.restore();
    const gr = g.createLinearGradient(0, SURF, 0, M.H);
    gr.addColorStop(0, '#6fd9f2'); gr.addColorStop(0.55, '#3fb0e0'); gr.addColorStop(1, '#3a7fc4');
    g.fillStyle = gr; g.fillRect(-WEIT, SURF, M.W + 2 * WEIT, M.H);
    g.fillStyle = 'rgba(255,255,255,.1)';
    for (let i = -3; i < 9; i++) { const x = 60 + i * 290; g.beginPath(); g.moveTo(x, SURF); g.lineTo(x + 80, SURF); g.lineTo(x - 60, M.H); g.lineTo(x - 210, M.H); g.fill(); }
    g.beginPath(); g.moveTo(-WEIT - 100, FLOOR); for (let x = -WEIT - 100; x <= M.W + WEIT; x += 100) g.quadraticCurveTo(x + 50, FLOOR - 22 + ((x + 900) % 300) / 12, x + 100, FLOOR); g.lineTo(M.W + WEIT + 100, M.H + 20); g.lineTo(-WEIT - 100, M.H + 20); g.closePath();
    g.fillStyle = '#ffe3a3'; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 5; g.stroke();
    return c;
  };

  M.games.push({
    id: 'angeln', cat: 'duell', order: 1, name: 'Zuschauer-Angeln',
    tagline: 'Der Chat schwimmt im See. Aluna wirft die Angel aus.',
    min: 1,
    befehle: ['!links', '!rechts', '!hoch', '!tief', '!versteck', '!klau'],
    rules: [
      'Aluna steuert das Boot mit der Maus: gedrückt halten senkt den Haken, loslassen holt ihn ein.',
      'Nur beim Einholen beißen Fische an.',
      'Der Chat weicht aus mit !links, !rechts, !hoch und !tief.',
      '!versteck taucht kurz ins Seegras ab.',
      '!klau stibitzt den Köder. Wer es schafft, ist 12 Sekunden lang in einer Schutzblase sicher.',
      'Aluna gewinnt, wenn sie rechtzeitig genug Fische fängt.',
    ],
    options: [{ id: 'level', label: 'Schwierigkeit für Aluna', def: 'normal', choices: [['leicht', 'Leicht: die Hälfte fangen'], ['normal', 'Normal: 62 % fangen'], ['schwer', 'Schwer: 70 % fangen']] }],

    icon(g) {
      const gr = g.createLinearGradient(0, 80, 0, 208); gr.addColorStop(0, '#6fd9f2'); gr.addColorStop(1, '#3a8fd0');
      g.fillStyle = C.sky2; g.fillRect(0, 0, 320, 208); A.blob(g, 285, 28, 17, 17, C.sun); A.cloud(g, 235, 38, 0.5);
      g.fillStyle = gr; g.fillRect(0, 100, 320, 108);
      g.save(); g.translate(105, 106); g.scale(0.56, 0.56); boat(g, 0, 0, { t: 1, lean: 0, pull: 0.4, mood: 'happy' }); g.restore();
      g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(171, 44); g.lineTo(171, 152); g.stroke();
      A.fish(g, 192, 164, 54, C.mango, { dir: -1, mood: 'dizzy', rot: 0.5 });
      A.fish(g, 270, 135, 54, '#7a6cf0', { dir: 1, mood: 'happy', cow: true }); A.fish(g, 62, 172, 46, C.rose, { dir: -1 });
    },

    start({ stage, players, opts, finish }) {
      const n = players.length, size = n <= 12 ? 80 : n <= 40 ? 60 : n <= 120 ? 44 : n <= 220 ? 34 : 28;
      const quota = Math.max(1, Math.ceil(n * (QUOTA[opts.level] || 0.62)));
      const cap = Math.max(1, Math.round(n / (14 + n / 25))), active = new Map();
      // Der Köder hält umso mehr aus, je mehr Zuschauer zuletzt wirklich mitgespielt haben
      let clock = 0, bites = 3;
      const freshBait = () => { let k = 0; for (const t of active.values()) if (clock - t < 25) k++; return bites = Math.max(2, Math.ceil(k / 11)); };
      const wild = n < 12 ? 2 : 1, reach = (12 + size * 0.28) / (n < 12 ? 1.4 : 1), showAll = n <= 60; // wenige Fische sind flinker
      const bg = backdrop(), fx = M.particles();
      const fish = players.map((p, i) => ({
        p, x: rnd(LI + 20, RE - 20), y: rnd(SURF + 90, WEED), vx: rnd(35, 85) * wild * (i % 2 ? 1 : -1), vy: 0, dir: i % 2 ? 1 : -1, ph: rnd(0, 9), turn: rnd(2, 7), ty: rnd(SURF + 90, WEED),
        state: 'frei', dash: 0, dx: 0, dy: 0, hide: 0, hideCd: 0, bite: 0, biteCd: 0, dizzy: 0, flash: 3, loot: 0, blase: 0,
      }));
      const byId = new Map(fish.map((f) => [f.p.id, f]));
      const hook = { x: 800, y: TOP, state: 'oben', bait: bites, load: [] };
      const flying = [], feed = [], pops = [];
      let bx = 800, lean = 0, caught = 0, left = dauer(n), count = 3.99, mood = 'normal', moodT = 0, turbo = 0, shake = null, nextShake = 14, end = 0, done = false, tickAt = 11, warned = false, mini = 0;

      const say = (text, color) => { feed.unshift({ text, color, life: 5 }); feed.length = Math.min(feed.length, 5); };
      const pop = (text, x, y, color = C.rose, s = 34) => { if (s < 40 && pops.some((p) => p.life > 0.7 && Math.hypot(p.x - x, p.y - y) < 110)) return; pops.push({ text, x, y, color, s, life: 1.3 }); if (pops.length > 14) pops.shift(); };
      const feel = (m, s) => { mood = m; moodT = s; };
      const inWater = () => hook.state !== 'oben';

      const swim = (f, dt, t) => {
        for (const k of ['dash', 'hide', 'hideCd', 'bite', 'biteCd', 'dizzy', 'flash', 'blase']) f[k] = Math.max(0, f[k] - dt);
        let vx = f.vx, vy = clamp((f.ty - f.y) * 0.4, -35, 35);
        if ((f.turn -= dt) < 0) { f.turn = rnd(3, 8); f.ty = rnd(SURF + 80, WEED); if (Math.random() < 0.4) f.vx *= -1; }
        if (f.dizzy) { vx = Math.sin(t * 9) * 20; vy = 0; }
        else if (f.dash) { vx = f.dx * 330; vy = f.dy * 300; }
        else if (f.hide) { vx *= 0.25; vy = clamp((WEED + 35 - f.y) * 4, -420, 420); }
        else if (f.bite && inWater() && hook.bait) {
          const dx = hook.x - f.x, dy = hook.y - f.y, d = Math.hypot(dx, dy) || 1;
          vx = dx / d * 340; vy = dy / d * 340;
          if (d < 24) {
            hook.bait--; f.loot++; f.bite = 0; f.dizzy = 0.5; f.blase = BLASE; f.flash = 6;
            pop('Schmatz! Schutzblase!', f.x, f.y - 30, C.mango); fx.burst(f.x, f.y, { n: 8, colors: [C.rose, '#fff'], speed: 130, gravity: 0 }); M.sfx.plop();
            say(`${M.nm(f.p, f.p.name.slice(0, 13))} klaut: ${BLASE} s sicher`, '#c96a00');
            if (!hook.bait) { pop('Köder weg!', hook.x, hook.y - 60, C.rose, 46); feel('sad', 1.6); M.sfx.bad(); }
          }
        }
        f.x += vx * dt; f.y += vy * dt;
        if (Math.abs(vx) > 6 && !f.dizzy) f.dir = vx > 0 ? 1 : -1;
        if (f.x < LI) { f.x = LI; f.vx = Math.abs(f.vx); } if (f.x > RE) { f.x = RE; f.vx = -Math.abs(f.vx); }
        f.y = clamp(f.y, SURF + 45, FLOOR - 18);
        f.ph += dt * (f.dash || f.bite ? 20 : 7);
      };

      const land = () => {
        const k = hook.load.length;
        hook.load.forEach((f, i) => { f.state = 'weg'; flying.push({ f, x: hook.x, y: hook.y, life: -i * Math.min(0.09, 0.8 / k) }); });
        if (k) {
          caught += k; feel('happy', 1.8); M.sfx.good(); M.sfx.splash();
          fx.burst(hook.x, SURF, { n: 26, colors: ['#fff', C.sky, '#6fd9f2'], speed: 300 });
          pop(k > 1 ? `${k} auf einen Streich!` : 'Gefischt!', hook.x, SURF + 90, C.rose, 44);
          say(k > 3 ? `${k} Fische gefangen` : hook.load.map((f) => M.nm(f.p)).join(', ') + ' gefangen', '#c92f66');
        }
        Object.assign(hook, { state: 'oben', y: TOP, load: [], bait: freshBait() });
      };

      const conclude = () => {
        if (done) return; done = true;
        const names = (l) => l.map((f) => f.p.name), win = caught >= quota;
        const got = fish.filter((f) => f.state === 'weg'), free = fish.filter((f) => f.state !== 'weg'), thieves = fish.filter((f) => f.loot).sort((a, b) => b.loot - a.loot);
        finish({
          win, title: win ? 'Volles Boot!' : 'Entwischt!', text: `${caught} von ${n} gefangen, nötig waren ${quota}.`,
          lists: [{ title: 'Gefangen', names: names(got) }, { title: 'Entkommen', names: names(free) }, { title: 'Köderdiebe', names: thieves.slice(0, 10).map((f) => `${f.p.name} (${f.loot}×)`) }],
        });
      };

      const update = (dt, t, mouse) => {
        clock += dt; mini = Math.max(0, mini - dt);
        for (const f of fish) if (f.state === 'frei') swim(f, dt, t);
        moodT -= dt; if (moodT < 0) mood = 'normal';
        turbo = Math.max(0, turbo - dt);
        if (count > 0) { const b = Math.floor(count); count -= dt; if (Math.floor(count) < b && b) M.sfx.tick(); }
        else if (!end) left = Math.max(0, left - dt);
        if (left < tickAt - 1 && left > 0) { tickAt = Math.ceil(left); M.sfx.tick(); }

        // Boot
        const want = clamp(mouse.x - TIP, LI - TIP, RE - TIP), max = inWater() ? 300 : 950;
        const v = clamp((want - bx) * 7, -max, max); bx += v * dt; lean = M.lerp(lean, v / 9000, 0.15);
        hook.x = bx + TIP;

        // Haken
        const over = left <= 0 || end;
        if (hook.state === 'oben' && mouse.down && count <= 0 && !over) { hook.state = 'ab'; M.sfx.splash(); fx.burst(hook.x, SURF, { n: 10, colors: ['#fff', C.sky], speed: 160 }); }
        if (hook.state === 'ab') { hook.y += 470 * dt; if (!mouse.down || over || hook.y >= FLOOR - 40) { hook.y = Math.min(hook.y, FLOOR - 40); hook.state = 'auf'; } }
        if (hook.state === 'auf') {
          hook.y -= (turbo ? 640 : 430) * (1 - 0.3 * hook.load.length / cap) * dt;
          const limit = turbo ? cap * 2 : cap, r = reach * (turbo ? 1.4 : 1) * (mini ? 0.55 : 1);
          if (hook.bait) for (const f of fish) {
            if (hook.load.length >= limit) break;
            if (f.state !== 'frei' || f.blase || (f.hide && f.y > WEED - 10) || Math.hypot(f.x - hook.x, f.y - hook.y) > r) continue;
            f.state = 'haken'; f.flash = 9; hook.load.push(f); M.sfx.plop();
            fx.burst(f.x, f.y, { n: 8, speed: 170, gravity: 0 }); if (f.bite && M.ei(10)) pop(M.extra.ragebait, f.x, f.y - 30, C.berry); else if (n <= 60 || hook.load.length === 1) pop('Haps!', f.x, f.y - 30);
          }
          if (hook.y <= TOP) land();
        }
        hook.load.forEach((f, i) => {
          const a = i * 2.4, d = 14 + Math.sqrt(i) * size * 0.42;
          f.x = M.lerp(f.x, hook.x + Math.cos(a) * d, 0.35); f.y = M.lerp(f.y, hook.y + 18 + Math.abs(Math.sin(a)) * d, 0.35); f.ph += dt * 26;
        });

        // Shaker
        if (count <= 0 && !shake && (nextShake -= dt) < 0) shake = { x: rnd(LI + 60, RE - 60), y: rnd(420, 700), fl: Math.floor(Math.random() * 4), life: 13 };
        if (shake) {
          shake.life -= dt;
          if (inWater() && Math.hypot(shake.x - hook.x, shake.y - 25 - hook.y) < 62) {
            turbo = 9; hook.bait = bites; pop('Turbo-Shake!', shake.x, shake.y - 80, C.berry, 52); say('Turbo: schneller, mehr Platz am Haken', '#7a2fd0');
            fx.burst(shake.x, shake.y, { n: 50, speed: 340 }); M.sfx.win(); feel('happy', 2); shake = null; nextShake = 20;
          } else if (shake.life <= 0) { shake = null; nextShake = 12; }
        }

        if (left <= 0 && !warned) { warned = true; pop(caught >= quota ? 'Geschafft!' : 'Zeit um!', 800, 420, C.rose, 90); }
        if (!end && (caught >= quota || (left <= 0 && hook.state === 'oben'))) {
          end = 1.8; const w = caught >= quota; feel(w ? 'happy' : 'sad', 9);
          if (w) { pop('Quote geschafft!', 800, 420, C.rose, 90); for (let i = 0; i < 5; i++) fx.burst(480 + i * 170, 320, { n: 40, speed: 420 }); }
        }
        if (end && !done && (end -= dt) <= 0) conclude();
      };

      // Viele Fische: vorgezeichnete Bilder statt jedes Mal neu malen
      const sprites = new Map(), SW = size * 3;
      const sprite = (color, mood, cow, phase) => {
        const k = Math.floor(((phase % TAU) / TAU) * 5), key = color + mood + cow + k;
        let c = sprites.get(key);
        if (!c) {
          if (sprites.size > 3000) sprites.clear();
          c = M.el('canvas', { width: SW, height: SW }); const q = c.getContext('2d'); q.lineJoin = q.lineCap = 'round';
          A.fish(q, SW / 2, SW / 2, size * 2, color, { phase: k / 5 * TAU, mood, cow }); sprites.set(key, c);
        }
        return c;
      };
      const paint = (g, x, y, color, o) => {
        if (n <= 60) return A.fish(g, x, y, size, color, o);
        g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); if (o.dir === -1) g.scale(-1, 1);
        g.drawImage(sprite(color, o.mood, !!o.cow, o.phase || 0), -SW / 4, -SW / 4, SW / 2, SW / 2); g.restore();
      };
      const drawFish = (g, f, t) => {
        const hooked = f.state === 'haken', hid = f.hide && f.y > WEED - 10;
        g.save(); if (mini) { g.translate(f.x, f.y); g.scale(0.5, 0.5); g.translate(-f.x, -f.y); }
        g.globalAlpha = hid ? 0.5 : 1; if (!hid && !hooked) M.gesicht(g, f.p, f.x + f.dir * size * 0.2, f.y - size * 0.04, size * 0.55);
        paint(g, f.x, f.y, f.p.color, { dir: f.dir, phase: f.ph, cow: M.hash(f.p.id) % 3 === 0, mood: hooked || f.dizzy ? 'dizzy' : hid || f.loot ? 'happy' : 'normal', rot: hooked ? -f.dir * (1.1 + Math.sin(f.ph) * 0.2) : f.dash ? f.dir * f.dy * 0.6 : 0 });
        if (f.blase && !hooked) { // Schutzblase, blinkt kurz vor dem Platzen
          const r = size * (0.62 + Math.sin(t * 4 + f.ph) * 0.02);
          if (f.blase > 2 || Math.sin(t * 16) > -0.2) { g.beginPath(); g.arc(f.x, f.y, r, 0, TAU); g.fillStyle = 'rgba(255,255,255,.28)'; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 6; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 3.5; g.stroke(); A.blob(g, f.x - r * 0.45, f.y - r * 0.5, r * 0.2, r * 0.12, '#fff', 0, -0.7); }
        }
        if (f.bite && !f.dizzy) A.label(g, '!', f.x, f.y - size * 0.55, size * 0.5, C.rose);
        g.globalAlpha = 1; g.restore();
      };
      const drawName = (g, f) => {
        A.label(g, M.nm(f.p), clamp(f.x, LI, RE), f.y + size * 0.52, n <= 12 ? 23 : n <= 40 ? 19 : 17);
      };

      const scene = M.scene(stage, (g, dt, t) => {
        update(dt, t, scene.mouse);
        g.drawImage(bg, -WEIT, 0);
        for (let i = 0; i < 14; i++) { const y = FLOOR - ((t * (35 + i * 4) + i * 97) % (FLOOR - SURF - 20)); A.blob(g, 60 + i * 113 + Math.sin(t + i) * 10, y, 4 + i % 4 * 2, 4 + i % 4 * 2, 'rgba(255,255,255,.3)'); }
        for (let i = -1; i < 21; i++) weed(g, 30 + i * 82, FLOOR + 14, 80 + ((i + 50) * 37) % 50, t, '#3f9d57');
        // Bojenleinen: So weit geht der Teich
        for (const x of [LI - 32, RE + 32]) {
          g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 4; g.setLineDash([10, 12]); g.beginPath(); g.moveTo(x, SURF + 20); g.lineTo(x, FLOOR); g.stroke(); g.setLineDash([]);
          const by = SURF + 16 + Math.sin(t * 2 + x) * 4; A.blob(g, x, by, 19, 19, '#fff', 4); g.beginPath(); g.arc(x, by, 17, 0, Math.PI); g.fillStyle = C.rose; g.fill(); A.blob(g, x, by, 19, 19, null, 4);
        }
        for (const f of fish) if (f.state === 'frei') drawFish(g, f, t);
        for (let i = -2; i < 20; i++) weed(g, 70 + i * 82, FLOOR + 24, 55 + ((i + 50) * 53) % 50, t + 2, '#5fc56e');
        if (shake) { g.globalAlpha = Math.min(1, shake.life); A.blob(g, shake.x, shake.y - 32, 58 + Math.sin(t * 5) * 5, 58 + Math.sin(t * 5) * 5, 'rgba(255,255,255,.35)'); A.shaker(g, shake.x, shake.y + Math.sin(t * 3) * 7, 84, shake.fl, Math.sin(t * 2) * 0.2); g.globalAlpha = 1; }

        // Schnur und Haken
        const tipY = SURF - 112 + (hook.load.length ? 14 : 0);
        g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(hook.x, tipY); g.lineTo(hook.x, hook.y - 14); g.stroke();
        if (turbo) A.blob(g, hook.x, hook.y, reach * 1.4, reach * 1.4, 'rgba(161,75,255,.25)');
        else if (hook.state === 'auf' && hook.bait) A.blob(g, hook.x, hook.y, reach, reach, 'rgba(255,255,255,.18)');
        for (const [w, c] of [[10, C.ink], [5, '#e9eef5']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(hook.x, hook.y - 16); g.lineTo(hook.x, hook.y + 8); g.arc(hook.x - 10, hook.y + 8, 10, 0, Math.PI * 0.95); g.stroke(); }
        if (hook.bait) { const k = 0.7 + 0.3 * hook.bait / bites; A.blob(g, hook.x - 9, hook.y + 14, 13 * k, 10 * k, C.pink, 3.5); A.blob(g, hook.x - 12, hook.y + 11, 3, 2, '#fff'); }
        for (const f of hook.load) drawFish(g, f, t);
        if (showAll) { for (const f of fish) if (f.state !== 'weg') drawName(g, f); }
        else { // Gedränge: nur zuletzt aktive Fische beschriften, und nur wo Platz ist
          const near = [], cand = fish.filter((f) => f.state !== 'weg' && f.flash > 0).sort((a, b) => b.flash - a.flash);
          for (const f of cand) { if (near.length >= 22) break; if (near.some((q) => Math.abs(q.x - f.x) < 190 && Math.abs(q.y - f.y) < 34)) continue; near.push(f); drawName(g, f); }
        }

        boat(g, bx, SURF - 2, { t, lean, pull: hook.load.length ? 1 : 0, mood });
        // Wellen vor dem Boot
        for (const [o, c] of [[0, 'rgba(255,255,255,.75)'], [9, 'rgba(111,217,242,.8)']]) { g.strokeStyle = c; g.lineWidth = 7; g.beginPath(); for (let x = -20; x <= 1620; x += 20) g.lineTo(x, SURF + 20 + o + Math.sin(x / 45 + t * 2 + o) * 5); g.stroke(); }
        for (let i = flying.length - 1; i >= 0; i--) {
          const q = flying[i]; q.life += dt * 1.7; if (q.life < 0) continue; if (q.life >= 1) { flying.splice(i, 1); fx.burst(bx - 60, SURF - 40, { n: 5, speed: 120 }); continue; }
          paint(g, M.lerp(q.x, bx - 62, q.life), M.lerp(q.y, SURF - 30, q.life) - Math.sin(q.life * Math.PI) * 130, q.f.p.color, { rot: q.life * 9, mood: 'dizzy' });
        }
        fx.draw(g, dt);
        for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; if ((p.life -= dt) <= 0) { pops.splice(i, 1); continue; } g.globalAlpha = Math.min(1, p.life * 2); A.label(g, p.text, clamp(p.x, 580, 1080), Math.max(40, p.y - (1.3 - p.life) * 40), p.s * Math.min(1, (1.35 - p.life) * 8 + 0.3), p.color); g.globalAlpha = 1; }

        // Anzeige
        A.box(g, 320, 14, 330, 52, 20, C.milk, 4); A.fish(g, 354, 40, 44, C.mango, { phase: t * 5 });
        A.label(g, caught < quota ? `Noch ${quota - caught}` : "Geschafft", 386, 41, 26, C.ink, null, 'left');
        A.box(g, 516, 32, 118, 17, 8, '#fff', 3); if (caught) A.box(g, 516, 32, Math.max(17, 118 * Math.min(1, caught / quota)), 17, 8, C.rose, 3);
        const hot = left < 10 && !end; A.box(g, 1130, 14, 124, 52, 20, hot ? C.rose : C.milk, 4);
        A.label(g, M.time(left), 1192, 41, 34 + (hot ? Math.sin(t * 10) * 2 : 0), C.ink, null);
        A.box(g, 868, 14, 250, 52, 20, C.milk, 4); A.label(g, turbo ? 'Turbo' : 'Köder', 884, 41, 24, turbo ? '#7a2fd0' : C.ink, null, 'left');
        A.box(g, 962, 32, 140, 17, 8, '#fff', 3); if (!hook.bait && !turbo && hook.state !== 'oben') A.label(g, 'Köder leer: Erst hochziehen!', 800, 818, 34, C.rose); const fill = turbo ? turbo / 9 : hook.bait / bites; if (fill > 0) A.box(g, 962, 32, Math.max(17, 140 * fill), 17, 8, turbo ? C.berry : C.pink, 3);
        feed.forEach((m, i) => { m.life -= dt; if (m.life > 0) { g.globalAlpha = Math.min(1, m.life); A.label(g, M.kurz(m.text, 32), 1286, 362 + i * 34, 19, m.color, '#fff', 'left'); g.globalAlpha = 1; } });
        A.box(g, 430, 846, 750, 42, 18, C.milk, 4); A.label(g, 'Chat:  !links   !rechts   !hoch   !tief   !versteck   !klau', 805, 868, 25, C.ink, null);
        if (count > 0) {
          A.label(g, count >= 1 ? String(Math.floor(count)) : 'Los!', 800, 440, 170 + (count % 1) * 40, C.rose);
          A.label(g, 'Maus halten: Haken runter. Loslassen: einholen.', 805, 580, 32);
        }
      }, { rand(g, x0, x1, t) {
        g.drawImage(bg, -WEIT, 0);
        for (let i = -9; i < 29; i++) weed(g, 30 + i * 82, FLOOR + 14, 80 + ((i + 50) * 37) % 50, t, '#3f9d57');
        for (let i = -9; i < 29; i++) weed(g, 70 + i * 82, FLOOR + 24, 55 + ((i + 50) * 53) % 50, t + 2, '#5fc56e');
        for (const [o, c] of [[0, 'rgba(255,255,255,.75)'], [9, 'rgba(111,217,242,.8)']]) { g.strokeStyle = c; g.lineWidth = 7; g.beginPath(); for (let x = -700; x <= 2300; x += 20) g.lineTo(x, SURF + 20 + o + Math.sin(x / 45 + t * 2 + o) * 5); g.stroke(); }
      } });

      /* Testmodus: spielt über dieselbe Maus wie ein Mensch und nutzt nur, was im Wasser zu sehen ist. */
      const bot = { wait: 0, aimed: false, x: 800, y: 600 };
      const autopilot = (dt, lv) => {
        const m = scene.mouse;
        if (lv < 0 || count > 0 || left <= 0 || end) { m.down = false; return; }
        const miss = [80, 45, 28][lv], seen = fish.filter((f) => f.state === 'frei' && !f.blase && !(f.hide && f.y > WEED - 10));
        const put = (x) => { m.x = clamp(x, LI, RE); };
        if (hook.state === 'oben') {
          m.down = false;
          if (!bot.aimed) {
            bot.aimed = true; bot.wait = [0.9, 0.6, 0.45][lv];
            const ahead = (f) => { const s = Math.abs(f.x - hook.x) / 950 + bot.wait + (f.y - TOP) / 470; return f.x + f.vx * s * [0, 0.5, 0.9][lv]; };
            let best = null, bv = -9;
            if (lv && shake && shake.life > 4) best = { x: shake.x, y: shake.y };
            else if (!lv) { if (seen.length) { const f = seen[Math.floor(Math.random() * seen.length)]; best = { x: f.x, y: f.y }; } }
            else for (const f of seen) {
              const x = ahead(f), near = seen.filter((q) => Math.abs(ahead(q) - x) < reach + 15).length, v = Math.min(near, cap) - Math.abs(x - hook.x) / 900 - f.y / 2500;
              if (v > bv) { bv = v; best = { x, y: f.y }; }
            }
            if (best) { bot.x = clamp(best.x + rnd(-miss, miss), LI + 5, RE - 5); bot.y = clamp(best.y + 35 + rnd(-miss, miss) / 2, TOP + 60, FLOOR - 45); }
          }
          put(bot.x); bot.wait -= dt;
          if (bot.wait <= 0 && Math.abs(hook.x - bot.x) < 26) m.down = true;
        } else {
          bot.aimed = false;
          if (hook.state === 'ab') { if (hook.y >= bot.y || !hook.bait) m.down = false; }
          else {
            m.down = false;
            if (lv && hook.bait && hook.load.length < cap) { // beim Einholen nachsteuern
              const near = seen.filter((f) => f.y < hook.y + 10 && f.y > hook.y - [0, 170, 260][lv] && Math.abs(f.x - hook.x) < [0, 110, 200][lv]).sort((a, b) => Math.abs(a.x - hook.x) - Math.abs(b.x - hook.x))[0];
              if (near) put(near.x + rnd(-miss, miss) * 0.4);
            }
          }
        }
      };

      const DASH = { __proto__: null, links: [-1, 0], rechts: [1, 0], hoch: [0, -1], tief: [0, 1], runter: [0, 1] };
      return {
        autopilot,
        ereignisse: { bereit: () => count <= 0 && !end, dauer: left, supernova() {}, titel: { mini: 'Mini-Fische!' }, mini() { mini = 12; }, zeitlupe() {} },
        chat(m) {
          const f = byId.get(m.user.id);
          if (!f || f.state !== 'frei' || f.dizzy || count > 0) return;
          const d = DASH[m.cmd];
          if (d || m.cmd === 'versteck' || m.cmd === 'klau') active.set(m.user.id, clock);
          if (d) { f.dash = 0.75; [f.dx, f.dy] = d; f.hide = f.bite = 0; f.flash = 2.5; if (d[0]) f.vx = Math.abs(f.vx) * d[0]; f.ty = clamp(f.y + d[1] * 220, SURF + 80, WEED); }
          else if (m.cmd === 'versteck' && !f.hideCd) { f.hide = 6; f.hideCd = 20; f.bite = f.dash = 0; f.flash = 2.5; }
          // Bis zu 10 s Geduld, damit es auch mit Streamverzögerung klappt
          else if (m.cmd === 'klau' && !f.biteCd) { f.bite = 10; f.biteCd = 16; f.hide = f.dash = 0; f.flash = 4; }
        },
        demo: () => ['!links', '!rechts', '!hoch', '!tief', '!versteck', '!klau', '!klau'][Math.floor(Math.random() * 7)],
        stop() { scene.stop(); },
      };
    },
  });
})();
