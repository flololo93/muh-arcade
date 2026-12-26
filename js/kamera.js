/* Kamera für die Verlosungen: ziehen, zoomen, Namen verfolgen und suchen. Verändert nur den Blick, nie das Ergebnis.
   M.kamera({stage, anker:[x,y], zmin, zmax, ziel(modus,id) -> {x,y,z}, grenzen(cam), klick(wx,wy,sx,sy) -> id|null,
             liste() -> [{id,name,info}], schritt(id,richtung) -> id, uebersicht, bleiben, nurSuche, gewaehlt(id) -> true, wenn das Spiel die Auswahl selbst übernimmt}) */
(() => {
  'use strict';
  const M = window.MUH, { el } = M;
  const FAHRT = 0.9, FREI_PAUSE = 9;
  document.head.append(el('style', null, `
.ka-brett { position: absolute; left: 50%; top: 50%; width: 1600px; height: 900px; pointer-events: none; z-index: 5; }
.ka-leiste { position: absolute; left: 805px; bottom: 14px; transform: translateX(-50%); max-width: 750px; display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 6px; background: var(--milk); border: 4px solid var(--ink); border-radius: 22px; padding: 7px 10px; font-size: 20px; line-height: 1.2; pointer-events: auto; transition: opacity .35s; }
.ka-leiste.weg { opacity: 0; pointer-events: none; }
.ka-leiste button { padding: 4px 9px; border-radius: 12px; font-size: 20px; line-height: 1.2; white-space: nowrap; }
.ka-leiste button[aria-pressed=true] { background: var(--sun); }
.ka-leiste input { width: 142px; padding: 3px 9px; font-size: 20px; line-height: 1.2; }
.ka-info { flex-basis: 100%; text-align: center; font-weight: 600; }
.ka-info:empty { display: none; }
canvas.ka-greif { cursor: grab; } canvas.ka-zieht { cursor: grabbing; }`));

  const klar = (s) => s.toLowerCase().replace(/^@/, '').trim();
  // Platz 2 und 3 unter dem Banner des Gewinners; null = noch offen oder nicht vorhanden
  M.platz23 = (g, namen, y, w = 367) => namen.forEach((name, k) => {
    if (!name) return;
    const x = k ? 1180 - w : 430, A = M.art, nm = name.length > 20 ? name.slice(0, 19) + '…' : name;
    A.box(g, x, y, w, 62, 22, M.C.milk, 4); A.label(g, k + 2 + '.', x + 34, y + 33, 30, '#c92f66', null);
    A.label(g, M.nm(name, nm), x + 64, y + 33, Math.min(28, (w - 80) * 1.75 / nm.length), M.C.ink, null, 'left');
  });

  M.kamera = (o) => {
    const { stage } = o, [AX, AY] = o.anker, ab = new AbortController(), sig = { signal: ab.signal };
    const canvas = () => stage.querySelector('canvas.scene');
    let modus = 'auto', id = null, vorher = 'auto', ruhe = 0, bleib = false, frei = { x: 0, y: 0, z: 1 };
    let glatt = null, versatz = { x: 0, y: 0, z: 0 }, seit = 1, zug = null, wach = 0, infoZeit = 0;
    const cam = { x: 0, y: 0, z: 1 };

    const holen = () => { const z = modus === 'frei' ? frei : o.ziel(modus, id) || o.ziel('auto', null); return { x: z.x, y: z.y, z: M.clamp(z.z, o.zmin, o.zmax) }; };
    // Jeder Wechsel blendet weich über: Abstand zum neuen Ziel merken und abbauen
    const wechsel = (m, neu = null) => {
      if (m === modus && neu === id && m !== 'frei') return;
      modus = m; id = neu; ruhe = 0;
      if (glatt) { glatt = holen(); versatz = { x: cam.x - glatt.x, y: cam.y - glatt.y, z: Math.log(cam.z / glatt.z) }; seit = m === 'frei' ? 1 : 0; }
      zeigen();
    };
    const befreien = () => { if (modus !== 'frei') { vorher = modus; const alt = id; frei = { ...cam }; wechsel('frei', alt); versatz = { x: 0, y: 0, z: 0 }; } ruhe = 0; };
    const zoom = (f, sx = AX, sy = AY) => {
      if (modus === 'folge') { befreien(); }
      befreien();
      const z = M.clamp(frei.z * f, o.zmin, o.zmax), wx = frei.x + (sx - AX) / frei.z, wy = frei.y + (sy - AY) / frei.z;
      frei.x = wx - (sx - AX) / z; frei.y = wy - (sy - AY) / z; frei.z = z; if (o.grenzen) o.grenzen(frei);
    };

    /* Leiste */
    const info = el('span.ka-info', { role: 'status' });
    const sage = (s) => { info.textContent = s; infoZeit = 5; aufwachen(); };
    const listeId = 'ka-namen', namen = el('datalist', { id: listeId });
    const suche = el('input', { type: 'text', placeholder: 'Wo ist …?', 'aria-label': 'Namen suchen und verfolgen', autocomplete: 'off', spellcheck: false, list: listeId });
    const finde = (streng) => {
      const q = klar(suche.value); if (!q) return;
      const l = o.liste(), t = l.find((p) => klar(p.name) === q) || (streng ? null : l.find((p) => klar(p.name).startsWith(q)) || l.find((p) => klar(p.name).includes(q)));
      if (!t) { if (!streng) sage(`„${suche.value.trim()}“ ist nicht dabei`); return; }
      if (t.info) sage(t.info); else { sage(''); folgen(t.id); }
      suche.value = ''; if (!streng) suche.blur();
    };
    suche.addEventListener('keydown', (e) => { e.stopPropagation(); aufwachen(); if (e.key === 'Enter') finde(false); else if (e.key === 'Escape') suche.blur(); });
    suche.addEventListener('focus', () => namen.replaceChildren(...o.liste().filter((p) => !p.info).slice(0, 600).map((p) => el('option', { value: p.name }))));
    suche.addEventListener('input', (e) => { if (e.inputType === 'insertReplacementText' || e.inputType == null) finde(true); }); // aus der Vorschlagsliste gewählt
    const knopf = (text, title, fn) => el('button', { type: 'button', title, 'aria-label': title, onclick: fn }, text);
    const geh = (r) => { const n = o.schritt && o.schritt(id, r); if (n != null) folgen(n); };
    const bAuto = knopf('Automatik', 'Automatische Kamera (0)', () => wechsel('auto'));
    const bAlle = o.uebersicht && knopf('Übersicht', 'Alle zeigen (U)', () => wechsel('uebersicht'));
    const bBleib = o.bleiben && knopf('Dranbleiben', 'Auch im Ziel bei diesem Namen bleiben (B)', () => { bleib = !bleib; zeigen(); });
    const leiste = el('div.ka-leiste', { role: 'toolbar', 'aria-label': 'Kamera' }, info, suche, namen,
      !o.nurSuche && [knopf('‹', 'Name davor (Pfeil links)', () => geh(-1)), knopf('›', 'Name danach (Pfeil rechts)', () => geh(1)), bAuto, bAlle, bBleib,
        knopf('−', 'Weiter weg (-)', () => zoom(1 / 1.3)), knopf('+', 'Näher ran (+)', () => zoom(1.3))]);
    const brett = el('div.ka-brett', null, leiste); stage.append(brett);
    const fit = () => { brett.style.transform = `translate(-50%, -50%) scale(${Math.min(stage.clientWidth / M.W, stage.clientHeight / M.H) || 0.001})`; };
    const ro = new ResizeObserver(fit); ro.observe(stage); fit();
    const zeigen = () => { bAuto.setAttribute('aria-pressed', modus === 'auto'); if (bAlle) bAlle.setAttribute('aria-pressed', modus === 'uebersicht'); if (bBleib) { bBleib.hidden = modus !== 'folge' && !(modus === 'frei' && id != null); bBleib.setAttribute('aria-pressed', bleib); } };
    const aufwachen = () => { wach = performance.now() + (document.activeElement === suche ? 12000 : 4500); leiste.classList.remove('weg'); };
    const uhr = setInterval(() => { if (performance.now() > wach && !M.paused) leiste.classList.add('weg'); }, 300);
    const folgen = (n) => (o.gewaehlt && o.gewaehlt(n) ? null : wechsel('folge', n));

    /* Maus */
    const punkt = (e) => { const r = canvas().getBoundingClientRect(); return [(e.clientX - r.left) / r.width * M.W, (e.clientY - r.top) / r.height * M.H]; };
    stage.addEventListener('pointerdown', (e) => { if (e.button || e.target !== canvas()) return; const p = punkt(e);
      // Das Ziel zählt beim Drücken: Bis zum Loslassen ist eine Murmel schon weitergerollt
      zug = { p, start: p, weit: false, ziel: o.klick((p[0] - AX) / cam.z + cam.x, (p[1] - AY) / cam.z + cam.y, p[0], p[1], cam.z) }; if (document.activeElement === suche) suche.blur(); }, sig);
    window.addEventListener('pointermove', (e) => {
      if (stage.contains(e.target)) aufwachen();
      if (!zug) return;
      const p = punkt(e);
      if (!zug.weit && Math.hypot(p[0] - zug.start[0], p[1] - zug.start[1]) > 8) { zug.weit = true; if (!o.nurSuche) { befreien(); canvas().classList.add('ka-zieht'); } }
      if (zug.weit && modus === 'frei') { frei.x -= (p[0] - zug.p[0]) / cam.z; frei.y -= (p[1] - zug.p[1]) / cam.z; if (o.grenzen) o.grenzen(frei); glatt = { ...frei }; ruhe = 0; }
      zug.p = p;
    }, sig);
    window.addEventListener('pointerup', (e) => {
      if (!zug) return; const z = zug; zug = null; if (canvas()) canvas().classList.remove('ka-zieht');
      if (z.weit) return;
      if (z.ziel != null) folgen(z.ziel);
    }, sig);
    stage.addEventListener('wheel', (e) => { if (e.target !== canvas() || o.nurSuche) return; e.preventDefault(); aufwachen(); zoom(Math.exp(-M.clamp(e.deltaY, -120, 120) * 0.0017), ...punkt(e)); }, { ...sig, passive: false });
    stage.addEventListener('focusin', aufwachen, sig);

    /* Tasten */
    window.addEventListener('keydown', (e) => {
      if (M.paused || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || document.querySelector('.hi-schleier') || stage.querySelector('.overlay')) return;
      const k = e.key.toLowerCase();
      const tu = k === 'f' ? () => suche.focus() : o.nurSuche ? null
        : { arrowleft: () => geh(-1), arrowright: () => geh(1), 0: () => wechsel('auto'), escape: () => wechsel('auto'), u: () => bAlle && wechsel('uebersicht'), b: () => bBleib && bBleib.click(), '+': () => zoom(1.3), '-': () => zoom(1 / 1.3) }[k];
      if (tu) { e.preventDefault(); aufwachen(); tu(); }
    }, sig);
    zeigen(); aufwachen();

    return {
      cam, folgen, sage,
      auto: () => wechsel('auto'),
      get modus() { return modus; }, get id() { return modus === 'folge' || modus === 'frei' ? id : null; }, get bleibt() { return bleib; },
      update(dt) {
        if (canvas() && !o.nurSuche) canvas().classList.add('ka-greif');
        if (infoZeit > 0 && (infoZeit -= dt) <= 0) info.textContent = '';
        if (modus === 'frei' && !zug && (ruhe += dt) > FREI_PAUSE) wechsel(vorher === 'folge' && id == null ? 'auto' : vorher, vorher === 'folge' ? id : null);
        const z = holen();
        if (!glatt) glatt = z;
        const r = 1 - Math.exp(-dt * (modus === 'frei' ? 12 : 7));
        glatt.x += (z.x - glatt.x) * r; glatt.y += (z.y - glatt.y) * r; glatt.z += (z.z - glatt.z) * r;
        seit = Math.min(1, seit + dt / FAHRT); const w = 1 - seit * seit * (3 - 2 * seit);
        cam.x = glatt.x + versatz.x * w; cam.y = glatt.y + versatz.y * w; cam.z = glatt.z * Math.exp(versatz.z * w);
        if (o.grenzen) o.grenzen(cam);
      },
      anwenden(g) { g.translate(AX, AY); g.scale(cam.z, cam.z); g.translate(-cam.x, -cam.y); },
      bild: (x, y) => [(x - cam.x) * cam.z + AX, (y - cam.y) * cam.z + AY],
      stop() { ab.abort(); clearInterval(uhr); ro.disconnect(); brett.remove(); },
    };
  };
})();
