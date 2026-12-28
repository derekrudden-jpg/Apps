// Keeps a copy of the app on the device so it opens without internet.
// With internet it opens the saved copy at once, fetches any update, and tells the page when one is ready.
const NAME = 'cubing-v3';
const FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(NAME)
    .then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'}))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Other apps on this site have their own caches, so only old cubing ones are removed.
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('cubing-') && k !== NAME).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const scope = self.registration.scope;
  if (e.request.method !== 'GET' || !e.request.url.startsWith(scope)) return;
  if (e.request.url.startsWith(scope + 'voice/')) {
    // Large files: the page downloads and stores these itself.
    e.respondWith(caches.match(e.request.url).then(hit => hit || fetch(e.request)));
    return;
  }
  const page = e.request.mode === 'navigate';
  const key = page ? scope : e.request;
  const saved = caches.match(key);
  const fresh = (async () => {
    const r = await fetch(page ? scope : e.request, {cache: 'no-cache'});
    if (!r.ok) return r;
    const old = await saved, copy = r.clone();
    const changed = page && old && (await old.clone().text()) !== (await r.clone().text());
    await (await caches.open(NAME)).put(key, copy);
    if (changed) {
      await new Promise(done => setTimeout(done, 1500)); // give the page time to start listening
      for (const c of await self.clients.matchAll({type: 'window'})) if (c.url.startsWith(scope)) c.postMessage('updated');
    }
    return r;
  })();
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(saved.then(hit => hit ? hit.clone() : fresh));
});
