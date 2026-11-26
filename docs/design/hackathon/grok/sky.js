/* Horizon and astrolabe drawing. East is on the left when north is up. */
(function () {
  "use strict";

  var SIGNS = [
    { name: "Aries", abbr: "Ari", color: "#d4533c" },
    { name: "Taurus", abbr: "Tau", color: "#2f8f55" },
    { name: "Gemini", abbr: "Gem", color: "#e2a31b" },
    { name: "Cancer", abbr: "Can", color: "#3d8eb8" },
    { name: "Leo", abbr: "Leo", color: "#e07a2a" },
    { name: "Virgo", abbr: "Vir", color: "#6e8a32" },
    { name: "Libra", abbr: "Lib", color: "#d45d92" },
    { name: "Scorpio", abbr: "Sco", color: "#7d3048" },
    { name: "Sagittarius", abbr: "Sag", color: "#c47b2a" },
    { name: "Capricorn", abbr: "Cap", color: "#3e5c66" },
    { name: "Aquarius", abbr: "Aqr", color: "#2f6fad" },
    { name: "Pisces", abbr: "Psc", color: "#5d52b0" }
  ];

  var NAKSHATRAS = "Ashwini.Bharani.Krittika.Rohini.Mrigashira.Ardra.Punarvasu.Pushya.Ashlesha.Magha.Purva Phalguni.Uttara Phalguni.Hasta.Chitra.Swati.Vishakha.Anuradha.Jyeshtha.Mula.Purva Ashadha.Uttara Ashadha.Shravana.Dhanishta.Shatabhisha.Purva Bhadrapada.Uttara Bhadrapada.Revati".split(".");

  var SHORT = {
    Mercury: "Merc",
    Jupiter: "Jup",
    Saturn: "Sat",
    Uranus: "Ura",
    Neptune: "Nep",
    Pluto: "Plu"
  };

  function norm(deg) {
    return ((deg % 360) + 360) % 360;
  }

  function project(az, alt, cx, cy, R) {
    var r = (R * (90 - alt)) / 90;
    var rad = (az * Math.PI) / 180;
    return {
      x: cx - Math.sin(rad) * r,
      y: cy - Math.cos(rad) * r,
      r: r
    };
  }

  function dialTheta(lon, asc) {
    return Math.PI + (norm(lon - asc) * Math.PI) / 180;
  }

  function dialXY(theta, r, cx, cy) {
    return { x: cx + Math.cos(theta) * r, y: cy - Math.sin(theta) * r };
  }

  function skyInk(twilight) {
    if (twilight === "day") {
      return { inner: "#f4fbff", mid: "#b7d6ee", outer: "#7eafd0", ink: "#173044", halo: "rgba(244,251,255,0.9)", glow: "rgba(255,210,110,0.85)", ring: "#1c4d6b" };
    }
    if (twilight === "civil") {
      return { inner: "#ffd2b8", mid: "#e08b78", outer: "#684068", ink: "#2a1522", halo: "rgba(255,220,200,0.88)", glow: "rgba(255,160,70,0.7)", ring: "#3a2030" };
    }
    if (twilight === "nautical") {
      return { inner: "#2a4d78", mid: "#183258", outer: "#101828", ink: "#f3f7fb", halo: "rgba(12,22,40,0.82)", glow: "rgba(255,140,70,0.28)", ring: "#d5e4f2" };
    }
    if (twilight === "astronomical") {
      return { inner: "#182a46", mid: "#101c32", outer: "#070d16", ink: "#f3f7fb", halo: "rgba(7,13,22,0.85)", glow: null, ring: "#d0dcea" };
    }
    return { inner: "#102038", mid: "#0a1628", outer: "#05080e", ink: "#f4f7fb", halo: "rgba(5,8,14,0.88)", glow: null, ring: "#dbe6f2" };
  }

  function inkFor(hex) {
    var n = parseInt(hex.slice(1), 16);
    var y = ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114;
    return y > 150 ? "#1a1a1a" : "#ffffff";
  }

  function prepare(canvas) {
    var w = canvas.clientWidth;
    var h = canvas.clientHeight;
    if (w < 2 || h < 2) return null;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var bw = Math.round(w * dpr);
    var bh = Math.round(h * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx: ctx, w: w, h: h };
  }

  function haloText(ctx, text, x, y, fill, halo) {
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = halo;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = fill;
    ctx.fillText(text, x, y);
  }

  function Labeler(ctx) {
    this.ctx = ctx;
    this.boxes = [];
  }

  Labeler.prototype.fits = function (text, x, y, size) {
    this.ctx.font = size + 'px "Atkinson Hyperlegible", sans-serif';
    var w = this.ctx.measureText(text).width + 4;
    var h = size + 3;
    var box = { x: x - w / 2, y: y - h / 2, w: w, h: h };
    for (var i = 0; i < this.boxes.length; i++) {
      var b = this.boxes[i];
      if (box.x < b.x + b.w && box.x + box.w > b.x && box.y < b.y + b.h && box.y + box.h > b.y) return null;
    }
    this.boxes.push(box);
    return box;
  };

  function drawMoon(ctx, cx, cy, r, phaseDeg) {
    var phase = norm(phaseDeg);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = "#f6f1e4";
    ctx.fill();
    ctx.clip();
    var waxing = phase <= 180;
    var t = waxing ? phase / 180 : (360 - phase) / 180;
    var rx = Math.cos(t * Math.PI) * r;
    ctx.fillStyle = "rgba(16, 22, 32, 0.9)";
    ctx.beginPath();
    if (waxing) {
      ctx.arc(cx, cy, r, Math.PI / 2, -Math.PI / 2, false);
      ctx.ellipse(cx, cy, Math.max(Math.abs(rx), 0.4), r, 0, -Math.PI / 2, Math.PI / 2, rx > 0);
    } else {
      ctx.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2, false);
      ctx.ellipse(cx, cy, Math.max(Math.abs(rx), 0.4), r, 0, Math.PI / 2, -Math.PI / 2, rx > 0);
    }
    ctx.fill();
    ctx.restore();
  }

  function signIndexAt(lon, boundaries) {
    var L = norm(lon);
    for (var i = 0; i < boundaries.length; i++) {
      var a = norm(boundaries[i].tropicalLongitude);
      var b = norm(boundaries[(i + 1) % boundaries.length].tropicalLongitude);
      var inside = a <= b ? L >= a && L < b : L >= a || L < b;
      if (inside) return boundaries[i].signIndex;
    }
    return 0;
  }

  function boundaryOf(frame, signIndex) {
    var list = frame.ecliptic.boundaries;
    for (var i = 0; i < list.length; i++) {
      if (list[i].signIndex === signIndex) return list[i];
    }
    return null;
  }

  function inArc(lon, start) {
    return norm(lon - start) < 30.02;
  }

  function nearestPoint(pts, lon) {
    var best = null;
    var bestD = 999;
    for (var i = 0; i < pts.length; i++) {
      var d = Math.abs(norm(pts[i].longitude - lon));
      if (d > 180) d = 360 - d;
      if (d < bestD) {
        bestD = d;
        best = pts[i];
      }
    }
    return best;
  }

  function signRuns(frame, signIndex, showBelow) {
    var edge = boundaryOf(frame, signIndex);
    if (!edge) return [];
    var start = norm(edge.tropicalLongitude);
    var runs = [];
    var run = [];
    frame.ecliptic.points.forEach(function (p) {
      var visible = showBelow || p.position.altitude >= -0.4;
      if (inArc(p.longitude, start) && visible) run.push(p);
      else if (run.length) {
        runs.push(run);
        run = [];
      }
    });
    if (run.length) runs.push(run);
    return runs;
  }

  function nearDisc(az, alt, heading, cx, cy, R) {
    var drawAlt = alt < -6 ? -6 : alt;
    return project(az - heading, drawAlt, cx, cy, R);
  }

  function drawSignArc(ctx, frame, signIndex, heading, cx, cy, R, showBelow, style) {
    var runs = signRuns(frame, signIndex, showBelow);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.14, 0, Math.PI * 2);
    ctx.clip();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = style.width;
    ctx.strokeStyle = style.color;
    ctx.globalAlpha = style.alpha == null ? 1 : style.alpha;
    ctx.setLineDash(style.dash || []);
    runs.forEach(function (run) {
      if (run.length < 2) return;
      ctx.beginPath();
      run.forEach(function (p, i) {
        var q = nearDisc(p.position.azimuth, p.position.altitude, heading, cx, cy, R);
        if (i === 0) ctx.moveTo(q.x, q.y);
        else ctx.lineTo(q.x, q.y);
      });
      ctx.stroke();
    });
    ctx.restore();
  }

  function skyAnchor(frame, signIndex, offset, heading, cx, cy, R, showBelow) {
    var edge = boundaryOf(frame, signIndex);
    if (!edge) return null;
    var host = nearestPoint(frame.ecliptic.points, norm(edge.tropicalLongitude + 15 + (offset || 0)));
    if (!host) return null;
    if (!showBelow && host.position.altitude < -0.4) return null;
    return nearDisc(host.position.azimuth, host.position.altitude, heading, cx, cy, R);
  }

  function diamond(ctx, x, y, r, fill) {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r * 0.72, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r * 0.72, y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function drawInfluenceLines(ctx, fromMap, links, anchorAt, ink, halo) {
    if (!links || !links.length) return;
    var n = links.length;
    links.forEach(function (link, i) {
      var from = fromMap[link.id];
      if (!from) return;
      var to = anchorAt((i - (n - 1) / 2) * 2.1);
      if (!to) return;
      var ang = Math.atan2(to.y - from.y, to.x - from.x);
      var gap = from.r || 10;
      var x0 = from.x + Math.cos(ang) * gap;
      var y0 = from.y + Math.sin(ang) * gap;
      var width = link.kind === "occupy" ? 2.4 : 1.35;
      ctx.save();
      ctx.lineCap = "round";
      ctx.globalAlpha = link.kind === "occupy" ? 0.95 : 0.75;
      ctx.setLineDash(link.kind === "occupy" ? [] : [7, 5]);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(to.x, to.y);
      ctx.lineWidth = width + 2;
      ctx.strokeStyle = halo;
      ctx.stroke();
      ctx.lineWidth = width;
      ctx.strokeStyle = ink;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.moveTo(to.x, to.y);
      ctx.lineTo(to.x - 9 * Math.cos(ang - 0.45), to.y - 9 * Math.sin(ang - 0.45));
      ctx.lineTo(to.x - 9 * Math.cos(ang + 0.45), to.y - 9 * Math.sin(ang + 0.45));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
  }

  function wedgePath(ctx, index, ascLon, R, cx, cy) {
    var lon0 = index * 30;
    var steps = 8;
    ctx.beginPath();
    for (var s = 0; s <= steps; s++) {
      var p = dialXY(dialTheta(lon0 + (30 * s) / steps, ascLon), R * 0.98, cx, cy);
      if (s === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    for (var s2 = steps; s2 >= 0; s2--) {
      var p2 = dialXY(dialTheta(lon0 + (30 * s2) / steps, ascLon), R * 0.78, cx, cy);
      ctx.lineTo(p2.x, p2.y);
    }
    ctx.closePath();
  }

  function drawSky(ctx, w, h, model) {
    var frame = model.frame;
    var colors = skyInk(frame.twilight);
    var cx = w / 2;
    var cy = h / 2;
    var R = Math.min(w, h) * 0.36;
    var heading = model.heading || 0;
    var showBelow = model.showBelow;
    var hits = [];
    var labels = new Labeler(ctx);

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.shadowColor = "rgba(16, 36, 52, 0.28)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = colors.outer;
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();
    var g = ctx.createRadialGradient(cx, cy, R * 0.05, cx, cy, R);
    g.addColorStop(0, colors.inner);
    g.addColorStop(0.62, colors.mid);
    g.addColorStop(1, colors.outer);
    ctx.fillStyle = g;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

    var sun = null;
    for (var s = 0; s < frame.bodies.length; s++) if (frame.bodies[s].id === "Sun") sun = frame.bodies[s];
    if (sun && colors.glow && sun.altitude > -8) {
      var sg = project(sun.azimuth - heading, sun.altitude, cx, cy, R);
      var glow = ctx.createRadialGradient(sg.x, sg.y, 4, sg.x, sg.y, R * 0.7);
      glow.addColorStop(0, colors.glow);
      glow.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    }

    ctx.strokeStyle = colors.ink;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 1;
    ctx.setLineDash([]);
    [30, 60].forEach(function (alt) {
      ctx.beginPath();
      ctx.arc(cx, cy, (R * (90 - alt)) / 90, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.globalAlpha = 0.18;
    ctx.beginPath();
    ctx.moveTo(cx, cy - R);
    ctx.lineTo(cx, cy + R);
    ctx.moveTo(cx - R, cy);
    ctx.lineTo(cx + R, cy);
    ctx.stroke();
    ctx.restore();

    ctx.globalAlpha = 1;
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = colors.ring;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = '13px "Atkinson Hyperlegible", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ["N", "E", "S", "W"].forEach(function (name, i) {
      var az = i * 90;
      var p = project(az - heading, -11, cx, cy, R);
      haloText(ctx, name, p.x, p.y, colors.ink, colors.halo);
    });

    var boundaries = frame.ecliptic.boundaries.slice().sort(function (a, b) {
      return a.tropicalLongitude - b.tropicalLongitude;
    });
    var pts = frame.ecliptic.points;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i];
      var b = pts[i + 1];
      var midAlt = (a.position.altitude + b.position.altitude) / 2;
      if (!showBelow && midAlt < -0.4 && a.position.altitude < -0.4 && b.position.altitude < -0.4) continue;
      var midLon = a.longitude;
      var si = signIndexAt(midLon, boundaries);
      var pa = project(a.position.azimuth - heading, a.position.altitude, cx, cy, R);
      var pb = project(b.position.azimuth - heading, b.position.altitude, cx, cy, R);
      ctx.globalAlpha = midAlt < -0.4 ? 0.35 : 0.95;
      ctx.strokeStyle = SIGNS[si].color;
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    var focusIndex = model.focusIndex;
    var risingIndex = model.risingIndex;
    if (focusIndex != null) {
      drawSignArc(ctx, frame, focusIndex, heading, cx, cy, R, showBelow, { width: 16, color: "rgba(255,236,190,0.95)", alpha: 1 });
      drawSignArc(ctx, frame, focusIndex, heading, cx, cy, R, showBelow, { width: 7, color: SIGNS[focusIndex].color, alpha: 1 });
    }
    if (risingIndex != null) {
      drawSignArc(ctx, frame, risingIndex, heading, cx, cy, R, showBelow, { width: 2.4, color: colors.ink, alpha: 0.95, dash: [2, 4] });
    }

    boundaries.forEach(function (edge, idx) {
      var next = boundaries[(idx + 1) % boundaries.length];
      var mid = norm(edge.tropicalLongitude + norm(next.tropicalLongitude - edge.tropicalLongitude) / 2);
      var host = null;
      var best = 999;
      for (var k = 0; k < pts.length; k++) {
        var d = Math.abs(norm(pts[k].longitude - mid));
        if (d > 180) d = 360 - d;
        if (d < best) {
          best = d;
          host = pts[k];
        }
      }
      if (!host || best > 20) return;
      if (edge.signIndex === focusIndex) return;
      if (!showBelow && host.position.altitude < 0) return;
      var pp = project(host.position.azimuth - heading, host.position.altitude, cx, cy, R);
      var sign = SIGNS[edge.signIndex];
      ctx.font = '11px "Atkinson Hyperlegible", sans-serif';
      if (labels.fits(sign.abbr, pp.x, pp.y - 12, 11)) {
        haloText(ctx, sign.abbr, pp.x, pp.y - 12, colors.ink, colors.halo);
      }
    });

    var day = frame.twilight === "day" || frame.twilight === "civil";
    frame.stars.forEach(function (star) {
      if (!showBelow && star.altitude < -0.3) return;
      var p = project(star.azimuth - heading, star.altitude, cx, cy, R);
      if (p.x < 8 || p.y < 8 || p.x > w - 8 || p.y > h - 8) return;
      var magR = Math.max(1, 3.1 - star.mag * 0.85);
      var below = star.altitude < -0.3;
      ctx.globalAlpha = below ? 0.4 : day ? 0.55 : 0.95;
      ctx.beginPath();
      ctx.fillStyle = colors.ink;
      ctx.arc(p.x, p.y, magR, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      var selected = model.selectedId === star.id;
      if (selected) {
        ctx.strokeStyle = "#e2a31b";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, magR + 6, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (star.yogataraOf != null) {
        var num = String(star.yogataraOf + 1);
        ctx.font = '10px "Atkinson Hyperlegible", sans-serif';
        ctx.textAlign = "left";
        haloText(ctx, num, p.x + magR + 1, p.y + 4, colors.ink, colors.halo);
      }
      var named = star.bright && star.mag <= 1.35 && !below;
      if (named || selected) {
        ctx.textAlign = "center";
        var label = star.name;
        if (labels.fits(label, p.x, p.y - magR - 9, 11)) {
          ctx.font = '11px "Atkinson Hyperlegible", sans-serif';
          haloText(ctx, label, p.x, p.y - magR - 9, colors.ink, colors.halo);
        }
      }
      hits.push({ id: star.id, type: "star", x: p.x, y: p.y, hit: Math.max(16, magR + 8) });
    });

    var bodies = frame.bodies.slice().sort(function (a, b) {
      return a.altitude - b.altitude;
    });
    var bodyPos = {};
    bodies.forEach(function (body) {
      if (!showBelow && body.altitude < -0.3) return;
      var p = project(body.azimuth - heading, body.altitude, cx, cy, R);
      if (p.x < 4 || p.y < 4 || p.x > w - 4 || p.y > h - 4) return;
      var radius = body.id === "Sun" ? 12 : body.id === "Moon" ? 10 : 6.5;
      bodyPos[body.id] = { x: p.x, y: p.y, r: radius + 3 };
      var below = body.altitude < -0.3;
      ctx.globalAlpha = below ? 0.55 : 1;
      if (body.id === "Sun") {
        ctx.beginPath();
        ctx.fillStyle = "#f0b429";
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#a86a10";
        ctx.stroke();
      } else if (body.id === "Moon") {
        drawMoon(ctx, p.x, p.y, radius, frame.moon.phaseAngle);
      } else {
        ctx.beginPath();
        ctx.fillStyle = colors.ink;
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      var selected = model.selectedId === body.id;
      var natal = body.id === "Sun" || body.id === "Moon";
      if (selected || natal) {
        ctx.beginPath();
        ctx.lineWidth = selected ? 2.5 : 1.25;
        ctx.strokeStyle = selected ? "#e2a31b" : colors.ink;
        ctx.globalAlpha = selected ? 1 : 0.45;
        ctx.arc(p.x, p.y, radius + (selected ? 7 : 5), 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      var name = SHORT[body.id] || body.id;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      var placed = false;
      var tries = [14, 22, 30];
      for (var t = 0; t < tries.length && !placed; t++) {
        var dx = p.x - cx;
        var dy = p.y - cy;
        var len = Math.hypot(dx, dy) || 1;
        var lx = p.x + (dx / len) * (radius + tries[t]);
        var ly = p.y + (dy / len) * (radius + tries[t]);
        if (labels.fits(name, lx, ly, 12) || body.id === "Sun" || selected) {
          ctx.font = '12px "Atkinson Hyperlegible", sans-serif';
          haloText(ctx, name, lx, ly, colors.ink, colors.halo);
          if (!labels.boxes.length || body.id === "Sun" || selected) labels.fits(name, lx, ly, 12);
          placed = true;
        }
      }
      hits.push({ id: body.id, type: "body", x: p.x, y: p.y, hit: Math.max(24, radius + 14) });
    });

    if (focusIndex != null) {
      drawInfluenceLines(ctx, bodyPos, model.links || [], function (spread) {
        return skyAnchor(frame, focusIndex, spread, heading, cx, cy, R, showBelow);
      }, colors.ink, colors.halo);
      var mark = skyAnchor(frame, focusIndex, 0, heading, cx, cy, R, showBelow);
      if (mark) {
        diamond(ctx, mark.x, mark.y, 6, colors.ink);
        var focusName = SIGNS[focusIndex].name;
        if (risingIndex === focusIndex) focusName += ", rising";
        var ox = mark.x - cx;
        var oy = mark.y - cy;
        var olen = Math.hypot(ox, oy) || 1;
        ctx.font = '700 14px "Atkinson Hyperlegible", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        haloText(ctx, focusName, mark.x + (ox / olen) * 18, mark.y + (oy / olen) * 18, colors.ink, colors.halo);
      }
    }

    var asc = frame.ascendant.horizon;
    var ap = project(asc.azimuth - heading, 0, cx, cy, R);
    ctx.fillStyle = "#f4f0e4";
    ctx.strokeStyle = colors.ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ap.x, ap.y - 8);
    ctx.lineTo(ap.x + 6, ap.y + 5);
    ctx.lineTo(ap.x - 6, ap.y + 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.font = '12px "Atkinson Hyperlegible", sans-serif';
    ctx.textAlign = "center";
    haloText(ctx, "Rising", ap.x, ap.y + 18, colors.ink, colors.halo);
    hits.push({ id: "Ascendant", type: "asc", x: ap.x, y: ap.y, hit: 22 });

    if (risingIndex != null && risingIndex !== focusIndex) {
      var riseMark = skyAnchor(frame, risingIndex, 0, heading, cx, cy, R, showBelow);
      if (riseMark && Math.hypot(riseMark.x - ap.x, riseMark.y - ap.y) > 36) {
        ctx.font = '700 12px "Atkinson Hyperlegible", sans-serif';
        ctx.textAlign = "center";
        haloText(ctx, "Rising " + SIGNS[risingIndex].name, riseMark.x, riseMark.y + 14, colors.ink, colors.halo);
      }
    }

    var summary = frame.twilight + " sky.";
    if (focusIndex != null) summary += " " + SIGNS[focusIndex].name + " is in focus.";
    if (risingIndex != null) summary += " " + SIGNS[risingIndex].name + " is rising.";
    return { hits: hits, summary: summary };
  }

  function drawAstrolabe(ctx, w, h, model) {
    var frame = model.frame;
    var colors = skyInk("day");
    var cx = w / 2;
    var cy = h / 2;
    var R = Math.min(w, h) * 0.4;
    var zodiac = model.zodiac;
    var ascLon = frame.ascendant.tropical - (zodiac === "sidereal" ? frame.ayanamsa : 0);
    var mcLon = frame.midheaven.tropical - (zodiac === "sidereal" ? frame.ayanamsa : 0);
    var hits = [];
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.shadowColor = "rgba(16, 36, 52, 0.25)";
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = "#f7f4ee";
    ctx.fill();
    ctx.restore();

    var focusIndex = model.focusIndex;
    var risingIndex = model.risingIndex;
    for (var i = 0; i < 12; i++) {
      wedgePath(ctx, i, ascLon, R, cx, cy);
      ctx.fillStyle = SIGNS[i].color;
      ctx.globalAlpha = i === focusIndex ? 1 : 0.5;
      ctx.fill();
      ctx.globalAlpha = 1;
      var mid = dialXY(dialTheta(i * 30 + 15, ascLon), R * 0.88, cx, cy);
      ctx.font = '12px "Atkinson Hyperlegible", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = inkFor(SIGNS[i].color);
      ctx.fillText(SIGNS[i].abbr, mid.x, mid.y);
    }
    if (focusIndex != null) {
      ctx.save();
      wedgePath(ctx, focusIndex, ascLon, R, cx, cy);
      ctx.clip();
      ctx.strokeStyle = inkFor(SIGNS[focusIndex].color);
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = 1.2;
      for (var hy = cy - R; hy < cy + R; hy += 6) {
        ctx.beginPath();
        ctx.moveTo(cx - R, hy);
        ctx.lineTo(cx + R, hy + 12);
        ctx.stroke();
      }
      ctx.restore();
      var gem = dialXY(dialTheta(focusIndex * 30 + 15, ascLon), R * 0.73, cx, cy);
      diamond(ctx, gem.x, gem.y, 6, "#173044");
    }
    if (risingIndex != null) {
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#1c2a33";
      wedgePath(ctx, risingIndex, ascLon, R, cx, cy);
      ctx.stroke();
      ctx.restore();
    }

    ctx.strokeStyle = "#1c2a33";
    ctx.lineWidth = 1;
    for (var d = 0; d < 360; d += 10) {
      var outer = dialXY(dialTheta(d, ascLon), R * 0.98, cx, cy);
      var inner = dialXY(dialTheta(d, ascLon), d % 30 === 0 ? R * 0.72 : R * 0.93, cx, cy);
      ctx.beginPath();
      ctx.moveTo(inner.x, inner.y);
      ctx.lineTo(outer.x, outer.y);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.72, 0, Math.PI * 2);
    ctx.fillStyle = "#f3efe6";
    ctx.fill();

    var ascP = dialXY(dialTheta(ascLon, ascLon), R * 1.08, cx, cy);
    ctx.strokeStyle = "#8a4b12";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(dialXY(dialTheta(ascLon, ascLon), R * 0.72, cx, cy).x, dialXY(dialTheta(ascLon, ascLon), R * 0.72, cx, cy).y);
    ctx.stroke();
    ctx.font = '13px "Atkinson Hyperlegible", sans-serif';
    ctx.textAlign = "center";
    ctx.fillStyle = "#8a4b12";
    ctx.fillText("ASC", ascP.x, ascP.y);

    var mcP = dialXY(dialTheta(mcLon, ascLon), R * 1.08, cx, cy);
    var mcIn = dialXY(dialTheta(mcLon, ascLon), R * 0.74, cx, cy);
    ctx.fillStyle = "#173044";
    ctx.beginPath();
    ctx.arc(mcIn.x, mcIn.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '12px "Atkinson Hyperlegible", sans-serif';
    ctx.fillText("MC", mcP.x, mcP.y);
    hits.push({ id: "Midheaven", type: "mc", x: mcIn.x, y: mcIn.y, hit: 20 });
    hits.push({ id: "Ascendant", type: "asc", x: dialXY(dialTheta(ascLon, ascLon), R * 0.72, cx, cy).x, y: dialXY(dialTheta(ascLon, ascLon), R * 0.72, cx, cy).y, hit: 22 });

    var placed = [];
    var bodyPos = {};
    frame.bodies.forEach(function (body) {
      var lon = zodiac === "sidereal" ? body.sidereal : body.tropical;
      var level = 0;
      for (var n = 0; n < placed.length; n++) {
        var gap = Math.abs(norm(lon - placed[n].lon));
        if (gap > 180) gap = 360 - gap;
        if (gap < 9 && placed[n].level === level) level++;
      }
      placed.push({ lon: lon, level: level });
      var radius = R * (0.62 - Math.min(level, 3) * 0.09);
      var p = dialXY(dialTheta(lon, ascLon), radius, cx, cy);
      var selected = model.selectedId === body.id;
      ctx.beginPath();
      ctx.fillStyle = selected ? "#e2a31b" : "#173044";
      ctx.arc(p.x, p.y, selected ? 8 : 6, 0, Math.PI * 2);
      ctx.fill();
      if (body.id === "Sun" || body.id === "Moon") {
        ctx.strokeStyle = "#e2a31b";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.font = '11px "Atkinson Hyperlegible", sans-serif';
      ctx.textAlign = "center";
      ctx.fillStyle = "#173044";
      ctx.fillText(SHORT[body.id] || body.id, p.x, p.y - 12);
      bodyPos[body.id] = { x: p.x, y: p.y, r: (selected ? 8 : 6) + 3 };
      hits.push({ id: body.id, type: "body", x: p.x, y: p.y, hit: 22 });
    });

    if (focusIndex != null) {
      drawInfluenceLines(ctx, bodyPos, model.links || [], function (spread) {
        var lon = focusIndex * 30 + 15 + spread;
        return dialXY(dialTheta(lon, ascLon), R * 0.76, cx, cy);
      }, "#173044", "rgba(247,244,238,0.92)");
    }

    var sign = SIGNS[Math.floor(norm(ascLon) / 30) % 12];
    var deg = norm(ascLon) % 30;
    ctx.textAlign = "center";
    ctx.fillStyle = "#173044";
    ctx.font = '13px "Atkinson Hyperlegible", sans-serif';
    ctx.fillText("Rising", cx, cy - 16);
    ctx.font = '600 22px Fraunces, Georgia, serif';
    ctx.fillText(sign.name, cx, cy + 8);
    ctx.font = '13px "Atkinson Hyperlegible", sans-serif';
    ctx.fillText(Math.floor(deg) + "°", cx, cy + 28);
    var summary = "Astrolabe. Ascendant at the left, signs counter-clockwise. Rising " + sign.name + ".";
    if (focusIndex != null) summary += " " + SIGNS[focusIndex].name + " is in focus.";
    return { hits: hits, summary: summary };
  }

  function draw(canvas, model) {
    var prep = prepare(canvas);
    if (!prep) return { hits: [], summary: "" };
    if (model.mode === "astrolabe") return drawAstrolabe(prep.ctx, prep.w, prep.h, model);
    return drawSky(prep.ctx, prep.w, prep.h, model);
  }

  function drawMoonCanvas(canvas, phaseDeg) {
    var prep = prepare(canvas);
    if (!prep) return;
    drawMoon(prep.ctx, prep.w / 2, prep.h / 2, Math.min(prep.w, prep.h) * 0.42, phaseDeg);
  }

  function selfTest() {
    var east = project(90, 0, 0, 0, 100);
    if (!(east.x < -90 && Math.abs(east.y) < 0.01)) throw new Error("East must sit on the left");
    var north = project(0, 0, 0, 0, 100);
    if (!(north.y < -90)) throw new Error("North must sit up");
    var zenith = project(20, 90, 0, 0, 100);
    if (Math.hypot(zenith.x, zenith.y) > 0.02) throw new Error("Zenith must be the centre");
    var horizon = project(10, 0, 0, 0, 100);
    if (Math.abs(Math.hypot(horizon.x, horizon.y) - 100) > 0.02) throw new Error("Horizon radius");
    var asc = dialXY(dialTheta(40, 40), 100, 0, 0);
    if (!(asc.x < -90 && Math.abs(asc.y) < 0.02)) throw new Error("Ascendant must sit at 9 o'clock");
    var next = dialXY(dialTheta(130, 40), 100, 0, 0);
    if (!(next.y > 90)) throw new Error("Zodiac must run counter-clockwise");
  }

  window.MeridianSky = {
    SIGNS: SIGNS,
    NAKSHATRAS: NAKSHATRAS,
    draw: draw,
    drawMoon: drawMoonCanvas,
    selfTest: selfTest
  };
})();
