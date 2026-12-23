// 無限回廊アーカイブ / EndlessArchive — ゲームデータ
// classes / relics / enemies / bosses / biomes / events / meta / achievements
// 説明文(desc)は mods・effect の数値と一致するよう生成されている。
var EA_DATA = {
 "classes": [
  {
   "id": "blade",
   "name": "アリス",
   "title": "焔刃の司書",
   "icon": "🗡",
   "desc": "燃える大剣で前方の敵をまとめて薙ぎ払う近接型。体力が高く、群れの真ん中でも戦える。",
   "hp": 150,
   "speed": 215,
   "damage": 20,
   "attackRate": 1.7,
   "range": 105,
   "weapon": "slash",
   "skill": {
    "id": "nova",
    "name": "焔書爆発",
    "icon": "💥",
    "desc": "周囲の敵に大ダメージを与える爆発を起こす。",
    "cooldown": 16
   },
   "passive": {
    "name": "焚書の心得",
    "desc": "斬撃で敵を倒すとHPを1回復する。"
   },
   "color": "#ff7847",
   "accent": "#ffd166"
  },
  {
   "id": "seer",
   "name": "セレス",
   "title": "星詠みの占星術師",
   "icon": "🔮",
   "desc": "最寄りの敵を追尾する星弾を放つ遠距離型。体力は低いが、距離を保てば一方的に撃ち続けられる。",
   "hp": 105,
   "speed": 225,
   "damage": 15,
   "attackRate": 2.4,
   "range": 340,
   "weapon": "bolt",
   "skill": {
    "id": "meteor",
    "name": "星図隕石",
    "icon": "☄",
    "desc": "画面内の敵の頭上に隕石を降らせ、大ダメージを与える。",
    "cooldown": 22
   },
   "passive": {
    "name": "星の導き",
    "desc": "クリティカル率+10%。"
   },
   "color": "#7b8cff",
   "accent": "#c3f0ff"
  },
  {
   "id": "keeper",
   "name": "ノア",
   "title": "時計仕掛けの管理人",
   "icon": "🕰",
   "desc": "周囲を回る刃で近づく敵を切り刻む回転型。動き回るほど刃が仕事をし、包囲に強い。",
   "hp": 125,
   "speed": 235,
   "damage": 13,
   "attackRate": 2.0,
   "range": 95,
   "weapon": "orbit",
   "skill": {
    "id": "timeStop",
    "name": "時止めの鐘",
    "icon": "⏳",
    "desc": "敵と敵の弾を4秒間止める。",
    "cooldown": 26
   },
   "passive": {
    "name": "歯車の足取り",
    "desc": "ダッシュ再使用時間-25%。"
   },
   "color": "#4fe3c1",
   "accent": "#e8fff7"
  }
 ],
 "relics": [
  {
   "id": "ember_bookmark",
   "name": "燃える栞",
   "icon": "🔖",
   "rarity": 1,
   "tag": "fire",
   "desc": "追加炎上ダメージ+10%。",
   "mods": {
    "fire": 0.1
   },
   "maxStack": 5
  },
  {
   "id": "flint_page",
   "name": "火打石の頁",
   "icon": "🪨",
   "rarity": 1,
   "tag": "fire",
   "desc": "攻撃力+8%。",
   "mods": {
    "dmg": 0.08
   },
   "maxStack": 5
  },
  {
   "id": "candle_stub",
   "name": "溶けかけの蝋燭",
   "icon": "🕯",
   "rarity": 1,
   "tag": "fire",
   "desc": "攻撃範囲+10%。",
   "mods": {
    "area": 0.1
   },
   "maxStack": 4
  },
  {
   "id": "ash_ribbon",
   "name": "灰のリボン",
   "icon": "🎀",
   "rarity": 1,
   "tag": "fire",
   "desc": "追加炎上ダメージ+8%、移動速度+4%。",
   "mods": {
    "fire": 0.08,
    "speed": 0.04
   },
   "maxStack": 4
  },
  {
   "id": "phoenix_feather",
   "name": "不死鳥の羽根ペン",
   "icon": "🪶",
   "rarity": 2,
   "tag": "fire",
   "desc": "追加炎上ダメージ+18%、攻撃速度+6%。",
   "mods": {
    "fire": 0.18,
    "rate": 0.06
   },
   "maxStack": 3
  },
  {
   "id": "dragon_ink",
   "name": "竜血インク",
   "icon": "🐉",
   "rarity": 2,
   "tag": "fire",
   "desc": "攻撃力+14%、追加炎上ダメージ+12%。",
   "mods": {
    "dmg": 0.14,
    "fire": 0.12
   },
   "maxStack": 3
  },
  {
   "id": "sun_seal",
   "name": "太陽の封蝋",
   "icon": "☀",
   "rarity": 2,
   "tag": "fire",
   "desc": "攻撃範囲+18%、追加炎上ダメージ+10%。",
   "mods": {
    "area": 0.18,
    "fire": 0.1
   },
   "maxStack": 3
  },
  {
   "id": "inferno_tome",
   "name": "業火の魔導書",
   "icon": "📕",
   "rarity": 3,
   "tag": "fire",
   "desc": "追加炎上ダメージ+35%、攻撃力+15%。",
   "mods": {
    "fire": 0.35,
    "dmg": 0.15
   },
   "maxStack": 2
  },
  {
   "id": "eternal_flame",
   "name": "消えぬ灯火",
   "icon": "🔥",
   "rarity": 3,
   "tag": "fire",
   "desc": "追加炎上ダメージ+25%、HP自動回復+0.4/秒。",
   "mods": {
    "fire": 0.25,
    "regen": 0.4
   },
   "maxStack": 2
  },
  {
   "id": "heart_of_sun",
   "name": "太陽の心臓",
   "icon": "🌞",
   "rarity": 4,
   "tag": "fire",
   "desc": "追加炎上ダメージ+60%、攻撃力+25%、攻撃範囲+20%。",
   "mods": {
    "fire": 0.6,
    "dmg": 0.25,
    "area": 0.2
   },
   "maxStack": 1
  },
  {
   "id": "frost_bookmark",
   "name": "霜の栞",
   "icon": "❄",
   "rarity": 1,
   "tag": "frost",
   "desc": "鈍足効果+10%。",
   "mods": {
    "frost": 0.1
   },
   "maxStack": 5
  },
  {
   "id": "cold_page",
   "name": "冷たい頁",
   "icon": "📄",
   "rarity": 1,
   "tag": "frost",
   "desc": "移動速度+6%。",
   "mods": {
    "speed": 0.06
   },
   "maxStack": 5
  },
  {
   "id": "ice_shard",
   "name": "氷の破片",
   "icon": "🧊",
   "rarity": 1,
   "tag": "frost",
   "desc": "鈍足効果+8%、防御力+1。",
   "mods": {
    "frost": 0.08,
    "armor": 1
   },
   "maxStack": 4
  },
  {
   "id": "snow_globe",
   "name": "書庫の雪玉",
   "icon": "⛄",
   "rarity": 1,
   "tag": "frost",
   "desc": "アイテム吸引範囲+15%。",
   "mods": {
    "magnet": 0.15
   },
   "maxStack": 4
  },
  {
   "id": "glacier_pen",
   "name": "氷河のペン先",
   "icon": "✒",
   "rarity": 2,
   "tag": "frost",
   "desc": "鈍足効果+18%、攻撃力+8%。",
   "mods": {
    "frost": 0.18,
    "dmg": 0.08
   },
   "maxStack": 3
  },
  {
   "id": "winter_coat",
   "name": "司書の冬外套",
   "icon": "🧥",
   "rarity": 2,
   "tag": "frost",
   "desc": "最大HP+25、防御力+2。",
   "mods": {
    "hp": 25,
    "armor": 2
   },
   "maxStack": 3
  },
  {
   "id": "aurora_lens",
   "name": "オーロラのレンズ",
   "icon": "🌈",
   "rarity": 2,
   "tag": "frost",
   "desc": "鈍足効果+15%、クリティカル率+5%。",
   "mods": {
    "frost": 0.15,
    "crit": 0.05
   },
   "maxStack": 3
  },
  {
   "id": "absolute_zero",
   "name": "絶対零度の頁",
   "icon": "🥶",
   "rarity": 3,
   "tag": "frost",
   "desc": "鈍足効果+35%、攻撃範囲+15%。",
   "mods": {
    "frost": 0.35,
    "area": 0.15
   },
   "maxStack": 2
  },
  {
   "id": "frozen_heart",
   "name": "凍った心臓",
   "icon": "💙",
   "rarity": 3,
   "tag": "frost",
   "desc": "シールド+30、鈍足効果+20%。",
   "mods": {
    "shield": 30,
    "frost": 0.2
   },
   "maxStack": 2
  },
  {
   "id": "eternal_winter",
   "name": "永遠の冬の写本",
   "icon": "🌨",
   "rarity": 3,
   "tag": "frost",
   "desc": "鈍足効果+55%、攻撃力+20%、防御力+4。",
   "mods": {
    "frost": 0.55,
    "dmg": 0.2,
    "armor": 4
   },
   "maxStack": 1
  },
  {
   "id": "spark_bookmark",
   "name": "火花の栞",
   "icon": "✨",
   "rarity": 1,
   "tag": "lightning",
   "desc": "連鎖雷の発生率+6%。",
   "mods": {
    "lightning": 0.06
   },
   "maxStack": 5
  },
  {
   "id": "copper_wire",
   "name": "銅線の綴じ糸",
   "icon": "🧵",
   "rarity": 1,
   "tag": "lightning",
   "desc": "攻撃速度+7%。",
   "mods": {
    "rate": 0.07
   },
   "maxStack": 5
  },
  {
   "id": "static_page",
   "name": "静電気の頁",
   "icon": "⚡",
   "rarity": 1,
   "tag": "lightning",
   "desc": "連鎖雷の発生率+5%、移動速度+4%。",
   "mods": {
    "lightning": 0.05,
    "speed": 0.04
   },
   "maxStack": 4
  },
  {
   "id": "thunder_stone",
   "name": "雷石",
   "icon": "🔋",
   "rarity": 1,
   "tag": "lightning",
   "desc": "クリティカル率+4%。",
   "mods": {
    "crit": 0.04
   },
   "maxStack": 4
  },
  {
   "id": "storm_quill",
   "name": "嵐の羽根ペン",
   "icon": "🌩",
   "rarity": 2,
   "tag": "lightning",
   "desc": "連鎖雷の発生率+12%、攻撃速度+8%。",
   "mods": {
    "lightning": 0.12,
    "rate": 0.08
   },
   "maxStack": 3
  },
  {
   "id": "tesla_coil",
   "name": "蓄電コイル",
   "icon": "🔌",
   "rarity": 2,
   "tag": "lightning",
   "desc": "攻撃力+12%、連鎖雷の発生率+8%。",
   "mods": {
    "dmg": 0.12,
    "lightning": 0.08
   },
   "maxStack": 3
  },
  {
   "id": "lightning_rod",
   "name": "避雷針のしおり",
   "icon": "📍",
   "rarity": 2,
   "tag": "lightning",
   "desc": "移動速度+10%、ダッシュ再使用時間-10%。",
   "mods": {
    "speed": 0.1,
    "dashCd": -0.1
   },
   "maxStack": 3
  },
  {
   "id": "chain_codex",
   "name": "連鎖の写本",
   "icon": "🔗",
   "rarity": 3,
   "tag": "lightning",
   "desc": "連鎖雷の発生率+22%、投射物+1。",
   "mods": {
    "lightning": 0.22,
    "projectiles": 1
   },
   "maxStack": 2
  },
  {
   "id": "thunder_god_seal",
   "name": "雷神の印章",
   "icon": "🔱",
   "rarity": 3,
   "tag": "lightning",
   "desc": "連鎖雷の発生率+18%、クリティカルダメージ+30%。",
   "mods": {
    "lightning": 0.18,
    "critDmg": 0.3
   },
   "maxStack": 2
  },
  {
   "id": "storm_heart",
   "name": "嵐の心臓",
   "icon": "🌀",
   "rarity": 3,
   "tag": "lightning",
   "desc": "連鎖雷の発生率+35%、攻撃速度+25%、移動速度+15%。",
   "mods": {
    "lightning": 0.35,
    "rate": 0.25,
    "speed": 0.15
   },
   "maxStack": 1
  },
  {
   "id": "void_bookmark",
   "name": "虚無の栞",
   "icon": "🌑",
   "rarity": 1,
   "tag": "void",
   "desc": "追加虚無ダメージ+10%。",
   "mods": {
    "void": 0.1
   },
   "maxStack": 5
  },
  {
   "id": "blank_page",
   "name": "真っ白な頁",
   "icon": "⬜",
   "rarity": 1,
   "tag": "void",
   "desc": "経験値獲得量+10%。",
   "mods": {
    "xpGain": 0.1
   },
   "maxStack": 5
  },
  {
   "id": "dark_ink",
   "name": "闇インク",
   "icon": "🖤",
   "rarity": 1,
   "tag": "void",
   "desc": "追加虚無ダメージ+8%、クリティカル率+3%。",
   "mods": {
    "void": 0.08,
    "crit": 0.03
   },
   "maxStack": 4
  },
  {
   "id": "hole_punch",
   "name": "穴あけパンチ",
   "icon": "🕳",
   "rarity": 1,
   "tag": "void",
   "desc": "攻撃範囲+8%。",
   "mods": {
    "area": 0.08
   },
   "maxStack": 4
  },
  {
   "id": "eclipse_lens",
   "name": "日食のレンズ",
   "icon": "🌒",
   "rarity": 2,
   "tag": "void",
   "desc": "追加虚無ダメージ+18%、クリティカルダメージ+20%。",
   "mods": {
    "void": 0.18,
    "critDmg": 0.2
   },
   "maxStack": 3
  },
  {
   "id": "abyss_ribbon",
   "name": "深淵のリボン",
   "icon": "🎗",
   "rarity": 2,
   "tag": "void",
   "desc": "追加虚無ダメージ+15%、アイテム吸引範囲+20%。",
   "mods": {
    "void": 0.15,
    "magnet": 0.2
   },
   "maxStack": 3
  },
  {
   "id": "shadow_quill",
   "name": "影の羽根ペン",
   "icon": "🦇",
   "rarity": 2,
   "tag": "void",
   "desc": "攻撃力+12%、移動速度+6%。",
   "mods": {
    "dmg": 0.12,
    "speed": 0.06
   },
   "maxStack": 3
  },
  {
   "id": "event_horizon",
   "name": "事象の地平線",
   "icon": "🪐",
   "rarity": 3,
   "tag": "void",
   "desc": "追加虚無ダメージ+35%、アイテム吸引範囲+40%。",
   "mods": {
    "void": 0.35,
    "magnet": 0.4
   },
   "maxStack": 2
  },
  {
   "id": "nameless_tome",
   "name": "名無しの魔導書",
   "icon": "📓",
   "rarity": 3,
   "tag": "void",
   "desc": "追加虚無ダメージ+25%、スキル再使用時間-15%。",
   "mods": {
    "void": 0.25,
    "cooldown": -0.15
   },
   "maxStack": 2
  },
  {
   "id": "void_crown",
   "name": "虚無の冠",
   "icon": "♛",
   "rarity": 4,
   "tag": "void",
   "desc": "追加虚無ダメージ+60%、クリティカル率+15%、クリティカルダメージ+40%。",
   "mods": {
    "void": 0.6,
    "crit": 0.15,
    "critDmg": 0.4
   },
   "maxStack": 1
  },
  {
   "id": "blood_bookmark",
   "name": "血の栞",
   "icon": "🩸",
   "rarity": 1,
   "tag": "blood",
   "desc": "追加血ダメージ+10%。",
   "mods": {
    "blood": 0.1
   },
   "maxStack": 5
  },
  {
   "id": "red_thread",
   "name": "赤い綴じ糸",
   "icon": "🧶",
   "rarity": 1,
   "tag": "blood",
   "desc": "最大HP+15。",
   "mods": {
    "hp": 15
   },
   "maxStack": 5
  },
  {
   "id": "vampire_fang",
   "name": "吸血鬼の牙",
   "icon": "🦷",
   "rarity": 1,
   "tag": "blood",
   "desc": "与ダメージの2%をHP回復。",
   "mods": {
    "lifesteal": 0.02
   },
   "maxStack": 4
  },
  {
   "id": "rose_thorn",
   "name": "薔薇の棘",
   "icon": "🌹",
   "rarity": 1,
   "tag": "blood",
   "desc": "棘ダメージ+3。",
   "mods": {
    "thorns": 3
   },
   "maxStack": 4
  },
  {
   "id": "crimson_ink",
   "name": "深紅インク",
   "icon": "🍷",
   "rarity": 2,
   "tag": "blood",
   "desc": "追加血ダメージ+18%、与ダメージの2%をHP回復。",
   "mods": {
    "blood": 0.18,
    "lifesteal": 0.02
   },
   "maxStack": 3
  },
  {
   "id": "heartbeat_metronome",
   "name": "心拍のメトロノーム",
   "icon": "💓",
   "rarity": 2,
   "tag": "blood",
   "desc": "攻撃速度+10%、最大HP+15。",
   "mods": {
    "rate": 0.1,
    "hp": 15
   },
   "maxStack": 3
  },
  {
   "id": "thorn_crown",
   "name": "棘の冠",
   "icon": "🌵",
   "rarity": 2,
   "tag": "blood",
   "desc": "棘ダメージ+8、防御力+2。",
   "mods": {
    "thorns": 8,
    "armor": 2
   },
   "maxStack": 3
  },
  {
   "id": "blood_chalice",
   "name": "血の聖杯",
   "icon": "🏆",
   "rarity": 3,
   "tag": "blood",
   "desc": "与ダメージの6%をHP回復、追加血ダメージ+20%。",
   "mods": {
    "lifesteal": 0.06,
    "blood": 0.2
   },
   "maxStack": 2
  },
  {
   "id": "undying_heart",
   "name": "不死の心臓",
   "icon": "❤",
   "rarity": 3,
   "tag": "blood",
   "desc": "最大HP+50、HP自動回復+0.6/秒。",
   "mods": {
    "hp": 50,
    "regen": 0.6
   },
   "maxStack": 2
  },
  {
   "id": "phoenix_heart",
   "name": "不死鳥の心臓",
   "icon": "🐦",
   "rarity": 4,
   "tag": "blood",
   "desc": "復活回数+1、最大HP+40。",
   "mods": {
    "revive": 1,
    "hp": 40
   },
   "maxStack": 1
  },
  {
   "id": "star_bookmark",
   "name": "星の栞",
   "icon": "⭐",
   "rarity": 1,
   "tag": "star",
   "desc": "追加星ダメージ+10%。",
   "mods": {
    "star": 0.1
   },
   "maxStack": 5
  },
  {
   "id": "comet_dust",
   "name": "彗星の塵",
   "icon": "💫",
   "rarity": 1,
   "tag": "star",
   "desc": "クリティカル率+4%。",
   "mods": {
    "crit": 0.04
   },
   "maxStack": 5
  },
  {
   "id": "moon_page",
   "name": "月の頁",
   "icon": "🌙",
   "rarity": 1,
   "tag": "star",
   "desc": "追加星ダメージ+8%、アイテム吸引範囲+10%。",
   "mods": {
    "star": 0.08,
    "magnet": 0.1
   },
   "maxStack": 4
  },
  {
   "id": "telescope_lens",
   "name": "望遠鏡のレンズ",
   "icon": "🔭",
   "rarity": 1,
   "tag": "star",
   "desc": "攻撃範囲+10%。",
   "mods": {
    "area": 0.1
   },
   "maxStack": 4
  },
  {
   "id": "meteor_fragment",
   "name": "隕石の欠片",
   "icon": "☄",
   "rarity": 2,
   "tag": "star",
   "desc": "追加星ダメージ+18%、攻撃力+8%。",
   "mods": {
    "star": 0.18,
    "dmg": 0.08
   },
   "maxStack": 3
  },
  {
   "id": "constellation_map",
   "name": "星座早見盤",
   "icon": "🌌",
   "rarity": 2,
   "tag": "star",
   "desc": "クリティカル率+7%、クリティカルダメージ+15%。",
   "mods": {
    "crit": 0.07,
    "critDmg": 0.15
   },
   "maxStack": 3
  },
  {
   "id": "falling_star_jar",
   "name": "流れ星の瓶",
   "icon": "🫙",
   "rarity": 2,
   "tag": "star",
   "desc": "幸運+6、追加星ダメージ+10%。",
   "mods": {
    "luck": 6,
    "star": 0.1
   },
   "maxStack": 3
  },
  {
   "id": "supernova_page",
   "name": "超新星の頁",
   "icon": "💥",
   "rarity": 3,
   "tag": "star",
   "desc": "追加星ダメージ+35%、攻撃範囲+20%。",
   "mods": {
    "star": 0.35,
    "area": 0.2
   },
   "maxStack": 2
  },
  {
   "id": "galaxy_ink",
   "name": "銀河インク",
   "icon": "🌠",
   "rarity": 3,
   "tag": "star",
   "desc": "投射物+1、追加星ダメージ+15%。",
   "mods": {
    "projectiles": 1,
    "star": 0.15
   },
   "maxStack": 2
  },
  {
   "id": "core_of_galaxy",
   "name": "銀河の核",
   "icon": "🌟",
   "rarity": 4,
   "tag": "star",
   "desc": "追加星ダメージ+55%、投射物+1、クリティカル率+10%。",
   "mods": {
    "star": 0.55,
    "projectiles": 1,
    "crit": 0.1
   },
   "maxStack": 1
  },
  {
   "id": "clock_bookmark",
   "name": "時計の栞",
   "icon": "🕐",
   "rarity": 1,
   "tag": "clock",
   "desc": "スキル再使用時間-6%。",
   "mods": {
    "cooldown": -0.06
   },
   "maxStack": 5
  },
  {
   "id": "gear_fragment",
   "name": "歯車の欠片",
   "icon": "⚙",
   "rarity": 1,
   "tag": "clock",
   "desc": "攻撃速度+6%。",
   "mods": {
    "rate": 0.06
   },
   "maxStack": 5
  },
  {
   "id": "hourglass_sand",
   "name": "砂時計の砂",
   "icon": "⏳",
   "rarity": 1,
   "tag": "clock",
   "desc": "ダッシュ再使用時間-10%。",
   "mods": {
    "dashCd": -0.1
   },
   "maxStack": 4
  },
  {
   "id": "winding_key",
   "name": "ゼンマイの鍵",
   "icon": "🗝",
   "rarity": 1,
   "tag": "clock",
   "desc": "移動速度+5%、スキル再使用時間-4%。",
   "mods": {
    "speed": 0.05,
    "cooldown": -0.04
   },
   "maxStack": 4
  },
  {
   "id": "pendulum",
   "name": "振り子の錘",
   "icon": "🔔",
   "rarity": 2,
   "tag": "clock",
   "desc": "攻撃速度+12%、攻撃力+6%。",
   "mods": {
    "rate": 0.12,
    "dmg": 0.06
   },
   "maxStack": 3
  },
  {
   "id": "chronometer",
   "name": "懐中時計",
   "icon": "🕰",
   "rarity": 2,
   "tag": "clock",
   "desc": "スキル再使用時間-15%、移動速度+6%。",
   "mods": {
    "cooldown": -0.15,
    "speed": 0.06
   },
   "maxStack": 3
  },
  {
   "id": "spring_boots",
   "name": "バネ仕掛けの靴",
   "icon": "🥾",
   "rarity": 2,
   "tag": "clock",
   "desc": "移動速度+12%、ダッシュ再使用時間-15%。",
   "mods": {
    "speed": 0.12,
    "dashCd": -0.15
   },
   "maxStack": 3
  },
  {
   "id": "time_dilation",
   "name": "時間膨張の頁",
   "icon": "🌀",
   "rarity": 3,
   "tag": "clock",
   "desc": "スキル再使用時間-25%、攻撃速度+10%。",
   "mods": {
    "cooldown": -0.25,
    "rate": 0.1
   },
   "maxStack": 2
  },
  {
   "id": "perpetual_gear",
   "name": "永久機関の歯車",
   "icon": "♾",
   "rarity": 3,
   "tag": "clock",
   "desc": "攻撃速度+18%、ダッシュ再使用時間-20%。",
   "mods": {
    "rate": 0.18,
    "dashCd": -0.2
   },
   "maxStack": 2
  },
  {
   "id": "heart_of_time",
   "name": "時の心臓",
   "icon": "⌛",
   "rarity": 4,
   "tag": "clock",
   "desc": "スキル再使用時間-35%、攻撃速度+20%、移動速度+15%。",
   "mods": {
    "cooldown": -0.35,
    "rate": 0.2,
    "speed": 0.15
   },
   "maxStack": 1
  },
  {
   "id": "iron_bookmark",
   "name": "鉄の栞",
   "icon": "🔩",
   "rarity": 1,
   "tag": "iron",
   "desc": "防御力+2。",
   "mods": {
    "armor": 2
   },
   "maxStack": 5
  },
  {
   "id": "heavy_cover",
   "name": "重い表紙",
   "icon": "📔",
   "rarity": 1,
   "tag": "iron",
   "desc": "最大HP+20。",
   "mods": {
    "hp": 20
   },
   "maxStack": 5
  },
  {
   "id": "rivet",
   "name": "鋲",
   "icon": "📌",
   "rarity": 1,
   "tag": "iron",
   "desc": "棘ダメージ+2、防御力+1。",
   "mods": {
    "thorns": 2,
    "armor": 1
   },
   "maxStack": 4
  },
  {
   "id": "chain_bookmark",
   "name": "鎖の栞",
   "icon": "⛓",
   "rarity": 1,
   "tag": "iron",
   "desc": "シールド+12。",
   "mods": {
    "shield": 12
   },
   "maxStack": 4
  },
  {
   "id": "iron_quill",
   "name": "鉄の羽根ペン",
   "icon": "🖋",
   "rarity": 2,
   "tag": "iron",
   "desc": "攻撃力+12%、防御力+2。",
   "mods": {
    "dmg": 0.12,
    "armor": 2
   },
   "maxStack": 3
  },
  {
   "id": "shield_cover",
   "name": "盾の表紙",
   "icon": "🛡",
   "rarity": 2,
   "tag": "iron",
   "desc": "シールド+30、防御力+2。",
   "mods": {
    "shield": 30,
    "armor": 2
   },
   "maxStack": 3
  },
  {
   "id": "anvil_page",
   "name": "金床の頁",
   "icon": "⚒",
   "rarity": 2,
   "tag": "iron",
   "desc": "最大HP+35、棘ダメージ+5。",
   "mods": {
    "hp": 35,
    "thorns": 5
   },
   "maxStack": 3
  },
  {
   "id": "adamant_binding",
   "name": "金剛石の装丁",
   "icon": "💎",
   "rarity": 3,
   "tag": "iron",
   "desc": "防御力+6、最大HP+40。",
   "mods": {
    "armor": 6,
    "hp": 40
   },
   "maxStack": 2
  },
  {
   "id": "fortress_tome",
   "name": "要塞の魔導書",
   "icon": "🏰",
   "rarity": 3,
   "tag": "iron",
   "desc": "シールド+60、棘ダメージ+10。",
   "mods": {
    "shield": 60,
    "thorns": 10
   },
   "maxStack": 2
  },
  {
   "id": "world_turtle_shell",
   "name": "世界亀の甲羅",
   "icon": "🐢",
   "rarity": 4,
   "tag": "iron",
   "desc": "防御力+10、最大HP+80、シールド+50。",
   "mods": {
    "armor": 10,
    "hp": 80,
    "shield": 50
   },
   "maxStack": 1
  },
  {
   "id": "greed_bookmark",
   "name": "強欲の栞",
   "icon": "💰",
   "rarity": 1,
   "tag": "greed",
   "desc": "インク獲得量+15%。",
   "mods": {
    "inkGain": 0.15
   },
   "maxStack": 5
  },
  {
   "id": "gold_leaf",
   "name": "金箔の頁",
   "icon": "🥇",
   "rarity": 1,
   "tag": "greed",
   "desc": "インク獲得量+12%、幸運+2。",
   "mods": {
    "inkGain": 0.12,
    "luck": 2
   },
   "maxStack": 4
  },
  {
   "id": "piggy_bank",
   "name": "貯金箱",
   "icon": "🐷",
   "rarity": 1,
   "tag": "greed",
   "desc": "幸運+4。",
   "mods": {
    "luck": 4
   },
   "maxStack": 4
  },
  {
   "id": "coupon",
   "name": "割引券",
   "icon": "🎟",
   "rarity": 1,
   "tag": "greed",
   "desc": "経験値獲得量+8%、インク獲得量+8%。",
   "mods": {
    "xpGain": 0.08,
    "inkGain": 0.08
   },
   "maxStack": 4
  },
  {
   "id": "golden_quill",
   "name": "黄金の羽根ペン",
   "icon": "🖊",
   "rarity": 2,
   "tag": "greed",
   "desc": "インク獲得量+30%、攻撃力+6%。",
   "mods": {
    "inkGain": 0.3,
    "dmg": 0.06
   },
   "maxStack": 3
  },
  {
   "id": "treasure_map",
   "name": "宝の地図",
   "icon": "🗺",
   "rarity": 2,
   "tag": "greed",
   "desc": "幸運+10、アイテム吸引範囲+20%。",
   "mods": {
    "luck": 10,
    "magnet": 0.2
   },
   "maxStack": 3
  },
  {
   "id": "midas_touch",
   "name": "ミダスの指",
   "icon": "👆",
   "rarity": 2,
   "tag": "greed",
   "desc": "インク獲得量+25%、クリティカル率+5%。",
   "mods": {
    "inkGain": 0.25,
    "crit": 0.05
   },
   "maxStack": 3
  },
  {
   "id": "dragon_hoard",
   "name": "竜の宝物庫",
   "icon": "💎",
   "rarity": 3,
   "tag": "greed",
   "desc": "インク獲得量+60%、幸運+12。",
   "mods": {
    "inkGain": 0.6,
    "luck": 12
   },
   "maxStack": 2
  },
  {
   "id": "philosopher_stone",
   "name": "賢者の石",
   "icon": "🔴",
   "rarity": 3,
   "tag": "greed",
   "desc": "経験値獲得量+40%、インク獲得量+30%。",
   "mods": {
    "xpGain": 0.4,
    "inkGain": 0.3
   },
   "maxStack": 2
  },
  {
   "id": "crown_of_greed",
   "name": "強欲の冠",
   "icon": "👑",
   "rarity": 4,
   "tag": "greed",
   "desc": "インク獲得量+100%、幸運+20、攻撃力+15%。",
   "mods": {
    "inkGain": 1.0,
    "luck": 20,
    "dmg": 0.15
   },
   "maxStack": 1
  },
  {
   "id": "life_bookmark",
   "name": "生命の栞",
   "icon": "🌱",
   "rarity": 1,
   "tag": "life",
   "desc": "HP自動回復+0.3/秒。",
   "mods": {
    "regen": 0.3
   },
   "maxStack": 5
  },
  {
   "id": "herb_page",
   "name": "薬草の頁",
   "icon": "🌿",
   "rarity": 1,
   "tag": "life",
   "desc": "最大HP+18。",
   "mods": {
    "hp": 18
   },
   "maxStack": 5
  },
  {
   "id": "spring_water",
   "name": "泉の水",
   "icon": "💧",
   "rarity": 1,
   "tag": "life",
   "desc": "HP自動回復+0.2/秒、最大HP+10。",
   "mods": {
    "regen": 0.2,
    "hp": 10
   },
   "maxStack": 4
  },
  {
   "id": "seed_of_worldtree",
   "name": "世界樹の種",
   "icon": "🌰",
   "rarity": 1,
   "tag": "life",
   "desc": "経験値獲得量+10%。",
   "mods": {
    "xpGain": 0.1
   },
   "maxStack": 4
  },
  {
   "id": "healing_tome",
   "name": "治癒の魔導書",
   "icon": "📗",
   "rarity": 2,
   "tag": "life",
   "desc": "HP自動回復+0.7/秒、最大HP+20。",
   "mods": {
    "regen": 0.7,
    "hp": 20
   },
   "maxStack": 3
  },
  {
   "id": "phoenix_down",
   "name": "不死鳥の尾羽",
   "icon": "🕊",
   "rarity": 2,
   "tag": "life",
   "desc": "シールド+25、HP自動回復+0.4/秒。",
   "mods": {
    "shield": 25,
    "regen": 0.4
   },
   "maxStack": 3
  },
  {
   "id": "elixir",
   "name": "霊薬",
   "icon": "🧪",
   "rarity": 2,
   "tag": "life",
   "desc": "最大HP+30、移動速度+6%。",
   "mods": {
    "hp": 30,
    "speed": 0.06
   },
   "maxStack": 3
  },
  {
   "id": "worldtree_leaf",
   "name": "世界樹の葉",
   "icon": "🍃",
   "rarity": 3,
   "tag": "life",
   "desc": "HP自動回復+1.2/秒、最大HP+40。",
   "mods": {
    "regen": 1.2,
    "hp": 40
   },
   "maxStack": 2
  },
  {
   "id": "fountain_pen_of_life",
   "name": "生命の万年筆",
   "icon": "🖌",
   "rarity": 3,
   "tag": "life",
   "desc": "与ダメージの4%をHP回復、HP自動回復+0.6/秒。",
   "mods": {
    "lifesteal": 0.04,
    "regen": 0.6
   },
   "maxStack": 2
  },
  {
   "id": "book_of_life",
   "name": "生命の書",
   "icon": "📖",
   "rarity": 4,
   "tag": "life",
   "desc": "最大HP+100、HP自動回復+1.5/秒、防御力+3。",
   "mods": {
    "hp": 100,
    "regen": 1.5,
    "armor": 3
   },
   "maxStack": 1
  }
 ],
 "enemies": [
  {
   "id": "chase_1",
   "name": "暴走した絵本",
   "icon": "📕",
   "kind": "chase",
   "color": "#e05252",
   "accent": "#ffd166",
   "hp": 10,
   "dmg": 6,
   "speed": 72,
   "radius": 16,
   "xp": 2,
   "ink": 2,
   "behavior": "chase",
   "desc": "ページをはためかせてまっすぐ追いかけてくる。"
  },
  {
   "id": "chase_2",
   "name": "インクの子犬",
   "icon": "🐶",
   "kind": "chase",
   "color": "#4a4a72",
   "accent": "#9ad1ff",
   "hp": 14,
   "dmg": 7,
   "speed": 77,
   "radius": 17,
   "xp": 4,
   "ink": 4,
   "behavior": "chase",
   "desc": "インクでできた子犬。尻尾を振りながら噛みついてくる。"
  },
  {
   "id": "chase_3",
   "name": "徘徊する辞書",
   "icon": "📚",
   "kind": "chase",
   "color": "#8a5a2b",
   "accent": "#ffe3a3",
   "hp": 19,
   "dmg": 9,
   "speed": 83,
   "radius": 18,
   "xp": 6,
   "ink": 6,
   "behavior": "chase",
   "desc": "分厚い体で迫る辞書。遅いが打たれ強い。"
  },
  {
   "id": "chase_4",
   "name": "司書の亡霊",
   "icon": "👻",
   "kind": "chase",
   "color": "#b8c7ff",
   "accent": "#ffffff",
   "hp": 25,
   "dmg": 11,
   "speed": 88,
   "radius": 19,
   "xp": 8,
   "ink": 8,
   "behavior": "chase",
   "desc": "書庫を守り続ける亡霊。静かに、確実に近づいてくる。"
  },
  {
   "id": "shooter_1",
   "name": "インク砲の本",
   "icon": "📘",
   "kind": "shooter",
   "color": "#3f6fd8",
   "accent": "#bfe3ff",
   "hp": 8,
   "dmg": 5,
   "speed": 51,
   "radius": 15,
   "xp": 3,
   "ink": 3,
   "behavior": "shooter",
   "desc": "距離を取ってインク弾を吐き出す。"
  },
  {
   "id": "shooter_2",
   "name": "万年筆の精",
   "icon": "🖋",
   "kind": "shooter",
   "color": "#2b2b4f",
   "accent": "#ffd166",
   "hp": 12,
   "dmg": 6,
   "speed": 54,
   "radius": 16,
   "xp": 5,
   "ink": 5,
   "behavior": "shooter",
   "desc": "ペン先からインクの矢を連射する。"
  },
  {
   "id": "shooter_3",
   "name": "活字の大砲",
   "icon": "🔠",
   "kind": "shooter",
   "color": "#6b4fa1",
   "accent": "#e3c8ff",
   "hp": 16,
   "dmg": 8,
   "speed": 58,
   "radius": 17,
   "xp": 7,
   "ink": 7,
   "behavior": "shooter",
   "desc": "活字を弾丸のように撃ち出す。"
  },
  {
   "id": "shooter_4",
   "name": "禁書の射手",
   "icon": "📓",
   "kind": "shooter",
   "color": "#22223a",
   "accent": "#ff5d8f",
   "hp": 22,
   "dmg": 9,
   "speed": 62,
   "radius": 18,
   "xp": 9,
   "ink": 9,
   "behavior": "shooter",
   "desc": "封印された禁書。高速のインク弾を放つ。"
  },
  {
   "id": "charger_1",
   "name": "突進する図鑑",
   "icon": "🦁",
   "kind": "charger",
   "color": "#d88a3f",
   "accent": "#ffe3a3",
   "hp": 13,
   "dmg": 8,
   "speed": 57,
   "radius": 17,
   "xp": 3,
   "ink": 3,
   "behavior": "charger",
   "desc": "助走をつけて一直線に突っ込んでくる。"
  },
  {
   "id": "charger_2",
   "name": "暴れ馬の画集",
   "icon": "🐴",
   "kind": "charger",
   "color": "#9a5b33",
   "accent": "#ffd166",
   "hp": 18,
   "dmg": 10,
   "speed": 61,
   "radius": 18,
   "xp": 5,
   "ink": 5,
   "behavior": "charger",
   "desc": "蹄の音を響かせて突進する。"
  },
  {
   "id": "charger_3",
   "name": "機関車の絵本",
   "icon": "🚂",
   "kind": "charger",
   "color": "#555f6e",
   "accent": "#ffb3b3",
   "hp": 24,
   "dmg": 13,
   "speed": 66,
   "radius": 19,
   "xp": 7,
   "ink": 7,
   "behavior": "charger",
   "desc": "蒸気を噴きながら加速して突っ込む。"
  },
  {
   "id": "charger_4",
   "name": "騎士物語の亡霊",
   "icon": "♞",
   "kind": "charger",
   "color": "#7d8aa5",
   "accent": "#ffffff",
   "hp": 32,
   "dmg": 16,
   "speed": 70,
   "radius": 20,
   "xp": 9,
   "ink": 9,
   "behavior": "charger",
   "desc": "槍を構えて一直線に突撃してくる。"
  },
  {
   "id": "splitter_1",
   "name": "増殖するメモ",
   "icon": "📝",
   "kind": "splitter",
   "color": "#e8e3c8",
   "accent": "#8a5a2b",
   "hp": 11,
   "dmg": 5,
   "speed": 61,
   "radius": 18,
   "xp": 2,
   "ink": 2,
   "behavior": "splitter",
   "desc": "倒すと小さいメモに分裂する。"
  },
  {
   "id": "splitter_2",
   "name": "インクの雫",
   "icon": "💧",
   "kind": "splitter",
   "color": "#3f6fd8",
   "accent": "#bfe3ff",
   "hp": 16,
   "dmg": 6,
   "speed": 65,
   "radius": 19,
   "xp": 4,
   "ink": 4,
   "behavior": "splitter",
   "desc": "倒れると雫が飛び散って増える。"
  },
  {
   "id": "splitter_3",
   "name": "千切れた原稿",
   "icon": "📄",
   "kind": "splitter",
   "color": "#f2ead8",
   "accent": "#c94f4f",
   "hp": 22,
   "dmg": 8,
   "speed": 70,
   "radius": 20,
   "xp": 6,
   "ink": 6,
   "behavior": "splitter",
   "desc": "破れるたびに小片が動き出す。"
  },
  {
   "id": "splitter_4",
   "name": "無限の付箋",
   "icon": "🗒",
   "kind": "splitter",
   "color": "#ffd166",
   "accent": "#ff7847",
   "hp": 29,
   "dmg": 9,
   "speed": 75,
   "radius": 21,
   "xp": 8,
   "ink": 8,
   "behavior": "splitter",
   "desc": "剥がしても剥がしても増え続ける付箋の群れ。"
  },
  {
   "id": "summoner_1",
   "name": "召喚の魔導書",
   "icon": "📗",
   "kind": "summoner",
   "color": "#3fa66b",
   "accent": "#d8ffd8",
   "hp": 15,
   "dmg": 4,
   "speed": 44,
   "radius": 18,
   "xp": 5,
   "ink": 5,
   "behavior": "summoner",
   "desc": "子分の本を次々と呼び出す。"
  },
  {
   "id": "summoner_2",
   "name": "合唱団の楽譜",
   "icon": "🎼",
   "kind": "summoner",
   "color": "#8a6fd8",
   "accent": "#e3c8ff",
   "hp": 22,
   "dmg": 5,
   "speed": 48,
   "radius": 19,
   "xp": 7,
   "ink": 7,
   "behavior": "summoner",
   "desc": "歌声で小さな音符の魔物を呼ぶ。"
  },
  {
   "id": "summoner_3",
   "name": "産卵するインク壺",
   "icon": "🏺",
   "kind": "summoner",
   "color": "#4a4a72",
   "accent": "#9ad1ff",
   "hp": 30,
   "dmg": 6,
   "speed": 51,
   "radius": 20,
   "xp": 9,
   "ink": 9,
   "behavior": "summoner",
   "desc": "インクの雫を産み落とし続ける。"
  },
  {
   "id": "summoner_4",
   "name": "大司書の影",
   "icon": "🧙",
   "kind": "summoner",
   "color": "#2e2440",
   "accent": "#c3f0ff",
   "hp": 40,
   "dmg": 8,
   "speed": 54,
   "radius": 21,
   "xp": 11,
   "ink": 11,
   "behavior": "summoner",
   "desc": "書庫の主の影。配下を絶え間なく召喚する。"
  },
  {
   "id": "healer_1",
   "name": "癒しの詩集",
   "icon": "📖",
   "kind": "healer",
   "color": "#7fd8a4",
   "accent": "#ffffff",
   "hp": 10,
   "dmg": 4,
   "speed": 53,
   "radius": 15,
   "xp": 4,
   "ink": 4,
   "behavior": "healer",
   "desc": "周囲の魔物の傷を癒す詩を朗読する。"
  },
  {
   "id": "healer_2",
   "name": "薬学の教科書",
   "icon": "💊",
   "kind": "healer",
   "color": "#e8f2ff",
   "accent": "#ff5d8f",
   "hp": 14,
   "dmg": 4,
   "speed": 57,
   "radius": 16,
   "xp": 6,
   "ink": 6,
   "behavior": "healer",
   "desc": "薬の知識で仲間を回復させる。"
  },
  {
   "id": "healer_3",
   "name": "聖歌隊の本",
   "icon": "⛪",
   "kind": "healer",
   "color": "#f2e3b3",
   "accent": "#ffffff",
   "hp": 19,
   "dmg": 5,
   "speed": 61,
   "radius": 17,
   "xp": 8,
   "ink": 8,
   "behavior": "healer",
   "desc": "聖なる歌で魔物たちを立て直す。"
  },
  {
   "id": "healer_4",
   "name": "生命の写本",
   "icon": "🌿",
   "kind": "healer",
   "color": "#2e7d4f",
   "accent": "#d8ffd8",
   "hp": 25,
   "dmg": 6,
   "speed": 66,
   "radius": 18,
   "xp": 10,
   "ink": 10,
   "behavior": "healer",
   "desc": "触れた魔物のページを新品に戻す。"
  },
  {
   "id": "shield_1",
   "name": "盾の表紙",
   "icon": "🛡",
   "kind": "shield",
   "color": "#8a93a5",
   "accent": "#e8f2ff",
   "hp": 21,
   "dmg": 6,
   "speed": 41,
   "radius": 20,
   "xp": 4,
   "ink": 4,
   "behavior": "shield",
   "desc": "硬い表紙で攻撃を受け止める。"
  },
  {
   "id": "shield_2",
   "name": "装甲の百科事典",
   "icon": "📙",
   "kind": "shield",
   "color": "#b5651d",
   "accent": "#ffe3a3",
   "hp": 30,
   "dmg": 8,
   "speed": 45,
   "radius": 21,
   "xp": 6,
   "ink": 6,
   "behavior": "shield",
   "desc": "鉄の装丁に守られた分厚い本。"
  },
  {
   "id": "shield_3",
   "name": "城壁の設計図",
   "icon": "🏰",
   "kind": "shield",
   "color": "#6e7b8a",
   "accent": "#ffffff",
   "hp": 40,
   "dmg": 10,
   "speed": 48,
   "radius": 22,
   "xp": 8,
   "ink": 8,
   "behavior": "shield",
   "desc": "石壁のような防御を誇る設計図。"
  },
  {
   "id": "shield_4",
   "name": "要塞の魔導書",
   "icon": "🗿",
   "kind": "shield",
   "color": "#4f5a66",
   "accent": "#ffd166",
   "hp": 54,
   "dmg": 12,
   "speed": 51,
   "radius": 23,
   "xp": 10,
   "ink": 10,
   "behavior": "shield",
   "desc": "近づく者を寄せ付けない要塞そのもの。"
  },
  {
   "id": "bomber_1",
   "name": "火薬のレシピ本",
   "icon": "🧨",
   "kind": "bomber",
   "color": "#e05252",
   "accent": "#ffd166",
   "hp": 8,
   "dmg": 11,
   "speed": 81,
   "radius": 14,
   "xp": 3,
   "ink": 3,
   "behavior": "bomber",
   "desc": "近づくと爆発する危険なレシピ集。"
  },
  {
   "id": "bomber_2",
   "name": "インク爆弾",
   "icon": "💣",
   "kind": "bomber",
   "color": "#33334d",
   "accent": "#ffb3b3",
   "hp": 10,
   "dmg": 15,
   "speed": 87,
   "radius": 15,
   "xp": 5,
   "ink": 5,
   "behavior": "bomber",
   "desc": "膨らんで破裂するインクの塊。"
  },
  {
   "id": "bomber_3",
   "name": "花火の図鑑",
   "icon": "🎆",
   "kind": "bomber",
   "color": "#d84f8a",
   "accent": "#ffe3a3",
   "hp": 14,
   "dmg": 18,
   "speed": 93,
   "radius": 16,
   "xp": 7,
   "ink": 7,
   "behavior": "bomber",
   "desc": "導火線に火がついたまま走ってくる。"
  },
  {
   "id": "bomber_4",
   "name": "超新星の頁",
   "icon": "💥",
   "kind": "bomber",
   "color": "#ff7847",
   "accent": "#ffffff",
   "hp": 18,
   "dmg": 20,
   "speed": 99,
   "radius": 17,
   "xp": 9,
   "ink": 9,
   "behavior": "bomber",
   "desc": "星の爆発を閉じ込めた一枚。触れれば大爆発。"
  },
  {
   "id": "sniper_1",
   "name": "狙撃手の手記",
   "icon": "🎯",
   "kind": "sniper",
   "color": "#5a6e4f",
   "accent": "#d8ffd8",
   "hp": 8,
   "dmg": 10,
   "speed": 46,
   "radius": 14,
   "xp": 5,
   "ink": 5,
   "behavior": "sniper",
   "desc": "遠くから正確にインク弾を狙ってくる。"
  },
  {
   "id": "sniper_2",
   "name": "天文台の記録",
   "icon": "🔭",
   "kind": "sniper",
   "color": "#3f4a8a",
   "accent": "#c3f0ff",
   "hp": 12,
   "dmg": 13,
   "speed": 50,
   "radius": 15,
   "xp": 7,
   "ink": 7,
   "behavior": "sniper",
   "desc": "星の位置から弾道を計算して撃つ。"
  },
  {
   "id": "sniper_3",
   "name": "暗殺者の日誌",
   "icon": "🗡",
   "kind": "sniper",
   "color": "#2b2b3a",
   "accent": "#ff5d8f",
   "hp": 16,
   "dmg": 16,
   "speed": 53,
   "radius": 16,
   "xp": 9,
   "ink": 9,
   "behavior": "sniper",
   "desc": "一撃必殺を狙う高速弾を放つ。"
  },
  {
   "id": "sniper_4",
   "name": "死神の名簿",
   "icon": "💀",
   "kind": "sniper",
   "color": "#1c1c28",
   "accent": "#ffffff",
   "hp": 22,
   "dmg": 19,
   "speed": 57,
   "radius": 17,
   "xp": 11,
   "ink": 11,
   "behavior": "sniper",
   "desc": "名前を書かれた者は狙われ続ける。"
  },
  {
   "id": "orbiter_1",
   "name": "衛星の図鑑",
   "icon": "🛰",
   "kind": "orbiter",
   "color": "#7d8aa5",
   "accent": "#c3f0ff",
   "hp": 11,
   "dmg": 6,
   "speed": 64,
   "radius": 15,
   "xp": 3,
   "ink": 3,
   "behavior": "orbiter",
   "desc": "周囲を回りながら近づいてくる。"
  },
  {
   "id": "orbiter_2",
   "name": "月の暦",
   "icon": "🌙",
   "kind": "orbiter",
   "color": "#e8e3c8",
   "accent": "#7b8cff",
   "hp": 16,
   "dmg": 8,
   "speed": 69,
   "radius": 16,
   "xp": 5,
   "ink": 5,
   "behavior": "orbiter",
   "desc": "満ち欠けのリズムで円を描いて迫る。"
  },
  {
   "id": "orbiter_3",
   "name": "歯車の円盤",
   "icon": "⚙",
   "kind": "orbiter",
   "color": "#9a7b4f",
   "accent": "#ffe3a3",
   "hp": 22,
   "dmg": 10,
   "speed": 74,
   "radius": 17,
   "xp": 7,
   "ink": 7,
   "behavior": "orbiter",
   "desc": "回転しながら弧を描いて襲う。"
  },
  {
   "id": "orbiter_4",
   "name": "惑星儀の精",
   "icon": "🪐",
   "kind": "orbiter",
   "color": "#8a6fd8",
   "accent": "#ffd166",
   "hp": 29,
   "dmg": 12,
   "speed": 79,
   "radius": 18,
   "xp": 9,
   "ink": 9,
   "behavior": "orbiter",
   "desc": "小さな惑星を従えて周回攻撃する。"
  },
  {
   "id": "burrower_1",
   "name": "地中の索引",
   "icon": "🕳",
   "kind": "burrower",
   "color": "#6b4a2b",
   "accent": "#ffe3a3",
   "hp": 13,
   "dmg": 7,
   "speed": 66,
   "radius": 16,
   "xp": 4,
   "ink": 4,
   "behavior": "burrower",
   "desc": "床下に潜り、足元から飛び出す。"
  },
  {
   "id": "burrower_2",
   "name": "モグラの図鑑",
   "icon": "🦔",
   "kind": "burrower",
   "color": "#8a5a2b",
   "accent": "#ffffff",
   "hp": 18,
   "dmg": 9,
   "speed": 71,
   "radius": 17,
   "xp": 6,
   "ink": 6,
   "behavior": "burrower",
   "desc": "掘り進んで不意を突いてくる。"
  },
  {
   "id": "burrower_3",
   "name": "深海の記録",
   "icon": "🦑",
   "kind": "burrower",
   "color": "#2b4a72",
   "accent": "#9ad1ff",
   "hp": 24,
   "dmg": 12,
   "speed": 76,
   "radius": 18,
   "xp": 8,
   "ink": 8,
   "behavior": "burrower",
   "desc": "暗闇に沈み、突然浮上して襲う。"
  },
  {
   "id": "burrower_4",
   "name": "虚無の潜行者",
   "icon": "🌑",
   "kind": "burrower",
   "color": "#1c1c30",
   "accent": "#b8c7ff",
   "hp": 32,
   "dmg": 14,
   "speed": 81,
   "radius": 19,
   "xp": 10,
   "ink": 10,
   "behavior": "burrower",
   "desc": "影に潜んで背後から現れる。"
  },
  {
   "id": "spinner_1",
   "name": "回転する地球儀",
   "icon": "🌍",
   "kind": "spinner",
   "color": "#3f8ad8",
   "accent": "#d8ffd8",
   "hp": 10,
   "dmg": 7,
   "speed": 59,
   "radius": 16,
   "xp": 3,
   "ink": 3,
   "behavior": "spinner",
   "desc": "高速回転しながら体当たりしてくる。"
  },
  {
   "id": "spinner_2",
   "name": "独楽の絵本",
   "icon": "🪀",
   "kind": "spinner",
   "color": "#e0528a",
   "accent": "#ffe3a3",
   "hp": 15,
   "dmg": 9,
   "speed": 63,
   "radius": 17,
   "xp": 5,
   "ink": 5,
   "behavior": "spinner",
   "desc": "回り続ける独楽のような本。"
  },
  {
   "id": "spinner_3",
   "name": "竜巻の記録",
   "icon": "🌪",
   "kind": "spinner",
   "color": "#9ad1ff",
   "accent": "#ffffff",
   "hp": 20,
   "dmg": 12,
   "speed": 68,
   "radius": 18,
   "xp": 7,
   "ink": 7,
   "behavior": "spinner",
   "desc": "渦を巻いて周囲を巻き込む。"
  },
  {
   "id": "spinner_4",
   "name": "銀河の渦",
   "icon": "🌌",
   "kind": "spinner",
   "color": "#4a3f8a",
   "accent": "#ffd166",
   "hp": 27,
   "dmg": 14,
   "speed": 72,
   "radius": 19,
   "xp": 9,
   "ink": 9,
   "behavior": "spinner",
   "desc": "星の渦を纏って回転し続ける。"
  },
  {
   "id": "leaper_1",
   "name": "跳ねる詩集",
   "icon": "🐸",
   "kind": "leaper",
   "color": "#5aa64f",
   "accent": "#d8ffd8",
   "hp": 9,
   "dmg": 8,
   "speed": 55,
   "radius": 15,
   "xp": 3,
   "ink": 3,
   "behavior": "leaper",
   "desc": "大きく跳躍して飛びかかってくる。"
  },
  {
   "id": "leaper_2",
   "name": "カンガルーの図鑑",
   "icon": "🦘",
   "kind": "leaper",
   "color": "#c98a5a",
   "accent": "#ffe3a3",
   "hp": 13,
   "dmg": 10,
   "speed": 59,
   "radius": 16,
   "xp": 5,
   "ink": 5,
   "behavior": "leaper",
   "desc": "跳ね回りながら蹴りを放つ。"
  },
  {
   "id": "leaper_3",
   "name": "跳躍する楽譜",
   "icon": "🎵",
   "kind": "leaper",
   "color": "#8a6fd8",
   "accent": "#ffffff",
   "hp": 18,
   "dmg": 13,
   "speed": 64,
   "radius": 17,
   "xp": 7,
   "ink": 7,
   "behavior": "leaper",
   "desc": "音符のように跳ねて近づく。"
  },
  {
   "id": "leaper_4",
   "name": "流星の欠片",
   "icon": "☄",
   "kind": "leaper",
   "color": "#ff9a3f",
   "accent": "#ffffff",
   "hp": 23,
   "dmg": 16,
   "speed": 68,
   "radius": 18,
   "xp": 9,
   "ink": 9,
   "behavior": "leaper",
   "desc": "弧を描いて落下し、衝撃を与える。"
  },
  {
   "id": "warden_1",
   "name": "書庫の番人",
   "icon": "🗝",
   "kind": "warden",
   "color": "#6e5a2b",
   "accent": "#ffd166",
   "hp": 29,
   "dmg": 10,
   "speed": 40,
   "radius": 26,
   "xp": 8,
   "ink": 8,
   "behavior": "warden",
   "desc": "書庫の扉を守る巨大な番人。"
  },
  {
   "id": "warden_2",
   "name": "石像の司書",
   "icon": "🗿",
   "kind": "warden",
   "color": "#7d7d8a",
   "accent": "#e8f2ff",
   "hp": 42,
   "dmg": 14,
   "speed": 42,
   "radius": 27,
   "xp": 10,
   "ink": 10,
   "behavior": "warden",
   "desc": "石の体で通路を塞ぐ司書像。"
  },
  {
   "id": "warden_3",
   "name": "時計塔の管理人",
   "icon": "🕰",
   "kind": "warden",
   "color": "#4f6e5a",
   "accent": "#ffe3a3",
   "hp": 57,
   "dmg": 17,
   "speed": 45,
   "radius": 28,
   "xp": 12,
   "ink": 12,
   "behavior": "warden",
   "desc": "巨大な歯車を背負った管理人。"
  },
  {
   "id": "warden_4",
   "name": "深淵の門番",
   "icon": "🚪",
   "kind": "warden",
   "color": "#2e2440",
   "accent": "#ff5d8f",
   "hp": 60,
   "dmg": 20,
   "speed": 47,
   "radius": 29,
   "xp": 14,
   "ink": 14,
   "behavior": "warden",
   "desc": "最深部への門を守る最後の番人。"
  }
 ],
 "bosses": [
  {
   "id": "burning_librarian",
   "name": "焔の大司書イグニス",
   "title": "燃える書庫の主",
   "icon": "🔥",
   "color": "#e0522b",
   "accent": "#ffd166",
   "hp": 950,
   "dmg": 16,
   "speed": 52,
   "radius": 44,
   "pattern": "radial",
   "desc": "燃え盛る書庫の主。炎の弾を全方位に撒き散らす。"
  },
  {
   "id": "frozen_queen",
   "name": "凍結女王フリージア",
   "title": "永遠の冬の女王",
   "icon": "👑",
   "color": "#7fc7e8",
   "accent": "#ffffff",
   "hp": 1050,
   "dmg": 15,
   "speed": 58,
   "radius": 42,
   "pattern": "spiral",
   "desc": "凍りついた書庫を統べる女王。氷の弾が渦を巻いて迫る。"
  },
  {
   "id": "deep_leviathan",
   "name": "深海の記録者リヴァイア",
   "title": "沈んだ書庫の怪物",
   "icon": "🐙",
   "color": "#2b5a8a",
   "accent": "#9ad1ff",
   "hp": 1250,
   "dmg": 18,
   "speed": 46,
   "radius": 50,
   "pattern": "slam",
   "desc": "深海に沈んだ書庫の怪物。巨大な触手で床を叩き割る。"
  },
  {
   "id": "star_archivist",
   "name": "星図の管理者アストラ",
   "title": "天球儀の守護者",
   "icon": "🌟",
   "color": "#4a3f9a",
   "accent": "#ffd166",
   "hp": 1150,
   "dmg": 17,
   "speed": 60,
   "radius": 44,
   "pattern": "beam",
   "desc": "星図書庫の管理者。星の光のビームで薙ぎ払う。"
  },
  {
   "id": "clockwork_king",
   "name": "歯車王クロノス",
   "title": "機械書庫の王",
   "icon": "⚙",
   "color": "#9a7b4f",
   "accent": "#ffe3a3",
   "hp": 1350,
   "dmg": 19,
   "speed": 50,
   "radius": 48,
   "pattern": "charge",
   "desc": "機械書庫の王。巨大な体で一直線に突進してくる。"
  },
  {
   "id": "ink_mother",
   "name": "インクの母マザー・ブランク",
   "title": "白紙の母",
   "icon": "🖤",
   "color": "#2b2b40",
   "accent": "#ff5d8f",
   "hp": 1100,
   "dmg": 15,
   "speed": 54,
   "radius": 46,
   "pattern": "summon",
   "desc": "すべてのインク魔物の母。子らを絶え間なく産み落とす。"
  },
  {
   "id": "mirror_scribe",
   "name": "鏡写しの書記ミラージュ",
   "title": "もう一人の自分",
   "icon": "🪞",
   "color": "#b8c7e8",
   "accent": "#ffffff",
   "hp": 1000,
   "dmg": 17,
   "speed": 72,
   "radius": 40,
   "pattern": "clone",
   "desc": "鏡の中から現れた書記。分身を作って取り囲む。"
  },
  {
   "id": "void_emperor",
   "name": "虚無皇帝ニヒル",
   "title": "アーカイブの終焉",
   "icon": "🌑",
   "color": "#17172a",
   "accent": "#b48cff",
   "hp": 1600,
   "dmg": 22,
   "speed": 56,
   "radius": 52,
   "pattern": "storm",
   "desc": "無限回廊の最深部に座す皇帝。虚無の嵐を呼び起こす。"
  }
 ],
 "biomes": [
  {
   "id": "ember_library",
   "name": "燃える書庫",
   "sub": "焔に包まれた第一書庫",
   "icon": "🔥",
   "floor": "#2a1410",
   "wall": "#5a2418",
   "accent": "#ff7847",
   "glow": "#ffb347",
   "particle": "#ff9a3f",
   "hazard": "ember",
   "desc": "燃え続ける本棚の間を火の粉が舞う。床の炎に触れると焼ける。"
  },
  {
   "id": "frost_library",
   "name": "凍結書庫",
   "sub": "時が凍りついた書庫",
   "icon": "❄",
   "floor": "#101c2a",
   "wall": "#2b4a66",
   "accent": "#9ad1ff",
   "glow": "#c3f0ff",
   "particle": "#e8f7ff",
   "hazard": "frost",
   "desc": "凍りついた頁が静かに光る。氷の床は滑り、冷気が体力を奪う。"
  },
  {
   "id": "deep_library",
   "name": "深海書庫",
   "sub": "海の底に沈んだ書庫",
   "icon": "🌊",
   "floor": "#0a1a2e",
   "wall": "#173a5a",
   "accent": "#3fc7d8",
   "glow": "#7fe8ff",
   "particle": "#bfefff",
   "hazard": "spore",
   "desc": "泡と胞子が漂う沈んだ書庫。光る胞子に触れると毒を受ける。"
  },
  {
   "id": "star_library",
   "name": "星図書庫",
   "sub": "天球儀の回る書庫",
   "icon": "🌌",
   "floor": "#141233",
   "wall": "#2e2a66",
   "accent": "#ffd166",
   "glow": "#fff3b3",
   "particle": "#ffe9a3",
   "hazard": "rain",
   "desc": "天井に星空が広がる書庫。星の雨が降り注ぐ場所は危険だ。"
  },
  {
   "id": "gear_library",
   "name": "機械書庫",
   "sub": "歯車の回り続ける書庫",
   "icon": "⚙",
   "floor": "#1e1a12",
   "wall": "#4a3d24",
   "accent": "#e8b34f",
   "glow": "#ffd98a",
   "particle": "#ffcf7a",
   "hazard": "gear",
   "desc": "巨大な歯車が回り続ける書庫。回転する刃に触れると切り刻まれる。"
  },
  {
   "id": "void_library",
   "name": "虚無書庫",
   "sub": "存在しないはずの書庫",
   "icon": "🌑",
   "floor": "#0d0d1a",
   "wall": "#26264a",
   "accent": "#b48cff",
   "glow": "#d8b8ff",
   "particle": "#c9a3ff",
   "hazard": "void",
   "desc": "世界の外側にある書庫。虚無の裂け目に触れると存在が削られる。"
  }
 ],
 "events": [
  {
   "id": "fountain",
   "title": "インクの泉",
   "icon": "⛲",
   "text": "黒く澄んだ泉が湧いている。飲めば力が湧きそうだが、底が見えない。",
   "choices": [
    {
     "label": "泉の水を飲む",
     "desc": "最大HPの30%を回復する。",
     "effect": "heal"
    },
    {
     "label": "泉に手を浸す",
     "desc": "回復・ダメージ・獲得など、何が起きるか分からない。",
     "effect": "random"
    },
    {
     "label": "立ち去る",
     "desc": "何も起きない。",
     "effect": "leave"
    }
   ]
  },
  {
   "id": "cursed_book",
   "title": "呪われた魔導書",
   "icon": "📓",
   "text": "鎖で封じられた本が小刻みに震えている。開けば強力な力を得られそうだ。",
   "choices": [
    {
     "label": "封印を解く",
     "desc": "レリックを1個獲得し、最大HPが10%減る。",
     "effect": "cursed"
    },
    {
     "label": "本を燃やす",
     "desc": "インクを獲得する。",
     "effect": "ink"
    },
    {
     "label": "見なかったことにする",
     "desc": "何も起きない。",
     "effect": "leave"
    }
   ]
  },
  {
   "id": "lost_child",
   "title": "迷子の栞",
   "icon": "🔖",
   "text": "小さな栞が泣いている。持ち主の本を探しているらしい。",
   "choices": [
    {
     "label": "一緒に探す",
     "desc": "ページを獲得する。",
     "effect": "pages"
    },
    {
     "label": "インクを分ける",
     "desc": "最大HPの15%のダメージを受ける。",
     "effect": "hurt"
    },
    {
     "label": "通り過ぎる",
     "desc": "何も起きない。",
     "effect": "leave"
    }
   ]
  },
  {
   "id": "old_librarian",
   "title": "老司書の亡霊",
   "icon": "👴",
   "text": "「若いの、少し話を聞かんか」老司書が昔話を始めた。",
   "choices": [
    {
     "label": "最後まで聞く",
     "desc": "この階層の間、攻撃力が20%上がる。",
     "effect": "buff"
    },
    {
     "label": "質問攻めにする",
     "desc": "ページを獲得する。",
     "effect": "pages"
    },
    {
     "label": "逃げる",
     "desc": "何も起きない。",
     "effect": "leave"
    }
   ]
  },
  {
   "id": "treasure_chest",
   "title": "本の宝箱",
   "icon": "🧰",
   "text": "本の形をした宝箱がある。鍵穴からインクが漏れている。",
   "choices": [
    {
     "label": "無理やり開ける",
     "desc": "レリックを1個獲得する。",
     "effect": "relic"
    },
    {
     "label": "罠を調べる",
     "desc": "回復・ダメージ・獲得など、何が起きるか分からない。",
     "effect": "random"
    },
    {
     "label": "開けない",
     "desc": "何も起きない。",
     "effect": "leave"
    }
   ]
  },
  {
   "id": "mirror",
   "title": "鏡の頁",
   "icon": "🪞",
   "text": "鏡のような頁に、少しだけ強い自分が映っている。",
   "choices": [
    {
     "label": "鏡に触れる",
     "desc": "この階層の間、攻撃力が20%上がる。",
     "effect": "buff"
    },
    {
     "label": "鏡を割る",
     "desc": "最大HPの15%のダメージを受ける。",
     "effect": "hurt"
    },
    {
     "label": "目を逸らす",
     "desc": "何も起きない。",
     "effect": "leave"
    }
   ]
  },
  {
   "id": "feast",
   "title": "司書たちの宴",
   "icon": "🍰",
   "text": "誰もいない宴の席に、温かい食事が並んでいる。",
   "choices": [
    {
     "label": "ご馳走になる",
     "desc": "最大HPの30%を回復する。",
     "effect": "heal"
    },
    {
     "label": "持ち帰る",
     "desc": "ページを獲得する。",
     "effect": "pages"
    },
    {
     "label": "毒を疑う",
     "desc": "何も起きない。",
     "effect": "leave"
    }
   ]
  },
  {
   "id": "gambling",
   "title": "賭博師の本",
   "icon": "🎲",
   "text": "「インクを賭けないか？」賭博師の本がサイコロを転がしている。",
   "choices": [
    {
     "label": "賭ける",
     "desc": "回復・ダメージ・獲得など、何が起きるか分からない。",
     "effect": "random"
    },
    {
     "label": "確実に稼ぐ",
     "desc": "インクを獲得する。",
     "effect": "ink"
    },
    {
     "label": "断る",
     "desc": "何も起きない。",
     "effect": "leave"
    }
   ]
  },
  {
   "id": "altar",
   "title": "星の祭壇",
   "icon": "⭐",
   "text": "星明かりの祭壇。捧げ物をすれば祝福を受けられそうだ。",
   "choices": [
    {
     "label": "血を捧げる",
     "desc": "レリックを1個獲得し、最大HPが10%減る。",
     "effect": "cursed"
    },
    {
     "label": "祈る",
     "desc": "最大HPの30%を回復する。",
     "effect": "heal"
    },
    {
     "label": "立ち去る",
     "desc": "何も起きない。",
     "effect": "leave"
    }
   ]
  },
  {
   "id": "broken_clock",
   "title": "壊れた大時計",
   "icon": "🕰",
   "text": "止まった大時計の針が、逆向きに震えている。",
   "choices": [
    {
     "label": "針を回す",
     "desc": "回復・ダメージ・獲得など、何が起きるか分からない。",
     "effect": "random"
    },
    {
     "label": "歯車を外す",
     "desc": "レリックを1個獲得する。",
     "effect": "relic"
    },
    {
     "label": "触らない",
     "desc": "何も起きない。",
     "effect": "leave"
    }
   ]
  },
  {
   "id": "whisper",
   "title": "囁く本棚",
   "icon": "👂",
   "text": "本棚の奥から、あなたの名前を呼ぶ声がする。",
   "choices": [
    {
     "label": "声に応える",
     "desc": "回復・ダメージ・獲得など、何が起きるか分からない。",
     "effect": "random"
    },
    {
     "label": "本を抜き取る",
     "desc": "ページを獲得する。",
     "effect": "pages"
    },
    {
     "label": "耳を塞ぐ",
     "desc": "何も起きない。",
     "effect": "leave"
    }
   ]
  },
  {
   "id": "garden",
   "title": "書庫の庭",
   "icon": "🌷",
   "text": "本棚の間に小さな庭がある。花の香りが心を落ち着かせる。",
   "choices": [
    {
     "label": "休憩する",
     "desc": "最大HPの30%を回復する。",
     "effect": "heal"
    },
    {
     "label": "花を摘む",
     "desc": "インクを獲得する。",
     "effect": "ink"
    },
    {
     "label": "先を急ぐ",
     "desc": "何も起きない。",
     "effect": "leave"
    }
   ]
  },
  {
   "id": "duel",
   "title": "決闘の申込書",
   "icon": "⚔",
   "text": "「我と一騎打ちせよ」申込書が宙に浮いている。",
   "choices": [
    {
     "label": "受けて立つ",
     "desc": "この階層の間、攻撃力が20%上がる。",
     "effect": "buff"
    },
    {
     "label": "破り捨てる",
     "desc": "最大HPの15%のダメージを受ける。",
     "effect": "hurt"
    },
    {
     "label": "無視する",
     "desc": "何も起きない。",
     "effect": "leave"
    }
   ]
  },
  {
   "id": "library_cat",
   "title": "書庫の猫",
   "icon": "🐱",
   "text": "丸々とした猫が本の上で寝ている。撫でてもいいだろうか。",
   "choices": [
    {
     "label": "撫でる",
     "desc": "最大HPの30%を回復する。",
     "effect": "heal"
    },
    {
     "label": "起こす",
     "desc": "回復・ダメージ・獲得など、何が起きるか分からない。",
     "effect": "random"
    },
    {
     "label": "そっと離れる",
     "desc": "何も起きない。",
     "effect": "leave"
    }
   ]
  },
  {
   "id": "ink_seller",
   "title": "インク売り",
   "icon": "🏺",
   "text": "「良いインクあるよ」行商人の本が壺を並べている。",
   "choices": [
    {
     "label": "試飲する",
     "desc": "回復・ダメージ・獲得など、何が起きるか分からない。",
     "effect": "random"
    },
    {
     "label": "値切る",
     "desc": "インクを獲得する。",
     "effect": "ink"
    },
    {
     "label": "買わない",
     "desc": "何も起きない。",
     "effect": "leave"
    }
   ]
  },
  {
   "id": "stairwell",
   "title": "無限の階段",
   "icon": "🪜",
   "text": "上っても上っても同じ景色の階段。何かが置いてある。",
   "choices": [
    {
     "label": "拾う",
     "desc": "レリックを1個獲得する。",
     "effect": "relic"
    },
    {
     "label": "駆け上がる",
     "desc": "この階層の間、攻撃力が20%上がる。",
     "effect": "buff"
    },
    {
     "label": "引き返す",
     "desc": "何も起きない。",
     "effect": "leave"
    }
   ]
  },
  {
   "id": "poet",
   "title": "詩人の亡霊",
   "icon": "🎭",
   "text": "「私の最後の詩を聞いてくれ」詩人が原稿を差し出した。",
   "choices": [
    {
     "label": "朗読を聞く",
     "desc": "ページを獲得する。",
     "effect": "pages"
    },
    {
     "label": "一緒に詠む",
     "desc": "この階層の間、攻撃力が20%上がる。",
     "effect": "buff"
    },
    {
     "label": "断る",
     "desc": "何も起きない。",
     "effect": "leave"
    }
   ]
  },
  {
   "id": "black_hole",
   "title": "小さな虚無",
   "icon": "🕳",
   "text": "手のひらサイズの虚無が、頁を吸い込んでいる。",
   "choices": [
    {
     "label": "手を入れる",
     "desc": "レリックを1個獲得し、最大HPが10%減る。",
     "effect": "cursed"
    },
    {
     "label": "インクを投げる",
     "desc": "インクを獲得する。",
     "effect": "ink"
    },
    {
     "label": "近づかない",
     "desc": "何も起きない。",
     "effect": "leave"
    }
   ]
  }
 ],
 "meta": [
  {
   "id": "meta_hp",
   "name": "装丁の強化",
   "icon": "📔",
   "desc": "1段階ごとに最大HP+10。",
   "max": 10,
   "costBase": 20,
   "mods": {
    "hp": 10
   }
  },
  {
   "id": "meta_dmg",
   "name": "ペン先の研磨",
   "icon": "✒",
   "desc": "1段階ごとに攻撃力+4%。",
   "max": 10,
   "costBase": 25,
   "mods": {
    "dmg": 0.04
   }
  },
  {
   "id": "meta_speed",
   "name": "軽い表紙",
   "icon": "🪶",
   "desc": "1段階ごとに移動速度+3%。",
   "max": 5,
   "costBase": 20,
   "mods": {
    "speed": 0.03
   }
  },
  {
   "id": "meta_armor",
   "name": "鉄の金具",
   "icon": "🔩",
   "desc": "1段階ごとに防御力+1。",
   "max": 5,
   "costBase": 30,
   "mods": {
    "armor": 1
   }
  },
  {
   "id": "meta_crit",
   "name": "鋭い栞",
   "icon": "🔖",
   "desc": "1段階ごとにクリティカル率+2%。",
   "max": 5,
   "costBase": 30,
   "mods": {
    "crit": 0.02
   }
  },
  {
   "id": "meta_magnet",
   "name": "磁石のしおり",
   "icon": "🧲",
   "desc": "1段階ごとにアイテム吸引範囲+12%。",
   "max": 5,
   "costBase": 15,
   "mods": {
    "magnet": 0.12
   }
  },
  {
   "id": "meta_regen",
   "name": "癒しの詩",
   "icon": "🌿",
   "desc": "1段階ごとにHP自動回復+0.2/秒。",
   "max": 5,
   "costBase": 35,
   "mods": {
    "regen": 0.2
   }
  },
  {
   "id": "meta_ink",
   "name": "金の装飾",
   "icon": "💰",
   "desc": "1段階ごとにインク獲得量+8%。",
   "max": 5,
   "costBase": 20,
   "mods": {
    "inkGain": 0.08
   }
  },
  {
   "id": "meta_xp",
   "name": "速読術",
   "icon": "👀",
   "desc": "1段階ごとに経験値獲得量+8%。",
   "max": 5,
   "costBase": 20,
   "mods": {
    "xpGain": 0.08
   }
  },
  {
   "id": "meta_luck",
   "name": "幸運の四つ葉",
   "icon": "🍀",
   "desc": "1段階ごとに幸運+3。",
   "max": 5,
   "costBase": 25,
   "mods": {
    "luck": 3
   }
  },
  {
   "id": "meta_dash",
   "name": "バネの靴底",
   "icon": "🥾",
   "desc": "1段階ごとにダッシュ再使用時間-8%。",
   "max": 3,
   "costBase": 40,
   "mods": {
    "dashCd": -0.08
   }
  },
  {
   "id": "meta_cooldown",
   "name": "時計の調整",
   "icon": "🕰",
   "desc": "1段階ごとにスキル再使用時間-6%。",
   "max": 3,
   "costBase": 40,
   "mods": {
    "cooldown": -0.06
   }
  }
 ],
 "achievements": [
  {
   "id": "floor_5",
   "name": "五階層の探索者",
   "icon": "🪜",
   "desc": "5階層に到達する。",
   "metric": "floor",
   "goal": 5
  },
  {
   "id": "floor_10",
   "name": "十階層の探索者",
   "icon": "🏛",
   "desc": "10階層に到達する。",
   "metric": "floor",
   "goal": 10
  },
  {
   "id": "floor_20",
   "name": "深淵の探索者",
   "icon": "🌑",
   "desc": "20階層に到達する。",
   "metric": "floor",
   "goal": 20
  },
  {
   "id": "floor_30",
   "name": "無限回廊の踏破者",
   "icon": "♾",
   "desc": "30階層に到達する。",
   "metric": "floor",
   "goal": 30
  },
  {
   "id": "kills_100",
   "name": "百冊斬り",
   "icon": "📚",
   "desc": "敵を累計100体倒す。",
   "metric": "kills",
   "goal": 100
  },
  {
   "id": "kills_1000",
   "name": "千冊斬り",
   "icon": "⚔",
   "desc": "敵を累計1000体倒す。",
   "metric": "kills",
   "goal": 1000
  },
  {
   "id": "kills_5000",
   "name": "万冊斬り",
   "icon": "💀",
   "desc": "敵を累計5000体倒す。",
   "metric": "kills",
   "goal": 5000
  },
  {
   "id": "bosses_1",
   "name": "最初の討伐",
   "icon": "🔥",
   "desc": "ボスを1体倒す。",
   "metric": "bosses",
   "goal": 1
  },
  {
   "id": "bosses_10",
   "name": "ボスハンター",
   "icon": "🏆",
   "desc": "ボスを累計10体倒す。",
   "metric": "bosses",
   "goal": 10
  },
  {
   "id": "bosses_50",
   "name": "書庫の解放者",
   "icon": "👑",
   "desc": "ボスを累計50体倒す。",
   "metric": "bosses",
   "goal": 50
  },
  {
   "id": "relics_10",
   "name": "蒐集家",
   "icon": "🎁",
   "desc": "レリックを累計10個集める。",
   "metric": "relics",
   "goal": 10
  },
  {
   "id": "relics_100",
   "name": "大蒐集家",
   "icon": "💎",
   "desc": "レリックを累計100個集める。",
   "metric": "relics",
   "goal": 100
  },
  {
   "id": "ink_1000",
   "name": "インク長者",
   "icon": "🖤",
   "desc": "インクを累計1000集める。",
   "metric": "ink",
   "goal": 1000
  },
  {
   "id": "ink_10000",
   "name": "インク大富豪",
   "icon": "💰",
   "desc": "インクを累計10000集める。",
   "metric": "ink",
   "goal": 10000
  },
  {
   "id": "runs_10",
   "name": "常連の読者",
   "icon": "📖",
   "desc": "10回探索に出かける。",
   "metric": "runs",
   "goal": 10
  },
  {
   "id": "runs_50",
   "name": "書庫の住人",
   "icon": "🏠",
   "desc": "50回探索に出かける。",
   "metric": "runs",
   "goal": 50
  },
  {
   "id": "deaths_10",
   "name": "不屈の読者",
   "icon": "🌱",
   "desc": "10回倒れても読み続ける。",
   "metric": "deaths",
   "goal": 10
  },
  {
   "id": "level_10",
   "name": "熟練の司書",
   "icon": "⭐",
   "desc": "レベル10に到達する。",
   "metric": "level",
   "goal": 10
  },
  {
   "id": "level_20",
   "name": "大司書",
   "icon": "🌟",
   "desc": "レベル20に到達する。",
   "metric": "level",
   "goal": 20
  },
  {
   "id": "level_30",
   "name": "伝説の司書",
   "icon": "🔮",
   "desc": "レベル30に到達する。",
   "metric": "level",
   "goal": 30
  }
 ]
};
if (typeof window !== 'undefined') window.EA_DATA = EA_DATA;
if (typeof module !== 'undefined') module.exports = EA_DATA;
