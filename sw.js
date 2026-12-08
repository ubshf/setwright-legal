
const cache = "satzwerk-shell-f7f6751ce753bceb";
const build = "2026-12-08-workout3";
const files = ["./","./assets/index-nLVBZseB.js","./assets/heic-to-BCESznxy.js","./assets/web-Ckp7ahsi.js","./assets/web-CxkbdHlq.js","./assets/web-DTgmSFzJ.js","./assets/web-gfhM0SaT.js","./assets/index-DppqOL0_.css","./assets/inter-cyrillic-ext-wght-normal-BOeWTOD4.woff2","./assets/inter-cyrillic-wght-normal-DqGufNeO.woff2","./assets/inter-greek-ext-wght-normal-DlzME5K_.woff2","./assets/inter-greek-wght-normal-CkhJZR-_.woff2","./assets/inter-latin-ext-wght-normal-DO1Apj_S.woff2","./assets/inter-latin-wght-normal-Dx4kXJAl.woff2","./assets/inter-vietnamese-wght-normal-CBcvBZtf.woff2","./app-update-v3.css","./app-update-v3.js","./apple-touch-icon.png","./editor-interactions-v1.css","./editor-interactions-v1.js","./editor-polish-v1.css","./hotfix.css","./i18n-complete-v1.js","./icon-192.png","./icon-512.png","./manifest.webmanifest","./privacy-en.html","./privacy.html","./setwright-apple-touch-180-v2.png","./setwright-apple-touch-180.png","./setwright-icon-192-v2.png","./setwright-icon-192.png","./setwright-icon-512-v2.png","./setwright-icon-512.png","./stats-dropdown-v1.css","./terms-en.html","./terms.html","./ui-polish.css","./version.json"];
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
