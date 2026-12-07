
const CACHE_NAME = 'v25_cache_AngelBenitezPWA';

var urlsToCache = [
    "./",
    "./index.html",
    "./main.js",
    "./js/config.js",
    "./js/contacto.js",
    "./js/videos.js",
    "./js/notificaciones.js",
    "./manifest.json",
    "./css/v10.css",
    "./css/v11.css",
    "./img/1.png",
    "./img/2.png",
    "./img/3.png",
    "./ico/favicon.ico",
    "./ico/favicon_16.png",
    "./ico/favicon_32.png",
    "./ico/favicon_192.png",
    "./ico/favicon_384.png",
    "./ico/favicon_512.png",
    "./ico/badge_96.png",
    "./ico/apple-touch-icon.png"
];

self.addEventListener('install', e => {
    e.waitUntil(
        caches.open(CACHE_NAME)
        .then(cache => {
            return cache.addAll(urlsToCache)
                .then(() => self.skipWaiting());
        })
        .catch(err => console.log('No se ha registrado el cache', err))
    );
});
//Evento activate
//que la app funcione sin conexion
self.addEventListener('activate', e => {
    const cacheWhitelist = [CACHE_NAME];

    e.waitUntil(
        caches.keys()
        .then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheWhitelist.indexOf(cacheName) === -1) {
                        return caches.delete(cacheName);
                    }
                })
            );
        })
        .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', e => {
    if (e.request.method !== 'GET') { return; }
    // Red primero (así siempre ves los cambios), caché si no hay conexión
    e.respondWith(
        fetch(e.request)
        .then(res => {
            if (res && res.ok && new URL(e.request.url).origin === location.origin) {
                const copia = res.clone();
                caches.open(CACHE_NAME).then(c => c.put(e.request, copia));
            }
            return res;
        })
        .catch(() =>
            // ignoreSearch: el start_url del manifest lleva ?utm_source=...
            caches.match(e.request, { ignoreSearch: true })
            .then(res => res || (e.request.mode === 'navigate' ? caches.match('./index.html') : undefined))
        )
    );
});

// ---------- Notificaciones push ----------
// El servidor manda {title, body, url} cuando se publica un video nuevo.
// Se muestra aunque la app esté cerrada.
self.addEventListener('push', e => {
    let datos = { title: 'Serpientes Mascota', body: 'Se publicó un nuevo video', url: './index.html#videos' };
    try {
        if (e.data) { datos = Object.assign(datos, e.data.json()); }
    } catch (err) {
        if (e.data) { datos.body = e.data.text(); }
    }

    e.waitUntil(
        self.registration.showNotification(datos.title, {
            body: datos.body,
            icon: './ico/favicon_192.png',     // favicon a color, la imagen grande del aviso
            badge: './ico/badge_96.png',      // silueta blanca: Android la pinta en la barra de estado
            vibrate: [200, 100, 200],
            tag: 'nuevo-video',
            renotify: true,
            data: { url: datos.url }
        })
    );
});

// Al tocar la notificación se abre la app en la sección de videos
self.addEventListener('notificationclick', e => {
    e.notification.close();
    const destino = new URL((e.notification.data && e.notification.data.url) || './index.html#videos', self.registration.scope).href;

    e.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ventanas => {
            for (const v of ventanas) {
                if (v.url.startsWith(self.registration.scope) && 'focus' in v) {
                    v.navigate(destino);
                    return v.focus();
                }
            }
            return clients.openWindow(destino);
        })
    );
});
