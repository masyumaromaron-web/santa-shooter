// 絵はすべてここで描く(画像ファイルは使わない)。座標は 100×100 の枠。
(function () {
  'use strict';
  const INK = '#1a1433';
  // ---------- 色と影 ----------
  // ぬる時に、左上からの光・右下の影・同じ色のこいふちどりを自動で足す。rich: 0=なし 1=キャラ .5=風景
  let rich = 0;
  const rgb = (h) => (h.length === 4 ? [1, 2, 3].map((i) => parseInt(h[i] + h[i], 16)) : [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16)));
  const mixed = {}, mix = (a, b, t) => { const key = a + b + t; if (!mixed[key]) { const p = rgb(a), q = rgb(b); mixed[key] = 'rgb(' + p.map((v, i) => Math.round(v + (q[i] - v) * t)).join() + ')'; } return mixed[key]; };
  const hex = (f) => typeof f === 'string' && f[0] === '#', LIGHT = '#fff9e2';
  const deeps = {}, deep = (f, t) => { const key = f + t; if (!deeps[key]) { const q = rgb(f), k = q[0] > q[2] + 30 ? [.36, .66, .56] : [.62, .7, .34]; deeps[key] = 'rgb(' + q.map((v, i) => Math.round(v * (1 - t * k[i]))).join() + ')'; } return deeps[key]; }; // 色をにごらせずに暗くする(暖かい色は赤みへ、ほかは青むらさきへ)
  const lines = {}, line = (fill) => { // ふちどり: 黒に、ぬった色をあざやかにして少しまぜる
    if (rich !== 1 || !hex(fill)) return INK;
    if (!lines[fill]) { const q = rgb(fill), low = Math.min(...q) * .85; lines[fill] = 'rgb(' + rgb(INK).map((v, i) => Math.round(v + (q[i] - low) * .3)).join() + ')'; }
    return lines[fill];
  };
  /** 線の文字列から、だいたいの大きさ [左, 上, 右, 下] を出す。 */
  const boxes = {};
  function boxOf(d) {
    if (boxes[d]) return boxes[d];
    let x = 0, y = 0, sx = 0, sy = 0; const b = [1e9, 1e9, -1e9, -1e9], see = (u, v) => { b[0] = Math.min(b[0], u); b[1] = Math.min(b[1], v); b[2] = Math.max(b[2], u); b[3] = Math.max(b[3], v); };
    for (const m of d.match(/[a-z][^a-z]*/gi)) {
      const k = m[0].toLowerCase(), r = m[0] === k, n = (m.slice(1).match(/-?(?:\d+\.?\d*|\.\d+)/g) || []).map(Number);
      if (k === 'z') { x = sx; y = sy; } else if (k === 'h') n.forEach((v) => { x = r ? x + v : v; see(x, y); }); else if (k === 'v') n.forEach((v) => { y = r ? y + v : v; see(x, y); });
      else {
        const w = { q: 4, c: 6, a: 7 }[k] || 2;
        for (let i = 0; i + w <= n.length; i += w) { const ox = r ? x : 0, oy = r ? y : 0; if (k === 'q') see((x + ox + n[i]) / 2, (y + oy + n[i + 1]) / 2); x = ox + n[i + w - 2]; y = oy + n[i + w - 1]; see(x, y); if (k === 'm' && !i) { sx = x; sy = y; } }
      }
    }
    return (boxes[d] = b);
  }
  function paint(c, path, fill, b, lw) {
    const w = b[2] - b[0], h = b[3] - b[1], m = Math.min(w, h);
    if (!rich || !hex(fill) || m < (rich === 1 ? 7 : 5)) { c.fillStyle = fill; c.fill(path); return; }
    const g = c.createLinearGradient(b[0] + w * .25, b[1], b[0] + w * .75, b[3]);
    if (rich < 1) { g.addColorStop(0, mix(fill, LIGHT, .2)); g.addColorStop(.5, fill); g.addColorStop(1, mix(fill, '#0b0f36', .3)); c.fillStyle = g; c.fill(path); return; }
    if (lw > 0 && m >= 12) { // 下にある絵の上にだけ、うすい影を落とす
      c.save(); c.globalCompositeOperation = 'source-atop'; c.globalAlpha *= .26; c.translate(1.4, 3.4); c.fillStyle = '#0d0630'; c.strokeStyle = '#0d0630'; c.lineWidth = lw; c.fill(path); c.stroke(path); c.restore();
    }
    g.addColorStop(0, mix(fill, LIGHT, .3)); g.addColorStop(.42, fill); g.addColorStop(1, deep(fill, .34)); c.fillStyle = g; c.fill(path);
    if (lw === 0 || m < 10) return;
    // ふちの内がわに、右下は影、左上は光の三日月を入れる
    const e = lw / 2, moon = (dx, dy, col, a) => { const q = new Path2D(); q.rect(b[0] - 40, b[1] - 40, w + 80, h + 80); q.addPath(path, new DOMMatrix([1, 0, 0, 1, dx, dy])); c.globalAlpha = a; c.fillStyle = col; c.fill(q, 'evenodd'); };
    const s = Math.min(6, m * .11), l = Math.min(2.6, m * .05); c.save(); const base = c.globalAlpha; c.clip(path);
    moon(-(e * .7 + s * .8), -(e * .7 + s), deep(fill, .62), base * .6); moon(e * .7 + l, e * .7 + l, '#ffffff', base * .5); c.restore();
  }
  const P = (c, d, fill, lw, stroke) => {
    const p = new Path2D(d); if (fill) paint(c, p, fill, boxOf(d), lw === undefined ? 4 : lw); if (lw === 0) return;
    c.lineWidth = lw = lw || 4; c.strokeStyle = stroke || (fill ? line(fill) : INK);
    if (rich === 1 && !fill && lw >= 4 && hex(stroke)) { // 色のついた太い線は、下を暗く、上を明るく
      c.strokeStyle = deep(stroke, .6); c.stroke(p); c.save(); c.translate(-lw * .1, -lw * .12); c.lineWidth = lw * .74; c.strokeStyle = stroke; c.stroke(p); c.translate(-lw * .1, -lw * .12); c.lineWidth = lw * .22; c.strokeStyle = mix(stroke, '#ffffff', .55); c.stroke(p); c.restore(); return;
    }
    c.stroke(p);
  };
  const O = (c, x, y, r, fill, lw, ry) => { const p = new Path2D(), q = ry || r; p.ellipse(x, y, r, q, 0, 0, 7); if (fill) paint(c, p, fill, [x - r, y - q, x + r, y + q], lw || 0); if (lw) { c.lineWidth = lw; c.strokeStyle = fill ? line(fill) : INK; c.stroke(p); } };
  const eyes = (c, x, y, gap, r, col) => { for (const s of [-gap, gap]) { O(c, x + s, y, r, col || INK); if (rich === 1 && r > 2) { O(c, x + s + r * .32, y - r * .36, r * .34, '#fff'); O(c, x + s - r * .36, y + r * .4, r * .16, 'rgba(255,255,255,.7)'); } } };
  const angry = (c, x, y, g, s) => P(c, `M${x - g - s} ${y - s}L${x - g + s} ${y}M${x + g + s} ${y - s}L${x + g - s} ${y}`, null, 4);
  function star(c, x, y, r, fill, lw) { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .48 : r; d += (i ? 'L' : 'M') + (x + Math.cos(a) * q) + ' ' + (y + Math.sin(a) * q); } P(c, d + 'Z', fill, lw); }
  function gift(c, x, y, s, box, ribbon) {
    P(c, `M${x - s} ${y - s * .6}h${s * 2}v${s * 1.5}h${-s * 2}z`, box, Math.min(4, s * .22)); P(c, `M${x - s * .22} ${y - s * .6}h${s * .44}v${s * 1.5}h${-s * .44}z`, ribbon, 0);
    P(c, `M${x - s * 1.12} ${y - s * .75}h${s * 2.24}v${s * .45}h${-s * 2.24}z`, box, Math.min(4, s * .22)); P(c, `M${x - s * .22} ${y - s * .75}h${s * .44}v${s * .45}h${-s * .44}z`, ribbon, 0);
    P(c, `M${x} ${y - s * .75}q${-s * .9} ${-s * .75} ${-s * .75} ${-s * .1}q${s * .3} ${s * .2} ${s * .75} ${s * .1}q${s * .9} ${-s * .75} ${s * .75} ${-s * .1}q${-s * .3} ${s * .2} ${-s * .75} ${s * .1}`, ribbon, Math.min(3, s * .13));
  }
  // ---------- 着がえ(強さは変わらない)。need: 必要な星の数 ----------
  const SUITS = {
    red: { name: '赤い服', need: 0, col: '#e8333f', glove: '#2f8f57' }, green: { name: '緑の服', need: 10, col: '#2f9c5c', glove: '#e8333f' }, blue: { name: '青い服', need: 25, col: '#3c7fd8', glove: '#ffd45e' },
    deer: { name: 'トナカイの服', need: 45, col: '#a86b3b', glove: '#6b3f22', fur: '#e8c79c' }, cat: { name: '黒ねこの服', need: 70, col: '#3a3352', glove: '#ff9cb4', fur: '#574d78' }, king: { name: '王様の服', need: 100, col: '#8b3fd0', glove: '#ffd45e' },
  };
  const SLEDS = {
    red: { name: '赤いそり', need: 0, col: '#d3202f', trim: '#ffd45e' }, green: { name: '緑のそり', need: 5, col: '#2a8450', trim: '#fff' }, candy: { name: 'おかしのそり', need: 15, col: '#ff7fae', trim: '#fff6df' },
    ice: { name: '氷のそり', need: 35, col: '#74c8ec', trim: '#eafaff' }, night: { name: '星空のそり', need: 60, col: '#2a2f86', trim: '#c79bff' }, gold: { name: '金のそり', need: 90, col: '#f0b42e', trim: '#fff3b8' },
  };
  const glow = (c, x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
  let look = 'red/red';
  function jewel(c, main, light, dark, halo) {
    rich = 0; glow(c, 50, 50, 54, halo); const d = 'M50 12L78 36 50 88 22 36z';
    P(c, d, null, 21); P(c, d, main, 12, '#fff'); P(c, 'M50 12L78 36H22z', light, 0); P(c, 'M62 36H78L50 88z', dark, 0); P(c, 'M50 12L62 36H38z', '#fff', 0);
  }
  const at = (c, name, x, y, s, rot) => { c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(s, s); c.translate(-50, -50); ART[name](c); c.restore(); };
  // サンタの後ろの、ふくろとプレゼント
  const SACK = (c) => {
    c.save(); c.translate(16, 24); c.rotate(-.2); gift(c, 0, 0, 10, '#3c9cd8', '#fff3b8'); c.restore(); c.save(); c.translate(87, 25); c.rotate(.25); gift(c, 0, 0, 9, '#a566ea', '#ffd45e'); c.restore();
    O(c, 26, 46, 18, '#b98350', 4); O(c, 75, 48, 16, '#b98350', 4); P(c, 'M12 42q5-3 9 1M14 52q4 1 7-2M88 44q-5-2-8 2M87 54q-3 1-6-1', null, 2, '#80552f');
  };
  const ART = {
    santa(c, look) {
      const [u, v] = (look || 'red/red').split('/'), s = SUITS[u] || SUITS.red, d = SLEDS[v] || SLEDS.red;
      P(c, 'M10 66q-7 18 6 24M90 66q7 18-6 24', null, 10); P(c, 'M10 66q-7 18 6 24M90 66q7 18-6 24', null, 5, d.trim);
      SACK(c); P(c, 'M24 72q2-16 18-18h16q16 2 18 18z', s.col);
      if (u === 'deer') { P(c, 'M34 16Q24 14 22 0M27 10l-10-1M66 16q10-2 12-16M73 10l10-1', null, 8); P(c, 'M34 16Q24 14 22 0M27 10l-10-1M66 16q10-2 12-16M73 10l10-1', null, 4, '#e0a75f'); }
      if (u === 'cat') { P(c, 'M30 26L28 2l17 11zM70 26L72 2 55 13z', s.col); P(c, 'M33 17l-1-8 6 4zM67 17l1-8-6 4z', '#ff9cb4', 0); }
      if (u === 'deer' || u === 'cat') P(c, 'M28 36q-1-26 22-26t22 26z', s.col);
      else if (u !== 'king') { P(c, 'M29 34C28 14 44 4 60 8c14 3 20 14 21 24l-9-6 1 12z', s.col); O(c, 81, 33, 7, '#fff', 4); P(c, 'M58 13q9 3 13 13M46 14q-8 3-10 11', null, 2.4, 'rgba(20,8,40,.35)'); }
      const beard = u === 'king' ? 'M29 44c-7 26 8 38 21 38s28-12 21-38c-3 9-9 9-12 7-4 5-14 5-18 0-3 2-9 2-12-7z' : 'M25 38c-6 30 10 44 25 44s31-14 25-44l-5 6c-2 9-8 10-11 8-4 5-14 5-18 0-3 2-9 1-11-8z'; P(c, beard, null, 7.5); O(c, 50, 44, 20, '#ffd9b8', u === 'king' ? 4 : 0);
      glow(c, 36, 50, 7, 'rgba(255,110,90,.5)'); glow(c, 64, 50, 7, 'rgba(255,110,90,.5)');
      c.fillStyle = '#fff'; c.fill(new Path2D(beard)); P(c, 'M31 58q5 6 10 5M69 58q-5 6-10 5M40 66q5 4 9 1M61 66q-5 4-9 1', null, 1.8, '#b9c4e6'); P(c, u === 'king' ? 'M29 44c1 11 10 11 13 9 4 5 14 5 18 0 3 2 11 2 11-9' : 'M30 44c2 9 8 10 11 8 4 5 14 5 18 0 3 2 9 1 11-8', null, 1.8, '#8d97c4');
      P(c, 'M50 54q-6-3-12 1 5 6 12 2 7 4 12-2-6-4-12-1z', '#fff', 1.8, '#8d97c4');
      if (u === 'king') { P(c, 'M28 34L24 8l14 10L50 2l12 16L76 8l-4 26q-22-9-44 0z', '#ffd45e'); O(c, 50, 22, 4, '#ff3d57', 2.5); O(c, 35, 26, 2.6, '#59e0ff', 2); O(c, 65, 26, 2.6, '#59e0ff', 2); } else P(c, 'M28 30q22-10 44 0 6 3 3 8-2 4-7 2-18-7-36 0-5 2-7-2-3-5 3-8z', s.fur || '#fff');
      eyes(c, 50, 45, 8, 3.2); O(c, 50, 51, 4.5, u === 'deer' ? '#ff3d4d' : '#ff9c86', 0); 
      const body = 'M12 62q38 13 76 0 3 34-38 34T12 62z'; P(c, body, d.col);
      if (v !== 'red' && v !== 'green') {
        c.save(); c.clip(new Path2D(body));
        if (v === 'candy') for (let x = 4; x < 100; x += 18) P(c, `M${x} 100L${x + 16} 60h9L${x + 9} 100z`, '#fff', 0);
        if (v === 'ice') { P(c, 'M14 96L34 64l8 34zM52 98l10-34 24 22z', '#d9f5ff', 0); P(c, 'M34 64l-6 32M62 64l6 32', null, 2, '#fff'); }
        if (v === 'night') { for (const [x, y, r] of [[24, 78, 4], [36, 90, 2.6], [66, 90, 3], [77, 77, 4], [60, 78, 2], [38, 76, 2]]) star(c, x, y, r, '#fff3b8', 0); }
        if (v === 'gold') P(c, 'M22 60l12 40h9L31 60zM60 60l10 40h5L65 60z', '#fff3b8', 0);
        c.restore(); P(c, body, null);
      }
      P(c, 'M12 62q38 13 76 0', null, 9); P(c, 'M12 62q38 13 76 0', null, 4.5, d.trim);
      P(c, 'M20 73q3 13 13 17M80 73q-3 13-13 17', null, 2.2, d.trim); star(c, 50, 83, 9, v === 'gold' ? '#ff5468' : '#ffd45e', 3); O(c, 28, 66, 7, s.glove, 4); O(c, 72, 66, 7, s.glove, 4);
    },
    soot(c) {
      let d = ''; for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9, r = i % 2 ? 34 : 46; d += (i ? 'L' : 'M') + (50 + Math.cos(a) * r) + ' ' + (50 + Math.sin(a) * r); }
      P(c, d + 'Z', '#54497a', 5); O(c, 36, 46, 11, '#fff'); O(c, 64, 46, 11, '#fff'); eyes(c, 50, 49, 13, 5); P(c, 'M40 66q10-8 20 0', null, 4);
    },
    bat(c) {
      P(c, 'M38 50C28 24 14 24 2 34q8 4 8 14 8-3 12 6 8-3 14 8zM62 50c10-26 24-26 36-16q-8 4-8 14-8-3-12 6-8-3-14 8z', '#5bc4e8');
      P(c, 'M32 34l4-16 9 10h10l9-10 4 16q8 34-18 40Q24 68 32 34z', '#9fe4f7'); eyes(c, 50, 44, 8, 4.5); P(c, 'M42 56h16l-4 7-4-6-4 6z', '#fff', 3);
    },
    snowman(c) {
      O(c, 50, 68, 27, '#f4fbff', 5); O(c, 50, 36, 21, '#f4fbff', 5);
      P(c, 'M28 24h44M36 24V7h28v17', '#3a2f63', 5); P(c, 'M36 19h28', null, 5, '#e8333f');
      eyes(c, 50, 36, 8, 3.6); angry(c, 50, 31, 8, 5); P(c, 'M46 42l5 12 5-12z', '#ff8b2b', 3); P(c, 'M30 54q20 12 40 0', null, 9); P(c, 'M30 54q20 12 40 0', null, 5, '#e8333f');
      O(c, 50, 72, 3); O(c, 50, 83, 3); P(c, 'M23 62L6 50M77 62l17-12', null, 5);
    },
    rocket(c) {
      P(c, 'M36 20L20 6v26zM64 20L80 6v26z', '#ffb52e'); P(c, 'M32 12h36q8 46-18 82Q24 58 32 12z', '#ef5a4c'); P(c, 'M39 78q11 6 22 0-4 9-11 16-7-7-11-16z', '#fff', 4);
      O(c, 40, 42, 9, '#fff', 3); O(c, 60, 42, 9, '#fff', 3); eyes(c, 50, 45, 10, 4); angry(c, 50, 32, 10, 6); P(c, 'M42 62h16', null, 4);
    },
    nut(c) {
      P(c, 'M34 4h32v24H34z', '#2b2350'); P(c, 'M34 22h32', null, 5, '#ffd45e'); P(c, 'M30 28h40v26H30z', '#ffd9b8'); eyes(c, 50, 37, 9, 3.8); angry(c, 50, 32, 9, 4);
      P(c, 'M36 45h28v11H36z', '#fff', 3); P(c, 'M43 45v11M50 45v11M57 45v11', null, 2);
      P(c, 'M26 56h48v26H26z', '#3c7fd8'); P(c, 'M50 56v26', null, 4, '#ffd45e'); O(c, 20, 66, 8, '#3c7fd8', 4); O(c, 80, 66, 8, '#3c7fd8', 4); P(c, 'M31 82h15v13H31zM54 82h15v13H54z', '#2b2350');
    },
    box(c) {
      P(c, 'M12 40h76v50H12z', '#8b4fd0'); P(c, 'M42 40h16v50H42z', '#ffd45e', 0); P(c, 'M6 22h88v20H6z', '#a566ea'); P(c, 'M42 22h16v20H42z', '#ffd45e', 0);
      P(c, 'M50 22Q28-4 22 10q0 10 28 12Q72-4 78 10q0 10-28 12', '#ffd45e'); O(c, 32, 56, 8, '#fff', 3); O(c, 68, 56, 8, '#fff', 3); eyes(c, 50, 58, 18, 4);
      P(c, 'M24 72h52l-6 11-7-8-7 8-6-8-6 8-7-8-7 8z', '#fff', 3);
    },
    top(c) {
      P(c, 'M50 4v18', null, 9); P(c, 'M50 4v18', null, 4, '#ffd45e'); P(c, 'M8 38q42-28 84 0-4 26-42 56Q12 64 8 38z', '#ef5a4c'); P(c, 'M13 51q37 18 74 0-5 9-11 16-26 10-52 0-7-8-11-16z', '#ffd45e', 3);
      O(c, 36, 40, 8, '#fff', 3); O(c, 64, 40, 8, '#fff', 3); eyes(c, 50, 41, 14, 3.6); angry(c, 50, 30, 13, 6);
    },
    jelly(c) {
      P(c, 'M12 86Q6 50 22 28 34 10 50 10t28 18q16 22 10 58-10 8-19 0-10 8-19 0-10 8-19 0-9 8-19 0z', '#7be08a'); P(c, 'M26 40q6-16 18-19', null, 7, '#d8ffdf');
      O(c, 34, 74, 5, '#4fb863'); O(c, 66, 70, 7, '#4fb863'); eyes(c, 50, 48, 13, 5); O(c, 39, 46, 1.8, '#fff'); O(c, 65, 46, 1.8, '#fff'); P(c, 'M42 60q8 8 16 0', null, 4);
    },
    drop(c) { P(c, 'M12 82Q8 20 50 16t38 66q-12 10-25 0-13 10-26 0-13 10-25 0z', '#a8f0a0', 7); eyes(c, 50, 52, 14, 7); P(c, 'M42 68h16', null, 6); },
    ember(c) {
      P(c, 'M50 96Q12 96 12 62q0-18 14-32 2 12 10 14-4-24 16-42 2 20 14 28 4-6 3-14 19 18 19 46 0 34-38 34z', '#ff7a2e'); P(c, 'M50 90q-22 0-22-22 0-12 10-20 4 8 10 6 0-10 6-16 6 12 12 14t6 16q0 22-22 22z', '#ffd45e', 0);
      eyes(c, 50, 68, 10, 5); angry(c, 50, 59, 10, 5); P(c, 'M42 80q8-6 16 0', null, 4);
    },
    ufo(c) {
      P(c, 'M26 48Q26 12 50 12t24 36z', '#bff4ff'); O(c, 50, 38, 14, '#8df06a', 4); eyes(c, 50, 37, 6, 3.6); P(c, 'M4 60q8-18 46-18t46 18q-8 20-46 20T4 60z', '#a08be0'); P(c, 'M10 62q40 16 80 0', null, 3);
      for (const [x, k] of [[22, '#ffd45e'], [41, '#ff5468'], [60, '#ffd45e'], [79, '#ff5468']]) O(c, x, 60 + (x > 30 && x < 70 ? 3 : 0), 5, k, 3); P(c, 'M34 80l-6 12M66 80l6 12', null, 5);
    },
    fish(c) {
      P(c, 'M84 50L98 32q-3 18 0 36z', '#e8963a'); for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7; P(c, `M${46 + Math.cos(a - .1) * 36} ${50 + Math.sin(a - .1) * 36}L${46 + Math.cos(a) * 47} ${50 + Math.sin(a) * 47}L${46 + Math.cos(a + .1) * 36} ${50 + Math.sin(a + .1) * 36}`, '#fff3c4', 3); }
      O(c, 46, 50, 37, '#ffc04a', 5); P(c, 'M14 60q32 22 64 0-8 26-32 26T14 60z', '#fff3c4', 0); O(c, 46, 50, 37, null, 5); O(c, 32, 42, 9, '#fff', 3); O(c, 60, 42, 9, '#fff', 3); eyes(c, 46, 43, 14, 4.4); angry(c, 46, 30, 13, 5); O(c, 46, 62, 6, '#ff7d6b', 3.5); P(c, 'M66 58q14-6 16 4-4 10-16 4z', '#e8963a', 3);
    },
    ghost(c) {
      P(c, 'M14 90V48Q14 8 50 8t36 40v42q-9 8-18-4-9 12-18 0-9 12-18 0-9 12-18 4z', '#eef0ff', 5); P(c, 'M24 46q2-22 18-28', null, 6, '#fff'); O(c, 37, 44, 6, INK, 0, 9); O(c, 63, 44, 6, INK, 0, 9); O(c, 39, 40, 2, '#fff'); O(c, 65, 40, 2, '#fff'); O(c, 26, 58, 5, '#ffb3d0'); O(c, 74, 58, 5, '#ffb3d0'); P(c, 'M42 60h16q0 14-8 14t-8-14z', '#d3426b', 3);
      P(c, 'M14 54Q2 52 4 64q8 4 12-2M86 54q12-2 10 10-8 4-12-2', '#eef0ff', 4);
    },
    cloud(c) {
      P(c, 'M56 70L40 98l22-16-6-2 14-14z', '#ffe14d', 4); P(c, 'M20 74Q2 72 4 54q2-14 18-14Q26 16 48 16q18 0 24 16 24-4 25 20-1 22-21 22z', '#6f7cb0', 5); P(c, 'M22 46q8-20 26-20', null, 6, '#a9b5e0'); O(c, 38, 50, 8, '#fff', 3); O(c, 64, 50, 8, '#fff', 3); eyes(c, 51, 52, 13, 4); angry(c, 51, 39, 13, 6); P(c, 'M42 65q9-7 18 0', null, 4);
    },
    clock(c) {
      P(c, 'M26 82l-8 12M74 82l8 12', null, 7); O(c, 26, 20, 14, '#ffd45e', 4); O(c, 74, 20, 14, '#ffd45e', 4); P(c, 'M50 16V6M42 6h16', null, 5); O(c, 50, 54, 37, '#e84b5f', 5); O(c, 50, 54, 28, '#fff8e6', 3);
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; O(c, 50 + Math.cos(a) * 23, 54 + Math.sin(a) * 23, i % 3 ? 1.2 : 2.2, INK); } eyes(c, 50, 49, 9, 4.4); angry(c, 50, 40, 9, 5); P(c, 'M38 63q12 10 24 0-2 10-12 10T38 63z', '#d3202f', 3);
    },
    // 海の大だこ: 船長のぼうし
    boss8(c) {
      for (const s of [-1, 1]) for (const [x, y, q] of [[12, 92, 40], [24, 96, 22], [39, 90, 6]]) { const d = `M${50 + s * 14} 58Q${50 + s * q * 1.5} ${62 + q * .1} ${50 + s * x} ${y}q${s * 4} 5 ${s * 7}-1`; P(c, d, null, 14); P(c, d, null, 9, '#d8506e'); }
      for (const [x, y] of [[20, 76], [80, 76], [31, 84], [69, 84]]) O(c, x, y, 2.4, '#ffc2cf');
      P(c, 'M20 40q0-30 30-30t30 30q0 16-10 26-20 10-40 0-10-10-10-26z', '#ee6a86', 3); P(c, 'M28 36q2-14 12-19', null, 5, '#ffb3c4');
      O(c, 38, 42, 8.5, '#fff', 3); O(c, 62, 42, 8.5, '#fff', 3); eyes(c, 50, 44, 11, 4); angry(c, 50, 32, 12, 6); O(c, 50, 58, 6, '#a52a4d', 3); O(c, 50, 58, 2.4, INK);
      P(c, 'M18 22Q22 0 50 0t32 22q-32-12-64 0z', '#273a7c', 3); P(c, 'M18 22q32-12 64 0', null, 3.5, '#ffd45e'); star(c, 50, 9, 6, '#ffd45e', 2);
    },
    // かぼちゃ大王: マントとろうそく
    boss9(c) {
      P(c, 'M30 58Q8 70 8 96l12-7 10 8 10-8 10 8 10-8 10 8 10-8 12 7Q92 70 70 58z', '#4a2a78', 3); P(c, 'M34 62l16 12 16-12-4 24H38z', '#ff9b3d', 2.5); O(c, 50, 74, 4, '#ffe27a', 2);
      P(c, 'M46 12q-2-10 8-12l4 6q-5 1-4 7z', '#4f9a4a', 3); O(c, 26, 36, 17, '#e8742a', 3, 25); O(c, 74, 36, 17, '#e8742a', 3, 25); O(c, 38, 36, 17, '#f58a34', 3, 27); O(c, 62, 36, 17, '#f58a34', 3, 27); O(c, 50, 36, 14, '#ff9f48', 3, 28);
      P(c, 'M28 24l18 9q-4 10-13 8-6-5-5-17zM72 24l-18 9q4 10 13 8 6-5 5-17z', '#ffe27a', 2.5); eyes(c, 50, 34, 13, 2.8); P(c, 'M46 43h8l-4-6z', '#ffe27a', 2); P(c, 'M24 46q26 14 52 0-6 18-26 18T24 46z', '#ffe27a', 2.5); P(c, 'M37 51v7h6v-6M57 52v6h6v-7', '#f58a34', 2);
      P(c, 'M16 78l-9-8M84 78l9-8', null, 5); O(c, 7, 68, 5, '#ff9b3d', 2.5); O(c, 93, 68, 5, '#ff9b3d', 2.5);
    },
    // かみなり大王: たいこを背負っている
    boss10(c) {
      for (let i = 0; i < 7; i++) { const a = Math.PI + i * Math.PI / 6, x = 50 + Math.cos(a) * 42, y = 50 + Math.sin(a) * 42; O(c, x, y, 8, '#d3202f', 3); O(c, x, y, 4.6, '#fff3c4', 2); }
      P(c, 'M8 92Q0 82 10 76q4-12 18-8 8-8 22-6 14-2 22 6 14-4 18 8 10 6 2 16-22 8-42 6-22 2-42-6z', '#e4e9ff', 3); P(c, 'M26 60l-16 6 6 10 16-6zM74 60l16 6-6 10-16-6z', '#4fa3e0', 3); P(c, 'M30 56h40l4 22H26z', '#4fa3e0', 3); P(c, 'M27 72h46l2 10H25z', '#ffd45e', 2.5); P(c, 'M34 72l4 10M46 72l4 10M58 72l4 10', null, 3);
      O(c, 50, 38, 21, '#6cbcf0', 3); P(c, 'M27 34q-4-20 12-20 4-8 11-4 7-4 11 4 16 0 12 20-6-10-13-8-5-4-10 0-5-4-10 0-7-2-13 8z', '#ffe14d', 3); P(c, 'M34 16L28 0l13 11zM66 16L72 0 59 11z', '#fff', 2.5);
      O(c, 41, 38, 5.5, '#fff', 2.5); O(c, 59, 38, 5.5, '#fff', 2.5); eyes(c, 50, 39, 9, 2.7); angry(c, 50, 30, 9, 5); P(c, 'M37 48q13-5 26 0-2 10-13 10T37 48z', '#a5203f', 2.5); P(c, 'M41 47l2 5 3-5.6M54 46.4l3 5.6 2-5', '#fff', 1.8);
    },
    // 時の王: 顔が時計
    boss11(c) {
      P(c, 'M30 60L10 96q14-7 20 0 10-7 20 0 10-7 20 0 6-7 20 0L70 60z', '#1f5a6a', 3); P(c, 'M42 62h16l4 32q-12-7-24 0z', '#ffe9b0', 2.5); P(c, 'M43 74h14M42 84h16', null, 2, '#c99a3a');
      P(c, 'M26 66L8 76l5 9 18-8zM74 66l14-6 5 8-18 11z', '#1f5a6a', 3); P(c, 'M92 96V30', null, 6); P(c, 'M92 96V30', null, 2.8, '#ffd45e'); P(c, 'M85 12h14l-5 9 5 9H85l5-9z', '#bff4ff', 2.5); P(c, 'M87 28l5-5 5 5z', '#ffd45e', 0);
      O(c, 50, 39, 27, '#ffd45e', 3); O(c, 50, 39, 21, '#fff8e6', 2.5); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; P(c, `M${50 + Math.cos(a) * 16.5} ${39 + Math.sin(a) * 16.5}L${50 + Math.cos(a) * 19} ${39 + Math.sin(a) * 19}`, null, i % 3 ? 1.2 : 2.4); }
      O(c, 42, 37, 4.6, '#38c6d8', 2.4); O(c, 58, 37, 4.6, '#38c6d8', 2.4); eyes(c, 50, 37.5, 8, 1.9); angry(c, 50, 29, 8, 4); P(c, 'M50 44L38 50M50 44l14 7', null, 3.4); O(c, 50, 44, 2.4, '#d3202f', 1.6); P(c, 'M44 54q6-4 12 0', null, 2.4);
      P(c, 'M30 17L27 0l11 8 12-9 12 9 11-8-3 17q-20-10-40 0z', '#8b4fd0', 3); O(c, 50, 7, 3, '#7dffcf', 2);
    },
    // ねじまき大王: ぜんまいのついた王様の人形
    boss4(c) {
      P(c, 'M80 46h8', null, 6); P(c, 'M88 46q-4-15 5-16t4 16q1 16-5 16t-4-16z', '#ffd45e', 3);
      P(c, 'M22 44h56l6 40H16z', '#2f6fc4', 3); P(c, 'M42 44h16v40H42z', '#fff', 2.5); O(c, 50, 54, 3, '#ffd45e', 2); O(c, 50, 65, 3, '#ffd45e', 2); O(c, 50, 76, 3, '#ffd45e', 2);
      P(c, 'M22 48L4 62l5 9 15-8zM78 48l14 20-7 6-9-11z', '#2f6fc4', 3); O(c, 7, 68, 6.5, '#fff', 3); O(c, 90, 72, 6.5, '#fff', 3);
      P(c, 'M27 16h46v28q-23 8-46 0z', '#ffd9b8', 3); O(c, 34, 36, 4, '#ff9c86'); O(c, 66, 36, 4, '#ff9c86'); O(c, 40, 27, 5.5, '#fff', 2.5); O(c, 60, 27, 5.5, '#fff', 2.5); eyes(c, 50, 28, 10, 2.6); angry(c, 50, 20, 10, 5);
      P(c, 'M34 36q8-6 16 0 8-6 16 0-2 7-10 5l-6-3-6 3q-8 2-10-5z', '#5a3421', 2.5); P(c, 'M24 18l-3-16 12 8 8-9 9 9 9-9 8 9 12-8-3 16z', '#ffd45e', 3); O(c, 50, 12, 3, '#ff3d57', 2);
      P(c, 'M22 84h20v12H18zM58 84h20l4 12H58z', '#2b2350', 3);
    },
    // おかしの女王: ケーキのドレス
    boss5(c) {
      P(c, 'M34 50h32l22 40q-9 8-18 0-10 8-20 0-10 8-20 0-9 8-18 0z', '#ff9cc4', 3); P(c, 'M27 63q6 7 12 0 6 7 11 0 6 7 12 0 5 7 11 0l5 10q-7 6-13 0-7 6-15 0-8 6-15 0-6 6-13 0z', '#fff', 2.5);
      for (const [x, y] of [[28, 82], [44, 84], [59, 82], [74, 84]]) O(c, x, y, 3.4, '#ff4d5e', 2);
      P(c, 'M34 53L14 64l3 8 20-9zM66 53l18-9-4-8-19 10z', '#ffd9b8', 3); P(c, 'M84 60V22', null, 7); P(c, 'M84 60V22', null, 3.5, '#fff'); O(c, 84, 18, 10, '#ff5468', 3); P(c, 'M84 18m-5 0a5 5 0 1 1 5 5', null, 2.5, '#fff');
      O(c, 27, 30, 11, '#8a5a34', 3, 14); O(c, 73, 30, 11, '#8a5a34', 3, 14); O(c, 50, 32, 20, '#ffd9b8', 3); P(c, 'M29 30Q30 10 50 10t21 20q-10-2-14-10-10 11-28 10z', '#8a5a34', 3);
      O(c, 42, 34, 4, INK); O(c, 58, 34, 4, INK); O(c, 43, 33, 1.4, '#fff'); O(c, 59, 33, 1.4, '#fff'); angry(c, 50, 28, 9, 4); O(c, 36, 41, 3.5, '#ff9c86'); O(c, 64, 41, 3.5, '#ff9c86'); P(c, 'M43 42q7 7 14 0z', '#d3202f', 2.5);
      P(c, 'M36 14L34 0l8 6 8-7 8 7 8-6-2 14q-14-5-28 0z', '#ffd45e', 3); O(c, 50, 7, 3, '#ff4d5e', 2);
    },
    // 火の山のりゅう
    boss6(c) {
      P(c, 'M34 52Q10 20 2 34q6 4 4 14 8-2 9 8 8-3 10 6 6 0 13 6zM66 52q24-32 32-18-6 4-4 14-8-2-9 8-8-3-10 6-6 0-13 6z', '#8f1f33', 3);
      P(c, 'M34 44q16-8 32 0 14 28 4 46-20 12-40 0-10-18 4-46z', '#d8432f', 3); P(c, 'M40 56q10-5 20 0 7 20 1 34-11 6-22 0-6-14 1-34z', '#ffce7a', 2.5); P(c, 'M39 67h22M38 77h24M39 87h22', null, 2, '#d08a3e');
      P(c, 'M30 18L20 0l18 10zM70 18L80 0 62 10z', '#ffe9b0', 3); P(c, 'M28 26q0-16 22-16t22 16q0 8-6 12 2 14-16 14T34 38q-6-4-6-12z', '#e8553a', 3); P(c, 'M44 10l6-9 6 9z', '#ffb52e', 2.5);
      P(c, 'M31 23l14 4q-3 8-9 6-5-3-5-10zM69 23l-14 4q3 8 9 6 5-3 5-10z', '#ffe27a', 2.5); eyes(c, 50, 28, 11, 2.2); O(c, 46, 39, 1.8, INK); O(c, 54, 39, 1.8, INK); P(c, 'M37 44q13 6 26 0l-3 6-4-3-3 4-3-4-3 4-3-4-4 3z', '#fff', 2);
      P(c, 'M28 88l-8 9h16zM72 88l8 9H64z', '#8f1f33', 3);
    },
    // 宇宙大王: 星のマントと一つ目
    boss7(c) {
      P(c, 'M50 40Q20 40 6 96q11-9 20 0 8-9 16 0 8-9 16 0 8-9 16 0 9-9 20 0Q80 40 50 40z', '#3a1f7a', 3); for (const [x, y, r] of [[24, 80, 5], [76, 78, 5], [38, 62, 3.4], [64, 66, 3.4], [50, 82, 4]]) star(c, x, y, r, '#ffe27a', 0);
      P(c, 'M32 14Q24 8 18 2M68 14q8-6 14-12', null, 4); O(c, 17, 4, 5, '#7dffcf', 2.5); O(c, 83, 4, 5, '#7dffcf', 2.5);
      P(c, 'M18 34q0-24 32-24t32 24q0 26-32 26T18 34z', '#7a5be0', 3); O(c, 50, 31, 14, '#fff', 3); O(c, 50, 33, 8, '#ff3d7a', 2.5); O(c, 50, 34, 3.6, INK); O(c, 46, 28, 2.6, '#fff'); P(c, 'M33 20l17 6 17-6-3-6-14 5-14-5z', '#5a3fb8', 2.5); P(c, 'M36 49q14 8 28 0l-3 6-4-2-3 4-4-3-4 3-3-4-4 2z', '#fff', 2);
      c.beginPath(); c.ellipse(50, 64, 46, 9, -.1, 0, 7); c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3.4; c.strokeStyle = '#ffd45e'; c.stroke();
    },
    boss0(c) {
      O(c, 50, 64, 33, '#eef8ff', 3); O(c, 50, 30, 22, '#fff', 3); P(c, 'M30 14l5-12 8 8 7-10 7 10 8-8 5 12z', '#ffd45e', 3);
      O(c, 41, 29, 4.5, '#ff3d57', 2); O(c, 59, 29, 4.5, '#ff3d57', 2); angry(c, 50, 24, 9, 6); P(c, 'M47 32l3 13 3-13z', '#ff8b2b', 2);
      P(c, 'M34 44h32l-4 5-4-4-4 4-4-4-4 4-4-4-4 4z', INK, 2); P(c, 'M28 48q22 12 44 0l3 8q-25 13-50 0z', '#d3202f', 3);
      P(c, 'M18 58L2 42m6 6L2 52M82 58l16-16m-6 6l6 4', null, 5); O(c, 50, 68, 3); O(c, 50, 79, 3); O(c, 32, 80, 7, '#cfe9fb', 0); O(c, 70, 74, 5, '#cfe9fb', 0);
    },
    boss1(c) {
      P(c, 'M50 12V2', null, 4); O(c, 50, 4, 4, '#ff3d57', 2); P(c, 'M26 12h48v32H26z', '#9fb4c9', 3); O(c, 38, 26, 8, '#fff6a8', 3); O(c, 62, 26, 8, '#fff6a8', 3); eyes(c, 50, 27, 12, 3.5); angry(c, 50, 17, 12, 6);
      P(c, 'M34 37h32M40 34v6M46 34v6M54 34v6M60 34v6', null, 2.5); P(c, 'M18 46h64v38H18z', '#d3202f', 3); P(c, 'M34 53h32v22H34z', '#ffd45e', 3); star(c, 50, 64, 9, '#fff', 2);
      P(c, 'M18 50H5v26h9V62h4zM82 50h13v26h-9V62h-4z', '#9fb4c9', 3); O(c, 10, 80, 7, '#5b6f86', 3); O(c, 90, 80, 7, '#5b6f86', 3); P(c, 'M26 84h16v13H26zM58 84h16v13H58z', '#5b6f86', 3);
    },
    boss2(c) {
      P(c, 'M36 26Q18 24 14 4M24 20L8 22M20 12l10-8M64 26Q82 24 86 4M76 20l16 2M80 12L70 4', null, 8); P(c, 'M36 26Q18 24 14 4M24 20L8 22M20 12l10-8M64 26Q82 24 86 4M76 20l16 2M80 12L70 4', null, 4, '#ffb52e');
      P(c, 'M32 36L12 32l14 16zM68 36l20-4-14 16z', '#3b2d5e', 3); P(c, 'M30 32q20-14 40 0 6 22-4 44-6 18-16 18t-16-18q-10-22-4-44z', '#4c3a78', 3); O(c, 50, 78, 15, '#7a62b0', 3, 13);
      O(c, 39, 46, 6, '#ff3d57', 2); O(c, 61, 46, 6, '#ff3d57', 2); O(c, 39, 46, 2, '#fff'); O(c, 61, 46, 2, '#fff'); angry(c, 50, 39, 11, 7); O(c, 50, 72, 7, '#59e0ff', 2.5); P(c, 'M42 85q8-5 16 0', null, 3);
    },
    boss3(c) {
      P(c, 'M26 34L10 8l22 12zM74 34L90 8 68 20z', '#e9f7ff', 3); P(c, 'M10 96q2-42 40-42t40 42q-12-8-20 0-10-8-20 0-10-8-20 0-8-8-20 0z', '#273a8c', 3);
      P(c, 'M22 38q4-26 28-26t28 26q0 28-28 32-28-4-28-32z', '#79c9f2', 3); P(c, 'M24 26l8-18 9 11 9-17 9 17 9-11 8 18z', '#ffd45e', 3); O(c, 50, 12, 3.5, '#ff3d57', 2);
      P(c, 'M32 38l14 5-10 6zM68 38l-14 5 10 6z', '#fff', 2.5); eyes(c, 50, 44, 10, 2.5, '#d3202f'); P(c, 'M36 56q14-6 28 0l-4 7-4-4-6 5-6-5-4 4z', '#fff', 2.5);
      P(c, 'M34 64l6 14 10 14 10-14 6-14q-16 10-32 0z', '#e9f7ff', 3);
    },
    // こうげき・ひろうもの
    star(c) { star(c, 50, 52, 46, '#ffe27a', 6); star(c, 50, 52, 22, '#fff', 0); },
    candy(c) { P(c, 'M34 92V40q0-22 20-22t20 20', null, 26); P(c, 'M34 92V40q0-22 20-22t20 20', null, 17, '#fff'); c.lineCap = 'butt'; c.setLineDash([13, 13]); P(c, 'M34 92V40q0-22 20-22t20 20', null, 17, '#e8333f'); c.setLineDash([]); c.lineCap = 'round'; },
    snow(c) { O(c, 50, 50, 42, '#fff', 6); O(c, 60, 60, 24, '#cfeaff'); O(c, 38, 36, 9, '#fff'); },
    bell(c) { O(c, 50, 84, 10, '#c98a12', 5); P(c, 'M50 10q30 4 30 40 0 18 10 30H10q10-12 10-30 0-36 30-40z', '#ffd45e', 6); P(c, 'M36 28q-7 10-6 26', null, 6, '#fff3b8'); P(c, 'M34 12q16 14 32 0', null, 9, '#e8333f'); },
    bomb(c) { gift(c, 50, 58, 34, '#2f8f57', '#ff4d5e'); },
    beam(c) { [['#7dffcf', 20], ['#7ad3ff', 40], ['#c79bff', 60]].forEach(([k, x]) => P(c, `M${x} 94Q${x - 10} 50 ${x + 6} 6h16q-16 44-6 88z`, k, 4)); },
    deer(c) {
      P(c, 'M36 30Q20 26 18 6M27 20l-14 2M64 30q16-4 18-24M73 20l14 2', null, 9); P(c, 'M36 30Q20 26 18 6M27 20l-14 2M64 30q16-4 18-24M73 20l14 2', null, 4.5, '#e0a75f');
      P(c, 'M32 44l-20-6 12 16zM68 44l20-6-12 16z', '#b97a45', 4); P(c, 'M30 36q20-12 40 0 6 24-6 44-6 12-14 12t-14-12q-12-20-6-44z', '#b97a45', 4); O(c, 50, 74, 16, '#e8b985', 0, 14); eyes(c, 50, 50, 10, 4); O(c, 50, 68, 8, '#ff3d4d', 3); O(c, 47, 65, 2.5, '#fff');
    },
    cookie(c) { O(c, 50, 50, 41, '#d9984f', 6); [[34, 36], [62, 32], [50, 54], [30, 62], [68, 66]].forEach(([x, y]) => O(c, x, y, 6, '#6b3a1e')); },
    cocoa(c) { P(c, 'M70 40q22 0 20 18T68 76', null, 9); P(c, 'M18 34h56v36q0 20-20 20H38q-20 0-20-20z', '#e8333f', 5); O(c, 46, 34, 28, '#7b4526', 5, 9); O(c, 38, 32, 8, '#fff', 3); O(c, 54, 33, 7, '#fff', 3); },
    scarf(c) { P(c, 'M14 34q36 22 72 0l2 20q-38 22-76 0z', '#2f8f57', 5); P(c, 'M58 54l22-4 6 42H64z', '#3aae6b', 5); P(c, 'M62 70l20-3M63 82l21-3', null, 5, '#fff'); },
    sock(c) { P(c, 'M36 24h32v34q0 34-34 34-20 0-20-16 0-14 22-16z', '#e8333f', 5); P(c, 'M30 10h44v18H30z', '#fff', 5); star(c, 30, 74, 8, '#ffd45e', 0); },
    milk(c) { P(c, 'M26 10h48l-6 82H32z', '#eaf6ff', 5); P(c, 'M29 32h42l-4 56H33z', '#fff', 0); ART.heart(c, 50, 62, 15, 3); },
    clover(c) { P(c, 'M52 54q2 22 16 38', null, 10); P(c, 'M52 54q2 22 16 38', null, 5, '#2f8f57'); for (const r of [0, 1, 2, 3]) { c.save(); c.translate(50, 46); c.rotate(r * Math.PI / 2 + Math.PI / 4); P(c, 'M0 0Q-26-14-19-31-10-42 0-30 10-42 19-31 26-14 0 0z', '#4cc274', 5); P(c, 'M0-6v-16', null, 3, '#a8f0a0'); c.restore(); } },
    hammer(c) { c.save(); c.translate(50, 50); c.rotate(.6); P(c, 'M-6-6h12v50H-6z', '#a86b3b', 5); P(c, 'M-34-36h68v30h-68z', '#ffd45e', 5); P(c, 'M-26-30h40', null, 5, '#fff6cf'); P(c, 'M-20-36v30M20-36v30', null, 4, '#c98a12'); c.restore(); star(c, 80, 74, 12, '#fff', 4); },
    lens(c) { P(c, 'M62 62L88 88', null, 20); P(c, 'M62 62L88 88', null, 11, '#a86b3b'); O(c, 42, 42, 34, '#ffd45e', 5); O(c, 42, 42, 25, '#bfeaff', 4); star(c, 42, 43, 15, '#ffe27a', 3); P(c, 'M24 38q3-12 13-15', null, 5, '#fff'); },
    lullaby(c) { P(c, 'M66 10Q34 14 32 46t32 40Q20 98 10 58 6 16 44 8q12-2 22 2z', '#ffe27a', 5); P(c, 'M62 66V36l24-6v28', null, 6); O(c, 55, 67, 8, '#7ad3ff', 4, 6.5); O(c, 79, 60, 8, '#7ad3ff', 4, 6.5); P(c, 'M24 54q5 5 10 0', null, 4); },
    cape(c) { P(c, 'M30 20Q10 60 14 92q12-10 24 0 12-10 24 0 12-10 24 0 4-32-16-72z', '#e8333f', 5); P(c, 'M38 34q-6 30-4 46M62 34q6 30 4 46', null, 4, '#a51f30'); P(c, 'M28 14h44v14H28z', '#fff', 5); O(c, 50, 28, 9, '#ffd45e', 4); },
    cake(c) { P(c, 'M12 90V58h76v32z', '#ffd9b8', 5); P(c, 'M12 72h76v7H12z', '#ff8fae', 0); P(c, 'M8 58q0-12 12-12h60q12 0 12 12-6 14-14 2-7 12-14 0-7 12-14 0-7 12-14 0-7 12-14 0-8 12-14-2z', '#fff', 5); for (const [x, k] of [[30, '#7dffcf'], [50, '#ffd45e'], [70, '#7ad3ff']]) { P(c, `M${x} 46V28`, null, 10); P(c, `M${x} 46V28`, null, 5, k); O(c, x, 17, 5, '#ff9b3d', 3, 8); } ART.heart(c, 50, 74, 8, 3); },
    snack(c) { ART.cookie(c); },
    // 近くの敵をなぐる、プレゼントのふくろ
    sack(c) {
      P(c, 'M40 26Q28 10 34 4q8 5 16 2 8 3 16-2 6 6-6 22z', '#e0aa6c', 4.5);
      P(c, 'M38 28Q4 52 8 76q4 20 42 20t42-20Q96 52 62 28z', '#c98d52', 5); P(c, 'M34 40q-12 12-14 26M66 40q12 12 14 26M44 36l-3 10M57 36l3 10', null, 3, '#8a5a30');
      star(c, 50, 68, 17, '#ffd45e', 4); P(c, 'M36 28q14 6 28 0', null, 11); P(c, 'M36 28q14 6 28 0', null, 6.5, '#e8333f');
    },
    // 合体わざ
    spin(c) { c.lineWidth = 11; c.strokeStyle = INK; c.beginPath(); c.arc(50, 50, 32, 0, 7); c.stroke(); c.lineWidth = 6; c.strokeStyle = '#ffd45e'; c.stroke(); at(c, 'sack', 50, 50, .42); for (const [x, y] of [[50, 17], [80, 66], [20, 66]]) at(c, 'deer', x, y, .36); },
    meteor(c) { P(c, 'M4 26Q30 30 50 48L42 62Q26 40 4 26zM22 4Q44 16 62 38L50 46Q42 22 22 4zM2 54q20 2 34 14l-4 10Q20 62 2 54z', '#7ad3ff', 4); star(c, 64, 64, 31, '#ffe27a', 5); star(c, 64, 64, 15, '#fff', 0); },
    hanabi(c) { for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, q = i % 2 ? 34 : 44; P(c, `M${50 + Math.cos(a) * 18} ${50 + Math.sin(a) * 18}L${50 + Math.cos(a) * q} ${50 + Math.sin(a) * q}`, null, 10); P(c, `M${50 + Math.cos(a) * 18} ${50 + Math.sin(a) * 18}L${50 + Math.cos(a) * q} ${50 + Math.sin(a) * q}`, null, 5.5, ['#ff5468', '#ffd45e', '#7dffcf'][i % 3]); } star(c, 50, 50, 21, '#fff3b8', 4); },
    parade(c) { at(c, 'deer', 30, 38, .56); at(c, 'deer', 70, 38, .56); at(c, 'candy', 50, 68, .6); },
    aurora(c) { P(c, 'M8 96Q20 50 8 4h22q10 46 0 92zM70 96q-10-46 0-92h22q-12 46 0 92z', '#7dffcf', 4); P(c, 'M17 92q8-42 2-84M81 92q-8-42-2-84', null, 5, '#c79bff'); at(c, 'bell', 50, 52, .7); },
    yuki(c) { P(c, 'M34 74q-10 14-2 24 6-8 9-6 2 6 9 8 7-2 9-8 3-2 9 6 8-10-2-24z', '#ff9b3d', 4); O(c, 50, 58, 27, '#f4fbff', 5); O(c, 50, 30, 20, '#f4fbff', 5); eyes(c, 50, 29, 8, 3.4); angry(c, 50, 24, 8, 4); P(c, 'M46 34l5 10 5-10z', '#ff8b2b', 3); P(c, 'M31 46q19 11 38 0', null, 9); P(c, 'M31 46q19 11 38 0', null, 5, '#e8333f'); P(c, 'M24 56L8 70l18 4zM76 56l16 14-18 4z', '#ef5a4c', 4); },
    ring(c) { for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4 - .6; at(c, 'candy', 50 + Math.cos(a) * 31, 50 + Math.sin(a) * 31, .4, a); } at(c, 'bell', 50, 50, .32); },
    fire(c) { P(c, 'M50 2q34 30 34 58 0 36-34 36T16 60Q16 32 50 2z', '#ff7a2e', 6); P(c, 'M50 34q18 16 18 32 0 20-18 20T32 66q0-16 18-32z', '#ffe27a', 0); },
    // 仲間
    p_fawn(c) {
      P(c, 'M34 26Q26 16 30 6M66 26q8-10 4-20', null, 8); P(c, 'M34 26Q26 16 30 6M66 26q8-10 4-20', null, 4, '#e0a75f'); P(c, 'M28 40L6 32q2 18 20 20zM72 40l22-8q-2 18-20 20z', '#c98a52', 4);
      P(c, 'M50 20q28 0 28 34 0 36-28 36T22 54q0-34 28-34z', '#c98a52', 5); O(c, 50, 70, 17, '#f0d0a8', 0, 14); eyes(c, 50, 50, 13, 5.5); O(c, 39, 48, 2, '#fff'); O(c, 65, 48, 2, '#fff'); O(c, 50, 64, 6.5, '#ff3d4d', 3); P(c, 'M44 76q6 5 12 0', null, 3); for (const [x, y] of [[40, 30], [50, 34], [60, 30]]) O(c, x, y, 2.6, '#f0d0a8');
    },
    p_yukio(c) { O(c, 50, 68, 27, '#fff', 5); O(c, 50, 36, 23, '#fff', 5); P(c, 'M26 30Q28 6 50 8t24 22q-24-9-48 0z', '#3c9c6a', 5); O(c, 50, 7, 6, '#fff', 4); eyes(c, 50, 38, 9, 4); P(c, 'M46 43h9l-4 6z', '#ff8b2b', 2.5); O(c, 34, 46, 4, '#ffb3c2'); O(c, 66, 46, 4, '#ffb3c2'); P(c, 'M30 56q20 11 40 0', null, 9); P(c, 'M30 56q20 11 40 0', null, 5, '#ffd45e'); O(c, 50, 74, 3); O(c, 50, 84, 3); },
    p_pen(c) { P(c, 'M22 52Q6 62 10 78q12-2 16-10zM78 52q16 10 12 26-12-2-16-10z', '#2c3d73', 4); P(c, 'M50 8q30 2 30 46 0 38-30 38T20 54Q20 10 50 8z', '#3a5099', 5); P(c, 'M50 30q8-10 17-2 8 10 4 34-4 24-21 24T29 62q-4-24 4-34 9-8 17 2z', '#fff', 0); eyes(c, 50, 40, 10, 4.6); O(c, 38, 38, 1.6, '#fff'); O(c, 58, 38, 1.6, '#fff'); P(c, 'M42 47h16l-8 9z', '#ffb52e', 3); O(c, 33, 52, 4, '#ffb3c2'); O(c, 67, 52, 4, '#ffb3c2'); P(c, 'M28 90h18v6H28zM54 90h18v6H54z', '#ffb52e', 3); },
    p_fairy(c) { P(c, 'M40 52Q8 24 6 46q0 18 32 18zM60 52q32-28 34-6 0 18-32 18z', '#d5f3ff', 4); P(c, 'M50 50l20 40q-20 9-40 0z', '#7dd8b8', 4); star(c, 50, 36, 32, '#ffe27a', 5); eyes(c, 50, 36, 7, 3.4); O(c, 39, 43, 3, '#ffab8f'); O(c, 61, 43, 3, '#ffab8f'); P(c, 'M46 43q4 4 8 0', null, 2.5); },
    p_ginger(c) { P(c, 'M36 52Q14 44 8 54q-2 12 24 14l-6 18q4 12 16 6l8-14 8 14q12 6 16-6l-6-18q26-2 24-14-6-10-28-2z', '#c9803f', 5); O(c, 50, 32, 25, '#c9803f', 5); P(c, 'M31 22q6-9 12-10M57 12q8 3 12 10M14 56l8 3M86 56l-8 3', null, 3.5, '#fff'); eyes(c, 50, 31, 9, 4); P(c, 'M41 40q9 8 18 0', null, 3.5, '#fff'); O(c, 50, 62, 3.6, '#ff5468', 2); O(c, 50, 73, 3.6, '#7dffcf', 2); },
    p_dragon(c) { P(c, 'M30 56Q4 36 6 58q8 0 8 10 10-4 18 4zM70 56q26-20 24 2-8 0-8 10-10-4-18 4z', '#ff9b6b', 4); P(c, 'M50 46q24 4 22 32-4 14-22 14T28 78q-2-28 22-32z', '#5cc27a', 5); O(c, 50, 74, 13, '#ffeeb0', 0, 15); P(c, 'M34 18L28 2l16 10zM66 18l6-16-16 10z', '#ffeeb0', 4); O(c, 50, 34, 26, '#5cc27a', 5, 23); eyes(c, 50, 31, 12, 5); O(c, 40, 29, 1.9, '#fff'); O(c, 64, 29, 1.9, '#fff'); O(c, 45, 43, 1.7, INK); O(c, 55, 43, 1.7, INK); P(c, 'M40 48q10 6 20 0', null, 3); O(c, 32, 42, 4, '#ffab8f'); O(c, 68, 42, 4, '#ffab8f'); },
    // 工場の道具
    t_power(c) { P(c, 'M30 92V66Q12 54 14 38q2-10 12-4l8 8V16q0-10 10-10h26q14 0 14 14v24q0 14-10 22v26z', '#e8333f', 5); P(c, 'M26 74h52v18H26z', '#fff', 5); star(c, 58, 40, 15, '#ffd45e', 3); },
    t_heart(c) { P(c, 'M10 82h66q16 0 16-16', null, 11); P(c, 'M10 82h66q16 0 16-16', null, 5, '#ffd45e'); P(c, 'M26 70v12M62 68v14', null, 6); P(c, 'M8 30q34 20 60 4 16-10 20 4l-6 32H22Q8 60 8 30z', '#9fb4c9', 5); ART.heart(c, 46, 54, 12, 3); O(c, 20, 44, 2.5, INK); O(c, 74, 42, 2.5, INK); },
    t_magnet(c) { P(c, 'M12 16h24v36q0 14 14 14t14-14V16h24v38q0 36-38 36T12 54z', '#e8333f', 5); P(c, 'M12 16h24v16H12zM64 16h24v16H64z', '#eaf6ff', 5); },
    t_dice(c) { P(c, 'M50 6l40 20v46L50 94 10 72V26z', '#a566ea', 5); P(c, 'M10 26l40 20 40-20M50 46v48', null, 5); P(c, 'M12 28l38 18v44L12 71z', '#8b4fd0', 0); P(c, 'M10 26l40 20v48', null, 5); O(c, 50, 26, 7, '#fff', 0, 4.5); [[22, 44], [38, 76], [30, 60], [62, 58], [78, 72]].forEach(([x, y]) => O(c, x, y, 5, '#fff')); },
    t_angel(c) { P(c, 'M28 52Q4 48 4 24q14 2 18 8 0-10 8-12 6 14 4 26zM72 52q24-4 24-28-14 2-18 8 0-10-8-12-6 14-4 26z', '#fff', 4); c.save(); c.translate(17, 24); c.scale(.66, .66); ART.bell(c); c.restore(); c.lineWidth = 9; c.strokeStyle = INK; c.beginPath(); c.ellipse(50, 14, 17, 6, 0, 0, 7); c.stroke(); c.lineWidth = 4; c.strokeStyle = '#ffe27a'; c.stroke(); },
    heart(c, x, y, s, lw) { x = x || 50; y = y || 54; s = s || 38; P(c, `M${x} ${y + s * .85}Q${x - s * 1.4} ${y - s * .1} ${x - s * .85} ${y - s * .65}Q${x - s * .3} ${y - s} ${x} ${y - s * .3}Q${x + s * .3} ${y - s} ${x + s * .85} ${y - s * .65}Q${x + s * 1.4} ${y - s * .1} ${x} ${y + s * .85}Z`, '#ff5468', lw || 6); },
    // 経験値の結晶: どの背景でも目立つように、後ろの光と白いふちをつける
    gem(c) { jewel(c, '#12b8ff', '#b8f1ff', '#0a6fd6', 'rgba(120,230,255,.75)'); },
    gem2(c) { jewel(c, '#3ddc4e', '#d4ffc4', '#12963a', 'rgba(150,255,140,.75)'); },
// 敵の弾: 黒い影・赤い光・白いふち・赤い玉。どの背景でも同じように目立つ
    shot(c) { const g = c.createRadialGradient(50, 50, 26, 50, 50, 54); g.addColorStop(0, 'rgba(255,60,100,.8)'); g.addColorStop(1, 'rgba(255,60,100,0)'); O(c, 50, 50, 54, g); O(c, 50, 50, 31, '#2a0014'); O(c, 50, 50, 28.5, '#fff'); O(c, 50, 50, 22.5, '#ff1744'); O(c, 50, 50, 9.5, '#ffe95c'); },
  };
  // ---------- お守り(木・銀・金のふくろに、しるしの絵) ----------
  const CHARM = [['#a8703f', '#f0dcb4'], ['#a9bdd6', '#5a78b8'], ['#ffc531', '#d3202f']];
  ART.charm = (c, sub) => {
    const [rank, mark] = sub.split('-'), [col, trim] = CHARM[rank];
    P(c, 'M50 24Q34 14 42 4q8-5 16 0 8 10-8 20', null, 7); P(c, 'M50 24Q34 14 42 4q8-5 16 0 8 10-8 20', null, 3.5, trim);
    P(c, 'M32 18h36l14 16v56q0 6-6 6H24q-6 0-6-6V34z', col, 5); P(c, 'M26 38v50h48V38', null, 2.4, trim); P(c, 'M30 25h40', null, 9); P(c, 'M30 25h40', null, 4.6, trim); O(c, 50, 25, 5, trim, 3);
    O(c, 50, 63, 21, '#fff8e6', 3); at(c, mark, 50, 63, mark === 'gem' ? .36 : .32);
  };
  // ガチャのくつ下(だんろにつるす)
  ART.bigsock = (c) => { P(c, 'M44 10Q40-2 50 2q8 4 2 10', null, 6); P(c, 'M44 10Q40-2 50 2q8 4 2 10', null, 3, '#ffd45e'); P(c, 'M34 22h34v34q0 38-38 38-22 0-22-17 0-15 26-19z', '#e8333f', 5); P(c, 'M9 72q10-4 16 6t-2 16Q7 90 9 72z', '#2f8f57', 0); P(c, 'M34 44h34M33 54h34', null, 4, '#fff'); P(c, 'M28 9h46v18H28z', '#fff', 5); star(c, 46, 74, 10, '#ffd45e', 3); };
  const cache = {};
  /** 絵を、画面の細かさに合わせて1度だけ描いておく。 */
  function sprite(name, size, scale, white) {
    if (name === 'santa') name += ':' + look;
    const px = Math.ceil(size * scale), [art, sub] = name.split(':'), key = name + px + (white || '');
    if (cache[key]) return cache[key];
    const k = document.createElement('canvas'); k.width = k.height = px;
    const c = k.getContext('2d'); c.lineJoin = c.lineCap = 'round'; c.setTransform(px / 108, 0, 0, px / 108, px * 4 / 108, px * 4 / 108); rich = art === 'shot' ? 0 : 1; ART[art](c, sub); rich = 0; // 敵の弾は、見やすさのためにくっきりのまま
   
    if (white) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = white === 'shadow' ? '#0b1030' : 'rgba(255,255,255,.72)'; c.fillRect(0, 0, px, px); }
    return (cache[key] = k);
  }

  const WORLDS = [
    { name: '雪の町', sky: ['#17214f', '#2f3d7a'] }, { name: 'もみの森', sky: ['#0d2b36', '#1b4f4d'] },
    { name: '氷の谷', sky: ['#123455', '#2f6f94'] }, { name: '夜の城', sky: ['#211038', '#4c1f4b'] },
    { name: 'おもちゃの国', sky: ['#13294f', '#24507a'] }, { name: 'おかしの島', sky: ['#33183f', '#6a3560'] },
    { name: '火の山', sky: ['#260f1c', '#552024'] }, { name: '星の海', sky: ['#070a24', '#1a1c54'] },
    { name: '海の底', sky: ['#062a45', '#0f5570'] }, { name: 'おばけの森', sky: ['#17162e', '#33304f'] },
    { name: 'かみなりの空', sky: ['#1b2450', '#45508c'] }, { name: '時の国', sky: ['#2a1f1c', '#574232'] },
  ];
  // ---------- 風景の部品(原点は足もとの真ん中) ----------
  const F = (c, d, col) => P(c, d, col, 0);
  const SCENE = {
    house(c, R) {
      const wall = ['#4a4576', '#574468', '#3f5180', '#5c4a5e'][Math.floor(R() * 4)], side = 'rgba(10,8,40,.35)';
      glow(c, 0, -10, 52, 'rgba(255,196,90,.16)'); O(c, 0, 2, 38, 'rgba(6,8,34,.35)', 0, 6);
      F(c, 'M-28 0V-30L0-52 28-30V0z', wall); F(c, 'M12-42L28-30V0H12z', side); for (let y = -26; y < 0; y += 6) F(c, `M-28 ${y}h56v.7h-56z`, 'rgba(255,255,255,.05)');
      F(c, 'M13-62h9v20h-9z', '#6a4a5c'); F(c, 'M11-65h13v5h-13z', '#c4d0ee');
      F(c, 'M-36-26L0-58 36-26 31-22 0-49-31-22z', '#8f9dcb'); F(c, 'M-36-26L0-58 36-26q-4 5-8 1-4 6-9-2-4 5-8-4-5 4-11-6-6 9-11 6-3 8-8 4-5 7-9 2-4 4-8-1z', '#c4d0ee');
      for (const x of [-20, 7]) { F(c, `M${x}-24h13v13h-13z`, '#e9b45a'); F(c, `M${x + 6}-24h1.4v13h-1.4zM${x}-18.5h13v1.4h-13z`, wall); F(c, `M${x - 1.5}-11h16v2.6h-16z`, '#c4d0ee'); }
      F(c, 'M-4 0v-15q4-5 9 0V0z', '#7c3040'); c.lineWidth = 2; c.strokeStyle = '#3f8f68'; c.beginPath(); c.arc(.5, -11, 2.8, 0, 7); c.stroke();
      for (let i = 0; i < 4; i++) O(c, 18 + i * 4 + R() * 3, -71 - i * 9, 4 + i * 1.6, `rgba(200,210,240,${.16 - i * .035})`);
    },
    fir(c, R) {
      const g = R() < .5 ? ['#174a48', '#1f5c54'] : ['#1b4152', '#24566a'];
      O(c, 0, 1, 20, 'rgba(4,12,24,.35)', 0, 4); F(c, 'M-3-8h6V1h-6z', '#4b3440');
      [[22, -6, 26], [17, -22, 24], [12, -37, 22]].forEach(([w, y, h]) => { F(c, `M0 ${y - h}L${w} ${y}q${-w / 3} 4 ${-w * .66} 0t${-w * .66} 0 ${-w * .68} 0z`, g[0]); F(c, `M0 ${y - h}L${-w} ${y}q${w * .4} 3 ${w * .8} 0z`, g[1]); F(c, `M0 ${y - h}l${w * .5} ${h * .5}q${-w * .25} 4 ${-w * .4}-1 ${-w * .2} 5 ${-w * .35} 0 ${-w * .15} 2 ${-w * .25} 0z`, '#a9c4d8'); });
    },
    lamp(c) { glow(c, 0, -30, 34, 'rgba(255,214,120,.34)'); F(c, 'M-1.5 0v-26h3V0zM-4 0h8v-3h-8z', '#20264d'); F(c, 'M-5-26h10l-2-10h-6z', '#ffd98a'); F(c, 'M-6-36h12l-6-6z', '#c4d0ee'); },
    cabin(c) { O(c, 0, 2, 32, 'rgba(4,12,24,.35)', 0, 5); glow(c, 0, -8, 40, 'rgba(255,190,90,.2)'); F(c, 'M-24 0v-20h48V0z', '#5a3f3d'); for (let y = -16; y < 0; y += 5) F(c, `M-24 ${y}h48v1.2h-48z`, '#432e34'); F(c, 'M-31-18L0-42 31-18l-5 3h-52z', '#a9c4d8'); F(c, 'M-5 0v-13H5V0z', '#33242c'); F(c, 'M10-14h9v8h-9zM-19-14h9v8h-9z', '#e9b45a'); },
    crystal(c, R) {
      O(c, 0, 1, 26, 'rgba(6,20,50,.3)', 0, 5); glow(c, 0, -18, 44, 'rgba(130,220,255,.16)');
      [[-14, 26, -.3], [13, 30, .26], [0, 46 + R() * 10, 0]].forEach(([x, h, a]) => { c.save(); c.translate(x, 0); c.rotate(a); F(c, `M-8 0L-9 ${-h * .72} 0 ${-h}V0z`, '#8fd0ea'); F(c, `M8 0L9 ${-h * .72} 0 ${-h}V0z`, '#4e95c2'); F(c, `M-9 ${-h * .72}L0 ${-h} 9 ${-h * .72} 0 ${-h * .62}z`, '#d3f2fb'); F(c, `M-5 ${-h * .1}V${-h * .6}h1.6V${-h * .1}z`, 'rgba(255,255,255,.5)'); c.restore(); });
    },
    peak(c) { F(c, 'M-40 4L-14-44 2-66 18-40 42 4z', '#3d7ba3'); F(c, 'M2-66L18-40 42 4H10L-2-28z', '#2b5f88'); F(c, 'M2-66L-14-44l6 5 5-6 6 9 4-7 11 3z', '#d3f2fb'); F(c, 'M-26-12l8 8-4 8h-12zM16-14l6 10-4 8z', 'rgba(255,255,255,.1)'); },
    tower(c, R) {
      const h = 58 + R() * 22; glow(c, 0, -h * .6, 56, 'rgba(255,90,140,.12)');
      F(c, `M-26 8q26 18 52 0l-10 14-9 6-7 12-8-13-9-6z`, '#2c1a45'); F(c, `M-15 10V${-h}h30V10z`, '#3e2a63'); F(c, `M4 10V${-h}h11V10z`, '#2f1f50');
      F(c, `M-19 ${-h}v-9h7v4h5v-4h6v4h6v-4h6v4h1v-4h7v9z`, '#533a7d'); F(c, `M-15 ${-h - 9}L0 ${-h - 38} 15 ${-h - 9}z`, '#7a2f5c'); F(c, `M0 ${-h - 38}v-11l10 4-10 4z`, '#d24d74');
      for (const y of [-h + 12, -h + 32]) F(c, `M-6 ${y + 10}v-8q5-7 10 0v8z`, '#ffb35c'); F(c, 'M-5 10V-4q5-7 10 0v14z', '#170d2b');
      for (let i = 0; i < 9; i++) F(c, `M${-13 + R() * 20} ${-R() * h}h6v1.2h-6z`, 'rgba(255,255,255,.1)');
    },
    cloud(c, R) { const t = R() < .5 ? ['#35204f', '#513367'] : ['#2b1a48', '#46295c']; [[-28, 6, 17], [-8, -4, 23], [17, -1, 20], [34, 8, 13]].forEach(([x, y, r]) => O(c, x, y, r, t[0])); [[-28, 1, 13], [-8, -10, 18], [17, -6, 15]].forEach(([x, y, r]) => O(c, x, y, r, t[1])); [[-12, -16, 9], [14, -12, 7]].forEach(([x, y, r]) => O(c, x, y, r, 'rgba(255,190,230,.1)')); },
    // おもちゃの国
    blocks(c, R) {
      const col = [['#8d4458', '#6b3246'], ['#3f6b96', '#2f5278'], ['#a07a3c', '#7b5c2e'], ['#3f7d62', '#2f604c']], q = Math.floor(R() * 4); O(c, 0, 2, 34, 'rgba(6,8,34,.35)', 0, 6);
      [[-26, 0, 0], [2, 0, 1], [-13, -25, 2]].forEach(([x, y, i]) => { const [a, b] = col[(q + i) % 4]; F(c, `M${x} ${y}v-24h24v24z`, a); F(c, `M${x + 24} ${y}v-24l6-5v24z`, b); F(c, `M${x} ${y - 24}l6-5h24l-6 5z`, '#c4b9a8'); F(c, `M${x + 3} ${y - 3}v-18h18v18z`, b); if (i) star(c, x + 12, y - 12, 7, '#d8cdb8', 0); else O(c, x + 12, y - 12, 5.5, '#d8cdb8'); });
    },
    toytower(c, R) {
      const h = 54 + R() * 16; O(c, 0, 2, 24, 'rgba(6,8,34,.35)', 0, 5); glow(c, 0, -h * .6, 46, 'rgba(255,214,120,.12)'); F(c, `M-15 0V${-h}h30V0z`, '#a5574f'); for (let y = 6; y < h - 8; y += 16) F(c, `M-15 ${-y}h30v-8h-30z`, '#c9b79f'); F(c, `M5 0V${-h}h10V0z`, 'rgba(10,8,40,.28)');
      F(c, `M-20 ${-h}L0 ${-h - 28} 20 ${-h}z`, '#3f6b96'); F(c, `M0 ${-h - 28}L20 ${-h}H6z`, '#2f5278'); F(c, `M-.8 ${-h - 27}v-16h1.6v16z`, '#d8cdb8'); F(c, `M0 ${-h - 43}l13 5-13 5z`, '#d0a24a'); F(c, `M-5 ${-h + 24}v-9q5-7 10 0v9z`, '#ffd98a'); F(c, 'M-6 0v-12q6-7 12 0V0z', '#5a2c36');
    },
    ball(c) { O(c, 0, 1, 17, 'rgba(6,8,34,.35)', 0, 4); O(c, 0, -16, 17, '#c9b79f'); F(c, 'M0-33q-14 14-1 34Q-17 0-17-16T0-33z', '#8d4458'); F(c, 'M4-33Q18-28 17-14 10 0 6-1 12-18 4-33z', '#3f6b96'); O(c, -6, -25, 3.5, 'rgba(255,255,255,.35)'); },
    cogs(c) { for (const [x, y, r, col] of [[-10, -20, 18, '#7d7a94'], [16, -8, 11, '#a07a3c']]) { c.save(); c.translate(x, y); for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); F(c, `M${-r * .2} ${-r * 1.25}h${r * .4}v${r * .5}h${-r * .4}z`, col); } O(c, 0, 0, r, col); O(c, 0, 0, r * .4, '#1c3358'); c.restore(); } },
    // おかしの島
    lolly(c, R) { const [a, b] = [['#b85a80', '#e0c3cf'], ['#5a8fa8', '#cfe0e0'], ['#b58a45', '#e6d8b8']][Math.floor(R() * 3)]; O(c, 0, 1, 12, 'rgba(20,6,30,.35)', 0, 3); F(c, 'M-2 0v-42h4V0z', '#cdbfc9'); O(c, 0, -52, 18, a); c.beginPath(); for (let i = 0; i < 40; i++) { const t = i * .38; c.lineTo(Math.cos(t) * i * .4, -52 + Math.sin(t) * i * .4); } c.lineWidth = 3.4; c.strokeStyle = b; c.stroke(); },
    cake(c) {
      O(c, 0, 2, 34, 'rgba(20,6,30,.35)', 0, 6); F(c, 'M-30 0v-20h60V0z', '#a8745a'); F(c, 'M-30-10h60v4h-60z', '#d9bfae'); F(c, 'M-33-20q0-7 6-7h54q6 0 6 7-4 8-8 1-4 8-9 0-4 9-9 0-4 7-8 0-4 9-9 0-4 7-8 0-4 8-9 0-4 7-8 0-4 6-8-1z', '#dcc4d4');
      F(c, 'M-19-27v-16h38v16z', '#a8745a'); F(c, 'M-22-43q0-6 6-6h32q6 0 6 6-4 7-8 1-4 7-8 0-5 8-9 0-4 6-8 0-4 6-9 0-4 5-8-1z', '#b85a80'); for (const x of [-22, 0, 22]) O(c, x, -29, 3.6, '#a8344a'); F(c, 'M-1.6-49v-12h3.2v12z', '#d9cfae'); glow(c, 0, -65, 18, 'rgba(255,214,120,.4)'); O(c, 0, -65, 2.6, '#ffd98a', 0, 4);
    },
    donut(c) { O(c, 0, 1, 24, 'rgba(20,6,30,.35)', 0, 5); O(c, 0, -14, 24, '#a8745a', 0, 17); O(c, 0, -17, 22, '#b85a80', 0, 14); O(c, 0, -17, 8, '#4c2850', 0, 5); [[-14, -20], [-8, -27], [5, -28], [15, -20], [11, -9], [-5, -7], [-16, -12]].forEach(([x, y], i) => { c.save(); c.translate(x, y); c.rotate(i); F(c, 'M-2.4-.9h4.8v1.8h-4.8z', ['#e6d8b8', '#8fc4cc', '#d8b04e'][i % 3]); c.restore(); }); },
    cotton(c, R) { O(c, 0, 1, 16, 'rgba(20,6,30,.35)', 0, 4); F(c, 'M-3 0v-24h6V0z', '#8a6250'); const t = R() < .5 ? ['#93568a', '#b277a8'] : ['#4f7391', '#7198b2']; [[-13, -30, 13], [13, -30, 13], [0, -44, 15], [0, -28, 13]].forEach(([x, y, r]) => O(c, x, y, r, t[0])); [[-13, -34, 9], [11, -34, 9], [-1, -49, 10]].forEach(([x, y, r]) => O(c, x, y, r, t[1])); },
    // 火の山
    volcano(c) { glow(c, 0, -56, 50, 'rgba(255,120,50,.32)'); F(c, 'M-44 4L-14-52h28L44 4z', '#4a2a35'); F(c, 'M3-52h11L44 4H14z', '#341c29'); O(c, 0, -52, 14, '#e8843a', 0, 4); F(c, 'M-10-51q4 12 0 24 4 6 7-2 2 22 7 30 4-16 1-26 4 4 5-4 1-12-1-22z', '#c9552c'); for (let i = 0; i < 4; i++) O(c, 4 + i * 5, -64 - i * 11, 7 + i * 3, `rgba(190,150,160,${.2 - i * .04})`); },
    rock(c, R) { O(c, 0, 1, 26, 'rgba(14,4,12,.4)', 0, 5); const h = 20 + R() * 16; F(c, `M-24 0l4-${h * .6} 12-${h * .4} 14 4 12 ${h * .4} 6 ${h * .6 - 4}z`, '#59353c'); F(c, `M6 0l0-${h - 4} 12 ${h * .4} 6 ${h * .6 - 4}z`, '#3c222c'); F(c, `M-20 -${h * .6}l12-${h * .4} 6 8-10 6z`, 'rgba(255,170,120,.2)'); P(c, `M-10 0l4-9-4-6`, null, 1.8, '#d8662f'); },
    vent(c, R) { glow(c, 0, -6, 34, 'rgba(255,130,60,.25)'); F(c, 'M-20 2l10-16h20l10 16z', '#4a2a35'); O(c, 0, -14, 10, '#d8662f', 0, 3); F(c, `M-7-14q-3-14 4-22 0 7 4 8 1-9 ${3 + R() * 3}-13 8 14 3 27z`, '#d8762f'); F(c, 'M-3-14q-1-8 3-13 5 6 4 13z', '#e6b45e'); },
    // 星の海
    planet(c, R) { const [a, b, d] = [['#6a5aa0', '#8576bd', '#c2a35c'], ['#3f7d8c', '#5a9dab', '#9a8ac0'], ['#96566a', '#b57486', '#6f92b8']][Math.floor(R() * 3)]; glow(c, 0, -26, 52, 'rgba(170,170,255,.14)'); O(c, 0, -26, 24, a); O(c, -6, -33, 11, b, 0, 7); O(c, 8, -16, 7, b, 0, 4); c.save(); c.translate(0, -26); c.rotate(-.35); c.beginPath(); c.ellipse(0, 0, 39, 9, 0, -.35, Math.PI + .35); c.lineWidth = 4; c.strokeStyle = d; c.stroke(); c.restore(); },
    meteor(c, R) { c.save(); c.rotate(R() * 6); F(c, 'M-17-6L-8-16 7-14 17-4 13 10 0 16-14 9z', '#5b5673'); F(c, 'M7-14L17-4 13 10 0 16 6 2z', '#403c57'); O(c, -5, -4, 4, '#403c57'); O(c, 3, 6, 2.6, '#33304a'); O(c, -9, 5, 2, '#403c57'); c.restore(); },
    station(c) { glow(c, 0, -10, 44, 'rgba(120,200,255,.12)'); for (const s of [-1, 1]) { F(c, `M${s * 12}-12h${s * 7}v3h${s * -7}z`, '#8088ac'); F(c, `M${s * 19}-25h${s * 20}v29h${s * -20}z`, '#33568c'); for (let i = 1; i < 3; i++) F(c, `M${s * 19}${-25 + i * 9.6}h${s * 20}v1.4h${s * -20}z`, '#7f9ccc'); F(c, `M${s * 28}-25h${s * 1.6}v29h${s * -1.6}z`, '#7f9ccc'); } F(c, 'M-12-28q12-12 24 0v34h-24z', '#8088ac'); F(c, 'M3-33q5 1 9 5v34H3z', '#5f6688'); O(c, 0, -16, 5.5, '#ffd98a'); F(c, 'M-1-34v-12h2v12z', '#8088ac'); O(c, 0, -47, 2.4, '#d24d74'); },
    comet(c) { const g = c.createLinearGradient(0, 0, 26, -52); g.addColorStop(0, 'rgba(255,226,150,.5)'); g.addColorStop(1, 'rgba(255,226,150,0)'); F(c, 'M-7-5L26-54 7 4z', g); star(c, 0, 0, 10, '#d8b665', 0); },
    // 海の底
    coral(c, R) { const [a, b] = [['#a5566a', '#c07688'], ['#a87a45', '#c49a62'], ['#7a5a9c', '#9a7ab8']][Math.floor(R() * 3)]; O(c, 0, 1, 22, 'rgba(2,14,30,.35)', 0, 4); for (const [d, w] of [['M0 0Q-2-24 0-50M0-16Q-16-20-18-42M-1-28Q14-30 16-52M-14-28q-10-2-12-12', 8], ]) { P(c, d, null, w, a); P(c, d, null, w * .4, b); } },
    weed(c, R) { O(c, 0, 1, 16, 'rgba(2,14,30,.35)', 0, 3); for (const [x, h] of [[-9, 40], [0, 62 + R() * 14], [9, 46]]) { const d = `M${x} 0q-9 ${-h * .25} 0 ${-h * .5}t0 ${-h * .5}`; P(c, d, null, 7, '#1f6a5a'); P(c, d, null, 2.4, '#4a9a7c'); } },
    shell(c) { O(c, 0, 1, 20, 'rgba(2,14,30,.35)', 0, 4); F(c, 'M-20-6Q-22-32 0-34T20-6L6 0H-6z', '#b89aa8'); for (const x of [-12, -4, 4, 12]) P(c, `M${x * .3} -2L${x} -29`, null, 1.8, '#8a6a80'); O(c, 0, -3, 5, '#e6dcd8'); },
    wreck(c) { O(c, 0, 2, 40, 'rgba(2,14,30,.4)', 0, 6); c.save(); c.rotate(-.14); F(c, 'M-38-18h70L22 4h-46z', '#5e4538'); for (const y of [-13, -7, -1]) F(c, `M-34 ${y}h62v1.4h-62z`, '#453028'); for (const x of [-20, -4, 12]) O(c, x, -10, 3.4, '#1c2a38'); F(c, 'M-6-18v-44h4v44z', '#6e5344'); F(c, 'M-2-58q26 4 22 34l-8-5-6 7-8-6z', '#8a9a9c'); c.restore(); },
    // おばけの森
    deadtree(c, R) { O(c, 0, 1, 18, 'rgba(6,4,20,.4)', 0, 4); const d = 'M0 2Q-3-24 1-44M0-22Q-14-28-18-46M1-32Q14-36 20-56M-12-36l-10-2M14-44l10 2M1-44l-7-16M1-44l6-14'; P(c, d, null, 6, '#3a3050'); P(c, d, null, 2, '#5a4c74'); if (R() < .5) { O(c, 8, -30, 5, '#27203a'); O(c, 6.4, -31, 1.3, '#ffd98a'); O(c, 9.8, -31, 1.3, '#ffd98a'); } },
    pumpkin(c) { glow(c, 0, -14, 34, 'rgba(255,170,70,.22)'); O(c, 0, 1, 22, 'rgba(6,4,20,.4)', 0, 4); for (const [x, k] of [[-11, '#a85a30'], [11, '#a85a30'], [0, '#c06c38']]) O(c, x, -14, 11, k, 0, 15); F(c, 'M-2-28q0-7 6-8l1 4q-4 1-3 5z', '#4c7048'); F(c, 'M-11-19l7 4h-8zM11-19l-7 4h8zM-12-10q12 6 24 0-4 8-12 8t-12-8z', '#ffd98a'); },
    sign(c) { O(c, 0, 1, 14, 'rgba(6,4,20,.4)', 0, 3); F(c, 'M-2.5 0v-34h5V0z', '#4a3a48'); c.save(); c.translate(0, -30); c.rotate(-.1); F(c, 'M-20-9h34l8 8-8 8h-34z', '#6a5460'); F(c, 'M-14-3h22v1.6h-22zM-14 1h16v1.6h-16z', '#3a2c3c'); c.restore(); },
    manor(c) { glow(c, 0, -30, 56, 'rgba(180,150,255,.12)'); O(c, 0, 2, 36, 'rgba(6,4,20,.4)', 0, 6); F(c, 'M-28 0v-40h56V0z', '#40385c'); F(c, 'M8 0v-40h20V0z', '#332c4c'); F(c, 'M-34-38L-14-62h28l20 24z', '#5a4470'); F(c, 'M-10-40v-34h20v34z', '#463c66'); F(c, 'M-14-72L0-96l14 24z', '#6a4a7c'); for (const [x, y] of [[-21, -28], [12, -28], [-4, -62]]) F(c, `M${x} ${y}h9v11h-9z`, '#e0b85c'); F(c, 'M-6 0v-15q6-7 12 0V0z', '#1f1830'); },
    // かみなりの空
    puff(c, R) { const t = R() < .5 ? ['#5866a0', '#7f8dc2'] : ['#4a5890', '#6d7bb2']; [[-26, 4, 15], [-8, -5, 21], [15, -2, 18], [31, 6, 12]].forEach(([x, y, r]) => O(c, x, y, r, t[0])); [[-26, 0, 11], [-8, -11, 16], [15, -7, 13]].forEach(([x, y, r]) => O(c, x, y, r, t[1])); O(c, -12, -16, 7, 'rgba(255,255,255,.16)'); },
    balloon(c, R) { const [a, b] = [['#a5566a', '#d8c8b8'], ['#4a7fa0', '#d8d4c0'], ['#a88a45', '#a5566a']][Math.floor(R() * 3)]; F(c, 'M0-70q26 2 26 27 0 16-18 30H-8q-18-14-18-30 0-25 26-27z', a); F(c, 'M0-70q12 6 12 27 0 16-7 30H-5q-7-14-7-30 0-21 12-27z', b); P(c, 'M-7-13L-5-2M7-13L5-2', null, 1.4, '#cfc4b0'); F(c, 'M-7-3H7L5 7H-5z', '#7a5a44'); },
    drum(c) { O(c, 0, 1, 18, 'rgba(10,12,40,.3)', 0, 4); F(c, 'M-17-26h34v26h-34z', '#8d4050'); O(c, 0, 0, 17, '#8d4050', 0, 5); O(c, 0, -26, 17, '#d8d0bc', 0, 6); for (const x of [-12, -4, 4, 12]) O(c, x, -19, 1.7, '#e0b85c'); star(c, 0, -9, 6, '#e0b85c', 0); },
    // 時の国
    hourglass(c) { O(c, 0, 1, 20, 'rgba(20,10,8,.4)', 0, 4); glow(c, 0, -26, 38, 'rgba(255,214,140,.14)'); F(c, 'M-18 0v-6h36v6zM-18-50v-6h36v6z', '#8a6238'); F(c, 'M-13-50h26q0 16-10 22 10 6 10 22h-26q0-16 10-22-10-6-10-22z', '#7d98a0'); F(c, 'M-9-40H9q-2 8-9 12-7-4-9-12zM-11-6q2-10 11-13 9 3 11 13z', '#dcb868'); },
    clocktower(c, R) { const h = 62 + R() * 16; O(c, 0, 2, 24, 'rgba(20,10,8,.4)', 0, 5); glow(c, 0, -h, 48, 'rgba(255,214,140,.14)'); F(c, `M-16 0V${-h}h32V0z`, '#7a5a48'); F(c, `M5 0V${-h}h11V0z`, '#5c4238'); F(c, `M-20 ${-h}h40v-4h-40z`, '#a8845a'); F(c, `M-18 ${-h - 4}L0 ${-h - 30} 18 ${-h - 4}z`, '#3f6a70'); O(c, 0, -h + 16, 11.5, '#a8845a'); O(c, 0, -h + 16, 9, '#e6dcc0'); P(c, `M0 ${-h + 16}v-6M0 ${-h + 16}l5 3`, null, 1.7, '#3a2a28'); F(c, 'M-6 0v-14q6-6 12 0V0z', '#33221f'); F(c, `M-3 ${-h + 40}v-8q3-4 6 0v8z`, '#ffd98a'); },
    bolt(c) { glow(c, 0, 10, 40, 'rgba(255,220,130,.18)'); F(c, 'M4-22L-9 8h8l-6 26L13-2H4l7-20z', '#e3b45e'); },
  };
  /** くり返しスクロールする背景。真ん中は弾が見やすいように、すっきりさせる。 */
  function backdrop(world, W, H, scale, R) {
    const w = WORLDS[world], k = document.createElement('canvas'); k.width = Math.round(W * scale); k.height = Math.round(H * scale);
    const c = k.getContext('2d'); c.scale(scale, scale); c.lineJoin = c.lineCap = 'round';
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, w.sky[0]); g.addColorStop(.5, w.sky[1]); g.addColorStop(1, w.sky[0]); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const put = (name, x, y, s) => { const seed = Math.floor(R() * 1e6); for (const o of [-H, 0, H]) { let q = seed; const r = () => ((q = (q * 16807 + 11) % 2147483647) / 2147483647); c.save(); c.translate(x, y + o); c.scale(s, s); rich = .5; SCENE[name](c, r); rich = 0; c.restore(); } };
    const wrap = (y, f) => { for (const o of [-H, 0, H]) { c.save(); c.translate(0, y + o); f(); c.restore(); } };
    const turn = Math.PI * 2 / H, mid = (y) => W / 2 + Math.sin(y * turn * 2) * 34 + Math.sin(y * turn * 3 + 1) * 16;
    const band = (off, width, col, dash) => { c.beginPath(); for (let y = -20; y <= H + 20; y += 8) c.lineTo(mid(y) + off, y); c.lineWidth = width; c.strokeStyle = col; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); };
    // 地面のむら
    for (let i = 0; i < H / 9; i++) { const x = R() * W, r = 18 + R() * 46, a = .012 + R() * .025; wrap(R() * H, () => O(c, x, 0, r, `rgba(255,255,255,${a})`, 0, r * .34)); }
    if (world === 0) { // 雪道とそりのあと
      band(0, 84, 'rgba(190,205,255,.07)'); band(0, 66, 'rgba(190,205,255,.07)'); band(-9, 2, 'rgba(10,14,50,.3)'); band(9, 2, 'rgba(10,14,50,.3)');
      band(-40, 3, 'rgba(210,222,255,.16)', [3, 13]); band(40, 3, 'rgba(210,222,255,.16)', [3, 13]);
    } else if (world === 1) { // 川
      band(0, 74, 'rgba(170,215,220,.09)'); band(0, 58, 'rgba(8,38,58,.6)'); band(0, 40, 'rgba(30,84,104,.4)'); band(-13, 1.6, 'rgba(190,235,240,.22)', [22, 34, 8, 40]); band(9, 1.6, 'rgba(190,235,240,.18)', [12, 46, 26, 30]);
    } else if (world === 2) { // こおった湖とひび
      band(0, 170, 'rgba(120,205,235,.07)'); band(0, 140, 'rgba(120,205,235,.07)');
      for (let i = 0; i < H / 42; i++) { let x = W * .2 + R() * W * .6, d = `M${x} 0`, y = 0; for (let j = 0; j < 5; j++) { x += (R() - .5) * 46; y += 6 + R() * 18; d += `L${x} ${y}`; if (R() < .5) d += `l${(R() - .5) * 34} ${R() * 14}M${x} ${y}`; } wrap(R() * H, () => P(c, d, null, 1.3, 'rgba(210,244,255,.2)')); }
    } else if (world === 4) { // 線路
      band(0, 70, 'rgba(180,210,255,.06)'); band(0, 46, 'rgba(150,110,80,.42)', [5, 15]); for (const o of [-14, 14]) { band(o, 4, 'rgba(12,20,50,.5)'); band(o, 1.8, 'rgba(200,215,240,.4)'); }
    } else if (world === 5) { // チョコの川
      band(0, 84, 'rgba(255,215,235,.1)'); band(0, 68, 'rgba(230,190,210,.16)'); band(0, 56, 'rgba(58,28,34,.75)'); band(-10, 7, 'rgba(120,70,60,.35)', [40, 60]); band(12, 2, 'rgba(230,190,170,.22)', [22, 44, 8, 26]);
      for (let i = 0; i < H / 9; i++) { const x = R() * W, a = R() * 3, t = ['#e6a5c0', '#a5d0d8', '#e6cf98'][i % 3]; wrap(R() * H, () => { c.save(); c.translate(x, 0); c.rotate(a); c.globalAlpha = .28; F(c, 'M-3-1h6v2h-6z', t); c.restore(); }); }
    } else if (world === 6) { // とけた岩の川
      band(0, 96, 'rgba(255,110,40,.06)'); band(0, 72, 'rgba(255,110,40,.08)'); band(0, 48, 'rgba(24,8,16,.8)'); band(0, 34, 'rgba(172,62,30,.62)'); band(-7, 5, 'rgba(236,140,60,.42)', [36, 50, 12, 30]); band(9, 3, 'rgba(236,140,60,.34)', [18, 62]);
      for (let i = 0; i < H / 7; i++) { const x = R() * W, r = .7 + R() * 1.3; wrap(R() * H, () => O(c, x, 0, r, 'rgba(255,170,90,.4)')); }
    } else if (world === 7) { // 天の川
      for (const [w2, a] of [[150, .035], [110, .04], [70, .05], [34, .06]]) band(0, w2, `rgba(170,150,255,${a})`);
      for (let i = 0; i < H / 2.2; i++) { const near = R() < .5, y = R() * H, x = near ? mid(y) + (R() + R() - 1) * 70 : R() * W, r = .4 + R() * 1.1, a = .2 + R() * .5; wrap(y, () => O(c, x, 0, r, ['rgba(255,240,210,', 'rgba(200,220,255,', 'rgba(255,210,235,'][i % 3] + a + ')')); }
    } else if (world === 8) { // 海の流れとあわ
      band(0, 130, 'rgba(120,220,235,.05)'); band(0, 90, 'rgba(120,220,235,.06)'); band(-16, 2, 'rgba(190,245,250,.18)', [30, 50]); band(14, 2, 'rgba(190,245,250,.15)', [18, 66]);
      for (let i = 0; i < H / 14; i++) { const x = R() * W, r = 1.5 + R() * 4; wrap(R() * H, () => { O(c, x, 0, r, 'rgba(190,240,250,.12)'); O(c, x - r * .3, -r * .3, r * .3, 'rgba(255,255,255,.35)'); }); }
    } else if (world === 9) { // きりの小道
      band(0, 74, 'rgba(200,190,240,.05)'); band(0, 54, 'rgba(110,96,130,.3)'); band(-17, 3, 'rgba(20,14,40,.35)', [7, 19]); band(15, 3, 'rgba(20,14,40,.35)', [5, 23]); for (let i = 0; i < 10; i++) { const x = R() * W; wrap(R() * H, () => O(c, x, 0, 60, 'rgba(210,205,255,.035)', 0, 13)); }
    } else if (world === 10) { // 雲の道
      for (const [w2, a] of [[150, .04], [110, .05], [66, .06]]) band(0, w2, `rgba(210,222,255,${a})`); for (let i = 0; i < H / 9; i++) { const x = R() * W, l = 8 + R() * 14; wrap(R() * H, () => P(c, `M${x} 0l-3 ${l}`, null, 1.1, 'rgba(200,220,255,.2)')); }
    } else if (world === 11) { // 歯車の道
      band(0, 78, 'rgba(255,214,150,.06)'); band(0, 60, 'rgba(110,80,56,.5)'); band(0, 60, 'rgba(40,24,18,.3)', [2, 22]); band(-31, 2, 'rgba(230,190,110,.35)'); band(31, 2, 'rgba(230,190,110,.35)');
      for (let i = 0; i < 9; i++) { const x = R() * W, r = 16 + R() * 26; wrap(R() * H, () => { c.save(); c.translate(x, 0); c.globalAlpha = .1; c.beginPath(); c.arc(0, 0, r, 0, 7); c.lineWidth = r * .3; c.strokeStyle = '#e6be6e'; c.stroke(); c.setLineDash([r * .3, r * .328]); c.lineWidth = r * .3; c.beginPath(); c.arc(0, 0, r * 1.2, 0, 7); c.stroke(); c.setLineDash([]); c.restore(); }); }
    } else { // 星と月
      for (let i = 0; i < H / 5; i++) { const x = R() * W, r = .5 + R() * 1.1, a = .2 + R() * .5; wrap(R() * H, () => O(c, x, 0, r, `rgba(255,235,255,${a})`)); }
      wrap(H * .42, () => { glow(c, 250, 0, 95, 'rgba(255,120,150,.2)'); O(c, 250, 0, 34, '#a5506e'); O(c, 241, -9, 7, 'rgba(70,20,60,.25)'); O(c, 262, 8, 9, 'rgba(70,20,60,.25)'); O(c, 256, -17, 4, 'rgba(70,20,60,.25)'); });
    }
    // 両わきに、奥から手前の順で置く
    const kinds = [['house', 'house', 'fir', 'lamp', 'fir'], ['fir', 'fir', 'fir', 'cabin', 'fir', 'fir'], ['crystal', 'peak', 'crystal', 'fir'], ['cloud', 'tower', 'cloud', 'cloud', 'bolt'], ['blocks', 'toytower', 'ball', 'cogs', 'blocks', 'fir'], ['lolly', 'cake', 'cotton', 'donut', 'cotton', 'lolly'], ['rock', 'volcano', 'rock', 'vent', 'rock'], ['meteor', 'planet', 'meteor', 'station', 'comet', 'meteor'], ['coral', 'weed', 'coral', 'shell', 'weed', 'wreck'], ['deadtree', 'pumpkin', 'deadtree', 'sign', 'manor', 'deadtree'], ['puff', 'puff', 'balloon', 'bolt', 'puff', 'drum'], ['clocktower', 'cogs', 'hourglass', 'cogs', 'clocktower', 'lamp']][world], step = [27, 17, 27, 31, 30, 27, 27, 38, 25, 27, 29, 31][world], n = Math.round(H / step), all = [];
    for (let i = 0; i < n; i++) { const kind = kinds[Math.floor(R() * kinds.length)], left = i % 2, deep = R(); all.push([kind, left ? -6 + deep * 78 : W + 6 - deep * 78, i * H / n + R() * 12, kind === 'fir' ? .6 + R() * .55 : .72 + R() * .38]); }
    all.sort((a, b) => a[2] - b[2]).forEach((o) => put(...o));
    // まわりを少し暗くして、弾と敵を見やすくする
    c.fillStyle = w.sky[0]; c.globalAlpha = .26; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
    return k;
  }
  /** 手前を速く流れる、うすい雲。奥行きを出す。 */
  function mist(W, H, scale, R) {
    const k = document.createElement('canvas'); k.width = Math.round(W * scale); k.height = Math.round(H * scale); const c = k.getContext('2d'); c.scale(scale, scale);
    for (let i = 0; i < 9; i++) { const x = R() * W, y = R() * H, s = 40 + R() * 60; for (let j = 0; j < 6; j++) { const dx = (R() - .5) * s * 2.4, dy = (R() - .5) * 18, r = s * (.4 + R() * .5); for (const o of [-H, 0, H]) glow(c, x + dx, y + dy + o, r, 'rgba(215,228,255,.05)'); } }
    return k;
  }
  /** サンタの工場の中。 */
  function workshop(W, H, scale) {
    const k = document.createElement('canvas'); k.width = Math.round(W * scale); k.height = Math.round(H * scale); const c = k.getContext('2d'); c.scale(scale, scale); c.lineJoin = c.lineCap = 'round';
    const r = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); }, at = (name, x, y, s) => { c.save(); c.translate(x, y); c.scale(s / 100, s / 100); rich = 1; ART[name](c); rich = 0; c.restore(); }, floor = H - 34;
    r(0, 0, W, H, '#4a2f33'); for (let x = 0; x < W; x += 30) { r(x, 0, 1.6, floor, '#38232a'); r(x + 3, 0, 1, floor, 'rgba(255,220,180,.05)'); } r(0, floor, W, 34, '#6b4637'); for (let y = floor; y < H; y += 11) r(0, y, W, 1.4, '#4f3229'); r(0, floor - 5, W, 5, '#2f1d24');
    // まど
    r(22, 52, 92, 78, '#2b1a20'); r(28, 58, 80, 66, '#1d2a60'); O(c, 88, 74, 9, '#f6ecc0'); O(c, 84, 71, 8, '#1d2a60'); F(c, 'M28 124v-14q18-12 40-3 20-10 40 2v15z', '#c4d0ee'); c.save(); c.translate(48, 116); c.scale(.6, .6); SCENE.fir(c, () => .3); c.restore(); for (let i = 0; i < 14; i++) O(c, 32 + (i * 29) % 73, 62 + (i * 17) % 43, 1.2, '#fff'); r(66, 58, 4, 66, '#2b1a20'); r(28, 88, 80, 4, '#2b1a20'); r(16, 128, 104, 7, '#8a5a40');
    // たな
    for (const y of [82, 130]) { r(236, y, 112, 6, '#8a5a40'); r(236, y + 6, 112, 3, '#2b1a20'); }
    at('nut', 240, 52, 30); at('bomb', 274, 53, 29); at('snowman', 310, 50, 32); at('box', 242, 102, 28); at('rocket', 278, 101, 29); at('candy', 312, 100, 29);
    // だんろ
    r(136, 74, 84, floor - 74, '#7a3b3b'); for (let y = 78, i = 0; y < floor; y += 10, i++) for (let x = 136 + (i % 2) * 9; x < 218; x += 19) r(x, y, Math.min(17, 220 - x), 8, i % 3 ? '#8d4744' : '#9a5049'); r(128, 66, 100, 10, '#8a5a40'); F(c, `M152 ${floor}v-38q26-24 52 0v38z`, '#1c1016'); glow(c, 178, floor - 10, 70, 'rgba(255,150,50,.4)'); F(c, `M160 ${floor}q-2-18 8-24 0 8 6 8 0-14 8-22 2 12 8 16 4-4 3-9 10 12 4 31z`, '#ff8b2b'); F(c, `M169 ${floor}q0-12 9-19 8 8 9 19z`, '#ffe27a');
    for (const x of [140, 194]) at('sock', x, 74, 22);
    // でんしょく
    c.beginPath(); for (let i = 0; i <= 4; i++) { const x = i * 90; if (!i) c.moveTo(0, 16); else c.quadraticCurveTo(x - 45, 46, x, 16); } c.lineWidth = 2; c.strokeStyle = '#1c2a22'; c.stroke();
    for (let i = 0; i < 16; i++) { const u = (i % 4 + .5) / 4, x = Math.floor(i / 4) * 90 + u * 90, y = 16 + 60 * u * (1 - u), col = ['#ff5468', '#ffd45e', '#7dffcf', '#7ad3ff'][i % 4]; glow(c, x, y + 4, 13, 'rgba(255,230,160,.2)'); O(c, x, y + 4, 3.4, col, 1.4); }
    const g = c.createLinearGradient(0, H - 60, 0, H); g.addColorStop(0, 'rgba(20,28,69,0)'); g.addColorStop(1, '#141c45'); c.fillStyle = g; c.fillRect(0, H - 60, W, 60);
    return k;
  }
  window.Art = { SUITS, SLEDS, setLook: (a, b) => { look = a + '/' + b; }, sprite, workshop, backdrop, mist, WORLDS };
})();
