const cache = "satzwerk-shell-v12-signupfix-20261208";
const files = ["./","./i18n-complete-v1.js","./editor-interactions-v1.js","./stats-dropdown-v1.css","./editor-interactions-v1.css","./editor-polish-v1.css","./ui-polish.css","./app-update-v3.js","./app-update-v3.css","./version.json","./hotfix.css","./assets/index-CnaV0Jal.js","./assets/heic-to-DTCr5sRm.js","./assets/web-B6e5Rtvk.js","./assets/web-C8odOV5m.js","./assets/web-CLJduLI0.js","./assets/web-CWkXvvK2.js","./assets/index-BAQJnVMO.css","./assets/inter-cyrillic-ext-wght-normal-BOeWTOD4.woff2","./assets/inter-cyrillic-wght-normal-DqGufNeO.woff2","./assets/inter-greek-ext-wght-normal-DlzME5K_.woff2","./assets/inter-greek-wght-normal-CkhJZR-_.woff2","./assets/inter-latin-ext-wght-normal-DO1Apj_S.woff2","./assets/inter-latin-wght-normal-Dx4kXJAl.woff2","./assets/inter-vietnamese-wght-normal-CBcvBZtf.woff2","./manifest.webmanifest","./setwright-apple-touch-180-v2.png","./setwright-icon-192-v2.png","./setwright-icon-512-v2.png","./assets/heic-to-CHn6vJlq.js","./assets/web-CrAosw1q.js","./assets/web-DLyGSSyW.js","./assets/web-HXish7Vs.js","./assets/web-rdq87ix2.js","./assets/heic-to-BuujcIQX.js","./assets/web-8PmCt3nH.js","./assets/web-C4AT2GEs.js","./assets/web-DUNIyIky.js","./assets/web-DcVbfJvq.js"];
self.addEventListener("install", event => event.waitUntil(caches.open(cache).then(store => store.addAll(files.map(file => new Request(file, { cache: "reload" }))))));
self.addEventListener("message", event => {
  if (event.data?.type === "ACTIVATE_UPDATE") self.skipWaiting();
});
self.addEventListener("activate", event => event.waitUntil(caches.keys().then(keys =>
  Promise.all(keys.filter(key => key.startsWith("satzwerk-shell-") && key !== cache).map(key => caches.delete(key)))
).then(() => self.clients.claim())));
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  if (new URL(request.url).pathname.endsWith("/version.json")) {
    event.respondWith(fetch(request, { cache: "no-store" }));
    return;
  }
  if (request.mode === "navigate") {
    if (new URL(request.url).pathname !== new URL(self.registration.scope).pathname) return;
    event.respondWith(caches.open(cache).then(store => store.match("./")));
    return;
  }
  event.respondWith(caches.open(cache).then(store => store.match(request)).then(hit => hit || fetch(request)));
});