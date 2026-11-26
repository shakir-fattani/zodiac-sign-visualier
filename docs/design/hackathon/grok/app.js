/* Ahead — life-line, sky dial, and the real SkyEngine. */
(function () {
  "use strict";

  var SKY = window.MeridianSky;
  var Engine = window.SkyEngine;
  SKY.selfTest();

  var PKT = 5 * 60 * 60 * 1000;
  var BODIES = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto", "Rahu", "Ketu"];
  var ABOUT = {
    Sun: "The star we live by. A year is one trip around the zodiac.",
    Moon: "Our satellite. It changes sign about every two and a half days.",
    Mercury: "The smallest planet. It stays near the Sun in the sky.",
    Venus: "The brightest planet, seen at dawn or in the evening.",
    Mars: "The red planet. It takes about six weeks to cross a sign.",
    Jupiter: "A bright, slow planet. About a year in each sign.",
    Saturn: "Pale and slow. About two and a half years in a sign.",
    Uranus: "Too faint for the naked eye. About seven years in a sign.",
    Neptune: "A far blue planet, invisible without a telescope.",
    Pluto: "A dwarf planet beyond Neptune.",
    Rahu: "The north node of the Moon, where eclipses begin. It moves backward through the signs.",
    Ketu: "The south node, always opposite Rahu."
  };
  var DIRS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var ZOOM_LABEL = {
    "100y": "100 years", "20y": "20 years", "5y": "5 years", "1y": "1 year",
    "3mo": "3 months", "1mo": "1 month", "1wk": "1 week", "1d": "1 day", "6h": "6 hours", "1h": "1 hour"
  };
  var SPEEDS = { minute: Engine.MS.minute, hour: Engine.MS.hour, day: Engine.MS.day, month: Engine.MS.month };
  var SPEED_WORDS = { minute: "one minute", hour: "one hour", day: "one day", month: "one month" };
  var TWILIGHT = { day: "Daylight", civil: "Civil twilight", nautical: "Nautical twilight", astronomical: "Astronomical twilight", night: "Night" };

  var $ = function (id) { return document.getElementById(id); };
  var futureEl = $("future");
  var ageEl = $("age");
  var clockEl = $("clock");
  var playBtn = $("play");
  var reverseBtn = $("reverse");
  var dateInput = $("date");
  var timeInput = $("time");
  var skyCanvas = $("sky");
  var skyline = $("skyline");
  var facingEl = $("facing");
  var roster = $("roster");
  var starList = $("stars");
  var belowBox = $("below");
  var headingRange = $("heading");
  var turnDetails = $("turn");
  var lifeCanvas = $("life-canvas");
  var scrub = $("scrub");
  var pan = $("pan");
  var track = $("track");
  var laneNames = $("lane-names");
  var hiddenNote = $("hidden-note");
  var spanReadout = $("span-readout");
  var card = $("card");
  var edgeLeft = $("edge-left");
  var edgeRight = $("edge-right");
  var announceEl = $("announce");
  var hold = $("hold");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var partFmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Karachi",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", weekday: "long", hourCycle: "h23"
  });

  var now0 = clampMs(Date.now());
  var five = Engine.zoomLevels.filter(function (z) { return z.id === "5y"; })[0];
  var state = {
    cursor: now0,
    span: five.spanMs,
    viewStart: now0 - five.spanMs * 0.22,
    zodiac: "tropical",
    mode: "sky",
    showBelow: true,
    heading: 0,
    playing: false,
    direction: 1,
    speed: "day",
    selected: { type: "body", id: "Sun" },
    snapTod: (now0 + PKT) % 86400000,
    hits: [],
    laneKey: "",
    starKey: "",
    lastTs: null,
    acc: 0,
    lastAria: 0,
    summary: "",
    focusIndex: 6,
    focusPinned: false,
    affectKey: ""
  };
  state.focusIndex = ownSignIndex();
  clampView();

  var motion = {
    pointers: new Map(),
    mode: null,
    originX: 0,
    originCursor: 0,
    originView: 0,
    width: 1,
    span: 1,
    moved: false,
    samples: [],
    pinch: null,
    coast: null,
    lastCoast: null
  };
  var laneCache = new Map();
  var scheduled = false;

  function clampMs(ms) {
    return Math.min(Engine.bounds.maxMs, Math.max(Engine.bounds.minMs, ms));
  }
  function norm(deg) {
    return ((deg % 360) + 360) % 360;
  }
  function parts(ms) {
    var bag = {};
    partFmt.formatToParts(ms).forEach(function (p) { bag[p.type] = p.value; });
    return bag;
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function daysInMonth(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function parseKT(y, month, day, hour, minute) {
    var dim = daysInMonth(y, month);
    var d = Math.min(day, dim);
    var ms = Date.parse(y + "-" + pad(month) + "-" + pad(d) + "T" + pad(hour) + ":" + pad(minute) + ":00+05:00");
    return clampMs(ms);
  }
  function addYears(ms, n) {
    var p = parts(ms);
    return parseKT(+p.year + n, +p.month, +p.day, +p.hour, +p.minute);
  }
  function atBirthday(age) {
    var p = parts(Engine.birthMs);
    return parseKT(+p.year + age, +p.month, +p.day, +p.hour, +p.minute);
  }
  function nextBirthday() {
    var p = parts(Engine.birthMs);
    var n = parts(Date.now());
    var c = parseKT(+n.year, +p.month, +p.day, +p.hour, +p.minute);
    if (c <= Date.now()) c = parseKT(+n.year + 1, +p.month, +p.day, +p.hour, +p.minute);
    return c;
  }
  function clockLine(ms) {
    var p = parts(ms);
    return p.weekday + " " + Number(p.day) + " " + MONTHS[+p.month - 1] + " " + p.year + ", " + p.hour + ":" + p.minute;
  }
  function shortDate(ms) {
    var p = parts(ms);
    return Number(p.day) + " " + MONTHS[+p.month - 1].slice(0, 3) + " " + p.year;
  }
  function ageSentence(a) {
    var u = function (n, w) { return n + " " + w + (n === 1 ? "" : "s"); };
    return u(a.years, "year") + ", " + u(a.months, "month") + " and " + u(a.days, "day");
  }
  function aheadPhrase(ms) {
    var now = Date.now();
    var delta = ms - now;
    if (Math.abs(delta) < 45 * 60 * 1000) return "You are here";
    var days = Math.round(delta / 86400000);
    var sign = days > 0 ? 1 : days < 0 ? -1 : (delta > 0 ? 1 : -1);
    var ad = Math.abs(days);
    if (ad === 0) return sign > 0 ? "Later today" : "Earlier today";
    if (ad === 1) return sign > 0 ? "Tomorrow" : "Yesterday";
    var suffix = sign > 0 ? "ahead" : "ago";
    if (ad < 60) return ad + " days " + suffix;
    var years = Math.floor(ad / 365.2425);
    var months = Math.round((ad - years * 365.2425) / 30.436875);
    if (months === 12) { years += 1; months = 0; }
    if (years === 0) return Math.max(months, 1) + " months " + suffix;
    var y = years + (years === 1 ? " year" : " years");
    if (!months) return y + " " + suffix;
    return y + ", " + months + (months === 1 ? " month " : " months ") + suffix;
  }
  function whenKind(ms) {
    var d = ms - Date.now();
    if (Math.abs(d) < 45 * 60 * 1000) return "here";
    return d > 0 ? "future" : "past";
  }
  function degText(d) {
    var dd = Math.floor(Math.abs(d));
    var m = Math.round((Math.abs(d) - dd) * 60);
    if (m === 60) { dd += 1; m = 0; }
    return dd + "°" + pad(m) + "′";
  }
  function direction(az) { return DIRS[Math.round(norm(az) / 45) % 8]; }
  function wherePhrase(alt, az) {
    var dir = direction(az);
    var n = Math.round(Math.abs(alt));
    if (alt < -0.4) return "below the horizon, in the " + dir + ", " + n + "° down";
    if (alt < 15) return "low in the " + dir + ", " + n + "° up";
    if (alt >= 55) return "high in the " + dir + ", " + n + "° up";
    return "in the " + dir + ", " + n + "° up";
  }
  function posture(alt, az) {
    if (alt < -0.4) return "Below the horizon";
    if (alt >= 55) return "High";
    if (alt < 18 && az > 40 && az < 150) return "Rising";
    if (alt < 18 && az > 210 && az < 330) return "Setting";
    if (alt < 15) return "Low";
    return "Up";
  }
  function moonWords(frame) {
    var illum = frame.moon.illuminated;
    var waxing = norm(frame.moon.phaseAngle) <= 180;
    if (illum > 0.97) return "Full moon";
    if (illum < 0.04) return "New moon";
    if (illum < 0.38) return waxing ? "Waxing crescent" : "Waning crescent";
    if (illum < 0.62) return waxing ? "First quarter" : "Last quarter";
    return waxing ? "Waxing gibbous" : "Waning gibbous";
  }
  function inkFor(hex) {
    var n = parseInt(hex.slice(1), 16);
    var y = ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114;
    return y > 150 ? "#1a1a1a" : "#ffffff";
  }
  function theme() {
    var s = getComputedStyle(document.documentElement);
    var v = function (n) { return s.getPropertyValue(n).trim(); };
    return {
      past: v("--past"), ahead: v("--ahead"), hot: v("--ahead-hot"), here: v("--here"),
      ink: v("--ink"), rail: v("--rail-ink"), knob: v("--knob"), knobInk: v("--knob-ink"),
      panel: v("--panel"), muted: v("--muted"), line: v("--line"), lane: v("--lane")
    };
  }

  function clampView() {
    var min = Engine.bounds.minMs;
    var max = Engine.bounds.maxMs;
    if (state.span >= max - min) {
      state.viewStart = min;
      return;
    }
    if (state.viewStart < min) state.viewStart = min;
    if (state.viewStart + state.span > max) state.viewStart = max - state.span;
  }
  function nudgeView(lo, hi) {
    var x = (state.cursor - state.viewStart) / state.span;
    if (x > hi) state.viewStart = state.cursor - state.span * hi;
    if (x < lo) state.viewStart = state.cursor - state.span * lo;
    clampView();
  }
  function snapStep(ms, step) {
    var local = ms + PKT;
    return Math.round(local / step) * step - PKT;
  }
  function snap(ms) {
    if (state.span <= Engine.MS.hour) return clampMs(snapStep(ms, 5 * 60000));
    if (state.span < Engine.MS.day) return clampMs(snapStep(ms, Engine.MS.hour));
    var local = ms + PKT;
    var day = Math.round((local - state.snapTod) / 86400000) * 86400000;
    return clampMs(day + state.snapTod - PKT);
  }
  function ariaWhen() {
    var a = Engine.age(state.cursor);
    return clockLine(state.cursor) + ", " + aheadPhrase(state.cursor) + ", age " + ageSentence(a) + ", day " + a.totalDays;
  }
  function announce(text) {
    announceEl.textContent = "";
    announceEl.textContent = text;
  }

  function requestRender() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(function (ts) {
      scheduled = false;
      render(ts);
      if (state.playing || motion.coast) requestRender();
    });
  }

  function jumpTo(ms) {
    state.playing = false;
    motion.coast = null;
    state.cursor = clampMs(ms);
    state.snapTod = (state.cursor + PKT) % 86400000;
    state.viewStart = state.cursor - state.span * 0.28;
    clampView();
    announce(aheadPhrase(state.cursor) + ". " + clockLine(state.cursor));
    syncInputs();
    requestRender();
  }

  function syncInputs() {
    var p = parts(state.cursor);
    var ymd = p.year + "-" + p.month + "-" + p.day;
    var hm = p.hour + ":" + p.minute;
    if (document.activeElement !== dateInput) dateInput.value = ymd;
    if (document.activeElement !== timeInput) timeInput.value = hm;
  }

  function samplesFor(span) {
    var n = Math.round(span / (4 * Engine.MS.day));
    return Math.max(72, Math.min(150, n));
  }
  function getLanes(body, start, end, samples, zodiac) {
    var span = Math.max(1, end - start);
    var q = span / 20;
    var qs = Math.floor(start / q) * q;
    var qe = qs + span + q;
    var key = body + "|" + qs + "|" + qe + "|" + samples + "|" + zodiac;
    var hit = laneCache.get(key);
    if (!hit) {
      hit = Engine.lanes(body, qs, qe, samples, zodiac);
      laneCache.set(key, hit);
      if (laneCache.size > 80) laneCache.delete(laneCache.keys().next().value);
    }
    return hit;
  }

  function stepPlay(now) {
    if (!state.playing) { state.lastTs = null; return; }
    if (state.lastTs == null) { state.lastTs = now; return; }
    var dt = Math.min(0.1, (now - state.lastTs) / 1000);
    state.lastTs = now;
    var rate = SPEEDS[state.speed];
    if (reduceMotion.matches) {
      state.acc += dt;
      if (state.acc < 0.7) return;
      state.acc = 0;
      slide(state.direction * rate, true);
    } else {
      slide(state.direction * rate * dt, true);
    }
  }
  function stepCoast(now) {
    if (!motion.coast || state.playing) return;
    if (motion.lastCoast == null) { motion.lastCoast = now; return; }
    var dt = Math.min(0.05, (now - motion.lastCoast) / 1000);
    motion.lastCoast = now;
    if (motion.coast.kind === "scrub") {
      slide(motion.coast.vel * dt, false);
      motion.coast.vel *= Math.exp(-1.8 * dt);
      if (Math.abs(motion.coast.vel) < state.span / 7) {
        state.cursor = snap(state.cursor);
        nudgeView(0.12, 0.88);
        motion.coast = null;
        motion.lastCoast = null;
      }
    } else {
      state.viewStart += motion.coast.vel * dt;
      motion.coast.vel *= Math.exp(-2.4 * dt);
      clampView();
      if (Math.abs(motion.coast.vel) < state.span / 40) {
        motion.coast = null;
        motion.lastCoast = null;
      }
    }
  }
  function slide(delta, fromPlay) {
    var raw = state.cursor + delta;
    if (raw <= Engine.bounds.minMs) {
      state.cursor = Engine.bounds.minMs;
      state.playing = false;
      motion.coast = null;
      if (fromPlay) announce("This is the birth moment.");
    } else if (raw >= Engine.bounds.maxMs) {
      state.cursor = Engine.bounds.maxMs;
      state.playing = false;
      motion.coast = null;
      if (fromPlay) announce("This is age 100.");
    } else {
      state.cursor = raw;
    }
    if (fromPlay) nudgeView(0.18, 0.78);
    else nudgeView(0.08, 0.92);
  }

  var NATURE = { Jupiter: 1, Venus: 1, Saturn: -1, Mars: -1, Rahu: -1, Ketu: -1, Sun: 0, Moon: 0, Mercury: 0, Uranus: 0, Neptune: 0, Pluto: 0 };

  function ownSignIndex() {
    var label = state.zodiac === "sidereal" ? Engine.person.vedic.rashi : Engine.person.western.sun;
    var name = String(label).split(" ")[0];
    for (var i = 0; i < SKY.SIGNS.length; i++) {
      if (SKY.SIGNS[i].name === name) return i;
    }
    return 0;
  }
  function bodySignIndex(body) {
    for (var i = 0; i < SKY.SIGNS.length; i++) {
      if (SKY.SIGNS[i].name === body.sign) return i;
    }
    return 0;
  }
  function risingIndex(frame) {
    var lon = frame.ascendant.tropical - (state.zodiac === "sidereal" ? frame.ayanamsa : 0);
    return Math.floor(norm(lon) / 30) % 12;
  }
  function vedicHouses(id) {
    if (id === "Mars") return { 4: 1, 7: 1, 8: 1 };
    if (id === "Jupiter" || id === "Rahu" || id === "Ketu") return { 5: 1, 7: 1, 9: 1 };
    if (id === "Saturn") return { 3: 1, 7: 1, 10: 1 };
    return { 7: 1 };
  }
  function westernOf(house) {
    if (house === 1) return "conjunction";
    if (house === 3 || house === 11) return "sextile";
    if (house === 4 || house === 10) return "square";
    if (house === 5 || house === 9) return "trine";
    if (house === 7) return "opposition";
    return "";
  }
  function ordinal(n) {
    if (n === 3) return "3rd";
    return n + "th";
  }
  function toneWord(score) {
    if (score >= 1) return "supportive";
    if (score <= -1) return "challenging";
    return "mixed";
  }
  function influences(frame) {
    var focus = state.focusIndex;
    var signName = SKY.SIGNS[focus].name;
    var kind = whenKind(state.cursor);
    var be = kind === "future" ? "will be" : kind === "past" ? "was" : "is";
    var aspects = kind === "future" ? "will aspect" : kind === "past" ? "aspected" : "aspects";
    var out = [];
    BODIES.forEach(function (id) {
      var body = null;
      for (var i = 0; i < frame.bodies.length; i++) if (frame.bodies[i].id === id) body = frame.bodies[i];
      if (!body) return;
      var from = bodySignIndex(body);
      var house = ((focus - from + 12) % 12) + 1;
      var occupy = house === 1;
      var western = westernOf(house);
      var vedic = !occupy && !!vedicHouses(id)[house];
      if (!occupy && !western && !vedic) return;
      var base = NATURE[id] || 0;
      var mod = western === "trine" || western === "sextile" ? 1 : western === "square" || western === "opposition" ? -1 : 0;
      var score = base + mod;
      var tone = toneWord(score);
      var baseWord = base > 0 ? "supportive" : base < 0 ? "challenging" : "mixed";
      var labeled = tone.charAt(0).toUpperCase() + tone.slice(1);
      var why = labeled + ".";
      if (mod > 0) why = "A " + western + " softens a " + baseWord + " planet: " + labeled + ".";
      if (mod < 0) why = "A " + western + " sharpens a " + baseWord + " planet: " + labeled + ".";
      var sentence;
      if (occupy) sentence = id + " " + be + " in " + signName + " (conjunction). " + why;
      else {
        var how = [];
        if (western) how.push("a " + western);
        if (vedic) how.push("its " + ordinal(house) + " Vedic glance");
        sentence = id + " in " + SKY.SIGNS[from].name + " " + aspects + " " + signName + " by " + how.join(" and ") + ". " + why;
      }
      out.push({ id: id, occupy: occupy, kind: occupy ? "occupy" : "aspect", tone: tone, score: tone === "supportive" ? 1 : tone === "challenging" ? -1 : 0, sentence: sentence });
    });
    return out;
  }
  function overallTone(list) {
    if (!list.length) return "quiet";
    var s = 0;
    list.forEach(function (item) { s += item.score; });
    if (s > 0) return "supportive";
    if (s < 0) return "challenging";
    return "mixed";
  }
  function jupiterSignAt(ms) {
    var frame = Engine.frame(ms, { zodiac: state.zodiac, eclipticStepDeg: 30 });
    for (var i = 0; i < frame.bodies.length; i++) {
      if (frame.bodies[i].id === "Jupiter") return bodySignIndex(frame.bodies[i]);
    }
    return -1;
  }
  function nextIngress(fromMs, signIndex) {
    var step = 8 * Engine.MS.day;
    var max = Engine.bounds.maxMs;
    var t = fromMs;
    if (jupiterSignAt(t) === signIndex) {
      while (t < max && jupiterSignAt(t) === signIndex) t += step;
    }
    var guard = 0;
    while (t < max && jupiterSignAt(t) !== signIndex) {
      t += step;
      if (++guard > 5000) return null;
    }
    if (t >= max) return null;
    var lo = Math.max(Engine.bounds.minMs, t - step);
    var hi = Math.min(max, t);
    while (hi - lo > Engine.MS.hour) {
      var mid = (lo + hi) / 2;
      if (jupiterSignAt(mid) === signIndex) hi = mid;
      else lo = mid;
    }
    return hi;
  }

  function render(ts) {
    var now = ts || performance.now();
    stepCoast(now);
    stepPlay(now);
    var frame = Engine.frame(state.cursor, { zodiac: state.zodiac, eclipticStepDeg: 5 });
    var affect = influences(frame);
    paintLead();
    paintCard(frame);
    paintDial(frame, affect);
    paintAffect(frame, affect);
    paintLife();
    paintChrome(frame, now);
  }

  function paintLead() {
    var kind = whenKind(state.cursor);
    document.body.setAttribute("data-when", kind);
    futureEl.textContent = aheadPhrase(state.cursor);
    var age = Engine.age(state.cursor);
    ageEl.textContent = ageSentence(age);
    clockEl.textContent = clockLine(state.cursor) + "  ·  day " + age.totalDays.toLocaleString("en-GB");
    playBtn.textContent = state.playing ? "Pause" : "Play";
    playBtn.setAttribute("aria-pressed", state.playing ? "true" : "false");
    reverseBtn.setAttribute("aria-pressed", state.playing && state.direction === -1 ? "true" : "false");
    reverseBtn.classList.toggle("is-on", state.playing && state.direction === -1);
  }

  function paintCard(frame) {
    var sel = state.selected;
    var ms = state.cursor;
    var when = clockLine(ms);
    var kind = whenKind(ms);
    var title = sel.id;
    var lines = [];
    var status = "";
    var extra = "";
    if (sel.type === "body") {
      var body = frame.bodies.filter(function (b) { return b.id === sel.id; })[0];
      if (!body) return;
      title = body.id;
      var place = wherePhrase(body.altitude, body.azimuth);
      status = posture(body.altitude, body.azimuth);
      var verb = kind === "future" ? "will be" : kind === "past" ? "was" : "is";
      var lead = kind === "here"
        ? "Right now, " + body.id + " is " + place + "."
        : "On " + when + ", " + body.id + " " + verb + " " + place + ".";
      lines.push(lead);
      extra = body.sign + " " + degText(body.degreeInSign) + " · nakshatra " + body.nakshatra;
      var about = ABOUT[body.id] || "";
      var tr = Engine.transits(ms);
      var w = tr.western.filter(function (t) { return t.id === body.id; })[0];
      var v = tr.vedic.filter(function (t) { return t.id === body.id; })[0];
      var house = "";
      if (state.zodiac === "sidereal" && v) house = "House " + v.houseFromLagna + " from the lagna.";
      else if (w) house = "House " + w.natalHouse + " of the Western birth chart.";
      var retro = w && w.retrograde ? " Moving backward through the signs." : "";
      fillCard(title, lines[0], status, extra, about + retro, house);
      return;
    }
    if (sel.type === "star") {
      var star = frame.stars.filter(function (s) { return s.id === sel.id; })[0];
      if (!star) return;
      var sPlace = wherePhrase(star.altitude, star.azimuth);
      status = posture(star.altitude, star.azimuth);
      var sVerb = kind === "future" ? "will be" : kind === "past" ? "was" : "is";
      var sLead = kind === "here"
        ? "Right now, " + star.name + " is " + sPlace + "."
        : "On " + when + ", " + star.name + " " + sVerb + " " + sPlace + ".";
      var yoga = "";
      if (star.yogataraOf != null) {
        yoga = "Yogatara of " + SKY.NAKSHATRAS[star.yogataraOf] + ", nakshatra " + (star.yogataraOf + 1) + ".";
      }
      fillCard(star.name, sLead, status, "Magnitude " + star.mag.toFixed(2), yoga || "A fixed star, not one of the wandering planets.", "");
      return;
    }
    if (sel.type === "asc") {
      var ascLon = frame.ascendant.tropical - (state.zodiac === "sidereal" ? frame.ayanamsa : 0);
      ascLon = norm(ascLon);
      var sign = SKY.SIGNS[Math.floor(ascLon / 30) % 12];
      var deg = ascLon % 30;
      var live = sign.name + " " + degText(deg);
      var leadA = kind === "future"
        ? "On " + when + ", " + live + " will be rising."
        : kind === "past"
          ? "On " + when + ", " + live + " was rising."
          : "Right now, " + live + " is rising.";
      fillCard("Ascendant", leadA, "Rising", live, "The degree of the zodiac on the eastern horizon. It changes about every two hours.", "");
      return;
    }
    if (sel.type === "mc") {
      var mcLon = norm(frame.midheaven.tropical - (state.zodiac === "sidereal" ? frame.ayanamsa : 0));
      var mcSign = SKY.SIGNS[Math.floor(mcLon / 30) % 12];
      fillCard("Midheaven", "The midheaven is the sign that culminates overhead.", "High", mcSign.name + " " + degText(mcLon % 30), "On the astrolabe it is the MC mark.", "");
    }
  }

  function fillCard(title, lead, status, meta, about, house) {
    card.replaceChildren();
    var h = document.createElement("h2");
    h.id = "card-title";
    h.textContent = title;
    var p1 = document.createElement("p");
    p1.textContent = lead;
    var p2 = document.createElement("p");
    p2.className = "status";
    p2.textContent = status + (meta ? " · " + meta : "");
    card.appendChild(h);
    card.appendChild(p1);
    card.appendChild(p2);
    if (about) {
      var p3 = document.createElement("p");
      p3.textContent = about;
      card.appendChild(p3);
    }
    if (house) {
      var p4 = document.createElement("p");
      p4.textContent = house;
      card.appendChild(p4);
    }
  }

  function paintDial(frame, affect) {
    var drawn = SKY.draw(skyCanvas, {
      mode: state.mode,
      frame: frame,
      zodiac: state.zodiac,
      showBelow: state.showBelow,
      heading: state.heading,
      selectedId: state.selected.id,
      focusIndex: state.focusIndex,
      risingIndex: risingIndex(frame),
      links: (affect || []).map(function (item) { return { id: item.id, kind: item.kind }; })
    });
    state.hits = drawn.hits;
    state.summary = drawn.summary;
    skyline.textContent = (TWILIGHT[frame.twilight] || frame.twilight) + ", " + moonWords(frame).toLowerCase() + ".";
    var hdg = norm(state.heading);
    facingEl.textContent = hdg < 1 || hdg > 359
      ? "North at the top. East is on the left."
      : direction(hdg).charAt(0).toUpperCase() + direction(hdg).slice(1) + " at the top. Time unchanged.";
    skyCanvas.setAttribute("role", "img");
    var label = drawn.summary + " " + clockLine(state.cursor);
    if (skyCanvas.getAttribute("aria-label") !== label) skyCanvas.setAttribute("aria-label", label);
    roster.querySelectorAll("button").forEach(function (b) {
      var on = state.selected.type === "body" && state.selected.id === b.dataset.id;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    syncStars(frame);
  }

  function syncStars(frame) {
    var ids = frame.stars.filter(function (s) { return s.bright || s.yogataraOf != null; }).map(function (s) { return s.id; });
    var key = ids.join("|");
    if (key === state.starKey) return;
    if (starList.contains(document.activeElement)) return;
    state.starKey = key;
    starList.replaceChildren();
    ids.forEach(function (id) {
      var star = frame.stars.filter(function (s) { return s.id === id; })[0];
      var b = document.createElement("button");
      b.type = "button";
      b.className = "btn";
      b.textContent = star.name;
      b.addEventListener("click", function () { select({ type: "star", id: id }); });
      starList.appendChild(b);
    });
  }

  function paintLife() {
    var colors = theme();
    var width = track.clientWidth;
    var rail = scrub.clientHeight || 84;
    var names = visibleBodies();
    var height = rail + names.ids.length * 20 + 10;
    if (Math.abs(parseFloat(lifeCanvas.style.height) - height) > 0.5) lifeCanvas.style.height = height + "px";
    document.documentElement.style.setProperty("--row", "20px");
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var bw = Math.max(1, Math.round(width * dpr));
    var bh = Math.max(1, Math.round(height * dpr));
    if (lifeCanvas.width !== bw || lifeCanvas.height !== bh) {
      lifeCanvas.width = bw;
      lifeCanvas.height = bh;
    }
    var ctx = lifeCanvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (width < 4) return;

    var start = state.viewStart;
    var span = state.span;
    var end = start + span;
    function xOf(ms) { return ((ms - start) / span) * width; }
    var now = Date.now();
    var todayX = xOf(now);
    var cursorX = xOf(state.cursor);

    ctx.fillStyle = colors.lane;
    ctx.fillRect(0, 0, width, height);
    roundRect(ctx, 0, 16, width, rail - 18, 10);
    ctx.save();
    ctx.clip();
    var pastEnd = Math.max(0, Math.min(width, todayX));
    ctx.fillStyle = colors.past;
    ctx.fillRect(0, 0, pastEnd, rail);
    ctx.fillStyle = colors.ahead;
    ctx.fillRect(pastEnd, 0, width - pastEnd, rail);
    var hotA = Math.min(cursorX, todayX);
    var hotB = Math.max(cursorX, todayX);
    if (now >= Engine.bounds.minMs && now <= Engine.bounds.maxMs && hotB > hotA) {
      ctx.fillStyle = state.cursor >= now ? colors.hot : colors.past;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(Math.max(0, hotA), 0, Math.min(width, hotB) - Math.max(0, hotA), rail);
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    var ticks = Engine.ticks({ startMs: start, spanMs: span }, width);
    ctx.font = '11px "Atkinson Hyperlegible", sans-serif';
    ctx.textBaseline = "top";
    ctx.fillStyle = colors.muted;
    var lastLabel = -999;
    ticks.minor.forEach(function (t) {
      var x = xOf(t);
      if (x < 0 || x > width) return;
      ctx.fillRect(x, 16, 1, 6);
    });
    ticks.major.forEach(function (tick) {
      var x = xOf(tick.t);
      if (x < 0 || x > width) return;
      ctx.fillRect(x, 16, 1, 10);
      var w = ctx.measureText(tick.label).width;
      var lx = Math.min(width - w - 2, Math.max(2, x + 3));
      if (lx > lastLabel + 4) {
        ctx.fillText(tick.label, lx, 0);
        lastLabel = lx + w;
      }
    });

    ctx.font = '12px "Atkinson Hyperlegible", sans-serif';
    ctx.textBaseline = "middle";
    var bandMid = 16 + (rail - 18) / 2;
    if (todayX > 70) {
      ctx.fillStyle = colors.rail;
      ctx.globalAlpha = 0.8;
      ctx.fillText("Lived", 10, bandMid);
      ctx.globalAlpha = 1;
    }
    if (todayX < width - 80) {
      ctx.fillStyle = colors.rail;
      var aheadW = ctx.measureText("Ahead").width;
      ctx.fillText("Ahead", width - aheadW - 10, bandMid);
    }

    if (now >= start && now <= end) {
      ctx.strokeStyle = colors.here;
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(todayX, 18);
      ctx.lineTo(todayX, height);
      ctx.stroke();
      ctx.setLineDash([]);
      if (Math.abs(todayX - cursorX) > 56) {
        ctx.font = '11px "Atkinson Hyperlegible", sans-serif';
        ctx.fillStyle = colors.here;
        ctx.textAlign = "center";
        var labelX = Math.max(46, Math.min(width - 46, todayX));
        ctx.fillText("You are here", labelX, 28);
        ctx.textAlign = "left";
      }
    }

    var birthX = xOf(Engine.birthMs);
    if (birthX >= 0 && birthX <= width) {
      ctx.fillStyle = colors.ink;
      ctx.beginPath();
      ctx.moveTo(birthX, rail - 14);
      ctx.lineTo(birthX + 5, rail - 8);
      ctx.lineTo(birthX, rail - 2);
      ctx.lineTo(birthX - 5, rail - 8);
      ctx.closePath();
      ctx.fill();
    }

    var samples = samplesFor(span);
    var interval = span / samples;
    var hidden = [];
    names.ids.forEach(function (id, row) {
      var y = rail + row * 20;
      var lanes = getLanes(id, start, end, samples, state.zodiac);
      lanes.forEach(function (seg) {
        var a = Math.max(seg.startMs, start);
        var b = Math.min(seg.endMs, end);
        if (b <= a) return;
        var x0 = xOf(a);
        var x1 = xOf(b);
        var color = SKY.SIGNS[seg.signIndex].color;
        var wide = Math.max(1, x1 - x0);
        ctx.fillStyle = color;
        ctx.fillRect(x0, y + 3, wide, 14);
        if (seg.signIndex === state.focusIndex) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(x0, y + 3, wide, 14);
          ctx.clip();
          ctx.strokeStyle = inkFor(color);
          ctx.lineWidth = 1;
          for (var xh = x0 - 14; xh < x1 + 14; xh += 5) {
            ctx.beginPath();
            ctx.moveTo(xh, y + 17);
            ctx.lineTo(xh + 14, y + 3);
            ctx.stroke();
          }
          ctx.restore();
          ctx.strokeStyle = colors.ink;
          ctx.lineWidth = 1.25;
          ctx.strokeRect(x0 + 0.5, y + 3.5, Math.max(0, wide - 1), 13);
        }
        if (x1 - x0 > 28) {
          ctx.fillStyle = inkFor(color);
          ctx.font = '10px "Atkinson Hyperlegible", sans-serif';
          ctx.textBaseline = "middle";
          ctx.fillText(SKY.SIGNS[seg.signIndex].abbr, x0 + 3, y + 10);
        }
      });
    });
    names.hidden.forEach(function (id) { hidden.push(id); });
    hiddenNote.textContent = hidden.length ? "Zoom in to see " + hidden.join(", ") + "." : "";

    if (cursorX >= -20 && cursorX <= width + 20) {
      ctx.strokeStyle = colors.knob;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cursorX, 20);
      ctx.lineTo(cursorX, height);
      ctx.stroke();
      ctx.beginPath();
      ctx.fillStyle = colors.knob;
      ctx.arc(cursorX, bandMid, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = colors.panel;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cursorX - 6, bandMid);
      ctx.lineTo(cursorX - 6, bandMid - 7);
      ctx.moveTo(cursorX, bandMid + 2);
      ctx.lineTo(cursorX, bandMid - 9);
      ctx.moveTo(cursorX + 6, bandMid);
      ctx.lineTo(cursorX + 6, bandMid - 7);
      ctx.stroke();
      var pill = shortDate(state.cursor);
      ctx.font = '12px "Atkinson Hyperlegible", sans-serif';
      var pw = ctx.measureText(pill).width + 14;
      var px = cursorX + 28;
      if (px + pw > width - 4) px = cursorX - 28 - pw;
      ctx.fillStyle = colors.panel;
      roundRect(ctx, px, bandMid - 12, pw, 24, 8);
      ctx.fill();
      ctx.strokeStyle = colors.line;
      ctx.stroke();
      ctx.fillStyle = colors.ink;
      ctx.textBaseline = "middle";
      ctx.fillText(pill, px + 7, bandMid);
    }

    var showLeft = state.cursor < start;
    var showRight = state.cursor > end;
    edgeLeft.hidden = !showLeft;
    edgeRight.hidden = !showRight;
    if (showLeft) edgeLeft.textContent = shortDate(state.cursor);
    if (showRight) edgeRight.textContent = shortDate(state.cursor);

    var near = nearestZoom();
    spanReadout.textContent = near.close ? ZOOM_LABEL[near.id] + " on screen" : "Between the marked zooms";
    document.querySelectorAll("#zooms button").forEach(function (b) {
      var on = near.close && b.dataset.value === near.id;
      b.setAttribute("aria-checked", on ? "true" : "false");
      b.classList.toggle("is-on", on);
      b.tabIndex = on ? 0 : -1;
    });
  }

  function visibleBodies() {
    var samples = samplesFor(state.span);
    var interval = state.span / samples;
    var ids = [];
    var hidden = [];
    BODIES.forEach(function (id) {
      if (Engine.laneResolvable(id, interval)) ids.push(id);
      else hidden.push(id);
    });
    var key = ids.join("|");
    if (key !== state.laneKey) {
      state.laneKey = key;
      laneNames.replaceChildren();
      ids.forEach(function (id) {
        var s = document.createElement("span");
        s.textContent = id;
        laneNames.appendChild(s);
      });
    }
    return { ids: ids, hidden: hidden };
  }

  function nearestZoom() {
    var best = Engine.zoomLevels[0];
    var bestD = Infinity;
    Engine.zoomLevels.forEach(function (z) {
      var d = Math.abs(Math.log(z.spanMs) - Math.log(state.span));
      if (d < bestD) { bestD = d; best = z; }
    });
    return { id: best.id, close: bestD < 0.15 };
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function paintChrome(frame, now) {
    syncRadios($("viewmode"), state.mode);
    syncRadios($("zodiac"), state.zodiac);
    syncRadios($("speeds"), state.speed);
    headingRange.value = String(Math.round(norm(state.heading)));
    headingRange.setAttribute("aria-valuetext", facingEl.textContent);
    if (!state.playing && !motion.coast && document.activeElement !== dateInput && document.activeElement !== timeInput) {
      syncInputs();
    } else if (state.playing || motion.coast) {
      var p = parts(state.cursor);
      if (document.activeElement !== dateInput && dateInput.value.slice(0, 7) !== p.year + "-" + p.month) {
        /* keep the field current without fighting a mid-edit; update when the day changes */
      }
      if (document.activeElement !== dateInput) dateInput.value = p.year + "-" + p.month + "-" + p.day;
      if (document.activeElement !== timeInput && state.span < Engine.MS.day * 3) timeInput.value = p.hour + ":" + p.minute;
    }
    if (now - state.lastAria > 700 || (!state.playing && !motion.coast)) {
      scrub.setAttribute("aria-valuemin", String(Engine.bounds.minMs));
      scrub.setAttribute("aria-valuemax", String(Engine.bounds.maxMs));
      scrub.setAttribute("aria-valuenow", String(Math.round(state.cursor)));
      scrub.setAttribute("aria-valuetext", ariaWhen());
      state.lastAria = now;
    }
  }

  function syncRadios(root, value) {
    if (!root) return;
    root.querySelectorAll('[role="radio"]').forEach(function (r) {
      var on = r.dataset.value === value;
      r.setAttribute("aria-checked", on ? "true" : "false");
      r.classList.toggle("is-on", on);
      if (root.id !== "zooms") r.tabIndex = on ? 0 : -1;
    });
  }

  function paintAffect(frame, list) {
    var sign = SKY.SIGNS[state.focusIndex];
    var kind = whenKind(state.cursor);
    var title = kind === "here"
      ? "How " + sign.name + " is affected right now"
      : kind === "future"
        ? "How " + sign.name + " is affected on " + shortDate(state.cursor)
        : "How " + sign.name + " was affected on " + shortDate(state.cursor);
    var occ = list.filter(function (item) { return item.occupy; });
    var when = kind === "here" ? "now" : "then";
    var occText = occ.length
      ? "In " + sign.name + " " + when + ": " + occ.map(function (item) { return item.id; }).join(", ") + "."
      : "In " + sign.name + " " + when + ": no planet.";
    var tone = overallTone(list);
    var overall = !list.length
      ? "No planet is in " + sign.name + " or aspects it. The tone is quiet."
      : tone === "supportive"
        ? "Overall, " + sign.name + " is supported."
        : tone === "challenging"
          ? "Overall, " + sign.name + " is under strain."
          : "Overall, " + sign.name + " is mixed.";
    var yours = state.focusIndex === ownSignIndex();
    var jLabel = yours ? "Next time Jupiter enters your sign" : "Next time Jupiter enters " + sign.name;
    var jumpBtn = $("jupiter-next");
    if (jumpBtn.textContent !== jLabel) jumpBtn.textContent = jLabel;
    var rise = risingIndex(frame);
    var own = ownSignIndex();
    document.querySelectorAll("#signs button").forEach(function (b) {
      var i = Number(b.dataset.index);
      var on = i === state.focusIndex;
      b.classList.toggle("is-on", on);
      b.classList.toggle("is-rising", i === rise);
      b.setAttribute("aria-checked", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
      var tag = b.querySelector(".tag");
      var tagText = i === own ? "You" : i === rise ? "Rise" : "";
      if (tagText) {
        if (!tag) {
          tag = document.createElement("span");
          tag.className = "tag";
          b.appendChild(tag);
        }
        tag.textContent = tagText;
      } else if (tag) {
        tag.remove();
      }
      var label = SKY.SIGNS[i].name;
      if (i === own) label += ", your sign";
      if (i === rise) label += ", rising";
      if (b.getAttribute("aria-label") !== label) b.setAttribute("aria-label", label);
    });
    var key = title + "|" + occText + "|" + tone + "|" + overall + "|" + list.map(function (item) { return item.sentence; }).join("~");
    if (key === state.affectKey) return;
    state.affectKey = key;
    $("affect-title").textContent = title;
    $("occupants").textContent = occText;
    var toneEl = $("tone");
    toneEl.className = "tone " + tone;
    toneEl.querySelector("span").textContent = tone.charAt(0).toUpperCase() + tone.slice(1);
    $("overall").textContent = overall;
    var ul = $("influences");
    ul.replaceChildren();
    list.forEach(function (item) {
      var li = document.createElement("li");
      li.className = "tone " + item.tone;
      var mark = document.createElement("i");
      mark.setAttribute("aria-hidden", "true");
      var text = document.createElement("span");
      text.textContent = item.sentence;
      li.appendChild(mark);
      li.appendChild(text);
      ul.appendChild(li);
    });
  }

  function select(item) {
    state.selected = item;
    requestRender();
  }

  function bindRadios(root, apply) {
    var radios = [].slice.call(root.querySelectorAll('[role="radio"]'));
    radios.forEach(function (r, i) {
      r.addEventListener("click", function () {
        apply(r.dataset.value);
        requestRender();
      });
      r.addEventListener("keydown", function (e) {
        var dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (!dir) return;
        e.preventDefault();
        var next = radios[(i + dir + radios.length) % radios.length];
        next.click();
        next.focus();
      });
    });
  }

  function pointerAz(e) {
    var rect = skyCanvas.getBoundingClientRect();
    var x = e.clientX - (rect.left + rect.width / 2);
    var y = e.clientY - (rect.top + rect.height / 2);
    return (Math.atan2(-x, -y) * 180) / Math.PI;
  }

  function hitAt(e) {
    var rect = skyCanvas.getBoundingClientRect();
    var x = e.clientX - rect.left;
    var y = e.clientY - rect.top;
    var best = null;
    state.hits.forEach(function (h) {
      var d = Math.hypot(x - h.x, y - h.y);
      if (d <= h.hit && (!best || d < best.d)) best = { h: h, d: d };
    });
    return best && best.h;
  }

  var skyGesture = null;
  skyCanvas.addEventListener("pointerdown", function (e) {
    if (e.button != null && e.button !== 0) return;
    try { skyCanvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    skyGesture = {
      x: e.clientX,
      y: e.clientY,
      moved: false,
      heading: state.heading,
      az: pointerAz(e),
      rotate: state.mode === "sky"
    };
  });
  skyCanvas.addEventListener("pointermove", function (e) {
    if (!skyGesture) return;
    if (Math.hypot(e.clientX - skyGesture.x, e.clientY - skyGesture.y) > 6) skyGesture.moved = true;
    if (!skyGesture.moved || !skyGesture.rotate) return;
    state.heading = norm(skyGesture.heading + (skyGesture.az - pointerAz(e)));
    requestRender();
  });
  skyCanvas.addEventListener("pointerup", function (e) {
    if (!skyGesture) return;
    if (!skyGesture.moved) {
      var hit = hitAt(e);
      if (hit) select({ type: hit.type === "body" ? "body" : hit.type, id: hit.id });
    }
    skyGesture = null;
  });

  function trackPoint(e) {
    var rect = track.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top, w: rect.width, h: rect.height };
  }
  function knobX() {
    return ((state.cursor - state.viewStart) / state.span) * (track.clientWidth || 1);
  }

  track.addEventListener("pointerdown", function (e) {
    if (e.button != null && e.button !== 0) return;
    if (e.target === edgeLeft || e.target === edgeRight) return;
    motion.coast = null;
    state.playing = false;
    var pt = trackPoint(e);
    motion.pointers.set(e.pointerId, pt);
    try { track.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    if (motion.pointers.size >= 2) {
      startPinch();
      return;
    }
    var onRail = e.target === scrub || pt.y <= scrub.clientHeight;
    motion.width = pt.w;
    motion.span = state.span;
    motion.originX = e.clientX;
    motion.moved = false;
    motion.samples = [{ t: performance.now(), cursor: state.cursor, view: state.viewStart }];
    if (onRail) {
      motion.mode = "scrub";
      var near = Math.abs(pt.x - knobX()) <= 40;
      if (!near) state.cursor = clampMs(state.viewStart + (pt.x / pt.w) * state.span);
      motion.originCursor = state.cursor;
      scrub.focus();
      requestRender();
    } else {
      motion.mode = "pan";
      motion.originView = state.viewStart;
    }
  });
  track.addEventListener("pointermove", function (e) {
    if (!motion.pointers.has(e.pointerId)) return;
    var pt = trackPoint(e);
    motion.pointers.set(e.pointerId, pt);
    if (motion.pointers.size >= 2 && motion.pinch) {
      var pts = Array.from(motion.pointers.values());
      var dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (motion.pinch.dist > 0 && dist > 0) {
        var mid = (pts[0].x + pts[1].x) / 2;
        setSpan(motion.pinch.span * (motion.pinch.dist / dist), mid / pt.w, motion.pinch.time);
        requestRender();
      }
      return;
    }
    if (!motion.mode) return;
    if (Math.abs(e.clientX - motion.originX) > 5) motion.moved = true;
    if (motion.mode === "scrub") {
      var dx = e.clientX - motion.originX;
      state.cursor = clampMs(motion.originCursor + (dx / motion.width) * motion.span);
      nudgeView(0.08, 0.92);
      motion.samples.push({ t: performance.now(), cursor: state.cursor, view: state.viewStart });
      var cutoff = performance.now() - 90;
      motion.samples = motion.samples.filter(function (s) { return s.t >= cutoff; });
    } else if (motion.mode === "pan") {
      var dxp = e.clientX - motion.originX;
      state.viewStart = motion.originView - (dxp / motion.width) * motion.span;
      clampView();
      motion.samples.push({ t: performance.now(), cursor: state.cursor, view: state.viewStart });
    }
    requestRender();
  }, { passive: false });
  function endPointer(e) {
    motion.pointers.delete(e.pointerId);
    if (motion.pointers.size >= 2) return;
    if (motion.pinch && motion.pointers.size < 2) {
      motion.pinch = null;
      motion.mode = null;
      return;
    }
    if (!motion.mode) return;
    if (motion.mode === "scrub") {
      var vel = flickVelocity("cursor");
      var cap = state.span / 0.55;
      vel = Math.max(-cap, Math.min(cap, vel));
      if (!motion.moved) state.cursor = snap(state.viewStart + (trackPoint(e).x / motion.width) * state.span);
      else if (reduceMotion.matches || Math.abs(vel) < state.span / 6) state.cursor = snap(state.cursor);
      else {
        motion.coast = { kind: "scrub", vel: vel };
        motion.lastCoast = null;
      }
      nudgeView(0.12, 0.88);
    } else if (motion.mode === "pan" && motion.moved && !reduceMotion.matches) {
      var pvel = flickVelocity("view");
      if (Math.abs(pvel) > state.span / 8) {
        motion.coast = { kind: "pan", vel: pvel };
        motion.lastCoast = null;
      }
    }
    motion.mode = null;
    requestRender();
  }
  track.addEventListener("pointerup", endPointer);
  track.addEventListener("pointercancel", endPointer);

  function startPinch() {
    var pts = Array.from(motion.pointers.values());
    var dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    var mid = (pts[0].x + pts[1].x) / 2;
    var w = track.clientWidth || 1;
    motion.pinch = { dist: Math.max(dist, 1), span: state.span, time: state.viewStart + (mid / w) * state.span };
    motion.mode = "pinch";
  }
  function flickVelocity(key) {
    var s = motion.samples;
    if (s.length < 2) return 0;
    var a = s[0];
    var b = s[s.length - 1];
    var dt = (b.t - a.t) / 1000;
    if (dt < 0.016) return 0;
    return (b[key] - a[key]) / dt;
  }
  function setSpan(span, ratio, time) {
    var minS = Engine.zoomLevels[Engine.zoomLevels.length - 1].spanMs;
    var maxS = Engine.zoomLevels[0].spanMs;
    state.span = Math.max(minS, Math.min(maxS, span));
    state.viewStart = time - ratio * state.span;
    clampView();
  }

  track.addEventListener("wheel", function (e) {
    e.preventDefault();
    var rect = track.getBoundingClientRect();
    var ratio = (e.clientX - rect.left) / rect.width;
    var time = state.viewStart + ratio * state.span;
    if (e.ctrlKey || e.metaKey) {
      var factor = Math.exp(e.deltaY * 0.0016);
      setSpan(state.span * factor, ratio, time);
    } else {
      var delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      state.viewStart += (delta / rect.width) * state.span * 0.5;
      clampView();
    }
    requestRender();
  }, { passive: false });

  scrub.addEventListener("keydown", function (e) {
    var fine = state.span < Engine.MS.day;
    var step = fine ? Engine.MS.hour : Engine.MS.day;
    if (e.shiftKey && (e.key === "ArrowRight" || e.key === "ArrowLeft")) step *= fine ? 6 : 7;
    var map = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageDown: step * 10, PageUp: -step * 10 };
    if (e.key === "Home") { jumpTo(Engine.bounds.minMs); e.preventDefault(); return; }
    if (e.key === "End") { jumpTo(Engine.bounds.maxMs); e.preventDefault(); return; }
    if (map[e.key] == null) return;
    e.preventDefault();
    state.playing = false;
    motion.coast = null;
    slide(map[e.key], false);
    state.cursor = snap(state.cursor);
    requestRender();
  });

  playBtn.addEventListener("click", function () {
    if (state.playing) {
      state.playing = false;
      announce("Paused. " + ariaWhen());
    } else {
      state.direction = 1;
      state.playing = true;
      motion.coast = null;
      announce("Playing forward, " + SPEED_WORDS[state.speed] + " each second.");
    }
    requestRender();
  });
  reverseBtn.addEventListener("click", function () {
    if (state.playing && state.direction === -1) {
      state.playing = false;
      announce("Paused. " + ariaWhen());
    } else {
      state.direction = -1;
      state.playing = true;
      motion.coast = null;
      announce("Playing backward, " + SPEED_WORDS[state.speed] + " each second.");
    }
    requestRender();
  });

  bindRadios($("speeds"), function (value) { state.speed = value; });
  bindRadios($("viewmode"), function (value) { state.mode = value; });
  bindRadios($("zodiac"), function (value) {
    state.zodiac = value;
    laneCache.clear();
    if (!state.focusPinned) state.focusIndex = ownSignIndex();
    state.affectKey = "";
  });

  document.querySelectorAll("[data-jump]").forEach(function (b) {
    b.addEventListener("click", function () {
      var name = b.dataset.jump;
      var ms = name === "today" ? Date.now()
        : name === "birthday" ? nextBirthday()
        : name === "nextyear" ? addYears(Date.now(), 1)
        : atBirthday(+name);
      jumpTo(ms);
    });
  });
  $("jump-birth").addEventListener("click", function () { jumpTo(Engine.birthMs); });
  edgeLeft.addEventListener("click", function () { jumpTo(state.cursor); });
  edgeRight.addEventListener("click", function () { jumpTo(state.cursor); });

  function onWhenInput() {
    if (!dateInput.value) return;
    var hm = timeInput.value || "12:00";
    var ms = Date.parse(dateInput.value + "T" + hm + ":00+05:00");
    if (!isNaN(ms)) jumpTo(ms);
  }
  dateInput.addEventListener("change", onWhenInput);
  timeInput.addEventListener("change", onWhenInput);
  $("goto").addEventListener("submit", function (e) { e.preventDefault(); onWhenInput(); });

  belowBox.addEventListener("change", function () {
    state.showBelow = belowBox.checked;
    requestRender();
  });
  $("north").addEventListener("click", function () {
    state.heading = 0;
    headingRange.value = "0";
    requestRender();
  });
  headingRange.addEventListener("input", function () {
    state.heading = Number(headingRange.value);
    requestRender();
  });

  $("phone").addEventListener("click", function () { $("permit").showModal(); });
  $("deny").addEventListener("click", function () {
    $("permit").close();
    announce("North stays at the top.");
  });
  $("allow").addEventListener("click", function () {
    $("permit").close();
    state.mode = "sky";
    state.heading = 48;
    turnDetails.open = true;
    if (!state.orientationOn) {
      state.orientationOn = true;
      try {
        window.addEventListener("deviceorientation", function (ev) {
          if (typeof ev.webkitCompassHeading === "number") state.heading = ev.webkitCompassHeading;
          else if (typeof ev.alpha === "number") state.heading = norm(360 - ev.alpha);
          requestRender();
        });
      } catch (err) { /* simulated heading remains */ }
    }
    announce("Heading 48 degrees, simulated. The time has not changed.");
    requestRender();
  });

  BODIES.forEach(function (id) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "body";
    b.dataset.id = id;
    b.textContent = id;
    b.setAttribute("aria-pressed", id === "Sun" ? "true" : "false");
    b.addEventListener("click", function () { select({ type: "body", id: id }); });
    roster.appendChild(b);
  });

  var zooms = $("zooms");
  Engine.zoomLevels.forEach(function (z) {
    var b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "radio");
    b.dataset.value = z.id;
    b.textContent = ZOOM_LABEL[z.id];
    b.setAttribute("aria-checked", z.id === "5y" ? "true" : "false");
    zooms.appendChild(b);
  });
  bindRadios(zooms, function (id) {
    var level = Engine.zoomLevels.filter(function (z) { return z.id === id; })[0];
    var ratio = 0.28;
    if (state.cursor >= state.viewStart && state.cursor <= state.viewStart + state.span) {
      ratio = (state.cursor - state.viewStart) / state.span;
    }
    state.span = level.spanMs;
    state.viewStart = state.cursor - ratio * state.span;
    clampView();
  });

  var signBox = $("signs");
  SKY.SIGNS.forEach(function (sign, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "radio");
    b.dataset.index = String(i);
    b.dataset.value = String(i);
    var abbr = document.createElement("span");
    abbr.className = "abbr";
    abbr.textContent = sign.abbr;
    b.appendChild(abbr);
    b.setAttribute("aria-label", sign.name);
    signBox.appendChild(b);
  });
  bindRadios(signBox, function (value) {
    state.focusIndex = Number(value);
    state.focusPinned = state.focusIndex !== ownSignIndex();
    state.affectKey = "";
  });
  $("jupiter-next").addEventListener("click", function () {
    var sign = SKY.SIGNS[state.focusIndex];
    var ms = nextIngress(state.cursor, state.focusIndex);
    if (ms == null) {
      announce("Jupiter does not enter " + sign.name + " again before age 100.");
      return;
    }
    jumpTo(ms);
    announce("Jupiter enters " + sign.name + ". " + aheadPhrase(ms) + ". " + clockLine(ms));
  });

  var legend = $("legend");
  SKY.SIGNS.forEach(function (sign) {
    var li = document.createElement("li");
    var sw = document.createElement("span");
    sw.className = "swatch";
    sw.style.background = sign.color;
    sw.style.color = inkFor(sign.color);
    sw.textContent = sign.abbr;
    li.appendChild(sw);
    li.appendChild(document.createTextNode(sign.name));
    legend.appendChild(li);
  });
  (function focusLegend() {
    var li = document.createElement("li");
    var sw = document.createElement("span");
    sw.className = "swatch mark";
    sw.textContent = "///";
    li.appendChild(sw);
    li.appendChild(document.createTextNode("In the focused sign"));
    legend.appendChild(li);
  })();

  (function natal() {
    var person = Engine.person;
    var west = [["Sun", person.western.sun], ["Moon", person.western.moon], ["Rising", person.western.rising]];
    var ved = [["Lagna", person.vedic.lagna], ["Rashi", person.vedic.rashi], ["Nakshatra", person.vedic.nakshatra]];
    function fill(root, rows) {
      rows.forEach(function (row) {
        var wrap = document.createElement("div");
        var dt = document.createElement("dt");
        var dd = document.createElement("dd");
        dt.textContent = row[0];
        dd.textContent = row[1];
        wrap.appendChild(dt);
        wrap.appendChild(dd);
        root.appendChild(wrap);
      });
    }
    fill($("western"), west);
    fill($("vedic"), ved);
  })();

  var birthP = parts(Engine.birthMs);
  var endP = parts(Engine.bounds.maxMs);
  dateInput.min = birthP.year + "-" + birthP.month + "-" + birthP.day;
  dateInput.max = endP.year + "-" + endP.month + "-" + endP.day;
  syncInputs();

  var ro = new ResizeObserver(function () { requestRender(); });
  ro.observe(hold);
  ro.observe(track);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(requestRender);
  reduceMotion.addEventListener("change", requestRender);
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", requestRender);
  requestRender();
})();
