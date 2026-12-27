/* Kuh-Katapult: Alle fliegen gleichzeitig los. Die Reihenfolge steht vorher fest (order), daraus werden die Weiten gemacht: order[0] kommt am weitesten. */
(() => {
  'use strict';
  const M = window.MUH, { art: A, C } = M;
  const BODEN = 735, METER = 36, START = 3.4, S = 40;
  const katapult = (g, x, y, k, t) => { // k: 0 gespannt, 1 abgeschossen
    for (const d of [-70, 62]) A.blob(g, x + d, y - 24, 26, 26, C.wood, 5), A.blob(g, x + d, y - 24, 8, 8, C.ink); A.box(g, x - 100, y - 62, 196, 26, 8, C.wood, 5);
    for (const [w, c] of [[20, C.ink], [11, '#e9b27c']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x - 6, y - 50); g.lineTo(x + 40, y - 132); g.lineTo(x + 72, y - 50); g.stroke(); }
    const a = M.lerp(2.95, 1.15, k) + (k ? Math.sin(t * 30) * 0.02 : 0); g.save(); g.translate(x + 40, y - 78); g.rotate(-a + Math.PI); for (const [w, c] of [[20, C.ink], [11, C.wood]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(34, 0); g.lineTo(-150, 0); g.stroke(); } g.beginPath(); g.arc(-168, -6, 38, 0, Math.PI, k < 0.5); g.closePath(); g.fillStyle = C.rose; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 5; g.stroke(); g.restore();
  };

  M.games.push({
    id: 'katapult', cat: 'los', order: 6, name: 'Kuh-Katapult',
    tagline: 'Alle Kühe fliegen auf einmal. Welche kommt am weitesten?',
    rules: ['Jeder Name sitzt als Kuh im Katapult.', 'Alle fliegen gleichzeitig los, hüpfen und kullern über die Wiese.', 'Wer am weitesten kommt, gewinnt. Freut euch nicht zu früh: Manche kullern noch lange weiter.'],
    icon(g) { A.meadow(g, 3, 130); g.save(); g.translate(82, 200); g.scale(0.72, 0.72); katapult(g, 0, 0, 1, 0); g.restore(); g.setLineDash([3, 11]); g.strokeStyle = '#fff'; g.lineWidth = 5; for (const [x, y] of [[250, 60], [196, 34], [284, 128]]) { g.beginPath(); g.moveTo(130, 110); g.quadraticCurveTo((130 + x) / 2, y - 34, x - 22, y); g.stroke(); } g.setLineDash([]); for (const [x, y, r, s, c, m] of [[262, 82, 0.4, 72, '#e0457b', 'happy'], [198, 58, -0.5, 56, '#3d9df2', 'dizzy'], [290, 158, 0.9, 56, '#f29a2e', 'normal']]) { g.save(); g.translate(x, y); g.rotate(r); A.cow(g, 0, s * 0.4, s, { spots: c, mood: m, seed: x }); g.restore(); } },
    start({ stage, order, finish }) {
      const abflug = M.ei(3) && M.extra.abflug;
      const n = order.length, fx = M.particles();
      // Weiten: vorne ganz knapp, dahinter bunt verteilt, aber immer in der Reihenfolge der Ziehung
      const vorn = [1]; for (let i = 1; i < Math.min(n, 6); i++) vorn.push(vorn[i - 1] - M.rnd(0.012, 0.022));
      const hinten = Array.from({ length: Math.max(0, n - 6) }, () => M.rnd(0.3, vorn.at(-1) - 0.01)).sort((a, b) => b - a), WEIT = M.rnd(7400, 9200);
      const kuehe = order.map((p, i) => {
        const roll = i < 3 ? M.rnd(0.13, 0.19) - i * 0.025 : M.rnd(0.03, 0.09), teile = [0.52, 0.22, 0.11, 0.06].map((v) => v * M.rnd(0.9, 1.1)), sum = teile.reduce((a, b) => a + b), k = (1 - roll) / sum, tempo = M.rnd(0.94, 1.06);
        const d = (i < 6 ? vorn[i] : hinten[i - 6]) * WEIT; let x = 0, z = 0; const boegen = teile.map((v, j) => { const w = v * k * d, dauer = [4.6, 2.5, 1.5, 1][j] * tempo, b = { x, w, z, dauer, h: [430, 190, 90, 40][j] * M.rnd(0.8, 1.12) }; x += w; z += dauer; return b; });
        return { p, d, boegen, rx: x, rz: z, rd: i < 3 ? 4.2 - i * 0.5 + Math.random() * 0.4 : M.rnd(1.2, 2.3), rot: M.rnd(-1, 1) * 5, spur: M.rnd(-1, 1), x: 0, y: 0, steht: false, huepf: 0, dreh: 0 };
      });
      const lage = (k, z) => {
        if (z <= 0) return [0, 150]; const b = k.boegen.find((q) => z < q.z + q.dauer); if (b) { const u = (z - b.z) / b.dauer, h0 = b.z === 0 ? 150 * (1 - u) : 0; return [b.x + b.w * u, 4 * b.h * u * (1 - u) + h0]; }
        const u = Math.min(1, (z - k.rz) / k.rd); k.steht = u >= 1; return [k.rx + (k.d - k.rx) * (1 - (1 - u) ** 2.4), 0];
      };
      const ENDE = START + Math.max(...kuehe.map((k) => k.rz + k.rd)); let cam = 0, zoom = 1, fertig = false, los = false, jubel = false, reihe = kuehe.slice(), tick = 0;
      const kurz = (s, l) => (s.length > l ? s.slice(0, l - 1) + '…' : s), meter = (x) => (x / METER).toFixed(2).replace('.', ',') + ' m';
      const scene = M.scene(stage, (g, dt, t) => {
        const z = t - START; if (z > 0 && !los) { los = true; M.sfx.splash(); M.sfx.muh(); fx.burst(700, 560, { n: 60, speed: 500 }); }
        for (const k of kuehe) { const vor = k.y; [k.x, k.y] = lage(k, z); if (z > 0 && !k.steht) k.dreh += k.rot * dt * (k.y > 0 ? 1 : 0.5); if (k.steht) k.dreh = 0; if (vor > 0 && z > 1) { const b = k.boegen.filter((q) => z >= q.z).length; if (b !== k.huepf) { if (k.huepf) k.staub = 0.5; k.huepf = b; } } k.staub = Math.max(0, (k.staub || 0) - dt); }
        reihe = kuehe.slice().sort((a, b) => b.x - a.x); if (z > 1 && (tick -= dt) < 0 && !jubel) { tick = 0.35; if (reihe[0].staub) M.sfx.plop(); }
        // Blick: folgt den Vordersten, zoomt am Ende auf das Finale
        const ziel = z <= 0 ? -60 : reihe[0].x - 130 - (reihe[Math.min(2, n - 1)].x > reihe[0].x - 500 ? 60 : 0), zz = z <= 0 ? 1 : t > ENDE - 4 ? 1.15 : 0.92; cam += (ziel - cam) * Math.min(1, dt * (z < 0.6 ? 2 : 4.5)); zoom += (zz - zoom) * Math.min(1, dt * 1.5);
        A.meadow(g, t, 560); for (let i = 0; i < 6; i++) { const x = ((i * 330 - cam * 0.12) % 1980 + 1980) % 1980 - 160; A.cloud(g, x, 215 + (i * 67) % 170, 0.8); }
        g.save(); g.translate(805, BODEN); g.scale(zoom, zoom); g.translate(-cam, 0);
        const links = cam - 860 / zoom, rechts = cam + 860 / zoom;
        g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(links, -8, rechts - links, 62);
        for (let m = Math.max(0, Math.ceil(links / METER / 10) * 10); m * METER < rechts; m += 10) { const x = m * METER, gross = m % 50 === 0; g.strokeStyle = '#fff'; g.lineWidth = gross ? 6 : 3; g.beginPath(); g.moveTo(x, -8); g.lineTo(x - 14, 54); g.stroke(); if (gross && m) { A.box(g, x - 48, -74, 96, 42, 10, C.milk, 4); A.box(g, x - 5, -34, 10, 28, 2, C.wood, 4); A.label(g, m + ' m', x, -52, 25, C.ink, null); } }
        if (links < 300) { katapult(g, -20, 30, M.clamp(z / 0.12, 0, 1), t); if (z <= 0) { const l = kuehe.slice(0, 28); l.forEach((k, i) => { const a = i * 2.4, r = Math.sqrt(i) * 11; g.drawImage(A.sprite(k.p.color, i % 3 ? 'normal' : 'happy', -1, S), -152 + Math.cos(a) * r - S, -62 - Math.abs(Math.sin(a)) * r * 1.4 - S * 1.35 + 12 + Math.sin(t * 14 + i) * 2, S * 2, S * 1.5); }); } }
        // Die weiteste Landung bisher
        const best = Math.max(0, ...kuehe.filter((k) => k.steht).map((k) => k.d)); if (best > 0 && best > links) { g.strokeStyle = C.rose; g.lineWidth = 5; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(best + 26, -92); g.lineTo(best + 26, 56); g.stroke(); g.setLineDash([]); }
        if (z > 0) for (const k of kuehe.filter((q) => q.x > links - 60 && q.x < rechts + 60).sort((a, b) => a.spur - b.spur).slice(-260)) {
          const y = 22 + k.spur * 20 - k.y; if (k.y > 30) A.blob(g, k.x, 24 + k.spur * 20, 24, 6, 'rgba(74,44,77,.18)'); if (k.staub) for (let i = 0; i < 3; i++) A.blob(g, k.x - 22 + i * 20 - (0.5 - k.staub) * 60, 24 + k.spur * 20, 12 * k.staub * 2, 8 * k.staub * 2, 'rgba(255,255,255,.8)');
          g.save(); g.translate(k.x, y - 26); g.rotate(k.dreh); g.drawImage(A.sprite(k.p.color, k.steht ? (k === kuehe[0] && t > ENDE ? 'happy' : 'normal') : 'dizzy', -1, S), -S, -S * 1.35 + 26, S * 2, S * 1.5); M.gesicht(g, k.p, S * 0.42, 26 - S * 0.68, S * 0.56); g.restore();
        }
        if (z > 0) { const na = []; for (const k of reihe) { if (na.length > 9) break; if (k.x < links + 300 || k.x > cam + 430) continue; const y = -44 - k.y + k.spur * 20, w = k.p.name.length * 6 + 8; if (y < -600 || na.some(([a, b, c]) => Math.abs(a - k.x) < w + c && Math.abs(b - y) < 24)) continue; na.push([k.x, y, w]); A.label(g, M.nm(k.p, kurz(k.p.name, 16)), k.x, y, k === reihe[0] ? 27 : 20); } }
        g.restore();
        if (t > ENDE && !jubel) { jubel = true; M.sfx.win(); fx.burst(805, 430, { n: 150, speed: 640 }); }
        // Anzeigen
        const lead = z > 0 ? reihe[0] : null, [rx, ry, rw] = M.frei.rechts;
        A.box(g, 480, 48, 640, 92, 28, jubel ? C.sun : C.milk, 5);
        if (!lead) A.label(g, z > (abflug ? -2.4 : -1.6) ? abflug || 'Festhalten!' : n === 1 ? 'Eine Kuh im Katapult' : `${n} Kühe im Katapult`, 800, 96, 38, C.ink, null); else { const nm = kurz(lead.p.name, 25); A.label(g, M.nm(lead.p, nm), 800, 82, Math.min(42, 1000 / nm.length), C.ink, jubel ? '#fff' : null); A.label(g, meter(lead.x), 800, 120, 24, C.ink, null); }
        A.box(g, rx, ry, rw, 290, 26, C.milk, 4); A.label(g, 'Am weitesten', rx + rw / 2, ry + 28, 26, C.ink, null);
        if (lead) reihe.slice(0, 6).forEach((k, i) => { const y = ry + 64 + i * 38; if (!i) A.box(g, rx + 8, y - 18, rw - 16, 36, 12, C.sun); A.label(g, String(i + 1), rx + 28, y, 21, C.ink, null); A.label(g, M.nm(k.p, kurz(k.p.name, 14)), rx + 48, y, 19, C.ink, i ? null : '#fff', 'left'); A.label(g, meter(k.x), rx + rw - 16, y, 17, C.ink, null, 'right'); });
        if (jubel && t > ENDE + 0.8) M.platz23(g, [1, 2].map((k) => (order[k] ? order[k].name : null)), 152);
        fx.draw(g, dt); if (t > ENDE + 4 && !fertig) { fertig = true; finish({ winner: order[0] }); }
      });
      M.katapult.stand = () => reihe.map((k) => k.p.id);
      return { stop() { scene.stop(); } };
    },
  });
  M.katapult = { katapult };
})();
