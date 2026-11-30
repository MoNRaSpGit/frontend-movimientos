// Service worker a mano (mismo patron que frontend-distribuidora/frontend-gym).
// Toma el control apenas se instala (skipWaiting + clients.claim) y sirve las
// navegaciones network-first, asi un reload siempre trae el shell mas nuevo
// si hay conexion -- y si no hay conexion, cae al shell cacheado.
const SHELL_CACHE = "movimientos-shell-v2";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => key.startsWith("movimientos-") && key !== SHELL_CACHE).map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

// Aviso que manda el servidor: se muestra y marca el icono, con la app cerrada.
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data.json();
  } catch {
    // Sin datos legibles igual se avisa.
  }
  event.waitUntil(
    Promise.all([
      self.registration.showNotification(data.title || "Movimientos", {
        body: data.body || "",
        tag: data.tag,
        icon: "icon-192.png",
        badge: "badge-96.png"
      }),
      self.navigator.setAppBadge ? self.navigator.setAppBadge(data.badge || 1).catch(() => {}) : null
    ])
  );
});

// Tocar el aviso abre (o trae al frente) la app.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const open = windows.find((client) => client.url.startsWith(self.registration.scope));
      return open ? open.focus() : self.clients.openWindow(self.registration.scope);
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;

  // Solo cachear GET del mismo origen (el shell de la app). Los pedidos al
  // backend (otro origen) siempre van directo a la red, nunca se cachean aca.
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(request)));
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response.ok) {
            const responseClone = response.clone();
            caches.open(SHELL_CACHE).then((cache) => cache.put(request, responseClone));
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
