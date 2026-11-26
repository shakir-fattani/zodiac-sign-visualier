/* ==========================================================================
   TEAM GEMINI — AETHER & ASTROLABE: 100-YEAR PERSONAL SKY OBSERVATORY
   Touch-first, future-focused astronomical & astrological application
   powered by window.SkyEngine (Fixture A: Born 1998-10-05 16:00 PKT, Karachi).
   Includes Must-Have #7 ("Play to see your future") & Must-Have #8
   ("Highlight the zodiac sign in focus & show how it is affected").
   ========================================================================== */

(function () {
  'use strict';

  const Engine = window.SkyEngine;
  if (!Engine) {
    console.error('SkyEngine failed to load.');
    return;
  }

  /* ------------------------------------------------------------------------
     1. ASTROLOGICAL & ASTRONOMICAL REFERENCE CATALOGS
     ------------------------------------------------------------------------ */
  const ZODIAC_SIGNS = [
    { name: 'Aries', short: 'Ari', glyph: '♈', element: 'fire', vedic: 'Mesha' },
    { name: 'Taurus', short: 'Tau', glyph: '♉', element: 'earth', vedic: 'Vrishabha' },
    { name: 'Gemini', short: 'Gem', glyph: '♊', element: 'air', vedic: 'Mithuna' },
    { name: 'Cancer', short: 'Can', glyph: '♋', element: 'water', vedic: 'Karka' },
    { name: 'Leo', short: 'Leo', glyph: '♌', element: 'fire', vedic: 'Simha' },
    { name: 'Virgo', short: 'Vir', glyph: '♍', element: 'earth', vedic: 'Kanya' },
    { name: 'Libra', short: 'Lib', glyph: '♎', element: 'air', vedic: 'Tula' },
    { name: 'Scorpio', short: 'Sco', glyph: '♏', element: 'water', vedic: 'Vrishchika' },
    { name: 'Sagittarius', short: 'Sag', glyph: '♐', element: 'fire', vedic: 'Dhanu' },
    { name: 'Capricorn', short: 'Cap', glyph: '♑', element: 'earth', vedic: 'Makara' },
    { name: 'Aquarius', short: 'Aqu', glyph: '♒', element: 'air', vedic: 'Kumbha' },
    { name: 'Pisces', short: 'Pis', glyph: '♓', element: 'water', vedic: 'Meena' }
  ];

  const SIGN_MAP = Object.fromEntries(ZODIAC_SIGNS.map((s, idx) => [s.name, { ...s, index: idx }]));

  const BODY_ORDER = [
    'Sun', 'Moon', 'Mercury', 'Venus', 'Mars',
    'Jupiter', 'Saturn', 'Rahu', 'Ketu',
    'Uranus', 'Neptune', 'Pluto'
  ];

  // Traditional 9 bodies evaluated for supportive/mixed/challenging sign influences per Must-Have #8
  const TRADITIONAL_INFLUENCE_BODIES = [
    'Sun', 'Moon', 'Mercury', 'Venus', 'Mars',
    'Jupiter', 'Saturn', 'Rahu', 'Ketu'
  ];

  const BODY_META = {
    Sun: {
      glyph: '☉',
      title: 'Sun (Sūrya)',
      short: 'Sun',
      category: 'Luminary · Day Star',
      color: '#f5b942',
      baseNature: 'mixed',
      story: 'The anchor of our solar system. In Western astrology the Sun represents your conscious identity and vitality; in Vedic Jyotish (Sūrya) it signifies the soul (Ātman), authority, and life force. It travels ~1° per day (~30 days per zodiac sign).'
    },
    Moon: {
      glyph: '☽',
      title: 'Moon (Chandra)',
      short: 'Moon',
      category: 'Luminary · Night Queen',
      color: '#e2e8f0',
      baseNature: 'mixed',
      story: 'Earth’s closest celestial companion, completing a full zodiac circuit every 27.3 days—spending roughly one day in each of the 27 Vedic Nakshatras (lunar mansions). It governs emotion, memory, instincts, and your Vedic Rashi.'
    },
    Mercury: {
      glyph: '☿',
      title: 'Mercury (Budha)',
      short: 'Mer',
      category: 'Inner Planet · Messenger',
      color: '#38bdf8',
      baseNature: 'mixed',
      story: 'The swift innermost planet, never straying more than 28° from the Sun in our sky. Across both traditions it rules speech, intellect, curiosity, pattern recognition, and commerce.'
    },
    Venus: {
      glyph: '♀',
      title: 'Venus (Śukra)',
      short: 'Ven',
      category: 'Inner Planet · Lesser Benefic',
      color: '#f472b6',
      baseNature: 'supportive',
      story: 'The brightest planet in Earth’s sky. Named Śukra ("clear/radiant") in Sanskrit, Venus is a natural supportive benefic symbolizing harmony, art, affection, beauty, and grace.'
    },
    Mars: {
      glyph: '♂',
      title: 'Mars (Maṅgala)',
      short: 'Mar',
      category: 'Terrestrial Planet · Challenging Malefic',
      color: '#fb7185',
      baseNature: 'challenging',
      story: 'The rusty-red fourth planet, taking nearly two years to circle the ecliptic. Traditionally a challenging force, it embodies heat, courage, physical drive, and decisive action.'
    },
    Jupiter: {
      glyph: '♃',
      title: 'Jupiter (Guru / Bṛhaspati)',
      short: 'Jup',
      category: 'Gas Giant · Great Supportive Benefic',
      color: '#fbbf24',
      baseNature: 'supportive',
      story: 'The largest planet in the solar system, spending almost exactly one year in each zodiac sign (a 12-year cycle). Known as Guru in Vedic tradition, it is the great supportive benefic of wisdom, expansion, and fortune.'
    },
    Saturn: {
      glyph: '♄',
      title: 'Saturn (Śani)',
      short: 'Sat',
      category: 'Ringed Giant · Challenging Timekeeper',
      color: '#94a3b8',
      baseNature: 'challenging',
      story: 'The slowest planet visible to the naked eye, taking ~29.5 years to return to its birth degree (your "Saturn Return" around age 29–30). Traditionally challenging, it teaches mastery, patience, endurance, and structure.'
    },
    Uranus: {
      glyph: '♅',
      title: 'Uranus (Aruṇa)',
      short: 'Ura',
      category: 'Ice Giant · 84-Year Cycle',
      color: '#2dd4bf',
      baseNature: 'mixed',
      story: 'Rotating on its side in an 84-year orbit (~7 years per sign), Uranus marks generational breakthroughs, sudden awakenings, originality, and scientific invention.'
    },
    Neptune: {
      glyph: '♆',
      title: 'Neptune (Varuṇa)',
      short: 'Nep',
      category: 'Ice Giant · 165-Year Cycle',
      color: '#818cf8',
      baseNature: 'mixed',
      story: 'A deep-azure world taking 165 years to circle the Sun (~14 years per sign). It symbolizes imagination, dreams, spiritual longing, and artistic vision.'
    },
    Pluto: {
      glyph: '♇',
      title: 'Pluto (Yama)',
      short: 'Plu',
      category: 'Kuiper World · 248-Year Cycle',
      color: '#c084fc',
      baseNature: 'challenging',
      story: 'Moving along an elliptical 248-year orbit, Pluto spends 12 to 31 years in a single sign, marking deep structural transformation and generational turning points.'
    },
    Rahu: {
      glyph: '☊',
      title: 'Rahu (North Lunar Node)',
      short: 'Rahu',
      category: 'Lunar Node · Challenging Amplifier',
      color: '#60a5fa',
      baseNature: 'challenging',
      story: 'The mathematical intersection where the Moon’s orbit crosses northward above the ecliptic. Moving backward in an 18.6-year cycle, Rahu is a challenging, intensifying force pointing toward restless ambition and future growth.'
    },
    Ketu: {
      glyph: '☋',
      title: 'Ketu (South Lunar Node)',
      short: 'Ketu',
      category: 'Lunar Node · Challenging Liberator',
      color: '#f97316',
      baseNature: 'challenging',
      story: 'Exactly 180° opposite Rahu, Ketu is the Moon’s descending node. Traditionally challenging for material attachment, it brings spiritual insight, detachment, and liberation.'
    },
    ASC: {
      glyph: '↑',
      title: 'Ascendant / Lagna (Rising Degree)',
      short: 'ASC',
      category: 'Horizon Axis · Eastern Doorway',
      color: '#eab965',
      baseNature: 'mixed',
      story: 'The exact degree of the ecliptic rising over the eastern horizon in Karachi at the selected moment. Because Earth rotates 360° every 24 hours, the Ascendant moves through a new zodiac sign roughly every two hours.'
    },
    MC: {
      glyph: 'MC',
      title: 'Midheaven / Medium Coeli (MC)',
      short: 'MC',
      category: 'Meridian Axis · Highest Culmination',
      color: '#56c7e6',
      baseNature: 'mixed',
      story: 'The highest culminating point of the zodiac where the ecliptic intersects the southern meridian overhead. It represents public calling, vocation, and how you stand under the open sky.'
    }
  };

  const NAKSHATRA_LIST = [
    { num: 1, name: 'Ashwini', ruler: 'Ketu', symbol: 'Horse’s Head · Swift Healing & Beginnings' },
    { num: 2, name: 'Bharani', ruler: 'Venus', symbol: 'Vessel of Life · Nurture & Transformation' },
    { num: 3, name: 'Krittika', ruler: 'Sun', symbol: 'The Pleiades Flame · Clarity & Purification' },
    { num: 4, name: 'Rohini', ruler: 'Moon', symbol: 'Aldebaran’s Chariot · Fertility, Art & Growth' },
    { num: 5, name: 'Mrigashira', ruler: 'Mars', symbol: 'The Searching Deer · Curiosity & Quest' },
    { num: 6, name: 'Ardra', ruler: 'Rahu', symbol: 'Betelgeuse’s Teardrop · Storm & Renewal' },
    { num: 7, name: 'Punarvasu', ruler: 'Jupiter', symbol: 'Return of the Light · Pollux & Safe Harbor' },
    { num: 8, name: 'Pushya', ruler: 'Saturn', symbol: 'Nourishing Flower · Spiritual & Material Care' },
    { num: 9, name: 'Ashlesha', ruler: 'Mercury', symbol: 'Coiled Serpent · Deep Intuition & Insight' },
    { num: 10, name: 'Magha', ruler: 'Ketu', symbol: 'Regulus Royal Throne · Ancestral Dignity' },
    { num: 11, name: 'Purva Phalguni', ruler: 'Venus', symbol: 'Front Fig Tree · Joy, Rest & Creativity' },
    { num: 12, name: 'Uttara Phalguni', ruler: 'Sun', symbol: 'Denebola Pact · Friendship, Vows & Support' },
    { num: 13, name: 'Hasta', ruler: 'Moon', symbol: 'The Skilled Hand · Craftsmanship & Dexterity' },
    { num: 14, name: 'Chitra', ruler: 'Mars', symbol: 'Spica’s Celestial Jewel · Architecture & Beauty' },
    { num: 15, name: 'Swati', ruler: 'Rahu', symbol: 'Arcturus Young Sprout · Independence & Wind' },
    { num: 16, name: 'Vishakha', ruler: 'Jupiter', symbol: 'Triumphal Arch · Focused Purpose & Harvest' },
    { num: 17, name: 'Anuradha', ruler: 'Saturn', symbol: 'Lotus in Mud · Devotion & Alliance' },
    { num: 18, name: 'Jyeshtha', ruler: 'Mercury', symbol: 'Antares Elder Talisman · Protective Courage' },
    { num: 19, name: 'Mula', ruler: 'Ketu', symbol: 'Galactic Root · Getting to the Core Truth' },
    { num: 20, name: 'Purva Ashadha', ruler: 'Venus', symbol: 'Invincible Waters · Early Victory & Conviction' },
    { num: 21, name: 'Uttara Ashadha', ruler: 'Sun', symbol: 'Universal Victory · Enduring Integrity' },
    { num: 22, name: 'Shravana', ruler: 'Moon', symbol: 'Altair Listening Ear · Learning & Oral Wisdom' },
    { num: 23, name: 'Dhanishta', ruler: 'Mars', symbol: 'Symphony Drum · Rhythm, Abundance & Community' },
    { num: 24, name: 'Shatabhisha', ruler: 'Rahu', symbol: 'Hundred Physicians · Healing Circle & Astronomy' },
    { num: 25, name: 'Purva Bhadrapada', ruler: 'Jupiter', symbol: 'Markab Fiery Footstep · Idealism & Passion' },
    { num: 26, name: 'Uttara Bhadrapada', ruler: 'Saturn', symbol: 'Deep Cosmic Rain · Wisdom, Calm & Birth Mansion' },
    { num: 27, name: 'Revati', ruler: 'Mercury', symbol: 'Safe Journey’s End · Compassion & Guidance' }
  ];

  const TWILIGHT_THEMES = {
    day: {
      label: 'Daylight Sky',
      dot: '#fbbf24',
      darkDome: ['#19396b', '#224b85', '#3d699e'],
      lightDome: ['#1d437a', '#295899', '#4a7ab5']
    },
    civil: {
      label: 'Civil Twilight (Golden Hour)',
      dot: '#f97316',
      darkDome: ['#132247', '#25325e', '#63435a'],
      lightDome: ['#162752', '#2b3968', '#704a61']
    },
    nautical: {
      label: 'Nautical Twilight',
      dot: '#60a5fa',
      darkDome: ['#0c1733', '#15254d', '#2b3b66'],
      lightDome: ['#0f1c3d', '#192b57', '#314370']
    },
    astronomical: {
      label: 'Astronomical Twilight',
      dot: '#818cf8',
      darkDome: ['#081024', '#0e1938', '#1b294f'],
      lightDome: ['#0a132b', '#121f42', '#1f2f59']
    },
    night: {
      label: 'Deep Night Sky',
      dot: '#a78bfa',
      darkDome: ['#050a17', '#091229', '#121f40'],
      lightDome: ['#070e1f', '#0d1733', '#17274d']
    }
  };

  /* ------------------------------------------------------------------------
     2. APPLICATION STATE & NATAL SIGN DEFAULTS
     ------------------------------------------------------------------------ */
  const MIN_MS = Engine.bounds.minMs;
  const MAX_MS = Engine.bounds.maxMs;
  const TODAY_MS = Math.max(MIN_MS, Math.min(MAX_MS, Date.now()));

  const natalFrameSidereal = Engine.frame(Engine.birthMs, { zodiac: 'sidereal', eclipticStepDeg: 5 });
  const natalFrameTropical = Engine.frame(Engine.birthMs, { zodiac: 'tropical', eclipticStepDeg: 5 });

  // Extract default focused signs from SkyEngine.person per Must-Have #8:
  // Sidereal -> Rashi/Moon sign (Pisces); Tropical -> Sun sign (Libra)
  // Lagna/Rising sign -> Aquarius (in both Sidereal Lagna and Tropical Rising for Fixture A)
  const NATAL_SIDEREAL_RASHI = Engine.person.vedic.rashi.split(' ')[0];       // 'Pisces'
  const NATAL_TROPICAL_SUN = Engine.person.western.sun.split(' ')[0];         // 'Libra'
  const NATAL_SIDEREAL_LAGNA = Engine.person.vedic.lagna.split(' ')[0];       // 'Aquarius'
  const NATAL_TROPICAL_RISING = Engine.person.western.rising.split(' ')[0];   // 'Aquarius'

  function getDefaultFocusedSign(zodiac) {
    return zodiac === 'sidereal' ? NATAL_SIDEREAL_RASHI : NATAL_TROPICAL_SUN;
  }

  function getNatalRisingSign(zodiac) {
    return zodiac === 'sidereal' ? NATAL_SIDEREAL_LAGNA : NATAL_TROPICAL_RISING;
  }

  const initialZoomObj = Engine.zoomLevels.find(z => z.id === '1y') || Engine.zoomLevels[3];

  const state = {
    currentMs: TODAY_MS,
    zodiac: 'sidereal',             // 'sidereal' | 'tropical'
    compassView: 'compass',         // 'compass' | 'astrolabe'
    themeMode: 'auto',              // 'auto' | 'dark' | 'light'

    // Must-Have #8: Focused Zodiac Sign (defaults to Pisces in Sidereal, Libra in Tropical)
    focusedSign: getDefaultFocusedSign('sidereal'),

    // Compass layers
    showBelowHorizon: true,
    showYogataras: true,
    showBrightStars: true,

    // Heading rotation (visual only, time doesn't change)
    manualHeadingDeg: 0,
    sensorActive: false,
    sensorBaseHeading: 45,
    sensorAutoDrift: true,

    // Selected celestial object ('Sun'..'Pluto', 'Rahu', 'Ketu', 'ASC', 'MC', or 'star:<id>')
    selectedObjectId: 'Sun',

    // Timeline viewport window: start with Today at ~18% from left so 82% of the visible window is YOUR FUTURE
    viewStartMs: Math.max(MIN_MS, Math.min(MAX_MS - initialZoomObj.spanMs, TODAY_MS - initialZoomObj.spanMs * 0.18)),
    viewSpanMs: initialZoomObj.spanMs,
    activeZoomId: initialZoomObj.id,

    // Playback & Momentum Inertia state
    isPlaying: false,
    playDirection: 1,
    playSpeedKey: 'day',
    lastRafTs: null,
    inertiaVelocityMsPerSec: 0,
    inertiaRafId: null,

    // Cached current frame & influence analysis
    currentFrame: null,
    currentInfluences: null
  };

  // Memoisation cache for SkyEngine.lanes per visible window
  const lanesCache = {
    key: '',
    rows: [],
    hiddenBodies: []
  };

  /* ------------------------------------------------------------------------
     3. UTILITY & FORMATTING FUNCTIONS
     ------------------------------------------------------------------------ */
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function norm360(deg) {
    const r = deg % 360;
    return r < 0 ? r + 360 : r;
  }

  function formatDegMin(deg) {
    const d = Math.floor(Math.abs(deg));
    const m = Math.min(59, Math.round((Math.abs(deg) - d) * 60));
    return `${d}°${String(m).padStart(2, '0')}′`;
  }

  function signAndDegFromLongitude(lon) {
    const n = norm360(lon);
    const idx = Math.floor(n / 30) % 12;
    const degInSign = n % 30;
    return {
      sign: ZODIAC_SIGNS[idx].name,
      signObj: ZODIAC_SIGNS[idx],
      degreeInSign: degInSign,
      formatted: `${ZODIAC_SIGNS[idx].name} ${formatDegMin(degInSign)}`
    };
  }

  const dtfKarachiFull = new Intl.DateTimeFormat('en-GB', {
    timeZone: Engine.zone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });

  const dtfKarachiShort = new Intl.DateTimeFormat('en-GB', {
    timeZone: Engine.zone,
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  const dtfKarachiParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: Engine.zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });

  function formatKarachiDateTime(ms) {
    return dtfKarachiFull.format(new Date(ms)).replace(',', '');
  }

  function formatKarachiDateShort(ms) {
    return dtfKarachiShort.format(new Date(ms));
  }

  function toKarachiDatetimeLocalValue(ms) {
    const parts = dtfKarachiParts.formatToParts(new Date(ms));
    const map = {};
    for (const p of parts) map[p.type] = p.value;
    const hr = map.hour === '24' ? '00' : map.hour;
    return `${map.year}-${map.month}-${map.day}T${hr}:${map.minute}`;
  }

  function parseKarachiDatetimeLocalValue(str) {
    if (!str) return null;
    const isoWithOffset = `${str}:00+05:00`;
    const parsed = Date.parse(isoWithOffset);
    return Number.isFinite(parsed) ? clamp(parsed, MIN_MS, MAX_MS) : null;
  }

  function getExactBirthdayMs(ageYears) {
    const yr = 1998 + ageYears;
    const ms = Date.parse(`${yr}-10-05T16:00:00+05:00`);
    return clamp(ms, MIN_MS, MAX_MS);
  }

  function getNextBirthdayInfo() {
    const nowAge = Engine.age(TODAY_MS);
    const nextAge = clamp(nowAge.years + 1, 1, 100);
    return {
      age: nextAge,
      ms: getExactBirthdayMs(nextAge)
    };
  }

  function snapToDayOrHour(ms) {
    const unit = state.viewSpanMs < Engine.MS.day ? Engine.MS.hour : Engine.MS.day;
    const offsetFromBirth = ms - Engine.birthMs;
    const snappedOffset = Math.round(offsetFromBirth / unit) * unit;
    return clamp(Engine.birthMs + snappedOffset, MIN_MS, MAX_MS);
  }

  function compassDirection16(az) {
    const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    return dirs[Math.round(norm360(az) / 22.5) % 16];
  }

  function compassDirectionWords(az) {
    const dirs = [
      'north', 'north-northeast', 'north-east', 'east-northeast',
      'east', 'east-southeast', 'south-east', 'south-southeast',
      'south', 'south-southwest', 'south-west', 'west-southwest',
      'west', 'west-northwest', 'north-west', 'north-northwest'
    ];
    return dirs[Math.round(norm360(az) / 22.5) % 16];
  }

  function describeSkyLocation(azimuth, altitude) {
    const dirWord = compassDirectionWords(azimuth);
    const altRound = Math.round(altitude);
    if (altitude >= 68) return `High overhead toward the ${dirWord}, ${altRound}° up`;
    if (altitude >= 36) return `Mid-sky in the ${dirWord}, ${altRound}° up`;
    if (altitude >= 10) return `Low in the ${dirWord}, ${altRound}° up`;
    if (altitude >= 0) return `Skimming the ${dirWord} horizon, ${altRound}° up`;
    if (altitude >= -22) return `Just below the ${dirWord} horizon, ${Math.abs(altRound)}° down`;
    return `Below the ${dirWord} horizon, ${Math.abs(altRound)}° down (unseen underfoot)`;
  }

  function getHorizonStatus(azimuth, altitude) {
    const az = norm360(azimuth);
    if (altitude < 0) return { label: 'Below the Horizon', cls: 'state-below' };
    if (altitude >= 50) return { label: 'High Overhead', cls: 'state-high' };
    if (az >= 15 && az <= 165) return { label: 'Rising in the East', cls: 'state-rising' };
    if (az >= 195 && az <= 345) return { label: 'Setting in the West', cls: 'state-setting' };
    return { label: 'High on the Meridian', cls: 'state-high' };
  }

  function getMoonPhaseName(phaseAngle) {
    const a = norm360(phaseAngle);
    if (a < 22.5 || a >= 337.5) return 'New Moon';
    if (a < 67.5) return 'Waxing Crescent';
    if (a < 112.5) return 'First Quarter';
    if (a < 157.5) return 'Waxing Gibbous';
    if (a < 202.5) return 'Full Moon';
    if (a < 247.5) return 'Waning Gibbous';
    if (a < 292.5) return 'Last Quarter';
    return 'Waning Crescent';
  }

  function buildMoonPhaseSvgMarkup(phaseAngle, r) {
    const a = norm360(phaseAngle);
    const rad = (a * Math.PI) / 180;
    const waxing = a <= 180;
    const rx = Math.abs(Math.cos(rad)) * r;
    const sweepOuter = waxing ? 1 : 0;
    const sweepInner = a < 90 || a > 270 ? (waxing ? 0 : 1) : (waxing ? 1 : 0);

    const litPath = `M 0 ${-r} A ${r} ${r} 0 0 ${sweepOuter} 0 ${r} A ${rx.toFixed(2)} ${r} 0 0 ${sweepInner} 0 ${-r} Z`;
    return `
      <circle cx="0" cy="0" r="${r}" fill="#1b2438" stroke="#94a3b8" stroke-width="1" />
      <path d="${litPath}" fill="#f8fafc" />
    `;
  }

  function ordinalSuffix(n) {
    const s = ['th', 'st', 'nd', 'rd'];
    const v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }

  /* ------------------------------------------------------------------------
     4. MUST-HAVE #8: FOCUSED SIGN INFLUENCE & ASPECT ENGINE
     ------------------------------------------------------------------------ */
  /**
   * Computes how `focusedSign` is affected at the selected moment `frame`:
   * - Occupying planets (houseFromPlanet === 1)
   * - Vedic Drishti (counted inclusively from the planet's sign: all -> 7th;
   *   Mars -> 4th, 8th; Jupiter -> 5th, 9th; Saturn -> 3rd, 10th; Rahu/Ketu -> 5th, 9th)
   * - Western Sign Aspects (same = conjunction; 3rd/11th = sextile; 4th/10th = square;
   *   5th/9th = trine; 7th = opposition)
   * - Classifies each influence as supportive / mixed / challenging using the
   *   traditional rule (Jupiter & Venus supportive; Saturn, Mars, Rahu, Ketu challenging;
   *   Sun, Moon, Mercury mixed; trine & sextile soften, square & opposition sharpen).
   */
  function computeSignInfluences(frame, focusedSign, zodiac) {
    const fMeta = SIGN_MAP[focusedSign] || ZODIAC_SIGNS[0];
    const fIdx = fMeta.index;

    const occupants = [];
    const influences = [];
    let netScore = 0;

    for (const bodyId of TRADITIONAL_INFLUENCE_BODIES) {
      const b = frame.bodies.find(x => x.id === bodyId);
      if (!b) continue;
      const meta = BODY_META[bodyId];
      const pMeta = SIGN_MAP[b.sign];
      const pIdx = pMeta ? pMeta.index : 0;

      // Inclusive sign count from the planet's sign to the focused sign (1..12)
      const inclusiveCount = ((fIdx - pIdx) % 12 + 12) % 12 + 1;

      let isOccupying = false;
      let aspectLabel = null;
      let aspectGeometry = 'none'; // 'conjunction' | 'trine' | 'sextile' | 'square' | 'opposition' | 'special'

      if (inclusiveCount === 1) {
        isOccupying = true;
        occupants.push(b);
        aspectGeometry = 'conjunction';
        aspectLabel = zodiac === 'sidereal'
          ? `Occupying ${focusedSign} (1st · Yuti)`
          : `Occupying ${focusedSign} · Conjunction (1st)`;
      } else if (zodiac === 'sidereal') {
        // Vedic Graha Drishti rules (counted inclusively from planet's sign)
        if (inclusiveCount === 7) {
          aspectLabel = `Vedic 7th Drishti from ${b.sign} (Opposition Axis)`;
          aspectGeometry = 'opposition';
        } else if (bodyId === 'Mars' && (inclusiveCount === 4 || inclusiveCount === 8)) {
          aspectLabel = `Vedic ${ordinalSuffix(inclusiveCount)} Mars Drishti from ${b.sign}`;
          aspectGeometry = 'square';
        } else if (bodyId === 'Jupiter' && (inclusiveCount === 5 || inclusiveCount === 9)) {
          aspectLabel = `Vedic ${ordinalSuffix(inclusiveCount)} Jupiter Trinal Drishti from ${b.sign}`;
          aspectGeometry = 'trine';
        } else if (bodyId === 'Saturn' && (inclusiveCount === 3 || inclusiveCount === 10)) {
          aspectLabel = `Vedic ${ordinalSuffix(inclusiveCount)} Saturn Drishti from ${b.sign}`;
          aspectGeometry = inclusiveCount === 3 ? 'sextile' : 'square';
        } else if ((bodyId === 'Rahu' || bodyId === 'Ketu') && (inclusiveCount === 5 || inclusiveCount === 9)) {
          aspectLabel = `Vedic ${ordinalSuffix(inclusiveCount)} Nodal Drishti from ${b.sign}`;
          aspectGeometry = 'trine';
        }
      } else {
        // Western Sign Aspects (3/11 sextile, 4/10 square, 5/9 trine, 7 opposition)
        if (inclusiveCount === 3 || inclusiveCount === 11) {
          aspectLabel = `Western Sextile (${ordinalSuffix(inclusiveCount)} sign from ${b.sign} · 60°)`;
          aspectGeometry = 'sextile';
        } else if (inclusiveCount === 4 || inclusiveCount === 10) {
          aspectLabel = `Western Square (${ordinalSuffix(inclusiveCount)} sign from ${b.sign} · 90°)`;
          aspectGeometry = 'square';
        } else if (inclusiveCount === 5 || inclusiveCount === 9) {
          aspectLabel = `Western Trine (${ordinalSuffix(inclusiveCount)} sign from ${b.sign} · 120°)`;
          aspectGeometry = 'trine';
        } else if (inclusiveCount === 7) {
          aspectLabel = `Western Opposition (7th sign from ${b.sign} · 180°)`;
          aspectGeometry = 'opposition';
        }
      }

      if (!isOccupying && !aspectLabel) continue;

      // Apply traditional tone + aspect softening/sharpening rule
      const softens = aspectGeometry === 'trine' || aspectGeometry === 'sextile';
      const sharpens = aspectGeometry === 'square' || aspectGeometry === 'opposition';

      let tone = meta.baseNature; // 'supportive' | 'mixed' | 'challenging'
      let toneBadgeText = '';
      let itemScore = 0;
      let explanation = '';

      if (meta.baseNature === 'supportive') {
        tone = 'supportive';
        if (isOccupying) {
          itemScore = 2.5;
          toneBadgeText = '✦ Supportive · Occupying';
          explanation = `Benefic ${bodyId} is directly in ${focusedSign} (${Math.floor(b.degreeInSign)}°), bringing expansion, warmth, and protective grace.`;
        } else if (softens) {
          itemScore = 2.2;
          toneBadgeText = '✦ Supportive · Softened';
          explanation = `Benefic ${bodyId} in ${b.sign} casts a harmonious ${aspectGeometry} (${ordinalSuffix(inclusiveCount)}), flowing ease and opportunity into ${focusedSign}.`;
        } else {
          itemScore = 1.4;
          toneBadgeText = '✦ Supportive · Active';
          explanation = `Benefic ${bodyId} in ${b.sign} aspects ${focusedSign} (${ordinalSuffix(inclusiveCount)})—sharpened by ${aspectGeometry} into dynamic growth.`;
        }
      } else if (meta.baseNature === 'challenging') {
        tone = 'challenging';
        if (isOccupying) {
          itemScore = -2.2;
          toneBadgeText = '▲ Challenging · Occupying';
          explanation = `Challenging ${bodyId} occupies ${focusedSign} (${Math.floor(b.degreeInSign)}°), intensifying pressure, heat, and disciplined restructuring.`;
        } else if (softens) {
          itemScore = -0.9;
          toneBadgeText = '▲ Challenging · Softened';
          explanation = `Challenging ${bodyId} in ${b.sign} casts a ${ordinalSuffix(inclusiveCount)} aspect—its friction is softened by ${aspectGeometry} into constructive grit.`;
        } else {
          itemScore = -2.0;
          toneBadgeText = '▲ Challenging · Sharpened';
          explanation = `Challenging ${bodyId} in ${b.sign} aspects ${focusedSign} (${ordinalSuffix(inclusiveCount)}), sharpened by ${aspectGeometry} into a test of patience and focus.`;
        }
      } else {
        // Mixed base nature: Sun, Moon, Mercury
        if (isOccupying) {
          tone = 'mixed';
          itemScore = 0.4;
          toneBadgeText = '◆ Mixed · Occupying';
          explanation = `Mixed luminary/messenger ${bodyId} occupies ${focusedSign} (${Math.floor(b.degreeInSign)}°), heightening awareness, vitality, and adaptability.`;
        } else if (softens) {
          tone = 'supportive';
          itemScore = 1.1;
          toneBadgeText = '✦ Supportive · Softened';
          explanation = `Mixed ${bodyId} in ${b.sign} is softened by a harmonious ${aspectGeometry} (${ordinalSuffix(inclusiveCount)}), lending clear flow to ${focusedSign}.`;
        } else if (sharpens) {
          tone = 'challenging';
          itemScore = -0.9;
          toneBadgeText = '▲ Challenging · Sharpened';
          explanation = `Mixed ${bodyId} in ${b.sign} is sharpened by ${aspectGeometry} (${ordinalSuffix(inclusiveCount)}), creating brisk tension and urgency for ${focusedSign}.`;
        } else {
          tone = 'mixed';
          itemScore = 0;
          toneBadgeText = '◆ Mixed · Aspect';
          explanation = `${bodyId} in ${b.sign} aspects ${focusedSign} (${ordinalSuffix(inclusiveCount)}), blending awareness and activity.`;
        }
      }

      netScore += itemScore;
      influences.push({
        bodyId,
        body: b,
        meta,
        isOccupying,
        inclusiveCount,
        aspectLabel,
        aspectGeometry,
        tone,
        toneBadgeText,
        itemScore,
        explanation
      });
    }

    // Also include any outer planets (Uranus, Neptune, Pluto) if directly occupying the sign
    for (const outerId of ['Uranus', 'Neptune', 'Pluto']) {
      const b = frame.bodies.find(x => x.id === outerId);
      if (b && b.sign === focusedSign) {
        occupants.push(b);
      }
    }

    let overallTone = 'mixed';
    let overallLabel = 'Overall Tone: Mixed / Balanced';
    let overallIcon = '◆';
    if (netScore >= 0.9) {
      overallTone = 'supportive';
      overallLabel = 'Overall Tone: Supportive';
      overallIcon = '✦';
    } else if (netScore <= -0.9) {
      overallTone = 'challenging';
      overallLabel = 'Overall Tone: Challenging';
      overallIcon = '▲';
    }

    return {
      focusedSign,
      focusedSignMeta: fMeta,
      risingSign: getNatalRisingSign(zodiac),
      risingSignMeta: SIGN_MAP[getNatalRisingSign(zodiac)],
      occupants,
      influences,
      netScore,
      overallTone,
      overallLabel,
      overallIcon
    };
  }

  /**
   * Finds the next future timestamp after `fromMs` when `bodyId` enters `targetSignName`.
   */
  function findNextSignIngressMs(bodyId, targetSignName, fromMs) {
    const spanByBody = {
      Moon: 35 * Engine.MS.day,
      Sun: 400 * Engine.MS.day,
      Mercury: 420 * Engine.MS.day,
      Venus: 450 * Engine.MS.day,
      Mars: 2.5 * Engine.MS.year,
      Jupiter: 13.5 * Engine.MS.year,
      Saturn: 31 * Engine.MS.year,
      Rahu: 20 * Engine.MS.year,
      Ketu: 20 * Engine.MS.year
    };
    const scanSpan = spanByBody[bodyId] || 14 * Engine.MS.year;

    function locateInWindow(wStart, wEnd) {
      if (wEnd <= wStart + Engine.MS.hour) return null;
      const segs = Engine.lanes(bodyId, wStart, wEnd, 180, state.zodiac);
      for (let i = 0; i < segs.length; i++) {
        if (segs[i].sign === targetSignName && (i > 0 || segs[i].startMs > fromMs + Engine.MS.day)) {
          // Refine within a <40-day window so SkyEngine enables binary-search refinement
          const refStart = clamp(segs[i].startMs - 18 * Engine.MS.day, MIN_MS, MAX_MS - Engine.MS.day);
          const refEnd = clamp(segs[i].startMs + 18 * Engine.MS.day, refStart + Engine.MS.hour, MAX_MS);
          const refSegs = Engine.lanes(bodyId, refStart, refEnd, 40, state.zodiac);
          const exactSeg = refSegs.find(s => s.sign === targetSignName) || segs[i];
          const candidate = clamp(
            exactSeg.startMs + Math.min(2 * Engine.MS.day, (exactSeg.endMs - exactSeg.startMs) * 0.25),
            MIN_MS,
            MAX_MS
          );
          return snapToDayOrHour(candidate);
        }
      }
      return null;
    }

    const startSearch = clamp(fromMs + Engine.MS.hour, MIN_MS, MAX_MS - Engine.MS.day);
    const endSearch = Math.min(MAX_MS, startSearch + scanSpan);
    const foundForward = locateInWindow(startSearch, endSearch);
    if (foundForward !== null) return foundForward;

    const foundWrapped = locateInWindow(MIN_MS, Math.min(MAX_MS, MIN_MS + scanSpan));
    return foundWrapped !== null ? foundWrapped : fromMs;
  }

  /* ------------------------------------------------------------------------
     5. INITIALIZE PERSON, 12-SIGN PICKER & STATIC CONTROLS
     ------------------------------------------------------------------------ */
  function initStaticPersonAndControls() {
    const p = Engine.person;
    document.getElementById('person-vedic-lagna').textContent = p.vedic.lagna;
    document.getElementById('person-vedic-rashi').textContent = p.vedic.rashi;
    document.getElementById('person-vedic-nakshatra').textContent = p.vedic.nakshatra;

    document.getElementById('person-western-sun').textContent = p.western.sun;
    document.getElementById('person-western-moon').textContent = p.western.moon;
    document.getElementById('person-western-rising').textContent = p.western.rising;

    const nextBday = getNextBirthdayInfo();
    const nextBdayBtn = document.getElementById('btn-jump-next-bday');
    if (nextBdayBtn) {
      nextBdayBtn.textContent = `🎂 My Next Birthday (Age ${nextBday.age})`;
    }

    const todayPct = clamp(((TODAY_MS - MIN_MS) / (MAX_MS - MIN_MS)) * 100, 2, 95);
    const todayPin = document.getElementById('minimap-today-pin');
    if (todayPin) {
      todayPin.style.left = `${todayPct.toFixed(1)}%`;
    }
    const pastZone = document.getElementById('minimap-past-zone');
    const futureZone = document.getElementById('minimap-future-zone');
    if (pastZone && futureZone) {
      pastZone.style.width = `${todayPct.toFixed(1)}%`;
      futureZone.style.left = `${todayPct.toFixed(1)}%`;
    }
    const futureBanner = document.getElementById('minimap-future-banner');
    if (futureBanner) {
      futureBanner.style.left = `${((todayPct + 94) / 2).toFixed(1)}%`;
    }

    // Build 12-Sign Picker Grid (Must-Have #8)
    const signGrid = document.getElementById('sign-picker-grid');
    signGrid.innerHTML = '';
    ZODIAC_SIGNS.forEach(s => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sign-pick-btn';
      btn.dataset.signName = s.name;
      btn.addEventListener('click', () => {
        state.focusedSign = s.name;
        updateAll({ recomputeTicksAndLanes: true });
      });
      signGrid.appendChild(btn);
    });

    // Build Zoom Level Buttons
    const zoomContainer = document.getElementById('zoom-level-buttons');
    zoomContainer.innerHTML = '';
    Engine.zoomLevels.forEach(zl => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'zoom-btn' + (zl.id === state.activeZoomId ? ' is-active' : '');
      btn.dataset.zoomId = zl.id;
      btn.textContent = zl.id;
      btn.setAttribute('aria-pressed', zl.id === state.activeZoomId ? 'true' : 'false');
      btn.addEventListener('click', () => setZoomLevelById(zl.id, state.currentMs));
      zoomContainer.appendChild(btn);
    });
  }

  function updateSignFocusUI(influenceData) {
    const fMeta = influenceData.focusedSignMeta;
    const rMeta = influenceData.risingSignMeta;
    const myDefaultSign = getDefaultFocusedSign(state.zodiac);

    // Update Focused Sign Banner Title
    const roleNote = state.focusedSign === NATAL_SIDEREAL_RASHI && state.zodiac === 'sidereal'
      ? ' (Your Vedic Rashi / Moon Sign)'
      : state.focusedSign === NATAL_TROPICAL_SUN && state.zodiac === 'tropical'
      ? ' (Your Western Sun Sign)'
      : state.focusedSign === rMeta.name
      ? ` (Your Natal ${state.zodiac === 'sidereal' ? 'Lagna' : 'Rising'} Sign)`
      : '';
    document.getElementById('focused-sign-banner-name').textContent =
      `${fMeta.glyph} ${fMeta.name}${roleNote}`;

    // Update Rising/Lagna legend chip
    const risingChip = document.getElementById('rising-legend-chip');
    if (risingChip) {
      risingChip.textContent = `↑ ${state.zodiac === 'sidereal' ? 'Lagna' : 'Rising'}: ${rMeta.glyph} ${rMeta.short} (Outlined)`;
    }

    // Update 12-Sign Picker Buttons
    document.querySelectorAll('#sign-picker-grid .sign-pick-btn').forEach(btn => {
      const sName = btn.dataset.signName;
      const sObj = SIGN_MAP[sName];
      const isFocused = sName === state.focusedSign;
      const isRising = sName === rMeta.name;
      const isMyDefault = sName === myDefaultSign;

      btn.classList.toggle('is-focused-sign', isFocused);
      btn.classList.toggle('is-rising-sign', isRising && !isFocused);
      btn.setAttribute('aria-pressed', isFocused ? 'true' : 'false');

      const prefix = isFocused ? '★ ' : isRising ? '↑ ' : isMyDefault ? '• ' : '';
      btn.textContent = `${prefix}${sObj.glyph} ${sObj.short}`;
      btn.title = `${sObj.name}${isMyDefault ? ' (Your Natal Sign)' : ''}${isRising ? ' (Your Natal Lagna/Rising)' : ''}`;
    });

    // Update "In [Sign] now: ..." readout
    const occNames = influenceData.occupants.length > 0
      ? influenceData.occupants.map(b => `${BODY_META[b.id].glyph} ${b.id} (${Math.floor(b.degreeInSign)}°)`).join(', ')
      : 'None occupying right now';
    const occHtml = `<strong>In ${fMeta.name} now:</strong> ${occNames}`;
    document.getElementById('focused-occupants-text').innerHTML = occHtml;
    document.getElementById('influence-occupants-summary').innerHTML = occHtml;

    // Update "Next time Jupiter enters [Sign]" button text
    const jupBtn = document.getElementById('btn-jump-jupiter-sign');
    if (jupBtn) {
      jupBtn.textContent = `♃ Next time Jupiter enters ${fMeta.name}`;
    }
    const venBtn = document.getElementById('btn-jump-venus-sign');
    if (venBtn) {
      venBtn.textContent = `♀ Next Venus in ${fMeta.short}`;
    }
    const marBtn = document.getElementById('btn-jump-mars-sign');
    if (marBtn) {
      marBtn.textContent = `♂ Next Mars in ${fMeta.short}`;
    }
    const laneLegend = document.getElementById('lane-focus-legend');
    if (laneLegend) {
      laneLegend.textContent = `★ Hatched gold segments on lanes = Planet is in ${fMeta.glyph} ${fMeta.name}`;
    }

    // Update "How [Sign] is affected right now" Card
    const shortDate = formatKarachiDateShort(state.currentMs);
    document.getElementById('influence-card-title').textContent =
      `How ${fMeta.glyph} ${fMeta.name} is affected on ${shortDate}`;
    document.getElementById('influence-card-subtitle').textContent =
      state.zodiac === 'sidereal'
        ? 'Vedic Occupancy & Graha Drishti (Inclusive 7th + Mars 4/8, Jupiter 5/9, Saturn 3/10, Rahu/Ketu 5/9)'
        : 'Western Sign Occupancy & Aspects (Conjunction 1st, Sextile 3/11, Square 4/10, Trine 5/9, Opposition 7th)';

    const toneBadge = document.getElementById('overall-tone-badge');
    toneBadge.className = `overall-tone-badge tone-${influenceData.overallTone}`;
    document.getElementById('overall-tone-icon').textContent = influenceData.overallIcon;
    document.getElementById('overall-tone-text').textContent = influenceData.overallLabel;

    const gridEl = document.getElementById('influence-items-grid');
    if (influenceData.influences.length === 0) {
      gridEl.innerHTML = `
        <div class="influence-item-card" style="grid-column: 1 / -1;">
          <div class="influence-item-head">
            <span class="influence-planet-tag">✦ Clear &amp; Unaspected Sky Sector</span>
            <span class="influence-tone-chip tone-mixed">◆ Neutral / Quiet</span>
          </div>
          <p class="influence-desc">No major traditional planets are occupying or casting direct sign aspects onto ${fMeta.name} at this moment.</p>
        </div>
      `;
    } else {
      gridEl.innerHTML = influenceData.influences
        .map(inf => {
          const arrowSym = inf.isOccupying ? '━━▶ Solid' : '╌╌▶ Dashed';
          return `
            <div class="influence-item-card" data-object-id="${inf.bodyId}" role="button" tabindex="0" title="Tap to inspect ${inf.meta.title}">
              <div class="influence-item-head">
                <span class="influence-planet-tag">
                  <span style="color:${inf.meta.color}">${inf.meta.glyph}</span>
                  <span>${inf.bodyId} in ${inf.body.sign}</span>
                </span>
                <span class="influence-tone-chip tone-${inf.tone}">${inf.toneBadgeText}</span>
              </div>
              <div class="influence-aspect-type">${arrowSym} · ${inf.aspectLabel}</div>
              <p class="influence-desc">${inf.explanation}</p>
            </div>
          `;
        })
        .join('');
    }

    // Overall tone summary footer sentence
    const supList = influenceData.influences.filter(i => i.tone === 'supportive').map(i => i.bodyId);
    const chalList = influenceData.influences.filter(i => i.tone === 'challenging').map(i => i.bodyId);
    const footerEl = document.getElementById('influence-overall-explanation');
    if (footerEl) {
      if (influenceData.overallTone === 'supportive') {
        footerEl.innerHTML = `<strong>✦ Supportive Window for ${fMeta.name}:</strong> Benefic/softened influences (${supList.join(', ') || 'harmonious flow'}) outweigh challenges (${chalList.join(', ') || 'none'}).`;
      } else if (influenceData.overallTone === 'challenging') {
        footerEl.innerHTML = `<strong>▲ High-Intensity Window for ${fMeta.name}:</strong> Challenging/sharpened influences (${chalList.join(', ')}) call for patience; supported by (${supList.join(', ') || 'inner steadiness'}).`;
      } else {
        footerEl.innerHTML = `<strong>◆ Balanced Window for ${fMeta.name}:</strong> Supportive (${supList.join(', ') || 'none'}) and challenging (${chalList.join(', ') || 'none'}) forces are evenly poised.`;
      }
    }
  }

  /* ------------------------------------------------------------------------
     6. SKY COMPASS & ASTROLABE DIAL SVG RENDERER (WITH SIGN HIGHLIGHTS & ARROWS)
     ------------------------------------------------------------------------ */
  const CX = 340;
  const CY = 340;
  const R_HORIZON = 214;
  const R_NADIR = 278;
  const R_BEZEL = 308;

  function projectSkyCompass(azimuth, altitude, rotDeg) {
    let r;
    if (altitude >= 0) {
      r = R_HORIZON * ((90 - altitude) / 90);
    } else {
      r = R_HORIZON + (R_NADIR - R_HORIZON) * clamp(-altitude / 90, 0, 1);
    }
    const theta = ((azimuth - rotDeg) * Math.PI) / 180;
    return {
      x: CX - r * Math.sin(theta),
      y: CY - r * Math.cos(theta),
      r,
      theta,
      altitude
    };
  }

  function projectAstrolabe(lon, ascLon, r, rotDeg) {
    const delta = ((lon - ascLon + rotDeg) * Math.PI) / 180;
    return {
      x: CX - r * Math.cos(delta),
      y: CY + r * Math.sin(delta),
      delta
    };
  }

  /**
   * Extracts the projected ecliptic arc points and midpoint for a given signIndex (0..11)
   * on the Sky Compass.
   */
  function getSignEclipticArc(frame, signIndex, rot) {
    const bounds = frame.ecliptic.boundaries;
    const bStart = bounds[signIndex];
    const bEnd = bounds[(signIndex + 1) % 12];
    if (!bStart || !bEnd) return { points: [], midPt: null };

    const startTrop = bStart.tropicalLongitude;
    const innerPts = [];

    for (const ep of frame.ecliptic.points) {
      const d = norm360(ep.longitude - startTrop);
      if (d > 0.2 && d < 29.8) {
        innerPts.push({ d, position: ep.position });
      }
    }
    innerPts.sort((a, b) => a.d - b.d);

    const rawPositions = [
      bStart.position,
      ...innerPts.map(x => x.position),
      bEnd.position
    ];

    const projPts = rawPositions.map(pos => projectSkyCompass(pos.azimuth, pos.altitude, rot));
    const midIdx = Math.floor(projPts.length / 2);
    return {
      points: projPts,
      midPt: projPts[midIdx] || projPts[0]
    };
  }

  /**
   * Builds a shortened directed SVG line from (x1, y1) to (x2, y2) so the arrow
   * starts outside the planet badge and lands at the edge of the target sign badge.
   */
  function buildDirectedArrowLine(x1, y1, x2, y2, padStart, padEnd, isOccupying, tone) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < padStart + padEnd + 10) return '';

    const ux = dx / dist;
    const uy = dy / dist;
    const sx = x1 + ux * padStart;
    const sy = y1 + uy * padStart;
    const ex = x2 - ux * padEnd;
    const ey = y2 - uy * padEnd;

    const strokeColor = tone === 'supportive'
      ? '#34d399'
      : tone === 'challenging'
      ? '#fb7185'
      : '#fbbf24';
    const markerId = tone === 'supportive'
      ? 'arrowSupportive'
      : tone === 'challenging'
      ? 'arrowChallenging'
      : 'arrowMixed';

    return `
      <line x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}"
            stroke="${strokeColor}"
            stroke-width="${isOccupying ? '2.4' : '1.7'}"
            stroke-dasharray="${isOccupying ? 'none' : '6 4'}"
            marker-end="url(#${markerId})"
            opacity="${isOccupying ? '0.96' : '0.82'}" />
    `;
  }

  function decollideBadges(items, minSep, maxRadius) {
    const nodes = items.map(it => ({
      ...it,
      lx: it.tx,
      ly: it.ty
    }));

    const iterations = 26;
    for (let iter = 0; iter < iterations; iter++) {
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          let dx = b.lx - a.lx;
          let dy = b.ly - a.ly;
          let dist = Math.hypot(dx, dy);
          if (dist < 0.1) {
            const ang = ((i * 73 + j * 137) * Math.PI) / 180;
            dx = Math.cos(ang);
            dy = Math.sin(ang);
            dist = 1;
          }
          if (dist < minSep) {
            const push = ((minSep - dist) * 0.52) / dist;
            const px = dx * push;
            const py = dy * push;
            a.lx -= px;
            a.ly -= py;
            b.lx += px;
            b.ly += py;
          }
        }
      }
      for (const n of nodes) {
        n.lx += (n.tx - n.lx) * 0.14;
        n.ly += (n.ty - n.ly) * 0.14;
        const dr = Math.hypot(n.lx - CX, n.ly - CY);
        if (dr > maxRadius) {
          const scale = maxRadius / dr;
          n.lx = CX + (n.lx - CX) * scale;
          n.ly = CY + (n.ly - CY) * scale;
        }
      }
    }
    return nodes;
  }

  function updateAtmosphereGradients(frame) {
    const tw = TWILIGHT_THEMES[frame.twilight] || TWILIGHT_THEMES.night;
    const isLight =
      state.themeMode === 'light' ||
      (state.themeMode === 'auto' && window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches);
    const colors = isLight ? tw.lightDome : tw.darkDome;

    document.getElementById('sky-grad-zenith').setAttribute('stop-color', colors[0]);
    document.getElementById('sky-grad-mid').setAttribute('stop-color', colors[1]);
    document.getElementById('sky-grad-horizon').setAttribute('stop-color', colors[2]);

    const sunAltStr = `${frame.sunAltitude >= 0 ? '+' : ''}${frame.sunAltitude.toFixed(1)}°`;
    document.getElementById('twilight-dot').style.backgroundColor = tw.dot;
    document.getElementById('twilight-label').textContent = `${tw.label} · Sun ${sunAltStr}`;

    const moonPct = Math.round(frame.moon.illuminated * 100);
    const moonName = getMoonPhaseName(frame.moon.phaseAngle);
    document.getElementById('mini-moon-svg').innerHTML = buildMoonPhaseSvgMarkup(frame.moon.phaseAngle, 7.5);
    document.getElementById('moon-phase-label').textContent = `${moonName} · ${moonPct}%`;

    const ayanPill = document.getElementById('ayanamsa-pill');
    if (ayanPill) {
      ayanPill.textContent = `Lahiri Ayanamsa: ${formatDegMin(frame.ayanamsa)}`;
    }
  }

  function renderSkyCompassSVG(frame, influenceData) {
    const rot = state.manualHeadingDeg;
    const parts = [];

    // 1. Outer Compass Bezel & Nadir Ring
    parts.push(`
      <circle cx="${CX}" cy="${CY}" r="${R_BEZEL + 14}" fill="var(--dial-bezel)" stroke="var(--dial-bezel-stroke)" stroke-width="2" />
      <circle cx="${CX}" cy="${CY}" r="${R_NADIR}" fill="var(--dial-nadir-bg)" stroke="rgba(234, 185, 101, 0.28)" stroke-width="1" stroke-dasharray="4 4" />
    `);

    // 2. Azimuth degree ticks & 8 Cardinal/Intercardinal Directions
    for (let az = 0; az < 360; az += 10) {
      const theta = ((az - rot) * Math.PI) / 180;
      const isCardinal = az % 90 === 0;
      const isInter = az % 45 === 0 && !isCardinal;
      const rIn = isCardinal ? R_NADIR + 2 : isInter ? R_NADIR + 5 : R_NADIR + 9;
      const rOut = R_NADIR + 16;
      const x1 = CX - rIn * Math.sin(theta);
      const y1 = CY - rIn * Math.cos(theta);
      const x2 = CX - rOut * Math.sin(theta);
      const y2 = CY - rOut * Math.cos(theta);
      parts.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#eab965" stroke-width="${isCardinal ? 2 : 1}" opacity="${isCardinal ? 0.95 : 0.45}" />`);
    }

    const cardinals = [
      { az: 0, label: 'N', major: true },
      { az: 45, label: 'NE', major: false },
      { az: 90, label: 'E', major: true },
      { az: 135, label: 'SE', major: false },
      { az: 180, label: 'S', major: true },
      { az: 225, label: 'SW', major: false },
      { az: 270, label: 'W', major: true },
      { az: 315, label: 'NW', major: false }
    ];
    for (const c of cardinals) {
      const theta = ((c.az - rot) * Math.PI) / 180;
      const rTxt = R_BEZEL - 4;
      const tx = CX - rTxt * Math.sin(theta);
      const ty = CY - rTxt * Math.cos(theta);
      parts.push(`
        <text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" dominant-baseline="central"
              fill="${c.major ? '#ffd98e' : '#94a3b8'}"
              font-family="var(--font-display)" font-weight="${c.major ? 800 : 600}"
              font-size="${c.major ? 14 : 10}">${c.label}</text>
      `);
    }

    // 3. Visible Sky Dome Circle (Horizon at r = R_HORIZON)
    parts.push(`
      <circle cx="${CX}" cy="${CY}" r="${R_HORIZON}" fill="url(#skyDomeGrad)" stroke="#eab965" stroke-width="2" />
    `);

    const sunBody = frame.bodies.find(b => b.id === 'Sun');
    if (sunBody && frame.sunAltitude > -18) {
      const sunPt = projectSkyCompass(sunBody.azimuth, Math.max(0, sunBody.altitude), rot);
      const glowOpacity = clamp((frame.sunAltitude + 18) / 42, 0.15, 0.85);
      parts.push(`
        <circle cx="${sunPt.x.toFixed(1)}" cy="${sunPt.y.toFixed(1)}" r="150"
                fill="url(#sunGlowGrad)" opacity="${glowOpacity.toFixed(2)}" pointer-events="none" />
      `);
    }

    // 4. Altitude Reference Rings (30° and 60°) + Zenith Crosshair (90°)
    const r30 = R_HORIZON * ((90 - 30) / 90);
    const r60 = R_HORIZON * ((90 - 60) / 90);
    parts.push(`
      <circle cx="${CX}" cy="${CY}" r="${r30.toFixed(1)}" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="1" stroke-dasharray="3 4" />
      <circle cx="${CX}" cy="${CY}" r="${r60.toFixed(1)}" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="1" stroke-dasharray="3 4" />
      <line x1="${CX - 7}" y1="${CY}" x2="${CX + 7}" y2="${CY}" stroke="rgba(255,255,255,0.35)" stroke-width="1" />
      <line x1="${CX}" y1="${CY - 7}" x2="${CX}" y2="${CY + 7}" stroke="rgba(255,255,255,0.35)" stroke-width="1" />
      <text x="${CX + 9}" y="${CY - 6}" fill="rgba(255,255,255,0.48)" font-size="8.5" font-family="var(--font-mono)">Zenith 90°</text>
      <text x="${CX + 4}" y="${(CY - r30 + 10).toFixed(1)}" fill="rgba(255,255,255,0.38)" font-size="8" font-family="var(--font-mono)">30°</text>
      <text x="${CX + 4}" y="${(CY - r60 + 10).toFixed(1)}" fill="rgba(255,255,255,0.38)" font-size="8" font-family="var(--font-mono)">60°</text>
    `);

    // 5. Base Ecliptic Path
    const eclPts = frame.ecliptic.points;
    for (let i = 0; i < eclPts.length - 1; i++) {
      const p1 = eclPts[i].position;
      const p2 = eclPts[i + 1].position;
      const bothBelow = p1.altitude < 0 && p2.altitude < 0;
      if (bothBelow && !state.showBelowHorizon) continue;

      const c1 = projectSkyCompass(p1.azimuth, p1.altitude, rot);
      const c2 = projectSkyCompass(p2.azimuth, p2.altitude, rot);
      if (Math.hypot(c2.x - c1.x, c2.y - c1.y) > 130) continue;

      const isAbove = p1.altitude >= 0 || p2.altitude >= 0;
      parts.push(`
        <line x1="${c1.x.toFixed(1)}" y1="${c1.y.toFixed(1)}" x2="${c2.x.toFixed(1)}" y2="${c2.y.toFixed(1)}"
              stroke="#f6c15c" stroke-width="${isAbove ? 2.0 : 1.2}"
              stroke-dasharray="${isAbove ? 'none' : '4 4'}"
              opacity="${isAbove ? 0.72 : 0.36}" />
      `);
    }

    // 5B. MUST-HAVE #8: Highlight Natal Lagna/Rising Sign Arc (Outlined/Dashed) & Focused Sign Arc (Glowing/Thick Fill + Name)
    const fMeta = influenceData.focusedSignMeta;
    const rMeta = influenceData.risingSignMeta;

    // Draw Natal Lagna/Rising Arc (distinguished by dashed double-outline)
    const risingArc = getSignEclipticArc(frame, rMeta.index, rot);
    for (let i = 0; i < risingArc.points.length - 1; i++) {
      const p1 = risingArc.points[i];
      const p2 = risingArc.points[i + 1];
      if (Math.hypot(p2.x - p1.x, p2.y - p1.y) > 130) continue;
      if (p1.altitude < 0 && p2.altitude < 0 && !state.showBelowHorizon) continue;
      parts.push(`
        <line x1="${p1.x.toFixed(1)}" y1="${p1.y.toFixed(1)}" x2="${p2.x.toFixed(1)}" y2="${p2.y.toFixed(1)}"
              stroke="#38bdf8" stroke-width="6.5" stroke-dasharray="5 3" stroke-linecap="round" opacity="0.88" />
      `);
    }

    // Draw Focused Sign Arc (thick glowing golden-amber ribbon + core fill)
    const focusArc = getSignEclipticArc(frame, fMeta.index, rot);
    for (let i = 0; i < focusArc.points.length - 1; i++) {
      const p1 = focusArc.points[i];
      const p2 = focusArc.points[i + 1];
      if (Math.hypot(p2.x - p1.x, p2.y - p1.y) > 130) continue;
      if (p1.altitude < 0 && p2.altitude < 0 && !state.showBelowHorizon) continue;
      parts.push(`
        <line x1="${p1.x.toFixed(1)}" y1="${p1.y.toFixed(1)}" x2="${p2.x.toFixed(1)}" y2="${p2.y.toFixed(1)}"
              stroke="rgba(234, 185, 101, 0.38)" stroke-width="13" stroke-linecap="round" />
        <line x1="${p1.x.toFixed(1)}" y1="${p1.y.toFixed(1)}" x2="${p2.x.toFixed(1)}" y2="${p2.y.toFixed(1)}"
              stroke="#ffd98e" stroke-width="5.5" stroke-linecap="round" />
      `);
    }

    // Ecliptic Sign Boundaries & Badges (with prominent named pill for Focused Sign & Outlined pill for Lagna/Rising)
    const bounds = frame.ecliptic.boundaries;
    for (let i = 0; i < bounds.length; i++) {
      const bCurr = bounds[i];
      const bNext = bounds[(i + 1) % bounds.length];
      if (bCurr.position.altitude < 0 && !state.showBelowHorizon) continue;

      const ptB = projectSkyCompass(bCurr.position.azimuth, bCurr.position.altitude, rot);
      parts.push(`<circle cx="${ptB.x.toFixed(1)}" cy="${ptB.y.toFixed(1)}" r="2.6" fill="#f6c15c" opacity="${bCurr.position.altitude >= 0 ? 0.9 : 0.45}" />`);

      const cNext = projectSkyCompass(bNext.position.azimuth, bNext.position.altitude, rot);
      if (Math.hypot(cNext.x - ptB.x, cNext.y - ptB.y) < 160) {
        const mx = (ptB.x + cNext.x) / 2;
        const my = (ptB.y + cNext.y) / 2;
        const signMeta = SIGN_MAP[bCurr.sign];
        const midAbove = (bCurr.position.altitude + bNext.position.altitude) / 2 >= 0;
        const isFocusSign = bCurr.sign === fMeta.name;
        const isRisingSign = bCurr.sign === rMeta.name;

        if (isFocusSign) {
          const pillText = `★ ${signMeta.glyph} ${signMeta.name.toUpperCase()}`;
          const pillW = pillText.length * 6.2 + 12;
          parts.push(`
            <g transform="translate(${mx.toFixed(1)}, ${my.toFixed(1)})">
              <rect x="${(-pillW / 2).toFixed(1)}" y="-11" width="${pillW.toFixed(1)}" height="22" rx="11"
                    fill="#eab965" stroke="#ffffff" stroke-width="1.8" />
              <text x="0" y="0.5" text-anchor="middle" dominant-baseline="central"
                    fill="#080c14" font-size="9.5" font-weight="800" font-family="var(--font-mono)">${pillText}</text>
            </g>
          `);
        } else if (isRisingSign) {
          const pillText = `↑ ${signMeta.glyph} ${signMeta.short.toUpperCase()}`;
          const pillW = 48;
          parts.push(`
            <g transform="translate(${mx.toFixed(1)}, ${my.toFixed(1)})">
              <rect x="${(-pillW / 2).toFixed(1)}" y="-10" width="${pillW}" height="20" rx="10"
                    fill="#091326" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="4 2" />
              <text x="0" y="0.5" text-anchor="middle" dominant-baseline="central"
                    fill="#7dd3fc" font-size="8.5" font-weight="800" font-family="var(--font-mono)">${pillText}</text>
            </g>
          `);
        } else if (midAbove || state.showBelowHorizon) {
          parts.push(`
            <g transform="translate(${mx.toFixed(1)}, ${my.toFixed(1)})" opacity="${midAbove ? 0.9 : 0.48}">
              <circle cx="0" cy="0" r="8.5" fill="#0b1326" stroke="#f6c15c" stroke-width="1" />
              <text x="0" y="0.5" text-anchor="middle" dominant-baseline="central" fill="#ffd584" font-size="10" font-weight="700">${signMeta ? signMeta.glyph : ''}</text>
            </g>
          `);
        }
      }
    }

    // 6. Pre-calculate Planet Badges
    const visibleBodies = frame.bodies.filter(b => b.altitude >= 0 || state.showBelowHorizon);
    const rawPlanetNodes = visibleBodies.map(b => {
      const pt = projectSkyCompass(b.azimuth, b.altitude, rot);
      return {
        id: b.id,
        body: b,
        tx: pt.x,
        ty: pt.y,
        above: b.altitude >= 0
      };
    });

    const decollidedPlanets = decollideBadges(rawPlanetNodes, 33, R_NADIR - 8);
    const occupiedBoxes = decollidedPlanets.map(p => ({
      x: p.lx,
      y: p.ly,
      r: 20
    }));

    // 6B. MUST-HAVE #8: Draw Solid (Occupying) & Dashed (Aspecting) Influence Lines/Arrows to Focused Sign Arc
    if (focusArc.midPt) {
      const targetX = focusArc.midPt.x;
      const targetY = focusArc.midPt.y;
      for (const inf of influenceData.influences) {
        const pNode = decollidedPlanets.find(p => p.id === inf.bodyId);
        if (!pNode) continue;
        parts.push(
          buildDirectedArrowLine(
            pNode.lx,
            pNode.ly,
            targetX,
            targetY,
            17,
            22,
            inf.isOccupying,
            inf.tone
          )
        );
      }
    }

    // 7. Render Bright Stars & 27 Nakshatra Yogataras
    for (const star of frame.stars) {
      const isAbove = star.altitude >= 0;
      if (!isAbove && !state.showBelowHorizon) continue;

      const isYogatara = star.yogataraOf !== null && star.yogataraOf !== undefined;
      const isBright = star.bright === true;

      const showAsYogatara = isYogatara && state.showYogataras;
      const showAsBright = isBright && state.showBrightStars;
      if (!showAsYogatara && !showAsBright) continue;

      const pt = projectSkyCompass(star.azimuth, star.altitude, rot);
      const starObjId = `star:${star.id}`;
      const isSelected = state.selectedObjectId === starObjId;
      const nakNum = isYogatara ? star.yogataraOf + 1 : null;

      const dotR = isBright ? clamp(4.2 - star.mag * 0.7, 2.2, 4.8) : 2.3;
      const opacity = isAbove ? 0.95 : 0.55;

      let showLabel = isSelected || showAsYogatara || isBright;
      let labelOffsetY = -9;
      let labelOffsetX = 0;

      const candidatePositions = [
        { dx: 0, dy: -10 },
        { dx: 0, dy: 12 },
        { dx: 14, dy: 0 },
        { dx: -14, dy: 0 }
      ];
      let placedPos = null;
      for (const cand of candidatePositions) {
        const cxTest = pt.x + cand.dx;
        const cyTest = pt.y + cand.dy;
        const hit = occupiedBoxes.some(b => Math.hypot(cxTest - b.x, cyTest - b.y) < b.r + 9);
        if (!hit) {
          placedPos = cand;
          break;
        }
      }

      if (placedPos) {
        labelOffsetX = placedPos.dx;
        labelOffsetY = placedPos.dy;
        occupiedBoxes.push({ x: pt.x + labelOffsetX, y: pt.y + labelOffsetY, r: 11 });
      } else if (!isSelected && !showAsYogatara) {
        showLabel = false;
      }

      const labelText = showAsYogatara && showAsBright
        ? `${nakNum}·${star.name}`
        : showAsYogatara
        ? `${nakNum}`
        : star.name;

      parts.push(`
        <g class="svg-object-node" role="button" tabindex="0"
           data-object-id="${starObjId}"
           aria-label="${star.name}${nakNum ? `, Nakshatra Yogatara ${nakNum} (${NAKSHATRA_LIST[star.yogataraOf].name})` : ''}, altitude ${Math.round(star.altitude)} degrees"
           transform="translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})"
           opacity="${opacity}">
          <circle class="focus-halo" cx="0" cy="0" r="11" fill="none" opacity="${isSelected ? 1 : 0}" stroke="#38bdf8" stroke-width="2" />
          ${
            showAsYogatara
              ? `<rect x="${(-dotR - 1).toFixed(1)}" y="${(-dotR - 1).toFixed(1)}" width="${((dotR + 1) * 2).toFixed(1)}" height="${((dotR + 1) * 2).toFixed(1)}" transform="rotate(45)" fill="#fbbf24" stroke="#090f1d" stroke-width="0.8" />`
              : `<circle cx="0" cy="0" r="${dotR.toFixed(1)}" fill="#ffffff" />`
          }
          ${
            showLabel
              ? `<text x="${labelOffsetX}" y="${labelOffsetY}" text-anchor="middle" dominant-baseline="central"
                       fill="${showAsYogatara ? '#fcd34d' : '#cbd5e1'}"
                       font-size="8.5"
                       font-family="var(--font-mono)" font-weight="${showAsYogatara ? '700' : '500'}"
                       style="paint-order:stroke;stroke:#070d1b;stroke-width:2.5px;stroke-linejoin:round;">${labelText}</text>`
              : ''
          }
        </g>
      `);
    }

    // 8. ASC (Ascendant) Marker on the Eastern Horizon
    const ascPt = projectSkyCompass(frame.ascendant.horizon.azimuth, 0, rot);
    const ascLon = state.zodiac === 'sidereal'
      ? norm360(frame.ascendant.tropical - frame.ayanamsa)
      : norm360(frame.ascendant.tropical);
    const ascSignInfo = signAndDegFromLongitude(ascLon);
    const isAscSelected = state.selectedObjectId === 'ASC';

    parts.push(`
      <g class="svg-object-node" role="button" tabindex="0"
         data-object-id="ASC"
         aria-label="Ascendant (ASC) rising on Eastern Horizon in ${ascSignInfo.formatted}"
         transform="translate(${ascPt.x.toFixed(1)}, ${ascPt.y.toFixed(1)})">
        <circle class="focus-halo" cx="0" cy="0" r="18" fill="none" opacity="${isAscSelected ? 1 : 0}" stroke="#38bdf8" stroke-width="2.5" />
        <rect x="-20" y="-10" width="40" height="20" rx="10" fill="#eab965" stroke="#080c14" stroke-width="1.5" />
        <text x="0" y="0.5" text-anchor="middle" dominant-baseline="central" fill="#080c14" font-size="9.5" font-weight="800" font-family="var(--font-mono)">ASC ${ascSignInfo.signObj.glyph}</text>
      </g>
    `);

    // 9. Leader Lines & True Sky Position Dots for De-collided Planets
    for (const p of decollidedPlanets) {
      const disp = Math.hypot(p.lx - p.tx, p.ly - p.ty);
      const meta = BODY_META[p.id];
      if (disp > 6) {
        parts.push(`
          <line x1="${p.tx.toFixed(1)}" y1="${p.ty.toFixed(1)}" x2="${p.lx.toFixed(1)}" y2="${p.ly.toFixed(1)}"
                stroke="${meta.color}" stroke-width="1.2" opacity="0.75" />
          <circle cx="${p.tx.toFixed(1)}" cy="${p.ty.toFixed(1)}" r="3.2" fill="${meta.color}" stroke="#080c14" stroke-width="1" />
        `);
      }
    }

    // 10. Render Planet & Node Medallions
    for (const p of decollidedPlanets) {
      const b = p.body;
      const meta = BODY_META[p.id];
      const signMeta = SIGN_MAP[b.sign];
      const isSelected = state.selectedObjectId === p.id;
      const isInFocusSign = b.sign === fMeta.name;
      const rBadge = p.id === 'Sun' || p.id === 'Moon' ? 15 : 13.5;

      parts.push(`
        <g class="svg-object-node" role="button" tabindex="0"
           data-object-id="${p.id}"
           aria-label="${meta.title} in ${b.sign} ${Math.floor(b.degreeInSign)} degrees, altitude ${Math.round(b.altitude)} degrees"
           transform="translate(${p.lx.toFixed(1)}, ${p.ly.toFixed(1)})"
           opacity="${p.above ? 1 : 0.8}">
          <circle class="focus-halo" cx="0" cy="0" r="${rBadge + 5}" fill="none" opacity="${isSelected || isInFocusSign ? 1 : 0}"
                  stroke="${isSelected ? '#38bdf8' : '#ffd98e'}" stroke-width="2.2" />
          <circle cx="0" cy="0" r="${rBadge}" fill="${isSelected ? meta.color : '#0e172c'}"
                  stroke="${meta.color}" stroke-width="${isSelected ? 2.5 : 1.8}"
                  stroke-dasharray="${p.above ? 'none' : '3 2'}" />
          ${
            p.id === 'Moon'
              ? `<g transform="translate(0, -1)">${buildMoonPhaseSvgMarkup(frame.moon.phaseAngle, 7.2)}</g>`
              : `<text x="0" y="-1" text-anchor="middle" dominant-baseline="central"
                       fill="${isSelected ? '#080c14' : meta.color}"
                       font-size="${p.id === 'Sun' ? '13.5' : '12'}" font-weight="800">${meta.glyph}</text>`
          }
          <text x="0" y="${rBadge + 8}" text-anchor="middle" dominant-baseline="central"
                fill="#f8fafc" font-size="8.5" font-weight="700" font-family="var(--font-mono)"
                style="paint-order:stroke;stroke:#060b16;stroke-width:2.8px;stroke-linejoin:round;">${isInFocusSign ? '★' : ''}${meta.short} ${signMeta ? signMeta.glyph : ''}${Math.floor(b.degreeInSign)}°</text>
        </g>
      `);
    }

    return parts.join('');
  }

  function renderAstrolabeSVG(frame, influenceData) {
    const rot = state.manualHeadingDeg;
    const ascLon = state.zodiac === 'sidereal'
      ? norm360(frame.ascendant.tropical - frame.ayanamsa)
      : norm360(frame.ascendant.tropical);
    const mcLon = state.zodiac === 'sidereal'
      ? norm360(frame.midheaven.tropical - frame.ayanamsa)
      : norm360(frame.midheaven.tropical);

    const R_OUTER = 294;
    const R_SIGN_OUT = 278;
    const R_SIGN_IN = 222;
    const R_PLANET_RING = 182;
    const R_NATAL_RING = 134;
    const R_INNER_HUB = 82;

    const fMeta = influenceData.focusedSignMeta;
    const rMeta = influenceData.risingSignMeta;

    const parts = [];

    // 1. Outer Horological Brass Bezel & Dial Background
    parts.push(`
      <circle cx="${CX}" cy="${CY}" r="${R_OUTER + 14}" fill="var(--dial-bezel)" stroke="var(--dial-bezel-stroke)" stroke-width="2" />
      <circle cx="${CX}" cy="${CY}" r="${R_OUTER}" fill="var(--dial-ring-bg)" stroke="var(--dial-bezel-stroke)" stroke-width="1.5" />
    `);

    const pAscHemi = projectAstrolabe(ascLon, ascLon, R_SIGN_IN, rot);
    const pDscHemi = projectAstrolabe(ascLon + 180, ascLon, R_SIGN_IN, rot);
    parts.push(`
      <path d="M ${pAscHemi.x.toFixed(1)} ${pAscHemi.y.toFixed(1)} A ${R_SIGN_IN} ${R_SIGN_IN} 0 1 1 ${pDscHemi.x.toFixed(1)} ${pDscHemi.y.toFixed(1)} Z"
            fill="rgba(56, 189, 248, 0.06)" pointer-events="none" />
    `);

    // 2. 12 Counter-Clockwise Zodiac Sign Sectors (with Focused Sign Filled + Hatched, Lagna/Rising Outlined)
    const elemFills = {
      fire: 'rgba(239, 68, 68, 0.16)',
      earth: 'rgba(16, 185, 129, 0.16)',
      air: 'rgba(56, 189, 248, 0.16)',
      water: 'rgba(139, 92, 246, 0.18)'
    };

    for (let s = 0; s < 12; s++) {
      const sign = ZODIAC_SIGNS[s];
      const lonStart = s * 30;
      const lonEnd = (s + 1) * 30;
      const lonMid = lonStart + 15;

      const isFocused = sign.name === fMeta.name;
      const isRising = sign.name === rMeta.name;

      const p1Out = projectAstrolabe(lonStart, ascLon, R_SIGN_OUT, rot);
      const p2Out = projectAstrolabe(lonEnd, ascLon, R_SIGN_OUT, rot);
      const p2In = projectAstrolabe(lonEnd, ascLon, R_SIGN_IN, rot);
      const p1In = projectAstrolabe(lonStart, ascLon, R_SIGN_IN, rot);

      const sectorPath = [
        `M ${p1Out.x.toFixed(1)} ${p1Out.y.toFixed(1)}`,
        `A ${R_SIGN_OUT} ${R_SIGN_OUT} 0 0 0 ${p2Out.x.toFixed(1)} ${p2Out.y.toFixed(1)}`,
        `L ${p2In.x.toFixed(1)} ${p2In.y.toFixed(1)}`,
        `A ${R_SIGN_IN} ${R_SIGN_IN} 0 0 1 ${p1In.x.toFixed(1)} ${p1In.y.toFixed(1)}`,
        'Z'
      ].join(' ');

      parts.push(`
        <path d="${sectorPath}"
              fill="${isFocused ? 'url(#focusSignHatch)' : elemFills[sign.element]}"
              stroke="${isFocused ? '#ffd98e' : isRising ? '#38bdf8' : 'var(--dial-bezel-stroke)'}"
              stroke-width="${isFocused ? '3.2' : isRising ? '2.6' : '1.2'}"
              stroke-dasharray="${isRising && !isFocused ? '6 3' : 'none'}" />
      `);

      const pMidGlyph = projectAstrolabe(lonMid, ascLon, (R_SIGN_OUT + R_SIGN_IN) / 2 + 6, rot);
      const pMidName = projectAstrolabe(lonMid, ascLon, (R_SIGN_OUT + R_SIGN_IN) / 2 - 11, rot);
      const nameTag = isFocused
        ? `★ ${sign.name.toUpperCase()}`
        : isRising
        ? `↑ ${sign.short.toUpperCase()}`
        : sign.short.toUpperCase();

      parts.push(`
        <text x="${pMidGlyph.x.toFixed(1)}" y="${pMidGlyph.y.toFixed(1)}" text-anchor="middle" dominant-baseline="central"
              fill="${isFocused ? 'var(--text-accent)' : 'var(--dial-text)'}" font-size="${isFocused ? 18 : 16}" font-weight="800">${sign.glyph}</text>
        <text x="${pMidName.x.toFixed(1)}" y="${pMidName.y.toFixed(1)}" text-anchor="middle" dominant-baseline="central"
              fill="${isFocused ? 'var(--dial-text)' : isRising ? '#38bdf8' : 'var(--dial-muted)'}"
              font-size="${isFocused ? 8.5 : 8}" font-family="var(--font-mono)" font-weight="800">${nameTag}</text>
      `);

      for (let d = 0; d < 30; d += 5) {
        const tickLon = lonStart + d;
        const isTen = d % 10 === 0;
        const ptA = projectAstrolabe(tickLon, ascLon, R_SIGN_OUT, rot);
        const ptB = projectAstrolabe(tickLon, ascLon, R_SIGN_OUT + (isTen ? 11 : 6), rot);
        parts.push(`<line x1="${ptA.x.toFixed(1)}" y1="${ptA.y.toFixed(1)}" x2="${ptB.x.toFixed(1)}" y2="${ptB.y.toFixed(1)}" stroke="var(--dial-bezel-stroke)" stroke-width="${isTen ? 1.4 : 0.9}" opacity="0.7" />`);
      }
    }

    // 3. Inner Rings & 12 House Radial Spokes
    parts.push(`
      <circle cx="${CX}" cy="${CY}" r="${R_SIGN_IN}" fill="none" stroke="var(--dial-bezel-stroke)" stroke-width="1.5" />
      <circle cx="${CX}" cy="${CY}" r="${R_NATAL_RING}" fill="none" stroke="var(--dial-grid)" stroke-width="1" stroke-dasharray="3 4" />
      <circle cx="${CX}" cy="${CY}" r="${R_INNER_HUB}" fill="var(--bg-elevated)" stroke="var(--dial-bezel-stroke)" stroke-width="1.2" />
    `);

    for (let h = 0; h < 12; h++) {
      const cuspLon = ascLon + h * 30;
      const pIn = projectAstrolabe(cuspLon, ascLon, R_INNER_HUB, rot);
      const pOut = projectAstrolabe(cuspLon, ascLon, R_SIGN_IN, rot);
      const isHorizon = h === 0 || h === 6;
      parts.push(`
        <line x1="${pIn.x.toFixed(1)}" y1="${pIn.y.toFixed(1)}" x2="${pOut.x.toFixed(1)}" y2="${pOut.y.toFixed(1)}"
              stroke="${isHorizon ? 'var(--accent-gold)' : 'var(--dial-grid)'}"
              stroke-width="${isHorizon ? 2 : 1}" />
      `);
      const pHouseLbl = projectAstrolabe(cuspLon + 15, ascLon, R_INNER_HUB + 16, rot);
      parts.push(`
        <text x="${pHouseLbl.x.toFixed(1)}" y="${pHouseLbl.y.toFixed(1)}" text-anchor="middle" dominant-baseline="central"
              fill="var(--dial-muted)" font-size="8.5" font-family="var(--font-mono)" font-weight="700">H${h + 1}</text>
      `);
    }

    const ascInfo = signAndDegFromLongitude(ascLon);
    parts.push(`
      <text x="${CX}" y="${CY - 16}" text-anchor="middle" fill="var(--text-accent)" font-family="var(--font-display)" font-size="10.5" font-weight="800">ASTROLABE</text>
      <text x="${CX}" y="${CY + 1}" text-anchor="middle" fill="var(--dial-text)" font-family="var(--font-mono)" font-size="9.5" font-weight="700">★ ${fMeta.short.toUpperCase()}</text>
      <text x="${CX}" y="${CY + 16}" text-anchor="middle" fill="var(--dial-muted)" font-family="var(--font-mono)" font-size="8">ASC ${ascInfo.signObj.short} ${Math.floor(ascInfo.degreeInSign)}°</text>
    `);

    // 4. Natal Reference Pips
    const natalFrame = state.zodiac === 'sidereal' ? natalFrameSidereal : natalFrameTropical;
    for (const nb of natalFrame.bodies) {
      const nLon = state.zodiac === 'sidereal' ? nb.sidereal : nb.tropical;
      const ptN = projectAstrolabe(nLon, ascLon, R_NATAL_RING, rot);
      const meta = BODY_META[nb.id];
      parts.push(`
        <circle cx="${ptN.x.toFixed(1)}" cy="${ptN.y.toFixed(1)}" r="3" fill="${meta.color}" opacity="0.55">
          <title>Birth ${nb.id}: ${nb.sign} ${formatDegMin(nb.degreeInSign)}</title>
        </circle>
      `);
    }

    // 5. ASC Marker at 9 o'clock & MC Marker on Outer Bezel
    const pAscBezel = projectAstrolabe(ascLon, ascLon, R_OUTER + 2, rot);
    const isAscSelected = state.selectedObjectId === 'ASC';
    parts.push(`
      <g class="svg-object-node" role="button" tabindex="0"
         data-object-id="ASC"
         aria-label="Ascendant (ASC) at 9 o'clock: ${ascInfo.formatted}"
         transform="translate(${pAscBezel.x.toFixed(1)}, ${pAscBezel.y.toFixed(1)})">
        <circle class="focus-halo" cx="0" cy="0" r="20" fill="none" opacity="${isAscSelected ? 1 : 0}" stroke="#38bdf8" stroke-width="2.5" />
        <rect x="-24" y="-11" width="48" height="22" rx="11" fill="#eab965" stroke="#080c14" stroke-width="1.5" />
        <text x="0" y="0.5" text-anchor="middle" dominant-baseline="central" fill="#080c14" font-size="10" font-weight="800" font-family="var(--font-mono)">ASC ${ascInfo.signObj.glyph}</text>
      </g>
    `);

    const pMcBezel = projectAstrolabe(mcLon, ascLon, R_OUTER + 2, rot);
    const pMcIn = projectAstrolabe(mcLon, ascLon, R_SIGN_IN, rot);
    const mcInfo = signAndDegFromLongitude(mcLon);
    const isMcSelected = state.selectedObjectId === 'MC';
    parts.push(`
      <line x1="${pMcIn.x.toFixed(1)}" y1="${pMcIn.y.toFixed(1)}" x2="${pMcBezel.x.toFixed(1)}" y2="${pMcBezel.y.toFixed(1)}"
            stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="3 3" />
      <g class="svg-object-node" role="button" tabindex="0"
         data-object-id="MC"
         aria-label="Midheaven (MC) marker: ${mcInfo.formatted}"
         transform="translate(${pMcBezel.x.toFixed(1)}, ${pMcBezel.y.toFixed(1)})">
        <circle class="focus-halo" cx="0" cy="0" r="19" fill="none" opacity="${isMcSelected ? 1 : 0}" stroke="#38bdf8" stroke-width="2.5" />
        <rect x="-22" y="-11" width="44" height="22" rx="11" fill="#38bdf8" stroke="#080c14" stroke-width="1.5" />
        <text x="0" y="0.5" text-anchor="middle" dominant-baseline="central" fill="#080c14" font-size="10" font-weight="800" font-family="var(--font-mono)">MC ${mcInfo.signObj.glyph}</text>
      </g>
    `);

    // 6. Planets Riding on the Ring
    const rawAstrolabePlanets = frame.bodies.map(b => {
      const bLon = state.zodiac === 'sidereal' ? b.sidereal : b.tropical;
      const ptRing = projectAstrolabe(bLon, ascLon, R_SIGN_IN, rot);
      const ptBadge = projectAstrolabe(bLon, ascLon, R_PLANET_RING, rot);
      return {
        id: b.id,
        body: b,
        lon: bLon,
        rx: ptRing.x,
        ry: ptRing.y,
        tx: ptBadge.x,
        ty: ptBadge.y
      };
    });

    const decollidedAstroPlanets = decollideBadges(rawAstrolabePlanets, 34, R_SIGN_IN - 16);

    // 6B. MUST-HAVE #8: Draw Solid (Occupying) & Dashed (Aspecting) Influence Lines/Arrows to Focused Sign Sector
    const focusSectorTarget = projectAstrolabe(fMeta.index * 30 + 15, ascLon, R_SIGN_IN - 3, rot);
    for (const inf of influenceData.influences) {
      const pNode = decollidedAstroPlanets.find(p => p.id === inf.bodyId);
      if (!pNode) continue;
      parts.push(
        buildDirectedArrowLine(
          pNode.lx,
          pNode.ly,
          focusSectorTarget.x,
          focusSectorTarget.y,
          16,
          6,
          inf.isOccupying,
          inf.tone
        )
      );
    }

    for (const p of decollidedAstroPlanets) {
      const meta = BODY_META[p.id];
      parts.push(`
        <line x1="${p.rx.toFixed(1)}" y1="${p.ry.toFixed(1)}" x2="${p.lx.toFixed(1)}" y2="${p.ly.toFixed(1)}"
              stroke="${meta.color}" stroke-width="1.3" opacity="0.82" />
        <circle cx="${p.rx.toFixed(1)}" cy="${p.ry.toFixed(1)}" r="3" fill="${meta.color}" stroke="#080c14" stroke-width="1" />
      `);
    }

    for (const p of decollidedAstroPlanets) {
      const b = p.body;
      const meta = BODY_META[p.id];
      const signMeta = SIGN_MAP[b.sign];
      const isSelected = state.selectedObjectId === p.id;
      const isInFocusSign = b.sign === fMeta.name;
      const rBadge = p.id === 'Sun' || p.id === 'Moon' ? 15 : 13.5;

      parts.push(`
        <g class="svg-object-node" role="button" tabindex="0"
           data-object-id="${p.id}"
           aria-label="${meta.title} in ${b.sign} ${formatDegMin(b.degreeInSign)}"
           transform="translate(${p.lx.toFixed(1)}, ${p.ly.toFixed(1)})">
          <circle class="focus-halo" cx="0" cy="0" r="${rBadge + 5}" fill="none" opacity="${isSelected || isInFocusSign ? 1 : 0}"
                  stroke="${isSelected ? '#38bdf8' : '#ffd98e'}" stroke-width="2.2" />
          <circle cx="0" cy="0" r="${rBadge}" fill="${isSelected ? meta.color : '#0e172c'}"
                  stroke="${meta.color}" stroke-width="${isSelected ? 2.5 : 1.8}" />
          <text x="0" y="-1" text-anchor="middle" dominant-baseline="central"
                fill="${isSelected ? '#080c14' : meta.color}"
                font-size="${p.id === 'Sun' ? '13.5' : '12'}" font-weight="800">${meta.glyph}</text>
          <text x="0" y="${rBadge + 8}" text-anchor="middle" dominant-baseline="central"
                fill="var(--dial-text)" font-size="8.5" font-weight="700" font-family="var(--font-mono)"
                style="paint-order:stroke;stroke:var(--bg-card);stroke-width:2.5px;stroke-linejoin:round;">${isInFocusSign ? '★' : ''}${signMeta ? signMeta.glyph : ''}${Math.floor(b.degreeInSign)}°</text>
        </g>
      `);
    }

    return parts.join('');
  }

  function renderCompassStage(frame, influenceData) {
    updateAtmosphereGradients(frame);
    const rootLayer = document.getElementById('svg-root-layer');
    if (state.compassView === 'compass') {
      rootLayer.innerHTML = renderSkyCompassSVG(frame, influenceData);
    } else {
      rootLayer.innerHTML = renderAstrolabeSVG(frame, influenceData);
    }

    const hdg = Math.round(norm360(state.manualHeadingDeg));
    const hdgDir = compassDirection16(hdg);
    const hdgEl = document.getElementById('heading-readout');
    const resetBtn = document.getElementById('btn-reset-rotation');
    if (hdg === 0 && !state.sensorActive) {
      hdgEl.textContent = 'Heading: 0° N (North Up)';
      resetBtn.hidden = true;
    } else {
      hdgEl.textContent = `${state.sensorActive ? '📱 Sensor' : 'Rotated'}: ${hdg}° ${hdgDir} (Time unchanged)`;
      resetBtn.hidden = false;
    }

    renderQuickRoster(frame);
  }

  /* ------------------------------------------------------------------------
     7. QUICK ROSTER & OBJECT DETAIL INSPECTOR CARD
     ------------------------------------------------------------------------ */
  function renderQuickRoster(frame) {
    const container = document.getElementById('quick-roster-pills');
    const featuredStars = [
      { id: 'star:alp-cma', label: '★ Sirius' },
      { id: 'star:alp-tau', label: '❖ 4·Aldebaran' },
      { id: 'star:alp-leo', label: '❖ 10·Regulus' },
      { id: 'star:alp-vir', label: '❖ 14·Spica' },
      { id: 'star:alp-boo', label: '❖ 15·Arcturus' },
      { id: 'star:gam-peg', label: '❖ 26·Algenib' }
    ];

    const items = [
      ...BODY_ORDER.map(id => {
        const b = frame.bodies.find(x => x.id === id);
        return {
          id,
          label: `${BODY_META[id].glyph} ${id}`,
          below: b ? b.altitude < 0 : false
        };
      }),
      { id: 'ASC', label: '↑ ASC', below: false },
      { id: 'MC', label: 'MC', below: false },
      ...featuredStars.map(fs => {
        const rawId = fs.id.slice(5);
        const st = frame.stars.find(s => s.id === rawId);
        return {
          id: fs.id,
          label: fs.label,
          below: st ? st.altitude < 0 : false
        };
      })
    ];

    container.innerHTML = items
      .map(it => {
        const sel = state.selectedObjectId === it.id ? ' is-selected' : '';
        const bel = it.below ? ' is-below' : '';
        return `<button type="button" class="roster-pill${sel}${bel}" data-object-id="${it.id}">${it.label}</button>`;
      })
      .join('');
  }

  function updateDetailCard(frame) {
    const selId = state.selectedObjectId;
    const transits = Engine.transits(state.currentMs);
    const isFuture = state.currentMs > TODAY_MS + 12 * Engine.MS.hour;
    const shortDate = formatKarachiDateShort(state.currentMs);

    const glyphEl = document.getElementById('detail-glyph');
    const nameEl = document.getElementById('detail-name');
    const catEl = document.getElementById('detail-category');
    const badgeEl = document.getElementById('detail-horizon-badge');
    const whereHeaderEl = document.getElementById('detail-where-header');
    const wherePhraseEl = document.getElementById('detail-where-phrase');
    const whereCoordsEl = document.getElementById('detail-where-coords');
    const signSysLabel = document.getElementById('detail-sign-system-label');
    const signPrimary = document.getElementById('detail-sign-primary');
    const signSecondary = document.getElementById('detail-sign-secondary');
    const nakPrimary = document.getElementById('detail-nakshatra');
    const nakSub = document.getElementById('detail-nakshatra-sub');
    const housePrimary = document.getElementById('detail-house-primary');
    const houseSecondary = document.getElementById('detail-house-secondary');
    const birthPosEl = document.getElementById('detail-birth-pos');
    const birthDeltaEl = document.getElementById('detail-birth-delta');
    const storyEl = document.getElementById('detail-story');

    if (whereHeaderEl) {
      whereHeaderEl.textContent = isFuture
        ? `✨ Where it will shine on ${shortDate} (Karachi Sky)`
        : `Where to look in the Karachi sky (${shortDate})`;
    }

    if (selId.startsWith('star:')) {
      const starId = selId.slice(5);
      const star = frame.stars.find(s => s.id === starId) || frame.stars[0];
      const isYoga = star.yogataraOf !== null && star.yogataraOf !== undefined;
      const nakInfo = isYoga ? NAKSHATRA_LIST[star.yogataraOf] : null;
      const hStatus = getHorizonStatus(star.azimuth, star.altitude);
      const dir16 = compassDirection16(star.azimuth);

      glyphEl.textContent = isYoga ? `❖` : '★';
      nameEl.textContent = isYoga ? `${star.name} (Yogatara #${nakInfo.num})` : star.name;
      catEl.textContent = isYoga
        ? `Nakshatra #${nakInfo.num} (${nakInfo.name}) · Mag ${star.mag.toFixed(2)}`
        : `First-Magnitude Navigation Star · Mag ${star.mag.toFixed(2)}`;

      badgeEl.className = `horizon-state-badge ${hStatus.cls}`;
      badgeEl.textContent = hStatus.label;

      wherePhraseEl.textContent = describeSkyLocation(star.azimuth, star.altitude);
      whereCoordsEl.textContent = `Azimuth ${star.azimuth.toFixed(1)}° ${dir16} · Altitude ${star.altitude >= 0 ? '+' : ''}${star.altitude.toFixed(1)}°`;

      signSysLabel.textContent = isYoga ? 'Nakshatra Mansion Sector' : 'Apparent Brightness';
      if (isYoga) {
        const sectorStartLon = star.yogataraOf * (360 / 27);
        const sInfo = signAndDegFromLongitude(sectorStartLon);
        signPrimary.textContent = `${sInfo.signObj.glyph} ${sInfo.sign} (${formatDegMin(sInfo.degreeInSign)})`;
        signSecondary.textContent = `Sidereal Mansion Span: 13°20′`;
        nakPrimary.textContent = `#${nakInfo.num} ${nakInfo.name}`;
        nakSub.textContent = `Planetary Lord: ${nakInfo.ruler}`;
      } else {
        signPrimary.textContent = `Magnitude ${star.mag.toFixed(2)}`;
        signSecondary.textContent = `Fixed Star (HYG J2000 Catalogue)`;
        nakPrimary.textContent = `Bright Navigation Star`;
        nakSub.textContent = `Rises & sets daily with Earth’s rotation`;
      }

      housePrimary.textContent = star.altitude >= 0 ? 'Visible in Upper Hemisphere' : 'In Lower Nadir Hemisphere';
      houseSecondary.textContent = `Diurnal Sidereal Rotation: 23h 56m`;

      const natalStar = natalFrameSidereal.stars.find(s => s.id === star.id);
      if (natalStar) {
        birthPosEl.textContent = `Alt ${natalStar.altitude >= 0 ? '+' : ''}${natalStar.altitude.toFixed(1)}° · Az ${Math.round(natalStar.azimuth)}°`;
        birthDeltaEl.textContent = natalStar.altitude >= 0 ? 'Was above Karachi horizon at birth' : 'Was below Karachi horizon at birth';
      }

      storyEl.innerHTML = isYoga
        ? `<strong>What it is:</strong> <strong>${star.name}</strong> is the principal junction star (<em>Yogatāra</em>) of the <strong>#${nakInfo.num} ${nakInfo.name}</strong> lunar mansion in Vedic astronomy (${nakInfo.symbol}). As the Moon orbits Earth every 27.3 days, it visits ${nakInfo.name} for roughly 24 hours.`
        : `<strong>What it is:</strong> <strong>${star.name}</strong> is one of the brightest fixed stars in Earth’s sky (apparent magnitude ${star.mag.toFixed(2)}). Unlike planets that wander along the zodiac across years, fixed stars hold their constellation pattern while wheeling from East to West every 23 hours 56 minutes.`;
    } else if (selId === 'ASC' || selId === 'MC') {
      const isAsc = selId === 'ASC';
      const tropLon = isAsc ? frame.ascendant.tropical : frame.midheaven.tropical;
      const sidLon = norm360(tropLon - frame.ayanamsa);
      const activeLon = state.zodiac === 'sidereal' ? sidLon : tropLon;
      const otherLon = state.zodiac === 'sidereal' ? tropLon : sidLon;

      const activeInfo = signAndDegFromLongitude(activeLon);
      const otherInfo = signAndDegFromLongitude(otherLon);
      const nakIdx = Math.floor(sidLon / (360 / 27)) % 27;
      const nakObj = NAKSHATRA_LIST[nakIdx];

      const az = isAsc ? frame.ascendant.horizon.azimuth : 180;
      const alt = isAsc ? 0 : 90 - Math.abs(Engine.place.latitude);
      const hStatus = isAsc ? { label: 'Rising in the East', cls: 'state-rising' } : { label: 'High Overhead', cls: 'state-high' };

      glyphEl.textContent = BODY_META[selId].glyph;
      nameEl.textContent = BODY_META[selId].title;
      catEl.textContent = BODY_META[selId].category;

      badgeEl.className = `horizon-state-badge ${hStatus.cls}`;
      badgeEl.textContent = hStatus.label;

      wherePhraseEl.textContent = isAsc
        ? `On the ${compassDirectionWords(az)} horizon, 0° altitude`
        : `High on the southern meridian, ${Math.round(alt)}° up`;
      whereCoordsEl.textContent = `Azimuth ${az.toFixed(1)}° ${compassDirection16(az)} · Altitude +${alt.toFixed(1)}°`;

      signSysLabel.textContent = state.zodiac === 'sidereal' ? 'Sidereal Sign (Lahiri)' : 'Tropical Sign (Western)';
      signPrimary.textContent = `${activeInfo.signObj.glyph} ${activeInfo.formatted}`;
      signSecondary.textContent = `${state.zodiac === 'sidereal' ? 'Tropical' : 'Sidereal'}: ${otherInfo.formatted}`;

      nakPrimary.textContent = `${nakObj.name} (#${nakObj.num})`;
      nakSub.textContent = `Lord: ${nakObj.ruler}`;

      housePrimary.textContent = isAsc ? '1st House Anchor (Lagna)' : '10th House Culmination (Karma)';
      houseSecondary.textContent = `Completes full 360° zodiac cycle daily`;

      birthPosEl.textContent = isAsc
        ? (state.zodiac === 'sidereal' ? Engine.person.vedic.lagna : Engine.person.western.rising)
        : signAndDegFromLongitude(state.zodiac === 'sidereal' ? norm360(natalFrameSidereal.midheaven.tropical - natalFrameSidereal.ayanamsa) : natalFrameTropical.midheaven.tropical).formatted;
      birthDeltaEl.textContent = `Advances ~1° every 4 minutes of clock time`;
      storyEl.innerHTML = `<strong>What it is:</strong> ${BODY_META[selId].story}`;
    } else {
      const body = frame.bodies.find(b => b.id === selId) || frame.bodies[0];
      const meta = BODY_META[body.id];
      const hStatus = getHorizonStatus(body.azimuth, body.altitude);
      const dir16 = compassDirection16(body.azimuth);

      const activeSignInfo = signAndDegFromLongitude(state.zodiac === 'sidereal' ? body.sidereal : body.tropical);
      const otherSignInfo = signAndDegFromLongitude(state.zodiac === 'sidereal' ? body.tropical : body.sidereal);

      const nakObj = NAKSHATRA_LIST.find(n => n.name === body.nakshatra) || NAKSHATRA_LIST[0];
      const yogaStar = frame.stars.find(s => s.yogataraOf === nakObj.num - 1);

      const vTransit = transits.vedic.find(t => t.id === body.id);
      const wTransit = transits.western.find(t => t.id === body.id);

      const natalFrame = state.zodiac === 'sidereal' ? natalFrameSidereal : natalFrameTropical;
      const natalBody = natalFrame.bodies.find(b => b.id === body.id);

      glyphEl.textContent = meta.glyph;
      glyphEl.style.color = meta.color;
      nameEl.textContent = meta.title;
      catEl.textContent = meta.category;

      badgeEl.className = `horizon-state-badge ${hStatus.cls}`;
      badgeEl.textContent = hStatus.label;

      wherePhraseEl.textContent = describeSkyLocation(body.azimuth, body.altitude);
      whereCoordsEl.textContent = `Azimuth ${body.azimuth.toFixed(1)}° ${dir16} · Altitude ${body.altitude >= 0 ? '+' : ''}${body.altitude.toFixed(1)}° · ${body.altitude >= 0 ? 'Above Horizon' : 'Below Horizon'}`;

      signSysLabel.textContent = state.zodiac === 'sidereal' ? 'Sidereal Sign (Lahiri)' : 'Tropical Sign (Western)';
      signPrimary.textContent = `${activeSignInfo.signObj.glyph} ${activeSignInfo.formatted}`;
      signSecondary.textContent = `${state.zodiac === 'sidereal' ? 'Tropical' : 'Sidereal'}: ${otherSignInfo.signObj.glyph} ${otherSignInfo.formatted}`;

      nakPrimary.textContent = `${nakObj.name} (#${nakObj.num})`;
      nakSub.textContent = yogaStar ? `Yogatara: ${yogaStar.name}` : `Lord: ${nakObj.ruler}`;

      if (vTransit) {
        housePrimary.textContent = `${ordinalSuffix(vTransit.houseFromLagna)} House from Lagna`;
        houseSecondary.textContent = `${ordinalSuffix(vTransit.houseFromMoon)} from Moon${wTransit ? ` · Western H${wTransit.natalHouse}` : ''}`;
      } else if (wTransit) {
        housePrimary.textContent = `Western ${ordinalSuffix(wTransit.natalHouse)} Natal House`;
        houseSecondary.textContent = `Outer Solar System Transit`;
      }

      if (natalBody) {
        const natalLon = state.zodiac === 'sidereal' ? natalBody.sidereal : natalBody.tropical;
        const currLon = state.zodiac === 'sidereal' ? body.sidereal : body.tropical;
        const diffDeg = Math.round(norm360(currLon - natalLon));
        birthPosEl.textContent = `${natalBody.sign} ${formatDegMin(natalBody.degreeInSign)}`;
        birthDeltaEl.textContent = diffDeg === 0
          ? 'At exact natal degree (Return / Birth alignment)'
          : `${diffDeg}° ahead of birth position along zodiac`;
      }

      storyEl.innerHTML = `<strong>What it is:</strong> ${meta.story}`;
    }

    document.getElementById('transit-system-tag').textContent =
      state.zodiac === 'sidereal' ? 'Sidereal · Lahiri' : 'Tropical · Western';

    const miniTable = document.getElementById('transit-mini-table');
    miniTable.innerHTML = BODY_ORDER.map(id => {
      const b = frame.bodies.find(x => x.id === id);
      const meta = BODY_META[id];
      const sMeta = SIGN_MAP[b.sign];
      const vTr = transits.vedic.find(t => t.id === id);
      const wTr = transits.western.find(t => t.id === id);
      const houseTag = state.zodiac === 'sidereal'
        ? (vTr ? `H${vTr.houseFromLagna}` : `H${wTr ? wTr.natalHouse : '-'}`)
        : (wTr ? `H${wTr.natalHouse}` : `H${vTr ? vTr.houseFromLagna : '-'}`);
      const isSel = state.selectedObjectId === id ? ' is-selected' : '';
      const isFocus = b.sign === state.focusedSign ? '★' : '';
      return `
        <button type="button" class="transit-row-btn${isSel}" data-object-id="${id}">
          <span class="transit-body-name"><span style="color:${meta.color}">${meta.glyph}</span> ${meta.short}</span>
          <span class="transit-sign-house">${isFocus}${sMeta ? sMeta.glyph : ''} ${sMeta ? sMeta.short : b.sign} ${Math.floor(b.degreeInSign)}° · ${houseTag}</span>
        </button>
      `;
    }).join('');

    document.querySelectorAll('.pillar-card').forEach(btn => {
      btn.classList.toggle('is-selected', btn.dataset.focusSign === state.focusedSign);
    });
  }

  /* ------------------------------------------------------------------------
     8. LIFETIME TIMELINE & MEMOISED PLANET LANES (WITH FOCUSED SIGN MARKING)
     ------------------------------------------------------------------------ */
  const LANE_SAMPLES = 90;

  function getTimelineTrackWidth() {
    const rulerEl = document.getElementById('ruler-track-area');
    return Math.max(220, rulerEl ? rulerEl.clientWidth : 640);
  }

  function getKeyboardStepMs() {
    return state.viewSpanMs < Engine.MS.day ? Engine.MS.hour : Engine.MS.day;
  }

  function updateChronometerAndAria() {
    const dtStr = formatKarachiDateTime(state.currentMs);
    const age = Engine.age(state.currentMs);

    document.getElementById('readout-datetime').textContent = dtStr;
    document.getElementById('readout-age-ymd').textContent =
      `Age: ${age.years}y ${age.months}m ${age.days}d`;
    document.getElementById('readout-age-days').textContent =
      `${age.totalDays.toLocaleString()} total days`;

    const eraPill = document.getElementById('era-status-pill');
    const diffFromTodayDays = Math.round((state.currentMs - TODAY_MS) / Engine.MS.day);
    if (Math.abs(state.currentMs - Engine.birthMs) < Engine.MS.day * 0.5) {
      eraPill.className = 'era-status-pill era-birth';
      eraPill.textContent = '★ Birth Moment';
    } else if (Math.abs(diffFromTodayDays) <= 1) {
      eraPill.className = 'era-status-pill era-today';
      eraPill.textContent = '📍 You Are Here · Today';
    } else if (state.currentMs > TODAY_MS) {
      eraPill.className = 'era-status-pill era-future';
      const yrsAhead = ((state.currentMs - TODAY_MS) / Engine.MS.year).toFixed(1);
      eraPill.textContent = diffFromTodayDays < 365
        ? `✨ Future · +${diffFromTodayDays}d ahead`
        : `✨ Future · +${yrsAhead} yrs ahead`;
    } else {
      eraPill.className = 'era-status-pill era-past';
      eraPill.textContent = '⏪ Lived Past';
    }

    const dtInput = document.getElementById('exact-date-input');
    if (document.activeElement !== dtInput) {
      dtInput.value = toKarachiDatetimeLocalValue(state.currentMs);
    }

    const sliderEl = document.getElementById('timeline-slider');
    const pctLife = ((state.currentMs - MIN_MS) / (MAX_MS - MIN_MS)) * 100;
    sliderEl.setAttribute('aria-valuenow', pctLife.toFixed(2));
    sliderEl.setAttribute(
      'aria-valuetext',
      `${dtStr} PKT — Age ${age.years} years, ${age.months} months, ${age.days} days (${age.totalDays} total days)`
    );

    const isHourStep = state.viewSpanMs < Engine.MS.day;
    document.getElementById('step-unit-badge').textContent = isHourStep ? '±1h' : '±1d';
    document.getElementById('footer-step-text').textContent = isHourStep ? '1 hour' : '1 day';

    const winStartPct = ((state.viewStartMs - MIN_MS) / (MAX_MS - MIN_MS)) * 100;
    const winWidthPct = Math.max(0.8, (state.viewSpanMs / (MAX_MS - MIN_MS)) * 100);
    const minimapWin = document.getElementById('minimap-window');
    minimapWin.style.left = `${clamp(winStartPct, 0, 99.2).toFixed(2)}%`;
    minimapWin.style.width = `${clamp(winWidthPct, 0.8, 100 - winStartPct).toFixed(2)}%`;

    const minimapPlayhead = document.getElementById('minimap-playhead');
    minimapPlayhead.style.left = `${clamp(pctLife, 0, 100).toFixed(2)}%`;
    const thumbPill = document.getElementById('minimap-thumb-pill');
    if (thumbPill) {
      thumbPill.textContent = `◀ Age ${age.years}y ▶`;
    }

    const playheadLine = document.getElementById('playhead-line');
    const playheadKnob = document.getElementById('playhead-knob');
    const relPct = ((state.currentMs - state.viewStartMs) / state.viewSpanMs) * 100;
    if (relPct >= -1 && relPct <= 101) {
      playheadLine.style.display = 'block';
      playheadLine.style.left = `${clamp(relPct, 0, 100).toFixed(2)}%`;
      if (playheadKnob) {
        playheadKnob.textContent = `◀ ${formatKarachiDateShort(state.currentMs)} ▶`;
      }
    } else {
      playheadLine.style.display = 'none';
    }
  }

  function renderCalendarTicks() {
    const rulerEl = document.getElementById('ruler-track-area');
    const widthPx = getTimelineTrackWidth();
    const ticks = Engine.ticks({ startMs: state.viewStartMs, spanMs: state.viewSpanMs }, widthPx);

    const html = [];

    const todayPct = ((TODAY_MS - state.viewStartMs) / state.viewSpanMs) * 100;
    if (todayPct < 100) {
      const futureLeft = clamp(todayPct, 0, 100);
      html.push(`<div class="ruler-future-shade" style="left:${futureLeft.toFixed(2)}%;right:0;"></div>`);
    }

    for (const m of ticks.minor) {
      const pct = ((m - state.viewStartMs) / state.viewSpanMs) * 100;
      if (pct >= 0 && pct <= 100) {
        html.push(`<div class="tick-minor" style="left:${pct.toFixed(2)}%"></div>`);
      }
    }
    for (const maj of ticks.major) {
      const pct = ((maj.t - state.viewStartMs) / state.viewSpanMs) * 100;
      const maxPct = widthPx < 360 ? 82 : 92;
      if (pct >= 0 && pct <= maxPct) {
        html.push(`<div class="tick-major" style="left:${pct.toFixed(2)}%">${maj.label}</div>`);
      }
    }

    const birthPct = ((Engine.birthMs - state.viewStartMs) / state.viewSpanMs) * 100;
    if (birthPct >= 0 && birthPct <= 100) {
      html.push(`<div class="special-pin pin-birth" style="left:${clamp(birthPct, 3, 97).toFixed(2)}%">★ Birth</div>`);
    }

    if (todayPct >= 0 && todayPct <= 100) {
      html.push(`<div class="special-pin pin-today" style="left:${clamp(todayPct, 6, 94).toFixed(2)}%">📍 YOU ARE HERE · FUTURE ▶</div>`);
    }

    rulerEl.innerHTML = html.join('');
  }

  function computeOrGetMemoisedLanes() {
    const viewEndMs = Math.min(MAX_MS, state.viewStartMs + state.viewSpanMs);
    const actualSpan = Math.max(Engine.MS.minute * 10, viewEndMs - state.viewStartMs);
    const msPerSample = actualSpan / LANE_SAMPLES;

    const quantStep = Math.max(1000, Math.floor(actualSpan / 200));
    const quantStart = Math.round(state.viewStartMs / quantStep);
    const cacheKey = `${state.zodiac}:${quantStart}:${Math.round(actualSpan)}:${LANE_SAMPLES}`;

    if (lanesCache.key === cacheKey) {
      return lanesCache;
    }

    const rows = [];
    const hiddenBodies = [];

    for (const bodyId of BODY_ORDER) {
      if (!Engine.laneResolvable(bodyId, msPerSample)) {
        hiddenBodies.push(bodyId);
        continue;
      }
      const segments = Engine.lanes(
        bodyId,
        state.viewStartMs,
        state.viewStartMs + actualSpan,
        LANE_SAMPLES,
        state.zodiac
      );
      rows.push({ bodyId, segments });
    }

    lanesCache.key = cacheKey;
    lanesCache.rows = rows;
    lanesCache.hiddenBodies = hiddenBodies;
    return lanesCache;
  }

  function renderPlanetLanes(frame) {
    const { rows, hiddenBodies } = computeOrGetMemoisedLanes();
    const stackEl = document.getElementById('lanes-stack');
    const widthPx = getTimelineTrackWidth();

    stackEl.innerHTML = rows
      .map(row => {
        const meta = BODY_META[row.bodyId];
        const bodyFrame = frame.bodies.find(b => b.id === row.bodyId);
        const currSignMeta = bodyFrame ? SIGN_MAP[bodyFrame.sign] : null;
        const isSel = state.selectedObjectId === row.bodyId ? ' is-selected' : '';
        const currInFocus = bodyFrame && bodyFrame.sign === state.focusedSign;

        const segsHtml = row.segments
          .map(seg => {
            const leftPct = clamp(((seg.startMs - state.viewStartMs) / state.viewSpanMs) * 100, 0, 100);
            const rightPct = clamp(((seg.endMs - state.viewStartMs) / state.viewSpanMs) * 100, 0, 100);
            const widthPct = Math.max(0, rightPct - leftPct);
            if (widthPct <= 0.05) return '';

            const sMeta = SIGN_MAP[seg.sign] || ZODIAC_SIGNS[seg.signIndex];
            const isFocusSeg = seg.sign === state.focusedSign;
            const pxWidth = (widthPct / 100) * widthPx;

            // Never rely on color alone: prefix focused sign segments with ★ and use hatched CSS pattern + border
            const prefix = isFocusSeg ? '★ ' : '';
            const segLabel = pxWidth >= 52
              ? `${prefix}${sMeta.glyph} ${sMeta.short}`
              : pxWidth >= 18
              ? `${isFocusSeg ? '★' : ''}${sMeta.glyph}`
              : isFocusSeg && pxWidth >= 8
              ? '★'
              : '';

            return `<div class="lane-segment elem-${sMeta.element}${isFocusSeg ? ' is-focused-sign-seg' : ''}"
                         style="left:${leftPct.toFixed(2)}%;width:${widthPct.toFixed(2)}%;"
                         title="${row.bodyId} in ${seg.sign}${isFocusSeg ? ' (FOCUSED SIGN)' : ''}">${segLabel}</div>`;
          })
          .join('');

        return `
          <div class="planet-lane-row${isSel}" data-body-id="${row.bodyId}">
            <div class="lane-label-gutter" role="button" tabindex="0" data-object-id="${row.bodyId}"
                 title="Tap to inspect ${meta.title}">
              <span class="lane-body-id"><span style="color:${meta.color}">${meta.glyph}</span> ${meta.short}</span>
              <span class="lane-current-sign">${currInFocus ? '★' : ''}${currSignMeta ? currSignMeta.glyph : ''}</span>
            </div>
            <div class="lane-segments-track" data-body-id="${row.bodyId}">
              ${segsHtml}
            </div>
          </div>
        `;
      })
      .join('');

    const noticeEl = document.getElementById('hidden-lanes-notice');
    if (hiddenBodies.length === 0) {
      noticeEl.innerHTML = `<span>✦ All 12 planetary &amp; nodal sign lanes resolved at <strong>${state.activeZoomId}</strong> zoom.</span>`;
    } else {
      const targetZoomId = hiddenBodies.length === 1 && hiddenBodies[0] === 'Moon' ? '1mo' : '1y';
      noticeEl.innerHTML = `
        <span><strong>${rows.length} of 12</strong> lanes shown at ${state.activeZoomId} zoom (faster cycles hidden: ${hiddenBodies.join(', ')}).</span>
        <button type="button" class="resolve-zoom-btn" id="btn-resolve-lanes" data-target-zoom="${targetZoomId}">
          Zoom to ${targetZoomId} to reveal
        </button>
      `;
      const resBtn = document.getElementById('btn-resolve-lanes');
      if (resBtn) {
        resBtn.addEventListener('click', () => {
          setZoomLevelById(resBtn.dataset.targetZoom, state.currentMs);
        });
      }
    }
  }

  /* ------------------------------------------------------------------------
     9. MASTER RENDER CYCLE (Single SkyEngine.frame() call per update)
     ------------------------------------------------------------------------ */
  function updateAll(options = { recomputeTicksAndLanes: true }) {
    state.currentMs = clamp(state.currentMs, MIN_MS, MAX_MS);
    state.viewSpanMs = clamp(state.viewSpanMs, Engine.MS.hour, MAX_MS - MIN_MS);
    state.viewStartMs = clamp(state.viewStartMs, MIN_MS, MAX_MS - state.viewSpanMs);

    const frame = Engine.frame(state.currentMs, {
      zodiac: state.zodiac,
      eclipticStepDeg: 5
    });
    state.currentFrame = frame;

    const influenceData = computeSignInfluences(frame, state.focusedSign, state.zodiac);
    state.currentInfluences = influenceData;

    updateSignFocusUI(influenceData);
    renderCompassStage(frame, influenceData);
    updateDetailCard(frame);
    updateChronometerAndAria();

    if (options.recomputeTicksAndLanes) {
      renderCalendarTicks();
      renderPlanetLanes(frame);
    } else {
      for (const bodyId of BODY_ORDER) {
        const rowEl = document.querySelector(`.planet-lane-row[data-body-id="${bodyId}"] .lane-current-sign`);
        if (rowEl) {
          const bf = frame.bodies.find(b => b.id === bodyId);
          const sm = bf ? SIGN_MAP[bf.sign] : null;
          const inF = bf && bf.sign === state.focusedSign ? '★' : '';
          rowEl.textContent = sm ? `${inF}${sm.glyph}` : '';
        }
      }
    }
  }

  /* ------------------------------------------------------------------------
     10. TIMELINE ZOOM, PAN, MOMENTUM INERTIA, DAY-SNAP & PLAYBACK
     ------------------------------------------------------------------------ */
  function stopInertia() {
    if (state.inertiaRafId !== null) {
      cancelAnimationFrame(state.inertiaRafId);
      state.inertiaRafId = null;
    }
    state.inertiaVelocityMsPerSec = 0;
  }

  function startInertiaAndSnap(initialVelocityMsPerSec) {
    stopInertia();
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const maxVel = state.viewSpanMs * 1.2;
    const clampedVel = clamp(initialVelocityMsPerSec, -maxVel, maxVel);
    if (reducedMotion || Math.abs(clampedVel) < state.viewSpanMs * 0.1) {
      state.currentMs = snapToDayOrHour(state.currentMs);
      updateAll({ recomputeTicksAndLanes: false });
      return;
    }

    state.inertiaVelocityMsPerSec = clampedVel;
    let lastTs = performance.now();

    function inertiaStep(now) {
      const dt = Math.min(0.06, (now - lastTs) / 1000);
      lastTs = now;

      const deltaMs = state.inertiaVelocityMsPerSec * dt;
      state.viewStartMs = clamp(state.viewStartMs + deltaMs, MIN_MS, MAX_MS - state.viewSpanMs);
      state.currentMs = clamp(state.currentMs + deltaMs, MIN_MS, MAX_MS);
      state.inertiaVelocityMsPerSec *= Math.pow(0.002, dt);

      if (
        Math.abs(state.inertiaVelocityMsPerSec) < state.viewSpanMs * 0.08 ||
        state.currentMs <= MIN_MS ||
        state.currentMs >= MAX_MS
      ) {
        state.inertiaRafId = null;
        state.currentMs = snapToDayOrHour(state.currentMs);
        updateAll({ recomputeTicksAndLanes: true });
        return;
      }

      updateAll({ recomputeTicksAndLanes: true });
      state.inertiaRafId = requestAnimationFrame(inertiaStep);
    }

    state.inertiaRafId = requestAnimationFrame(inertiaStep);
  }

  function syncActiveZoomButtons() {
    let closest = Engine.zoomLevels[0];
    let bestRatio = Infinity;
    for (const zl of Engine.zoomLevels) {
      const ratio = Math.abs(Math.log(state.viewSpanMs / zl.spanMs));
      if (ratio < bestRatio) {
        bestRatio = ratio;
        closest = zl;
      }
    }
    state.activeZoomId = closest.id;

    document.querySelectorAll('#zoom-level-buttons .zoom-btn').forEach(btn => {
      const isAct = btn.dataset.zoomId === state.activeZoomId && bestRatio < 0.25;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
    });
  }

  function setZoomLevelById(zoomId, anchorMs = state.currentMs) {
    stopInertia();
    const zl = Engine.zoomLevels.find(z => z.id === zoomId);
    if (!zl) return;

    const maxSpan = MAX_MS - MIN_MS;
    const newSpan = clamp(zl.spanMs, Engine.MS.hour, maxSpan);

    let frac = (anchorMs - state.viewStartMs) / state.viewSpanMs;
    if (frac < 0.05 || frac > 0.95) frac = 0.5;

    state.viewSpanMs = newSpan;
    state.viewStartMs = clamp(anchorMs - frac * newSpan, MIN_MS, MAX_MS - newSpan);
    state.activeZoomId = zl.id;
    syncActiveZoomButtons();
    updateAll({ recomputeTicksAndLanes: true });
  }

  function zoomByFactorAround(factor, anchorMs, anchorFraction) {
    stopInertia();
    const maxSpan = MAX_MS - MIN_MS;
    const newSpan = clamp(state.viewSpanMs * factor, Engine.MS.hour, maxSpan);
    state.viewSpanMs = newSpan;
    state.viewStartMs = clamp(anchorMs - anchorFraction * newSpan, MIN_MS, MAX_MS - newSpan);
    syncActiveZoomButtons();
    updateAll({ recomputeTicksAndLanes: true });
  }

  function jumpToMoment(targetMs, ensureVisible = true) {
    stopInertia();
    state.currentMs = clamp(targetMs, MIN_MS, MAX_MS);
    let windowMoved = false;
    if (ensureVisible) {
      if (state.currentMs < state.viewStartMs || state.currentMs > state.viewStartMs + state.viewSpanMs) {
        state.viewStartMs = clamp(
          state.currentMs - state.viewSpanMs * 0.35,
          MIN_MS,
          MAX_MS - state.viewSpanMs
        );
        windowMoved = true;
      }
    }
    updateAll({ recomputeTicksAndLanes: windowMoved });
  }

  function stepTimeBy(deltaMs) {
    jumpToMoment(state.currentMs + deltaMs, true);
  }

  function playbackTick(ts) {
    if (!state.isPlaying) return;

    if (state.lastRafTs !== null) {
      const dtSec = Math.min(0.1, (ts - state.lastRafTs) / 1000);
      const speedMsPerSec = Engine.MS[state.playSpeedKey] || Engine.MS.day;
      const nextMs = state.currentMs + dtSec * speedMsPerSec * state.playDirection;

      if (state.sensorActive && state.sensorAutoDrift) {
        state.manualHeadingDeg = norm360(state.sensorBaseHeading + Math.sin(ts / 1400) * 12);
      }

      if (nextMs >= MAX_MS || nextMs <= MIN_MS) {
        state.currentMs = clamp(nextMs, MIN_MS, MAX_MS);
        togglePlayback(false);
        updateAll({ recomputeTicksAndLanes: true });
        return;
      }

      state.currentMs = nextMs;

      let windowShifted = false;
      const rel = (state.currentMs - state.viewStartMs) / state.viewSpanMs;
      if (state.playDirection > 0 && rel > 0.95) {
        state.viewStartMs = clamp(state.currentMs - state.viewSpanMs * 0.15, MIN_MS, MAX_MS - state.viewSpanMs);
        windowShifted = true;
      } else if (state.playDirection < 0 && rel < 0.05) {
        state.viewStartMs = clamp(state.currentMs - state.viewSpanMs * 0.85, MIN_MS, MAX_MS - state.viewSpanMs);
        windowShifted = true;
      }

      updateAll({ recomputeTicksAndLanes: windowShifted });
    }

    state.lastRafTs = ts;
    requestAnimationFrame(playbackTick);
  }

  function togglePlayback(forceState) {
    stopInertia();
    const next = typeof forceState === 'boolean' ? forceState : !state.isPlaying;
    state.isPlaying = next;
    state.lastRafTs = null;

    const btn = document.getElementById('btn-play-toggle');
    const icon = document.getElementById('play-icon');
    const label = document.getElementById('play-label');
    btn.classList.toggle('is-playing', next);
    btn.setAttribute('aria-pressed', next ? 'true' : 'false');
    icon.textContent = next ? '⏸' : '▶';
    label.textContent = next ? 'Pause Sky' : 'Play Future Sky';

    if (next) {
      if (state.playDirection > 0 && state.currentMs >= MAX_MS - 1000) {
        state.currentMs = MIN_MS;
      }
      requestAnimationFrame(playbackTick);
    }
  }

  /* ------------------------------------------------------------------------
     11. EVENT LISTENERS & INTERACTION BINDINGS
     ------------------------------------------------------------------------ */
  function bindEvents() {
    const pitchPanel = document.getElementById('pitch-panel');
    const pitchText = document.getElementById('pitch-toggle-text');
    pitchPanel.addEventListener('toggle', () => {
      pitchText.textContent = pitchPanel.open
        ? '▾ Hackathon Pitch & Judging Rubric (Click to collapse)'
        : '▸ Hackathon Pitch & Judging Rubric (Click to expand)';
    });

    // Zodiac System Toggle (Sidereal -> Pisces default focus; Tropical -> Libra default focus)
    const btnSid = document.getElementById('btn-zodiac-sidereal');
    const btnTrop = document.getElementById('btn-zodiac-tropical');
    function setZodiac(sys) {
      state.zodiac = sys;
      state.focusedSign = getDefaultFocusedSign(sys);
      btnSid.setAttribute('aria-pressed', sys === 'sidereal' ? 'true' : 'false');
      btnTrop.setAttribute('aria-pressed', sys === 'tropical' ? 'true' : 'false');
      document.getElementById('tradition-box-vedic').classList.toggle('is-highlighted', sys === 'sidereal');
      document.getElementById('tradition-box-western').classList.toggle('is-highlighted', sys === 'tropical');
      updateAll({ recomputeTicksAndLanes: true });
    }
    btnSid.addEventListener('click', () => setZodiac('sidereal'));
    btnTrop.addEventListener('click', () => setZodiac('tropical'));
    document.getElementById('tradition-box-vedic').classList.add('is-highlighted');

    // Reset Focused Sign to Natal Default
    document.getElementById('btn-reset-focused-sign').addEventListener('click', () => {
      state.focusedSign = getDefaultFocusedSign(state.zodiac);
      updateAll({ recomputeTicksAndLanes: true });
    });

    // Theme Switcher
    const themeBtns = {
      auto: document.getElementById('btn-theme-auto'),
      dark: document.getElementById('btn-theme-dark'),
      light: document.getElementById('btn-theme-light')
    };
    function setTheme(mode) {
      state.themeMode = mode;
      if (mode === 'auto') {
        document.documentElement.removeAttribute('data-theme');
      } else {
        document.documentElement.setAttribute('data-theme', mode);
      }
      Object.entries(themeBtns).forEach(([k, b]) => {
        b.setAttribute('aria-pressed', k === mode ? 'true' : 'false');
      });
      if (state.currentFrame) updateAtmosphereGradients(state.currentFrame);
    }
    themeBtns.auto.addEventListener('click', () => setTheme('auto'));
    themeBtns.dark.addEventListener('click', () => setTheme('dark'));
    themeBtns.light.addEventListener('click', () => setTheme('light'));

    // Natal Person Pillar Cards (select object & focus sign)
    document.querySelectorAll('.pillar-card').forEach(card => {
      card.addEventListener('click', () => {
        state.selectedObjectId = card.dataset.selectObject || 'Sun';
        if (card.dataset.focusSign) {
          state.focusedSign = card.dataset.focusSign;
        }
        updateAll({ recomputeTicksAndLanes: true });
      });
    });

    // Compass View Switcher
    const btnViewCompass = document.getElementById('btn-view-compass');
    const btnViewAstro = document.getElementById('btn-view-astrolabe');
    function setCompassView(view) {
      state.compassView = view;
      btnViewCompass.setAttribute('aria-pressed', view === 'compass' ? 'true' : 'false');
      btnViewAstro.setAttribute('aria-pressed', view === 'astrolabe' ? 'true' : 'false');
      updateAll({ recomputeTicksAndLanes: false });
    }
    btnViewCompass.addEventListener('click', () => setCompassView('compass'));
    btnViewAstro.addEventListener('click', () => setCompassView('astrolabe'));

    // Layer Toggles
    function bindLayerToggle(btnId, stateKey) {
      const btn = document.getElementById(btnId);
      btn.addEventListener('click', () => {
        state[stateKey] = !state[stateKey];
        btn.setAttribute('aria-pressed', state[stateKey] ? 'true' : 'false');
        updateAll({ recomputeTicksAndLanes: false });
      });
    }
    bindLayerToggle('btn-toggle-below', 'showBelowHorizon');
    bindLayerToggle('btn-toggle-yogataras', 'showYogataras');
    bindLayerToggle('btn-toggle-stars', 'showBrightStars');

    // Reset Rotation
    document.getElementById('btn-reset-rotation').addEventListener('click', () => {
      state.manualHeadingDeg = 0;
      state.sensorActive = false;
      const phoneBtn = document.getElementById('btn-phone-compass');
      phoneBtn.classList.remove('sensor-active');
      phoneBtn.setAttribute('aria-pressed', 'false');
      updateAll({ recomputeTicksAndLanes: false });
    });

    // Interactive SVG Click/Keyboard Selection & Drag-to-Rotate
    const svgEl = document.getElementById('celestial-svg');
    let dragRotState = null;

    function getAngleFromCenter(clientX, clientY) {
      const rect = svgEl.getBoundingClientRect();
      const cxScreen = rect.left + rect.width / 2;
      const cyScreen = rect.top + rect.height / 2;
      return (Math.atan2(clientY - cyScreen, clientX - cxScreen) * 180) / Math.PI;
    }

    svgEl.addEventListener('pointerdown', e => {
      const node = e.target.closest('[data-object-id]');
      dragRotState = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        startMouseAngle: getAngleFromCenter(e.clientX, e.clientY),
        startHeading: state.manualHeadingDeg,
        moved: false,
        clickedObjectId: node ? node.dataset.objectId : null
      };
      svgEl.classList.add('is-dragging');
    });

    window.addEventListener('pointermove', e => {
      if (!dragRotState || e.pointerId !== dragRotState.pointerId) return;
      const dist = Math.hypot(e.clientX - dragRotState.startX, e.clientY - dragRotState.startY);
      if (dist > 4) {
        dragRotState.moved = true;
      }
      if (!dragRotState.moved) return;

      const currAngle = getAngleFromCenter(e.clientX, e.clientY);
      const delta = currAngle - dragRotState.startMouseAngle;
      const sign = state.compassView === 'compass' ? 1 : -1;
      state.manualHeadingDeg = norm360(dragRotState.startHeading + sign * delta);
      if (state.currentFrame && state.currentInfluences) {
        renderCompassStage(state.currentFrame, state.currentInfluences);
      }
    });

    function endSvgDrag(e) {
      if (!dragRotState || (e && e.pointerId !== undefined && e.pointerId !== dragRotState.pointerId)) return;
      if (!dragRotState.moved && dragRotState.clickedObjectId) {
        state.selectedObjectId = dragRotState.clickedObjectId;
        updateAll({ recomputeTicksAndLanes: false });
      }
      dragRotState = null;
      svgEl.classList.remove('is-dragging');
    }
    window.addEventListener('pointerup', endSvgDrag);
    window.addEventListener('pointercancel', endSvgDrag);

    svgEl.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        const node = e.target.closest('[data-object-id]');
        if (node) {
          e.preventDefault();
          state.selectedObjectId = node.dataset.objectId;
          updateAll({ recomputeTicksAndLanes: false });
        }
      }
    });

    // Quick Roster, Influence Items & Transit Mini-Table Click Delegation
    document.getElementById('quick-roster-pills').addEventListener('click', e => {
      const btn = e.target.closest('[data-object-id]');
      if (btn) {
        state.selectedObjectId = btn.dataset.objectId;
        updateAll({ recomputeTicksAndLanes: false });
      }
    });

    document.getElementById('influence-items-grid').addEventListener('click', e => {
      const card = e.target.closest('[data-object-id]');
      if (card) {
        state.selectedObjectId = card.dataset.objectId;
        updateAll({ recomputeTicksAndLanes: false });
      }
    });

    document.getElementById('transit-mini-table').addEventListener('click', e => {
      const btn = e.target.closest('[data-object-id]');
      if (btn) {
        state.selectedObjectId = btn.dataset.objectId;
        updateAll({ recomputeTicksAndLanes: false });
      }
    });

    // Phone Compass Permission Modal UX
    const modal = document.getElementById('compass-modal');
    const btnPhoneCompass = document.getElementById('btn-phone-compass');
    const simSlider = document.getElementById('sim-heading-slider');
    const simVal = document.getElementById('sim-heading-val');
    const simDrift = document.getElementById('sim-auto-drift');
    const btnDisableSensor = document.getElementById('btn-compass-disable');

    btnPhoneCompass.addEventListener('click', () => {
      btnDisableSensor.hidden = !state.sensorActive;
      modal.hidden = false;
      document.getElementById('btn-compass-allow').focus();
    });

    simSlider.addEventListener('input', () => {
      const v = Number(simSlider.value);
      state.sensorBaseHeading = v;
      simVal.textContent = `${v}° ${compassDirection16(v)}`;
      if (state.sensorActive) {
        state.manualHeadingDeg = v;
        if (state.currentFrame && state.currentInfluences) {
          renderCompassStage(state.currentFrame, state.currentInfluences);
        }
      }
    });

    document.getElementById('btn-compass-cancel').addEventListener('click', () => {
      modal.hidden = true;
    });

    btnDisableSensor.addEventListener('click', () => {
      state.sensorActive = false;
      state.manualHeadingDeg = 0;
      btnPhoneCompass.classList.remove('sensor-active');
      btnPhoneCompass.setAttribute('aria-pressed', 'false');
      modal.hidden = true;
      updateAll({ recomputeTicksAndLanes: false });
    });

    document.getElementById('btn-compass-allow').addEventListener('click', () => {
      if (typeof window.DeviceOrientationEvent !== 'undefined' &&
          typeof window.DeviceOrientationEvent.requestPermission === 'function') {
        try {
          window.DeviceOrientationEvent.requestPermission().catch(() => {});
        } catch (_) {}
      }

      state.sensorActive = true;
      state.sensorBaseHeading = Number(simSlider.value);
      state.sensorAutoDrift = simDrift.checked;
      state.manualHeadingDeg = state.sensorBaseHeading;
      btnPhoneCompass.classList.add('sensor-active');
      btnPhoneCompass.setAttribute('aria-pressed', 'true');
      modal.hidden = true;
      updateAll({ recomputeTicksAndLanes: false });
    });

    window.addEventListener('deviceorientation', e => {
      if (!state.sensorActive) return;
      const heading = typeof e.webkitCompassHeading === 'number'
        ? e.webkitCompassHeading
        : typeof e.alpha === 'number' && e.alpha !== 0
        ? norm360(360 - e.alpha)
        : null;
      if (heading !== null) {
        state.manualHeadingDeg = heading;
        if (state.currentFrame && state.currentInfluences) {
          renderCompassStage(state.currentFrame, state.currentInfluences);
        }
      }
    });

    // Transport Controls
    document.getElementById('btn-play-toggle').addEventListener('click', () => togglePlayback());

    const dirBtn = document.getElementById('btn-play-dir');
    dirBtn.addEventListener('click', () => {
      state.playDirection = state.playDirection === 1 ? -1 : 1;
      const isRev = state.playDirection === -1;
      dirBtn.classList.toggle('is-reverse', isRev);
      dirBtn.setAttribute('aria-pressed', isRev ? 'true' : 'false');
      dirBtn.textContent = isRev ? '◀ Rev' : 'Fwd ▶';
    });

    document.querySelectorAll('.speed-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.playSpeedKey = btn.dataset.speed;
        document.querySelectorAll('.speed-btn').forEach(b => {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
      });
    });

    document.getElementById('btn-step-prev-day').addEventListener('click', () => stepTimeBy(-Engine.MS.day));
    document.getElementById('btn-step-next-day').addEventListener('click', () => stepTimeBy(Engine.MS.day));
    document.getElementById('btn-step-prev-hour').addEventListener('click', () => stepTimeBy(-Engine.MS.hour));
    document.getElementById('btn-step-next-hour').addEventListener('click', () => stepTimeBy(Engine.MS.hour));

    // Zoom In / Out Buttons
    document.getElementById('btn-zoom-in').addEventListener('click', () => {
      const idx = Engine.zoomLevels.findIndex(z => z.id === state.activeZoomId);
      if (idx < Engine.zoomLevels.length - 1) {
        setZoomLevelById(Engine.zoomLevels[idx + 1].id, state.currentMs);
      } else {
        zoomByFactorAround(0.5, state.currentMs, 0.5);
      }
    });

    document.getElementById('btn-zoom-out').addEventListener('click', () => {
      const idx = Engine.zoomLevels.findIndex(z => z.id === state.activeZoomId);
      if (idx > 0) {
        setZoomLevelById(Engine.zoomLevels[idx - 1].id, state.currentMs);
      } else {
        zoomByFactorAround(2, state.currentMs, 0.5);
      }
    });

    // Meaningful Future Moments & "Next time Jupiter/Venus/Mars enters my sign" Jumps
    document.getElementById('btn-jump-birth').addEventListener('click', () => jumpToMoment(Engine.birthMs, true));
    document.getElementById('btn-jump-today').addEventListener('click', () => jumpToMoment(TODAY_MS, true));
    document.getElementById('btn-jump-next-bday').addEventListener('click', () => {
      jumpToMoment(getNextBirthdayInfo().ms, true);
    });
    document.getElementById('btn-jump-next-year').addEventListener('click', () => {
      jumpToMoment(TODAY_MS + 365 * Engine.MS.day, true);
    });
    document.getElementById('btn-jump-30y').addEventListener('click', () => {
      jumpToMoment(getExactBirthdayMs(30), true);
    });
    document.getElementById('btn-jump-40y').addEventListener('click', () => {
      jumpToMoment(getExactBirthdayMs(40), true);
    });
    document.getElementById('btn-jump-50y').addEventListener('click', () => {
      jumpToMoment(getExactBirthdayMs(50), true);
    });
    document.getElementById('btn-jump-100y').addEventListener('click', () => {
      jumpToMoment(MAX_MS, true);
    });

    document.getElementById('btn-jump-jupiter-sign').addEventListener('click', () => {
      const nextMs = findNextSignIngressMs('Jupiter', state.focusedSign, state.currentMs);
      state.selectedObjectId = 'Jupiter';
      jumpToMoment(nextMs, true);
    });

    document.getElementById('btn-jump-venus-sign').addEventListener('click', () => {
      const nextMs = findNextSignIngressMs('Venus', state.focusedSign, state.currentMs);
      state.selectedObjectId = 'Venus';
      jumpToMoment(nextMs, true);
    });

    document.getElementById('btn-jump-mars-sign').addEventListener('click', () => {
      const nextMs = findNextSignIngressMs('Mars', state.focusedSign, state.currentMs);
      state.selectedObjectId = 'Mars';
      jumpToMoment(nextMs, true);
    });

    document.getElementById('exact-date-input').addEventListener('change', e => {
      const ms = parseKarachiDatetimeLocalValue(e.target.value);
      if (ms !== null) {
        jumpToMoment(ms, true);
      }
    });

    // 100-Year Macro Life Scrubber Bar
    const minimapEl = document.getElementById('century-minimap');
    let minimapDragging = false;
    function scrubMinimap(clientX, shouldSnap = false) {
      stopInertia();
      const rect = minimapEl.getBoundingClientRect();
      const frac = clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1);
      let targetMs = MIN_MS + frac * (MAX_MS - MIN_MS);
      if (shouldSnap) targetMs = snapToDayOrHour(targetMs);
      state.currentMs = clamp(targetMs, MIN_MS, MAX_MS);
      state.viewStartMs = clamp(targetMs - state.viewSpanMs * 0.5, MIN_MS, MAX_MS - state.viewSpanMs);
      updateAll({ recomputeTicksAndLanes: true });
    }
    minimapEl.addEventListener('pointerdown', e => {
      minimapDragging = true;
      if (minimapEl.setPointerCapture) {
        try { minimapEl.setPointerCapture(e.pointerId); } catch (_) {}
      }
      scrubMinimap(e.clientX, false);
    });
    minimapEl.addEventListener('pointermove', e => {
      if (minimapDragging) scrubMinimap(e.clientX, false);
    });
    minimapEl.addEventListener('pointerup', e => {
      if (minimapDragging) {
        minimapDragging = false;
        scrubMinimap(e.clientX, true);
      }
    });
    minimapEl.addEventListener('pointercancel', () => { minimapDragging = false; });

    // Main Timeline Slider Interaction
    const sliderEl = document.getElementById('timeline-slider');
    const rulerArea = document.getElementById('ruler-track-area');
    const playheadKnob = document.getElementById('playhead-knob');
    const lanesStack = document.getElementById('lanes-stack');

    sliderEl.addEventListener('keydown', e => {
      const step = getKeyboardStepMs();
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        e.preventDefault();
        stepTimeBy(e.shiftKey ? step * 7 : step);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        e.preventDefault();
        stepTimeBy(e.shiftKey ? -step * 7 : -step);
      } else if (e.key === 'Home') {
        e.preventDefault();
        jumpToMoment(MIN_MS, true);
      } else if (e.key === 'End') {
        e.preventDefault();
        jumpToMoment(MAX_MS, true);
      } else if (e.key === ' ') {
        e.preventDefault();
        togglePlayback();
      }
    });

    let rulerScrubbing = false;
    function scrubRulerAt(clientX, snap = false) {
      stopInertia();
      const rect = rulerArea.getBoundingClientRect();
      const frac = clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1);
      let nextMs = state.viewStartMs + frac * state.viewSpanMs;
      if (snap) nextMs = snapToDayOrHour(nextMs);
      state.currentMs = clamp(nextMs, MIN_MS, MAX_MS);
      updateAll({ recomputeTicksAndLanes: false });
    }

    function startKnobOrRulerScrub(e) {
      rulerScrubbing = true;
      sliderEl.focus();
      scrubRulerAt(e.clientX, false);
    }

    rulerArea.addEventListener('pointerdown', startKnobOrRulerScrub);
    if (playheadKnob) {
      playheadKnob.addEventListener('pointerdown', e => {
        e.stopPropagation();
        startKnobOrRulerScrub(e);
      });
    }

    window.addEventListener('pointermove', e => {
      if (rulerScrubbing) scrubRulerAt(e.clientX, false);
    });
    window.addEventListener('pointerup', e => {
      if (rulerScrubbing) {
        rulerScrubbing = false;
        scrubRulerAt(e.clientX, true);
      }
    });
    window.addEventListener('pointercancel', () => { rulerScrubbing = false; });

    // Lanes Drag-to-Pan with Momentum Inertia & Snapping to Days + Pinch-to-Zoom
    const activePointers = new Map();
    let panSession = null;
    let pinchSession = null;

    lanesStack.addEventListener('pointerdown', e => {
      const labelGutter = e.target.closest('.lane-label-gutter[data-object-id]');
      if (labelGutter) {
        state.selectedObjectId = labelGutter.dataset.objectId;
        updateAll({ recomputeTicksAndLanes: false });
        return;
      }

      stopInertia();
      sliderEl.focus();
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (lanesStack.setPointerCapture) {
        try { lanesStack.setPointerCapture(e.pointerId); } catch (_) {}
      }

      if (activePointers.size === 1) {
        const rowEl = e.target.closest('.planet-lane-row[data-body-id]');
        panSession = {
          pointerId: e.pointerId,
          startX: e.clientX,
          lastX: e.clientX,
          lastTs: performance.now(),
          velocityMsPerSec: 0,
          startViewMs: state.viewStartMs,
          startCurrentMs: state.currentMs,
          moved: false,
          clickedBodyId: rowEl ? rowEl.dataset.bodyId : null
        };
      } else if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        const dist = Math.max(20, Math.abs(pts[1].x - pts[0].x));
        const midX = (pts[0].x + pts[1].x) / 2;
        const rect = rulerArea.getBoundingClientRect();
        const anchorFrac = clamp((midX - rect.left) / Math.max(1, rect.width), 0, 1);
        pinchSession = {
          startDist: dist,
          startSpanMs: state.viewSpanMs,
          anchorMs: state.viewStartMs + anchorFrac * state.viewSpanMs,
          anchorFrac
        };
        panSession = null;
      }
    });

    lanesStack.addEventListener('pointermove', e => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size === 2 && pinchSession) {
        const pts = Array.from(activePointers.values());
        const dist = Math.max(20, Math.abs(pts[1].x - pts[0].x));
        const scale = pinchSession.startDist / dist;
        const newSpan = clamp(pinchSession.startSpanMs * scale, Engine.MS.hour, MAX_MS - MIN_MS);
        state.viewSpanMs = newSpan;
        state.viewStartMs = clamp(
          pinchSession.anchorMs - pinchSession.anchorFrac * newSpan,
          MIN_MS,
          MAX_MS - newSpan
        );
        syncActiveZoomButtons();
        updateAll({ recomputeTicksAndLanes: true });
        return;
      }

      if (panSession && e.pointerId === panSession.pointerId) {
        const now = performance.now();
        const dxTotal = e.clientX - panSession.startX;
        const dxStep = e.clientX - panSession.lastX;
        const dtSec = Math.max(0.004, (now - panSession.lastTs) / 1000);
        if (Math.abs(dxTotal) > 3) panSession.moved = true;

        const widthPx = getTimelineTrackWidth();
        const stepMs = -(dxStep / widthPx) * state.viewSpanMs;
        const instVel = stepMs / dtSec;
        panSession.velocityMsPerSec = panSession.velocityMsPerSec * 0.4 + instVel * 0.6;
        panSession.lastX = e.clientX;
        panSession.lastTs = now;

        const deltaMs = -(dxTotal / widthPx) * state.viewSpanMs;
        state.viewStartMs = clamp(panSession.startViewMs + deltaMs, MIN_MS, MAX_MS - state.viewSpanMs);
        state.currentMs = clamp(panSession.startCurrentMs + deltaMs, MIN_MS, MAX_MS);
        updateAll({ recomputeTicksAndLanes: true });
      }
    });

    function endLanePointer(e) {
      if (panSession && e.pointerId === panSession.pointerId) {
        if (!panSession.moved) {
          if (panSession.clickedBodyId) {
            state.selectedObjectId = panSession.clickedBodyId;
          }
          const rect = rulerArea.getBoundingClientRect();
          if (e.clientX >= rect.left && e.clientX <= rect.right) {
            const frac = clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
            state.currentMs = snapToDayOrHour(state.viewStartMs + frac * state.viewSpanMs);
          }
          updateAll({ recomputeTicksAndLanes: false });
        } else {
          startInertiaAndSnap(panSession.velocityMsPerSec);
        }
      }
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) pinchSession = null;
      if (activePointers.size === 0) panSession = null;
    }

    lanesStack.addEventListener('pointerup', endLanePointer);
    lanesStack.addEventListener('pointercancel', endLanePointer);

    // Wheel Pan & Ctrl/⌘+Wheel Zoom
    sliderEl.addEventListener(
      'wheel',
      e => {
        const rect = rulerArea.getBoundingClientRect();
        const anchorFrac = clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
        const anchorMs = state.viewStartMs + anchorFrac * state.viewSpanMs;

        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          const zoomFactor = Math.exp(e.deltaY * 0.0025);
          zoomByFactorAround(zoomFactor, anchorMs, anchorFrac);
        } else if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) {
          e.preventDefault();
          stopInertia();
          const deltaPx = Math.abs(e.deltaX) > 0 ? e.deltaX : e.deltaY;
          const deltaMs = (deltaPx / Math.max(200, rect.width)) * state.viewSpanMs;
          state.viewStartMs = clamp(state.viewStartMs + deltaMs, MIN_MS, MAX_MS - state.viewSpanMs);
          state.currentMs = clamp(state.currentMs + deltaMs, MIN_MS, MAX_MS);
          updateAll({ recomputeTicksAndLanes: true });
        }
      },
      { passive: false }
    );

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (state.currentFrame) {
          renderCalendarTicks();
          renderPlanetLanes(state.currentFrame);
        }
      }, 90);
    });
  }

  /* ------------------------------------------------------------------------
     12. BOOTSTRAP
     ------------------------------------------------------------------------ */
  function init() {
    initStaticPersonAndControls();
    bindEvents();
    updateAll({ recomputeTicksAndLanes: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
