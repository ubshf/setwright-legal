
const cache = "satzwerk-shell-873ee078cd155d2b";
const files = ["./","./assets/index-CmkgMUQK.js","./assets/heic-to-LKm7R_a8.js","./assets/web-BHuRRrBE.js","./assets/web-Ci8NSAbX.js","./assets/web-DgywOqEk.js","./assets/web-DmusIYpI.js","./assets/index-DfuzRqyl.css","./assets/inter-cyrillic-ext-wght-normal-BOeWTOD4.woff2","./assets/inter-cyrillic-wght-normal-DqGufNeO.woff2","./assets/inter-greek-ext-wght-normal-DlzME5K_.woff2","./assets/inter-greek-wght-normal-CkhJZR-_.woff2","./assets/inter-latin-ext-wght-normal-DO1Apj_S.woff2","./assets/inter-latin-wght-normal-Dx4kXJAl.woff2","./assets/inter-vietnamese-wght-normal-CBcvBZtf.woff2","./apple-touch-icon.png","./hotfix.css","./icon-192.png","./icon-512.png","./manifest.webmanifest","./privacy-en.html","./privacy.html","./setwright-apple-touch-180-v2.png","./setwright-apple-touch-180.png","./setwright-icon-192-v2.png","./setwright-icon-192.png","./setwright-icon-512-v2.png","./setwright-icon-512.png","./terms-en.html","./terms.html"];
self.addEventListener('install', event => event.waitUntil(caches.open(cache).then(store =>
  store.addAll(files.map(file => new Request(file, { cache: 'reload' })))
).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil((async () => {
  const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  await Promise.all((await caches.keys())
    .filter(key => key.startsWith('satzwerk-shell-') && key !== cache)
    .map(key => caches.delete(key)));
  await self.clients.claim();
  await Promise.all(clients.map(client => {
    const url = new URL(client.url);
    if (url.origin !== self.location.origin || url.pathname !== new URL(self.registration.scope).pathname || url.search || url.hash) return null;
    return client.navigate(client.url).catch(() => null);
  }));
})()));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    if (new URL(request.url).pathname !== new URL(self.registration.scope).pathname) return;
    event.respondWith(caches.open(cache).then(store => store.match('./')).then(hit => hit || fetch(request)));
    return;
  }
  event.respondWith(caches.open(cache).then(store => store.match(request)).then(hit => hit || fetch(request)));
});
