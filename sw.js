// ファイルを更新したら番号を上げる（v2 → v3）
const CACHE = 'biteos-v15';
const FILES = ['./', 'index.html', 'manifest.json', 'css/style.css', 'js/database.js', 'js/notes.js',
  'js/navigation.js', 'js/app.js', 'js/floors.js', 'js/extra.js', 'js/data.js', 'assets/icons/mondo-180.png', 'assets/icons/mondo-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('biteos-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// 保存分を先に表示するので起動が速い
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
