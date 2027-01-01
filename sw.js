// Bewaart het hele spel op het apparaat. De versie verandert bij elke update; daaraan ziet het apparaat dat er iets nieuws is.
const VERSIE = 'ab4b7dbc7b9f', KAST = 'spellenkast-' + VERSIE;
const BESTANDEN = ['./', 'schil.js', 'manifest.webmanifest', 'icoon-180.png', 'icoon-192.png', 'icoon-512.png', 'spel/'];

// Pas als alles binnen is, telt de nieuwe versie. Valt internet halverwege weg, dan blijft de oude gewoon werken.
self.addEventListener('install', e => e.waitUntil((async () => {
  const kast = await caches.open(KAST);
  await Promise.all(BESTANDEN.map(async b => {
    const r = await fetch(b, { cache: 'no-cache' });
    if (!r.ok || r.redirected) throw new Error('Niet opgehaald: ' + b);
    await kast.put(b, r);
  }));
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('spellenkast-') && k !== KAST) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const kast = await caches.open(KAST);
    return await kast.match(e.request, { ignoreSearch: true }) || fetch(e.request);
  })());
});
