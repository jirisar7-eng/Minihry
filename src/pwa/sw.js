/* Samovy minihry — service worker (PWA, verze __VERSION__).
   Zdroj: src/pwa/sw.js; scripts/build.js do dist/sw.js doplní
   verzi a precache seznam všech souborů aplikace.
   Cachuje jen vlastní soubory aplikace pro offline hraní.
   Žádné externí požadavky, žádný sběr dat. Při nové verzi se
   změní CACHE_VERSION a stará cache se při aktivaci smaže. */
"use strict";

var CACHE_VERSION = "samovy-minihry-__VERSION__";
var APP_SHELL = __PRECACHE__;

self.addEventListener("install", function (event) {
  /* Odolný precache: každý soubor zvlášť. Jeden chybějící soubor
     (404, výpadek) nesmí shodit instalaci celého service workeru —
     co se nepovede teď, docachuje se při prvním použití (fetch). */
  event.waitUntil(
    caches.open(CACHE_VERSION).then(function (cache) {
      return Promise.all(APP_SHELL.map(function (url) {
        return cache.add(url).catch(function () { return null; });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        return key === CACHE_VERSION ? null : caches.delete(key);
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
        var copy = response.clone();
        caches.open(CACHE_VERSION).then(function (cache) {
          cache.put("./index.html", copy);
        });
        return response;
      }).catch(function () {
        return caches.match("./index.html", { ignoreSearch: true });
      })
    );
    return;
  }

  /* Soubory aplikace (obrázky, ikony, manifest): nejdřív cache,
     jinak síť a odpověď se docachuje pro offline. */
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(function (cached) {
      if (cached) return cached;
      return fetch(request).then(function (response) {
        if (response && response.ok) {
          var copy = response.clone();
          caches.open(CACHE_VERSION).then(function (cache) {
            cache.put(request, copy);
          });
        }
        return response;
      });
    })
  );
});
