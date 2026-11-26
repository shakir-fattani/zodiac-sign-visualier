/* ==========================================================================
   TEAM GEMINI — AETHER & ASTROLABE: 100-YEAR PERSONAL SKY OBSERVATORY
   Touch-first, future-focused astronomical & astrological application
   powered by window.SkyEngine (Fixture A: Born 1998-10-05 16:00 PKT, Karachi).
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

  const BODY_META = {
    Sun: {
      glyph: '☉',
      title: 'Sun (Sūrya)',
      short: 'Sun',
      category: 'Luminary · Day Star',
      color: '#f5b942',
      story: 'The anchor of our solar system. In Western astrology the Sun represents your conscious identity and vitality; in Vedic Jyotish (Sūrya) it signifies the soul (Ātman), authority, and life force. It travels ~1° per day (~30 days per zodiac sign).'
    },
    Moon: {
      glyph: '☽',
      title: 'Moon (Chandra)',
      short: 'Moon',
      category: 'Luminary · Night Queen',
      color: '#e2e8f0',
      story: 'Earth’s closest celestial companion, completing a full zodiac circuit every 27.3 days—spending roughly one day in each of the 27 Vedic Nakshatras (lunar mansions). It governs emotion, memory, instincts, and your Vedic Rashi.'
    },
    Mercury: {
      glyph: '☿',
      title: 'Mercury (Budha)',
      short: 'Mer',
      category: 'Inner Planet · Messenger',
      color: '#38bdf8',
      story: 'The swift innermost planet, never straying more than 28° from the Sun in our sky. Across both traditions it rules speech, intellect, curiosity, pattern recognition, and commerce.'
    },
    Venus: {
      glyph: '♀',
      title: 'Venus (Śukra)',
      short: 'Ven',
      category: 'Inner Planet · Morning & Evening Star',
      color: '#f472b6',
      story: 'The brightest planet in Earth’s sky. Named Śukra ("clear/radiant") in Sanskrit, Venus symbolizes harmony, art, affection, beauty, and what we value most deeply.'
    },
    Mars: {
      glyph: '♂',
      title: 'Mars (Maṅgala)',
      short: 'Mar',
      category: 'Terrestrial Planet · The Red Wanderer',
      color: '#fb7185',
      story: 'The rusty-red fourth planet, taking nearly two years to circle the ecliptic. It embodies courage, physical drive, discipline, initiative, and decisive action.'
    },
    Jupiter: {
      glyph: '♃',
      title: 'Jupiter (Guru / Bṛhaspati)',
      short: 'Jup',
      category: 'Gas Giant · Great Benefic',
      color: '#fbbf24',
      story: 'The largest planet in the solar system, spending almost exactly one year in each zodiac sign (a 12-year cycle). Known as Guru in Vedic tradition, it represents wisdom, expansion, teacher-mentors, and optimism.'
    },
    Saturn: {
      glyph: '♄',
      title: 'Saturn (Śani)',
      short: 'Sat',
      category: 'Ringed Giant · Timekeeper',
      color: '#94a3b8',
      story: 'The slowest planet visible to the naked eye, taking ~29.5 years to return to its birth degree (your famous "Saturn Return" around age 29–30 and 59). It governs time, mastery, patience, longevity, and earned structure.'
    },
    Uranus: {
      glyph: '♅',
      title: 'Uranus (Aruṇa)',
      short: 'Ura',
      category: 'Ice Giant · 84-Year Cycle',
      color: '#2dd4bf',
      story: 'Rotating on its side in an 84-year orbit (~7 years per sign), Uranus marks generational breakthroughs, sudden awakenings, originality, and scientific invention. A full Uranus cycle spans a human lifetime.'
    },
    Neptune: {
      glyph: '♆',
      title: 'Neptune (Varuṇa)',
      short: 'Nep',
      category: 'Ice Giant · 165-Year Cycle',
      color: '#818cf8',
      story: 'A deep-azure world taking 165 years to circle the Sun (~14 years per sign). It symbolizes imagination, dreams, spiritual longing, music, and the collective ocean of consciousness.'
    },
    Pluto: {
      glyph: '♇',
      title: 'Pluto (Yama)',
      short: 'Plu',
      category: 'Kuiper World · 248-Year Cycle',
      color: '#c084fc',
      story: 'Moving along an elliptical 248-year orbit, Pluto spends 12 to 31 years in a single sign, marking deep structural transformation, renewal, and generational turning points.'
    },
    Rahu: {
      glyph: '☊',
      title: 'Rahu (North Lunar Node)',
      short: 'Rahu',
      category: 'Lunar Node · Ascending Eclipse Point',
      color: '#60a5fa',
      story: 'Not a physical rock, but the mathematical intersection where the Moon’s orbit crosses northward above the Sun’s ecliptic path (causing solar and lunar eclipses). Moving backward through the zodiac in an 18.6-year cycle, Rahu points toward future growth and ambition.'
    },
    Ketu: {
      glyph: '☋',
      title: 'Ketu (South Lunar Node)',
      short: 'Ketu',
      category: 'Lunar Node · Descending Eclipse Point',
      color: '#f97316',
      story: 'Exactly 180° opposite Rahu, Ketu is the Moon’s descending node. In Vedic Jyotish it represents innate spiritual insight, detachment, past mastery, and liberation.'
    },
    ASC: {
      glyph: '↑',
      title: 'Ascendant / Lagna (Rising Degree)',
      short: 'ASC',
      category: 'Horizon Axis · Eastern Doorway',
      color: '#eab965',
      story: 'The exact degree of the ecliptic rising over the eastern horizon in Karachi at the selected moment. Because Earth rotates 360° every 24 hours, the Ascendant moves through a new zodiac sign roughly every two hours—anchoring the 1st House of your chart.'
    },
    MC: {
      glyph: 'MC',
      title: 'Midheaven / Medium Coeli (MC)',
      short: 'MC',
      category: 'Meridian Axis · Highest Culmination',
      color: '#56c7e6',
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
     2. APPLICATION STATE
     ------------------------------------------------------------------------ */
  const MIN_MS = Engine.bounds.minMs;
  const MAX_MS = Engine.bounds.maxMs;
  const TODAY_MS = Math.max(MIN_MS, Math.min(MAX_MS, Date.now()));

  // Precompute Natal Frame in both systems for instant birth comparison
  const natalFrameSidereal = Engine.frame(Engine.birthMs, { zodiac: 'sidereal', eclipticStepDeg: 5 });
  const natalFrameTropical = Engine.frame(Engine.birthMs, { zodiac: 'tropical', eclipticStepDeg: 5 });

  // Default initial zoom: 1y (so 11 of 12 planetary sign lanes are immediately visible & colorful)
  const initialZoomObj = Engine.zoomLevels.find(z => z.id === '1y') || Engine.zoomLevels[3];

  const state = {
    currentMs: TODAY_MS,
    zodiac: 'sidereal',       // 'sidereal' | 'tropical'
    compassView: 'compass',   // 'compass' | 'astrolabe'
    themeMode: 'auto',        // 'auto' | 'dark' | 'light'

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
    playDirection: 1,         // 1 = forward, -1 = reverse
    playSpeedKey: 'day',      // 'minute' | 'hour' | 'day' | 'month'
    lastRafTs: null,
    inertiaVelocityMsPerSec: 0,
    inertiaRafId: null,

    // Cached current frame
    currentFrame: null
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

  // Format timestamp in Asia/Karachi timezone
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

  /**
   * Computes exact Karachi birthday timestamp for a given age in years (0..100).
   * Born 1998-10-05 16:00 PKT (+05:00).
   */
  function getExactBirthdayMs(ageYears) {
    const yr = 1998 + ageYears;
    const ms = Date.parse(`${yr}-10-05T16:00:00+05:00`);
    return clamp(ms, MIN_MS, MAX_MS);
  }

  /**
   * Finds the user's next upcoming birthday after TODAY_MS.
   */
  function getNextBirthdayInfo() {
    const nowAge = Engine.age(TODAY_MS);
    const nextAge = clamp(nowAge.years + 1, 1, 100);
    return {
      age: nextAge,
      ms: getExactBirthdayMs(nextAge)
    };
  }

  /**
   * Snaps a timestamp to the nearest whole day boundary (anchored to birth time-of-day 16:00 PKT),
   * or to the nearest hour boundary when zoomed below 1 day.
   */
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
    if (altitude >= 68) {
      return `High overhead toward the ${dirWord}, ${altRound}° up`;
    }
    if (altitude >= 36) {
      return `Mid-sky in the ${dirWord}, ${altRound}° up`;
    }
    if (altitude >= 10) {
      return `Low in the ${dirWord}, ${altRound}° up`;
    }
    if (altitude >= 0) {
      return `Skimming the ${dirWord} horizon, ${altRound}° up`;
    }
    if (altitude >= -22) {
      return `Just below the ${dirWord} horizon, ${Math.abs(altRound)}° down`;
    }
    return `Below the ${dirWord} horizon, ${Math.abs(altRound)}° down (unseen underfoot)`;
  }

  function getHorizonStatus(azimuth, altitude) {
    const az = norm360(azimuth);
    if (altitude < 0) {
      return { label: 'Below the Horizon', cls: 'state-below' };
    }
    if (altitude >= 50) {
      return { label: 'High Overhead', cls: 'state-high' };
    }
    if (az >= 15 && az <= 165) {
      return { label: 'Rising in the East', cls: 'state-rising' };
    }
    if (az >= 195 && az <= 345) {
      return { label: 'Setting in the West', cls: 'state-setting' };
    }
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
     4. INITIALIZE PERSON & STATIC CONTROLS
     ------------------------------------------------------------------------ */
  function initStaticPersonAndControls() {
    // Populate SkyEngine.person
    const p = Engine.person;
    document.getElementById('person-vedic-lagna').textContent = p.vedic.lagna;
    document.getElementById('person-vedic-rashi').textContent = p.vedic.rashi;
    document.getElementById('person-vedic-nakshatra').textContent = p.vedic.nakshatra;

    document.getElementById('person-western-sun').textContent = p.western.sun;
    document.getElementById('person-western-moon').textContent = p.western.moon;
    document.getElementById('person-western-rising').textContent = p.western.rising;

    // Update Next Birthday button label dynamically
    const nextBday = getNextBirthdayInfo();
    const nextBdayBtn = document.getElementById('btn-jump-next-bday');
    if (nextBdayBtn) {
      nextBdayBtn.textContent = `🎂 My Next Birthday (Age ${nextBday.age})`;
    }

    // Position "YOU ARE HERE (TODAY)" split and Past vs Future zones on the 100-year minimap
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

    // Build Zoom Level Buttons from SkyEngine.zoomLevels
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

  /* ------------------------------------------------------------------------
     5. SKY COMPASS & ASTROLABE DIAL SVG RENDERER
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
      theta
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

  function renderSkyCompassSVG(frame) {
    const rot = state.manualHeadingDeg;
    const parts = [];

    // 1. Outer Compass Bezel & Nadir Ring (rich dark obsidian/sapphire so stars & glyphs always pop)
    parts.push(`
      <circle cx="${CX}" cy="${CY}" r="${R_BEZEL + 14}" fill="var(--dial-bezel)" stroke="var(--dial-bezel-stroke)" stroke-width="2" />
      <circle cx="${CX}" cy="${CY}" r="${R_NADIR}" fill="var(--dial-nadir-bg)" stroke="rgba(234, 185, 101, 0.28)" stroke-width="1" stroke-dasharray="4 4" />
    `);

    // 2. Azimuth degree ticks & 8 Cardinal/Intercardinal Directions on Outer Bezel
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

    // Directional solar horizon glow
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

    // 5. Ecliptic Path & Zodiac Sign Boundaries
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
              stroke="#f6c15c" stroke-width="${isAbove ? 2.2 : 1.3}"
              stroke-dasharray="${isAbove ? 'none' : '4 4'}"
              opacity="${isAbove ? 0.85 : 0.42}" />
      `);
    }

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
        if (midAbove || state.showBelowHorizon) {
          parts.push(`
            <g transform="translate(${mx.toFixed(1)}, ${my.toFixed(1)})" opacity="${midAbove ? 0.92 : 0.5}">
              <circle cx="0" cy="0" r="8.5" fill="#0b1326" stroke="#f6c15c" stroke-width="1" />
              <text x="0" y="0.5" text-anchor="middle" dominant-baseline="central" fill="#ffd584" font-size="10" font-weight="700">${signMeta ? signMeta.glyph : ''}</text>
            </g>
          `);
        }
      }
    }

    // 6. Pre-calculate Planet Badges first so Star Labels avoid colliding with Planets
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

    // 7. Render Bright Stars & 27 Nakshatra Yogataras (with Nakshatra numbers 1–27)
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

    // 10. Render Planet & Node Medallions (Sun to Pluto + Rahu/Ketu)
    for (const p of decollidedPlanets) {
      const b = p.body;
      const meta = BODY_META[p.id];
      const signMeta = SIGN_MAP[b.sign];
      const isSelected = state.selectedObjectId === p.id;
      const rBadge = p.id === 'Sun' || p.id === 'Moon' ? 15 : 13.5;

      parts.push(`
        <g class="svg-object-node" role="button" tabindex="0"
           data-object-id="${p.id}"
           aria-label="${meta.title} in ${b.sign} ${Math.floor(b.degreeInSign)} degrees, altitude ${Math.round(b.altitude)} degrees"
           transform="translate(${p.lx.toFixed(1)}, ${p.ly.toFixed(1)})"
           opacity="${p.above ? 1 : 0.8}">
          <circle class="focus-halo" cx="0" cy="0" r="${rBadge + 5}" fill="none" opacity="${isSelected ? 1 : 0}" stroke="#38bdf8" stroke-width="2.5" />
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
                style="paint-order:stroke;stroke:#060b16;stroke-width:2.8px;stroke-linejoin:round;">${meta.short} ${signMeta ? signMeta.glyph : ''}${Math.floor(b.degreeInSign)}°</text>
        </g>
      `);
    }

    return parts.join('');
  }

  function renderAstrolabeSVG(frame) {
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

    // 2. 12 Counter-Clockwise Zodiac Sign Sectors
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
        <path d="${sectorPath}" fill="${elemFills[sign.element]}" stroke="var(--dial-bezel-stroke)" stroke-width="1.2" />
      `);

      const pMidGlyph = projectAstrolabe(lonMid, ascLon, (R_SIGN_OUT + R_SIGN_IN) / 2 + 5, rot);
      const pMidName = projectAstrolabe(lonMid, ascLon, (R_SIGN_OUT + R_SIGN_IN) / 2 - 11, rot);
      parts.push(`
        <text x="${pMidGlyph.x.toFixed(1)}" y="${pMidGlyph.y.toFixed(1)}" text-anchor="middle" dominant-baseline="central"
              fill="var(--dial-text)" font-size="16" font-weight="800">${sign.glyph}</text>
        <text x="${pMidName.x.toFixed(1)}" y="${pMidName.y.toFixed(1)}" text-anchor="middle" dominant-baseline="central"
              fill="var(--dial-muted)" font-size="8" font-family="var(--font-mono)" font-weight="700">${sign.short.toUpperCase()}</text>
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
      <text x="${CX}" y="${CY + 1}" text-anchor="middle" fill="var(--dial-text)" font-family="var(--font-mono)" font-size="9.5" font-weight="700">${state.zodiac.toUpperCase()}</text>
      <text x="${CX}" y="${CY + 16}" text-anchor="middle" fill="var(--dial-muted)" font-family="var(--font-mono)" font-size="8">ASC ${ascInfo.signObj.short} ${Math.floor(ascInfo.degreeInSign)}°</text>
    `);

    // 4. Natal Reference Pips on R_NATAL_RING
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

    // 6. Planets Riding on the Ring (with angular & radial de-collision)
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
      const rBadge = p.id === 'Sun' || p.id === 'Moon' ? 15 : 13.5;

      parts.push(`
        <g class="svg-object-node" role="button" tabindex="0"
           data-object-id="${p.id}"
           aria-label="${meta.title} in ${b.sign} ${formatDegMin(b.degreeInSign)}"
           transform="translate(${p.lx.toFixed(1)}, ${p.ly.toFixed(1)})">
          <circle class="focus-halo" cx="0" cy="0" r="${rBadge + 5}" fill="none" opacity="${isSelected ? 1 : 0}" stroke="#38bdf8" stroke-width="2.5" />
          <circle cx="0" cy="0" r="${rBadge}" fill="${isSelected ? meta.color : '#0e172c'}"
                  stroke="${meta.color}" stroke-width="${isSelected ? 2.5 : 1.8}" />
          <text x="0" y="-1" text-anchor="middle" dominant-baseline="central"
                fill="${isSelected ? '#080c14' : meta.color}"
                font-size="${p.id === 'Sun' ? '13.5' : '12'}" font-weight="800">${meta.glyph}</text>
          <text x="0" y="${rBadge + 8}" text-anchor="middle" dominant-baseline="central"
                fill="var(--dial-text)" font-size="8.5" font-weight="700" font-family="var(--font-mono)"
                style="paint-order:stroke;stroke:var(--bg-card);stroke-width:2.5px;stroke-linejoin:round;">${signMeta ? signMeta.glyph : ''}${Math.floor(b.degreeInSign)}°</text>
        </g>
      `);
    }

    return parts.join('');
  }

  function renderCompassStage(frame) {
    updateAtmosphereGradients(frame);
    const rootLayer = document.getElementById('svg-root-layer');
    if (state.compassView === 'compass') {
      rootLayer.innerHTML = renderSkyCompassSVG(frame);
    } else {
      rootLayer.innerHTML = renderAstrolabeSVG(frame);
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
     6. QUICK ROSTER & OBJECT DETAIL INSPECTOR CARD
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
      return `
        <button type="button" class="transit-row-btn${isSel}" data-object-id="${id}">
          <span class="transit-body-name"><span style="color:${meta.color}">${meta.glyph}</span> ${meta.short}</span>
          <span class="transit-sign-house">${sMeta ? sMeta.glyph : ''} ${sMeta ? sMeta.short : b.sign} ${Math.floor(b.degreeInSign)}° · ${houseTag}</span>
        </button>
      `;
    }).join('');

    document.querySelectorAll('.pillar-card').forEach(btn => {
      btn.classList.toggle('is-selected', btn.dataset.selectObject === state.selectedObjectId);
    });
  }

  /* ------------------------------------------------------------------------
     7. LIFETIME TIMELINE & MEMOISED PLANET LANES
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

    // Update "YOU ARE HERE" vs "YOUR FUTURE" vs "PAST" Era Status Pill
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

    // Update 100-year macro minimap window & playhead knob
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

    // Update Playhead Line & Draggable Knob inside zoomed viewport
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

    // Future shading inside the calendar ruler after TODAY_MS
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

    // Special Birth & "YOU ARE HERE (TODAY)" Markers when inside visible window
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

        const segsHtml = row.segments
          .map(seg => {
            const leftPct = clamp(((seg.startMs - state.viewStartMs) / state.viewSpanMs) * 100, 0, 100);
            const rightPct = clamp(((seg.endMs - state.viewStartMs) / state.viewSpanMs) * 100, 0, 100);
            const widthPct = Math.max(0, rightPct - leftPct);
            if (widthPct <= 0.05) return '';

            const sMeta = SIGN_MAP[seg.sign] || ZODIAC_SIGNS[seg.signIndex];
            const pxWidth = (widthPct / 100) * widthPx;
            const segLabel = pxWidth >= 48
              ? `${sMeta.glyph} ${sMeta.short}`
              : pxWidth >= 18
              ? `${sMeta.glyph}`
              : '';

            return `<div class="lane-segment elem-${sMeta.element}"
                         style="left:${leftPct.toFixed(2)}%;width:${widthPct.toFixed(2)}%;"
                         title="${row.bodyId} in ${seg.sign}">${segLabel}</div>`;
          })
          .join('');

        return `
          <div class="planet-lane-row${isSel}" data-body-id="${row.bodyId}">
            <div class="lane-label-gutter" role="button" tabindex="0" data-object-id="${row.bodyId}"
                 title="Tap to inspect ${meta.title}">
              <span class="lane-body-id"><span style="color:${meta.color}">${meta.glyph}</span> ${meta.short}</span>
              <span class="lane-current-sign">${currSignMeta ? currSignMeta.glyph : ''}</span>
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
     8. MASTER RENDER CYCLE (Single SkyEngine.frame() call per update)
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

    renderCompassStage(frame);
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
          rowEl.textContent = sm ? sm.glyph : '';
        }
      }
    }
  }

  /* ------------------------------------------------------------------------
     9. TIMELINE ZOOM, PAN, MOMENTUM INERTIA, DAY-SNAP & PLAYBACK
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
      state.inertiaVelocityMsPerSec *= Math.pow(0.002, dt); // snappy ~350ms coast then day-snap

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
     10. EVENT LISTENERS & INTERACTION BINDINGS
     ------------------------------------------------------------------------ */
  function bindEvents() {
    const pitchPanel = document.getElementById('pitch-panel');
    const pitchText = document.getElementById('pitch-toggle-text');
    pitchPanel.addEventListener('toggle', () => {
      pitchText.textContent = pitchPanel.open
        ? '▾ Hackathon Pitch & Judging Rubric (Click to collapse)'
        : '▸ Hackathon Pitch & Judging Rubric (Click to expand)';
    });

    // Zodiac System Toggle
    const btnSid = document.getElementById('btn-zodiac-sidereal');
    const btnTrop = document.getElementById('btn-zodiac-tropical');
    function setZodiac(sys) {
      state.zodiac = sys;
      btnSid.setAttribute('aria-pressed', sys === 'sidereal' ? 'true' : 'false');
      btnTrop.setAttribute('aria-pressed', sys === 'tropical' ? 'true' : 'false');
      document.getElementById('tradition-box-vedic').classList.toggle('is-highlighted', sys === 'sidereal');
      document.getElementById('tradition-box-western').classList.toggle('is-highlighted', sys === 'tropical');
      updateAll({ recomputeTicksAndLanes: true });
    }
    btnSid.addEventListener('click', () => setZodiac('sidereal'));
    btnTrop.addEventListener('click', () => setZodiac('tropical'));
    document.getElementById('tradition-box-vedic').classList.add('is-highlighted');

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

    // Natal Person Pillar Cards
    document.querySelectorAll('.pillar-card').forEach(card => {
      card.addEventListener('click', () => {
        state.selectedObjectId = card.dataset.selectObject || 'Sun';
        updateAll({ recomputeTicksAndLanes: false });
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
      if (state.currentFrame) {
        renderCompassStage(state.currentFrame);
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

    // Quick Roster & Transit Mini-Table Click Delegation
    document.getElementById('quick-roster-pills').addEventListener('click', e => {
      const btn = e.target.closest('[data-object-id]');
      if (btn) {
        state.selectedObjectId = btn.dataset.objectId;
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
        if (state.currentFrame) renderCompassStage(state.currentFrame);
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
        if (state.currentFrame) renderCompassStage(state.currentFrame);
      }
    });

    // Transport Controls (Play / Pause / Reverse / Speed / Step)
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

    // Meaningful Future Moments One-Tap Jumps & Exact Datetime Picker (Judge's Note #2)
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

    document.getElementById('exact-date-input').addEventListener('change', e => {
      const ms = parseKarachiDatetimeLocalValue(e.target.value);
      if (ms !== null) {
        jumpToMoment(ms, true);
      }
    });

    // 100-Year Macro Life Scrubber Bar (Direct Manipulation into the Future)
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

    // Main Timeline Slider Interaction (Keyboard, Direct Playhead Knob, Ruler Scrub, Momentum Lane Drag, Wheel & Pinch Zoom)
    const sliderEl = document.getElementById('timeline-slider');
    const rulerArea = document.getElementById('ruler-track-area');
    const playheadKnob = document.getElementById('playhead-knob');
    const lanesStack = document.getElementById('lanes-stack');

    // Keyboard stepping on role="slider"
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

    // Direct-Manipulation Knob & Ruler Scrubbing (with day-snapping on release)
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
          // Launch momentum coasting & snap to nearest day on settle
          startInertiaAndSnap(panSession.velocityMsPerSec);
        }
      }
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) pinchSession = null;
      if (activePointers.size === 0) panSession = null;
    }

    lanesStack.addEventListener('pointerup', endLanePointer);
    lanesStack.addEventListener('pointercancel', endLanePointer);

    // Wheel Pan & Ctrl/⌘+Wheel Zoom around Pointer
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
     11. BOOTSTRAP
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
