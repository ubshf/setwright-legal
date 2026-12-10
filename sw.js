
const cache = "satzwerk-shell-plan-management1";
const build = "2026-12-10-plan-management1";
const files = ["./","./assets/index-workout17.js","./assets/heic-to-QThle6kS.js","./assets/web-Bv7ew3sn.js","./assets/web-CsZm5kQ0.js","./assets/web-DdII4VXi.js","./assets/web-YJ3fPb9Y.js","./assets/index-7Eyyy03Q.css","./app-update-v3.css","./app-update-v3.js","./editor-interactions-v1.css","./editor-interactions-v1.js","./editor-polish-v1.css","./hotfix.css","./i18n-complete-v1.js","./manifest.webmanifest","./privacy-en.html","./privacy.html","./setwright.svg","./setwright-artwork.png","./stats-dropdown-v1.css","./terms-en.html","./terms.html","./ui-polish.css","./version.json","./app-shell.css","./social-preview.css","./social-preview.js","./felix-test.css","./assets/heic-to-DDB1orVN.js","./assets/index-CJPE_dgv.js","./assets/index-wW2N1Kdh.css","./assets/inter-cyrillic-ext-wght-normal-BOeWTOD4.woff2","./assets/inter-cyrillic-wght-normal-DqGufNeO.woff2","./assets/inter-greek-ext-wght-normal-DlzME5K_.woff2","./assets/inter-greek-wght-normal-CkhJZR-_.woff2","./assets/inter-latin-ext-wght-normal-DO1Apj_S.woff2","./assets/inter-latin-wght-normal-Dx4kXJAl.woff2","./assets/inter-vietnamese-wght-normal-CBcvBZtf.woff2","./assets/web-BYM2bLt5.js","./assets/web-CPi7myR0.js","./assets/web-D0z5AxIX.js","./assets/web-xBbatcUA.js"];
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
