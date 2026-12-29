/* Business : ouverture hors ligne. Réseau d'abord (3 s), sinon la copie gardée. */
var CACHE = "business-v6";
var CORE = ["./", "manifest.webmanifest", "apple-touch-icon.png", "icon-192.png", "icon-512.png", "billets.jpg"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  /* ne supprime que ses propres anciennes copies : les autres apps du même site gardent les leurs */
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.map(function (k) { if (k.indexOf("business-") === 0 && k !== CACHE) return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request, u = new URL(req.url);
  if (req.method !== "GET") return;
  if (u.origin !== location.origin && u.hostname !== "fonts.googleapis.com" && u.hostname !== "fonts.gstatic.com") return;
  var page = req.mode === "navigate", key = page ? "./" : req;
  var net = fetch(req).then(function (r) {
    if (r.ok || r.type === "opaque") { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put(key, cp); }); }
    return r;
  });
  var copie = function () { return caches.open(CACHE).then(function (c) { return c.match(key); }); };
  e.respondWith(page
    ? Promise.race([net, new Promise(function (_, ko) { setTimeout(ko, 3000); })]).catch(function () { return copie().then(function (r) { return r || net; }); })
    : copie().then(function (r) { if (r) { net.catch(function () {}); return r; } return net; }));
});
