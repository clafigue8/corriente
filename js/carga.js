/* Descarga de Python por partes: muestra cuánto falta, sigue donde iba si se corta
   la conexión y guarda cada parte para la próxima visita.
   (c) 2026 Claudia Isabel Figueroa. Todos los derechos reservados. */
(function (C) {
  'use strict';
  const LIGERO = {"version": "6855ddf9", "partes": [196608, 196608, 196608, 196608, 196608, 196608, 196608, 196608, 196608, 196608, 196608, 196608, 196608, 196608, 196608, 196608, 196608, 196608, 196608, 196608, 71712], "nucleo": 2889821, "total": 4003872};
  const DESPENSA = 'corriente-terceros-1';
  const PACIENCIA = 20000; /* sin recibir nada en este tiempo, esa parte se pide otra vez */
  const INTENTOS = 6;

  const oyentes = new Set();
  const carga = C.carga = { fase: 'nada', hecho: 0, total: LIGERO.total, deRed: 0, guardado: false, tiempos: {} };
  C.alCargar = (f) => { oyentes.add(f); f(carga); return () => oyentes.delete(f); };
  const poner = C.ponerCarga = (x) => { Object.assign(carga, x); oyentes.forEach((f) => f(carga)); };
  const dormir = (t) => new Promise((r) => setTimeout(r, t));

  async function abrirDespensa() {
    try { return await caches.open(DESPENSA); } catch (e) { return null; }
  }

  /* Baja una parte. Si deja de llegar información, corta y lanza un error para reintentar. */
  async function bajarParte(url, largo, alAvanzar) {
    const corte = new AbortController();
    let reloj = setTimeout(() => corte.abort(), PACIENCIA);
    const vivo = () => { clearTimeout(reloj); reloj = setTimeout(() => corte.abort(), PACIENCIA); };
    let llevo = 0;
    try {
      const r = await fetch(url, { signal: corte.signal });
      if (!r.ok) throw Object.assign(new Error('Respuesta ' + r.status), { noEsta: r.status === 403 || r.status === 404 });
      vivo();
      const datos = new Uint8Array(largo);
      if (r.body && r.body.getReader) {
        const lector = r.body.getReader();
        for (;;) {
          const { done, value } = await lector.read();
          if (done) break;
          vivo();
          if (llevo + value.length > largo) throw new Error('Una parte llegó distinta');
          datos.set(value, llevo);
          llevo += value.length;
          alAvanzar(value.length);
        }
      } else {
        const todo = new Uint8Array(await r.arrayBuffer());
        if (todo.length !== largo) throw new Error('Una parte llegó distinta');
        datos.set(todo);
        llevo = largo;
        alAvanzar(largo);
      }
      if (llevo !== largo) throw new Error('Una parte llegó incompleta');
      return datos;
    } catch (e) {
      alAvanzar(-llevo);
      throw e;
    } finally { clearTimeout(reloj); }
  }

  async function bajarTodo(carpeta) {
    const inicio = performance.now();
    const despensa = await abrirDespensa();
    const direccion = (i) => carpeta + LIGERO.version + '-' + String(i).padStart(2, '0') + '.bin';
    const partes = new Array(LIGERO.partes.length);
    const faltan = [];
    let hecho = 0;
    await Promise.all(LIGERO.partes.map(async (largo, i) => {
      try {
        const g = despensa && await despensa.match(direccion(i));
        const b = g && new Uint8Array(await g.arrayBuffer());
        if (b && b.length === largo) { partes[i] = b; hecho += largo; return; }
      } catch (e) { /* se baja de nuevo */ }
      faltan.push(i);
    }));
    faltan.sort((a, b) => a - b);
    poner({ hecho, fase: faltan.length ? 'baja' : 'enciende', guardado: !faltan.length, deRed: 0 });

    let ultimo = performance.now();
    let mal = null;
    const vigia = setInterval(() => {
      if (carga.fase === 'baja' && performance.now() - ultimo > 7000) poner({ fase: 'lenta' });
    }, 1000);
    const sumar = (n) => {
      hecho += n;
      if (n > 0) ultimo = performance.now();
      poner({ hecho, deRed: carga.deRed + Math.max(n, 0), fase: n > 0 ? 'baja' : carga.fase });
    };
    const trabajar = async () => {
      while (faltan.length && !mal) {
        const i = faltan.shift();
        for (let vez = 1; ; vez += 1) {
          try {
            partes[i] = await bajarParte(direccion(i), LIGERO.partes[i], sumar);
            if (despensa) despensa.put(direccion(i), new Response(partes[i].slice(), { headers: { 'content-type': 'application/octet-stream' } })).catch(() => {});
            break;
          } catch (e) {
            if (e.noEsta || vez >= (C.SIN_SERVICIO && !carga.deRed ? 2 : INTENTOS)) { mal = mal || e; return; }
            await dormir(Math.min(800 * vez, 4000));
            if (mal) return;
          }
        }
      }
    };
    try { await Promise.all([1, 2, 3, 4].map(trabajar)); } finally { clearInterval(vigia); }
    /* Si aquí no se pueden pedir las partes, Python se baja completo, sin avance. */
    if (mal && (mal.noEsta || (C.SIN_SERVICIO && !carga.deRed && navigator.onLine !== false))) { poner({ fase: 'enciende', guardado: false }); return null; }
    if (mal) throw mal;
    carga.tiempos.descarga = Math.round(performance.now() - inicio);
    const junto = new Uint8Array(LIGERO.total);
    let lugar = 0;
    for (const p of partes) { junto.set(p, lugar); lugar += p.length; }
    return { junto, nucleo: LIGERO.nucleo, extra: carpeta + LIGERO.version + '-extra.zip' };
  }

  let bajando = null;
  /* Lo que ya se bajó no se pierde aunque la persona toque Detener o cambie de pantalla. */
  C.paquetePython = (carpeta) => {
    if (!bajando) {
      bajando = bajarTodo(carpeta);
      bajando.catch((e) => { bajando = null; poner({ fase: 'falla', motivo: String(e && e.message || e) }); });
    }
    return bajando;
  };
})(window.Corriente = window.Corriente || {});
