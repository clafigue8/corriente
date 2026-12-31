/* Trabajador de servicio de Corriente: guarda el sitio para usarlo sin internet y
   entrega las respuestas de input() al programa que las espera.
   (c) 2026 Claudia Isabel Figueroa. Todos los derechos reservados. */
const SITIO = 'corriente-sitio';
const TERCEROS = 'corriente-terceros-1';
const BASE = new URL('./', self.location).href;
const ENTRADA = BASE + '__entrada__/';
const ARCHIVOS = ['./', 'index.html', 'css/estilo.css', 'js/ejemplos.js', 'js/lecciones.js', 'js/editor.js', 'js/repaso.js', 'js/carga.js', 'js/motor.js', 'js/asistente.js', 'js/app.js',
  'js/trabajador-python.js', 'js/trabajador-js.js', 'py/ayudante.py', 'manifest.webmanifest', 'iconos/icono.svg', 'iconos/icono-180.png', 'iconos/icono-192.png', 'iconos/icono-512.png',
  'fuentes/familjen-grotesk-latin-wght-normal.woff2', 'fuentes/jetbrains-mono-latin-wght-normal.woff2', 'CREDITOS.html'];
const respuestas = new Map();
const esperando = new Map();

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SITIO).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const n of await caches.keys()) {
      if (n.startsWith('corriente-') && n !== SITIO && n !== TERCEROS) await caches.delete(n);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => {
  const m = e.data || {};
  if (m.tipo === 'respuesta') {
    const f = esperando.get(m.id);
    if (f) { esperando.delete(m.id); f(m.dato); } else respuestas.set(m.id, m.dato);
  } else if (m.tipo === 'guardar') {
    e.waitUntil(caches.open(TERCEROS).then((c) => Promise.all(m.archivos.map(async (u) => {
      if (!(await c.match(u))) await c.add(u);
    }))).catch(() => {}));
  }
});

const json = (x, estado) => new Response(JSON.stringify(x), { status: estado, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

async function leer(url) {
  const id = url.searchParams.get('id');
  if (respuestas.has(id)) {
    const dato = respuestas.get(id);
    respuestas.delete(id);
    return json({ dato }, 200);
  }
  const dato = await new Promise((listo) => {
    const reloj = setTimeout(() => { esperando.delete(id); listo(undefined); }, 8000);
    esperando.set(id, (d) => { clearTimeout(reloj); listo(d); });
  });
  return dato === undefined ? json({}, 202) : json({ dato }, 200);
}

/* Lo de terceros no cambia: primero lo guardado. Las partes de Python las guarda la página,
   así que aquí solo pasan de largo. */
async function primeroGuardado(pedido) {
  const c = await caches.open(TERCEROS);
  const g = await c.match(pedido);
  if (g) return g;
  const r = await fetch(pedido);
  if (r.ok) c.put(pedido, r.clone()).catch(() => {});
  return r;
}

/* Lo del sitio sí cambia: primero la red, y sin red lo guardado. */
async function primeroRed(pedido) {
  const c = await caches.open(SITIO);
  try {
    const red = fetch(pedido, { cache: 'no-cache' });
    const lenta = new Promise((listo) => setTimeout(async () => listo(await c.match(pedido, { ignoreSearch: true })), 4000));
    const r = (await Promise.race([red, lenta])) || (await red);
    if (r.ok) c.put(pedido, r.clone()).catch(() => {});
    return r;
  } catch (err) {
    const g = await c.match(pedido, { ignoreSearch: true });
    if (g) return g;
    if (pedido.mode === 'navigate') {
      const inicio = await c.match('./');
      if (inicio) return inicio;
    }
    throw err;
  }
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (url.href.startsWith(ENTRADA)) {
    e.respondWith(url.pathname.endsWith('/probar') ? new Response('corriente') : leer(url));
    return;
  }
  if (e.request.method !== 'GET') return;
  if (url.search === '?antes') return; /* medida de prueba, directo de la red */
  if (url.href.startsWith(BASE + 'terceros/pyodide/ligero/') && url.pathname.endsWith('.bin')) return;
  if (url.href.startsWith(BASE + 'terceros/') || url.href.startsWith('https://cdn.jsdelivr.net/pyodide/')) e.respondWith(primeroGuardado(e.request));
  else if (url.href.startsWith(BASE)) e.respondWith(primeroRed(e.request));
});
