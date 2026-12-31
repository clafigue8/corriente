/* Python de Corriente: corre en segundo plano para que la página no se trabe.
   (c) 2026 Claudia Isabel Figueroa. Todos los derechos reservados. */
let py = null;
let ejecutar = null;
let revisar = null;
let mirar = null;
let modo = 'repetir';
let rutas = null;
const decir = (tipo, datos) => self.postMessage(Object.assign({ tipo }, datos));

/* Tres maneras de esperar una respuesta de input(), según lo que permita el navegador:
   pausa   el navegador sabe pausar Python (JSPI)
   espera  una petición que el trabajador de servicio contesta cuando la persona responde
   repetir se vuelve a correr el programa con las respuestas que ya se dieron */
function pedirEsperando(id, aviso) {
  decir('pide', { aviso });
  let fallos = 0;
  for (;;) {
    let r;
    try {
      r = new XMLHttpRequest();
      r.open('GET', rutas.entrada + 'leer?id=' + id + '&t=' + Date.now(), false);
      r.send();
    } catch (e) {
      r = null;
    }
    if (r && r.status === 200) return JSON.parse(r.responseText).dato;
    if (!r || r.status !== 202) {
      fallos += 1;
      if (fallos > 600) return '';
      const fin = Date.now() + 250;
      while (Date.now() < fin);
    } else {
      fallos = 0;
    }
  }
}

function hayEspera() {
  if (!rutas.entrada) return false;
  try {
    const r = new XMLHttpRequest();
    r.open('GET', rutas.entrada + 'probar', false);
    r.send();
    return r.status === 200 && r.responseText === 'corriente';
  } catch (e) {
    return false;
  }
}

async function preparar(m) {
  rutas = m.rutas;
  decir('estado', { texto: 'Preparando Python' });
  const { loadPyodide } = await import(rutas.pyodide + 'pyodide.mjs');
  py = await loadPyodide({ indexURL: rutas.pyodide, packageBaseUrl: rutas.paquetes });
  const texto = m.ayudante || await (await fetch(rutas.ayudante)).text();
  py.FS.writeFile('/home/pyodide/ayudante_corriente.py', texto);
  py.runPython('import sys\nsys.path.insert(0, "/home/pyodide")\nimport ayudante_corriente');
  const modulo = py.pyimport('ayudante_corriente');
  ejecutar = modulo.ejecutar;
  revisar = modulo.revisar;
  mirar = modulo.mirar;
  py.FS.mkdirTree('/home/pyodide/trabajo');
  py.FS.chdir('/home/pyodide/trabajo');
  let pausa = false;
  try { pausa = 'Suspending' in WebAssembly && await py.runPythonAsync('from pyodide.ffi import can_run_sync\ncan_run_sync()'); } catch (e) { /* no se puede pausar */ }
  modo = m.forzar || (pausa ? 'pausa' : hayEspera() ? 'espera' : 'repetir');
  decir('listo', { modo, version: py.runPython('sys.version.split()[0]') });
}

async function paquetes(codigo) {
  if (!/^\s*(import|from)\s/m.test(codigo)) return null;
  if (rutas.sinPaquetes) {
    const p = codigo.match(/^\s*(?:import|from)\s+(numpy|matplotlib|pandas|sympy|scipy|networkx|PIL|sklearn)\b/m);
    return p ? 'sin:' + p[1] : null;
  }
  let avisado = false;
  try {
    await py.loadPackagesFromImports(codigo, {
      messageCallback: (t) => {
        if (/^Loading/.test(t) && !avisado) {
          avisado = true;
          decir('estado', { texto: 'Descargando herramientas (solo la primera vez)' });
        }
      },
      errorCallback: () => {}
    });
    return null;
  } catch (e) {
    return String(e && e.message || e);
  }
}

let respuesta = null;

async function correr(m) {
  const fallo = await paquetes(m.codigo);
  decir('empieza', {});
  if (fallo && fallo.startsWith('sin:')) {
    decir('termina', { ok: false, error: { titulo: fallo.slice(4) + ' no está en esta copia', que: 'Las gráficas y las herramientas de cálculo se bajan de internet, y esta copia privada no puede hacerlo.', revisa: 'Este programa sí corre en la versión de GitHub.', linea: null, original: '' } });
    return;
  }
  if (fallo) {
    decir('termina', { ok: false, error: { titulo: 'No se pudo descargar una herramienta', que: 'Este programa usa un módulo que se baja de internet la primera vez.', revisa: 'Revisa tu conexión y corre de nuevo. Después queda guardado.', linea: null, original: fallo.split('\n')[0] } });
    return;
  }
  const emitir = (t) => decir('texto', { texto: t });
  const mostrar = (b64) => decir('imagen', { src: 'data:image/png;base64,' + b64 });
  let texto;
  if (modo === 'pausa') {
    const puente = py.runPython('from pyodide.ffi import run_sync\ndef _p(f):\n    return lambda aviso: run_sync(f(aviso))\n_p');
    const pedir = puente((aviso) => {
      decir('pide', { aviso });
      return new Promise((listo) => { respuesta = listo; });
    });
    texto = await ejecutar.callPromising(m.codigo, emitir, pedir, mostrar);
  } else if (modo === 'espera') {
    texto = ejecutar(m.codigo, emitir, (aviso) => pedirEsperando(m.id, aviso), mostrar);
  } else {
    texto = ejecutar(m.codigo, emitir, (aviso) => decir('pide', { aviso }), mostrar, JSON.stringify(m.respuestas || []), m.semilla || 1, m.saltar || 0);
  }
  const r = JSON.parse(texto);
  if (r.espera) decir('repite', { emitido: r.emitido });
  else decir('termina', r);
}

self.onmessage = async (ev) => {
  const m = ev.data;
  try {
    if (m.tipo === 'preparar') await preparar(m);
    else if (m.tipo === 'correr') await correr(m);
    else if (m.tipo === 'responder') { if (respuesta) { const r = respuesta; respuesta = null; r(m.dato); } }
    else if (m.tipo === 'mirar') decir('mirado', { n: m.n, nota: JSON.parse(mirar(m.codigo, JSON.stringify(m.ejercicio || null))) });
    else if (m.tipo === 'revisar') {
      await paquetes(m.codigo);
      decir('revisado', JSON.parse(revisar(m.codigo, JSON.stringify(m.ejercicio))));
    }
  } catch (e) {
    decir('falla', { mensaje: String(e && e.message || e) });
  }
};
