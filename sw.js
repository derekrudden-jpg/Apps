// The cubing app briefly lived at this address and now has its own folder.
// This file removes the old offline copy from phones that opened it here. Saved times are not touched.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil(caches.delete('cubing-v1')
    .then(() => self.registration.unregister())
    .then(() => self.clients.matchAll({type: 'window'}))
    .then(list => list.forEach(c => c.navigate(c.url))));
});
