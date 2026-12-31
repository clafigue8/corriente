/* JavaScript y TypeScript de Corriente. (c) 2026 Claudia Isabel Figueroa. Todos los derechos reservados. */
let rutas = null;
let modo = 'repetir';
let libs = null;
const decir = (tipo, datos) => self.postMessage(Object.assign({ tipo }, datos));

function probar() {
  if (!rutas.entrada) return false;
  try {
    const r = new XMLHttpRequest();
    r.open('GET', rutas.entrada + 'probar', false);
    r.send();
    return r.status === 200 && r.responseText === 'corriente';
  } catch (e) { return false; }
}

function esperar(id) {
  let fallos = 0;
  for (;;) {
    let r = null;
    try {
      r = new XMLHttpRequest();
      r.open('GET', rutas.entrada + 'leer?id=' + id + '&t=' + Date.now(), false);
      r.send();
    } catch (e) { r = null; }
    if (r && r.status === 200) return JSON.parse(r.responseText).dato;
    if (!r || r.status !== 202) {
      fallos += 1;
      if (fallos > 600) return '';
      const fin = Date.now() + 250;
      while (Date.now() < fin);
    } else fallos = 0;
  }
}

function ver(x, nivel, vistos) {
  nivel = nivel || 0;
  vistos = vistos || new Set();
  if (typeof x === 'string') return nivel ? JSON.stringify(x) : x;
  if (typeof x === 'function') return '[función ' + (x.name || 'sin nombre') + ']';
  if (typeof x === 'bigint') return x + 'n';
  if (x === null || typeof x !== 'object') return Object.is(x, -0) ? '-0' : String(x);
  if (x instanceof Error) return x.name + ': ' + x.message;
  if (vistos.has(x)) return '[circular]';
  if (nivel > 3) return Array.isArray(x) ? '[…]' : '{…}';
  vistos.add(x);
  let t;
  if (Array.isArray(x)) t = '[' + x.map((v) => ver(v, nivel + 1, vistos)).join(', ') + ']';
  else if (x instanceof Map) t = 'Map {' + [...x].map(([k, v]) => ver(k, nivel + 1, vistos) + ' => ' + ver(v, nivel + 1, vistos)).join(', ') + '}';
  else if (x instanceof Set) t = 'Set {' + [...x].map((v) => ver(v, nivel + 1, vistos)).join(', ') + '}';
  else if (x instanceof Date) t = x.toISOString();
  else if (x instanceof Promise) t = '[promesa]';
  else {
    const c = x.constructor && x.constructor.name;
    const k = Object.keys(x);
    t = (c && c !== 'Object' ? c + ' ' : '') + (k.length ? '{ ' + k.map((n) => n + ': ' + ver(x[n], nivel + 1, vistos)).join(', ') + ' }' : '{}');
  }
  vistos.delete(x);
  return t;
}

function explicar(e) {
  const m = String(e && e.message || e);
  let c;
  if (e instanceof ReferenceError) {
    c = m.match(/^(\S+) is not defined/) || m.match(/variable: (\S+)/);
    const n = c ? c[1] : 'ese nombre';
    if (/before initialization|uninitialized/.test(m)) return ['Usaste una variable antes de crearla', 'La línea que la crea está más abajo.', 'Mueve el const o let hacia arriba.'];
    return ['JavaScript no conoce ' + n, 'No hay nada guardado con ese nombre.', 'Si es texto, va entre comillas. Si es una variable, créala antes con const o let. Las mayúsculas cuentan.'];
  }
  if (e instanceof SyntaxError) return ['JavaScript no entendió el programa', 'Falta o sobra algún signo.', 'Revisa que comillas, paréntesis y llaves vayan en pareja.'];
  if (/is not a function/.test(m)) return ['Eso no es una función', 'Los paréntesis solo se usan para llamar funciones.', 'Revisa cómo está escrito el nombre. Las mayúsculas cuentan.'];
  if (/undefined|null/.test(m) && e instanceof TypeError) return ['Algo está vacío', 'Quieres usar una parte de un valor que no existe todavía.', 'Muestra la variable con console.log antes de esa línea.'];
  if (/constant|readonly/i.test(m)) return ['Una const no se puede cambiar', 'const guarda un valor fijo.', 'Si va a cambiar, créala con let.'];
  if (e instanceof RangeError && /stack|call/i.test(m)) return ['La función se llama a sí misma sin parar', 'El navegador la detuvo.', 'Agrega una condición que la haga terminar.'];
  return ['El programa se detuvo por un error', 'Abajo está el mensaje original.', 'Revisa la línea marcada.'];
}

async function cargarTS() {
  if (libs) return;
  decir('estado', { texto: 'Preparando TypeScript (solo la primera vez)' });
  if (!self.ts) importScripts(rutas.typescript); // crea la variable global ts
  libs = await (await fetch(rutas.tsBibliotecas)).json();
  try { ts.setLocalizedDiagnosticMessages(await (await fetch(rutas.tsMensajes)).json()); } catch (e) { /* quedan en inglés */ }
  libs['consola.d.ts'] = 'interface Console { log(...x: any[]): void; error(...x: any[]): void; warn(...x: any[]): void; info(...x: any[]): void; table(x: any): void; clear(): void }\ndeclare var console: Console;\ndeclare function prompt(aviso?: string, inicial?: string): string | null;\ndeclare function alert(x?: any): void;\ndeclare function setTimeout(f: (...x: any[]) => void, ms?: number, ...x: any[]): number;\ndeclare function setInterval(f: (...x: any[]) => void, ms?: number, ...x: any[]): number;\ndeclare function clearTimeout(id?: number): void;\ndeclare function clearInterval(id?: number): void;\n';
}

function compilar(codigo, jsx) {
  const archivo = jsx ? 'programa.jsx' : 'programa.ts';
  const op = { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, strict: true, allowJs: true, checkJs: false, noImplicitAny: false, esModuleInterop: true, lib: ['lib.es2020.d.ts'], types: [] };
  const fuentes = new Map();
  let salida = '';
  const leer = (n) => {
    if (n === archivo) return codigo;
    return libs[n.replace(/^.*\//, '')];
  };
  const host = {
    getSourceFile: (n, v) => {
      if (!fuentes.has(n)) {
        const t = leer(n);
        fuentes.set(n, t === undefined ? undefined : ts.createSourceFile(n, t, v));
      }
      return fuentes.get(n);
    },
    getDefaultLibFileName: () => 'lib.es2020.d.ts',
    getDefaultLibLocation: () => '',
    writeFile: (n, t) => { salida = t; },
    getCurrentDirectory: () => '',
    getCanonicalFileName: (n) => n,
    useCaseSensitiveFileNames: () => true,
    getNewLine: () => '\n',
    fileExists: (n) => leer(n) !== undefined,
    readFile: leer
  };
  const prog = ts.createProgram(jsx ? [archivo] : [archivo, 'consola.d.ts'], op, host);
  const f = prog.getSourceFile(archivo);
  const d = jsx ? prog.getSyntacticDiagnostics(f) : [...prog.getSyntacticDiagnostics(f), ...prog.getSemanticDiagnostics(f)];
  prog.emit(f);
  return {
    js: salida,
    avisos: d.map((x) => ({
      linea: x.file && x.start !== undefined ? x.file.getLineAndCharacterOfPosition(x.start).line + 1 : null,
      texto: ts.flattenDiagnosticMessageText(x.messageText, ' '),
      numero: x.code
    }))
  };
}

const FUNCION = Object.getPrototypeOf(async function () {}).constructor;
let desfase = 2;
try { new FUNCION('throw new Error("x")')().catch((e) => { const m = /<anonymous>:(\d+):\d+/.exec(e.stack || ''); if (m) desfase = Number(m[1]) - 1; }); } catch (e) { /* sin número de línea */ }

function lineaDe(e) {
  const m = /<anonymous>:(\d+):\d+/.exec(e && e.stack || '');
  const n = m ? Number(m[1]) - desfase : null;
  return n > 0 ? n : null;
}

async function correr(m) {
  let codigo = m.codigo;
  if (m.ts) {
    await cargarTS();
    const c = compilar(codigo, false);
    if (c.avisos.length) {
      decir('empieza', {});
      const a = c.avisos[0];
      decir('termina', { ok: false, error: { titulo: 'TypeScript encontró algo que no cuadra', que: a.texto, revisa: c.avisos.length > 1 ? 'Hay ' + c.avisos.length + ' avisos. Empieza por este.' : 'Revisa la línea marcada.', linea: a.linea, original: 'TS' + a.numero } });
      return;
    }
    codigo = c.js;
  }
  decir('empieza', {});
  const pendientes = (m.respuestas || []).slice();
  let saltar = m.saltar || 0;
  let total = 0;
  let agotada = false;
  const FALTA = {};
  let cola = '';
  let ultimo = Date.now();
  const soltar = () => { if (cola) decir('texto', { texto: cola }); cola = ''; ultimo = Date.now(); };
  const escribir = (t) => {
    total += t.length;
    if (saltar) { const q = Math.min(saltar, t.length); saltar -= q; t = t.slice(q); }
    cola += t;
    if (total > 200000) { soltar(); const e = new Error('La salida pasó de 200 000 caracteres'); e.mucho = true; throw e; }
    if (Date.now() - ultimo > 50) soltar();
  };
  const consola = { log: (...x) => escribir(x.map((v) => ver(v)).join(' ') + '\n'), clear: () => {}, table: (x) => escribir(ver(x) + '\n') };
  consola.info = consola.warn = consola.error = consola.debug = consola.log;
  const preguntar = (aviso) => {
    aviso = aviso === undefined ? '' : String(aviso);
    if (modo === 'espera') { soltar(); decir('pide', { aviso }); return esperar(m.id); }
    if (agotada) throw FALTA;
    if (pendientes.length) return pendientes.shift();
    agotada = true;
    soltar();
    decir('pide', { aviso });
    throw FALTA;
  };
  try {
    const mod = { exports: {} };
    await new FUNCION('console', 'prompt', 'alert', 'module', 'exports', codigo)(consola, preguntar, (x) => consola.log(x), mod, mod.exports);
    soltar();
    decir(agotada ? 'repite' : 'termina', { ok: true, emitido: total });
  } catch (e) {
    soltar();
    if (agotada) { decir('repite', { emitido: total }); return; }
    const [titulo, que, revisa] = e && e.mucho ? ['El programa no paraba de escribir', 'Casi siempre es un ciclo que nunca termina.', 'Revisa la condición del while.'] : explicar(e);
    decir('termina', { ok: false, error: { titulo, que, revisa, linea: m.ts ? null : lineaDe(e), original: e && e.name ? e.name + ': ' + e.message : String(e) } });
  }
}

self.addEventListener('unhandledrejection', (ev) => { ev.preventDefault(); decir('texto', { texto: String(ev.reason && ev.reason.message || ev.reason) + '\n' }); });

self.onmessage = async (ev) => {
  const m = ev.data;
  try {
    if (m.tipo === 'preparar') {
      rutas = m.rutas;
      modo = m.forzar === 'pausa' ? 'repetir' : m.forzar || (probar() ? 'espera' : 'repetir');
      decir('listo', { modo });
    } else if (m.tipo === 'correr') await correr(m);
    else if (m.tipo === 'jsx') {
      await cargarTS();
      const c = compilar(m.codigo, true);
      decir('compilado', { js: c.js, avisos: c.avisos });
    }
  } catch (e) {
    decir('falla', { mensaje: String(e && e.message || e) });
  }
};
