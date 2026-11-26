# Hackathon: "My Sky, My Life": compass + lifetime timeline

Four teams (Grok, Gemini, Cursor, Claude) each build a complete, working UI/UX prototype. The user picks the winner,
or mixes ideas from several, and the winning direction becomes the production design.

## The product in one sentence
Someone enters their birth details and **explores their sky across their whole life**. A rotating compass shows where
the Sun, Moon, planets and bright stars are, and a lifetime timeline lets them move from the moment of birth to any day,
or any hour of any day, up to age 100. The compass turns as they move.

## Who it's for
A curious non-astronomer, interested in their zodiac sign and in Vedic and Western astrology, on a phone or a laptop.
They should get it in 10 seconds, enjoy playing with it, and leave knowing more about their own sky.

## Must have (judged)
1. **Compass, two views, switchable**
   - *Sky compass*: the real horizon view from the birth place. Zenith at the centre, horizon as the circle,
     N/E/S/W, with east on the left when north is up. Uses r = R·(90 − alt)/90.
     - Shows: planets (Sun to Pluto), Rahu/Ketu, bright stars, and yogataras with nakshatra numbers.
     - Shows: the ecliptic with zodiac signs, the ASC on the horizon, and below-horizon objects (toggle).
     - Shows: a day/twilight/night sky (`frame.twilight`) and the Moon phase.
   - *Astrolabe dial*: a zodiac ring turned so the ASC sits at 9 o'clock, with the zodiac running counter-clockwise,
     planets riding on the ring, and an MC marker.
   - Tropical / sidereal (Lahiri) toggle.
2. **Lifetime timeline scale**, linked to the compass
   - The span runs from the birth instant to +100 years (`SkyEngine.bounds`), with a "today" marker and a "birth" marker.
   - Zoom levels: 100 y, 20 y, 5 y, 1 y, 3 mo, 1 mo, 1 wk, 1 d, 6 h, 1 h (`SkyEngine.zoomLevels`). Zoom by buttons,
     pinch, or Ctrl/⌘+wheel around the pointer. Pan by drag or wheel.
   - Step unit is **one day** (keyboard ←/→). Below day zoom, it steps by the hour, to reach "a specific day and part of it".
   - An age readout: years, months and days, plus total days (`SkyEngine.age(ms)`).
   - **Planet lanes**: one strip per body, coloured by sign across the visible window (`SkyEngine.lanes(...)`). Hide a
     lane when `SkyEngine.laneResolvable(body, msPerSample)` is false.
   - Calendar ticks: use `SkyEngine.ticks(view, widthPx)`.
   - **Play / pause / reverse / speed**: 1 min, 1 h, 1 d or 1 mo per second. The compass rotates live as time plays.
3. **Rotation**: the compass follows time. It also offers drag-to-rotate by hand (visual only, the time doesn't
   change) and a "use phone compass" button. The button may only simulate the heading in the prototype, but show the
   permission UX.
4. **The person**: their Sun, Moon and Rising (Western) and their Lagna, Rashi and Nakshatra (Vedic), from
   `SkyEngine.person`, highlighted in the experience and explained in plain words.
5. **Object detail**: tapping or focusing a planet or star shows a friendly card. It covers what the object is, where it
   is ("low in the south-west, 29° up"), its sign and degree in the chosen zodiac, and whether it is rising, high or
   below the horizon.
6. **Quality bar**
   - Works at 375 px and 1280 px, with no horizontal page scroll.
   - Light and dark themes (`prefers-color-scheme`).
   - Keyboard reachable, visible focus, labels never rely on colour alone, and the timeline acts as `role="slider"`
     with `aria-valuetext` (date plus age).
   - Respects `prefers-reduced-motion`.
   - Smooth playback: compute at most one `SkyEngine.frame()` per animation frame (it takes about 1–2 ms). Memoise lanes per visible window.

7. **Play to see your future** (added by the product owner mid-hackathon). A static picture scores zero.
   - A first-time user can play by intuition, with no instructions.
   - Scrubbing or dragging the timeline into the future turns the compass live. The timeline knob is a large,
     direct-manipulation control with momentum, snaps to days, and clearly separates "you are here" from "future".
   - One-tap jumps: Today, my next birthday, age 30/40/50, "this time next year", and a date picker.
   - One big Play button, with speed controls.
   - Tapping a planet shows where it will be on that future date.

8. **Highlight the zodiac sign in focus** (added by the product owner after round 1). All entries missed this.
   - By default, highlight the person's own sign: the Sun sign (Libra) with the tropical zodiac, and the Rashi/Moon
     sign (Pisces) with the sidereal zodiac. Also show the Lagna/Rising sign, distinguished (e.g. an outline vs a fill).
   - The highlight appears on the sky compass's ecliptic (that sign's arc, glowing or thicker, with its name) and on the
     astrolabe ring (that segment filled), and it moves with the sky as time plays.
   - A one-tap sign picker (12 signs) changes the focused sign.
   - Show which planets are in the focused sign at the selected moment (e.g. "In Libra now: Mars, Venus").
   - Mark on the timeline lanes when planets are in the focused sign, with a one-tap "next time Jupiter enters my sign" jump.
   - Never rely on colour alone: use a label, outline or pattern too.
   - **Show how the focused sign is affected** at the selected moment:
     - *Occupying:* planets in the sign.
     - *Vedic aspects (drishti), counted inclusively from the planet's sign:* every planet aspects the 7th sign. Mars
       also aspects the 4th and 8th; Jupiter the 5th and 9th; Saturn the 3rd and 10th; Rahu/Ketu the 5th and 9th.
     - *Western sign aspects:* same sign = conjunction; 3rd/11th = sextile; 4th/10th = square; 5th/9th = trine; 7th =
       opposition.
     - Draw the influences on the compass and astrolabe as lines or arrows from each planet to the highlighted sign:
       solid for occupying, dashed for aspecting.
     - Add a plain-language "How Libra is affected right now" card. Label each influence supportive or challenging
       (traditional rule: Jupiter and Venus supportive; Saturn, Mars, Rahu and Ketu challenging; the Sun, Moon and
       Mercury mixed; trine and sextile soften, square and opposition sharpen), and finish with an overall tone
       (supportive / mixed / challenging) shown with a label and pattern, not colour alone.
     - Update it live while scrubbing or playing, so the user can find future periods when their sign is supported.

## Judging (100 points)
"Understandable in 10 seconds" and "Timeline UX" are judged primarily on must-have 7.

| Criterion | Points |
|---|---|
| Understandable in 10 seconds (onboarding, hierarchy, plain language) | 25 |
| Delight & visual craft (atmosphere, typography, motion, coherence; not a generic template) | 25 |
| Timeline UX (zoom/pan/step/play feel, reaching a specific day and hour, age readout, lanes) | 20 |
| Compass clarity (legible, uncluttered, accurate, rotation feels right) | 15 |
| Accessibility & responsive (keyboard, contrast, 375 px, reduced motion) | 10 |
| Code quality of the prototype (structured, no console errors) | 5 |

## The engine (real calculations, use it; don't fake data)
Load `<script src="../sky-engine.js"></script>`, which defines `window.SkyEngine` for Fixture A (born 1998-10-05 16:00 in
Karachi). It is built from the app's real `src/astro` code.

```js
SkyEngine.birthMs, SkyEngine.zone, SkyEngine.place, SkyEngine.person, SkyEngine.bounds // {minMs, maxMs}
SkyEngine.zoomLevels // [{id:'100y', spanMs}, …, {id:'1h', spanMs}]
SkyEngine.MS // {minute, hour, day, week, month, year} in ms
SkyEngine.frame(ms, { zodiac: 'sidereal' | 'tropical', eclipticStepDeg: 5 })
//   → { twilight, sunAltitude, moon:{phaseAngle, illuminated}, ascendant:{tropical, horizon:{azimuth, altitude}},
//       midheaven:{tropical}, ayanamsa, bodies:[{id, azimuth, altitude, tropical, sidereal, sign, degreeInSign, nakshatra}],
//       stars:[{id, name, mag, bright, yogataraOf, azimuth, altitude}],
//       ecliptic:{ points:[{longitude, position:{azimuth, altitude}}], boundaries:[{sign, position:{azimuth, altitude}}] } }
SkyEngine.age(ms)          // → {years, months, days, totalDays}
SkyEngine.transits(ms)     // → {western:[{id, sign, degree, natalHouse}], vedic:[{id, sign, degree, houseFromLagna, houseFromMoon}]}
SkyEngine.lanes(body, startMs, endMs, samples, 'sidereal' | 'tropical') // → [{startMs, endMs, sign, signIndex}]
SkyEngine.laneResolvable(body, msPerSample) // → boolean
SkyEngine.ticks({ startMs, spanMs }, widthPx) // → { major:[{t, label}], minor:[t] }
```
Body ids: Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune, Pluto, Rahu, Ketu. Azimuth is clockwise from
north, and altitude is in degrees (negative means below the horizon). Longitudes in the astrolabe use `tropical` or
`sidereal` per the toggle; the ASC longitude is `frame.ascendant.tropical`, minus `frame.ayanamsa` for sidereal.
The current (to-be-replaced) design is in `current-compass.png` and `current-astrolabe.png`.

## Deliverable
- A folder `docs/design/hackathon/<team>/` with an `index.html` that opens from `file://` with no build step. Use
  inline or adjacent CSS/JS. Google Fonts are allowed, and no other external scripts.
- At the top of the page, a **pitch panel**: concept name, a 5–8 bullet rationale, and how each judging criterion is met.
- Verify it yourself in headless Chromium at 1280 and 375 px, with no console errors and no horizontal scroll at 375. Put
  any check scripts **outside** the repo. Playwright is at
  `/Users/shakirfattani/kaam/playground/zodiac-sign-visualier/node_modules/@playwright/test/index.mjs`.
- Do **not** touch anything outside your team folder. Do not commit. Other teams and engineers share the checkout.
