/* AU BTECH AI Business Case Canvas, offline support: a service worker that precaches both pages, all scripts, the cases and the pinned libraries, then serves the app's own files network-first (so a new version shows at once) and falls back to the cache when the connection is slow or gone, so a dropped classroom connection never stops a session. The pinned libraries never change, so they are served cache-first. Registered by index.html and app.js (see AGENTS.md). */
'use strict';
const CACHE = 'ai-business-case-canvas-v5';
const PATIENCE_MS = 3000;
const LIBS = [
  'https://cdn.jsdelivr.net/npm/lucide@0.469.0/dist/umd/lucide.min.js',
  'https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/dist/html-to-image.js',
  'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js',
];
const CASES = [
  'case_1_hr_cv_screening', 'case_2_healthcare_triage', 'case_3_supply_chain_fraud', 'case_4_returns_chatbot',
  'case_5_smart_factory', 'case_6_insurance_claims', 'case_7_diary_supply_chain', 'case_8_spare_parts_rag',
  'case_9_antipattern_ai_magic',
].map(name => `case_examples/${name}.json`);
const FILES = [
  './', 'index.html', 'canvas.html', 'examples.html', 'landing.css', 'app.css', 'favicon.svg', 'cards.js', 'docs/canvas-desktop.webp', 'docs/canvas-phone.webp',
  'state.js', 'app.js', 'input.js', 'canvas.js', 'facilitate.js', 'live.js', 'examples.js', 'case_examples/index.json', ...CASES,
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE)
    .then(cache => cache.addAll(FILES).then(() => Promise.allSettled(LIBS.map(url => cache.add(url)))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

const wait = ms => new Promise(resolve => setTimeout(resolve, ms, null));

async function networkFirst(cache, request, key) {
  const fresh = fetch(request).then(response => {
    if (response.ok) cache.put(key, response.clone());
    return response;
  });
  const quick = await Promise.race([fresh.catch(() => null), wait(PATIENCE_MS)]);
  return quick || (await cache.match(key)) || fresh;
}

async function cacheFirst(cache, request) {
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

self.addEventListener('fetch', event => {
  const { request } = event, url = new URL(request.url);
  if (request.method !== 'GET') return;
  if (url.origin === location.origin) {
    event.respondWith(caches.open(CACHE).then(cache => networkFirst(cache, request, `${url.origin}${url.pathname}`)));
  } else if (LIBS.includes(request.url)) {
    event.respondWith(caches.open(CACHE).then(cache => cacheFirst(cache, request)));
  }
});
