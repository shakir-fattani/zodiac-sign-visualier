/* The sign in focus: who occupies it, who aspects it (Vedic drishti or Western sign aspects),
   the overall tone, and the next time a slow planet enters it. Pure maths + small DOM builders. */
(function (NS) {
  'use strict';
  const U = NS.util;
  const E = U.E;

  // Traditional natures: + supportive, − challenging, 0 mixed. Outer planets aren't in the traditional rule: mixed.
  const NATURE = Object.freeze({ Jupiter: 1, Venus: 1, Saturn: -1, Mars: -1, Rahu: -1, Ketu: -1, Sun: 0, Moon: 0, Mercury: 0, Uranus: 0, Neptune: 0, Pluto: 0 });
  const THEME = Object.freeze({
    Sun: 'confidence and visibility', Moon: 'moods and feelings', Mercury: 'talk, plans and paperwork', Venus: 'love, ease and pleasure',
    Mars: 'drive, heat and friction', Jupiter: 'growth, luck and good counsel', Saturn: 'pressure, delays and discipline',
    Uranus: 'sudden change', Neptune: 'dreams and fog', Pluto: 'deep transformation', Rahu: 'hunger, obsession and disruption', Ketu: 'detachment and letting go',
  });
  const VEDIC_GRAHAS = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];
  const VEDIC_SPECIAL = Object.freeze({ Mars: [4, 8], Jupiter: [5, 9], Saturn: [3, 10], Rahu: [5, 9], Ketu: [5, 9] });
  const WESTERN_BODIES = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
  const WESTERN = Object.freeze({ 3: 'sextile', 11: 'sextile', 4: 'square', 10: 'square', 5: 'trine', 9: 'trine', 7: 'opposition' });
  const ASPECT_MOD = Object.freeze({ sextile: 0.5, trine: 0.5, square: -0.5, opposition: -0.5 });
  const ASPECT_WEIGHT = 0.75;
  const TONES = Object.freeze({
    supportive: { label: 'Supportive', icon: '▲', sign: '+' },
    mixed: { label: 'Mixed', icon: '◆', sign: '±' },
    challenging: { label: 'Challenging', icon: '▼', sign: '−' },
  });

  const ordinal = (n) => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
  /** Count signs inclusively from the planet's sign: same sign = 1st, next = 2nd, … */
  const nthFrom = (fromIdx, toIdx) => ((toIdx - fromIdx + 12) % 12) + 1;
  const toneOf = (score) => (score > 0.2 ? 'supportive' : score < -0.2 ? 'challenging' : 'mixed');

  /**
   * @param {{bodies: Array<{id: string, sign: string}>}} frame bodies in the chosen zodiac
   * @param {number} focusIdx 0..11
   * @param {'vedic'|'western'} method
   */
  function influences(frame, focusIdx, method) {
    const sign = U.SIGNS[focusIdx].name;
    const items = [];
    for (const b of frame.bodies) {
      const fromIdx = U.SIGN_INDEX[b.sign];
      const nth = nthFrom(fromIdx, focusIdx);
      const nature = NATURE[b.id];
      if (nth === 1) {
        const tone = toneOf(nature);
        items.push({
          id: b.id, kind: 'occupy', nth, from: b.sign, score: nature, weight: 1, tone,
          title: method === 'western' ? `${b.id} is in ${sign} (conjunction)` : `${b.id} is in ${sign}`,
          detail: `Brings ${THEME[b.id]}.${nature === 0 && ['Uranus', 'Neptune', 'Pluto'].includes(b.id) ? ' Modern planets are read as mixed.' : ''}`,
        });
        continue;
      }
      if (method === 'vedic') {
        if (!VEDIC_GRAHAS.includes(b.id)) continue;
        const aspects = [7, ...(VEDIC_SPECIAL[b.id] || [])];
        if (!aspects.includes(nth)) continue;
        const special = nth !== 7;
        items.push({
          id: b.id, kind: 'aspect', nth, from: b.sign, aspect: `${ordinal(nth)} drishti`, score: nature, weight: ASPECT_WEIGHT, tone: toneOf(nature),
          title: `${b.id} in ${b.sign} casts its ${ordinal(nth)}-sign glance (drishti) on ${sign}`,
          detail: `${special ? `A special aspect only ${b.id} has. ` : 'Every planet looks at the 7th sign from itself. '}Brings ${THEME[b.id]}.`,
        });
      } else {
        if (!WESTERN_BODIES.includes(b.id)) continue;
        const aspect = WESTERN[nth];
        if (!aspect) continue;
        const score = nature + ASPECT_MOD[aspect];
        const soft = ASPECT_MOD[aspect] > 0;
        items.push({
          id: b.id, kind: 'aspect', nth, from: b.sign, aspect, score, weight: ASPECT_WEIGHT, tone: toneOf(score),
          title: `${b.id} in ${b.sign} makes ${aspect === 'opposition' ? 'an' : 'a'} ${aspect} to ${sign}`,
          detail: `The ${aspect} ${soft ? 'softens' : 'sharpens'} its ${THEME[b.id]}.`,
        });
      }
    }
    const total = items.reduce((sum, it) => sum + it.score * it.weight, 0);
    const tone = items.length === 0 ? 'mixed' : total > 0.5 ? 'supportive' : total < -0.5 ? 'challenging' : 'mixed';
    const sup = items.filter((i) => i.tone === 'supportive').length;
    const ch = items.filter((i) => i.tone === 'challenging').length;
    const n = (c, w) => (c === 0 ? `no ${w}` : `${c} ${w}`);
    let summary;
    if (items.length === 0) summary = `Quiet: no planet is in ${sign} or aspecting it right now.`;
    else if (tone === 'supportive') summary = `A good stretch for ${sign}: ${n(sup, 'supportive')} vs ${n(ch, 'challenging')} influences.`;
    else if (tone === 'challenging') summary = `A testing stretch for ${sign}: ${n(ch, 'challenging')} vs ${n(sup, 'supportive')} influences.`;
    else summary = `A mixed picture for ${sign}: ${n(sup, 'supportive')}, ${n(ch, 'challenging')} and ${n(items.length - sup - ch, 'mixed')} influences.`;
    return { focusIdx, sign, method, items, total, tone, summary, quiet: items.length === 0 };
  }

  /* ── when do slow planets enter the focused sign? (lanes, cached per body/zodiac/sign) ── */
  const entryCache = new Map();
  function entries(body, zodiac, signIdx) {
    const key = `${body}|${zodiac}|${signIdx}`;
    if (entryCache.has(key)) return entryCache.get(key);
    const segs = E.lanes(body, E.bounds.minMs, E.bounds.maxMs, 1400, zodiac);
    const out = [];
    for (let i = 1; i < segs.length; i += 1) {
      if (segs[i].signIndex !== signIdx || segs[i - 1].signIndex === signIdx) continue;
      const t = segs[i].startMs;
      // ≤ 40-day windows make the engine refine sign boundaries to the minute
      const fine = E.lanes(body, Math.max(E.bounds.minMs, t - 19 * E.MS.day), Math.min(E.bounds.maxMs, t + 19 * E.MS.day), 120, zodiac);
      const hit = fine.find((f, j) => j > 0 && f.signIndex === signIdx && fine[j - 1].signIndex !== signIdx);
      out.push(hit ? hit.startMs : t);
    }
    entryCache.set(key, out);
    return out;
  }
  const nextEntry = (body, zodiac, signIdx, ms) => entries(body, zodiac, signIdx).find((t) => t > ms + E.MS.hour) || null;

  /* ── DOM ─────────────────────────────────────────────────────── */
  function h(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function toneTag(tone) {
    const t = TONES[tone];
    const s = h('span', `tone tone--${tone}`);
    s.append(h('span', 'tone__icon', t.icon), h('span', 'tone__label', t.label));
    return s;
  }

  function buildPicker(root, onPick) {
    const btns = U.SIGNS.map((s, i) => {
      const b = h('button', 'pick-sign');
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.dataset.idx = String(i);
      b.append(h('span', 'pick-sign__glyph', s.glyph + U.VS), h('span', 'pick-sign__name', s.name.slice(0, 3)), h('span', 'pick-sign__mark'));
      b.addEventListener('click', () => onPick(i));
      return b;
    });
    root.replaceChildren(...btns);
  }
  function syncPicker(root, focusIdx, mineIdx, lagnaIdx, zodiac) {
    root.querySelectorAll('.pick-sign').forEach((b) => {
      const i = +b.dataset.idx;
      const on = i === focusIdx;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
      b.classList.toggle('is-mine', i === mineIdx);
      b.classList.toggle('is-lagna', i === lagnaIdx);
      const marks = [i === mineIdx ? '★' : '', i === lagnaIdx ? '↑' : ''].join('');
      b.querySelector('.pick-sign__mark').textContent = marks;
      const extra = [i === mineIdx ? (zodiac === 'sidereal' ? 'your Rashi (Moon sign)' : 'your Sun sign') : '', i === lagnaIdx ? (zodiac === 'sidereal' ? 'your Lagna' : 'your Rising sign') : ''].filter(Boolean).join(', ');
      b.setAttribute('aria-label', `${U.SIGNS[i].name}${extra ? `, ${extra}` : ''}`);
    });
    // keep the chosen sign visible when the picker scrolls sideways on phones (no page scroll)
    const on = root.querySelector('[aria-checked="true"]');
    if (on && root.scrollWidth > root.clientWidth) root.scrollLeft = Math.max(0, on.offsetLeft - root.clientWidth / 2 + on.offsetWidth / 2);
  }

  let lastCardKey = '';
  /** Renders the "How <sign> is affected right now" card and the compass badge. */
  function renderCard(els, inf, ctx) {
    const key = JSON.stringify([inf.focusIdx, inf.method, inf.tone, inf.items.map((i) => [i.id, i.kind, i.nth, i.tone]), ctx.nextJup, ctx.nextSat, ctx.role]);
    if (key === lastCardKey) return;
    lastCardKey = key;
    const s = U.SIGNS[inf.focusIdx];
    els.title.textContent = `How ${s.name} is affected right now`;
    els.role.textContent = ctx.role;
    els.overall.replaceChildren(toneTag(inf.tone), h('span', 'affect__summary', inf.summary));
    els.overall.dataset.tone = inf.tone;
    const frag = document.createDocumentFragment();
    const groups = [['occupy', `In ${s.name} now`], ['aspect', inf.method === 'vedic' ? 'Looking at it (Vedic drishti)' : 'Aspecting it (Western sign aspects)']];
    for (const [kind, label] of groups) {
      const list = inf.items.filter((i) => i.kind === kind);
      const sec = h('div', 'affect__group');
      const head = h('p', 'affect__k');
      head.append(h('span', `line-key line-key--${kind}`), document.createTextNode(label));
      sec.appendChild(head);
      if (!list.length) { sec.appendChild(h('p', 'affect__empty', kind === 'occupy' ? 'No planets here at this moment.' : 'No planet aspects it at this moment.')); frag.appendChild(sec); continue; }
      const ul = h('ul', 'affect__list');
      list.forEach((it) => {
        const li = h('li', 'affect__item');
        const g = h('span', 'affect__glyph', U.BODIES[it.id].glyph + U.VS);
        g.style.setProperty('--glyph-bg', U.BODIES[it.id].color);
        g.style.color = U.inkFor(U.BODIES[it.id].color);
        const body = h('span', 'affect__body');
        body.append(h('span', 'affect__what', it.title), h('span', 'affect__detail', it.detail));
        li.append(g, body, toneTag(it.tone));
        ul.appendChild(li);
      });
      sec.appendChild(ul);
      frag.appendChild(sec);
    }
    els.lists.replaceChildren(frag);
    // badge on the compass
    const occ = inf.items.filter((i) => i.kind === 'occupy').map((i) => i.id);
    els.badgeSign.textContent = `${s.glyph}${U.VS} ${s.name}`;
    els.badgeRole.textContent = ctx.roleShort;
    els.badgeNow.textContent = occ.length ? `In ${s.name} now: ${occ.join(', ')}` : `In ${s.name} now: no planets`;
    els.badgeTone.replaceChildren(toneTag(inf.tone));
    els.badge.dataset.tone = inf.tone;
  }

  /* ── SVG: arrow markers + influence lines, shared by the sky compass and the astrolabe ── */
  const SVGNS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs, parent) {
    const n = document.createElementNS(SVGNS, tag);
    if (attrs) for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function ensureMarkers(svg, prefix) {
    let defs = svg.querySelector('defs');
    if (!defs) { defs = svgEl('defs'); svg.insertBefore(defs, svg.firstChild); }
    for (const tone of Object.keys(TONES)) {
      const m = svgEl('marker', { id: `${prefix}-arrow-${tone}`, viewBox: '0 0 10 10', refX: '8', refY: '5', markerWidth: '6', markerHeight: '6', orient: 'auto-start-reverse', markerUnits: 'strokeWidth' }, defs);
      svgEl('path', { d: 'M0,0L10,5L0,10Z', class: `arrow arrow--${tone}` }, m);
    }
  }
  const r1 = (v) => Math.round(v * 10) / 10;
  /** lines: [{x1, y1, x2, y2, kind: 'occupy'|'aspect', tone, id}] */
  function drawInfluenceLines(group, lines, prefix, scale) {
    while (group.childNodes.length < lines.length) {
      const g = svgEl('g', null, group);
      svgEl('line', null, g);
      svgEl('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central' }, g);
    }
    group.childNodes.forEach((g, i) => {
      const L = lines[i];
      if (!L) { g.style.display = 'none'; return; }
      g.style.display = '';
      g.setAttribute('class', `infl infl--${L.kind} infl--${L.tone}`);
      const dx = L.x2 - L.x1, dy = L.y2 - L.y1, len = Math.hypot(dx, dy) || 1;
      const cut = Math.min(len * 0.3, 9 * scale);
      const line = g.firstChild, text = g.lastChild;
      line.setAttribute('x1', r1(L.x1)); line.setAttribute('y1', r1(L.y1));
      line.setAttribute('x2', r1(L.x2 - dx / len * cut)); line.setAttribute('y2', r1(L.y2 - dy / len * cut));
      line.setAttribute('marker-end', `url(#${prefix}-arrow-${L.tone})`);
      line.style.strokeWidth = String(r1(2 * Math.min(scale, 1.8)));
      text.setAttribute('x', r1(L.x1 + dx * 0.42)); text.setAttribute('y', r1(L.y1 + dy * 0.42));
      text.setAttribute('font-size', r1(11 * Math.min(scale, 1.8)));
      text.textContent = TONES[L.tone].sign;
      text.style.display = len > 40 * Math.min(scale, 1.8) ? '' : 'none';
    });
  }

  NS.focus = Object.freeze({ influences, entries, nextEntry, buildPicker, syncPicker, renderCard, TONES, nthFrom, ensureMarkers, drawInfluenceLines });
})(window.HYS = window.HYS || {});
