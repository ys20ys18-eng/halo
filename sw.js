// 오프라인에서도 열리게 파일을 저장해 둠. 고치면 CACHE 번호를 올린다(폰은 앱을 닫았다 다시 열면 새 버전).
const CACHE = 'halo-v16';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'timer.js', 'manifest.webmanifest?v=11', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
// 새 버전을 먼저 받고(브라우저 임시 저장본도 건너뜀), 인터넷이 없으면 저장본을 씀
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request)));
});
