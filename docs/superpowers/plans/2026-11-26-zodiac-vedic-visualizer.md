# Zodiac & Vedic Chart Visualizer — Implementation Plan

Spec: [`../specs/2026-11-26-zodiac-vedic-visualizer-design.md`](../specs/2026-11-26-zodiac-vedic-visualizer-design.md)

One commit (or more) per stage, conventional-commit messages. **Hard stop after Stage 2** to show fixture results.

## Stage 1 — Scaffold and test setup

| Task | Files | Acceptance |
|---|---|---|
| 1.1 Vite + React + TS strict + Tailwind v4 | `package.json`, `tsconfig*.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css` | `npm run build` produces `dist/` |
| 1.2 Vitest + Playwright config | `vite.config.ts` (`test`), `playwright.config.ts` | `npm test` runs (0 tests OK) |
| 1.3 Type shims | `src/tz-lookup.d.ts` | `tsc -b` clean |

Commit: `chore: scaffold vite react ts app with vitest and playwright`

## Stage 2 — `src/astro/` until Fixtures A and B pass

TDD order; each module gets a test file in `tests/astro/`.

| Task | Files | Tests / acceptance |
|---|---|---|
| 2.1 Angles & signs | `angles.ts` | normalise, sign index/degree, bisection |
| 2.2 Time | `time.ts` | Karachi 1998 → UTC+5; JD of J2000 = 2451545.0; GMST sanity |
| 2.3 Planets | `planets.ts` | Fixture A tropical Sun/Moon |
| 2.4 Ayanamsa | `ayanamsa.ts` | 23.84 ± 0.02 in 1998, 23.857 at J2000 |
| 2.5 Nodes | `nodes.ts` | Fixture A Rahu Leo 5.2 sidereal, Ketu +180 |
| 2.6 Houses | `houses.ts` | Fixture A ASC; Placidus vs reference; fallback > 66.56° |
| 2.7 Vedic | `vedic.ts` | rashi, nakshatra/pada, dignity table |
| 2.8 Chart assembly | `chart.ts`, `types.ts` | Fixture A full table; Fixtures C, D |
| 2.9 Sensitivity & range | `sensitivity.ts` | Fixture A ASC near Pisces flagged; range table Scorpio → Sagittarius ≈ 11:55 |
| 2.10 Transits | `transits.ts`, `src/data/interpretations.rules.json` | Fixture B |
| 2.11 Lint for `any` / JSDoc | — | `grep` finds no `any` in `src/astro/` |
| 2.12 README | `README.md` | setup, formulas, data sources, accuracy, limitations |

Commit: `feat: astro calculation core with fixture tests` (+ `docs: readme`). **Stop; report fixture results.**

## Stage 3 — Input form + summary cards

City autocomplete (Nominatim + `cities.json`), date/time/range inputs, forecast length, system toggle; resolved lat/lon,
zone and offset; no-time warning; summary cards with dignity badges; range table. Commit: `feat: input form and summary cards`.

## Stage 4 — Charts

SVG Western wheel (signs, cusps, glyphs, tooltips, ARIA), North Indian diamond, South Indian square, toggle.
Commit: `feat: western wheel and north/south indian charts`.

## Stage 4b — Time scale (spec Amendment 1)

| Task | Files | Tests / acceptance |
|---|---|---|
| 4b.1 Moment calculations | `src/astro/moment.ts` | `ageAt` across leap years and month ends (born 2000-02-29; born on the 31st); `transitsOverNatal` agrees with `vedicChartAt`; `signLanes` segment edges lie within 1 h of `findIngresses` results |
| 4b.2 Scale model | `src/lib/timeScale.ts` | zoom levels, tick generation per level, pixel↔time mapping, zoom-around-point keeps the anchor fixed, clamping to [birth, +100 y] |
| 4b.3 Scale component | `src/components/time-scale/` | drag, wheel, pinch, keyboard per spec; slider ARIA; rAF-throttled updates |
| 4b.4 Lanes | `src/components/time-scale/PlanetLanes.tsx` | sign-coloured lanes; colour-blind-safe palette plus sign glyphs at lane-segment starts |
| 4b.5 View modes | charts from Stage 4 | transit ring/markers in overlay mode; a full moment chart in the other mode; toggle |

Commit: `feat: lifetime time scale with zoom and transit overlay`.

## Stage 4c — Rotating compass (spec Amendment 2)

| Task | Files | Tests / acceptance |
|---|---|---|
| 4c.1 Star data | `src/data/stars.json`, `scripts/build-stars.mjs` | HYG-sourced, about 45 entries; schema validated at load |
| 4c.2 Sky math | `src/astro/sky.ts` | Sun alt/az vs `Horizon`; ASC point at altitude 0 and equal to `houses.ascendant`; Polaris altitude ≈ latitude |
| 4c.3 Shared moment + playback | `src/state/moment.tsx` (context + reducer), `src/hooks/usePlayback.ts` | play/pause/speeds/reverse; clamps to the lifetime; reduced-motion stepping |
| 4c.4 Sky compass view | `src/components/sky/SkyCompass.tsx` | projection, below-horizon annulus, ecliptic arc with signs, twilight tint, tooltips, ARIA and a table alternative |
| 4c.5 Astrolabe view | `src/components/sky/AstrolabeDial.tsx` | rete rotation to the ASC, star pointers, tropical/sidereal ring |
| 4c.6 Rotation input | `src/hooks/useDeviceHeading.ts`, `src/hooks/useDragRotate.ts` | permission flow, fallbacks, keyboard `[` `]`, reset |

Commit(s): `feat: sky math and star catalogue`, `feat: rotating sky compass and astrolabe`.

## Stage 4d — Production "Hundred-Year Sky" (spec Amendment 3)

| Task | Files | Tests / acceptance |
|---|---|---|
| 4d.1 Influence engine | `src/astro/influence.ts`, `src/data/influence.rules.json` | occupants, inclusive drishti (Mars 4/8, Jupiter 5/9, Saturn 3/10, nodes 5/9, all 7), Western sign aspects, tone; Fixture A golden cases |
| 4d.2 Milestones | `src/astro/milestones.ts` | next birthday, age N, this time next year, next ingress of a body into a sign, Jupiter/Saturn returns; exact birth wall-clock time in the zone |
| 4d.3 Timeline UI | `src/components/timeline/` | knob with momentum + day snap, zoom pills, lanes with focus marks, slider ARIA, sticky mobile bar |
| 4d.4 Sky + astrolabe restyle | `src/components/sky/` | focus arc, rising outline, influence arrows, sign picker, "In {sign} now" badge |
| 4d.5 Cards + page | `src/components/insight/`, `ChartPage` | "How {sign} is affected" card, future planet card, layout per Amendment 3; charts show transits for the selected moment |
| 4d.6 E2E + visual | `tests/e2e/` | Playwright: Fixture A → summary cards; jump to Age 40 → age reads 40 y 0 m 0 d; screenshots at 375/1280 in both themes |

Commit(s): `feat: influence engine and milestones`, `feat: hundred-year sky timeline and compass`.

## Stage 5 — Transit timeline + interpretations

Interpretation JSON (en), timeline with tone colour + pattern, detail panel, combined Lagna/Moon lines.
Commit: `feat: transit timeline and interpretations`.

## Stage 6 — i18n, export, a11y, polish

Urdu + RTL + Nastaliq font, PNG/PDF export, copy summary, keyboard nav, dark mode, disclaimer, Playwright smoke test
(Fixture A → summary cards). Commit(s): `feat: urdu i18n`, `feat: export`, `test: e2e smoke`.
