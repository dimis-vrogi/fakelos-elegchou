// Lets the site open without a connection. scripts/static.js puts these four in front:
//   VERSION and BASE
//   FIRST  the pages and what they need
//   MORE   the parts that read and make PDFs, about 1 MB, kept once a folder has been started
const KEEP = 'fakelos-', NAME = KEEP + VERSION;

self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FIRST.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  // The version before this one stays, because a page that is still open may need its files.
  const names = (await caches.keys()).filter(n => n.startsWith(KEEP) && n !== NAME);
  for (const n of names.slice(0, -1)) await caches.delete(n);
  await self.clients.claim();
})()));
self.addEventListener('message', e => {
  if (e.data === 'more') e.waitUntil(caches.open(NAME).then(async c => { for (const u of MORE) if (!(await c.match(u))) await c.add(u).catch(() => {}); }));
});

async function file(request) {
  const kept = await caches.match(request);
  if (kept) return kept;
  const r = await fetch(request);
  if (r.ok) (await caches.open(NAME)).put(request, r.clone());
  return r;
}
/** Pages come from the site, so that a new version shows at once, and from here when there is no connection or a very weak one. */
async function page(request) {
  const path = new URL(request.url).pathname, mine = await caches.open(NAME), kept = async p => (await mine.match(p)) || caches.match(p);
  const now = fetch(request).then(r => { if (r.ok) mine.put(path, r.clone()); return r; }), wait = new Promise(yes => setTimeout(async () => { const r = await kept(path); if (r) yes(r); }, 4000));
  now.catch(() => {});
  try { return await Promise.race([now, wait]); } catch { return (await kept(path)) || (await kept(BASE + 'app/')) || Response.error(); }
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(BASE)) return;
  if (u.pathname.startsWith(BASE + 'a/')) e.respondWith(file(e.request));
  else if (e.request.mode === 'navigate') e.respondWith(page(e.request));
});
