# Zodiac & Vedic Chart Visualizer

A static, backend-free web app that computes a birth chart in the **Western (tropical)** and **Vedic (sidereal, Lahiri)**
systems and a **half-month transit forecast** — entirely in the browser. No birth data leaves the device (the only
network call is the optional Nominatim city search, which sends just the typed place name).

> Planetary positions are astronomical calculations; interpretations are traditional astrology, not science.

**Status:** Stage 3 of 6 — birth form, city search, and summary cards. Stages 4–6 (wheels, transits, i18n/export) are not yet built.
See [`docs/superpowers/plans/`](docs/superpowers/plans/2026-11-26-zodiac-vedic-visualizer.md) for the stage plan and
[`docs/superpowers/specs/`](docs/superpowers/specs/2026-11-26-zodiac-vedic-visualizer-design.md) for the design.

## Setup

Requires Node 20+.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest fixture + unit tests
npm run build      # type-check + static build into dist/
npm run test:e2e   # Playwright smoke test (from Stage 6)
```

`dist/` is plain static files with relative asset paths (`base: './'`), so it deploys unchanged to Vercel, GitHub Pages
or any static host.

## Project layout

```
src/astro/        pure, framework-free calculations (no `any`, JSDoc on every export)
  angles.ts         angle/sign helpers, bisection
  zone.ts           IANA zone lookup + historical wall-time resolution (luxon/tz-lookup only; safe for first paint)
  time.ts           local time + IANA zone → UTC → JD(UT/TT), sidereal time
  limits.ts         forecast length limits
  moment.ts         age, transits over natal, moment chart, sign lanes (time scale)
  sky.ts            horizon (alt/az) positions of planets, stars, nodes and the ecliptic (sky compass)
  planets.ts        tropical longitudes, speed, retrograde
  ayanamsa.ts       Lahiri ayanamsa
  nodes.ts          mean / true lunar node, Ketu
  houses.ts         obliquity, ASC, MC, Placidus, whole-sign
  vedic.ts          sidereal conversion, nakshatra/pada, dignity
  chart.ts          assembles the natal chart (both systems)
  sensitivity.ts    boundary sensitivity, time-range ascendant table
  transits.ts       half-month windows, ingresses, eclipses, Sade Sati, tone
src/data/         interpretations.rules.json (tone rules), cities.json (offline city search), stars.json (bright stars + yogataras)
src/components/   UI only (birth-form, summary, ui); no astronomy math
src/hooks/        containers: chart session, city search, place resolution, theme
src/lib/          UI-side pure helpers (form parsing, formatting, Nominatim parsing, rate limiting)
tests/astro/      Vitest suites and fixtures for the calculation core
tests/ui/         Vitest suites for UI-side helpers
docs/superpowers/ spec and implementation plan
```

## Formulas

| Quantity | Method |
|---|---|
| Local → UTC | `luxon` with the IANA tz database (historical DST and offset changes). Wall times inside a DST gap are shifted forward; ambiguous wall times use the earlier offset. Both are flagged. Zone from coordinates via `tz-lookup`. |
| Julian Day | JD(UT) = Unix ms / 86 400 000 + 2 440 587.5; JD(TT) = JD(UT) + ΔT (astronomy-engine's ΔT model). |
| Sidereal time | Greenwich apparent sidereal time from astronomy-engine; RAMC = GAST + east longitude. |
| Planets | astronomy-engine (VSOP87 / ELP-derived models): apparent geocentric positions with light-time and aberration, rotated to the **true ecliptic and equinox of date**. Speed by ±12 h central difference. |
| Lahiri ayanamsa | 23.245 524 743° at 1956-03-21 0h TT (JD 2 435 553.5), advanced by IAU 2006 general precession in longitude, p_A = 5028.796195″·T + 1.1054348″·T². Gives 23.857° at J2000 and 23.840° in October 1998. Mean value (no nutation). |
| Mean node (Rahu) | Meeus, *Astronomical Algorithms*, eq. 47.7: Ω = 125.0445479° − 1934.1362891·T + 0.0020754·T² + T³/467 441 − T⁴/60 616 000. Ketu = Rahu + 180°. |
| True node | Osculating node of the Moon's geocentric orbit: h = r × v on the true ecliptic of date, Ω = atan2(hₓ, −h_y). |
| Obliquity | True obliquity of date (astronomy-engine). |
| ASC / MC | MC = atan2(sin RAMC, cos RAMC·cos ε); ASC = atan2(cos RAMC, −(sin RAMC·cos ε + tan φ·sin ε)). |
| Placidus | Semi-arc iteration for cusps 11, 12, 2, 3 (DSA = 90° + AD, NSA = 90° − AD, AD = asin(tan φ·tan δ)); the others are opposite. Undefined for \|φ\| ≥ 90° − ε (≈ 66.56°). In that case the app **falls back to whole-sign houses** and flags it. |
| Vedic | Sidereal = tropical − ayanamsa. Whole-sign houses from the sidereal Lagna. Nakshatra = 13°20′ divisions; pada = 3°20′. Exaltation/debilitation by sign. |
| Transits | Windows from the 1st to the 15th and from the 16th to month end, at local midnight. Sign at window start; ingresses by daily sampling, then bisection to under 1 h. Eclipses from astronomy-engine's global solar / lunar eclipse search. Sade Sati when Saturn is in the 12th, 1st or 2nd sign from the natal Moon (rising / peak / setting). |
| Tone | Additive score from [`src/data/interpretations.rules.json`](src/data/interpretations.rules.json): classical gochara houses from the Moon (weight 1) and the Lagna (weight 0.5), scaled per planet, plus eclipse and Sade Sati penalties. Thresholds give supportive, mixed or challenging. |
| Boundary sensitivity | The ASC/Lagna or Moon within 3° of a sign boundary, or the Moon within 1° of a nakshatra boundary, gets a search outward in time and bisection to the minute. The result is the birth time at which that placement would change. |

## Verification

`npm test` runs 112 tests (97 for the calculation core). The main fixtures:

| Fixture | Checks |
|---|---|
| **A** — 1998-10-05 16:00 Karachi | Every Vedic and Western position in the brief, within ±0.5° (see the results table below). Placidus cusps match the Swiss Ephemeris within 0.1°. |
| **A-range** — 10:00–13:00 | The Moon stays in sidereal Pisces. The Lagna changes from Scorpio to Sagittarius at **11:56**. |
| **B** — forecast from 2026-12-01 | Rahu enters sidereal Capricorn on **2026-12-05 22:07 PKT**. Annular solar eclipse on **2027-02-06** in sidereal Capricorn. Sade Sati peak in every window. |
| **C** — 1985-03-15 08:30 Sydney (southern hemisphere) | All planets, nodes, ayanamsa, ASC, MC and Placidus within 0.1° of the Swiss Ephemeris. UTC+10, because Australian DST ended on 1985-03-03. |
| **D** — 1990-06-21 14:00 Tromsø, 69.6°N (high latitude) | Same comparisons. Placidus is undefined, so the whole-sign fallback is tested. |

The C, D and Placidus reference values were generated **offline** with the Swiss Ephemeris (pyswisseph 2.10, Moshier
mode). It is used only as an independent oracle; it is not a dependency of the app or the tests.

### Fixture A results

| Point | Brief | Computed |
|---|---|---|
| Lahiri ayanamsa | ≈ 23.85° | 23.84° |
| Lagna | Aquarius 4.2° | Aquarius 4.18° |
| Moon | Pisces 12.7°, Uttara Bhadrapada | Pisces 12.73°, Uttara Bhadrapada pada 3 |
| Sun | Virgo 18.2° | Virgo 18.16° |
| Mercury | Virgo 25.4° exalted | Virgo 25.38° exalted |
| Venus | Virgo 11.8° debilitated | Virgo 11.76° debilitated |
| Mars | Leo 4.9° | Leo 4.90° |
| Jupiter | Aquarius 26.8° | Aquarius 26.76° |
| Saturn | Aries 7.7° debilitated | Aries 7.74° debilitated |
| Rahu / Ketu (mean) | Leo / Aquarius 5.2° | Leo / Aquarius 5.20° |
| Western Sun / Moon / ASC | Libra 12° / Aries 6.5° / Aquarius 28° | Libra 12.00° / Aries 6.57° / Aquarius 28.02° |
| Boundary note | ASC near Pisces | ASC 1.98° from Pisces; it would be Pisces for a birth at 16:06 or later |

## Accuracy notes

- In every reference chart, all planets, nodes, angles and Placidus cusps agree with the Swiss Ephemeris to within 0.1°, well inside the brief's ±0.5° tolerance.
- The ayanamsa is the mean Lahiri value. Tools that add nutation to the ayanamsa can differ by up to about 17″.
- The ascendant moves about 1° every 4 minutes, so a birth time that is off by 10 minutes shifts it by about 2.5°. Boundary-sensitivity notes exist for that reason.
- Ingress times are accurate to within 1 hour. Eclipse times are astronomy-engine's instant of greatest eclipse.

## Known limitations

- Only exaltation and debilitation by sign: no own-sign or moolatrikona dignity, aspects, divisional charts or dashas.
- Placidus is undefined above about 66.56° latitude. Whole-sign is used there instead, with a notice.
- The true node is the osculating node and can differ from other tools' "true node" by a few arc-minutes.
- Historical offsets rely on the browser's `Intl` tz data. Before about 1970 the tz database's offsets for some regions are local mean time estimates.
- With no birth time, 12:00 local is assumed and the ascendant and houses are unreliable.

## Data sources

- Planetary positions, sidereal time, eclipses: [astronomy-engine](https://github.com/cosinekitty/astronomy) (MIT).
- Time zones: IANA tz database via `Intl` / [luxon](https://moment.github.io/luxon/) (MIT); coordinate → zone via [tz-lookup](https://github.com/darkskyapp/tz-lookup) (CC0).
- Mean node: J. Meeus, *Astronomical Algorithms*, 2nd ed. (1998), ch. 47.
- Precession: IAU 2006 (Capitaine et al. 2003).
- City search: OpenStreetMap Nominatim, with an offline [`src/data/cities.json`](src/data/cities.json) fallback (top 5,000
  cities from [GeoNames `cities15000`](https://download.geonames.org/export/dump/cities15000.zip), CC BY 4.0). Regenerate
  with `node scripts/build-cities.mjs`.
- Stars: [HYG database v4.0](https://github.com/astronexus/HYG-Database) (CC BY-SA 4.0): J2000 positions of 21 bright
  stars and the 27 nakshatra yogataras (common modern identifications; alternatives noted in the data). Regenerate with
  `node scripts/build-stars.mjs path/to/hygdata_v40.csv`.
