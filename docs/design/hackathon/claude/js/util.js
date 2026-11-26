/* Shared constants, vocabulary and formatting helpers. No DOM state lives here. */
(function (NS) {
  'use strict';

  const E = window.SkyEngine;
  const VS = '︎'; // text presentation selector: keeps glyphs from turning into emoji

  const BODY_IDS = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto', 'Rahu', 'Ketu'];

  const BODIES = Object.freeze({
    Sun: { glyph: '☉', color: '#f4b63c', kind: 'Star · our Sun', blurb: 'The star at the centre of our solar system. The sign it sits in is your Western "star sign", and it takes a year to pass through all twelve.' },
    Moon: { glyph: '☽', color: '#d9dbe6', kind: 'Moon', blurb: 'Earth\'s companion. It is the fastest mover, spending about 2½ days in each sign. In Vedic astrology its sign at birth is your Rashi.' },
    Mercury: { glyph: '☿', color: '#9fb8c4', kind: 'Planet', blurb: 'The smallest planet and the closest to the Sun, so it never wanders far from the Sun in our sky. It passes through a sign in about 3 weeks.' },
    Venus: { glyph: '♀', color: '#f1dfb0', kind: 'Planet', blurb: 'The brightest planet, often called the morning or evening star. It spends about a month in each sign.' },
    Mars: { glyph: '♂', color: '#e0664a', kind: 'Planet', blurb: 'The red planet. It takes about two years to go once around the zodiac.' },
    Jupiter: { glyph: '♃', color: '#e2b98a', kind: 'Planet', blurb: 'The giant planet. It spends about a year in each sign and comes back to its birth sign every 12 years (a "Jupiter return").' },
    Saturn: { glyph: '♄', color: '#cdbd7a', kind: 'Planet', blurb: 'The ringed planet. It spends about 2½ years in each sign. Its first return to your birth sign, around age 29, is a famous milestone.' },
    Uranus: { glyph: '♅', color: '#86d3d8', kind: 'Planet', blurb: 'An ice giant, only just visible to the naked eye. It spends about 7 years in each sign.' },
    Neptune: { glyph: '♆', color: '#7d9cf0', kind: 'Planet', blurb: 'A distant ice giant that you need a telescope to see. It spends about 14 years in each sign.' },
    Pluto: { glyph: '♇', color: '#c39bd3', kind: 'Dwarf planet', blurb: 'A small icy world at the edge of the solar system. It spends between 12 and 30 years in each sign.' },
    Rahu: { glyph: '☊', color: '#a7a1c9', kind: 'Lunar node · Vedic graha', blurb: 'Not a physical body. Rahu is the point where the Moon\'s path crosses the Sun\'s path going north. Eclipses happen near it, and Vedic astrology counts it as a graha.' },
    Ketu: { glyph: '☋', color: '#a7a1c9', kind: 'Lunar node · Vedic graha', blurb: 'The south lunar node, always exactly opposite Rahu. Eclipses happen near it as well.' },
  });

  // Colours are grouped by element (fire / earth / air / water); each sign also carries its glyph and name.
  const SIGNS = Object.freeze([
    { name: 'Aries', glyph: '♈', element: 'Fire', color: '#d8553f' },
    { name: 'Taurus', glyph: '♉', element: 'Earth', color: '#6f9a4c' },
    { name: 'Gemini', glyph: '♊', element: 'Air', color: '#e4c249' },
    { name: 'Cancer', glyph: '♋', element: 'Water', color: '#8ea9e2' },
    { name: 'Leo', glyph: '♌', element: 'Fire', color: '#ec952c' },
    { name: 'Virgo', glyph: '♍', element: 'Earth', color: '#a9a956' },
    { name: 'Libra', glyph: '♎', element: 'Air', color: '#9fd0e3' },
    { name: 'Scorpio', glyph: '♏', element: 'Water', color: '#5d50b5' },
    { name: 'Sagittarius', glyph: '♐', element: 'Fire', color: '#c8506f' },
    { name: 'Capricorn', glyph: '♑', element: 'Earth', color: '#46775a' },
    { name: 'Aquarius', glyph: '♒', element: 'Air', color: '#3ea7b9' },
    { name: 'Pisces', glyph: '♓', element: 'Water', color: '#4a79d0' },
  ]);
  const SIGN_INDEX = Object.freeze(Object.fromEntries(SIGNS.map((s, i) => [s.name, i])));

  const NAKSHATRAS = Object.freeze(['Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha', 'Magha',
    'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha', 'Mula', 'Purva Ashadha',
    'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati']);

  const SPEEDS = Object.freeze([
    { id: 'min', label: '1 min/s', long: 'one minute per second', msPerSec: E.MS.minute },
    { id: 'hour', label: '1 h/s', long: 'one hour per second', msPerSec: E.MS.hour },
    { id: 'day', label: '1 d/s', long: 'one day per second', msPerSec: E.MS.day },
    { id: 'month', label: '1 mo/s', long: 'one month per second', msPerSec: E.MS.month },
  ]);

  const ZOOM_LABELS = Object.freeze({ '100y': '100 y', '20y': '20 y', '5y': '5 y', '1y': '1 y', '3mo': '3 mo', '1mo': '1 mo', '1wk': '1 wk', '1d': '1 d', '6h': '6 h', '1h': '1 h' });

  /* ── time formatting in the birth zone ─────────────────────────────── */
  const zone = E.zone;
  const fmt = (opts) => new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: zone }, opts));
  const F_DATE = fmt({ weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const F_DATE_LONG = fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const F_TIME = new Intl.DateTimeFormat('en-US', { timeZone: zone, hour: 'numeric', minute: '2-digit', hour12: true });
  const F_SHORT = fmt({ day: 'numeric', month: 'short', year: 'numeric' });
  const F_PARTS = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });

  const time12 = (ms) => F_TIME.format(ms).replace(' AM', ' am').replace(' PM', ' pm');
  const dateText = (ms) => F_DATE.format(ms);
  const dateLong = (ms) => F_DATE_LONG.format(ms);
  const dateShort = (ms) => F_SHORT.format(ms);

  function zonedParts(ms) {
    const p = {};
    for (const part of F_PARTS.formatToParts(ms)) p[part.type] = part.value;
    return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour % 24, mi: +p.minute };
  }
  function zoneOffset(ms) {
    const p = zonedParts(ms);
    const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi);
    return asUtc - Math.floor(ms / 60000) * 60000;
  }
  /** Wall-clock time in the birth zone → epoch ms (two passes settle DST edges). */
  function zonedToMs(y, m, d, h, mi) {
    const guess = Date.UTC(y, m - 1, d, h, mi);
    const first = guess - zoneOffset(guess);
    return guess - zoneOffset(first);
  }

  /* ── words for positions ───────────────────────────────────────────── */
  const DIR8 = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  const DIR8_SHORT = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const norm360 = (a) => ((a % 360) + 360) % 360;
  const dir8 = (az) => DIR8[Math.round(norm360(az) / 45) % 8];
  const dir8Short = (az) => DIR8_SHORT[Math.round(norm360(az) / 45) % 8];

  function degMin(deg) {
    const d = Math.floor(deg);
    let m = Math.round((deg - d) * 60);
    if (m === 60) return `${d + 1}°00′`;
    return `${d}°${String(m).padStart(2, '0')}′`;
  }

  function wherePhrase(az, alt) {
    const d = dir8(az);
    if (alt < 0) return `Below the horizon, ${Math.round(-alt)}° down in the ${d}`;
    if (alt >= 80) return `Almost straight overhead, ${Math.round(alt)}° up`;
    const h = alt < 15 ? 'Low in the' : alt < 45 ? 'Partway up in the' : 'High in the';
    return `${h} ${d}, ${Math.round(alt)}° up`;
  }

  /** East of the meridian means climbing; west means sinking. No extra frame needed. */
  function motionState(az, alt) {
    const a = norm360(az);
    const east = a > 0 && a < 180;
    const nearMeridian = Math.abs(a - 180) < 10 || a < 10 || a > 350;
    if (alt < 0) return east ? { id: 'below', label: 'Below the horizon', sub: 'will rise in the east' } : { id: 'below', label: 'Below the horizon', sub: 'has set in the west' };
    if (nearMeridian || alt >= 60) return { id: 'high', label: 'High', sub: nearMeridian ? 'at its highest point for now' : 'well up in the sky' };
    return east ? { id: 'rising', label: 'Rising', sub: 'climbing in the east' } : { id: 'setting', label: 'Setting', sub: 'sinking toward the west' };
  }

  function moonPhaseName(p) {
    if (p < 10 || p > 350) return 'New moon';
    if (p < 80) return 'Waxing crescent';
    if (p < 100) return 'First quarter';
    if (p < 170) return 'Waxing gibbous';
    if (p < 190) return 'Full moon';
    if (p < 260) return 'Waning gibbous';
    if (p < 280) return 'Last quarter';
    return 'Waning crescent';
  }

  /** SVG path for a lit Moon: phase 0 = new, 180 = full; waxing lit limb on the right. */
  function moonPath(cx, cy, r, phaseDeg) {
    const k = (1 - Math.cos(phaseDeg * Math.PI / 180)) / 2;
    const waxing = norm360(phaseDeg) < 180;
    const tx = Math.max(0.01, r * Math.abs(1 - 2 * k));
    const outer = waxing ? 1 : 0;
    const term = waxing ? (k > 0.5 ? 1 : 0) : (k > 0.5 ? 0 : 1);
    return `M${cx},${cy - r}A${r},${r} 0 0 ${outer} ${cx},${cy + r}A${tx},${r} 0 0 ${term} ${cx},${cy - r}Z`;
  }

  const TWILIGHT_WORDS = Object.freeze({ day: 'Daytime', civil: 'Civil twilight', nautical: 'Nautical twilight', astronomical: 'Astronomical twilight', night: 'Night' });

  /* ── colour helpers ─────────────────────────────────────────────────── */
  const hexToRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const rgbToHex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const A = hexToRgb(a), B = hexToRgb(b); return rgbToHex(A.map((v, i) => v + (B[i] - v) * t)); };
  function inkFor(hex) {
    const [r, g, b] = hexToRgb(hex).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3 ? '#14172a' : '#ffffff';
  }

  // Sky palette keyed by Sun altitude: [alt, zenith, horizon]
  const SKY_KEYS = [
    [-18, '#050817', '#0b1230'],
    [-12, '#0a1030', '#16204a'],
    [-6, '#141d4e', '#38407a'],
    [-1, '#27367a', '#c9785a'],
    [4, '#3d6fc4', '#f0b783'],
    [14, '#3f7fd3', '#a9d2f1'],
    [40, '#3a7fd6', '#bfe0f6'],
  ];
  function skyColors(sunAlt) {
    if (sunAlt <= SKY_KEYS[0][0]) return { zenith: SKY_KEYS[0][1], horizon: SKY_KEYS[0][2] };
    for (let i = 1; i < SKY_KEYS.length; i += 1) {
      const [a1, z1, h1] = SKY_KEYS[i];
      if (sunAlt <= a1) {
        const [a0, z0, h0] = SKY_KEYS[i - 1];
        const t = (sunAlt - a0) / (a1 - a0);
        return { zenith: mix(z0, z1, t), horizon: mix(h0, h1, t) };
      }
    }
    const last = SKY_KEYS[SKY_KEYS.length - 1];
    return { zenith: last[1], horizon: last[2] };
  }
  /** How visible stars are, 0..1, from the Sun's altitude. */
  const starVisibility = (sunAlt) => Math.max(0.14, Math.min(1, (-sunAlt + 2) / 14));

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const signName = (person) => String(person).split(' ')[0];

  NS.util = Object.freeze({
    E, VS, BODY_IDS, BODIES, SIGNS, SIGN_INDEX, NAKSHATRAS, SPEEDS, ZOOM_LABELS, TWILIGHT_WORDS,
    time12, dateText, dateLong, dateShort, zonedParts, zonedToMs,
    dir8, dir8Short, norm360, degMin, wherePhrase, motionState, moonPhaseName, moonPath,
    skyColors, starVisibility, mix, inkFor, clamp, prefersReducedMotion, signName,
  });
})(window.HYS = window.HYS || {});
