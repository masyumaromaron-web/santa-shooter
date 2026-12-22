// 絵はすべてここで描く(画像ファイルは使わない)。座標は 100×100 の枠。
(function () {
  'use strict';
  const INK = '#1a1433';
  const P = (c, d, fill, lw, stroke) => { const p = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (lw !== 0) { c.lineWidth = lw || 4; c.strokeStyle = stroke || INK; c.stroke(p); } };
  const O = (c, x, y, r, fill, lw, ry) => { c.beginPath(); c.ellipse(x, y, r, ry || r, 0, 0, 7); if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); } };
  const eyes = (c, x, y, gap, r, col) => { O(c, x - gap, y, r, col || INK); O(c, x + gap, y, r, col || INK); };
  const angry = (c, x, y, g, s) => P(c, `M${x - g - s} ${y - s}L${x - g + s} ${y}M${x + g + s} ${y - s}L${x + g - s} ${y}`, null, 4);
  function star(c, x, y, r, fill, lw) { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .48 : r; d += (i ? 'L' : 'M') + (x + Math.cos(a) * q) + ' ' + (y + Math.sin(a) * q); } P(c, d + 'Z', fill, lw); }
  function gift(c, x, y, s, box, ribbon) {
    P(c, `M${x - s} ${y - s * .6}h${s * 2}v${s * 1.5}h${-s * 2}z`, box); P(c, `M${x - s * .22} ${y - s * .6}h${s * .44}v${s * 1.5}h${-s * .44}z`, ribbon, 0);
    P(c, `M${x - s * 1.12} ${y - s * .75}h${s * 2.24}v${s * .45}h${-s * 2.24}z`, box); P(c, `M${x - s * .22} ${y - s * .75}h${s * .44}v${s * .45}h${-s * .44}z`, ribbon, 0);
    P(c, `M${x} ${y - s * .75}q${-s * .9} ${-s * .75} ${-s * .75} ${-s * .1}q${s * .3} ${s * .2} ${s * .75} ${s * .1}q${s * .9} ${-s * .75} ${s * .75} ${-s * .1}q${-s * .3} ${s * .2} ${-s * .75} ${s * .1}`, ribbon, 3);
  }
  const ART = {
    santa(c) {
      P(c, 'M10 66q-7 18 6 24M90 66q7 18-6 24', null, 10); P(c, 'M10 66q-7 18 6 24M90 66q7 18-6 24', null, 5, '#ffd45e');
      O(c, 26, 42, 17, '#b98350', 4); O(c, 74, 44, 14, '#b98350', 4);
      P(c, 'M29 34C28 14 44 4 60 8c14 3 20 14 21 24l-9-6 1 12z', '#e8333f');
      O(c, 81, 33, 7, '#fff', 4);
      O(c, 50, 44, 20, '#ffd9b8', 4);
      P(c, 'M29 46c-6 22 8 34 21 34s27-12 21-34c-3 8-9 8-12 6-4 5-14 5-18 0-3 2-9 2-12-6z', '#fff');
      P(c, 'M28 30q22-10 44 0 6 3 3 8-2 4-7 2-18-7-36 0-5 2-7-2-3-5 3-8z', '#fff');
      eyes(c, 50, 45, 8, 3.2); O(c, 50, 51, 4.5, '#ff9c86', 0); O(c, 36, 51, 3.5, '#ffb3a1', 0); O(c, 64, 51, 3.5, '#ffb3a1', 0);
      P(c, 'M12 62q38 13 76 0 3 34-38 34T12 62z', '#d3202f'); P(c, 'M12 62q38 13 76 0', null, 9); P(c, 'M12 62q38 13 76 0', null, 4.5, '#ffd45e');
      star(c, 50, 83, 9, '#ffd45e', 3); O(c, 28, 66, 7, '#2f8f57', 4); O(c, 72, 66, 7, '#2f8f57', 4);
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
    snack(c) { ART.cookie(c); },
    // 工場の道具
    t_power(c) { P(c, 'M30 92V66Q12 54 14 38q2-10 12-4l8 8V16q0-10 10-10h26q14 0 14 14v24q0 14-10 22v26z', '#e8333f', 5); P(c, 'M26 74h52v18H26z', '#fff', 5); star(c, 58, 40, 15, '#ffd45e', 3); },
    t_heart(c) { P(c, 'M10 82h66q16 0 16-16', null, 11); P(c, 'M10 82h66q16 0 16-16', null, 5, '#ffd45e'); P(c, 'M26 70v12M62 68v14', null, 6); P(c, 'M8 30q34 20 60 4 16-10 20 4l-6 32H22Q8 60 8 30z', '#9fb4c9', 5); ART.heart(c, 46, 54, 12, 3); O(c, 20, 44, 2.5, INK); O(c, 74, 42, 2.5, INK); },
    t_magnet(c) { P(c, 'M12 16h24v36q0 14 14 14t14-14V16h24v38q0 36-38 36T12 54z', '#e8333f', 5); P(c, 'M12 16h24v16H12zM64 16h24v16H64z', '#eaf6ff', 5); },
    t_dice(c) { P(c, 'M50 6l40 20v46L50 94 10 72V26z', '#a566ea', 5); P(c, 'M10 26l40 20 40-20M50 46v48', null, 5); P(c, 'M12 28l38 18v44L12 71z', '#8b4fd0', 0); P(c, 'M10 26l40 20v48', null, 5); O(c, 50, 26, 7, '#fff', 0, 4.5); [[22, 44], [38, 76], [30, 60], [62, 58], [78, 72]].forEach(([x, y]) => O(c, x, y, 5, '#fff')); },
    t_bag(c) { P(c, 'M34 26q0-18 16-18t16 18', null, 7); P(c, 'M14 26h72v62q0 6-6 6H20q-6 0-6-6z', '#b98350', 5); P(c, 'M12 26h76v24q-38 16-76 0z', '#8a5a34', 5); P(c, 'M42 48h16v18H42z', '#ffd45e', 4); },
    t_angel(c) { P(c, 'M28 52Q4 48 4 24q14 2 18 8 0-10 8-12 6 14 4 26zM72 52q24-4 24-28-14 2-18 8 0-10-8-12-6 14-4 26z', '#fff', 4); c.save(); c.translate(17, 24); c.scale(.66, .66); ART.bell(c); c.restore(); c.lineWidth = 9; c.strokeStyle = INK; c.beginPath(); c.ellipse(50, 14, 17, 6, 0, 0, 7); c.stroke(); c.lineWidth = 4; c.strokeStyle = '#ffe27a'; c.stroke(); },
    heart(c, x, y, s, lw) { x = x || 50; y = y || 54; s = s || 38; P(c, `M${x} ${y + s * .85}Q${x - s * 1.4} ${y - s * .1} ${x - s * .85} ${y - s * .65}Q${x - s * .3} ${y - s} ${x} ${y - s * .3}Q${x + s * .3} ${y - s} ${x + s * .85} ${y - s * .65}Q${x + s * 1.4} ${y - s * .1} ${x} ${y + s * .85}Z`, '#ff5468', lw || 6); },
    gem(c) { P(c, 'M50 8l32 30-32 54L18 38z', '#6be0ff', 7); P(c, 'M50 8L38 38l12 54M18 38h20L50 8M38 38h24', null, 4, '#d9f8ff'); },
    gem2(c) { P(c, 'M50 8l32 30-32 54L18 38z', '#8df06a', 7); P(c, 'M50 8L38 38l12 54M18 38h20L50 8M38 38h24', null, 4, '#e6ffd9'); },
    shot(c) { O(c, 50, 50, 44, '#fff', 0); O(c, 50, 50, 38, '#ff2f7d', 9); O(c, 50, 50, 19, '#fff'); },
  };
  const cache = {};
  /** 絵を、画面の細かさに合わせて1度だけ描いておく。 */
  function sprite(name, size, scale, white) {
    const px = Math.ceil(size * scale), key = name + px + (white || '');
    if (cache[key]) return cache[key];
    const k = document.createElement('canvas'); k.width = k.height = px;
    const c = k.getContext('2d'); c.lineJoin = c.lineCap = 'round'; c.setTransform(px / 108, 0, 0, px / 108, px * 4 / 108, px * 4 / 108); ART[name](c);
    if (white) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = white === 'shadow' ? '#0b1030' : 'rgba(255,255,255,.72)'; c.fillRect(0, 0, px, px); }
    return (cache[key] = k);
  }

  const WORLDS = [
    { name: '雪の町', sky: ['#17214f', '#2f3d7a'] }, { name: 'もみの森', sky: ['#0d2b36', '#1b4f4d'] },
    { name: '氷の谷', sky: ['#123455', '#2f6f94'] }, { name: '夜の城', sky: ['#211038', '#4c1f4b'] },
  ];
  // ---------- 風景の部品(原点は足もとの真ん中) ----------
  const glow = (c, x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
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
    bolt(c) { glow(c, 0, 10, 40, 'rgba(255,220,130,.18)'); F(c, 'M4-22L-9 8h8l-6 26L13-2H4l7-20z', '#e3b45e'); },
  };
  /** くり返しスクロールする背景。真ん中は弾が見やすいように、すっきりさせる。 */
  function backdrop(world, W, H, scale, R) {
    const w = WORLDS[world], k = document.createElement('canvas'); k.width = Math.round(W * scale); k.height = Math.round(H * scale);
    const c = k.getContext('2d'); c.scale(scale, scale); c.lineJoin = c.lineCap = 'round';
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, w.sky[0]); g.addColorStop(.5, w.sky[1]); g.addColorStop(1, w.sky[0]); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const put = (name, x, y, s) => { const seed = Math.floor(R() * 1e6); for (const o of [-H, 0, H]) { let q = seed; const r = () => ((q = (q * 16807 + 11) % 2147483647) / 2147483647); c.save(); c.translate(x, y + o); c.scale(s, s); SCENE[name](c, r); c.restore(); } };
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
    } else { // 星と月
      for (let i = 0; i < H / 5; i++) { const x = R() * W, r = .5 + R() * 1.1, a = .2 + R() * .5; wrap(R() * H, () => O(c, x, 0, r, `rgba(255,235,255,${a})`)); }
      wrap(H * .42, () => { glow(c, 250, 0, 95, 'rgba(255,120,150,.2)'); O(c, 250, 0, 34, '#a5506e'); O(c, 241, -9, 7, 'rgba(70,20,60,.25)'); O(c, 262, 8, 9, 'rgba(70,20,60,.25)'); O(c, 256, -17, 4, 'rgba(70,20,60,.25)'); });
    }
    // 両わきに、奥から手前の順で置く
    const kinds = [['house', 'house', 'fir', 'lamp', 'fir'], ['fir', 'fir', 'fir', 'cabin', 'fir', 'fir'], ['crystal', 'peak', 'crystal', 'fir'], ['cloud', 'tower', 'cloud', 'cloud', 'bolt']][world], step = [27, 17, 27, 31][world], n = Math.round(H / step), all = [];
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
    const r = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); }, at = (name, x, y, s) => { c.save(); c.translate(x, y); c.scale(s / 100, s / 100); ART[name](c); c.restore(); }, floor = H - 34;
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
  window.Art = { sprite, workshop, backdrop, mist, WORLDS };
})();
