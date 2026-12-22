/* CineStream: telefondan Samsung TV'ye liste gönderme sayfası (onaylı taslak "Telefon — liste bilgilerini gönder").
 * Adres: <bu sayfa>#c=KOD&s=GİZLİ&k=TV_AÇIK_ANAHTARI (QR). # kısmı hiçbir sunucuya gitmez; okununca adresten silinir.
 * Bilgiler TV'nin açık anahtarıyla (ECDH P-256 + AES-GCM) burada şifrelenir; sunucu düz metni görmez.
 * Adres elle açıldıysa kod yazılır, açık anahtar sunucudan alınır (deneme sınırı sunucuda). */
(function () {
  'use strict';
  var API = 'https://rxovmrezaytcnqosyqgq.supabase.co/rest/v1/rpc/';
  var KEY = 'sb_publishable_P0XY6DTgWRF7mIq5OHkVXQ_6OFAL2n7'; // herkese açık anahtar; tablolara erişemez

  var T = {
    tr: {
      eyebrow: 'SAMSUNG TV\'NE GÖNDER', title: 'Listeni TV\'ne ekle', tvCode: 'TV kodu', tvFound: 'TV bulundu',
      enterCode: 'TV ekranındaki 6 karakterli kod', connect: 'Bağlan', tabM3u: 'M3U adresi',
      host: 'Sunucu adresi', hostPh: 'http://sunucu.com:8080', user: 'Kullanıcı adı', userPh: 'Kullanıcı adın',
      pass: 'Şifre', passPh: 'Şifren', m3u: 'M3U adresi', epg: 'EPG adresi (isteğe bağlı)',
      name: 'Liste adı (isteğe bağlı)', namePh: 'Ör. Evdeki liste', send: 'TV\'ye gönder', sending: 'Gönderiliyor…',
      sent: 'Gönderildi ✓ TV ekranına bakabilirsin; liste orada açılıyor.',
      privacy: 'Bilgiler şifreli gönderilir. TV aldığı anda sunucudan silinir, alınmazsa 10 dakika sonra kendiliğinden silinir.',
      notFound: 'Bu kod bulunamadı ya da süresi doldu. TV\'deki yeni kodu kullan.',
      expired: 'Kodun süresi doldu. TV\'de "Yeni kod"a basıp QR\'ı yeniden okut.',
      tooMany: 'Çok fazla deneme yapıldı. 10 dakika sonra tekrar dene.',
      failed: 'Gönderilemedi. İnternet bağlantını kontrol edip tekrar dene.',
      needXtream: 'Sunucu adresini (http:// ile) ve kullanıcı adını yaz.', needM3u: 'M3U adresini http:// ya da https:// ile yaz.',
      noCrypto: 'Bu tarayıcı şifrelemeyi desteklemiyor. Telefonun güncel tarayıcısıyla (Chrome, Safari) aç.'
    },
    en: {
      eyebrow: 'SEND TO YOUR SAMSUNG TV', title: 'Add your playlist to your TV', tvCode: 'TV code', tvFound: 'TV found',
      enterCode: 'The 6-character code on your TV screen', connect: 'Connect', tabM3u: 'M3U URL',
      host: 'Server URL', hostPh: 'http://server.com:8080', user: 'Username', userPh: 'Your username',
      pass: 'Password', passPh: 'Your password', m3u: 'M3U URL', epg: 'EPG URL (optional)',
      name: 'Playlist name (optional)', namePh: 'e.g. Home playlist', send: 'Send to TV', sending: 'Sending…',
      sent: 'Sent ✓ Check your TV; the playlist is opening there.',
      privacy: 'Your details are encrypted. They are deleted from the server as soon as the TV receives them, or automatically after 10 minutes.',
      notFound: 'This code was not found or has expired. Use the new code on your TV.',
      expired: 'The code has expired. Press "New code" on the TV and scan the QR again.',
      tooMany: 'Too many attempts. Try again in 10 minutes.',
      failed: 'Could not send. Check your internet connection and try again.',
      needXtream: 'Enter the server URL (with http://) and your username.', needM3u: 'Enter the M3U URL starting with http:// or https://.',
      noCrypto: 'This browser does not support encryption. Open the page in an up-to-date browser (Chrome, Safari).'
    }
  };
  var S = T[/^tr/i.test(navigator.language || 'tr') ? 'tr' : 'en'];
  var $ = function (id) { return document.getElementById(id); };
  document.documentElement.lang = S === T.tr ? 'tr' : 'en';
  Array.prototype.forEach.call(document.querySelectorAll('[data-t]'), function (e) { e.textContent = S[e.getAttribute('data-t')]; });
  Array.prototype.forEach.call(document.querySelectorAll('[data-ph]'), function (e) { e.placeholder = S[e.getAttribute('data-ph')]; });

  function b64u(bytes) { var s = ''; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function fromB64u(s) { s = String(s).replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function showErr(t) { $('err').textContent = t || ''; $('err').hidden = !t; }
  function fmt(c) { return c.slice(0, 3) + ' ' + c.slice(3); }

  function rpc(name, args) {
    return fetch(API + name, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(args), referrerPolicy: 'no-referrer' })
      .then(function (r) {
        return r.json().catch(function () { return null; }).then(function (j) {
          if (!r.ok) { var e = new Error((j && j.message) || ('http ' + r.status)); throw e; }
          return j;
        });
      });
  }
  function errText(e) { return e && /too_many/.test(e.message) ? S.tooMany : S.failed; }

  // QR'dan gelen bilgiler; adresten hemen silinir (geçmişte ve ekran görüntüsünde gizli değer kalmasın).
  var hash = {};
  location.hash.replace(/^#/, '').split('&').forEach(function (kv) { var i = kv.indexOf('='); if (i > 0) hash[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); });
  if (location.hash) try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* yok */ }

  var code = null, secret = hash.s || null, pubB64 = null, mode = 'xtream';
  var CHARS = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/;

  if (!window.crypto || !crypto.subtle || !window.TextEncoder) { showErr(S.noCrypto); return; }

  function connect(c, sec) {
    showErr('');
    return rpc('qr_lookup', { p_code: c, p_secret: sec || null }).then(function (r) {
      var row = r && r[0];
      if (!row || !row.found) { showErr(S.notFound); $('codeForm').hidden = false; $('tvBox').hidden = true; $('f').hidden = true; return; }
      code = c;
      // QR'daki açık anahtar sunucudakinden önceliklidir (sunucu anahtarı değiştiremesin).
      pubB64 = (sec && hash.k) ? hash.k : row.pubkey;
      $('codeForm').hidden = true;
      $('tvCode').textContent = fmt(c); $('tvState').textContent = S.tvFound; $('tvBox').hidden = false;
      $('f').hidden = false;
    }).catch(function (e) { showErr(errText(e)); $('codeForm').hidden = false; });
  }

  var initial = String(hash.c || '').toUpperCase();
  if (CHARS.test(initial)) connect(initial, secret);
  else { $('codeForm').hidden = false; $('codeIn').focus(); }

  $('codeForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var c = $('codeIn').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!CHARS.test(c)) { showErr(S.notFound); return; }
    secret = null; connect(c, null);
  });

  function setMode(m) {
    mode = m;
    $('tabX').classList.toggle('on', m === 'xtream'); $('tabX').setAttribute('aria-selected', String(m === 'xtream'));
    $('tabM').classList.toggle('on', m === 'm3u'); $('tabM').setAttribute('aria-selected', String(m === 'm3u'));
    $('xFields').hidden = m !== 'xtream'; $('mFields').hidden = m !== 'm3u';
  }
  $('tabX').addEventListener('click', function () { setMode('xtream'); });
  $('tabM').addEventListener('click', function () { setMode('m3u'); });

  function encrypt(obj) {
    var curve = { name: 'ECDH', namedCurve: 'P-256' }, tvPub, eph;
    return crypto.subtle.importKey('raw', fromB64u(pubB64), curve, false, []).then(function (k) {
      tvPub = k; return crypto.subtle.generateKey(curve, true, ['deriveKey']);
    }).then(function (k) {
      eph = k; return crypto.subtle.deriveKey({ name: 'ECDH', public: tvPub }, eph.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
    }).then(function (aes) {
      var iv = crypto.getRandomValues(new Uint8Array(12));
      return Promise.all([crypto.subtle.exportKey('raw', eph.publicKey),
        crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, aes, new TextEncoder().encode(JSON.stringify(obj))), iv]);
    }).then(function (r) {
      return JSON.stringify({ v: 1, epk: b64u(new Uint8Array(r[0])), iv: b64u(r[2]), ct: b64u(new Uint8Array(r[1])) });
    });
  }

  $('f').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!code || !pubB64) return;
    var f = $('f').elements, v = function (n) { return String(f[n].value || '').trim(); }, data;
    var url = /^https?:\/\/\S+$/i;
    if (mode === 'xtream') {
      if (!url.test(v('host')) || !v('user')) { showErr(S.needXtream); return; }
      data = { kind: 'xtream', host: v('host'), user: v('user'), pass: v('pass'), name: v('name') };
    } else {
      if (!url.test(v('url'))) { showErr(S.needM3u); return; }
      data = { kind: 'm3u', url: v('url'), epg: url.test(v('epg')) ? v('epg') : '', name: v('name') };
    }
    showErr('');
    var btn = $('send'); btn.disabled = true; btn.textContent = S.sending;
    encrypt(data).then(function (payload) {
      return rpc('qr_send', { p_code: code, p_secret: secret, p_payload: payload });
    }).then(function (ok) {
      if (ok !== true) { showErr(S.expired); btn.disabled = false; btn.textContent = S.send; return; }
      $('f').hidden = true; $('done').hidden = false;
      Array.prototype.forEach.call($('f').querySelectorAll('input'), function (i) { i.value = ''; });
    }).catch(function (err) { showErr(errText(err)); btn.disabled = false; btn.textContent = S.send; });
  });
})();
