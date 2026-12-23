const CACHE_NAME = "fis-crg-search-hierarchy-v4-10rows";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icons/icon.svg",
  "./data/club_specs.json",
  "./data/data_version.json",
  "./data/heads.json",
  "./styles.css",
  "./specifications.html",
  "./specifications.css",
  "./specifications.js",
  "./app.js",
  "./searchable-select.js",
  "./issue-config.js",
  "./issues.js",
  "./data/adapter_data.json",
  "./adapter.js",
  "./adapter.html",
  "./oem-shafts.html",
  "./oem-shafts.css",
  "./oem-shafts.js",
  "./data/oem_shaft_xref.json",
  "./data/shaft_families.json",
  "./data/shaft_family_details.json",
  "./data/head_reference.json",
  "./service-worker.js"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.map(key => key.startsWith("fis-crg-") && key !== CACHE_NAME ? caches.delete(key) : null))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
      const clone = response.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
      return response;
    }).catch(() => caches.match("./index.html")))
  );
});

// Layout refinement v3: blue Adapter Settings deep-link styling.
