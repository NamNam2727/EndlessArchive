/*
 * 無限回廊アーカイブ / Endless Archive — audio.js
 * WebAudio のみ・外部ファイルなしの音響モジュール。
 *
 *  - 大図書館の神秘的で壮大な空気感: 生成インパルスによる畳み込みリバーブ
 *    + 遅延フィードバック(エコー) + コンプレッサで全体を接着する。
 *  - SE は FM ベル / ノイズ / フィルタスイープ / サブサイン等を組み合わせた合成音。
 *  - BGM は lookahead スケジューラによる生成音楽。バイオーム(0..5)ごとに
 *    調・コード進行・音色・テンポが変わり、intensity でレイヤーが増える。
 *  - iOS Safari 配慮: AudioContext は init() (ユーザー操作後) に生成し、
 *    webkitAudioContext にも対応。AudioContext が無い環境でも例外を出さない。
 */
window.EA_AUDIO = (function () {
  'use strict';

  var root = (typeof window !== 'undefined') ? window : globalThis;

  /* ------------------------------------------------------------------ */
  /* 状態                                                                */
  /* ------------------------------------------------------------------ */
  var ctx = null;            // AudioContext
  var master = null;         // マスターゲイン
  var sfxBus = null;         // SE バス
  var bgmBus = null;         // BGM バス
  var reverbSend = null;     // リバーブ送り
  var delaySend = null;      // エコー送り
  var noiseBuffer = null;    // 共有ノイズバッファ
  var activeVoices = 0;      // 同時発音数(暴走防止)
  var MAX_VOICES = 160;

  var volume = 0.9;          // マスター音量 0..1
  var muted = false;
  var BGM_LEVEL = 0.5;
  var SFX_LEVEL = 0.9;

  var lastPlayed = {};       // sfx スロットル用 {name: timestamp}

  /* BGM 状態 */
  var bgm = {
    playing: false,
    biome: -1,
    intensity: 0.3,          // 現在値(滑らかに追従)
    targetIntensity: 0.3,
    timer: null,
    step: 0,                 // 16分音符ステップ(通算)
    nextTime: 0,             // 次ステップの AudioContext 時刻
    pending: null            // init 前に要求された {biome, intensity}
  };

  /* ミュート状態の復元 (localStorage が使えない環境でも落とさない) */
  try {
    if (root.localStorage) muted = root.localStorage.getItem('ea_muted') === '1';
  } catch (e) { muted = false; }

  function clamp(v, lo, hi) {
    v = Number(v);
    if (!isFinite(v)) return lo;
    return v < lo ? lo : (v > hi ? hi : v);
  }
  function midiHz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function rand(a, b) { return a + Math.random() * (b - a); }

  /* ------------------------------------------------------------------ */
  /* 初期化                                                              */
  /* ------------------------------------------------------------------ */
  function buildGraph() {
    var comp = ctx.createDynamicsCompressor();
    try {
      comp.threshold.value = -18;
      comp.knee.value = 24;
      comp.ratio.value = 6;
      comp.attack.value = 0.004;
      comp.release.value = 0.24;
    } catch (e) { /* 旧実装では無視 */ }
    comp.connect(ctx.destination);

    master = ctx.createGain();
    master.gain.value = muted ? 0 : volume;
    master.connect(comp);

    sfxBus = ctx.createGain(); sfxBus.gain.value = SFX_LEVEL; sfxBus.connect(master);
    bgmBus = ctx.createGain(); bgmBus.gain.value = BGM_LEVEL; bgmBus.connect(master);

    /* --- 畳み込みリバーブ: 指数減衰ノイズのインパルスを生成 --- */
    var reverb = null;
    try {
      reverb = ctx.createConvolver();
      var dur = 2.8, rate = ctx.sampleRate, len = Math.floor(rate * dur);
      var ir = ctx.createBuffer(2, len, rate);
      for (var ch = 0; ch < 2; ch++) {
        var d = ir.getChannelData(ch);
        for (var i = 0; i < len; i++) {
          var t = i / len;
          /* 初期反射を少し持ち上げてから長い尾を引く */
          d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.6) * (0.55 + 0.45 * Math.exp(-t * 9));
        }
      }
      reverb.buffer = ir;
      var reverbWet = ctx.createGain(); reverbWet.gain.value = 0.85;
      var reverbTone = ctx.createBiquadFilter();
      reverbTone.type = 'lowpass'; reverbTone.frequency.value = 5200;
      reverb.connect(reverbTone); reverbTone.connect(reverbWet); reverbWet.connect(master);
    } catch (e) { reverb = null; }

    reverbSend = ctx.createGain(); reverbSend.gain.value = 1;
    if (reverb) reverbSend.connect(reverb);

    /* --- 遅延フィードバック(付点エコー): 図書館の反響 --- */
    try {
      var delay = ctx.createDelay(1.0); delay.delayTime.value = 0.29;
      var fb = ctx.createGain(); fb.gain.value = 0.34;
      var fbTone = ctx.createBiquadFilter();
      fbTone.type = 'lowpass'; fbTone.frequency.value = 1900;
      var delayWet = ctx.createGain(); delayWet.gain.value = 0.16;
      delay.connect(fbTone); fbTone.connect(fb); fb.connect(delay);
      delay.connect(delayWet); delayWet.connect(master);
      delaySend = ctx.createGain(); delaySend.gain.value = 1;
      delaySend.connect(delay);
    } catch (e) { delaySend = null; }

    /* --- 共有ノイズバッファ(白 + わずかなピンク寄せ) --- */
    try {
      var nlen = ctx.sampleRate * 2;
      noiseBuffer = ctx.createBuffer(1, nlen, ctx.sampleRate);
      var nd = noiseBuffer.getChannelData(0);
      var lp = 0;
      for (var j = 0; j < nlen; j++) {
        var w = Math.random() * 2 - 1;
        lp = lp * 0.72 + w * 0.28;
        nd[j] = w * 0.72 + lp * 0.85;
      }
    } catch (e) { noiseBuffer = null; }
  }

  function init() {
    try {
      if (!ctx) {
        var AC = root.AudioContext || root.webkitAudioContext;
        if (!AC) return;               // 音が出せない環境: 静かに諦める
        ctx = new AC();
        buildGraph();
        /* iOS アンロック: 無音バッファを一度流す */
        try {
          var b = ctx.createBuffer(1, 1, ctx.sampleRate);
          var s = ctx.createBufferSource(); s.buffer = b;
          s.connect(master); s.start(0);
        } catch (e) { /* noop */ }
      }
      resume();
      if (bgm.pending && !bgm.playing) {
        var p = bgm.pending; bgm.pending = null;
        startBgm(p.biome, p.intensity);
      }
    } catch (e) { /* 例外は外に出さない */ }
  }

  function resume() {
    try {
      if (ctx && ctx.state !== 'running' && ctx.resume) {
        var pr = ctx.resume();
        if (pr && pr.catch) pr.catch(function () { /* noop */ });
      }
    } catch (e) { /* noop */ }
  }

  /* ------------------------------------------------------------------ */
  /* 低レベル発音ヘルパ                                                  */
  /* ------------------------------------------------------------------ */
  function trackVoice(node) {
    activeVoices++;
    try {
      node.onended = function () { activeVoices = Math.max(0, activeVoices - 1); };
    } catch (e) { activeVoices--; }
  }

  function connectOut(node, bus, send) {
    node.connect(bus || sfxBus);
    if (send > 0) {
      if (reverbSend) {
        var g = ctx.createGain(); g.gain.value = send;
        node.connect(g); g.connect(reverbSend);
      }
      if (delaySend && send > 0.22) {
        var g2 = ctx.createGain(); g2.gain.value = send * 0.4;
        node.connect(g2); g2.connect(delaySend);
      }
    }
  }

  function envelope(gainNode, t, vol, attack, dur, release) {
    var g = gainNode.gain;
    var peak = Math.max(0.0002, vol);
    g.setValueAtTime(0.0001, t);
    g.linearRampToValueAtTime(peak, t + Math.max(0.001, attack));
    if (release && dur > attack + release) {
      g.setValueAtTime(peak, t + dur - release);
      g.exponentialRampToValueAtTime(0.0001, t + dur);
    } else {
      g.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, attack + 0.01));
    }
  }

  /*
   * tone(o): オシレータ1基(+任意でFM変調・フィルタ)
   * o: {f, f2, type, dur, vol, delay, attack, release, detune,
   *     filter, filter2, q, fmRatio, fmAmt, send, bus, when}
   */
  function tone(o) {
    if (!ctx || activeVoices >= MAX_VOICES) return;
    var t = (o.when != null ? o.when : ctx.currentTime) + (o.delay || 0);
    var dur = o.dur || 0.3;
    var osc = ctx.createOscillator();
    osc.type = o.type || 'sine';
    var f = Math.max(18, o.f || 440);
    osc.frequency.setValueAtTime(f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(18, o.f2), t + dur);
    if (o.detune && osc.detune) osc.detune.setValueAtTime(o.detune, t);

    var out = ctx.createGain();
    envelope(out, t, o.vol != null ? o.vol : 0.2, o.attack || 0.005, dur, o.release);

    var head = osc;
    if (o.filter) {
      var flt = ctx.createBiquadFilter();
      flt.type = o.filterType || 'lowpass';
      flt.frequency.setValueAtTime(o.filter, t);
      if (o.filter2) flt.frequency.exponentialRampToValueAtTime(Math.max(30, o.filter2), t + dur);
      if (o.q) flt.Q.value = o.q;
      osc.connect(flt); head = flt;
    }
    head.connect(out);
    connectOut(out, o.bus, o.send != null ? o.send : 0.14);

    /* FM: モジュレータで倍音を叩く(ベル・金属・魔法) */
    if (o.fmAmt) {
      var mod = ctx.createOscillator();
      mod.type = 'sine';
      mod.frequency.setValueAtTime(f * (o.fmRatio || 2.76), t);
      var mg = ctx.createGain();
      mg.gain.setValueAtTime(f * o.fmAmt, t);
      mg.gain.exponentialRampToValueAtTime(1, t + dur * 0.85);
      mod.connect(mg);
      if (osc.frequency) mg.connect(osc.frequency);
      trackVoice(mod);
      mod.start(t); mod.stop(t + dur + 0.05);
    }
    trackVoice(osc);
    osc.start(t); osc.stop(t + dur + 0.06);
  }

  /* noise(o): フィルタ付きノイズ {dur, vol, delay, type, f, f2, q, rate, attack, send, bus, when} */
  function noise(o) {
    if (!ctx || !noiseBuffer || activeVoices >= MAX_VOICES) return;
    var t = (o.when != null ? o.when : ctx.currentTime) + (o.delay || 0);
    var dur = o.dur || 0.25;
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer; src.loop = true;
    if (src.playbackRate) src.playbackRate.value = o.rate || 1;
    var flt = ctx.createBiquadFilter();
    flt.type = o.type || 'lowpass';
    flt.frequency.setValueAtTime(o.f || 1200, t);
    if (o.f2) flt.frequency.exponentialRampToValueAtTime(Math.max(30, o.f2), t + dur);
    flt.Q.value = o.q || 0.7;
    var out = ctx.createGain();
    envelope(out, t, o.vol != null ? o.vol : 0.2, o.attack || 0.004, dur, o.release);
    src.connect(flt); flt.connect(out);
    connectOut(out, o.bus, o.send != null ? o.send : 0.1);
    trackVoice(src);
    /* ランダムな読み出し位置で毎回少し違う質感に */
    try { src.start(t, Math.random() * 1.4); } catch (e) { src.start(t); }
    src.stop(t + dur + 0.06);
  }

  /* FMベル(チャイム・鐘・宝物) */
  function bell(freq, o) {
    o = o || {};
    tone({
      f: freq, type: 'sine', dur: o.dur || 1.1, vol: o.vol || 0.16,
      delay: o.delay || 0, attack: 0.002, fmRatio: o.ratio || 2.76,
      fmAmt: o.fmAmt != null ? o.fmAmt : 1.6,
      send: o.send != null ? o.send : 0.5, bus: o.bus, when: o.when
    });
    tone({ /* 基音の芯 */
      f: freq, type: 'triangle', dur: (o.dur || 1.1) * 0.55, vol: (o.vol || 0.16) * 0.45,
      delay: o.delay || 0, attack: 0.003,
      send: o.send != null ? o.send : 0.5, bus: o.bus, when: o.when
    });
  }

  /* ハープ/ピアノ風プラック */
  function pluck(freq, o) {
    o = o || {};
    tone({
      f: freq, type: o.type || 'triangle', dur: o.dur || 0.7, vol: o.vol || 0.16,
      delay: o.delay || 0, attack: 0.003, filter: o.filter || 3400, filter2: 700,
      send: o.send != null ? o.send : 0.35, bus: o.bus, when: o.when
    });
    tone({
      f: freq * 2, type: 'sine', dur: (o.dur || 0.7) * 0.4, vol: (o.vol || 0.16) * 0.28,
      delay: o.delay || 0, attack: 0.002,
      send: o.send != null ? o.send : 0.35, bus: o.bus, when: o.when
    });
  }

  /* 和音(パッド/コーラス風: デチューンした鋸波をローパスで丸める) */
  function pad(midis, o) {
    o = o || {};
    var dur = o.dur || 2.4;
    for (var i = 0; i < midis.length; i++) {
      var f = midiHz(midis[i]);
      var detunes = o.choir ? [-7, 0, 7] : [-5, 5];
      for (var k = 0; k < detunes.length; k++) {
        tone({
          f: f, type: o.type || 'sawtooth', dur: dur,
          vol: (o.vol || 0.05) / detunes.length,
          delay: o.delay || 0, attack: o.attack != null ? o.attack : dur * 0.32,
          release: o.release != null ? o.release : dur * 0.4,
          detune: detunes[k], filter: o.filter || 1150,
          send: o.send != null ? o.send : 0.55, bus: o.bus, when: o.when
        });
      }
    }
  }

  /* 音階アルペジオ(上昇/下降のきらめき) */
  function arp(midis, step, o) {
    o = o || {};
    for (var i = 0; i < midis.length; i++) {
      var f = midiHz(midis[i]) * (o.pitch || 1);
      var oo = {
        dur: o.dur || 0.8, vol: (o.vol || 0.14) * (1 - i * 0.05),
        delay: (o.delay || 0) + i * step, send: o.send, bus: o.bus, when: o.when,
        type: o.type, filter: o.filter
      };
      if (o.bell) bell(f, oo); else pluck(f, oo);
    }
  }

  /* 低い衝撃(太鼓・爆発の芯) */
  function thump(f0, f1, dur, vol, o) {
    o = o || {};
    tone({
      f: f0, f2: f1, type: 'sine', dur: dur, vol: vol,
      delay: o.delay || 0, attack: 0.003, send: o.send != null ? o.send : 0.18,
      bus: o.bus, when: o.when
    });
  }

  /* ------------------------------------------------------------------ */
  /* SE 定義                                                             */
  /* 各関数は (v=音量係数, p=ピッチ倍率) を受け取る                        */
  /* ------------------------------------------------------------------ */
  var SFX = {
    click: function (v, p) {
      tone({ f: 1250 * p, f2: 760 * p, type: 'square', dur: 0.055, vol: 0.10 * v, filter: 4200, send: 0.05 });
      noise({ dur: 0.03, vol: 0.05 * v, type: 'highpass', f: 3200, send: 0.02 });
    },
    select: function (v, p) {
      pluck(880 * p, { dur: 0.35, vol: 0.13 * v });
      pluck(1318 * p, { dur: 0.5, vol: 0.13 * v, delay: 0.07 });
      bell(2637 * p, { dur: 0.7, vol: 0.05 * v, delay: 0.07 });
    },
    hit: function (v, p) {
      var j = rand(0.92, 1.1);
      noise({ dur: 0.11, vol: 0.30 * v, type: 'lowpass', f: 2600 * p * j, f2: 420, send: 0.06 });
      thump(210 * p * j, 62 * p, 0.13, 0.34 * v);
      tone({ f: 720 * p * j, f2: 240 * p, type: 'triangle', dur: 0.07, vol: 0.12 * v, send: 0.05 });
    },
    crit: function (v, p) {
      noise({ dur: 0.16, vol: 0.34 * v, type: 'bandpass', f: 3400 * p, f2: 900, q: 1.1, send: 0.2 });
      thump(260 * p, 48 * p, 0.28, 0.5 * v, { send: 0.3 });
      bell(1975 * p, { dur: 0.9, vol: 0.16 * v, ratio: 3.9, fmAmt: 2.6 });
      bell(2960 * p, { dur: 0.7, vol: 0.10 * v, delay: 0.03, ratio: 4.2, fmAmt: 2.2 });
      arp([88, 93, 100], 0.045, { vol: 0.07 * v, pitch: p, bell: true, dur: 0.6 });
    },
    kill: function (v, p) {
      noise({ dur: 0.34, vol: 0.26 * v, type: 'lowpass', f: 1800 * p, f2: 160, send: 0.25 });
      tone({ f: 520 * p, f2: 74 * p, type: 'sawtooth', dur: 0.34, vol: 0.13 * v, filter: 1500, filter2: 220, send: 0.2 });
      thump(150 * p, 44 * p, 0.3, 0.36 * v);
      /* 魂が昇るきらめき */
      arp([76, 81, 88, 93], 0.06, { vol: 0.06 * v, pitch: p, delay: 0.08, bell: true, dur: 0.8 });
    },
    hurt: function (v, p) {
      tone({ f: 330 * p, f2: 138 * p, type: 'sawtooth', dur: 0.22, vol: 0.20 * v, filter: 2100, filter2: 500, send: 0.12 });
      tone({ f: 349 * p, f2: 147 * p, type: 'sawtooth', dur: 0.22, vol: 0.13 * v, filter: 1900, filter2: 460, send: 0.12 });
      noise({ dur: 0.14, vol: 0.18 * v, type: 'lowpass', f: 1500 * p, f2: 300, send: 0.08 });
      thump(170 * p, 55 * p, 0.2, 0.32 * v);
    },
    levelup: function (v, p) {
      arp([62, 66, 69, 74, 78, 81, 86], 0.085, { vol: 0.15 * v, pitch: p, dur: 1.0 });
      pad([50, 57, 62, 66], { dur: 1.7, vol: 0.075 * v, delay: 0.42, filter: 1600 });
      bell(2349 * p, { dur: 1.4, vol: 0.11 * v, delay: 0.5 });
      bell(3136 * p, { dur: 1.2, vol: 0.08 * v, delay: 0.62 });
      noise({ dur: 0.9, vol: 0.045 * v, type: 'highpass', f: 6500, delay: 0.35, attack: 0.25, send: 0.6 });
    },
    relic: function (v, p) {
      /* 逆再生風スウェル → 神秘の鐘和音 */
      noise({ dur: 0.7, vol: 0.07 * v, type: 'bandpass', f: 900 * p, f2: 3800 * p, q: 2.2, attack: 0.55, send: 0.7 });
      pad([45, 52, 57, 64], { dur: 2.2, vol: 0.07 * v, delay: 0.35, filter: 1250, choir: true });
      bell(880 * p, { dur: 2.0, vol: 0.15 * v, delay: 0.4 });
      bell(1318 * p, { dur: 1.8, vol: 0.11 * v, delay: 0.52 });
      bell(1760 * p, { dur: 1.6, vol: 0.09 * v, delay: 0.64 });
      arp([81, 85, 88, 93, 97], 0.11, { vol: 0.06 * v, pitch: p, delay: 0.7, bell: true, dur: 1.0 });
    },
    coin: function (v, p) {
      var j = rand(0.98, 1.04);
      tone({ f: 988 * p * j, type: 'square', dur: 0.07, vol: 0.10 * v, filter: 5200, send: 0.18 });
      tone({ f: 1319 * p * j, type: 'square', dur: 0.34, vol: 0.10 * v, delay: 0.065, filter: 5200, send: 0.3 });
      bell(2637 * p * j, { dur: 0.5, vol: 0.045 * v, delay: 0.065 });
    },
    page: function (v, p) {
      /* 紙をめくる: バンドパスを掃くノイズ2連 */
      noise({ dur: 0.22, vol: 0.20 * v, type: 'bandpass', f: 700 * p, f2: 2900 * p, q: 1.4, attack: 0.05, send: 0.22 });
      noise({ dur: 0.18, vol: 0.13 * v, type: 'bandpass', f: 2600 * p, f2: 900 * p, q: 1.4, delay: 0.13, attack: 0.03, send: 0.22 });
      noise({ dur: 0.05, vol: 0.05 * v, type: 'highpass', f: 4200, delay: 0.3, send: 0.15 });
    },
    dash: function (v, p) {
      noise({ dur: 0.26, vol: 0.24 * v, type: 'bandpass', f: 480 * p, f2: 3400 * p, q: 1.6, attack: 0.04, send: 0.18 });
      tone({ f: 300 * p, f2: 980 * p, type: 'sine', dur: 0.2, vol: 0.07 * v, send: 0.15 });
    },
    skill: function (v, p) {
      arp([69, 74, 78, 81, 86], 0.05, { vol: 0.13 * v, pitch: p, dur: 0.7 });
      noise({ dur: 0.4, vol: 0.14 * v, type: 'bandpass', f: 800 * p, f2: 4200 * p, q: 2.0, attack: 0.08, send: 0.4 });
      tone({ f: 440 * p, f2: 1760 * p, type: 'triangle', dur: 0.36, vol: 0.09 * v, send: 0.35 });
      bell(2093 * p, { dur: 0.8, vol: 0.08 * v, delay: 0.22 });
    },
    ultimate: function (v, p) {
      /* 溜め → 爆発 → コーラス和音 + 鐘 */
      tone({ f: 110 * p, f2: 880 * p, type: 'sawtooth', dur: 0.55, vol: 0.10 * v, filter: 600, filter2: 4200, attack: 0.3, send: 0.4 });
      noise({ dur: 0.55, vol: 0.10 * v, type: 'bandpass', f: 500 * p, f2: 5200 * p, q: 2.4, attack: 0.4, send: 0.4 });
      noise({ dur: 1.1, vol: 0.42 * v, type: 'lowpass', f: 5200, f2: 120, delay: 0.55, send: 0.5 });
      thump(190 * p, 34 * p, 1.15, 0.62 * v, { delay: 0.55, send: 0.5 });
      pad([38, 50, 57, 62, 66], { dur: 2.3, vol: 0.085 * v, delay: 0.55, filter: 1800, choir: true, attack: 0.06 });
      bell(1175 * p, { dur: 2.2, vol: 0.15 * v, delay: 0.55 });
      arp([74, 78, 81, 86, 90, 93], 0.07, { vol: 0.09 * v, pitch: p, delay: 0.62, bell: true, dur: 1.2 });
    },
    boss: function (v, p) {
      /* 深い鐘2打 + 不協和な低弦 + ティンパニ */
      bell(196 * p, { dur: 2.6, vol: 0.30 * v, ratio: 2.02, fmAmt: 1.1, send: 0.75 });
      bell(185 * p, { dur: 2.8, vol: 0.30 * v, delay: 0.85, ratio: 2.02, fmAmt: 1.1, send: 0.75 });
      pad([33, 39, 44, 46], { dur: 2.6, vol: 0.09 * v, filter: 700, attack: 0.5 });
      thump(96 * p, 40 * p, 0.7, 0.5 * v, { send: 0.4 });
      thump(96 * p, 40 * p, 0.8, 0.55 * v, { delay: 0.85, send: 0.4 });
      noise({ dur: 2.2, vol: 0.05 * v, type: 'lowpass', f: 420, attack: 0.7, send: 0.6 });
    },
    stairs: function (v, p) {
      /* 深層へ降りる足音のような下降音階 + ページ + 遠い鐘 */
      arp([74, 71, 67, 62, 59, 55], 0.13, { vol: 0.12 * v, pitch: p, dur: 0.9 });
      noise({ dur: 0.5, vol: 0.08 * v, type: 'bandpass', f: 600 * p, f2: 1800 * p, q: 1.2, attack: 0.15, send: 0.5 });
      bell(587 * p, { dur: 1.8, vol: 0.10 * v, delay: 0.75, send: 0.7 });
      thump(120 * p, 52 * p, 0.4, 0.2 * v, { delay: 0.78, send: 0.4 });
    },
    shop: function (v, p) {
      bell(1568 * p, { dur: 1.0, vol: 0.14 * v });
      arp([72, 76, 79, 84], 0.09, { vol: 0.11 * v, pitch: p, delay: 0.08, dur: 0.8 });
      tone({ f: 988 * p, type: 'square', dur: 0.06, vol: 0.06 * v, delay: 0.3, filter: 5000, send: 0.2 });
      tone({ f: 1319 * p, type: 'square', dur: 0.25, vol: 0.06 * v, delay: 0.36, filter: 5000, send: 0.25 });
      pad([48, 55, 60, 64], { dur: 1.4, vol: 0.05 * v, delay: 0.1, filter: 1400 });
    },
    altar: function (v, p) {
      /* 聖歌風: コーラスパッド + 鐘 + 逆スウェル */
      noise({ dur: 0.9, vol: 0.06 * v, type: 'bandpass', f: 700 * p, f2: 3000 * p, q: 2.0, attack: 0.7, send: 0.7 });
      pad([41, 48, 53, 57, 60], { dur: 2.6, vol: 0.08 * v, delay: 0.3, filter: 1100, choir: true });
      bell(698 * p, { dur: 2.2, vol: 0.14 * v, delay: 0.45, send: 0.7 });
      bell(1047 * p, { dur: 2.0, vol: 0.10 * v, delay: 0.7, send: 0.7 });
      arp([77, 81, 84, 89], 0.16, { vol: 0.06 * v, pitch: p, delay: 0.8, bell: true, dur: 1.2 });
    },
    event: function (v, p) {
      /* 問いかけるようなハープのフレーズ */
      arp([69, 72, 76, 74, 79], 0.14, { vol: 0.13 * v, pitch: p, dur: 1.0 });
      bell(1760 * p, { dur: 1.1, vol: 0.07 * v, delay: 0.62 });
      noise({ dur: 0.6, vol: 0.04 * v, type: 'bandpass', f: 1000 * p, f2: 2600 * p, q: 1.8, attack: 0.2, send: 0.55 });
    },
    death: function (v, p) {
      pad([38, 45, 50, 53], { dur: 3.0, vol: 0.09 * v, filter: 800, attack: 0.4 });
      tone({ f: 392 * p, f2: 65 * p, type: 'triangle', dur: 2.2, vol: 0.16 * v, filter: 1600, filter2: 240, send: 0.6 });
      bell(262 * p, { dur: 3.2, vol: 0.22 * v, delay: 0.25, ratio: 2.02, fmAmt: 1.0, send: 0.8 });
      noise({ dur: 2.4, vol: 0.10 * v, type: 'lowpass', f: 900, f2: 90, attack: 0.3, send: 0.6 });
      thump(84 * p, 36 * p, 0.5, 0.4 * v, { delay: 0.25, send: 0.4 });
      thump(78 * p, 34 * p, 0.6, 0.3 * v, { delay: 1.15, send: 0.4 });
    },
    shoot: function (v, p) {
      var j = rand(0.94, 1.08);
      tone({ f: 1560 * p * j, f2: 420 * p, type: 'square', dur: 0.14, vol: 0.09 * v, filter: 4600, send: 0.14 });
      tone({ f: 2340 * p * j, f2: 700 * p, type: 'sine', dur: 0.12, vol: 0.07 * v, send: 0.16 });
      noise({ dur: 0.07, vol: 0.08 * v, type: 'highpass', f: 3800, send: 0.08 });
    },
    explode: function (v, p) {
      noise({ dur: 0.95, vol: 0.5 * v, type: 'lowpass', f: 4600 * p, f2: 90, send: 0.45 });
      thump(175 * p, 30 * p, 1.0, 0.66 * v, { send: 0.45 });
      noise({ dur: 0.3, vol: 0.2 * v, type: 'bandpass', f: 900 * p, f2: 240, q: 0.9, delay: 0.05, send: 0.3 });
      /* 破片のパチパチ */
      for (var i = 0; i < 5; i++) {
        noise({ dur: 0.035, vol: 0.07 * v, type: 'highpass', f: 2600, delay: 0.14 + i * rand(0.05, 0.13), send: 0.25 });
      }
    },
    freeze: function (v, p) {
      noise({ dur: 0.65, vol: 0.13 * v, type: 'highpass', f: 5200, attack: 0.06, send: 0.55 });
      for (var i = 0; i < 7; i++) {
        var m = 88 + Math.floor(rand(0, 14));
        bell(midiHz(m) * p, { dur: rand(0.5, 1.0), vol: 0.07 * v, delay: i * rand(0.04, 0.09), ratio: 4.7, fmAmt: 2.4, send: 0.65 });
      }
      tone({ f: 2093 * p, f2: 523 * p, type: 'sine', dur: 0.55, vol: 0.06 * v, send: 0.5 });
    },
    lightning: function (v, p) {
      noise({ dur: 0.16, vol: 0.42 * v, type: 'highpass', f: 2400, send: 0.35 });
      noise({ dur: 0.3, vol: 0.3 * v, type: 'bandpass', f: 4200 * p, f2: 700, q: 0.8, delay: 0.02, send: 0.4 });
      tone({ f: 3200 * p, f2: 300 * p, type: 'sawtooth', dur: 0.2, vol: 0.08 * v, filter: 6000, send: 0.3 });
      /* 遅れて来る雷鳴 */
      noise({ dur: 1.5, vol: 0.26 * v, type: 'lowpass', f: 520, f2: 70, delay: 0.22, attack: 0.12, send: 0.65 });
      thump(110 * p, 38 * p, 0.9, 0.34 * v, { delay: 0.22, send: 0.5 });
    },
    heal: function (v, p) {
      arp([65, 69, 72, 77, 81], 0.1, { vol: 0.12 * v, pitch: p, dur: 1.0, type: 'sine' });
      pad([53, 60, 65, 69], { dur: 1.6, vol: 0.055 * v, delay: 0.25, filter: 1300 });
      bell(2093 * p, { dur: 1.1, vol: 0.07 * v, delay: 0.45 });
      noise({ dur: 0.8, vol: 0.035 * v, type: 'highpass', f: 6000, attack: 0.3, send: 0.6 });
    },
    shield: function (v, p) {
      bell(1175 * p, { dur: 1.2, vol: 0.15 * v, ratio: 3.01, fmAmt: 2.0 });
      tone({ f: 587 * p, f2: 880 * p, type: 'triangle', dur: 0.5, vol: 0.09 * v, attack: 0.08, send: 0.45 });
      noise({ dur: 0.45, vol: 0.06 * v, type: 'bandpass', f: 1800 * p, f2: 3600 * p, q: 2.6, attack: 0.1, send: 0.5 });
    },
    chest: function (v, p) {
      /* 木の軋み → 留め金 → 宝物のきらめき */
      tone({ f: 140 * p, f2: 210 * p, type: 'sawtooth', dur: 0.32, vol: 0.07 * v, filter: 620, q: 6, send: 0.2 });
      noise({ dur: 0.05, vol: 0.16 * v, type: 'bandpass', f: 2400 * p, q: 3, delay: 0.3, send: 0.2 });
      bell(1568 * p, { dur: 0.9, vol: 0.11 * v, delay: 0.34 });
      arp([79, 84, 88, 91, 96], 0.08, { vol: 0.10 * v, pitch: p, delay: 0.4, bell: true, dur: 1.0 });
      pad([55, 62, 67, 71], { dur: 1.5, vol: 0.05 * v, delay: 0.42, filter: 1500 });
    },
    trap: function (v, p) {
      noise({ dur: 0.04, vol: 0.28 * v, type: 'highpass', f: 3000, send: 0.15 });
      tone({ f: 880 * p, f2: 1560 * p, type: 'square', dur: 0.1, vol: 0.09 * v, delay: 0.03, filter: 4200, send: 0.15 });
      bell(2093 * p, { dur: 0.5, vol: 0.11 * v, delay: 0.05, ratio: 4.9, fmAmt: 3.0 });
      tone({ f: 466 * p, type: 'sawtooth', dur: 0.2, vol: 0.08 * v, delay: 0.12, filter: 2400, send: 0.2 });
      tone({ f: 494 * p, type: 'sawtooth', dur: 0.2, vol: 0.08 * v, delay: 0.12, filter: 2400, send: 0.2 });
    }
  };

  function sfx(name, opt) {
    try {
      var fn = SFX[name];
      if (!fn) return;                       // 未知の名前は無音で無視
      var nowMs = Date.now();
      if (lastPlayed[name] && nowMs - lastPlayed[name] < 40) return;  // 同名スロットル
      lastPlayed[name] = nowMs;
      if (!ctx) return;                      // init 前は鳴らさない(例外も出さない)
      resume();
      opt = opt || {};
      var v = clamp(opt.vol != null ? opt.vol : 1, 0, 1);
      var p = clamp(opt.pitch != null ? opt.pitch : 1, 0.25, 4);
      if (v <= 0) return;
      fn(v, p);
    } catch (e) { /* noop */ }
  }

  /* ------------------------------------------------------------------ */
  /* BGM: バイオーム定義                                                 */
  /* prog: [ルートからの半音, コード構成音(半音)] × 4小節                 */
  /* motif: 32ステップ(2小節)の旋律。音階の度数、-1 は休符               */
  /* ------------------------------------------------------------------ */
  var BIOMES = [
    { /* 0 大閲覧室 — Dドリアン、温かいハープ */
      root: 50, bpm: 72, scale: [0, 2, 3, 5, 7, 9, 10],
      prog: [[0, [0, 3, 7, 10]], [5, [0, 4, 7, 11]], [3, [0, 4, 7, 11]], [7, [0, 3, 7, 10]]],
      arpType: 'triangle', arpOct: 12, padFilter: 1250, choir: false, perc: 'soft',
      motif: [7, -1, 6, -1, 4, -1, 3, -1, 4, -1, -1, -1, 2, -1, 3, -1,
              4, -1, 6, -1, 7, -1, 9, -1, 7, -1, 6, -1, 4, -1, -1, -1]
    },
    { /* 1 禁書庫 — Aハーモニックマイナー、オルゴールと鐘 */
      root: 45, bpm: 64, scale: [0, 2, 3, 5, 7, 8, 11],
      prog: [[0, [0, 3, 7, 11]], [8, [0, 4, 7, 11]], [7, [0, 4, 7, 10]], [5, [0, 3, 7, 10]]],
      arpType: 'sine', arpOct: 24, padFilter: 950, choir: false, perc: 'soft', musicBox: true,
      motif: [7, -1, -1, 6, -1, -1, 4, -1, 3, -1, -1, -1, 2, -1, -1, -1,
              4, -1, -1, 6, -1, -1, 7, -1, 6, -1, 4, -1, 3, -1, -1, -1]
    },
    { /* 2 星図室 — Cリディアン、セレスタの星屑 */
      root: 48, bpm: 84, scale: [0, 2, 4, 6, 7, 9, 11],
      prog: [[0, [0, 4, 7, 11]], [2, [0, 4, 7, 11]], [4, [0, 3, 7, 10]], [7, [0, 4, 7, 11]]],
      arpType: 'sine', arpOct: 24, padFilter: 1700, choir: false, perc: 'shaker', musicBox: true,
      motif: [9, -1, 7, -1, 11, -1, 9, -1, 7, -1, -1, 6, -1, 7, -1, -1,
              9, -1, 11, -1, 12, -1, 11, -1, 9, -1, 7, -1, -1, -1, -1, -1]
    },
    { /* 3 地下書庫 — Eフリジアン、低弦と遠い鐘 */
      root: 40, bpm: 58, scale: [0, 1, 3, 5, 7, 8, 10],
      prog: [[0, [0, 3, 7, 10]], [1, [0, 4, 7, 11]], [0, [0, 3, 7, 10]], [7, [0, 4, 7, 10]]],
      arpType: 'triangle', arpOct: 12, padFilter: 640, choir: false, perc: 'taiko', toll: true,
      motif: [7, -1, -1, -1, 6, -1, -1, -1, 4, -1, -1, 3, -1, -1, -1, -1,
              2, -1, -1, -1, 3, -1, -1, -1, 4, -1, -1, -1, -1, -1, -1, -1]
    },
    { /* 4 機械仕掛け書庫 — Gマイナー、時計の刻みとピチカート */
      root: 43, bpm: 98, scale: [0, 2, 3, 5, 7, 8, 10],
      prog: [[0, [0, 3, 7, 10]], [8, [0, 4, 7, 11]], [10, [0, 4, 7, 11]], [7, [0, 4, 7, 10]]],
      arpType: 'square', arpOct: 12, padFilter: 1050, choir: false, perc: 'clock',
      motif: [7, -1, 7, -1, 6, -1, 4, -1, 7, -1, 9, -1, 7, -1, 6, -1,
              4, -1, 6, -1, 7, -1, -1, -1, 9, -1, 7, -1, 6, -1, 4, -1]
    },
    { /* 5 最深部・世界樹 — Bマイナー、コーラスと太鼓の壮大さ */
      root: 47, bpm: 88, scale: [0, 2, 3, 5, 7, 8, 10],
      prog: [[0, [0, 3, 7, 10]], [8, [0, 4, 7, 11]], [3, [0, 4, 7, 11]], [10, [0, 4, 7, 11]]],
      arpType: 'triangle', arpOct: 12, padFilter: 1450, choir: true, perc: 'taiko',
      motif: [7, -1, -1, 9, -1, -1, 11, -1, 9, -1, 7, -1, 6, -1, -1, -1,
              7, -1, -1, 9, -1, -1, 12, -1, 11, -1, 9, -1, 7, -1, -1, -1]
    }
  ];

  var ARP_PATTERN = [0, 1, 2, 3, 2, 1, 2, 4, 3, 2, 1, 2, 3, 5, 4, 2];

  function scaleMidi(biome, degree, baseMidi) {
    var len = biome.scale.length;
    var oct = Math.floor(degree / len);
    var idx = ((degree % len) + len) % len;
    return baseMidi + biome.scale[idx] + oct * 12;
  }

  /* 1ステップ(16分音符)分の発音をスケジュールする */
  function scheduleStep(step, t) {
    var biome = BIOMES[bgm.biome];
    if (!biome) return;
    var inten = bgm.intensity;
    var beatDur = 60 / biome.bpm;
    var barDur = beatDur * 4;
    var inBar = step % 16;
    var bar = Math.floor(step / 16);
    var chord = biome.prog[bar % 4];
    var chordRoot = biome.root + chord[0];
    var tones = chord[1].map(function (iv) { return chordRoot + iv; });
    var ext = tones.concat([tones[0] + 12, tones[1] + 12, tones[2] + 12]);

    /* --- 小節頭: パッド和音 --- */
    if (inBar === 0) {
      pad(tones, {
        when: t, dur: barDur * 1.08, vol: 0.052 + inten * 0.02,
        filter: biome.padFilter + inten * 500, choir: biome.choir,
        attack: barDur * 0.3, release: barDur * 0.45, send: 0.6, bus: bgmBus
      });
      /* 地下書庫の遠い鐘(4小節に1回) */
      if (biome.toll && bar % 4 === 0) {
        bell(midiHz(biome.root + 12), { when: t, dur: 3.2, vol: 0.10, ratio: 2.02, fmAmt: 1.0, send: 0.8, bus: bgmBus });
      }
    }

    /* --- 低音: 1・3拍目 + 高intensityでシンコペーション --- */
    if (inBar === 0 || inBar === 8) {
      tone({
        when: t, f: midiHz(chordRoot), type: 'sine', dur: beatDur * 1.7,
        vol: 0.16, attack: 0.01, send: 0.22, bus: bgmBus
      });
      tone({
        when: t, f: midiHz(chordRoot), type: 'triangle', dur: beatDur * 1.1,
        vol: 0.06, attack: 0.008, filter: 620, send: 0.18, bus: bgmBus
      });
    }
    if (inten > 0.55 && (inBar === 7 || inBar === 10)) {
      tone({
        when: t, f: midiHz(chordRoot + 7), type: 'sine', dur: beatDur * 0.8,
        vol: 0.11, attack: 0.008, send: 0.18, bus: bgmBus
      });
    }

    /* --- アルペジオ: intensity で密度が上がる --- */
    var arpEvery = inten < 0.3 ? 2 : 1;
    if (inBar % arpEvery === 0) {
      var idx = ARP_PATTERN[inBar];
      var m = ext[idx % ext.length] + biome.arpOct;
      if (biome.musicBox) {
        bell(midiHz(m), { when: t, dur: 1.3, vol: 0.055 + inten * 0.03, ratio: 3.01, fmAmt: 1.2, send: 0.55, bus: bgmBus });
      } else {
        pluck(midiHz(m), {
          when: t, dur: biome.perc === 'clock' ? 0.32 : 0.75,
          vol: 0.075 + inten * 0.035, type: biome.arpType,
          filter: biome.perc === 'clock' ? 2600 : 3400, send: 0.4, bus: bgmBus
        });
      }
      /* 高intensity: 1オクターブ上の星屑を重ねる */
      if (inten > 0.72 && inBar % 4 === 2) {
        bell(midiHz(m + 12), { when: t, dur: 0.9, vol: 0.035, ratio: 3.9, fmAmt: 1.4, send: 0.6, bus: bgmBus });
      }
    }

    /* --- 旋律モチーフ(2小節周期、穏やかな時ほど前に出る) --- */
    var deg = biome.motif[step % 32];
    if (deg >= 0 && bar % 2 === 0) {
      var mm = scaleMidi(biome, deg, biome.root + 24);
      var mvol = 0.085 * (1 - inten * 0.35);
      if (biome.musicBox || biome.toll) {
        bell(midiHz(mm), { when: t, dur: 1.6, vol: mvol, ratio: 2.76, fmAmt: 1.3, send: 0.6, bus: bgmBus });
      } else {
        pluck(midiHz(mm), { when: t, dur: 1.15, vol: mvol + 0.02, type: 'triangle', send: 0.5, bus: bgmBus });
      }
    }

    /* --- 打楽器レイヤー --- */
    if (biome.perc === 'clock') {
      /* 時計の刻みは常時(機械仕掛け書庫の心臓) */
      if (inBar % 2 === 0) {
        noise({ when: t, dur: 0.03, vol: inBar % 4 === 0 ? 0.075 : 0.04, type: 'bandpass', f: inBar % 4 === 0 ? 2100 : 2900, q: 4, send: 0.12, bus: bgmBus });
      }
    }
    if (inten > 0.22) {
      /* シェイカー/紙擦れ: 裏拍 */
      if (inBar % 4 === 2) {
        noise({ when: t, dur: 0.09, vol: 0.035 + inten * 0.03, type: 'highpass', f: 6800, attack: 0.02, send: 0.15, bus: bgmBus });
      }
      if (inten > 0.6 && inBar % 2 === 1) {
        noise({ when: t, dur: 0.05, vol: 0.02, type: 'highpass', f: 8200, attack: 0.012, send: 0.12, bus: bgmBus });
      }
    }
    if (inten > 0.45) {
      if (biome.perc === 'taiko') {
        if (inBar === 0 || inBar === 8 || (inten > 0.75 && (inBar === 6 || inBar === 14))) {
          thump(118, 44, 0.5, 0.30 + inten * 0.14, { when: t, send: 0.35, bus: bgmBus });
          noise({ when: t, dur: 0.12, vol: 0.07, type: 'lowpass', f: 900, f2: 300, send: 0.2, bus: bgmBus });
        }
      } else {
        /* 柔らかいキック + フレームドラム */
        if (inBar === 0 || inBar === 8) thump(132, 52, 0.34, 0.22 + inten * 0.1, { when: t, send: 0.2, bus: bgmBus });
        if (inBar === 4 || inBar === 12) {
          noise({ when: t, dur: 0.14, vol: 0.06 + inten * 0.04, type: 'bandpass', f: 1700, f2: 800, q: 1.2, send: 0.25, bus: bgmBus });
        }
      }
      /* 4小節目のフィル */
      if (inten > 0.8 && bar % 4 === 3 && inBar >= 12) {
        thump(150 - (inBar - 12) * 14, 58, 0.22, 0.16, { when: t, send: 0.25, bus: bgmBus });
      }
    }
  }

  function schedulerTick() {
    if (!ctx || !bgm.playing) return;
    var biome = BIOMES[bgm.biome];
    if (!biome) return;
    var stepDur = 60 / biome.bpm / 4;
    /* intensity を滑らかに追従させる */
    bgm.intensity += (bgm.targetIntensity - bgm.intensity) * 0.06;
    if (Math.abs(bgm.targetIntensity - bgm.intensity) < 0.002) bgm.intensity = bgm.targetIntensity;
    /* 大きく遅れたら(タブ復帰等)現在時刻へ追いつく */
    if (bgm.nextTime < ctx.currentTime - 0.25) bgm.nextTime = ctx.currentTime + 0.05;
    while (bgm.nextTime < ctx.currentTime + 0.14) {
      try { scheduleStep(bgm.step, bgm.nextTime); } catch (e) { /* 1ステップの失敗で止めない */ }
      bgm.step++;
      bgm.nextTime += stepDur;
    }
  }

  function fadeBgm(to, seconds) {
    if (!ctx || !bgmBus) return;
    var t = ctx.currentTime;
    try {
      bgmBus.gain.cancelScheduledValues(t);
      bgmBus.gain.setValueAtTime(Math.max(0.0001, bgmBus.gain.value), t);
      bgmBus.gain.exponentialRampToValueAtTime(Math.max(0.0001, to), t + seconds);
    } catch (e) { bgmBus.gain.value = to; }
  }

  function startBgm(biomeIndex, intensity) {
    try {
      var b = Math.round(clamp(biomeIndex != null ? biomeIndex : 0, 0, BIOMES.length - 1));
      var inten = clamp(intensity != null ? intensity : bgm.targetIntensity, 0, 1);
      if (!ctx) {                       // init 前: 要求を覚えて init 時に開始
        bgm.pending = { biome: b, intensity: inten };
        bgm.biome = b; bgm.targetIntensity = inten;
        return;
      }
      resume();
      if (bgm.playing && bgm.biome === b) {
        bgm.targetIntensity = inten;    // 同じバイオーム: 二重再生せず強度だけ更新
        return;
      }
      var switching = bgm.playing;
      bgm.biome = b;
      bgm.targetIntensity = inten;
      bgm.intensity = switching ? bgm.intensity : inten;
      bgm.step = 0;
      bgm.nextTime = ctx.currentTime + 0.07;
      bgm.playing = true;
      bgm.pending = null;
      /* 切替時は一度沈めてからフェードインして継ぎ目を隠す */
      if (switching && bgmBus) {
        var ft = ctx.currentTime;
        try {
          bgmBus.gain.cancelScheduledValues(ft);
          bgmBus.gain.setValueAtTime(Math.max(0.0001, bgmBus.gain.value), ft);
          bgmBus.gain.exponentialRampToValueAtTime(0.02, ft + 0.18);
          bgmBus.gain.exponentialRampToValueAtTime(BGM_LEVEL, ft + 0.85);
        } catch (e) { fadeBgm(BGM_LEVEL, 0.7); }
      } else {
        fadeBgm(BGM_LEVEL, 0.9);
      }
      if (!bgm.timer) bgm.timer = setInterval(schedulerTick, 27);
      schedulerTick();
    } catch (e) { /* noop */ }
  }

  function stopBgm() {
    try {
      bgm.pending = null;
      bgm.playing = false;
      if (bgm.timer) { clearInterval(bgm.timer); bgm.timer = null; }
      /* スケジュール済みの音(先読み分)もゲインで確実に止める */
      fadeBgm(0.0001, 0.22);
    } catch (e) { /* noop */ }
  }

  function setIntensity(v) {
    bgm.targetIntensity = clamp(v, 0, 1);
    if (bgm.pending) bgm.pending.intensity = bgm.targetIntensity;
  }

  /* ------------------------------------------------------------------ */
  /* ミュート / 音量                                                     */
  /* ------------------------------------------------------------------ */
  function applyMasterGain() {
    if (!ctx || !master) return;
    var target = muted ? 0 : volume;
    var t = ctx.currentTime;
    try {
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(target, t + 0.06);
    } catch (e) { master.gain.value = target; }
  }

  function setMuted(bool) {
    muted = !!bool;
    try {
      if (root.localStorage) root.localStorage.setItem('ea_muted', muted ? '1' : '0');
    } catch (e) { /* noop */ }
    applyMasterGain();
  }

  function isMuted() { return muted; }

  function setVolume(v) {
    volume = clamp(v, 0, 1);
    applyMasterGain();
  }

  return {
    init: init,
    resume: resume,
    sfx: sfx,
    startBgm: startBgm,
    stopBgm: stopBgm,
    setIntensity: setIntensity,
    setMuted: setMuted,
    isMuted: isMuted,
    setVolume: setVolume
  };
})();
