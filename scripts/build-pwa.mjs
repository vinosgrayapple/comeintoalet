import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
async function files(dir) {
  const items = await readdir(dir, { withFileTypes: true })
  return (await Promise.all(items.map(item=>item.isDirectory() ? files(`${dir}/${item.name}`) : `${dir}/${item.name}`))).flat()
}
const paths = (await files('dist')).filter(path=>!path.endsWith('/sw.js'))
const hash = createHash('sha256')
for (const path of paths) hash.update(await readFile(path))
const version = hash.digest('hex').slice(0,16)
await writeFile('dist/sw.js', `
const CACHE = 'rhythm-${version}';
const BASE = new URL('./', self.location.href);
const URLS = ${JSON.stringify(paths.map(path=>path.replace('dist/','')))}.map(path => new URL(path, BASE).href);
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(URLS))));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('rhythm-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('message', event => { if (event.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== BASE.origin || !url.pathname.startsWith(BASE.pathname)) return;
  if (event.request.mode === 'navigate') { event.respondWith(caches.open(CACHE).then(cache => cache.match(new URL('index.html', BASE).href)).then(cached => cached || fetch(event.request))); return; }
  event.respondWith(caches.open(CACHE).then(cache => cache.match(event.request, { ignoreVary: true })).then(cached => cached || fetch(event.request)));
});
`)
console.log(`PWA: ${paths.length} files precached, revision ${version}`)
