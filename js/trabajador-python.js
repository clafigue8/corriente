/* Python de Corriente: corre en segundo plano para que la página no se trabe.
   (c) 2026 Claudia Isabel Figueroa. Todos los derechos reservados. */
let py = null;
let ejecutar = null;
let revisar = null;
let mirar = null;
let modo = 'repetir';
let rutas = null;
const FALTAN = '__hello__ __phello__ _ast_unparse _compat_pickle _markupbase _py_abc _pydatetime _pyio _pylong _pyrepl _sysconfigdata__emscripten_wasm32-emscripten _threading_local antigravity argparse asyncio.__main__ asyncio.proactor_events asyncio.tools asyncio.windows_events asyncio.windows_utils bdb cProfile cmd code colorsys compileall compression.bz2 compression.gzip compression.lzma compression.zlib concurrent.futures.interpreter concurrent.futures.process concurrent.futures.thread concurrent.interpreters concurrent.interpreters._crossinterp concurrent.interpreters._queues configparser ctypes doctest email._encoded_words email._header_value_parser email._parseaddr email._policybase email.base64mime email.charset email.contentmanager email.encoders email.errors email.feedparser email.generator email.header email.headerregistry email.iterators email.message email.mime email.mime.application email.mime.audio email.mime.base email.mime.image email.mime.message email.mime.multipart email.mime.nonmultipart email.mime.text email.parser email.policy email.quoprimime email.utils encodings._win_cp_codecs encodings.big5 encodings.big5hkscs encodings.bz2_codec encodings.charmap encodings.cp037 encodings.cp1006 encodings.cp1026 encodings.cp1125 encodings.cp1140 encodings.cp1250 encodings.cp1251 encodings.cp1253 encodings.cp1254 encodings.cp1255 encodings.cp1256 encodings.cp1257 encodings.cp1258 encodings.cp273 encodings.cp424 encodings.cp500 encodings.cp720 encodings.cp737 encodings.cp775 encodings.cp850 encodings.cp852 encodings.cp855 encodings.cp856 encodings.cp857 encodings.cp858 encodings.cp860 encodings.cp861 encodings.cp862 encodings.cp863 encodings.cp864 encodings.cp865 encodings.cp866 encodings.cp869 encodings.cp874 encodings.cp875 encodings.cp932 encodings.cp949 encodings.cp950 encodings.euc_jis_2004 encodings.euc_jisx0213 encodings.euc_jp encodings.euc_kr encodings.gb18030 encodings.gb2312 encodings.gbk encodings.hp_roman8 encodings.hz encodings.iso2022_jp encodings.iso2022_jp_1 encodings.iso2022_jp_2 encodings.iso2022_jp_2004 encodings.iso2022_jp_3 encodings.iso2022_jp_ext encodings.iso2022_kr encodings.iso8859_10 encodings.iso8859_11 encodings.iso8859_13 encodings.iso8859_14 encodings.iso8859_15 encodings.iso8859_16 encodings.iso8859_2 encodings.iso8859_3 encodings.iso8859_4 encodings.iso8859_5 encodings.iso8859_6 encodings.iso8859_7 encodings.iso8859_8 encodings.iso8859_9 encodings.johab encodings.koi8_r encodings.koi8_t encodings.koi8_u encodings.kz1048 encodings.mac_arabic encodings.mac_croatian encodings.mac_cyrillic encodings.mac_farsi encodings.mac_greek encodings.mac_iceland encodings.mac_latin2 encodings.mac_roman encodings.mac_romanian encodings.mac_turkish encodings.mbcs encodings.oem encodings.palmos encodings.ptcp154 encodings.quopri_codec encodings.rot_13 encodings.shift_jis encodings.shift_jis_2004 encodings.shift_jisx0213 encodings.tis_620 encodings.undefined encodings.utf_16_be encodings.utf_16_le encodings.utf_32_be encodings.utf_32_le encodings.utf_7 encodings.uu_codec encodings.zlib_codec filecmp fileinput ftplib getopt gettext graphlib gzip html http imaplib importlib.metadata._adapters importlib.metadata._text importlib.metadata.diagnose importlib.readers importlib.resources._adapters importlib.resources._itertools importlib.resources.readers importlib.resources.simple importlib.simple json.__main__ json.tool logging.config logging.handlers mailbox mimetypes modulefinder multiprocessing netrc nturl2path optparse pathlib._local pathlib.types pdb pickle pickletools pkgutil plistlib poplib profile pstats pty py_compile pyclbr pydoc pyodide._core pyodide._nodesock_transport pyodide._run_js pyodide.console pyodide.ffi.wrappers quopri rlcompleter runpy sched shelve shlex smtplib socketserver sqlite3 sre_compile sre_constants sre_parse string.templatelib symtable sysconfig tabnanny this timeit tomllib trace tracemalloc tty unittest urllib.error urllib.request urllib.response urllib.robotparser wave webbrowser wsgiref xml xmlrpc zipapp zipfile.__main__ zoneinfo';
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

/* Descomprime y compila lo que bajó la página. El resultado vuelve a la página
   para que encender Python otra vez no repita este trabajo. */
async function desarmar(p) {
  const { decompress } = await import(rutas.fzstd);
  const modulo = await WebAssembly.compile(decompress(p.junto.subarray(0, p.nucleo)));
  const base = decompress(p.junto.subarray(p.nucleo));
  const armado = { modulo, base, extra: p.extra };
  try { decir('armado', armado); } catch (e) { /* no se puede compartir: se repetirá */ }
  return armado;
}

/* Los módulos poco usados se bajan solo cuando un programa los pide. */
const BUSCADOR = `
def _buscador(traer):
    import sys, zipimport
    class Buscador:
        ruta = None
        dentro = None
        def find_spec(self, nombre, camino=None, destino=None):
            if self.ruta is None:
                raiz = nombre.partition('.')[0]
                if raiz not in FALTAN and nombre not in FALTAN:
                    return None
                datos = traer()
                if datos is None:
                    return None
                with open('/lib/python_extra.zip', 'wb') as f:
                    f.write(datos.to_py())
                self.ruta = '/lib/python_extra.zip'
            arriba = nombre.rpartition('.')[0].replace('.', '/')
            try:
                return zipimport.zipimporter(self.ruta + ('/' + arriba if arriba else '')).find_spec(nombre)
            except zipimport.ZipImportError:
                return None
    sys.meta_path.append(Buscador())
_buscador`;

async function encenderLigero(loadPyodide, a) {
  const pedir = self.fetch;
  const encender = WebAssembly.instantiateStreaming;
  const nucleo = rutas.pyodide + 'pyodide.asm.wasm';
  const base = rutas.pyodide + 'python_stdlib.zip';
  self.fetch = (u, o) => {
    const d = String(u && u.url || u);
    if (d === nucleo) return Promise.resolve(new Response(new Uint8Array(0), { headers: { 'content-type': 'application/wasm' } }));
    if (d === base) return Promise.resolve(new Response(a.base, { headers: { 'content-type': 'application/zip' } }));
    return pedir.call(self, u, o);
  };
  WebAssembly.instantiateStreaming = async (r, x) => ({ module: a.modulo, instance: await WebAssembly.instantiate(a.modulo, x) });
  let p;
  try {
    p = await loadPyodide({ indexURL: rutas.pyodide, packageBaseUrl: rutas.paquetes });
  } finally {
    self.fetch = pedir;
    WebAssembly.instantiateStreaming = encender;
  }
  p.runPython(BUSCADOR.replace('import sys, zipimport', 'import sys, zipimport\n    FALTAN = set("' + FALTAN + '".split())'))(() => {
    const r = new XMLHttpRequest();
    r.open('GET', a.extra, false);
    r.responseType = 'arraybuffer';
    try { r.send(); } catch (e) { return null; }
    return r.status === 200 ? new Uint8Array(r.response) : null;
  });
  return p;
}

async function preparar(m) {
  rutas = m.rutas;
  decir('estado', { texto: 'Preparando Python' });
  const { loadPyodide } = await import(rutas.pyodide + 'pyodide.mjs');
  let ligero = null;
  try { ligero = m.armado || (m.paquete && await desarmar(m.paquete)); } catch (e) { /* se carga de la manera completa */ }
  py = null;
  if (ligero) {
    try { py = await encenderLigero(loadPyodide, ligero); } catch (e) { console.warn(e); }
  }
  if (!py) py = await loadPyodide({ indexURL: rutas.pyodide, packageBaseUrl: rutas.paquetes });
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
