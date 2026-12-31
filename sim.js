// 戦いの計算だけをする部分。画面も音も使わないので、Node でも動く(自動プレイで難しさを調べるため)。
(function (root) {
  'use strict';
  const W = 360, DT = 1 / 60, STAGES = 60;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  function rng(s) {
    return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // ---------- スキル(配列は Lv1〜5) ----------
  // cd: 何秒ごとか / n: 1回の数 / d: 1発の強さ / r: 大きさ
  const WEAPONS = {
    star: { name: '星のつぶて', note: 'まっすぐ飛ぶ', cd: [.2, .2, .2, .19, .17], n: [1, 2, 3, 4, 5], d: [10, 9, 9, 10, 12], r: [7, 7, 7, 7, 7] },
    candy: { name: 'キャンディブーメラン', note: '敵を通りぬけて、帰ってくる', cd: [1.2, 1.1, 1.1, 1, .9], n: [1, 2, 2, 3, 4], d: [28, 28, 40, 42, 50], r: [15, 17, 17, 19, 22] },
    snow: { name: '追いかけ雪玉', note: '敵を追いかける', cd: [.9, .9, .85, .8, .7], n: [1, 2, 2, 3, 4], d: [16, 14, 20, 20, 24], r: [30, 30, 36, 36, 44] },
    bell: { name: 'ベルの波', note: '近くに広がる波。敵のたまも消す', cd: [3.8, 3.7, 3.6, 3.4, 3.2], n: [1, 1, 1, 1, 1], d: [22, 30, 40, 52, 66], r: [46, 56, 66, 78, 95] },
    bomb: { name: 'プレゼントばくだん', note: '群れの真ん中でばくはつ', cd: [1.8, 1.8, 1.7, 1.7, 1.5], n: [1, 1, 2, 2, 3], d: [34, 50, 44, 62, 66], r: [54, 60, 62, 70, 80] },
    beam: { name: 'オーロラビーム', note: 'たて一直線に焼きつくす', cd: [2.6, 2.5, 2.4, 2.3, 2.2], n: [1, 1, 1, 1, 2], d: [9, 13, 17, 21, 18], r: [13, 14, 16, 18, 18] },
    deer: { name: 'トナカイダッシュ', note: '敵に向かって走りぬける', cd: [1.6, 1.6, 1.5, 1.5, 1.3], n: [1, 2, 2, 3, 4], d: [26, 24, 34, 36, 42], r: [18, 18, 20, 20, 24] },
    sack: { name: 'ぶんぶんふくろ', note: '近くの敵にだけ当たる。そのかわり、とても強い', cd: [.9, .85, .8, .75, .7], n: [1, 1, 1, 1, 1], d: [62, 90, 126, 170, 225], r: [84, 90, 96, 102, 110] },
  };
  // ---------- 合体わざ(配列は Lv1〜3) ----------
  // from の2つを両方 MIX_LV まで育てると選べる。もとの2つは消えて、武器のわくが1つ空く
  const MIX_LV = 4, FUSED = {
    meteor: { name: '追いかけ流れ星', from: ['star', 'snow'], note: '流れ星が敵を追いかける', cd: [.24, .22, .2], n: [5, 5, 6], d: [12, 14, 15], r: [30, 34, 36] },
    hanabi: { name: '星の花火', from: ['star', 'bomb'], note: 'ばくはつして、星が飛びちる', cd: [.8, .75, .7], n: [2, 2, 3], d: [58, 72, 70], r: [68, 71, 74] },
    parade: { name: 'トナカイ大行進', from: ['candy', 'deer'], note: '走りぬけて、またもどってくる', cd: [1.2, 1.15, 1.1], n: [4, 4, 5], d: [58, 72, 80], r: [21, 21, 22] },
    aurora: { name: 'オーロラベル', from: ['bell', 'beam'], note: '光の柱と、たまを消す大きな波', cd: [3.1, 3, 3], n: [2, 2, 2], d: [24, 28, 31], r: [16, 16, 17] },
    yuki: { name: '雪だるまロケット', from: ['snow', 'bomb'], note: '敵を追いかけて、大ばくはつ', cd: [1.1, 1.05, 1], n: [2, 2, 3], d: [86, 102, 88], r: [72, 75, 78] },
    ring: { name: 'ぐるぐるキャンディ', from: ['candy', 'bell'], note: 'まわりながら広がる。たまも少し消す', cd: [2.1, 2, 1.9], n: [6, 7, 8], d: [64, 74, 84], r: [20, 21, 23] },
    spin: { name: 'トナカイ大回転', from: ['sack', 'deer'], note: 'まわりを走り続ける。近くの敵にだけ、とても強い', cd: [2, 2, 2], n: [4, 4, 5], d: [145, 168, 162], r: [24, 25, 26] },
  };
  const spec = (id) => WEAPONS[id] || FUSED[id], maxLv = (id) => (FUSED[id] ? 3 : 5);
  const ready = (S) => Object.keys(FUSED).filter((k) => FUSED[k].from.every((q) => (S.w[q] || 0) >= MIX_LV));
  // もう合体に使ったスキルは、同じ回では出さない
  const used = (S) => Object.keys(S.w).flatMap((k) => (FUSED[k] ? FUSED[k].from : []));

  // ---------- 仲間(1ぴきだけ連れていける) ----------
  // cost: 1つ目が仲間にする時、2つ目からがレベルアップに必要なプレゼント。Lv10まで、1回の伸びは小さい
  // v: 今のレベルの数字(Lv1の値 + 1レベルの伸び)
  const pal = (name, cost, base, add, text) => ({ name, cost: [cost, ...Array.from({ length: 9 }, (_, i) => 30 + i * 10)], v: (lv) => +(base + add * (lv - 1)).toFixed(2), text });
  const PALS = {
    fawn: pal('子トナカイ', 100, 1.2, -.05, (v) => v + '秒に1つ、遠くの結晶を集める'),
    yukio: pal('小さな雪だるま', 150, 14, 1, (v) => '強さ' + v + 'の雪玉を投げる'),
    pen: pal('ペンギン', 250, 10, -.3, (v) => '近くのたまを' + v + '秒に1つ消す'),
    fairy: pal('星のようせい', 400, 60, -1.5, (v) => v + '秒ごとにハートを1つ回復'),
    ginger: pal('クッキーぼうや', 500, 1.5, .1, (v) => '10秒ごとに近くの敵を' + v + '秒止める'),
    dragon: pal('子どものりゅう', 700, 34, 2.5, (v) => '強さ' + v + 'の、つらぬく火をはく'),
  };
  const PASSIVES = {
    cookie: { name: 'クッキー', note: '全部のこうげきが20%強くなる' },
    cocoa: { name: '温かいココア', note: 'こうげきの速さが10%くらい上がる' },
    scarf: { name: '守りのマフラー', note: 'ダメージを1回防ぐ', cd: [24, 17, 11] },
    sock: { name: 'ふしぎなくつ下', note: '経験値を遠くから集める' },
    milk: { name: 'ホットミルク', note: 'ハートの上限が1つ増えて、2つ回復' },
    // val: そのレベルの数字。「今→次」で見せる
    clover: { name: '四つ葉のクローバー', note: 'クリティカル率', val: (l) => 5 + 10 * l + '%' },
    hammer: { name: '金のハンマー', note: 'クリティカルの強さ', val: (l) => +(2 + .3 * l).toFixed(1) + '倍' },
    lens: { name: 'ふしぎな虫めがね', note: 'こうげきの大きさ', val: (l) => 100 + 10 * l + '%' },
    lullaby: { name: 'のんびり子守歌', note: '敵のたまの速さ', val: (l) => 100 - 7 * l + '%' },
    cape: { name: '勇気のマント', note: 'ハートが2つ以下の時、こうげきの強さ', val: (l) => '+' + 30 * l + '%' },
    cake: { name: 'お祝いケーキ', note: '敵をたくさんたおすとハートが1つ回復。必要な数', every: [120, 90, 70], val: (l) => (l ? [120, 90, 70][l - 1] + '体' : 'なし') },
  };
  // ---------- お守り(ガチャで集めて、1つだけ付ける) ----------
  // rank: 0=木 1=銀 2=金。同じお守りが出るとレベルが上がる(Lv5まで)。効果はどれも小さい
  const CHARM_LV = 5, charm = (rank, name, add, text) => ({ rank, name, v: (lv) => +(add * lv).toFixed(2), text });
  const CHARMS = {
    magnet: charm(0, '集めるお守り', 3, (v) => '結晶を集める広さ +' + v + '%'),
    power: charm(0, '力のお守り', 1, (v) => 'こうげきの強さ +' + v + '%'),
    gift: charm(0, 'プレゼントのお守り', 2, (v) => 'もらえるプレゼント +' + v + '%'),
    mob: charm(0, 'たいじのお守り', 1.5, (v) => 'ボスではない敵へのこうげき +' + v + '%'),
    boss: charm(1, 'いどむお守り', 3, (v) => 'ボスへのこうげき +' + v + '%'),
    luck: charm(1, '幸運のお守り', 1, (v) => 'クリティカル率 +' + v + '%'),
    calm: charm(1, 'のんびりお守り', 2, (v) => '敵のたまの速さ -' + v + '%'),
    xp: charm(1, '学びのお守り', 2, (v) => '経験値 +' + v + '%'),
    guard: charm(2, '守りのお守り', .2, (v) => 'ダメージの後、守られる時間 +' + v + '秒'),
    rest: charm(2, '元気のお守り', 12, (v) => 'ボスが来る時、' + v + '%でハートが1つ回復'),
    aim: charm(2, 'ねらいのお守り', .08, (v) => 'クリティカルの強さ +' + v + '倍'),
    mix: charm(2, '合体のお守り', 3, (v) => '合体わざの強さ +' + v + '%'),
  };
  const RATE = [70, 25, 5], CEIL = 20, PULL = 40, BACK = 20; // 出る割合(%)、天井、1回のプレゼント、Lv5の物が出た時に返す数
  /** ガチャを1回引く。bag = { own: {お守り: Lv}, n: 金が出てから引いた数 } を書きかえる。CEIL 回目は必ず金。 */
  function draw(bag, rand) {
    bag.n++;
    const sure = bag.n >= CEIL, q = rand() * 100, rank = sure || q < RATE[2] ? 2 : q < RATE[2] + RATE[1] ? 1 : 0;
    let list = Object.keys(CHARMS).filter((id) => CHARMS[id].rank === rank);
    // 天井では、まだ持っていない物、次に育ちきっていない物を先に出す
    if (sure) list = [list.filter((id) => !bag.own[id]), list.filter((id) => bag.own[id] < CHARM_LV), list].find((l) => l.length);
    const id = list[Math.floor(rand() * list.length)], old = bag.own[id] || 0;
    if (rank === 2) bag.n = 0;
    bag.own[id] = Math.min(CHARM_LV, old + 1);
    return { id, rank, isNew: !old, lv: bag.own[id], back: old >= CHARM_LV ? BACK : 0 };
  }
  const luckOf = (S, id) => (S.charm && S.charm.id === id ? S.charm.v : 0);
  /** クリティカルの出やすさ(0〜1)と、何倍になるか。 */
  const critRate = (S) => .05 + .1 * (S.pas.clover || 0) + .01 * luckOf(S, 'luck'), critPower = (S) => 2 + .3 * (S.pas.hammer || 0) + luckOf(S, 'aim');
  const LABEL = { cd: '待ち時間', n: '数', d: '強さ', r: '大きさ' };
  /** 何がどれだけ変わるかを、数字で書く。 */
  function describe(id, lv) {
    if (PASSIVES[id] && PASSIVES[id].val) return PASSIVES[id].note + ' ' + PASSIVES[id].val(lv) + '→' + PASSIVES[id].val(lv + 1);
    if (PASSIVES[id]) return PASSIVES[id].note + (id === 'scarf' ? '(' + PASSIVES.scarf.cd[lv] + '秒で復活)' : '');
    const w = spec(id);
    if (!w) return 'ハートを2つ回復';
    if (!lv) return w.note;
    const out = [];
    for (const k of ['n', 'd', 'cd', 'r']) if (k === 'd' && w.d[lv] < w.d[lv - 1]) {
      // 1つ分は弱くなるが数が増えるときは、合わせた強さで見せる
      out.push('合わせた強さ ' + w.n[lv - 1] * w.d[lv - 1] + '→' + w.n[lv] * w.d[lv]);
    } else if (w[k][lv] !== w[k][lv - 1]) out.push(LABEL[k] + ' ' + w[k][lv - 1] + '→' + w[k][lv] + (k === 'cd' ? '秒' : ''));
    return out.join('、');
  }

  // ---------- 敵 ----------
  const FOES = {
    soot: { hp: 12, r: 14, gem: 1 }, bat: { hp: 15, r: 13, gem: 1 }, snowman: { hp: 42, r: 18, gem: 3 },
    rocket: { hp: 20, r: 13, gem: 1 }, box: { hp: 130, r: 24, gem: 8 }, nut: { hp: 48, r: 17, gem: 3 },
    top: { hp: 44, r: 16, gem: 3 }, jelly: { hp: 62, r: 21, gem: 3 }, drop: { hp: 14, r: 11, gem: 1 }, ember: { hp: 34, r: 15, gem: 3 }, ufo: { hp: 58, r: 18, gem: 3 },
    fish: { hp: 60, r: 18, gem: 3 }, ghost: { hp: 40, r: 17, gem: 3 }, cloud: { hp: 66, r: 20, gem: 3 }, clock: { hp: 46, r: 16, gem: 3 },
  };
  const BOSSES = [
    { name: '雪だるま大王', set: ['fan', 'rain', 'wall'] },
    { name: 'ブリキのロボット', set: ['laser', 'fan', 'ring'] },
    { name: 'あらしの黒トナカイ', set: ['spiral', 'fan', 'rockets'] },
    { name: '氷の王', set: ['wall', 'spiral', 'laser', 'ring'] },
    { name: 'ねじまき大王', set: ['cross', 'tops', 'laser'] },
    { name: 'おかしの女王', set: ['bubble', 'side', 'rain'] },
    { name: '火の山のりゅう', set: ['breath', 'ring', 'rockets', 'fan'] },
    { name: '宇宙大王', set: ['side', 'cross', 'laser', 'breath', 'spiral'] },
    { name: '海の大だこ', set: ['arms', 'bubble', 'side'] },
    { name: 'かぼちゃ大王', set: ['lantern', 'wall', 'ring'] },
    { name: 'かみなり大王', set: ['thunder', 'rain', 'spiral', 'fan'] },
    { name: '時の王', set: ['hands', 'lantern', 'thunder', 'cross', 'arms'] },
  ];
  const rank = (s) => (s <= 3 ? 0 : s <= 7 ? 1 : s <= 30 ? 2 : 3); // やさしい・ふつう・おに・大おに
  const bossOf = (s) => (s - 1) % 4 + (s > 40 ? 8 : s > 20 ? 4 : 0);
  /** 強さの数字。21と41からは新しい敵に慣れるため少しもどし、その後はゆっくり上がる。 */
  const level = (s) => (s <= 20 ? s : s <= 40 ? 17 + (s - 21) * .4 : 25 + (s - 41) * .4);
  const LENGTH = 92; // 敵の群れを出し終える目安の秒数。敵がいなくなって3秒でボスが来る

  /** 40からは弾が多く速くなりすぎるので、弾だけを弱める(敵とボスの体力はそのまま上がる)。 */
  const soft = (s) => s >= 40;

  /** ステージごとの敵の出かた。毎回同じなので、おぼえて上手になれる。 */
  function plan(stage) {
    const R = rng(stage * 7919), out = [];
    const open = ['soot', 'bat', ...(stage >= 2 ? ['snowman'] : []), ...(stage >= 3 ? ['rocket'] : []), ...(stage >= 4 ? ['nut'] : []), ...(stage >= 5 ? ['box'] : [])];
    const third = ['top', 'jelly', 'ember', 'ufo']; if (stage > 40) open.push(...third);
    const fresh = stage > 40 ? ['fish', 'ghost', 'cloud', 'clock'].slice(0, Math.ceil((stage - 40) / 5)) : third.slice(0, Math.max(0, Math.ceil((stage - 20) / 5))), lv = level(stage); // その世界の新しい敵
    let last = '';
    for (let i = 0; i < 12; i++) {
      const at = 1.5 + i * 7.4;
      let type = i === 0 ? 'soot' : i === 1 ? 'bat' : open[Math.floor(R() * open.length)];
      if (fresh.length && (i === 1 || (i > 1 && R() < .5))) type = i % 3 === 1 ? fresh[fresh.length - 1] : fresh[Math.floor(R() * fresh.length)];
      if (type === last) type = open[(open.indexOf(type) + 1) % open.length];
      last = type;
      out.push({ at, type, k: i });
      // 後ろのステージほど、別の群れが重なる
      if (R() < .35 + lv * .03) out.push({ at: at + 2.6, type: R() < .5 ? 'soot' : 'bat', k: i });
      if (stage >= 8 && i > 1 && R() < .3 + (lv - 8) * .055) out.push({ at: at + 4.4, type: ['snowman', 'rocket', 'nut'][Math.floor(R() * 3)], k: i });
    }
    return out.sort((a, b) => a.at - b.at);
  }

  // ---------- 工場(ステージが終わっても残る成長) ----------
  // cost: 次の段階に必要なプレゼント。上限があるので、強くなりすぎない
  const steps = (n, from, add) => Array.from({ length: n }, (_, i) => from + add * i);
  const SHOP = {
    power: { name: '力の手ぶくろ', cost: steps(20, 20, 5), text: (n) => 'こうげきの強さ +' + n + '%' },
    heart: { name: 'がんじょうなそり', cost: [150, 400, 800], text: (n) => 'ハート +' + n },
    magnet: { name: '磁石のベルト', cost: steps(10, 15, 10), text: (n) => '結晶を集める広さ +' + n * 5 + '%' },
    dice: { name: 'ふしぎなサイコロ', cost: [300, 600, 1000], text: (n) => 'スキルの選び直し +' + n + '回' },
    angel: { name: '復活のベル', cost: [1000], text: () => 'ハートがなくなっても、1回だけ復活' },
  };
  /** 1回遊んでもらえるプレゼントの数。負けても、倒した分はもらえる。途中でやめたら、その7割。 */
  const reward = (S) => Math.floor((S.kills / 8 + (S.state === 'win' ? 10 + Math.min(20, S.stage) * 2 + Math.max(0, S.stage - 20) * .5 : 0)) * (S.state === 'play' ? 49 : 70) / 100 * (1 + luckOf(S, 'gift') / 100));

  function create(stage, opt) {
    opt = opt || {};
    const lucky = CHARMS[opt.charm] ? { id: opt.charm, v: CHARMS[opt.charm].v(clamp(opt.charmLv || 1, 1, CHARM_LV)) } : null, extra = (id) => (lucky && lucky.id === id ? lucky.v : 0);
    const easy = !!opt.easy, H = clamp(opt.H || 640, 480, 800), up = opt.up || {}, d = level(stage), hearts = (easy ? 9 : stage >= 8 ? 4 : 5) + (up.heart || 0);
    return {
      stage, d, easy, W, H, t: 0, rand: rng(opt.seed === undefined ? (Math.random() * 1e9) | 0 : opt.seed), luck: rng(opt.seed === undefined ? (Math.random() * 1e9) | 0 : opt.seed + 977), fed: 0, plan: plan(stage), next: 0, state: 'play',
      p: { x: W / 2, y: H - 110, tx: W / 2, ty: H - 110, hp: hearts, max: hearts, inv: 1, shield: 0, shieldCd: 0 },
      foes: [], shots: [], bullets: [], gems: [], beams: [], lasers: [], ev: [],
      w: { star: 1 }, pas: {}, cd: {}, xp: 0, need: 5, lv: 1, rerolls: up.dice || 0, dice: up.dice || 0, choices: null, boss: null, hits: 0, kills: 0, free: 1, id: 1,
      tally: {}, mixed: [], pal: PALS[opt.pal] ? { id: opt.pal, v: PALS[opt.pal].v(clamp(opt.palLv || 1, 1, 10)), x: W / 2 - 34, y: H - 92, cd: 3 } : null,
      charm: lucky, power: 1 + .01 * ((up.power || 0) + extra('power')), magnet: 1 + .05 * (up.magnet || 0) + .01 * extra('magnet'), angel: up.angel || 0,
      oni: stage >= 8 ? Math.min(1, (stage - 7) / 13) : 0, // おにの強さ 0〜1
      soft: soft(stage), bulletV: (soft(stage) ? 172 + (stage - 40) * .6 : 100 + d * 4) * (easy ? .68 : 1), hpK: (1 + (d - 1) * .075 + Math.max(0, d - 7) * .05) * (easy ? .7 : 1), beamT: 0, heart: false,
    };
  }

  // ---------- スキルを選ぶ ----------
  function roll(S) {
    const own = Object.keys(S.w), up = own.filter((k) => S.w[k] < maxLv(k)), gone = used(S), mix = ready(S), pool = [];
    up.forEach((k) => pool.push([k, 3]));
    if (own.length < 4) Object.keys(WEAPONS).forEach((k) => { if (!S.w[k] && !gone.includes(k)) pool.push([k, own.length < 2 ? 3 : 1.5]); });
    Object.keys(PASSIVES).forEach((k) => { if ((S.pas[k] || 0) < 3 && (k !== 'hammer' || S.pas.clover)) pool.push([k, .6]); }); // ハンマーは、クローバーを取ってから出る
    const out = [];
    const take = (list) => {
      let sum = list.reduce((a, b) => a + b[1], 0) * S.rand();
      const hit = list.find((x) => (sum -= x[1]) <= 0) || list[list.length - 1];
      out.push(hit[0]); pool.splice(pool.indexOf(hit), 1);
    };
    // 運だけで決まらないよう、持っている武器の強化を必ず1つは出す
    const mine = pool.filter((x) => up.includes(x[0]));
    if (mine.length) take(mine);
    // 合体できる時は、必ず出す
    if (mix.length) out.push(mix[Math.floor(S.rand() * mix.length)]);
    while (out.length < 3 && pool.length) take(pool);
    if (!out.length) out.push('snack');
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(S.rand() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
    S.choices = out;
  }
  function choose(S, id) {
    if (S.state !== 'choose' || !S.choices.includes(id)) return false;
    const p = S.p;
    if (WEAPONS[id]) { S.w[id] = (S.w[id] || 0) + 1; S.cd[id] = Math.min(S.cd[id] || 0, .2); }
    else if (FUSED[id]) {
      if (S.w[id]) S.w[id]++; else { FUSED[id].from.forEach((q) => { delete S.w[q]; delete S.cd[q]; }); S.w[id] = 1; S.mixed.push(id); S.ev.push({ k: 'mix', id }); if (id === 'aurora') S.beamT = 0; }
      S.cd[id] = Math.min(S.cd[id] || 0, .2);
    }
    else if (PASSIVES[id]) S.pas[id] = (S.pas[id] || 0) + 1;
    if (id === 'milk') { p.max++; p.hp = Math.min(p.max, p.hp + 2); }
    if (id === 'snack') p.hp = Math.min(p.max, p.hp + 2);
    if (id === 'scarf') p.shield = 1;
    S.choices = null; S.state = 'play'; p.inv = Math.max(p.inv, .8);
    return true;
  }
  function reroll(S) { if (S.state !== 'choose' || !S.rerolls) return false; S.rerolls--; roll(S); return true; }

  // ---------- 敵を出す ----------
  function foe(S, type, x, y, more) {
    const f = FOES[type], hp = f.hp * S.hpK * (1 + Math.min(S.t, LENGTH) / LENGTH * 1.5);
    const e = Object.assign({ id: S.id++, type, x, y, x0: x, r: f.r, hp, max: hp, gem: f.gem, t: 0, cd: 1 + S.rand() * .6, hit: 0 }, more);
    S.foes.push(e); return e;
  }
  function wave(S, g) {
    const R = S.rand, s = S.d, big = Math.min(1, s / 14);
    if (g.type === 'soot') {
      // よこ1れつ。必ず2マス分のすき間がある
      const rows = 3 + Math.round(big * 2);
      for (let r = 0; r < rows; r++) { const gap = Math.floor(R() * 6); for (let c = 0; c < 7; c++) if (c !== gap && c !== gap + 1) foe(S, 'soot', 30 + c * 50, -20 - r * 64, { v: 62 + big * 26 }); }
    } else if (g.type === 'bat') {
      const n = 9 + Math.round(big * 7), side = R() < .5 ? -1 : 1;
      for (let i = 0; i < n; i++) foe(S, 'bat', W / 2, -20 - i * 34, { v: 84 + big * 24, a: 120 * side, w: 1.7, t: -i * .22 });
    } else if (g.type === 'snowman') {
      const n = 2 + Math.round(big * 2);
      for (let i = 0; i < n; i++) foe(S, 'snowman', W * (i + 1) / (n + 1), -20 - i * 14, { ty: 98 + (i % 2) * 52, cd: 1.6 + i * .5 });
    } else if (g.type === 'rocket') {
      const n = 3 + Math.round(big * 3);
      for (let i = 0; i < n; i++) foe(S, 'rocket', 30 + R() * (W - 60), -30, { wait: i * .75 });
    } else if (g.type === 'nut') {
      const n = 3 + Math.round(big * 2), side = R() < .5 ? -1 : 1;
      for (let i = 0; i < n; i++) foe(S, 'nut', side < 0 ? -20 - i * 62 : W + 20 + i * 62, 108 + (i % 2) * 46, { v: -side * (58 + big * 18), cd: 1.2 + i * .35 });
    } else if (g.type === 'top') {
      // かべではね返りながら下りてくる
      const n = 3 + Math.round(big * 2), side = R() < .5 ? -1 : 1;
      for (let i = 0; i < n; i++) foe(S, 'top', side < 0 ? 40 : W - 40, -20 - i * 70, { v: 66, vx: -side * 125 });
    } else if (g.type === 'jelly') {
      const n = 2 + Math.round(big * 2);
      for (let i = 0; i < n; i++) foe(S, 'jelly', W * (i + .5) / n, -24 - (i % 2) * 70, { v: 50 });
    } else if (g.type === 'ember') {
      const n = 3 + Math.round(big * 2);
      for (let i = 0; i < n; i++) foe(S, 'ember', 40 + R() * (W - 80), -20 - i * 85, { v: 78 });
    } else if (g.type === 'ufo') {
      const n = 2 + Math.round(big);
      for (let i = 0; i < n; i++) foe(S, 'ufo', W * (i + 1) / (n + 1), -20 - i * 20, { ty: 84 + i * 46, tx: W * (i + 1) / (n + 1), cd: 1.4 + i * .5 });
    } else if (g.type === 'fish') {
      const n = 2 + Math.round(big * 2);
      for (let i = 0; i < n; i++) foe(S, 'fish', W * (i + .5) / n, -24 - i * 40, { ty: 90 + (i % 2) * 64, cd: 2.4 + i * .8 });
    } else if (g.type === 'ghost') {
      const n = 4 + Math.round(big * 2);
      for (let i = 0; i < n; i++) foe(S, 'ghost', 50 + R() * (W - 100), -20 - i * 52, { v: 64, t: i * .7 });
    } else if (g.type === 'cloud') {
      for (let i = 0; i < 2; i++) foe(S, 'cloud', W * (i ? .75 : .25), -24, { ty: 78 + i * 44, tx: W * (i ? .75 : .25), cd: 1.5 + i * 1.4 });
    } else if (g.type === 'clock') {
      const n = 4 + Math.round(big * 2);
      for (let i = 0; i < n; i++) foe(S, 'clock', 34 + (i * 137 + R() * 60) % (W - 68), -20 - i * 46, { v: 46 });
    } else foe(S, 'box', 70 + R() * (W - 140), -30, { v: 30, cd: 2 });
  }

  const cap = (S) => (S.soft ? (S.boss ? 60 : 50) : S.boss ? 110 : 30 + S.d * 3);
  function shoot(S, x, y, ang, v, r) {
    if (S.bullets.length >= cap(S)) return;
    S.bullets.push({ x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, r: r || 6 });
  }
  const aim = (S, e) => Math.atan2(S.p.y - e.y, S.p.x - e.x);
  // すぐ近くや真横からは撃たない(よけられない弾を出さないため)
  const canShoot = (S, e) => e.y > 0 && e.y < S.H * .55 && Math.hypot(S.p.x - e.x, S.p.y - e.y) > 130;

  function moveFoe(S, e) {
    if (e.stop > 0) { e.stop -= DT; e.hit = Math.max(0, e.hit - DT); return; }
    e.t += DT; e.hit = Math.max(0, e.hit - DT); e.cd -= DT;
    const v = S.bulletV, slow = (S.easy ? 1.6 : 1) * (1 - S.oni * .4) * (S.soft ? 1.45 : 1);
    if (e.type === 'soot') e.y += e.v * DT;
    else if (e.type === 'bat') {
      e.y += e.v * DT; e.x = e.x0 + Math.sin(e.t * e.w) * e.a;
      if (S.oni && e.cd <= 0) { e.cd = 2.6 * slow; if (S.rand() < .25 + S.oni * .3 && canShoot(S, e)) shoot(S, e.x, e.y, aim(S, e), v * .9, 5); }
    }
    else if (e.type === 'snowman') {
      if (e.t < 9) e.y += (e.ty - e.y) * Math.min(1, DT * 2.4); else e.y += 70 * DT;
      if (e.cd <= 0 && e.t < 9) {
        e.cd = (2.5 - Math.min(.9, S.d * .045)) * slow;
        if (canShoot(S, e)) { const n = S.stage < 6 ? 1 : S.stage < 13 ? 3 : 5, a = aim(S, e); for (let i = 0; i < n; i++) shoot(S, e.x, e.y + 8, a + (i - (n - 1) / 2) * .3, v); }
      }
    } else if (e.type === 'rocket') {
      if (e.t < e.wait) return;
      const u = e.t - e.wait;
      if (u < .65) { e.y = Math.min(26, e.y + 150 * DT); e.x += clamp(S.p.x - e.x, -190 * DT, 190 * DT); e.warn = 1; } else if (u < 1.15) e.warn = 2; else { e.warn = 0; e.y += 520 * (S.easy ? .7 : 1) * DT; }
    } else if (e.type === 'nut') {
      e.x += e.v * DT;
      if (e.cd <= 0) { e.cd = (1.7 - Math.min(.8, S.d * .04)) * slow; if (e.x > 0 && e.x < W && canShoot(S, e)) shoot(S, e.x, e.y + 14, Math.PI / 2, v * 1.1); }
      if ((e.v > 0 && e.x > W + 30) || (e.v < 0 && e.x < -30)) e.gone = true;
    } else if (e.type === 'box') {
      e.y += e.v * DT;
      if (e.cd <= 0) { e.cd = 2.8 * slow; if (canShoot(S, e)) { const o = S.rand() * 6; for (let i = 0; i < 9; i++) shoot(S, e.x, e.y, o + i * Math.PI * 2 / 9, v * .8); } }
    }
    else if (e.type === 'top') { e.y += e.v * DT; if (e.y > 0) e.x += e.vx * DT; if ((e.x < 18 && e.vx < 0) || (e.x > W - 18 && e.vx > 0)) e.vx *= -1; }
    else if (e.type === 'jelly') { e.y += e.v * DT; e.x = clamp(e.x0 + Math.sin(e.t * 1.5) * 22, 22, W - 22); }
    else if (e.type === 'drop') { e.y += e.v * DT; e.vx *= .985; e.x = clamp(e.x + e.vx * DT, 12, W - 12); }
    else if (e.type === 'ember') {
      // 早く倒さないと、画面の中ほどではじける
      e.y += e.v * DT; e.warn2 = e.y > S.H * .27;
      if (e.y > S.H * .4) { e.gone = true; S.ev.push({ k: 'blast', x: e.x, y: e.y, r: 34 }); if (canShoot(S, e)) { const n = S.easy ? 5 : 8, o = S.rand() * 6; for (let i = 0; i < n; i++) shoot(S, e.x, e.y, o + i * Math.PI * 2 / n, v * .75); } }
    } else if (e.type === 'ufo') {
      // すばやく横へ動いてから、2発うつ
      if (e.t < 10) e.y += (e.ty - e.y) * Math.min(1, DT * 2.4); else e.y -= 130 * DT;
      if (e.t > 10 && e.y < -30) e.gone = true;
      e.x += (e.tx - e.x) * Math.min(1, DT * 5);
      if (e.cd <= 0 && e.t < 10) { e.cd = 1.9 * slow; if (canShoot(S, e)) { const a = aim(S, e); for (const q of [-.16, .16]) shoot(S, e.x, e.y + 8, a + q, v * 1.05, 5); } e.tx = 30 + S.rand() * (W - 60); }
    } else if (e.type === 'fish') {
      // ふくらんでから、まわりにたまを出す
      if (e.t < 11) e.y += (e.ty - e.y) * Math.min(1, DT * 2); else e.y += 80 * DT;
      e.x = clamp(e.x0 + Math.sin(e.t * .9) * 26, 22, W - 22); e.puff = e.t < 11 ? clamp(1 - e.cd / .8, 0, 1) : 0;
      if (e.cd <= 0) { e.cd = 3.2 * slow; if (e.t < 11 && canShoot(S, e)) { const n = S.easy ? 6 : 8, o = S.rand() * 6; for (let i = 0; i < n; i++) shoot(S, e.x, e.y, o + i * Math.PI * 2 / n, v * .8); } }
    } else if (e.type === 'ghost') {
      // 消えている間は、こうげきも体当たりもすりぬける
      e.y += e.v * DT; e.x = clamp(e.x0 + Math.sin(e.t * 1.2) * 46, 18, W - 18); e.fade = Math.sin(e.t * 2) > .35;
    } else if (e.type === 'cloud') {
      // サンタの上へ動いて止まり、細いかみなりを落とす
      if (e.t < 11) e.y += (e.ty - e.y) * Math.min(1, DT * 2.4); else e.y -= 120 * DT;
      if (e.t > 11 && e.y < -30) e.gone = true;
      e.hold = Math.max(0, (e.hold || 0) - DT);
      if (!e.hold && e.t < 11) e.x = clamp(e.x + clamp(S.p.x - e.x, -70 * DT, 70 * DT), 24, W - 24);
      if (e.cd <= 0 && e.t < 11 && !S.boss) { e.cd = 3.4 * slow + 1; e.hold = 1.6; S.lasers.push({ x: e.x, w: 15, t: 0, warn: S.easy ? 1.4 : 1, len: .4, bolt: true }); }
    } else if (e.type === 'clock') {
      // ゆっくり下りてきて、ベルが鳴ると急に速くなる
      const near = e.y > S.H * .2; if (near) e.ring = (e.ring || 0) + DT; e.warn2 = e.ring > 0 && e.ring < .7;
      e.y += (e.ring > .7 ? 250 * (S.easy ? .7 : 1) : e.ring > 0 ? 14 : e.v) * DT;
    }
    if (e.y > S.H + 40) e.gone = true;
  }

  // ---------- ボス ----------
  function spawnBoss(S) {
    const kind = bossOf(S.stage), hp = 4600 * S.hpK * (1 + S.d * .06) * (S.stage > 20 ? .88 : 1);
    if (luckOf(S, 'rest') && S.p.hp < S.p.max && S.luck() * 100 < luckOf(S, 'rest')) { S.p.hp++; S.ev.push({ k: 'heart' }); }
    S.bossAt = S.t; S.boss = { id: S.id++, type: 'boss', kind, name: BOSSES[kind].name, x: W / 2, y: -70, r: 44, hp, max: hp, t: 0, hit: 0, n: -1, pt: 2.2, rest: true, cd: 0, gem: 0 };
    S.foes.push(S.boss); S.ev.push({ k: 'boss' });
  }
  const PATTERN = {
    fan(S, b, q) { const n = 3 + Math.round(q * 4), a = aim(S, b); for (let i = 0; i < n; i++) shoot(S, b.x, b.y + 20, a + (i - (n - 1) / 2) * .27, S.bulletV * 1.15, 7); return 1.25 - q * .4; },
    ring(S, b, q) { const n = 12 + Math.round(q * 6), o = S.rand() * 6; for (let i = 0; i < n; i++) shoot(S, b.x, b.y, o + i * Math.PI * 2 / n, S.bulletV * .85, 6); return 1.5 - q * .4; },
    spiral(S, b, q) { b.a = (b.a || 0) + .29; const n = q > .6 ? 3 : 2; for (let i = 0; i < n; i++) shoot(S, b.x, b.y, b.a + i * Math.PI * 2 / n, S.bulletV * .8, 6); return .17 - q * .04; },
    rain(S, b, q) { shoot(S, 12 + S.rand() * (W - 24), -8, Math.PI / 2, S.bulletV * (.8 + S.rand() * .5), 6); return .24 - q * .08; },
    // かべ: 通りぬける穴は、前の穴から手がとどく所にあく
    wall(S, b, q) {
      const half = 52 - q * 10;
      b.gap = clamp((b.gap === undefined ? S.p.x : b.gap) + (S.rand() - .5) * 220, half + 8, W - half - 8);
      for (let x = 10; x < W; x += 24) if (Math.abs(x - b.gap) > half) shoot(S, x, -8, Math.PI / 2, S.bulletV, 6);
      return 1.75 - q * .3;
    },
    laser(S, b, q) {
      const lanes = 5, safe = Math.floor(S.rand() * lanes), more = q > .5 ? 3 : 2, list = [0, 1, 2, 3, 4].filter((i) => i !== safe);
      while (list.length > more) list.splice(Math.floor(S.rand() * list.length), 1);
      list.forEach((i) => S.lasers.push({ x: (i + .5) * W / lanes, w: 26, t: 0, warn: S.easy ? 1.5 : 1.1, len: .55 }));
      return 2.1 - q * .3;
    },
    rockets(S, b, q) { for (let i = 0; i < 2 + Math.round(q * 2); i++) foe(S, 'rocket', 30 + S.rand() * (W - 60), -30, { wait: i * .7, hp: 40, gem: 0 }); return 4; },
    // 風車: まわる向きが、とちゅうで逆になる
    cross(S, b, q) { b.turn = (b.turn || 0) + 1; b.a = (b.a || 0) + (b.turn % 16 < 8 ? .17 : -.17); const n = 6 + Math.round(q * 3); for (let i = 0; i < n; i++) shoot(S, b.x, b.y, b.a + i * Math.PI * 2 / n, S.bulletV * .85, 6); return .5 - q * .1; },
    tops(S, b, q) { const n = q > .6 ? 3 : 2; for (let i = 0; i < n; i++) foe(S, 'top', i % 2 ? W - 30 : 30, -20 - i * 60, { v: 105, vx: i % 2 ? -130 : 130, hp: 90, gem: 0 }); PATTERN.fan(S, b, q * .4); return 2.8; },
    bubble(S, b, q) { const n = q > .55 ? 4 : 3, a = aim(S, b); for (let i = 0; i < n; i++) shoot(S, b.x, b.y + 20, a + (i - (n - 1) / 2) * .42, S.bulletV * .8, 13); return 1.05 - q * .25; },
    // 横からのかべ: サンタから遠いほうの横から来る
    side(S, b, q) {
      const half = 56 - q * 8, left = S.p.x > W / 2;
      b.gap = clamp((b.gap === undefined ? S.p.y : b.gap) + (S.rand() - .5) * 200, 260, S.H - 34 - half);
      for (let y = 210; y < S.H; y += 25) if (Math.abs(y - b.gap) > half) shoot(S, left ? -8 : W + 8, y, left ? 0 : Math.PI, S.bulletV * .85, 6);
      return 2 - q * .3;
    },
    // 8本のうで: ゆれながら広がる
    arms(S, b, q) { b.sw = (b.sw || 0) + .32; const o = Math.sin(b.sw) * .5; for (let i = 0; i < 8; i++) shoot(S, b.x, b.y, o + i * Math.PI / 4, S.bulletV * .85, 6); return .5 - q * .12; },
    // ちょうちん: 大きなたまが、とちゅうで6つに分かれる
    lantern(S, b, q) { const n = q > .6 ? 3 : 2, a = aim(S, b); for (let i = 0; i < n; i++) { shoot(S, b.x, b.y + 20, a + (i - (n - 1) / 2) * .7, S.bulletV * .8, 12); const o = S.bullets[S.bullets.length - 1]; if (o && o.r === 12) o.split = .95; } return 1.6 - q * .35; },
    // かみなり: 1つおきに落ちるので、いつもとなりへにげられる
    thunder(S, b) { b.lane = b.lane === undefined || b.lane > 4 ? 0 : b.lane; if (!b.lane) b.flip = !b.flip; const at = [0, 2, 4, 1, 3][b.lane], i = b.flip ? at : 4 - at; b.lane++; S.lasers.push({ x: (i + .5) * W / 5, w: 25, t: 0, warn: S.easy ? 1.4 : 1, len: .35, bolt: true }); return b.lane > 4 ? 1.1 : .55; },
    // 時計のはり: 長いはりと短いはりが、ぐるぐるまわる
    hands(S, b, q) { b.hand = (b.hand || 0) + .2; for (const v of [.7, .85, 1]) shoot(S, b.x, b.y, b.hand, S.bulletV * v, 6); for (const v of [.7, .85]) shoot(S, b.x, b.y, -b.hand * .6 + 2, S.bulletV * v, 6); return .3 - q * .05; },
    // 火のいき: 左右にふりながら、はき続ける
    breath(S, b, q) { b.sw = (b.sw || 0) + .13; shoot(S, b.x, b.y + 26, Math.PI / 2 + Math.sin(b.sw) * .85, S.bulletV * 1.2, 7); return .13 - q * .02; },
  };
  function moveBoss(S, b) {
    b.t += DT; b.hit = Math.max(0, b.hit - DT);
    if (b.y < 150) b.y += Math.min(150 - b.y + .1, 100 * DT);
    b.x = W / 2 + Math.sin(b.t * .7) * 82 * Math.min(1, b.t / 4);
    b.pt -= DT; b.cd -= DT;
    const angry = b.hp < b.max / 2;
    if (angry && !b.angry) { b.angry = true; S.ev.push({ k: 'angry' }); }
    if (b.pt <= 0) {
      b.rest = !b.rest; b.gap = undefined;
      if (b.rest) b.pt = S.easy ? 2 : 1.3; else { b.n++; b.pt = 6; b.cd = 0; }
    }
    if (!b.rest && b.cd <= 0) {
      const set = BOSSES[b.kind].set, q = clamp((S.d - 1) / 19 * .85 + (angry ? .2 : 0) - (S.easy ? .3 : 0) - (S.soft ? .25 : 0), 0, 1);
      b.pattern = set[b.n % set.length];
      b.cd = PATTERN[b.pattern](S, b, q) * (S.easy ? 1.35 : 1) * (S.soft ? 1.4 : 1);
    }
    // おにのボスは、休みの間も、怒ってからも、軽い攻撃を重ねてくる
    if (S.oni && b.t > 3) {
      b.cd2 = (b.cd2 || 0) - DT;
      if (b.cd2 <= 0) {
        const wide = !b.rest && (b.pattern === 'wall' || b.pattern === 'laser' || b.pattern === 'thunder');
        b.cd2 = wide ? 1.4 : (1.5 - S.oni * .6) * (S.easy ? 1.6 : 1) * (S.soft ? 1.6 : 1);
        if (!wide) { const n = angry ? 3 : 2, a = aim(S, b); for (const side of [-34, 34]) for (let i = 0; i < n; i++) shoot(S, b.x + side, b.y + 10, a + (i - (n - 1) / 2) * .34 + (side < 0 ? .12 : -.12), S.bulletV * (1 + i * .06), 5); }
      }
    }
  }

  // ---------- こうげき ----------
  function hurt(S, e, d) {
    if (e.gone || e.y < -10 || (e.type === 'drop' && e.t < .15) || e.fade) return;
    d *= 1 + .01 * (luckOf(S, e.type === 'boss' ? 'boss' : 'mob') + (FUSED[S.src] || S.src === 'spark' ? luckOf(S, 'mix') : 0));
    d *= S.power * (S.p.hp <= 2 ? 1 + .3 * (S.pas.cape || 0) : 1);
    const crit = S.luck() < critRate(S); if (crit) { d *= critPower(S); S.crits = (S.crits || 0) + 1; S.ev.push({ k: 'crit', x: e.x, y: e.y - e.r, d }); }
    e.hp -= d; e.hit = .08; S.ev.push({ k: 'hit', x: e.x, y: e.y });
    if (S.dealt) S.dealt[S.src] = (S.dealt[S.src] || 0) + d;
    if (e.hp > 0) return;
    e.gone = true;
    S.tally[e.type === 'boss' ? 'boss' + e.kind : e.type] = (S.tally[e.type === 'boss' ? 'boss' + e.kind : e.type] || 0) + 1;
    if (e.type === 'boss') { S.state = 'win'; S.bullets = []; S.lasers = []; S.ev.push({ k: 'win', x: e.x, y: e.y }); return; }
    // おにでは、撃つ敵を倒すと最後に1発うち返す
    if (S.oni && (e.type === 'nut' || e.type === 'snowman' || (e.type === 'soot' && S.rand() < S.oni * .3)) && canShoot(S, e)) shoot(S, e.x, e.y, aim(S, e), S.bulletV * .85, 5);
    // ゼリーは小さな2つに分かれる
    if (e.type === 'jelly') for (const q of [-1, 1]) foe(S, 'drop', e.x + q * 8, e.y, { v: 74, vx: q * 95 });
    if (e.type !== 'drop') { S.kills++; if (S.pas.cake && ++S.fed >= PASSIVES.cake.every[S.pas.cake - 1]) { S.fed = 0; if (S.p.hp < S.p.max) { S.p.hp++; S.ev.push({ k: 'heart' }); } } } S.ev.push({ k: 'pop', x: e.x, y: e.y, r: e.r, type: e.type });
    if (e.gem) S.gems.push({ x: e.x, y: e.y, v: e.gem, t: 0 });
    if (e.type === 'box' && S.p.hp < S.p.max && S.rand() < .4) S.gems.push({ x: e.x + 16, y: e.y, v: 0, heart: true, t: 0 });
  }
  function near(S, x, y, skip) {
    let best = null, d = 1e9;
    for (const e of S.foes) if (!e.gone && !e.fade && e.y > 0 && e.x > -10 && e.x < W + 10 && !(skip && skip.includes(e.id))) { const k = (e.x - x) ** 2 + (e.y - y) ** 2; if (k < d) { d = k; best = e; } }
    return best;
  }
  function blast(S, x, y, r, d) {
    S.ev.push({ k: 'blast', x, y, r });
    for (const e of S.foes) if (!e.gone && Math.hypot(e.x - x, e.y - y) < r + e.r) hurt(S, e, d);
  }
  /** ベルの波が届くきょり。画面のいちばん下から出すと、ちょうど真ん中で消える。 */
  const waveFar = (S) => S.H / 2 - 58;
  function fire(S, id) {
    const w = spec(id), l = S.w[id] - 1, p = S.p, n = w.n[l], d = w.d[l] * (1 + .2 * (S.pas.cookie || 0)), big = 1 + .1 * (S.pas.lens || 0), r = w.r[l] * big, add = (o) => S.shots.push(Object.assign({ id, d, r, t: 0, x: p.x, y: p.y - 24 }, o));
    if (id === 'star') for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2; add({ x: p.x + k * 11, vx: k * (l > 3 ? 14 : 5), vy: -640 }); }
    else if (id === 'candy') for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2; add({ vx: k * 95, vy: -560, pierce: true, back: true, seen: {} }); }
    else if (id === 'snow') for (let i = 0; i < n; i++) add({ vx: (i - (n - 1) / 2) * 160, vy: -200, r: 8 * big, splash: r, home: 420 });
    else if (id === 'meteor') for (let i = 0; i < n; i++) add({ vx: (i - (n - 1) / 2) * 130, vy: -430, r: 8, splash: r, home: 600 });
    else if (id === 'yuki') for (let i = 0; i < n; i++) add({ vx: (i - (n - 1) / 2) * 230, vy: -160, r: 14, splash: r, home: 380 });
    else if (id === 'parade') for (let i = 0; i < n; i++) add({ vx: (i - (n - 1) / 2) * 92, vy: -760, pierce: true, back: true, seen: {} });
    else if (id === 'ring') for (let i = 0; i < n; i++) add({ vx: 0, vy: 0, pierce: true, seen: {}, orbit: i * Math.PI * 2 / n, wipe: i % 2 === 0 });
    else if (id === 'bell') { add({ vx: 0, vy: -330, pierce: true, seen: {}, wave: true, wide: w.r[l], from: p.y - 24, far: waveFar(S) }); }
    else if (id === 'bomb' || id === 'hanabi') {
      const used = [];
      for (let i = 0; i < n; i++) {
        // まわりに敵がいちばん多い所をねらう
        let best = null, score = 0;
        for (const e of S.foes) if (!e.gone && e.y > 10 && !used.includes(e.id)) { let c = e.type === 'boss' ? 4 : 1; for (const o of S.foes) if (Math.hypot(o.x - e.x, o.y - e.y) < r) c++; if (c > score) { score = c; best = e; } }
        if (!best && i) best = near(S, p.x, p.y);
        if (!best) { if (!i) S.cd[id] = .3; break; }
        if (best.type !== 'boss') used.push(best.id);
        add({ bomb: true, x0: p.x, y0: p.y, x1: best.x + (i ? (S.rand() - .5) * 30 : 0), y1: best.y + (best.v && best.type !== 'nut' ? best.v * .5 : 0), life: .5 + i * .1, r: 11, splash: r, burst: id === 'hanabi' ? 6 + l : 0 });
      }
    } else if (id === 'beam' || id === 'aurora') { S.beamT = .75; S.beamCd = 0; S.beamOf = { id, n, r, d }; if (id === 'aurora') add({ vx: 0, vy: -330, pierce: true, seen: {}, wave: true, from: p.y - 24, far: waveFar(S), r: 80 * big, wide: 80, d: d * 2.5 }); }
    else if (id === 'sack') {
      // 敵がとどく所に来るまで待って、左右交互にふり回す
      if (!S.foes.some((e) => !e.gone && !e.fade && e.y > -10 && Math.hypot(e.x - p.x, e.y - p.y + 10) < r + e.r + 6)) { S.cd[id] = .05; return; }
      S.side = -(S.side || -1); add({ swing: S.side, life: .26, seen: {}, y: p.y - 10 });
    } else if (id === 'spin') { const life = w.cd[l] * (1 - .1 * (S.pas.cocoa || 0)); for (let i = 0; i < n; i++) add({ round: i * Math.PI * 2 / n, far2: 86 * big, die: life, pierce: true, seen: {} }); }
    else if (id === 'deer') {
      const skip = [];
      for (let i = 0; i < n; i++) { const e = near(S, p.x, p.y, skip) || near(S, p.x, p.y); if (e && e.type !== 'boss') skip.push(e.id); const x = p.x + (i - (n - 1) / 2) * 46, y = S.H + 20, a = e ? Math.atan2(e.y - y, e.x - x) : -Math.PI / 2; add({ x, y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, pierce: true, seen: {} }); }
    }
    S.ev.push({ k: 'fire', id });
  }
  function weapons(S) {
    const rate = 1 - .1 * (S.pas.cocoa || 0), p = S.p;
    for (const id in S.w) {
      S.cd[id] = (S.cd[id] || 0) - DT;
      if (S.cd[id] <= 0) { S.cd[id] = spec(id).cd[S.w[id] - 1] * rate; S.src = id; fire(S, id); }
    }
    S.beams = [];
    if (S.beamT > 0) {
      S.beamT -= DT; S.beamCd -= DT; S.src = S.beamOf.id;
      const { n, r, d } = S.beamOf;
      for (let i = 0; i < n; i++) S.beams.push({ x: p.x + (i - (n - 1) / 2) * 62, y: p.y - 26, r });
      if (S.beamCd <= 0) { S.beamCd = .1; for (const b of S.beams) {
        // 手前の敵から順に当たり、奥の敵ほど弱くなる(列を丸ごと焼けると強すぎる)
        const hit = S.foes.filter((e) => !e.gone && e.y < b.y && Math.abs(e.x - b.x) < r + e.r).sort((a, c) => c.y - a.y); let q = d;
        for (const e of hit) { hurt(S, e, q); q *= .82; }
      } }
    }
    for (const s of S.shots) {
      s.t += DT; S.src = s.id;
      if (s.bomb) { const u = s.t / s.life; s.x = s.x0 + (s.x1 - s.x0) * u; s.y = s.y0 + (s.y1 - s.y0) * u - Math.sin(u * Math.PI) * 46; if (u >= 1) { s.gone = true; blast(S, s.x1, s.y1, s.splash, s.d); const seen = {}; for (let i = 0; i < s.burst; i++) { const a = i * Math.PI * 2 / s.burst + s.x1; S.shots.push({ id: 'spark', d: s.d * .35, r: 7, t: 0, x: s.x1, y: s.y1, vx: Math.cos(a) * 330, vy: Math.sin(a) * 330, die: .5, pierce: true, seen }); } } continue; }
      if (s.die && s.t > s.die) { s.gone = true; continue; }
      if (s.swing) {
        // ふくろが通りすぎた所にいる敵に、1ふりで1回ずつ当たる(頭の上を中心に、まわりの3分の2)
        const u = Math.min(1, s.t / s.life), now = (u - .5) * 4.2; s.x = p.x; s.y = p.y - 10; s.a = -Math.PI / 2 + s.swing * now; if (s.t > s.life) s.gone = true;
        for (const e of S.foes) {
          const dx = e.x - s.x, dy = e.y - s.y, d = Math.hypot(dx, dy); if (e.gone || e.fade || s.seen[e.id] || d > s.r + e.r) continue;
          const a = s.swing * Math.atan2(dx, -dy), pad = Math.asin(Math.min(1, e.r / (d + 1))) + .15; // 真上が0
          if (a - pad < now && a + pad > -2.1) { s.seen[e.id] = 1; hurt(S, e, s.d); }
        }
        continue;
      }
      if (s.round !== undefined) { const a = s.round + S.t * 6; s.x = p.x + Math.cos(a) * s.far2; s.y = p.y - 10 + Math.sin(a) * s.far2; s.a = a; }
      else if (s.orbit !== undefined) {
        const R = 40 + s.t * 190, a = s.orbit + s.t * 3.4; s.x = p.x + Math.cos(a) * R; s.y = p.y - 10 + Math.sin(a) * R; if (R > 420) s.gone = true; if (R > waveFar(S)) s.wipe = false;
      } else if (s.home) {
        const e = near(S, s.x, s.y);
        if (e) { const a = Math.atan2(e.y - s.y, e.x - s.x), k = Math.min(1, DT * (3 + s.t * 10)); s.vx += (Math.cos(a) * s.home - s.vx) * k; s.vy += (Math.sin(a) * s.home - s.vy) * k; } else s.vy -= 300 * DT;
        if (s.t > 3) s.gone = true;
      } else if (s.back) { s.vy += 760 * DT; if (s.vy > 0) s.vx += (p.x - s.x) * 5 * DT; if (s.vy > 0 && s.y > p.y) s.gone = true; }
      if (s.round === undefined) { s.x += s.vx * DT; s.y += s.vy * DT; }
      if (s.far && s.from - s.y >= s.far) { s.gone = true; continue; }
      if (s.orbit === undefined && s.round === undefined && (s.y < -50 || s.x < -60 || s.x > W + 60 || s.y > S.H + 60)) { s.gone = true; continue; }
      if (s.wave) for (const b of S.bullets) if (Math.abs(b.x - s.x) < s.wide && Math.abs(b.y - s.y) < 16) { b.gone = true; S.ev.push({ k: 'erase', x: b.x, y: b.y }); }
      if (s.wipe) for (const b of S.bullets) if (!b.gone && (b.x - s.x) ** 2 + (b.y - s.y) ** 2 < (b.r + s.r * .6) ** 2) { b.gone = true; S.ev.push({ k: 'erase', x: b.x, y: b.y }); }
      for (const e of S.foes) {
        if (e.gone || e.fade || e.y < -10) continue;
        const inside = s.wave ? Math.abs(e.x - s.x) < s.r + e.r && Math.abs(e.y - s.y) < 14 + e.r : (e.x - s.x) ** 2 + (e.y - s.y) ** 2 < (e.r + s.r) ** 2;
        if (!inside) continue;
        if (s.pierce) { if (s.seen[e.id] > s.t) continue; s.seen[e.id] = s.back ? s.t + .3 : s.round !== undefined ? s.t + .5 : 99; hurt(S, e, s.d); } else { s.gone = true; if (s.splash) blast(S, s.x, s.y, s.splash, s.d); else hurt(S, e, s.d); break; }
      }
    }
  }

  /** 仲間は、サンタの少し後ろをついてきて手伝う。 */
  function helper(S) {
    const a = S.pal, p = S.p; if (!a) return;
    const side = p.x < 60 ? 36 : -36, k = Math.min(1, DT * 6); a.x += (p.x + side - a.x) * k; a.y += (p.y + 14 - a.y) * k; a.cd -= DT;
    if (a.cd > 0) return;
    const shot = (o) => { S.src = 'pal'; S.shots.push(Object.assign({ id: 'pal', x: a.x, y: a.y - 12, t: 0, vx: 0 }, o)); }, act = (cd) => { a.cd = cd; a.act = S.t; };
    if (a.id === 'fawn') { let best = null, q = 260; for (const g of S.gems) if (!g.pull && g.y > 0) { const d = Math.hypot(g.x - p.x, g.y - p.y); if (d < q) { q = d; best = g; } } if (best) { best.pull = true; act(a.v); } }
    else if (a.id === 'yukio') { if (near(S, a.x, a.y)) { shot({ d: a.v, r: 8, vy: -240, home: 420, art: 'snow' }); act(1.1); } }
    else if (a.id === 'dragon') { const e = near(S, a.x, a.y); if (e) { const t = Math.atan2(e.y - a.y, e.x - a.x); shot({ d: a.v, r: 14, vx: Math.cos(t) * 430, vy: Math.sin(t) * 430, pierce: true, seen: {}, art: 'fire' }); act(2.2); } }
    else if (a.id === 'pen') { const b = S.bullets.filter((o) => Math.hypot(o.x - p.x, o.y - p.y) < 62)[0]; if (b) { b.gone = true; S.ev.push({ k: 'erase', x: b.x, y: b.y }); act(a.v); } }
    else if (a.id === 'fairy') { if (!a.on) { a.on = true; a.cd = a.v - 3; } else if (p.hp < p.max) { p.hp++; S.ev.push({ k: 'heart' }); act(a.v); } }
    else if (a.id === 'ginger') { const l = S.foes.filter((e) => e.type !== 'boss' && e.y > 0 && Math.hypot(e.x - p.x, e.y - p.y) < 210); if (l.length) { l.forEach((e) => { e.stop = a.v; }); S.ev.push({ k: 'freeze', x: p.x, y: p.y }); act(10); } }
  }

  function damage(S) {
    const p = S.p;
    if (p.inv > 0 || S.state !== 'play') return;
    if (p.shield) { p.shield = 0; p.shieldCd = PASSIVES.scarf.cd[S.pas.scarf - 1]; p.inv = 1.2; S.ev.push({ k: 'shield', x: p.x, y: p.y }); } else { p.hp--; S.hits++; p.inv = 1.6 + luckOf(S, 'guard'); S.ev.push({ k: 'ouch', x: p.x, y: p.y }); }
    // 当たったあとに続けて当たらないよう、まわりの弾を消す
    S.bullets = S.bullets.filter((b) => Math.hypot(b.x - p.x, b.y - p.y) > 100);
    if (p.hp <= 0 && S.angel) { S.angel--; p.hp = 2; p.inv = 3; S.bullets = []; S.ev.push({ k: 'angel', x: p.x, y: p.y }); }
    if (p.hp <= 0) { S.state = 'lose'; S.ev.push({ k: 'lose' }); }
  }

  /** 1/60 秒すすめる。 */
  function step(S) {
    if (S.state !== 'play') return;
    // 出発のときに1つ選べる。「おに」では2つ
    if (S.free) { S.free--; S.state = 'choose'; roll(S); return; }
    const p = S.p; S.t += DT;
    p.tx = clamp(p.tx, 14, W - 14); p.ty = clamp(p.ty, 60, S.H - 34);
    const dx = p.tx - p.x, dy = p.ty - p.y, k = Math.min(1, 900 * DT / (Math.hypot(dx, dy) || 1));
    p.x += dx * k; p.y += dy * k; p.lean = dx * k; p.inv = Math.max(0, p.inv - DT);
    if (S.pas.scarf && !p.shield) { p.shieldCd -= DT; if (p.shieldCd <= 0) p.shield = 1; }

    while (S.next < S.plan.length && S.plan[S.next].at <= S.t) wave(S, S.plan[S.next++]);
    if (!S.heart && (S.t > LENGTH * .55 || S.next > S.plan.length * .6)) { S.heart = true; S.gems.push({ x: 60 + S.rand() * 240, y: -10, heart: true, v: 0, t: 0, fall: true }); }
    // 群れを全部片づけたら、落ちている結晶を集めて、すぐボスへ
    S.clear = !S.boss && S.next >= S.plan.length && !S.foes.length ? (S.clear || 0) + DT : 0;
    if (S.clear && !S.calm) { S.calm = true; S.ev.push({ k: 'calm' }); }
    if (!S.boss && (S.t >= LENGTH + 10 || S.clear > 3)) spawnBoss(S);
    // 群れを早く片づけたら、次を早める
    if (!S.boss && !S.foes.length && S.next < S.plan.length && S.plan[S.next].at > S.t + .5) { const skip = S.plan[S.next].at - S.t - .5; for (let i = S.next; i < S.plan.length; i++) S.plan[i].at -= skip; }

    for (const e of S.foes) { if (e.type === 'boss') moveBoss(S, e); else moveFoe(S, e); }
    weapons(S); helper(S);
    if (S.state !== 'play') return;
    for (const e of S.foes) if (!e.gone && !e.fade && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < (e.r * .8 + 5) ** 2) damage(S);
    const lull = 1 - .07 * (S.pas.lullaby || 0) - .01 * luckOf(S, 'calm');
    for (const b of S.bullets) {
      b.x += b.vx * DT * lull; b.y += b.vy * DT * lull;
      if (b.split && (b.split -= DT * lull) <= 0 && !b.gone) { b.split = 0; if (Math.hypot(b.x - p.x, b.y - p.y) > 90) { b.gone = true; for (let i = 0; i < 6; i++) shoot(S, b.x, b.y, i * Math.PI / 3 + .3, S.bulletV * .75, 6); continue; } }
      if (b.x < -12 || b.x > W + 12 || b.y > S.H + 12 || b.y < -30) b.gone = true;
      else if (!b.gone && (b.x - p.x) ** 2 + (b.y - p.y) ** 2 < (b.r + 4) ** 2) { b.gone = true; damage(S); }
    }
    for (const l of S.lasers) { l.t += DT; if (l.t > l.warn && Math.abs(l.x - p.x) < l.w + 3) damage(S); }
    S.lasers = S.lasers.filter((l) => l.t < l.warn + l.len);

    const reach = 85 * S.magnet + 45 * (S.pas.sock || 0);
    for (const g of S.gems) {
      g.t += DT;
      const d = Math.hypot(p.x - g.x, p.y - g.y);
      if (d < 22) {
        g.gone = true;
        if (g.heart) { p.hp = Math.min(p.max, p.hp + 1); S.ev.push({ k: 'heart' }); } else { S.xp += g.v * (1 + luckOf(S, 'xp') / 100); S.ev.push({ k: 'gem' }); }
      } else if (d < reach || g.pull || S.clear) { g.pull = true; const v = 460 * DT / d; g.x += (p.x - g.x) * v; g.y += (p.y - g.y) * v; } else g.y += 62 * DT;
      if (g.y > S.H + 20) g.gone = true;
    }
    const live = (a) => a.filter((o) => !o.gone);
    S.foes = live(S.foes); S.shots = live(S.shots); S.bullets = live(S.bullets); S.gems = live(S.gems);
    if (S.state === 'play' && S.xp >= S.need) { S.xp -= S.need; S.lv++; S.need = Math.round(5 + S.lv * 2.2); S.state = 'choose'; roll(S); S.ev.push({ k: 'level' }); }
  }

  const api = { CHARMS, CHARM_LV, RATE, CEIL, PULL, draw, W, DT, STAGES, LENGTH, WEAPONS, FUSED, MIX_LV, PALS, FOES, PASSIVES, critRate, critPower, maxLv, ready, BOSSES, SHOP, reward, create, step, choose, reroll, roll, describe, rank, bossOf, plan, rng };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Sim = api;
})(this);
