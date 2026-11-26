/* Sign focus, aspects, influence copy — Horizon Thread */
window.SignFocus = (function () {
  const SIGN_NAMES = [
    'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
    'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
  ];

  const WESTERN_LABEL = {
    conj: 'conjunction',
    sext: 'sextile',
    square: 'square',
    trine: 'trine',
    opp: 'opposition',
  };

  function parseSignIndex(str) {
    if (!str) return 0;
    const name = String(str).trim().split(/\s+/)[0];
    const i = SIGN_NAMES.indexOf(name);
    return i >= 0 ? i : 0;
  }

  function vedicAspectedSigns(planetId, fromSign) {
    const set = new Set([(fromSign + 6) % 12]);
    if (planetId === 'Mars') {
      set.add((fromSign + 3) % 12);
      set.add((fromSign + 7) % 12);
    } else if (planetId === 'Jupiter') {
      set.add((fromSign + 4) % 12);
      set.add((fromSign + 8) % 12);
    } else if (planetId === 'Saturn') {
      set.add((fromSign + 2) % 12);
      set.add((fromSign + 9) % 12);
    } else if (planetId === 'Rahu' || planetId === 'Ketu') {
      set.add((fromSign + 4) % 12);
      set.add((fromSign + 8) % 12);
    }
    return set;
  }

  function westernAspect(fromSign, toSign) {
    const d = (toSign - fromSign + 12) % 12;
    if (d === 0) return 'conj';
    if (d === 2 || d === 10) return 'sext';
    if (d === 3 || d === 9) return 'square';
    if (d === 4 || d === 8) return 'trine';
    if (d === 6) return 'opp';
    return null;
  }

  function planetNature(id) {
    if (id === 'Jupiter' || id === 'Venus') return 'supportive';
    if (id === 'Saturn' || id === 'Mars' || id === 'Rahu' || id === 'Ketu') return 'challenging';
    return 'mixed';
  }

  function toneFromAspect(base, aspect) {
    if (aspect === 'trine' || aspect === 'sext') {
      if (base === 'challenging') return 'mixed';
      return 'supportive';
    }
    if (aspect === 'square' || aspect === 'opp') {
      if (base === 'supportive') return 'mixed';
      return 'challenging';
    }
    return base;
  }

  function analyseInfluences(bodies, focusSign) {
    const occupying = [];
    const aspects = [];

    bodies.forEach((b) => {
      const pSign = SIGN_NAMES.indexOf(b.sign);
      if (pSign < 0) return;
      if (pSign === focusSign) {
        occupying.push({
          id: b.id,
          kind: 'occupy',
          western: 'conjunction',
          vedic: 'in sign',
          tone: planetNature(b.id),
        });
        return;
      }
      const w = westernAspect(pSign, focusSign);
      const v = vedicAspectedSigns(b.id, pSign).has(focusSign);
      if (!w && !v) return;
      let tone = planetNature(b.id);
      if (w) tone = toneFromAspect(tone, WESTERN_LABEL[w]);
      aspects.push({
        id: b.id,
        kind: 'aspect',
        western: w ? WESTERN_LABEL[w] : null,
        vedic: v ? 'drishti' : null,
        tone,
      });
    });

    const all = [...occupying, ...aspects];
    let score = 0;
    all.forEach((x) => {
      if (x.tone === 'supportive') score += 1;
      else if (x.tone === 'challenging') score -= 1;
    });
    const overall = score > 0 ? 'supportive' : score < 0 ? 'challenging' : 'mixed';

    return { occupying, aspects, all, overall };
  }

  function copyForSign(signName, data) {
    const lines = data.all.map((inf) => {
      const link =
        inf.kind === 'occupy'
          ? 'sitting in this sign'
          : [inf.vedic, inf.western].filter(Boolean).join(' + ');
      const tone =
        inf.tone === 'supportive' ? 'supportive' : inf.tone === 'challenging' ? 'challenging' : 'mixed';
      return `${inf.id}: ${link} (${tone})`;
    });
    const toneWord =
      data.overall === 'supportive'
        ? 'Mostly supportive'
        : data.overall === 'challenging'
          ? 'Mostly challenging'
          : 'Mixed influences';
    return { lines, toneWord, overall: data.overall };
  }

  return {
    SIGN_NAMES,
    parseSignIndex,
    analyseInfluences,
    copyForSign,
    vedicAspectedSigns,
    westernAspect,
  };
})();