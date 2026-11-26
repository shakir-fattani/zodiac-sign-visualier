/* Horizon Thread — Team Cursor (Round 2) */
(function () {
  const E = window.SkyEngine;
  const bounds = E.bounds;
  const MS = E.MS;
  const ZOOM = E.zoomLevels;
  const FE = '\uFE0E';
  const GFONT = '"Segoe UI Symbol", "Noto Sans Symbols 2", "Apple Symbols", sans-serif';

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
  const PLANET_GLYPH = Object.fromEntries(
    Object.entries(planetRaw).map(([k, v]) => [k, v + FE]),
  );
  const LANE_BODIES = [
    'Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn',
    'Uranus', 'Neptune', 'Pluto', 'Rahu', 'Ketu',
  ];
  const SPEED_MS = { minute: MS.minute, hour: MS.hour, day: MS.day, month: MS.month };
  const TODAY = Math.min(Math.max(Date.now(), bounds.minMs), bounds.maxMs);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const fiveY = ZOOM.find((z) => z.id === '5y') || ZOOM[2];

  const state = {
    ms: TODAY,
    view: clampView({
      startMs: TODAY - fiveY.spanMs * 0.35,
      spanMs: fiveY.spanMs,
    }),
    zodiac: 'sidereal',
    viewMode: 'sky',
    showBelow: true,
    dragHeading: 0,
    playing: 0,
    speedKey: 'day',
    selected: null,
  };

  const laneCache = new Map();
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
    const idx = clamp(nearestLevelIndex(spanMs) + dir, 0, ZOOM.length - 1);
    return ZOOM[idx];
  }

  function zoomAround(spanMs, anchorMs) {
    const fraction = (anchorMs - state.view.startMs) / state.view.spanMs;
    const span = clampSpan(spanMs);
    state.view = clampView({ spanMs: span, startMs: anchorMs - fraction * span });
    laneCache.clear();
  }

  function panBy(delta) {
    state.view = clampView({ ...state.view, startMs: state.view.startMs + delta });
    laneCache.clear();
  }

  function snapToDay(ms) {
    const snapped = E.birthMs + Math.round((ms - E.birthMs) / MS.day) * MS.day;
    return clamp(snapped, bounds.minMs, bounds.maxMs);
  }

  function norm360(d) {
    return ((d % 360) + 360) % 360;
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

  function skyColors(twilight) {
    const m = {
      day: ['#5eb0e8', '#a8d4f0'],
      civil: ['#4a7aa8', '#d48a5c'],
      nautical: ['#2a4a78', '#5a3a68'],
      astronomical: ['#141c30', '#1a2840'],
      night: ['#0a0e18', '#121820'],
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
    const fine = state.view.spanMs <= MS.day;
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: E.zone,
      dateStyle: 'medium',
      timeStyle: fine ? 'short' : undefined,
    }).format(ms);
  }

  function msAtAge(years) {
    let lo = E.birthMs;
    let hi = bounds.maxMs;
    while (hi - lo > MS.hour) {
      const mid = (lo + hi) >> 1;
      if (E.age(mid).years < years) lo = mid;
      else hi = mid;
    }
    return snapToDay(hi);
  }

  function nextBirthdayMs(fromMs) {
    const birth = new Date(E.birthMs);
    const cur = new Date(fromMs);
    let y = cur.getUTCFullYear();
    let cand = Date.UTC(y, birth.getUTCMonth(), birth.getUTCDate(), birth.getUTCHours(), birth.getUTCMinutes());
    if (cand <= fromMs) cand = Date.UTC(y + 1, birth.getUTCMonth(), birth.getUTCDate(), birth.getUTCHours(), birth.getUTCMinutes());
    return clamp(snapToDay(cand), bounds.minMs, bounds.maxMs);
  }

  function jumpTo(ms, center) {
    state.playing = 0;
    updatePlayUi();
    if (center) {
      const span = state.view.spanMs;
      state.view = clampView({ spanMs: span, startMs: ms - span * 0.5 });
      laneCache.clear();
    }
    scheduleRender(snapToDay(ms));
  }

  function fillIdentity() {
    const p = E.person;
    $('identity-plain').textContent = `Your sky from birth to age 100 — drag the green knob into the future.`;
    $('identity-western').innerHTML = [
      chip('Sun', p.western.sun),
      chip('Moon', p.western.moon),
      chip('Rising', p.western.rising),
    ].join('');
    const b = new Date(E.birthMs);
    const inp = $('jump-date');
    const maxD = new Date(bounds.maxMs);
    inp.min = b.toISOString().slice(0, 10);
    inp.max = maxD.toISOString().slice(0, 10);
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
    if (laneCache.size > 180) laneCache.clear();
    return data;
  }

  function scheduleRender(ms) {
    state.ms = clamp(ms, bounds.minMs, bounds.maxMs);
    pendingMs = state.ms;
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      const t = pendingMs ?? state.ms;
      pendingMs = null;
      state.ms = t;
      const frame = E.frame(state.ms, { zodiac: state.zodiac, eclipticStepDeg: 5 });
      lastFrame = frame;
      drawCompass(frame);
      drawTimeline();
      updateChrome(frame);
    });
  }

  function drawCompass(frame) {
    const w = compass.width;
    const cx = w / 2;
    const cy = w / 2;
    const R = w * 0.44;
    cctx.clearRect(0, 0, w, w);
    if (state.viewMode === 'sky') drawSky(cctx, frame, cx, cy, R);
    else drawAstrolabe(cctx, frame, cx, cy, R);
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
      const r = R * ((90 - alt) / 90);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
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
        const x = cx + p.x;
        const y = cy + p.y;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }

    const signNames = [
      'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
      'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
    ];
    ctx.font = `11px ${GFONT}`;
    setLabelStyle(ctx, frame.twilight);
    frame.ecliptic.boundaries.forEach((b) => {
      if (b.position.altitude < 0 && !state.showBelow) return;
      const p = azToXY(b.position.azimuth, b.position.altitude, R);
      const idx = signNames.indexOf(b.sign);
      labelText(ctx, SIGN_GLYPH[idx >= 0 ? idx : 0], cx + p.x, cy + p.y);
    });

    const ap = azToXY(frame.ascendant.horizon.azimuth, frame.ascendant.horizon.altitude, R);
    ctx.strokeStyle = isDaySky(frame.twilight) ? '#1a5f8c' : '#7ec8ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + ap.x * 1.08, cy + ap.y * 1.08);
    ctx.stroke();
    ctx.font = '600 11px sans-serif';
    setLabelStyle(ctx, frame.twilight);
    labelText(ctx, 'ASC', cx + ap.x * 1.15, cy + ap.y * 1.15);

    const hits = [];
    frame.stars.forEach((s) => {
      if (s.altitude < 0 && !state.showBelow) return;
      const p = azToXY(s.azimuth, s.altitude, R);
      const size = s.bright ? 3.5 : Math.max(1, 2.2 - s.mag * 0.35);
      ctx.fillStyle = s.bright ? (isDaySky(frame.twilight) ? '#1a2030' : '#fff') : 'rgb(60 80 100 / 40%)';
      ctx.beginPath();
      ctx.arc(cx + p.x, cy + p.y, size, 0, Math.PI * 2);
      ctx.fill();
      if (s.bright) {
        ctx.font = '9px sans-serif';
        setLabelStyle(ctx, frame.twilight);
        ctx.textAlign = 'left';
        labelText(ctx, s.yogataraOf ? `${s.name}·${s.yogataraOf}` : s.name, cx + p.x + 5, cy + p.y + 3);
      }
      hits.push({ id: s.id, type: 'star', x: cx + p.x, y: cy + p.y, data: s });
    });

    frame.bodies.forEach((b) => {
      if (b.altitude < 0 && !state.showBelow) return;
      const p = azToXY(b.azimuth, b.altitude, R);
      ctx.fillStyle = b.altitude < 0 ? 'rgb(255 255 255 / 30%)' : '#fffdf9';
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
      ctx.fillText(PLANET_GLYPH[b.id] || b.id.slice(0, 2), cx + p.x, cy + p.y);
      hits.push({ id: b.id, type: 'body', x: cx + p.x, y: cy + p.y, data: b });
    });
    compass._hits = hits;

    const illum = frame.moon.illuminated;
    const mx = cx - R * 0.8;
    const my = cy - R * 0.8;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(mx, my, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgb(30 30 50 / ${1 - illum})`;
    ctx.beginPath();
    ctx.arc(mx - (1 - illum) * 7, my, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawAstrolabe(ctx, frame, cx, cy, R) {
    ctx.fillStyle = '#e8dfd2';
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b8986a';
    ctx.lineWidth = 2;
    ctx.stroke();

    const ascLon =
      state.zodiac === 'sidereal' ? frame.ascendant.tropical - frame.ayanamsa : frame.ascendant.tropical;
    const mcLon =
      state.zodiac === 'sidereal' ? frame.midheaven.tropical - frame.ayanamsa : frame.midheaven.tropical;

    for (let i = 0; i < 12; i++) {
      const lon = i * 30;
      const a0 = wheelAngle(lon, ascLon);
      const a1 = wheelAngle(lon + 30, ascLon);
      ctx.fillStyle = SIGN_COLOR[i] + '55';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R * 0.92, (-a0 * Math.PI) / 180, (-a1 * Math.PI) / 180, true);
      ctx.closePath();
      ctx.fill();
      const lp = polar(cx, cy, R * 0.78, wheelAngle(lon + 15, ascLon));
      ctx.fillStyle = '#3a3228';
      ctx.font = `15px ${GFONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(SIGN_GLYPH[i], lp.x, lp.y);
    }

    const ascPt = polar(cx, cy, R * 1.02, 180);
    ctx.font = '600 12px sans-serif';
    ctx.fillStyle = '#2a6b8f';
    ctx.fillText('ASC', ascPt.x - 18, ascPt.y);
    const mcPt = polar(cx, cy, R * 1.02, 90);
    ctx.fillText('MC', mcPt.x, mcPt.y - 12);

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
    const mp = polar(cx, cy, R * 0.95, wheelAngle(mcLon, ascLon));
    ctx.fillStyle = '#2a6b8f';
    ctx.beginPath();
    ctx.arc(mp.x, mp.y, 4, 0, Math.PI * 2);
    ctx.fill();
    compass._hits = hits;
  }

  function drawTimeline() {
    const wrap = $('timeline');
    const w = Math.max(280, Math.floor(wrap.clientWidth));
    if (ticksCanvas.width !== w) ticksCanvas.width = w;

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

    const pastW = clamp(timeToX(TODAY, w), 0, w);
    $('timeline-past').style.width = `${pastW}px`;

    const cursorX = timeToX(state.ms, w);
    $('time-knob').style.left = `${cursorX - 14}px`;
    $('marker-you').style.left = `${cursorX}px`;

    if (TODAY >= state.view.startMs && TODAY <= state.view.startMs + state.view.spanMs) {
      const tx = timeToX(TODAY, w);
      $('marker-today').hidden = false;
      $('marker-today').style.left = `${tx}px`;
    } else {
      $('marker-today').hidden = true;
    }

    const samples = Math.min(400, Math.max(80, Math.floor(w / 2)));
    const msPer = state.view.spanMs / samples;
    lanesRoot.innerHTML = '';
    LANE_BODIES.forEach((body) => {
      if (!E.laneResolvable(body, msPer)) return;
      const row = document.createElement('div');
      row.className = 'lane-row';
      row.innerHTML = `<span class="lane-label" title="${body}">${PLANET_GLYPH[body] || body.slice(0, 2)}</span><div class="lane-track"><canvas width="${w}" height="10"></canvas></div>`;
      const lctx = row.querySelector('canvas').getContext('2d');
      lanes(body, state.view.startMs, state.view.startMs + state.view.spanMs, samples).forEach((s) => {
        const x0 = timeToX(s.startMs, w);
        const x1 = timeToX(s.endMs, w);
        lctx.fillStyle = SIGN_COLOR[s.signIndex % 12];
        lctx.fillRect(x0, 0, Math.max(1, x1 - x0), 10);
      });
      const mx = timeToX(state.ms, w);
      lctx.fillStyle = '#1d6b4d';
      lctx.fillRect(mx - 1, 0, 2, 10);
      lanesRoot.appendChild(row);
    });

    const age = E.age(state.ms);
    $('age-readout').textContent = `${age.years}y ${age.months}mo ${age.days}d · day ${age.totalDays}`;
    const slider = $('timeline');
    slider.setAttribute('aria-valuenow', String(Math.round(((state.ms - bounds.minMs) / (bounds.maxMs - bounds.minMs)) * 100)));
    slider.setAttribute('aria-valuetext', `${formatDate(state.ms)} — age ${age.years}y ${age.months}mo ${age.days}d · day ${age.totalDays}`);
    $('zoom-label').textContent = ZOOM[nearestLevelIndex(state.view.spanMs)].id;
  }

  function updateChrome(frame) {
    $('meta-moon').textContent = `${Math.round(frame.moon.illuminated * 100)}% lit`;
    const asc = state.zodiac === 'sidereal'
      ? frame.ascendant.tropical - frame.ayanamsa
      : frame.ascendant.tropical;
    const signs = [
      'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
      'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
    ];
    $('meta-asc').textContent = `${signs[Math.floor(asc / 30) % 12]} ${Math.floor(asc % 30)}°`;

    const future = state.ms > TODAY + MS.hour / 2;
    const past = state.ms < TODAY - MS.hour / 2;
    $('when-readout').textContent = future
      ? `Your future sky · ${formatDate(state.ms)}`
      : past
        ? `Your past sky · ${formatDate(state.ms)}`
        : `Your sky now · ${formatDate(state.ms)}`;

    if (state.selected) showCard(state.selected, frame);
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
      const status =
        b.altitude < 0 ? 'below the horizon' : b.altitude > 45 ? 'high in the sky' : 'above the horizon';
      html += `<h3>${b.id}</h3>
        <p>${b.id === 'Sun' ? 'Your daylight star on this day.' : b.id === 'Moon' ? 'The Moon’s face and mood on this day.' : `Where ${b.id} sits in your sky.`}</p>
        <p>${altPhrase(b.altitude, b.azimuth)} (${status}).</p>
        <p>${b.sign} ${Math.floor(b.degreeInSign)}° · ${b.nakshatra}</p>`;
    } else {
      const s = hit.data;
      html += `<h3>${s.name}</h3>
        <p>A ${s.bright ? 'bright' : 'faint'} star${s.yogataraOf ? ` (nakshatra ${s.yogataraOf})` : ''}.</p>
        <p>${Math.round(s.altitude)}° up, toward the ${cardinal(s.azimuth)}.</p>`;
    }
    card.innerHTML = html;
    card.hidden = false;
  }

  function updatePlayUi() {
    const playing = state.playing > 0;
    $('play-pause').classList.toggle('is-playing', playing);
    $('play-icon').textContent = playing ? '❚❚' : '▶';
    $('play-label').textContent = playing ? 'Playing forward…' : 'Play into the future';
    $('play-pause').setAttribute('aria-label', playing ? 'Pause' : 'Play time forward');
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
      const w = Math.max(280, $('timeline').clientWidth);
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
        document.querySelectorAll('.speed-pill').forEach((b) => {
          b.setAttribute('aria-pressed', String(b === btn));
        });
      });
    });

    $('jump-today').addEventListener('click', () => jumpTo(TODAY, true));
    $('jump-birthday').addEventListener('click', () => jumpTo(nextBirthdayMs(TODAY), true));
    $('jump-30').addEventListener('click', () => jumpTo(msAtAge(30), true));
    $('jump-40').addEventListener('click', () => jumpTo(msAtAge(40), true));
    $('jump-50').addEventListener('click', () => jumpTo(msAtAge(50), true));
    $('jump-next-year').addEventListener('click', () => jumpTo(snapToDay(TODAY + MS.year), true));
    $('jump-date').addEventListener('change', (ev) => {
      const d = new Date(ev.target.value + 'T12:00:00Z');
      if (!Number.isNaN(d.getTime())) jumpTo(d.getTime(), true);
    });

    const tl = $('timeline');
    const knob = $('time-knob');
    let dragging = false;
    let lastDragX = 0;
    let lastDragAt = 0;
    let pinchDist = 0;

    function setTimeFromClientX(clientX, snap) {
      const rect = tl.getBoundingClientRect();
      const x = clamp(clientX - rect.left, 0, rect.width);
      let ms = xToTime(x, rect.width);
      if (snap) ms = snapToDay(ms);
      scheduleRender(ms);
    }

    const onDrag = (ev) => {
      const now = performance.now();
      const rect = tl.getBoundingClientRect();
      const x = clamp(ev.clientX - rect.left, 0, rect.width);
      const ms = xToTime(x, rect.width);
      if (dragging && lastDragAt) {
        const dt = Math.max(1, now - lastDragAt);
        inertiaVel = (ms - state.ms) / state.view.spanMs / dt * 16;
      }
      lastDragX = x;
      lastDragAt = now;
      scheduleRender(ms);
    };

    const beginDrag = (ev) => {
      stopInertia();
      state.playing = 0;
      updatePlayUi();
      dragging = true;
      const target = ev.currentTarget;
      if (target.setPointerCapture) target.setPointerCapture(ev.pointerId);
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
    tl.addEventListener('pointermove', (ev) => {
      if (!dragging) return;
      onDrag(ev);
    });
    tl.addEventListener('pointerup', endDrag);
    tl.addEventListener('pointercancel', endDrag);

    tl.addEventListener('keydown', (ev) => {
      if (ev.key === 'ArrowRight') {
        ev.preventDefault();
        scheduleRender(state.ms + MS.day);
      } else if (ev.key === 'ArrowLeft') {
        ev.preventDefault();
        scheduleRender(state.ms - MS.day);
      }
    });

    tl.addEventListener(
      'wheel',
      (ev) => {
        ev.preventDefault();
        const rect = tl.getBoundingClientRect();
        const anchor = xToTime(ev.clientX - rect.left, rect.width);
        if (ev.ctrlKey || ev.metaKey) {
          const dir = ev.deltaY > 0 ? -1 : 1;
          zoomAround(steppedLevel(state.view.spanMs, dir).spanMs, anchor);
        } else {
          panBy(ev.deltaY * (state.view.spanMs / rect.width) * 0.35);
        }
        scheduleRender(state.ms);
      },
      { passive: false },
    );

    tl.addEventListener('touchstart', (ev) => {
      if (ev.touches.length === 2) {
        pinchDist = Math.hypot(
          ev.touches[0].pageX - ev.touches[1].pageX,
          ev.touches[0].pageY - ev.touches[1].pageY,
        );
      }
    });
    tl.addEventListener('touchmove', (ev) => {
      if (ev.touches.length !== 2) return;
      const d = Math.hypot(
        ev.touches[0].pageX - ev.touches[1].pageX,
        ev.touches[0].pageY - ev.touches[1].pageY,
      );
      const rect = tl.getBoundingClientRect();
      const midX = (ev.touches[0].clientX + ev.touches[1].clientX) / 2 - rect.left;
      if (pinchDist > 0) zoomAround(state.view.spanMs * (pinchDist / d), xToTime(midX, rect.width));
      pinchDist = d;
      scheduleRender(state.ms);
    });

    $('compass-wrap').addEventListener('pointerdown', (ev) => {
      if (ev.target.closest('#detail-card')) return;
      const hit = pickHit(ev);
      if (hit) {
        state.selected = hit;
        showCard(hit);
        return;
      }
      const el = $('compass-wrap');
      if (el.setPointerCapture) el.setPointerCapture(ev.pointerId);
      let lx = ev.clientX;
      const move = (e) => {
        state.dragHeading += (e.clientX - lx) * 0.35;
        lx = e.clientX;
        scheduleRender(state.ms);
      };
      const up = () => {
        el.removeEventListener('pointermove', move);
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', up, { once: true });
    });

    window.addEventListener('resize', () => scheduleRender(state.ms));
  }

  function pickHit(ev) {
    const rect = compass.getBoundingClientRect();
    const sx = (ev.clientX - rect.left) * (compass.width / rect.width);
    const sy = (ev.clientY - rect.top) * (compass.height / rect.height);
    let best = null;
    let bestD = 22;
    (compass._hits || []).forEach((h) => {
      const d = Math.hypot(h.x - sx, h.y - sy);
      if (d < bestD) {
        bestD = d;
        best = h;
      }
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
    $('zod-sidereal').setAttribute('aria-pressed', String(z === 'sidereal'));
    $('zod-tropical').setAttribute('aria-pressed', String(z === 'tropical'));
    laneCache.clear();
    scheduleRender(state.ms);
  }

  function tickPlay() {
    if (state.playing) {
      const speed = SPEED_MS[state.speedKey] || MS.day;
      scheduleRender(state.ms + speed / 60);
    }
    requestAnimationFrame(tickPlay);
  }

  fillIdentity();
  bindUI();
  updatePlayUi();
  scheduleRender(TODAY);
  requestAnimationFrame(tickPlay);
})();