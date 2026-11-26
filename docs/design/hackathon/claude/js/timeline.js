/* Lifetime timeline: a big life bar (ages), a calendar track with a gold knob, and planet lanes.
   Touch-first: grab the knob to scrub, grab the tape to drag time under it, flick for momentum,
   tap to jump. Ctrl/⌘ + wheel or pinch zooms around the pointer; plain wheel pans. */
(function (NS) {
  'use strict';
  const U = NS.util;
  const E = U.E;
  const MIN_SPAN = E.MS.hour;
  const MAX_SPAN = E.zoomLevels[0].spanMs;
  const TICK_H = 54;
  const KNOB_Y = 33;
  const KNOB_R = 13;
  const GLYPH_FONT = '"Apple Symbols","Segoe UI Symbol","Noto Sans Symbols 2","DejaVu Sans",sans-serif';
  const UI_FONT = '"Instrument Sans",system-ui,sans-serif';

  /** Keep the visible window inside the life span (with a little breathing room). */
  function clampView(view) {
    const span = U.clamp(view.spanMs, MIN_SPAN, MAX_SPAN);
    const life = E.bounds.maxMs - E.bounds.minMs;
    const pad = span * 0.04;
    if (span + 2 * pad >= life) return { startMs: E.bounds.minMs - (span - life) / 2, spanMs: span };
    return { startMs: U.clamp(view.startMs, E.bounds.minMs - pad, E.bounds.maxMs + pad - span), spanMs: span };
  }

  /** Velocity from the last ~100 ms of pointer samples, in px per second. */
  function velocityOf(samples) {
    const now = performance.now();
    const recent = samples.filter((s) => now - s.t < 110);
    if (recent.length < 2) return 0;
    const a = recent[0], b = recent[recent.length - 1];
    return b.t > a.t ? (b.x - a.x) / ((b.t - a.t) / 1000) : 0;
  }

  function createTimeline(els, deps) {
    const { track, canvas, overview, labels, tip, note, nudge } = els;
    const ctx = canvas.getContext('2d');
    const octx = overview.getContext('2d');
    let W = 600, H = 260, OW = 600, OH = 64, dpr = 1;
    let laneH = 13, laneGap = 4;
    let colors = {};
    let lastKey = '', lastOKey = '';
    let ticksMemo = { key: '', val: null };
    let hatch = null;

    const labelNodes = U.BODY_IDS.map((id) => {
      const d = document.createElement('div');
      d.className = 'lane-label';
      const g = document.createElement('span');
      g.className = 'lane-label__glyph';
      g.textContent = U.BODIES[id].glyph + U.VS;
      const n = document.createElement('span');
      n.className = 'lane-label__name';
      n.textContent = id;
      d.append(g, n);
      labels.appendChild(d);
      return d;
    });

    function readColors() {
      const cs = getComputedStyle(track);
      const v = (name) => cs.getPropertyValue(name).trim();
      colors = {
        ink: v('--ink'), muted: v('--muted'), faint: v('--hairline'), accent: v('--accent'), accent2: v('--accent-2'),
        surface: v('--surface'), surface2: v('--surface-2'), lived: v('--lived'), out: v('--out-of-life'), today: v('--today'),
        knob: v('--knob'), knobInk: v('--knob-ink'), future: v('--future'),
      };
      hatch = makeHatch(colors.accent2);
      lastKey = ''; lastOKey = '';
    }
    function makeHatch(color) {
      const c = document.createElement('canvas');
      c.width = 8; c.height = 8;
      const g = c.getContext('2d');
      g.strokeStyle = color; g.globalAlpha = 0.5; g.lineWidth = 1;
      g.beginPath(); g.moveTo(-2, 10); g.lineTo(10, -2); g.stroke();
      return ctx.createPattern(c, 'repeat');
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(120, track.clientWidth);
      laneH = W < 420 ? 12 : 13;
      laneGap = W < 420 ? 3 : 4;
      H = TICK_H + 6 + U.BODY_IDS.length * (laneH + laneGap) + 4;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      canvas.style.height = H + 'px';
      labels.style.setProperty('--lane-top', TICK_H + 6 + 'px');
      labels.style.setProperty('--lane-h', laneH + 'px');
      labels.style.setProperty('--lane-gap', laneGap + 'px');
      OW = Math.max(120, overview.clientWidth || overview.parentElement.clientWidth);
      overview.width = Math.round(OW * dpr); overview.height = Math.round(OH * dpr);
      overview.style.height = OH + 'px';
      lastKey = ''; lastOKey = '';
    }

    const xOf = (t, view) => (t - view.startMs) / view.spanMs * W;
    const tOf = (x, view) => view.startMs + x / W * view.spanMs;
    const OPAD = 16;
    const oxOf = (t) => OPAD + (t - E.bounds.minMs) / (E.bounds.maxMs - E.bounds.minMs) * (OW - 2 * OPAD);
    const otOf = (x) => E.bounds.minMs + (x - OPAD) / (OW - 2 * OPAD) * (E.bounds.maxMs - E.bounds.minMs);

    function getTicks(view) {
      const key = `${Math.round(view.startMs)}|${Math.round(view.spanMs)}|${W}`;
      if (ticksMemo.key !== key) ticksMemo = { key, val: E.ticks(view, W) };
      return ticksMemo.val;
    }

    function roundRect(c, x, y, w, h, r) {
      c.beginPath();
      c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    }
    const solidHex = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? c : '#888888');

    function drawLane(row, body, view, st, rctx) {
      const y = TICK_H + 6 + row * (laneH + laneGap);
      const resolvable = deps.lanes.resolvable(body, view, W);
      labelNodes[row].classList.toggle('is-hidden', !resolvable);
      if (!resolvable) {
        ctx.fillStyle = colors.muted;
        ctx.globalAlpha = 0.8;
        ctx.font = `italic 10px ${UI_FONT}`;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.fillText(W < 420 ? 'too fast at this zoom' : 'changes sign too fast to draw at this zoom', 8, y + laneH / 2 + 0.5);
        ctx.globalAlpha = 1;
        return false;
      }
      const entry = deps.lanes.get(body);
      ctx.fillStyle = colors.surface2;
      ctx.fillRect(0, y, W, laneH);
      if (!entry || entry.zodiac !== st.zodiac) return true;
      const natal = rctx.natalSigns[st.zodiac][body];
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      for (const s of entry.segs) {
        const x0 = Math.max(0, xOf(s.startMs, view));
        const x1 = Math.min(W, xOf(s.endMs, view));
        if (x1 <= 0 || x0 >= W || x1 - x0 < 0.3) continue;
        const sign = U.SIGNS[s.signIndex];
        const inFocus = s.signIndex === rctx.focusIdx;
        ctx.globalAlpha = inFocus ? 1 : 0.38;
        ctx.fillStyle = sign.color;
        ctx.fillRect(x0, y, Math.max(0.6, x1 - x0 - 0.6), laneH);
        ctx.globalAlpha = 1;
        if (inFocus) {
          // focus marker: a thick bar under the segment plus a ◉ in its label (not colour alone)
          ctx.fillStyle = colors.ink;
          ctx.fillRect(x0, y + laneH, Math.max(1, x1 - x0 - 0.6), Math.min(3, laneGap));
        }
        if (s.signIndex === natal) {
          ctx.strokeStyle = colors.ink;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x0 + 0.75, y + 0.75, Math.max(0.5, x1 - x0 - 2.1), laneH - 1.5);
        }
        const w = x1 - x0;
        if (w > 15) {
          ctx.fillStyle = U.inkFor(sign.color);
          const cx = (x0 + x1) / 2;
          if (w > 84) {
            ctx.font = `600 ${laneH - 3}px ${UI_FONT}`;
            ctx.fillText(`${inFocus ? '◉ ' : ''}${sign.glyph}${U.VS} ${sign.name}${s.signIndex === natal ? ' ★' : ''}`, cx, y + laneH / 2 + 0.5);
          } else {
            if (inFocus && w > 30) { ctx.font = `700 ${laneH - 3}px ${UI_FONT}`; ctx.fillText(`◉ ${sign.glyph}${U.VS}`, cx, y + laneH / 2 + 0.5); continue; }
            ctx.font = `${laneH - 2}px ${GLYPH_FONT}`;
            ctx.fillText(sign.glyph + U.VS, cx, y + laneH / 2 + 0.5);
          }
        }
      }
      ctx.textAlign = 'left';
      return true;
    }

    function drawKnob(xp, st, rctx) {
      // the line through the lanes
      ctx.strokeStyle = colors.knob;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(xp, KNOB_Y); ctx.lineTo(xp, H); ctx.stroke();
      // knob
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2;
      ctx.fillStyle = colors.knob;
      ctx.beginPath(); ctx.arc(xp, KNOB_Y, dragging ? KNOB_R + 3 : KNOB_R, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = colors.knobInk;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (const dx of [-4, 0, 4]) { ctx.moveTo(xp + dx, KNOB_Y - 5); ctx.lineTo(xp + dx, KNOB_Y + 5); }
      ctx.stroke();
      // the label riding on the knob
      const rel = rctx.relative;
      const text = `${U.dateShort(st.ms)} · ${rel}`;
      ctx.font = `700 11px ${UI_FONT}`;
      const tw = ctx.measureText(text).width + 14;
      const right = xp + KNOB_R + 6 + tw < W;
      const bx = right ? xp + KNOB_R + 6 : Math.max(0, xp - KNOB_R - 6 - tw);
      ctx.fillStyle = colors.ink;
      roundRect(ctx, bx, KNOB_Y - 10, tw, 20, 10); ctx.fill();
      ctx.fillStyle = colors.surface;
      ctx.textBaseline = 'middle';
      ctx.fillText(text, bx + 7, KNOB_Y + 0.5);
      return { bx, tw };
    }

    function drawTrack(st, rctx) {
      const view = st.view;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const xb = xOf(E.bounds.minMs, view), xe = xOf(E.bounds.maxMs, view);
      const xn = xOf(rctx.nowMs, view);
      ctx.fillStyle = colors.out;
      if (xb > 0) ctx.fillRect(0, 0, xb, H);
      if (xe < W) ctx.fillRect(xe, 0, W - xe, H);
      // lived vs future, in the knob row
      ctx.fillStyle = colors.lived;
      const l0 = Math.max(0, xb), l1 = U.clamp(xn, 0, W);
      if (l1 > l0) ctx.fillRect(l0, 18, l1 - l0, TICK_H - 18);
      const f0 = U.clamp(xn, 0, W), f1 = U.clamp(xe, 0, W);
      if (f1 > f0) {
        ctx.fillStyle = colors.future; ctx.fillRect(f0, 18, f1 - f0, TICK_H - 18);
        ctx.fillStyle = hatch; ctx.fillRect(f0, 18, f1 - f0, TICK_H - 18);
      }

      const ticks = getTicks(view);
      ctx.strokeStyle = colors.faint;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const t of ticks.minor) { const x = Math.round(xOf(t, view)) + 0.5; ctx.moveTo(x, TICK_H - 6); ctx.lineTo(x, TICK_H); }
      ctx.stroke();
      ctx.font = `500 11px ${UI_FONT}`;
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      for (const t of ticks.major) {
        const x = Math.round(xOf(t.t, view)) + 0.5;
        ctx.strokeStyle = colors.faint;
        ctx.beginPath(); ctx.moveTo(x, 3); ctx.lineTo(x, H); ctx.stroke();
        ctx.fillStyle = colors.muted;
        ctx.fillText(t.label, x + 4, 13);
      }

      let hidden = 0;
      U.BODY_IDS.forEach((b, i) => { if (!drawLane(i, b, view, st, rctx)) hidden += 1; });
      updateNote(hidden, view);
      // veil the future lanes lightly: it hasn't happened yet
      if (f1 > f0) { ctx.globalAlpha = 0.35; ctx.fillStyle = hatch; ctx.fillRect(f0, TICK_H + 6, f1 - f0, H - TICK_H - 6); ctx.globalAlpha = 1; }

      // moment pins
      ctx.font = `12px ${GLYPH_FONT}`;
      ctx.textAlign = 'center';
      for (const m of rctx.moments) {
        if (m.kind === 'today' || m.kind === 'birth') continue;
        const x = xOf(m.ms, view);
        if (x < -10 || x > W + 10) continue;
        ctx.strokeStyle = colors.accent2;
        ctx.setLineDash([2, 3]);
        ctx.beginPath(); ctx.moveTo(x, 44); ctx.lineTo(x, H); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = colors.accent2;
        ctx.fillText(m.glyph + U.VS, x, 50);
      }
      ctx.textAlign = 'left';

      const xp = xOf(st.ms, view);
      const nearNow = Math.abs(xp - xn) < 60;
      vline(xb, colors.accent, 'Birth', false);
      vline(xn, colors.today, 'You are here', nearNow);
      if (f1 - f0 > 120 && xp < f0 + 4) {
        ctx.fillStyle = colors.accent2;
        ctx.font = `700 10px ${UI_FONT}`;
        ctx.textBaseline = 'middle';
        ctx.fillText('YOUR FUTURE  →', f0 + 10, KNOB_Y + 0.5);
      }
      if (nudge) { nudge.style.transform = `translate(${Math.round(U.clamp(xp - 14, 0, Math.max(0, W - nudge.offsetWidth)))}px, 0)`; nudge.classList.toggle('is-off', xp < -2 || xp > W + 2); }
      if (xp >= -2 && xp <= W + 2) drawKnob(xp, st, rctx);
      else edgeArrow(xp < 0);
    }

    function vline(x, color, text, hidePill) {
      if (x < -1 || x > W + 1) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, 16); ctx.lineTo(x, H); ctx.stroke();
      if (hidePill) return;
      ctx.font = `700 10px ${UI_FONT}`;
      const tw = ctx.measureText(text).width + 12;
      const bx = U.clamp(x - tw / 2, 0, W - tw);
      ctx.fillStyle = color;
      roundRect(ctx, bx, 2, tw, 15, 7.5); ctx.fill();
      ctx.fillStyle = U.inkFor(solidHex(color));
      ctx.textBaseline = 'middle';
      ctx.fillText(text, bx + 6, 10);
    }

    function edgeArrow(left) {
      ctx.fillStyle = colors.knob;
      ctx.beginPath();
      if (left) { ctx.moveTo(3, KNOB_Y); ctx.lineTo(15, KNOB_Y - 9); ctx.lineTo(15, KNOB_Y + 9); }
      else { ctx.moveTo(W - 3, KNOB_Y); ctx.lineTo(W - 15, KNOB_Y - 9); ctx.lineTo(W - 15, KNOB_Y + 9); }
      ctx.fill();
    }

    let lastNote = '';
    function updateNote(hidden, view) {
      let text = 'Each lane shows which sign a planet is in. ◉ with an underline marks the sign in focus (others are dimmed); ★ and an outline mark a planet back in its birth sign; the hatched part is your future.';
      if (hidden > 0) {
        const names = U.BODY_IDS.filter((b) => !deps.lanes.resolvable(b, view, W));
        text = `${names.join(', ')} ${names.length === 1 ? 'changes' : 'change'} sign too often to draw at this zoom (zoom in to see ${names.length === 1 ? 'it' : 'them'}). ◉ and an underline mark the sign in focus; ★ and an outline mark a planet back in its birth sign.`;
      }
      if (text !== lastNote) { lastNote = text; note.textContent = text; }
    }

    function drawOverview(st, rctx) {
      const c = octx;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, OW, OH);
      const y0 = 22, bh = 14;
      const xn = oxOf(rctx.nowMs);
      // future
      c.fillStyle = colors.future;
      roundRect(c, OPAD, y0, OW - 2 * OPAD, bh, 7); c.fill();
      c.save(); roundRect(c, OPAD, y0, OW - 2 * OPAD, bh, 7); c.clip();
      c.fillStyle = hatch; c.fillRect(xn, y0, OW - OPAD - xn, bh);
      // lived
      c.fillStyle = colors.accent;
      c.fillRect(OPAD, y0, xn - OPAD, bh);
      c.restore();
      // ages
      const step = OW < 420 ? 25 : 10;
      c.font = `600 10px ${UI_FONT}`;
      c.textBaseline = 'top';
      c.textAlign = 'center';
      for (let a = 0; a <= 100; a += step) {
        const x = oxOf(E.birthMs + a * E.MS.year);
        c.fillStyle = colors.muted;
        c.fillRect(Math.round(x), y0 + bh + 1, 1, 4);
        c.fillText(a === 0 ? 'age 0' : String(a), U.clamp(x, 16, OW - 10), y0 + bh + 7);
      }
      // moments
      c.font = `11px ${GLYPH_FONT}`;
      c.textBaseline = 'alphabetic';
      for (const m of rctx.moments) {
        if (m.kind === 'birth' || m.kind === 'today' || m.minor) continue;
        c.fillStyle = colors.accent2;
        c.fillText(m.glyph + U.VS, oxOf(m.ms), y0 - 4);
      }
      // now
      c.fillStyle = colors.today;
      c.fillRect(Math.round(xn) - 1, y0 - 2, 2, bh + 4);
      // visible window
      const v = st.view;
      const wx0 = oxOf(Math.max(E.bounds.minMs, v.startMs));
      const wx1 = oxOf(Math.min(E.bounds.maxMs, v.startMs + v.spanMs));
      const w = Math.max(4, wx1 - wx0);
      c.strokeStyle = colors.ink;
      c.lineWidth = 1.5;
      c.setLineDash([3, 2]);
      c.strokeRect(Math.min(wx0, OW - OPAD - w) - 0.5, y0 - 4, w + 1, bh + 8);
      c.setLineDash([]);
      // knob
      const xp = oxOf(st.ms);
      c.save();
      c.shadowColor = 'rgba(0,0,0,0.35)'; c.shadowBlur = 6; c.shadowOffsetY = 2;
      c.fillStyle = colors.knob;
      c.beginPath(); c.arc(xp, y0 + bh / 2, oDrag ? 14 : 12, 0, Math.PI * 2); c.fill();
      c.restore();
      c.fillStyle = colors.knobInk;
      c.beginPath(); c.arc(xp, y0 + bh / 2, 4, 0, Math.PI * 2); c.fill();
      c.textAlign = 'left';
    }

    function render(st, rctx, force) {
      const key = `${st.ms}|${st.view.startMs}|${st.view.spanMs}|${st.zodiac}|${rctx.focusIdx}|${W}|${rctx.lanesVersion}|${rctx.momentsVersion}|${dragging}`;
      if (force || key !== lastKey) { lastKey = key; drawTrack(st, rctx); }
      const okey = `${st.ms}|${st.view.startMs}|${st.view.spanMs}|${OW}|${rctx.momentsVersion}|${oDrag}`;
      if (force || okey !== lastOKey) { lastOKey = okey; drawOverview(st, rctx); }
    }

    /* ── track interactions ─────────────────────────────────────── */
    const pointers = new Map();
    let mode = null, downX = 0, startView = null, startMs = 0, pinch = null, samples = [], dragging = false;
    let edgeRaf = 0, lastX = 0;
    const localX = (e) => e.clientX - canvas.getBoundingClientRect().left;

    function zoomAround(factor, anchorX) {
      const st = deps.store.get();
      const span = U.clamp(st.view.spanMs * factor, MIN_SPAN, MAX_SPAN);
      const anchorT = tOf(anchorX, st.view);
      deps.actions.setView(clampView({ startMs: anchorT - anchorX / W * span, spanMs: span }));
    }

    // While the knob is held near an edge, keep travelling in that direction.
    function edgeLoop() {
      edgeRaf = 0;
      if (mode !== 'scrub') return;
      const edge = 36;
      const st = deps.store.get();
      let dir = 0;
      if (lastX > W - edge) dir = (lastX - (W - edge)) / edge;
      else if (lastX < edge) dir = -(edge - lastX) / edge;
      if (dir !== 0) {
        const view = clampView({ startMs: st.view.startMs + dir * st.view.spanMs * 0.025, spanMs: st.view.spanMs });
        deps.actions.setView(view);
        deps.actions.scrub(tOf(U.clamp(lastX, 0, W), view), startMs);
      }
      edgeRaf = requestAnimationFrame(edgeLoop);
    }

    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, localX(e));
      deps.actions.interacted();
      deps.actions.halt();
      hideTip();
      const st = deps.store.get();
      if (pointers.size === 2) {
        const xs = [...pointers.values()];
        pinch = { dist: Math.abs(xs[0] - xs[1]) || 1, view: st.view, mid: (xs[0] + xs[1]) / 2 };
        mode = 'pinch';
        return;
      }
      downX = lastX = localX(e);
      startView = st.view;
      startMs = st.ms;
      samples = [{ t: performance.now(), x: downX }];
      const xp = xOf(st.ms, st.view);
      mode = Math.abs(downX - xp) <= (e.pointerType === 'mouse' ? 18 : 28) ? 'scrub' : 'pending';
      if (mode === 'scrub') { dragging = true; track.classList.add('is-scrubbing'); edgeRaf = requestAnimationFrame(edgeLoop); }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!pointers.has(e.pointerId)) { hover(e); return; }
      const x = localX(e);
      lastX = x;
      pointers.set(e.pointerId, x);
      samples.push({ t: performance.now(), x });
      if (samples.length > 12) samples.shift();
      const st = deps.store.get();
      if (mode === 'pinch' && pointers.size === 2) {
        const xs = [...pointers.values()];
        const dist = Math.abs(xs[0] - xs[1]) || 1;
        const span = U.clamp(pinch.view.spanMs * pinch.dist / dist, MIN_SPAN, MAX_SPAN);
        const anchorT = tOf(pinch.mid, pinch.view);
        const mid = (xs[0] + xs[1]) / 2;
        deps.actions.setView(clampView({ startMs: anchorT - mid / W * span, spanMs: span }));
        return;
      }
      if (mode === 'scrub') { deps.actions.scrub(tOf(U.clamp(x, 0, W), st.view), startMs); return; }
      if (mode === 'pending' && Math.abs(x - downX) > 5) { mode = 'tape'; dragging = true; track.classList.add('is-panning'); }
      if (mode === 'tape') {
        // the tape moves under the knob: view and time travel together
        const dt = (x - downX) / W * startView.spanMs;
        const view = clampView({ startMs: startView.startMs - dt, spanMs: startView.spanMs });
        deps.actions.setView(view);
        deps.actions.scrub(startMs - (startView.startMs - view.startMs), startMs);
      }
    });
    const up = (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.delete(e.pointerId);
      const st = deps.store.get();
      const vx = velocityOf(samples);
      if (mode === 'pending' && e.type === 'pointerup') {
        deps.actions.scrub(tOf(localX(e), st.view), st.ms, { tween: true });
      } else if (mode === 'tape' && Math.abs(vx) > 80) {
        deps.actions.fling(-vx / W * st.view.spanMs, { tape: true, ref: startMs });
      } else if (mode === 'scrub' && Math.abs(vx) > 120) {
        deps.actions.fling(vx / W * st.view.spanMs, { tape: false, ref: startMs });
      }
      if (pointers.size === 0) {
        mode = null; dragging = false;
        track.classList.remove('is-panning', 'is-scrubbing');
        if (edgeRaf) cancelAnimationFrame(edgeRaf);
        edgeRaf = 0;
      } else if (mode === 'pinch') mode = 'done';
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('pointerleave', hideTip);
    canvas.addEventListener('dblclick', (e) => zoomAround(0.25, localX(e)));
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      deps.actions.interacted();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? W : 1;
      if (e.ctrlKey || e.metaKey) {
        zoomAround(Math.exp(e.deltaY * unit * 0.0025), localX(e));
      } else {
        const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * unit;
        const v = deps.store.get().view;
        deps.actions.setView(clampView({ startMs: v.startMs + d / W * v.spanMs, spanMs: v.spanMs }));
      }
    }, { passive: false });

    function hover(e) {
      const st = deps.store.get();
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left, y = e.clientY - rect.top;
      canvas.style.cursor = Math.abs(x - xOf(st.ms, st.view)) <= 18 && y < H ? 'ew-resize' : '';
      const row = Math.floor((y - TICK_H - 6) / (laneH + laneGap));
      if (row < 0 || row >= U.BODY_IDS.length) { hideTip(); return; }
      const body = U.BODY_IDS[row];
      const entry = deps.lanes.get(body);
      if (!entry || !deps.lanes.resolvable(body, st.view, W)) { hideTip(); return; }
      const t = tOf(x, st.view);
      const seg = entry.segs.find((s) => t >= s.startMs && t < s.endMs);
      if (!seg) { hideTip(); return; }
      const natal = deps.natalSigns()[st.zodiac][body] === seg.signIndex;
      tip.textContent = `${U.BODIES[body].glyph}${U.VS} ${body} in ${seg.sign} · ${U.dateShort(Math.max(seg.startMs, E.bounds.minMs))} → ${U.dateShort(seg.endMs)}${natal ? ' · back in its birth sign' : ''}${seg.signIndex === deps.focusIdx() ? ' · ◉ in your focus sign' : ''}`;
      tip.hidden = false;
      const tw = tip.offsetWidth;
      tip.style.transform = `translate(${Math.round(U.clamp(x - tw / 2, 0, W - tw))}px, ${Math.round(TICK_H + 6 + row * (laneH + laneGap) - 30)}px)`;
    }
    function hideTip() { tip.hidden = true; }

    /* ── life bar: direct manipulation across 100 years ─────────── */
    let oDrag = false, oSamples = [], oStart = 0;
    const oLocal = (e) => e.clientX - overview.getBoundingClientRect().left;
    overview.addEventListener('pointerdown', (e) => {
      oDrag = true;
      overview.setPointerCapture(e.pointerId);
      deps.actions.interacted();
      deps.actions.halt();
      oStart = deps.store.get().ms;
      const x = oLocal(e);
      oSamples = [{ t: performance.now(), x }];
      deps.actions.scrub(U.clamp(otOf(x), E.bounds.minMs, E.bounds.maxMs), oStart, { center: true });
    });
    overview.addEventListener('pointermove', (e) => {
      if (!oDrag) return;
      const x = oLocal(e);
      oSamples.push({ t: performance.now(), x });
      if (oSamples.length > 12) oSamples.shift();
      deps.actions.scrub(U.clamp(otOf(x), E.bounds.minMs, E.bounds.maxMs), oStart, { center: true });
    });
    const oUp = () => {
      if (!oDrag) return;
      oDrag = false;
      const vx = velocityOf(oSamples);
      if (Math.abs(vx) > 150) deps.actions.fling(vx / (OW - 2 * OPAD) * (E.bounds.maxMs - E.bounds.minMs) * 0.5, { tape: false, ref: oStart, center: true });
      lastOKey = '';
    };
    overview.addEventListener('pointerup', oUp);
    overview.addEventListener('pointercancel', oUp);

    const ro = new ResizeObserver(() => { resize(); deps.onResize(); });
    ro.observe(track);
    ro.observe(overview);
    readColors();
    resize();

    return {
      render, readColors, resize, width: () => W,
      zoomAround: (f) => { const st = deps.store.get(); const x = xOf(st.ms, st.view); zoomAround(f, x >= 0 && x <= W ? x : W / 2); },
    };
  }

  NS.createTimeline = createTimeline;
  NS.clampView = clampView;
})(window.HYS = window.HYS || {});
