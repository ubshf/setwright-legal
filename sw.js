
const cache = "satzwerk-shell-3ec65b64345fe13f";
const build = "2026-12-08-workout8";
const files = ["./","./assets/index-DQpGwRBx.js","./assets/heic-to-BqhFS6Ae.js","./assets/web-BfkPzX9s.js","./assets/web-Bkt99sz0.js","./assets/web-WTb3XXTS.js","./assets/web-ru5Vvc-e.js","./assets/index-BwIaOHKy.css","./app-update-v3.css","./app-update-v3.js","./apple-touch-icon.png","./editor-interactions-v1.css","./editor-interactions-v1.js","./editor-polish-v1.css","./hotfix.css","./i18n-complete-v1.js","./icon-192.png","./icon-512.png","./manifest.webmanifest","./privacy-en.html","./privacy.html","./setwright-apple-touch-180-v2.png","./setwright-icon-192-v2.png","./setwright-icon-512-v2.png","./stats-dropdown-v1.css","./terms-en.html","./terms.html","./ui-polish.css","./version.json"];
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
