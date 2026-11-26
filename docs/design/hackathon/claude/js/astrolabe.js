/* Astrolabe dial: the zodiac ring turned so the ASC sits at 9 o'clock, signs running counter-clockwise.
   Today's planets ride the outer track; your birth chart sits inside as ghosts. */
(function (NS) {
  'use strict';
  const U = NS.util;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const DEG = Math.PI / 180;
  const R_RIM = 314, R_OUT = 298, R_BAND = 252, R_TRACK = 224, R_TRACK2 = 196, R_NATAL = 160, R_INNER = 136;

  function el(tag, attrs, parent) {
    const n = document.createElementNS(SVGNS, tag);
    if (attrs) for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  const f1 = (v) => Math.round(v * 10) / 10;
  const setText = (n, t) => { if (n.textContent !== t) n.textContent = t; };
  const polar = (phiDeg, r) => ({ x: r * Math.cos(phiDeg * DEG), y: -r * Math.sin(phiDeg * DEG) });
  function sector(r0, r1, a0, a1) {
    const p0 = polar(a0, r1), p1 = polar(a1, r1), p2 = polar(a1, r0), p3 = polar(a0, r0);
    return `M${f1(p0.x)},${f1(p0.y)}A${r1},${r1} 0 0 0 ${f1(p1.x)},${f1(p1.y)}L${f1(p2.x)},${f1(p2.y)}A${r0},${r0} 0 0 1 ${f1(p3.x)},${f1(p3.y)}Z`;
  }

  function createAstrolabe(host, api) {
    const svg = el('svg', { viewBox: '-330 -330 660 660', class: 'astro', role: 'group', 'aria-label': 'Astrolabe dial' });
    el('circle', { r: String(R_RIM), class: 'astro__rim' }, svg);

    // Inner horizon disc (rotates only with the hand offset)
    const horizonG = el('g', { class: 'astro__horizon' }, svg);
    const upper = el('path', { d: `M${-R_BAND},0A${R_BAND},${R_BAND} 0 0 1 ${R_BAND},0Z`, class: 'astro__upper' }, horizonG);
    el('path', { d: `M${-R_BAND},0A${R_BAND},${R_BAND} 0 0 0 ${R_BAND},0Z`, class: 'astro__lower' }, horizonG);
    el('line', { x1: String(-R_OUT), y1: '0', x2: String(R_OUT), y2: '0', class: 'astro__hline' }, horizonG);
    const upLabel = el('text', { class: 'astro__half-label', 'text-anchor': 'middle', y: String(-R_NATAL - 22) }, horizonG);
    upLabel.textContent = 'above the horizon';
    const lowLabel = el('text', { class: 'astro__half-label', 'text-anchor': 'middle', y: String(R_NATAL + 30) }, horizonG);
    lowLabel.textContent = 'below the horizon';
    el('circle', { r: String(R_NATAL), class: 'astro__natal-ring' }, svg);
    el('circle', { r: String(R_INNER), class: 'astro__inner' }, svg);

    // Zodiac ring (rotates rigidly)
    const ring = el('g', { class: 'astro__ring' }, svg);
    const sectors = U.SIGNS.map((s, i) => {
      const p = el('path', { d: sector(R_BAND, R_OUT, 180 + i * 30, 180 + (i + 1) * 30), fill: s.color, class: 'astro__sector' }, ring);
      const t = el('title', null, p); t.textContent = `${s.name} (${s.element})`;
      return p;
    });
    let ticks = '';
    for (let d = 0; d < 360; d += 1) {
      const len = d % 30 === 0 ? 46 : d % 10 === 0 ? 10 : d % 5 === 0 ? 7 : 3.5;
      const a = polar(180 + d, R_OUT), b = polar(180 + d, R_OUT - len);
      ticks += `M${f1(a.x)},${f1(a.y)}L${f1(b.x)},${f1(b.y)}`;
    }
    el('path', { d: ticks, class: 'astro__ticks' }, ring);
    const signGlyphs = U.SIGNS.map((s) => {
      const t = el('text', { class: 'astro__sign', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, svg);
      t.textContent = s.glyph + U.VS;
      return t;
    });
    const signNames = U.SIGNS.map((s) => {
      const t = el('text', { class: 'astro__sign-name', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, svg);
      t.textContent = s.name.slice(0, 3).toUpperCase();
      return t;
    });

    const center = el('g', { class: 'astro__center' }, svg);
    const cKicker = el('text', { 'text-anchor': 'middle', y: '-30', class: 'astro__c-kicker' }, center);
    const cSign = el('text', { 'text-anchor': 'middle', y: '8', class: 'astro__c-sign' }, center);
    const cDeg = el('text', { 'text-anchor': 'middle', y: '34', class: 'astro__c-deg' }, center);
    cKicker.textContent = 'RISING NOW';

    const ghosts = el('g', { class: 'astro__ghosts' }, svg);
    const natalAsc = el('g', { class: 'astro__natal-asc' }, svg);
    el('path', { d: 'M0,-5L5,0L0,5L-5,0Z' }, natalAsc);
    const natalAscTitle = el('title', null, natalAsc);
    const leaders = el('g', { class: 'astro__leaders' }, svg);
    const inflG = el('g', { class: 'astro__infl' }, svg);
    const objects = el('g', { class: 'astro__objects', role: 'group', 'aria-label': 'Planets on the dial. Use the arrow keys to move between them.' }, svg);

    const nodes = new Map();
    function makeObj(id, kind) {
      const g = el('g', { class: `obj obj--${kind}`, tabindex: '-1', role: 'button', 'data-id': id, 'data-kind': kind }, objects);
      const hit = el('circle', { class: 'obj__hit', r: '20' }, g);
      const halo = el('circle', { class: 'obj__halo' }, g);
      const n = { id, kind, g, hit, halo, x: 0, y: 0 };
      nodes.set(id, n);
      return n;
    }
    const ghostNodes = new Map();
    U.BODY_IDS.forEach((id) => {
      const n = makeObj(id, 'body');
      n.disc = el('circle', { class: 'obj__disc', fill: U.BODIES[id].color }, n.g);
      n.glyph = el('text', { class: 'obj__glyph', 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: U.inkFor(U.BODIES[id].color) }, n.g);
      n.glyph.textContent = U.BODIES[id].glyph + U.VS;
      n.leader = el('line', { class: 'leader' }, leaders);
      n.exact = el('line', { class: 'astro__exact' }, leaders);
      const g = el('g', { class: `ghost${id === 'Sun' || id === 'Moon' ? ' ghost--key' : ''}` }, ghosts);
      const c = el('circle', { r: '9' }, g);
      const t = el('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central' }, g);
      t.textContent = U.BODIES[id].glyph + U.VS;
      const title = el('title', null, g);
      ghostNodes.set(id, { g, c, t, title });
    });
    const ascN = makeObj('ASC', 'point');
    ascN.pill = el('rect', { class: 'asc-pill', rx: '8', x: '-26', y: '-11', width: '52', height: '22' }, ascN.g);
    ascN.text = el('text', { class: 'asc-text', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, ascN.g);
    ascN.text.textContent = 'ASC';
    const mcN = makeObj('MC', 'point');
    mcN.pill = el('rect', { class: 'mc-pill', rx: '8', x: '-22', y: '-11', width: '44', height: '22' }, mcN.g);
    mcN.text = el('text', { class: 'asc-text', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, mcN.g);
    mcN.text.textContent = 'MC';
    const ascLine = el('line', { class: 'astro__axis' }, leaders);
    const mcLine = el('line', { class: 'astro__axis astro__axis--mc' }, leaders);

    let k = 1, offset = 0, focusId = 'Sun', order = [];

    function placeBodies(frame, zodiac, phi) {
      const rDisc = U.clamp(11 * k, 12, 22);
      const items = frame.bodies.map((b) => ({ b, lon: zodiac === 'sidereal' ? b.sidereal : b.tropical })).map((it) => ({ ...it, a: U.norm360(phi(it.lon)) }));
      items.sort((p, q) => p.a - q.a);
      const minSep = (rDisc * 2.1) / R_TRACK / DEG;
      let lastA = -999, tier = 0;
      // wrap-aware clustering: start after the widest gap
      let start = 0, maxGap = -1;
      for (let i = 0; i < items.length; i += 1) {
        const gap = U.norm360(items[i].a - items[(i - 1 + items.length) % items.length].a);
        if (gap > maxGap) { maxGap = gap; start = i; }
      }
      const seq = items.slice(start).concat(items.slice(0, start));
      for (const it of seq) {
        const gap = U.norm360(it.a - lastA);
        tier = gap < minSep ? (tier + 1) % 3 : 0;
        it.tier = tier;
        if (tier === 0) lastA = it.a;
      }
      const trackR = [R_TRACK, R_TRACK2, R_TRACK2 - rDisc * 2.1];
      for (const it of seq) {
        const n = nodes.get(it.b.id);
        n.data = it.b;
        const r = trackR[it.tier];
        const p = polar(it.a, r);
        n.x = p.x; n.y = p.y;
        n.g.setAttribute('transform', `translate(${f1(p.x)},${f1(p.y)})`);
        n.disc.setAttribute('r', f1(rDisc));
        n.halo.setAttribute('r', f1(rDisc + 5));
        n.hit.setAttribute('r', f1(rDisc + 4));
        n.glyph.setAttribute('font-size', f1(rDisc * 1.1));
        const a = polar(it.a, R_BAND), e = polar(it.a, R_BAND - 9);
        n.exact.setAttribute('x1', f1(a.x)); n.exact.setAttribute('y1', f1(a.y));
        n.exact.setAttribute('x2', f1(e.x)); n.exact.setAttribute('y2', f1(e.y));
        const l0 = polar(it.a, R_BAND - 9), l1 = polar(it.a, r + rDisc);
        n.leader.setAttribute('x1', f1(l0.x)); n.leader.setAttribute('y1', f1(l0.y));
        n.leader.setAttribute('x2', f1(l1.x)); n.leader.setAttribute('y2', f1(l1.y));
      }
    }

    function render(frame, st, ctx) {
      offset = st.dialOffset;
      const ayan = frame.ayanamsa;
      const toZ = (trop) => st.zodiac === 'sidereal' ? U.norm360(trop - ayan) : U.norm360(trop);
      const ascLon = toZ(frame.ascendant.tropical);
      const phi = (lon) => 180 + (lon - ascLon) + offset;
      ring.setAttribute('transform', `rotate(${f1(ascLon - offset)})`);
      horizonG.setAttribute('transform', `rotate(${f1(-offset)})`);
      upLabel.setAttribute('transform', `rotate(${f1(offset)} 0 ${-R_NATAL - 22})`);
      lowLabel.setAttribute('transform', `rotate(${f1(offset)} 0 ${R_NATAL + 30})`);
      upper.style.fill = U.skyColors(frame.sunAltitude).zenith;

      U.SIGNS.forEach((s, i) => {
        const p = polar(phi(i * 30 + 15), (R_OUT + R_BAND) / 2 + 6);
        signGlyphs[i].setAttribute('x', f1(p.x)); signGlyphs[i].setAttribute('y', f1(p.y));
        signGlyphs[i].setAttribute('font-size', f1(U.clamp(16 * k, 16, 30)));
        const q = polar(phi(i * 30 + 15), R_BAND + 10);
        signNames[i].setAttribute('x', f1(q.x)); signNames[i].setAttribute('y', f1(q.y));
        const isFocus = !!ctx.focus && ctx.focus.idx === i;
        const isLagna = !!ctx.focus && ctx.focus.lagnaIdx === i;
        sectors[i].classList.toggle('is-focus', isFocus);
        sectors[i].classList.toggle('is-lagna', isLagna);
        signGlyphs[i].classList.toggle('is-focus', isFocus);
        signNames[i].classList.toggle('is-focus', isFocus);
        signNames[i].classList.toggle('is-lagna', isLagna);
        setText(signNames[i], isFocus ? `${s.name.toUpperCase()}${isLagna ? ' ↑' : ''}` : isLagna ? `↑ ${s.name.slice(0, 3).toUpperCase()}` : s.name.slice(0, 3).toUpperCase());
        signNames[i].style.display = k < 1.45 || isFocus || isLagna ? '' : 'none';
      });

      const ascSign = U.SIGNS[Math.floor(ascLon / 30)];
      setText(cSign, ascSign.name);
      setText(cDeg, `${U.degMin(ascLon % 30)} · ${st.zodiac === 'sidereal' ? 'Lagna' : 'Rising'}`);
      cSign.setAttribute('font-size', f1(U.clamp(30 * k, 30, 52)));
      cKicker.setAttribute('font-size', f1(U.clamp(9 * k, 9, 18)));
      cDeg.setAttribute('font-size', f1(U.clamp(11 * k, 11, 22)));
      cDeg.setAttribute('y', f1(14 + 20 * k));

      placeBodies(frame, st.zodiac, phi);
      if (ctx.focus) {
        const t = polar(phi(ctx.focus.idx * 30 + 15), R_BAND - 4);
        const lines = ctx.focus.items.map((it) => { const n = nodes.get(it.id); return { x1: n.x, y1: n.y, x2: t.x, y2: t.y, kind: it.kind, tone: it.tone, id: it.id }; });
        NS.focus.drawInfluenceLines(inflG, lines, 'astro', k);
      }

      // Birth chart ghosts
      const natal = st.zodiac === 'sidereal' ? ctx.natalSidereal : ctx.natalTropical;
      ghostNodes.forEach((gn, id) => {
        const lon = natal.bodies[id];
        const p = polar(phi(lon), R_NATAL);
        gn.g.setAttribute('transform', `translate(${f1(p.x)},${f1(p.y)}) scale(${f1(U.clamp(k, 1, 2))})`);
        setText(gn.title, `At your birth: ${id} in ${U.SIGNS[Math.floor(lon / 30)].name} ${U.degMin(lon % 30)}`);
      });
      const na = polar(phi(natal.asc), R_NATAL);
      natalAsc.setAttribute('transform', `translate(${f1(na.x)},${f1(na.y)}) scale(${f1(U.clamp(k, 1, 2))})`);
      setText(natalAscTitle, `Your rising degree at birth: ${U.SIGNS[Math.floor(natal.asc / 30)].name} ${U.degMin(natal.asc % 30)}`);

      // ASC and MC markers
      const aPhi = phi(ascLon);
      const ap = polar(aPhi, R_RIM + 2);
      ascN.g.setAttribute('transform', `translate(${f1(ap.x)},${f1(ap.y)}) scale(${f1(U.clamp(k * 0.9, 1, 1.9))})`);
      ascN.x = ap.x; ascN.y = ap.y;
      ascN.data = { lon: ascLon, sign: ascSign.name, azimuth: frame.ascendant.horizon.azimuth, altitude: frame.ascendant.horizon.altitude };
      const a0 = polar(aPhi, R_INNER), a1 = polar(aPhi, R_RIM - 10);
      ascLine.setAttribute('x1', f1(a0.x)); ascLine.setAttribute('y1', f1(a0.y)); ascLine.setAttribute('x2', f1(a1.x)); ascLine.setAttribute('y2', f1(a1.y));
      const mcLon = toZ(frame.midheaven.tropical);
      const mPhi = phi(mcLon);
      const mp = polar(mPhi, R_RIM + 2);
      mcN.g.setAttribute('transform', `translate(${f1(mp.x)},${f1(mp.y)}) scale(${f1(U.clamp(k * 0.9, 1, 1.9))})`);
      mcN.x = mp.x; mcN.y = mp.y;
      mcN.data = { lon: mcLon, sign: U.SIGNS[Math.floor(mcLon / 30)].name };
      const m0 = polar(mPhi, R_INNER), m1 = polar(mPhi, R_RIM - 10);
      mcLine.setAttribute('x1', f1(m0.x)); mcLine.setAttribute('y1', f1(m0.y)); mcLine.setAttribute('x2', f1(m1.x)); mcLine.setAttribute('y2', f1(m1.y));

      const selId = st.selected ? st.selected.id : null;
      nodes.forEach((n) => {
        n.g.classList.toggle('is-selected', n.id === selId);
        n.g.classList.toggle('is-highlight', !!st.highlight && st.highlight.includes(n.id));
      });
      ghostNodes.forEach((gn, id) => gn.g.classList.toggle('is-highlight', !!st.highlight && st.highlight.includes(id)));
      order = [...U.BODY_IDS, 'ASC', 'MC'];
      nodes.forEach((n) => n.g.setAttribute('tabindex', n.id === focusId ? '0' : '-1'));
      if (ctx.updateLabels) {
        nodes.forEach((n) => {
          if (!n.data) return;
          const label = n.kind === 'body'
            ? `${n.id} in ${n.data.sign} ${Math.floor(n.data.degreeInSign)}°`
            : `${n.id === 'ASC' ? 'Ascendant' : 'Midheaven'} in ${n.data.sign} ${Math.floor(n.data.lon % 30)}°`;
          n.g.setAttribute('aria-label', label);
        });
      }
    }

    const objFromEvent = (e) => { const g = e.target.closest && e.target.closest('.obj'); return g ? nodes.get(g.getAttribute('data-id')) : null; };
    svg.addEventListener('click', (e) => {
      const n = objFromEvent(e);
      if (!n || dragMoved) return;
      focusId = n.id;
      api.onSelect({ kind: n.kind, id: n.id });
      n.g.focus({ preventScroll: true });
    });
    objects.addEventListener('focusin', (e) => {
      const n = objFromEvent(e);
      if (!n) return;
      focusId = n.id;
      nodes.forEach((m) => m.g.setAttribute('tabindex', m.id === focusId ? '0' : '-1'));
      if (!dragging) api.onSelect({ kind: n.kind, id: n.id });
    });
    objects.addEventListener('keydown', (e) => {
      const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      if (e.key in keys) {
        e.preventDefault(); e.stopPropagation();
        const i = order.indexOf(focusId);
        focusId = order[(i + keys[e.key] + order.length) % order.length];
        nodes.get(focusId).g.focus({ preventScroll: true });
      } else if (e.key === 'Escape') api.onSelect(null);
    });

    let dragging = false, dragMoved = false, startAngle = 0, startOffset = 0, pid = null;
    const angleOf = (e) => {
      const r = svg.getBoundingClientRect();
      return Math.atan2(-(e.clientY - (r.top + r.height / 2)), e.clientX - (r.left + r.width / 2)) / DEG;
    };
    svg.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      dragging = true; dragMoved = false; pid = e.pointerId; startAngle = angleOf(e); startOffset = offset;
    });
    svg.addEventListener('pointermove', (e) => {
      if (!dragging || e.pointerId !== pid) return;
      let d = angleOf(e) - startAngle;
      if (d > 180) d -= 360; if (d < -180) d += 360;
      if (!dragMoved && Math.abs(d) > 2) { dragMoved = true; svg.setPointerCapture(pid); svg.classList.add('is-dragging'); }
      if (dragMoved) api.onRotateDial(U.norm360(startOffset + d));
    });
    const end = (e) => { if (e.pointerId !== pid) return; dragging = false; svg.classList.remove('is-dragging'); setTimeout(() => { dragMoved = false; }, 0); };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);

    NS.focus.ensureMarkers(svg, 'astro');
    host.appendChild(svg);
    const measure = () => { const w = svg.getBoundingClientRect().width || 600; k = U.clamp(660 / w, 0.9, 2.4); svg.style.setProperty('--k', String(k)); };
    measure();
    new ResizeObserver(() => { measure(); api.onResize(); }).observe(svg);

    return {
      el: svg,
      render,
      setVisible(v) { svg.style.display = v ? '' : 'none'; },
      focusObject(id) { const n = nodes.get(id); if (n) { focusId = id; n.g.focus({ preventScroll: true }); } },
      sectors,
    };
  }

  NS.createAstrolabe = createAstrolabe;
})(window.HYS = window.HYS || {});
