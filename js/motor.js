/* Motor de Corriente: decide quién corre cada lenguaje y cuida que nada se trabe.
   (c) 2026 Claudia Isabel Figueroa. Todos los derechos reservados. */
(function (C) {
  'use strict';

  let base = '';
  try { base = new URL('./', document.baseURI).href; } catch (e) { /* página abierta desde un archivo suelto */ }
  const R = C.RUTAS = Object.assign({
    pyodide: base + 'terceros/pyodide/',
    ligero: base + 'terceros/pyodide/ligero/',
    fzstd: base + 'terceros/fzstd/fzstd.mjs',
    paquetes: 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/',
    ayudante: base + 'py/ayudante.py',
    typescript: base + 'terceros/typescript/typescript.js',
    tsBibliotecas: base + 'terceros/typescript/bibliotecas.json',
    tsMensajes: base + 'terceros/typescript/mensajes-es.json',
    react: base + 'terceros/react/',
    sqljs: base + 'terceros/sqljs/',
    entrada: null,
    trabajadorPython: base + 'js/trabajador-python.js',
    trabajadorJs: base + 'js/trabajador-js.js'
  }, C.RUTAS || {});

  /* Solo para pruebas: ?entrada=espera o ?entrada=repetir fuerza una de las formas de pedir datos. */
  const forzar = new URLSearchParams(location.search).get('entrada') || undefined;

  /* Leer navigator.serviceWorker puede fallar cuando la página está dentro de otra. */
  let sw = null;
  try { sw = C.SIN_SERVICIO ? null : navigator.serviceWorker || null; } catch (e) { sw = null; }

  let servicio = null;
  C.servicioListo = (async () => {
    if (!sw) return;
    try {
      await sw.register('sw.js');
      if (!sw.controller) {
        await Promise.race([
          new Promise((r) => sw.addEventListener('controllerchange', r, { once: true })),
          new Promise((r) => setTimeout(r, 4000))
        ]);
      }
      servicio = sw.controller;
      if (servicio) R.entrada = base + '__entrada__/';
    } catch (e) { /* el sitio funciona igual, solo que sin guardarse para usarlo sin internet */ }
  })();
  if (sw) sw.addEventListener('controllerchange', () => { servicio = sw.controller; });

  C.guardarParaDespues = () => {
    if (servicio) servicio.postMessage({ tipo: 'guardar', archivos: ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide-lock.json'].map((f) => R.pyodide + f).concat(R.fzstd) });
  };

  /* Un trabajador que se puede apagar y volver a encender. */
  function crearPuesto(url, modulo) {
    /* encendido: ya se puede usar. A diferencia de listo, no cuenta mientras carga. */
    const puesto = { w: null, listo: null, encendido: false, oye: null, modo: null, ocupado: false };
    puesto.encender = () => {
      if (puesto.listo) return puesto.listo;
      const intento = puesto.listo = (async () => {
        const paquete = modulo && R.ligero && !armado ? await C.paquetePython(R.ligero) : null;
        await C.servicioListo;
        const comienzo = performance.now();
        if (modulo) C.ponerCarga({ fase: 'enciende' });
        const w = puesto.w = new Worker(url, modulo ? { type: 'module' } : undefined);
        await new Promise((bien, mal) => {
          w.onmessage = (e) => {
            const m = e.data;
            if (m.tipo === 'listo') {
              puesto.modo = m.modo;
              puesto.version = m.version;
              puesto.encendido = true;
              if (modulo) { C.carga.tiempos.encendido = Math.round(performance.now() - comienzo); C.ponerCarga({ fase: 'lista' }); }
              bien();
            } else if (m.tipo === 'armado') armado = { modulo: m.modulo, base: m.base, extra: m.extra };
            else if (m.tipo === 'falla') mal(new Error(m.mensaje));
            else if (puesto.oye) puesto.oye(m);
          };
          w.onerror = (e) => { e.preventDefault && e.preventDefault(); mal(new Error(e.message || 'No se pudo cargar')); };
          w.postMessage({ tipo: 'preparar', rutas: R, forzar, ayudante: C.AYUDANTE, paquete, armado });
        });
        w.onmessage = (e) => {
          if (puesto.w !== w) return;
          if (e.data.tipo === 'mirado') { if (mirando && mirando.n === e.data.n) mirando.listo(e.data.nota); } else if (puesto.oye) puesto.oye(e.data);
        };
        w.onerror = (e) => { if (puesto.oye) puesto.oye({ tipo: 'falla', mensaje: e.message || 'El programa se detuvo' }); };
      })();
      intento.catch((e) => { if (puesto.listo === intento) { puesto.apagar(); if (modulo) C.ponerCarga({ fase: 'falla', motivo: String(e && e.message || e) }); } });
      return intento;
    };
    puesto.apagar = () => {
      if (puesto.w) puesto.w.terminate();
      puesto.w = null;
      puesto.listo = null;
      puesto.encendido = false;
      puesto.ocupado = false;
    };
    return puesto;
  }

  /* Python ya descomprimido y compilado: así volver a encenderlo es rápido. */
  let armado = null;
  const python = crearPuesto(R.trabajadorPython, true);
  const js = crearPuesto(R.trabajadorJs, false);
  C.puestos = { python, js };
  C.pythonListo = () => python.encendido;
  /* Lo pequeño se pide a la vez que lo grande, para no hacer fila después. */
  if (R.ligero && base) setTimeout(() => { for (const f of [R.pyodide + 'pyodide.mjs', R.pyodide + 'pyodide.asm.mjs', R.pyodide + 'pyodide-lock.json', R.fzstd]) fetch(f).then((r) => r.arrayBuffer()).catch(() => {}); }, 0);
  const retomar = () => { if (C.carga.fase === 'falla' && !document.hidden) C.prepararPython(); };
  addEventListener('online', retomar);
  document.addEventListener('visibilitychange', retomar);
  C.prepararPython = () => python.encender().then(C.guardarParaDespues, () => {});

  let actual = null;
  let mirando = null;
  let vueltas = 0;
  let cuenta = 0;

  const sinCarga = (e) => ({ ok: false, error: { titulo: 'No se pudo cargar', que: 'Se cortó la descarga. Lo que ya bajó quedó guardado.', revisa: 'Revisa tu conexión a internet y vuelve a tocar Correr: sigue donde iba.', linea: null, original: String(e && e.message || e) } });

  function correrEnPuesto(puesto, m, o) {
    cuenta += 1;
    const id = Date.now().toString(36) + '-' + cuenta;
    const esPy = puesto === python;
    const semilla = Math.floor(Math.random() * 1e9);
    const respuestas = [];
    let visto = 0;
    let fotos = 0;
    let fotosVuelta = 0;
    let vivo = true;
    let desocupado = null;
    let reloj = 0;
    let marcarDesocupado = () => {};

    const acabar = (r) => {
      if (!vivo) return;
      vivo = false;
      clearTimeout(reloj);
      puesto.ocupado = false;
      if (actual === mando) actual = null;
      o.alTerminar(r);
    };

    const oir = (x) => {
      if (!vivo) return;
      if (x.tipo === 'estado') o.alEstado(x.texto);
      else if (x.tipo === 'empieza') o.alEstado('');
      else if (x.tipo === 'texto') { visto += esPy ? [...x.texto].length : x.texto.length; o.alTexto(x.texto); }
      else if (x.tipo === 'imagen') { fotosVuelta += 1; if (fotosVuelta > fotos) { fotos += 1; o.alImagen(x.src); } }
      else if (x.tipo === 'pide') {
        if (puesto.modo === 'repetir') {
          desocupado = new Promise((r) => { marcarDesocupado = r; });
          /* Si el programa atrapa la señal y sigue dando vueltas, se reinicia. */
          reloj = setTimeout(() => { puesto.apagar(); marcarDesocupado(); }, 1500);
        }
        o.alPedir(x.aviso);
      } else if (x.tipo === 'repite') { clearTimeout(reloj); marcarDesocupado(); }
      else if (x.tipo === 'termina') acabar(x);
      else if (x.tipo === 'falla') acabar({ ok: false, error: { titulo: 'El programa se detuvo', que: 'Algo falló al correrlo.', revisa: 'Prueba de nuevo.', linea: null, original: x.mensaje } });
    };

    const lanzar = async () => {
      try {
        if (!esPy && !puesto.encendido) o.alEstado('Preparando');
        puesto.oye = oir;
        await puesto.encender();
        if (!vivo) return;
        puesto.oye = oir;
        puesto.ocupado = true;
        fotosVuelta = 0;
        puesto.w.postMessage(Object.assign({ tipo: 'correr', id, respuestas, semilla, saltar: visto }, m));
      } catch (e) {
        acabar(sinCarga(e));
      }
    };

    const mando = {
      responder(dato) {
        if (!vivo) return;
        if (puesto.modo === 'pausa') puesto.w.postMessage({ tipo: 'responder', dato });
        else if (puesto.modo === 'espera') servicio.postMessage({ tipo: 'respuesta', id, dato });
        else { respuestas.push(dato); Promise.resolve(desocupado).then(() => { if (vivo) lanzar(); }); }
      },
      detener(callado) {
        if (!vivo) return;
        /* Si Python todavía está cargando, solo se cancela el programa: la carga sigue. */
        if (puesto.encendido || !esPy) puesto.apagar();
        if (callado) { vivo = false; clearTimeout(reloj); if (actual === mando) actual = null; o.alTerminar({ ok: false, detenido: true, callado: true }); }
        else acabar({ ok: false, detenido: true });
        puesto.encender().catch(() => {});
      }
    };
    lanzar();
    return mando;
  }

  /* --------------------------------------------------------------- SQL */
  let sql = null;
  function cargarGuion(src) {
    return new Promise((bien, mal) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = bien;
      s.onerror = () => { s.remove(); mal(new Error('No se pudo descargar')); };
      document.head.append(s);
    });
  }

  function explicarSql(m) {
    let c;
    if ((c = m.match(/no such table: (.+)/))) return ['No existe la tabla ' + c[1], 'Las tablas de práctica son paneles e instalaciones.', 'Revisa cómo está escrito el nombre.'];
    if ((c = m.match(/no such column: (.+)/))) return ['No existe la columna ' + c[1], 'Esa columna no está en la tabla que usas.', 'Si es un texto, va entre comillas simples: \'' + c[1] + '\'.'];
    if ((c = m.match(/near "(.+?)": syntax error/))) return ['Algo no cuadra cerca de ' + c[1], 'El orden es SELECT, FROM, WHERE, GROUP BY y ORDER BY.', 'Revisa comas, comillas y que cada consulta termine en punto y coma.'];
    if (/incomplete input/.test(m)) return ['La consulta quedó a medias', 'Falta algo al final.', 'Revisa que cada paréntesis y cada comilla tenga su pareja.'];
    if ((c = m.match(/ambiguous column name: (.+)/))) return [c[1] + ' está en dos tablas', 'La base no sabe cuál quieres.', 'Escribe antes la tabla y un punto, como p.' + c[1] + '.'];
    if ((c = m.match(/table (.+) already exists/))) return ['La tabla ' + c[1] + ' ya existe', 'No se puede crear dos veces.', 'Usa otro nombre.'];
    return ['La base de datos no entendió la consulta', 'Abajo está el mensaje original.', 'Revisa la consulta parte por parte.'];
  }

  function correrSql(codigo, o) {
    let vivo = true;
    (async () => {
      try {
        if (!sql) {
          o.alEstado('Preparando la base de datos');
          if (!window.initSqlJs) await cargarGuion(R.sqljs + 'sql-wasm.js');
          sql = await window.initSqlJs({ locateFile: (f) => R.sqljs + f });
        }
      } catch (e) { if (vivo) o.alTerminar(sinCarga(e)); return; }
      if (!vivo) return;
      o.alEstado('');
      const db = new sql.Database();
      try {
        db.run(C.BASE_SQL);
        let tablas = 0;
        for (const st of db.iterateStatements(codigo)) {
          const columnas = st.getColumnNames();
          const filas = [];
          let mas = 0;
          while (st.step()) { if (filas.length < 200) filas.push(st.get()); else mas += 1; }
          if (columnas.length) { tablas += 1; o.alTabla(columnas, filas, mas); }
        }
        if (!tablas) o.alTexto('Listo. No hay nada que mostrar: agrega un SELECT para ver datos.\n');
        o.alTerminar({ ok: true });
      } catch (e) {
        const m = String(e && e.message || e);
        const [titulo, que, revisa] = explicarSql(m);
        o.alTerminar({ ok: false, error: { titulo, que, revisa, linea: null, original: m } });
      } finally { db.close(); }
    })();
    return { responder() {}, detener() { vivo = false; } };
  }

  /* ------------------------------------------------- páginas y React */
  const ESPIA = '<script>(function(){var d=function(t,x){parent.postMessage({corriente:NUM,tipo:t,texto:x},"*")};var v=function(x){if(typeof x==="string")return x;if(x instanceof Error)return x.name+": "+x.message;try{var j=JSON.stringify(x);return j===undefined?String(x):j}catch(e){return String(x)}};["log","info","warn","error"].forEach(function(n){console[n]=function(){d("texto",[].map.call(arguments,v).join(" ")+"\\n")}});addEventListener("error",function(e){d("error",e.message||"No se pudo cargar un archivo")});addEventListener("unhandledrejection",function(e){d("error",v(e.reason))})})()<\/script>';

  function correrPagina(html, o) {
    cuenta += 1;
    const num = cuenta;
    const marco = document.createElement('iframe');
    marco.setAttribute('sandbox', 'allow-scripts allow-forms allow-modals allow-popups');
    marco.title = 'Tu página';
    let fallo = false;
    const oir = (e) => {
      if (e.source !== marco.contentWindow || !e.data || e.data.corriente !== num) return;
      if (e.data.tipo === 'texto') o.alTexto(e.data.texto);
      else if (!fallo) {
        fallo = true;
        const m = e.data.texto;
        const [titulo, que, revisa] = /is not defined|variable:/.test(m) ? ['Hay un nombre que no existe', 'El JavaScript de tu página usa algo que no se ha creado.', 'Revisa cómo está escrito. Las mayúsculas cuentan.'] : ['El JavaScript de tu página tiene un error', 'Lo demás de la página se ve igual.', 'Revisa la parte de script.'];
        o.alAviso({ titulo, que, revisa, linea: null, original: m });
      }
    };
    window.addEventListener('message', oir);
    const cabeza = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' + ESPIA.replace('NUM', num);
    marco.srcdoc = cabeza + html.replace(/^\s*<!doctype[^>]*>/i, '');
    o.alPagina(marco);
    setTimeout(() => o.alTerminar({ ok: true }), 60);
    return { responder() {}, detener() { window.removeEventListener('message', oir); } };
  }

  function correrReact(codigo, o) {
    let vivo = true;
    let mando = null;
    (async () => {
      try {
        o.alEstado('Preparando React');
        js.oye = (m) => { if (vivo && m.tipo === 'estado') o.alEstado(m.texto.replace('TypeScript', 'React')); };
        await js.encender();
        const r = await new Promise((bien, mal) => {
          js.oye = (m) => { if (m.tipo === 'compilado') bien(m); else if (m.tipo === 'falla') mal(new Error(m.mensaje)); else if (m.tipo === 'estado') o.alEstado('Preparando React (solo la primera vez)'); };
          js.w.postMessage({ tipo: 'jsx', codigo });
        });
        if (!vivo) return;
        o.alEstado('');
        if (r.avisos.length) {
          const a = r.avisos[0];
          o.alTerminar({ ok: false, error: { titulo: 'Hay algo mal escrito', que: a.texto, revisa: 'Revisa que cada etiqueta tenga su cierre y cada { su }.', linea: a.linea, original: 'TS' + a.numero } });
          return;
        }
        const seguro = JSON.stringify(r.js).replace(/<\//g, '<\\/');
        const html = `<style>body{font-family:system-ui,sans-serif;padding:16px;margin:0}</style><div id="root"></div>
${(R.reactArchivos || [R.react + "react.production.min.js", R.react + "react-dom.production.min.js"]).map((f) => `<script src="${f}"><\/script>`).join("")}
<script>(function(){var usado=false,crear=function(n){usado=true;return ReactDOM.createRoot(n)};
var m={exports:{}},pedir=function(n){if(n==="react")return React;if(/^react-dom/.test(n))return Object.assign({},ReactDOM,{createRoot:crear});if(/\\.css$/.test(n))return{};throw new Error("Aquí solo está disponible react: "+n)};
var f=new Function("React","ReactDOM","require","module","exports",${seguro}+"\\n;return typeof App!=='undefined'?App:null");
var A=f(React,Object.assign({},ReactDOM,{createRoot:crear}),pedir,m,m.exports)||m.exports.default;
if(!usado){if(!A)throw new Error("Falta un componente llamado App");crear(document.getElementById("root")).render(React.createElement(A))}})()<\/script>`;
        mando = correrPagina(html, o);
      } catch (e) { if (vivo) o.alTerminar(sinCarga(e)); }
    })();
    return { responder() {}, detener() { vivo = false; if (mando) mando.detener(); } };
  }

  /* o: alEstado, alTexto, alImagen, alTabla, alPagina, alAviso, alPedir, alTerminar */
  C.correr = function (len, codigo, o) {
    if (actual) actual.detener(true);
    let m;
    if (len === 'python') m = correrEnPuesto(python, { codigo }, o);
    else if (len === 'javascript' || len === 'typescript') m = correrEnPuesto(js, { codigo, ts: len === 'typescript' }, o);
    else if (len === 'sql') m = correrSql(codigo, o);
    else if (len === 'html') m = correrPagina(codigo, o);
    else m = correrReact(codigo, o);
    if (len === 'python' || len === 'javascript' || len === 'typescript') actual = m;
    return m;
  };

  /* Revisa sin correr, mientras se escribe. Da null si Python está ocupado o llegó algo más nuevo. */
  C.mirar = async function (codigo, ejercicio) {
    const n = vueltas += 1;
    try { await python.encender(); } catch (e) { return null; }
    if (actual || n !== vueltas) return null;
    return new Promise((bien) => {
      const reloj = setTimeout(() => bien(null), 4000);
      if (mirando) mirando.listo(null);
      mirando = { n, listo: (x) => { clearTimeout(reloj); bien(n === vueltas ? x : null); } };
      python.w.postMessage({ tipo: 'mirar', n, codigo, ejercicio });
    });
  };

  C.revisar = async function (codigo, ejercicio, alEstado) {
    if (actual) actual.detener(true);
    try {
      if (!python.encendido) alEstado('Preparando Python');
      python.oye = (m) => { if (m.tipo === 'estado') alEstado(m.texto); };
      await python.encender();
    } catch (e) { return { ok: false, mensaje: 'No se pudo cargar Python. Revisa tu conexión y prueba de nuevo.' }; }
    alEstado('Revisando');
    return new Promise((bien) => {
      const reloj = setTimeout(() => {
        python.apagar();
        python.encender().catch(() => {});
        bien({ ok: false, mensaje: 'Tu programa no terminó. Casi siempre es un ciclo que nunca se detiene: revisa que adentro cambie algún valor.' });
      }, 12000);
      python.oye = (m) => {
        if (m.tipo === 'revisado') { clearTimeout(reloj); bien(m); }
        else if (m.tipo === 'falla') { clearTimeout(reloj); bien({ ok: false, mensaje: 'No se pudo revisar: ' + m.mensaje }); }
      };
      python.w.postMessage({ tipo: 'revisar', codigo, ejercicio });
    });
  };
})(window.Corriente = window.Corriente || {});
