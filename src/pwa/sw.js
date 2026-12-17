/* Samovy minihry — service worker (PWA, verze __VERSION__).
   Zdroj: src/pwa/sw.js; scripts/build.js do dist/sw.js doplní
   verzi, verzi assetů a precache seznam.
   Dvě cache: textová (index/manifest, verze aplikace) a assetová
   (obrázky/ikony, verze z otisku obsahu assetů). Aktualizace textu
   proto nepřestahuje obrázky; asset cache se mění, jen když se
   změní obrázky. Precache běží s omezenou souběžností (5), jeden
   chybějící soubor instalaci neshodí. Nic externího, žádná data. */
"use strict";

var CACHE_VERSION = "samovy-minihry-__VERSION__";
var ASSET_CACHE = "samovy-minihry-assets-__ASSET_VERSION__";
var APP_SHELL = __PRECACHE__;
var PRECACHE_CONCURRENCY = 5;

function isAsset(url) {
  return url.indexOf("./assets/") === 0 || url.indexOf("./icons/") === 0;
}
function precache(cache, urls) {
  var queue = urls.slice();
  function worker() {
    var url = queue.shift();
    if (!url) return Promise.resolve();
    return cache.match(url, { ignoreSearch: true }).then(function (hit) {
      if (hit) return null; /* už v cache: nestahovat znovu */
      return cache.add(url).catch(function () { return null; });
    }).then(worker);
  }
  var workers = [];
  for (var i = 0; i < PRECACHE_CONCURRENCY; i++) workers.push(worker());
  return Promise.all(workers);
}

self.addEventListener("install", function (event) {
  event.waitUntil(
    Promise.all([
      caches.open(CACHE_VERSION).then(function (cache) {
        return precache(cache, APP_SHELL.filter(function (u) {
          return !isAsset(u);
        }));
      }),
      caches.open(ASSET_CACHE).then(function (cache) {
        return precache(cache, APP_SHELL.filter(isAsset));
      })
    ]).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        return (key === CACHE_VERSION || key === ASSET_CACHE)
          ? null : caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;
  var url;
  try { url = new URL(request.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return; /* nic externího */

  if (request.mode === "navigate") {
    /* Stránka: nejdřív síť (čerstvá verze), offline z cache. */
    event.respondWith(
      fetch(request).then(function (response) {
        if (response && response.ok) {
          var copy = response.clone();
          caches.open(CACHE_VERSION).then(function (cache) {
            cache.put("./index.html", copy);
          });
        }
        return response;
      }).catch(function () {
        return caches.match("./index.html", { ignoreSearch: true });
      })
    );
    return;
  }

  /* Obrázky/ikony z asset cache, zbytek z textové; jinak síť
     a odpověď se docachuje pro offline. */
  var asset = /\/(assets|icons)\//.test(url.pathname);
  var cacheName = asset ? ASSET_CACHE : CACHE_VERSION;
  event.respondWith(
    caches.open(cacheName).then(function (cache) {
      return cache.match(request, { ignoreSearch: true })
        .then(function (cached) {
          if (cached) return cached;
          return fetch(request).then(function (response) {
            if (response && response.ok) cache.put(request, response.clone());
            return response;
          });
        });
    })
  );
});
