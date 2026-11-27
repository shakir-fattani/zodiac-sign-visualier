# Zodiac & Vedic Chart Visualizer — Design

- **Date:** 2026-11-26
- **Status:** Approved by the user as the build brief (the original request is the source of truth); this file records it plus the technical decisions taken while building.

## Outcome

A person enters a birth date, (optional) time or time range, and place, and sees — without any data leaving the browser —
their Western (tropical) and Vedic (sidereal, Lahiri) charts, plus a half-month transit forecast for the next N months
(default 4, max 12), in English or Urdu (RTL).

## Constraints

- Static site, no backend. React + TypeScript (strict) + Vite + Tailwind. Deploys to Vercel / GitHub Pages (`base: './'`).
- Astronomy: `astronomy-engine` (MIT) only. **No swisseph / swisseph-wasm** (AGPL) in the app.
- Historical UTC offsets: `luxon` + `tz-lookup` (IANA tzdb via `Intl`).
- City search: Nominatim (debounced, referrer set by the browser; no user data beyond the query) with a bundled
  `cities.json` fallback (~5,000 largest cities).
- i18n: `i18next`, English + Urdu, Urdu RTL with Noto Nastaliq Urdu.
- Tests: Vitest (unit, fixtures) and one Playwright smoke test.
- `src/astro/` is framework-free, has no `any`, and every export has a JSDoc comment. Components contain no astronomy math.

## Architecture

```
src/astro/        pure calculation layer (unit-tested)
  angles.ts       normalisation, sign/degree helpers, bisection helper
  time.ts         local wall time + IANA zone -> UTC -> JD(UT), JD(TT), GMST/LST
  planets.ts      tropical apparent geocentric ecliptic longitudes (+ speed / retrograde)
  ayanamsa.ts     Lahiri ayanamsa
  nodes.ts        mean node (Meeus), true (osculating) node, Ketu
  houses.ts       obliquity, ASC, MC, Placidus, whole-sign; high-latitude fallback
  vedic.ts        sidereal conversion, rashi, nakshatra + pada, dignity
  chart.ts        assembles Western + Vedic natal charts from a BirthInput
  sensitivity.ts  boundary sensitivity + time-range ascendant table
  transits.ts     half-month windows, ingresses, eclipses, Sade Sati, tone scoring
src/data/         interpretations.{en,ur}.json, interpretations.rules.json, cities.json
src/components/   UI only
src/i18n/         i18next setup + UI strings
tests/astro/      Vitest fixtures; tests/e2e/ Playwright
```

## Calculation decisions

| Topic | Decision |
|---|---|
| Local → UTC | `luxon` `DateTime.fromObject(..., { zone })`. Non-existent (DST gap) times are shifted forward by luxon; ambiguous (DST overlap) times take the earlier offset. Both cases are reported to the UI. |
| JD(UT) | `unixMs / 86 400 000 + 2 440 587.5`. JD(TT) = JD(UT) + ΔT from `astronomy-engine` (`MakeTime().tt`). |
| Sidereal time | Apparent GST from `Astronomy.SiderealTime`; LST = GST + longitude/15. |
| Planets | `GeoVector(body, t, aberration=true)` → `Ecliptic()` = true ecliptic & equinox of date. Moon via `GeoMoon`. Speed by ±0.5-day central difference; retrograde when speed < 0. |
| Ayanamsa (Lahiri) | Swiss-Ephemeris-compatible definition: 23.245 524 743° at JD 2 435 553.5 (1956-03-21 0h TT), carried by IAU 2006 general precession in longitude `p_A = 5028.796195″T + 1.1054348″T²`. ≈ 23.857° at J2000, ≈ 23.840° in Oct 1998. Nutation is not added (mean ayanamsa). |
| Mean node | Meeus (Astronomical Algorithms, 47.7): Ω = 125.044 547 9 − 1934.136 289 1 T + 0.002 075 4 T² + T³/467 441 − T⁴/60 616 000. |
| True node | Osculating node from the Moon's geocentric ecliptic-of-date position × velocity (h = r × v; Ω = atan2(hₓ, −h_y)). |
| Ketu | Rahu + 180°. |
| Obliquity | True obliquity of date (astronomy-engine `e_tilt().tobl`), consistent with the apparent sidereal time used for the RAMC. Differs from mean obliquity by < 10″. |
| ASC / MC | MC = atan2(sin RAMC, cos RAMC · cos ε); ASC = atan2(cos RAMC, −(sin RAMC · cos ε + tan φ · sin ε)). |
| Placidus | Semi-arc iteration (cusps 11, 12, 2, 3; others opposite). Undefined when \|φ\| > 90° − ε (≈ 66.56°): fall back to whole-sign and flag `houseSystemFallback`. |
| Vedic houses | Whole-sign from the sidereal Lagna. |
| Nakshatra | 27 × 13°20′, pada = quarter (3°20′). |
| Dignity | Exaltation/debilitation by sign only (the brief's table). |
| No birth time | 12:00 local; `timeUnknown` flag → UI warns that ASC/houses are unreliable. |
| Time range | ASC (tropical + sidereal) and Moon sign sampled every 15 min across the range. |
| Boundary sensitivity | If ASC or Moon is within 3° of a sign boundary, or Moon within 1° of a nakshatra boundary, search outward (±24 h for the Moon, ±3 h for the ASC) and bisect to the minute for the birth time at which it would change. |

## Transits

- Windows: for each month from the start month, `[1st 00:00, 16th 00:00)` and `[16th 00:00, 1st of next month 00:00)` in the user's zone.
- Planets: Sun, Mars, Jupiter, Saturn, Rahu, Ketu (sidereal). For each window: sign at window start, house from Lagna and from natal Moon (whole-sign), and ingresses inside the window.
- Ingresses: daily sampling (0.25-day for the Sun is unnecessary — a sign takes ≥ 1 day for every listed body) then bisection to < 1 hour.
- Eclipses: `SearchGlobalSolarEclipse` / `SearchLunarEclipse` iterated over the forecast range; reported with kind, peak date, sidereal sign of the Sun (solar) or Moon (lunar), and houses.
- Sade Sati: Saturn in the 12th, 1st or 2nd sign from the natal Moon → phase `rising` / `peak` / `setting`.
- Tone: additive score from `src/data/interpretations.rules.json` (weights per planet × house-from-Lagna / house-from-Moon, eclipse and Sade Sati penalties); thresholds map to `supportive` / `mixed` / `challenging`. The rules are data; the scorer in `transits.ts` is pure and takes the rules as an argument.

## Interpretations

`interpretations.{en,ur}.json` hold only text, keyed by planet × sign, planet × house, transit planet × house-from-Lagna,
transit planet × house-from-Moon, eclipse × house, Sade Sati phase. Tone rules are language-neutral and live in
`interpretations.rules.json` (deviation from the brief, which put them "in the interpretations JSON": keeping them in one
file avoids drift between languages). When Lagna-based and Moon-based readings differ, both show plus a combined line.

## UI (stages 3–6)

Form (top on mobile, side panel on desktop) · summary cards (Western big three; Vedic Lagna, Rashi, nakshatra/pada,
Rahu/Ketu; dignity badges) · SVG Western wheel with tooltips · North Indian diamond (default) / South Indian square ·
horizontal half-month transit timeline, colour-blind-safe tone colours (plus pattern/label, never colour alone), detail
on click · PNG/PDF export and copy summary · keyboard navigation, ARIA on SVGs, dark mode · persistent disclaimer:
*"Planetary positions are astronomical calculations; interpretations are traditional astrology, not science."*

## Verification

Fixtures (±0.5° unless stated) live in `tests/astro/`:

- **A** — 1998-10-05 16:00 Karachi (UTC+5): values from the brief.
- **A-range** — 10:00–13:00: Moon stays Pisces; Vedic Lagna Scorpio → Sagittarius ≈ 11:55.
- **B** — forecast from 2026-12-01: Rahu → sidereal Capricorn 2026-12-05 ±1 d; annular solar eclipse 2027-02-06 in sidereal Capricorn; Sade Sati peak for a Pisces Moon Dec 2026–Mar 2027.
- **C** (southern hemisphere) and **D** (high latitude, triggers whole-sign fallback) — reference values generated
  offline with the Swiss Ephemeris (pyswisseph, Moshier mode) used only as an external oracle outside the repo; it is not
  a dependency of the app or the tests.

## Out of scope

Divisional charts, dashas, aspects, true-node-by-default, Koch/other house systems, server-side storage.

## Amendment 1 (2026-11-26): Time scale

**Outcome:** the user drags a horizontal time scale from the birth moment to 100 years later. It shows the person's age at
the selected moment and where the planets are then. Zoom runs from the whole lifespan down to a single day and parts of
that day.

### Behaviour

- **Span:** from the birth instant to birth + 100 years. A "today" marker is shown, and the cursor starts at now (clamped to the span).
- **Units:** the base step is one day. Zoom levels are 100 y, 20 y, 5 y, 1 y, 3 mo, 1 mo, 1 wk, 1 d, 6 h and 1 h. At the day level and below, the cursor resolves to minutes. Ticks adapt to the zoom level (decades/years → months → days → hours).
- **Input:**
  - Drag to pan and click to place the cursor.
  - Wheel/trackpad pans; Ctrl/⌘ + wheel or pinch zooms around the pointer. The +/− buttons zoom around the cursor.
  - Keys: ←/→ step one unit (one day at day zoom, one hour below that); Shift + ←/→ steps ten units; PageUp/PageDown step one major tick; Home/End jump to birth / +100 y; +/− zoom.
  - A "Now" button, and a date-time field to jump to an exact moment.
- **Readout:** the selected moment in the birth zone, and the age as years, months and days plus the total days lived (e.g. "28 y 1 m 21 d · 10,279 days"). Before birth the readout is unavailable; the span starts at birth.
- **Planet lanes:** one thin lane per body (Western: Sun–Pluto; Vedic: Sun–Saturn, Rahu, Ketu), each coloured by the body's sign across the visible range, so long-range movement is visible at a glance. Lanes are sampled adaptively (about one sample per 4 px), and ingress edges are refined by bisection only when zoomed to 1 mo or less.
- **View mode** (toggle):
  1. **Transits over natal** (default): the natal charts stay fixed. Planets at the selected moment are drawn as an outer ring on the Western wheel and as transit markers on the North/South Indian charts. A table lists each transit's sign, degree, house from the Lagna and house from the Moon.
  2. **Chart for this moment:** a full chart cast for the selected moment at the birth place, as if someone were born then.
- **Accessibility:** the scale is `role="slider"` with `aria-valuemin/max/now` and `aria-valuetext` (date plus age). Zoom and mode controls are buttons or radios. Motion honours `prefers-reduced-motion`.
- **Performance:** recompute at most once per animation frame while dragging, and skip speed (retrograde) calculations until the drag ends. Lane sampling is memoised per (range, zoom, width) and runs in idle time or a Web Worker if it costs more than one frame.

### Calculation additions (`src/astro/moment.ts`, pure, tested)

- `ageAt(birthUtc, momentUtc, zone)`: calendar age in years, months and days, plus total days. Computed with luxon in the birth zone, so month lengths and DST are handled.
- `transitsOverNatal(momentUtc, natal, nodeType)`: Western and Vedic positions at the moment, with Western house (natal cusps) and Vedic house from both the Lagna and the Moon.
- `momentChart(momentUtc, place, nodeType)`: reuses `westernChartAt` / `vedicChartAt`.
- `signLanes(body, startUtc, endUtc, samples, system)`: a list of `{ start, end, signIndex }` segments for the lanes.

## Amendment 2 (2026-11-26): Rotating compass (sky compass + astrolabe dial)

**Outcome:** the user sees their birth sky as a rotating compass, in one of two switchable views. It turns as time moves
and can line up with the real sky on a phone.

### Views (switchable)

1. **Sky compass** (horizon view at the birth place):
   - N/E/S/W rose, with the zenith at the centre and the horizon as the circle. Uses an azimuthal-equidistant projection: r = R·(90° − alt)/90°.
   - The planets, Sun, Moon and Rahu/Ketu are plotted by apparent azimuth and altitude (refraction included). So are about 20 bright named stars and the 27 nakshatra yogataras.
   - The ecliptic is drawn as an arc, with sign boundaries marked in the chosen zodiac (tropical or sidereal). The rising point (ASC) on the horizon is highlighted.
   - Objects below the horizon go in a dimmed outer annulus at their azimuth (alt −90°…0° compressed into the outer 15% of the radius). A "show below horizon" toggle turns this on or off.
   - The Sun's altitude tints the background (day, civil/nautical/astronomical twilight, night). Moon phase is shown on the Moon glyph.
2. **Astrolabe dial** (zodiac view):
   - A brass-style dial, with the zodiac ring (rete) rotated so the ascendant sits at the fixed east pointer (9 o'clock, matching the chart wheel) and the MC at the top pointer.
   - Planets ride on the ring at their longitudes. Bright stars appear as rete pointers at their ecliptic longitudes.
   - There is a tropical/sidereal ring toggle (sidereal = Lahiri). As time moves, the rete turns once per sidereal day and planets creep along it.

### Rotation and time

- **Follow the time scale:** both views render the shared *selected moment* (the same state the Amendment 1 time scale controls). Scrubbing the scale turns the compass.
- **Play/animate:** play/pause with speeds of 1 min/s, 1 h/s, 1 d/s and 1 mo/s, plus reverse. It advances the shared moment once per animation frame and stops at the lifetime bounds. Under `prefers-reduced-motion`, play advances in discrete steps of one per second, without tweening.
- **Phone orientation:** an opt-in button uses `DeviceOrientationEvent`. That means `webkitCompassHeading` on iOS after `requestPermission()`, and `deviceorientationabsolute` `alpha` on Android, so the sky compass's north points to true north (adjusted for screen orientation). In the astrolabe it rotates the whole dial. If permission is denied or there's no sensor, it falls back to manual rotation, with a message.
- **Drag to rotate:** the user can drag the dial (pointer or touch) or press `[` / `]` to rotate the view by hand. This never changes the time. A reset button returns it to north-up / ASC-left.
- View rotation and time are separate pieces of state: rotation is purely visual.

### Data

- `src/data/stars.json`: about 20 bright stars plus the 27 yogataras (deduplicated). Fields: name, Bayer designation, J2000 RA (h) and Dec (°), V magnitude, and the nakshatra index for yogataras. Coordinates come from the HYG database (CC BY-SA 4.0), with attribution in the README. Yogatara identifications follow the common modern list; where scholarly identifications differ, the alternatives are noted in the data.

### Calculation additions (`src/astro/sky.ts`, pure, tested)

- `horizontalPlanets(moment, observer)`: azimuth and altitude for the Sun through Pluto. It uses astronomy-engine `Equator(of date)` and `Horizon(..., 'normal')`.
- `horizontalStars(moment, observer, stars)`: J2000 vectors rotated with `Rotation_EQJ_HOR`, so precession and nutation are included, plus refraction.
- `eclipticOnHorizon(moment, observer, system)`: altitude and azimuth points along the ecliptic, plus the sign-boundary points. The ASC point comes from `eclipticPointHorizontal(houses.ascendant, …)`.
- `starEclipticLongitude(star, moment, system)`: for the astrolabe rete pointers.
- `twilightPhase(geometricSunAltitude)` (input from `sunGeometricAltitude`, so refraction isn't counted twice) and `moonPhaseAngle(moment)`.

**Verification:** the Sun's azimuth and altitude at known instants are checked against astronomy-engine's own `Horizon`. The ASC point from `eclipticOnHorizon` must lie at altitude 0° (±0.1° without refraction) and match `houses.ascendant`. Star altitudes are checked for Sirius, Polaris (altitude ≈ latitude ± 1°) and Regulus at Fixture A.

## Amendment 3 (2026-11-27): production UI follows the hackathon winner

The compass + lifetime timeline experience adopts **Team Claude's "The Hundred-Year Sky"**
(`docs/design/hackathon/claude/`, results in `docs/design/hackathon/RESULTS.md`). It replaces the Stage 4c sky panel's
layout and the planned Stage 4b time-scale component.

- **Layout:** a three-step hint, then a sign-in-focus picker and the compass on the left, and the "you are here" readout,
  the big Play + 100-year life bar, jump chips, zoom pills and the lane timeline on the right. On phones, the Play + life bar is pinned to the bottom.
- **Behaviour:** must-haves 1–8 in `HACKATHON.md`. These include one-tap jumps, a momentum knob with day snapping, the
  focused sign (Pisces with sidereal, Libra with tropical, rising outlined), influence arrows, the "How {sign} is affected"
  card, next-ingress jumps, and Jupiter/Saturn return milestones.
- **Engineering:** the prototype is vanilla JS on `sky-engine.js`. Production ports it to the React + TypeScript app:
  - It uses the existing `src/astro` (moment, sky, transits), `src/state/momentReducer`, `src/lib/timeScale` and the
    `MomentProvider`. No prototype engine.
  - The influence logic (occupants, drishti, Western sign aspects, tone) becomes a pure, unit-tested module,
    `src/astro/influence.ts`. Its rules are data in `src/data/influence.rules.json`.
  - The natal charts (Stage 4) render transits for the selected moment through their existing `transits` props.
- **Fix from judging:** age jumps must land exactly on the birth wall-clock time in the birth zone.
