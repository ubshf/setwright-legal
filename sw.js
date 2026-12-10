
const cache = "satzwerk-shell-workout-editor-dropset-ui3";
const build = "2026-12-10-workout-editor-dropset-ui3";
const files = ["./","./assets/index-workout17.js","./assets/heic-to-QThle6kS.js","./assets/web-Bv7ew3sn.js","./assets/web-CsZm5kQ0.js","./assets/web-DdII4VXi.js","./assets/web-YJ3fPb9Y.js","./assets/index-7Eyyy03Q.css","./app-update-v3.css","./app-update-v3.js","./editor-interactions-v1.css","./editor-interactions-v1.js","./editor-polish-v1.css","./hotfix.css","./i18n-complete-v1.js","./manifest.webmanifest","./privacy-en.html","./privacy.html","./setwright.svg","./setwright-artwork.png","./stats-dropdown-v1.css","./terms-en.html","./terms.html","./ui-polish.css","./version.json","./app-shell.css","./social-preview.css","./social-preview.js","./felix-test.css","./plan-edit-sheet.css","./plan-edit-sheet.js"];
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
