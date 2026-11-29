/* Service worker: cache-first agar tetap jalan saat wifi venue putus setelah load pertama.
   Video (besar) di-cache saat display mengunduhnya; Range request dilayani dari cache (206). */
importScripts('precache.js');
const CACHE = 'bdb2-' + self.BD_CACHE_VERSION;
const MEDIA = 'bdb2-media-v1';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(self.BD_PRECACHE.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== MEDIA).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function rangeFromCache(req, cached) {
  const buf = await cached.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  const size = buf.byteLength;
  let start = m && m[1] ? +m[1] : 0;
  let end = m && m[2] ? +m[2] : size - 1;
  if (m && !m[1] && m[2]) { start = size - +m[2]; end = size - 1; }
  end = Math.min(end, size - 1);
  return new Response(buf.slice(start, end + 1), {
    status: 206, statusText: 'Partial Content',
    headers: { 'Content-Type': cached.headers.get('Content-Type') || 'video/mp4', 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' },
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const isVideo = url.pathname.endsWith('.mp4');

  if (isVideo) {
    e.respondWith((async () => {
      const mc = await caches.open(MEDIA);
      const cached = await mc.match(url.pathname);
      if (cached) return req.headers.get('range') ? rangeFromCache(req, cached) : cached;
      if (req.headers.get('range')) return fetch(req);
      const res = await fetch(req);
      if (res.ok && res.status === 200) mc.put(url.pathname, res.clone()).catch(() => {});
      return res;
    })());
    return;
  }

  // HTML, JS, CSS & data: network-first (update langsung terpakai tanpa reload ganda), fallback cache saat offline
  const netFirst = req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/') || url.pathname.includes('/data/') || url.pathname.endsWith('.js') || url.pathname.endsWith('.css');
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    if (netFirst) {
      try {
        // kode & data selalu versi terbaru; kalau jaringan lambat/putus (>4 dtk) pakai cache
        const res = await Promise.race([fetch(req, { cache: 'no-cache' }), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000))]);
        if (res.ok) c.put(req, res.clone()).catch(() => {});
        return res;
      } catch (err) {
        return (await c.match(req, { ignoreSearch: true })) || (await caches.match(req, { ignoreSearch: true })) || Response.error();
      }
    }
    const hit = await c.match(req, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok) c.put(req, res.clone()).catch(() => {});
    return res;
  })());
});
