// Offline shell for /study. API calls are never cached: progress must always come from the server.
const VERSION = 'vuelta-v3';
const SHELL = ['./index.html', './style.css', './theme.js', './assets/fsrs.js', './source.js', './lexicon.js', './packs.js', './trainer.js', './curriculum.js', './content.js', './tenses.js', './engine.js', './round.js', './rules.js', './explanations.js', './transfer.js', './cloud.js', './pwa.js', './events.js', './icon.svg', './assets/onest.ttf', './assets/onest-semibold.ttf'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith('/study/')) return;
  // Network first so a new deploy is picked up immediately; cache is the offline fallback.
  event.respondWith(
    fetch(event.request).then(response => {
      if (response.ok) { const copy = response.clone(); caches.open(VERSION).then(cache => cache.put(event.request, copy)) }
      return response;
    }).catch(() => caches.match(event.request, {ignoreSearch: url.pathname.endsWith('index.html')}))
  );
});
