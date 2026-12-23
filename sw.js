/* Blissbitar som app, även utan nät.
   Med nät hämtas alltid den senaste versionen, och kopian förnyas samtidigt.
   Utan nät används kopian. Lägg till nya filer i FILER.
   Blissverktyget ligger på samma webbadress (github.io) och delar lagringsplats:
   rör aldrig andra kopior än de som börjar på "blissbitar-". */
const KOPIA = 'blissbitar-1';
const FILER = [
  './', 'index.html', 'Blissbitar.html', 'blissbitar.js', 'manifest.webmanifest',
  'motor/bliss-shapes.js', 'motor/bliss-engine.js', 'motor/bliss-data.js', 'motor/glosses-sv.js',
  'skriv/sv-morph.js', 'skriv/bliss-grammar.js', 'skriv/bliss-skriv-data.js', 'skriv/bliss-synonymer.js',
  'skriv/bliss-harledda.js', 'skriv/bliss-skriv.js', 'skriv/skriv-glosor.js', 'skriv/blisstext.js',
  'typsnitt/atkinson-hyperlegible-next-latin.woff2',
  'ikoner/ikon-48.png', 'ikoner/ikon-180.png', 'ikoner/ikon-192.png', 'ikoner/ikon-512.png',
];

self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(KOPIA)
    .then(c => c.addAll(FILER.map(f => new Request(f, { cache: 'no-cache' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil(caches.keys()
    .then(namn => Promise.all(namn.filter(n => n.startsWith('blissbitar-') && n !== KOPIA).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (ev) => {
  const req = ev.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  ev.respondWith((async () => {
    const kopia = await caches.open(KOPIA);
    try {
      const svar = await fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' });
      if (svar.ok) {
        const ny = svar.clone();
        ev.waitUntil(kopia.put(url.origin + url.pathname, ny).catch(() => {}));
      }
      return svar;
    } catch (_) {
      return (await kopia.match(req, { ignoreSearch: true })) ||
        (req.mode === 'navigate' && await kopia.match('Blissbitar.html')) || Response.error();
    }
  })());
});
