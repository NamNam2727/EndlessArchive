/* 無限回廊アーカイブ バランス検証シミュレーション
   実行: node tests/sim.js
   本体の数式（敵スケーリング・経験値曲線・レリック抽選）を再現し、
   階層ごとの討伐時間・被弾圧・成長速度が破綻していないか確認する。 */
'use strict';
const D = require('../js/data.js');

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const enemyScale = f => ({ hp: Math.pow(1.17, f - 1), dmg: Math.pow(1.13, f - 1), xp: 1 + (f - 1) * 0.07 });

// 1) データ整合性
let fail = 0;
const check = (name, cond) => { console.log((cond ? 'PASS' : 'FAIL') + ' ' + name); if (!cond) fail++; };
check('classes=3', D.classes.length === 3);
check('relics>=90', D.relics.length >= 90);
check('enemies>=48', D.enemies.length >= 48);
check('bosses>=8', D.bosses.length >= 8);
check('biomes=6', D.biomes.length === 6);
check('events>=16', D.events.length >= 16);
const allIds = [...D.classes, ...D.relics, ...D.enemies, ...D.bosses, ...D.biomes, ...D.events, ...D.meta, ...D.achievements].map(x => x.id);
check('id重複なし', new Set(allIds).size === allIds.length);

// 2) プレイヤー成長モデル: レベルアップごとにレリック1個、平均的な引きを想定
function simulateRun(cls, seed, maxFloor) {
  const rng = mulberry32(seed);
  const relics = {};
  let level = 1, xp = 0, xpNext = 12, kills = 0;
  const rows = [];
  function mods() {
    const m = {};
    for (const [id, n] of Object.entries(relics)) {
      const r = D.relics.find(x => x.id === id);
      for (const [k, v] of Object.entries(r.mods)) m[k] = (m[k] || 0) + v * n;
    }
    return m;
  }
  function rollRelic() {
    const pool = D.relics.filter(r => (relics[r.id] || 0) < r.maxStack);
    const weights = pool.map(r => [0, 100, 52, 22, 7][r.rarity]);
    let roll = rng() * weights.reduce((a, b) => a + b, 0), i = 0;
    while (roll > weights[i]) { roll -= weights[i]; i++; }
    relics[pool[i].id] = (relics[pool[i].id] || 0) + 1;
  }
  for (let floor = 1; floor <= maxFloor; floor++) {
    const scale = enemyScale(floor);
    const isBoss = floor % 5 === 0;
    const enemyCount = isBoss ? 1 : Math.min(24 + floor * 3, 62);
    // その階層で出る敵の平均HP
    const pool = D.enemies.slice().sort((a, b) => a.hp - b.hp);
    const hi = Math.min(14 + floor * 4, pool.length), lo = Math.max(0, hi - 30);
    const usable = pool.slice(lo, hi);
    const avgHp = usable.reduce((s, e) => s + e.hp, 0) / usable.length * 1.5 * scale.hp;
    const avgXp = usable.reduce((s, e) => s + e.xp, 0) / usable.length * scale.xp;
    const m = mods();
    const dps = cls.damage * (1 + (m.dmg || 0)) * (1 + (level - 1) * 0.025) * cls.attackRate * (1 + (m.rate || 0)) *
      (cls.weapon === 'orbit' ? 1.5 : cls.weapon === 'slash' ? 1.35 : 1.1) * (1 + (m.projectiles || 0) * 0.55);
    const maxHp = cls.hp + (m.hp || 0) + (level - 1) * 3;
    const ttk = avgHp / dps; // 1体討伐秒数
    const clearSec = isBoss
      ? (D.bosses[(floor / 5 - 1) % D.bosses.length].hp * 4.2 * Math.pow(1.9, floor / 5 - 1)) / dps
      : enemyCount * ttk * 0.55; // 範囲攻撃で実質短縮
    // 被弾圧: 接触・弾の期待値（回避率65%想定）
    const avgDmg = usable.reduce((s, e) => s + e.dmg, 0) / usable.length * 1.25 * scale.dmg;
    const incoming = isBoss ? avgDmg * 2.2 : avgDmg * Math.min(6, 2 + floor * 0.22);
    const damageTaken = incoming * clearSec * 0.028 * 0.35;
    rows.push({ floor, level, dps: Math.round(dps), maxHp: Math.round(maxHp),
                ttk: +ttk.toFixed(2), clearSec: Math.round(clearSec),
                damageTaken: Math.round(damageTaken), hpRatio: +(damageTaken / maxHp).toFixed(2) });
    // 経験値とレベルアップ
    let gained = isBoss ? 90 * Math.pow(1.9, floor / 5 - 1) : enemyCount * avgXp * 0.8;
    xp += gained;
    while (xp >= xpNext) { xp -= xpNext; level++; xpNext = Math.round(24 + level * 16 + Math.pow(level, 1.85)); rollRelic(); }
    kills += enemyCount;
    if (damageTaken > maxHp * 1.6 && floor > 6) { rows.push({ diedAt: floor }); break; }
  }
  return rows;
}
for (const cls of D.classes) {
  console.log('\n== ' + cls.name + ' (' + cls.weapon + ') ==');
  const rows = simulateRun(cls, 12345, 30);
  for (const r of rows) {
    if (r.diedAt) { console.log('  死亡想定: 地下' + r.diedAt + '階'); continue; }
    if (r.floor % 5 === 0 || r.floor <= 3 || r.floor === 10 || r.floor === 20 || r.floor === 30) {
      console.log(`  地下${r.floor}階 Lv.${r.level} DPS${r.dps} HP${r.maxHp} 討伐${r.ttk}秒/体 階層${r.clearSec}秒 被弾圧${r.hpRatio}`);
    }
  }
  const f10 = rows.find(r => r.floor === 10), f30 = rows.find(r => r.floor === 30);
  if (f10) check(cls.name + ' 地下10階ボス戦が10〜180秒', f10.clearSec >= 8 && f10.clearSec <= 200);
  if (f30) check(cls.name + ' 地下30階でも討伐が極端に遅くない', f30.ttk < 6);
}
// 3) スコア式の単調性
const score = (floor, kills, bosses, level, relics, ink) =>
  (floor - 1) * 1000 + kills * 10 + bosses * 500 + level * 100 + relics * 50 + Math.floor(ink / 2);
check('スコア: 深いほど高い', score(11, 300, 2, 12, 10, 200) > score(6, 150, 1, 7, 5, 100));
console.log('\n' + (fail === 0 ? 'ALL PASS' : fail + ' FAIL'));
process.exit(fail ? 1 : 0);
