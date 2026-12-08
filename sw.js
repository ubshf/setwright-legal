
const cache = "satzwerk-shell-5016618b7cbb3822";
const files = ["./","./assets/index-CmkgMUQK.js","./assets/heic-to-LKm7R_a8.js","./assets/web-BHuRRrBE.js","./assets/web-Ci8NSAbX.js","./assets/web-DgywOqEk.js","./assets/web-DmusIYpI.js","./assets/index-DfuzRqyl.css","./assets/inter-cyrillic-ext-wght-normal-BOeWTOD4.woff2","./assets/inter-cyrillic-wght-normal-DqGufNeO.woff2","./assets/inter-greek-ext-wght-normal-DlzME5K_.woff2","./assets/inter-greek-wght-normal-CkhJZR-_.woff2","./assets/inter-latin-ext-wght-normal-DO1Apj_S.woff2","./assets/inter-latin-wght-normal-Dx4kXJAl.woff2","./assets/inter-vietnamese-wght-normal-CBcvBZtf.woff2","./manifest.webmanifest","./setwright-icon-192-v2.png","./setwright-icon-512-v2.png","./setwright-apple-touch-180-v2.png"];
self.addEventListener('install', event => event.waitUntil(caches.open(cache).then(store => store.addAll(files)).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys =>
  Promise.all(keys.filter(key => key.startsWith('satzwerk-shell-') && key !== cache).map(key => caches.delete(key)))
).then(() => self.clients.claim())));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    if (new URL(request.url).pathname !== new URL(self.registration.scope).pathname) return;
    event.respondWith(caches.open(cache).then(store => store.match('./')));
    return;
  }
  event.respondWith(caches.open(cache).then(store => store.match(request)).then(hit => hit || fetch(request)));
});
