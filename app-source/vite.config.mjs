import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [{
    name: 'satzwerk-offline',
    apply: 'build',
    generateBundle(_, bundle) {
      const digest = createHash('sha256');
      Object.values(bundle).forEach(file => digest.update(file.type === 'asset' ? file.source : file.code));
      digest.update(readFileSync('index.html'));
      const publicFiles = readdirSync('public').filter(name => name !== '.nojekyll').sort();
      publicFiles.forEach(name => {
        digest.update(name);
        digest.update(readFileSync(resolve('public', name)));
      });
      const cache = 'satzwerk-shell-' + digest.digest('hex').slice(0, 16);
      const files = ['./', ...Object.keys(bundle).map(name => './' + name), ...publicFiles.map(name => './' + name)];
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: `
const cache = ${JSON.stringify(cache)};
const files = ${JSON.stringify(files)};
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
` });
    },
  }],
});
