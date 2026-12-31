// 音はその場で作る。曲は「ジングルベル」(1857年、著作権は切れている)。
(function () {
  'use strict';
  let ac, master, bgmOn = false, timer, pos = 0, when = 0, fast = false; const last = {};
  const on = { bgm: true, se: true };
  function wake() {
    try {
      if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createDynamicsCompressor(); master.connect(ac.destination); }
      if (ac.state !== 'running') ac.resume();
    } catch (e) { /* 音が出なくても遊べる */ }
  }
  function tone(f, at, len, type, vol, to) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len);
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.0008, at + len); o.connect(g).connect(master); o.start(at); o.stop(at + len + .02);
  }
  const SE = {
    star: [.16, (t) => tone(900, t, .05, 'triangle', .02, 600)], pop: [.05, (t) => tone(420, t, .12, 'square', .035, 90)], gem: [.05, (t) => tone(1250, t, .07, 'sine', .05, 1700)],
    sack: [.1, (t) => { tone(190, t, .2, 'triangle', .11, 620); }], blast: [.09, (t) => { tone(160, t, .22, 'sawtooth', .06, 45); }], bell: [.2, (t) => { tone(1568, t, .5, 'sine', .06); tone(2093, t, .4, 'sine', .03); }], beam: [.3, (t) => tone(520, t, .6, 'sawtooth', .025, 780)],
    ouch: [.1, (t) => { tone(330, t, .3, 'square', .1, 80); }], shield: [.1, (t) => tone(700, t, .3, 'sine', .12, 1400)], heart: [.1, (t) => { tone(784, t, .12, 'triangle', .12); tone(1175, t + .1, .2, 'triangle', .12); }],
    crit: [.09, (t) => { tone(1500, t, .09, 'square', .03, 2300); tone(260, t, .1, 'triangle', .07, 120); }],
    level: [.1, (t) => [523, 659, 784, 1046].forEach((f, i) => tone(f, t + i * .07, .18, 'triangle', .12))], pick: [.05, (t) => tone(880, t, .12, 'triangle', .12, 1320)],
    boss: [.1, (t) => [0, .3, .6].forEach((d) => tone(196, t + d, .22, 'sawtooth', .09, 150))], win: [.1, (t) => [523, 523, 659, 784, 659, 784, 1046].forEach((f, i) => tone(f, t + i * .12, .3, 'triangle', .14))],
    lose: [.1, (t) => [392, 349, 311, 262].forEach((f, i) => tone(f, t + i * .2, .3, 'triangle', .13))],
  };
  function se(name) { if (!on.se || !ac || !SE[name]) return; const t = ac.currentTime; if (t - (last[name] || -9) < SE[name][0]) return; last[name] = t; SE[name][1](t); }
  const N = { C: 523.25, D: 587.33, E: 659.25, F: 698.46, G: 783.99 }, tune = 'E2E2E4E2E2E4E2G2C3D1E8F2F2F3F1F2E2E2E1E1E2D2D2E2D4G4E2E2E4E2E2E4E2G2C3D1E8F2F2F3F1F2E2E2E1E1G2G2F2D2C8'.match(/[A-G]\d/g), bass = [130.8, 130.8, 130.8, 130.8, 174.6, 130.8, 146.8, 196, 130.8, 130.8, 130.8, 130.8, 174.6, 130.8, 196, 130.8];
  let beat = 0;
  function pump() {
    if (!ac || ac.state !== 'running') return;
    if (when < ac.currentTime) when = ac.currentTime + .05;
    while (when < ac.currentTime + .4) {
      const u = fast ? .108 : .135, m = tune[pos], len = +m[1] * u;
      tone(N[m[0]], when, Math.min(len * 1.3, .7), 'triangle', .035); tone(N[m[0]] * 2, when, .18, 'sine', .012);
      for (let i = 0; i < +m[1]; i++) { const b = beat + i; if (b % 4 === 0) tone(bass[Math.floor(b / 8) % 16] * (b % 8 ? 1.5 : 1), when + i * u, .2, 'triangle', .05); }
      beat = (beat + +m[1]) % 128; when += len; pos = (pos + 1) % tune.length; if (!pos) beat = 0;
    }
  }
  function bgm(play, quick) { fast = !!quick; bgmOn = play; clearInterval(timer); if (play && on.bgm) { timer = setInterval(pump, 120); pump(); } }
  window.Sound = { wake, se, bgm, on, refresh: () => bgm(bgmOn, fast), sleep: () => { if (ac) ac.suspend(); } };
})();
