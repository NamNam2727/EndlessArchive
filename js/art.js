/* ============================================================
 * 無限回廊アーカイブ / EndlessArchive — art.js
 * Canvas 2D ベクター描画モジュール（外部画像なし）
 * 座標はすべてスクリーン座標。t は秒。
 * ============================================================ */
window.EA_ART = (function () {
  'use strict';
  var TAU = Math.PI * 2;

  /* ---------------- 基本ユーティリティ ---------------- */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function fract(v) { return v - Math.floor(v); }
  function hash(n) { return fract(Math.sin(n * 127.1 + 311.7) * 43758.5453); }
  function strHash(s) {
    var h = 0, i;
    s = String(s || '');
    for (i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973;
    return h;
  }
  function easeOut(k) { return 1 - Math.pow(1 - k, 3); }

  /* ---------------- 色 ---------------- */
  var NAMED = {
    white: [255, 255, 255], black: [0, 0, 0], red: [230, 60, 60],
    orange: [245, 140, 40], gold: [245, 197, 66], yellow: [250, 220, 80],
    green: [70, 200, 110], teal: [40, 200, 190], cyan: [80, 210, 250],
    blue: [70, 120, 245], purple: [150, 90, 230], violet: [140, 90, 240],
    pink: [250, 130, 190], magenta: [235, 70, 200], brown: [140, 90, 55],
    gray: [150, 150, 160], grey: [150, 150, 160], silver: [205, 210, 220]
  };
  function parseColor(c) {
    if (!c) return [150, 90, 230];
    if (Array.isArray(c)) return c;
    c = String(c).trim().toLowerCase();
    if (NAMED[c]) return NAMED[c];
    var m;
    if (c[0] === '#') {
      var hex = c.slice(1);
      if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
      if (hex.length >= 6) {
        return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
      }
    }
    m = c.match(/rgba?\(([^)]+)\)/);
    if (m) {
      var p = m[1].split(',').map(function (v) { return parseFloat(v); });
      return [p[0] || 0, p[1] || 0, p[2] || 0];
    }
    m = c.match(/hsla?\(([^)]+)\)/);
    if (m) {
      var q = m[1].split(',').map(function (v) { return parseFloat(v); });
      return hslToRgb((q[0] || 0) / 360, clamp((q[1] || 0) / 100, 0, 1), clamp((q[2] || 50) / 100, 0, 1));
    }
    return [150, 90, 230];
  }
  function hslToRgb(h, s, l) {
    function f(n) {
      var k = (n + h * 12) % 12;
      var a = s * Math.min(l, 1 - l);
      return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)))));
    }
    return [f(0), f(8), f(4)];
  }
  function rgbStr(c, a) {
    if (a === undefined || a >= 1) return 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')';
    return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + clamp(a, 0, 1) + ')';
  }
  function mixRgb(a, b, k) {
    k = clamp(k, 0, 1);
    return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  }
  /* 色文字列を混ぜる。k=0 で c1、k=1 で c2 */
  function mix(c1, c2, k, alpha) { return rgbStr(mixRgb(parseColor(c1), parseColor(c2), k), alpha); }
  function shade(c, k, alpha) { /* k>0 明るく / k<0 暗く */
    return k >= 0 ? mix(c, '#ffffff', k, alpha) : mix(c, '#0a0618', -k, alpha);
  }
  function withAlpha(c, a) { return rgbStr(parseColor(c), a); }
  /* flash で白へ寄せた色 */
  function flashed(c, flash, alpha) {
    return flash > 0 ? mix(c, '#ffffff', clamp(flash, 0, 1) * 0.85, alpha) : withAlpha(c, alpha === undefined ? 1 : alpha);
  }

  /* ---------------- 図形プリミティブ ---------------- */
  function ell(ctx, x, y, rx, ry, fill, stroke, lw) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  }
  function circ(ctx, x, y, r, fill, stroke, lw) { ell(ctx, x, y, r, r, fill, stroke, lw); }
  function rrectPath(ctx, x, y, w, h, rad) {
    rad = Math.min(rad, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y); ctx.arcTo(x + w, y, x + w, y + rad, rad);
    ctx.lineTo(x + w, y + h - rad); ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
    ctx.lineTo(x + rad, y + h); ctx.arcTo(x, y + h, x, y + h - rad, rad);
    ctx.lineTo(x, y + rad); ctx.arcTo(x, y, x + rad, y, rad);
    ctx.closePath();
  }
  function rrect(ctx, x, y, w, h, rad, fill, stroke, lw) {
    rrectPath(ctx, x, y, w, h, rad);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  }
  function poly(ctx, pts, fill, stroke, lw) {
    if (!pts.length) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.lineJoin = 'round'; ctx.stroke(); }
  }
  function seg(ctx, x1, y1, x2, y2, stroke, lw, cap) {
    ctx.beginPath();
    ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.strokeStyle = stroke; ctx.lineWidth = lw;
    ctx.lineCap = cap || 'round';
    ctx.stroke();
  }
  function curve(ctx, x1, y1, cx, cy, x2, y2, stroke, lw) {
    ctx.beginPath();
    ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cx, cy, x2, y2);
    ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineCap = 'round';
    ctx.stroke();
  }
  function vGrad(ctx, x, y0, y1, stops) {
    var g = ctx.createLinearGradient(x, y0, x, y1);
    for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    return g;
  }
  function rGrad(ctx, x, y, r0, r1, stops) {
    var g = ctx.createRadialGradient(x, y, r0, x, y, Math.max(r0 + 0.1, r1));
    for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    return g;
  }

  /* 足元の影 */
  function groundShadow(ctx, x, y, rx, alpha) {
    ell(ctx, x, y, rx, rx * 0.34,
      rGrad(ctx, x, y, 0, rx, [[0, 'rgba(8,4,24,' + (alpha || 0.38) + ')'], [0.7, 'rgba(8,4,24,' + ((alpha || 0.38) * 0.55) + ')'], [1, 'rgba(8,4,24,0)']]));
  }

  /* 放射発光（公開APIでもある） */
  function drawGlow(ctx, x, y, r, color, alpha) {
    if (!ctx || !(r > 0)) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var a = clamp(alpha === undefined ? 0.5 : alpha, 0, 1);
    ctx.fillStyle = rGrad(ctx, x, y, 0, r, [
      [0, withAlpha(color || '#ffd76a', a)],
      [0.35, withAlpha(color || '#ffd76a', a * 0.45)],
      [0.7, withAlpha(color || '#ffd76a', a * 0.14)],
      [1, withAlpha(color || '#ffd76a', 0)]
    ]);
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.restore();
  }

  /* 4方向に尖る星のきらめき */
  function sparkle(ctx, x, y, s, color, alpha, rot) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rot || 0);
    ctx.globalAlpha = clamp(alpha === undefined ? 1 : alpha, 0, 1);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 0.14, -s * 0.14, s, 0);
    ctx.quadraticCurveTo(s * 0.14, s * 0.14, 0, s);
    ctx.quadraticCurveTo(-s * 0.14, s * 0.14, -s, 0);
    ctx.quadraticCurveTo(-s * 0.14, -s * 0.14, 0, -s);
    ctx.fill();
    ctx.restore();
  }
  /* 5芒星 */
  function star5(ctx, x, y, r, rot, fill, stroke, lw) {
    var pts = [], i, a, rr;
    for (i = 0; i < 10; i++) {
      a = rot + i * Math.PI / 5 - Math.PI / 2;
      rr = (i % 2 === 0) ? r : r * 0.45;
      pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
    }
    poly(ctx, pts, fill, stroke, lw);
  }
  /* 周囲を漂う光の粒（決定的配置＋tで明滅） */
  function motes(ctx, x, y, r, t, color, count, seed) {
    var i, a, d, px, py, tw;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (i = 0; i < count; i++) {
      a = hash(seed + i * 3.1) * TAU + t * (0.25 + hash(seed + i) * 0.5) * (i % 2 ? 1 : -1);
      d = r * (0.75 + hash(seed + i * 7.7) * 0.85);
      px = x + Math.cos(a) * d;
      py = y + Math.sin(a) * d * 0.72 - Math.sin(t * 1.6 + i * 1.7) * r * 0.12;
      tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.2 + i * 2.39));
      circ(ctx, px, py, r * 0.045 * tw + 0.6, withAlpha(color, 0.75 * tw));
    }
    ctx.restore();
  }
  /* 魔法陣リング（回転する刻み＋ルーン文字風の短線） */
  function runeRing(ctx, x, y, r, t, color, alpha, squash) {
    var i, a, x1, y1, x2, y2;
    ctx.save();
    ctx.translate(x, y); ctx.scale(1, squash || 0.42);
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, r * 0.035);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
    ctx.lineWidth = Math.max(0.8, r * 0.02);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 0, TAU); ctx.stroke();
    for (i = 0; i < 16; i++) {
      a = t * 0.7 + i * TAU / 16;
      x1 = Math.cos(a) * r * 0.86; y1 = Math.sin(a) * r * 0.86;
      x2 = Math.cos(a) * r * (i % 4 === 0 ? 1.08 : 0.98); y2 = Math.sin(a) * r * (i % 4 === 0 ? 1.08 : 0.98);
      seg(ctx, x1, y1, x2, y2, color, Math.max(1, r * 0.03));
      if (i % 2 === 0) {
        var bx = Math.cos(a + 0.12) * r * 0.91, by = Math.sin(a + 0.12) * r * 0.91;
        seg(ctx, bx, by, bx + Math.cos(a + 1.2) * r * 0.07, by + Math.sin(a + 1.2) * r * 0.07, color, Math.max(0.8, r * 0.022));
      }
    }
    ctx.restore();
  }
  /* 炎（燭台・松明・祭壇共用） */
  function flame(ctx, x, y, s, t, phase) {
    var sway = Math.sin(t * 9 + phase) * 0.16 + Math.sin(t * 23 + phase * 2) * 0.06;
    var h = s * (1 + Math.sin(t * 11 + phase) * 0.14);
    ctx.save();
    ctx.translate(x, y);
    drawGlow(ctx, 0, -h * 0.4, s * 2.6, '#ffb347', 0.34);
    var layers = [
      [1.0, 'rgba(255,110,30,0.85)'],
      [0.68, 'rgba(255,180,60,0.95)'],
      [0.4, 'rgba(255,240,190,1)']
    ];
    for (var i = 0; i < layers.length; i++) {
      var k = layers[i][0];
      ctx.fillStyle = layers[i][1];
      ctx.beginPath();
      ctx.moveTo(-s * 0.42 * k, 0);
      ctx.quadraticCurveTo(-s * 0.5 * k, -h * 0.55 * k, sway * s * k, -h * k);
      ctx.quadraticCurveTo(s * 0.5 * k, -h * 0.55 * k, s * 0.42 * k, 0);
      ctx.quadraticCurveTo(0, s * 0.22 * k, -s * 0.42 * k, 0);
      ctx.fill();
    }
    ctx.restore();
  }
  /* 開いた本（主人公・祭壇・机・商人共用） */
  function openBook(ctx, x, y, w, angle, cover, accent, t) {
    var h = w * 0.72, flip = t ? Math.sin(t * 2.4) * 0.06 : 0;
    ctx.save();
    ctx.translate(x, y); ctx.rotate(angle || 0);
    /* 表紙 */
    rrect(ctx, -w / 2, -h / 2, w, h, w * 0.08, shade(cover, -0.25), shade(cover, -0.55), Math.max(1, w * 0.03));
    /* ページ左右 */
    var pageGradL = vGrad(ctx, 0, -h / 2, h / 2, [[0, '#fff8e6'], [1, '#ecd9ae']]);
    var pageGradR = vGrad(ctx, 0, -h / 2, h / 2, [[0, '#fffdf2'], [1, '#f2e2ba']]);
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.42);
    ctx.quadraticCurveTo(-w * 0.28, -h * (0.52 + flip), -w * 0.46, -h * 0.4);
    ctx.lineTo(-w * 0.46, h * 0.4);
    ctx.quadraticCurveTo(-w * 0.28, h * 0.3, 0, h * 0.42);
    ctx.closePath(); ctx.fillStyle = pageGradL; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.42);
    ctx.quadraticCurveTo(w * 0.28, -h * (0.52 - flip), w * 0.46, -h * 0.4);
    ctx.lineTo(w * 0.46, h * 0.4);
    ctx.quadraticCurveTo(w * 0.28, h * 0.3, 0, h * 0.42);
    ctx.closePath(); ctx.fillStyle = pageGradR; ctx.fill();
    seg(ctx, 0, -h * 0.42, 0, h * 0.42, 'rgba(120,90,40,0.55)', Math.max(1, w * 0.025));
    /* 文字行 */
    ctx.strokeStyle = 'rgba(90,70,110,0.65)';
    ctx.lineWidth = Math.max(0.8, w * 0.022);
    ctx.lineCap = 'round';
    var i, ly;
    for (i = 0; i < 3; i++) {
      ly = -h * 0.24 + i * h * 0.24;
      ctx.beginPath(); ctx.moveTo(-w * 0.38, ly); ctx.quadraticCurveTo(-w * 0.2, ly - h * 0.05, -w * 0.07, ly); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w * 0.07, ly); ctx.quadraticCurveTo(w * 0.2, ly - h * 0.05, w * 0.38, ly); ctx.stroke();
    }
    if (accent) circ(ctx, 0, 0, w * 0.055, accent, shade(accent, -0.4), 1);
    ctx.restore();
  }
  /* 閉じた本（背表紙が見える向き） */
  function closedBook(ctx, x, y, w, h, angle, cover, accent) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(angle || 0);
    rrect(ctx, -w / 2, -h / 2, w, h, w * 0.1,
      vGrad(ctx, 0, -h / 2, h / 2, [[0, shade(cover, 0.22)], [0.5, cover], [1, shade(cover, -0.3)]]),
      shade(cover, -0.55), Math.max(1, w * 0.045));
    /* ページ側面 */
    rrect(ctx, -w / 2 + w * 0.1, h / 2 - h * 0.14, w * 0.8, h * 0.1, 2, '#f4e7c4');
    /* 金の装飾枠と宝石 */
    rrect(ctx, -w * 0.36, -h * 0.38, w * 0.72, h * 0.62, w * 0.06, null, withAlpha(accent || '#ffd76a', 0.9), Math.max(1, w * 0.035));
    poly(ctx, [[0, -h * 0.2], [w * 0.13, -h * 0.07], [0, h * 0.06], [-w * 0.13, -h * 0.07]],
      accent || '#ffd76a', shade(accent || '#ffd76a', -0.45), 1);
    seg(ctx, -w / 2, -h * 0.32, -w / 2 + w * 0.12, -h * 0.32, withAlpha(accent || '#ffd76a', 0.8), Math.max(1, w * 0.04));
    seg(ctx, -w / 2, h * 0.18, -w / 2 + w * 0.12, h * 0.18, withAlpha(accent || '#ffd76a', 0.8), Math.max(1, w * 0.04));
    ctx.restore();
  }
  /* 王冠（elite / boss） */
  function crown(ctx, x, y, w, t, gemColor) {
    var h = w * 0.62, bob = Math.sin(t * 2.6) * w * 0.03;
    ctx.save();
    ctx.translate(x, y + bob);
    drawGlow(ctx, 0, 0, w * 0.95, '#ffd76a', 0.4);
    var gold = vGrad(ctx, 0, -h, h * 0.4, [[0, '#ffeeb0'], [0.45, '#f5c542'], [1, '#c98a1b']]);
    poly(ctx, [
      [-w / 2, h * 0.35], [-w / 2, -h * 0.45], [-w * 0.26, -h * 0.05], [0, -h * 0.85],
      [w * 0.26, -h * 0.05], [w / 2, -h * 0.45], [w / 2, h * 0.35]
    ], gold, '#8a5a10', Math.max(1, w * 0.045));
    rrect(ctx, -w / 2, h * 0.18, w, h * 0.3, w * 0.06, vGrad(ctx, 0, h * 0.18, h * 0.48, [[0, '#f5c542'], [1, '#b97e14']]), '#8a5a10', Math.max(1, w * 0.04));
    circ(ctx, -w / 2, -h * 0.52, w * 0.09, '#ffeeb0', '#8a5a10', 1);
    circ(ctx, 0, -h * 0.93, w * 0.11, '#ffeeb0', '#8a5a10', 1);
    circ(ctx, w / 2, -h * 0.52, w * 0.09, '#ffeeb0', '#8a5a10', 1);
    poly(ctx, [[0, h * 0.02], [w * 0.1, h * 0.2], [0, h * 0.38], [-w * 0.1, h * 0.2]], gemColor || '#e64560', shade(gemColor || '#e64560', -0.4), 1);
    circ(ctx, -w * 0.3, h * 0.32, w * 0.055, '#4fc3e8');
    circ(ctx, w * 0.3, h * 0.32, w * 0.055, '#4fc3e8');
    sparkle(ctx, w * 0.34, -h * 0.4, w * 0.16 * (0.7 + 0.3 * Math.sin(t * 5)), '#fff3c4', 0.9, t);
    ctx.restore();
  }
  /* 怒り目ペア（敵共用）cx,cy 中心、gap 間隔、s サイズ、lookX/Y 視線 */
  function angryEyes(ctx, cx, cy, gap, s, iris, lookX, lookY, flash) {
    var side, ex;
    for (side = -1; side <= 1; side += 2) {
      ex = cx + side * gap;
      ell(ctx, ex, cy, s * 0.62, s * 0.78, flashed('#fff6e8', flash));
      circ(ctx, ex + (lookX || 0) * s * 0.22, cy + (lookY || 0) * s * 0.22, s * 0.34, flashed(iris, flash));
      circ(ctx, ex + (lookX || 0) * s * 0.22, cy + (lookY || 0) * s * 0.22, s * 0.17, '#14081f');
      circ(ctx, ex - s * 0.12, cy - s * 0.24, s * 0.11, 'rgba(255,255,255,0.95)');
      /* つり眉 */
      seg(ctx, ex - side * s * 0.55, cy - s * 0.95, ex + side * s * 0.5, cy - s * 0.62,
        flashed('#241033', flash), Math.max(1.4, s * 0.3));
    }
  }
  /* 牙のある口 */
  function fangedMouth(ctx, cx, cy, w, h, open, flash) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, w / 2, h / 2 * (0.35 + open * 0.65), 0, 0, Math.PI);
    ctx.closePath();
    ctx.fillStyle = flashed('#3d0a1e', flash); ctx.fill();
    ctx.clip();
    ell(ctx, cx, cy + h * 0.42, w * 0.3, h * 0.3, flashed('#c94f6d', flash));
    var n = 5, i, fx;
    for (i = 0; i < n; i++) {
      fx = cx - w * 0.4 + i * w * 0.2;
      poly(ctx, [[fx - w * 0.07, cy - h * 0.05], [fx + w * 0.07, cy - h * 0.05], [fx, cy + h * (i % 2 ? 0.3 : 0.48)]],
        flashed('#fff8ea', flash));
    }
    ctx.restore();
  }

  /* ============================================================
   * 主人公：司書
   * ============================================================ */
  function classKind(classId) {
    var s = String(classId === undefined || classId === null ? '' : classId).toLowerCase();
    if (/knight|warden|guard|paladin|騎士|守/.test(s)) return 'knight';
    if (/rogue|thief|assassin|shadow|盗|影/.test(s)) return 'rogue';
    if (/cleric|heal|priest|saint|僧|聖/.test(s)) return 'cleric';
    if (/alchem|potion|chem|錬/.test(s)) return 'alchemist';
    if (/bard|poet|music|吟|詩/.test(s)) return 'bard';
    if (/witch|mage|wizard|sorc|魔/.test(s)) return 'mage';
    return 'librarian';
  }

  function drawPlayer(ctx, o) {
    if (!ctx || !o) return;
    var x = o.x || 0, y = o.y || 0, r = Math.max(6, o.r || 18);
    var t = o.t || 0, dir = o.dir || 0, flash = clamp(o.flash || 0, 0, 1);
    var color = o.color || '#5b4bc4', accent = o.accent || '#ffd76a';
    var kind = classKind(o.classId);
    var weapon = o.weapon || 'slash';
    var moving = !!o.moving;
    var face = Math.cos(dir) >= 0 ? 1 : -1;
    var step = moving ? Math.sin(t * 11) : 0;
    var bob = moving ? Math.abs(Math.sin(t * 11)) * r * 0.13 : Math.sin(t * 2.1) * r * 0.035;
    var sway = Math.sin(t * (moving ? 11 : 2.1)) * (moving ? 0.055 : 0.02);

    ctx.save();

    /* 影と淡いオーラ */
    groundShadow(ctx, x, y + r * 1.02, r * 0.92, 0.4);
    drawGlow(ctx, x, y - r * 0.1, r * 1.75, accent, 0.16 + 0.05 * Math.sin(t * 3));
    runeRing(ctx, x, y + r * 0.98, r * 1.12, t, withAlpha(accent, 0.5), 0.4, 0.36);

    ctx.translate(x, y - bob);
    ctx.rotate(sway);

    /* なびくマフラー／スカーフ（進行方向の逆へ） */
    var scarfWave = Math.sin(t * (moving ? 9 : 3.2)) * r * 0.14;
    ctx.beginPath();
    ctx.moveTo(-face * r * 0.28, -r * 0.42);
    ctx.quadraticCurveTo(-face * r * 1.05, -r * 0.3 + scarfWave, -face * r * 1.42, -r * 0.02 + scarfWave * 1.5);
    ctx.quadraticCurveTo(-face * r * 1.0, r * 0.12 + scarfWave, -face * r * 0.3, -r * 0.08);
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, -r * 0.5, r * 0.2, [[0, flashed(shade(accent, 0.15), flash)], [1, flashed(shade(accent, -0.3), flash)]]);
    ctx.fill();
    sparkle(ctx, -face * r * 1.4, -r * 0.02 + scarfWave * 1.5, r * 0.14, withAlpha(accent, 0.9), 0.8, t * 2);

    /* ブーツ（歩行で交互に） */
    var footL = moving ? Math.sin(t * 11) * r * 0.34 : r * 0.1;
    var footR = moving ? Math.sin(t * 11 + Math.PI) * r * 0.34 : -r * 0.1;
    ell(ctx, -r * 0.3 + footL * 0.4, r * 1.0 - Math.max(0, footL) * 0.25, r * 0.24, r * 0.13, flashed('#3a2440', flash));
    ell(ctx, r * 0.3 + footR * 0.4, r * 1.0 - Math.max(0, footR) * 0.25, r * 0.24, r * 0.13, flashed('#3a2440', flash));

    /* ローブ本体（裾が波打つ） */
    var hemWave = Math.sin(t * (moving ? 11 : 2.6)) * r * 0.07;
    var robeGrad = vGrad(ctx, 0, -r * 0.55, r * 1.05, [
      [0, flashed(shade(color, 0.28), flash)],
      [0.45, flashed(color, flash)],
      [1, flashed(shade(color, -0.42), flash)]
    ]);
    ctx.beginPath();
    ctx.moveTo(-r * 0.52, -r * 0.42);
    ctx.quadraticCurveTo(-r * 0.78, r * 0.25, -r * 0.82, r * 0.88 + hemWave);
    ctx.quadraticCurveTo(-r * 0.55, r * 0.72 - hemWave, -r * 0.3, r * 0.94 + hemWave);
    ctx.quadraticCurveTo(0, r * 0.76 - hemWave, r * 0.3, r * 0.94 + hemWave);
    ctx.quadraticCurveTo(r * 0.55, r * 0.72 - hemWave, r * 0.82, r * 0.88 + hemWave);
    ctx.quadraticCurveTo(r * 0.78, r * 0.25, r * 0.52, -r * 0.42);
    ctx.quadraticCurveTo(0, -r * 0.62, -r * 0.52, -r * 0.42);
    ctx.closePath();
    ctx.fillStyle = robeGrad; ctx.fill();
    ctx.strokeStyle = flashed(shade(color, -0.55), flash);
    ctx.lineWidth = Math.max(1.2, r * 0.06); ctx.lineJoin = 'round'; ctx.stroke();

    /* ローブの前合わせ・金縁・星屑模様 */
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.4);
    ctx.quadraticCurveTo(face * r * 0.16, r * 0.25, face * r * 0.1, r * 0.88);
    ctx.strokeStyle = withAlpha(accent, 0.85); ctx.lineWidth = Math.max(1.2, r * 0.055); ctx.stroke();
    var i, sx, sy;
    for (i = 0; i < 7; i++) {
      sx = (hash(i * 3.7 + 1) - 0.5) * r * 1.15;
      sy = -r * 0.1 + hash(i * 9.1 + 2) * r * 0.85;
      sparkle(ctx, sx, sy, r * 0.07, withAlpha(accent, 0.75), 0.55 + 0.45 * Math.sin(t * 3 + i * 1.8), i);
    }
    /* ベルトと鍵束 */
    rrect(ctx, -r * 0.56, r * 0.22, r * 1.12, r * 0.17, r * 0.07,
      flashed('#4a2c1a', flash), flashed('#2c180c', flash), 1);
    rrect(ctx, -r * 0.13, r * 0.2, r * 0.26, r * 0.21, r * 0.05,
      vGrad(ctx, 0, r * 0.2, r * 0.41, [[0, '#ffeeb0'], [1, '#c98a1b']]), '#8a5a10', 1);
    circ(ctx, r * 0.44, r * 0.48, r * 0.09, null, '#e8c15a', Math.max(1.2, r * 0.05));
    seg(ctx, r * 0.44, r * 0.56, r * 0.44, r * 0.78, '#e8c15a', Math.max(1.4, r * 0.06));
    seg(ctx, r * 0.44, r * 0.7, r * 0.56, r * 0.7, '#e8c15a', Math.max(1.2, r * 0.05));
    /* 胸のブローチ */
    poly(ctx, [[0, -r * 0.34], [r * 0.13, -r * 0.2], [0, -r * 0.06], [-r * 0.13, -r * 0.2]],
      flashed(accent, flash), shade(accent, -0.45), 1);
    circ(ctx, -r * 0.03, -r * 0.24, r * 0.035, 'rgba(255,255,255,0.9)');

    /* 肩当て（騎士系は大きく） */
    var pauldron = kind === 'knight' ? r * 0.34 : r * 0.24;
    ell(ctx, -r * 0.54, -r * 0.36, pauldron, pauldron * 0.8,
      vGrad(ctx, 0, -r * 0.6, -r * 0.1, [[0, flashed(shade(color, 0.45), flash)], [1, flashed(shade(color, -0.2), flash)]]),
      flashed(shade(color, -0.5), flash), Math.max(1, r * 0.045));
    ell(ctx, r * 0.54, -r * 0.36, pauldron, pauldron * 0.8,
      vGrad(ctx, 0, -r * 0.6, -r * 0.1, [[0, flashed(shade(color, 0.45), flash)], [1, flashed(shade(color, -0.2), flash)]]),
      flashed(shade(color, -0.5), flash), Math.max(1, r * 0.045));
    if (kind === 'knight') {
      circ(ctx, -r * 0.54, -r * 0.4, r * 0.09, flashed(accent, flash));
      circ(ctx, r * 0.54, -r * 0.4, r * 0.09, flashed(accent, flash));
    }

    /* 腕：武器を持つ手は向きへ、反対の手は本を持つ */
    var handX = Math.cos(dir) * r * 0.92;
    var handY = -r * 0.05 + Math.sin(dir) * r * 0.55;
    var shoulderX = face * r * 0.5, shoulderY = -r * 0.3;
    curve(ctx, shoulderX, shoulderY, (shoulderX + handX) / 2, (shoulderY + handY) / 2 + r * 0.22,
      handX, handY, flashed(shade(color, -0.12), flash), r * 0.34);
    curve(ctx, shoulderX, shoulderY, (shoulderX + handX) / 2, (shoulderY + handY) / 2 + r * 0.22,
      handX, handY, withAlpha(accent, 0.55), r * 0.1);
    circ(ctx, handX, handY, r * 0.16, flashed('#ffd9b3', flash), flashed('#d99a68', flash), 1);

    var bookX = -face * r * 0.78, bookY = r * 0.12 + Math.sin(t * 2.4) * r * 0.04;
    curve(ctx, -face * r * 0.5, -r * 0.28, -face * r * 0.85, r * 0.05, bookX, bookY + r * 0.1,
      flashed(shade(color, -0.12), flash), r * 0.3);
    if (kind === 'cleric') {
      /* 聖職者はランタン */
      drawGlow(ctx, bookX, bookY, r * 1.15, '#ffcf7a', 0.5);
      rrect(ctx, bookX - r * 0.2, bookY - r * 0.26, r * 0.4, r * 0.52, r * 0.07,
        'rgba(255,214,130,0.9)', '#8a5a10', Math.max(1.2, r * 0.05));
      flame(ctx, bookX, bookY + r * 0.14, r * 0.2, t, 1.3);
      seg(ctx, bookX - r * 0.2, bookY - r * 0.26, bookX + r * 0.2, bookY - r * 0.26, '#8a5a10', r * 0.07);
    } else if (kind === 'alchemist') {
      /* 錬金術師は薬瓶 */
      drawGlow(ctx, bookX, bookY, r * 0.8, '#7be495', 0.45);
      circ(ctx, bookX, bookY + r * 0.08, r * 0.27, 'rgba(140,240,170,0.75)', '#2e7d4f', Math.max(1.2, r * 0.05));
      rrect(ctx, bookX - r * 0.09, bookY - r * 0.34, r * 0.18, r * 0.24, r * 0.04, 'rgba(200,255,220,0.8)', '#2e7d4f', 1);
      circ(ctx, bookX - r * 0.08, bookY + r * 0.02 + Math.sin(t * 5) * r * 0.05, r * 0.06, 'rgba(255,255,255,0.85)');
      circ(ctx, bookX + r * 0.1, bookY + r * 0.16 + Math.cos(t * 4.2) * r * 0.04, r * 0.045, 'rgba(255,255,255,0.8)');
    } else {
      openBook(ctx, bookX, bookY, r * 0.85, face * -0.18, color, accent, t);
    }

    /* 武器 */
    drawPlayerWeapon(ctx, weapon, handX, handY, dir, r, t, color, accent, flash);

    /* 頭 */
    var headY = -r * 0.78, headR = r * 0.44;
    var lookX = Math.cos(dir) * r * 0.07, lookY = Math.sin(dir) * r * 0.04;
    /* 後ろ髪 */
    ell(ctx, -face * r * 0.1, headY + r * 0.16, headR * 1.02, headR * 1.12, flashed(shade(color, -0.35), flash));
    circ(ctx, face * r * 0.04, headY, headR,
      rGrad(ctx, face * r * 0.04 - headR * 0.3, headY - headR * 0.35, headR * 0.2, headR * 1.25,
        [[0, flashed('#ffe6c8', flash)], [1, flashed('#f2bd8d', flash)]]),
      flashed('#d99a68', flash), 1);
    /* 前髪 */
    ctx.beginPath();
    ctx.ellipse(face * r * 0.04, headY - headR * 0.42, headR * 0.98, headR * 0.62, 0, Math.PI, TAU);
    ctx.quadraticCurveTo(face * r * 0.04 + headR * 0.4, headY - headR * 0.18, face * r * 0.04 + headR * 0.12, headY - headR * 0.34);
    ctx.quadraticCurveTo(face * r * 0.04 - headR * 0.2, headY - headR * 0.12, face * r * 0.04 - headR * 0.98, headY - headR * 0.42);
    ctx.closePath();
    ctx.fillStyle = flashed(shade(color, -0.18), flash); ctx.fill();
    /* 目・頬・口 */
    var eyeY = headY + headR * 0.08;
    ell(ctx, face * r * 0.04 - headR * 0.36 + lookX, eyeY + lookY, headR * 0.13, headR * 0.2, '#2a1638');
    ell(ctx, face * r * 0.04 + headR * 0.36 + lookX, eyeY + lookY, headR * 0.13, headR * 0.2, '#2a1638');
    circ(ctx, face * r * 0.04 - headR * 0.4 + lookX, eyeY - headR * 0.07 + lookY, headR * 0.05, '#fff');
    circ(ctx, face * r * 0.04 + headR * 0.32 + lookX, eyeY - headR * 0.07 + lookY, headR * 0.05, '#fff');
    ell(ctx, face * r * 0.04 - headR * 0.62, headY + headR * 0.38, headR * 0.2, headR * 0.11, 'rgba(250,140,150,0.55)');
    ell(ctx, face * r * 0.04 + headR * 0.62, headY + headR * 0.38, headR * 0.2, headR * 0.11, 'rgba(250,140,150,0.55)');
    ctx.beginPath();
    ctx.arc(face * r * 0.04 + lookX, headY + headR * 0.34, headR * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.strokeStyle = '#a85a4a'; ctx.lineWidth = Math.max(1, r * 0.045); ctx.lineCap = 'round'; ctx.stroke();
    /* 眼鏡（司書・学者系） */
    if (kind === 'librarian' || kind === 'mage') {
      ctx.strokeStyle = 'rgba(240,200,110,0.95)';
      ctx.lineWidth = Math.max(1.1, r * 0.05);
      ctx.beginPath(); ctx.arc(face * r * 0.04 - headR * 0.36 + lookX, eyeY + lookY, headR * 0.3, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(face * r * 0.04 + headR * 0.36 + lookX, eyeY + lookY, headR * 0.3, 0, TAU); ctx.stroke();
      seg(ctx, face * r * 0.04 - headR * 0.06 + lookX, eyeY + lookY, face * r * 0.04 + headR * 0.06 + lookX, eyeY + lookY,
        'rgba(240,200,110,0.95)', Math.max(1, r * 0.04));
    }

    /* 帽子・頭装備（classId で変化） */
    drawPlayerHat(ctx, kind, face * r * 0.04, headY, headR, r, t, color, accent, flash, face);

    /* 周回武器の浮遊本／オーブ */
    if (weapon === 'orbit') {
      for (i = 0; i < 3; i++) {
        var oa = t * 2.6 + i * TAU / 3;
        var ox = Math.cos(oa) * r * 1.5, oy = -r * 0.15 + Math.sin(oa) * r * 0.85;
        var behind = Math.sin(oa) < -0.55;
        ctx.save();
        if (behind) ctx.globalAlpha = 0.55;
        drawGlow(ctx, ox, oy, r * 0.55, accent, 0.55);
        closedBook(ctx, ox, oy, r * 0.42, r * 0.54, oa + Math.PI / 2, color, accent);
        ctx.restore();
      }
    }

    /* 被弾フラッシュ */
    if (flash > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ell(ctx, 0, -r * 0.1, r * 1.05, r * 1.35, 'rgba(255,255,255,' + (flash * 0.55) + ')');
      ctx.restore();
    }
    motes(ctx, 0, -r * 0.2, r * 1.25, t, accent, 5, 17);
    ctx.restore();
  }

  function drawPlayerWeapon(ctx, weapon, hx, hy, dir, r, t, color, accent, flash) {
    ctx.save();
    ctx.translate(hx, hy); ctx.rotate(dir);
    if (weapon === 'bolt') {
      /* 杖：長い柄＋発光する宝玉＋回るリング */
      seg(ctx, -r * 0.55, 0, r * 1.15, 0, flashed('#5a3a22', flash), r * 0.13);
      seg(ctx, -r * 0.55, -r * 0.03, r * 1.15, -r * 0.03, flashed('#8a5f38', flash), r * 0.05);
      var pulse = 1 + Math.sin(t * 4.5) * 0.14;
      drawGlow(ctx, r * 1.32, 0, r * 0.85 * pulse, accent, 0.75);
      circ(ctx, r * 1.32, 0, r * 0.27 * pulse,
        rGrad(ctx, r * 1.22, -r * 0.1, r * 0.04, r * 0.3,
          [[0, '#ffffff'], [0.35, flashed(shade(accent, 0.35), flash)], [1, flashed(shade(accent, -0.35), flash)]]),
        shade(accent, -0.5), 1);
      ctx.save();
      ctx.translate(r * 1.32, 0); ctx.rotate(t * 2.2);
      ctx.strokeStyle = withAlpha(accent, 0.85); ctx.lineWidth = Math.max(1, r * 0.045);
      ctx.beginPath(); ctx.ellipse(0, 0, r * 0.44, r * 0.16, 0, 0, TAU); ctx.stroke();
      ctx.restore();
      /* 杖を掴む蔓 */
      curve(ctx, r * 0.95, r * 0.1, r * 1.12, -r * 0.24, r * 1.3, -r * 0.2, flashed('#5a3a22', flash), r * 0.07);
      curve(ctx, r * 0.95, -r * 0.1, r * 1.12, r * 0.24, r * 1.3, r * 0.2, flashed('#5a3a22', flash), r * 0.07);
      sparkle(ctx, r * 1.32, -r * 0.34, r * 0.16, '#fff6d8', 0.7 + 0.3 * Math.sin(t * 6), t * 3);
    } else if (weapon === 'orbit') {
      /* 短いワンド（本体は周回の本） */
      seg(ctx, -r * 0.3, 0, r * 0.62, 0, flashed('#5a3a22', flash), r * 0.11);
      drawGlow(ctx, r * 0.72, 0, r * 0.5, accent, 0.7);
      star5(ctx, r * 0.72, 0, r * 0.24, t * 2.5,
        vGrad(ctx, 0, -r * 0.24, r * 0.24, [[0, '#ffeeb0'], [1, '#d99a1f']]), '#8a5a10', 1);
    } else {
      /* slash：羽根ペンの剣 */
      seg(ctx, -r * 0.34, 0, r * 0.12, 0, flashed('#3a2440', flash), r * 0.15);
      circ(ctx, -r * 0.38, 0, r * 0.11, flashed(accent, flash), shade(accent, -0.45), 1);
      /* 鍔 */
      poly(ctx, [[r * 0.1, -r * 0.3], [r * 0.24, 0], [r * 0.1, r * 0.3], [r * 0.02, 0]],
        vGrad(ctx, 0, -r * 0.3, r * 0.3, [[0, '#ffeeb0'], [1, '#c98a1b']]), '#8a5a10', 1);
      /* 刀身（羽根の形） */
      var blade = vGrad(ctx, 0, -r * 0.2, r * 0.2, [
        [0, flashed('#ffffff', flash)], [0.45, flashed('#cfe4ff', flash)], [1, flashed(shade(color, 0.25), flash)]
      ]);
      ctx.beginPath();
      ctx.moveTo(r * 0.16, -r * 0.13);
      ctx.quadraticCurveTo(r * 0.95, -r * 0.3, r * 1.55, 0);
      ctx.quadraticCurveTo(r * 0.95, r * 0.16, r * 0.16, r * 0.13);
      ctx.closePath();
      ctx.fillStyle = blade; ctx.fill();
      ctx.strokeStyle = flashed(shade(color, -0.3), flash);
      ctx.lineWidth = Math.max(1, r * 0.04); ctx.lineJoin = 'round'; ctx.stroke();
      seg(ctx, r * 0.22, 0, r * 1.42, 0, withAlpha(accent, 0.9), Math.max(1, r * 0.045));
      /* 羽根の筋 */
      var i;
      for (i = 0; i < 4; i++) {
        var bx = r * (0.45 + i * 0.24);
        seg(ctx, bx, 0, bx + r * 0.16, -r * (0.16 - i * 0.025), 'rgba(120,150,220,0.55)', Math.max(0.8, r * 0.03));
      }
      drawGlow(ctx, r * 1.5, 0, r * 0.42, accent, 0.5);
    }
    ctx.restore();
  }

  function drawPlayerHat(ctx, kind, cx, headY, headR, r, t, color, accent, flash, face) {
    var topY = headY - headR * 0.72;
    if (kind === 'knight') {
      /* 兜＋羽根飾り */
      ctx.beginPath();
      ctx.ellipse(cx, headY - headR * 0.18, headR * 1.08, headR * 0.95, 0, Math.PI, TAU);
      ctx.lineTo(cx + headR * 1.08, headY - headR * 0.18);
      ctx.closePath();
      ctx.fillStyle = vGrad(ctx, 0, topY - headR * 0.4, headY, [[0, flashed('#e8eef8', flash)], [0.6, flashed('#aebdd4', flash)], [1, flashed('#7488a8', flash)]]);
      ctx.fill();
      ctx.strokeStyle = flashed('#4c5c78', flash); ctx.lineWidth = Math.max(1, r * 0.045); ctx.stroke();
      rrect(ctx, cx - headR * 1.08, headY - headR * 0.3, headR * 2.16, headR * 0.24, headR * 0.1,
        flashed(accent, flash), shade(accent, -0.45), 1);
      seg(ctx, cx, topY - headR * 0.25, cx, headY - headR * 0.3, flashed('#7488a8', flash), Math.max(1.2, r * 0.06));
      var plumeWave = Math.sin(t * 5) * headR * 0.12;
      ctx.beginPath();
      ctx.moveTo(cx - face * headR * 0.1, topY - headR * 0.3);
      ctx.quadraticCurveTo(cx - face * headR * 0.9, topY - headR * 0.95 + plumeWave, cx - face * headR * 1.45, topY - headR * 0.35 + plumeWave * 1.6);
      ctx.quadraticCurveTo(cx - face * headR * 0.8, topY - headR * 0.25, cx + face * headR * 0.15, topY - headR * 0.18);
      ctx.closePath();
      ctx.fillStyle = vGrad(ctx, 0, topY - headR, topY, [[0, flashed(shade(accent, 0.3), flash)], [1, flashed(shade(accent, -0.3), flash)]]);
      ctx.fill();
      circ(ctx, cx, headY - headR * 0.18, headR * 0.16, flashed(accent, flash), shade(accent, -0.45), 1);
    } else if (kind === 'rogue') {
      /* フード */
      ctx.beginPath();
      ctx.ellipse(cx - face * headR * 0.08, headY - headR * 0.22, headR * 1.22, headR * 1.18, 0, Math.PI * 0.95, TAU * 1.02);
      ctx.quadraticCurveTo(cx + face * headR * 1.15, headY + headR * 0.55, cx + face * headR * 0.55, headY + headR * 0.72);
      ctx.quadraticCurveTo(cx, headY + headR * 0.45, cx - face * headR * 0.75, headY + headR * 0.7);
      ctx.quadraticCurveTo(cx - face * headR * 1.3, headY + headR * 0.4, cx - face * headR * 1.28, headY - headR * 0.22);
      ctx.closePath();
      /* 顔の部分をくり抜く */
      ctx.ellipse(cx + face * headR * 0.1, headY + headR * 0.05, headR * 0.94, headR * 1.0, 0, 0, TAU);
      ctx.fillStyle = vGrad(ctx, 0, topY - headR * 0.5, headY + headR, [[0, flashed(shade(color, 0.2), flash)], [1, flashed(shade(color, -0.45), flash)]]);
      ctx.fill('evenodd');
      ctx.strokeStyle = flashed(shade(color, -0.6), flash); ctx.lineWidth = Math.max(1, r * 0.045); ctx.stroke();
      /* 顔まわりの縁取り（顔を再表示するため内側をくり抜く代わりに縁だけ描く） */
      ctx.beginPath();
      ctx.ellipse(cx + face * headR * 0.1, headY + headR * 0.02, headR * 0.92, headR * 0.98, 0, Math.PI * 1.05, TAU * 0.98);
      ctx.strokeStyle = withAlpha(accent, 0.9); ctx.lineWidth = Math.max(1.4, r * 0.07); ctx.stroke();
      poly(ctx, [[cx - face * headR * 0.2, topY - headR * 0.42], [cx - face * headR * 1.05, topY - headR * 0.95], [cx - face * headR * 0.75, topY - headR * 0.1]],
        flashed(shade(color, -0.25), flash), flashed(shade(color, -0.55), flash), 1);
    } else if (kind === 'cleric') {
      /* 光輪＋ヴェール */
      ctx.save();
      ctx.translate(cx, topY - headR * 0.42);
      drawGlow(ctx, 0, 0, headR * 1.5, '#ffe9a8', 0.55);
      ctx.strokeStyle = 'rgba(255,220,130,0.95)';
      ctx.lineWidth = Math.max(1.6, r * 0.08);
      ctx.beginPath(); ctx.ellipse(0, 0, headR * 0.85, headR * 0.3, Math.sin(t * 1.8) * 0.08, 0, TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,246,210,0.8)';
      ctx.lineWidth = Math.max(1, r * 0.04);
      ctx.beginPath(); ctx.ellipse(0, 0, headR * 0.68, headR * 0.22, Math.sin(t * 1.8) * 0.08, 0, TAU); ctx.stroke();
      ctx.restore();
      ctx.beginPath();
      ctx.ellipse(cx, headY - headR * 0.3, headR * 1.12, headR * 0.8, 0, Math.PI, TAU);
      ctx.quadraticCurveTo(cx - headR * 1.25, headY + headR * 0.9, cx - headR * 0.7, headY + headR * 1.0);
      ctx.quadraticCurveTo(cx, headY + headR * 0.55, cx + headR * 0.7, headY + headR * 1.0);
      ctx.quadraticCurveTo(cx + headR * 1.25, headY + headR * 0.9, cx + headR * 1.12, headY - headR * 0.3);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,250,238,' + (0.34 + flash * 0.4) + ')'; ctx.fill();
      ctx.strokeStyle = withAlpha(accent, 0.75); ctx.lineWidth = Math.max(1, r * 0.04); ctx.stroke();
      circ(ctx, cx, topY + headR * 0.12, headR * 0.15, flashed(accent, flash), shade(accent, -0.45), 1);
    } else if (kind === 'alchemist') {
      /* キャップ＋ゴーグル */
      ctx.beginPath();
      ctx.ellipse(cx, headY - headR * 0.35, headR * 1.05, headR * 0.78, 0, Math.PI, TAU);
      ctx.closePath();
      ctx.fillStyle = vGrad(ctx, 0, topY - headR * 0.3, headY, [[0, flashed(shade(color, 0.3), flash)], [1, flashed(shade(color, -0.25), flash)]]);
      ctx.fill();
      ctx.strokeStyle = flashed(shade(color, -0.55), flash); ctx.lineWidth = Math.max(1, r * 0.045); ctx.stroke();
      ell(ctx, cx + face * headR * 0.75, headY - headR * 0.42, headR * 0.62, headR * 0.16, flashed(shade(color, -0.35), flash));
      var gy = topY + headR * 0.05;
      seg(ctx, cx - headR, gy, cx + headR, gy, '#4a2c1a', Math.max(1.4, r * 0.07));
      circ(ctx, cx - headR * 0.42, gy, headR * 0.34, 'rgba(150,230,255,0.75)', '#8a5a10', Math.max(1.4, r * 0.06));
      circ(ctx, cx + headR * 0.42, gy, headR * 0.34, 'rgba(150,230,255,0.75)', '#8a5a10', Math.max(1.4, r * 0.06));
      circ(ctx, cx - headR * 0.52, gy - headR * 0.12, headR * 0.09, 'rgba(255,255,255,0.95)');
      circ(ctx, cx + headR * 0.32, gy - headR * 0.12, headR * 0.09, 'rgba(255,255,255,0.95)');
    } else if (kind === 'bard') {
      /* 羽根付きベレー */
      ctx.save();
      ctx.translate(cx - face * headR * 0.12, topY + headR * 0.18); ctx.rotate(face * -0.16);
      ell(ctx, 0, 0, headR * 1.12, headR * 0.52,
        vGrad(ctx, 0, -headR * 0.5, headR * 0.5, [[0, flashed(shade(color, 0.35), flash)], [1, flashed(shade(color, -0.3), flash)]]),
        flashed(shade(color, -0.55), flash), Math.max(1, r * 0.045));
      circ(ctx, 0, -headR * 0.48, headR * 0.13, flashed(accent, flash));
      ctx.restore();
      var fw = Math.sin(t * 4) * headR * 0.1;
      ctx.beginPath();
      ctx.moveTo(cx + face * headR * 0.55, topY);
      ctx.quadraticCurveTo(cx + face * headR * 1.35, topY - headR * 1.15 + fw, cx + face * headR * 1.7, topY - headR * 1.5 + fw * 1.6);
      ctx.quadraticCurveTo(cx + face * headR * 1.15, topY - headR * 0.55, cx + face * headR * 0.8, topY + headR * 0.12);
      ctx.closePath();
      ctx.fillStyle = vGrad(ctx, 0, topY - headR * 1.5, topY, [[0, flashed(shade(accent, 0.35), flash)], [1, flashed(shade(accent, -0.25), flash)]]);
      ctx.fill();
      curve(ctx, cx + face * headR * 0.62, topY, cx + face * headR * 1.2, topY - headR * 0.8, cx + face * headR * 1.62, topY - headR * 1.42 + fw * 1.6,
        shade(accent, -0.45), Math.max(1, r * 0.04));
      /* 音符のきらめき */
      ctx.save();
      ctx.globalAlpha = 0.65 + 0.35 * Math.sin(t * 3.4);
      ctx.fillStyle = withAlpha(accent, 0.95);
      ctx.font = 'bold ' + Math.round(r * 0.62) + 'px serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('♪', cx + face * headR * 1.85, topY - headR * 0.5 + Math.sin(t * 2.6) * r * 0.1);
      ctx.restore();
    } else {
      /* 司書／魔術師：先の曲がった三角帽子 */
      ell(ctx, cx, topY + headR * 0.34, headR * 1.42, headR * 0.34,
        vGrad(ctx, 0, topY, topY + headR * 0.68, [[0, flashed(shade(color, 0.3), flash)], [1, flashed(shade(color, -0.4), flash)]]),
        flashed(shade(color, -0.6), flash), Math.max(1, r * 0.05));
      var tipSway = Math.sin(t * 2.8) * headR * 0.1;
      ctx.beginPath();
      ctx.moveTo(cx - headR * 0.92, topY + headR * 0.3);
      ctx.quadraticCurveTo(cx - headR * 0.55, topY - headR * 1.15, cx - face * headR * 0.15 + tipSway, topY - headR * 1.85);
      ctx.quadraticCurveTo(cx - face * headR * 0.95 + tipSway, topY - headR * 1.95, cx - face * headR * 1.25 + tipSway, topY - headR * 1.45);
      ctx.quadraticCurveTo(cx + face * headR * 0.35, topY - headR * 1.35, cx + headR * 0.92, topY + headR * 0.3);
      ctx.quadraticCurveTo(cx, topY + headR * 0.55, cx - headR * 0.92, topY + headR * 0.3);
      ctx.closePath();
      ctx.fillStyle = vGrad(ctx, 0, topY - headR * 1.9, topY + headR * 0.4, [
        [0, flashed(shade(color, 0.38), flash)], [0.55, flashed(color, flash)], [1, flashed(shade(color, -0.38), flash)]
      ]);
      ctx.fill();
      ctx.strokeStyle = flashed(shade(color, -0.6), flash);
      ctx.lineWidth = Math.max(1, r * 0.05); ctx.lineJoin = 'round'; ctx.stroke();
      /* 帽子の帯と星 */
      ctx.beginPath();
      ctx.moveTo(cx - headR * 0.88, topY + headR * 0.08);
      ctx.quadraticCurveTo(cx, topY + headR * 0.34, cx + headR * 0.88, topY + headR * 0.08);
      ctx.lineTo(cx + headR * 0.92, topY + headR * 0.3);
      ctx.quadraticCurveTo(cx, topY + headR * 0.56, cx - headR * 0.92, topY + headR * 0.3);
      ctx.closePath();
      ctx.fillStyle = flashed(accent, flash); ctx.fill();
      star5(ctx, cx + face * headR * 0.3, topY - headR * 0.62, headR * 0.3, t * 0.6,
        flashed('#ffeeb0', flash), shade(accent, -0.45), 1);
      circ(ctx, cx - face * headR * 1.25 + tipSway, topY - headR * 1.45, headR * 0.17,
        flashed(accent, flash), shade(accent, -0.45), 1);
      sparkle(ctx, cx - face * headR * 1.25 + tipSway, topY - headR * 1.45, headR * 0.34,
        withAlpha(accent, 0.85), 0.6 + 0.4 * Math.sin(t * 5), t * 2);
    }
  }

  /* ============================================================
   * 敵：図書館の魔物たち（behavior で姿が変わる）
   * ============================================================ */
  function drawEnemy(ctx, o) {
    if (!ctx || !o) return;
    var x = o.x || 0, y = o.y || 0, r = Math.max(6, o.r || 18);
    var t = o.t || 0, dir = o.dir || 0, flash = clamp(o.flash || 0, 0, 1);
    var color = o.color || '#8a4fd8', accent = o.accent || '#ffd76a';
    var behavior = String(o.behavior || 'chase').toLowerCase();
    var elite = !!o.elite, boss = !!o.boss;
    var P = {
      r: r, t: t, dir: dir, face: Math.cos(dir) >= 0 ? 1 : -1,
      lookX: Math.cos(dir), lookY: Math.sin(dir),
      color: color, accent: accent, flash: flash,
      phase: (strHash(behavior) % 17) * 0.37,
      elite: elite, boss: boss
    };

    ctx.save();
    groundShadow(ctx, x, y + r * 0.98, r * (boss ? 1.25 : 0.95), boss ? 0.5 : 0.38);

    /* エリート／ボスのオーラと魔法陣 */
    if (boss) {
      drawGlow(ctx, x, y - r * 0.2, r * 2.5, accent, 0.34 + 0.1 * Math.sin(t * 2.4));
      runeRing(ctx, x, y + r * 0.95, r * 1.55, t, withAlpha(accent, 0.85), 0.85, 0.34);
      runeRing(ctx, x, y + r * 0.95, r * 1.9, -t * 0.6, withAlpha(color, 0.6), 0.6, 0.34);
      motes(ctx, x, y - r * 0.3, r * 1.7, t, accent, 10, 41);
    } else if (elite) {
      drawGlow(ctx, x, y - r * 0.1, r * 1.9, '#ffd76a', 0.36 + 0.1 * Math.sin(t * 3.2));
      runeRing(ctx, x, y + r * 0.95, r * 1.3, t, 'rgba(255,215,106,0.8)', 0.75, 0.36);
      motes(ctx, x, y - r * 0.2, r * 1.3, t, '#ffd76a', 6, 29);
    }

    ctx.translate(x, y);

    /* ボスの翼（本体の後ろ） */
    if (boss) drawBossWings(ctx, P);

    var fn = ENEMY_DRAW[behavior] || ENEMY_DRAW.chase;
    fn(ctx, P);

    /* ボスの光輪と角飾り、エリートの冠 */
    if (boss) {
      ctx.save();
      ctx.translate(0, -r * 1.72 + Math.sin(t * 2) * r * 0.05);
      drawGlow(ctx, 0, 0, r * 1.05, '#ffe9a8', 0.6);
      ctx.strokeStyle = 'rgba(255,222,140,0.95)';
      ctx.lineWidth = Math.max(2, r * 0.07);
      ctx.beginPath(); ctx.ellipse(0, 0, r * 0.72, r * 0.24, Math.sin(t * 1.6) * 0.07, 0, TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,248,220,0.75)';
      ctx.lineWidth = Math.max(1, r * 0.035);
      ctx.beginPath(); ctx.ellipse(0, 0, r * 0.55, r * 0.17, Math.sin(t * 1.6) * 0.07, 0, TAU); ctx.stroke();
      var i;
      for (i = 0; i < 8; i++) {
        var a = t * 1.4 + i * TAU / 8;
        sparkle(ctx, Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.24, r * 0.11, '#fff3c4', 0.85, a);
      }
      ctx.restore();
      crown(ctx, 0, -r * 1.28, r * 0.95, t, accent);
      /* 周回する呪文書 */
      for (i = 0; i < 4; i++) {
        var oa = t * 1.5 + i * TAU / 4;
        var ox = Math.cos(oa) * r * 1.85, oy = -r * 0.25 + Math.sin(oa) * r * 0.95;
        ctx.save();
        if (Math.sin(oa) < -0.6) ctx.globalAlpha = 0.5;
        drawGlow(ctx, ox, oy, r * 0.5, accent, 0.5);
        closedBook(ctx, ox, oy, r * 0.4, r * 0.52, oa + Math.PI / 2, color, accent);
        ctx.restore();
      }
    } else if (elite) {
      crown(ctx, 0, -r * 1.12, r * 0.78, t, accent);
    }

    /* アイコンバッジ */
    if (o.icon) {
      var bx = r * 0.95, by = -r * 0.95 + Math.sin(t * 3) * r * 0.05;
      circ(ctx, bx, by, r * 0.34, 'rgba(24,14,44,0.82)', withAlpha(accent, 0.95), Math.max(1.2, r * 0.05));
      ctx.save();
      ctx.fillStyle = '#fff6e0';
      ctx.font = 'bold ' + Math.round(r * 0.42) + 'px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(o.icon), bx, by + r * 0.02);
      ctx.restore();
    }

    /* HPバー（減っている時だけ） */
    if (o.hpRatio !== undefined && o.hpRatio !== null && o.hpRatio < 0.999) {
      var hr = clamp(o.hpRatio, 0, 1);
      var bw = r * (boss ? 2.4 : 1.7), bh = Math.max(3.5, r * (boss ? 0.16 : 0.2));
      var byy = -r * (boss ? 2.15 : elite ? 1.62 : 1.42);
      rrect(ctx, -bw / 2 - 1.5, byy - 1.5, bw + 3, bh + 3, bh * 0.6, 'rgba(16,8,32,0.78)');
      rrect(ctx, -bw / 2, byy, bw, bh, bh * 0.5, 'rgba(255,255,255,0.18)');
      if (hr > 0) {
        rrect(ctx, -bw / 2, byy, bw * hr, bh, bh * 0.5,
          vGrad(ctx, 0, byy, byy + bh, [[0, hr > 0.35 ? '#ff9d7a' : '#ff6b6b'], [1, hr > 0.35 ? '#e64560' : '#c41f3d']]));
        rrect(ctx, -bw / 2, byy, bw * hr, bh * 0.45, bh * 0.3, 'rgba(255,255,255,0.35)');
      }
    }

    /* 被弾フラッシュ */
    if (flash > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ell(ctx, 0, -r * 0.1, r * 1.08, r * 1.18, 'rgba(255,255,255,' + (flash * 0.5) + ')');
      ctx.restore();
    }
    ctx.restore();
  }

  function drawBossWings(ctx, P) {
    var r = P.r, t = P.t, side, i;
    for (side = -1; side <= 1; side += 2) {
      var flap = Math.sin(t * 2.6) * r * 0.16;
      ctx.save();
      ctx.scale(side, 1);
      /* ページの翼：3枚の羽根状ページ */
      for (i = 0; i < 3; i++) {
        var spread = i * 0.34;
        ctx.beginPath();
        ctx.moveTo(r * 0.45, -r * 0.45);
        ctx.quadraticCurveTo(r * (1.5 + spread), -r * (1.25 - spread * 0.7) + flap,
          r * (2.05 + spread * 0.5), -r * (0.55 - spread) + flap * 1.5);
        ctx.quadraticCurveTo(r * (1.35 + spread * 0.6), -r * (0.1 - spread * 0.6) + flap,
          r * 0.5, r * 0.15);
        ctx.closePath();
        ctx.fillStyle = vGrad(ctx, 0, -r * 1.3, r * 0.2, [
          [0, flashed(shade(P.color, 0.42 - i * 0.12), P.flash)],
          [1, flashed(shade(P.color, -0.35 - i * 0.1), P.flash)]
        ]);
        ctx.fill();
        ctx.strokeStyle = flashed(shade(P.color, -0.55), P.flash);
        ctx.lineWidth = Math.max(1.2, r * 0.04); ctx.lineJoin = 'round'; ctx.stroke();
        /* 羽根の文字行 */
        ctx.strokeStyle = withAlpha(P.accent, 0.5);
        ctx.lineWidth = Math.max(1, r * 0.03);
        ctx.beginPath();
        ctx.moveTo(r * 0.75, -r * (0.42 - spread * 0.5));
        ctx.quadraticCurveTo(r * (1.45 + spread * 0.7), -r * (0.85 - spread * 0.8) + flap * 0.8,
          r * (1.9 + spread * 0.45), -r * (0.52 - spread) + flap * 1.35);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /* --- chase：本の魔物（ミミック） --- */
  function enemyChase(ctx, P) {
    var r = P.r, t = P.t, hop = Math.abs(Math.sin(t * 7 + P.phase)) * r * 0.16;
    var chomp = (Math.sin(t * 7 + P.phase) + 1) / 2;
    ctx.save(); ctx.translate(0, -hop);
    /* 小さな脚 */
    seg(ctx, -r * 0.45, r * 0.72, -r * 0.55, r * 0.98, flashed(shade(P.color, -0.4), P.flash), r * 0.2);
    seg(ctx, r * 0.45, r * 0.72, r * 0.55, r * 0.98, flashed(shade(P.color, -0.4), P.flash), r * 0.2);
    ell(ctx, -r * 0.58, r * 1.0, r * 0.2, r * 0.1, flashed('#2c1838', P.flash));
    ell(ctx, r * 0.58, r * 1.0, r * 0.2, r * 0.1, flashed('#2c1838', P.flash));
    /* 表紙（上あご・下あご） */
    var tilt = (chomp - 0.5) * 0.22;
    ctx.save(); ctx.translate(0, r * 0.28); ctx.rotate(tilt * 0.6);
    rrect(ctx, -r * 0.92, -r * 0.05, r * 1.84, r * 0.72, r * 0.14,
      vGrad(ctx, 0, 0, r * 0.7, [[0, flashed(shade(P.color, -0.05), P.flash)], [1, flashed(shade(P.color, -0.5), P.flash)]]),
      flashed(shade(P.color, -0.65), P.flash), Math.max(1.4, r * 0.06));
    rrect(ctx, -r * 0.8, r * 0.02, r * 1.6, r * 0.2, r * 0.08, flashed('#f4e7c4', P.flash));
    ctx.restore();
    ctx.save(); ctx.translate(0, -r * 0.18); ctx.rotate(-tilt);
    rrect(ctx, -r * 0.95, -r * 0.78, r * 1.9, r * 0.85, r * 0.16,
      vGrad(ctx, 0, -r * 0.8, r * 0.1, [[0, flashed(shade(P.color, 0.35), P.flash)], [1, flashed(shade(P.color, -0.18), P.flash)]]),
      flashed(shade(P.color, -0.6), P.flash), Math.max(1.4, r * 0.06));
    rrect(ctx, -r * 0.78, -r * 0.62, r * 1.56, r * 0.52, r * 0.1, null, withAlpha(P.accent, 0.9), Math.max(1.2, r * 0.05));
    /* 牙（ページの切れ端） */
    var i, fx;
    for (i = 0; i < 6; i++) {
      fx = -r * 0.72 + i * r * 0.29;
      poly(ctx, [[fx - r * 0.09, r * 0.05], [fx + r * 0.09, r * 0.05], [fx, r * (0.3 + (i % 2) * 0.14)]],
        flashed('#fff8ea', P.flash), 'rgba(160,130,90,0.6)', 0.8);
    }
    /* しおりの舌 */
    ctx.beginPath();
    ctx.moveTo(P.face * r * 0.3, r * 0.02);
    ctx.quadraticCurveTo(P.face * r * 0.75, r * 0.3 + Math.sin(t * 9) * r * 0.08, P.face * r * 1.05, r * 0.12);
    ctx.lineTo(P.face * r * 0.92, r * 0.3);
    ctx.quadraticCurveTo(P.face * r * 0.6, r * 0.42, P.face * r * 0.28, r * 0.2);
    ctx.closePath();
    ctx.fillStyle = flashed('#e64560', P.flash); ctx.fill();
    ctx.restore();
    /* 目（表紙の上） */
    angryEyes(ctx, P.lookX * r * 0.12, -r * 0.52 - hop * 0.2, r * 0.38, r * 0.3, P.accent, P.lookX, P.lookY, P.flash);
    /* 角の金具 */
    circ(ctx, -r * 0.82, -r * 0.82, r * 0.1, flashed('#e8c15a', P.flash), '#8a5a10', 1);
    circ(ctx, r * 0.82, -r * 0.82, r * 0.1, flashed('#e8c15a', P.flash), '#8a5a10', 1);
    ctx.restore();
  }

  /* --- shooter：インク壺の魔物 --- */
  function enemyShooter(ctx, P) {
    var r = P.r, t = P.t, bob = Math.sin(t * 3.4 + P.phase) * r * 0.09;
    ctx.save(); ctx.translate(0, bob);
    /* 垂れるインクの雫 */
    var i;
    for (i = 0; i < 3; i++) {
      var dx = (i - 1) * r * 0.42, drop = fract(t * 0.7 + i * 0.37);
      ell(ctx, dx, r * (0.78 + drop * 0.35), r * 0.09 * (1 - drop * 0.4), r * 0.15 * (1 - drop * 0.3),
        withAlpha(P.color, 0.85 - drop * 0.6));
    }
    /* 瓶の体 */
    ctx.beginPath();
    ctx.moveTo(-r * 0.34, -r * 0.72);
    ctx.quadraticCurveTo(-r * 0.95, -r * 0.35, -r * 0.88, r * 0.35);
    ctx.quadraticCurveTo(-r * 0.82, r * 0.88, 0, r * 0.9);
    ctx.quadraticCurveTo(r * 0.82, r * 0.88, r * 0.88, r * 0.35);
    ctx.quadraticCurveTo(r * 0.95, -r * 0.35, r * 0.34, -r * 0.72);
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, -r * 0.75, r * 0.9, [
      [0, flashed(shade(P.color, 0.4), P.flash)], [0.5, flashed(P.color, P.flash)], [1, flashed(shade(P.color, -0.5), P.flash)]
    ]);
    ctx.fill();
    ctx.strokeStyle = flashed(shade(P.color, -0.65), P.flash);
    ctx.lineWidth = Math.max(1.4, r * 0.06); ctx.lineJoin = 'round'; ctx.stroke();
    /* 中のインク液面と泡 */
    ctx.save(); ctx.clip();
    ell(ctx, 0, r * 0.42 + Math.sin(t * 4) * r * 0.04, r * 0.85, r * 0.5, flashed(shade(P.color, -0.55), P.flash));
    for (i = 0; i < 5; i++) {
      var bx = (hash(i * 5.3) - 0.5) * r * 1.3;
      var by = r * 0.75 - fract(t * 0.5 + hash(i * 2.1)) * r * 0.65;
      circ(ctx, bx, by, r * (0.05 + hash(i) * 0.06), 'rgba(255,255,255,0.5)');
    }
    ell(ctx, -r * 0.45, -r * 0.15, r * 0.16, r * 0.42, 'rgba(255,255,255,0.38)');
    ctx.restore();
    /* 瓶口（砲口）向きへ傾く */
    ctx.save();
    ctx.translate(P.lookX * r * 0.18, -r * 0.78); ctx.rotate(P.lookX * 0.22);
    rrect(ctx, -r * 0.4, -r * 0.22, r * 0.8, r * 0.34, r * 0.1,
      vGrad(ctx, 0, -r * 0.22, r * 0.12, [[0, flashed('#e8c15a', P.flash)], [1, flashed('#a8761a', P.flash)]]),
      '#7a5210', Math.max(1.2, r * 0.05));
    ell(ctx, 0, -r * 0.2, r * 0.34, r * 0.13, flashed('#1c0f2e', P.flash));
    ell(ctx, 0, -r * 0.2, r * 0.22, r * 0.08, flashed(P.accent, P.flash));
    drawGlow(ctx, 0, -r * 0.3, r * 0.55, P.accent, 0.45 + 0.25 * Math.sin(t * 6));
    ctx.restore();
    /* 羽根ペンの腕 */
    ctx.save();
    ctx.translate(P.face * r * 0.8, r * 0.05); ctx.rotate(P.face * (0.5 + Math.sin(t * 5) * 0.16));
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(P.face * r * 0.55, -r * 0.55, P.face * r * 0.95, -r * 0.95);
    ctx.quadraticCurveTo(P.face * r * 0.35, -r * 0.35, P.face * r * 0.18, r * 0.12);
    ctx.closePath();
    ctx.fillStyle = flashed('#f6eedd', P.flash); ctx.fill();
    ctx.strokeStyle = 'rgba(150,130,100,0.7)'; ctx.lineWidth = 1; ctx.stroke();
    curve(ctx, 0, 0, P.face * r * 0.5, -r * 0.5, P.face * r * 0.9, -r * 0.9, flashed(P.accent, P.flash), Math.max(1.2, r * 0.05));
    ctx.restore();
    angryEyes(ctx, P.lookX * r * 0.14, -r * 0.28, r * 0.34, r * 0.27, P.accent, P.lookX, P.lookY, P.flash);
    fangedMouth(ctx, P.lookX * r * 0.14, r * 0.12, r * 0.72, r * 0.42, 0.6 + 0.4 * Math.sin(t * 5 + P.phase), P.flash);
    ctx.restore();
  }

  /* --- charger：装甲本の突進獣 --- */
  function enemyCharger(ctx, P) {
    var r = P.r, t = P.t;
    var paw = Math.sin(t * 8 + P.phase);
    var crouch = Math.sin(t * 2.2 + P.phase) * r * 0.05;
    ctx.save(); ctx.translate(0, crouch); ctx.scale(P.face, 1);
    /* 後ろ脚・前脚（地面を掻く） */
    seg(ctx, -r * 0.55, r * 0.55, -r * 0.7, r * 0.98, flashed(shade(P.color, -0.45), P.flash), r * 0.3);
    seg(ctx, r * 0.5, r * 0.55, r * 0.62 + paw * r * 0.16, r * 0.98 - Math.max(0, paw) * r * 0.14,
      flashed(shade(P.color, -0.45), P.flash), r * 0.3);
    ell(ctx, -r * 0.72, r * 1.0, r * 0.22, r * 0.11, flashed('#2c1838', P.flash));
    ell(ctx, r * 0.66 + paw * r * 0.16, r * 1.0 - Math.max(0, paw) * r * 0.14, r * 0.22, r * 0.11, flashed('#2c1838', P.flash));
    /* しおりの尻尾 */
    curve(ctx, -r * 0.95, -r * 0.2, -r * 1.45, -r * 0.55 + Math.sin(t * 6) * r * 0.14, -r * 1.5, r * 0.05,
      flashed('#e64560', P.flash), r * 0.13);
    poly(ctx, [[-r * 1.58, r * 0.02], [-r * 1.4, r * 0.02], [-r * 1.49, r * 0.26]], flashed('#e64560', P.flash));
    /* 胴体：横向きの分厚い本 */
    rrect(ctx, -r * 1.0, -r * 0.72, r * 1.95, r * 1.35, r * 0.2,
      vGrad(ctx, 0, -r * 0.72, r * 0.63, [[0, flashed(shade(P.color, 0.34), P.flash)], [0.55, flashed(P.color, P.flash)], [1, flashed(shade(P.color, -0.45), P.flash)]]),
      flashed(shade(P.color, -0.65), P.flash), Math.max(1.4, r * 0.06));
    /* ページの層 */
    var i;
    for (i = 0; i < 4; i++) {
      seg(ctx, -r * 0.92, r * (0.28 + i * 0.1), r * 0.86, r * (0.28 + i * 0.1), 'rgba(244,231,196,0.75)', Math.max(1, r * 0.045));
    }
    /* 装甲板と鋲 */
    rrect(ctx, -r * 0.72, -r * 0.52, r * 1.15, r * 0.72, r * 0.12,
      vGrad(ctx, 0, -r * 0.52, r * 0.2, [[0, flashed('#d7e0ee', P.flash)], [1, flashed('#8fa2bc', P.flash)]]),
      flashed('#55677f', P.flash), Math.max(1.2, r * 0.05));
    circ(ctx, -r * 0.58, -r * 0.38, r * 0.06, flashed('#55677f', P.flash));
    circ(ctx, r * 0.3, -r * 0.38, r * 0.06, flashed('#55677f', P.flash));
    circ(ctx, -r * 0.58, r * 0.06, r * 0.06, flashed('#55677f', P.flash));
    circ(ctx, r * 0.3, r * 0.06, r * 0.06, flashed('#55677f', P.flash));
    poly(ctx, [[-r * 0.14, -r * 0.42], [r * 0.02, -r * 0.16], [-r * 0.14, r * 0.1], [-r * 0.3, -r * 0.16]],
      flashed(P.accent, P.flash), shade(P.accent, -0.45), 1);
    /* 頭部と大きな角 */
    ctx.beginPath();
    ctx.moveTo(r * 0.72, -r * 0.85);
    ctx.quadraticCurveTo(r * 1.5, -r * 1.15, r * 1.72, -r * 0.6);
    ctx.quadraticCurveTo(r * 1.3, -r * 0.72, r * 1.05, -r * 0.5);
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, -r * 1.15, -r * 0.5, [[0, flashed('#fff3d8', P.flash)], [1, flashed('#d9b98a', P.flash)]]);
    ctx.fill(); ctx.strokeStyle = flashed('#a8824f', P.flash); ctx.lineWidth = Math.max(1, r * 0.04); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(r * 0.6, -r * 0.7);
    ctx.quadraticCurveTo(r * 1.15, -r * 0.55, r * 1.35, -r * 0.15);
    ctx.quadraticCurveTo(r * 0.95, -r * 0.3, r * 0.72, -r * 0.35);
    ctx.closePath();
    ctx.fillStyle = flashed('#e9d3ac', P.flash); ctx.fill();
    /* 鼻先の装甲と鼻息 */
    rrect(ctx, r * 0.68, -r * 0.5, r * 0.5, r * 0.95, r * 0.14,
      vGrad(ctx, 0, -r * 0.5, r * 0.45, [[0, flashed(shade(P.color, 0.2), P.flash)], [1, flashed(shade(P.color, -0.4), P.flash)]]),
      flashed(shade(P.color, -0.6), P.flash), Math.max(1.2, r * 0.05));
    var snort = fract(t * 1.1 + P.phase);
    circ(ctx, r * (1.25 + snort * 0.5), r * 0.28 - snort * r * 0.2, r * (0.08 + snort * 0.14),
      'rgba(230,235,255,' + (0.55 - snort * 0.5) + ')');
    circ(ctx, r * (1.2 + snort * 0.4), r * 0.42 - snort * r * 0.12, r * (0.06 + snort * 0.1),
      'rgba(230,235,255,' + (0.45 - snort * 0.4) + ')');
    /* 目（1つだけ大きく） */
    ell(ctx, r * 0.88, -r * 0.28, r * 0.17, r * 0.21, flashed('#fff6e8', P.flash));
    circ(ctx, r * 0.94, -r * 0.28, r * 0.1, flashed(P.accent, P.flash));
    circ(ctx, r * 0.94, -r * 0.28, r * 0.05, '#14081f');
    seg(ctx, r * 0.68, -r * 0.56, r * 1.08, -r * 0.42, flashed('#241033', P.flash), Math.max(1.6, r * 0.09));
    /* 牙 */
    poly(ctx, [[r * 1.02, r * 0.42], [r * 1.16, r * 0.42], [r * 1.09, r * 0.08]], flashed('#fff8ea', P.flash));
    ctx.restore();
  }

  /* --- splitter：インクの分裂体 --- */
  function enemySplitter(ctx, P) {
    var r = P.r, t = P.t;
    var squash = 1 + Math.sin(t * 6 + P.phase) * 0.09;
    ctx.save(); ctx.scale(2 - squash > 0 ? 1 / Math.sqrt(squash) : 1, squash);
    /* 内部の小さい核（分裂予備） */
    var i, a, nx, ny;
    /* 本体ブロブ */
    ctx.beginPath();
    var pts = 14, k, ang, rad;
    for (k = 0; k <= pts; k++) {
      ang = k / pts * TAU;
      rad = r * 0.92 * (1 + Math.sin(ang * 3 + t * 4 + P.phase) * 0.07 + Math.sin(ang * 5 - t * 3) * 0.04);
      var px = Math.cos(ang) * rad, py = Math.sin(ang) * rad * 0.94 - r * 0.05;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = rGrad(ctx, -r * 0.35, -r * 0.45, r * 0.15, r * 1.25, [
      [0, flashed(shade(P.color, 0.5), P.flash)],
      [0.55, flashed(P.color, P.flash)],
      [1, flashed(shade(P.color, -0.5), P.flash)]
    ]);
    ctx.fill();
    ctx.strokeStyle = flashed(shade(P.color, -0.6), P.flash);
    ctx.lineWidth = Math.max(1.4, r * 0.055); ctx.lineJoin = 'round'; ctx.stroke();
    /* 内部の核3つ */
    for (i = 0; i < 3; i++) {
      a = t * 1.8 + i * TAU / 3 + P.phase;
      nx = Math.cos(a) * r * 0.42; ny = Math.sin(a) * r * 0.34 + r * 0.12;
      circ(ctx, nx, ny, r * 0.21, withAlpha(P.accent, 0.55));
      circ(ctx, nx, ny, r * 0.12, withAlpha(P.accent, 0.9));
      circ(ctx, nx - r * 0.04, ny - r * 0.04, r * 0.04, 'rgba(255,255,255,0.9)');
    }
    /* 泡と光沢 */
    for (i = 0; i < 6; i++) {
      var bx = (hash(i * 4.7 + 3) - 0.5) * r * 1.3;
      var by = r * 0.55 - fract(t * 0.45 + hash(i * 1.9)) * r * 1.05;
      circ(ctx, bx, by, r * (0.04 + hash(i) * 0.05), 'rgba(255,255,255,0.55)');
    }
    ell(ctx, -r * 0.42, -r * 0.52, r * 0.2, r * 0.11, 'rgba(255,255,255,0.75)');
    /* 触手のような雫 */
    for (i = -1; i <= 1; i++) {
      var wob = Math.sin(t * 7 + i * 2.1 + P.phase) * r * 0.12;
      ctx.beginPath();
      ctx.moveTo(i * r * 0.48 - r * 0.13, r * 0.72);
      ctx.quadraticCurveTo(i * r * 0.48 + wob, r * 1.02, i * r * 0.48 + wob, r * 1.08);
      ctx.quadraticCurveTo(i * r * 0.48 + r * 0.13, r * 0.85, i * r * 0.48 + r * 0.13, r * 0.72);
      ctx.closePath();
      ctx.fillStyle = flashed(shade(P.color, -0.3), P.flash); ctx.fill();
    }
    angryEyes(ctx, P.lookX * r * 0.13, -r * 0.3, r * 0.33, r * 0.26, P.accent, P.lookX, P.lookY, P.flash);
    fangedMouth(ctx, P.lookX * r * 0.13, r * 0.08, r * 0.66, r * 0.4, 0.5 + 0.5 * Math.sin(t * 6 + P.phase), P.flash);
    ctx.restore();
  }

  /* --- summoner：亡霊司書 --- */
  function enemySummoner(ctx, P) {
    var r = P.r, t = P.t, bob = Math.sin(t * 2.4 + P.phase) * r * 0.12;
    ctx.save(); ctx.translate(0, bob);
    /* 召喚の渦（背後） */
    ctx.save();
    ctx.translate(0, -r * 0.15);
    drawGlow(ctx, 0, 0, r * 1.7, P.color, 0.4);
    var i;
    for (i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.strokeStyle = withAlpha(P.accent, 0.55 - i * 0.13);
      ctx.lineWidth = Math.max(1.4, r * 0.06);
      ctx.arc(0, 0, r * (1.05 + i * 0.24), t * (1.2 + i * 0.4) + i * 2.1, t * (1.2 + i * 0.4) + i * 2.1 + Math.PI * 1.25);
      ctx.stroke();
    }
    ctx.restore();
    /* 幽体のローブ（裾が霧） */
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, -r * 0.55);
    ctx.quadraticCurveTo(-r * 0.95, r * 0.2, -r * 0.8, r * 0.75);
    for (i = 0; i < 4; i++) {
      var fx = -r * 0.8 + (i + 0.5) * r * 0.4;
      ctx.quadraticCurveTo(fx, r * (1.08 + Math.sin(t * 5 + i * 1.6) * 0.12), fx + r * 0.2, r * 0.75);
    }
    ctx.quadraticCurveTo(r * 0.95, r * 0.2, r * 0.55, -r * 0.55);
    ctx.quadraticCurveTo(0, -r * 0.85, -r * 0.55, -r * 0.55);
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, -r * 0.85, r * 1.05, [
      [0, withAlpha(flashed(shade(P.color, 0.45), P.flash), 0.96)],
      [0.6, withAlpha(flashed(P.color, P.flash), 0.88)],
      [1, withAlpha(flashed(shade(P.color, -0.2), P.flash), 0.35)]
    ]);
    ctx.fill();
    ctx.strokeStyle = withAlpha(P.accent, 0.65);
    ctx.lineWidth = Math.max(1.2, r * 0.045); ctx.lineJoin = 'round'; ctx.stroke();
    /* 肋骨のようなページの筋 */
    for (i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(255,248,230,' + (0.4 - i * 0.09) + ')';
      ctx.lineWidth = Math.max(1, r * 0.04);
      ctx.arc(0, -r * 0.05 + i * r * 0.26, r * (0.42 - i * 0.05), Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    }
    /* 腕と召喚の本 */
    var raise = Math.sin(t * 2.8 + P.phase) * r * 0.08;
    curve(ctx, -r * 0.55, -r * 0.3, -r * 1.05, -r * 0.45 + raise, -r * 1.1, -r * 0.85 + raise,
      withAlpha(flashed(P.color, P.flash), 0.9), r * 0.26);
    curve(ctx, r * 0.55, -r * 0.3, r * 1.05, -r * 0.45 - raise, r * 1.1, -r * 0.85 - raise,
      withAlpha(flashed(P.color, P.flash), 0.9), r * 0.26);
    circ(ctx, -r * 1.1, -r * 0.88 + raise, r * 0.15, withAlpha(flashed('#e8f2ff', P.flash), 0.95));
    circ(ctx, r * 1.1, -r * 0.88 - raise, r * 0.15, withAlpha(flashed('#e8f2ff', P.flash), 0.95));
    drawGlow(ctx, 0, -r * 1.05 + raise * 0.5, r * 0.95, P.accent, 0.65);
    openBook(ctx, 0, -r * 1.02 + raise * 0.5, r * 1.05, Math.sin(t * 2.2) * 0.08, P.color, P.accent, t);
    /* 頭：骸骨めいた亡霊 */
    circ(ctx, P.lookX * r * 0.08, -r * 0.72, r * 0.46,
      rGrad(ctx, -r * 0.15, -r * 0.9, r * 0.1, r * 0.6, [[0, flashed('#f4f8ff', P.flash)], [1, flashed(shade(P.color, 0.15), P.flash)]]),
      withAlpha(P.accent, 0.7), Math.max(1.2, r * 0.045));
    /* 空洞の目に光 */
    ell(ctx, P.lookX * r * 0.08 - r * 0.18, -r * 0.76, r * 0.13, r * 0.17, '#180a2c');
    ell(ctx, P.lookX * r * 0.08 + r * 0.18, -r * 0.76, r * 0.13, r * 0.17, '#180a2c');
    drawGlow(ctx, P.lookX * r * 0.08 - r * 0.18, -r * 0.76, r * 0.2, P.accent, 0.9);
    drawGlow(ctx, P.lookX * r * 0.08 + r * 0.18, -r * 0.76, r * 0.2, P.accent, 0.9);
    circ(ctx, P.lookX * r * 0.08 - r * 0.18, -r * 0.76, r * 0.055, '#fff8dc');
    circ(ctx, P.lookX * r * 0.08 + r * 0.18, -r * 0.76, r * 0.055, '#fff8dc');
    /* 縫い目の口 */
    seg(ctx, P.lookX * r * 0.08 - r * 0.2, -r * 0.42, P.lookX * r * 0.08 + r * 0.2, -r * 0.42, '#3a2450', Math.max(1.4, r * 0.05));
    for (i = 0; i < 4; i++) {
      var mx = P.lookX * r * 0.08 - r * 0.15 + i * r * 0.1;
      seg(ctx, mx, -r * 0.48, mx, -r * 0.36, '#3a2450', Math.max(1, r * 0.035));
    }
    /* フード */
    ctx.beginPath();
    ctx.ellipse(P.lookX * r * 0.05, -r * 0.88, r * 0.58, r * 0.5, 0, Math.PI * 1.02, TAU * 0.98);
    ctx.quadraticCurveTo(r * 0.62, -r * 0.45, r * 0.5, -r * 0.3);
    ctx.quadraticCurveTo(0, -r * 0.62, -r * 0.5, -r * 0.3);
    ctx.quadraticCurveTo(-r * 0.62, -r * 0.45, -r * 0.57, -r * 0.88);
    ctx.closePath();
    /* 顔（光る目）の部分をくり抜く */
    ctx.ellipse(P.lookX * r * 0.08, -r * 0.7, r * 0.45, r * 0.47, 0, 0, TAU);
    ctx.fillStyle = vGrad(ctx, 0, -r * 1.4, -r * 0.3, [[0, flashed(shade(P.color, 0.3), P.flash)], [1, flashed(shade(P.color, -0.4), P.flash)]]);
    ctx.fill('evenodd');
    ctx.restore();
  }

  /* --- healer：燭台の蛾天使 --- */
  function enemyHealer(ctx, P) {
    var r = P.r, t = P.t, bob = Math.sin(t * 3 + P.phase) * r * 0.1;
    ctx.save(); ctx.translate(0, bob);
    drawGlow(ctx, 0, -r * 0.2, r * 1.7, '#9fe8b0', 0.4);
    /* 蛾の羽（羽ばたき） */
    var side, flap = Math.sin(t * 14 + P.phase) * 0.35;
    for (side = -1; side <= 1; side += 2) {
      ctx.save(); ctx.scale(side, 1); ctx.rotate(-flap * 0.5);
      ctx.beginPath();
      ctx.moveTo(r * 0.25, -r * 0.35);
      ctx.quadraticCurveTo(r * 1.35, -r * 1.05, r * 1.55, -r * 0.35);
      ctx.quadraticCurveTo(r * 1.1, r * 0.05, r * 0.3, -r * 0.02);
      ctx.closePath();
      ctx.fillStyle = vGrad(ctx, 0, -r * 1.05, r * 0.05, [
        [0, withAlpha(flashed('#eaffea', P.flash), 0.92)],
        [1, withAlpha(flashed(shade(P.color, 0.25), P.flash), 0.75)]
      ]);
      ctx.fill();
      ctx.strokeStyle = withAlpha(shade(P.color, -0.3), 0.8);
      ctx.lineWidth = Math.max(1, r * 0.04); ctx.stroke();
      circ(ctx, r * 1.08, -r * 0.52, r * 0.17, withAlpha(P.accent, 0.8));
      circ(ctx, r * 1.08, -r * 0.52, r * 0.09, withAlpha(shade(P.color, -0.3), 0.9));
      ctx.beginPath();
      ctx.moveTo(r * 0.25, r * 0.08);
      ctx.quadraticCurveTo(r * 1.05, r * 0.05, r * 1.2, r * 0.55);
      ctx.quadraticCurveTo(r * 0.7, r * 0.72, r * 0.28, r * 0.42);
      ctx.closePath();
      ctx.fillStyle = withAlpha(flashed(shade(P.color, 0.4), P.flash), 0.7); ctx.fill();
      ctx.restore();
    }
    /* 体：白いローブ */
    ctx.beginPath();
    ctx.moveTo(-r * 0.48, -r * 0.45);
    ctx.quadraticCurveTo(-r * 0.72, r * 0.35, -r * 0.6, r * 0.85);
    ctx.quadraticCurveTo(0, r * 0.65, r * 0.6, r * 0.85);
    ctx.quadraticCurveTo(r * 0.72, r * 0.35, r * 0.48, -r * 0.45);
    ctx.quadraticCurveTo(0, -r * 0.68, -r * 0.48, -r * 0.45);
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, -r * 0.65, r * 0.85, [
      [0, flashed('#ffffff', P.flash)], [0.55, flashed(shade(P.color, 0.55), P.flash)], [1, flashed(P.color, P.flash)]
    ]);
    ctx.fill();
    ctx.strokeStyle = flashed(shade(P.color, -0.4), P.flash);
    ctx.lineWidth = Math.max(1.2, r * 0.05); ctx.lineJoin = 'round'; ctx.stroke();
    /* 回復の十字 */
    var pulse = 1 + Math.sin(t * 4.5) * 0.1;
    drawGlow(ctx, 0, r * 0.05, r * 0.6 * pulse, '#7be495', 0.7);
    rrect(ctx, -r * 0.11 * pulse, -r * 0.28 * pulse + r * 0.05, r * 0.22 * pulse, r * 0.66 * pulse, r * 0.05,
      vGrad(ctx, 0, -r * 0.25, r * 0.4, [[0, '#c9ffd4'], [1, '#3fae62']]), '#256b3c', 1);
    rrect(ctx, -r * 0.3 * pulse, -r * 0.08 * pulse + r * 0.05, r * 0.6 * pulse, r * 0.22 * pulse, r * 0.05,
      vGrad(ctx, 0, -r * 0.05, r * 0.2, [[0, '#c9ffd4'], [1, '#3fae62']]), '#256b3c', 1);
    /* 頭と触角、光輪 */
    circ(ctx, P.lookX * r * 0.07, -r * 0.68, r * 0.4,
      rGrad(ctx, -r * 0.12, -r * 0.85, r * 0.08, r * 0.55, [[0, flashed('#fff6e8', P.flash)], [1, flashed('#f2d3ac', P.flash)]]),
      flashed('#c99a68', P.flash), 1);
    var i;
    for (i = -1; i <= 1; i += 2) {
      curve(ctx, i * r * 0.18, -r * 1.0, i * r * 0.55, -r * 1.35, i * r * 0.72, -r * 1.18 + Math.sin(t * 5 + i) * r * 0.06,
        flashed(shade(P.color, -0.35), P.flash), Math.max(1.4, r * 0.055));
      circ(ctx, i * r * 0.72, -r * 1.18 + Math.sin(t * 5 + i) * r * 0.06, r * 0.09, flashed(P.accent, P.flash));
    }
    ctx.save();
    ctx.translate(0, -r * 1.32 + Math.sin(t * 2.6) * r * 0.04);
    ctx.strokeStyle = 'rgba(255,226,140,0.95)'; ctx.lineWidth = Math.max(1.6, r * 0.07);
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.48, r * 0.16, 0, 0, TAU); ctx.stroke();
    ctx.restore();
    /* 優しい目（敵だが） */
    ell(ctx, P.lookX * r * 0.07 - r * 0.16, -r * 0.7, r * 0.075, r * 0.12, '#2a3a2a');
    ell(ctx, P.lookX * r * 0.07 + r * 0.16, -r * 0.7, r * 0.075, r * 0.12, '#2a3a2a');
    ell(ctx, P.lookX * r * 0.07 - r * 0.3, -r * 0.52, r * 0.1, r * 0.06, 'rgba(250,150,160,0.6)');
    ell(ctx, P.lookX * r * 0.07 + r * 0.3, -r * 0.52, r * 0.1, r * 0.06, 'rgba(250,150,160,0.6)');
    /* 回復の粒が上昇 */
    for (i = 0; i < 5; i++) {
      var rise = fract(t * 0.55 + i * 0.23);
      var px = (hash(i * 6.1) - 0.5) * r * 1.9;
      var py = r * 0.8 - rise * r * 2.1;
      ctx.save();
      ctx.globalAlpha = Math.sin(rise * Math.PI) * 0.9;
      ctx.fillStyle = '#8ff0a8';
      var s = r * 0.09;
      ctx.fillRect(px - s * 0.32, py - s, s * 0.64, s * 2);
      ctx.fillRect(px - s, py - s * 0.32, s * 2, s * 0.64);
      ctx.restore();
    }
    ctx.restore();
  }

  /* --- shield：本の盾を持つ騎士像 --- */
  function enemyShield(ctx, P) {
    var r = P.r, t = P.t;
    var brace = Math.sin(t * 2 + P.phase) * r * 0.03;
    ctx.save(); ctx.translate(0, brace);
    /* 脚と鎧の胴 */
    seg(ctx, -r * 0.32, r * 0.5, -r * 0.38, r * 0.95, flashed('#5c6c86', P.flash), r * 0.3);
    seg(ctx, r * 0.32, r * 0.5, r * 0.38, r * 0.95, flashed('#5c6c86', P.flash), r * 0.3);
    ell(ctx, -r * 0.4, r * 0.98, r * 0.22, r * 0.11, flashed('#39465c', P.flash));
    ell(ctx, r * 0.4, r * 0.98, r * 0.22, r * 0.11, flashed('#39465c', P.flash));
    rrect(ctx, -r * 0.62, -r * 0.62, r * 1.24, r * 1.25, r * 0.24,
      vGrad(ctx, 0, -r * 0.62, r * 0.63, [[0, flashed('#e2eaf6', P.flash)], [0.5, flashed('#a9bcd4', P.flash)], [1, flashed('#6d81a0', P.flash)]]),
      flashed('#43536c', P.flash), Math.max(1.4, r * 0.06));
    seg(ctx, 0, -r * 0.55, 0, r * 0.55, 'rgba(67,83,108,0.6)', Math.max(1.2, r * 0.05));
    /* マント */
    ctx.beginPath();
    ctx.moveTo(-r * 0.6, -r * 0.55);
    ctx.quadraticCurveTo(-r * 1.15, r * 0.3, -r * 0.95, r * 0.95 + Math.sin(t * 3.4) * r * 0.06);
    ctx.quadraticCurveTo(-r * 0.55, r * 0.8, -r * 0.5, r * 0.2);
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, -r * 0.55, r * 0.95, [[0, flashed(P.color, P.flash)], [1, flashed(shade(P.color, -0.5), P.flash)]]);
    ctx.fill();
    /* 兜と目だけ光る */
    circ(ctx, 0, -r * 0.82, r * 0.44,
      vGrad(ctx, 0, -r * 1.26, -r * 0.4, [[0, flashed('#eef3fb', P.flash)], [1, flashed('#8296b4', P.flash)]]),
      flashed('#43536c', P.flash), Math.max(1.4, r * 0.055));
    rrect(ctx, -r * 0.34, -r * 0.92, r * 0.68, r * 0.2, r * 0.09, flashed('#141c2c', P.flash));
    drawGlow(ctx, P.lookX * r * 0.1 - r * 0.16, -r * 0.82, r * 0.16, P.accent, 0.95);
    drawGlow(ctx, P.lookX * r * 0.1 + r * 0.16, -r * 0.82, r * 0.16, P.accent, 0.95);
    circ(ctx, P.lookX * r * 0.1 - r * 0.16, -r * 0.82, r * 0.05, '#fff8dc');
    circ(ctx, P.lookX * r * 0.1 + r * 0.16, -r * 0.82, r * 0.05, '#fff8dc');
    seg(ctx, 0, -r * 1.26, 0, -r * 0.95, flashed('#8296b4', P.flash), Math.max(1.6, r * 0.07));
    var plume = Math.sin(t * 4.4) * r * 0.08;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.24);
    ctx.quadraticCurveTo(-P.face * r * 0.55, -r * 1.55 + plume, -P.face * r * 0.95, -r * 1.15 + plume * 1.5);
    ctx.quadraticCurveTo(-P.face * r * 0.45, -r * 1.05, 0, -r * 1.08);
    ctx.closePath();
    ctx.fillStyle = flashed(P.accent, P.flash); ctx.fill();
    /* 巨大な本の盾（前面） */
    var shX = P.face * r * 0.42, shY = r * 0.05;
    ctx.save(); ctx.translate(shX, shY); ctx.rotate(P.face * 0.05);
    drawGlow(ctx, 0, 0, r * 1.25, P.accent, 0.22 + 0.1 * Math.sin(t * 3));
    rrect(ctx, -r * 0.62, -r * 0.85, r * 1.24, r * 1.7, r * 0.16,
      vGrad(ctx, 0, -r * 0.85, r * 0.85, [[0, flashed(shade(P.color, 0.32), P.flash)], [0.5, flashed(P.color, P.flash)], [1, flashed(shade(P.color, -0.45), P.flash)]]),
      flashed(shade(P.color, -0.65), P.flash), Math.max(1.6, r * 0.07));
    rrect(ctx, -r * 0.47, -r * 0.7, r * 0.94, r * 1.4, r * 0.1, null, withAlpha(P.accent, 0.95), Math.max(1.4, r * 0.055));
    /* 盾の紋章：開いた本と星 */
    openBook(ctx, 0, -r * 0.18, r * 0.78, 0, shade(P.color, -0.2), P.accent, 0);
    star5(ctx, 0, r * 0.42, r * 0.24, t * 0.5, flashed(P.accent, P.flash), shade(P.accent, -0.45), 1);
    /* 金具と鋲 */
    var corners = [[-0.52, -0.75], [0.52, -0.75], [-0.52, 0.75], [0.52, 0.75]], i;
    for (i = 0; i < 4; i++) {
      circ(ctx, corners[i][0] * r, corners[i][1] * r, r * 0.075, flashed('#e8c15a', P.flash), '#8a5a10', 1);
    }
    /* 守りのバリア弧 */
    ctx.beginPath();
    ctx.strokeStyle = withAlpha(P.accent, 0.55 + 0.3 * Math.sin(t * 4));
    ctx.lineWidth = Math.max(1.6, r * 0.06);
    ctx.arc(0, 0, r * 1.02, -Math.PI * 0.62, Math.PI * 0.62);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  /* --- bomber：爆発する薬瓶 --- */
  function enemyBomber(ctx, P) {
    var r = P.r, t = P.t;
    var wob = Math.sin(t * 9 + P.phase) * 0.06;
    var swell = 1 + Math.sin(t * 7 + P.phase) * 0.045;
    ctx.save(); ctx.rotate(wob); ctx.scale(swell, swell);
    drawGlow(ctx, 0, 0, r * 1.55, '#ff9a3c', 0.34 + 0.18 * Math.sin(t * 9));
    /* 丸いフラスコ */
    circ(ctx, 0, r * 0.12, r * 0.88,
      rGrad(ctx, -r * 0.35, -r * 0.35, r * 0.15, r * 1.2, [
        [0, flashed(shade(P.color, 0.5), P.flash)],
        [0.55, flashed(P.color, P.flash)],
        [1, flashed(shade(P.color, -0.5), P.flash)]
      ]),
      flashed(shade(P.color, -0.65), P.flash), Math.max(1.4, r * 0.06));
    /* 中の爆発液 */
    ctx.save();
    ctx.beginPath(); ctx.arc(0, r * 0.12, r * 0.8, 0, TAU); ctx.clip();
    ell(ctx, 0, r * 0.52 + Math.sin(t * 8) * r * 0.05, r * 0.85, r * 0.55, flashed('#ff7a2e', P.flash));
    ell(ctx, 0, r * 0.66 + Math.cos(t * 7) * r * 0.04, r * 0.8, r * 0.45, flashed('#ffb03a', P.flash));
    var i;
    for (i = 0; i < 7; i++) {
      var bx = (hash(i * 3.9) - 0.5) * r * 1.25;
      var by = r * 0.85 - fract(t * (0.7 + hash(i) * 0.6) + hash(i * 2.3)) * r * 1.1;
      circ(ctx, bx, by, r * (0.05 + hash(i * 7) * 0.07), 'rgba(255,240,200,0.85)');
    }
    ell(ctx, -r * 0.42, -r * 0.28, r * 0.17, r * 0.34, 'rgba(255,255,255,0.45)');
    ctx.restore();
    /* 首とコルク、導火線 */
    rrect(ctx, -r * 0.24, -r * 0.95, r * 0.48, r * 0.42, r * 0.08,
      vGrad(ctx, 0, -r * 0.95, -r * 0.53, [[0, flashed(shade(P.color, 0.35), P.flash)], [1, flashed(shade(P.color, -0.2), P.flash)]]),
      flashed(shade(P.color, -0.6), P.flash), Math.max(1.2, r * 0.05));
    rrect(ctx, -r * 0.28, -r * 1.12, r * 0.56, r * 0.24, r * 0.07, flashed('#c99a5e', P.flash), flashed('#8a6234', P.flash), 1);
    curve(ctx, 0, -r * 1.1, r * 0.42, -r * 1.38, r * 0.62, -r * 1.18, '#5a4632', Math.max(1.6, r * 0.07));
    /* 火花 */
    var sparkT = t * 18 + P.phase;
    drawGlow(ctx, r * 0.64, -r * 1.17, r * 0.5, '#ffd76a', 0.9);
    for (i = 0; i < 6; i++) {
      var a = sparkT + i * TAU / 6;
      var len = r * (0.16 + hash(i + Math.floor(t * 9)) * 0.16);
      seg(ctx, r * 0.64 + Math.cos(a) * r * 0.05, -r * 1.17 + Math.sin(a) * r * 0.05,
        r * 0.64 + Math.cos(a) * len, -r * 1.17 + Math.sin(a) * len, '#ffe9a8', Math.max(1.2, r * 0.045));
    }
    circ(ctx, r * 0.64, -r * 1.17, r * 0.07, '#fff8dc');
    /* 危険ラベル */
    rrect(ctx, -r * 0.42, r * 0.08, r * 0.84, r * 0.52, r * 0.08, flashed('#fff3d8', P.flash), flashed('#c9a86a', P.flash), 1);
    ctx.save();
    ctx.fillStyle = flashed('#d83a2e', P.flash);
    ctx.font = 'bold ' + Math.round(r * 0.52) + 'px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, r * 0.35);
    ctx.restore();
    /* 狂気の目（ラベルの上） */
    ell(ctx, P.lookX * r * 0.1 - r * 0.3, -r * 0.34, r * 0.14, r * 0.18, flashed('#fff6e8', P.flash));
    ell(ctx, P.lookX * r * 0.1 + r * 0.3, -r * 0.34, r * 0.14, r * 0.18, flashed('#fff6e8', P.flash));
    circ(ctx, P.lookX * r * 0.1 - r * 0.3 + Math.sin(t * 11) * r * 0.04, -r * 0.34, r * 0.065, '#1c0f2e');
    circ(ctx, P.lookX * r * 0.1 + r * 0.3 + Math.cos(t * 10) * r * 0.04, -r * 0.34, r * 0.065, '#1c0f2e');
    /* 小さな脚で駆ける */
    seg(ctx, -r * 0.4, r * 0.82, -r * 0.48 + Math.sin(t * 12) * r * 0.14, r * 1.02, flashed(shade(P.color, -0.5), P.flash), r * 0.18);
    seg(ctx, r * 0.4, r * 0.82, r * 0.48 - Math.sin(t * 12) * r * 0.14, r * 1.02, flashed(shade(P.color, -0.5), P.flash), r * 0.18);
    ctx.restore();
  }

  /* --- sniper：梟の狙撃手 --- */
  function enemySniper(ctx, P) {
    var r = P.r, t = P.t, bob = Math.sin(t * 2.6 + P.phase) * r * 0.06;
    ctx.save(); ctx.translate(0, bob);
    /* 止まり木（本の山） */
    closedBook(ctx, -r * 0.1, r * 0.88, r * 1.5, r * 0.34, 0.04, shade(P.color, -0.25), P.accent);
    closedBook(ctx, r * 0.08, r * 0.62, r * 1.25, r * 0.3, -0.06, P.color, P.accent);
    /* 尾羽 */
    poly(ctx, [[-P.face * r * 0.35, r * 0.35], [-P.face * r * 0.95, r * 0.85], [-P.face * r * 0.55, r * 0.92], [-P.face * r * 0.1, r * 0.55]],
      flashed(shade(P.color, -0.35), P.flash), flashed(shade(P.color, -0.6), P.flash), 1);
    /* 体 */
    ell(ctx, 0, r * 0.05, r * 0.72, r * 0.82,
      vGrad(ctx, 0, -r * 0.75, r * 0.85, [[0, flashed(shade(P.color, 0.38), P.flash)], [0.55, flashed(P.color, P.flash)], [1, flashed(shade(P.color, -0.45), P.flash)]]),
      flashed(shade(P.color, -0.65), P.flash), Math.max(1.4, r * 0.06));
    /* 腹の羽模様 */
    ell(ctx, P.face * r * 0.08, r * 0.32, r * 0.44, r * 0.48, flashed('#f6e8ce', P.flash));
    var i, row, col;
    ctx.strokeStyle = 'rgba(140,105,70,0.65)';
    ctx.lineWidth = Math.max(1, r * 0.04);
    for (row = 0; row < 3; row++) {
      for (col = 0; col < 3; col++) {
        ctx.beginPath();
        ctx.arc(P.face * r * 0.08 + (col - 1) * r * 0.26, r * (0.08 + row * 0.24), r * 0.13, Math.PI * 0.1, Math.PI * 0.9);
        ctx.stroke();
      }
    }
    /* 翼（片方は銃を支える） */
    ctx.save(); ctx.scale(-P.face, 1);
    ctx.beginPath();
    ctx.moveTo(r * 0.45, -r * 0.35);
    ctx.quadraticCurveTo(r * 1.05, r * 0.05, r * 0.85, r * 0.65);
    ctx.quadraticCurveTo(r * 0.5, r * 0.45, r * 0.38, r * 0.05);
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, -r * 0.35, r * 0.65, [[0, flashed(shade(P.color, 0.15), P.flash)], [1, flashed(shade(P.color, -0.5), P.flash)]]);
    ctx.fill(); ctx.strokeStyle = flashed(shade(P.color, -0.65), P.flash); ctx.lineWidth = Math.max(1, r * 0.045); ctx.stroke();
    ctx.restore();
    /* 頭：顔盤 */
    circ(ctx, P.face * r * 0.1, -r * 0.68, r * 0.58,
      vGrad(ctx, 0, -r * 1.26, -r * 0.12, [[0, flashed(shade(P.color, 0.42), P.flash)], [1, flashed(shade(P.color, -0.25), P.flash)]]),
      flashed(shade(P.color, -0.65), P.flash), Math.max(1.4, r * 0.055));
    /* 耳羽 */
    poly(ctx, [[P.face * r * 0.1 - r * 0.5, -r * 1.05], [P.face * r * 0.1 - r * 0.72, -r * 1.5], [P.face * r * 0.1 - r * 0.18, -r * 1.22]],
      flashed(shade(P.color, -0.2), P.flash), flashed(shade(P.color, -0.6), P.flash), 1);
    poly(ctx, [[P.face * r * 0.1 + r * 0.5, -r * 1.05], [P.face * r * 0.1 + r * 0.72, -r * 1.5], [P.face * r * 0.1 + r * 0.18, -r * 1.22]],
      flashed(shade(P.color, -0.2), P.flash), flashed(shade(P.color, -0.6), P.flash), 1);
    ell(ctx, P.face * r * 0.1 - r * 0.24, -r * 0.72, r * 0.27, r * 0.32, flashed('#fbf0d8', P.flash));
    ell(ctx, P.face * r * 0.1 + r * 0.24, -r * 0.72, r * 0.27, r * 0.32, flashed('#fbf0d8', P.flash));
    /* 狙う目とスコープの目 */
    circ(ctx, P.face * r * 0.1 - r * 0.24 + P.lookX * r * 0.05, -r * 0.72 + P.lookY * r * 0.05, r * 0.14, flashed(P.accent, P.flash));
    circ(ctx, P.face * r * 0.1 - r * 0.24 + P.lookX * r * 0.05, -r * 0.72 + P.lookY * r * 0.05, r * 0.07, '#14081f');
    circ(ctx, P.face * r * 0.1 - r * 0.29, -r * 0.79, r * 0.04, '#fff');
    /* 片目スコープ */
    circ(ctx, P.face * r * 0.1 + r * 0.24, -r * 0.72, r * 0.2, flashed('#2c3e55', P.flash), flashed('#c9a227', P.flash), Math.max(1.6, r * 0.06));
    circ(ctx, P.face * r * 0.1 + r * 0.24, -r * 0.72, r * 0.11, flashed('#9fdcff', P.flash));
    circ(ctx, P.face * r * 0.1 + r * 0.2, -r * 0.77, r * 0.04, '#fff');
    /* 照準レティクル */
    ctx.save();
    ctx.translate(P.face * r * 0.1 + r * 0.24, -r * 0.72);
    ctx.strokeStyle = 'rgba(255,90,90,0.9)'; ctx.lineWidth = Math.max(1, r * 0.035);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, TAU); ctx.stroke();
    seg(ctx, -r * 0.4, 0, -r * 0.14, 0, 'rgba(255,90,90,0.9)', Math.max(1, r * 0.035));
    seg(ctx, r * 0.14, 0, r * 0.4, 0, 'rgba(255,90,90,0.9)', Math.max(1, r * 0.035));
    seg(ctx, 0, -r * 0.4, 0, -r * 0.14, 'rgba(255,90,90,0.9)', Math.max(1, r * 0.035));
    ctx.restore();
    /* 嘴 */
    poly(ctx, [[P.face * r * 0.1 - r * 0.11, -r * 0.48], [P.face * r * 0.1 + r * 0.11, -r * 0.48], [P.face * r * 0.1, -r * 0.3]],
      flashed('#e8a13a', P.flash), flashed('#a86e1c', P.flash), 1);
    /* 羽根ペンの長銃（向きへ） */
    ctx.save();
    ctx.translate(P.face * r * 0.42, r * 0.12); ctx.rotate(P.dir);
    seg(ctx, -r * 0.45, 0, r * 1.55, 0, flashed('#4a3220', P.flash), r * 0.16);
    seg(ctx, r * 0.15, -r * 0.05, r * 1.55, -r * 0.05, flashed('#8fa2bc', P.flash), r * 0.09);
    rrect(ctx, -r * 0.62, -r * 0.1, r * 0.42, r * 0.3, r * 0.08, flashed('#6b4426', P.flash), flashed('#422712', P.flash), 1);
    circ(ctx, r * 0.55, -r * 0.2, r * 0.11, flashed('#2c3e55', P.flash), flashed('#c9a227', P.flash), Math.max(1.2, r * 0.045));
    circ(ctx, r * 0.55, -r * 0.2, r * 0.055, flashed('#9fdcff', P.flash));
    /* 銃口の羽根 */
    ctx.beginPath();
    ctx.moveTo(r * 1.5, 0);
    ctx.quadraticCurveTo(r * 1.95, -r * 0.42, r * 2.2, -r * 0.5);
    ctx.quadraticCurveTo(r * 1.9, -r * 0.08, r * 1.62, r * 0.08);
    ctx.closePath();
    ctx.fillStyle = flashed('#f6eedd', P.flash); ctx.fill();
    ctx.strokeStyle = 'rgba(150,130,100,0.7)'; ctx.lineWidth = 1; ctx.stroke();
    drawGlow(ctx, r * 1.62, 0, r * 0.42, P.accent, 0.5 + 0.3 * Math.sin(t * 5));
    ctx.restore();
    /* 爪 */
    for (i = -1; i <= 1; i += 2) {
      seg(ctx, i * r * 0.3, r * 0.55, i * r * 0.34, r * 0.72, flashed('#e8a13a', P.flash), Math.max(1.6, r * 0.07));
    }
    ctx.restore();
  }

  /* --- orbiter：周回する目玉惑星 --- */
  function enemyOrbiter(ctx, P) {
    var r = P.r, t = P.t, bob = Math.sin(t * 2.8 + P.phase) * r * 0.09;
    ctx.save(); ctx.translate(0, bob);
    drawGlow(ctx, 0, 0, r * 1.8, P.color, 0.4);
    /* 軌道リング（後ろ半分） */
    ctx.save();
    ctx.rotate(-0.32);
    ctx.strokeStyle = withAlpha(P.accent, 0.75);
    ctx.lineWidth = Math.max(1.4, r * 0.055);
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.42, r * 0.5, 0, Math.PI, TAU); ctx.stroke();
    ctx.restore();
    /* 本体：目玉 */
    circ(ctx, 0, 0, r * 0.88,
      rGrad(ctx, -r * 0.35, -r * 0.4, r * 0.15, r * 1.25, [
        [0, flashed('#ffffff', P.flash)], [0.6, flashed('#f2e6f5', P.flash)], [1, flashed(shade(P.color, 0.1), P.flash)]
      ]),
      flashed(shade(P.color, -0.5), P.flash), Math.max(1.4, r * 0.06));
    /* 血管 */
    var i;
    ctx.strokeStyle = 'rgba(220,80,110,0.55)';
    ctx.lineWidth = Math.max(1, r * 0.035);
    for (i = 0; i < 6; i++) {
      var a = i * TAU / 6 + 0.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45);
      ctx.quadraticCurveTo(Math.cos(a + 0.35) * r * 0.68, Math.sin(a + 0.35) * r * 0.68,
        Math.cos(a + 0.15) * r * 0.84, Math.sin(a + 0.15) * r * 0.84);
      ctx.stroke();
    }
    /* 虹彩（向きを追う） */
    var ix = P.lookX * r * 0.3, iy = P.lookY * r * 0.3;
    circ(ctx, ix, iy, r * 0.44,
      rGrad(ctx, ix - r * 0.12, iy - r * 0.12, r * 0.05, r * 0.48, [
        [0, flashed(shade(P.color, 0.55), P.flash)], [0.6, flashed(P.color, P.flash)], [1, flashed(shade(P.color, -0.5), P.flash)]
      ]), flashed(shade(P.color, -0.65), P.flash), Math.max(1.2, r * 0.045));
    /* 虹彩の放射模様 */
    ctx.strokeStyle = withAlpha(P.accent, 0.65);
    ctx.lineWidth = Math.max(1, r * 0.035);
    for (i = 0; i < 12; i++) {
      var ia = i * TAU / 12 + t * 0.7;
      seg(ctx, ix + Math.cos(ia) * r * 0.2, iy + Math.sin(ia) * r * 0.2,
        ix + Math.cos(ia) * r * 0.4, iy + Math.sin(ia) * r * 0.4, withAlpha(P.accent, 0.65), Math.max(1, r * 0.035));
    }
    circ(ctx, ix, iy, r * 0.2, '#12071f');
    circ(ctx, ix - r * 0.14, iy - r * 0.16, r * 0.09, 'rgba(255,255,255,0.95)');
    circ(ctx, ix + r * 0.12, iy + r * 0.14, r * 0.045, 'rgba(255,255,255,0.8)');
    /* まぶた（瞬き） */
    var blink = Math.pow(Math.max(0, Math.sin(t * 0.9 + P.phase)), 24);
    if (blink > 0.05) {
      ctx.save();
      ctx.beginPath(); ctx.arc(0, 0, r * 0.88, 0, TAU); ctx.clip();
      ell(ctx, 0, -r * 0.88 + blink * r * 0.95, r * 0.95, r * 0.6, flashed(shade(P.color, -0.15), P.flash));
      ctx.restore();
    }
    /* 軌道リング（前半分）と周回ページ */
    ctx.save();
    ctx.rotate(-0.32);
    ctx.strokeStyle = withAlpha(P.accent, 0.9);
    ctx.lineWidth = Math.max(1.4, r * 0.055);
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.42, r * 0.5, 0, 0, Math.PI); ctx.stroke();
    ctx.restore();
    for (i = 0; i < 3; i++) {
      var oa = t * 2.4 + i * TAU / 3 + P.phase;
      var ox = Math.cos(oa - 0.32) * r * 1.42;
      var oy = Math.sin(oa) * r * 0.5 + Math.cos(oa) * r * -0.18;
      ctx.save();
      if (Math.sin(oa) < -0.55) ctx.globalAlpha = 0.45;
      drawGlow(ctx, ox, oy, r * 0.42, P.accent, 0.6);
      closedBook(ctx, ox, oy, r * 0.34, r * 0.44, oa, P.color, P.accent);
      ctx.restore();
    }
    ctx.restore();
  }

  /* --- burrower：本の山から出る地虫 --- */
  function enemyBurrower(ctx, P) {
    var r = P.r, t = P.t;
    var emerge = 0.72 + Math.sin(t * 1.7 + P.phase) * 0.28;
    ctx.save();
    /* 本の山と土煙 */
    closedBook(ctx, -r * 0.55, r * 0.82, r * 1.35, r * 0.36, -0.14, shade(P.color, -0.35), P.accent);
    closedBook(ctx, r * 0.58, r * 0.86, r * 1.2, r * 0.32, 0.18, shade(P.color, -0.15), P.accent);
    closedBook(ctx, 0, r * 0.95, r * 1.7, r * 0.38, 0.02, shade(P.color, -0.5), P.accent);
    ell(ctx, 0, r * 0.78, r * 0.78, r * 0.3, 'rgba(30,16,48,0.85)');
    var i;
    for (i = 0; i < 5; i++) {
      var dust = fract(t * 0.8 + i * 0.21);
      circ(ctx, (hash(i * 8.3) - 0.5) * r * 1.7, r * 0.8 - dust * r * 0.4, r * (0.08 + dust * 0.12),
        'rgba(210,190,160,' + (0.4 - dust * 0.35) + ')');
    }
    /* 体節のある胴体（S字） */
    ctx.save();
    ctx.beginPath(); ctx.rect(-r * 2, -r * 2.4, r * 4, r * 3.25); ctx.clip();
    var segN = 6, k;
    for (k = segN - 1; k >= 0; k--) {
      var fk = k / (segN - 1);
      var sy = r * 0.85 - emerge * r * 1.75 * (1 - fk * 0.82);
      var sx = Math.sin(t * 3.2 + k * 0.85 + P.phase) * r * 0.2 * (1 - fk) + P.lookX * r * 0.18 * (1 - fk);
      var sr = r * (0.62 - fk * 0.14);
      ell(ctx, sx, sy, sr, sr * 0.82,
        vGrad(ctx, 0, sy - sr, sy + sr, [
          [0, flashed(shade(P.color, 0.38 - fk * 0.2), P.flash)],
          [1, flashed(shade(P.color, -0.45 + fk * 0.1), P.flash)]
        ]),
        flashed(shade(P.color, -0.65), P.flash), Math.max(1.2, r * 0.05));
      /* 体節のページ模様 */
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(255,248,230,0.45)';
      ctx.lineWidth = Math.max(1, r * 0.04);
      ctx.arc(sx, sy - sr * 0.25, sr * 0.72, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
      if (k === 0) {
        /* 頭：丸い口と牙の輪 */
        var hx = sx, hy = sy - sr * 0.25;
        circ(ctx, hx, hy, sr * 0.62, flashed('#3d0a1e', P.flash), flashed(shade(P.color, -0.65), P.flash), Math.max(1.4, r * 0.055));
        circ(ctx, hx, hy, sr * 0.42, flashed('#6e1230', P.flash));
        for (i = 0; i < 10; i++) {
          var a = i * TAU / 10 + t * 1.5;
          poly(ctx, [
            [hx + Math.cos(a) * sr * 0.6, hy + Math.sin(a) * sr * 0.6],
            [hx + Math.cos(a + 0.32) * sr * 0.6, hy + Math.sin(a + 0.32) * sr * 0.6],
            [hx + Math.cos(a + 0.16) * sr * 0.34, hy + Math.sin(a + 0.16) * sr * 0.34]
          ], flashed('#fff8ea', P.flash));
        }
        /* 目は触角の先 */
        for (i = -1; i <= 1; i += 2) {
          var ex = hx + i * sr * 0.95, ey = hy - sr * 0.85 + Math.sin(t * 5 + i * 2) * r * 0.06;
          curve(ctx, hx + i * sr * 0.4, hy - sr * 0.5, hx + i * sr * 0.85, hy - sr * 0.75, ex, ey,
            flashed(shade(P.color, -0.4), P.flash), Math.max(1.6, r * 0.07));
          circ(ctx, ex, ey, r * 0.16, flashed('#fff6e8', P.flash), flashed(shade(P.color, -0.6), P.flash), 1);
          circ(ctx, ex + P.lookX * r * 0.05, ey + P.lookY * r * 0.05, r * 0.08, flashed(P.accent, P.flash));
          circ(ctx, ex + P.lookX * r * 0.05, ey + P.lookY * r * 0.05, r * 0.04, '#14081f');
        }
      }
    }
    ctx.restore();
    ctx.restore();
  }

  /* --- spinner：時計仕掛けの独楽 --- */
  function enemySpinner(ctx, P) {
    var r = P.r, t = P.t;
    var spin = t * 9 + P.phase;
    ctx.save();
    /* 回転の残像リング */
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = withAlpha(P.accent, 0.35);
    ctx.lineWidth = r * 0.22;
    ctx.beginPath(); ctx.ellipse(0, r * 0.05, r * 1.28, r * 0.52, 0, 0, TAU); ctx.stroke();
    ctx.restore();
    /* 歯車の体 */
    ctx.save(); ctx.rotate(spin * 0.35);
    var teeth = 10, i, a;
    ctx.beginPath();
    for (i = 0; i < teeth; i++) {
      a = i * TAU / teeth;
      var a1 = a + TAU / teeth * 0.28, a2 = a + TAU / teeth * 0.5, a3 = a + TAU / teeth * 0.78;
      var p = function (ang, rad) { return [Math.cos(ang) * rad, Math.sin(ang) * rad]; };
      var pts = [p(a, r * 0.78), p(a + 0.1, r * 1.02), p(a1, r * 1.02), p(a2, r * 0.78), p(a3, r * 0.78)];
      for (var j = 0; j < pts.length; j++) {
        if (i === 0 && j === 0) ctx.moveTo(pts[j][0], pts[j][1]);
        else ctx.lineTo(pts[j][0], pts[j][1]);
      }
    }
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, -r, r, [
      [0, flashed('#f0d48a', P.flash)], [0.5, flashed('#c9a227', P.flash)], [1, flashed('#8a6a14', P.flash)]
    ]);
    ctx.fill();
    ctx.strokeStyle = flashed('#6e5210', P.flash);
    ctx.lineWidth = Math.max(1.4, r * 0.055); ctx.lineJoin = 'round'; ctx.stroke();
    ctx.restore();
    /* 文字盤 */
    circ(ctx, 0, 0, r * 0.74,
      rGrad(ctx, -r * 0.25, -r * 0.3, r * 0.1, r * 0.85, [[0, flashed('#fffaf0', P.flash)], [1, flashed('#e8d9b8', P.flash)]]),
      flashed('#8a6a14', P.flash), Math.max(1.4, r * 0.055));
    for (i = 0; i < 12; i++) {
      a = i * TAU / 12;
      var inner = i % 3 === 0 ? r * 0.52 : r * 0.6;
      seg(ctx, Math.cos(a) * inner, Math.sin(a) * inner, Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.68,
        flashed('#5a4632', P.flash), Math.max(1.2, r * (i % 3 === 0 ? 0.06 : 0.04)));
    }
    /* 針（高速回転） */
    var ha = spin, ma = spin * 2.7;
    seg(ctx, 0, 0, Math.cos(ha) * r * 0.42, Math.sin(ha) * r * 0.42, flashed('#2c2440', P.flash), Math.max(2, r * 0.09));
    seg(ctx, 0, 0, Math.cos(ma) * r * 0.6, Math.sin(ma) * r * 0.6, flashed(P.accent, P.flash), Math.max(1.6, r * 0.06));
    /* 中央の目 */
    circ(ctx, 0, 0, r * 0.26, flashed('#fff6e8', P.flash), flashed('#8a6a14', P.flash), Math.max(1.2, r * 0.05));
    circ(ctx, P.lookX * r * 0.07, P.lookY * r * 0.07, r * 0.14, flashed(P.color, P.flash));
    circ(ctx, P.lookX * r * 0.07, P.lookY * r * 0.07, r * 0.07, '#14081f');
    circ(ctx, -r * 0.05, -r * 0.06, r * 0.04, '#fff');
    /* 刃の羽根（4枚、回転） */
    for (i = 0; i < 4; i++) {
      a = spin + i * Math.PI / 2;
      ctx.save(); ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(r * 0.72, -r * 0.14);
      ctx.quadraticCurveTo(r * 1.35, -r * 0.42, r * 1.58, -r * 0.05);
      ctx.quadraticCurveTo(r * 1.2, r * 0.18, r * 0.72, r * 0.14);
      ctx.closePath();
      ctx.fillStyle = vGrad(ctx, 0, -r * 0.42, r * 0.18, [[0, flashed('#ffffff', P.flash)], [0.55, flashed('#cfe0f2', P.flash)], [1, flashed('#8fa8c4', P.flash)]]);
      ctx.fill();
      ctx.strokeStyle = flashed('#5c7290', P.flash);
      ctx.lineWidth = Math.max(1, r * 0.04); ctx.lineJoin = 'round'; ctx.stroke();
      seg(ctx, r * 0.8, 0, r * 1.48, -r * 0.04, withAlpha(P.accent, 0.9), Math.max(1, r * 0.04));
      ctx.restore();
    }
    /* 巻き鍵 */
    ctx.save(); ctx.translate(0, -r * 1.08); ctx.rotate(Math.sin(t * 9) * 0.2);
    seg(ctx, 0, r * 0.22, 0, -r * 0.05, flashed('#8a6a14', P.flash), Math.max(1.8, r * 0.08));
    ell(ctx, -r * 0.2, -r * 0.18, r * 0.19, r * 0.24, null, flashed('#c9a227', P.flash), Math.max(1.8, r * 0.08));
    ell(ctx, r * 0.2, -r * 0.18, r * 0.19, r * 0.24, null, flashed('#c9a227', P.flash), Math.max(1.8, r * 0.08));
    ctx.restore();
    /* 独楽の軸 */
    poly(ctx, [[-r * 0.16, r * 0.78], [r * 0.16, r * 0.78], [0, r * 1.12]], flashed('#8a6a14', P.flash), flashed('#6e5210', P.flash), 1);
    ctx.restore();
  }

  /* --- leaper：折り紙のガーゴイル --- */
  function enemyLeaper(ctx, P) {
    var r = P.r, t = P.t;
    var crouch = (Math.sin(t * 3.4 + P.phase) + 1) / 2;
    var squashY = 1 - crouch * 0.16, stretchX = 1 + crouch * 0.1;
    ctx.save(); ctx.scale(P.face * stretchX, squashY);
    /* 翼（折り紙） */
    var flap = Math.sin(t * 6 + P.phase) * 0.22 - crouch * 0.3;
    ctx.save(); ctx.translate(-r * 0.25, -r * 0.45); ctx.rotate(flap);
    poly(ctx, [[0, 0], [-r * 1.35, -r * 0.95], [-r * 1.05, -r * 0.1], [-r * 1.45, r * 0.35], [-r * 0.35, r * 0.3]],
      vGrad(ctx, 0, -r * 0.95, r * 0.35, [[0, flashed(shade(P.color, 0.4), P.flash)], [1, flashed(shade(P.color, -0.35), P.flash)]]),
      flashed(shade(P.color, -0.6), P.flash), Math.max(1.2, r * 0.05));
    seg(ctx, 0, 0, -r * 1.05, -r * 0.1, withAlpha(P.accent, 0.7), Math.max(1, r * 0.04));
    seg(ctx, -r * 0.35, r * 0.3, -r * 1.05, -r * 0.1, withAlpha(P.accent, 0.5), Math.max(1, r * 0.035));
    ctx.restore();
    /* 後ろ脚（跳躍用に畳む） */
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, r * 0.25);
    ctx.quadraticCurveTo(-r * 1.1, r * 0.55, -r * 0.95, r * 0.95);
    ctx.quadraticCurveTo(-r * 0.45, r * 0.85, -r * 0.25, r * 0.55);
    ctx.closePath();
    ctx.fillStyle = flashed(shade(P.color, -0.3), P.flash); ctx.fill();
    ctx.strokeStyle = flashed(shade(P.color, -0.6), P.flash); ctx.lineWidth = Math.max(1, r * 0.045); ctx.stroke();
    /* 爪 */
    var i;
    for (i = 0; i < 3; i++) {
      poly(ctx, [[-r * 0.95 + i * r * 0.16, r * 0.95], [-r * 0.82 + i * r * 0.16, r * 0.95], [-r * 0.88 + i * r * 0.16, r * 1.12]],
        flashed('#fff3d8', P.flash));
    }
    /* 胴体（石像めいた折り目） */
    ell(ctx, 0, r * 0.05, r * 0.78, r * 0.85,
      vGrad(ctx, 0, -r * 0.8, r * 0.9, [[0, flashed(shade(P.color, 0.36), P.flash)], [0.55, flashed(P.color, P.flash)], [1, flashed(shade(P.color, -0.48), P.flash)]]),
      flashed(shade(P.color, -0.65), P.flash), Math.max(1.4, r * 0.06));
    ell(ctx, r * 0.18, r * 0.35, r * 0.42, r * 0.48, flashed(shade(P.color, 0.45), P.flash));
    ctx.strokeStyle = 'rgba(255,248,230,0.4)';
    ctx.lineWidth = Math.max(1, r * 0.04);
    for (i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(r * 0.18, r * (0.12 + i * 0.24), r * 0.3, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    }
    /* 前脚と爪 */
    seg(ctx, r * 0.45, r * 0.4, r * 0.62, r * 0.92, flashed(shade(P.color, -0.25), P.flash), r * 0.3);
    for (i = 0; i < 3; i++) {
      poly(ctx, [[r * 0.5 + i * r * 0.15, r * 0.95], [r * 0.63 + i * r * 0.15, r * 0.95], [r * 0.57 + i * r * 0.15, r * 1.13]],
        flashed('#fff3d8', P.flash));
    }
    /* 頭：角と大きな耳 */
    poly(ctx, [[-r * 0.42, -r * 0.95], [-r * 0.85, -r * 1.55], [-r * 0.05, -r * 1.18]],
      flashed(shade(P.color, -0.15), P.flash), flashed(shade(P.color, -0.6), P.flash), 1);
    poly(ctx, [[r * 0.55, -r * 0.95], [r * 0.95, -r * 1.5], [r * 0.28, -r * 1.2]],
      flashed(shade(P.color, -0.15), P.flash), flashed(shade(P.color, -0.6), P.flash), 1);
    poly(ctx, [[-r * 0.55, -r * 0.75], [-r * 1.05, -r * 0.95], [-r * 0.7, -r * 0.35]],
      flashed(shade(P.color, 0.1), P.flash), flashed(shade(P.color, -0.55), P.flash), 1);
    circ(ctx, r * 0.18, -r * 0.72, r * 0.56,
      vGrad(ctx, 0, -r * 1.28, -r * 0.18, [[0, flashed(shade(P.color, 0.42), P.flash)], [1, flashed(shade(P.color, -0.28), P.flash)]]),
      flashed(shade(P.color, -0.65), P.flash), Math.max(1.4, r * 0.055));
    /* 鼻先 */
    ell(ctx, r * 0.55, -r * 0.5, r * 0.34, r * 0.26, flashed(shade(P.color, 0.28), P.flash));
    circ(ctx, r * 0.68, -r * 0.55, r * 0.05, flashed(shade(P.color, -0.6), P.flash));
    poly(ctx, [[r * 0.42, -r * 0.32], [r * 0.56, -r * 0.32], [r * 0.49, -r * 0.08]], flashed('#fff8ea', P.flash));
    poly(ctx, [[r * 0.66, -r * 0.34], [r * 0.78, -r * 0.34], [r * 0.72, -r * 0.14]], flashed('#fff8ea', P.flash));
    /* 目 */
    ell(ctx, r * 0.02, -r * 0.82, r * 0.15, r * 0.19, flashed('#fff6e8', P.flash));
    ell(ctx, r * 0.48, -r * 0.82, r * 0.13, r * 0.17, flashed('#fff6e8', P.flash));
    circ(ctx, r * 0.07, -r * 0.82, r * 0.08, flashed(P.accent, P.flash));
    circ(ctx, r * 0.52, -r * 0.82, r * 0.07, flashed(P.accent, P.flash));
    circ(ctx, r * 0.07, -r * 0.82, r * 0.04, '#14081f');
    circ(ctx, r * 0.52, -r * 0.82, r * 0.035, '#14081f');
    seg(ctx, -r * 0.16, -r * 1.06, r * 0.16, -r * 0.94, flashed('#241033', P.flash), Math.max(1.6, r * 0.08));
    seg(ctx, r * 0.34, -r * 0.96, r * 0.62, -r * 1.06, flashed('#241033', P.flash), Math.max(1.6, r * 0.08));
    /* 背中の棘 */
    for (i = 0; i < 3; i++) {
      poly(ctx, [[-r * (0.55 - i * 0.28), -r * (0.55 - i * 0.22)], [-r * (0.72 - i * 0.28), -r * (0.95 - i * 0.22)], [-r * (0.3 - i * 0.28), -r * (0.68 - i * 0.22)]],
        flashed(P.accent, P.flash), shade(P.accent, -0.45), 1);
    }
    ctx.restore();
  }

  /* --- warden：門の守護者 --- */
  function enemyWarden(ctx, P) {
    var r = P.r, t = P.t;
    var breathe = Math.sin(t * 1.9 + P.phase) * r * 0.03;
    ctx.save(); ctx.translate(0, breathe);
    /* 背後の門（格子） */
    ctx.save();
    ctx.globalAlpha = 0.9;
    rrect(ctx, -r * 1.25, -r * 1.55, r * 2.5, r * 2.6, r * 0.5, null, flashed(shade(P.color, -0.45), P.flash), Math.max(2, r * 0.11));
    var i;
    for (i = 0; i < 5; i++) {
      var gx = -r * 1.0 + i * r * 0.5;
      seg(ctx, gx, -r * 1.45, gx, r * 0.95, withAlpha(flashed(shade(P.color, -0.3), P.flash), 0.75), Math.max(1.6, r * 0.07));
      poly(ctx, [[gx - r * 0.09, -r * 1.42], [gx + r * 0.09, -r * 1.42], [gx, -r * 1.68]], flashed(P.accent, P.flash));
    }
    seg(ctx, -r * 1.25, -r * 0.55, r * 1.25, -r * 0.55, withAlpha(flashed(shade(P.color, -0.3), P.flash), 0.75), Math.max(1.6, r * 0.07));
    ctx.restore();
    /* 脚 */
    seg(ctx, -r * 0.38, r * 0.5, -r * 0.45, r * 0.97, flashed('#4c4258', P.flash), r * 0.36);
    seg(ctx, r * 0.38, r * 0.5, r * 0.45, r * 0.97, flashed('#4c4258', P.flash), r * 0.36);
    ell(ctx, -r * 0.48, r * 1.0, r * 0.26, r * 0.12, flashed('#2c2438', P.flash));
    ell(ctx, r * 0.48, r * 1.0, r * 0.26, r * 0.12, flashed('#2c2438', P.flash));
    /* 重厚な胴（石と鎧） */
    rrect(ctx, -r * 0.78, -r * 0.72, r * 1.56, r * 1.4, r * 0.3,
      vGrad(ctx, 0, -r * 0.72, r * 0.68, [[0, flashed(shade(P.color, 0.36), P.flash)], [0.5, flashed(P.color, P.flash)], [1, flashed(shade(P.color, -0.5), P.flash)]]),
      flashed(shade(P.color, -0.68), P.flash), Math.max(1.6, r * 0.07));
    /* 石のひびと苔 */
    ctx.strokeStyle = 'rgba(20,12,36,0.5)';
    ctx.lineWidth = Math.max(1, r * 0.035);
    ctx.beginPath();
    ctx.moveTo(-r * 0.6, -r * 0.5); ctx.lineTo(-r * 0.42, -r * 0.22); ctx.lineTo(-r * 0.55, r * 0.05);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(r * 0.62, r * 0.2); ctx.lineTo(r * 0.45, r * 0.42); ctx.lineTo(r * 0.58, r * 0.6);
    ctx.stroke();
    ell(ctx, -r * 0.62, r * 0.5, r * 0.18, r * 0.1, 'rgba(110,190,110,0.55)');
    ell(ctx, r * 0.66, -r * 0.58, r * 0.14, r * 0.08, 'rgba(110,190,110,0.5)');
    /* 胸の鍵穴 */
    drawGlow(ctx, 0, -r * 0.12, r * 0.62, P.accent, 0.65);
    circ(ctx, 0, -r * 0.24, r * 0.2, flashed('#1c122e', P.flash), flashed(P.accent, P.flash), Math.max(1.6, r * 0.06));
    poly(ctx, [[-r * 0.09, -r * 0.16], [r * 0.09, -r * 0.16], [r * 0.15, r * 0.22], [-r * 0.15, r * 0.22]],
      flashed('#1c122e', P.flash), flashed(P.accent, P.flash), Math.max(1.2, r * 0.045));
    circ(ctx, 0, -r * 0.24, r * 0.08, flashed(P.accent, P.flash));
    /* 肩当て */
    ell(ctx, -r * 0.82, -r * 0.58, r * 0.36, r * 0.3,
      vGrad(ctx, 0, -r * 0.88, -r * 0.28, [[0, flashed('#d7e0ee', P.flash)], [1, flashed('#7d90ac', P.flash)]]),
      flashed('#43536c', P.flash), Math.max(1.4, r * 0.055));
    ell(ctx, r * 0.82, -r * 0.58, r * 0.36, r * 0.3,
      vGrad(ctx, 0, -r * 0.88, -r * 0.28, [[0, flashed('#d7e0ee', P.flash)], [1, flashed('#7d90ac', P.flash)]]),
      flashed('#43536c', P.flash), Math.max(1.4, r * 0.055));
    /* 腕：片方は巨大な鍵、片方はランタン */
    var swing = Math.sin(t * 2.2 + P.phase) * r * 0.07;
    curve(ctx, -r * 0.82, -r * 0.45, -r * 1.2, r * 0.05, -r * 1.12, r * 0.5 + swing,
      flashed(shade(P.color, -0.25), P.flash), r * 0.36);
    curve(ctx, r * 0.82, -r * 0.45, r * 1.2, r * 0.05, r * 1.12, r * 0.5 - swing,
      flashed(shade(P.color, -0.25), P.flash), r * 0.36);
    /* 巨大な鍵 */
    ctx.save(); ctx.translate(-r * 1.12, r * 0.55 + swing); ctx.rotate(0.5 + Math.sin(t * 2.2) * 0.08);
    circ(ctx, 0, -r * 0.32, r * 0.24, null, flashed('#e8c15a', P.flash), Math.max(2.4, r * 0.11));
    seg(ctx, 0, -r * 0.1, 0, r * 0.72, flashed('#e8c15a', P.flash), Math.max(2.4, r * 0.11));
    seg(ctx, 0, r * 0.45, r * 0.26, r * 0.45, flashed('#e8c15a', P.flash), Math.max(2, r * 0.09));
    seg(ctx, 0, r * 0.7, r * 0.32, r * 0.7, flashed('#e8c15a', P.flash), Math.max(2, r * 0.09));
    sparkle(ctx, r * 0.2, -r * 0.45, r * 0.16, '#fff3c4', 0.8, t * 2);
    ctx.restore();
    /* ランタン */
    ctx.save(); ctx.translate(r * 1.12, r * 0.62 - swing);
    drawGlow(ctx, 0, 0, r * 1.05, '#ffcf7a', 0.6);
    rrect(ctx, -r * 0.24, -r * 0.3, r * 0.48, r * 0.6, r * 0.08, 'rgba(255,216,140,0.92)', flashed('#7a5210', P.flash), Math.max(1.6, r * 0.06));
    flame(ctx, 0, r * 0.16, r * 0.24, t, 2.2);
    seg(ctx, -r * 0.24, -r * 0.3, r * 0.24, -r * 0.3, flashed('#7a5210', P.flash), Math.max(2, r * 0.09));
    seg(ctx, 0, -r * 0.3, 0, -r * 0.48, flashed('#7a5210', P.flash), Math.max(1.6, r * 0.06));
    ctx.restore();
    /* 頭：兜と角、光る目 */
    poly(ctx, [[-r * 0.42, -r * 1.05], [-r * 0.95, -r * 1.5], [-r * 0.72, -r * 0.85]],
      vGrad(ctx, 0, -r * 1.5, -r * 0.85, [[0, flashed('#fff3d8', P.flash)], [1, flashed('#c9a86a', P.flash)]]),
      flashed('#8a6a3a', P.flash), 1);
    poly(ctx, [[r * 0.42, -r * 1.05], [r * 0.95, -r * 1.5], [r * 0.72, -r * 0.85]],
      vGrad(ctx, 0, -r * 1.5, -r * 0.85, [[0, flashed('#fff3d8', P.flash)], [1, flashed('#c9a86a', P.flash)]]),
      flashed('#8a6a3a', P.flash), 1);
    rrect(ctx, -r * 0.5, -r * 1.28, r * 1.0, r * 0.78, r * 0.24,
      vGrad(ctx, 0, -r * 1.28, -r * 0.5, [[0, flashed('#e2eaf6', P.flash)], [0.55, flashed('#a9bcd4', P.flash)], [1, flashed('#677b99', P.flash)]]),
      flashed('#43536c', P.flash), Math.max(1.6, r * 0.065));
    rrect(ctx, -r * 0.38, -r * 1.02, r * 0.76, r * 0.22, r * 0.1, flashed('#10182a', P.flash));
    drawGlow(ctx, P.lookX * r * 0.1 - r * 0.18, -r * 0.91, r * 0.18, P.accent, 0.95);
    drawGlow(ctx, P.lookX * r * 0.1 + r * 0.18, -r * 0.91, r * 0.18, P.accent, 0.95);
    circ(ctx, P.lookX * r * 0.1 - r * 0.18, -r * 0.91, r * 0.055, '#fff8dc');
    circ(ctx, P.lookX * r * 0.1 + r * 0.18, -r * 0.91, r * 0.055, '#fff8dc');
    /* 格子状の口当て */
    for (i = 0; i < 4; i++) {
      seg(ctx, -r * 0.24 + i * r * 0.16, -r * 0.68, -r * 0.24 + i * r * 0.16, -r * 0.52,
        flashed('#43536c', P.flash), Math.max(1.4, r * 0.055));
    }
    seg(ctx, -r * 0.32, -r * 0.6, r * 0.32, -r * 0.6, flashed('#43536c', P.flash), Math.max(1.4, r * 0.055));
    circ(ctx, 0, -r * 1.28, r * 0.11, flashed(P.accent, P.flash), shade(P.accent, -0.45), 1);
    ctx.restore();
  }

  var ENEMY_DRAW = {
    chase: enemyChase,
    shooter: enemyShooter,
    charger: enemyCharger,
    splitter: enemySplitter,
    summoner: enemySummoner,
    healer: enemyHealer,
    shield: enemyShield,
    bomber: enemyBomber,
    sniper: enemySniper,
    orbiter: enemyOrbiter,
    burrower: enemyBurrower,
    spinner: enemySpinner,
    leaper: enemyLeaper,
    warden: enemyWarden
  };

  /* ============================================================
   * 設置物（prop）
   * ============================================================ */
  function drawProp(ctx, o) {
    if (!ctx || !o) return;
    var kind = String(o.kind || '').toLowerCase();
    var P = {
      x: o.x || 0, y: o.y || 0, r: Math.max(8, o.r || 28),
      t: o.t || 0, accent: o.accent || '#ffd76a', active: !!o.active
    };
    ctx.save();
    var fn = PROP_DRAW[kind];
    if (fn) fn(ctx, P);
    else propCrystal(ctx, P);
    ctx.restore();
  }

  function propBase(ctx, P, rx) {
    groundShadow(ctx, P.x, P.y + P.r * 0.92, rx || P.r * 1.05, 0.42);
    if (P.active) {
      drawGlow(ctx, P.x, P.y, P.r * 2.0, P.accent, 0.34 + 0.12 * Math.sin(P.t * 4));
      runeRing(ctx, P.x, P.y + P.r * 0.9, P.r * 1.28, P.t, withAlpha(P.accent, 0.8), 0.75, 0.36);
      motes(ctx, P.x, P.y - P.r * 0.2, P.r * 1.25, P.t, P.accent, 7, 53);
    }
  }

  /* --- chest：宝箱 --- */
  function propChest(ctx, P) {
    var r = P.r, t = P.t;
    propBase(ctx, P, r * 1.15);
    ctx.save(); ctx.translate(P.x, P.y);
    var bounce = P.active ? Math.abs(Math.sin(t * 5)) * r * 0.05 : Math.sin(t * 2) * r * 0.015;
    ctx.translate(0, -bounce);
    /* 開いた時の光の柱と金貨 */
    if (P.active) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var beam = vGrad(ctx, 0, -r * 2.1, -r * 0.1, [[0, 'rgba(255,231,160,0)'], [1, 'rgba(255,231,160,0.5)']]);
      poly(ctx, [[-r * 0.75, -r * 0.15], [r * 0.75, -r * 0.15], [r * 0.32, -r * 2.1], [-r * 0.32, -r * 2.1]], beam);
      ctx.restore();
      var i;
      for (i = 0; i < 8; i++) {
        var rise = fract(t * 0.9 + i * 0.17);
        var cx = (hash(i * 7.1) - 0.5) * r * 1.5;
        var cy = -r * 0.25 - rise * r * 1.35;
        ctx.save();
        ctx.globalAlpha = Math.sin(rise * Math.PI);
        ell(ctx, cx, cy, r * 0.13, r * 0.13 * Math.abs(Math.cos(t * 7 + i)), '#ffd76a', '#a8761a', 1);
        ctx.restore();
      }
    }
    /* 箱の本体 */
    rrect(ctx, -r * 1.0, -r * 0.12, r * 2.0, r * 1.02, r * 0.14,
      vGrad(ctx, 0, -r * 0.12, r * 0.9, [[0, '#9a6538'], [0.5, '#7a4a26'], [1, '#4f2d16']]),
      '#33200f', Math.max(1.6, r * 0.055));
    /* 木目 */
    ctx.strokeStyle = 'rgba(60,36,16,0.55)';
    ctx.lineWidth = Math.max(1, r * 0.035);
    var wy;
    for (wy = 0; wy < 3; wy++) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.92, r * (0.14 + wy * 0.26));
      ctx.quadraticCurveTo(0, r * (0.2 + wy * 0.26), r * 0.92, r * (0.14 + wy * 0.26));
      ctx.stroke();
    }
    /* 金の帯 */
    rrect(ctx, -r * 0.72, -r * 0.12, r * 0.2, r * 1.02, r * 0.05,
      vGrad(ctx, 0, -r * 0.12, r * 0.9, [[0, '#ffeeb0'], [0.5, '#e8c15a'], [1, '#a8761a']]), '#7a5210', 1);
    rrect(ctx, r * 0.52, -r * 0.12, r * 0.2, r * 1.02, r * 0.05,
      vGrad(ctx, 0, -r * 0.12, r * 0.9, [[0, '#ffeeb0'], [0.5, '#e8c15a'], [1, '#a8761a']]), '#7a5210', 1);
    /* 中身（開いている時） */
    if (P.active) {
      ell(ctx, 0, -r * 0.14, r * 0.88, r * 0.3, '#5a3a16');
      var gi;
      for (gi = 0; gi < 9; gi++) {
        var gx = (hash(gi * 4.3) - 0.5) * r * 1.5;
        var gy = -r * 0.2 - hash(gi * 9.7) * r * 0.16;
        ell(ctx, gx, gy, r * 0.16, r * 0.1, gi % 3 === 0 ? '#fff0b8' : '#ffd76a', '#a8761a', 1);
      }
      poly(ctx, [[-r * 0.3, -r * 0.42], [-r * 0.16, -r * 0.24], [-r * 0.3, -r * 0.1], [-r * 0.44, -r * 0.24]], '#e64560', '#8f1f36', 1);
      poly(ctx, [[r * 0.34, -r * 0.4], [r * 0.46, -r * 0.24], [r * 0.34, -r * 0.1], [r * 0.22, -r * 0.24]], '#4fc3e8', '#1f6a8f', 1);
    }
    /* 蓋（active で開く） */
    ctx.save();
    ctx.translate(0, -r * 0.12);
    if (P.active) { ctx.translate(0, -r * 0.62); ctx.rotate(-0.16); }
    ctx.beginPath();
    ctx.moveTo(-r * 1.02, 0);
    ctx.quadraticCurveTo(-r * 1.0, -r * 0.78, 0, -r * 0.82);
    ctx.quadraticCurveTo(r * 1.0, -r * 0.78, r * 1.02, 0);
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, -r * 0.82, 0, [[0, '#b07a44'], [0.6, '#8a5830'], [1, '#5f3a1e']]);
    ctx.fill();
    ctx.strokeStyle = '#33200f'; ctx.lineWidth = Math.max(1.6, r * 0.055); ctx.lineJoin = 'round'; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.62, -r * 0.06);
    ctx.quadraticCurveTo(-r * 0.6, -r * 0.62, 0, -r * 0.66);
    ctx.quadraticCurveTo(r * 0.6, -r * 0.62, r * 0.62, -r * 0.06);
    ctx.strokeStyle = 'rgba(255,220,150,0.5)'; ctx.lineWidth = Math.max(1.2, r * 0.04); ctx.stroke();
    rrect(ctx, -r * 0.72, -r * 0.72, r * 0.2, r * 0.72, r * 0.05,
      vGrad(ctx, 0, -r * 0.72, 0, [[0, '#ffeeb0'], [1, '#c99a2e']]), '#7a5210', 1);
    rrect(ctx, r * 0.52, -r * 0.72, r * 0.2, r * 0.72, r * 0.05,
      vGrad(ctx, 0, -r * 0.72, 0, [[0, '#ffeeb0'], [1, '#c99a2e']]), '#7a5210', 1);
    ctx.restore();
    /* 錠前 */
    if (!P.active) {
      drawGlow(ctx, 0, r * 0.08, r * 0.55, P.accent, 0.35 + 0.2 * Math.sin(t * 3.4));
      rrect(ctx, -r * 0.24, -r * 0.06, r * 0.48, r * 0.52, r * 0.1,
        vGrad(ctx, 0, -r * 0.06, r * 0.46, [[0, '#ffeeb0'], [1, '#c99a2e']]), '#7a5210', Math.max(1.4, r * 0.05));
      ctx.beginPath();
      ctx.arc(0, -r * 0.06, r * 0.17, Math.PI, TAU);
      ctx.strokeStyle = '#a8761a'; ctx.lineWidth = Math.max(2, r * 0.09); ctx.stroke();
      circ(ctx, 0, r * 0.14, r * 0.09, '#4a2c08');
      poly(ctx, [[-r * 0.05, r * 0.18], [r * 0.05, r * 0.18], [r * 0.08, r * 0.36], [-r * 0.08, r * 0.36]], '#4a2c08');
    }
    ctx.restore();
  }

  /* --- altar：祭壇 --- */
  function propAltar(ctx, P) {
    var r = P.r, t = P.t;
    propBase(ctx, P, r * 1.3);
    ctx.save(); ctx.translate(P.x, P.y);
    if (P.active) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      poly(ctx, [[-r * 0.5, -r * 0.7], [r * 0.5, -r * 0.7], [r * 0.16, -r * 2.6], [-r * 0.16, -r * 2.6]],
        vGrad(ctx, 0, -r * 2.6, -r * 0.7, [[0, withAlpha(P.accent, 0)], [1, withAlpha(P.accent, 0.45)]]));
      ctx.restore();
    }
    /* 段差のある石台 */
    rrect(ctx, -r * 1.3, r * 0.55, r * 2.6, r * 0.42, r * 0.1,
      vGrad(ctx, 0, r * 0.55, r * 0.97, [[0, '#8d93ad'], [1, '#565c78']]), '#343a52', Math.max(1.4, r * 0.05));
    rrect(ctx, -r * 1.05, r * 0.18, r * 2.1, r * 0.42, r * 0.09,
      vGrad(ctx, 0, r * 0.18, r * 0.6, [[0, '#a7adc4'], [1, '#6a7092']]), '#3d4360', Math.max(1.4, r * 0.05));
    rrect(ctx, -r * 0.82, -r * 0.32, r * 1.64, r * 0.56, r * 0.1,
      vGrad(ctx, 0, -r * 0.32, r * 0.24, [[0, '#c2c8dc'], [1, '#7d84a4']]), '#454b68', Math.max(1.4, r * 0.05));
    /* 石の継ぎ目とルーン */
    seg(ctx, -r * 0.4, -r * 0.3, -r * 0.4, r * 0.22, 'rgba(52,58,82,0.6)', Math.max(1, r * 0.035));
    seg(ctx, r * 0.4, -r * 0.3, r * 0.4, r * 0.22, 'rgba(52,58,82,0.6)', Math.max(1, r * 0.035));
    var i;
    for (i = 0; i < 5; i++) {
      var rx = -r * 0.64 + i * r * 0.32;
      var glowA = P.active ? 0.65 + 0.35 * Math.sin(t * 5 + i * 1.3) : 0.35;
      seg(ctx, rx, -r * 0.08, rx + r * 0.1, r * 0.08, withAlpha(P.accent, glowA), Math.max(1.4, r * 0.05));
      seg(ctx, rx + r * 0.1, -r * 0.08, rx, r * 0.08, withAlpha(P.accent, glowA * 0.7), Math.max(1.2, r * 0.04));
    }
    /* 天板の布 */
    poly(ctx, [[-r * 0.95, -r * 0.34], [r * 0.95, -r * 0.34], [r * 0.78, r * 0.12], [r * 0.3, -r * 0.02], [0, r * 0.16], [-r * 0.3, -r * 0.02], [-r * 0.78, r * 0.12]],
      vGrad(ctx, 0, -r * 0.34, r * 0.16, [[0, shade(P.accent, -0.15)], [1, shade(P.accent, -0.55)]]),
      shade(P.accent, -0.7), Math.max(1.2, r * 0.045));
    /* 浮遊する聖典 */
    var hover = Math.sin(t * 2.2) * r * 0.09;
    drawGlow(ctx, 0, -r * 0.95 + hover, r * 1.05, P.accent, P.active ? 0.85 : 0.5);
    openBook(ctx, 0, -r * 0.92 + hover, r * 1.25, Math.sin(t * 1.8) * 0.06, '#5b4bc4', P.accent, t);
    runeRing(ctx, 0, -r * 0.55 + hover * 0.5, r * 0.85, t, withAlpha(P.accent, 0.75), 0.8, 0.3);
    /* 両脇の燭台 */
    var side;
    for (side = -1; side <= 1; side += 2) {
      var cx = side * r * 1.12;
      seg(ctx, cx, r * 0.55, cx, -r * 0.35, '#8a6a2e', Math.max(2, r * 0.09));
      ell(ctx, cx, r * 0.6, r * 0.22, r * 0.09, '#c9a227', '#7a5210', 1);
      rrect(ctx, cx - r * 0.11, -r * 0.62, r * 0.22, r * 0.3, r * 0.05,
        vGrad(ctx, 0, -r * 0.62, -r * 0.32, [[0, '#fffaf0'], [1, '#e2d2ae']]), '#b8a276', 1);
      flame(ctx, cx, -r * 0.66, r * 0.3, t, side * 1.7);
    }
    ctx.restore();
  }

  /* --- shop：商人 --- */
  function propShop(ctx, P) {
    var r = P.r, t = P.t;
    propBase(ctx, P, r * 1.35);
    ctx.save(); ctx.translate(P.x, P.y);
    /* 屋台の柱と天幕 */
    seg(ctx, -r * 1.25, r * 0.9, -r * 1.25, -r * 1.05, '#5a3a22', Math.max(2.4, r * 0.11));
    seg(ctx, r * 1.25, r * 0.9, r * 1.25, -r * 1.05, '#5a3a22', Math.max(2.4, r * 0.11));
    var sway = Math.sin(t * 2.4) * r * 0.04;
    var stripeCols = [P.accent, '#fff3d8'];
    var i;
    for (i = 0; i < 6; i++) {
      var x0 = -r * 1.5 + i * r * 0.5, x1 = x0 + r * 0.5;
      poly(ctx, [
        [x0, -r * 1.02 + sway], [x1, -r * 1.02 + sway],
        [x1 - r * 0.06, -r * 1.52], [x0 + r * 0.06, -r * 1.52]
      ], vGrad(ctx, 0, -r * 1.52, -r * 1.02, [[0, shade(stripeCols[i % 2], 0.18)], [1, shade(stripeCols[i % 2], -0.28)]]),
        'rgba(60,36,16,0.45)', 1);
      /* 天幕の波打つ裾 */
      ell(ctx, (x0 + x1) / 2, -r * 1.0 + sway, r * 0.25, r * 0.13, shade(stripeCols[i % 2], -0.28));
    }
    /* 提灯 */
    var lx;
    for (lx = -1; lx <= 1; lx++) {
      var lxp = lx * r * 0.95, lyp = -r * 0.78 + Math.sin(t * 3 + lx * 2) * r * 0.05;
      seg(ctx, lxp, -r * 1.0 + sway, lxp, lyp - r * 0.2, '#5a3a22', Math.max(1.2, r * 0.04));
      drawGlow(ctx, lxp, lyp, r * 0.62, '#ffb347', 0.55);
      ell(ctx, lxp, lyp, r * 0.2, r * 0.26,
        rGrad(ctx, lxp - r * 0.06, lyp - r * 0.08, r * 0.03, r * 0.3, [[0, '#fff0c0'], [1, '#f08a2e']]),
        '#a85a14', 1);
      seg(ctx, lxp - r * 0.14, lyp - r * 0.24, lxp + r * 0.14, lyp - r * 0.24, '#7a4210', Math.max(1.4, r * 0.05));
      seg(ctx, lxp - r * 0.14, lyp + r * 0.24, lxp + r * 0.14, lyp + r * 0.24, '#7a4210', Math.max(1.4, r * 0.05));
    }
    /* 商人（フードの老人） */
    var bob = Math.sin(t * 2.6) * r * 0.04;
    ctx.save(); ctx.translate(0, bob);
    ctx.beginPath();
    ctx.moveTo(-r * 0.52, r * 0.42);
    ctx.quadraticCurveTo(-r * 0.66, -r * 0.25, -r * 0.4, -r * 0.55);
    ctx.quadraticCurveTo(0, -r * 0.78, r * 0.4, -r * 0.55);
    ctx.quadraticCurveTo(r * 0.66, -r * 0.25, r * 0.52, r * 0.42);
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, -r * 0.78, r * 0.42, [[0, shade(P.accent, -0.05)], [1, shade(P.accent, -0.55)]]);
    ctx.fill();
    ctx.strokeStyle = shade(P.accent, -0.7); ctx.lineWidth = Math.max(1.4, r * 0.05); ctx.lineJoin = 'round'; ctx.stroke();
    /* 顔と髭 */
    circ(ctx, 0, -r * 0.52, r * 0.36,
      rGrad(ctx, -r * 0.1, -r * 0.65, r * 0.06, r * 0.45, [[0, '#ffe6c8'], [1, '#eeb98c']]), '#c98a5a', 1);
    ctx.beginPath();
    ctx.moveTo(-r * 0.34, -r * 0.42);
    ctx.quadraticCurveTo(-r * 0.3, r * 0.28 + Math.sin(t * 3) * r * 0.03, 0, r * 0.42);
    ctx.quadraticCurveTo(r * 0.3, r * 0.28, r * 0.34, -r * 0.42);
    ctx.quadraticCurveTo(0, -r * 0.2, -r * 0.34, -r * 0.42);
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, -r * 0.42, r * 0.42, [[0, '#ffffff'], [1, '#c8ccd8']]); ctx.fill();
    /* 笑い目と鼻 */
    ctx.strokeStyle = '#3a2440'; ctx.lineWidth = Math.max(1.6, r * 0.06); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-r * 0.15, -r * 0.56, r * 0.09, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(r * 0.15, -r * 0.56, r * 0.09, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ell(ctx, 0, -r * 0.44, r * 0.09, r * 0.12, '#f2bd8d');
    ell(ctx, -r * 0.27, -r * 0.42, r * 0.1, r * 0.06, 'rgba(250,150,150,0.6)');
    ell(ctx, r * 0.27, -r * 0.42, r * 0.1, r * 0.06, 'rgba(250,150,150,0.6)');
    /* 帽子 */
    ell(ctx, 0, -r * 0.82, r * 0.52, r * 0.14, shade(P.accent, -0.35), shade(P.accent, -0.65), 1);
    ctx.beginPath();
    ctx.moveTo(-r * 0.36, -r * 0.82);
    ctx.quadraticCurveTo(-r * 0.3, -r * 1.22, r * 0.12, -r * 1.3);
    ctx.quadraticCurveTo(r * 0.42, -r * 1.18, r * 0.36, -r * 0.82);
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, -r * 1.3, -r * 0.82, [[0, shade(P.accent, 0.25)], [1, shade(P.accent, -0.3)]]);
    ctx.fill(); ctx.strokeStyle = shade(P.accent, -0.65); ctx.lineWidth = Math.max(1.2, r * 0.045); ctx.stroke();
    circ(ctx, r * 0.14, -r * 1.3, r * 0.09, '#ffd76a', '#a8761a', 1);
    /* 手を振る／金貨を見せる */
    var wave = P.active ? Math.sin(t * 9) * 0.5 : Math.sin(t * 2.6) * 0.14;
    ctx.save(); ctx.translate(r * 0.55, -r * 0.25); ctx.rotate(-0.7 + wave);
    seg(ctx, 0, 0, r * 0.42, -r * 0.3, shade(P.accent, -0.3), r * 0.24);
    circ(ctx, r * 0.46, -r * 0.34, r * 0.14, '#ffd9b3', '#c98a5a', 1);
    ell(ctx, r * 0.46, -r * 0.52, r * 0.13, r * 0.13 * Math.abs(Math.cos(t * 6)), '#ffd76a', '#a8761a', 1);
    ctx.restore();
    ctx.restore();
    /* カウンターと商品 */
    rrect(ctx, -r * 1.35, r * 0.38, r * 2.7, r * 0.58, r * 0.09,
      vGrad(ctx, 0, r * 0.38, r * 0.96, [[0, '#a06a3c'], [0.25, '#7a4a26'], [1, '#4f2d16']]),
      '#33200f', Math.max(1.6, r * 0.055));
    rrect(ctx, -r * 1.42, r * 0.3, r * 2.84, r * 0.18, r * 0.07,
      vGrad(ctx, 0, r * 0.3, r * 0.48, [[0, '#c98f56'], [1, '#8a5830']]), '#4a2c14', Math.max(1.2, r * 0.045));
    /* 商品：本・薬瓶・宝石 */
    closedBook(ctx, -r * 0.95, r * 0.12, r * 0.5, r * 0.62, -0.12, '#7a3a8f', P.accent);
    closedBook(ctx, -r * 0.55, r * 0.16, r * 0.44, r * 0.55, 0.1, '#2e6a8f', '#ffd76a');
    circ(ctx, r * 0.62, r * 0.14, r * 0.2, 'rgba(140,240,170,0.8)', '#2e7d4f', Math.max(1.2, r * 0.045));
    rrect(ctx, r * 0.55, -r * 0.2, r * 0.14, r * 0.2, r * 0.04, 'rgba(200,255,220,0.85)', '#2e7d4f', 1);
    circ(ctx, r * 0.98, r * 0.16, r * 0.17, 'rgba(250,150,190,0.85)', '#a83a6a', Math.max(1.2, r * 0.045));
    rrect(ctx, r * 0.92, -r * 0.14, r * 0.12, r * 0.18, r * 0.04, 'rgba(255,220,238,0.85)', '#a83a6a', 1);
    poly(ctx, [[r * 0.05, -r * 0.05], [r * 0.2, r * 0.12], [r * 0.05, r * 0.3], [-r * 0.1, r * 0.12]], '#4fc3e8', '#1f6a8f', 1);
    sparkle(ctx, r * 0.05, r * 0.02, r * 0.16, '#d8f4ff', 0.7 + 0.3 * Math.sin(t * 5), t);
    /* 看板 */
    ctx.save(); ctx.translate(-r * 1.25, -r * 0.55); ctx.rotate(Math.sin(t * 2.2) * 0.07);
    seg(ctx, 0, -r * 0.42, 0, -r * 0.18, '#5a3a22', Math.max(1.4, r * 0.05));
    rrect(ctx, -r * 0.34, -r * 0.18, r * 0.68, r * 0.5, r * 0.08,
      vGrad(ctx, 0, -r * 0.18, r * 0.32, [[0, '#8a5830'], [1, '#5f3a1e']]), '#33200f', Math.max(1.2, r * 0.045));
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold ' + Math.round(r * 0.42) + 'px serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('店', 0, r * 0.08);
    ctx.restore();
    ctx.restore();
  }

  /* --- stairs：下り階段と光る渦 --- */
  function propStairs(ctx, P) {
    var r = P.r, t = P.t;
    propBase(ctx, P, r * 1.3);
    ctx.save(); ctx.translate(P.x, P.y);
    /* 石のアーチ */
    ctx.beginPath();
    ctx.moveTo(-r * 1.25, r * 0.95);
    ctx.lineTo(-r * 1.25, -r * 0.55);
    ctx.quadraticCurveTo(-r * 1.25, -r * 1.55, 0, -r * 1.6);
    ctx.quadraticCurveTo(r * 1.25, -r * 1.55, r * 1.25, -r * 0.55);
    ctx.lineTo(r * 1.25, r * 0.95);
    ctx.lineTo(r * 0.92, r * 0.95);
    ctx.lineTo(r * 0.92, -r * 0.5);
    ctx.quadraticCurveTo(r * 0.92, -r * 1.22, 0, -r * 1.26);
    ctx.quadraticCurveTo(-r * 0.92, -r * 1.22, -r * 0.92, -r * 0.5);
    ctx.lineTo(-r * 0.92, r * 0.95);
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, -r * 1.6, r * 0.95, [[0, '#a7adc4'], [0.55, '#787f9e'], [1, '#4c5270']]);
    ctx.fill();
    ctx.strokeStyle = '#343a52'; ctx.lineWidth = Math.max(1.6, r * 0.055); ctx.lineJoin = 'round'; ctx.stroke();
    /* アーチの石目と要石 */
    var i;
    for (i = 0; i < 7; i++) {
      var a = Math.PI + i * Math.PI / 6;
      seg(ctx, Math.cos(a) * r * 0.95, -r * 0.5 + Math.sin(a) * r * 0.78,
        Math.cos(a) * r * 1.22, -r * 0.5 + Math.sin(a) * r * 1.05, 'rgba(52,58,82,0.65)', Math.max(1.2, r * 0.045));
    }
    poly(ctx, [[-r * 0.16, -r * 1.62], [r * 0.16, -r * 1.62], [r * 0.11, -r * 1.18], [-r * 0.11, -r * 1.18]],
      vGrad(ctx, 0, -r * 1.62, -r * 1.18, [[0, '#ffeeb0'], [1, '#c99a2e']]), '#7a5210', 1);
    /* 奥の闇と渦 */
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-r * 0.92, r * 0.95);
    ctx.lineTo(-r * 0.92, -r * 0.5);
    ctx.quadraticCurveTo(-r * 0.92, -r * 1.22, 0, -r * 1.26);
    ctx.quadraticCurveTo(r * 0.92, -r * 1.22, r * 0.92, -r * 0.5);
    ctx.lineTo(r * 0.92, r * 0.95);
    ctx.closePath(); ctx.clip();
    ctx.fillStyle = rGrad(ctx, 0, r * 0.1, r * 0.1, r * 1.6, [[0, shade(P.accent, -0.55)], [0.55, '#241238'], [1, '#0d0618']]);
    ctx.fillRect(-r * 0.95, -r * 1.3, r * 1.9, r * 2.3);
    /* 渦巻き */
    ctx.save();
    ctx.translate(0, -r * 0.18); ctx.scale(1, 0.82);
    drawGlow(ctx, 0, 0, r * 1.05, P.accent, P.active ? 0.85 : 0.55);
    for (i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.strokeStyle = withAlpha(P.accent, 0.85 - i * 0.2);
      ctx.lineWidth = Math.max(1.6, r * (0.09 - i * 0.02));
      ctx.lineCap = 'round';
      var start = t * (1.6 + i * 0.35) + i * 2.1;
      ctx.arc(0, 0, r * (0.78 - i * 0.2), start, start + Math.PI * 1.35);
      ctx.stroke();
    }
    circ(ctx, 0, 0, r * 0.16, '#fff8dc');
    ctx.restore();
    /* 下り階段（手前へ広がる） */
    for (i = 0; i < 4; i++) {
      var sy = r * (0.32 + i * 0.17);
      var sw = r * (0.95 + i * 0.14);
      rrect(ctx, -sw, sy, sw * 2, r * 0.17, r * 0.04,
        vGrad(ctx, 0, sy, sy + r * 0.17, [[0, shade('#9aa2bc', -i * 0.06)], [1, shade('#565c78', -i * 0.05)]]),
        '#343a52', Math.max(1.2, r * 0.04));
      seg(ctx, -sw, sy + r * 0.03, sw, sy + r * 0.03, withAlpha(P.accent, 0.55 - i * 0.1), Math.max(1.2, r * 0.045));
    }
    ctx.restore();
    /* 吸い込まれる光の粒 */
    for (i = 0; i < 8; i++) {
      var ph = fract(t * 0.55 + i * 0.14);
      var ang = i * 2.4 + ph * 5.5;
      var dist = r * (1.35 - ph * 1.15);
      circ(ctx, Math.cos(ang) * dist, -r * 0.18 + Math.sin(ang) * dist * 0.7,
        r * 0.055 * (1 - ph * 0.5), withAlpha(P.accent, 0.9 - ph * 0.4));
    }
    /* 両脇の松明 */
    var side;
    for (side = -1; side <= 1; side += 2) {
      seg(ctx, side * r * 1.32, r * 0.75, side * r * 1.32, -r * 0.45, '#5a3a22', Math.max(2.2, r * 0.1));
      rrect(ctx, side * r * 1.32 - r * 0.13, -r * 0.68, r * 0.26, r * 0.3, r * 0.05, '#7a4a26', '#422712', 1);
      flame(ctx, side * r * 1.32, -r * 0.7, r * 0.36, t, side * 2.3);
    }
    ctx.restore();
  }

  /* --- trap：罠 --- */
  function propTrap(ctx, P) {
    var r = P.r, t = P.t;
    groundShadow(ctx, P.x, P.y + r * 0.55, r * 1.15, 0.35);
    ctx.save(); ctx.translate(P.x, P.y);
    /* 床板 */
    ell(ctx, 0, r * 0.42, r * 1.22, r * 0.52,
      vGrad(ctx, 0, -r * 0.1, r * 0.95, [[0, '#6a5a78'], [1, '#3c3049']]),
      '#241a30', Math.max(1.6, r * 0.055));
    ell(ctx, 0, r * 0.42, r * 1.02, r * 0.4, null, withAlpha(P.active ? '#ff5a4e' : P.accent, P.active ? 0.95 : 0.55),
      Math.max(1.6, r * 0.06));
    /* 警告ルーン（点滅） */
    var warn = P.active ? 0.75 + 0.25 * Math.sin(t * 12) : 0.4 + 0.25 * Math.sin(t * 3);
    runeRing(ctx, 0, r * 0.42, r * 0.82, P.active ? t * 2.4 : t * 0.6,
      withAlpha(P.active ? '#ff6b5a' : P.accent, warn), warn, 0.42);
    /* 穴と棘 */
    var spikeH = P.active ? r * (0.95 + Math.sin(t * 14) * 0.08) : r * 0.34;
    var rows = [[-0.62, 0.52], [-0.3, 0.38], [0.02, 0.5], [0.34, 0.36], [0.64, 0.5], [-0.46, 0.68], [-0.12, 0.66], [0.2, 0.68], [0.5, 0.66]];
    var i;
    /* 後列から描く */
    rows.sort(function (a, b) { return a[1] - b[1]; });
    for (i = 0; i < rows.length; i++) {
      var sx = rows[i][0] * r, sy = rows[i][1] * r;
      ell(ctx, sx, sy, r * 0.13, r * 0.055, '#160d22');
      var hgt = spikeH * (0.75 + hash(i * 3.3) * 0.45);
      poly(ctx, [[sx - r * 0.11, sy], [sx + r * 0.11, sy], [sx, sy - hgt]],
        vGrad(ctx, 0, sy - hgt, sy, [[0, '#ffffff'], [0.4, '#c8d4e6'], [1, '#7286a4']]),
        '#43536c', Math.max(1, r * 0.035));
      seg(ctx, sx, sy - hgt * 0.92, sx, sy - hgt * 0.12, 'rgba(255,255,255,0.8)', Math.max(1, r * 0.03));
      if (P.active) circ(ctx, sx, sy - hgt, r * 0.035, 'rgba(255,90,78,0.95)');
    }
    /* 中央の感圧板と警告印 */
    ell(ctx, 0, r * 0.42, r * 0.3, r * 0.15,
      vGrad(ctx, 0, r * 0.27, r * 0.57, [[0, P.active ? '#ff8a7a' : '#a7adc4'], [1, P.active ? '#c42e24' : '#626a88']]),
      '#343a52', Math.max(1.2, r * 0.045));
    ctx.save();
    ctx.fillStyle = P.active ? '#fff0e8' : withAlpha(P.accent, 0.95);
    ctx.font = 'bold ' + Math.round(r * 0.34) + 'px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.globalAlpha = warn;
    ctx.fillText('!', 0, r * 0.43);
    ctx.restore();
    if (P.active) drawGlow(ctx, 0, r * 0.1, r * 1.45, '#ff5a4e', 0.4);
    ctx.restore();
  }

  /* --- bookshelf：本棚 --- */
  function propBookshelf(ctx, P) {
    var r = P.r, t = P.t;
    propBase(ctx, P, r * 1.25);
    ctx.save(); ctx.translate(P.x, P.y);
    var W = r * 2.3, H = r * 2.7, top = -r * 1.85;
    /* 枠 */
    rrect(ctx, -W / 2, top, W, H, r * 0.1,
      vGrad(ctx, 0, top, top + H, [[0, '#8a5830'], [0.5, '#6b4426'], [1, '#422712']]),
      '#2c180c', Math.max(1.8, r * 0.06));
    rrect(ctx, -W / 2 + r * 0.14, top + r * 0.16, W - r * 0.28, H - r * 0.3, r * 0.06, '#241428');
    /* 棚板と本 */
    var shelfN = 3, s, i;
    var bookCols = ['#a83a4e', '#2e6a8f', '#3f8f5a', '#8f6a2e', '#6a3a9f', '#2e8f86', '#c45a2e', '#4a5aa8', '#9f3a72', '#5a8f2e'];
    for (s = 0; s < shelfN; s++) {
      var shelfY = top + r * 0.16 + (s + 1) * (H - r * 0.3) / shelfN;
      var rowTop = top + r * 0.16 + s * (H - r * 0.3) / shelfN;
      var rowH = (H - r * 0.3) / shelfN;
      /* 本の列 */
      var bx = -W / 2 + r * 0.24;
      var seedBase = s * 37 + 5;
      var bi = 0;
      while (bx < W / 2 - r * 0.34) {
        var bw = r * (0.16 + hash(seedBase + bi * 3.1) * 0.13);
        var bh = rowH * (0.68 + hash(seedBase + bi * 7.7) * 0.24);
        var col = bookCols[Math.floor(hash(seedBase + bi * 5.3) * bookCols.length) % bookCols.length];
        var lean = hash(seedBase + bi * 11.1) > 0.86 ? 0.16 : 0;
        var isMagic = P.active && s === 1 && bi === 4;
        ctx.save();
        ctx.translate(bx + bw / 2, shelfY - r * 0.07);
        ctx.rotate(lean);
        if (isMagic) {
          drawGlow(ctx, 0, -bh / 2, r * 0.85, P.accent, 0.85);
          col = P.accent;
        }
        rrect(ctx, -bw / 2, -bh, bw, bh, r * 0.03,
          vGrad(ctx, 0, -bh, 0, [[0, shade(col, 0.3)], [0.5, col], [1, shade(col, -0.35)]]),
          shade(col, -0.6), Math.max(0.8, r * 0.028));
        seg(ctx, -bw / 2 + r * 0.03, -bh + r * 0.1, bw / 2 - r * 0.03, -bh + r * 0.1, 'rgba(255,220,150,0.85)', Math.max(1, r * 0.035));
        seg(ctx, -bw / 2 + r * 0.03, -r * 0.14, bw / 2 - r * 0.03, -r * 0.14, 'rgba(255,220,150,0.7)', Math.max(1, r * 0.03));
        circ(ctx, 0, -bh * 0.52, Math.min(bw * 0.22, r * 0.06), 'rgba(255,231,160,0.9)');
        ctx.restore();
        bx += bw + r * 0.025;
        bi++;
        if (bi > 24) break;
      }
      /* 横積みの本（右端） */
      if (s !== 1) {
        closedBook(ctx, W / 2 - r * 0.52, shelfY - r * 0.2, r * 0.72, r * 0.24, 0.03, bookCols[(s * 3 + 2) % bookCols.length], '#ffd76a');
        closedBook(ctx, W / 2 - r * 0.5, shelfY - r * 0.42, r * 0.62, r * 0.22, -0.05, bookCols[(s * 3 + 5) % bookCols.length], '#ffd76a');
      }
      /* 棚板 */
      rrect(ctx, -W / 2 + r * 0.1, shelfY - r * 0.07, W - r * 0.2, r * 0.13, r * 0.04,
        vGrad(ctx, 0, shelfY - r * 0.07, shelfY + r * 0.06, [[0, '#a06a3c'], [1, '#5f3a1e']]),
        '#33200f', Math.max(1, r * 0.04));
      void rowTop;
    }
    /* 上部の装飾と時計 */
    rrect(ctx, -W / 2 - r * 0.1, top - r * 0.18, W + r * 0.2, r * 0.24, r * 0.08,
      vGrad(ctx, 0, top - r * 0.18, top + r * 0.06, [[0, '#b07a44'], [1, '#6b4426']]),
      '#33200f', Math.max(1.4, r * 0.05));
    circ(ctx, 0, top - r * 0.42, r * 0.3,
      rGrad(ctx, -r * 0.08, top - r * 0.5, r * 0.04, r * 0.34, [[0, '#fffaf0'], [1, '#e2d2ae']]),
      '#8a6a14', Math.max(1.6, r * 0.06));
    seg(ctx, 0, top - r * 0.42, Math.cos(t * 0.9 - Math.PI / 2) * r * 0.17, top - r * 0.42 + Math.sin(t * 0.9 - Math.PI / 2) * r * 0.17, '#3a2c18', Math.max(1.4, r * 0.05));
    seg(ctx, 0, top - r * 0.42, Math.cos(t * 3.2 - Math.PI / 2) * r * 0.23, top - r * 0.42 + Math.sin(t * 3.2 - Math.PI / 2) * r * 0.23, P.accent, Math.max(1.2, r * 0.04));
    circ(ctx, 0, top - r * 0.42, r * 0.045, '#8a6a14');
    /* 脚立 */
    seg(ctx, W / 2 - r * 0.15, top + H - r * 0.05, W / 2 + r * 0.42, top + H + r * 0.12, '#7a4a26', Math.max(2, r * 0.09));
    seg(ctx, W / 2 - r * 0.55, top + H - r * 0.05, W / 2 + r * 0.02, top + H + r * 0.12, '#7a4a26', Math.max(2, r * 0.09));
    var li;
    for (li = 0; li < 4; li++) {
      var ly = top + H - r * 0.28 - li * r * 0.42;
      seg(ctx, W / 2 - r * 0.48 + li * r * 0.045, ly, W / 2 - r * 0.08 + li * r * 0.045, ly, '#a06a3c', Math.max(1.8, r * 0.08));
    }
    if (P.active) motes(ctx, 0, -r * 0.5, r * 1.35, t, P.accent, 8, 67);
    ctx.restore();
  }

  /* --- crystal：水晶 --- */
  function propCrystal(ctx, P) {
    var r = P.r, t = P.t;
    propBase(ctx, P, r * 1.05);
    ctx.save(); ctx.translate(P.x, P.y);
    var pulse = 1 + Math.sin(t * 2.8) * 0.04;
    drawGlow(ctx, 0, -r * 0.55, r * (P.active ? 2.3 : 1.7), P.accent, P.active ? 0.65 : 0.42);
    /* 岩の台座 */
    poly(ctx, [[-r * 1.05, r * 0.92], [-r * 0.8, r * 0.42], [-r * 0.35, r * 0.58], [0, r * 0.4], [r * 0.42, r * 0.6], [r * 0.85, r * 0.45], [r * 1.05, r * 0.92]],
      vGrad(ctx, 0, r * 0.4, r * 0.92, [[0, '#7d84a4'], [1, '#3d4360']]), '#2a2f47', Math.max(1.4, r * 0.05));
    /* 結晶クラスター */
    var shards = [
      { x: 0, h: 2.15, w: 0.52, lean: 0 },
      { x: -0.58, h: 1.35, w: 0.38, lean: -0.32 },
      { x: 0.6, h: 1.5, w: 0.4, lean: 0.3 },
      { x: -0.28, h: 0.85, w: 0.3, lean: -0.14 },
      { x: 0.34, h: 0.95, w: 0.32, lean: 0.16 }
    ];
    var i;
    /* 奥から */
    var order = [1, 2, 3, 4, 0];
    for (i = 0; i < order.length; i++) {
      var sh = shards[order[i]];
      ctx.save();
      ctx.translate(sh.x * r, r * 0.62);
      ctx.rotate(sh.lean);
      ctx.scale(pulse, pulse);
      var h = sh.h * r, w = sh.w * r;
      /* 左面・右面・正面 */
      poly(ctx, [[-w / 2, 0], [-w / 2, -h * 0.72], [0, -h], [0, 0]],
        vGrad(ctx, 0, -h, 0, [[0, shade(P.accent, 0.55)], [0.55, shade(P.accent, 0.12)], [1, shade(P.accent, -0.3)]]),
        shade(P.accent, -0.55), Math.max(1.2, r * 0.04));
      poly(ctx, [[w / 2, 0], [w / 2, -h * 0.72], [0, -h], [0, 0]],
        vGrad(ctx, 0, -h, 0, [[0, shade(P.accent, 0.25)], [0.55, shade(P.accent, -0.22)], [1, shade(P.accent, -0.55)]]),
        shade(P.accent, -0.6), Math.max(1.2, r * 0.04));
      poly(ctx, [[-w * 0.22, 0], [-w * 0.22, -h * 0.8], [0, -h], [w * 0.22, -h * 0.8], [w * 0.22, 0]],
        vGrad(ctx, 0, -h, 0, [[0, 'rgba(255,255,255,0.85)'], [0.4, withAlpha(shade(P.accent, 0.35), 0.75)], [1, withAlpha(P.accent, 0.55)]]));
      seg(ctx, 0, -h * 0.96, 0, -h * 0.1, 'rgba(255,255,255,0.75)', Math.max(1, r * 0.035));
      ctx.restore();
    }
    /* 内部の光の核 */
    drawGlow(ctx, 0, -r * 0.85, r * 0.75, '#ffffff', 0.5 + 0.25 * Math.sin(t * 4.2));
    /* 浮遊する破片 */
    for (i = 0; i < 5; i++) {
      var a = t * (0.8 + i * 0.13) + i * 1.7;
      var fx = Math.cos(a) * r * (1.0 + hash(i) * 0.4);
      var fy = -r * 0.7 + Math.sin(a * 1.3) * r * 0.55;
      ctx.save(); ctx.translate(fx, fy); ctx.rotate(t * 1.8 + i);
      poly(ctx, [[0, -r * 0.14], [r * 0.09, 0], [0, r * 0.14], [-r * 0.09, 0]],
        shade(P.accent, 0.3), shade(P.accent, -0.5), 1);
      ctx.restore();
    }
    sparkle(ctx, -r * 0.12, -r * 1.62, r * 0.26 * (0.7 + 0.3 * Math.sin(t * 5)), '#ffffff', 0.95, t * 1.5);
    sparkle(ctx, r * 0.62, -r * 0.95, r * 0.18, withAlpha(P.accent, 0.95), 0.8, -t);
    if (P.active) runeRing(ctx, 0, r * 0.88, r * 1.15, t, withAlpha(P.accent, 0.85), 0.85, 0.36);
    ctx.restore();
  }

  /* --- statue：像 --- */
  function propStatue(ctx, P) {
    var r = P.r, t = P.t;
    propBase(ctx, P, r * 1.1);
    ctx.save(); ctx.translate(P.x, P.y);
    var stone = function (k) { return shade('#9aa2bc', k); };
    /* 台座 */
    rrect(ctx, -r * 0.95, r * 0.52, r * 1.9, r * 0.44, r * 0.08,
      vGrad(ctx, 0, r * 0.52, r * 0.96, [[0, stone(0.12)], [1, stone(-0.42)]]), '#3d4360', Math.max(1.6, r * 0.055));
    rrect(ctx, -r * 0.72, r * 0.2, r * 1.44, r * 0.36, r * 0.07,
      vGrad(ctx, 0, r * 0.2, r * 0.56, [[0, stone(0.22)], [1, stone(-0.3)]]), '#454b68', Math.max(1.4, r * 0.05));
    /* 銘板 */
    rrect(ctx, -r * 0.42, r * 0.62, r * 0.84, r * 0.26, r * 0.05,
      vGrad(ctx, 0, r * 0.62, r * 0.88, [[0, '#e8c15a'], [1, '#a8761a']]), '#7a5210', 1);
    seg(ctx, -r * 0.3, r * 0.72, r * 0.3, r * 0.72, 'rgba(90,58,10,0.8)', Math.max(1.2, r * 0.04));
    seg(ctx, -r * 0.22, r * 0.81, r * 0.22, r * 0.81, 'rgba(90,58,10,0.65)', Math.max(1, r * 0.035));
    /* 翼 */
    var side;
    for (side = -1; side <= 1; side += 2) {
      ctx.save(); ctx.scale(side, 1);
      var i;
      for (i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(r * 0.35, -r * 0.85);
        ctx.quadraticCurveTo(r * (1.25 + i * 0.16), -r * (1.65 - i * 0.34), r * (1.55 + i * 0.1), -r * (0.95 - i * 0.42));
        ctx.quadraticCurveTo(r * (0.95 + i * 0.1), -r * (0.55 - i * 0.3), r * 0.42, -r * 0.35);
        ctx.closePath();
        ctx.fillStyle = vGrad(ctx, 0, -r * 1.65, -r * 0.3, [[0, stone(0.3 - i * 0.13)], [1, stone(-0.35 - i * 0.1)]]);
        ctx.fill();
        ctx.strokeStyle = '#454b68'; ctx.lineWidth = Math.max(1.2, r * 0.045); ctx.lineJoin = 'round'; ctx.stroke();
      }
      ctx.restore();
    }
    /* ローブの体 */
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, -r * 0.95);
    ctx.quadraticCurveTo(-r * 0.78, -r * 0.1, -r * 0.68, r * 0.22);
    ctx.quadraticCurveTo(0, r * 0.36, r * 0.68, r * 0.22);
    ctx.quadraticCurveTo(r * 0.78, -r * 0.1, r * 0.5, -r * 0.95);
    ctx.quadraticCurveTo(0, -r * 1.18, -r * 0.5, -r * 0.95);
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, -r * 1.15, r * 0.3, [[0, stone(0.34)], [0.55, stone(0.02)], [1, stone(-0.42)]]);
    ctx.fill();
    ctx.strokeStyle = '#3d4360'; ctx.lineWidth = Math.max(1.6, r * 0.055); ctx.lineJoin = 'round'; ctx.stroke();
    /* ドレープの筋 */
    ctx.strokeStyle = 'rgba(61,67,96,0.55)';
    ctx.lineWidth = Math.max(1.2, r * 0.04);
    var fi;
    for (fi = -2; fi <= 2; fi++) {
      ctx.beginPath();
      ctx.moveTo(fi * r * 0.16, -r * 0.55);
      ctx.quadraticCurveTo(fi * r * 0.24, -r * 0.05, fi * r * 0.28, r * 0.24);
      ctx.stroke();
    }
    /* 腕と抱えた本 */
    curve(ctx, -r * 0.52, -r * 0.85, -r * 0.72, -r * 0.3, -r * 0.38, -r * 0.12, stone(-0.12), r * 0.3);
    curve(ctx, r * 0.52, -r * 0.85, r * 0.72, -r * 0.3, r * 0.38, -r * 0.12, stone(-0.12), r * 0.3);
    ctx.save();
    ctx.translate(0, -r * 0.28);
    rrect(ctx, -r * 0.42, -r * 0.34, r * 0.84, r * 0.68, r * 0.08,
      vGrad(ctx, 0, -r * 0.34, r * 0.34, [[0, stone(0.28)], [1, stone(-0.3)]]), '#3d4360', Math.max(1.4, r * 0.05));
    seg(ctx, 0, -r * 0.3, 0, r * 0.3, 'rgba(61,67,96,0.7)', Math.max(1.2, r * 0.045));
    poly(ctx, [[0, -r * 0.16], [r * 0.13, 0], [0, r * 0.16], [-r * 0.13, 0]],
      P.active ? P.accent : stone(-0.2), '#3d4360', 1);
    if (P.active) drawGlow(ctx, 0, 0, r * 0.65, P.accent, 0.75);
    ctx.restore();
    /* 頭 */
    circ(ctx, 0, -r * 1.32, r * 0.44,
      rGrad(ctx, -r * 0.15, -r * 1.5, r * 0.08, r * 0.6, [[0, stone(0.42)], [1, stone(-0.22)]]),
      '#3d4360', Math.max(1.4, r * 0.05));
    /* 髪と冠 */
    ctx.beginPath();
    ctx.ellipse(0, -r * 1.52, r * 0.46, r * 0.34, 0, Math.PI, TAU);
    ctx.quadraticCurveTo(r * 0.3, -r * 1.38, 0, -r * 1.46);
    ctx.quadraticCurveTo(-r * 0.3, -r * 1.38, -r * 0.46, -r * 1.52);
    ctx.closePath();
    ctx.fillStyle = stone(-0.18); ctx.fill();
    var ci;
    for (ci = 0; ci < 5; ci++) {
      var ca = Math.PI + ci * Math.PI / 4;
      circ(ctx, Math.cos(ca) * r * 0.44, -r * 1.52 + Math.sin(ca) * r * 0.3, r * 0.07,
        P.active ? '#ffd76a' : stone(0.18), '#7a5210', 0.8);
    }
    /* 目（active で光る） */
    if (P.active) {
      drawGlow(ctx, -r * 0.16, -r * 1.32, r * 0.24, P.accent, 0.95);
      drawGlow(ctx, r * 0.16, -r * 1.32, r * 0.24, P.accent, 0.95);
      circ(ctx, -r * 0.16, -r * 1.32, r * 0.055, '#fff8dc');
      circ(ctx, r * 0.16, -r * 1.32, r * 0.055, '#fff8dc');
    } else {
      ctx.strokeStyle = 'rgba(61,67,96,0.85)';
      ctx.lineWidth = Math.max(1.4, r * 0.05); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(-r * 0.16, -r * 1.36, r * 0.09, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
      ctx.beginPath(); ctx.arc(r * 0.16, -r * 1.36, r * 0.09, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    }
    seg(ctx, -r * 0.08, -r * 1.08, r * 0.08, -r * 1.08, 'rgba(61,67,96,0.7)', Math.max(1.2, r * 0.04));
    /* ひびと苔 */
    ctx.strokeStyle = 'rgba(40,44,66,0.55)';
    ctx.lineWidth = Math.max(1, r * 0.032);
    ctx.beginPath();
    ctx.moveTo(r * 0.3, -r * 1.62); ctx.lineTo(r * 0.22, -r * 1.4); ctx.lineTo(r * 0.34, -r * 1.22);
    ctx.stroke();
    ell(ctx, -r * 0.58, r * 0.08, r * 0.16, r * 0.09, 'rgba(110,190,110,0.5)');
    ell(ctx, r * 0.62, -r * 0.72, r * 0.13, r * 0.08, 'rgba(110,190,110,0.45)');
    ctx.restore();
  }

  /* --- fountain：泉 --- */
  function propFountain(ctx, P) {
    var r = P.r, t = P.t;
    propBase(ctx, P, r * 1.4);
    ctx.save(); ctx.translate(P.x, P.y);
    /* 水盤 */
    ell(ctx, 0, r * 0.62, r * 1.42, r * 0.52,
      vGrad(ctx, 0, r * 0.1, r * 1.14, [[0, '#a7adc4'], [1, '#565c78']]), '#343a52', Math.max(1.6, r * 0.055));
    ell(ctx, 0, r * 0.5, r * 1.28, r * 0.44,
      rGrad(ctx, 0, r * 0.42, r * 0.1, r * 1.3, [[0, '#bdf0ff'], [0.55, '#4fb8e8'], [1, '#1f6a9f']]),
      '#2a5a80', Math.max(1.2, r * 0.045));
    /* 水面の波紋 */
    var i;
    for (i = 0; i < 4; i++) {
      var ph = fract(t * 0.5 + i * 0.27);
      ctx.save();
      ctx.globalAlpha = (1 - ph) * 0.65;
      ctx.strokeStyle = '#e8fbff';
      ctx.lineWidth = Math.max(1.2, r * 0.04);
      ctx.beginPath();
      ctx.ellipse(0, r * 0.5, r * (0.25 + ph * 1.0), r * (0.09 + ph * 0.34), 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
    /* 中央の柱と上段の鉢 */
    rrect(ctx, -r * 0.2, -r * 0.55, r * 0.4, r * 1.05, r * 0.09,
      vGrad(ctx, 0, -r * 0.55, r * 0.5, [[0, '#c2c8dc'], [1, '#6a7092']]), '#3d4360', Math.max(1.4, r * 0.05));
    ell(ctx, 0, -r * 0.55, r * 0.78, r * 0.3,
      vGrad(ctx, 0, -r * 0.85, -r * 0.25, [[0, '#a7adc4'], [1, '#626a88']]), '#343a52', Math.max(1.4, r * 0.05));
    ell(ctx, 0, -r * 0.64, r * 0.66, r * 0.22,
      rGrad(ctx, 0, -r * 0.7, r * 0.05, r * 0.68, [[0, '#d8f6ff'], [1, '#3fa8dc']]));
    /* 頂上の本と水柱 */
    seg(ctx, 0, -r * 0.64, 0, -r * 1.05, '#8a93ad', Math.max(2, r * 0.1));
    drawGlow(ctx, 0, -r * 1.32, r * 0.85, P.active ? P.accent : '#9fdcff', P.active ? 0.8 : 0.45);
    openBook(ctx, 0, -r * 1.3 + Math.sin(t * 2.4) * r * 0.05, r * 0.95, Math.sin(t * 1.9) * 0.07, '#2e6a8f', P.accent, t);
    /* 噴き上がる水 */
    for (i = -2; i <= 2; i++) {
      var spread = i * 0.42;
      var wob = Math.sin(t * 7 + i * 1.8) * r * 0.05;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.02);
      ctx.quadraticCurveTo(spread * r * 0.7 + wob, -r * 1.55, spread * r * 1.55, -r * 0.62);
      ctx.strokeStyle = 'rgba(190,240,255,0.75)';
      ctx.lineWidth = Math.max(1.6, r * (i === 0 ? 0.09 : 0.06));
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.02);
      ctx.quadraticCurveTo(spread * r * 0.7 + wob, -r * 1.55, spread * r * 1.55, -r * 0.62);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = Math.max(1, r * 0.03);
      ctx.stroke();
    }
    /* 上段から落ちる水 */
    var side;
    for (side = -1; side <= 1; side += 2) {
      for (i = 0; i < 3; i++) {
        var dx = side * r * (0.5 + i * 0.16);
        var fall = fract(t * 1.15 + i * 0.33 + (side > 0 ? 0.5 : 0));
        var dy = -r * 0.5 + fall * r * 0.95;
        ell(ctx, dx, dy, r * 0.045, r * 0.1, 'rgba(200,245,255,' + (0.9 - fall * 0.45) + ')');
      }
      ctx.beginPath();
      ctx.moveTo(side * r * 0.68, -r * 0.55);
      ctx.quadraticCurveTo(side * r * 0.92, r * 0.05, side * r * 0.85, r * 0.45);
      ctx.strokeStyle = 'rgba(170,230,255,0.55)';
      ctx.lineWidth = Math.max(1.6, r * 0.07); ctx.lineCap = 'round';
      ctx.stroke();
    }
    /* 水しぶきと泡 */
    for (i = 0; i < 10; i++) {
      var a = hash(i * 6.7) * TAU;
      var d = r * (0.3 + hash(i * 3.1) * 0.95);
      var rise = Math.sin(t * 5 + i * 2.2) * r * 0.05;
      circ(ctx, Math.cos(a) * d, r * 0.5 + Math.sin(a) * d * 0.32 + rise, r * (0.035 + hash(i) * 0.035),
        'rgba(255,255,255,0.8)');
    }
    sparkle(ctx, -r * 0.75, r * 0.32, r * 0.16, '#e8fbff', 0.7 + 0.3 * Math.sin(t * 6), t);
    sparkle(ctx, r * 0.85, r * 0.55, r * 0.13, '#e8fbff', 0.7 + 0.3 * Math.cos(t * 5.2), -t);
    ctx.restore();
  }

  /* --- portal：門 --- */
  function propPortal(ctx, P) {
    var r = P.r, t = P.t;
    propBase(ctx, P, r * 1.2);
    ctx.save(); ctx.translate(P.x, P.y);
    /* 石の門枠 */
    ctx.beginPath();
    ctx.moveTo(-r * 1.15, r * 0.98);
    ctx.lineTo(-r * 1.15, -r * 0.75);
    ctx.quadraticCurveTo(-r * 1.15, -r * 1.85, 0, -r * 1.9);
    ctx.quadraticCurveTo(r * 1.15, -r * 1.85, r * 1.15, -r * 0.75);
    ctx.lineTo(r * 1.15, r * 0.98);
    ctx.lineTo(r * 0.82, r * 0.98);
    ctx.lineTo(r * 0.82, -r * 0.7);
    ctx.quadraticCurveTo(r * 0.82, -r * 1.52, 0, -r * 1.56);
    ctx.quadraticCurveTo(-r * 0.82, -r * 1.52, -r * 0.82, -r * 0.7);
    ctx.lineTo(-r * 0.82, r * 0.98);
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, -r * 1.9, r * 0.98, [[0, '#b4bad0'], [0.5, '#7d84a4'], [1, '#454b68']]);
    ctx.fill();
    ctx.strokeStyle = '#2e3350'; ctx.lineWidth = Math.max(1.8, r * 0.06); ctx.lineJoin = 'round'; ctx.stroke();
    /* 門の内側：星空の渦 */
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-r * 0.82, r * 0.98);
    ctx.lineTo(-r * 0.82, -r * 0.7);
    ctx.quadraticCurveTo(-r * 0.82, -r * 1.52, 0, -r * 1.56);
    ctx.quadraticCurveTo(r * 0.82, -r * 1.52, r * 0.82, -r * 0.7);
    ctx.lineTo(r * 0.82, r * 0.98);
    ctx.closePath(); ctx.clip();
    ctx.fillStyle = rGrad(ctx, 0, -r * 0.35, r * 0.08, r * 1.7, [
      [0, shade(P.accent, 0.35)], [0.4, P.accent], [0.75, shade(P.accent, -0.55)], [1, '#120826']
    ]);
    ctx.fillRect(-r * 0.85, -r * 1.6, r * 1.7, r * 2.65);
    /* 渦の腕 */
    var i;
    ctx.save();
    ctx.translate(0, -r * 0.35); ctx.scale(1, 1.35);
    for (i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.55 - i * 0.1) + ')';
      ctx.lineWidth = Math.max(1.6, r * (0.1 - i * 0.018));
      ctx.lineCap = 'round';
      var start = t * (P.active ? 2.6 : 1.5) + i * Math.PI / 2;
      ctx.arc(0, 0, r * (0.62 - i * 0.11), start, start + Math.PI * 1.15);
      ctx.stroke();
    }
    circ(ctx, 0, 0, r * 0.14, '#ffffff');
    ctx.restore();
    /* 星々 */
    for (i = 0; i < 22; i++) {
      var sx = (hash(i * 7.9) - 0.5) * r * 1.55;
      var sy = -r * 1.45 + hash(i * 4.1) * r * 2.3;
      var tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 2.6 + i * 1.9));
      circ(ctx, sx, sy, r * 0.032 * tw + 0.5, 'rgba(255,255,255,' + (0.85 * tw) + ')');
      if (i % 6 === 0) sparkle(ctx, sx, sy, r * 0.11 * tw, '#fff6d8', 0.85 * tw, t + i);
    }
    /* 吸い込まれるページ */
    for (i = 0; i < 4; i++) {
      var ph = fract(t * 0.42 + i * 0.27);
      var ang = i * 1.9 + ph * 6.2;
      var dist = r * (0.95 - ph * 0.8);
      ctx.save();
      ctx.translate(Math.cos(ang) * dist, -r * 0.35 + Math.sin(ang) * dist * 1.25);
      ctx.rotate(ang + t * 3);
      ctx.globalAlpha = Math.sin(ph * Math.PI);
      rrect(ctx, -r * 0.11, -r * 0.15, r * 0.22, r * 0.3, r * 0.03, '#fff6e0', 'rgba(160,130,90,0.8)', 0.8);
      seg(ctx, -r * 0.07, -r * 0.06, r * 0.07, -r * 0.06, 'rgba(90,70,110,0.7)', 1);
      seg(ctx, -r * 0.07, r * 0.03, r * 0.07, r * 0.03, 'rgba(90,70,110,0.7)', 1);
      ctx.restore();
    }
    ctx.restore();
    /* 門枠のルーンと宝石 */
    for (i = 0; i < 7; i++) {
      var a2 = Math.PI + i * Math.PI / 6;
      var rx = Math.cos(a2) * r * 0.99, ry = -r * 0.72 + Math.sin(a2) * r * 1.0;
      var glowA = P.active ? 0.7 + 0.3 * Math.sin(t * 6 + i * 1.4) : 0.45;
      circ(ctx, rx, ry, r * 0.075, withAlpha(P.accent, glowA), shade(P.accent, -0.55), 1);
    }
    poly(ctx, [[0, -r * 2.18], [r * 0.2, -r * 1.9], [0, -r * 1.62], [-r * 0.2, -r * 1.9]],
      vGrad(ctx, 0, -r * 2.18, -r * 1.62, [[0, shade(P.accent, 0.5)], [1, shade(P.accent, -0.3)]]),
      shade(P.accent, -0.6), Math.max(1.2, r * 0.045));
    drawGlow(ctx, 0, -r * 1.9, r * 0.7, P.accent, P.active ? 0.85 : 0.5);
    /* 柱の土台 */
    rrect(ctx, -r * 1.28, r * 0.82, r * 0.55, r * 0.22, r * 0.06,
      vGrad(ctx, 0, r * 0.82, r * 1.04, [[0, '#9aa2bc'], [1, '#565c78']]), '#343a52', Math.max(1.2, r * 0.045));
    rrect(ctx, r * 0.73, r * 0.82, r * 0.55, r * 0.22, r * 0.06,
      vGrad(ctx, 0, r * 0.82, r * 1.04, [[0, '#9aa2bc'], [1, '#565c78']]), '#343a52', Math.max(1.2, r * 0.045));
    ctx.restore();
  }

  /* --- candle：燭台 --- */
  function propCandle(ctx, P) {
    var r = P.r, t = P.t;
    propBase(ctx, P, r * 0.95);
    ctx.save(); ctx.translate(P.x, P.y);
    drawGlow(ctx, 0, -r * 0.95, r * (P.active ? 2.3 : 1.8), '#ffb347', P.active ? 0.55 : 0.4);
    /* 支柱と枝 */
    seg(ctx, 0, r * 0.82, 0, -r * 0.55, '#8a6a2e', Math.max(2.4, r * 0.12));
    seg(ctx, -r * 0.04, r * 0.82, -r * 0.04, -r * 0.55, '#e8c15a', Math.max(1.2, r * 0.05));
    curve(ctx, 0, -r * 0.05, -r * 0.75, -r * 0.1, -r * 0.82, -r * 0.62, '#8a6a2e', Math.max(2, r * 0.1));
    curve(ctx, 0, -r * 0.05, r * 0.75, -r * 0.1, r * 0.82, -r * 0.62, '#8a6a2e', Math.max(2, r * 0.1));
    curve(ctx, 0, r * 0.3, -r * 0.5, r * 0.42, -r * 0.62, r * 0.12, '#a87f34', Math.max(1.6, r * 0.07));
    curve(ctx, 0, r * 0.3, r * 0.5, r * 0.42, r * 0.62, r * 0.12, '#a87f34', Math.max(1.6, r * 0.07));
    /* 土台 */
    ell(ctx, 0, r * 0.88, r * 0.62, r * 0.2,
      vGrad(ctx, 0, r * 0.68, r * 1.08, [[0, '#e8c15a'], [1, '#8a6214']]), '#6e5210', Math.max(1.4, r * 0.05));
    ell(ctx, 0, r * 0.78, r * 0.4, r * 0.14, '#c99a2e', '#7a5210', 1);
    circ(ctx, 0, r * 0.32, r * 0.16, vGrad(ctx, 0, r * 0.16, r * 0.48, [[0, '#ffeeb0'], [1, '#a8761a']]), '#7a5210', 1);
    /* ろうそく3本 */
    var candles = [
      { x: -0.82, top: -0.62, h: 0.52, phase: 0.7 },
      { x: 0, top: -0.55, h: 0.78, phase: 2.1 },
      { x: 0.82, top: -0.62, h: 0.6, phase: 4.0 }
    ];
    var i;
    for (i = 0; i < candles.length; i++) {
      var cd = candles[i];
      var cx = cd.x * r, baseY = cd.top * r, hgt = cd.h * r;
      /* 受け皿 */
      ell(ctx, cx, baseY + r * 0.04, r * 0.24, r * 0.09, '#e8c15a', '#7a5210', 1);
      /* ろう */
      rrect(ctx, cx - r * 0.14, baseY - hgt, r * 0.28, hgt, r * 0.06,
        vGrad(ctx, 0, baseY - hgt, baseY, [[0, '#fffaf0'], [0.6, '#f2e2c0'], [1, '#d8c096']]),
        '#b8a276', Math.max(1, r * 0.04));
      /* 垂れた蝋 */
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.14, baseY - hgt + r * 0.04);
      ctx.quadraticCurveTo(cx - r * 0.05, baseY - hgt + r * 0.3, cx + r * 0.02, baseY - hgt + r * 0.12);
      ctx.quadraticCurveTo(cx + r * 0.09, baseY - hgt + r * 0.36, cx + r * 0.14, baseY - hgt + r * 0.05);
      ctx.lineTo(cx + r * 0.14, baseY - hgt);
      ctx.lineTo(cx - r * 0.14, baseY - hgt);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,250,238,0.95)'; ctx.fill();
      ell(ctx, cx, baseY - hgt, r * 0.14, r * 0.055, '#fff3d8');
      seg(ctx, cx, baseY - hgt, cx, baseY - hgt - r * 0.09, '#3a2c18', Math.max(1.4, r * 0.045));
      flame(ctx, cx, baseY - hgt - r * 0.1, r * (P.active ? 0.42 : 0.34), t, cd.phase);
    }
    /* 吊り下がる宝石 */
    var sway = Math.sin(t * 2.6) * r * 0.06;
    seg(ctx, -r * 0.82, -r * 0.5, -r * 0.82 + sway, -r * 0.08, 'rgba(232,193,90,0.8)', Math.max(1, r * 0.035));
    poly(ctx, [[-r * 0.82 + sway, -r * 0.16], [-r * 0.73 + sway, -r * 0.02], [-r * 0.82 + sway, r * 0.12], [-r * 0.91 + sway, -r * 0.02]],
      P.accent, shade(P.accent, -0.5), 1);
    seg(ctx, r * 0.82, -r * 0.5, r * 0.82 - sway, -r * 0.08, 'rgba(232,193,90,0.8)', Math.max(1, r * 0.035));
    poly(ctx, [[r * 0.82 - sway, -r * 0.16], [r * 0.91 - sway, -r * 0.02], [r * 0.82 - sway, r * 0.12], [r * 0.73 - sway, -r * 0.02]],
      P.accent, shade(P.accent, -0.5), 1);
    ctx.restore();
  }

  /* --- table：机 --- */
  function propTable(ctx, P) {
    var r = P.r, t = P.t;
    propBase(ctx, P, r * 1.4);
    ctx.save(); ctx.translate(P.x, P.y);
    /* 脚 */
    var legX = [-1.15, -0.95, 0.95, 1.15], i;
    for (i = 0; i < legX.length; i++) {
      rrect(ctx, legX[i] * r - r * 0.09, r * 0.28, r * 0.18, r * 0.68, r * 0.05,
        vGrad(ctx, 0, r * 0.28, r * 0.96, [[0, '#7a4a26'], [1, '#422712']]), '#2c180c', Math.max(1, r * 0.04));
    }
    seg(ctx, -r * 1.05, r * 0.72, r * 1.05, r * 0.72, '#5f3a1e', Math.max(2, r * 0.09));
    /* 天板 */
    rrect(ctx, -r * 1.45, -r * 0.05, r * 2.9, r * 0.42, r * 0.09,
      vGrad(ctx, 0, -r * 0.05, r * 0.37, [[0, '#b07a44'], [0.4, '#8a5830'], [1, '#5f3a1e']]),
      '#33200f', Math.max(1.6, r * 0.055));
    /* 木目 */
    ctx.strokeStyle = 'rgba(60,36,16,0.5)';
    ctx.lineWidth = Math.max(1, r * 0.032);
    for (i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-r * 1.38, r * (0.06 + i * 0.11));
      ctx.quadraticCurveTo(0, r * (0.1 + i * 0.11), r * 1.38, r * (0.06 + i * 0.11));
      ctx.stroke();
    }
    /* 引き出し */
    rrect(ctx, -r * 0.55, r * 0.4, r * 1.1, r * 0.3, r * 0.05,
      vGrad(ctx, 0, r * 0.4, r * 0.7, [[0, '#8a5830'], [1, '#5f3a1e']]), '#33200f', Math.max(1.2, r * 0.045));
    circ(ctx, 0, r * 0.55, r * 0.07, '#e8c15a', '#7a5210', 1);
    /* 散らばる羊皮紙 */
    ctx.save(); ctx.translate(-r * 0.95, -r * 0.22); ctx.rotate(-0.18);
    rrect(ctx, -r * 0.42, -r * 0.3, r * 0.84, r * 0.6, r * 0.06,
      vGrad(ctx, 0, -r * 0.3, r * 0.3, [[0, '#fff6e0'], [1, '#e8d2a4']]), '#b89a68', Math.max(1, r * 0.04));
    for (i = 0; i < 3; i++) {
      seg(ctx, -r * 0.32, -r * 0.16 + i * r * 0.16, r * (0.32 - i * 0.08), -r * 0.16 + i * r * 0.16,
        'rgba(90,70,110,0.65)', Math.max(1, r * 0.035));
    }
    circ(ctx, r * 0.26, r * 0.16, r * 0.1, 'rgba(200,60,70,0.85)');
    ctx.restore();
    ctx.save(); ctx.translate(r * 1.02, -r * 0.18); ctx.rotate(0.22);
    rrect(ctx, -r * 0.36, -r * 0.26, r * 0.72, r * 0.52, r * 0.06,
      vGrad(ctx, 0, -r * 0.26, r * 0.26, [[0, '#fffaf0'], [1, '#ecd9ae']]), '#b89a68', Math.max(1, r * 0.04));
    /* 地図のような線 */
    ctx.strokeStyle = 'rgba(120,90,50,0.7)';
    ctx.lineWidth = Math.max(1, r * 0.035);
    ctx.beginPath();
    ctx.moveTo(-r * 0.28, r * 0.16);
    ctx.quadraticCurveTo(-r * 0.05, -r * 0.18, r * 0.14, r * 0.02);
    ctx.quadraticCurveTo(r * 0.24, r * 0.14, r * 0.28, -r * 0.14);
    ctx.stroke();
    seg(ctx, r * 0.2, -r * 0.2, r * 0.3, -r * 0.1, '#c42e3a', Math.max(1.4, r * 0.05));
    seg(ctx, r * 0.3, -r * 0.2, r * 0.2, -r * 0.1, '#c42e3a', Math.max(1.4, r * 0.05));
    ctx.restore();
    /* 開いた本（中央） */
    if (P.active) drawGlow(ctx, 0, -r * 0.42, r * 1.15, P.accent, 0.7);
    openBook(ctx, 0, -r * 0.38, r * 1.35, Math.sin(t * 1.6) * 0.04, '#5b4bc4', P.accent, t);
    /* インク壺と羽根ペン */
    ctx.save(); ctx.translate(r * 0.72, -r * 0.32);
    rrect(ctx, -r * 0.17, -r * 0.14, r * 0.34, r * 0.3, r * 0.06,
      vGrad(ctx, 0, -r * 0.14, r * 0.16, [[0, '#4a5aa8'], [1, '#232c58']]), '#141a38', Math.max(1, r * 0.04));
    ell(ctx, 0, -r * 0.14, r * 0.15, r * 0.06, '#10142c');
    ell(ctx, 0, -r * 0.14, r * 0.09, r * 0.035, P.accent);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.14);
    ctx.quadraticCurveTo(r * 0.42, -r * 0.72, r * 0.72, -r * 0.95 + Math.sin(t * 3) * r * 0.04);
    ctx.quadraticCurveTo(r * 0.3, -r * 0.42, r * 0.12, -r * 0.1);
    ctx.closePath();
    ctx.fillStyle = '#f6eedd'; ctx.fill();
    ctx.strokeStyle = 'rgba(150,130,100,0.7)'; ctx.lineWidth = 1; ctx.stroke();
    curve(ctx, 0, -r * 0.14, r * 0.36, -r * 0.6, r * 0.68, -r * 0.9, P.accent, Math.max(1.2, r * 0.045));
    ctx.restore();
    /* ランプ */
    ctx.save(); ctx.translate(-r * 1.28, -r * 0.12);
    seg(ctx, 0, 0, r * 0.12, -r * 0.62, '#8a6a2e', Math.max(2, r * 0.09));
    ell(ctx, 0, r * 0.04, r * 0.26, r * 0.1, '#c99a2e', '#7a5210', 1);
    drawGlow(ctx, r * 0.16, -r * 0.78, r * 1.05, '#ffcf7a', P.active ? 0.75 : 0.55);
    poly(ctx, [[r * 0.16 - r * 0.34, -r * 0.62], [r * 0.16 + r * 0.34, -r * 0.62], [r * 0.16 + r * 0.18, -r * 1.02], [r * 0.16 - r * 0.18, -r * 1.02]],
      vGrad(ctx, 0, -r * 1.02, -r * 0.62, [[0, shade(P.accent, 0.3)], [1, shade(P.accent, -0.35)]]),
      shade(P.accent, -0.6), Math.max(1.2, r * 0.045));
    ell(ctx, r * 0.16, -r * 0.62, r * 0.3, r * 0.09, '#ffe9b8');
    circ(ctx, r * 0.16, -r * 1.06, r * 0.06, '#e8c15a', '#7a5210', 1);
    ctx.restore();
    /* 積まれた本 */
    closedBook(ctx, r * 1.28, -r * 0.28, r * 0.62, r * 0.26, 0.05, '#a83a4e', '#ffd76a');
    closedBook(ctx, r * 1.26, -r * 0.52, r * 0.54, r * 0.24, -0.08, '#2e6a8f', '#ffd76a');
    ctx.restore();
  }

  var PROP_DRAW = {
    chest: propChest,
    altar: propAltar,
    shop: propShop,
    stairs: propStairs,
    trap: propTrap,
    bookshelf: propBookshelf,
    crystal: propCrystal,
    statue: propStatue,
    fountain: propFountain,
    portal: propPortal,
    candle: propCandle,
    table: propTable
  };

  /* ============================================================
   * 拾い物（pickup）
   * ============================================================ */
  function drawPickup(ctx, o) {
    if (!ctx || !o) return;
    var kind = String(o.kind || 'gem').toLowerCase();
    var x = o.x || 0, y = o.y || 0, r = Math.max(5, o.r || 12), t = o.t || 0;
    var bob = Math.sin(t * 3.6 + strHash(kind) * 0.4) * r * 0.22;
    ctx.save();
    groundShadow(ctx, x, y + r * 1.05, r * 0.85, 0.34);
    ctx.translate(x, y + bob);
    if (kind === 'ink') pickupInk(ctx, r, t);
    else if (kind === 'page') pickupPage(ctx, r, t);
    else if (kind === 'heart') pickupHeart(ctx, r, t);
    else if (kind === 'key') pickupKey(ctx, r, t);
    else pickupGem(ctx, r, t);
    ctx.restore();
  }

  function pickupInk(ctx, r, t) {
    drawGlow(ctx, 0, 0, r * 1.9, '#7a5ae0', 0.5);
    /* 瓶 */
    ctx.beginPath();
    ctx.moveTo(-r * 0.34, -r * 0.72);
    ctx.quadraticCurveTo(-r * 0.92, -r * 0.3, -r * 0.84, r * 0.42);
    ctx.quadraticCurveTo(-r * 0.78, r * 0.92, 0, r * 0.94);
    ctx.quadraticCurveTo(r * 0.78, r * 0.92, r * 0.84, r * 0.42);
    ctx.quadraticCurveTo(r * 0.92, -r * 0.3, r * 0.34, -r * 0.72);
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, -r * 0.72, r * 0.94, [[0, '#9a7af0'], [0.5, '#5b3ab8'], [1, '#2e1a66']]);
    ctx.fill();
    ctx.strokeStyle = '#1c0f42'; ctx.lineWidth = Math.max(1.2, r * 0.07); ctx.lineJoin = 'round'; ctx.stroke();
    /* 中のインクと泡 */
    ctx.save(); ctx.clip();
    ell(ctx, 0, r * 0.5 + Math.sin(t * 5) * r * 0.05, r * 0.82, r * 0.52, '#1c0f42');
    var i;
    for (i = 0; i < 4; i++) {
      var bx = (hash(i * 5.1) - 0.5) * r * 1.1;
      var by = r * 0.8 - fract(t * 0.6 + hash(i * 2.7)) * r * 0.75;
      circ(ctx, bx, by, r * (0.06 + hash(i) * 0.05), 'rgba(200,180,255,0.75)');
    }
    ell(ctx, -r * 0.44, -r * 0.12, r * 0.15, r * 0.4, 'rgba(255,255,255,0.42)');
    ctx.restore();
    /* コルクと羽根 */
    rrect(ctx, -r * 0.3, -r * 1.0, r * 0.6, r * 0.34, r * 0.09,
      vGrad(ctx, 0, -r, -r * 0.66, [[0, '#e0b878'], [1, '#a8763e']]), '#6e4a20', Math.max(1, r * 0.055));
    ctx.beginPath();
    ctx.moveTo(r * 0.12, -r * 0.95);
    ctx.quadraticCurveTo(r * 0.72, -r * 1.5, r * 1.05, -r * 1.62 + Math.sin(t * 4) * r * 0.07);
    ctx.quadraticCurveTo(r * 0.55, -r * 1.05, r * 0.3, -r * 0.82);
    ctx.closePath();
    ctx.fillStyle = '#f6eedd'; ctx.fill();
    ctx.strokeStyle = 'rgba(150,130,100,0.7)'; ctx.lineWidth = 1; ctx.stroke();
    curve(ctx, r * 0.16, -r * 0.92, r * 0.6, -r * 1.3, r * 0.98, -r * 1.56, '#8a6adf', Math.max(1.2, r * 0.06));
    /* ラベル */
    rrect(ctx, -r * 0.42, r * 0.08, r * 0.84, r * 0.5, r * 0.09, '#fff3d8', '#c9a86a', Math.max(1, r * 0.05));
    ctx.fillStyle = '#4a2c8f';
    ctx.font = 'bold ' + Math.round(r * 0.5) + 'px serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('墨', 0, r * 0.34);
    sparkle(ctx, -r * 0.72, -r * 0.72, r * 0.2, '#d8c8ff', 0.8, t * 2);
  }

  function pickupPage(ctx, r, t) {
    drawGlow(ctx, 0, 0, r * 1.8, '#ffe9a8', 0.5);
    ctx.save();
    ctx.rotate(Math.sin(t * 2.8) * 0.16);
    /* 羊皮紙（端が巻く） */
    ctx.beginPath();
    ctx.moveTo(-r * 0.78, -r * 0.95);
    ctx.quadraticCurveTo(0, -r * 1.12, r * 0.78, -r * 0.95);
    ctx.quadraticCurveTo(r * 0.92, 0, r * 0.78, r * 0.95);
    ctx.quadraticCurveTo(0, r * 0.78, -r * 0.78, r * 0.95);
    ctx.quadraticCurveTo(-r * 0.92, 0, -r * 0.78, -r * 0.95);
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, -r * 1.05, r * 0.95, [[0, '#fffaf0'], [0.55, '#f6e8c4'], [1, '#e2c896']]);
    ctx.fill();
    ctx.strokeStyle = '#b89a68'; ctx.lineWidth = Math.max(1.2, r * 0.06); ctx.lineJoin = 'round'; ctx.stroke();
    /* 巻いた端 */
    ell(ctx, 0, -r * 1.0, r * 0.78, r * 0.16, '#e8d2a4', '#b89a68', Math.max(1, r * 0.045));
    ell(ctx, 0, r * 0.9, r * 0.78, r * 0.15, '#dcc08c', '#a8885a', Math.max(1, r * 0.045));
    /* 文字と魔法陣の図 */
    var i;
    ctx.strokeStyle = 'rgba(90,70,110,0.75)';
    ctx.lineWidth = Math.max(1, r * 0.055); ctx.lineCap = 'round';
    for (i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.62 + i * r * 0.3);
      ctx.quadraticCurveTo(0, -r * 0.7 + i * r * 0.3, r * (0.55 - (i % 2) * 0.18), -r * 0.62 + i * r * 0.3);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(0, r * 0.42);
    ctx.strokeStyle = 'rgba(150,90,220,0.85)';
    ctx.lineWidth = Math.max(1.2, r * 0.05);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.34, 0, TAU); ctx.stroke();
    star5(ctx, 0, 0, r * 0.3, t * 1.2, null, 'rgba(150,90,220,0.85)', Math.max(1.2, r * 0.05));
    ctx.restore();
    /* 封蝋 */
    circ(ctx, r * 0.52, r * 0.68, r * 0.17, '#c42e3a', '#7a1620', 1);
    star5(ctx, r * 0.52, r * 0.68, r * 0.1, 0, '#ffd76a');
    ctx.restore();
    motes(ctx, 0, 0, r * 1.25, t, '#ffe9a8', 4, 71);
  }

  function pickupHeart(ctx, r, t) {
    var beat = 1 + Math.pow(Math.max(0, Math.sin(t * 5.2)), 3) * 0.14;
    drawGlow(ctx, 0, 0, r * 2.0, '#ff7a9a', 0.55);
    ctx.save(); ctx.scale(beat, beat);
    /* 羽根 */
    var side;
    for (side = -1; side <= 1; side += 2) {
      ctx.save(); ctx.scale(side, 1); ctx.rotate(Math.sin(t * 7) * 0.14);
      ctx.beginPath();
      ctx.moveTo(r * 0.45, -r * 0.35);
      ctx.quadraticCurveTo(r * 1.3, -r * 0.95, r * 1.5, -r * 0.3);
      ctx.quadraticCurveTo(r * 1.05, r * 0.05, r * 0.5, -r * 0.02);
      ctx.closePath();
      ctx.fillStyle = vGrad(ctx, 0, -r * 0.95, r * 0.05, [[0, 'rgba(255,255,255,0.95)'], [1, 'rgba(255,205,225,0.85)']]);
      ctx.fill();
      ctx.strokeStyle = 'rgba(220,140,175,0.8)'; ctx.lineWidth = Math.max(1, r * 0.045); ctx.stroke();
      ctx.restore();
    }
    /* ハート本体 */
    ctx.beginPath();
    ctx.moveTo(0, r * 0.95);
    ctx.bezierCurveTo(-r * 1.35, r * 0.15, -r * 0.95, -r * 0.95, -r * 0.42, -r * 0.95);
    ctx.bezierCurveTo(-r * 0.14, -r * 0.95, 0, -r * 0.68, 0, -r * 0.5);
    ctx.bezierCurveTo(0, -r * 0.68, r * 0.14, -r * 0.95, r * 0.42, -r * 0.95);
    ctx.bezierCurveTo(r * 0.95, -r * 0.95, r * 1.35, r * 0.15, 0, r * 0.95);
    ctx.closePath();
    ctx.fillStyle = rGrad(ctx, -r * 0.35, -r * 0.5, r * 0.12, r * 1.45, [
      [0, '#ffb8cc'], [0.4, '#ff5a7e'], [1, '#c41f45']
    ]);
    ctx.fill();
    ctx.strokeStyle = '#7a1228'; ctx.lineWidth = Math.max(1.4, r * 0.07); ctx.lineJoin = 'round'; ctx.stroke();
    /* 光沢と十字のきらめき */
    ell(ctx, -r * 0.42, -r * 0.52, r * 0.24, r * 0.15, 'rgba(255,255,255,0.85)');
    circ(ctx, -r * 0.58, -r * 0.3, r * 0.07, 'rgba(255,255,255,0.9)');
    sparkle(ctx, r * 0.38, -r * 0.18, r * 0.26, '#fff0f4', 0.9, t * 2.4);
    ctx.restore();
    /* 上昇する小さなハート */
    var i;
    for (i = 0; i < 3; i++) {
      var rise = fract(t * 0.65 + i * 0.36);
      var hx = (hash(i * 8.9) - 0.5) * r * 1.9;
      var hy = r * 0.7 - rise * r * 2.0;
      ctx.save();
      ctx.translate(hx, hy); ctx.scale(0.32, 0.32);
      ctx.globalAlpha = Math.sin(rise * Math.PI) * 0.85;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.95);
      ctx.bezierCurveTo(-r * 1.35, r * 0.15, -r * 0.95, -r * 0.95, -r * 0.42, -r * 0.95);
      ctx.bezierCurveTo(-r * 0.14, -r * 0.95, 0, -r * 0.68, 0, -r * 0.5);
      ctx.bezierCurveTo(0, -r * 0.68, r * 0.14, -r * 0.95, r * 0.42, -r * 0.95);
      ctx.bezierCurveTo(r * 0.95, -r * 0.95, r * 1.35, r * 0.15, 0, r * 0.95);
      ctx.closePath();
      ctx.fillStyle = '#ff8fab'; ctx.fill();
      ctx.restore();
    }
  }

  function pickupGem(ctx, r, t) {
    var spin = Math.sin(t * 3.4);
    drawGlow(ctx, 0, 0, r * 1.95, '#4fe8d8', 0.55);
    ctx.save();
    ctx.scale(0.55 + Math.abs(spin) * 0.45, 1);
    /* 結晶（八面体） */
    poly(ctx, [[0, -r * 1.25], [r * 0.72, -r * 0.18], [0, r * 0.28], [-r * 0.72, -r * 0.18]],
      vGrad(ctx, 0, -r * 1.25, r * 0.28, [[0, '#d8fff8'], [0.5, '#4fe8d8'], [1, '#159a8c']]),
      '#0c6a60', Math.max(1.2, r * 0.06));
    poly(ctx, [[-r * 0.72, -r * 0.18], [0, r * 0.28], [0, r * 1.25]],
      vGrad(ctx, 0, -r * 0.18, r * 1.25, [[0, '#2ec4b4'], [1, '#0c7a6e']]),
      '#0c6a60', Math.max(1.2, r * 0.06));
    poly(ctx, [[r * 0.72, -r * 0.18], [0, r * 0.28], [0, r * 1.25]],
      vGrad(ctx, 0, -r * 0.18, r * 1.25, [[0, '#7ef0e0'], [1, '#159a8c']]),
      '#0c6a60', Math.max(1.2, r * 0.06));
    /* ファセットの線と核 */
    seg(ctx, 0, -r * 1.25, 0, r * 1.25, 'rgba(255,255,255,0.75)', Math.max(1, r * 0.05));
    seg(ctx, -r * 0.72, -r * 0.18, r * 0.72, -r * 0.18, 'rgba(255,255,255,0.6)', Math.max(1, r * 0.045));
    circ(ctx, 0, -r * 0.05, r * 0.17, 'rgba(255,255,255,0.9)');
    drawGlow(ctx, 0, -r * 0.05, r * 0.55, '#ffffff', 0.65);
    ctx.restore();
    sparkle(ctx, -r * 0.55, -r * 0.85, r * 0.26 * (0.7 + 0.3 * Math.sin(t * 6)), '#e8fffb', 0.95, t * 2);
    sparkle(ctx, r * 0.68, r * 0.35, r * 0.19, '#a8f4ea', 0.85, -t * 1.6);
    motes(ctx, 0, 0, r * 1.3, t, '#4fe8d8', 5, 83);
  }

  function pickupKey(ctx, r, t) {
    drawGlow(ctx, 0, 0, r * 1.95, '#ffd76a', 0.55);
    ctx.save();
    ctx.rotate(-0.65 + Math.sin(t * 2.6) * 0.14);
    var gold = vGrad(ctx, 0, -r * 0.7, r * 0.7, [[0, '#ffeeb0'], [0.5, '#f5c542'], [1, '#b97e14']]);
    /* 持ち手（装飾リング） */
    circ(ctx, -r * 0.72, 0, r * 0.52, null, gold, Math.max(2.2, r * 0.2));
    circ(ctx, -r * 0.72, 0, r * 0.52, null, '#8a5a10', Math.max(1, r * 0.05));
    circ(ctx, -r * 0.72, 0, r * 0.3, null, 'rgba(185,126,20,0.75)', Math.max(1.4, r * 0.09));
    /* リング内の宝石 */
    poly(ctx, [[-r * 0.72, -r * 0.22], [-r * 0.52, 0], [-r * 0.72, r * 0.22], [-r * 0.92, 0]],
      '#e64560', '#8f1f36', Math.max(1, r * 0.05));
    circ(ctx, -r * 0.79, -r * 0.08, r * 0.05, 'rgba(255,255,255,0.9)');
    /* 軸 */
    seg(ctx, -r * 0.28, 0, r * 1.15, 0, gold, Math.max(2.4, r * 0.22));
    seg(ctx, -r * 0.28, -r * 0.05, r * 1.15, -r * 0.05, 'rgba(255,246,210,0.85)', Math.max(1.2, r * 0.07));
    /* 装飾の膨らみ */
    circ(ctx, -r * 0.12, 0, r * 0.2, gold, '#8a5a10', Math.max(1, r * 0.05));
    circ(ctx, r * 0.42, 0, r * 0.15, gold, '#8a5a10', Math.max(1, r * 0.045));
    /* 歯 */
    rrect(ctx, r * 0.78, r * 0.06, r * 0.2, r * 0.5, r * 0.05, gold, '#8a5a10', Math.max(1, r * 0.05));
    rrect(ctx, r * 1.06, r * 0.06, r * 0.2, r * 0.66, r * 0.05, gold, '#8a5a10', Math.max(1, r * 0.05));
    circ(ctx, r * 1.16, 0, r * 0.13, gold, '#8a5a10', Math.max(1, r * 0.045));
    ctx.restore();
    sparkle(ctx, r * 0.85, -r * 0.75, r * 0.26 * (0.7 + 0.3 * Math.sin(t * 5.4)), '#fff3c4', 0.95, t * 2.2);
    sparkle(ctx, -r * 0.95, r * 0.55, r * 0.18, '#ffe9a8', 0.85, -t * 1.8);
    motes(ctx, 0, 0, r * 1.35, t, '#ffd76a', 5, 97);
  }

  /* ============================================================
   * 斬撃エフェクト
   * ============================================================ */
  function drawSlash(ctx, o) {
    if (!ctx || !o) return;
    var x = o.x || 0, y = o.y || 0, r = Math.max(8, o.r || 48);
    var dir = o.dir || 0, t = clamp(o.t === undefined ? 0.5 : o.t, 0, 1);
    var color = o.color || '#cfe4ff';
    var sweep = easeOut(t);
    var fade = Math.sin(Math.min(1, t * 1.12) * Math.PI);
    var arcSpan = Math.PI * 1.15;
    var startA = dir - arcSpan / 2;
    var headA = startA + arcSpan * sweep;

    ctx.save();
    ctx.translate(x, y);
    ctx.globalCompositeOperation = 'lighter';

    /* 外側の淡い残光 */
    var i;
    for (i = 0; i < 3; i++) {
      var rr = r * (1.02 - i * 0.13);
      var a0 = startA + arcSpan * Math.max(0, sweep - 0.55 + i * 0.1);
      ctx.beginPath();
      ctx.strokeStyle = withAlpha(color, fade * (0.16 + i * 0.1));
      ctx.lineWidth = r * (0.34 - i * 0.07);
      ctx.lineCap = 'round';
      ctx.arc(0, 0, rr, a0, headA);
      ctx.stroke();
    }
    /* メインの三日月 */
    ctx.beginPath();
    var inner = r * 0.58, outer = r * 1.08;
    ctx.arc(0, 0, outer, startA + arcSpan * Math.max(0, sweep - 0.72), headA);
    ctx.arc(0, 0, inner, headA, startA + arcSpan * Math.max(0, sweep - 0.72), true);
    ctx.closePath();
    var grad = ctx.createRadialGradient(0, 0, inner, 0, 0, outer);
    grad.addColorStop(0, withAlpha(color, 0));
    grad.addColorStop(0.55, withAlpha(color, fade * 0.55));
    grad.addColorStop(0.85, withAlpha('#ffffff', fade * 0.9));
    grad.addColorStop(1, withAlpha(color, 0));
    ctx.fillStyle = grad;
    ctx.fill();
    /* 鋭い刃の芯線 */
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(255,255,255,' + (fade * 0.95) + ')';
    ctx.lineWidth = Math.max(1.6, r * 0.045);
    ctx.lineCap = 'round';
    ctx.arc(0, 0, r * 0.94, startA + arcSpan * Math.max(0, sweep - 0.5), headA);
    ctx.stroke();
    ctx.beginPath();
    ctx.strokeStyle = withAlpha(color, fade * 0.8);
    ctx.lineWidth = Math.max(1.2, r * 0.03);
    ctx.arc(0, 0, r * 0.74, startA + arcSpan * Math.max(0, sweep - 0.62), headA - 0.12);
    ctx.stroke();
    /* 先端の閃光 */
    var hx = Math.cos(headA) * r * 0.95, hy = Math.sin(headA) * r * 0.95;
    drawGlow(ctx, hx, hy, r * 0.5, color, fade * 0.85);
    sparkle(ctx, hx, hy, r * 0.3 * fade + 1, '#ffffff', fade, headA);
    /* 飛び散る粒子（決定的） */
    for (i = 0; i < 14; i++) {
      var pk = hash(i * 7.3 + 2);
      var pa = startA + arcSpan * clamp(sweep - pk * 0.65, 0, 1);
      var pd = r * (0.62 + hash(i * 3.9) * 0.62);
      var px = Math.cos(pa) * pd, py = Math.sin(pa) * pd;
      var pAlpha = fade * (1 - pk * 0.7);
      if (i % 3 === 0) {
        sparkle(ctx, px, py, r * 0.09 * pAlpha + 0.5, '#ffffff', pAlpha, pa + t * 4);
      } else {
        circ(ctx, px, py, Math.max(0.8, r * 0.035 * pAlpha), withAlpha(color, pAlpha));
      }
    }
    /* 紙片のような破片 */
    for (i = 0; i < 5; i++) {
      var fk = hash(i * 11.7 + 5);
      var fa = startA + arcSpan * clamp(sweep - fk * 0.5, 0, 1);
      var fd = r * (0.8 + hash(i * 5.1) * 0.45);
      ctx.save();
      ctx.translate(Math.cos(fa) * fd, Math.sin(fa) * fd);
      ctx.rotate(fa + t * 7 + i);
      ctx.globalAlpha = fade * 0.85;
      rrect(ctx, -r * 0.07, -r * 0.1, r * 0.14, r * 0.2, r * 0.02, '#fff6e0', 'rgba(160,130,90,0.8)', 0.8);
      ctx.restore();
    }
    ctx.restore();
  }

  /* ============================================================
   * 公開API
   * ============================================================ */
  return {
    drawPlayer: drawPlayer,
    drawEnemy: drawEnemy,
    drawProp: drawProp,
    drawPickup: drawPickup,
    drawSlash: drawSlash,
    drawGlow: drawGlow
  };
})();
