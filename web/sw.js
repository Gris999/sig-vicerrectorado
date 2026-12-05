// Service worker de la web publicada: el SIG completo queda guardado en el celular y funciona en modo avión.
//  · Archivos propios (página, código, datos GeoJSON, fotos): primero la red; sin red, la copia guardada.
//  · Librerías del CDN (Leaflet, Three, WebLLM, transformers.js): se guardan la primera vez.
//  · Teselas del mapa base: se guardan las que ya se vieron (como hace el navegador), hasta 3000; el campus se guarda entero al preparar la guía sin internet.
// La lista de archivos (PRECARGA) y la versión las escribe scripts/publicar_estatico.py.
const VERSION = '__VERSION__', PRECARGA = __PRECARGA__;
const PROPIO = 'sig-' + VERSION, CDN = 'sig-cdn', TESELAS = 'sig-teselas';
const ES_CDN = /cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com/;
const ES_TESELA = /tile\.openstreetmap\.org|arcgisonline\.com/;

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(PROPIO), cdn = await caches.open(CDN);
  await Promise.all(PRECARGA.map(u => (ES_CDN.test(u) ? cdn : c).add(u).catch(() => {})));
  self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('sig-') && ![PROPIO, CDN, TESELAS].includes(k)) await caches.delete(k);
  await self.clients.claim();
})()));

async function recortar(nombre, max) {
  const c = await caches.open(nombre), k = await c.keys();
  for (let i = 0; i < k.length - max; i++) await c.delete(k[i]);
}
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (/huggingface\.co|hf\.co|raw\.githubusercontent\.com/.test(u.host)) return;   // los modelos los guardan WebLLM y transformers.js
  if (ES_TESELA.test(u.host)) return e.respondWith((async () => {
    // la misma tesela llega por a., b. o c.tile…: se guarda con una sola dirección para encontrarla igual sin internet
    const clave = r.url.replace(/\/\/[abc]\.tile\./, '//tile.');
    const c = await caches.open(TESELAS), guardada = await c.match(clave);
    const red = fetch(r).then(x => { if (x.ok || x.type === 'opaque') { c.put(clave, x.clone()); recortar(TESELAS, 3000); } return x; }).catch(() => null);
    return guardada || (await red) || new Response('', { status: 504 });
  })());
  if (ES_CDN.test(u.host)) return e.respondWith((async () => {
    const c = await caches.open(CDN), guardada = await c.match(r); if (guardada) return guardada;
    const x = await fetch(r); if (x.ok || x.type === 'opaque') c.put(r, x.clone()); return x;
  })());
  if (u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(PROPIO);
    try { const x = await fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }); if (x.ok) c.put(r, x.clone()); return x; }   // revisa con el servidor (sin quedarse con la caché HTTP)
    catch (_) {
      return (await c.match(r)) || (await c.match(r, { ignoreSearch: true })) ||
        (r.mode === 'navigate' ? await c.match('./') : null) || new Response('Sin conexión', { status: 503 });
    }
  })());
});
