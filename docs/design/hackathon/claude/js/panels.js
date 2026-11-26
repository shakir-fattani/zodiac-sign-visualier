/* DOM panels: time readout, plain-language notes, sky signature, object card, chips. Text only, no innerHTML. */
(function (NS) {
  'use strict';
  const U = NS.util;
  const E = U.E;

  const binds = {};
  document.querySelectorAll('[data-bind]').forEach((n) => { (binds[n.dataset.bind] = binds[n.dataset.bind] || []).push(n); });
  function bind(name, text) {
    (binds[name] || []).forEach((n) => { if (n.textContent !== text) n.textContent = text; });
  }
  function h(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  const ordinal = (n) => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };

  /* ── relative time: "in 3 years, 2 months" / "26 years ago" ─────── */
  function relParts(ms, nowMs) {
    const abs = Math.abs(ms - nowMs);
    const days = abs / E.MS.day;
    const years = Math.floor(days / 365.2425);
    const months = Math.floor((days - years * 365.2425) / 30.4369);
    const d = Math.floor(days - years * 365.2425 - months * 30.4369);
    return { future: ms > nowMs, abs, days, years, months, d, hours: Math.round(abs / E.MS.hour) };
  }
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  function relativeLong(ms, nowMs) {
    const r = relParts(ms, nowMs);
    if (r.abs < 30 * E.MS.minute) return 'Right now · you are here';
    let body;
    if (r.days < 1) body = plural(Math.max(1, r.hours), 'hour');
    else if (r.days < 31) body = plural(Math.round(r.days), 'day');
    else if (r.years === 0) body = `${plural(r.months, 'month')}${r.d ? `, ${plural(r.d, 'day')}` : ''}`;
    else body = `${plural(r.years, 'year')}${r.months ? `, ${plural(r.months, 'month')}` : ''}`;
    return r.future ? `${body} from now · your future` : `${body} ago`;
  }
  function relativeShort(ms, nowMs) {
    const r = relParts(ms, nowMs);
    if (r.abs < 30 * E.MS.minute) return 'now';
    let body;
    if (r.days < 1) body = `${Math.max(1, r.hours)} h`;
    else if (r.days < 31) body = `${Math.round(r.days)} d`;
    else if (r.years === 0) body = `${r.months} mo`;
    else body = `${r.years} y${r.months ? ` ${r.months} mo` : ''}`;
    return r.future ? `in ${body}` : `${body} ago`;
  }

  /* ── readout ─────────────────────────────────────────────────── */
  function captionFor(ms, age, moments, nowMs) {
    if (Math.abs(ms - E.birthMs) < E.MS.minute) return 'The moment you were born';
    const p = U.zonedParts(ms), n = U.zonedParts(nowMs), b = U.zonedParts(E.birthMs);
    if (p.y === n.y && p.m === n.m && p.d === n.d) return 'Today · you are here';
    const near = moments.find((m) => m.kind !== 'today' && m.kind !== 'birth' && Math.abs(m.ms - ms) < E.MS.hour * 12);
    if (near) return near.label;
    if (p.m === b.m && p.d === b.d) return age.years === 0 ? 'Your birthday' : `Your ${ordinal(age.years)} birthday`;
    if (ms < E.birthMs + E.MS.day) return 'Your first day';
    return ms > nowMs ? `Your future · ${ordinal(age.years + 1)} year of life` : `Your past · ${ordinal(age.years + 1)} year of life`;
  }

  function notesFor(frame, person) {
    const sid = (id) => U.SIGNS[Math.floor(U.norm360(frame.bodies.find((b) => b.id === id).sidereal) / 30)].name;
    const trop = (id) => U.SIGNS[Math.floor(U.norm360(frame.bodies.find((b) => b.id === id).tropical) / 30)].name;
    const notes = [];
    if (sid('Moon') === person.rashi) notes.push(`The Moon is passing through your Rashi, ${person.rashi}. That happens for about 2½ days every month.`);
    if (trop('Sun') === person.sunWest) notes.push(`The Sun is in your Western Sun sign, ${person.sunWest}. It's birthday season.`);
    const satIdx = U.SIGN_INDEX[sid('Saturn')], moonIdx = U.SIGN_INDEX[person.rashi];
    const rel = (satIdx - moonIdx + 12) % 12;
    if (rel === 11 || rel === 0 || rel === 1) notes.push(`Saturn is in ${sid('Saturn')}, next to your Moon sign. Vedic astrology calls this 7½-year stretch Sade Sati.`);
    if (sid('Jupiter') === person.natalSid.Jupiter) notes.push(`Jupiter is back in ${person.natalSid.Jupiter}, the sign it was in when you were born (a Jupiter return).`);
    if (sid('Saturn') === person.natalSid.Saturn) notes.push(`Saturn is back in ${person.natalSid.Saturn}, its birth sign. This is your Saturn return.`);
    const p = frame.moon.phaseAngle;
    notes.push(`${U.moonPhaseName(p)}, ${Math.round(frame.moon.illuminated * 100)}% lit. ${sid('Moon') === trop('Moon') ? `Moon in ${sid('Moon')}` : `Moon in ${trop('Moon')} (Western) / ${sid('Moon')} (Vedic)`}.`);
    return notes[0];
  }

  function updateReadout(st, frame, age, moments, nowMs, person) {
    bind('dateText', U.dateText(st.ms));
    bind('timeText', U.time12(st.ms));
    bind('shortWhen', `${U.dateShort(st.ms)} · ${U.time12(st.ms)}`);
    bind('relative', relativeLong(st.ms, nowMs));
    bind('relShort', `age ${age.years} · ${relativeShort(st.ms, nowMs)}`);
    document.body.classList.toggle('is-future', st.ms > nowMs + 30 * E.MS.minute);
    bind('ageY', String(age.years));
    bind('ageM', String(age.months));
    bind('ageD', String(age.days));
    bind('ageTotal', age.totalDays.toLocaleString('en-GB'));
    bind('caption', captionFor(st.ms, age, moments, nowMs));
    bind('skyState', `${U.TWILIGHT_WORDS[frame.twilight] || frame.twilight} · ☽${U.VS} ${Math.round(frame.moon.illuminated * 100)}%`);
    bind('note', notesFor(frame, person));
    bind('facing', `Facing ${U.dir8Short(st.heading)} ${Math.round(U.norm360(st.heading))}°`);
    document.documentElement.style.setProperty('--sky-zenith', U.skyColors(frame.sunAltitude).zenith);
  }

  /* ── object card ─────────────────────────────────────────────── */
  const card = document.getElementById('card');
  const cardEls = {
    glyph: document.getElementById('card-glyph'), when: document.getElementById('card-when'), kind: document.getElementById('card-kind'), title: document.getElementById('card-title'),
    where: document.getElementById('card-where'), facts: document.getElementById('card-facts'), blurb: document.getElementById('card-blurb'),
  };
  let lastFactsKey = '';

  function brightnessWords(mag) {
    if (mag < 0.5) return 'One of the brightest stars in the whole sky';
    if (mag < 1.5) return 'A bright star, easy to see from a city';
    if (mag < 2.5) return 'Visible to the naked eye from a dark place';
    return 'A faint star, best seen far from city lights';
  }

  function setFacts(rows) {
    const key = JSON.stringify(rows);
    if (key === lastFactsKey) return;
    lastFactsKey = key;
    const frag = document.createDocumentFragment();
    rows.forEach(([dt, dd]) => {
      const wrap = h('div', 'fact');
      wrap.append(h('dt', null, dt), h('dd', null, dd));
      frag.appendChild(wrap);
    });
    cardEls.facts.replaceChildren(frag);
  }
  const setT = (n, t) => { if (n.textContent !== t) n.textContent = t; };

  function cardContent(sel, frame, st, natal) {
    const zLabel = st.zodiac === 'sidereal' ? 'sidereal · Vedic' : 'tropical · Western';
    if (sel.kind === 'body') {
      const b = frame.bodies.find((x) => x.id === sel.id);
      const m = U.motionState(b.azimuth, b.altitude);
      const natalLon = (st.zodiac === 'sidereal' ? natal.sidereal : natal.tropical)[b.id];
      const rows = [
        ['Now', `${m.label} · ${m.sub}`],
        ['Sign', `${U.SIGNS[U.SIGN_INDEX[b.sign]].glyph}${U.VS} ${b.sign} ${U.degMin(b.degreeInSign)} (${zLabel})`],
        ['Nakshatra', b.nakshatra],
        ['At your birth', `${U.SIGNS[Math.floor(natalLon / 30)].name} ${U.degMin(natalLon % 30)}`],
      ];
      return { glyph: U.BODIES[b.id].glyph + U.VS, color: U.BODIES[b.id].color, kind: U.BODIES[b.id].kind, title: b.id, where: U.wherePhrase(b.azimuth, b.altitude), rows, blurb: U.BODIES[b.id].blurb, state: m.id };
    }
    if (sel.kind === 'star') {
      const s = frame.stars.find((x) => x.id === sel.id);
      if (!s) return null;
      const m = U.motionState(s.azimuth, s.altitude);
      const rows = [['Now', `${m.label} · ${m.sub}`], ['Brightness', `${brightnessWords(s.mag)} (magnitude ${s.mag.toFixed(1)})`]];
      let blurb = 'A star far beyond the solar system. Stars keep the same pattern with each other, so they rise and set together while the planets wander past them.';
      if (s.yogataraOf !== null) {
        const n = s.yogataraOf + 1;
        rows.push(['Yogatara', `Nakshatra ${n}: ${U.NAKSHATRAS[s.yogataraOf]}`]);
        blurb = `In Vedic astronomy, ${s.name} is the yogatara ("junction star") of the ${ordinal(n)} nakshatra, ${U.NAKSHATRAS[s.yogataraOf]}. It is the star that marks that lunar mansion in the sky. The number next to it on the compass is the nakshatra number.`;
      }
      return { glyph: '✦', color: '#f4efe0', kind: s.yogataraOf !== null ? 'Star · yogatara' : 'Bright star', title: s.name, where: U.wherePhrase(s.azimuth, s.altitude), rows, blurb, state: m.id };
    }
    if (sel.id === 'ASC') {
      const ayan = frame.ayanamsa;
      const lon = st.zodiac === 'sidereal' ? U.norm360(frame.ascendant.tropical - ayan) : U.norm360(frame.ascendant.tropical);
      const sign = U.SIGNS[Math.floor(lon / 30)];
      const nat = st.zodiac === 'sidereal' ? natal.sidereal.ASC : natal.tropical.ASC;
      return {
        glyph: 'AC', color: '#e0b45c', kind: st.zodiac === 'sidereal' ? 'Ascendant · Lagna' : 'Ascendant · Rising sign', title: `${sign.name} rising`,
        where: `On the eastern horizon, toward the ${U.dir8(frame.ascendant.horizon.azimuth)}`,
        rows: [['Degree', `${sign.glyph}${U.VS} ${sign.name} ${U.degMin(lon % 30)} (${zLabel})`], ['At your birth', `${U.SIGNS[Math.floor(nat / 30)].name} ${U.degMin(nat % 30)}`]],
        blurb: 'The point of the zodiac coming up over the eastern horizon right now. It moves on to the next sign about every two hours, so the one at your birth minute (your Rising, or Lagna in Vedic astrology) is very personal.', state: 'rising',
      };
    }
    const mc = st.zodiac === 'sidereal' ? U.norm360(frame.midheaven.tropical - frame.ayanamsa) : U.norm360(frame.midheaven.tropical);
    const s = U.SIGNS[Math.floor(mc / 30)];
    return {
      glyph: 'MC', color: '#8fa6ff', kind: 'Midheaven', title: `${s.name} at the top`, where: 'The highest point of the zodiac in the sky, toward the south from Karachi',
      rows: [['Degree', `${s.glyph}${U.VS} ${s.name} ${U.degMin(mc % 30)} (${zLabel})`]],
      blurb: 'The Midheaven is where the Sun\'s path crosses the meridian overhead. In a birth chart it is linked with career and how the world sees you.', state: 'high',
    };
  }

  function updateCard(sel, frame, st, natal, nowMs) {
    if (!sel) { if (!card.hidden) card.hidden = true; return; }
    const c = cardContent(sel, frame, st, natal);
    if (!c) { card.hidden = true; return; }
    card.hidden = false;
    setT(cardEls.glyph, c.glyph);
    cardEls.glyph.style.setProperty('--glyph-bg', c.color);
    cardEls.glyph.style.color = U.inkFor(c.color);
    setT(cardEls.kind, c.kind);
    setT(cardEls.title, c.title);
    setT(cardEls.when, `${st.ms > nowMs + 30 * E.MS.minute ? 'In your future: ' : ''}${U.dateText(st.ms)}, ${U.time12(st.ms)} · ${relativeShort(st.ms, nowMs)}`);
    setT(cardEls.where, c.where);
    card.dataset.state = c.state;
    setFacts(c.rows);
    setT(cardEls.blurb, c.blurb);
  }

  /* ── signature ───────────────────────────────────────────────── */
  function buildSignature(root, person, natalInfo, onPick, onHover) {
    const cols = [
      { title: 'Western', sub: 'tropical zodiac', zodiac: 'tropical', items: [
        { key: 'Sun', label: 'Sun sign', value: person.western.sun, glyph: '☉', target: 'Sun', text: 'Where the Sun was when you were born. This is what people mean when they ask "what\'s your sign?"' },
        { key: 'Moon', label: 'Moon sign', value: person.western.moon, glyph: '☽', target: 'Moon', text: 'Where the Moon was. Western astrology reads it as your emotional side.' },
        { key: 'Rising', label: 'Rising', value: person.western.rising, glyph: '↑', target: 'ASC', text: 'The sign coming up in the east at your birth minute. It changes every two hours or so, which makes it very personal.' },
      ] },
      { title: 'Vedic', sub: 'sidereal · Lahiri', zodiac: 'sidereal', items: [
        { key: 'Lagna', label: 'Lagna', value: person.vedic.lagna, glyph: '↑', target: 'ASC', text: 'The Vedic rising sign, measured against the fixed stars. The houses of your chart start from it.' },
        { key: 'Rashi', label: 'Rashi', value: person.vedic.rashi, glyph: '☽', target: 'Moon', text: 'Your Vedic Moon sign. Indian horoscopes are usually read from it.' },
        { key: 'Nakshatra', label: 'Nakshatra', value: person.vedic.nakshatra, glyph: '✦', target: 'Moon', text: 'The lunar mansion the Moon was in, one of 27. The pada tells you which quarter of it.' },
      ] },
    ];
    const frag = document.createDocumentFragment();
    cols.forEach((col) => {
      const sec = h('div', 'sig-col');
      const head = h('p', 'sig-col__head');
      head.append(h('span', 'sig-col__title', col.title), h('span', 'sig-col__sub', col.sub));
      sec.appendChild(head);
      const list = h('ul', 'sig-list');
      col.items.forEach((it) => {
        const li = h('li');
        const btn = h('button', 'sig-item');
        btn.type = 'button';
        const sign = U.signName(it.value);
        const sg = U.SIGNS[U.SIGN_INDEX[sign]];
        const glyph = h('span', 'sig-item__glyph', it.glyph + U.VS);
        const body = h('span', 'sig-item__body');
        const top = h('span', 'sig-item__top');
        top.append(h('span', 'sig-item__label', it.label), h('span', 'sig-item__value', `${sg ? sg.glyph + U.VS + ' ' : ''}${it.value}`));
        body.append(top, h('span', 'sig-item__text', it.text));
        btn.append(glyph, body);
        btn.setAttribute('aria-label', `${col.title} ${it.label}: ${it.value}. ${it.text} Show it in the sky.`);
        btn.addEventListener('click', () => onPick(it.target, col.zodiac));
        btn.addEventListener('pointerenter', () => onHover([it.target]));
        btn.addEventListener('pointerleave', () => onHover(null));
        btn.addEventListener('focus', () => onHover([it.target]));
        btn.addEventListener('blur', () => onHover(null));
        li.appendChild(btn);
        list.appendChild(li);
      });
      sec.appendChild(list);
      frag.appendChild(sec);
    });
    const why = h('p', 'sig-why', `Why two answers? The Western zodiac is tied to the seasons and the Vedic one to the stars. They were ${natalInfo.ayanamsa.toFixed(1)}° apart when you were born, so your Sun is ${natalInfo.sunWest} in one and ${natalInfo.sunVedic} in the other.`);
    root.replaceChildren(frag, why);
  }

  /* ── chips ───────────────────────────────────────────────────── */
  function momentChip(m, onJump, nowMs) {
    const b = h('button', `moment moment--${m.kind}${m.ms > nowMs + E.MS.hour ? ' is-future' : ''}`);
    b.type = 'button';
    b.dataset.id = m.id;
    const text = h('span', 'moment__text');
    text.append(h('span', 'moment__label', m.label), h('span', 'moment__sub', m.sub || ''));
    b.append(h('span', 'moment__glyph', m.glyph + U.VS), text);
    b.title = `${m.desc}: ${U.dateShort(m.ms)}`;
    b.setAttribute('aria-label', `${m.label}: ${U.dateLong(m.ms)}`);
    b.addEventListener('click', () => onJump(m));
    return b;
  }
  function buildMoments(primaryRoot, moreRoot, moments, onJump, onPickDate, nowMs) {
    const primary = moments.filter((m) => m.tier === 1);
    const order = ['today', 'nextyear', 'bday', 'age30', 'age40', 'age50'];
    primary.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    const pick = h('button', 'moment moment--pick');
    pick.type = 'button';
    pick.id = 'pick-date';
    pick.setAttribute('aria-expanded', 'false');
    pick.setAttribute('aria-controls', 'goto');
    const pt = h('span', 'moment__text');
    pt.append(h('span', 'moment__label', 'Pick a date'), h('span', 'moment__sub', 'any day, any hour'));
    pick.append(h('span', 'moment__glyph', '▦'), pt);
    pick.addEventListener('click', onPickDate);
    primaryRoot.replaceChildren(...primary.map((m) => momentChip(m, onJump, nowMs)), pick);
    moreRoot.replaceChildren(...moments.filter((m) => m.tier >= 2 && !m.minor).map((m) => momentChip(m, onJump, nowMs)));
  }

  function buildRadios(root, items, current, onPick) {
    root.replaceChildren(...items.map((it) => {
      const b = h('button', 'seg__btn', it.label);
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.dataset.value = it.id;
      if (it.long) b.setAttribute('aria-label', it.long);
      b.setAttribute('aria-checked', String(it.id === current));
      b.tabIndex = it.id === current ? 0 : -1;
      b.addEventListener('click', () => onPick(it.id));
      return b;
    }));
  }
  function syncRadios(root, current, attr) {
    root.querySelectorAll('[role="radio"]').forEach((b) => {
      const on = b.dataset[attr] === current;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    });
  }

  NS.panels = Object.freeze({ relativeShort, relativeLong, updateReadout, updateCard, buildSignature, buildMoments, buildRadios, syncRadios, bind });
})(window.HYS = window.HYS || {});
