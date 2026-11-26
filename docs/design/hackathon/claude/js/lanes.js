/* Planet-lane cache and life moments.
   Lanes are memoised per body for a padded window around the visible one, so panning reuses them;
   recomputation is spread across animation frames under a time budget. */
(function (NS) {
  'use strict';
  const U = NS.util;
  const E = U.E;
  const PX_PER_SAMPLE = 2.5;

  function createLaneCache() {
    let entries = new Map();

    const targetMsPerSample = (view, widthPx) => view.spanMs / Math.max(40, widthPx / PX_PER_SAMPLE);

    function isValid(entry, view, widthPx, zodiac) {
      if (!entry || entry.zodiac !== zodiac) return false;
      const v0 = Math.max(view.startMs, E.bounds.minMs);
      const v1 = Math.min(view.startMs + view.spanMs, E.bounds.maxMs);
      const span = entry.end - entry.start;
      return entry.start <= v0 && entry.end >= v1 && span <= view.spanMs * 5 && entry.msPerSample <= targetMsPerSample(view, widthPx) * 1.6;
    }

    function compute(body, view, widthPx, zodiac) {
      const start = Math.max(E.bounds.minMs, view.startMs - view.spanMs);
      const end = Math.min(E.bounds.maxMs, view.startMs + view.spanMs * 2);
      if (end <= start) return null;
      const target = targetMsPerSample(view, widthPx);
      const samples = Math.round(U.clamp((end - start) / target, 24, 900));
      const segs = E.lanes(body, start, end, samples, zodiac);
      return { zodiac, start, end, msPerSample: (end - start) / samples, segs };
    }

    return {
      /** Is this body drawable at the current zoom? */
      resolvable: (body, view, widthPx) => E.laneResolvable(body, targetMsPerSample(view, widthPx)),
      get: (body) => entries.get(body) || null,
      /** Refresh stale lanes within a time budget. Returns true if anything changed. */
      pump(view, widthPx, zodiac, budgetMs) {
        const t0 = performance.now();
        let changed = false;
        for (const body of U.BODY_IDS) {
          if (!E.laneResolvable(body, targetMsPerSample(view, widthPx))) continue;
          if (isValid(entries.get(body), view, widthPx, zodiac)) continue;
          const entry = compute(body, view, widthPx, zodiac);
          const next = new Map(entries);
          if (entry) next.set(body, entry); else next.delete(body);
          entries = next;
          changed = true;
          if (performance.now() - t0 > budgetMs) break;
        }
        return changed;
      },
      isComplete(view, widthPx, zodiac) {
        return U.BODY_IDS.every((b) => !E.laneResolvable(b, targetMsPerSample(view, widthPx)) || isValid(entries.get(b), view, widthPx, zodiac));
      },
      clear() { entries = new Map(); },
    };
  }

  /** First time each slow planet comes back to its birth sign (a "return"). */
  function findReturns(body, zodiac, natalSignIndex, periodYears) {
    const segs = E.lanes(body, E.bounds.minMs, E.bounds.maxMs, 1200, zodiac);
    const out = [];
    let left = false;
    let last = -Infinity;
    for (let i = 1; i < segs.length; i += 1) {
      const s = segs[i];
      if (s.signIndex !== natalSignIndex) { left = true; continue; }
      if (!left || s.startMs - last < periodYears * 0.6 * E.MS.year) continue;
      const fine = E.lanes(body, s.startMs - 45 * E.MS.day, Math.min(E.bounds.maxMs, s.startMs + 45 * E.MS.day), 180, zodiac);
      const hit = fine.find((f) => f.signIndex === natalSignIndex && f.startMs > s.startMs - 46 * E.MS.day);
      const t = hit ? hit.startMs : s.startMs;
      out.push(t);
      last = t;
      left = false;
    }
    return out;
  }

  function nextBirthday(nowMs) {
    const b = U.zonedParts(E.birthMs);
    const now = U.zonedParts(nowMs);
    let t = U.zonedToMs(now.y, b.m, b.d, b.h, b.mi);
    if (t <= nowMs) t = U.zonedToMs(now.y + 1, b.m, b.d, b.h, b.mi);
    return t;
  }

  /** Life moments for chips and pins. Pure: depends only on zodiac, natal signs and "now". */
  function lifeMoments(zodiac, natal, nowMs) {
    const ordinal = (n) => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
    const ageAt = (t) => E.age(t).years;
    const yearOf = (t) => U.zonedParts(t).y;
    const b = U.zonedParts(E.birthMs);
    const now = U.clamp(nowMs, E.bounds.minMs, E.bounds.maxMs);
    const n = U.zonedParts(now);
    const list = [
      { id: 'today', ms: now, label: 'Today', sub: 'you are here', glyph: '●', kind: 'today', tier: 1, desc: 'Right now' },
      { id: 'birth', ms: E.birthMs, label: 'Birth', sub: String(b.y), glyph: '✦', kind: 'birth', tier: 2, desc: 'The moment you were born' },
    ];
    const nextYear = U.zonedToMs(n.y + 1, n.m, n.d, n.h, n.mi);
    if (nextYear <= E.bounds.maxMs) list.push({ id: 'nextyear', ms: nextYear, label: 'This time next year', sub: String(n.y + 1), glyph: '↻', kind: 'future', tier: 1, desc: 'Exactly one year from now' });
    const nb = nextBirthday(now);
    if (nb <= E.bounds.maxMs) list.push({ id: 'bday', ms: nb, label: 'Next birthday', sub: `turning ${ageAt(nb)}`, glyph: '✧', kind: 'birthday', tier: 1, desc: 'Your next birthday, at the hour you were born' });
    [30, 40, 50].forEach((a) => {
      const t = U.zonedToMs(b.y + a, b.m, b.d, b.h, b.mi);
      if (t <= E.bounds.maxMs) list.push({ id: `age${a}`, ms: t, label: `Age ${a}`, sub: String(yearOf(t)), glyph: '✧', kind: 'age', tier: 1, desc: `Your ${ordinal(a)} birthday` });
    });
    findReturns('Saturn', zodiac, natal.Saturn, 29.46).forEach((t, i) => list.push({
      id: `sat${i}`, ms: t, label: `${ordinal(i + 1)} Saturn return`, sub: `age ${ageAt(t)}`, glyph: '♄', kind: 'saturn', tier: 2,
      desc: `Saturn is back in its birth sign, ${U.SIGNS[natal.Saturn].name}`,
    }));
    findReturns('Jupiter', zodiac, natal.Jupiter, 11.86).forEach((t, i) => list.push({
      id: `jup${i}`, ms: t, label: `${ordinal(i + 1)} Jupiter return`, sub: `age ${ageAt(t)}`, glyph: '♃', kind: 'jupiter', tier: i < 3 ? 2 : 3, minor: i >= 3,
      desc: `Jupiter is back in its birth sign, ${U.SIGNS[natal.Jupiter].name}`,
    }));
    return list.sort((a, c) => a.ms - c.ms);
  }

  NS.createLaneCache = createLaneCache;
  NS.lifeMoments = lifeMoments;
})(window.HYS = window.HYS || {});
