
const cache = "satzwerk-shell-9a79131618c41fba";
const build = "2026-12-09-workout10";
const files = ["./","./assets/index-DU5YGUx4.js","./assets/heic-to-CxpsIVLa.js","./assets/web-B9I5OVja.js","./assets/web-BWiJ4DTU.js","./assets/web-CRnjX8o2.js","./assets/web-Dopu5htV.js","./assets/index-B21BQSPD.css","./app-update-v3.css","./app-update-v3.js","./editor-interactions-v1.css","./editor-interactions-v1.js","./editor-polish-v1.css","./hotfix.css","./i18n-complete-v1.js","./manifest.webmanifest","./privacy-en.html","./privacy.html","./setwright.svg","./stats-dropdown-v1.css","./terms-en.html","./terms.html","./ui-polish.css","./version.json"];
self.addEventListener('install', event => event.waitUntil(caches.open(cache).then(store =>
  store.addAll(files.map(file => new Request(file, { cache: 'reload' })))
)));
self.addEventListener('message', event => {
  if (event.data?.type === 'GET_BUILD') event.ports?.[0]?.postMessage({ build });
  if (event.data?.type === 'ACTIVATE_UPDATE') self.skipWaiting();
});
self.addEventListener('activate', event => event.waitUntil((async () => {
  await Promise.all((await caches.keys())
    .filter(key => key.startsWith('satzwerk-shell-') && key !== cache)
    .map(key => caches.delete(key)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (new URL(request.url).pathname.endsWith('/version.json')) {
    event.respondWith(fetch(request, { cache: 'no-store' }));
    return;
  }
  if (request.mode === 'navigate') {
    if (new URL(request.url).pathname !== new URL(self.registration.scope).pathname) return;
    event.respondWith(caches.open(cache).then(store => store.match('./')).then(hit => hit || fetch(request)));
    return;
  }
  event.respondWith(caches.open(cache).then(store => store.match(request)).then(hit => hit || fetch(request)));
});
