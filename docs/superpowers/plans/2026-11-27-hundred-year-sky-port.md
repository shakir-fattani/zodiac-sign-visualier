# Hundred-Year Sky: port into the React app

Spec: [Amendment 3](../specs/2026-11-26-zodiac-vedic-visualizer-design.md#amendment-3-2026-11-27-production-ui-follows-the-hackathon-winner)
· Plan: [Stage 4d](./2026-11-26-zodiac-vedic-visualizer.md#stage-4d--production-hundred-year-sky-spec-amendment-3)
· Reference (read-only): `docs/design/hackathon/claude/`

**Outcome:** after Calculate, a person can scrub, play or jump across their whole life, and the sky compass and astrolabe turn live. They can focus any sign and see how it's affected. The summary cards and natal charts below follow the selected moment. Every feature and every piece of information in the prototype is in the app; the only things dropped are listed at the end.

**Ground rules.**
- The engine is the app's own `src/astro/*`; `sky-engine.js` is never used.
- Exact jumps come from `src/astro/milestones.ts`.
- Influence comes from `src/astro/influence.ts` with rules in `src/data/influence.rules.json`.
- Shared time lives in `MomentProvider`/`momentReducer`, playback in `usePlayback`, and zoom, ticks and snapping in `timeScale`.
- All copy goes through `t()`.
- Pure helpers live in `src/lib` and `src/astro`, with Vitest tests.
- The results UI is a lazy chunk, so the main JS stays under 150 kB gzip.

Legend: `[ ]` to do, `[x]` done. Each row gives the feature, then the target module(s).

## A. Page shell and flow

- [x] A1 Birth form → Calculate → results. The form collapses to a summary bar with an "Edit details" toggle. → `ChartPage.tsx`, `birth-form/BirthForm.tsx`
- [x] A2 Results load lazily: the Hundred-Year Sky hero inside `MomentProvider`, then the summary cards, then the charts with transits. → `results/ResultsView.tsx` (lazy)
- [x] A3 Eyebrow "Your sky, from birth to age 100" and the title "The Hundred-Year *Sky*". → `ChartPage.tsx`, `i18n/skyStrings.ts`
- [x] A4 Born-on line: "Born {weekday, d month yyyy} at {time} in {place}. This is your sky right now. Drag time forward to see the sky of your future." → `sky/BornLine.tsx`
- [x] A5 Three-step hint (drag the gold knob / press Play / tap a planet) with a dismiss button. It hides after the first interaction. → `sky/CoachHint.tsx`
- [x] A6 Theme toggle (Auto / Light / Dark), light and dark both intentional. → existing `ui/ThemeToggle.tsx`, `hooks/useTheme.ts`, `styles/tokens.css`
- [x] A7 Skip link to the timeline. → `ChartPage.tsx`
- [x] A8 Palette and type as tokens: paper/ink/brass/indigo/vermilion, knob gold, tone colours, Instrument Serif + Instrument Sans, grain atmosphere. → `styles/tokens.css`, `index.css`, `index.html`
- [x] A9 Screen-reader live region announcing jumps and focus changes. → `sky/HundredYearSky.tsx`
- [x] A10 Remove the dev `?preview=sky` harness (`src/dev`, its hook in `main.tsx`) and the dev `demoTransits` stub. → `main.tsx`, `charts/ChartsSection.tsx`

## B. Compass column

- [x] B1 View switch, Sky / Astrolabe (radiogroup). → `sky/StageBar.tsx`
- [x] B2 Zodiac switch: Sidereal (Vedic, Lahiri) / Tropical (Western). → `sky/StageBar.tsx`
- [x] B3 Sign-in-focus picker: 12 signs, ★ your sign, ↑ your rising, legend. Defaults to Pisces (Rashi) when sidereal and Libra (Sun) when tropical. Arrow keys work. On phones it scrolls sideways and keeps the chosen sign visible. → `sky/FocusPicker.tsx`, `lib/focusSign.ts`
- [x] B4 Dial caption: short date · time, plus a sky chip (twilight word · ☽ lit %). → `sky/DialCaption.tsx`, `lib/skyWords.ts`
- [x] B5 Focus badge: glyph + sign, role ("your sign ★" / "your rising ↑" / "picked"), "In {sign} now: …", tone tag. It links to the card. → `sky/FocusBadge.tsx`
- [x] B6 Sky disc gradient from the Sun's altitude (zenith → horizon), Sun glow near the horizon. → `sky/compass/CompassBackdrop.tsx`, `lib/skyPalette.ts`
- [x] B7 Rim with degree ticks, N/E/S/W plus intercardinals, a facing pointer, 30°/60° altitude rings with labels, spokes, the horizon ring. → `sky/compass/CompassBackdrop.tsx`
- [x] B8 "Earth" band for below-horizon objects with a "below the horizon" label, plus the "Show below horizon" switch. → `sky/compass/CompassBackdrop.tsx`, `sky/SkyTools.tsx`
- [x] B9 Ecliptic drawn solid above the horizon and dashed below, with sign-boundary ticks and sign glyphs (the focus glyph enlarged). → `sky/compass/CompassEcliptic.tsx`, `lib/eclipticArc.ts`
- [x] B10 Focus arc: a glowing thick arc of the focused sign with a name pill; dashed below the horizon; "(below)" when the sign is hidden. → `sky/compass/CompassEcliptic.tsx`, `lib/eclipticArc.ts`
- [x] B11 Rising-sign outline (hollow tube) with a "↑ {SIGN}" pill on the opposite side. → `sky/compass/CompassEcliptic.tsx`
- [x] B12 Natal Sun / Moon / ASC degrees marked on tonight's ecliptic (diamond + glyph, with a tooltip). → `sky/compass/CompassEcliptic.tsx`
- [x] B13 Planets as coloured glyph discs. The Sun has a corona and the Moon shows its true phase. Crowded discs push apart with leader lines, and labels are placed greedily. Below-horizon discs are dashed. → `sky/compass/CompassObjects.tsx`, `lib/skyLayout.ts`
- [x] B14 Stars sized by magnitude and faded by twilight. The brightest are named; yogatara numbers run 1–27. → `sky/compass/CompassObjects.tsx`, `lib/skyPalette.ts`
- [x] B15 ASC pill on the horizon (opens the card). → `sky/compass/CompassObjects.tsx`
- [x] B16 Influence arrows: solid for occupying, dashed for aspecting, arrowheads by tone, and a +/±/− tag. → `sky/InfluenceArrows.tsx`, `lib/influenceLines.ts`
- [x] B17 Roving keyboard focus over sky objects (arrow keys, Enter/Space, Escape), each with a spoken label. → `sky/compass/CompassObjects.tsx`, `hooks/useRovingFocus.ts`
- [x] B18 Drag to rotate (time unchanged), ⟲/⟳ ±15°, a "Facing N 0°" reset chip, and `[`/`]` keys. → `sky/SkyTools.tsx`, `hooks/useDragRotate.ts`
- [x] B19 Phone compass: a permission dialog (focus trapped, Escape closes). Uses the real heading, or a simulated heading labelled "Compass on · simulated (no sensor here)". Dragging stops it. → `sky/CompassPermissionDialog.tsx`, `hooks/useCompassHeading.ts` (wraps `useDeviceHeading`)
- [x] B20 Stage hint: "Drag the dial to turn it (time stays put)…". → `sky/SkyTools.tsx`
- [x] B21 Object card (planet / star / ASC / MC). Shows the kind, title, glyph disc, an "In your future: {date} · in {rel}" line, and where it is ("High in the south-east, 62° up"). Facts: Now (Rising / High / Setting / Below + why), Sign + degree + zodiac, Nakshatra, At your birth; stars get brightness words and their yogatara nakshatra. Ends with a plain blurb. It closes with × or Escape and becomes a bottom sheet on phones. → `sky/ObjectCard.tsx`, `lib/objectFacts.ts`, `lib/skyWords.ts`
- [x] B22 Astrolabe: sign sectors with element colours, glyphs and 3-letter names; degree ticks; horizon halves (sky / earth) with labels; a centre "RISING NOW · {sign} · {deg} · Lagna/Rising". → `sky/astrolabe/AstrolabeDial.tsx`, `sky/astrolabe/AstrolabeRing.tsx`
- [x] B23 Astrolabe planets on stacked tracks, with leaders and exact-degree ticks. → `sky/astrolabe/AstrolabeBodies.tsx`
- [x] B24 Astrolabe natal ghosts (Sun and Moon in gold) and the natal ASC diamond. → `sky/astrolabe/AstrolabeBodies.tsx`
- [x] B25 Astrolabe ASC and MC pills with axes, opening their cards. → `sky/astrolabe/AstrolabeBodies.tsx`
- [x] B26 Astrolabe focus sector filled and outlined, the rising sector dashed, the focus name always shown, influence arrows, drag to rotate, roving keyboard. → `sky/astrolabe/*`, `sky/InfluenceArrows.tsx`
- [x] B27 Screen-reader table of every sky object (name, azimuth, altitude). → `sky/compass/SkyObjectTable.tsx`
- [x] B28 One sky computation per animation frame; scrub dispatches are rAF-throttled. → `sky/useSkyFrame.ts`, `timeline/useTrackGestures.ts`

## C. Timeline column

- [x] C1 Readout caption: "Today · you are here" / "The moment you were born" / "Your {n} birthday" / a milestone label / "Your future · {n} year of life" / "Your past · …". → `timeline/MomentReadout.tsx`, `lib/momentCaption.ts`
- [x] C2 Big date + italic time, and a relative line ("1 year, 11 months from now · your future" / "Right now · you are here" / "26 years ago"). → `timeline/MomentReadout.tsx`, `lib/relativeTime.ts`
- [x] C3 Age: "Your age then 28 y 1 m 21 d · day 10,279 of your life" (`ageAt`). → `timeline/MomentReadout.tsx`
- [x] C4 Big Play / Pause button. → `timeline/PlayerDock.tsx`
- [x] C5 100-year life bar: ages 0–100, lived fill vs hatched future, a now line, return milestone glyphs (♃/♄) and age pins, the visible-window bracket, a gold knob. Tap or drag to travel with day snapping and momentum. → `timeline/LifeBar.tsx`, `timeline/drawLifeBar.ts`
- [x] C6 Transport: step back/forward (a day, or an hour when zoomed in), play backward (reverse), speeds 1 min / 1 h / 1 d / 1 mo per second with a "Speed" label. → `timeline/Transport.tsx`
- [x] C7 Jump chips: Today, This time next year, Next birthday (turning N), Age 30 / 40 / 50 (exact birth wall-clock time), Pick a date, "Jupiter → {focus sign}" (next ingress). → `timeline/JumpChips.tsx`, `lib/jumpTargets.ts`, `astro/milestones.ts`
- [x] C8 Date + time picker (Karachi / birth zone) with validation inside the lifetime and an error message. → `timeline/GoToDate.tsx`, `lib/jumpTargets.ts`
- [x] C9 Zoom − / + and pills 100 y … 1 h. → `timeline/ZoomPills.tsx`
- [x] C10 Lane track ticks (major labels / minor), shading outside the life span, lived tint vs hatched future. Pills for "You are here" and "Birth", plus "YOUR FUTURE →". → `timeline/LaneTrack.tsx`, `timeline/drawTrack.ts`
- [x] C11 Milestone pins on the track (dashed line + glyph). → `timeline/drawTrack.ts`
- [x] C12 Gold knob with grip and a "date · age · relative" pill; a "Drag me into your future →" nudge; an off-screen arrow. → `timeline/drawTrack.ts`, `timeline/LaneTrack.tsx`
- [x] C13 Lanes: one per body, coloured by sign with glyph/name text. Return to the birth sign is outlined with ★. The focus sign is underlined with ◉ and other signs are dimmed. A lane hidden as "too fast at this zoom" says so in its row. → `timeline/drawLanes.ts`, `hooks/useLaneCache.ts`, `lib/laneWindow.ts`
- [x] C14 Lane labels column (glyph + name; glyph only on phones). → `timeline/LaneTrack.tsx`
- [x] C15 Gestures: knob scrub, tape drag (time + view move together), momentum fling, tap to jump (with a short tween), edge auto-pan, double-click zoom, Ctrl/⌘-wheel zoom at the pointer, wheel pan, pinch. → `timeline/useTrackGestures.ts`, `lib/fling.ts`
- [x] C16 Lane hover tooltip ("♄ Saturn in Pisces · 7 Mar 2025 → … · back in its birth sign · ◉ in your focus sign"). → `timeline/LaneTrack.tsx`
- [x] C17 Lanes note (what ★, ◉ and the hatching mean, and which lanes are hidden and why). → `timeline/LaneTrack.tsx`
- [x] C18 Keyboard hints line. → `timeline/TimelinePanel.tsx`
- [x] C19 Slider semantics: `role="slider"`, `aria-valuetext` (date + age), ←/→ (day / hour), Shift ×10, PageUp/PageDown (a major tick), Home/End, +/−, T (today), Space (play). → `timeline/LaneTrack.tsx`, `hooks/useTimelineKeys.ts`
- [x] C20 Eased tweens for jumps; instant under reduced motion. → `hooks/useMomentTween.ts`
- [x] C21 "Milestones in your sky" chips: Birth, Saturn returns, Jupiter returns (1st–3rd), found off the frame loop. → `timeline/MilestoneChips.tsx`, `hooks/useLifeMilestones.ts`
- [x] C22 Mobile: the Play + life bar + when-line pinned to the bottom, the card sheet above the dock, padding at the bottom of the page. → `timeline/PlayerDock.tsx`, CSS

## D. Insight

- [x] D1 "How {sign} is affected right now" card: role line, method toggle (Vedic drishti / Western aspects), overall tone tag + summary. → `insight/AffectCard.tsx`, `astro/influence.ts`
- [x] D2 "In {sign} now" list and the aspects list, each with a plain sentence, a theme and a tone tag (icon + label + pattern). → `insight/AffectCard.tsx`, `insight/ToneTag.tsx`, `lib/influenceCopy.ts`
- [x] D3 Next-ingress buttons (Jupiter and Saturn → focus sign) and a legend (line keys and the traditional rule). → `insight/AffectCard.tsx`
- [x] D4 Live note: the Moon in your Rashi, the Sun in your Sun sign, Sade Sati (`sadeSatiPhase`), Jupiter / Saturn return, or the Moon phase. → `insight/LiveNote.tsx`, `lib/liveNotes.ts`
- [x] D5 "Your sky signature": Western (Sun sign, Moon sign, Rising) and Vedic (Lagna, Rashi, Nakshatra + pada) side by side with plain explanations. Tapping switches the zodiac and selects the object; hovering highlights it; plus the "Why two answers?" ayanamsa note. → `insight/SignatureCards.tsx`
- [x] D6 Updates live while scrubbing or playing. → `sky/HundredYearSky.tsx`

## E. Charts and summary

- [x] E1 Summary cards unchanged (Libra / Aries / Aquarius; Vedic Lagna Aquarius). → `summary/SummaryPanel.tsx`
- [x] E2 Western wheel transit ring and North/South transit markers fed from `transitsOverNatal` at the selected moment (speed skipped while playing; deferred value). → `results/ChartsAtMoment.tsx`, `charts/ChartsSection.tsx`
- [x] E3 Transit table: sign, degree, house from the Lagna, house from the Moon (spec Amendment 1). → `charts/TransitTable.tsx`

## F. Quality

- [x] F1 `role="slider"` + `aria-valuetext`; everything keyboard reachable; visible focus; colour never the only signal (glyphs, labels, patterns).
- [x] F2 `prefers-reduced-motion`: no tweens or CSS motion; playback steps once a second (`usePlayback`).
- [x] F3 375 px and 1280 px, light and dark; no horizontal scroll; no console errors.
- [x] F4 Main JS < 150 kB gzip; the results/sky chunk lazy.
- [x] F5 Lanes memoised per window/zoom (focus only restyles) and computed in setTimeout chunks; ingress and return searches deferred and memoised.
- [x] F6 Vitest for every new `src/lib` helper; Playwright `tests/e2e/hundred-year-sky.spec.ts`.

## Status (2026-11-27)

All 75 items are done. Notes on choices:

- **Lanes:** all 12 bodies are shown in both zodiacs. That is the prototype's set and a superset of Amendment 1's per-system list.
- **Drag gestures:** pressing on a sky object opens its card and does not start a rotation drag.
- **Momentum:** turned off under reduced motion. A fling stops as soon as a jump, a key press or playback moves the cursor.
- **Dev harness:** the `?preview=sky` harness and the dev-only `demoTransits` stub are removed. The charts now show real transits for the selected moment, along with a transit table.

## Deliberately dropped

- **Hackathon pitch panel.** It was judging material, not product content.
- **Prototype `sky-engine.js` behaviours that differ from the app engine.** For example, the prototype's wide earth band: the app keeps the spec's 15 % annulus (Amendment 2).

## Acceptance

`npm test`, `npx tsc -b`, `npm run build` (main < 150 kB gzip) and `npx playwright test` all pass. Screenshots at 375 and 1280 px, light and dark, show no console errors.
