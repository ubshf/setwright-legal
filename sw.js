
const cache = "satzwerk-shell-4a915252e041772d";
const files = ["./","./assets/index-C3d85f2u.js","./assets/heic-to-Cgb8Kz8K.js","./assets/web--UR5dU_O.js","./assets/web-BC7XSnwr.js","./assets/web-CRO7t9hm.js","./assets/web-Dlyi1ySs.js","./assets/index-DZbGX8FQ.css","./assets/inter-cyrillic-ext-wght-normal-BOeWTOD4.woff2","./assets/inter-cyrillic-wght-normal-DqGufNeO.woff2","./assets/inter-greek-ext-wght-normal-DlzME5K_.woff2","./assets/inter-greek-wght-normal-CkhJZR-_.woff2","./assets/inter-latin-ext-wght-normal-DO1Apj_S.woff2","./assets/inter-latin-wght-normal-Dx4kXJAl.woff2","./assets/inter-vietnamese-wght-normal-CBcvBZtf.woff2","./manifest.webmanifest","./setwright-icon-192.png","./setwright-icon-512.png","./setwright-apple-touch-180.png"];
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
