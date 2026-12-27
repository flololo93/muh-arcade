// node tests/kuehe.test.js [balance|leck] : Balance, Mehrdeutigkeit und "Mitlesen verrät nichts" für Falsche Kühe
const fs = require('fs'), vm = require('vm'), path = require('path');
globalThis.window = globalThis;
// core.js richtet sich beim Laden im Browser ein. Für die Regeln reichen leere Attrappen
globalThis.document = { documentElement: {} };
globalThis.addEventListener = () => {};
globalThis.MutationObserver = class { observe() {} };
globalThis.CanvasRenderingContext2D = class { fillText() {} strokeText() {} measureText() {} };
for (const f of ['core', 'games/kuehe']) { if (f !== 'core') { MUH.art = {}; MUH.C = {}; } vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8')); }
// Hier zählt Tempo, nicht Güte: einfacher Zufall statt crypto
MUH.shuffle = (l) => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const L = MUH.games[0].logik, rand = (n) => Math.floor(Math.random() * n), teil = process.argv[2] || 'alles';
const stimmen = (ids, aktiv, schlaf) => new Map(ids.filter(() => Math.random() < aktiv).map((i) => [i, Math.random() < schlaf ? -1 : rand(5)]));
const naechte = [];
// lv: -1 rät blind, 0 schwach, 1 mittel, 2 stark
function play(n, level, lv, aktiv = 0.35) {
  const cfg = L.setup(n, level), cows = L.herd(cfg); let alive = Array.from({ length: n }, (_, i) => i), dmg = 0, got = 0;
  for (let k = 0; k < cfg.nights; k++) {
    const votes = stimmen(alive, aktiv, 0.1), crews = L.crews(cows, alive, votes), r = L.night(cfg, cows, crews, votes);
    dmg += r.culprits * cfg.damage;
    const offen = cows.filter((c) => !c.out && !c.cleared), max = (f) => Math.max(-1, ...offen.filter((c) => c.fake === f).map((c) => c.marks));
    const s = naechte[k] ??= { n: 0, summe: 0, min: 99, gleich: 0, nurFalsch: 0 }, m = offen.filter((c) => c.history.at(-1).mark);
    if (n >= 5) { s.n++; s.summe += m.length; s.min = Math.min(s.min, m.length); if (max(false) >= max(true)) s.gleich++; if (m.every((c) => c.fake)) s.nurFalsch++; }
    if (dmg >= 99.9) return false;
    const c = lv < 0 ? offen[rand(offen.length)] : L.suspect(cows, lv);
    if (c.fake) { c.out = true; got++; alive = alive.filter((x) => !crews.find((e) => e.cow === c).crew.includes(x)); } else { c.cleared = true; dmg += 5; }
    if (got >= cfg.target) return true;
    if (dmg >= 99.9) return false;
  }
  return false;
}
if (teil !== 'leck') {
  const N = 1500, pct = (f) => (Array.from({ length: N }, f).filter(Boolean).length / N * 100).toFixed(0).padStart(3) + '%';
  for (const level of ['leicht', 'normal', 'schwer']) for (const n of [1, 5, 20, 100, 200]) console.log(level.padEnd(7), String(n).padStart(3), 'Spieler | geraten, schwach, mittel, stark:', ...[-1, 0, 1, 2].map((lv) => pct(() => play(n, level, lv))));
  naechte.forEach((s, k) => console.log(`Nacht ${k + 1}: Verdächtige im Schnitt ${(s.summe / s.n).toFixed(1)}, mindestens ${s.min}; echte Kuh gleich verdächtig ${(s.gleich / s.n * 100).toFixed(0)}%, nur Falsche markiert ${(s.nurFalsch / s.n * 100).toFixed(1)}%`));
}
if (teil !== 'balance') {
  // Wer mitliest, kennt zusätzlich, wer wie gestimmt hat. Er gewichtet Nächte danach, wie viele schlafen wollten, und verfolgt
  // Dauerschläfer (Kühe, die nie am Tatort waren). Beides darf die Trefferquote gegenüber den Fragezeichen nicht heben.
  const treffer = { zeichen: 0, balken: 0, gewichtet: 0, schlaefer: 0 }, G = 60000;
  for (let g = 0; g < G; g++) {
    const cfg = L.setup(60), cows = L.herd(cfg), ids = Array.from({ length: 60 }, (_, i) => i), w = [], d = [];
    for (let k = 0; k < 3; k++) { const q = Math.random() * 0.6, v = stimmen(ids, 0.4, q); w.push(1 - [...v.values()].filter((x) => x < 0).length / Math.max(1, v.size)); d.push(L.night(cfg, cows, L.crews(cows, ids, v), v).culprits / cfg.fakes); }
    const best = (f) => cows.map((c) => [f(c) + Math.random() * 0.01, c]).sort((a, b) => b[0] - a[0])[0][1].fake;
    if (best((c) => c.marks)) treffer.zeichen++;
    if (best((c) => c.history.reduce((a, h, i) => a + (h.mark ? 0.6 + d[i] : 0), 0))) treffer.balken++; // d: sieht jeder am Schadensbalken
    if (best((c) => c.history.reduce((a, h, i) => a + (h.mark ? 0.6 + d[i] + w[i] : 0), 0))) treffer.gewichtet++;
    if (best((c) => -c.history.filter((h) => h.there).length)) treffer.schlaefer++;
  }
  console.log('Trefferquote nur Fragezeichen', (treffer.zeichen / G).toFixed(3), '| dazu Schadensbalken', (treffer.balken / G).toFixed(3), '| dazu mitgelesener Chat', (treffer.gewichtet / G).toFixed(3), '| Dauerschläfer verfolgen', (treffer.schlaefer / G).toFixed(3), '| blind 0.250');
}
