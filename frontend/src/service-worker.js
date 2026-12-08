/* eslint-disable */
const CACHE_NAME = "schedconnect-v1";
const STATIC_CACHE = "schedconnect-static-v1";
const OFFLINE_URL = "/offline.html";

self.__WB_MANIFEST = [];

// Ressources statiques à mettre en cache dès l'installation
const STATIC_ASSETS = [
  "/",
  "/index.html",
  "/static/js/bundle.js",
  "/static/css/main.css",
  "/logo.png",
  "/logo192.png",
  "/logo512.png",
  "/favicon.ico",
  OFFLINE_URL
];

// Patterns de routes à ne jamais mettre en cache (données privées / auth)
const UNCACHEABLE_PATTERNS = ["/api/", "/socket.io/", "/__webpack_hmr"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      return cache.addAll(STATIC_ASSETS.filter(Boolean));
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== STATIC_CACHE && key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Ne pas intercepter les appels API ni les requêtes non-GET
  if (request.method !== "GET") return;
  if (UNCACHEABLE_PATTERNS.some((p) => url.pathname.startsWith(p))) return;

  // Stratégie : cache-first pour les statiques, network-first pour le reste
  if (STATIC_ASSETS.some((a) => url.pathname === a || url.pathname.startsWith("/static/"))) {
    event.respondWith(
      caches.match(request).then((cached) => cached || fetch(request))
    );
    return;
  }

  // Pages HTML : network-first avec fallback cache/offline
  event.respondWith(
    fetch(request)
      .then((response) => {
        const cloned = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, cloned));
        return response;
      })
      .catch(() => caches.match(request).then((cached) => cached || caches.match(OFFLINE_URL)))
  );
});

// Gestion des événements Push
self.addEventListener("push", (event) => {
  if (!event.data) return;

  let data = {};
  try {
    data = event.data.json();
  } catch (e) {
    data = { titre: "SchedConnect", contenu: event.data.text() || "Nouvelle notification", lien: "/" };
  }

  const options = {
    body: data.contenu || "Nouvelle notification",
    icon: "/logo192.png",
    badge: "/logo192.png",
    tag: data.tag || "schedconnect-notification",
    data: {
      lien: data.lien || data.url || "/"
    },
    actions: [
      { action: "open", title: "Ouvrir" },
      { action: "close", title: "Fermer" }
    ]
  };

  event.waitUntil(self.registration.showNotification(data.titre || "SchedConnect", options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const lien = event.notification.data && event.notification.data.lien ? event.notification.data.lien : "/";

  if (event.action === "close") return;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if (client.url.includes(self.location.origin) && client.focused) {
          client.navigate(lien);
          return client.focus();
        }
      }
      return self.clients.openWindow(lien);
    })
  );
});
