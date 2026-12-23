/* The Color Edit · Adrian Torres Salon
   Hace que la web abra como una app: el teléfono guarda lo esencial al instalarla y cada imagen la primera vez que se ve,
   así la próxima vez abre al instante y funciona aunque no haya conexión. Cada publicación cambia VERSION y borra lo guardado antes. */
const VERSION = 'tce-202612230844';   // la pone construir.py en cada publicación
const BASE = ['./', 'manifest.webmanifest', 'a/mono.webp', 'a/portada6.webp', 'a/cardo-italic.woff',
  'a/poppins-300.woff', 'a/poppins-400.woff', 'a/poppins-500.woff', 'a/app/icon-192.png'];
const MEDIO = /\.(mp4|mp3|m4a|webm)$/i;   // videos y música van directo de la red (se piden por partes)

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('tce-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== location.origin) return;
  if (r.headers.has('range') || MEDIO.test(u.pathname)) return;
  if (r.mode === 'navigate') {   // cada página: primero la red, para ver siempre la última versión; si tarda o no hay conexión, la guardada
    const clave = u.origin + u.pathname.replace(/index\.html$/, '');   // cada dirección se guarda aparte (/, /en/, /servicios/…)
    e.respondWith((async () => {
      const c = await caches.open(VERSION);
      const red = fetch(r).then(res => { if (res.ok && !res.redirected) c.put(clave, res.clone()); return res; });
      e.waitUntil(red.then(() => {}, () => {}));
      const guardada = await c.match(clave);
      if (!guardada) return red.catch(() => Response.error());
      const espera = new Promise(ok => setTimeout(() => ok(guardada), 3500));
      return Promise.race([red.catch(() => guardada), espera]);
    })());
    return;
  }
  e.respondWith((async () => {   // imágenes, letras y lo demás: lo guardado si ya está; si no, de la red y se guarda
    const c = await caches.open(VERSION), hay = await c.match(r);
    if (hay) return hay;
    const res = await fetch(r);
    if (res.ok && res.status === 200 && res.type === 'basic') c.put(r, res.clone());
    return res;
  })());
});
