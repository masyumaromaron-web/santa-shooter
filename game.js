(function () {
  'use strict';
  const $ = (id) => document.getElementById(id), W = Sim.W;
  const KEY = 'santa-sky-1', store = { rec: {}, set: { bgm: true, se: true, easy: false, boost: true }, seen: false, last: 0, gifts: null, up: {}, pal: '', pals: {}, suit: 'red', sled: 'red', book: null, mix: {}, known: 0, charms: {}, charm: '', pity: 0, day: '' };
  try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); Object.assign(store, o, { set: Object.assign(store.set, o.set) }); } catch (e) { /* こわれていたら最初から */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* 保存できなくても遊べる */ } };
  // 工場ができる前にクリアしていた分は、星1つにつき10こ
  if (typeof store.gifts !== 'number') store.gifts = Object.values(store.rec).reduce((a, r) => a + (r.stars || 0) * 10, 0);
  // 図かんができる前にクリアしていた分は、会った敵として入れておく(数は0から)
  if (!store.book) { store.book = {}; for (const key in store.rec) { const n = parseInt(key.replace('e', ''), 10); Sim.plan(n).forEach((g) => { store.book[g.type] = 0; }); store.book['boss' + Sim.bossOf(n)] = 0; } }
  // 着がえ: 星は、ふつうと「やさしい」の良いほうを数える
  const starSum = () => { let q = 0; for (let n = 1; n <= Sim.STAGES; n++) q += Math.max((store.rec[n] || {}).stars || 0, (store.rec['e' + n] || {}).stars || 0); return q; };
  const has = (kind, id) => (kind === 'pal' ? store.pals[id] > 0 : (kind === 'suit' ? Art.SUITS : Art.SLEDS)[id].need <= starSum());
  const owned = () => [...Object.keys(Art.SUITS).filter((i) => i !== 'red' && has('suit', i)).map((i) => ['santa:' + i + '/red', Art.SUITS[i].name]), ...Object.keys(Art.SLEDS).filter((i) => i !== 'red' && has('sled', i)).map((i) => ['santa:red/' + i, Art.SLEDS[i].name])];
  /** 新しい着がえがあるか、まだいない仲間をむかえられる時は、しるしを出す。 */
  const news = () => owned().length > store.known || Object.keys(Sim.PALS).some((i) => !store.pals[i] && Sim.PALS[i].cost[0] <= store.gifts);
  if (store.pal && !(Sim.PALS[store.pal] && has('pal', store.pal))) store.pal = '';
  Art.setLook(store.suit, store.sled);
  // 「旅のかばん」はなくしたので、使ったプレゼントを返す
  if (store.up.bag) { store.gifts += store.up.bag > 1 ? 950 : 250; delete store.up.bag; save(); }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const RANK = ['やさしい', 'ふつう', 'おに', '大おに'];
  const recKey = (n) => (store.set.easy ? 'e' : '') + n;

  // ---------- 画面の大きさ ----------
  const view = $('view'), ctx = view.getContext('2d', { alpha: false });
  let k = 1, H = 700, top = 0, back = null, fog = null, drift = 0, backWorld = -1;
  function resize() {
    const vh = window.innerHeight, w = Math.min(window.innerWidth, vh * 360 / 560);
    $('stagebox').style.width = w + 'px';
    const h = $('stagebox').clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    k = w / W * dpr; view.width = Math.round(w * dpr); view.height = Math.round(h * dpr);
    // 画面の上のくぼみ(ノッチ)の分だけ、戦う場所を下げる
    const notch = (parseFloat(getComputedStyle($('hud')).paddingTop) || 8) - 8;
    top = notch / w * W; H = Math.min(800, h / w * W - top); backWorld = -1;
  }
  const icon = (name, size) => { const c = document.createElement('canvas'), s = Art.sprite(name, size, 2); c.width = c.height = s.width; c.getContext('2d').drawImage(s, 0, 0); return c; };
  function paintTo(c, name, size) { const s = Art.sprite(name, size, 2); c.width = c.height = s.width; c.getContext('2d').drawImage(s, 0, 0); }
  function img(name, x, y, size, rot, white) {
    const s = Art.sprite(name, size, k, white);
    if (rot) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(s, -size / 2, -size / 2, size, size); ctx.restore(); } else ctx.drawImage(s, x - size / 2, y - size / 2, size, size);
  }

  // ---------- 進行 ----------
  let S = null, screen = 'home', left = 0, prev = 0, scroll = 0, shake = 0, parts = [], rings = [], crits = [], ending = 0, lvAt = 0;
  const flakes = Array.from({ length: 34 }, () => ({ x: Math.random() * W, y: Math.random() * 800, r: 1 + Math.random() * 1.8, v: 30 + Math.random() * 50 }));
  const open = () => document.querySelector('dialog[open]');
  function show(name) {
    screen = name; $('home').hidden = name !== 'home'; $('stages').hidden = name !== 'stages'; $('shop').hidden = name !== 'shop'; $('room').hidden = name !== 'room'; $('book').hidden = name !== 'book'; $('luck').hidden = name !== 'luck'; $('hud').hidden = name !== 'play';
    if (name !== 'play') { S = null; $('message').hidden = $('guide').hidden = true; Sound.bgm(false); }
    if (name === 'home') home(); if (name === 'stages') stages(); if (name === 'shop') shop(); if (name === 'room') room(); if (name === 'book') book(); if (name === 'luck') luck();
  }
  const nextStage = () => { for (let i = 1; i <= Sim.STAGES; i++) if (!store.rec[recKey(i)]) return i; return Sim.STAGES; };
  function home() { const n = nextStage(); $('go').textContent = '出発！ ステージ ' + n; $('go').onclick = () => start(n); $('toShop').replaceChildren(icon('bomb', 24), 'サンタの工場', giftTag()); $('toRoom').replaceChildren(icon(store.pal ? 'p_' + store.pal : 'p_yukio', 26), '仲間と着がえ'); $('toRoom').className = news() ? 'can' : ''; $('toBook').replaceChildren(icon('soot', 26), '図かん'); $('toLuck').replaceChildren(icon('bigsock', 26), 'お守りガチャ'); if (freePull()) { const e = document.createElement('em'); e.textContent = '今日はただ'; $('toLuck').append(e); } }
  function dress() { Art.setLook(store.suit, store.sled); paintTo($('heroSanta'), 'santa', 180); paintTo($('mapSanta'), 'santa', 64); paintTo($('shopSanta'), 'santa', 84); }
  // ---------- 工場 ----------
  const giftTag = () => { const e = document.createElement('em'); e.textContent = store.gifts; return e; };
  const price = (id) => Sim.SHOP[id].cost[store.up[id] || 0];
  const canBuy = () => Object.keys(Sim.SHOP).some((id) => price(id) <= store.gifts);
  let shopFrom = 'home', shopK = 0;
  const toShop = () => { shopFrom = screen === 'play' ? 'stages' : screen; show('shop'); };
  function shop(got) {
    if (shopK !== k) { shopK = k; const a = Art.workshop(W, 200, Math.min(2, k)), c = $('shopArt'); c.width = a.width; c.height = a.height; c.getContext('2d').drawImage(a, 0, 0); paintTo($('shopSanta'), 'santa', 84); }
    $('gifts').replaceChildren(icon('bomb', 24), String(store.gifts)); const box = $('goods'), y = box.scrollTop; box.innerHTML = '';
    for (const id in Sim.SHOP) {
      const it = Sim.SHOP[id], lv = store.up[id] || 0, max = it.cost.length, full = lv >= max, d = document.createElement('div'), t = document.createElement('div'), b = document.createElement('button');
      d.className = 'good' + (got === id ? ' got' : ''); t.innerHTML = '<b>' + it.name + '</b><span class="pips' + (max > 5 ? ' many' : '') + '">' + '<i class="on"></i>'.repeat(lv) + '<i></i>'.repeat(max - lv) + '</span><small>' + (max === 1 ? it.text(1) : lv ? it.text(lv) + (full ? '' : ' → ' + it.text(lv + 1).replace(/^.* /, '')) : it.text(1)) + '</small>';
      b.dataset.id = id; if (full) b.textContent = '完成'; else b.append(icon('bomb', 20), String(it.cost[lv])); b.disabled = full || it.cost[lv] > store.gifts; b.className = full ? 'full' : 'primary';
      b.setAttribute('aria-label', it.name + (full ? ' 完成' : ' プレゼント ' + it.cost[lv] + 'こで強くする'));
      b.onclick = () => { if (price(id) > store.gifts) return; store.gifts -= price(id); store.up[id] = (store.up[id] || 0) + 1; save(); Sound.wake(); Sound.se('level'); shop(id); };
      d.append(icon('t_' + id, 52), t, b); box.append(d);
    }
    box.scrollTop = y;
  }
  // ---------- 仲間と着がえ ----------
  let roomFrom = 'home', roomTab = 'pal';
  const tabs = (box, list, now, pick) => box.replaceChildren(...list.map(([id, name]) => { const b = document.createElement('button'); b.textContent = name; b.dataset.tab = id; b.setAttribute('aria-pressed', id === now); b.onclick = () => { Sound.wake(); Sound.se('pick'); pick(id); }; return b; }));
  const iconOf = (name, size, shadow) => { const c = document.createElement('canvas'), s = Art.sprite(name, size, 2, shadow ? 'shadow' : ''); c.width = c.height = s.width; c.getContext('2d').drawImage(s, 0, 0); return c; };
  const toRoom = () => { roomFrom = screen; show('room'); };
  /** 仲間1ぴき分。左をおすと連れていく、右のボタンで仲間にする・レベルアップ。 */
  function palRow(id) {
    const d = document.createElement('div'), b = document.createElement('button'), t = document.createElement('span'), it = Sim.PALS[id], lv = store.pals[id] || 0; d.className = 'pal' + (store.pal === id ? ' on' : ''); b.dataset.id = id;
    if (!id) t.innerHTML = '<b>連れていかない</b><small>サンタだけで行く</small>';
    else t.innerHTML = '<b>' + it.name + (lv ? '<em>Lv' + lv + '</em>' : '') + '</b><small>' + it.text(it.v(lv || 1)) + (lv && lv < 10 ? '(次は' + it.v(lv + 1) + (it.text('#').includes('#秒') ? '秒' : '') + ')' : '') + '</small>' + (id && store.pal === id ? '<small class="count">いっしょに行くよ</small>' : '');
    b.append(iconOf(id ? 'p_' + id : 'snow', 60), t); b.disabled = !!id && !lv; b.setAttribute('aria-pressed', store.pal === id); b.onclick = () => { store.pal = id; save(); Sound.wake(); Sound.se('pick'); room(); }; d.append(b);
    if (id) {
      const c = it.cost[lv], u = document.createElement('button'), s = document.createElement('small'); u.dataset.buy = id; u.className = lv >= 10 ? 'full' : 'primary'; u.disabled = lv >= 10 || c > store.gifts;
      if (lv >= 10) u.textContent = '完成'; else { const e = document.createElement('span'); e.append(icon('bomb', 20), String(c)); s.textContent = lv ? 'レベルアップ' : '仲間にする'; u.append(e, s); }
      u.setAttribute('aria-label', it.name + (lv >= 10 ? ' 完成' : ' プレゼント' + c + 'こで' + (lv ? 'レベルアップ' : '仲間にする')));
      u.onclick = () => { if (it.cost[store.pals[id] || 0] > store.gifts) return; store.gifts -= c; store.pals[id] = lv + 1; if (!lv) store.pal = id; save(); Sound.wake(); Sound.se('level'); room(); }; d.append(u);
    }
    return d;
  }
  function room() {
    store.known = owned().length; save();
    paintTo($('roomSanta'), 'santa', 130); $('roomPal').hidden = !store.pal; if (store.pal) paintTo($('roomPal'), 'p_' + store.pal, 64); if (roomTab === 'pal') $('roomStars').replaceChildren(icon('bomb', 24), String(store.gifts)); else $('roomStars').textContent = '★ ' + starSum();
    tabs($('roomTabs'), [['pal', '仲間'], ['suit', '服'], ['sled', 'そり']], roomTab, (t) => { roomTab = t; room(); $('roomList').scrollTop = 0; });
    const box = $('roomList'), y = box.scrollTop, table = roomTab === 'pal' ? Sim.PALS : roomTab === 'suit' ? Art.SUITS : Art.SLEDS, list = Object.keys(table); if (roomTab === 'pal') list.unshift(''); box.innerHTML = ''; box.className = 'list' + (roomTab === 'pal' ? '' : ' two');
    if (roomTab === 'pal') { list.forEach((id) => box.append(palRow(id))); box.scrollTop = y; return; }
    for (const id of list) {
      const it = table[id], open = has(roomTab, id), b = document.createElement('button'), t = document.createElement('span'); b.dataset.id = id;
      const art = roomTab === 'suit' ? 'santa:' + id + '/' + store.sled : 'santa:' + store.suit + '/' + id;
      t.innerHTML = '<b>' + it.name + '</b><small>' + (open ? '' : '★ ' + it.need + 'こで' + (roomTab === 'suit' ? '着られる' : '乗れる')) + '</small>';
      b.disabled = !open; b.setAttribute('aria-pressed', store[roomTab] === id); b.append(iconOf(art, 60), t);
      b.onclick = () => { store[roomTab] = id; save(); dress(); Sound.wake(); Sound.se('pick'); room(); }; box.append(b);
    }
    box.scrollTop = y;
  }
  // ---------- お守りガチャ(使うのはゲームの中のプレゼントだけ) ----------
  const GRADE = ['木', '銀', '金'], MARK = { magnet: 'gem', power: 't_power', gift: 'bomb', mob: 'soot', boss: 'fire', luck: 'clover', calm: 'lullaby', xp: 'star', guard: 'scarf', rest: 'heart', aim: 'lens', mix: 'hanabi' };
  const charmArt = (id) => 'charm:' + Sim.CHARMS[id].rank + '-' + MARK[id];
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const freePull = () => store.day !== today();
  let luckFrom = 'home';
  const toLuck = () => { luckFrom = screen; show('luck'); };
  function luck() {
    const free = freePull(), b = $('pull'), box = $('luckList'), y = box.scrollTop;
    $('luckGifts').replaceChildren(icon('bomb', 24), String(store.gifts)); paintTo($('luckArt'), 'bigsock', 116);
    if (free) b.textContent = '今日の1回 ただで引く'; else b.replaceChildren(icon('bomb', 24), Sim.PULL + 'こで引く'); b.disabled = !free && store.gifts < Sim.PULL;
    $('ceil').textContent = 'あと' + (Sim.CEIL - store.pity) + '回までに、必ず金が出る';
    $('rates').textContent = '出る割合: ' + GRADE.map((g, i) => g + Sim.RATE[i] + '%').join('・');
    $('luckHint').textContent = 'お守りは1つだけ付けられる(' + Object.keys(store.charms).length + ' / ' + Object.keys(Sim.CHARMS).length + ')';
    box.replaceChildren(...Object.keys(Sim.CHARMS).map((id) => {
      const it = Sim.CHARMS[id], lv = store.charms[id] || 0, on = store.charm === id, d = document.createElement('button'), t = document.createElement('span'); d.dataset.id = id; d.disabled = !lv; d.setAttribute('aria-pressed', on);
      t.innerHTML = '<b><span class="rank c' + it.rank + '">' + GRADE[it.rank] + '</span>' + it.name + (lv ? '<em>Lv' + lv + (lv >= Sim.CHARM_LV ? ' 完成' : '') + '</em>' : '') + '</b><small>' + it.text(it.v(lv || 1)) + '</small>' + (on ? '<small class="count">付けている(おすと外す)</small>' : lv ? '' : '<small>まだ持っていない</small>');
      d.append(iconOf(charmArt(id), 60, !lv), t); d.onclick = () => { store.charm = on ? '' : id; save(); Sound.wake(); Sound.se('pick'); luck(); }; return d;
    })); box.scrollTop = y;
  }
  $('pull').onclick = () => {
    if ($('drawn').open || (!freePull() && store.gifts < Sim.PULL)) return;
    // 先に記録してから見せるので、途中で閉じても、引いた物はなくならない
    if (freePull()) store.day = today(); else store.gifts -= Sim.PULL;
    const bag = { own: store.charms, n: store.pity }, g = Sim.draw(bag, Math.random), it = Sim.CHARMS[g.id]; store.pity = bag.n; store.gifts += g.back; save();
    Sound.wake(); Sound.se(g.rank === 2 ? 'win' : g.rank ? 'level' : 'heart'); const a = $('luckArt'); a.className = ''; void a.offsetWidth; a.className = 'pulled'; luck();
    paintTo($('drawnArt'), charmArt(g.id), 150); $('drawn').className = 'g' + g.rank; $('drawnRank').className = 'rank c' + g.rank; $('drawnRank').textContent = GRADE[g.rank] + 'のお守り'; $('drawnName').textContent = it.name; $('drawnNote').textContent = it.text(it.v(g.lv));
    $('drawnText').textContent = g.isNew ? '新しいお守り！' : g.back ? 'もう完成しているので、プレゼントを' + g.back + 'こ返すよ' : 'レベルアップ！ Lv' + (g.lv - 1) + '→' + g.lv;
    $('drawnWear').hidden = store.charm === g.id; $('drawnWear').onclick = () => { store.charm = g.id; save(); Sound.se('pick'); $('drawn').close(); luck(); };
    $('drawn').showModal();
  };
  $('luckBack').onclick = () => show(luckFrom); $('toLuck').onclick = () => { Sound.wake(); toLuck(); };
  // ---------- 図かん ----------
  const FOE_INFO = {
    soot: ['すすぼうず', '横に並んで下りてくる。すき間を通ろう'], bat: ['氷こうもり', '左右にゆれながら飛ぶ'], snowman: ['おこった雪だるま', '止まって、サンタをねらってうつ'], rocket: ['いたずらロケット', '光った所に、まっすぐ落ちてくる'], nut: ['くるみわり兵', '横に歩きながら、下にうつ'], box: ['びっくりプレゼント', 'かたい。たおすとハートが出ることも'],
    top: ['くるくるごま', 'かべではね返りながら下りてくる'], jelly: ['ぷるぷるゼリー', 'たおすと、2つに分かれる'], ember: ['はじける火の玉', '真ん中まで来ると、はじけてたまを出す'], ufo: ['小さな宇宙船', 'すばやく横に動いて、2発うつ'],
    fish: ['はりふぐ', 'ふくらむと、まわりにたまを出す'], ghost: ['消えるおばけ', '消えている間は、こうげきがすりぬける'], cloud: ['かみなり雲', 'サンタの上に来て、かみなりを落とす'], clock: ['目ざまし時計', 'ベルが鳴ると、急に速くなる'],
  };
  let bookTab = 'foe';
  function book() {
    tabs($('bookTabs'), [['foe', '敵'], ['boss', 'ボス'], ['mix', '合体わざ']], bookTab, (t) => { bookTab = t; book(); $('bookList').scrollTop = 0; });
    const rows = bookTab === 'foe' ? Object.keys(FOE_INFO).map((id) => { const n = store.book[id], [name, note] = FOE_INFO[id]; return { art: id, ok: n !== undefined, name, note, n }; })
      : bookTab === 'boss' ? Sim.BOSSES.map((b, i) => { const n = store.book['boss' + i]; return { art: 'boss' + i, ok: n !== undefined, name: b.name, note: 'ステージ' + Array.from({ length: Sim.STAGES }, (_, q) => q + 1).filter((q) => Sim.bossOf(q) === i).join('・') + 'に出る', n }; })
        : Object.keys(Sim.FUSED).map((id) => { const f = Sim.FUSED[id]; return { art: id, ok: !!store.mix[id], name: f.name, note: f.note, from: f.from }; });
    $('bookCount').textContent = rows.filter((r) => r.ok).length + ' / ' + rows.length;
    $('bookList').replaceChildren(...rows.map((r) => {
      const d = document.createElement('div'), t = document.createElement('span'); d.className = 'entry' + (r.ok ? '' : ' yet');
      t.innerHTML = '<b>' + (r.ok ? r.name : '？？？') + '</b><small>' + (r.ok ? r.note : r.from ? 'まだ合体していない' : 'まだ会っていない') + '</small>' + (r.n ? '<small class="count">たおした数 ' + r.n + '</small>' : '');
      if (r.from) { const p = document.createElement('small'); p.className = 'recipe'; r.from.forEach((q, i) => { const e = document.createElement('span'); if (i) e.append('＋'); e.append(iconOf(q, 22), Sim.WEAPONS[q].name); p.append(e); }); t.append(p); }
      d.append(iconOf(r.art, 64, !r.ok), t); return d;
    }));
    if (bookTab === 'mix') { const h = document.createElement('small'); h.className = 'hint'; h.textContent = '戦いの中で、2つのスキルを両方Lv' + Sim.MIX_LV + 'にすると合体できる'; $('bookList').prepend(h); }
  }
  /** 遊んだ分のプレゼントを受け取る。途中でやめても、倒した分はもらえる。 */
  function bank() { if (!S || S.banked) return 0; S.banked = true; const n = Sim.reward(S); store.gifts += n; for (const t in S.tally) if (FOE_INFO[t] || t.startsWith('boss')) store.book[t] = (store.book[t] || 0) + S.tally[t]; S.mixed.forEach((id) => { store.mix[id] = (store.mix[id] || 0) + 1; }); save(); return n; }
  // ---------- ステージの地図 ----------
  const NAMES = ['雪の広場', 'パン屋の通り', '大きな時計台', 'ねむる駅', '町の門', '森の入口', 'リスの小道', 'まよいの森', '古い山小屋', '大もみの木', '氷の川', 'つららの道', '青いどうくつ', 'ふぶきの谷', '光る氷山', '黒い雲', 'かみなり橋', '赤い月', '城の門', '氷の王の城',
    'つみ木の門', '線路の橋', 'こまの広場', '人形の家', 'ねじまき工場', 'クッキーの海岸', 'わたあめの野原', 'ゼリーの池', 'チョコの川', 'ケーキの城',
    '湯けむりの村', '石の谷', '赤い川', 'けむりの道', '火の山の頂上', '流れ星の道', '月のうら側', 'こわれた宇宙船', '光の輪', '宇宙の果て',
    'さんごの庭', '貝がらの道', 'しずんだ船', '海草の迷路', '大だこの海', 'きりの入口', '古い井戸', '笑い声の林', 'かぼちゃ畑', 'おばけやしき',
    '雲の階段', '風の橋', '雨の門', 'いなずまの谷', 'かみなりの城', '砂時計の広場', '歯車の道', '止まった町', '光の階段', '時の王の城'];
  const WORLDS = Sim.STAGES / 5, STEP = 92, GAP = 74, LAND = STEP * 5 + GAP, FOOT = 200, MAPH = LAND * WORLDS + FOOT; // FOOT: いちばん下の余白(選んだステージの札がかぶる分)
  const spot = (n) => ({ x: W / 2 + Math.sin((n - 1) * 1.25 + .5) * 108, y: MAPH - FOOT - 18 - (n - 1) * STEP - Math.floor((n - 1) / 5) * GAP });
  const recOf = (n) => store.rec[recKey(n)];
  const beaten = (kind) => { for (let i = 1; i <= Sim.STAGES; i++) if (Sim.bossOf(i) === kind && (store.rec[i] || store.rec['e' + i])) return true; return false; };
  let chosen = 0, mapK = 0;
  function paintMap() {
    const c = $('mapArt'), q = Math.min(1.7, k); /* 地図は長いので、少しだけ粗くして軽くする */ if (mapK === q) return; mapK = q;
    c.width = Math.round(W * q); c.height = Math.round(MAPH * q); const x = c.getContext('2d'); x.scale(q, q);
    for (let w = 0; w < WORLDS; w++) { const h = LAND + (w ? 60 : FOOT); x.drawImage(Art.backdrop(w, W, 800, q, Sim.rng(w + 5)), 0, 0, W * q, h * q, 0, MAPH - FOOT - (w + 1) * LAND, W, h); }
    // 世界のさかい目は雲でつなぐ
    for (let w = 1; w < WORLDS; w++) { const y = MAPH - FOOT - w * LAND + 34, R = Sim.rng(w * 7); for (const [dy, col] of [[-9, 'rgba(120,140,200,.55)'], [0, 'rgba(190,205,240,.75)'], [11, '#e3ebff']]) { x.fillStyle = col; for (let i = -1; i < 13; i++) { x.beginPath(); x.ellipse(i * 31 + R() * 12, y + dy, 26 + R() * 10, 13 + R() * 8, 0, 0, 7); x.fill(); } } }
    // 通り道
    x.beginPath(); for (let n = 1; n < Sim.STAGES; n++) { const a = spot(n), b = spot(n + 1), m = (a.y + b.y) / 2; if (n === 1) x.moveTo(a.x, a.y); x.bezierCurveTo(a.x, m, b.x, m, b.x, b.y); }
    x.lineCap = 'round'; x.lineWidth = 13; x.strokeStyle = 'rgba(10,12,44,.5)'; x.stroke(); x.lineWidth = 6; x.strokeStyle = '#ffe9b0'; x.setLineDash([1, 14]); x.stroke(); x.setLineDash([]);
  }
  function stages() {
    paintMap();
    const box = $('grid'); box.style.aspectRatio = W + ' / ' + MAPH; box.querySelectorAll('button, h3, .guard').forEach((b) => b.remove());
    const at = (el, x, y) => { el.style.left = x / W * 100 + '%'; el.style.top = y / MAPH * 100 + '%'; box.append(el); };
    Art.WORLDS.forEach((w, i) => { const h = document.createElement('h3'); let sum = 0; for (let n = i * 5 + 1; n <= i * 5 + 5; n++) sum += (recOf(n) || {}).stars || 0; h.innerHTML = w.name + '<small>★ ' + sum + ' / 15</small>'; at(h, W / 2, MAPH - FOOT - i * LAND + 36); });
    let total = 0; const now = nextStage();
    for (let i = 1; i <= Sim.STAGES; i++) {
      const p = spot(i), rec = recOf(i), b = document.createElement('button'), big = i % 5 === 0; total += rec ? rec.stars : 0;
      b.className = ['', 'normal', 'oni', 'oni dai'][Sim.rank(i)] + (rec ? ' done' : '') + (big ? ' big' : '') + (i === now ? ' now' : ''); b.dataset.n = i;
      b.innerHTML = '<b>' + i + '</b><small>' + (rec ? '★'.repeat(rec.stars) + '☆'.repeat(3 - rec.stars) : '') + '</small>';
      b.setAttribute('aria-label', 'ステージ ' + i + ' ' + NAMES[i - 1] + (rec ? ' 星 ' + rec.stars : '')); b.onclick = () => { Sound.wake(); Sound.se('pick'); choose(i, true); }; at(b, p.x, p.y);
      if (big) { const g = document.createElement('div'); g.className = 'guard'; const kind = Sim.bossOf(i); g.append(boss(kind, 92)); at(g, p.x > W / 2 ? p.x - 92 : p.x + 92, p.y - 6); }
    }
    $('mapShop').replaceChildren(icon('bomb', 28)); $('mapShop').className = 'round' + (canBuy() ? ' can' : ''); $('mapPal').replaceChildren(icon(store.pal ? 'p_' + store.pal : 'santa', 34)); $('mapPal').className = 'round' + (news() ? ' can' : ''); $('total').textContent = '★ ' + total + ' / ' + Sim.STAGES * 3; $('easyTag').hidden = !store.set.easy;
    const from = store.last || now, m = $('mapSanta'); if (!m.width || m.width === 300) paintTo(m, 'santa', 64);
    m.style.transition = 'none'; place(from); void m.offsetWidth; m.style.transition = '';
    choose(store.last && !recOf(store.last) ? store.last : now, false);
  }
  const boss = (kind, size) => { const c = document.createElement('canvas'), s = Art.sprite('boss' + kind, size, 2, beaten(kind) ? '' : 'shadow'); c.width = c.height = s.width; c.getContext('2d').drawImage(s, 0, 0); return c; };
  function place(n) { const p = spot(n), m = $('mapSanta'); m.style.left = p.x / W * 100 + '%'; m.style.top = (p.y - 44) / MAPH * 100 + '%'; }
  function choose(n, smooth) {
    chosen = n; place(n); $('grid').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.n === n));
    const kind = Sim.bossOf(n), r = Sim.rank(n), rec = recOf(n), v = $('mapView'), y = spot(n).y / MAPH * $('grid').clientHeight - v.clientHeight * .52;
    v.scrollTo({ top: y, behavior: smooth && !calm ? 'smooth' : 'auto' });
    $('cardBoss').replaceChildren(boss(kind, 76)); $('cardRank').textContent = RANK[r]; $('cardRank').className = 'rank r' + r;
    $('cardName').textContent = n + '. ' + NAMES[n - 1]; $('cardInfo').textContent = 'ボス: ' + (beaten(kind) ? Sim.BOSSES[kind].name : '？？？');
    $('cardStars').textContent = '★'.repeat(rec ? rec.stars : 0) + '☆'.repeat(3 - (rec ? rec.stars : 0)); $('depart').onclick = () => start(n);
  }
  function start(n) {
    Sound.wake(); document.querySelectorAll('dialog[open]').forEach((d) => d.close());
    bank(); show('play'); resize();
    S = Sim.create(n, { easy: store.set.easy, H, up: store.set.boost ? store.up : {}, charm: store.set.boost ? store.charm : '', charmLv: store.charms[store.charm], pal: store.pal, palLv: store.pals[store.pal] }); parts = []; rings = []; crits = []; ending = 0; left = 0; finger = null; shown = {};
    $('guide').hidden = store.seen; store.last = n; setTimeout(() => { $('guide').hidden = true; }, 9000); say('ステージ ' + n, 1500); Sound.bgm(true); save();
  }
  let sayT;
  function say(text, ms) { const m = $('message'); clearTimeout(sayT); m.hidden = true; void m.offsetWidth; m.textContent = text; m.hidden = false; sayT = setTimeout(() => { m.hidden = true; }, ms); }

  // ---------- スキルえらび ----------
  function pickSkill() {
    finger = null;
    $('pickTitle').textContent = S.t < .1 ? '最初のスキルを選ぼう' : 'レベルアップ！'; $('cards').innerHTML = '';
    for (const id of S.choices) {
      const isW = !!(Sim.WEAPONS[id] || Sim.FUSED[id]), lv = (isW ? S.w[id] : S.pas[id]) || 0, info = Sim.WEAPONS[id] || Sim.FUSED[id] || Sim.PASSIVES[id] || { name: 'おやつ' }, b = document.createElement('button'), t = document.createElement('span');
      t.innerHTML = '<b>' + info.name + '<em>' + (id === 'snack' ? '' : lv ? 'Lv' + lv + '→' + (lv + 1) : Sim.FUSED[id] ? '合体！' : 'NEW') + '</em></b><small>' + Sim.describe(id, lv) + '</small>';
      if (lv) b.className = 'have'; if (Sim.FUSED[id] && !lv) { b.className = 'mix'; t.lastChild.textContent = Sim.FUSED[id].from.map((q) => Sim.WEAPONS[q].name).join('と') + 'が合体。' + Sim.FUSED[id].note; }
      // 持っているスキルと合体できるものは、しるしを出す
      const pair = Sim.WEAPONS[id] && Object.keys(Sim.FUSED).find((f) => Sim.FUSED[f].from.includes(id) && Sim.FUSED[f].from.some((q) => q !== id && S.w[q]));
      if (pair) { const h = document.createElement('small'), q = Sim.FUSED[pair].from.find((o) => o !== id); h.className = 'recipe'; h.append(iconOf(q, 20), 'と両方Lv' + Sim.MIX_LV + 'で合体'); t.append(h); }
      b.dataset.id = id; b.append(icon(id, 52), t);
      b.onclick = () => { if (performance.now() - lvAt < 350) return; if (Sim.choose(S, id)) { Sound.se('pick'); $('pick').close(); prev = 0; } };
      $('cards').append(b);
    }
    $('reroll').textContent = '選び直す(あと ' + S.rerolls + '回)'; $('reroll').disabled = !S.rerolls; $('reroll').hidden = !S.dice;
    if (!$('pick').open) { lvAt = performance.now(); $('pick').showModal(); }
  }
  $('reroll').onclick = () => { if (Sim.reroll(S)) { Sound.se('pick'); pickSkill(); } };
  $('pick').addEventListener('cancel', (e) => e.preventDefault()); $('result').addEventListener('cancel', (e) => e.preventDefault());

  function pause() {
    if (!S || S.state !== 'play' || open()) return;
    finger = null; $('owned').innerHTML = '';
    for (const id of [...Object.keys(S.w), ...Object.keys(S.pas)]) { const d = document.createElement('div'); d.append(icon(id, 40), 'Lv' + (S.w[id] || S.pas[id])); $('owned').append(d); }
    $('critNow').textContent = 'クリティカル ' + Math.round(Sim.critRate(S) * 100) + '%で、強さ' + +Sim.critPower(S).toFixed(1) + '倍';
    $('paused').showModal();
  }
  $('pause').onclick = pause; $('resume').onclick = () => $('paused').close(); $('paused').addEventListener('close', () => { prev = 0; });
  $('retry').onclick = () => start(S.stage); $('quit').onclick = () => { $('paused').close(); bank(); show('stages'); };

  function finish() {
    const before = owned().map((o) => o[0]), win = S.state === 'win', n = S.stage, stars = S.hits === 0 ? 3 : S.hits <= 2 ? 2 : 1;
    paintTo($('resultArt'), win ? 'santa' : 'boss' + Sim.bossOf(n), 116);
    $('resultTitle').textContent = win ? 'プレゼントを守った！' : 'おしい！';
    $('resultStars').textContent = win ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : ''; $('resultStars').hidden = !win;
    const pct = S.boss ? 'ボスの体力 残り' + Math.ceil(S.boss.hp / S.boss.max * 100) + '%' : 'ボスまでの道のり ' + Math.floor(Math.min(1, S.next / S.plan.length) * 100) + '%';
    $('resultText').textContent = 'たおした敵 ' + S.kills + (win ? '　ダメージ ' + S.hits + '回' : '　' + pct);
    if (win) { const old = store.rec[recKey(n)] || {}; store.rec[recKey(n)] = { stars: Math.max(stars, old.stars || 0), kills: Math.max(S.kills, old.kills || 0) }; save(); }
    const fresh = owned().filter((o) => !before.includes(o[0]));
    $('resultNew').hidden = !fresh.length; $('resultNew').replaceChildren(...fresh.map((o) => { const d = document.createElement('span'); d.append(iconOf(o[0], 44), o[1] + 'をもらった！'); return d; }));
    const gift = bank(); $('resultGift').replaceChildren(icon('bomb', 24), 'プレゼント +' + gift + '(全部で ' + store.gifts + ')'); $('resultShop').hidden = !canBuy();
    const more = win && n < Sim.STAGES; $('next').textContent = more ? '次のステージへ' : win ? 'もう一度遊ぶ' : 'もう一度'; $('next').onclick = () => start(more ? n + 1 : n);
    $('result').showModal();
  }
  $('resultShop').onclick = () => { $('result').close(); toShop(); };
  $('toList').onclick = () => { $('result').close(); show('stages'); };

  // ---------- 指でうごかす ----------
  let finger = null;
  view.addEventListener('pointerdown', (e) => {
    Sound.wake(); if (!S || S.state !== 'play') return;
    e.preventDefault(); finger = { id: e.pointerId, x: e.clientX, y: e.clientY }; S.p.tx = S.p.x; S.p.ty = S.p.y;
    if (view.setPointerCapture) try { view.setPointerCapture(e.pointerId); } catch (x) { /* なくても動く */ }
  });
  view.addEventListener('pointermove', (e) => {
    if (!finger || !S || e.pointerId !== finger.id) return;
    // 指の動いた分だけ動く。指がサンタを隠さないよう、置く場所はどこでもよい
    const u = W / view.clientWidth * 1.25; S.p.tx += (e.clientX - finger.x) * u; S.p.ty += (e.clientY - finger.y) * u; finger.x = e.clientX; finger.y = e.clientY;
    S.p.tx = Math.min(W - 14, Math.max(14, S.p.tx)); S.p.ty = Math.min(S.H - 34, Math.max(60, S.p.ty));
    if (!store.seen && S.t > 1) { store.seen = true; $('guide').hidden = true; save(); }
  });
  for (const t of ['pointerup', 'pointercancel']) view.addEventListener(t, (e) => { if (finger && e.pointerId === finger.id) finger = null; });
  const keys = {};
  addEventListener('keydown', (e) => { keys[e.key] = true; if (e.key === 'Escape' && !open()) { e.preventDefault(); pause(); } });
  addEventListener('keyup', (e) => { keys[e.key] = false; });

  // ---------- 演出 ----------
  const COLORS = { soot: '#8d80bd', bat: '#9fe4f7', snowman: '#fff', rocket: '#ff8a6b', nut: '#7fb0f5', box: '#c79bff', top: '#ff8a6b', jelly: '#a8f0a0', drop: '#a8f0a0', ember: '#ffb04a', ufo: '#b9a5ff', fish: '#ffc04a', ghost: '#eef0ff', cloud: '#a9b5e0', clock: '#ff8a8a' };
  function burst(x, y, color, n, v) { if (parts.length > 170) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, s = v * (.4 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: .35 + Math.random() * .3, r: 2 + Math.random() * 3, color }); } }
  function events() {
    for (const e of S.ev) {
      if (e.k === 'pop') { burst(e.x, e.y, COLORS[e.type], e.type === 'box' ? 16 : 6, 130); rings.push({ x: e.x, y: e.y, r: e.r * 1.8, t: 0, c: '#fff' }); Sound.se('pop'); }
      else if (e.k === 'blast') { rings.push({ x: e.x, y: e.y, r: e.r, t: 0, c: '#ffd45e', fill: true }); Sound.se('blast'); }
      else if (e.k === 'fire') { if (e.id === 'star' || e.id === 'bell' || e.id === 'beam' || e.id === 'sack') Sound.se(e.id); else if (Sim.FUSED[e.id]) Sound.se(e.id === 'aurora' || e.id === 'ring' ? 'bell' : 'star'); }
      else if (e.k === 'crit') { if (crits.length < 12) crits.push({ x: e.x + (Math.random() - .5) * 16, y: e.y, n: Math.round(e.d), t: 0 }); burst(e.x, e.y, '#ffe27a', 3, 120); Sound.se('crit'); }
      else if (e.k === 'erase') burst(e.x, e.y, '#ffe27a', 2, 60);
      else if (e.k === 'ouch') { shake = .35; burst(e.x, e.y, '#ff5468', 18, 190); Sound.se('ouch'); }
      else if (e.k === 'shield') { rings.push({ x: e.x, y: e.y, r: 90, t: 0, c: '#7dffcf' }); Sound.se('shield'); }
      else if (e.k === 'mix') { say('合体！ ' + Sim.FUSED[e.id].name, 1700); rings.push({ x: S.p.x, y: S.p.y, r: 220, t: 0, c: '#ffe27a', fill: true }); burst(S.p.x, S.p.y, '#ffe27a', 24, 220); Sound.se('win'); }
      else if (e.k === 'freeze') { rings.push({ x: e.x, y: e.y, r: 210, t: 0, c: '#9fe4f7' }); Sound.se('shield'); }
      else if (e.k === 'calm') say('ボスが近づいてくる…', 2600);
      else if (e.k === 'angel') { shake = .3; say('復活！', 1500); rings.push({ x: e.x, y: e.y, r: 260, t: 0, c: '#ffe27a', fill: true }); burst(e.x, e.y, '#ffe27a', 24, 220); Sound.se('level'); }
      else if (e.k === 'boss') { say(S.boss.name + '！', 1900); Sound.se('boss'); Sound.bgm(true, true); }
      else if (e.k === 'angry') { shake = .3; say('おこったぞ！', 1100); Sound.se('boss'); }
      else if (e.k === 'win') { shake = .6; for (let i = 0; i < 6; i++) burst(e.x + (Math.random() - .5) * 70, e.y + (Math.random() - .5) * 70, ['#ffd45e', '#ff5468', '#7dffcf'][i % 3], 20, 220); Sound.bgm(false); Sound.se('win'); }
      else if (e.k === 'lose') { Sound.bgm(false); Sound.se('lose'); } else if (e.k === 'level') Sound.se('level'); else if (e.k === 'gem' || e.k === 'heart') Sound.se(e.k);
    }
    S.ev.length = 0;
  }
  let shown = {};
  function hud() {
    const p = S.p, set = (key, v, f) => { if (shown[key] !== v) { shown[key] = v; f(v); } };
    set('hp', p.hp + '/' + p.max, () => { const h = $('hearts'); h.innerHTML = ''; h.setAttribute('aria-label', 'ハート ' + p.hp); for (let i = 0; i < p.max; i++) { const c = icon('heart', 21); if (i >= p.hp) c.className = 'off'; h.append(c); } });
    set('lv', S.lv, (v) => { $('level').textContent = 'Lv ' + v; });
    set('xp', Math.min(1, S.xp / S.need).toFixed(2), (v) => { $('xpBar').firstChild.style.transform = 'scaleX(' + v + ')'; });
    set('boss', !!S.boss, (v) => { $('bossBox').hidden = !v; $('xpBar').hidden = v; if (v) $('bossName').textContent = S.boss.name; });
    if (S.boss) set('bhp', Math.max(0, S.boss.hp / S.boss.max).toFixed(3), (v) => { document.querySelector('.boss i').style.transform = 'scaleX(' + v + ')'; });
  }

  // ---------- えがく ----------
  function draw(dt, now) {
    const world = S ? Math.floor((S.stage - 1) / 5) : 0;
    if (backWorld !== world) { back = Art.backdrop(world, W, 800, k, Sim.rng(world + 5)); fog = Art.mist(W, 800, Math.min(1, k), Sim.rng(9)); backWorld = world; }
    scroll = (scroll + dt * (S && S.boss ? 26 : 46)) % 800;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    const full = view.height / k;
    for (let y = scroll - 800; y < full; y += 800) ctx.drawImage(back, 0, y, W, 800.5);
    drift = (drift + dt * (S && S.boss ? 60 : 105)) % 800;
    for (let y = drift - 800; y < full; y += 800) ctx.drawImage(fog, 0, y, W, 800.5);
    if (S) {
      if (shake > 0) { shake -= dt; if (!calm) ctx.translate((Math.random() - .5) * shake * 16, (Math.random() - .5) * shake * 16); }
      ctx.translate(0, top); field(now);
      ctx.setTransform(k, 0, 0, k, 0, 0);
    }
    ctx.fillStyle = S && screen === 'play' ? 'rgba(200,215,255,.2)' : 'rgba(255,255,255,.5)'; // 遊ぶ時の雪は、弾とまちがえないようにうすく
    for (const f of flakes) { f.y += f.v * dt; f.x += Math.sin(now / 900 + f.r * 9) * 8 * dt; if (f.y > full) { f.y = -4; f.x = Math.random() * W; } ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill(); }
  }
  const MINE = .72;
  /** ふくろを大きくふり回す。通った所に、光のあとを残す。 */
  function swing(s) {
    if (s.a === undefined) return;
    const from = -Math.PI / 2 - s.swing * 2.1, tail = s.a - s.swing * Math.min(1.7, Math.abs(s.a - from)), size = 46, q = s.r - size * .42;
    for (let i = 0; i < 7; i++) { const b = tail + (s.a - tail) * i / 7; ctx.globalAlpha = .08; ctx.strokeStyle = i > 3 ? '#fff6d0' : '#ffd45e'; ctx.lineWidth = 8 + i * 4; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.arc(s.x, s.y, q, b, s.a, s.swing < 0); ctx.stroke(); }
    ctx.globalAlpha = 1; img('sack', s.x + Math.cos(s.a) * q, s.y + Math.sin(s.a) * q, size, s.a - Math.PI / 2); ctx.globalAlpha = MINE;
  }
  function field(now) {
    const p = S.p;
    for (const l of S.lasers) {
      const hot = l.t > l.warn;
      if (!hot) { ctx.fillStyle = 'rgba(255,70,110,' + (.14 + .12 * Math.sin(l.t * 22)) + ')'; ctx.fillRect(l.x - l.w, -top, l.w * 2, S.H + 80 + top); ctx.fillStyle = '#ff5a7d'; ctx.fillRect(l.x - l.w, 0, 1.5, S.H + 80); ctx.fillRect(l.x + l.w - 1.5, 0, 1.5, S.H + 80); } else { ctx.fillStyle = 'rgba(255,47,125,.75)'; ctx.fillRect(l.x - l.w, -top, l.w * 2, S.H + 80 + top); ctx.fillStyle = '#fff'; ctx.fillRect(l.x - l.w * .5, -top, l.w, S.H + 80 + top); }
    }
    for (const b of S.beams) { const g = ctx.createLinearGradient(b.x - b.r, 0, b.x + b.r, 0); g.addColorStop(0, 'rgba(125,255,207,0)'); g.addColorStop(.3, 'rgba(125,255,207,.6)'); g.addColorStop(.5, 'rgba(255,255,255,.85)'); g.addColorStop(.7, 'rgba(199,155,255,.6)'); g.addColorStop(1, 'rgba(199,155,255,0)'); ctx.fillStyle = g; ctx.fillRect(b.x - b.r, -top - 20, b.r * 2, b.y + top + 20); }
    for (const g of S.gems) g.heart ? img('heart', g.x, g.y, 24 + Math.sin(now / 150) * 2) : img(g.v > 2 ? 'gem2' : 'gem', g.x, g.y, (g.v > 2 ? 30 : 24) * (calm ? 1 : 1 + Math.sin(now / 170 + g.x) * .09));
    for (const e of S.foes) {
      ctx.globalAlpha = e.fade ? .2 : 1;
      if (e.warn) { ctx.fillStyle = e.warn === 2 ? 'rgba(255,70,90,.42)' : 'rgba(255,200,90,.22)'; ctx.fillRect(e.x - 13, e.y, 26, S.H + 60); }
      if (e.type === 'boss') { const m = 132 + Math.sin(now / 260) * 3; img('boss' + e.kind, e.x, e.y, m, e.angry && !calm ? Math.sin(now / 60) * .03 : 0, e.hit > .05); } else img(e.type, e.x, e.y, e.r * 2.5 * (1 + (e.puff || 0) * .3), e.type === 'soot' ? Math.sin(e.t * 4) * .2 : e.type === 'box' ? Math.sin(e.t * 5) * .06 : e.type === 'top' ? Math.sin(e.t * 16) * .2 : e.type === 'ufo' ? (e.tx - e.x) * .004 : 0, e.hit > 0 || (e.warn2 && Math.sin(now / 45) > .3));
      if (e.stop > 0) { ctx.fillStyle = 'rgba(160,225,255,.45)'; ctx.strokeStyle = '#d9f5ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 1.25, 0, 7); ctx.fill(); ctx.stroke(); }
    }
    ctx.globalAlpha = MINE; // 自分のこうげきは少しうすくして、敵の弾を目立たせる
    for (const s of S.shots) {
      if (s.swing) { swing(s); continue; }
      if (s.wave) { ctx.globalAlpha = MINE * Math.min(1, (s.far - s.from + s.y) / 60 + .1); ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(s.x, s.y + s.r * .9, s.r * 1.2, -Math.PI / 2 - .85, -Math.PI / 2 + .85); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = MINE; } else if (s.id === 'star') img('star', s.x, s.y, 15);
      else if (s.id === 'meteor') { ctx.strokeStyle = 'rgba(122,211,255,.6)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * .045, s.y - s.vy * .045); ctx.stroke(); img('star', s.x, s.y, 20); }
      else if (s.id === 'spark') img('star', s.x, s.y, 13, s.t * 9); else if (s.id === 'hanabi') img('hanabi', s.x, s.y, 27, s.t * 9); else if (s.id === 'yuki') img('yuki', s.x, s.y, 36, Math.atan2(s.vy, s.vx) + Math.PI / 2); else if (s.id === 'ring') img('candy', s.x, s.y, s.r * 2.1, s.t * 12); else if (s.id === 'pal') img(s.art, s.x, s.y, s.art === 'fire' ? 28 : 15, s.art === 'fire' ? Math.atan2(s.vy, s.vx) + Math.PI / 2 : 0);
      else if (s.id === 'candy') img('candy', s.x, s.y, s.r * 2.2, s.t * 14); else if (s.id === 'snow') img('snow', s.x, s.y, 17); else if (s.id === 'spin') img('deer', s.x, s.y, s.r * 2, s.a + Math.PI); else if (s.bomb) img('bomb', s.x, s.y, 27, s.t * 9); else img('deer', s.x, s.y, s.r * 2.3);
    }
    ctx.globalAlpha = 1;
    rings = rings.filter((r) => r.t < 1); for (const r of rings) { r.t += .06; const q = r.r * (.4 + r.t * .6); ctx.globalAlpha = Math.max(0, 1 - r.t) * .8; ctx.beginPath(); ctx.arc(r.x, r.y, q, 0, 7); if (r.fill) { ctx.fillStyle = 'rgba(255,212,94,.45)'; ctx.fill(); } ctx.strokeStyle = r.c; ctx.lineWidth = 3; ctx.stroke(); }
    parts = parts.filter((q) => q.t < q.life); for (const q of parts) { q.t += 1 / 60; q.x += q.vx / 60; q.y += q.vy / 60; ctx.globalAlpha = 1 - q.t / q.life; ctx.fillStyle = q.color; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
    // クリティカルの数字
    crits = crits.filter((q) => q.t < .7); ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    for (const q of crits) { q.t += 1 / 60; const s = 17 * (1 + Math.max(0, .12 - q.t) * 5); ctx.globalAlpha = Math.min(1, (.7 - q.t) * 4); ctx.font = '900 ' + s.toFixed(1) + 'px sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = '#7a1f2e'; ctx.strokeText(q.n + '!', q.x, q.y - q.t * 34); ctx.fillStyle = '#ffe14d'; ctx.fillText(q.n + '!', q.x, q.y - q.t * 34); }
    ctx.globalAlpha = 1;
    if (S.pal && S.state !== 'lose') { const a = S.pal, q = S.t - (a.act === undefined ? -9 : a.act); img('p_' + a.id, a.x, a.y - 8 + (calm ? 0 : Math.sin(now / 260) * 3) - (q < .3 ? Math.sin(q / .3 * Math.PI) * 9 : 0), 34); }
    if (S.state !== 'lose') {
      const fl = 13 + Math.sin(now / 40) * 4;
      for (const o of [-11, 11]) { ctx.fillStyle = '#ff9b3d'; ctx.beginPath(); ctx.ellipse(p.x + o, p.y + 11, 5, fl, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#fff2b0'; ctx.beginPath(); ctx.ellipse(p.x + o, p.y + 8, 2.5, fl * .55, 0, 0, 7); ctx.fill(); }
      if (!(p.inv > 0 && S.t > 1 && Math.floor(now / 70) % 2)) img('santa', p.x, p.y - 15, 58, Math.max(-.28, Math.min(.28, (p.lean || 0) * .05)));
      if (p.shield) { ctx.strokeStyle = 'rgba(125,255,207,.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y - 13, 36, 0, 7); ctx.stroke(); }
      // 当たるのは、この小さな丸だけ
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#d3202f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, 4.5, 0, 7); ctx.fill(); ctx.stroke();
    }
    // 敵の弾はいちばん上に描いて、見落とさないようにする
    for (const b of S.bullets) img('shot', b.x, b.y, b.r * 4.4); // まわりの光もふくめた大きさ。玉そのものは b.r * 2.5
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = prev ? Math.min(.05, (now - prev) / 1000) : 0; prev = now;
    if (screen === 'play' && S && !open()) {
      if (S.state === 'play') {
        const v = 330 * dt, x = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), y = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0); S.p.tx += x * v; S.p.ty += y * v;
        left += dt; let n = 0; while (left >= Sim.DT && n++ < 4 && S.state === 'play') { Sim.step(S); left -= Sim.DT; } if (n > 4) left = 0;
        events(); hud();
      }
      if (S.state === 'choose') pickSkill();
      else if (S.state === 'win' || S.state === 'lose') { ending += dt; if (ending > 1.7) { ending = -1e9; finish(); } }
    }
    if (screen === 'home' || screen === 'play') draw(open() ? 0 : dt, now);
  }

  // ---------- ボタンと設定 ----------
  $('toShop').onclick = $('mapShop').onclick = () => { Sound.wake(); toShop(); }; $('shopBack').onclick = () => show(shopFrom);
  $('toRoom').onclick = $('mapPal').onclick = () => { Sound.wake(); toRoom(); }; $('roomBack').onclick = () => show(roomFrom); $('toBook').onclick = () => { Sound.wake(); show('book'); }; $('bookBack').onclick = () => show('home');
  $('toStages').onclick = () => show('stages'); $('back').onclick = () => show('home');
  document.querySelectorAll('[data-open]').forEach((b) => { b.onclick = () => { Sound.wake(); $(b.dataset.open).showModal(); }; });
  document.querySelectorAll('[data-close]').forEach((b) => { b.onclick = () => b.closest('dialog').close(); });
  document.querySelectorAll('[data-set]').forEach((b) => { const q = b.dataset.set; b.checked = store.set[q]; const apply = () => { store.set[q] = b.checked; if (q !== 'easy') { Sound.on[q] = b.checked; Sound.refresh(); } }; apply(); b.onchange = () => { apply(); save(); if (q === 'easy') home(); }; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); Sound.sleep(); } else { prev = 0; Sound.wake(); } });
  addEventListener('resize', () => { const old = H; resize(); if (S && Math.abs(old - H) > 1) { S.H = Math.max(480, H); } });
  document.addEventListener('gesturestart', (e) => e.preventDefault()); document.addEventListener('contextmenu', (e) => e.preventDefault());
  window.Game = { get S() { return S; } }; // 動作テスト用
  resize(); paintTo($('heroSanta'), 'santa', 180); show('home'); requestAnimationFrame(frame);
})();
