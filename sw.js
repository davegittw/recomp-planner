// App-shell cache so the app opens with no signal. Bump VERSION on every release.
const VERSION = "recomp-v16";
const SHELL = ["./", "index.html", "styles.css", "app.js", "sync.js", "seed.js", "config.js", "vendor/supabase.js", "ingredients.js", "data/ingredients-core.js", "data/exercise-library.js", "data/exercise-meta.js", "data/exercise-media.js", "coach.js", "progress.js", "planner.js", "data/meal-ideas.js", "data/usda-foods.json",
  "manifest.webmanifest", "icons/icon-192.png", "icons/apple-touch-icon.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (url.hostname.endsWith("supabase.co")) return; // data always goes to the network
  if (url.origin === location.origin) {
    // Network first for the app's own files so updates arrive; fall back to cache offline.
    e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); } return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("index.html"))));
    return;
  }
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return r; })));
  }
});
