// 只缓存页面外壳，断网也能打开；事项内容不经过这里
const 名 = 'matters-shell-13';
const 壳 = ['./', 'index.html', 'app.css', 'icons.js', 'data.js', 'board.js', 'ui.js', 'link.js', 'num-Medium.woff', 'num-SemiBold.woff', 'manifest.webmanifest', 'icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(名).then(c => c.addAll(壳)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('matters-shell-') && k !== 名).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request, {cache: 'no-cache'}).then(r => {
    if (r.ok) { const c = r.clone(); caches.open(名).then(x => x.put(e.request, c)); }
    return r;
  }).catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || Response.error())));
});
