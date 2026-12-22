// LH as an installed web app (iPhone "Add to Home Screen", Android "Install"): works offline after the first visit.
// The app files are stored on the first visit; pictures are stored as they are shown.
// VERSION changes on every publish (tools/publish_web.py), so phones pick up the new files.
var VERSION = '20261222-192316';
var CACHE = 'lh-' + VERSION;
var CORE = ["./", "index.html", "manifest.json", "icon-180.png", "icon-192.png", "icon-512.png", "css/app.css", "data/ar.js", "data/ar_23.js", "data/ar_f.js", "data/ar_gloss.js", "data/ar_gloss_n.js", "data/ar_n1.js", "data/ar_n2.js", "data/ar_n3.js", "data/ar_s1.js", "data/ar_s2.js", "data/ar_s3.js", "data/ar_u1.js", "data/ar_u2.js", "data/ar_v1.js", "data/ar_v2.js", "data/ar_w1.js", "data/ar_x.js", "data/ar_y.js", "data/ar_zm.js", "data/ar_zs1.js", "data/ar_zs2.js", "data/ar_zw.js", "data/concepts.js", "data/concepts_23.js", "data/concepts_f.js", "data/concepts_n1.js", "data/concepts_n2.js", "data/concepts_n3.js", "data/concepts_s1.js", "data/concepts_s2.js", "data/concepts_s3.js", "data/concepts_u1.js", "data/concepts_u2.js", "data/concepts_v1.js", "data/concepts_v2.js", "data/concepts_w1.js", "data/concepts_x.js", "data/concepts_y.js", "data/concepts_z.js", "data/concepts_z2.js", "data/concepts_z3.js", "data/concepts_z4.js", "data/de.js", "data/de_23.js", "data/de_f.js", "data/de_gloss.js", "data/de_gloss_n.js", "data/de_n1.js", "data/de_n2.js", "data/de_n3.js", "data/de_s1.js", "data/de_s2.js", "data/de_s3.js", "data/de_u1.js", "data/de_u2.js", "data/de_v1.js", "data/de_v2.js", "data/de_x.js", "data/de_y.js", "data/de_zm.js", "data/de_zs1.js", "data/de_zs2.js", "data/de_zw.js", "data/dialogues.js", "data/el.js", "data/el_23.js", "data/el_f.js", "data/el_gloss.js", "data/el_gloss_n.js", "data/el_n1.js", "data/el_n2.js", "data/el_n3.js", "data/el_s1.js", "data/el_s2.js", "data/el_s3.js", "data/el_u1.js", "data/el_u2.js", "data/el_v1.js", "data/el_v2.js", "data/el_x.js", "data/el_y.js", "data/el_zm.js", "data/el_zs1.js", "data/el_zs2.js", "data/el_zw.js", "data/en.js", "data/en_23.js", "data/en_f.js", "data/en_gloss.js", "data/en_gloss_n.js", "data/en_n1.js", "data/en_n2.js", "data/en_n3.js", "data/en_s1.js", "data/en_s2.js", "data/en_s3.js", "data/en_stories.js", "data/en_u1.js", "data/en_u2.js", "data/en_v1.js", "data/en_v2.js", "data/en_w1.js", "data/en_x.js", "data/en_y.js", "data/en_zm.js", "data/en_zs1.js", "data/en_zs2.js", "data/en_zw.js", "data/es.js", "data/es_23.js", "data/es_f.js", "data/es_gloss.js", "data/es_gloss_n.js", "data/es_n1.js", "data/es_n2.js", "data/es_n3.js", "data/es_s1.js", "data/es_s2.js", "data/es_s3.js", "data/es_u1.js", "data/es_u2.js", "data/es_v1.js", "data/es_v2.js", "data/es_w1.js", "data/es_x.js", "data/es_y.js", "data/es_zm.js", "data/es_zs1.js", "data/es_zs2.js", "data/es_zw.js", "data/fr.js", "data/fr_23.js", "data/fr_f.js", "data/fr_gloss.js", "data/fr_gloss_n.js", "data/fr_n1.js", "data/fr_n2.js", "data/fr_n3.js", "data/fr_s1.js", "data/fr_s2.js", "data/fr_s3.js", "data/fr_u1.js", "data/fr_u2.js", "data/fr_v1.js", "data/fr_v2.js", "data/fr_x.js", "data/fr_y.js", "data/fr_zm.js", "data/fr_zs1.js", "data/fr_zs2.js", "data/fr_zw.js", "data/it.js", "data/it_23.js", "data/it_f.js", "data/it_gloss.js", "data/it_gloss_n.js", "data/it_n1.js", "data/it_n2.js", "data/it_n3.js", "data/it_s1.js", "data/it_s2.js", "data/it_s3.js", "data/it_u1.js", "data/it_u2.js", "data/it_v1.js", "data/it_v2.js", "data/it_x.js", "data/it_y.js", "data/it_zm.js", "data/it_zs1.js", "data/it_zs2.js", "data/it_zw.js", "data/ma.js", "data/ma_23.js", "data/ma_f.js", "data/ma_gloss.js", "data/ma_gloss_n.js", "data/ma_n1.js", "data/ma_n2.js", "data/ma_n3.js", "data/ma_s1.js", "data/ma_s2.js", "data/ma_s3.js", "data/ma_u1.js", "data/ma_u2.js", "data/ma_v1.js", "data/ma_v2.js", "data/ma_x.js", "data/ma_y.js", "data/ma_zm.js", "data/ma_zs1.js", "data/ma_zs2.js", "data/ma_zw.js", "data/pt.js", "data/pt_23.js", "data/pt_f.js", "data/pt_gloss.js", "data/pt_gloss_n.js", "data/pt_n1.js", "data/pt_n2.js", "data/pt_n3.js", "data/pt_s1.js", "data/pt_s2.js", "data/pt_s3.js", "data/pt_u1.js", "data/pt_u2.js", "data/pt_v1.js", "data/pt_v2.js", "data/pt_x.js", "data/pt_y.js", "data/pt_zm.js", "data/pt_zs1.js", "data/pt_zs2.js", "data/pt_zw.js", "data/ru.js", "data/ru_23.js", "data/ru_f.js", "data/ru_gloss.js", "data/ru_gloss_n.js", "data/ru_n1.js", "data/ru_n2.js", "data/ru_n3.js", "data/ru_s1.js", "data/ru_s2.js", "data/ru_s3.js", "data/ru_u1.js", "data/ru_u2.js", "data/ru_v1.js", "data/ru_v2.js", "data/ru_x.js", "data/ru_y.js", "data/ru_zm.js", "data/ru_zs1.js", "data/ru_zs2.js", "data/ru_zw.js", "data/sounds.js", "data/stories_tx.js", "data/tr.js", "data/tr_23.js", "data/tr_f.js", "data/tr_gloss.js", "data/tr_gloss_n.js", "data/tr_n1.js", "data/tr_n2.js", "data/tr_n3.js", "data/tr_s1.js", "data/tr_s2.js", "data/tr_s3.js", "data/tr_u1.js", "data/tr_u2.js", "data/tr_v1.js", "data/tr_v2.js", "data/tr_w1.js", "data/tr_x.js", "data/tr_y.js", "data/tr_zm.js", "data/tr_zs1.js", "data/tr_zs2.js", "data/tr_zw.js", "js/app.js", "js/emoji.js", "js/listen.js", "js/speech.js", "js/store.js"]; // filled in by tools/publish_web.py

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('lh-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// the app itself (page, code, words): newest from the internet when there is a connection (so every fix arrives
// at once), the stored copy when offline. Pictures never change: stored copy first.
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  var pic = /\/img\//.test(url.pathname);
  e.respondWith(caches.open(CACHE).then(function (c) {
    if (pic) return c.match(e.request, { ignoreSearch: true }).then(function (hit) {
      return hit || fetch(e.request).then(function (r) { if (r && r.ok) c.put(e.request, r.clone()); return r; });
    });
    return fetch(e.request, { cache: 'no-cache' }).then(function (r) {
      if (r && r.ok) c.put(e.request, r.clone());
      return r;
    }).catch(function () { return c.match(e.request, { ignoreSearch: true }); });
  }));
});
