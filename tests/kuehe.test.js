// node tests/kuehe.test.js [balance|leck] : Balance und "Mitlesen verrät nichts" für Falsche Kühe
const fs = require('fs'), vm = require('vm'), path = require('path');
globalThis.window = globalThis;
for (const f of ['core', 'games/kuehe']) { if (f !== 'core') { MUH.art = {}; MUH.C = {}; } vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8')); }
const L = MUH.games[0].logik;
const rand = (n) => Math.floor(Math.random() * n);
function play(n, level, smart) {
  const cfg = L.setup(n, level), cows = L.herd(cfg), clues = [];
  let alive = Array.from({ length: n }, (_, i) => i), dmg = 0, got = 0;
  for (let k = 0; k < cfg.nights; k++) {
    const votes = new Map();
    for (const id of alive) if (Math.random() < 0.85) votes.set(id, Math.random() < 0.1 ? -1 : rand(5));
    const crews = L.crews(cows, alive, votes), r = L.night(cows, crews, votes); clues.push(r.clue);
    dmg += r.count.reduce((a, b) => a + b, 0) * cfg.damage;
    if (dmg >= 99.9) return false;
    for (let s = 0; s < cfg.shots; s++) {
      const list = cows.filter((c) => !c.out && !c.cleared);
      // Mensch-Näherung: verdächtig ist, wer oft in Gruppen mit hohem Täteranteil stand und zu den Eulen-Tipps passt
      const score = (c) => c.history.reduce((a, h, i) => a + Math.log(h.bad / h.of + 0.12) + (c.traits[clues[i].trait] === clues[i].value ? 0.35 + (h.place === clues[i].place ? 0.7 : 0) : 0), 0);
      const c = smart ? list.sort((a, b) => score(b) - score(a))[0] : list[rand(list.length)];
      if (c.fake) { c.out = true; got++; alive = alive.filter((x) => !crews.find((e) => e.cow === c).crew.includes(x)); } else { c.cleared = true; dmg += 5; }
      if (got >= cfg.target) return true;
      if (dmg >= 99.9) return false;
    }
  }
  return false;
}
const teil = process.argv[2] || 'alles';
const N = 1500, pct = (f) => (Array.from({ length: N }, f).filter(Boolean).length / N * 100).toFixed(0) + '%';
if (teil !== 'leck') for (const level of ['leicht', 'normal', 'schwer']) for (const n of [1, 3, 5, 8, 40, 400]) console.log(level.padEnd(7), String(n).padStart(3), 'Spieler: zufällig', pct(() => play(n, level, false)).padStart(4), ' mit Hinweisen', pct(() => play(n, level, true)).padStart(4));
// Verfolgt man einen Zuschauer über zwei Nächte (Chat gelesen), darf das nicht mehr verraten als zwei beliebige Zuschauer (nur Schilder).
const share = [0, 0], n2 = [0, 0]; let minReal = 99; const G = teil === 'balance' ? 0 : 15000;
for (let g = 0; g < G; g++) {
  const cfg = L.setup(8), cows = L.herd(cfg), ids = [0, 1, 2, 3, 4, 5, 6, 7], v = [];
  for (let k = 0; k < 2; k++) {
    const votes = new Map(ids.map((i) => [i, rand(5)])), r = L.night(cows, L.crews(cows, ids, votes), votes); v.push(votes);
    r.count.forEach((c, i) => { if (c) minReal = Math.min(minReal, r.total[i] - c); });
  }
  [[0, 0], [0, 1]].forEach(([a, b], t) => {
    const same = cows.filter((c) => c.history[0].place === v[0].get(a) && c.history[1].place === v[1].get(b));
    if (same.length) { n2[t]++; share[t] += same.filter((c) => c.fake).length / same.length; }
  });
}
if (G) console.log('Treffer mit Mitlesen', (share[0] / n2[0]).toFixed(3), '| nur mit Schildern', (share[1] / n2[1]).toFixed(3), '| echte Kühe je Tatort mindestens', minReal);
