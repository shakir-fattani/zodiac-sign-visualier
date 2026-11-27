# Hackathon results (2026-11-27)

**Winner (chosen by the product owner): Team Claude, "The Hundred-Year Sky"** (`claude/`)

Every entry was tested in headless Chromium at 1280 and 375 px, in light and dark. The tests clicked every jump chip,
stepped the timeline with the keyboard, played, tapped a planet, and compared the Jupiter ingress dates with
`SkyEngine.lanes`. No entry had console errors or horizontal scroll at 375 px.

| Team (model) | Concept | Score | Notes |
|---|---|---|---|
| Claude (Opus 5.5) | The Hundred-Year Sky | **91** | The app is on the first screen. Jupiter ingresses are exact (28 Mar 2034 sidereal Pisces, 24 Aug 2028 tropical Libra). The Play + life bar stays pinned on mobile. **Bug:** age jumps land minutes early ("29 y 11 m 29 d"). |
| Grok (Grok 4.7) | Ahead | 76 | Every jump is exact, with a big "You are here" and Play. The pitch block sits above the app, the compass is small, the ecliptic band is drawn outside the disc, and the timeline is below the fold. |
| Gemini (Gemini 4 Argon) | Aether & Astrolabe | 75 | Every jump is exact. The first screen is a wall of pitch text, with the app below the fold. Its ingress is 2 days off. |
| Cursor (Composer 2.5) | Horizon Thread | 57 | Age 30/40/50 all jump to age 100, and "Today" lands on the previous day. The compass is squeezed, and its ingress is 13 days off. |

Ideas worth keeping from the other entries: Grok's exact jump landing and its "You are here" headline scale, Gemini's
"My natal sign" reset chip, and Cursor's plain bulleted "How Pisces is affected" list.

Rounds: 1 (base brief) → 2 (must-have 7: play to see your future) → 3 (must-have 8: focused sign and how it is affected).
The judge's scores were given by a Claude model. The bug and accuracy checks are objective.
