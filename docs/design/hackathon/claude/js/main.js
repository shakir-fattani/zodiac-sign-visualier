/* Wiring: state, one SkyEngine.frame() per animation frame, playback, tweens, keyboard, sensor UX. */
(function (NS) {
  'use strict';
  const U = NS.util;
  const E = U.E;
  const P = NS.panels;
  const $ = (id) => document.getElementById(id);

  if (!E) {
    document.body.prepend(Object.assign(document.createElement('p'), { className: 'fatal', textContent: 'The sky engine (sky-engine.js) did not load, so nothing can be drawn.' }));
    return;
  }

  /* ── birth chart, computed once ──────────────────────────────── */
  const natalSid = E.frame(E.birthMs, { zodiac: 'sidereal' });
  const natalTrop = E.frame(E.birthMs, { zodiac: 'tropical' });
  const byId = (f, key) => Object.fromEntries(f.bodies.map((b) => [b.id, U.norm360(b[key])]));
  const natal = {
    tropical: { ...byId(natalTrop, 'tropical'), ASC: U.norm360(natalTrop.ascendant.tropical) },
    sidereal: { ...byId(natalSid, 'sidereal'), ASC: U.norm360(natalSid.ascendant.tropical - natalSid.ayanamsa) },
  };
  const natalSigns = {
    tropical: Object.fromEntries(U.BODY_IDS.map((id) => [id, Math.floor(natal.tropical[id] / 30)])),
    sidereal: Object.fromEntries(U.BODY_IDS.map((id) => [id, Math.floor(natal.sidereal[id] / 30)])),
  };
  const skyNatal = { Sun: natal.tropical.Sun, Moon: natal.tropical.Moon, ASC: natal.tropical.ASC };
  const astroNatal = {
    natalSidereal: { bodies: natal.sidereal, asc: natal.sidereal.ASC },
    natalTropical: { bodies: natal.tropical, asc: natal.tropical.ASC },
  };
  const person = {
    rashi: E.person.vedic.rashi,
    sunWest: U.signName(E.person.western.sun),
    natalSid: Object.fromEntries(U.BODY_IDS.map((id) => [id, U.SIGNS[natalSigns.sidereal[id]].name])),
  };

  const nowMs = () => U.clamp(Date.now(), E.bounds.minMs, E.bounds.maxMs);
  const zoomSpan = (id) => E.zoomLevels.find((z) => z.id === id).spanMs;

  /* ── state ───────────────────────────────────────────────────── */
  const initialSpan = zoomSpan('1y');
  const startMs = nowMs();
  const store = NS.createStore({
    ms: startMs,
    zodiac: 'sidereal',
    compassView: 'sky',
    showBelow: true,
    heading: 0,
    dialOffset: 0,
    sensor: 'off',
    playing: false,
    dir: 1,
    speed: 'hour',
    view: NS.clampView({ startMs: startMs - initialSpan * 0.28, spanMs: initialSpan }),
    selected: null,
    highlight: null,
    theme: 'auto',
    focusPick: { tropical: null, sidereal: null }, // null = the person's own sign for that zodiac
    aspectMethod: null,                            // null = follow the zodiac (sidereal → Vedic, tropical → Western)
  });

  /* ── sign in focus ───────────────────────────────────────────── */
  const mineIdx = (z) => (z === 'sidereal' ? natalSigns.sidereal.Moon : natalSigns.tropical.Sun);
  const lagnaIdxOf = (z) => Math.floor(natal[z].ASC / 30);
  const focusIdxOf = (s) => (s.focusPick[s.zodiac] === null ? mineIdx(s.zodiac) : s.focusPick[s.zodiac]);
  const methodOf = (s) => s.aspectMethod || (s.zodiac === 'sidereal' ? 'vedic' : 'western');
  function focusRole(s) {
    const i = focusIdxOf(s);
    if (i === mineIdx(s.zodiac)) return s.zodiac === 'sidereal' ? ['Your Rashi · Vedic Moon sign', 'your sign ★'] : ['Your Sun sign · Western', 'your sign ★'];
    if (i === lagnaIdxOf(s.zodiac)) return s.zodiac === 'sidereal' ? ['Your Lagna · Vedic rising sign', 'your rising ↑'] : ['Your Rising sign · Western', 'your rising ↑'];
    return ['A sign you picked', 'picked'];
  }

  const laneCache = NS.createLaneCache();
  const momentsByZodiac = {};
  const getMoments = (z) => (momentsByZodiac[z] = momentsByZodiac[z] || NS.lifeMoments(z, natalSigns[z], Date.now()));
  let lanesVersion = 0, momentsVersion = 0, dirtyCompass = true, interactedOnce = false;

  /* ── actions ─────────────────────────────────────────────────── */
  let tween = null;
  let fling = null;
  const FLING_DECAY = 3.2;          // per second
  /** Snap to whole days at the same clock time (or 15 min / 1 min when zoomed in) relative to ref. */
  function snapMs(raw, ref, span) {
    const unit = span > 2 * E.MS.day ? E.MS.day : span > 6 * E.MS.hour ? 15 * E.MS.minute : E.MS.minute;
    return U.clamp(ref + Math.round((raw - ref) / unit) * unit, E.bounds.minMs, E.bounds.maxMs);
  }
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function keepVisible(ms, view, center) {
    const off = ms < view.startMs || ms > view.startMs + view.spanMs;
    if (!center && !off) return view;
    return NS.clampView({ startMs: ms - view.spanMs / 2, spanMs: view.spanMs });
  }

  const actions = {
    setMs(t, opts = {}) {
      const target = U.clamp(t, E.bounds.minMs, E.bounds.maxMs);
      const s = store.get();
      if (opts.tween && !U.prefersReducedMotion() && Math.abs(target - s.ms) > E.MS.minute) {
        tween = { from: s.ms, to: target, t0: performance.now(), dur: opts.dur || 750, center: !!opts.center };
        return;
      }
      tween = null;
      store.set({ ms: target, view: keepVisible(target, s.view, opts.center) });
    },
    setView(view) { store.set({ view }); },
    stopPlay() { if (store.get().playing) store.set({ playing: false }); },
    /** Direct manipulation: move to raw time, snapped relative to where the gesture began. */
    scrub(raw, ref, opts = {}) {
      const s = store.get();
      const ms = snapMs(raw, ref, s.view.spanMs);
      if (opts.tween) { actions.setMs(ms, { tween: true, dur: 380 }); return; }
      tween = null;
      const view = opts.center ? NS.clampView({ startMs: ms - s.view.spanMs / 2, spanMs: s.view.spanMs }) : s.view;
      store.set({ ms, view });
    },
    fling(vMs, opts) { fling = { v: vMs, raw: store.get().ms, ref: opts.ref, tape: !!opts.tape, center: !!opts.center }; },
    halt() { fling = null; tween = null; actions.stopPlay(); },
    interacted() {
      if (interactedOnce) return;
      interactedOnce = true;
      document.body.classList.add('has-interacted');
      const coach = $('coach');
      coach.classList.add('is-done');
      setTimeout(() => { coach.hidden = true; }, U.prefersReducedMotion() ? 0 : 600);
    },
  };

  function step(sign, mult = 1) {
    const s = store.get();
    const unit = s.view.spanMs <= E.MS.day * 1.01 ? E.MS.hour : E.MS.day;
    actions.stopPlay();
    actions.interacted();
    actions.setMs(s.ms + sign * unit * mult);
  }
  function zoomToSpan(span) {
    const s = store.get();
    const frac = U.clamp((s.ms - s.view.startMs) / s.view.spanMs, 0, 1);
    const inView = s.ms >= s.view.startMs && s.ms <= s.view.startMs + s.view.spanMs;
    const anchor = inView ? frac : 0.5;
    store.set({ view: NS.clampView({ startMs: s.ms - anchor * span, spanMs: span }) });
  }
  function zoomStep(dir) {
    const s = store.get();
    const levels = E.zoomLevels.map((z) => z.spanMs);
    const next = dir > 0 ? levels.find((sp) => sp < s.view.spanMs * 0.98) : [...levels].reverse().find((sp) => sp > s.view.spanMs * 1.02);
    if (next) zoomToSpan(next);
  }
  function togglePlay(dir) {
    const s = store.get();
    actions.interacted();
    tween = null;
    fling = null;
    if (s.playing && s.dir === dir) { store.set({ playing: false }); return; }
    let ms = s.ms;
    if (dir > 0 && ms >= E.bounds.maxMs) ms = E.bounds.minMs;
    if (dir < 0 && ms <= E.bounds.minMs) ms = nowMs();
    store.set({ playing: true, dir, ms });
  }
  function select(sel) {
    store.set({ selected: sel });
  }

  /* ── views ───────────────────────────────────────────────────── */
  const dial = $('dial');
  const compassApi = {
    onSelect: (sel) => select(sel),
    onRotate: (heading) => { if (store.get().sensor !== 'off') stopSensor(); store.set({ heading }); },
    onRotateDial: (dialOffset) => store.set({ dialOffset }),
    onResize: () => { dirtyCompass = true; },
  };
  const sky = NS.createSky(dial, compassApi);
  const astro = NS.createAstrolabe(dial, compassApi);
  astro.setVisible(false);

  const timeline = NS.createTimeline({
    track: $('timeline-track'), canvas: $('track-canvas'), overview: $('overview-canvas'),
    labels: $('lane-labels'), tip: $('lane-tip'), note: $('lanes-note'), nudge: $('nudge'),
  }, { store, lanes: laneCache, actions, natalSigns: () => natalSigns, focusIdx: () => focusIdxOf(store.get()), onResize: () => { lanesVersion += 1; } });

  /* ── panels ──────────────────────────────────────────────────── */
  P.bind('birthText', `${U.dateLong(E.birthMs)} at ${U.time12(E.birthMs)}`);
  P.buildSignature($('sig-cols'), E.person, {
    ayanamsa: natalSid.ayanamsa, sunWest: person.sunWest, sunVedic: U.SIGNS[natalSigns.sidereal.Sun].name,
  }, (target, zodiac) => {
    actions.interacted();
    store.set({ zodiac, selected: { kind: target === 'ASC' ? 'point' : 'body', id: target } });
    $('sr-status').textContent = `Switched to the ${zodiac} zodiac and selected ${target === 'ASC' ? 'the Ascendant' : `the ${target}`}.`;
  }, (hl) => store.set({ highlight: hl }));

  function renderMoments() {
    P.buildMoments($('moments'), $('moments-more'), getMoments(store.get().zodiac), (m) => {
      actions.interacted();
      actions.halt();
      actions.setMs(m.ms, { tween: true, center: true, dur: 1100 });
      $('sr-status').textContent = `Jumped to ${m.label}, ${U.dateLong(m.ms)}.`;
    }, togglePicker, Date.now());
    momentsVersion += 1;
  }
  function togglePicker() {
    const form = $('goto');
    const open = form.hidden;
    form.hidden = !open;
    const btn = $('pick-date');
    if (btn) btn.setAttribute('aria-expanded', String(open));
    if (open) {
      const p = U.zonedParts(store.get().ms);
      gotoDate.value = isoDate(p);
      gotoTime.value = `${String(p.h).padStart(2, '0')}:${String(p.mi).padStart(2, '0')}`;
      gotoDate.focus();
    }
  }

  P.buildRadios($('speeds'), U.SPEEDS, store.get().speed, (id) => { store.set({ speed: id }); });
  P.buildRadios($('zoom-ladder'), E.zoomLevels.map((z) => ({ id: z.id, label: U.ZOOM_LABELS[z.id] || z.id, long: `Zoom to ${U.ZOOM_LABELS[z.id] || z.id}` })), '1y', (id) => {
    actions.interacted();
    zoomToSpan(zoomSpan(id));
  });

  const focusEls = {
    title: $('affect-title'), role: $('affect-role'), overall: $('affect-overall'), lists: $('affect-lists'),
    badge: $('focus-badge'), badgeSign: $('fb-sign'), badgeRole: $('fb-role'), badgeNow: $('fb-now'), badgeTone: $('fb-tone'),
  };
  NS.focus.buildPicker($('focus-pick'), (i) => {
    const s = store.get();
    actions.interacted();
    store.set({ focusPick: { ...s.focusPick, [s.zodiac]: i === mineIdx(s.zodiac) ? null : i } });
    $('sr-status').textContent = `${U.SIGNS[i].name} is now the sign in focus.`;
  });
  function syncFocusUi(s) {
    NS.focus.syncPicker($('focus-pick'), focusIdxOf(s), mineIdx(s.zodiac), lagnaIdxOf(s.zodiac), s.zodiac);
    document.querySelectorAll('[data-method]').forEach((b) => { const on = b.dataset.method === methodOf(s); b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
  }
  document.querySelectorAll('[data-method]').forEach((b) => b.addEventListener('click', () => store.set({ aspectMethod: b.dataset.method })));

  let jumpKey = '';
  function renderFocusJumps(s) {
    const idx = focusIdxOf(s);
    const sign = U.SIGNS[idx];
    const next = ['Jupiter', 'Saturn'].map((body) => ({ body, t: NS.focus.nextEntry(body, s.zodiac, idx, s.ms) }));
    const key = JSON.stringify([idx, s.zodiac, next.map((n) => n.t)]);
    if (key === jumpKey) return next;
    jumpKey = key;
    const mk = (n) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'moment moment--enter is-future';
      const g = document.createElement('span'); g.className = 'moment__glyph'; g.textContent = U.BODIES[n.body].glyph + U.VS;
      const tx = document.createElement('span'); tx.className = 'moment__text';
      const l = document.createElement('span'); l.className = 'moment__label'; l.textContent = `${n.body} → ${sign.name}`;
      const sub = document.createElement('span'); sub.className = 'moment__sub'; sub.textContent = n.t ? String(U.zonedParts(n.t).y) : 'not before 100';
      tx.append(l, sub); b.append(g, tx);
      b.disabled = !n.t;
      b.setAttribute('aria-label', n.t ? `Jump to the next time ${n.body} enters ${sign.name}: ${U.dateLong(n.t)}` : `${n.body} does not enter ${sign.name} again before age 100`);
      b.title = b.getAttribute('aria-label');
      if (n.t) b.addEventListener('click', () => {
        actions.interacted(); actions.halt();
        actions.setMs(n.t + E.MS.hour, { tween: true, center: true, dur: 1100 });
        $('sr-status').textContent = `Jumped to ${U.dateLong(n.t)}, when ${n.body} enters ${sign.name}.`;
      });
      return b;
    };
    $('focus-jumps').replaceChildren(mk(next[0]));
    $('affect-jumps').replaceChildren(...next.map(mk));
    return next;
  }

  /* ── controls ────────────────────────────────────────────────── */
  document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => store.set({ compassView: b.dataset.view, selected: null })));
  document.querySelectorAll('[data-zodiac]').forEach((b) => b.addEventListener('click', () => store.set({ zodiac: b.dataset.zodiac })));
  $('below-toggle').addEventListener('change', (e) => store.set({ showBelow: e.target.checked }));
  $('rot-left').addEventListener('click', () => { stopSensor(); rotateBy(-15); });
  $('rot-right').addEventListener('click', () => { stopSensor(); rotateBy(15); });
  $('rot-reset').addEventListener('click', () => { stopSensor(); store.set({ heading: 0, dialOffset: 0 }); });
  function rotateBy(d) {
    const s = store.get();
    if (s.compassView === 'sky') store.set({ heading: U.norm360(s.heading + d) });
    else store.set({ dialOffset: U.norm360(s.dialOffset - d) });
  }
  $('play-fwd').addEventListener('click', () => togglePlay(1));
  $('play-back').addEventListener('click', () => togglePlay(-1));
  $('step-back').addEventListener('click', () => step(-1));
  $('step-fwd').addEventListener('click', () => step(1));
  $('zoom-in').addEventListener('click', () => { actions.interacted(); zoomStep(1); });
  $('zoom-out').addEventListener('click', () => { actions.interacted(); zoomStep(-1); });
  $('card-close').addEventListener('click', () => select(null));
  $('coach-close').addEventListener('click', () => actions.interacted());

  // Go to a date
  const gotoDate = $('goto-date'), gotoTime = $('goto-time');
  const isoDate = (p) => `${String(p.y).padStart(4, '0')}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;
  const bp = U.zonedParts(E.bounds.minMs), ep = U.zonedParts(E.bounds.maxMs);
  gotoDate.min = isoDate(bp); gotoDate.max = isoDate(ep);
  $('goto').addEventListener('submit', (e) => {
    e.preventDefault();
    const err = $('goto-err');
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(gotoDate.value);
    if (!m) { err.textContent = 'Pick a date first.'; return; }
    const tm = /^(\d{2}):(\d{2})/.exec(gotoTime.value || '12:00') || [0, '12', '00'];
    const t = U.zonedToMs(+m[1], +m[2], +m[3], +tm[1], +tm[2]);
    if (!Number.isFinite(t) || t < E.bounds.minMs || t > E.bounds.maxMs) {
      err.textContent = `Choose a moment between ${U.dateShort(E.bounds.minMs)} (your birth) and ${U.dateShort(E.bounds.maxMs)} (your 100th birthday).`;
      return;
    }
    err.textContent = '';
    actions.interacted();
    actions.stopPlay();
    actions.setMs(t, { tween: true, center: true, dur: 1000 });
    $('sr-status').textContent = `Jumped to ${U.dateLong(t)}, ${U.time12(t)}.`;
  });

  // Theme
  const themes = ['auto', 'light', 'dark'];
  $('theme-btn').addEventListener('click', () => {
    const next = themes[(themes.indexOf(store.get().theme) + 1) % themes.length];
    store.set({ theme: next });
  });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { timeline.readColors(); });

  // Radiogroups: arrow keys move the choice
  document.addEventListener('keydown', (e) => {
    const group = e.target.closest && e.target.closest('[role="radiogroup"]');
    if (!group || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    const radios = [...group.querySelectorAll('[role="radio"]')];
    const i = radios.indexOf(e.target);
    const next = radios[(i + (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1) + radios.length) % radios.length];
    next.focus();
    next.click();
  }, true);

  // Global timeline keys
  document.addEventListener('keydown', (e) => {
    const t = e.target;
    if (t.closest && (t.closest('input, select, textarea, [role="radiogroup"], .obj, [role="dialog"]'))) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const s = store.get();
    fling = null;
    let handled = true;
    switch (e.key) {
      case 'ArrowRight': step(1, e.shiftKey ? 7 : 1); break;
      case 'ArrowLeft': step(-1, e.shiftKey ? 7 : 1); break;
      case 'PageUp': actions.setMs(s.ms + E.MS.year); break;
      case 'PageDown': actions.setMs(s.ms - E.MS.year); break;
      case 'Home': actions.setMs(E.bounds.minMs, { center: true }); break;
      case 'End': actions.setMs(E.bounds.maxMs, { center: true }); break;
      case '+': case '=': zoomStep(1); break;
      case '-': case '_': zoomStep(-1); break;
      case 't': case 'T': actions.setMs(nowMs(), { tween: true, center: true }); break;
      case ' ':
        if (t.tagName === 'BUTTON') { handled = false; break; }
        togglePlay(s.playing ? s.dir : 1); break;
      default: handled = false;
    }
    if (handled) { e.preventDefault(); actions.interacted(); }
  });

  /* ── phone compass (permission UX; simulated where no sensor exists) ── */
  const dlg = $('sensor-dialog');
  let sensorStart = 0, sensorBase = 0, orientationHandler = null, lastFocus = null;
  function openDialog() {
    lastFocus = document.activeElement;
    dlg.hidden = false;
    $('sensor-allow').focus();
  }
  function closeDialog() { dlg.hidden = true; if (lastFocus) lastFocus.focus(); }
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); closeDialog(); }
    if (e.key === 'Tab') {
      const btns = [$('sensor-cancel'), $('sensor-allow')];
      const i = btns.indexOf(document.activeElement);
      e.preventDefault();
      btns[(i + (e.shiftKey ? -1 : 1) + btns.length) % btns.length].focus();
    }
  });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) closeDialog(); });
  $('sensor-btn').addEventListener('click', () => { if (store.get().sensor !== 'off') stopSensor(); else openDialog(); });
  $('sensor-cancel').addEventListener('click', closeDialog);
  $('sensor-allow').addEventListener('click', async () => {
    closeDialog();
    let granted = true;
    try {
      const DOE = window.DeviceOrientationEvent;
      if (DOE && typeof DOE.requestPermission === 'function') granted = (await DOE.requestPermission()) === 'granted';
    } catch (err) {
      granted = false;
    }
    if (!granted) {
      // Prototype: no sensor permission here (desktop browsers deny it), so simulate a heading instead.
      $('sr-status').textContent = 'This device did not grant compass access, so the heading is simulated. You can also drag the dial to turn it.';
      sensorStart = performance.now();
      sensorBase = store.get().heading;
      store.set({ sensor: 'sim' });
      return;
    }
    let gotReal = false;
    orientationHandler = (ev) => {
      const hdg = typeof ev.webkitCompassHeading === 'number' ? ev.webkitCompassHeading : (ev.absolute && typeof ev.alpha === 'number' ? 360 - ev.alpha : null);
      if (hdg === null) return;
      gotReal = true;
      if (store.get().sensor === 'sim') store.set({ sensor: 'real' });
      if (store.get().sensor === 'real') store.set({ heading: U.norm360(hdg) });
    };
    window.addEventListener('deviceorientationabsolute', orientationHandler);
    window.addEventListener('deviceorientation', orientationHandler);
    sensorStart = performance.now();
    sensorBase = store.get().heading;
    store.set({ sensor: gotReal ? 'real' : 'sim' });
  });
  function stopSensor() {
    if (orientationHandler) {
      window.removeEventListener('deviceorientationabsolute', orientationHandler);
      window.removeEventListener('deviceorientation', orientationHandler);
      orientationHandler = null;
    }
    if (store.get().sensor !== 'off') store.set({ sensor: 'off' });
  }
  function setSensorLabel(mode) {
    const btn = $('sensor-btn');
    btn.setAttribute('aria-pressed', String(mode !== 'off'));
    $('sensor-label').textContent = mode === 'off' ? 'Use phone compass' : mode === 'sim' ? 'Compass on · simulated (no sensor here)' : 'Compass on · turn your phone';
  }

  /* ── reactions to state ──────────────────────────────────────── */
  store.subscribe((s, prev) => {
    dirtyCompass = true;
    if (s.zodiac !== prev.zodiac || s.focusPick !== prev.focusPick || s.aspectMethod !== prev.aspectMethod) syncFocusUi(s);
    if (s.zodiac !== prev.zodiac) { laneCache.clear(); lanesVersion += 1; renderMoments(); }
    if (s.compassView !== prev.compassView) {
      sky.setVisible(s.compassView === 'sky');
      astro.setVisible(s.compassView === 'astrolabe');
      $('below-wrap').hidden = s.compassView !== 'sky';
      $('dial-wrap').dataset.view = s.compassView;
      document.querySelectorAll('[data-view]').forEach((b) => { const on = b.dataset.view === s.compassView; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
    }
    if (s.zodiac !== prev.zodiac) document.querySelectorAll('[data-zodiac]').forEach((b) => { const on = b.dataset.zodiac === s.zodiac; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
    if (s.speed !== prev.speed) P.syncRadios($('speeds'), s.speed, 'value');
    if (s.playing !== prev.playing || s.dir !== prev.dir) {
      const fwd = s.playing && s.dir > 0, back = s.playing && s.dir < 0;
      $('play-fwd').setAttribute('aria-pressed', String(fwd));
      $('play-back').setAttribute('aria-pressed', String(back));
      $('play-fwd').setAttribute('aria-label', fwd ? 'Pause' : 'Play forward');
      $('play-back').setAttribute('aria-label', back ? 'Pause' : 'Play backward');
      $('play-fwd').querySelector('.play-big__icon').textContent = fwd ? '❚❚' : '▶';
      $('play-fwd').querySelector('.play-big__label').textContent = fwd ? 'Pause' : 'Play';
      $('play-back').firstElementChild.textContent = back ? '❚❚' : '◀';
      document.body.classList.toggle('is-playing', s.playing);
    }
    if (s.view.spanMs !== prev.view.spanMs) {
      const near = E.zoomLevels.reduce((a, z) => (Math.abs(Math.log(z.spanMs / s.view.spanMs)) < Math.abs(Math.log(a.spanMs / s.view.spanMs)) ? z : a));
      P.syncRadios($('zoom-ladder'), near.id, 'value');
      const unit = s.view.spanMs <= E.MS.day * 1.01 ? 'hour' : 'day';
      $('step-back').setAttribute('aria-label', `Step back one ${unit}`);
      $('step-fwd').setAttribute('aria-label', `Step forward one ${unit}`);
    }
    if (s.theme !== prev.theme) {
      if (s.theme === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = s.theme;
      $('theme-btn').setAttribute('aria-label', `Theme: ${s.theme === 'auto' ? 'automatic' : s.theme}. Change theme`);
      $('theme-btn').querySelector('.theme-btn__label').textContent = s.theme[0].toUpperCase() + s.theme.slice(1);
      timeline.readColors();
    }
    if (s.sensor !== prev.sensor) setSensorLabel(s.sensor);
    if (s.selected !== prev.selected && s.selected) {
      const view = s.compassView === 'sky' ? sky : astro;
      requestAnimationFrame(() => { if (document.activeElement && document.activeElement.closest && !document.activeElement.closest('.obj')) return; view.focusObject(s.selected.id); });
    }
  });

  /* ── the loop ────────────────────────────────────────────────── */
  let infl = null, inflKey = '';
  let frame = null, frameKey = '', last = performance.now(), lastAria = 0, lastLabels = 0, knobLabel = '';
  const slider = $('timeline-track');
  slider.setAttribute('aria-valuemin', String(E.bounds.minMs));
  slider.setAttribute('aria-valuemax', String(E.bounds.maxMs));

  function advance(now, dt) {
    const s = store.get();
    if (tween) {
      const p = Math.min(1, (now - tween.t0) / tween.dur);
      const ms = tween.from + (tween.to - tween.from) * easeInOut(p);
      const view = tween.center ? NS.clampView({ startMs: ms - s.view.spanMs / 2, spanMs: s.view.spanMs }) : keepVisible(ms, s.view, false);
      store.set({ ms, view });
      if (p >= 1) tween = null;
    } else if (fling) {
      const step = fling.v * Math.min(dt, 0.05);
      fling.raw = U.clamp(fling.raw + step, E.bounds.minMs, E.bounds.maxMs);
      fling.v *= Math.exp(-FLING_DECAY * Math.min(dt, 0.05));
      const ms = snapMs(fling.raw, fling.ref, s.view.spanMs);
      let view = s.view;
      if (fling.tape) view = NS.clampView({ startMs: s.view.startMs + step, spanMs: s.view.spanMs });
      else if (fling.center) view = NS.clampView({ startMs: ms - s.view.spanMs / 2, spanMs: s.view.spanMs });
      else view = keepVisible(ms, s.view, false);
      store.set({ ms, view });
      const slow = Math.abs(fling.v) < (fling.center ? E.MS.month : s.view.spanMs * 0.04);
      if (slow || fling.raw <= E.bounds.minMs || fling.raw >= E.bounds.maxMs) fling = null;
    } else if (s.playing) {
      const sp = U.SPEEDS.find((x) => x.id === s.speed).msPerSec;
      let ms = s.ms + s.dir * sp * Math.min(dt, 0.1);
      let playing = true;
      if (ms >= E.bounds.maxMs || ms <= E.bounds.minMs) { ms = U.clamp(ms, E.bounds.minMs, E.bounds.maxMs); playing = false; }
      const view = NS.clampView({ startMs: ms - s.view.spanMs / 2, spanMs: s.view.spanMs });
      store.set({ ms, view, playing });
    }
    if (s.sensor === 'sim') {
      const t = (now - sensorStart) / 1000;
      store.set({ heading: U.norm360(sensorBase + 40 * Math.sin(t / 2.6) + 12 * Math.sin(t / 0.9)) });
    }
  }

  function tick(now) {
    const dt = (now - last) / 1000;
    last = now;
    advance(now, dt);
    const s = store.get();
    const key = `${s.ms}|${s.zodiac}`;
    let newFrame = false;
    if (key !== frameKey) {
      frame = E.frame(s.ms, { zodiac: s.zodiac, eclipticStepDeg: 5 }); // the only per-frame engine call
      frameKey = key;
      newFrame = true;
    }
    if (laneCache.pump(s.view, timeline.width(), s.zodiac, 6)) lanesVersion += 1;

    const labelsDue = now - lastLabels > (s.playing ? 600 : 120);
    const fIdx = focusIdxOf(s), method = methodOf(s);
    const iKey = `${frameKey}|${fIdx}|${method}`;
    if (iKey !== inflKey) {
      inflKey = iKey;
      infl = NS.focus.influences(frame, fIdx, method);
      const next = renderFocusJumps(s);
      const [role, roleShort] = focusRole(s);
      NS.focus.renderCard(focusEls, infl, { role, roleShort, nextJup: next[0].t, nextSat: next[1].t });
      dirtyCompass = true;
    }
    if (dirtyCompass || newFrame) {
      const ctx = { natal: skyNatal, updateLabels: labelsDue, ...astroNatal, focus: { idx: fIdx, lagnaIdx: lagnaIdxOf(s.zodiac), items: infl.items } };
      if (s.compassView === 'sky') sky.render(frame, s, ctx); else astro.render(frame, s, ctx);
      if (labelsDue) lastLabels = now;
      P.updateCard(s.selected, frame, s, natal, nowMs());
      dirtyCompass = false;
    }
    if (newFrame) {
      const age = E.age(s.ms);
      knobLabel = `age ${age.years} · ${P.relativeShort(s.ms, nowMs())}`;
      P.updateReadout(s, frame, age, getMoments(s.zodiac), nowMs(), person);
      if (now - lastAria > (s.playing ? 500 : 60)) {
        lastAria = now;
        slider.setAttribute('aria-valuenow', String(Math.round(s.ms)));
        slider.setAttribute('aria-valuetext', `${U.dateLong(s.ms)}, ${U.time12(s.ms)}. Age ${age.years} years, ${age.months} months, ${age.days} days; day ${age.totalDays.toLocaleString('en-GB')} of your life.`);
      }
    }
    timeline.render(s, { focusIdx: fIdx, relative: knobLabel, natalSigns, nowMs: nowMs(), moments: getMoments(s.zodiac), lanesVersion, momentsVersion });
    requestAnimationFrame(tick);
  }

  if (window.matchMedia('(max-width: 720px)').matches) document.querySelector('.pitch').open = false;
  renderMoments();
  syncFocusUi(store.get());
  P.syncRadios(document.querySelector('[aria-label="Compass view"]'), 'sky', 'view');
  P.syncRadios(document.querySelector('[aria-label="Zodiac"]'), 'sidereal', 'zodiac');
  setSensorLabel('off');
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { lanesVersion += 1; timeline.resize(); });
  requestAnimationFrame(tick);

  NS.debug = { store, actions };
})(window.HYS = window.HYS || {});
