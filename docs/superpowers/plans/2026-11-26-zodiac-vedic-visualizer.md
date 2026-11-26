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

## Stage 5 — Transit timeline + interpretations

Interpretation JSON (en), timeline with tone colour + pattern, detail panel, combined Lagna/Moon lines.
Commit: `feat: transit timeline and interpretations`.

## Stage 6 — i18n, export, a11y, polish

Urdu + RTL + Nastaliq font, PNG/PDF export, copy summary, keyboard nav, dark mode, disclaimer, Playwright smoke test
(Fixture A → summary cards). Commit(s): `feat: urdu i18n`, `feat: export`, `test: e2e smoke`.
