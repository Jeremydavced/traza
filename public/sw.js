/**
 * Service worker de Traza.
 *
 * Guarda la página y sus recursos la primera vez que se abren, así el editor
 * arranca sin conexión. El plano vive en el almacenamiento del navegador, así
 * que el dibujo sigue ahí aunque no haya internet.
 */

const CACHE = "traza-v2";
const SHELL = ["/", "/manifest.webmanifest", "/icono-192.png", "/icono-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL.map((path) => new Request(path, { credentials: "omit" }))))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

function isReusable(request) {
  if (request.method !== "GET") return false;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return false;
  if (request.mode === "navigate") return url.pathname === "/" && !url.search;
  return url.pathname.startsWith("/_next/static/") || (SHELL.includes(url.pathname) && url.pathname !== "/");
}

async function pageFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    // La versión en línea puede incluir datos de sesión. Solo conservamos
    // el documento sin credenciales guardado al instalar.
    return await fetch(request);
  } catch (error) {
    const stored = (await cache.match(request)) ?? (await cache.match("/"));
    if (stored) return stored;
    throw error;
  }
}

async function assetFirst(request) {
  const cache = await caches.open(CACHE);
  const stored = await cache.match(request);
  if (stored) {
    fetch(request)
      .then((response) => {
        if (response.ok) cache.put(request, response.clone());
      })
      .catch(() => undefined);
    return stored;
  }
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (!isReusable(request)) return;
  event.respondWith(request.mode === "navigate" ? pageFirst(request) : assetFirst(request));
});
