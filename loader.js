// loader.js - 無限回廊アーカイブ / Endless Archive
// GRAVITY側の index.html はこのファイルだけを読む。本体はGitHub Pages側で更新できる。
(function () {
  var baseURL = document.currentScript.src.replace(/[^/]*$/, '');
  window.EA_BASE = baseURL;
  var styles = ['style.css'];
  var scripts = ['js/data.js', 'js/audio.js', 'js/art.js', 'js/game.js'];
  styles.forEach(function (href) {
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = baseURL + href + '?v=' + Date.now();
    document.head.appendChild(link);
  });
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = baseURL + src + '?v=' + Date.now();
      s.onload = resolve;
      s.onerror = function () { reject(new Error('Failed to load: ' + src)); };
      document.head.appendChild(s);
    });
  }
  (async function init() {
    try {
      for (var i = 0; i < scripts.length; i++) await loadScript(scripts[i]);
      if (typeof window.startGame === 'function') window.startGame();
    } catch (e) {
      console.error(e);
      var top = (window.innerHeight >= 812 ? 98 : 74) + 24;
      document.getElementById('app').innerHTML =
        '<p style="color:#f3d27a;text-align:center;margin-top:' + top + 'px;font-family:serif">アーカイブの扉が開きませんでした。<br>通信環境を確認して、もう一度開いてください。</p>';
    }
  })();
})();
