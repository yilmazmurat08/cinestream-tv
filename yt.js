/* Samsung/LG TV için YouTube fragman sayfası: TV uygulaması file:// adresinden çalıştığından YouTube gömülü
 * oynatıcıyı reddedebiliyor; sayfa buradan (https) açılır, durum TV'ye postMessage ile bildirilir. */
(function () {
  function up(m) { try { parent.postMessage(JSON.stringify(m), '*'); } catch (e) { /* yok */ } }
  var v = (new URLSearchParams(location.search).get('v') || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 20);
  if (!v) { up({ cs: 'error', v: -2 }); return; }
  window.onYouTubeIframeAPIReady = function () {
    new YT.Player('p', { width: '100%', height: '100%', videoId: v,
      playerVars: { autoplay: 1, controls: 0, playsinline: 1, rel: 0, modestbranding: 1, iv_load_policy: 3, fs: 0, disablekb: 1, origin: location.origin },
      events: {
        onReady: function (e) { e.target.playVideo(); },
        onStateChange: function (e) { up({ cs: 'state', v: e.data }); },
        onError: function (e) { up({ cs: 'error', v: e.data }); }
      } });
  };
  var s = document.createElement('script');
  s.src = 'https://www.youtube.com/iframe_api';
  s.onerror = function () { up({ cs: 'error', v: -1 }); };
  document.head.appendChild(s);
})();
