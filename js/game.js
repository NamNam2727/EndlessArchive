/* 無限回廊アーカイブ / Endless Archive
   無限に続く大図書館を潜るリアルタイム・ローグライク。
   操作: スライド移動 / タップでスキル / フリックでダッシュ / ダブルタップで奥義 */
(function () {
'use strict';
var D = window.EA_DATA, ART = window.EA_ART, AU = window.EA_AUDIO;
var BASE = window.EA_BASE || '';
var TILE = 42;

/* ---------- utils ---------- */
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function dist2(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }
function hashStr(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function mulberry32(seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    var t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function fmt(n) { return Math.floor(n).toLocaleString('ja-JP'); }
function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

/* ---------- persistent meta ---------- */
var META_KEY = 'ea_meta_v1', RUN_KEY = 'ea_run_v1';
function loadMeta() {
  try {
    var m = JSON.parse(localStorage.getItem(META_KEY) || 'null');
    if (m && typeof m === 'object') return m;
  } catch (e) {}
  return { pages: 0, upgrades: {}, achievements: {}, seenRelics: {}, seenEnemies: {},
           stats: { runs: 0, deaths: 0, kills: 0, bosses: 0, bestFloor: 0, totalInk: 0 },
           lastClass: null, bestScore: 0 };
}
var meta = loadMeta();
function saveMeta() { try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (e) {} }
function loadRunSave() { try { return JSON.parse(localStorage.getItem(RUN_KEY) || 'null'); } catch (e) { return null; } }
function clearRunSave() { try { localStorage.removeItem(RUN_KEY); } catch (e) {} }
/* GRAVITYのブラウザはアプリを閉じるとlocalStorageが消えるため、
   長期保存は「引き継ぎコード」でプレイヤー自身に保管してもらう方式にする。 */
function currentRunSnapshot() {
  if (!G.player || G.state === 'result') return loadRunSave();
  var p = G.player;
  return { seedStr: G.seedStr, floor: G.floor, classId: p.cls.id, hp: p.hp,
    kills: G.kills, bossesKilled: G.bossesKilled, ink: G.ink, pagesRun: G.pagesRun,
    relics: G.relics, level: G.level, xp: G.xp, xpNext: G.xpNext, runTime: G.runTime,
    blessingId: G.blessing ? G.blessing.id : null };
}
function encodeSave(includeRun) {
  function idxList(obj, arr) {
    var out = [];
    arr.forEach(function (item, i) { if (obj[item.id]) out.push(i); });
    return out;
  }
  var data = {
    v: 1, pages: meta.pages, up: meta.upgrades, ach: idxList(meta.achievements, D.achievements),
    sr: idxList(meta.seenRelics, D.relics),
    se: idxList(meta.seenEnemies, D.enemies.concat(D.bosses)),
    st: meta.stats, lc: meta.lastClass, bs: meta.bestScore,
    run: includeRun ? currentRunSnapshot() : null
  };
  var json = JSON.stringify(data);
  var b64 = btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return 'EA1.' + b64 + '.' + hashStr(json).toString(36);
}
function decodeSave(code) {
  code = String(code || '').trim();
  var parts = code.split('.');
  if (parts.length !== 3 || parts[0] !== 'EA1') return null;
  var b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  var json;
  try { json = decodeURIComponent(escape(atob(b64))); } catch (e) { return null; }
  if (hashStr(json).toString(36) !== parts[2]) return null;
  try { return JSON.parse(json); } catch (e) { return null; }
}
function applySaveCode(code) {
  var data = decodeSave(code);
  if (!data || data.v !== 1) return false;
  function idxObj(list, arr) {
    var out = {};
    (list || []).forEach(function (i) { if (arr[i]) out[arr[i].id] = 1; });
    return out;
  }
  meta = {
    pages: Math.max(0, Math.floor(data.pages || 0)),
    upgrades: (data.up && typeof data.up === 'object') ? data.up : {},
    achievements: idxObj(data.ach, D.achievements),
    seenRelics: idxObj(data.sr, D.relics),
    seenEnemies: idxObj(data.se, D.enemies.concat(D.bosses)),
    stats: Object.assign({ runs: 0, deaths: 0, kills: 0, bosses: 0, bestFloor: 0, totalInk: 0 }, data.st || {}),
    lastClass: data.lc || null, bestScore: data.bs || 0
  };
  saveMeta();
  if (data.run && data.run.seedStr && data.run.floor) {
    try { localStorage.setItem(RUN_KEY, JSON.stringify(data.run)); } catch (e) {}
  } else clearRunSave();
  return true;
}
function copyText(text, done) {
  function fallback() {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.focus(); ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
    done(ok);
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
  } else fallback();
}

/* ---------- images ---------- */
var IMG = {};
['keyart', 'biomes', 'bosses', 'heroes'].forEach(function (name) {
  var im = new Image(); im.src = BASE + 'assets/' + name + '.jpg'; IMG[name] = im;
});
var BIOME_CELL = { ember: 0, frost: 1, spore: 2, rain: 3, gear: 4, void: 5 };
var WEAPON_CELL = { slash: 0, bolt: 1, orbit: 2 };

/* ---------- DOM ---------- */
var app, canvas, ctx, W = 0, H = 0, DPR = 1;
var screens = {}, hud = {};
function buildDOM() {
  app = document.getElementById('app');
  app.innerHTML = '';
  canvas = el('canvas'); canvas.id = 'ea-canvas'; app.appendChild(canvas);
  ctx = canvas.getContext('2d');

  var joy = el('div'); joy.id = 'ea-joy'; joy.innerHTML = '<div id="ea-joy-knob"></div>'; app.appendChild(joy);
  hud.joy = joy; hud.joyKnob = joy.firstChild;

  var h = el('div'); h.id = 'ea-hud'; h.className = 'ea-hidden';
  h.innerHTML =
    '<div class="ea-hud-top"><div class="ea-hud-left">' +
    '<div class="ea-bar"><div class="ea-bar-fill" id="ea-hp-fill"></div><div class="ea-bar-label" id="ea-hp-label"></div></div>' +
    '<div class="ea-bar ea-xpbar"><div class="ea-bar-fill" id="ea-xp-fill"></div></div>' +
    '<div class="ea-bar ea-ultbar"><div class="ea-bar-fill" id="ea-ult-fill"></div></div>' +
    '<div class="ea-hud-stats" id="ea-hud-stats"></div></div>' +
    '<div class="ea-hud-btns">' +
    '<button class="ea-icon-btn" id="ea-btn-bag" aria-label="持ち物">🎒</button>' +
    '<button class="ea-icon-btn" id="ea-btn-pause" aria-label="一時停止">⏸️</button>' +
    '</div></div>' +
    '<div id="ea-bossbar" class="ea-hidden"><div id="ea-boss-name"></div>' +
    '<div class="ea-boss-track"><div id="ea-boss-fill"></div></div></div>' +
    '<button id="ea-ult-btn" class="ea-hidden"><span style="font-size:22px">🌟</span><span>奥義</span></button>' +
    '<button id="ea-skill-btn"><span class="ea-skill-icon" id="ea-skill-icon">✨</span>' +
    '<span class="ea-skill-name" id="ea-skill-name">スキル</span><span id="ea-skill-cd"></span></button>';
  app.appendChild(h); hud.root = h;
  ['hp-fill', 'hp-label', 'xp-fill', 'ult-fill', 'hud-stats', 'bossbar', 'boss-name', 'boss-fill',
   'skill-btn', 'skill-icon', 'skill-name', 'skill-cd', 'ult-btn'].forEach(function (id) {
    hud[id.replace(/-([a-z])/g, function (_, c) { return c.toUpperCase(); })] = h.querySelector('#ea-' + id);
  });
  hud.btnBag = h.querySelector('#ea-btn-bag'); hud.btnPause = h.querySelector('#ea-btn-pause');

  hud.toast = el('div'); hud.toast.id = 'ea-toast'; app.appendChild(hud.toast);
  hud.banner = el('div'); hud.banner.id = 'ea-floor-banner';
  hud.banner.innerHTML = '<div class="ea-fb-floor"></div><div class="ea-fb-name"></div><div class="ea-fb-desc"></div>';
  app.appendChild(hud.banner);
  hud.bossIntro = el('div'); hud.bossIntro.id = 'ea-boss-intro';
  hud.bossIntro.innerHTML = '<div class="ea-bi-img"></div><div class="ea-bi-veil"></div>' +
    '<div class="ea-bi-title"></div><div class="ea-bi-name"></div><div class="ea-bi-desc"></div>';
  app.appendChild(hud.bossIntro);

  ['title', 'class', 'meta', 'codex', 'help', 'pause', 'bag', 'levelup', 'shop', 'event', 'result'].forEach(function (name) {
    var s = el('div', 'ea-screen ea-hidden'); s.id = 'ea-screen-' + name; app.appendChild(s); screens[name] = s;
  });
  resize();
}
function resize() {
  W = window.innerWidth; H = window.innerHeight;
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
  document.documentElement.style.setProperty('--exclusion-height', (H >= 812 ? 98 : 74) + 'px');
}
window.addEventListener('resize', function () { if (canvas) resize(); });
document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
document.addEventListener('dblclick', function (e) { e.preventDefault(); });

var toastTimer = 0;
function toast(msg, ms) {
  hud.toast.innerHTML = msg; hud.toast.style.opacity = '1';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { hud.toast.style.opacity = '0'; }, ms || 2400);
}
function showBanner(floorLabel, name, desc, ms) {
  hud.banner.children[0].textContent = floorLabel;
  hud.banner.children[1].textContent = name;
  hud.banner.children[2].innerHTML = desc || '';
  hud.banner.style.opacity = '1';
  setTimeout(function () { hud.banner.style.opacity = '0'; }, ms || 2600);
}
function showScreen(name) {
  Object.keys(screens).forEach(function (k) { screens[k].classList.toggle('ea-hidden', k !== name); });
  hud.root.classList.toggle('ea-hidden', !(name === null && G.state === 'playing'));
}
function sfx(name, opt) { try { AU.sfx(name, opt); } catch (e) {} }

/* ---------- game state ---------- */
var G = {
  state: 'title', t: 0, shake: 0, hitstop: 0, slowmo: 0,
  seedStr: '', rng: Math.random, floor: 1, biome: null,
  map: null, rooms: [], props: [], enemies: [], projectiles: [], eProjectiles: [],
  pickups: [], particles: [], texts: [], hazards: [], slashes: [],
  player: null, cam: { x: 0, y: 0 }, boss: null, bossDefeated: false,
  kills: 0, ink: 0, pagesRun: 0, relics: {}, level: 1, xp: 0, xpNext: 12,
  levelQueue: 0, buffAtk: 1, scoreSent: false, newAchievements: [],
  timeStop: 0, runTime: 0, daily: false, interactCd: 0, hazardTimer: 4,
  titleParticles: [], blessing: null
};
var BLESSINGS = [
  { id:'blade', icon:'⚔️', name:'焔の祝福', desc:'攻撃力+12%', mods:{dmg:0.12} },
  { id:'life', icon:'❤️', name:'命の祝福', desc:'最大HP+35・回復量アップ', mods:{hp:35, regen:0.25} },
  { id:'greed', icon:'🖋️', name:'欲の祝福', desc:'インク+25%・運+3', mods:{inkGain:0.25, luck:3} },
  { id:'wind', icon:'💨', name:'風の祝福', desc:'移動+10%・ダッシュ短縮', mods:{speed:0.10, dashCd:-0.3} }
];
function blessingById(id){ for(var i=0;i<BLESSINGS.length;i++) if(BLESSINGS[i].id===id) return BLESSINGS[i]; return null; }
function biomeForFloor(f) { return D.biomes[Math.floor((f - 1) / 5) % D.biomes.length]; }
function floorRng(f) { return mulberry32(hashStr(G.seedStr + ':' + f)); }

/* ---------- stats ---------- */
function aggregateMods() {
  var mods = {};
  function add(m, stacks) {
    if (!m) return;
    Object.keys(m).forEach(function (k) { mods[k] = (mods[k] || 0) + m[k] * stacks; });
  }
  D.meta.forEach(function (m) { add(m.mods, meta.upgrades[m.id] || 0); });
  if (G.blessing) add(G.blessing.mods, 1);
  Object.keys(G.relics).forEach(function (id) {
    var r = relicById(id); if (r) add(r.mods, G.relics[id]);
  });
  return mods;
}
function relicById(id) { for (var i = 0; i < D.relics.length; i++) if (D.relics[i].id === id) return D.relics[i]; return null; }
function classById(id) { for (var i = 0; i < D.classes.length; i++) if (D.classes[i].id === id) return D.classes[i]; return D.classes[0]; }
function computeStats(cls) {
  var m = aggregateMods();
  return {
    maxHp: Math.round(cls.hp + (m.hp || 0) + (G.level - 1) * 5),
    speed: cls.speed * (1 + (m.speed || 0)),
    damage: cls.damage * (1 + (m.dmg || 0)) * (1 + (G.level - 1) * 0.045) * G.buffAtk,
    rate: cls.attackRate * (1 + (m.rate || 0)),
    range: cls.range * (1 + (m.area || 0)),
    armor: m.armor || 0, crit: 0.05 + (m.crit || 0), critDmg: 1.8 + (m.critDmg || 0),
    magnet: 90 * (1 + (m.magnet || 0)), regen: m.regen || 0, lifesteal: m.lifesteal || 0,
    projectiles: 1 + Math.floor(m.projectiles || 0), area: 1 + (m.area || 0),
    skillCd: cls.skill.cooldown * Math.max(0.35, 1 + (m.cooldown || 0)),
    dashCd: 1.6 * Math.max(0.35, 1 + (m.dashCd || 0)),
    luck: m.luck || 0, inkGain: 1 + (m.inkGain || 0), xpGain: 1 + (m.xpGain || 0),
    thorns: m.thorns || 0, shieldMax: m.shield || 0, revive: Math.floor(m.revive || 0),
    fire: m.fire || 0, frost: m.frost || 0, lightning: m.lightning || 0,
    voidP: m.void || 0, blood: m.blood || 0, star: m.star || 0, mods: m
  };
}
function refreshPlayerStats(keepRatio) {
  var p = G.player; if (!p) return;
  var oldMax = p.stats ? p.stats.maxHp : null;
  p.stats = computeStats(p.cls);
  if (oldMax && keepRatio) p.hp = clamp(p.hp * p.stats.maxHp / oldMax, 1, p.stats.maxHp);
  p.hp = clamp(p.hp, 0, p.stats.maxHp);
  p.shield = Math.min(p.shield || 0, p.stats.shieldMax);
}
function score() {
  return (G.floor - 1) * 1000 + G.kills * 10 + (G.bossesKilled || 0) * 500 +
         G.level * 100 + Object.keys(G.relics).length * 50 + Math.floor(G.ink / 2);
}

/* ---------- title / menus ---------- */
function dailySeed() {
  var d = new Date();
  return 'DAILY-' + d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}
function renderTitle() {
  G.state = 'title';
  var s = screens.title;
  var run = loadRunSave();
  s.innerHTML =
    '<div class="ea-keyart" style="background-image:url(' + BASE + 'assets/keyart.jpg)"></div><div class="ea-veil"></div>' +
    '<div class="ea-title-wrap"><div class="ea-title-sub">無限に続く大図書館</div>' +
    '<h1 class="ea-title">無限回廊<br>アーカイブ</h1>' +
    '<div class="ea-title-en">ENDLESS ARCHIVE</div>' +
    '<div class="ea-ornament"><span>✦</span></div></div>' +
    '<div class="ea-menu">' +
    (run ? '<button class="ea-btn primary" id="ea-continue">📖 続きから（地下' + run.floor + '階）</button>' : '') +
    '<button class="ea-btn ' + (run ? '' : 'primary') + '" id="ea-start">🗝️ アーカイブへ潜る</button>' +
    '<button class="ea-btn" id="ea-daily">🌙 本日の回廊（日替わり）</button>' +
    '<div class="ea-row"><button class="ea-btn small" id="ea-meta-btn">🏛️ 書庫の強化</button>' +
    '<button class="ea-btn small" id="ea-codex-btn">📚 図鑑</button>' +
    '<button class="ea-btn small" id="ea-help-btn">❓ 遊び方</button></div>' +
    '<div class="ea-row"><button class="ea-btn small" id="ea-sound-btn">' + (AU.isMuted() ? '🔇 音 OFF' : '🔊 音 ON') + '</button>' +
    '<button class="ea-btn small" id="ea-seed-btn">🎲 シード指定</button>' +
    '<button class="ea-btn small" id="ea-code-btn">🔑 引き継ぎ</button></div>' +
    '</div>' +
    '<div class="ea-foot">最高到達 地下' + (meta.stats.bestFloor || 0) + '階 ／ ベストスコア ' + fmt(meta.bestScore) +
    '<br>所持ページ 📄 ' + fmt(meta.pages) + '　討伐 ' + fmt(meta.stats.kills) + '体' +
    '<br>⚠️ アプリを閉じると記録が消えます。「引き継ぎ」コードを保管してください</div>';
  showScreen('title');
  function on(id, fn) { var b = s.querySelector(id); if (b) b.addEventListener('click', function () { AU.init(); sfx('click'); fn(); }); }
  on('#ea-start', function () { renderClassSelect(''); });
  on('#ea-daily', function () { renderClassSelect(dailySeed()); });
  on('#ea-continue', function () { continueRun(run); });
  on('#ea-meta-btn', renderMeta);
  on('#ea-codex-btn', function () { renderCodex('relics'); });
  on('#ea-help-btn', renderHelp);
  on('#ea-sound-btn', function () { AU.setMuted(!AU.isMuted()); renderTitle(); });
  on('#ea-seed-btn', renderSeedInput);
  on('#ea-code-btn', renderSaveCode);
  AU.stopBgm();
}
function renderSeedInput() {
  var s = screens.help;
  s.innerHTML = '<div class="ea-panel"><h2>シード指定</h2>' +
    '<p class="ea-lead">同じシードなら、同じ回廊が生成されます。<br>友達と同じ迷宮に挑めます。</p>' +
    '<input class="ea-seed-input" id="ea-seed-input" maxlength="24" placeholder="例: MOONLIGHT">' +
    '<div style="height:14px"></div><button class="ea-btn primary" id="ea-seed-go">この回廊へ潜る</button>' +
    '<div style="height:10px"></div><button class="ea-btn" id="ea-back">戻る</button></div>';
  showScreen('help');
  s.querySelector('#ea-back').addEventListener('click', renderTitle);
  s.querySelector('#ea-seed-go').addEventListener('click', function () {
    var v = s.querySelector('#ea-seed-input').value.trim();
    renderClassSelect(v ? v.toUpperCase() : '');
  });
}
function renderSaveCode() {
  G.state = 'help';
  var s = screens.help;
  var code = encodeSave(true);
  var run = loadRunSave();
  s.innerHTML = '<div class="ea-panel"><h2>🔑 引き継ぎコード</h2>' +
    '<p class="ea-lead">アプリを閉じると記録が消えてしまうため、<br>このコードをメモやチャットに保管してください。<br>' +
    '次に開いた時、下に貼り付けると復元できます。' +
    (run ? '<br>（地下' + run.floor + '階の途中経過も含まれます）' : '') + '</p>' +
    '<textarea class="ea-code-box" id="ea-code-out" readonly>' + esc(code) + '</textarea>' +
    '<div style="height:10px"></div><button class="ea-btn primary" id="ea-code-copy">📋 コードをコピー</button>' +
    '<div style="height:16px"></div>' +
    '<textarea class="ea-code-box" id="ea-code-in" placeholder="保管したコードをここに貼り付け"></textarea>' +
    '<div style="height:10px"></div><button class="ea-btn" id="ea-code-apply">📥 コードから復元する</button>' +
    '<div style="height:10px"></div><button class="ea-btn" id="ea-back">戻る</button></div>';
  showScreen('help');
  s.querySelector('#ea-back').addEventListener('click', renderTitle);
  s.querySelector('#ea-code-copy').addEventListener('click', function () {
    copyText(code, function (ok) {
      toast(ok ? '📋 コピーしました。安全な場所に保管してください' : 'コピーできませんでした。コードを長押しで選択してください', 3200);
      sfx(ok ? 'relic' : 'click');
    });
  });
  s.querySelector('#ea-code-apply').addEventListener('click', function () {
    var v = s.querySelector('#ea-code-in').value;
    if (applySaveCode(v)) { sfx('relic'); toast('📥 復元しました', 2400); renderTitle(); }
    else { sfx('click'); toast('コードが正しくありません。コピーの欠けがないか確認してください', 3200); }
  });
}
var pendingSeed = '';
function renderClassSelect(seedStr) {
  pendingSeed = seedStr || '';
  G.state = 'class';
  var s = screens.class;
  var selId = meta.lastClass || D.classes[0].id;
  var cards = D.classes.map(function (c) {
    var cell = WEAPON_CELL[c.weapon] || 0;
    return '<div class="ea-card' + (c.id === selId ? ' sel' : '') + '" data-id="' + c.id + '">' +
      '<div class="ea-card-img" style="background-image:url(' + BASE + 'assets/heroes.jpg);background-position:' + (cell * 50) + '% center"></div>' +
      '<div class="ea-card-name">' + c.icon + ' ' + esc(c.name) + '</div>' +
      '<div class="ea-card-sub">' + esc(c.title) + '</div>' +
      '<div class="ea-card-desc">' + esc(c.desc) + '<br><br>❤️ ' + c.hp + '　⚔️ ' + c.damage +
      '<br>✨ ' + esc(c.skill.name) + '<br>🌿 ' + esc(c.passive.name) + '：' + esc(c.passive.desc) + '</div></div>';
  }).join('');
  s.innerHTML = '<div class="ea-panel compact"><h2>司書を選ぶ</h2>' +
    '<p class="ea-lead">' + (pendingSeed ? 'シード「' + esc(pendingSeed) + '」の回廊へ' : '誰としてアーカイブに潜りますか？') + '</p>' +
    '<div class="ea-cards">' + cards + '</div>' +
    '<p class="ea-lead" style="margin:14px 0 8px">✨ 開始時の祝福を1つ選ぶ（この探索のみ）</p>' +
    '<div class="ea-row" id="ea-blessings">' + BLESSINGS.map(function (b) {
      return '<button class="ea-btn small ea-blessing" data-blessing="' + b.id + '">' + b.icon + ' ' + b.name +
        '<br><span style="font-size:11px;color:#c9d1f2">' + b.desc + '</span></button>';
    }).join('') + '</div><div style="height:14px"></div>' +
    '<button class="ea-btn primary" id="ea-go">🗝️ 潜入する</button>' +
    '<div style="height:10px"></div><button class="ea-btn" id="ea-back">戻る</button></div>';
  showScreen('class');
  s.querySelectorAll('.ea-card').forEach(function (card) {
    card.addEventListener('click', function () {
      selId = card.getAttribute('data-id'); sfx('select');
      s.querySelectorAll('.ea-card').forEach(function (c2) { c2.classList.toggle('sel', c2 === card); });
    });
  });
  var blessingId = BLESSINGS[0].id;
  function markBlessing() {
    s.querySelectorAll('.ea-blessing').forEach(function (b) {
      var on = b.getAttribute('data-blessing') === blessingId;
      b.style.borderColor = on ? '#ffe2a0' : '';
      b.style.boxShadow = on ? '0 0 0 1px #ffe2a0,0 0 20px rgba(232,196,118,.45)' : '';
    });
  }
  s.querySelectorAll('.ea-blessing').forEach(function (b) {
    b.addEventListener('click', function () { blessingId = b.getAttribute('data-blessing'); sfx('select'); markBlessing(); });
  });
  markBlessing();
  s.querySelector('#ea-back').addEventListener('click', renderTitle);
  s.querySelector('#ea-go').addEventListener('click', function () {
    meta.lastClass = selId; saveMeta();
    startRun(selId, pendingSeed, blessingId);
  });
}
function renderMeta() {
  G.state = 'meta';
  var s = screens.meta;
  var items = D.meta.map(function (m) {
    var lv = meta.upgrades[m.id] || 0;
    var cost = Math.round(m.costBase * Math.pow(1.7, lv));
    var maxed = lv >= m.max;
    return '<div class="ea-list-item"><div class="ea-li-icon">' + m.icon + '</div>' +
      '<div class="ea-li-main"><div class="ea-li-name">' + esc(m.name) + ' <span style="color:#5ee7d8">Lv.' + lv + '/' + m.max + '</span></div>' +
      '<div class="ea-li-desc">' + esc(m.desc) + '</div></div>' +
      '<div class="ea-li-side"><button class="ea-btn small" data-meta="' + m.id + '" ' +
      (maxed || meta.pages < cost ? 'disabled' : '') + '>' + (maxed ? 'MAX' : '📄 ' + cost) + '</button></div></div>';
  }).join('');
  s.innerHTML = '<div class="ea-panel"><h2>🏛️ 書庫の強化</h2>' +
    '<p class="ea-lead">潜るたびに集まるページで司書を強化できます。<br>アプリを閉じると消えるので、🔑引き継ぎコードで保管を。<br>所持ページ 📄 <b style="color:#f7e3ac">' + fmt(meta.pages) + '</b></p>' +
    '<div class="ea-scroll">' + items + '</div><div style="height:12px"></div>' +
    '<button class="ea-btn" id="ea-back">戻る</button></div>';
  showScreen('meta');
  s.querySelector('#ea-back').addEventListener('click', renderTitle);
  s.querySelectorAll('[data-meta]').forEach(function (b) {
    b.addEventListener('click', function () {
      var m = D.meta.filter(function (x) { return x.id === b.getAttribute('data-meta'); })[0];
      var lv = meta.upgrades[m.id] || 0;
      var cost = Math.round(m.costBase * Math.pow(1.7, lv));
      if (lv >= m.max || meta.pages < cost) return;
      meta.pages -= cost; meta.upgrades[m.id] = lv + 1; saveMeta(); sfx('relic'); renderMeta();
    });
  });
}
function renderCodex(tab) {
  G.state = 'codex';
  var s = screens.codex;
  var body = '';
  if (tab === 'relics') {
    body = '<div class="ea-grid">' + D.relics.map(function (r) {
      var seen = meta.seenRelics[r.id];
      return '<div class="ea-grid-item' + (seen ? '' : ' locked') + '" data-tip="' +
        esc(seen ? r.name + '：' + r.desc : 'まだ見ていないレリック') + '">' +
        '<div class="ea-gi-icon">' + (seen ? r.icon : '❔') + '</div>' +
        '<div class="ea-gi-name">' + (seen ? esc(r.name) : '？？？') + '</div></div>';
    }).join('') + '</div>';
  } else if (tab === 'enemies') {
    body = '<div class="ea-grid">' + D.enemies.concat(D.bosses).map(function (e) {
      var seen = meta.seenEnemies[e.id];
      return '<div class="ea-grid-item' + (seen ? '' : ' locked') + '" data-tip="' +
        esc(seen ? e.name + '：' + e.desc : 'まだ出会っていない存在') + '">' +
        '<div class="ea-gi-icon">' + (seen ? e.icon : '❔') + '</div>' +
        '<div class="ea-gi-name">' + (seen ? esc(e.name) : '？？？') + '</div></div>';
    }).join('') + '</div>';
  } else {
    body = D.achievements.map(function (a) {
      var got = meta.achievements[a.id];
      return '<div class="ea-list-item" style="' + (got ? '' : 'opacity:.45') + '">' +
        '<div class="ea-li-icon">' + (got ? a.icon : '🔒') + '</div>' +
        '<div class="ea-li-main"><div class="ea-li-name">' + esc(a.name) + '</div>' +
        '<div class="ea-li-desc">' + esc(a.desc) + '</div></div></div>';
    }).join('');
  }
  s.innerHTML = '<div class="ea-panel"><h2>📚 図鑑</h2>' +
    '<p class="ea-lead" id="ea-codex-tip">項目をタップすると説明が出ます</p>' +
    '<div class="ea-tabs">' +
    '<div class="ea-tab' + (tab === 'relics' ? ' sel' : '') + '" data-tab="relics">レリック ' +
      Object.keys(meta.seenRelics).length + '/' + D.relics.length + '</div>' +
    '<div class="ea-tab' + (tab === 'enemies' ? ' sel' : '') + '" data-tab="enemies">魔物 ' +
      Object.keys(meta.seenEnemies).length + '/' + (D.enemies.length + D.bosses.length) + '</div>' +
    '<div class="ea-tab' + (tab === 'ach' ? ' sel' : '') + '" data-tab="ach">実績 ' +
      Object.keys(meta.achievements).length + '/' + D.achievements.length + '</div></div>' +
    '<div class="ea-scroll">' + body + '</div><div style="height:12px"></div>' +
    '<button class="ea-btn" id="ea-back">戻る</button></div>';
  showScreen('codex');
  s.querySelector('#ea-back').addEventListener('click', renderTitle);
  s.querySelectorAll('[data-tab]').forEach(function (t) {
    t.addEventListener('click', function () { sfx('click'); renderCodex(t.getAttribute('data-tab')); });
  });
  s.querySelectorAll('[data-tip]').forEach(function (item) {
    item.addEventListener('click', function () {
      s.querySelector('#ea-codex-tip').textContent = item.getAttribute('data-tip'); sfx('select');
    });
  });
}
function renderHelp() {
  G.state = 'help';
  var s = screens.help;
  s.innerHTML = '<div class="ea-panel"><h2>❓ 遊び方</h2><div class="ea-scroll"><div class="ea-help-body">' +
    '<b>目的</b><br>無限に続く大図書館「アーカイブ」を、できるだけ深く潜るローグライクです。階層が深いほどスコアが伸びます。<br><br>' +
    '<b>操作（指1本）</b><br>👆 スライド：移動（攻撃は自動）<br>👆 タップ：スキル発動<br>💨 フリック：ダッシュ（無敵）<br>🌟 ダブルタップ：奥義（ゲージMAX時）<br><br>' +
    '<b>探索</b><br>階段🌀で次の階層へ。5階ごとに守護者（ボス）が待ち受けます。宝箱・商人・祭壇・泉・謎のイベント部屋を探しましょう。地図は左上に表示されます。<br><br>' +
    '<b>成長</b><br>魔物を倒して結晶を集めるとレベルアップし、レリックを1つ選べます。同じ系統（炎・氷・雷・虚無など）を重ねるとシナジーが強くなります。インク🖋️は商人との取引、ページ📄は永続強化に使います。<br><br>' +
    '<b>終わりと引き継ぎ</b><br>倒れるか、一時停止から「帰還する」を選ぶと終了。アプリを閉じると記録が消えてしまうため、リザルト画面やタイトルの「🔑引き継ぎ」でコードをコピーして保管し、次に開いた時に貼り付けて復元してください。途中経過もコードに含まれます。' +
    '</div></div><div style="height:12px"></div><button class="ea-btn" id="ea-back">戻る</button></div>';
  showScreen('help');
  s.querySelector('#ea-back').addEventListener('click', renderTitle);
}
function renderPause() {
  if (G.state !== 'playing') return;
  G.state = 'pause';
  var s = screens.pause;
  s.innerHTML = '<div class="ea-panel"><h2>⏸️ 一時停止</h2>' +
    '<p class="ea-lead">地下' + G.floor + '階 ／ ' + esc(G.biome.name) + '<br>シード「' + esc(G.seedStr) + '」</p>' +
    '<button class="ea-btn primary" id="ea-resume">📖 探索に戻る</button><div style="height:10px"></div>' +
    '<button class="ea-btn" id="ea-sound">' + (AU.isMuted() ? '🔇 音 OFF' : '🔊 音 ON') + '</button><div style="height:10px"></div>' +
    '<button class="ea-btn" id="ea-copy-code">🔑 引き継ぎコードをコピー（途中経過入り）</button><div style="height:10px"></div>' +
    '<button class="ea-btn" id="ea-retire">🏠 帰還する（スコア確定）</button></div>';
  showScreen('pause');
  s.querySelector('#ea-resume').addEventListener('click', function () { sfx('click'); resumePlay(); });
  s.querySelector('#ea-sound').addEventListener('click', function () { AU.setMuted(!AU.isMuted()); G.state = 'playing'; renderPause(); });
  s.querySelector('#ea-copy-code').addEventListener('click', function () {
    saveRun();
    copyText(encodeSave(true), function (ok) {
      toast(ok ? '📋 コピーしました。安全な場所に保管してください' : 'コピーできませんでした。タイトルの「引き継ぎ」から長押しで選択してください', 3400);
      sfx(ok ? 'relic' : 'click');
    });
  });
  s.querySelector('#ea-retire').addEventListener('click', function () { sfx('click'); endRun(false, true); });
}
function resumePlay() { G.state = 'playing'; showScreen(null); }
function renderBag() {
  if (G.state !== 'playing') return;
  G.state = 'bag';
  var p = G.player, st = p.stats;
  var relicList = Object.keys(G.relics).map(function (id) {
    var r = relicById(id);
    return '<div class="ea-list-item"><div class="ea-li-icon">' + r.icon + '</div>' +
      '<div class="ea-li-main"><div class="ea-li-name">' + esc(r.name) + (G.relics[id] > 1 ? ' ×' + G.relics[id] : '') + '</div>' +
      '<div class="ea-li-desc">' + esc(r.desc) + '</div></div></div>';
  }).join('') || '<p class="ea-lead">まだレリックを持っていません</p>';
  var s = screens.bag;
  s.innerHTML = '<div class="ea-panel"><h2>🎒 ' + esc(p.cls.name) + '</h2>' +
    '<p class="ea-lead">Lv.' + G.level + '　❤️ ' + Math.ceil(p.hp) + '/' + st.maxHp +
    '　⚔️ ' + Math.round(st.damage) + '　🏃 ' + Math.round(st.speed) +
    '<br>🛡️ 防御 ' + Math.round(st.armor) + '　🎯 会心 ' + Math.round(st.crit * 100) + '%' +
    '　🖋️ ' + fmt(G.ink) + '　📄 ' + fmt(G.pagesRun) + '</p>' +
    '<div class="ea-scroll">' + relicList + '</div><div style="height:12px"></div>' +
    '<button class="ea-btn primary" id="ea-close">閉じる</button></div>';
  showScreen('bag');
  s.querySelector('#ea-close').addEventListener('click', function () { sfx('click'); resumePlay(); });
}

/* ---------- run lifecycle ---------- */
function startRun(classId, seedStr, blessingId) {
  G.blessing = blessingById(blessingId);
  var cls = classById(classId);
  G.seedStr = seedStr || ('ARCHIVE-' + Math.floor(Math.random() * 899999 + 100000));
  G.daily = G.seedStr.indexOf('DAILY-') === 0;
  G.floor = 1; G.kills = 0; G.bossesKilled = 0; G.ink = 30; G.pagesRun = 0;
  G.relics = {}; G.level = 1; G.xp = 0; G.xpNext = 12; G.levelQueue = 0;
  G.buffAtk = 1; G.scoreSent = false; G.newAchievements = []; G.runTime = 0;
  G.player = newPlayer(cls);
  refreshPlayerStats(false);
  G.player.hp = G.player.stats.maxHp;
  G.player.shield = G.player.stats.shieldMax;
  meta.stats.runs++; saveMeta();
  genFloor(1);
  G.state = 'playing'; showScreen(null);
  hud.skillIcon.textContent = cls.skill.icon;
  hud.skillName.textContent = cls.skill.name;
  toast('👆 スライドで移動　タップで「' + esc(cls.skill.name) + '」<br>💨 フリックでダッシュ', 3600);
}
function newPlayer(cls) {
  return { cls: cls, x: 0, y: 0, vx: 0, vy: 0, r: 17, dir: -Math.PI / 2, hp: cls.hp,
           shield: 0, stats: null, attackCd: 0, skillCd: 0, dashCd: 0, dashTime: 0,
           dashDir: 0, invuln: 0, ult: 0, orbitAngle: 0, moving: false, flash: 0,
           reviveLeft: 0, hurtCd: 0 };
}
function saveRun() {
  try { localStorage.setItem(RUN_KEY, JSON.stringify(currentRunSnapshot())); } catch (e) {}
}
function continueRun(run) {
  if (!run) { renderTitle(); return; }
  G.seedStr = run.seedStr; G.daily = G.seedStr.indexOf('DAILY-') === 0;
  G.floor = run.floor; G.kills = run.kills || 0; G.bossesKilled = run.bossesKilled || 0;
  G.ink = run.ink || 0; G.pagesRun = run.pagesRun || 0; G.relics = run.relics || {};
  G.level = run.level || 1; G.xp = run.xp || 0; G.xpNext = run.xpNext || 12;
  G.levelQueue = 0; G.buffAtk = 1; G.scoreSent = false; G.newAchievements = [];
  G.runTime = run.runTime || 0;
  G.blessing = blessingById(run.blessingId);
  G.player = newPlayer(classById(run.classId));
  refreshPlayerStats(false);
  G.player.hp = clamp(run.hp || G.player.stats.maxHp, 1, G.player.stats.maxHp);
  G.player.shield = G.player.stats.shieldMax;
  genFloor(G.floor);
  G.state = 'playing'; showScreen(null);
  hud.skillIcon.textContent = G.player.cls.skill.icon;
  hud.skillName.textContent = G.player.cls.skill.name;
  toast('📖 地下' + G.floor + '階から再開しました', 2400);
}

/* ---------- floor generation ---------- */
function genFloor(floor) {
  G.floor = floor;
  G.biome = biomeForFloor(floor);
  var rng = floorRng(floor);
  G.rng = rng;
  var isBoss = floor % 5 === 0;
  var Wd = isBoss ? 30 : 46, Ht = isBoss ? 30 : 46;
  var grid = [];
  for (var y = 0; y < Ht; y++) { grid.push(new Array(Wd).fill(1)); } // 1=wall 0=floor
  var rooms = [];
  function carveRoom(x, y, w, h) {
    for (var yy = y; yy < y + h; yy++) for (var xx = x; xx < x + w; xx++) grid[yy][xx] = 0;
    var room = { x: x, y: y, w: w, h: h, cx: (x + w / 2) * TILE, cy: (y + h / 2) * TILE };
    rooms.push(room); return room;
  }
  function corridor(x1, y1, x2, y2) {
    var x = x1, y = y1;
    while (x !== x2) { grid[y][x] = 0; if (grid[y + 1]) grid[y + 1][x] = 0; x += x2 > x ? 1 : -1; }
    while (y !== y2) { grid[y][x] = 0; if (grid[y][x + 1] !== undefined) grid[y][x + 1] = 0; y += y2 > y ? 1 : -1; }
    grid[y][x] = 0;
  }
  if (isBoss) {
    carveRoom(3, 3, Wd - 6, Ht - 6);
    // pillars
    [[8, 8], [Wd - 9, 8], [8, Ht - 9], [Wd - 9, Ht - 9], [14, 14], [Wd - 15, Ht - 15]].forEach(function (pt) {
      grid[pt[1]][pt[0]] = 2; grid[pt[1]][pt[0] + 1] = 2; grid[pt[1] + 1][pt[0]] = 2; grid[pt[1] + 1][pt[0] + 1] = 2;
    });
  } else {
    var tries = 0, target = 13 + Math.floor(rng() * 5);
    while (rooms.length < target && tries < 300) {
      tries++;
      var w = 5 + Math.floor(rng() * 6), h = 5 + Math.floor(rng() * 6);
      var x = 1 + Math.floor(rng() * (Wd - w - 2)), y = 1 + Math.floor(rng() * (Ht - h - 2));
      var overlap = rooms.some(function (r) {
        return x - 1 < r.x + r.w && x + w + 1 > r.x && y - 1 < r.y + r.h && y + h + 1 > r.y;
      });
      if (!overlap) carveRoom(x, y, w, h);
    }
    // connect in chain + a few loops
    var sorted = rooms.slice().sort(function (a, b) { return (a.cx + a.cy) - (b.cx + b.cy); });
    for (var i = 1; i < sorted.length; i++) {
      corridor(Math.floor(sorted[i - 1].cx / TILE), Math.floor(sorted[i - 1].cy / TILE),
               Math.floor(sorted[i].cx / TILE), Math.floor(sorted[i].cy / TILE));
    }
    for (var j = 0; j < 4; j++) {
      var a = rooms[Math.floor(rng() * rooms.length)], b = rooms[Math.floor(rng() * rooms.length)];
      corridor(Math.floor(a.cx / TILE), Math.floor(a.cy / TILE), Math.floor(b.cx / TILE), Math.floor(b.cy / TILE));
    }
    rooms = sorted;
  }
  G.map = { grid: grid, w: Wd, h: Ht };
  G.rooms = rooms;
  G.props = []; G.enemies = []; G.projectiles = []; G.eProjectiles = [];
  G.pickups = []; G.particles = []; G.texts = []; G.hazards = []; G.slashes = [];
  G.boss = null; G.bossDefeated = false; G.buffAtk = 1; G.timeStop = 0; G.hazardTimer = 5;

  var start = rooms[0];
  G.player.x = start.cx; G.player.y = start.cy + TILE;
  G.player.vx = 0; G.player.vy = 0;
  G.cam.x = G.player.x; G.cam.y = G.player.y;

  // farthest room gets stairs
  var far = rooms[0], farD = -1;
  rooms.forEach(function (r) {
    var d = dist2(r.cx, r.cy, start.cx, start.cy);
    if (d > farD) { farD = d; far = r; }
  });
  if (!isBoss) G.props.push({ kind: 'stairs', x: far.cx, y: far.cy, r: 30, used: false });

  // special rooms
  var others = rooms.filter(function (r) { return r !== start && r !== far; });
  shuffle(others, rng);
  var specials = ['shop', 'altar', 'event', 'chest', 'fountain'];
  specials.forEach(function (kind, idx) {
    if (others[idx] && rng() < 0.88) {
      G.props.push({ kind: kind, x: others[idx].cx, y: others[idx].cy, r: 30, used: false,
                     event: D.events[Math.floor(rng() * D.events.length)] });
    }
  });
  // decor props + traps
  rooms.forEach(function (r) {
    var n = Math.floor(rng() * 3);
    for (var k = 0; k < n; k++) {
      var px = (r.x + 1 + rng() * (r.w - 2)) * TILE, py = (r.y + 1 + rng() * (r.h - 2)) * TILE;
      if (tileAt(px, py) !== 0) continue;
      var kinds = ['bookshelf', 'candle', 'crystal', 'statue', 'table'];
      G.props.push({ kind: kinds[Math.floor(rng() * kinds.length)], x: px, y: py, r: 20, decor: true });
    }
  });
  if (!isBoss) {
    var trapCount = 4 + Math.floor(floor / 2);
    for (var t = 0; t < trapCount; t++) {
      var room = rooms[1 + Math.floor(rng() * (rooms.length - 1))];
      if (room) G.props.push({ kind: 'trap', x: (room.x + 1 + rng() * (room.w - 2)) * TILE,
                               y: (room.y + 1 + rng() * (room.h - 2)) * TILE, r: 20, phase: rng() * 2 });
    }
  }
  spawnEnemies(rng, isBoss);
  if (isBoss) spawnBoss(rng);

  try { AU.startBgm(D.biomes.indexOf(G.biome), isBoss ? 0.85 : 0.35); } catch (e) {}
  showBanner('地下 ' + floor + ' 階', G.biome.icon + ' ' + G.biome.name,
    isBoss ? '守護者が待ち受けている…' : esc(G.biome.sub || G.biome.desc || ''), isBoss ? 3200 : 2400);
  if (isBoss && G.boss) {
    var BOSS_CELL = { burning_librarian: 0, frozen_queen: 4, deep_leviathan: 3, star_archivist: 1,
                      clockwork_king: 2, ink_mother: 3, mirror_scribe: 1, void_emperor: 5 };
    var bossIdx = BOSS_CELL[G.boss.def.id] != null ? BOSS_CELL[G.boss.def.id] : D.bosses.indexOf(G.boss.def) % 6;
    var imgEl = hud.bossIntro.children[0];
    imgEl.style.backgroundImage = 'url(' + BASE + 'assets/bosses.jpg)';
    imgEl.style.backgroundPosition = (bossIdx % 2) * 100 + '% ' + Math.floor(bossIdx / 2) * 50 + '%';
    hud.bossIntro.children[2].textContent = '⚠️ ' + G.boss.def.title;
    hud.bossIntro.children[3].textContent = G.boss.def.name;
    hud.bossIntro.children[4].textContent = G.boss.def.desc;
    hud.bossIntro.style.opacity = '1';
    setTimeout(function () { hud.bossIntro.style.opacity = '0'; }, 3000);
    sfx('boss');
  }
  saveRun();
  updateHUD();
}
function shuffle(arr, rng) {
  for (var i = arr.length - 1; i > 0; i--) {
    var j = Math.floor(rng() * (i + 1)), t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
  return arr;
}
function enemyScale(floor) {
  return { hp: Math.pow(1.135, floor - 1), dmg: Math.pow(1.09, floor - 1), xp: 1 + (floor - 1) * 0.14 };
}
function spawnEnemies(rng, isBoss) {
  if (isBoss) return;
  var count = Math.min(26 + G.floor * 4, 78);
  var scale = enemyScale(G.floor);
  // stronger variants unlock deeper: sort by hp, window slides with floor
  var pool = D.enemies.slice().sort(function (a, b) { return a.hp - b.hp; });
  var hi = clamp(14 + G.floor * 4, 14, pool.length);
  var lo = clamp(hi - 30, 0, pool.length - 1);
  var usable = pool.slice(lo, hi);
  for (var i = 0; i < count; i++) {
    var room = G.rooms[1 + Math.floor(rng() * (G.rooms.length - 1))];
    if (!room) continue;
    var def = usable[Math.floor(rng() * usable.length)];
    var x = (room.x + 0.7 + rng() * (room.w - 1.4)) * TILE;
    var y = (room.y + 0.7 + rng() * (room.h - 1.4)) * TILE;
    if (dist2(x, y, G.player.x, G.player.y) < 260 * 260) continue;
    var elite = rng() < 0.04 + G.floor * 0.004;
    G.enemies.push(makeEnemy(def, x, y, scale, elite, rng));
  }
}
function makeEnemy(def, x, y, scale, elite, rng) {
  meta.seenEnemies[def.id] = 1;
  return {
    def: def, x: x, y: y, vx: 0, vy: 0, r: def.radius * (elite ? 1.35 : 1),
    hp: def.hp * scale.hp * (elite ? 6 : 1), maxHp: def.hp * scale.hp * (elite ? 6 : 1),
    dmg: def.dmg * scale.dmg * (elite ? 1.6 : 1), speed: def.speed * (0.9 + rng() * 0.25),
    xp: def.xp * scale.xp * (elite ? 8 : 1), ink: def.ink * (elite ? 10 : 1),
    elite: !!elite, dir: rng() * Math.PI * 2, t: rng() * 10, flash: 0,
    atkCd: 0.5 + rng(), state: 0, stateT: 0, burn: 0, burnDps: 0, slow: 0,
    touchCd: 0, seed: rng() * 1000, dead: false, boss: false, knockX: 0, knockY: 0
  };
}
function spawnBoss(rng) {
  var idx = (Math.floor(G.floor / 5) - 1) % D.bosses.length;
  var cycle = Math.floor((G.floor / 5 - 1) / D.bosses.length);
  var def = D.bosses[idx];
  var scale = { hp: Math.pow(1.55, G.floor / 5 - 1) * (1 + cycle * 0.8), dmg: Math.pow(1.22, G.floor / 5 - 1), xp: 1 };
  var room = G.rooms[0];
  var boss = makeEnemy(def, room.cx, room.cy - TILE * 4, scale, false, rng);
  boss.boss = true; boss.r = Math.max(def.radius, 44);
  boss.hp = boss.maxHp = def.hp * scale.hp;
  boss.dmg = def.dmg * scale.dmg;
  boss.xp = 120 * scale.hp; boss.ink = 220 + G.floor * 20;
  boss.pattern = def.pattern; boss.phase = 1; boss.patternCd = 2.5;
  G.boss = boss; G.enemies.push(boss);
  hud.bossName.textContent = def.title + '　' + def.name;
  hud.bossbar.classList.remove('ea-hidden');
}
function tileAt(x, y) {
  var tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
  if (!G.map || tx < 0 || ty < 0 || tx >= G.map.w || ty >= G.map.h) return 1;
  return G.map.grid[ty][tx];
}
function collide(e) {
  // circle vs wall tiles, axis separated by caller movement; here push out
  var minTx = Math.floor((e.x - e.r) / TILE), maxTx = Math.floor((e.x + e.r) / TILE);
  var minTy = Math.floor((e.y - e.r) / TILE), maxTy = Math.floor((e.y + e.r) / TILE);
  for (var ty = minTy; ty <= maxTy; ty++) for (var tx = minTx; tx <= maxTx; tx++) {
    var solid = tx < 0 || ty < 0 || tx >= G.map.w || ty >= G.map.h || G.map.grid[ty][tx] !== 0;
    if (!solid) continue;
    var nx = clamp(e.x, tx * TILE, tx * TILE + TILE), ny = clamp(e.y, ty * TILE, ty * TILE + TILE);
    var dx = e.x - nx, dy = e.y - ny, d2 = dx * dx + dy * dy;
    if (d2 < e.r * e.r) {
      if (d2 < 0.001) { e.y = ty * TILE - e.r; continue; }
      var d = Math.sqrt(d2);
      e.x = nx + dx / d * e.r; e.y = ny + dy / d * e.r;
    }
  }
}
function lineBlocked(x1, y1, x2, y2) {
  var steps = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / (TILE * 0.5));
  for (var i = 1; i < steps; i++) {
    if (tileAt(lerp(x1, x2, i / steps), lerp(y1, y2, i / steps)) !== 0) return true;
  }
  return false;
}

/* ---------- combat ---------- */
function nearestEnemy(x, y, maxDist) {
  var best = null, bd = maxDist * maxDist;
  for (var i = 0; i < G.enemies.length; i++) {
    var e = G.enemies[i]; if (e.dead) continue;
    var d = dist2(x, y, e.x, e.y);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}
function burst(x, y, n, color, speed, life, size) {
  for (var i = 0; i < n && G.particles.length < 650; i++) {
    var a = Math.random() * Math.PI * 2, sp = speed * (0.3 + Math.random() * 0.9);
    G.particles.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30,
      life: life * (0.5 + Math.random() * 0.8), maxLife: life, color: color,
      size: size * (0.6 + Math.random() * 0.9), grav: 160 });
  }
}
function floatText(x, y, str, color, size) {
  if (G.texts.length > 42) G.texts.shift();
  G.texts.push({ x: x + (Math.random() - 0.5) * 22, y: y - 18, str: str, color: color,
                 size: size || 16, life: 0.85 });
}
function damageEnemy(e, amount, opts) {
  opts = opts || {};
  if (e.dead) return;
  var p = G.player, st = p.stats;
  var crit = !opts.noCrit && Math.random() < st.crit + (p.cls.weapon === 'bolt' ? 0.10 : 0);
  var dmg = amount * (crit ? st.critDmg : 1);
  if (e.def.behavior === 'shield' && !opts.pierce) dmg *= 0.55;
  e.hp -= dmg; e.flash = 1;
  if (opts.knock) { e.knockX += Math.cos(opts.knock) * 190; e.knockY += Math.sin(opts.knock) * 190; }
  floatText(e.x, e.y - e.r, fmt(Math.max(1, Math.round(dmg))), crit ? '#ffd76e' : '#ffffff', crit ? 23 : 15);
  burst(e.x, e.y, crit ? 12 : 5, crit ? '#ffd76e' : e.def.accent, 150, 0.4, 3.2);
  if (st.fire > 0 && !opts.noStatus) { e.burn = 2.4; e.burnDps = Math.max(e.burnDps, st.damage * st.fire); }
  if (st.frost > 0 && !opts.noStatus) e.slow = Math.max(e.slow, 1.2 + st.frost);
  if (st.lightning > 0 && !opts.noStatus && Math.random() < st.lightning) {
    var other = nearestEnemy(e.x, e.y, 190);
    if (other && other !== e) {
      G.slashes.push({ kind: 'bolt', x1: e.x, y1: e.y, x2: other.x, y2: other.y, t: 0, life: 0.16, color: '#aee9ff' });
      sfx('lightning', { vol: 0.5 });
      damageEnemy(other, st.damage * 0.7, { noStatus: true, pierce: true });
    }
  }
  if (st.voidP > 0 && !opts.noStatus && Math.random() < 0.12) {
    burst(e.x, e.y, 16, '#c792ff', 210, 0.5, 4);
    G.enemies.forEach(function (o) {
      if (!o.dead && o !== e && dist2(o.x, o.y, e.x, e.y) < 95 * 95) {
        o.hp -= st.damage * st.voidP; o.flash = 1; checkKill(o);
      }
    });
  }
  if (st.lifesteal > 0) healPlayer(dmg * st.lifesteal, true);
  if (crit) { sfx('crit', { vol: 0.55 }); G.hitstop = Math.max(G.hitstop, 0.028); }
  else sfx('hit', { vol: 0.32 });
  checkKill(e);
}
function checkKill(e) {
  if (e.dead || e.hp > 0) return;
  e.dead = true;
  G.kills++; meta.stats.kills++;
  var p = G.player;
  burst(e.x, e.y, e.boss ? 130 : e.elite ? 46 : 18, e.def.accent, e.boss ? 330 : 210, 0.85, 4.2);
  burst(e.x, e.y, e.boss ? 60 : 10, '#fff3d0', 150, 0.7, 3);
  sfx(e.boss ? 'explode' : 'kill', { vol: e.boss ? 1 : 0.5 });
  if (p.cls.weapon === 'slash') healPlayer(1, true); // アリス passive
  p.ult = clamp(p.ult + (e.boss ? 60 : e.elite ? 16 : 2.4), 0, 100);
  // drops
  var gems = e.boss ? 14 : e.elite ? 7 : 1;
  for (var i = 0; i < gems; i++) {
    G.pickups.push({ kind: 'gem', x: e.x + (Math.random() - 0.5) * 46, y: e.y + (Math.random() - 0.5) * 46,
                     vx: 0, vy: 0, value: e.xp / gems, t: Math.random() * 6 });
  }
  if (Math.random() < 0.55 || e.elite || e.boss) {
    G.pickups.push({ kind: 'ink', x: e.x, y: e.y, vx: 0, vy: 0,
                     value: Math.max(1, Math.round(e.ink * p.stats.inkGain * (0.7 + Math.random() * 0.7))), t: 0 });
  }
  if (e.elite || e.boss || Math.random() < 0.012) {
    G.pickups.push({ kind: 'page', x: e.x + 14, y: e.y, vx: 0, vy: 0, value: e.boss ? 8 : 2, t: 0 });
  }
  if (Math.random() < 0.035) {
    G.pickups.push({ kind: 'heart', x: e.x - 14, y: e.y, vx: 0, vy: 0, value: Math.round(p.stats.maxHp * 0.16), t: 0 });
  }
  if (e.def.behavior === 'splitter' && !e.boss && e.r > 15) {
    for (var s = 0; s < 3; s++) {
      var child = makeEnemy(e.def, e.x + (Math.random() - 0.5) * 50, e.y + (Math.random() - 0.5) * 50,
                            enemyScale(G.floor), false, Math.random);
      child.r = e.r * 0.62; child.hp = child.maxHp = e.maxHp * 0.28; child.xp *= 0.3;
      G.enemies.push(child);
    }
  }
  if (e.boss) onBossKilled(e);
  checkAchievements();
}
function onBossKilled(e) {
  G.bossesKilled++; meta.stats.bosses++;
  G.bossDefeated = true; G.boss = null;
  hud.bossbar.classList.add('ea-hidden');
  G.shake = Math.max(G.shake, 16); G.slowmo = 0.7;
  toast('🏆 守護者を討伐！<br>階段が現れた', 3200);
  var room = G.rooms[0];
  G.props.push({ kind: 'stairs', x: room.cx, y: room.cy - TILE * 4, r: 32, used: false });
  G.props.push({ kind: 'chest', x: room.cx - 70, y: room.cy - TILE * 4, r: 30, used: false, bossChest: true });
  gainRelicChoice('守護者の遺産');
  saveMeta();
}
function healPlayer(amount, silent) {
  var p = G.player;
  if (p.hp <= 0) return;
  var before = p.hp;
  p.hp = clamp(p.hp + amount, 0, p.stats.maxHp);
  if (!silent && p.hp > before) { floatText(p.x, p.y - 24, '+' + fmt(p.hp - before), '#8dffb0', 17); sfx('heal', { vol: 0.6 }); }
}
function hurtPlayer(amount, source) {
  var p = G.player;
  if (G.state !== 'playing' || p.invuln > 0 || p.dashTime > 0 || p.hp <= 0) return;
  var dmg = Math.max(1, amount - p.stats.armor);
  if (p.shield > 0) {
    var absorbed = Math.min(p.shield, dmg);
    p.shield -= absorbed; dmg -= absorbed;
    burst(p.x, p.y, 10, '#8ef7ff', 160, 0.4, 3);
    sfx('shield', { vol: 0.6 });
    if (dmg <= 0) { p.invuln = 0.35; return; }
  }
  p.hp -= dmg; p.flash = 1; p.invuln = 0.55;
  floatText(p.x, p.y - 30, '-' + fmt(Math.round(dmg)), '#ff5d73', 21);
  burst(p.x, p.y, 14, '#ff5d73', 200, 0.5, 3.6);
  G.shake = Math.max(G.shake, 7);
  sfx('hurt');
  if (source && p.stats.thorns > 0 && !source.dead) damageEnemy(source, p.stats.thorns, { noCrit: true, noStatus: true, pierce: true });
  if (p.hp <= 0) {
    if (p.reviveLeft > 0) {
      p.reviveLeft--; p.hp = Math.round(p.stats.maxHp * 0.5); p.invuln = 2.5;
      burst(p.x, p.y, 90, '#ffd76e', 320, 1, 4.5);
      toast('🔥 不死鳥の心臓が燃え上がった！', 2600); sfx('ultimate');
      G.enemies.forEach(function (e) {
        if (!e.dead && dist2(e.x, e.y, p.x, p.y) < 220 * 220) damageEnemy(e, p.stats.damage * 3, { pierce: true });
      });
    } else {
      endRun(true, false);
    }
  }
  updateHUD();
}
function gainXp(v) {
  G.xp += v * G.player.stats.xpGain;
  while (G.xp >= G.xpNext) {
    G.xp -= G.xpNext; G.level++;
    G.xpNext = Math.round(16 + G.level * 11 + Math.pow(G.level, 1.7));
    G.levelQueue++;
  }
  if (G.levelQueue > 0 && G.state === 'playing') openLevelUp();
}
function rollRelicChoices(n) {
  var luck = G.player.stats.luck;
  var pool = D.relics.filter(function (r) { return (G.relics[r.id] || 0) < r.maxStack; });
  var out = [];
  for (var i = 0; i < n && pool.length; i++) {
    var weights = pool.map(function (r) {
      return [0, 100, 52, 22, 7][r.rarity] * (r.rarity >= 3 ? 1 + luck * 0.12 : 1);
    });
    var total = weights.reduce(function (a, b) { return a + b; }, 0);
    var roll = Math.random() * total, idx = 0;
    while (roll > weights[idx]) { roll -= weights[idx]; idx++; }
    out.push(pool.splice(idx, 1)[0]);
  }
  return out;
}
function addRelic(r) {
  G.relics[r.id] = (G.relics[r.id] || 0) + 1;
  meta.seenRelics[r.id] = 1;
  var p = G.player;
  refreshPlayerStats(true);
  if (r.mods && r.mods.hp) healPlayer(r.mods.hp, true);
  if (r.mods && r.mods.revive) p.reviveLeft += r.mods.revive;
  if (r.mods && r.mods.shield) p.shield = p.stats.shieldMax;
  burst(p.x, p.y, 42, '#ffd76e', 240, 0.8, 4);
  sfx('relic');
  saveMeta(); updateHUD();
}
var RARITY = ['', '★', '★★', '★★★', '★★★★'];
var RARITY_COLOR = ['', '#cfd6f2', '#5ee7d8', '#c792ff', '#ffd76e'];
function relicCardHTML(r) {
  return '<div class="ea-card" data-relic="' + r.id + '">' +
    '<div class="ea-card-icon">' + r.icon + '</div>' +
    '<div class="ea-rarity" style="color:' + RARITY_COLOR[r.rarity] + '">' + RARITY[r.rarity] + '</div>' +
    '<div class="ea-card-name">' + esc(r.name) + (G.relics[r.id] ? ' ×' + (G.relics[r.id] + 1) : '') + '</div>' +
    '<div class="ea-card-desc">' + esc(r.desc) + '</div></div>';
}
function openLevelUp() {
  if (G.levelQueue <= 0) return;
  G.state = 'levelup';
  sfx('levelup');
  burst(G.player.x, G.player.y, 60, '#8ef7ff', 260, 0.9, 4);
  var choices = rollRelicChoices(3);
  var s = screens.levelup;
  s.innerHTML = '<div class="ea-panel"><h2>✨ レベルアップ！ Lv.' + G.level + '</h2>' +
    '<p class="ea-lead">新たな一節を、司書の物語に刻もう</p>' +
    '<div class="ea-cards">' + choices.map(relicCardHTML).join('') + '</div></div>';
  showScreen('levelup');
  s.querySelectorAll('[data-relic]').forEach(function (card) {
    card.addEventListener('click', function () {
      addRelic(relicById(card.getAttribute('data-relic')));
      G.levelQueue--;
      if (G.levelQueue > 0) openLevelUp();
      else resumePlay();
      checkAchievements();
    });
  });
}
function gainRelicChoice(title) {
  var choices = rollRelicChoices(3);
  if (!choices.length) return;
  G.state = 'levelup';
  var s = screens.levelup;
  s.innerHTML = '<div class="ea-panel"><h2>🎁 ' + esc(title) + '</h2>' +
    '<p class="ea-lead">レリックを1つ選んでください</p>' +
    '<div class="ea-cards">' + choices.map(relicCardHTML).join('') + '</div></div>';
  showScreen('levelup');
  s.querySelectorAll('[data-relic]').forEach(function (card) {
    card.addEventListener('click', function () {
      addRelic(relicById(card.getAttribute('data-relic')));
      resumePlay(); checkAchievements();
    });
  });
}

/* ---------- update ---------- */
var input = { active: false, id: null, sx: 0, sy: 0, x: 0, y: 0, startT: 0, moved: false, lastTapT: 0, lastTapX: 0, lastTapY: 0 };
function update(dt) {
  var p = G.player, st = p.stats;
  G.runTime += dt;
  p.attackCd -= dt; p.skillCd -= dt; p.dashCd -= dt; p.invuln -= dt; p.flash -= dt * 6;
  if (G.timeStop > 0) G.timeStop -= dt;
  if (G.interactCd > 0) G.interactCd -= dt;
  if (st.regen > 0) healPlayer(st.regen * dt, true);
  if (st.blood > 0 && p.hp < st.maxHp * 0.4) { /* 血の渇き: 瀕死で攻撃上昇は damageEnemy 側でなくここで表示のみ */ }

  // movement
  var mx = 0, my = 0;
  if (input.active) {
    var dx = input.x - input.sx, dy = input.y - input.sy;
    var len = Math.hypot(dx, dy);
    if (len > 14) { mx = dx / len; my = dy / len; p.dir = Math.atan2(dy, dx); }
  }
  p.moving = !!(mx || my) || p.dashTime > 0;
  if (p.dashTime > 0) {
    p.dashTime -= dt;
    p.x += Math.cos(p.dashDir) * 720 * dt;
    p.y += Math.sin(p.dashDir) * 720 * dt;
    burst(p.x, p.y, 2, p.cls.accent, 60, 0.35, 3.4);
  } else {
    var sp = st.speed * (G.biome.hazard === 'frost' && tileAt(p.x, p.y) === 0 ? 0.96 : 1);
    p.x += mx * sp * dt; p.y += my * sp * dt;
  }
  collide(p);
  // face nearest enemy when not moving
  var near = nearestEnemy(p.x, p.y, 420);
  if (!input.active && near) p.dir = Math.atan2(near.y - p.y, near.x - p.x);

  updateWeapon(dt, near);
  updateEnemies(dt);
  updateProjectiles(dt);
  updatePickups(dt);
  updateProps(dt);
  updateHazards(dt);
  updateFx(dt);

  // camera
  G.cam.x = lerp(G.cam.x, p.x, 1 - Math.pow(0.0015, dt));
  G.cam.y = lerp(G.cam.y, p.y, 1 - Math.pow(0.0015, dt));
  try { AU.setIntensity(G.boss ? 0.9 : clamp(0.25 + G.enemies.filter(function (e) { return !e.dead && dist2(e.x, e.y, p.x, p.y) < 340 * 340; }).length * 0.05, 0.25, 0.8)); } catch (e) {}
  updateHUD();
}
function updateWeapon(dt, near) {
  var p = G.player, st = p.stats, cls = p.cls;
  var bloodMul = 1 + (p.hp < st.maxHp * 0.4 ? st.blood : 0);
  var starMul = 1 + st.star * (G.level % 5 === 0 ? 1 : 0.3);
  var dmg = st.damage * bloodMul * starMul;
  if (cls.weapon === 'orbit') {
    p.orbitAngle += dt * 3.4;
    var blades = 2 + st.projectiles;
    var radius = 62 * st.area;
    for (var b = 0; b < blades; b++) {
      var a = p.orbitAngle + b * Math.PI * 2 / blades;
      var bx = p.x + Math.cos(a) * radius, by = p.y + Math.sin(a) * radius;
      G.enemies.forEach(function (e) {
        if (e.dead || e.orbitCd > G.t) return;
        if (dist2(bx, by, e.x, e.y) < (e.r + 17) * (e.r + 17)) {
          e.orbitCd = G.t + 0.42;
          damageEnemy(e, dmg * 0.62, { knock: a });
        }
      });
    }
    return;
  }
  if (p.attackCd > 0 || !near) return;
  var d = Math.hypot(near.x - p.x, near.y - p.y);
  if (cls.weapon === 'slash') {
    if (d > st.range + near.r) return;
    p.attackCd = 1 / st.rate;
    var dir = Math.atan2(near.y - p.y, near.x - p.x);
    p.dir = dir;
    G.slashes.push({ kind: 'slash', x: p.x, y: p.y, r: st.range * 1.25, dir: dir, t: 0, life: 0.2, color: cls.accent });
    sfx('shoot', { vol: 0.35, pitch: 1.5 });
    G.enemies.forEach(function (e) {
      if (e.dead) return;
      var ed = Math.hypot(e.x - p.x, e.y - p.y);
      if (ed > st.range * 1.3 + e.r) return;
      var ang = Math.atan2(e.y - p.y, e.x - p.x);
      var diff = Math.abs(((ang - dir + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (diff < 1.25) damageEnemy(e, dmg, { knock: ang });
    });
  } else { // bolt
    if (d > st.range + 130) return;
    p.attackCd = 1 / st.rate;
    p.dir = Math.atan2(near.y - p.y, near.x - p.x);
    for (var i = 0; i < st.projectiles; i++) {
      var spread = (i - (st.projectiles - 1) / 2) * 0.22;
      var a2 = p.dir + spread;
      G.projectiles.push({ x: p.x, y: p.y - 8, vx: Math.cos(a2) * 430, vy: Math.sin(a2) * 430,
        r: 9, dmg: dmg, life: 1.6, target: near, color: cls.accent, pierce: 0 });
    }
    sfx('shoot', { vol: 0.4 });
  }
}
function useSkill() {
  var p = G.player, st = p.stats;
  if (G.state !== 'playing' || p.skillCd > 0) return;
  p.skillCd = st.skillCd;
  var id = p.cls.skill.id;
  sfx('skill');
  if (id === 'nova') {
    var radius = 185 * st.area;
    G.slashes.push({ kind: 'ring', x: p.x, y: p.y, r: radius, t: 0, life: 0.42, color: '#ffb35d' });
    burst(p.x, p.y, 70, '#ffb35d', 340, 0.7, 4.4);
    G.shake = Math.max(G.shake, 9);
    G.enemies.forEach(function (e) {
      if (!e.dead && dist2(e.x, e.y, p.x, p.y) < (radius + e.r) * (radius + e.r)) {
        damageEnemy(e, st.damage * 3.2, { knock: Math.atan2(e.y - p.y, e.x - p.x), pierce: true });
      }
    });
  } else if (id === 'timeStop') {
    G.timeStop = 4;
    G.slashes.push({ kind: 'ring', x: p.x, y: p.y, r: 340, t: 0, life: 0.7, color: '#8ef7ff' });
    burst(p.x, p.y, 80, '#8ef7ff', 260, 1, 3.6);
    toast('⏳ 時が止まった', 1600);
    sfx('freeze');
  } else { // meteor
    var targets = G.enemies.filter(function (e) {
      return !e.dead && Math.abs(e.x - G.cam.x) < W * 0.62 && Math.abs(e.y - G.cam.y) < H * 0.62;
    }).slice(0, 14);
    if (!targets.length) { p.skillCd = 0.5; return; }
    targets.forEach(function (e, i) {
      setTimeout(function () {
        if (G.state !== 'playing' && G.state !== 'levelup') return;
        G.slashes.push({ kind: 'meteor', x: e.x, y: e.y, r: 78 * st.area, t: 0, life: 0.34, color: '#c792ff' });
        burst(e.x, e.y, 34, '#c792ff', 300, 0.65, 4.4);
        sfx('explode', { vol: 0.55 });
        G.enemies.forEach(function (o) {
          if (!o.dead && dist2(o.x, o.y, e.x, e.y) < (82 * st.area + o.r) * (82 * st.area + o.r)) {
            damageEnemy(o, st.damage * 2.6, { pierce: true });
          }
        });
      }, i * 110);
    });
    G.shake = Math.max(G.shake, 8);
  }
  updateHUD();
}
function useUltimate() {
  var p = G.player, st = p.stats;
  if (G.state !== 'playing' || p.ult < 100) return;
  p.ult = 0;
  sfx('ultimate');
  G.shake = Math.max(G.shake, 18); G.slowmo = 0.45;
  G.slashes.push({ kind: 'ring', x: p.x, y: p.y, r: 460, t: 0, life: 0.8, color: '#ffd76e' });
  burst(p.x, p.y, 160, '#ffd76e', 430, 1.1, 5);
  burst(p.x, p.y, 90, '#c792ff', 320, 1, 4.4);
  toast('🌟 奥義 ― 終章の光', 2200);
  G.enemies.forEach(function (e) {
    if (!e.dead && dist2(e.x, e.y, p.x, p.y) < 480 * 480) {
      damageEnemy(e, st.damage * (e.boss ? 7 : 11), { pierce: true, knock: Math.atan2(e.y - p.y, e.x - p.x) });
    }
  });
  G.eProjectiles = [];
  updateHUD();
}
function doDash(dir) {
  var p = G.player;
  if (G.state !== 'playing' || p.dashCd > 0) return;
  p.dashDir = dir; p.dir = dir; p.dashTime = 0.2;
  p.dashCd = p.stats.dashCd * (p.cls.weapon === 'orbit' ? 0.75 : 1); // ノア passive
  p.invuln = Math.max(p.invuln, 0.3);
  sfx('dash');
}
function enemyShoot(e, angle, speed, dmg, color, r) {
  G.eProjectiles.push({ x: e.x, y: e.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
                        r: r || 8, dmg: dmg, life: 3.2, color: color || e.def.accent, source: e });
}
function updateEnemies(dt) {
  var p = G.player;
  var frozen = G.timeStop > 0;
  for (var i = G.enemies.length - 1; i >= 0; i--) {
    var e = G.enemies[i];
    if (e.dead) { G.enemies.splice(i, 1); continue; }
    e.t += dt; e.flash -= dt * 7; e.touchCd -= dt; e.atkCd -= dt;
    if (e.burn > 0) {
      e.burn -= dt; e.hp -= e.burnDps * dt;
      if (Math.random() < dt * 9) burst(e.x, e.y - e.r * 0.5, 1, '#ff9a3d', 60, 0.4, 3.4);
      checkKill(e); if (e.dead) continue;
    }
    if (frozen) continue;
    var slowMul = e.slow > 0 ? 0.45 : 1;
    if (e.slow > 0) e.slow -= dt;
    var dx = p.x - e.x, dy = p.y - e.y;
    var d = Math.hypot(dx, dy) || 1;
    var ang = Math.atan2(dy, dx);
    e.dir = ang;
    var sp = e.speed * slowMul;
    var vx = 0, vy = 0;
    var behavior = e.boss ? 'boss' : e.def.behavior;
    e.stateT -= dt;
    switch (behavior) {
      case 'chase': case 'splitter': case 'warden':
        if (d > e.r + p.r - 2) { vx = Math.cos(ang) * sp; vy = Math.sin(ang) * sp; }
        break;
      case 'shooter': case 'sniper': {
        var want = behavior === 'sniper' ? 330 : 240;
        if (d > want + 30) { vx = Math.cos(ang) * sp; vy = Math.sin(ang) * sp; }
        else if (d < want - 50) { vx = -Math.cos(ang) * sp * 0.8; vy = -Math.sin(ang) * sp * 0.8; }
        else { vx = Math.cos(ang + Math.PI / 2) * sp * 0.45 * Math.sin(e.seed); vy = Math.sin(ang + Math.PI / 2) * sp * 0.45 * Math.sin(e.seed); }
        if (e.atkCd <= 0 && d < want + 170 && !lineBlocked(e.x, e.y, p.x, p.y)) {
          e.atkCd = behavior === 'sniper' ? 2.6 : 1.9;
          enemyShoot(e, ang, behavior === 'sniper' ? 430 : 255, e.dmg, e.def.accent, behavior === 'sniper' ? 7 : 9);
          sfx('shoot', { vol: 0.22, pitch: 0.7 });
        }
        break;
      }
      case 'charger': case 'leaper': {
        if (e.state === 0) {
          vx = Math.cos(ang) * sp; vy = Math.sin(ang) * sp;
          if (d < 290 && d > 90 && e.atkCd <= 0) { e.state = 1; e.stateT = 0.55; e.chargeAng = ang; }
        } else if (e.state === 1) {
          e.chargeAng = ang;
          if (e.stateT <= 0) { e.state = 2; e.stateT = 0.42; sfx('dash', { vol: 0.3, pitch: 0.7 }); }
        } else {
          vx = Math.cos(e.chargeAng) * sp * 4.4; vy = Math.sin(e.chargeAng) * sp * 4.4;
          if (e.stateT <= 0) { e.state = 0; e.atkCd = 1.7; }
        }
        break;
      }
      case 'summoner': {
        if (d < 230) { vx = -Math.cos(ang) * sp; vy = -Math.sin(ang) * sp; }
        else if (d > 330) { vx = Math.cos(ang) * sp; vy = Math.sin(ang) * sp; }
        if (e.atkCd <= 0 && G.enemies.length < 95) {
          e.atkCd = 4.2;
          for (var s2 = 0; s2 < 2; s2++) {
            var minion = makeEnemy(D.enemies[Math.floor(Math.random() * 14)],
              e.x + (Math.random() - 0.5) * 90, e.y + (Math.random() - 0.5) * 90,
              enemyScale(G.floor), false, Math.random);
            G.enemies.push(minion);
            burst(minion.x, minion.y, 14, e.def.accent, 150, 0.5, 3.4);
          }
          sfx('event', { vol: 0.4 });
        }
        break;
      }
      case 'healer': {
        var hurt = null, worst = 0.92;
        G.enemies.forEach(function (o) {
          if (o !== e && !o.dead && o.hp / o.maxHp < worst) { worst = o.hp / o.maxHp; hurt = o; }
        });
        var tx = hurt ? hurt.x : p.x, ty = hurt ? hurt.y : p.y;
        var td = Math.hypot(tx - e.x, ty - e.y) || 1;
        if (td > 130) { vx = (tx - e.x) / td * sp; vy = (ty - e.y) / td * sp; }
        if (e.atkCd <= 0 && hurt) {
          e.atkCd = 2.4;
          hurt.hp = Math.min(hurt.maxHp, hurt.hp + hurt.maxHp * 0.07);
          G.slashes.push({ kind: 'bolt', x1: e.x, y1: e.y, x2: hurt.x, y2: hurt.y, t: 0, life: 0.25, color: '#8dffb0' });
          floatText(hurt.x, hurt.y - hurt.r, '+' + fmt(hurt.maxHp * 0.07), '#8dffb0', 14);
        }
        break;
      }
      case 'shield': case 'orbiter': case 'spinner': {
        var orbitDir = behavior === 'spinner' ? 1 : (e.seed > 500 ? 1 : -1);
        var wantR = behavior === 'shield' ? 150 : 185;
        var radial = d > wantR ? 1 : d < wantR - 40 ? -0.7 : 0;
        vx = Math.cos(ang) * sp * radial + Math.cos(ang + Math.PI / 2 * orbitDir) * sp * 0.85;
        vy = Math.sin(ang) * sp * radial + Math.sin(ang + Math.PI / 2 * orbitDir) * sp * 0.85;
        if (behavior === 'spinner' && e.atkCd <= 0 && d < 300) {
          e.atkCd = 2.8;
          for (var k = 0; k < 6; k++) enemyShoot(e, e.t + k * Math.PI / 3, 190, e.dmg * 0.8, e.def.accent, 8);
        }
        break;
      }
      case 'bomber': {
        vx = Math.cos(ang) * sp * 1.12; vy = Math.sin(ang) * sp * 1.12;
        if (d < 76 && e.state === 0) { e.state = 1; e.stateT = 0.65; }
        if (e.state === 1 && e.stateT <= 0) {
          burst(e.x, e.y, 46, '#ffb35d', 300, 0.7, 4.4);
          G.slashes.push({ kind: 'ring', x: e.x, y: e.y, r: 105, t: 0, life: 0.35, color: '#ffb35d' });
          sfx('explode', { vol: 0.7 }); G.shake = Math.max(G.shake, 6);
          if (d < 112) hurtPlayer(e.dmg * 1.7, e);
          e.hp = 0; e.xp = 0; checkKill(e);
        }
        break;
      }
      case 'burrower': {
        if (e.state === 0) {
          vx = Math.cos(ang) * sp; vy = Math.sin(ang) * sp;
          if (e.atkCd <= 0 && d > 170) { e.state = 1; e.stateT = 0.8; e.burrowX = p.x; e.burrowY = p.y; }
        } else if (e.state === 1) {
          e.x = lerp(e.x, e.burrowX, dt * 2.2); e.y = lerp(e.y, e.burrowY, dt * 2.2);
          if (Math.random() < dt * 14) burst(e.x, e.y + 8, 2, '#c9a86a', 80, 0.4, 3);
          if (e.stateT <= 0) {
            e.state = 0; e.atkCd = 3.2;
            burst(e.x, e.y, 30, '#c9a86a', 240, 0.6, 4);
            if (Math.hypot(p.x - e.x, p.y - e.y) < 88) hurtPlayer(e.dmg * 1.25, e);
          }
        }
        break;
      }
      case 'boss':
        updateBoss(e, dt, d, ang);
        vx = e.vx; vy = e.vy;
        break;
    }
    // separation (light)
    if (!e.boss && G.enemies.length < 90) {
      for (var j = 0; j < G.enemies.length; j++) {
        var o = G.enemies[j];
        if (o === e || o.dead) continue;
        var sd = dist2(e.x, e.y, o.x, o.y), minD = (e.r + o.r) * 0.82;
        if (sd > 0.01 && sd < minD * minD) {
          var sdd = Math.sqrt(sd);
          vx += (e.x - o.x) / sdd * 42; vy += (e.y - o.y) / sdd * 42;
        }
      }
    }
    e.x += (vx + e.knockX) * dt; e.y += (vy + e.knockY) * dt;
    e.knockX *= Math.pow(0.001, dt); e.knockY *= Math.pow(0.001, dt);
    if (!(behavior === 'burrower' && e.state === 1)) collide(e);
    // contact damage
    if (!e.dead && d < e.r + p.r + 2 && e.touchCd <= 0) {
      e.touchCd = 0.85;
      hurtPlayer(e.dmg, e);
    }
  }
  if (G.boss && !G.boss.dead) {
    hud.bossFill.style.width = clamp(G.boss.hp / G.boss.maxHp * 100, 0, 100) + '%';
  }
}
function updateBoss(e, dt, d, ang) {
  var p = G.player;
  var ratio = e.hp / e.maxHp;
  var newPhase = ratio < 0.33 ? 3 : ratio < 0.66 ? 2 : 1;
  if (newPhase > e.phase) {
    e.phase = newPhase;
    burst(e.x, e.y, 80, e.def.accent, 330, 0.9, 4.6);
    G.shake = Math.max(G.shake, 12); sfx('boss');
    toast('⚠️ ' + esc(e.def.name) + ' が怒り狂う！', 2000);
    for (var k = 0; k < 16; k++) enemyShoot(e, k * Math.PI / 8, 215, e.dmg * 0.75, e.def.accent, 9);
  }
  var sp = e.speed * (1 + (e.phase - 1) * 0.22);
  e.vx = d > e.r + 70 ? Math.cos(ang) * sp : Math.cos(ang + Math.PI / 2) * sp * 0.5;
  e.vy = d > e.r + 70 ? Math.sin(ang) * sp : Math.sin(ang + Math.PI / 2) * sp * 0.5;
  e.patternCd -= dt;
  if (e.patternCd > 0) return;
  e.patternCd = Math.max(1.5, 3.1 - e.phase * 0.45);
  var n, a;
  switch (e.pattern) {
    case 'radial':
      n = 14 + e.phase * 5;
      for (k = 0; k < n; k++) enemyShoot(e, e.t + k * Math.PI * 2 / n, 205, e.dmg * 0.8, e.def.accent, 9);
      break;
    case 'spiral':
      for (k = 0; k < 22; k++) {
        (function (kk) {
          setTimeout(function () {
            if (!e.dead && G.state === 'playing') enemyShoot(e, e.t * 2 + kk * 0.42, 225, e.dmg * 0.75, e.def.accent, 8);
          }, kk * 55);
        })(k);
      }
      break;
    case 'charge':
      e.knockX += Math.cos(ang) * 560; e.knockY += Math.sin(ang) * 560;
      burst(e.x, e.y, 30, e.def.accent, 240, 0.6, 4); sfx('dash', { vol: 0.6, pitch: 0.6 });
      break;
    case 'summon':
      for (k = 0; k < 3 + e.phase; k++) {
        var m = makeEnemy(D.enemies[Math.floor(Math.random() * 22)],
          e.x + (Math.random() - 0.5) * 220, e.y + (Math.random() - 0.5) * 220,
          enemyScale(G.floor), false, Math.random);
        G.enemies.push(m); burst(m.x, m.y, 16, e.def.accent, 170, 0.55, 3.6);
      }
      sfx('event');
      break;
    case 'slam':
      G.hazards.push({ kind: 'slam', x: p.x, y: p.y, r: 118, t: 0, warn: 0.85, dmg: e.dmg * 1.5, color: '#ff5d73' });
      G.hazards.push({ kind: 'slam', x: e.x, y: e.y, r: 165, t: 0, warn: 0.7, dmg: e.dmg * 1.3, color: '#ffb35d' });
      break;
    case 'beam':
      for (k = -1; k <= 1; k++) {
        G.hazards.push({ kind: 'beam', x: e.x, y: e.y, ang: ang + k * 0.34, len: 560, t: 0, warn: 0.8, dmg: e.dmg * 1.25, color: e.def.accent });
      }
      break;
    case 'clone':
      for (k = 0; k < 2 + e.phase; k++) {
        a = Math.random() * Math.PI * 2;
        var c = makeEnemy(D.enemies[Math.floor(Math.random() * 18)],
          e.x + Math.cos(a) * 150, e.y + Math.sin(a) * 150, enemyScale(G.floor), true, Math.random);
        c.hp = c.maxHp = e.maxHp * 0.035; c.r = e.r * 0.55;
        G.enemies.push(c); burst(c.x, c.y, 26, e.def.accent, 220, 0.7, 4);
      }
      break;
    case 'storm':
      for (k = 0; k < 7 + e.phase * 2; k++) {
        G.hazards.push({ kind: 'slam', x: p.x + (Math.random() - 0.5) * 430, y: p.y + (Math.random() - 0.5) * 430,
                         r: 82, t: 0, warn: 0.75 + k * 0.09, dmg: e.dmg * 1.1, color: '#aee9ff' });
      }
      sfx('lightning');
      break;
  }
}
function updateProjectiles(dt) {
  var p = G.player;
  for (var i = G.projectiles.length - 1; i >= 0; i--) {
    var pr = G.projectiles[i];
    pr.life -= dt;
    if (pr.target && !pr.target.dead) {
      var ang = Math.atan2(pr.target.y - pr.y, pr.target.x - pr.x);
      var cur = Math.atan2(pr.vy, pr.vx);
      var diff = ((ang - cur + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      var na = cur + clamp(diff, -7 * dt, 7 * dt);
      var spd = Math.hypot(pr.vx, pr.vy);
      pr.vx = Math.cos(na) * spd; pr.vy = Math.sin(na) * spd;
    }
    pr.x += pr.vx * dt; pr.y += pr.vy * dt;
    burst(pr.x, pr.y, 1, pr.color, 24, 0.3, 2.6);
    var hit = false;
    for (var j = 0; j < G.enemies.length; j++) {
      var e = G.enemies[j];
      if (!e.dead && dist2(pr.x, pr.y, e.x, e.y) < (e.r + pr.r) * (e.r + pr.r)) {
        damageEnemy(e, pr.dmg, { knock: Math.atan2(pr.vy, pr.vx) });
        hit = true; break;
      }
    }
    if (hit || pr.life <= 0 || tileAt(pr.x, pr.y) !== 0) G.projectiles.splice(i, 1);
  }
  var frozen = G.timeStop > 0;
  for (var k = G.eProjectiles.length - 1; k >= 0; k--) {
    var ep = G.eProjectiles[k];
    if (!frozen) { ep.x += ep.vx * dt; ep.y += ep.vy * dt; ep.life -= dt; }
    if (dist2(ep.x, ep.y, p.x, p.y) < (ep.r + p.r - 3) * (ep.r + p.r - 3)) {
      hurtPlayer(ep.dmg, ep.source);
      G.eProjectiles.splice(k, 1); continue;
    }
    if (ep.life <= 0 || tileAt(ep.x, ep.y) !== 0) G.eProjectiles.splice(k, 1);
  }
}
function updatePickups(dt) {
  var p = G.player;
  for (var i = G.pickups.length - 1; i >= 0; i--) {
    var pk = G.pickups[i];
    pk.t += dt;
    var d2 = dist2(pk.x, pk.y, p.x, p.y);
    var magnet = p.stats.magnet;
    if (d2 < magnet * magnet) {
      var d = Math.sqrt(d2) || 1;
      var pull = 560 * (1 - d / (magnet * 1.6));
      pk.x += (p.x - pk.x) / d * pull * dt;
      pk.y += (p.y - pk.y) / d * pull * dt;
    }
    if (d2 < 34 * 34) {
      if (pk.kind === 'gem') { gainXp(pk.value); sfx('page', { vol: 0.3 }); }
      else if (pk.kind === 'ink') { G.ink += pk.value; meta.stats.totalInk += pk.value; floatText(p.x, p.y - 26, '🖋️+' + pk.value, '#ffe9b0', 14); sfx('coin', { vol: 0.45 }); }
      else if (pk.kind === 'page') { G.pagesRun += pk.value; floatText(p.x, p.y - 26, '📄+' + pk.value, '#aee9ff', 15); sfx('page', { vol: 0.6 }); }
      else if (pk.kind === 'heart') { healPlayer(pk.value); }
      G.pickups.splice(i, 1);
      updateHUD();
    }
  }
}

function updateProps(dt) {
  var p = G.player;
  G.props.forEach(function (prop) {
    if (prop.decor) return;
    var d = Math.hypot(p.x - prop.x, p.y - prop.y);
    if (prop.kind === 'trap') {
      var cycle = (G.t + (prop.phase || 0)) % 2.2;
      prop.active = cycle > 1.5;
      if (prop.active && d < 30 && p.invuln <= 0) { hurtPlayer(7 * Math.pow(1.09, G.floor - 1), null); sfx('trap'); }
      return;
    }
    if (prop.used || d > prop.r + p.r || G.interactCd > 0) return;
    if (prop.kind === 'stairs') {
      prop.used = true; sfx('stairs');
      burst(prop.x, prop.y, 70, '#8ef7ff', 300, 0.9, 4.4);
      var next = G.floor + 1;
      G.buffAtk = 1;
      refreshPlayerStats(true);
      setTimeout(function () { if (G.state === 'playing') genFloor(next); }, 350);
      G.interactCd = 1;
    } else if (prop.kind === 'chest') {
      prop.used = true; prop.active = true; sfx('chest');
      burst(prop.x, prop.y, 60, '#ffd76e', 300, 0.9, 4.4);
      if (Math.random() < 0.14 && !prop.bossChest) {
        toast('😈 ミミックだ！', 2000);
        for (var i = 0; i < 3; i++) {
          var m = makeEnemy(D.enemies[Math.floor(Math.random() * 20)], prop.x + (Math.random() - 0.5) * 120,
                            prop.y + (Math.random() - 0.5) * 120, enemyScale(G.floor), i === 0, Math.random);
          G.enemies.push(m);
        }
      } else {
        G.ink += 40 + G.floor * 9; G.pagesRun += 2;
        gainRelicChoice('宝箱のレリック');
      }
      G.interactCd = 0.8;
    } else if (prop.kind === 'fountain') {
      prop.used = true; prop.active = true;
      healPlayer(p.stats.maxHp * 0.45);
      burst(prop.x, prop.y, 55, '#8ef7ff', 240, 0.9, 4);
      toast('⛲ 知識の泉で回復した', 2200);
      G.interactCd = 0.8;
    } else if (prop.kind === 'shop') {
      G.interactCd = 1.2; openShop(prop);
    } else if (prop.kind === 'altar') {
      G.interactCd = 1.2; openAltar(prop);
    } else if (prop.kind === 'event') {
      G.interactCd = 1.2; openEvent(prop);
    }
  });
}
function openShop(prop) {
  G.state = 'shop'; sfx('shop');
  var s = screens.shop;
  var stock = rollRelicChoices(3).map(function (r) {
    return { relic: r, price: Math.round((34 + r.rarity * 30) * (1 + G.floor * 0.11)) };
  });
  function render() {
    var items = stock.map(function (item, i) {
      if (!item) return '<div class="ea-card" style="opacity:.35"><div class="ea-card-icon">✔️</div><div class="ea-card-name">売約済み</div></div>';
      var r = item.relic;
      return '<div class="ea-card" data-buy="' + i + '">' +
        '<div class="ea-card-icon">' + r.icon + '</div>' +
        '<div class="ea-rarity" style="color:' + RARITY_COLOR[r.rarity] + '">' + RARITY[r.rarity] + '</div>' +
        '<div class="ea-card-name">' + esc(r.name) + '</div>' +
        '<div class="ea-card-desc">' + esc(r.desc) + '</div>' +
        '<div style="margin-top:8px;color:#ffe9b0">🖋️ ' + item.price + '</div></div>';
    }).join('');
    s.innerHTML = '<div class="ea-panel"><h2>🦉 梟の商人</h2>' +
      '<p class="ea-lead">「深く潜るほど、良い品が入るのさ」<br>所持インク 🖋️ <b style="color:#ffe9b0">' + fmt(G.ink) + '</b></p>' +
      '<div class="ea-cards">' + items + '</div><div style="height:12px"></div>' +
      '<div class="ea-row"><button class="ea-btn small" id="ea-heal">❤️ 回復 🖋️' + Math.round(30 + G.floor * 5) + '</button>' +
      '<button class="ea-btn small" id="ea-leave">立ち去る</button></div></div>';
    showScreen('shop');
    s.querySelector('#ea-leave').addEventListener('click', function () { sfx('click'); resumePlay(); });
    s.querySelector('#ea-heal').addEventListener('click', function () {
      var price = Math.round(30 + G.floor * 5);
      if (G.ink < price) { toast('インクが足りない', 1600); return; }
      G.ink -= price; healPlayer(G.player.stats.maxHp * 0.4); render();
    });
    s.querySelectorAll('[data-buy]').forEach(function (card) {
      card.addEventListener('click', function () {
        var item = stock[Number(card.getAttribute('data-buy'))];
        if (!item) return;
        if (G.ink < item.price) { toast('インクが足りない', 1600); sfx('click'); return; }
        G.ink -= item.price;
        addRelic(item.relic);
        stock[Number(card.getAttribute('data-buy'))] = null;
        render(); checkAchievements();
      });
    });
  }
  render();
}
function openAltar(prop) {
  G.state = 'event'; sfx('altar');
  var s = screens.event;
  s.innerHTML = '<div class="ea-panel"><h2>🕯️ 禁書の祭壇</h2>' +
    '<p class="ea-lead">血を捧げれば、禁じられた一節が開く。<br>最大HPの18%を失い、レリックを1つ得る。</p>' +
    '<div class="ea-row"><button class="ea-btn primary" id="ea-sacrifice">🩸 捧げる</button>' +
    '<button class="ea-btn" id="ea-leave">立ち去る</button></div></div>';
  showScreen('event');
  s.querySelector('#ea-leave').addEventListener('click', function () { prop.used = true; resumePlay(); });
  s.querySelector('#ea-sacrifice').addEventListener('click', function () {
    prop.used = true;
    G.player.hp = Math.max(1, G.player.hp - G.player.stats.maxHp * 0.18);
    burst(G.player.x, G.player.y, 55, '#ff5d73', 260, 0.85, 4.2);
    gainRelicChoice('禁書の一節');
  });
}
function openEvent(prop) {
  G.state = 'event'; sfx('event');
  var ev = prop.event || D.events[0];
  var s = screens.event;
  var choices = ev.choices.map(function (c, i) {
    return '<button class="ea-btn" data-choice="' + i + '" style="text-align:left">' +
      esc(c.label) + '<br><span style="font-size:12.5px;color:#c9d1f2">' + esc(c.desc) + '</span></button>';
  }).join('<div style="height:10px"></div>');
  s.innerHTML = '<div class="ea-panel"><h2>' + ev.icon + ' ' + esc(ev.title) + '</h2>' +
    '<p class="ea-lead">' + esc(ev.text) + '</p>' + choices + '</div>';
  showScreen('event');
  s.querySelectorAll('[data-choice]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      prop.used = true;
      applyEventEffect(ev.choices[Number(btn.getAttribute('data-choice'))].effect);
    });
  });
}
function applyEventEffect(effect) {
  var p = G.player;
  if (effect === 'random') {
    effect = ['heal', 'hurt', 'ink', 'pages', 'relic', 'buff'][Math.floor(Math.random() * 6)];
  }
  switch (effect) {
    case 'heal': healPlayer(p.stats.maxHp * 0.3); resumePlay(); break;
    case 'hurt':
      p.hp = Math.max(1, p.hp - p.stats.maxHp * 0.15);
      burst(p.x, p.y, 36, '#ff5d73', 230, 0.7, 4); sfx('hurt'); resumePlay(); break;
    case 'ink': G.ink += 50 + G.floor * 12; toast('🖋️ インクを手に入れた', 2000); sfx('coin'); resumePlay(); break;
    case 'pages': G.pagesRun += 4 + Math.floor(G.floor / 2); toast('📄 ページを手に入れた', 2000); sfx('page'); resumePlay(); break;
    case 'relic': gainRelicChoice('イベントの報酬'); break;
    case 'cursed': {
      var r = rollRelicChoices(1)[0];
      if (r) {
        // 最大HP-10% は呪いとして恒久デバフ用レリック風に処理: HPを削り、回復上限を下げる代わりに即時ダメージ
        p.hp = Math.max(1, p.hp - p.stats.maxHp * 0.1);
        addRelic(r);
        toast('🖤 呪いと引き換えに「' + esc(r.name) + '」を得た', 2800);
      }
      resumePlay(); break;
    }
    case 'buff':
      G.buffAtk *= 1.2; refreshPlayerStats(true);
      toast('🔥 この階層の間、攻撃力+20%', 2400); sfx('skill'); resumePlay(); break;
    default: resumePlay();
  }
  updateHUD();
}
function updateHazards(dt) {
  var p = G.player;
  // biome ambient hazards
  G.hazardTimer -= dt;
  if (G.hazardTimer <= 0 && G.floor >= 2) {
    G.hazardTimer = Math.max(2.6, 6.5 - G.floor * 0.16);
    var kind = G.biome.hazard;
    var hx = p.x + (Math.random() - 0.5) * 360, hy = p.y + (Math.random() - 0.5) * 360;
    if (tileAt(hx, hy) === 0) {
      var colors = { ember: '#ff9a3d', frost: '#aee9ff', spore: '#8dffb0', rain: '#ffe76e', gear: '#ffb35d', void: '#c792ff' };
      G.hazards.push({ kind: 'slam', x: hx, y: hy, r: 74, t: 0, warn: 1.05,
                       dmg: 8 * Math.pow(1.09, G.floor - 1), color: colors[kind] || '#fff', ambient: true });
    }
  }
  for (var i = G.hazards.length - 1; i >= 0; i--) {
    var hz = G.hazards[i];
    hz.t += dt;
    if (hz.t >= hz.warn && !hz.fired) {
      hz.fired = true;
      sfx(hz.color === '#ffe76e' ? 'lightning' : 'explode', { vol: 0.5 });
      if (hz.kind === 'beam') {
        var dx = p.x - hz.x, dy = p.y - hz.y;
        var along = dx * Math.cos(hz.ang) + dy * Math.sin(hz.ang);
        var perp = Math.abs(-dx * Math.sin(hz.ang) + dy * Math.cos(hz.ang));
        if (along > 0 && along < hz.len && perp < 34) hurtPlayer(hz.dmg, null);
        burst(hz.x + Math.cos(hz.ang) * hz.len * 0.6, hz.y + Math.sin(hz.ang) * hz.len * 0.6, 36, hz.color, 280, 0.6, 4);
      } else {
        burst(hz.x, hz.y, 42, hz.color, 300, 0.65, 4.4);
        G.slashes.push({ kind: 'ring', x: hz.x, y: hz.y, r: hz.r, t: 0, life: 0.34, color: hz.color });
        if (dist2(p.x, p.y, hz.x, hz.y) < (hz.r + 6) * (hz.r + 6)) hurtPlayer(hz.dmg, null);
        G.enemies.forEach(function (e) {
          if (!e.dead && !e.boss && dist2(e.x, e.y, hz.x, hz.y) < hz.r * hz.r) {
            damageEnemy(e, hz.dmg * 1.6, { noCrit: true, pierce: true });
          }
        });
      }
      G.shake = Math.max(G.shake, 5);
    }
    if (hz.t > hz.warn + 0.3) G.hazards.splice(i, 1);
  }
}
function updateFx(dt) {
  for (var i = G.particles.length - 1; i >= 0; i--) {
    var pt = G.particles[i];
    pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vy += (pt.grav || 0) * dt; pt.vx *= Math.pow(0.02, dt);
    if (pt.life <= 0) G.particles.splice(i, 1);
  }
  for (var j = G.texts.length - 1; j >= 0; j--) {
    G.texts[j].life -= dt; G.texts[j].y -= 44 * dt;
    if (G.texts[j].life <= 0) G.texts.splice(j, 1);
  }
  for (var k = G.slashes.length - 1; k >= 0; k--) {
    G.slashes[k].t += dt;
    if (G.slashes[k].t > G.slashes[k].life) G.slashes.splice(k, 1);
  }
  // ambient motes
  if (Math.random() < dt * 22 && G.particles.length < 620) {
    G.particles.push({ x: G.cam.x + (Math.random() - 0.5) * W, y: G.cam.y + (Math.random() - 0.5) * H,
      vx: (Math.random() - 0.5) * 22, vy: -14 - Math.random() * 26, life: 2.6, maxLife: 2.6,
      color: G.biome ? G.biome.glow : '#ffe9b0', size: 1.6 + Math.random() * 2.2, grav: -6 });
  }
}
function checkAchievements() {
  var metrics = {
    floor: G.floor, kills: meta.stats.kills, bosses: meta.stats.bosses,
    relics: Object.keys(G.relics).length, ink: meta.stats.totalInk,
    runs: meta.stats.runs, deaths: meta.stats.deaths, level: G.level
  };
  D.achievements.forEach(function (a) {
    if (!meta.achievements[a.id] && (metrics[a.metric] || 0) >= a.goal) {
      meta.achievements[a.id] = 1;
      G.newAchievements.push(a);
      toast('🏅 実績解除「' + esc(a.name) + '」', 2800);
      sfx('relic');
    }
  });
  saveMeta();
}
function endRun(died, retired) {
  if (G.state === 'result') return;
  G.state = 'result';
  AU.stopBgm();
  if (died) {
    meta.stats.deaths++;
    sfx('death');
    burst(G.player.x, G.player.y, 130, '#c792ff', 360, 1.2, 5);
    G.shake = 18;
  }
  var pagesEarned = G.pagesRun + Math.floor(G.floor * 1.6) + (G.bossesKilled || 0) * 6;
  meta.pages += pagesEarned;
  meta.stats.bestFloor = Math.max(meta.stats.bestFloor, G.floor);
  var sc = score();
  meta.bestScore = Math.max(meta.bestScore, sc);
  checkAchievements();
  saveMeta();
  clearRunSave();
  hud.bossbar.classList.add('ea-hidden');
  var mins = Math.floor(G.runTime / 60), secs = Math.floor(G.runTime % 60);
  var achHtml = G.newAchievements.length
    ? '<div class="ea-ach-new">🏅 新しい実績<br>' + G.newAchievements.map(function (a) {
        return a.icon + ' ' + esc(a.name);
      }).join('<br>') + '</div>' : '';
  var s = screens.result;
  s.innerHTML = '<div class="ea-panel"><h2>' + (died ? '📕 物語は途絶えた' : '📗 帰還した') + '</h2>' +
    '<p class="ea-lead">' + (died ? 'しかし、集めたページは引き継ぎコードに残る。' : '無事に書庫へ戻ってきた。') + '</p>' +
    '<div class="ea-result-score">' + fmt(sc) + '</div>' +
    '<div class="ea-seed">SCORE</div><div style="height:10px"></div>' +
    '<div class="ea-scroll"><div class="ea-result-rows">' +
    '到達階層 <b>地下' + G.floor + '階</b><br>' +
    '討伐数 <b>' + fmt(G.kills) + '体</b><br>' +
    '守護者討伐 <b>' + (G.bossesKilled || 0) + '体</b><br>' +
    'レベル <b>Lv.' + G.level + '</b><br>' +
    'レリック <b>' + Object.keys(G.relics).length + '種</b><br>' +
    '探索時間 <b>' + mins + '分' + secs + '秒</b><br>' +
    '持ち帰ったページ <b>📄 ' + fmt(pagesEarned) + '</b><br>' +
    'シード <b>' + esc(G.seedStr) + '</b></div>' + achHtml + '</div>' +
    '<div style="height:12px"></div>' +
    '<p class="ea-lead" style="margin:0 0 8px">🔑 アプリを閉じる前に、引き継ぎコードを保管してください</p>' +
    '<textarea class="ea-code-box" id="ea-result-code" readonly>' + esc(encodeSave(false)) + '</textarea>' +
    '<div style="height:8px"></div><button class="ea-btn" id="ea-result-copy">📋 コードをコピー</button>' +
    '<div style="height:12px"></div>' +
    '<button class="ea-btn primary" id="ea-finish">おしまい</button>' +
    '<div style="height:10px"></div>' +
    '<button class="ea-btn" id="ea-again">もう一度潜る</button></div>';
  showScreen('result');
  hud.root.classList.add('ea-hidden');
  function sendScoreOnce() {
    if (G.scoreSent) return;
    G.scoreSent = true;
    try { window.parent.postMessage({ type: 'gameOver', score: sc }, '*'); } catch (e) {}
  }
  s.querySelector('#ea-result-copy').addEventListener('click', function () {
    copyText(encodeSave(false), function (ok) {
      toast(ok ? '📋 コピーしました。安全な場所に保管してください' : 'コピーできませんでした。コードを長押しで選択してください', 3400);
      sfx(ok ? 'relic' : 'click');
    });
  });
  s.querySelector('#ea-finish').addEventListener('click', function () {
    sendScoreOnce(); sfx('click'); renderTitle();
  });
  s.querySelector('#ea-again').addEventListener('click', function () {
    sendScoreOnce(); sfx('click'); renderClassSelect(G.daily ? dailySeed() : '');
  });
}
function updateHUD() {
  var p = G.player;
  if (!p || !p.stats) return;
  hud.hpFill.style.width = clamp(p.hp / p.stats.maxHp * 100, 0, 100) + '%';
  hud.hpLabel.textContent = '❤️ ' + Math.max(0, Math.ceil(p.hp)) + ' / ' + p.stats.maxHp +
    (p.shield > 0 ? '　🛡️ ' + Math.ceil(p.shield) : '');
  hud.xpFill.style.width = clamp(G.xp / G.xpNext * 100, 0, 100) + '%';
  hud.ultFill.style.width = clamp(p.ult, 0, 100) + '%';
  hud.ultBtn.classList.toggle('ea-hidden', p.ult < 100);
  var remain = G.enemies.filter(function (e) { return !e.dead; }).length;
  hud.hudStats.innerHTML =
    '地下<b>' + G.floor + '</b>階　' + G.biome.icon + ' ' + esc(G.biome.name) +
    '　Lv.' + G.level + '<br>🖋️ ' + fmt(G.ink) + '　📄 ' + fmt(G.pagesRun) +
    '　⚔️ ' + fmt(G.kills) + (G.boss ? '　⚠️ 守護者' : '　残り ' + remain + '体');
  var cdRatio = p.stats.skillCd > 0 ? clamp(p.skillCd / p.stats.skillCd, 0, 1) : 0;
  hud.skillCd.style.height = (cdRatio * 100) + '%';
}

/* ---------- rendering ---------- */
function tileHash(tx, ty) {
  var h = Math.imul(tx + 374761393, 668265263) ^ Math.imul(ty + 1274126177, 2246822519);
  return ((h ^ (h >> 13)) >>> 0) / 4294967295;
}
function drawBiomeBackdrop() {
  var img = IMG.biomes;
  ctx.fillStyle = '#07081a'; ctx.fillRect(0, 0, W, H);
  if (img.complete && img.naturalWidth && G.biome) {
    var cell = BIOME_CELL[G.biome.hazard] || 0;
    var cw = img.naturalWidth / 2, ch = img.naturalHeight / 3;
    var sx = (cell % 2) * cw, sy = Math.floor(cell / 2) * ch;
    var scale = Math.max(W / cw, H / ch) * 1.12;
    var dw = cw * scale, dh = ch * scale;
    var ox = (W - dw) / 2 - (G.cam.x % 220) * 0.06;
    var oy = (H - dh) / 2 - (G.cam.y % 220) * 0.06;
    ctx.globalAlpha = 0.34;
    ctx.drawImage(img, sx, sy, cw, ch, ox, oy, dw, dh);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(5,6,20,0.42)'; ctx.fillRect(0, 0, W, H);
  }
}
function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (!G.map || G.state === 'title' || G.state === 'class' || G.state === 'meta' ||
      G.state === 'codex' || G.state === 'help') {
    // animated starfield / floating pages behind menus
    ctx.fillStyle = '#05060f'; ctx.fillRect(0, 0, W, H);
    for (var i = 0; i < 70; i++) {
      var sx = (tileHash(i, 7) * W + Math.sin(G.t * 0.3 + i) * 12);
      var sy = (tileHash(i, 13) * H + G.t * (6 + tileHash(i, 3) * 14)) % (H + 20) - 10;
      ctx.globalAlpha = 0.25 + tileHash(i, 5) * 0.6;
      ctx.fillStyle = i % 5 === 0 ? '#5ee7d8' : '#ffe9b0';
      ctx.beginPath(); ctx.arc(sx, sy, 1 + tileHash(i, 9) * 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    return;
  }
  drawBiomeBackdrop();
  var shakeX = G.shake > 0 ? (Math.random() - 0.5) * G.shake : 0;
  var shakeY = G.shake > 0 ? (Math.random() - 0.5) * G.shake : 0;
  var camX = G.cam.x - W / 2 + shakeX, camY = G.cam.y - H / 2 + shakeY;
  var biome = G.biome;
  var minTx = Math.max(0, Math.floor(camX / TILE) - 1), maxTx = Math.min(G.map.w - 1, Math.ceil((camX + W) / TILE) + 1);
  var minTy = Math.max(0, Math.floor(camY / TILE) - 1), maxTy = Math.min(G.map.h - 1, Math.ceil((camY + H) / TILE) + 1);
  // floor & walls
  for (var ty = minTy; ty <= maxTy; ty++) for (var tx = minTx; tx <= maxTx; tx++) {
    var x = tx * TILE - camX, y = ty * TILE - camY;
    var v = G.map.grid[ty][tx];
    if (v === 0) {
      ctx.fillStyle = (tx + ty) % 2 === 0 ? biome.floor : shade(biome.floor, -14);
      ctx.globalAlpha = 0.88;
      ctx.fillRect(x, y, TILE, TILE);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(255,240,200,0.07)';
      ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
      var h1 = tileHash(tx, ty);
      if (h1 > 0.86) { // scattered page
        ctx.save(); ctx.translate(x + TILE / 2, y + TILE / 2); ctx.rotate(h1 * 6);
        ctx.fillStyle = 'rgba(244,234,210,0.5)'; ctx.fillRect(-6, -8, 12, 16);
        ctx.fillStyle = 'rgba(60,50,90,0.55)';
        for (var ln = 0; ln < 3; ln++) ctx.fillRect(-4, -5 + ln * 4, 8, 1.4);
        ctx.restore();
      } else if (h1 < 0.05) { // rune circle
        ctx.strokeStyle = biome.glow; ctx.globalAlpha = 0.28; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(x + TILE / 2, y + TILE / 2, 13, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(x + TILE / 2, y + TILE / 2, 8, G.t, G.t + 4.4); ctx.stroke();
        ctx.globalAlpha = 1; ctx.lineWidth = 1;
      }
    } else {
      // bookshelf wall
      ctx.fillStyle = biome.wall;
      ctx.fillRect(x, y, TILE, TILE);
      var below = ty + 1 < G.map.h && G.map.grid[ty + 1][tx] === 0;
      if (below || v === 2) {
        // book spines on the face
        var bx = x + 3;
        var seedRow = ty * 31 + tx;
        while (bx < x + TILE - 6) {
          var bw = 4 + tileHash(seedRow, Math.floor(bx)) * 5;
          var bh = TILE * (0.52 + tileHash(Math.floor(bx), seedRow) * 0.3);
          ctx.fillStyle = BOOK_COLORS[Math.floor(tileHash(Math.floor(bx * 3), seedRow) * BOOK_COLORS.length)];
          ctx.fillRect(bx, y + TILE - bh - 3, bw - 1, bh);
          ctx.fillStyle = 'rgba(255,226,160,0.75)';
          ctx.fillRect(bx, y + TILE - bh + 2, bw - 1, 1.6);
          bx += bw;
        }
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x, y + TILE - 4, TILE, 4);
        ctx.fillStyle = 'rgba(255,240,200,0.16)'; ctx.fillRect(x, y, TILE, 2.5);
      } else {
        ctx.fillStyle = 'rgba(0,0,0,0.42)'; ctx.fillRect(x, y, TILE, TILE);
        ctx.strokeStyle = 'rgba(255,240,200,0.05)'; ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
      }
    }
  }
  function toScreen(wx, wy) { return [wx - camX, wy - camY]; }
  // hazards telegraphs
  G.hazards.forEach(function (hz) {
    var pt = toScreen(hz.x, hz.y);
    var ratio = clamp(hz.t / hz.warn, 0, 1);
    ctx.save();
    if (hz.kind === 'beam') {
      ctx.translate(pt[0], pt[1]); ctx.rotate(hz.ang);
      ctx.fillStyle = hexA(hz.color, 0.13 + ratio * 0.2);
      ctx.fillRect(0, -32, hz.len, 64);
      ctx.fillStyle = hexA(hz.color, 0.85);
      ctx.fillRect(0, -2, hz.len * ratio, 4);
    } else {
      ctx.fillStyle = hexA(hz.color, 0.12 + ratio * 0.16);
      ctx.beginPath(); ctx.arc(pt[0], pt[1], hz.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = hexA(hz.color, 0.9); ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(pt[0], pt[1], hz.r * ratio, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(pt[0], pt[1], hz.r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  });
  // props
  G.props.forEach(function (prop) {
    var pt = toScreen(prop.x, prop.y);
    if (pt[0] < -90 || pt[1] < -90 || pt[0] > W + 90 || pt[1] > H + 90) return;
    if (prop.decor && PROP_CACHE_KINDS[prop.kind]) {
      var cached = propSprite(prop.kind, biome.accent);
      if (cached) ctx.drawImage(cached, pt[0] - 80, pt[1] - 80, 160, 160);
    } else {
      ART.drawProp(ctx, { kind: prop.kind, x: pt[0], y: pt[1], r: prop.r, t: G.t + (prop.phase || 0),
                          accent: biome.accent, active: prop.active || (prop.kind === 'trap' && prop.active) });
    }
    if (!prop.decor && !prop.used && prop.kind !== 'trap') {
      ctx.font = '15px serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#fff6da';
      ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 6;
      var label = { stairs: '🌀 次の階層', chest: '宝箱', shop: '🦉 商人', altar: '🕯️ 祭壇',
                    event: '❓ 謎', fountain: '⛲ 泉' }[prop.kind] || '';
      ctx.fillText(label, pt[0], pt[1] - prop.r - 12 + Math.sin(G.t * 2.4) * 3);
      ctx.shadowBlur = 0;
    }
  });
  // pickups
  G.pickups.forEach(function (pk) {
    var pt = toScreen(pk.x, pk.y + Math.sin(pk.t * 4) * 3);
    ART.drawPickup(ctx, { kind: pk.kind, x: pt[0], y: pt[1], r: pk.kind === 'gem' ? 9 : 12, t: pk.t });
  });
  // orbit blades under player
  var p = G.player;
  // enemies sorted by y
  var drawList = G.enemies.filter(function (e) { return !e.dead; }).slice()
    .sort(function (a, b) { return a.y - b.y; });
  drawList.forEach(function (e) {
    var pt = toScreen(e.x, e.y);
    if (pt[0] < -110 || pt[1] < -110 || pt[0] > W + 110 || pt[1] > H + 110) return;
    if (G.timeStop > 0) ART.drawGlow(ctx, pt[0], pt[1], e.r * 1.7, '#8ef7ff', 0.22);
    ART.drawEnemy(ctx, { x: pt[0], y: pt[1], r: e.r, color: e.def.color, accent: e.def.accent,
      t: e.t, dir: e.dir, flash: clamp(e.flash, 0, 1), behavior: e.boss ? 'warden' : e.def.behavior,
      elite: e.elite, boss: e.boss, icon: e.def.icon, hpRatio: clamp(e.hp / e.maxHp, 0, 1) });
    if (e.burn > 0) ART.drawGlow(ctx, pt[0], pt[1] - e.r * 0.4, e.r * 1.15, '#ff9a3d', 0.3);
    if (e.slow > 0) ART.drawGlow(ctx, pt[0], pt[1], e.r * 1.2, '#aee9ff', 0.26);
    if (!e.boss && e.hp < e.maxHp) {
      var bw2 = Math.max(30, e.r * 1.7);
      ctx.fillStyle = 'rgba(0,0,0,0.62)'; ctx.fillRect(pt[0] - bw2 / 2, pt[1] - e.r - 13, bw2, 5);
      ctx.fillStyle = e.elite ? '#ffd76e' : '#ff5d73';
      ctx.fillRect(pt[0] - bw2 / 2, pt[1] - e.r - 13, bw2 * clamp(e.hp / e.maxHp, 0, 1), 5);
    }
    if (e.elite) {
      ctx.font = '16px serif'; ctx.textAlign = 'center';
      ctx.fillText('👑', pt[0], pt[1] - e.r - 18);
    }
  });
  // player
  var pp = toScreen(p.x, p.y);
  ART.drawGlow(ctx, pp[0], pp[1], 105, p.cls.accent, 0.16);
  if (p.cls.weapon === 'orbit') {
    var blades = 2 + p.stats.projectiles, radius = 62 * p.stats.area;
    for (var b = 0; b < blades; b++) {
      var a = p.orbitAngle + b * Math.PI * 2 / blades;
      var bx2 = pp[0] + Math.cos(a) * radius, by2 = pp[1] + Math.sin(a) * radius;
      ctx.save(); ctx.translate(bx2, by2); ctx.rotate(a + G.t * 9);
      ctx.fillStyle = '#ffe9b0'; ctx.shadowColor = '#ffd76e'; ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(15, 0); ctx.lineTo(0, -6); ctx.lineTo(-13, 0); ctx.lineTo(0, 6);
      ctx.closePath(); ctx.fill(); ctx.restore();
    }
  }
  if (!(p.invuln > 0 && Math.floor(G.t * 16) % 2 === 0 && p.dashTime <= 0)) {
    ART.drawPlayer(ctx, { x: pp[0], y: pp[1], r: p.r + 4, color: p.cls.color, accent: p.cls.accent,
      t: G.t, dir: p.dir, moving: p.moving, flash: clamp(p.flash, 0, 1),
      weapon: p.cls.weapon, classId: p.cls.id });
  }
  if (p.shield > 0) {
    ctx.strokeStyle = 'rgba(142,247,255,0.75)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(pp[0], pp[1], p.r + 13 + Math.sin(G.t * 4) * 2, 0, Math.PI * 2); ctx.stroke();
  }
  // projectiles
  G.projectiles.forEach(function (pr) {
    var pt = toScreen(pr.x, pr.y);
    ART.drawGlow(ctx, pt[0], pt[1], 26, pr.color, 0.55);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(pt[0], pt[1], 5.5, 0, Math.PI * 2); ctx.fill();
  });
  G.eProjectiles.forEach(function (ep) {
    var pt = toScreen(ep.x, ep.y);
    ART.drawGlow(ctx, pt[0], pt[1], 24, ep.color, 0.5);
    ctx.fillStyle = ep.color;
    ctx.beginPath(); ctx.arc(pt[0], pt[1], ep.r * 0.72, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(pt[0], pt[1], ep.r * 0.3, 0, Math.PI * 2); ctx.fill();
  });
  // slashes / rings / bolts / meteors
  G.slashes.forEach(function (sl) {
    var ratio = sl.t / sl.life;
    if (sl.kind === 'slash') {
      var pt = toScreen(sl.x, sl.y);
      ART.drawSlash(ctx, { x: pt[0], y: pt[1], r: sl.r, dir: sl.dir, t: ratio, color: sl.color });
    } else if (sl.kind === 'ring') {
      var pt2 = toScreen(sl.x, sl.y);
      ctx.save();
      ctx.strokeStyle = hexA(sl.color, (1 - ratio) * 0.95);
      ctx.lineWidth = 7 * (1 - ratio) + 2;
      ctx.shadowColor = sl.color; ctx.shadowBlur = 22;
      ctx.beginPath(); ctx.arc(pt2[0], pt2[1], sl.r * (0.25 + ratio * 0.85), 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    } else if (sl.kind === 'bolt') {
      var a1 = toScreen(sl.x1, sl.y1), a2 = toScreen(sl.x2, sl.y2);
      ctx.save();
      ctx.strokeStyle = hexA(sl.color, 1 - ratio); ctx.lineWidth = 3;
      ctx.shadowColor = sl.color; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.moveTo(a1[0], a1[1]);
      var segs = 6;
      for (var s2 = 1; s2 < segs; s2++) {
        ctx.lineTo(lerp(a1[0], a2[0], s2 / segs) + (Math.random() - 0.5) * 22,
                   lerp(a1[1], a2[1], s2 / segs) + (Math.random() - 0.5) * 22);
      }
      ctx.lineTo(a2[0], a2[1]); ctx.stroke(); ctx.restore();
    } else if (sl.kind === 'meteor') {
      var pt3 = toScreen(sl.x, sl.y);
      ctx.save();
      ctx.strokeStyle = hexA(sl.color, 1 - ratio); ctx.lineWidth = 5;
      ctx.shadowColor = sl.color; ctx.shadowBlur = 20;
      ctx.beginPath();
      ctx.moveTo(pt3[0] + 130 * (1 - ratio), pt3[1] - 190 * (1 - ratio));
      ctx.lineTo(pt3[0], pt3[1]); ctx.stroke();
      ART.drawGlow(ctx, pt3[0], pt3[1], sl.r * (0.4 + ratio), sl.color, 0.5 * (1 - ratio));
      ctx.restore();
    }
  });
  // particles
  G.particles.forEach(function (pt) {
    var sp = toScreen(pt.x, pt.y);
    ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1) * 0.92;
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(sp[0], sp[1], pt.size, 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalAlpha = 1;
  // damage texts
  G.texts.forEach(function (tx2) {
    var sp = toScreen(tx2.x, tx2.y);
    ctx.globalAlpha = clamp(tx2.life / 0.5, 0, 1);
    ctx.font = 'bold ' + tx2.size + 'px "Hiragino Mincho ProN",serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.4; ctx.strokeStyle = 'rgba(0,0,0,0.78)';
    ctx.strokeText(tx2.str, sp[0], sp[1]);
    ctx.fillStyle = tx2.color; ctx.fillText(tx2.str, sp[0], sp[1]);
  });
  ctx.globalAlpha = 1;
  // lighting vignette
  var grad = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.34, W / 2, H / 2, Math.max(W, H) * 0.78);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, G.timeStop > 0 ? 'rgba(20,60,90,0.55)' : 'rgba(2,3,14,0.62)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  if (p.hp < p.stats.maxHp * 0.28 && G.state === 'playing') {
    var pulse = 0.16 + Math.sin(G.t * 5.2) * 0.08;
    var rg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.72);
    rg.addColorStop(0, 'rgba(255,30,60,0)');
    rg.addColorStop(1, 'rgba(255,30,60,' + pulse + ')');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  }
  drawMinimap(camX, camY);
}
var PROP_CACHE_KINDS = { bookshelf: 1, table: 1, statue: 1, crystal: 1 };
var propCache = {};
function propSprite(kind, accent) {
  var key = kind + '|' + accent;
  if (propCache[key]) return propCache[key];
  try {
    var c = document.createElement('canvas');
    c.width = 320; c.height = 320;
    var cctx = c.getContext('2d');
    cctx.scale(2, 2);
    ART.drawProp(cctx, { kind: kind, x: 80, y: 80, r: 20, t: 1.3, accent: accent, active: false });
    propCache[key] = c;
    return c;
  } catch (e) { return null; }
}
var BOOK_COLORS = ['#7a2e35', '#274b73', '#2e6b4f', '#8a6420', '#4b2e73', '#73552e', '#20555e', '#6e2434', '#33512e', '#5e3a20'];
function shade(hex, amt) {
  var n = parseInt(hex.slice(1), 16);
  var r = clamp((n >> 16) + amt, 0, 255), g = clamp((n >> 8 & 255) + amt, 0, 255), b = clamp((n & 255) + amt, 0, 255);
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}
function hexA(hex, alpha) {
  if (hex[0] !== '#' || hex.length < 7) return hex;
  var n = parseInt(hex.slice(1), 16);
  return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + clamp(alpha, 0, 1) + ')';
}
function drawMinimap() {
  if (G.state !== 'playing' && G.state !== 'pause' && G.state !== 'bag') return;
  var size = 104, x0 = 12, y0 = (H >= 812 ? 98 : 74) + 118;
  var scale = size / Math.max(G.map.w, G.map.h);
  ctx.save();
  ctx.fillStyle = 'rgba(5,6,22,0.66)';
  ctx.strokeStyle = 'rgba(232,196,118,0.55)'; ctx.lineWidth = 1.2;
  roundRect(x0 - 5, y0 - 5, size + 10, size + 10, 10); ctx.fill(); ctx.stroke();
  for (var ty = 0; ty < G.map.h; ty++) for (var tx = 0; tx < G.map.w; tx++) {
    if (G.map.grid[ty][tx] === 0) {
      ctx.fillStyle = 'rgba(220,228,255,0.34)';
      ctx.fillRect(x0 + tx * scale, y0 + ty * scale, scale, scale);
    }
  }
  G.props.forEach(function (prop) {
    if (prop.decor || prop.used) return;
    ctx.fillStyle = prop.kind === 'stairs' ? '#5ee7d8' : prop.kind === 'chest' ? '#ffd76e' : '#c792ff';
    ctx.beginPath();
    ctx.arc(x0 + prop.x / TILE * scale, y0 + prop.y / TILE * scale, 3, 0, Math.PI * 2); ctx.fill();
  });
  if (G.boss && !G.boss.dead) {
    ctx.fillStyle = '#ff5d73';
    ctx.beginPath();
    ctx.arc(x0 + G.boss.x / TILE * scale, y0 + G.boss.y / TILE * scale, 4.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#ffd76e'; ctx.shadowBlur = 8;
  ctx.beginPath();
  ctx.arc(x0 + G.player.x / TILE * scale, y0 + G.player.y / TILE * scale, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/* ---------- input ---------- */
function bindInput() {
  canvas.addEventListener('pointerdown', function (e) {
    AU.init();
    if (G.state !== 'playing') return;
    if (input.active) return;
    input.active = true; input.id = e.pointerId;
    input.sx = input.x = e.clientX; input.sy = input.y = e.clientY;
    input.startT = performance.now(); input.moved = false;
    hud.joy.style.display = 'block';
    hud.joy.style.left = e.clientX + 'px'; hud.joy.style.top = e.clientY + 'px';
    hud.joyKnob.style.transform = 'translate(-50%,-50%)';
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!input.active || e.pointerId !== input.id) return;
    input.x = e.clientX; input.y = e.clientY;
    var dx = input.x - input.sx, dy = input.y - input.sy;
    var len = Math.hypot(dx, dy);
    if (len > 16) input.moved = true;
    var max = 46;
    var kx = len > max ? dx / len * max : dx, ky = len > max ? dy / len * max : dy;
    hud.joyKnob.style.transform = 'translate(calc(-50% + ' + kx + 'px),calc(-50% + ' + ky + 'px))';
  });
  function endPointer(e) {
    if (!input.active || e.pointerId !== input.id) return;
    var now = performance.now();
    var dx = e.clientX - input.sx, dy = e.clientY - input.sy;
    var len = Math.hypot(dx, dy);
    var dur = now - input.startT;
    input.active = false;
    hud.joy.style.display = 'none';
    if (G.state !== 'playing') return;
    if (dur < 260 && len > 52) {
      // flick = dash
      doDash(Math.atan2(dy, dx));
    } else if (dur < 260 && len < 18) {
      // tap = skill, double tap = ultimate
      if (now - input.lastTapT < 340 && Math.hypot(e.clientX - input.lastTapX, e.clientY - input.lastTapY) < 90) {
        input.lastTapT = 0;
        if (G.player.ult >= 100) useUltimate(); else useSkill();
      } else {
        input.lastTapT = now; input.lastTapX = e.clientX; input.lastTapY = e.clientY;
        useSkill();
      }
    }
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  hud.skillBtn.addEventListener('click', function () { AU.init(); useSkill(); });
  hud.ultBtn.addEventListener('click', function () { AU.init(); useUltimate(); });
  hud.btnPause.addEventListener('click', function () { AU.init(); sfx('click'); renderPause(); });
  hud.btnBag.addEventListener('click', function () { AU.init(); sfx('click'); renderBag(); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && G.state === 'playing') { saveRun(); renderPause(); }
  });
  window.addEventListener('pagehide', function () { if (G.state === 'playing') saveRun(); });
}

/* ---------- main loop ---------- */
var lastTs = 0;
function loop(ts) {
  requestAnimationFrame(loop);
  var dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
  lastTs = ts;
  G.t += dt;
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 42);
  if (G.state === 'playing') {
    var scale = 1;
    if (G.hitstop > 0) { G.hitstop -= dt; scale = 0.12; }
    else if (G.slowmo > 0) { G.slowmo -= dt; scale = 0.35; }
    else if (G.timeStop > 0) scale = 1;
    update(dt * scale);
  } else if (G.map && G.state !== 'title') {
    updateFx(dt);
  }
  render();
}
window.startGame = function () {
  buildDOM();
  bindInput();
  renderTitle();
  requestAnimationFrame(loop);
};
/* テスト用フック（画面には出ない） */
window.__EA_TEST = { G: G, startRun: startRun, genFloor: genFloor, score: score,
                     damageEnemy: damageEnemy, hurtPlayer: hurtPlayer, useSkill: useSkill,
                     useUltimate: useUltimate, endRun: endRun, update: update, render: render, gainXp: gainXp, addRelic: addRelic, encodeSave: encodeSave, decodeSave: decodeSave, applySaveCode: applySaveCode, meta: function () { return meta; } };
})();
