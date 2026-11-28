const scopeURL = new URL(self.registration.scope);
const prefix = 'hanzi-studio:' + scopeURL.pathname + ':';
const cacheName = prefix + '1.2.0';
const assets = ['./index.html', './app.js', './basis.js', './film.js', './data/characters.js', './data/words.js', './studio.css', './poster.jpg', './icon-192.png', './icon-512.png', './app.webmanifest', './QUELLEN.txt'];
const local = path => new URL(path, scopeURL).href;
const fileSet = new Set(assets.map(local));
self.addEventListener('install', event => event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(assets.map(local));
    await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
    for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== cacheName)
            await caches.delete(key);
    await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
    const req = event.request;
    if (req.method !== 'GET')
        return;
    const url = new URL(req.url);
    if (url.origin !== scopeURL.origin || !url.pathname.startsWith(scopeURL.pathname))
        return;
    const index = local('./index.html');
    const key = req.mode === 'navigate' && (url.pathname === scopeURL.pathname || url.pathname === new URL(index).pathname) ? index : url.origin + url.pathname;
    if (!fileSet.has(key))
        return;
    event.respondWith((async () => {
        const cached = await (await caches.open(cacheName)).match(key);
        return cached || fetch(req);
    })());
});
