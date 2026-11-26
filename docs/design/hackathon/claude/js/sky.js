/* Sky compass: the real horizon view. Zenith at the centre, horizon as the circle, east on the left when north is up.
   Projection: r = Rh·(90 − alt)/90 above the horizon; below it, an "earth" band maps 0…−90° onto Rh…RMAX. */
(function (NS) {
  'use strict';
  const U = NS.util;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const RMAX = 284;
  const R_RIM = 322;
  const RH_FULL = RMAX;
  const RH_WITH_BELOW = 200;
  const DEG = Math.PI / 180;

  function el(tag, attrs, parent) {
    const n = document.createElementNS(SVGNS, tag);
    if (attrs) for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  const setText = (n, t) => { if (n.textContent !== t) n.textContent = t; };
  const f1 = (v) => Math.round(v * 10) / 10;

  function createSky(host, api) {
    const svg = el('svg', { viewBox: '-330 -330 660 660', class: 'sky', role: 'group', 'aria-label': 'Sky compass: the sky above Karachi' });
    const defs = el('defs', null, svg);
    const skyGrad = el('radialGradient', { id: 'sky-grad', cx: '0', cy: '0', r: String(RH_FULL), gradientUnits: 'userSpaceOnUse' }, defs);
    const skyStop0 = el('stop', { offset: '0' }, skyGrad);
    const skyStop1 = el('stop', { offset: '1' }, skyGrad);
    const glowGrad = el('radialGradient', { id: 'sun-glow' }, defs);
    el('stop', { offset: '0', 'stop-color': '#ffd79a', 'stop-opacity': '0.75' }, glowGrad);
    el('stop', { offset: '0.35', 'stop-color': '#f7a86a', 'stop-opacity': '0.28' }, glowGrad);
    el('stop', { offset: '1', 'stop-color': '#f7a86a', 'stop-opacity': '0' }, glowGrad);
    const clip = el('clipPath', { id: 'sky-clip' }, defs);
    const clipCircle = el('circle', { r: String(RH_FULL) }, clip);
    const blur = el('filter', { id: 'sun-blur', x: '-1', y: '-1', width: '3', height: '3' }, defs);
    el('feGaussianBlur', { stdDeviation: '4' }, blur);

    // Rim with degree ticks and cardinal letters
    el('circle', { r: String(R_RIM), class: 'sky__rim' }, svg);
    const rimTicks = el('path', { class: 'sky__rim-ticks' }, svg);
    const earth = el('circle', { r: String(RMAX), class: 'sky__earth' }, svg);
    const earthLabel = el('text', { class: 'sky__earth-label', 'text-anchor': 'middle' }, svg);
    earthLabel.textContent = 'below the horizon';
    const skyDisc = el('circle', { r: String(RH_FULL), fill: 'url(#sky-grad)', class: 'sky__disc' }, svg);
    const clipped = el('g', { 'clip-path': 'url(#sky-clip)' }, svg);
    const sunGlow = el('circle', { r: '170', fill: 'url(#sun-glow)' }, clipped);
    const grid = el('g', { class: 'sky__grid' }, svg);
    const ring30 = el('circle', {}, grid);
    const ring60 = el('circle', {}, grid);
    const spokes = el('path', {}, grid);
    const altLabel30 = el('text', { class: 'sky__alt-label' }, grid);
    const altLabel60 = el('text', { class: 'sky__alt-label' }, grid);
    altLabel30.textContent = '30°';
    altLabel60.textContent = '60°';
    const horizon = el('circle', { class: 'sky__horizon', r: String(RH_FULL) }, svg);

    const ecl = el('g', { class: 'sky__ecliptic' }, svg);
    const eclBelow = el('path', { class: 'ecl-below' }, ecl);
    const eclAbove = el('path', { class: 'ecl-above' }, ecl);
    // sign in focus (filled glow) and rising sign (hollow tube), under the ecliptic line
    const focusG = el('g', { class: 'focus-on-sky' });
    ecl.insertBefore(focusG, eclAbove);
    const lagnaOuter = el('path', { class: 'lagna-outer' }, focusG);
    const lagnaInner = el('path', { class: 'lagna-inner' }, focusG);
    const focusGlow = el('path', { class: 'focus-glow', filter: 'url(#sun-blur)' }, focusG);
    const focusArc = el('path', { class: 'focus-arc' }, focusG);
    const focusBelow = el('path', { class: 'focus-below' }, focusG);
    const eclTicks = el('path', { class: 'ecl-ticks' }, ecl);
    const signGlyphs = U.SIGNS.map((s) => { const t = el('text', { class: 'ecl-sign', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, ecl); t.textContent = s.glyph + U.VS; return t; });
    const natalMarks = ['Sun', 'Moon', 'ASC'].map((id) => {
      const g = el('g', { class: 'natal-mark' }, ecl);
      el('path', { d: 'M0,-5L5,0L0,5L-5,0Z' }, g);
      const t = el('text', { x: '7', y: '-6' }, g);
      t.textContent = id === 'ASC' ? '↑' : `${U.BODIES[id].glyph}${U.VS}`;
      const title = el('title', null, g);
      return { id, g, title, text: t };
    });

    const focusLabels = el('g', { class: 'focus-labels' }, svg);
    const mkLabel = (cls) => { const g = el('g', { class: cls }, focusLabels); const r = el('rect', { rx: '8' }, g); const t = el('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central' }, g); return { g, r, t }; };
    const focusLabel = mkLabel('focus-label');
    const lagnaLabel = mkLabel('focus-label focus-label--lagna');
    const leaders = el('g', { class: 'sky__leaders' }, svg);
    const inflG = el('g', { class: 'sky__infl' }, svg);
    const objects = el('g', { class: 'sky__objects', role: 'group', 'aria-label': 'Sky objects. Use the arrow keys to move between them.' }, svg);
    const starLayer = el('g', null, objects);
    const pointLayer = el('g', null, objects);
    const bodyLayer = el('g', null, objects);
    const cardinals = ['N', 'E', 'S', 'W', 'NE', 'SE', 'SW', 'NW'].map((c, i) => {
      const t = el('text', { class: i < 4 ? 'sky__cardinal' : 'sky__cardinal sky__cardinal--minor', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, svg);
      t.textContent = c;
      return { t, az: [0, 90, 180, 270, 45, 135, 225, 315][i] };
    });
    el('path', { class: 'sky__facing', d: `M0,${-R_RIM + 2}l-7,-9h14z` }, svg);

    /** @type {Map<string, any>} */
    const nodes = new Map();
    let k = 1;
    let rh = RH_FULL;
    let heading = 0;
    let lastHeadingTicks = null;
    let order = [];
    let focusId = null;

    function makeObj(id, kind, layer) {
      const g = el('g', { class: `obj obj--${kind}`, tabindex: '-1', role: 'button', 'data-id': id, 'data-kind': kind }, layer);
      const hit = el('circle', { class: 'obj__hit' }, g);
      const halo = el('circle', { class: 'obj__halo' }, g);
      const n = { id, kind, g, hit, halo, x: 0, y: 0, visible: false };
      nodes.set(id, n);
      return n;
    }
    U.BODY_IDS.forEach((id) => {
      const n = makeObj(id, 'body', bodyLayer);
      n.disc = el('circle', { class: 'obj__disc', fill: U.BODIES[id].color }, n.g);
      if (id === 'Moon') { n.disc.setAttribute('fill', '#2a2d3d'); n.lit = el('path', { class: 'moon-lit' }, n.g); }
      if (id === 'Sun') n.g.insertBefore(el('circle', { class: 'sun-corona', filter: 'url(#sun-blur)' }), n.disc);
      n.corona = n.g.querySelector('.sun-corona');
      n.glyph = el('text', { class: 'obj__glyph', 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: U.inkFor(U.BODIES[id].color) }, n.g);
      n.glyph.textContent = id === 'Moon' || id === 'Sun' ? '' : U.BODIES[id].glyph + U.VS;
      n.label = el('text', { class: 'obj__label' }, n.g);
      n.label.textContent = id;
      n.leader = el('line', { class: 'leader' }, leaders);
    });
    const asc = makeObj('ASC', 'point', pointLayer);
    asc.pill = el('rect', { class: 'asc-pill', rx: '7' }, asc.g);
    asc.text = el('text', { class: 'asc-text', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, asc.g);

    function ensureStar(s) {
      if (nodes.has(s.id)) return nodes.get(s.id);
      const n = makeObj(s.id, 'star', starLayer);
      n.dot = el('circle', { class: 'star__dot', r: String(U.clamp(3.4 - s.mag * 0.8, 1.3, 4.6)) }, n.g);
      n.label = el('text', { class: 'obj__label star__label' }, n.g);
      n.label.textContent = s.name;
      n.mag = s.mag;
      if (s.yogataraOf !== null && s.yogataraOf !== undefined) {
        n.yoga = el('text', { class: 'yoga-num' }, n.g);
        n.yoga.textContent = String(s.yogataraOf + 1);
      }
      return n;
    }

    function project(az, alt) {
      const a = (az - heading) * DEG;
      const r = alt >= 0 ? rh * (90 - alt) / 90 : rh + (RMAX - rh) * Math.min(-alt, 90) / 90;
      return { x: -r * Math.sin(a), y: -r * Math.cos(a), r };
    }

    function drawRim() {
      if (lastHeadingTicks === heading) return;
      lastHeadingTicks = heading;
      let d = '';
      for (let az = 0; az < 360; az += 5) {
        const a = (az - heading) * DEG;
        const r0 = az % 30 === 0 ? R_RIM - 12 : R_RIM - 6;
        d += `M${f1(-r0 * Math.sin(a))},${f1(-r0 * Math.cos(a))}L${f1(-R_RIM * Math.sin(a))},${f1(-R_RIM * Math.cos(a))}`;
      }
      rimTicks.setAttribute('d', d);
      for (const c of cardinals) {
        const a = (c.az - heading) * DEG;
        const r = RMAX + 17;
        c.t.setAttribute('x', f1(-r * Math.sin(a)));
        c.t.setAttribute('y', f1(-r * Math.cos(a)));
      }
      let sp = '';
      for (let az = 0; az < 360; az += 45) {
        const a = (az - heading) * DEG;
        sp += `M0,0L${f1(-rh * Math.sin(a))},${f1(-rh * Math.cos(a))}`;
      }
      spokes.setAttribute('d', sp);
    }

    function eclipticAt(points, lonTropical) {
      const L = U.norm360(lonTropical);
      const step = 360 / (points.length - 1);
      const i = Math.floor(L / step);
      const p0 = points[i].position, p1 = points[Math.min(i + 1, points.length - 1)].position;
      const t = (L - i * step) / step;
      const a = project(p0.azimuth, p0.altitude), b = project(p1.azimuth, p1.altitude);
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, alt: p0.altitude + (p1.altitude - p0.altitude) * t, dx: b.x - a.x, dy: b.y - a.y };
    }

    function drawEcliptic(frame, showBelow, natal, ayan, zodiac) {
      const pts = frame.ecliptic.points.map((p) => ({ ...project(p.position.azimuth, p.position.altitude), alt: p.position.altitude }));
      let above = '', below = '';
      for (let i = 1; i < pts.length; i += 1) {
        const a = pts[i - 1], b = pts[i];
        const seg = `M${f1(a.x)},${f1(a.y)}L${f1(b.x)},${f1(b.y)}`;
        if (a.alt >= 0 && b.alt >= 0) above += seg; else below += seg;
      }
      eclAbove.setAttribute('d', above);
      eclBelow.setAttribute('d', showBelow ? below : '');
      let ticks = '';
      frame.ecliptic.boundaries.forEach((b, i) => {
        const bp = eclipticAt(frame.ecliptic.points, b.tropicalLongitude);
        const len = Math.hypot(bp.dx, bp.dy) || 1;
        const nx = -bp.dy / len * 6, ny = bp.dx / len * 6;
        const vis = bp.alt >= 0 || showBelow;
        if (vis) ticks += `M${f1(bp.x - nx)},${f1(bp.y - ny)}L${f1(bp.x + nx)},${f1(bp.y + ny)}`;
        const mid = eclipticAt(frame.ecliptic.points, b.tropicalLongitude + 15);
        const t = signGlyphs[b.signIndex !== undefined ? b.signIndex : i];
        const mvis = mid.alt >= 0 || showBelow;
        t.setAttribute('x', f1(mid.x - nx * 2.4));
        t.setAttribute('y', f1(mid.y - ny * 2.4));
        t.style.display = mvis ? '' : 'none';
        t.classList.toggle('is-below', mid.alt < 0);
      });
      eclTicks.setAttribute('d', ticks);
      for (const m of natalMarks) {
        const lon = natal[m.id];
        const p = eclipticAt(frame.ecliptic.points, lon);
        const vis = p.alt >= 0 || showBelow;
        m.g.style.display = vis ? '' : 'none';
        m.text.style.display = '';
        m.g.setAttribute('transform', `translate(${f1(p.x)},${f1(p.y)}) scale(${f1(Math.min(k, 2))})`);
        const z = zodiac === 'sidereal' ? U.norm360(lon - ayan) : U.norm360(lon);
        const sign = U.SIGNS[Math.floor(z / 30)].name;
        const label = m.id === 'ASC' ? 'Your rising degree at birth' : `Your birth ${m.id} degree`;
        setText(m.title, `${label}: ${sign} ${U.degMin(z % 30)} (${zodiac}). This is where that point of the zodiac sits in this sky.`);
      }
    }

    function layoutBodies(frame, showBelow, selectedId) {
      const rDisc = U.clamp(8.5 * k, 9, 18);
      const placed = [];
      for (const b of frame.bodies) {
        const n = nodes.get(b.id);
        const p = project(b.azimuth, b.altitude);
        n.visible = b.altitude >= 0 || showBelow;
        n.data = b;
        const r = b.id === 'Sun' ? rDisc * 1.3 : b.id === 'Moon' ? rDisc * 1.2 : rDisc;
        placed.push({ n, px: p.x, py: p.y, x: p.x, y: p.y, r, below: b.altitude < 0 });
      }
      const vis = placed.filter((p) => p.n.visible);
      for (let iter = 0; iter < 6; iter += 1) {
        for (let i = 0; i < vis.length; i += 1) {
          for (let j = i + 1; j < vis.length; j += 1) {
            const A = vis[i], B = vis[j];
            const dx = B.x - A.x, dy = B.y - A.y;
            const d = Math.hypot(dx, dy) || 0.01;
            const min = A.r + B.r + 2;
            if (d < min) {
              const push = (min - d) / 2;
              const ux = d > 0.02 ? dx / d : Math.cos(j), uy = d > 0.02 ? dy / d : Math.sin(j);
              A.x -= ux * push; A.y -= uy * push; B.x += ux * push; B.y += uy * push;
            }
          }
        }
      }
      const fontGlyph = 10.5 * k;
      const showNames = k < 1.45;
      for (const p of placed) {
        const n = p.n;
        n.g.style.display = n.visible ? '' : 'none';
        n.leader.style.display = 'none';
        if (!n.visible) continue;
        n.x = p.x; n.y = p.y;
        n.g.setAttribute('transform', `translate(${f1(p.x)},${f1(p.y)})`);
        n.g.classList.toggle('is-below', p.below);
        n.disc.setAttribute('r', f1(p.r));
        n.hit.setAttribute('r', f1(Math.max(p.r + 4, 12 * k)));
        n.halo.setAttribute('r', f1(p.r + 5));
        n.glyph.setAttribute('font-size', f1(fontGlyph));
        if (n.lit) n.lit.setAttribute('d', U.moonPath(0, 0, p.r, frame.moon.phaseAngle));
        if (n.corona) n.corona.setAttribute('r', f1(p.r * 1.7));
        n.label.setAttribute('font-size', f1(10.5 * k));
        n.label.setAttribute('x', f1(p.r + 3));
        n.label.setAttribute('y', f1(3.5 * k));
        n.label.style.display = 'none';
        n.labelWant = showNames || n.id === selectedId;
        if (Math.hypot(p.x - p.px, p.y - p.py) > 3) {
          n.leader.style.display = '';
          n.leader.setAttribute('x1', f1(p.px)); n.leader.setAttribute('y1', f1(p.py));
          n.leader.setAttribute('x2', f1(p.x)); n.leader.setAttribute('y2', f1(p.y));
        }
      }
      placeLabels(placed, selectedId);
    }

    /** Greedy label placement: try right, left, above, below; drop the label if all collide. */
    function placeLabels(placed, selectedId) {
      const boxes = placed.filter((p) => p.n.visible).map((p) => ({ x0: p.x - p.r, y0: p.y - p.r, x1: p.x + p.r, y1: p.y + p.r }));
      const hit = (b) => boxes.some((o) => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0);
      const order = [...placed].sort((a, b) => (b.n.id === selectedId) - (a.n.id === selectedId));
      for (const p of order) {
        const n = p.n;
        if (!n.visible || !n.labelWant) continue;
        const fs = 10.5 * k, w = n.id.length * fs * 0.56, hgt = fs * 1.1;
        const opts = [
          { dx: p.r + 3, dy: fs * 0.35, anchor: 'start', box: { x0: p.x + p.r + 2, y0: p.y - hgt / 2, x1: p.x + p.r + 3 + w, y1: p.y + hgt / 2 } },
          { dx: -p.r - 3, dy: fs * 0.35, anchor: 'end', box: { x0: p.x - p.r - 3 - w, y0: p.y - hgt / 2, x1: p.x - p.r - 2, y1: p.y + hgt / 2 } },
          { dx: 0, dy: -p.r - 3, anchor: 'middle', box: { x0: p.x - w / 2, y0: p.y - p.r - 3 - hgt, x1: p.x + w / 2, y1: p.y - p.r - 2 } },
          { dx: 0, dy: p.r + fs, anchor: 'middle', box: { x0: p.x - w / 2, y0: p.y + p.r + 2, x1: p.x + w / 2, y1: p.y + p.r + 3 + hgt } },
        ];
        const ok = opts.find((o) => !hit(o.box)) || (n.id === selectedId ? opts[0] : null);
        if (!ok) continue;
        boxes.push(ok.box);
        n.label.setAttribute('x', f1(ok.dx));
        n.label.setAttribute('y', f1(ok.dy));
        n.label.setAttribute('text-anchor', ok.anchor);
        n.label.style.display = '';
      }
    }

    function layoutStars(frame, showBelow, selectedId) {
      const vis = U.starVisibility(frame.sunAltitude);
      const nameMag = k < 1.45 ? 1.25 : 0.5;
      for (const s of frame.stars) {
        const n = ensureStar(s);
        n.data = s;
        n.visible = s.altitude >= 0 || showBelow;
        n.g.style.display = n.visible ? '' : 'none';
        if (!n.visible) continue;
        const p = project(s.azimuth, s.altitude);
        n.x = p.x; n.y = p.y;
        n.g.setAttribute('transform', `translate(${f1(p.x)},${f1(p.y)})`);
        n.g.classList.toggle('is-below', s.altitude < 0);
        n.g.style.opacity = String(s.altitude < 0 ? Math.min(vis, 0.7) : vis);
        n.hit.setAttribute('r', f1(9 * k));
        n.halo.setAttribute('r', f1(7 * k));
        n.label.setAttribute('font-size', f1(9.5 * k));
        n.label.setAttribute('x', f1(5 * k));
        n.label.setAttribute('y', f1(3.2 * k));
        n.label.style.display = (s.mag <= nameMag && s.altitude >= 0) || s.id === selectedId ? '' : 'none';
        if (n.yoga) {
          n.yoga.style.display = s.altitude < 0 && k >= 1.45 ? 'none' : '';
          n.yoga.setAttribute('font-size', f1(8.5 * k));
          n.yoga.setAttribute('x', f1(-4 * k));
          n.yoga.setAttribute('y', f1(-4 * k));
        }
      }
    }

    function layoutAsc(frame, ayan, zodiac) {
      const h = frame.ascendant.horizon;
      const p = project(h.azimuth, Math.max(0, h.altitude));
      asc.visible = true;
      asc.x = p.x; asc.y = p.y;
      asc.g.setAttribute('transform', `translate(${f1(p.x)},${f1(p.y)})`);
      const lon = zodiac === 'sidereal' ? U.norm360(frame.ascendant.tropical - ayan) : U.norm360(frame.ascendant.tropical);
      const sign = U.SIGNS[Math.floor(lon / 30)];
      setText(asc.text, `ASC ${sign.glyph}${U.VS}`);
      const fs = 9.5 * k;
      asc.text.setAttribute('font-size', f1(fs));
      asc.pill.setAttribute('width', f1(fs * 4.6)); asc.pill.setAttribute('height', f1(fs * 1.7));
      asc.pill.setAttribute('x', f1(-fs * 2.3)); asc.pill.setAttribute('y', f1(-fs * 0.85));
      asc.hit.setAttribute('r', f1(fs * 2.4));
      asc.halo.setAttribute('r', f1(fs * 2.5));
      asc.data = { ...h, lon, sign: sign.name };
    }

    function updateOrder(frame) {
      const bodies = U.BODY_IDS.filter((id) => nodes.get(id).visible);
      const stars = frame.stars.filter((s) => nodes.get(s.id).visible).sort((a, b) => a.mag - b.mag).map((s) => s.id);
      order = [...bodies, 'ASC', ...stars];
      if (!focusId || !order.includes(focusId)) focusId = order[0];
      nodes.forEach((n) => n.g.setAttribute('tabindex', n.id === focusId ? '0' : '-1'));
    }

    function signArc(points, startTrop, showBelow) {
      let above = '', below = '', prev = null;
      for (let d = 0; d <= 30.001; d += 1.5) {
        const p = eclipticAt(points, startTrop + d);
        if (prev) {
          const seg = `M${f1(prev.x)},${f1(prev.y)}L${f1(p.x)},${f1(p.y)}`;
          if (prev.alt >= 0 && p.alt >= 0) above += seg; else below += seg;
        }
        prev = p;
      }
      return { above, below: showBelow ? below : '' };
    }
    /** Where to aim at a sign: its middle on the ecliptic, or the horizon edge if it is hidden below. */
    function signTarget(points, startTrop, showBelow) {
      const mid = eclipticAt(points, startTrop + 15);
      const len = Math.hypot(mid.dx, mid.dy) || 1;
      const nx = -mid.dy / len, ny = mid.dx / len;
      if (mid.alt >= 0 || showBelow) return { x: mid.x, y: mid.y, nx, ny, hidden: false };
      const r = Math.hypot(mid.x, mid.y) || 1;
      return { x: mid.x / r * (rh - 4), y: mid.y / r * (rh - 4), nx: -mid.x / r, ny: -mid.y / r, hidden: true };
    }
    function placeLabel(L, text, at, side) {
      const fs = 10 * Math.min(k, 1.9);
      L.t.textContent = text;
      L.t.setAttribute('font-size', f1(fs));
      const w = text.length * fs * 0.6 + fs * 1.2, hh = fs * 1.8;
      const off = (at.hidden ? 14 : 20) * Math.min(k, 1.9) * side;
      const x = U.clamp(at.x + at.nx * off, -300 + w / 2, 300 - w / 2), y = U.clamp(at.y + at.ny * off, -300, 300);
      L.r.setAttribute('x', f1(-w / 2)); L.r.setAttribute('y', f1(-hh / 2)); L.r.setAttribute('width', f1(w)); L.r.setAttribute('height', f1(hh));
      L.g.setAttribute('transform', `translate(${f1(x)},${f1(y)})`);
    }
    function drawFocus(frame, st, focus) {
      const pts = frame.ecliptic.points;
      const off = st.zodiac === 'sidereal' ? frame.ayanamsa : 0;
      const fStart = focus.idx * 30 + off, lStart = focus.lagnaIdx * 30 + off;
      const fa = signArc(pts, fStart, st.showBelow), la = signArc(pts, lStart, st.showBelow);
      focusArc.setAttribute('d', fa.above); focusGlow.setAttribute('d', fa.above); focusBelow.setAttribute('d', fa.below);
      lagnaOuter.setAttribute('d', la.above + la.below); lagnaInner.setAttribute('d', la.above + la.below);
      const ft = signTarget(pts, fStart, st.showBelow);
      const fs = U.SIGNS[focus.idx], ls = U.SIGNS[focus.lagnaIdx];
      const same = focus.idx === focus.lagnaIdx;
      placeLabel(focusLabel, `${fs.glyph}${U.VS} ${fs.name.toUpperCase()}${same ? ' ↑' : ''}${ft.hidden ? ' (below)' : ''}`, ft, 1);
      lagnaLabel.g.style.display = same ? 'none' : '';
      if (!same) {
        const lt = signTarget(pts, lStart, st.showBelow);
        placeLabel(lagnaLabel, `↑ ${ls.name.toUpperCase()}`, lt, -1);
      }
      signGlyphs.forEach((g, i) => g.classList.toggle('is-focus', i === focus.idx));
      const lines = [];
      for (const it of focus.items) {
        const n = nodes.get(it.id);
        if (!n || !n.visible) continue;
        lines.push({ x1: n.x, y1: n.y, x2: ft.x, y2: ft.y, kind: it.kind, tone: it.tone, id: it.id });
      }
      NS.focus.drawInfluenceLines(inflG, lines, 'sky', k);
    }

    function render(frame, st, ctx) {
      heading = st.heading;
      rh = st.showBelow ? RH_WITH_BELOW : RH_FULL;
      const sky = U.skyColors(frame.sunAltitude);
      skyStop0.setAttribute('stop-color', sky.zenith);
      skyStop1.setAttribute('stop-color', sky.horizon);
      skyGrad.setAttribute('r', String(rh));
      skyDisc.setAttribute('r', String(rh));
      clipCircle.setAttribute('r', String(rh));
      horizon.setAttribute('r', String(rh));
      earth.style.display = st.showBelow ? '' : 'none';
      earthLabel.style.display = st.showBelow ? '' : 'none';
      earthLabel.setAttribute('y', String(rh + (RMAX - rh) * 0.55));
      earthLabel.setAttribute('font-size', f1(9 * k));
      ring30.setAttribute('r', f1(rh * 60 / 90));
      ring60.setAttribute('r', f1(rh * 30 / 90));
      altLabel30.setAttribute('y', f1(-rh * 60 / 90 - 3)); altLabel30.setAttribute('x', '3');
      altLabel60.setAttribute('y', f1(-rh * 30 / 90 - 3)); altLabel60.setAttribute('x', '3');
      altLabel30.setAttribute('font-size', f1(8 * k)); altLabel60.setAttribute('font-size', f1(8 * k));
      cardinals.forEach((c, i) => c.t.setAttribute('font-size', f1((i < 4 ? 13 : 9) * Math.min(k, 1.6))));
      lastHeadingTicks = rh === lastRh ? lastHeadingTicks : null;
      lastRh = rh;
      drawRim();

      const sun = frame.bodies[0];
      const sp = project(sun.azimuth, Math.max(sun.altitude, -8));
      sunGlow.setAttribute('cx', f1(sp.x)); sunGlow.setAttribute('cy', f1(sp.y));
      sunGlow.setAttribute('r', f1(rh * 0.75));
      const glow = sun.altitude > -10 ? U.clamp(1 - Math.abs(sun.altitude - 2) / 30, 0.25, 1) : 0;
      sunGlow.style.opacity = String(glow);
      svg.classList.toggle('is-day', frame.sunAltitude > -2);

      drawEcliptic(frame, st.showBelow, ctx.natal, frame.ayanamsa, st.zodiac);
      const selId = st.selected ? st.selected.id : null;
      layoutStars(frame, st.showBelow, selId);
      layoutBodies(frame, st.showBelow, selId);
      layoutAsc(frame, frame.ayanamsa, st.zodiac);
      if (ctx.focus) drawFocus(frame, st, ctx.focus);
      nodes.forEach((n) => {
        n.g.classList.toggle('is-selected', n.id === selId);
        n.g.classList.toggle('is-highlight', !!st.highlight && st.highlight.includes(n.id));
      });
      updateOrder(frame);
      if (ctx.updateLabels) updateAria(st.zodiac);
    }
    let lastRh = null;

    function updateAria(zodiac) {
      nodes.forEach((n) => {
        if (!n.visible || !n.data) return;
        const d = n.data;
        let label;
        if (n.kind === 'body') label = `${d.id}: ${U.wherePhrase(d.azimuth, d.altitude)}, in ${d.sign} ${Math.floor(d.degreeInSign)}°`;
        else if (n.kind === 'star') label = `${d.name}${d.yogataraOf !== null ? `, yogatara of nakshatra ${d.yogataraOf + 1}` : ''}: ${U.wherePhrase(d.azimuth, d.altitude)}`;
        else label = `Ascendant: ${d.sign} is rising in the ${U.dir8(d.azimuth)}`;
        n.g.setAttribute('aria-label', label);
      });
      svg.setAttribute('aria-label', `Sky compass over Karachi, ${zodiac} zodiac`);
    }

    function measure() {
      const w = svg.getBoundingClientRect().width || 600;
      k = U.clamp(660 / w, 0.9, 2.4);
      svg.style.setProperty('--k', String(k));
      lastHeadingTicks = null;
    }

    /* interactions */
    function objFromEvent(e) {
      const g = e.target.closest && e.target.closest('.obj');
      return g ? nodes.get(g.getAttribute('data-id')) : null;
    }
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
        e.preventDefault();
        e.stopPropagation();
        const i = order.indexOf(focusId);
        const next = order[(i + keys[e.key] + order.length) % order.length];
        const n = nodes.get(next);
        if (n) { focusId = next; n.g.focus({ preventScroll: true }); }
      } else if (e.key === 'Escape') {
        api.onSelect(null);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        const n = nodes.get(focusId);
        if (n) api.onSelect({ kind: n.kind, id: n.id });
      }
    });

    let dragging = false, dragMoved = false, dragStart = 0, headingStart = 0, pid = null;
    const angleOf = (e) => {
      const r = svg.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      return Math.atan2(dx, -dy) / DEG;
    };
    svg.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      dragging = true; dragMoved = false; pid = e.pointerId;
      dragStart = angleOf(e); headingStart = heading;
    });
    svg.addEventListener('pointermove', (e) => {
      if (!dragging || e.pointerId !== pid) return;
      let delta = angleOf(e) - dragStart;
      if (delta > 180) delta -= 360; if (delta < -180) delta += 360;
      if (!dragMoved && Math.abs(delta) > 2) { dragMoved = true; svg.setPointerCapture(pid); svg.classList.add('is-dragging'); }
      if (dragMoved) api.onRotate(U.norm360(headingStart + delta));
    });
    const end = (e) => {
      if (!dragging || e.pointerId !== pid) return;
      dragging = false;
      svg.classList.remove('is-dragging');
      setTimeout(() => { dragMoved = false; }, 0);
    };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);

    NS.focus.ensureMarkers(svg, 'sky');
    host.appendChild(svg);
    measure();
    new ResizeObserver(() => { measure(); api.onResize(); }).observe(svg);

    return {
      el: svg,
      render,
      setVisible(v) { svg.style.display = v ? '' : 'none'; },
      focusObject(id) { const n = nodes.get(id); if (n && n.visible) { focusId = id; n.g.focus({ preventScroll: true }); } },
      getAnchor(id) { const n = nodes.get(id); if (!n || !n.visible) return null; return { x: n.x, y: n.y }; },
    };
  }

  NS.createSky = createSky;
})(window.HYS = window.HYS || {});
