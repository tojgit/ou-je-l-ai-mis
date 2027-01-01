// Service worker : l'appli marche hors ligne après la première visite.
// À CHAQUE NOUVELLE VERSION : changer le numéro ci-dessous et VERSION dans index.html.
const PREFIXE = 'ou-je-l-ai-mis-', CACHE = PREFIXE + 'v10';
const FICHIERS = ['./', './manifest.webmanifest', './confidentialite.html', './vendor/supabase.js', './icons/icon-192.png', './icons/icon-512.png',
  './icons/apple-touch-icon.png', './fonts/gabarito-latin.woff2', './fonts/figtree-latin.woff2',
  // les solutions quand c'est vraiment perdu, lisibles sans réseau
  './perdu/', ...['cles', 'doudou', 'carte-vitale', 'carte-identite', 'permis-de-conduire', 'carte-grise', 'passeport'].map(x => './perdu/' + x + '/')];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS.map(u => new Request(u, { cache: 'reload' })))));
});
self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(l => Promise.all(l.filter(k => k.startsWith(PREFIXE) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Réseau d'abord, copie gardée si le réseau manque ou tarde plus de 3 s.
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const garde = await cache.match(req, { ignoreSearch: true }) || (/\/index\.html$/.test(url.pathname) ? await cache.match('./') : undefined);
    if (garde && /\/(fonts|icons|vendor)\//.test(url.pathname)) return garde; // ne changent qu'avec une nouvelle version
    const reseau = fetch(req).then(res => {
      if (res.ok) cache.put(url.origin + url.pathname, res.clone());
      return res;
    });
    if (!garde) return reseau;
    return Promise.race([reseau.catch(() => garde), new Promise(r => setTimeout(() => r(garde), 3000))]);
  })());
});
