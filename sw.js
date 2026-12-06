const scopeURL = new URL(self.registration.scope);
const prefix = 'hanzi-studio:' + scopeURL.pathname + ':';
const cacheName = prefix + '2.3.0';
const assets = ['./index.html', './app.js','./sync.js','./sync-merge.js','./lab.js','./lab-data.js','./appearance.js','./brush.png','./brush-active.png', './dashboard.js', './photos.js', './basis.js', './film.js', './data/characters.js', './data/words.js', './studio.css', './poster.jpg', './icon-192.png', './icon-512.png', './app.webmanifest', './QUELLEN.txt',
    "./audio/cmn-ma3.mp3",
    "./audio/cmn-mai3.mp3",
    "./audio/cmn-mai4.mp3",
    "./audio/cmn-shu1.mp3",
    "./audio/cmn-shu4.mp3",
    "./audio/cmn-tang1.mp3",
    "./audio/cmn-tang2.mp3",
    "./audio/cmn-书包.mp3",
    "./audio/cmn-出卖.mp3",
    "./audio/cmn-树木.mp3",
    "./audio/cmn-购买.mp3",
    "./audio/cmn-马车.mp3",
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
    await cache.addAll(assets.map(path => new Request(local(path), {cache:'reload'})));
    await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
    for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== cacheName)
            await caches.delete(key);
    await self.clients.claim();
})()));
// Verify every required file, including the dictionary and the bundled recordings.
self.addEventListener('message', event => {
    if (event.data?.type !== 'prepare-offline' || !event.ports[0]) return;
    event.waitUntil((async () => {
        try {
            const cache = await caches.open(cacheName);
            const saved = new Set((await cache.keys()).map(request => request.url));
            const missing = [...fileSet].filter(url => !saved.has(url));
            if (missing.length) await cache.addAll(missing.map(url => new Request(url, {cache:'reload'})));
            event.ports[0].postMessage({ready:true});
        } catch { event.ports[0].postMessage({ready:false}); }
    })());
});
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
        if (!cached) return fetch(req);
        const range = req.headers.get('range');
        if (!range || !url.pathname.endsWith('.mp3')) return cached;
        const match = /^bytes=(\d*)-(\d*)$/.exec(range);
        if (!match || (!match[1] && !match[2])) return cached;
        const audio = await cached.blob(), size = audio.size;
        const start = match[1] ? Number(match[1]) : Math.max(0,size - Number(match[2]));
        const end = match[1] && match[2] ? Math.min(Number(match[2]),size-1) : size-1;
        if (start > end) return new Response(null,{status:416,headers:{'Content-Range':'bytes */' + size}});
        return new Response(audio.slice(start,end+1),{status:206,headers:{
            'Content-Type':audio.type || 'audio/mpeg','Accept-Ranges':'bytes','Content-Length':String(end-start+1),
            'Content-Range':'bytes ' + start + '-' + end + '/' + size
        }});
    })());
});
