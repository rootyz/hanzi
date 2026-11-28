const scopeURL = new URL(self.registration.scope);
const prefix = 'hanzi-studio:' + scopeURL.pathname + ':';
const cacheName = prefix + '1.9.0';
const assets = ['./index.html', './app.js','./appearance.js','./brush.png','./brush-active.png', './dashboard.js', './photos.js', './basis.js', './film.js', './data/characters.js', './data/words.js', './studio.css', './poster.jpg', './icon-192.png', './icon-512.png', './app.webmanifest', './QUELLEN.txt',
    "./data/audio-index.js",
    "./pronunciation.js",
    "./audio/cmn-hang2.mp3",
    "./audio/cmn-hao3.mp3",
    "./audio/cmn-hao4.mp3",
    "./audio/cmn-kou3.mp3",
    "./audio/cmn-lin2.mp3",
    "./audio/cmn-lv3.mp3",
    "./audio/cmn-ma1.mp3",
    "./audio/cmn-ming2.mp3",
    "./audio/cmn-mu4.mp3",
    "./audio/cmn-ni3.mp3",
    "./audio/cmn-ren2.mp3",
    "./audio/cmn-ri4.mp3",
    "./audio/cmn-shi2.mp3",
    "./audio/cmn-shui3.mp3",
    "./audio/cmn-wo3.mp3",
    "./audio/cmn-xiao4.mp3",
    "./audio/cmn-xing2.mp3",
    "./audio/cmn-xue2.mp3",
    "./audio/cmn-yi1.mp3",
    "./audio/cmn-yue4.mp3",
    "./audio/cmn-zi4.mp3",
    "./audio/cmn-中文.mp3",
    "./audio/cmn-再见.mp3",
    "./audio/cmn-妈妈.mp3",
    "./audio/cmn-学习.mp3",
    "./audio/cmn-学校.mp3",
    "./audio/cmn-学生.mp3",
    "./audio/cmn-旅行.mp3",
    "./audio/cmn-明天.mp3",
    "./audio/cmn-朋友.mp3",
    "./audio/cmn-汉字.mp3",
    "./audio/cmn-火车.mp3",
    "./audio/cmn-睡觉.mp3",
    "./audio/cmn-苹果.mp3",
    "./audio/cmn-谢谢.mp3",
    "./audio/cmn-银行.mp3",
    "./audio/cmn-音乐.mp3",
    "./audio/cmn-飞机.mp3"];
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
