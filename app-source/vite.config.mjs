import { createHash } from 'node:crypto';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [{
    name: 'satzwerk-offline',
    apply: 'build',
    generateBundle(_, bundle) {
      const digest = createHash('sha256');
      Object.values(bundle).forEach(file => digest.update(file.type === 'asset' ? file.source : file.code));
      const cache = 'satzwerk-shell-' + digest.digest('hex').slice(0, 16);
      const files = ['./', ...Object.keys(bundle).map(name => './' + name), './manifest.webmanifest', './setwright-icon-192-v2.png', './setwright-icon-512-v2.png', './setwright-apple-touch-180-v2.png'];
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: `
const cache = ${JSON.stringify(cache)};
const files = ${JSON.stringify(files)};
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
` });
    },
  }],
});
