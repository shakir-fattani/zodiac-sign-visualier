/* Horizon Thread — Round 3 */
(function () {
  const E = window.SkyEngine;
  const SF = window.SignFocus;
  const bounds = E.bounds;
  const MS = E.MS;
  const ZOOM = E.zoomLevels;
  const FE = '\uFE0E';
  const GFONT = '"Segoe UI Symbol", "Noto Sans Symbols 2", "Apple Symbols", sans-serif';
  const SIGN_NAMES = SF.SIGN_NAMES;

  const signRaw = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];
  const SIGN_GLYPH = signRaw.map((g) => g + FE);
  const SIGN_COLOR = [
    '#c45c4a', '#c9955c', '#6a9e6e', '#5a9ab0', '#d4b84a', '#a89272',
    '#c97a8a', '#7a5cbf', '#e09a3a', '#6b7a8a', '#4aa8d8', '#8a7ac8',
  ];
  const planetRaw = {
    Sun: '☉', Moon: '☽', Mercury: '☿', Venus: '♀', Mars: '♂', Jupiter: '♃',
    Saturn: '♄', Uranus: '♅', Neptune: '♆', Pluto: '♇', Rahu: '☊', Ketu: '☋',
  };
  const PLANET_GLYPH = Object.fromEntries(Object.entries(planetRaw).map(([k, v]) => [k, v + FE]));
  const LANE_BODIES = [
    'Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn',
    'Uranus', 'Neptune', 'Pluto', 'Rahu', 'Ketu',
  ];
  const SPEED_MS = { minute: MS.minute, hour: MS.hour, day: MS.day, month: MS.month };
  const TODAY = Math.min(Math.max(Date.now(), bounds.minMs), bounds.maxMs);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const natal = {
    sunTropical: SF.parseSignIndex(E.person.western.sun),
    moonSidereal: SF.parseSignIndex(E.person.vedic.rashi),
    risingTropical: SF.parseSignIndex(E.person.western.rising),
    lagnaSidereal: SF.parseSignIndex(E.person.vedic.lagna),
  };

  const fiveY = ZOOM.find((z) => z.id === '5y') || ZOOM[2];

  const state = {
    ms: TODAY,
    view: clampView({ startMs: TODAY - fiveY.spanMs * 0.35, spanMs: fiveY.spanMs }),
    zodiac: 'sidereal',
    viewMode: 'sky',
    showBelow: true,
    dragHeading: 0,
    playing: 0,
    speedKey: 'day',
    selected: null,
    focusOverride: null,
  };

  const laneCache = new Map();
  let lanesBuiltKey = '';
  let lanesJob = 0;
  let tickKey = '';
  let rafPending = false;
  let pendingMs = null;
  let lastFrame = null;
  let inertiaVel = 0;
  let inertiaId = null;

  const $ = (id) => document.getElementById(id);
  const compass = $('compass');
  const cctx = compass.getContext('2d');
  const ticksCanvas = $('ticks-canvas');
  const tctx = ticksCanvas.getContext('2d');
  const lanesRoot = $('lanes');

  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  function clampSpan(span) {
    const total = bounds.maxMs - bounds.minMs;
    const minSpan = ZOOM[ZOOM.length - 1].spanMs;
    return clamp(span, Math.min(minSpan, total), total);
  }

  function clampView(view) {
    const spanMs = clampSpan(view.spanMs);
    return { spanMs, startMs: clamp(view.startMs, bounds.minMs, bounds.maxMs - spanMs) };
  }

  function timeToX(t, w) {
    return ((t - state.view.startMs) / state.view.spanMs) * w;
  }

  function xToTime(x, w) {
    return state.view.startMs + (x / w) * state.view.spanMs;
  }

  function nearestLevelIndex(spanMs) {
    let best = 0;
    ZOOM.forEach((lvl, i) => {
      const b = ZOOM[best];
      if (Math.abs(Math.log(lvl.spanMs / spanMs)) < Math.abs(Math.log(b.spanMs / spanMs))) best = i;
    });
    return best;
  }

  function steppedLevel(spanMs, dir) {
    return ZOOM[clamp(nearestLevelIndex(spanMs) + dir, 0, ZOOM.length - 1)];
  }

  function invalidateLanes() {
    lanesBuiltKey = '';
    tickKey = '';
  }

  function zoomAround(spanMs, anchorMs) {
    const fraction = (anchorMs - state.view.startMs) / state.view.spanMs;
    state.view = clampView({ spanMs: clampSpan(spanMs), startMs: anchorMs - fraction * clampSpan(spanMs) });
    invalidateLanes();
  }

  function panBy(delta) {
    state.view = clampView({ ...state.view, startMs: state.view.startMs + delta });
    invalidateLanes();
  }

  function snapToDay(ms) {
    return clamp(E.birthMs + Math.round((ms - E.birthMs) / MS.day) * MS.day, bounds.minMs, bounds.maxMs);
  }

  function norm360(d) {
    return ((d % 360) + 360) % 360;
  }

  function defaultFocus() {
    return state.zodiac === 'sidereal' ? natal.moonSidereal : natal.sunTropical;
  }

  function focusSignIndex() {
    return state.focusOverride ?? defaultFocus();
  }

  function natalSignIndex() {
    return state.zodiac === 'sidereal' ? natal.lagnaSidereal : natal.risingTropical;
  }

  function lagnaSignNow(frame) {
    const asc = state.zodiac === 'sidereal'
      ? frame.ascendant.tropical - frame.ayanamsa
      : frame.ascendant.tropical;
    return Math.floor(norm360(asc) / 30) % 12;
  }

  function azToXY(azDeg, altDeg, R) {
    const r = R * ((90 - altDeg) / 90);
    const rad = ((azDeg - state.dragHeading) * Math.PI) / 180;
    return { x: -Math.sin(rad) * r, y: -Math.cos(rad) * r, r };
  }

  function wheelAngle(lon, asc) {
    return norm360(180 - (lon - asc));
  }

  function polar(cx, cy, rad, angDeg) {
    const a = (angDeg * Math.PI) / 180;
    return { x: cx + rad * Math.cos(a), y: cy - rad * Math.sin(a) };
  }

  function lonSignIdx(lon) {
    return Math.floor(norm360(lon) / 30) % 12;
  }

  function skyColors(twilight) {
    const m = {
      day: ['#5eb0e8', '#a8d4f0'], civil: ['#4a7aa8', '#d48a5c'], nautical: ['#2a4a78', '#5a3a68'],
      astronomical: ['#141c30', '#1a2840'], night: ['#0a0e18', '#121820'],
    };
    return m[twilight] || m.night;
  }

  function isDaySky(twilight) {
    return twilight === 'day' || twilight === 'civil';
  }

  function setLabelStyle(ctx, twilight) {
    if (isDaySky(twilight)) {
      ctx.fillStyle = '#0e2238';
      ctx.strokeStyle = 'rgb(255 255 255 / 88%)';
    } else {
      ctx.fillStyle = '#f2ebe3';
      ctx.strokeStyle = 'rgb(0 0 0 / 45%)';
    }
    ctx.lineWidth = 3;
  }

  function labelText(ctx, text, x, y) {
    ctx.strokeText(text, x, y);
    ctx.fillText(text, x, y);
  }

  function cardinal(az) {
    const h = norm360(az);
    if (h < 22.5 || h >= 337.5) return 'north';
    if (h < 67.5) return 'north-east';
    if (h < 112.5) return 'east';
    if (h < 157.5) return 'south-east';
    if (h < 202.5) return 'south';
    if (h < 247.5) return 'south-west';
    if (h < 292.5) return 'west';
    return 'north-west';
  }

  function altPhrase(alt, az) {
    if (alt < 0) return 'below the horizon';
    if (alt < 15) return `low in the ${cardinal(az)}, ${Math.round(alt)}° up`;
    if (alt < 45) return `mid-sky, ${Math.round(alt)}° up`;
    return `high overhead, ${Math.round(alt)}° up`;
  }

  function formatDate(ms) {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: E.zone,
      dateStyle: 'medium',
      timeStyle: state.view.spanMs <= MS.day ? 'short' : undefined,
    }).format(ms);
  }

  function msAtAge(years) {
    let lo = E.birthMs;
    let hi = bounds.maxMs;
    let steps = 0;
    while (hi - lo > MS.hour && steps < 64) {
      const mid = (lo + hi) >> 1;
      if (E.age(mid).years < years) lo = mid;
      else hi = mid;
      steps += 1;
    }
    return snapToDay(hi);
  }

  function nextBirthdayMs(fromMs) {
    const birth = new Date(E.birthMs);
    const cur = new Date(fromMs);
    let y = cur.getUTCFullYear();
    let cand = Date.UTC(y, birth.getUTCMonth(), birth.getUTCDate());
    if (cand <= fromMs) cand = Date.UTC(y + 1, birth.getUTCMonth(), birth.getUTCDate());
    return clamp(snapToDay(cand), bounds.minMs, bounds.maxMs);
  }

  function jumpTo(ms, center) {
    state.playing = 0;
    updatePlayUi();
    if (center) {
      const span = state.view.spanMs;
      state.view = clampView({ spanMs: span, startMs: ms - span * 0.5 });
      invalidateLanes();
    }
    scheduleRender(snapToDay(ms));
  }

  function jupiterSignAt(ms) {
    const b = E.frame(ms, { zodiac: state.zodiac }).bodies.find((x) => x.id === 'Jupiter');
    return SIGN_NAMES.indexOf(b?.sign ?? '');
  }

  function jumpNextJupiterInSign() {
    const btn = $('jump-jupiter-sign');
    const target = focusSignIndex();
    const btnLabel = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Searching…';
    const from = state.ms + MS.day;
    let coarse = null;
    for (let t = from; t < bounds.maxMs; t += 14 * MS.day) {
      if (jupiterSignAt(t) === target) {
        coarse = t;
        break;
      }
    }
    const done = (found) => {
      btn.disabled = false;
      btn.textContent = btnLabel;
      if (found != null) jumpTo(snapToDay(found), true);
    };
    if (!coarse) {
      done(null);
      return;
    }
    requestAnimationFrame(() => {
      let lo = coarse - 14 * MS.day;
      let hi = coarse;
      for (let i = 0; i < 24; i += 1) {
        const mid = (lo + hi) >> 1;
        if (jupiterSignAt(mid) === target) hi = mid;
        else lo = mid + MS.day;
      }
      done(hi);
    });
  }

  function fillIdentity() {
    $('identity-plain').textContent = 'Drag the knob forward — watch your sign and its aspects change.';
    const p = E.person;
    $('identity-western').innerHTML = [
      chip('Sun', p.western.sun),
      chip('Rashi', p.vedic.rashi),
      chip('Rising', p.western.rising),
    ].join('');
    const inp = $('jump-date');
    const b = new Date(E.birthMs);
    inp.min = b.toISOString().slice(0, 10);
    inp.max = new Date(bounds.maxMs).toISOString().slice(0, 10);
    inp.value = new Date(TODAY).toISOString().slice(0, 10);
  }

  function chip(label, value) {
    return `<span class="chip chip--highlight"><strong>${label}</strong> ${value}</span>`;
  }

  function lanes(body, start, end, samples) {
    const key = `${body}|${start}|${end}|${samples}|${state.zodiac}`;
    if (laneCache.has(key)) return laneCache.get(key);
    const data = E.lanes(body, start, end, samples, state.zodiac);
    laneCache.set(key, data);
    if (laneCache.size > 160) laneCache.clear();
    return data;
  }

  function scheduleRender(ms) {
    state.ms = clamp(ms, bounds.minMs, bounds.maxMs);
    pendingMs = state.ms;
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      state.ms = pendingMs ?? state.ms;
      pendingMs = null;
      const frame = E.frame(state.ms, { zodiac: state.zodiac, eclipticStepDeg: 5 });
      lastFrame = frame;
      drawCompass(frame);
      drawTimelineFast();
      queueLanesBuild();
      updateChrome(frame);
    });
  }

  function drawInfluenceLines(ctx, frame, cx, cy, R, mode) {
    const focus = focusSignIndex();
    const data = SF.analyseInfluences(frame.bodies, focus);
    if (!data.all.length) return;

    let tx;
    let ty;
    if (mode === 'sky') {
      const pts = frame.ecliptic.points.filter((pt) => lonSignIdx(pt.longitude) === focus);
      if (!pts.length) return;
      const acc = pts.reduce((a, pt) => {
        const p = azToXY(pt.position.azimuth, pt.position.altitude, R);
        return { x: a.x + p.x, y: a.y + p.y, n: a.n + 1 };
      }, { x: 0, y: 0, n: 0 });
      tx = cx + acc.x / acc.n;
      ty = cy + acc.y / acc.n;
    } else {
      const ascLon = state.zodiac === 'sidereal'
        ? frame.ascendant.tropical - frame.ayanamsa
        : frame.ascendant.tropical;
      const p = polar(cx, cy, R * 0.62, wheelAngle(focus * 30 + 15, ascLon));
      tx = p.x;
      ty = p.y;
    }

    data.all.forEach((inf) => {
      const b = frame.bodies.find((x) => x.id === inf.id);
      if (!b) return;
      let fx;
      let fy;
      if (mode === 'sky') {
        if (b.altitude < 0 && !state.showBelow) return;
        const p = azToXY(b.azimuth, b.altitude, R);
        fx = cx + p.x;
        fy = cy + p.y;
      } else {
        const ascLon = state.zodiac === 'sidereal' ? frame.ascendant.tropical - frame.ayanamsa : frame.ascendant.tropical;
        const lon = state.zodiac === 'sidereal' ? b.sidereal : b.tropical;
        const p = polar(cx, cy, R * 0.52, wheelAngle(lon, ascLon));
        fx = p.x;
        fy = p.y;
      }
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(tx, ty);
      ctx.strokeStyle = inf.tone === 'supportive' ? '#1d6b4d' : inf.tone === 'challenging' ? '#8b3a3a' : '#5a5a20';
      ctx.lineWidth = inf.kind === 'occupy' ? 2.5 : 1.5;
      ctx.setLineDash(inf.kind === 'occupy' ? [] : [5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    });
  }

  function drawSkyFocus(ctx, frame, cx, cy, R) {
    const focus = focusSignIndex();
    const tw = frame.twilight;
    const focusPts = frame.ecliptic.points
      .filter((pt) => (pt.position.altitude >= 0 || state.showBelow) && lonSignIdx(pt.longitude) === focus)
      .map((pt) => ({ ...azToXY(pt.position.azimuth, pt.position.altitude, R), lon: pt.longitude }));
    if (focusPts.length > 1) {
      ctx.strokeStyle = isDaySky(tw) ? 'rgb(29 107 77 / 85%)' : 'rgb(120 255 180 / 75%)';
      ctx.lineWidth = 5;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      focusPts.forEach((p, i) => {
        if (i === 0) ctx.moveTo(cx + p.x, cy + p.y);
        else ctx.lineTo(cx + p.x, cy + p.y);
      });
      ctx.stroke();
      ctx.shadowBlur = 0;
      const mid = focusPts[Math.floor(focusPts.length / 2)];
      ctx.font = '600 11px sans-serif';
      setLabelStyle(ctx, tw);
      labelText(ctx, SIGN_NAMES[focus], cx + mid.x, cy + mid.y - 10);
    }
  }

  function drawSky(ctx, frame, cx, cy, R) {
    const [top, bot] = skyColors(frame.twilight);
    const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
    grd.addColorStop(0, top);
    grd.addColorStop(1, bot);
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = isDaySky(frame.twilight) ? 'rgb(20 40 60 / 20%)' : 'rgb(255 255 255 / 30%)';
    for (let alt = 30; alt < 90; alt += 30) {
      ctx.beginPath();
      ctx.arc(cx, cy, R * ((90 - alt) / 90), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#c9a04a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();

    setLabelStyle(ctx, frame.twilight);
    ctx.font = '600 14px "Source Sans 3", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ['N', 'E', 'S', 'W'].forEach((label, i) => {
      const p = azToXY(i * 90, 0, R);
      labelText(ctx, label, cx + p.x, cy + p.y);
    });

    const eclipticPts = frame.ecliptic.points
      .filter((pt) => pt.position.altitude >= 0 || state.showBelow)
      .map((pt) => azToXY(pt.position.azimuth, pt.position.altitude, R));
    if (eclipticPts.length > 1) {
      ctx.strokeStyle = isDaySky(frame.twilight) ? 'rgb(140 80 20 / 75%)' : 'rgb(255 200 120 / 70%)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      eclipticPts.forEach((p, i) => {
        if (i === 0) ctx.moveTo(cx + p.x, cy + p.y);
        else ctx.lineTo(cx + p.x, cy + p.y);
      });
      ctx.stroke();
    }

    drawSkyFocus(ctx, frame, cx, cy, R);

    ctx.font = `11px ${GFONT}`;
    setLabelStyle(ctx, frame.twilight);
    frame.ecliptic.boundaries.forEach((b) => {
      if (b.position.altitude < 0 && !state.showBelow) return;
      const p = azToXY(b.position.azimuth, b.position.altitude, R);
      const idx = SIGN_NAMES.indexOf(b.sign);
      labelText(ctx, SIGN_GLYPH[idx >= 0 ? idx : 0], cx + p.x, cy + p.y);
    });

    const hits = [];
    frame.stars.forEach((s) => {
      if (s.altitude < 0 && !state.showBelow) return;
      const p = azToXY(s.azimuth, s.altitude, R);
      ctx.fillStyle = s.bright ? (isDaySky(frame.twilight) ? '#1a2030' : '#fff') : 'rgb(60 80 100 / 40%)';
      ctx.beginPath();
      ctx.arc(cx + p.x, cy + p.y, s.bright ? 3.5 : 2, 0, Math.PI * 2);
      ctx.fill();
      hits.push({ id: s.id, type: 'star', x: cx + p.x, y: cy + p.y, data: s });
    });

    frame.bodies.forEach((b) => {
      if (b.altitude < 0 && !state.showBelow) return;
      const p = azToXY(b.azimuth, b.altitude, R);
      ctx.fillStyle = '#fffdf9';
      ctx.strokeStyle = '#1a1612';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx + p.x, cy + p.y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1a1612';
      ctx.font = `14px ${GFONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(PLANET_GLYPH[b.id] || '?', cx + p.x, cy + p.y);
      hits.push({ id: b.id, type: 'body', x: cx + p.x, y: cy + p.y, data: b });
    });
    compass._hits = hits;

    drawInfluenceLines(ctx, frame, cx, cy, R, 'sky');
  }

  function drawAstrolabe(ctx, frame, cx, cy, R) {
    const ascLon = state.zodiac === 'sidereal' ? frame.ascendant.tropical - frame.ayanamsa : frame.ascendant.tropical;
    const mcLon = state.zodiac === 'sidereal' ? frame.midheaven.tropical - frame.ayanamsa : frame.midheaven.tropical;
    const focus = focusSignIndex();
    const lagnaNow = lagnaSignNow(frame);
    const natalRising = natalSignIndex();

    ctx.fillStyle = '#e8dfd2';
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b8986a';
    ctx.lineWidth = 2;
    ctx.stroke();

    for (let i = 0; i < 12; i++) {
      const a0 = wheelAngle(i * 30, ascLon);
      const a1 = wheelAngle(i * 30 + 30, ascLon);
      const isFocus = i === focus;
      const isLagna = i === lagnaNow || i === natalRising;
      ctx.fillStyle = (isFocus ? SIGN_COLOR[i] + 'cc' : SIGN_COLOR[i] + '44');
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R * 0.92, (-a0 * Math.PI) / 180, (-a1 * Math.PI) / 180, true);
      ctx.closePath();
      ctx.fill();
      if (isLagna && !isFocus) {
        ctx.strokeStyle = '#1a5f8c';
        ctx.lineWidth = 3;
        ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      const lp = polar(cx, cy, R * 0.78, wheelAngle(i * 30 + 15, ascLon));
      ctx.fillStyle = '#3a3228';
      ctx.font = `15px ${GFONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(SIGN_GLYPH[i], lp.x, lp.y);
      if (isFocus) {
        ctx.font = '600 9px sans-serif';
        ctx.fillText(SIGN_NAMES[i].slice(0, 3), lp.x, lp.y + 14);
      }
    }

    const hits = [];
    frame.bodies.forEach((b) => {
      const lon = state.zodiac === 'sidereal' ? b.sidereal : b.tropical;
      const p = polar(cx, cy, R * 0.58, wheelAngle(lon, ascLon));
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#6a5a48';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1a1612';
      ctx.font = `14px ${GFONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(PLANET_GLYPH[b.id] || '?', p.x, p.y);
      hits.push({ id: b.id, type: 'body', x: p.x, y: p.y, data: b });
    });
    compass._hits = hits;
    drawInfluenceLines(ctx, frame, cx, cy, R, 'astro');
  }

  function drawCompass(frame) {
    const w = compass.width;
    const cx = w / 2;
    const R = w * 0.44;
    cctx.clearRect(0, 0, w, w);
    if (state.viewMode === 'sky') drawSky(cctx, frame, cx, cx, R);
    else drawAstrolabe(cctx, frame, cx, cx, R);
  }

  function drawTimelineTicks(w) {
    if (ticksCanvas.width !== w) ticksCanvas.width = w;
    const key = `${w}|${state.view.startMs}|${state.view.spanMs}`;
    if (key === tickKey) return;
    tickKey = key;
    tctx.clearRect(0, 0, w, 56);
    const ticks = E.ticks(state.view, w);
    tctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--muted').trim() || '#888';
    tctx.strokeStyle = tctx.fillStyle;
    tctx.font = '10px sans-serif';
    ticks.minor.forEach((t) => {
      const x = timeToX(t, w);
      tctx.beginPath();
      tctx.moveTo(x, 36);
      tctx.lineTo(x, 52);
      tctx.stroke();
    });
    ticks.major.forEach((m) => {
      const x = timeToX(m.t, w);
      tctx.beginPath();
      tctx.moveTo(x, 24);
      tctx.lineTo(x, 52);
      tctx.stroke();
      tctx.textAlign = 'center';
      tctx.fillText(m.label, x, 18);
    });
  }

  function drawTimelineFast() {
    const w = Math.max(280, Math.floor($('timeline').clientWidth));
    drawTimelineTicks(w);
    $('timeline-past').style.width = `${clamp(timeToX(TODAY, w), 0, w)}px`;
    const cursorX = timeToX(state.ms, w);
    $('time-knob').style.left = `${cursorX - 14}px`;
    $('marker-you').style.left = `${cursorX}px`;
    if (TODAY >= state.view.startMs && TODAY <= state.view.startMs + state.view.spanMs) {
      $('marker-today').hidden = false;
      $('marker-today').style.left = `${timeToX(TODAY, w)}px`;
    } else $('marker-today').hidden = true;

    lanesRoot.querySelectorAll('.lane-row').forEach((row) => redrawLaneRow(row, focusSignIndex()));

    const age = E.age(state.ms);
    $('age-readout').textContent = `${age.years}y ${age.months}mo ${age.days}d · day ${age.totalDays}`;
    const slider = $('timeline');
    slider.setAttribute('aria-valuenow', String(Math.round(((state.ms - bounds.minMs) / (bounds.maxMs - bounds.minMs)) * 100)));
    slider.setAttribute('aria-valuetext', `${formatDate(state.ms)} — age ${age.years}y ${age.months}mo ${age.days}d · day ${age.totalDays}`);
    $('zoom-label').textContent = ZOOM[nearestLevelIndex(state.view.spanMs)].id;
  }

  function lanesKey(w) {
    return `${state.view.startMs}|${state.view.spanMs}|${state.zodiac}|${focusSignIndex()}|${w}`;
  }

  function redrawLaneRow(row, focus) {
    const segs = row._laneSegs;
    const cvs = row.querySelector('canvas');
    if (!cvs || !segs) return;
    const w = row._laneW || cvs.width;
    const lctx = cvs.getContext('2d');
    lctx.clearRect(0, 0, w, cvs.height);
    segs.forEach((s) => {
      const x0 = timeToX(s.startMs, w);
      const x1 = timeToX(s.endMs, w);
      if (s.signIndex === focus) {
        for (let stripe = x0; stripe < x1; stripe += 4) lctx.fillRect(stripe, 0, 2, cvs.height);
      } else {
        lctx.fillStyle = SIGN_COLOR[s.signIndex % 12];
        lctx.fillRect(x0, 0, Math.max(1, x1 - x0), cvs.height);
      }
    });
    const x = timeToX(state.ms, w);
    lctx.fillStyle = '#1a1612';
    lctx.fillRect(x - 1, 0, 2, cvs.height);
  }

  function queueLanesBuild() {
    const w = Math.max(280, Math.floor($('timeline').clientWidth));
    const key = lanesKey(w);
    if (key === lanesBuiltKey) return;
    lanesBuiltKey = key;
    const job = ++lanesJob;
    lanesRoot.innerHTML = '<p class="lane-loading">Loading lanes…</p>';
    const samples = Math.min(120, Math.max(60, Math.floor(w / 4)));
    const msPer = state.view.spanMs / samples;
    const bodies = LANE_BODIES.filter((body) => E.laneResolvable(body, msPer));
    let i = 0;

    const step = () => {
      if (job !== lanesJob) return;
      if (i === 0) lanesRoot.innerHTML = '';
      if (i >= bodies.length) {
        drawTimelineFast();
        return;
      }
      const body = bodies[i];
      const row = document.createElement('div');
      row.className = 'lane-row';
      row.innerHTML = `<span class="lane-label" title="${body}">${PLANET_GLYPH[body] || body.slice(0, 2)}</span><div class="lane-track"><canvas class="lane-canvas" width="${w}" height="10"></canvas></div>`;
      const cvs = row.querySelector('canvas');
      const lctx = cvs.getContext('2d');
      const focus = focusSignIndex();
      const segs = lanes(body, state.view.startMs, state.view.startMs + state.view.spanMs, samples);
      row._laneSegs = segs;
      row._laneW = w;
      redrawLaneRow(row, focus);
      lanesRoot.appendChild(row);
      i += 1;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function updateSignPicker() {
    const focus = focusSignIndex();
    document.querySelectorAll('.sign-pick').forEach((btn) => {
      const idx = Number(btn.dataset.sign);
      btn.setAttribute('aria-pressed', String(idx === focus));
    });
  }

  function buildSignPicker() {
    const root = $('sign-picker');
    root.innerHTML = SIGN_NAMES.map((name, i) => {
      const natalMark = i === natal.sunTropical || i === natal.moonSidereal || i === natal.risingTropical || i === natal.lagnaSidereal;
      return `<button type="button" class="sign-pick${natalMark ? ' sign-pick--natal' : ''}" data-sign="${i}" aria-pressed="false" title="${name}">${SIGN_GLYPH[i]}</button>`;
    }).join('');
    root.addEventListener('click', (ev) => {
      const btn = ev.target.closest('.sign-pick');
      if (!btn) return;
      state.focusOverride = Number(btn.dataset.sign);
      invalidateLanes();
      scheduleRender(state.ms);
      updateSignPicker();
    });
  }

  function updateChrome(frame) {
    const focus = focusSignIndex();
    const signName = SIGN_NAMES[focus];
    const inSign = frame.bodies.filter((b) => SIGN_NAMES.indexOf(b.sign) === focus).map((b) => b.id);
    $('in-sign-now').textContent = inSign.length
      ? `In ${signName} now: ${inSign.join(', ')}`
      : `In ${signName} now: (empty)`;

    const data = SF.analyseInfluences(frame.bodies, focus);
    const copy = SF.copyForSign(signName, data);
    $('sign-affect').innerHTML = `<h3>How ${signName} is affected right now</h3>
      <span class="sign-affect__tone sign-affect__tone--${copy.overall}">${copy.toneWord}</span>
      <ul>${copy.lines.map((l) => `<li>${l}</li>`).join('') || '<li>No strong aspects — a quiet spell.</li>'}</ul>`;

    $('meta-moon').textContent = `${Math.round(frame.moon.illuminated * 100)}% lit`;
    const asc = state.zodiac === 'sidereal' ? frame.ascendant.tropical - frame.ayanamsa : frame.ascendant.tropical;
    $('meta-asc').textContent = `${SIGN_NAMES[Math.floor(norm360(asc) / 30) % 12]} ${Math.floor(asc % 30)}°`;

    const future = state.ms > TODAY + MS.hour / 2;
    const past = state.ms < TODAY - MS.hour / 2;
    $('when-readout').textContent = future
      ? `Your future sky · ${formatDate(state.ms)}`
      : past ? `Your past sky · ${formatDate(state.ms)}` : `Your sky now · ${formatDate(state.ms)}`;

    updateSignPicker();
    if (state.selected) showCard(state.selected);
  }

  function showCard(hit) {
    const card = $('detail-card');
    if (!hit) {
      card.hidden = true;
      return;
    }
    const when = formatDate(state.ms);
    let html = `<p class="card-when">On ${when}</p>`;
    if (hit.type === 'body') {
      const b = hit.data;
      html += `<h3>${b.id}</h3>
        <p>${altPhrase(b.altitude, b.azimuth)}</p>
        <p>${b.sign} ${Math.floor(b.degreeInSign)}° · ${b.nakshatra}</p>`;
    } else {
      const s = hit.data;
      html += `<h3>${s.name}</h3><p>${Math.round(s.altitude)}° up · ${cardinal(s.azimuth)}</p>`;
    }
    card.innerHTML = html;
    card.hidden = false;
  }

  function updatePlayUi() {
    const playing = state.playing > 0;
    $('play-pause').classList.toggle('is-playing', playing);
    $('play-icon').textContent = playing ? '❚❚' : '▶';
    $('play-label').textContent = playing ? 'Playing forward…' : 'Play into the future';
  }

  function stopInertia() {
    if (inertiaId) cancelAnimationFrame(inertiaId);
    inertiaId = null;
    inertiaVel = 0;
  }

  function startInertia() {
    if (reducedMotion) {
      scheduleRender(snapToDay(state.ms));
      return;
    }
    stopInertia();
    const step = () => {
      if (Math.abs(inertiaVel) < 0.02) {
        scheduleRender(snapToDay(state.ms));
        stopInertia();
        return;
      }
      inertiaVel *= 0.93;
      scheduleRender(state.ms + inertiaVel * state.view.spanMs);
      inertiaId = requestAnimationFrame(step);
    };
    inertiaId = requestAnimationFrame(step);
  }

  function bindUI() {
    $('view-sky').addEventListener('click', () => setViewMode('sky'));
    $('view-astro').addEventListener('click', () => setViewMode('astro'));
    $('zod-sidereal').addEventListener('click', () => setZodiac('sidereal'));
    $('zod-tropical').addEventListener('click', () => setZodiac('tropical'));
    $('toggle-below').addEventListener('click', (ev) => {
      state.showBelow = !state.showBelow;
      ev.currentTarget.setAttribute('aria-pressed', String(state.showBelow));
      scheduleRender(state.ms);
    });
    $('zoom-in').addEventListener('click', () => {
      zoomAround(steppedLevel(state.view.spanMs, 1).spanMs, state.ms);
      scheduleRender(state.ms);
    });
    $('zoom-out').addEventListener('click', () => {
      zoomAround(steppedLevel(state.view.spanMs, -1).spanMs, state.ms);
      scheduleRender(state.ms);
    });
    $('play-pause').addEventListener('click', () => {
      state.playing = state.playing ? 0 : 1;
      updatePlayUi();
    });
    document.querySelectorAll('.speed-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.speedKey = btn.dataset.speed;
        document.querySelectorAll('.speed-pill').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      });
    });

    $('jump-today').addEventListener('click', () => jumpTo(TODAY, true));
    $('jump-birthday').addEventListener('click', () => jumpTo(nextBirthdayMs(TODAY), true));
    $('jump-30').addEventListener('click', () => jumpTo(msAtAge(30), true));
    $('jump-40').addEventListener('click', () => jumpTo(msAtAge(40), true));
    $('jump-50').addEventListener('click', () => jumpTo(msAtAge(50), true));
    $('jump-next-year').addEventListener('click', () => jumpTo(snapToDay(TODAY + MS.year), true));
    $('jump-jupiter-sign').addEventListener('click', () => jumpNextJupiterInSign());
    $('jump-date').addEventListener('change', (ev) => {
      const d = new Date(`${ev.target.value}T12:00:00Z`);
      if (!Number.isNaN(d.getTime())) jumpTo(d.getTime(), true);
    });

    const tl = $('timeline');
    const knob = $('time-knob');
    let dragging = false;
    let lastDragAt = 0;

    const onDrag = (ev) => {
      const now = performance.now();
      const rect = tl.getBoundingClientRect();
      const x = clamp(ev.clientX - rect.left, 0, rect.width);
      const ms = xToTime(x, rect.width);
      if (dragging && lastDragAt) inertiaVel = (ms - state.ms) / state.view.spanMs / Math.max(1, now - lastDragAt) * 16;
      lastDragAt = now;
      scheduleRender(ms);
    };

    const beginDrag = (ev) => {
      stopInertia();
      state.playing = 0;
      updatePlayUi();
      dragging = true;
      ev.currentTarget.setPointerCapture?.(ev.pointerId);
      onDrag(ev);
    };
    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      scheduleRender(snapToDay(state.ms));
      if (Math.abs(inertiaVel) > 0.008) startInertia();
    };

    tl.addEventListener('pointerdown', beginDrag);
    knob.addEventListener('pointerdown', beginDrag);
    tl.addEventListener('pointermove', (ev) => { if (dragging) onDrag(ev); });
    tl.addEventListener('pointerup', endDrag);
    tl.addEventListener('pointercancel', endDrag);
    tl.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowRight') { ev.preventDefault(); scheduleRender(state.ms + MS.day); }
      else if (ev.key === 'ArrowLeft') { ev.preventDefault(); scheduleRender(state.ms - MS.day); }
    });
    tl.addEventListener('wheel', (ev) => {
      ev.preventDefault();
      const rect = tl.getBoundingClientRect();
      const anchor = xToTime(ev.clientX - rect.left, rect.width);
      if (ev.ctrlKey || ev.metaKey) zoomAround(steppedLevel(state.view.spanMs, ev.deltaY > 0 ? -1 : 1).spanMs, anchor);
      else panBy(ev.deltaY * (state.view.spanMs / rect.width) * 0.35);
      scheduleRender(state.ms);
    }, { passive: false });

    $('compass-wrap').addEventListener('pointerdown', (ev) => {
      if (ev.target.closest('#detail-card')) return;
      const hit = pickHit(ev);
      if (hit) { state.selected = hit; showCard(hit); return; }
      const el = $('compass-wrap');
      el.setPointerCapture?.(ev.pointerId);
      let lx = ev.clientX;
      const move = (e) => { state.dragHeading += (e.clientX - lx) * 0.35; lx = e.clientX; scheduleRender(state.ms); };
      const up = () => el.removeEventListener('pointermove', move);
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', up, { once: true });
    });

    window.addEventListener('resize', () => { invalidateLanes(); scheduleRender(state.ms); });
  }

  function pickHit(ev) {
    const rect = compass.getBoundingClientRect();
    const sx = (ev.clientX - rect.left) * (compass.width / rect.width);
    const sy = (ev.clientY - rect.top) * (compass.height / rect.height);
    let best = null;
    let bestD = 22;
    (compass._hits || []).forEach((h) => {
      const d = Math.hypot(h.x - sx, h.y - sy);
      if (d < bestD) { bestD = d; best = h; }
    });
    return best;
  }

  function setViewMode(mode) {
    state.viewMode = mode === 'astro' ? 'astro' : 'sky';
    $('view-sky').setAttribute('aria-pressed', String(state.viewMode === 'sky'));
    $('view-astro').setAttribute('aria-pressed', String(state.viewMode === 'astro'));
    scheduleRender(state.ms);
  }

  function setZodiac(z) {
    state.zodiac = z;
    state.focusOverride = null;
    $('zod-sidereal').setAttribute('aria-pressed', String(z === 'sidereal'));
    $('zod-tropical').setAttribute('aria-pressed', String(z === 'tropical'));
    invalidateLanes();
    scheduleRender(state.ms);
  }

  function tickPlay() {
    if (state.playing) scheduleRender(state.ms + (SPEED_MS[state.speedKey] || MS.day) / 60);
    requestAnimationFrame(tickPlay);
  }

  buildSignPicker();
  fillIdentity();
  bindUI();
  updatePlayUi();
  scheduleRender(TODAY);
  requestAnimationFrame(tickPlay);
})();