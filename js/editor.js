/* Editor de Corriente, pensado para el teclado del teléfono.
   (c) 2026 Claudia Isabel Figueroa. Todos los derechos reservados. */
(function (C) {
  'use strict';

  const escapar = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  C.escapar = escapar;

  /* El teclado del iPhone cambia algunos signos por otros más bonitos que no sirven para programar. */
  const enderezar = (t) => t
    .replace(/[\u201C\u201D\u201E\u201F\u00AB\u00BB]/g, '"')
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/\u2014/g, '--')
    .replace(/\u2013/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[\u00A0\u2007\u202F]/g, ' ')
    .replace(/[\u200B\uFEFF]/g, '')
    .replace(/\r\n?/g, '\n');
  C.enderezar = enderezar;

  const PY = 'False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case';
  const PYF = 'print input int float str len range list dict set tuple round sum max min abs sorted type open enumerate zip map filter reversed bool any all';
  const JS = 'const let var function return if else for while do break continue new class extends import export from default async await try catch finally throw typeof instanceof in of switch case null undefined true false this super interface type string number boolean void any enum implements readonly as';
  const SQL = 'select from where order by group having join left right inner outer on as insert into values create table update set delete drop and or not null is in like between limit distinct asc desc primary key integer text real count sum avg min max round case when then else end union';
  const conjunto = (t) => new Set(t.split(' '));
  const claves = { python: conjunto(PY), javascript: conjunto(JS), typescript: conjunto(JS), react: conjunto(JS), sql: conjunto(SQL) };
  const funcs = { python: conjunto(PYF), javascript: conjunto('console prompt alert Number String Math JSON React'), sql: new Set() };
  funcs.typescript = funcs.react = funcs.javascript;

  const REGLAS = {
    python: /(?<com>#[^\n]*)|(?<cad>[fFrRbB]{0,2}(?:"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?))|(?<num>\b\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?\b)|(?<pal>[A-Za-z_\u00C0-\u024F][\w\u00C0-\u024F]*)/g,
    js: /(?<com>\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|(?<cad>`(?:\\.|[^`\\])*`?|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(?<num>\b\d[\d_]*(?:\.\d+)?\b)|(?<pal>[A-Za-z_$\u00C0-\u024F][\w$\u00C0-\u024F]*)/g,
    sql: /(?<com>--[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|(?<cad>'(?:''|[^'])*'?)|(?<num>\b\d+(?:\.\d+)?\b)|(?<pal>[A-Za-z_\u00C0-\u024F][\w\u00C0-\u024F]*)/g,
    html: /(?<com><!--[\s\S]*?(?:-->|$))|(?<cad>"[^"\n]*"?|'[^'\n]*'?)|(?<cla><\/?[A-Za-z][\w-]*|\/?>)|(?<num>#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|em|rem|vh|vw|%)?)|(?<pal>[A-Za-z-]+(?=\s*[:=]))/g
  };

  function pintar(codigo, len) {
    const re = REGLAS[len === 'python' || len === 'sql' || len === 'html' ? len : 'js'];
    re.lastIndex = 0;
    let html = '';
    let fin = 0;
    for (const m of codigo.matchAll(re)) {
      html += escapar(codigo.slice(fin, m.index));
      fin = m.index + m[0].length;
      const g = m.groups;
      let clase = g.com !== undefined ? 'com' : g.cad !== undefined ? 'cad' : g.num !== undefined ? 'num' : g.cla !== undefined ? 'cla' : '';
      if (g.pal !== undefined) {
        const w = len === 'sql' ? m[0].toLowerCase() : m[0];
        clase = len === 'html' ? 'fun' : claves[len].has(w) ? 'cla' : funcs[len].has(w) ? 'fun' : '';
      }
      /* Un texto de varias líneas se parte para que cada línea quede completa. */
      html += clase ? m[0].split('\n').map((l) => `<i class="${clase}">${escapar(l)}</i>`).join('\n') : escapar(m[0]);
    }
    return html + escapar(codigo.slice(fin));
  }
  C.pintar = pintar;

  let serie = 0;

  C.crearEditor = function (caja, op) {
    serie += 1;
    const id = 'codigo-' + (op.id || serie);
    caja.classList.add('editor');
    caja.innerHTML = `<div class="papel"><pre aria-hidden="true"></pre><textarea id="${id}" aria-label="${escapar(op.etiqueta || 'Tu programa')}" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" wrap="off" data-gramm="false" placeholder="${escapar(op.fondo || 'Escribe aquí tu programa')}"></textarea></div>`;
    const area = caja.querySelector('textarea');
    const pre = caja.querySelector('pre');
    let len = op.len || 'python';
    let marcada = null;
    let antes = '';
    let historia = [];
    let futuro = [];
    let ultimaMarca = 0;

    function dibujar() {
      const v = area.value;
      const lineas = pintar(v, len).split('\n');
      pre.innerHTML = lineas.map((l, i) => `<div${marcada === i + 1 ? ' class="mal"' : ''}>${l || ' '}</div>`).join('');
      area.style.height = 'auto';
      const minimo = op.lineas || 5;
      caja.style.setProperty('--lineas', Math.max(minimo, lineas.length + (op.lectura ? 0 : 1)));
      caja.style.setProperty('--ancho', String(lineas.length).length + 'ch');
    }

    function recordar(fuerza) {
      const ahora = Date.now();
      if (fuerza || ahora - ultimaMarca > 700 || !historia.length) {
        historia.push({ v: antes, p: area.selectionStart });
        if (historia.length > 200) historia.shift();
      }
      ultimaMarca = ahora;
      futuro = [];
    }

    function cambio(fuerza) {
      if (area.value === antes) return;
      recordar(fuerza);
      antes = area.value;
      marcada = null;
      dibujar();
      if (op.alCambiar) op.alCambiar(area.value);
    }

    function reemplazar(texto, inicio, fin, cursor) {
      area.setRangeText(texto, inicio, fin, 'end');
      if (cursor !== undefined) area.setSelectionRange(cursor, cursor);
      cambio(true);
    }

    function insertar(texto) {
      const a = area.selectionStart;
      const b = area.selectionEnd;
      const sel = area.value.slice(a, b);
      const pares = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'", '`': '`' };
      if (sel && pares[texto]) {
        reemplazar(texto + sel + pares[texto], a, b);
        return;
      }
      reemplazar(texto, a, b);
    }

    function salto() {
      const a = area.selectionStart;
      const inicio = area.value.lastIndexOf('\n', a - 1) + 1;
      const linea = area.value.slice(inicio, a);
      let sangria = /^[ \t]*/.exec(linea)[0];
      const paso = len === 'python' ? '    ' : '  ';
      if (len === 'python' ? /:\s*(#.*)?$/.test(linea) : /[{([]\s*$/.test(linea)) sangria += paso;
      reemplazar('\n' + sangria, a, area.selectionEnd);
    }

    function tabular(alReves) {
      const paso = len === 'python' ? '    ' : '  ';
      const a = area.selectionStart;
      const b = area.selectionEnd;
      const inicio = area.value.lastIndexOf('\n', a - 1) + 1;
      if (!alReves && a === b) { reemplazar(paso, a, b); return; }
      const trozo = area.value.slice(inicio, b);
      const nuevo = trozo.split('\n').map((l) => alReves ? l.replace(new RegExp('^ {1,' + paso.length + '}'), '') : l ? paso + l : l).join('\n');
      area.setRangeText(nuevo, inicio, b, 'preserve');
      if (a !== b) area.setSelectionRange(inicio, inicio + nuevo.length);
      else { const c = Math.max(inicio, a - (trozo.length - nuevo.length)); area.setSelectionRange(c, c); }
      cambio(true);
    }

    area.addEventListener('beforeinput', (e) => {
      if (e.inputType === 'insertLineBreak' || (e.inputType === 'insertText' && e.data === '\n')) {
        e.preventDefault();
        salto();
      }
    });

    area.addEventListener('input', (e) => {
      if (e.isComposing) { dibujar(); return; }
      const v = area.value;
      let nuevo = enderezar(v);
      let cursor = area.selectionStart;
      if (nuevo !== v) cursor = enderezar(v.slice(0, cursor)).length;
      /* Dos espacios seguidos: el teléfono pone punto y espacio, y aquí se necesitan los espacios. */
      if (nuevo.length === antes.length + 1 || nuevo.length === antes.length) {
        const c = cursor;
        if (nuevo.slice(c - 2, c) === '. ' && antes.slice(c - 2, c - 1) === ' ' && antes.slice(0, c - 2) === nuevo.slice(0, c - 2) && antes.slice(c - 1) === nuevo.slice(c)) {
          nuevo = nuevo.slice(0, c - 2) + '  ' + nuevo.slice(c);
        }
      }
      if (nuevo !== v) {
        area.value = nuevo;
        area.setSelectionRange(cursor, cursor);
      }
      cambio(/paste|drop/i.test(e.inputType || ''));
    });
    area.addEventListener('compositionend', () => area.dispatchEvent(new InputEvent('input')));

    area.addEventListener('keydown', (e) => {
      if (e.key === 'Tab' && !e.altKey && !e.ctrlKey && !caja.dataset.salir) { e.preventDefault(); tabular(e.shiftKey); }
      else if (e.key === 'Escape') { caja.dataset.salir = '1'; } /* Escape y luego Tab sale del editor */
      else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); if (op.alCorrer) op.alCorrer(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) api.rehacer(); else api.deshacer(); }
    });
    area.addEventListener('blur', () => { delete caja.dataset.salir; });

    function volver(de, a) {
      if (!de.length) return;
      const x = de.pop();
      a.push({ v: area.value, p: area.selectionStart });
      area.value = antes = x.v;
      area.setSelectionRange(Math.min(x.p, x.v.length), Math.min(x.p, x.v.length));
      marcada = null;
      dibujar();
      if (op.alCambiar) op.alCambiar(area.value);
    }

    const api = {
      area,
      get valor() { return enderezar(area.value); },
      poner(v, l) {
        if (l) len = l;
        area.value = antes = v;
        historia = [];
        futuro = [];
        marcada = null;
        dibujar();
      },
      insertar,
      tabular,
      mover(n) { const p = Math.max(0, Math.min(area.value.length, (n < 0 ? area.selectionStart : area.selectionEnd) + n)); area.focus(); area.setSelectionRange(p, p); },
      cambiarTodo(v) { const p = area.selectionStart; area.value = v; area.setSelectionRange(Math.min(p, v.length), Math.min(p, v.length)); cambio(true); },
      deshacer() { volver(historia, futuro); },
      rehacer() { volver(futuro, historia); },
      marcar(n) { marcada = n; dibujar(); },
      enfocar() { area.focus(); }
    };
    api.poner(op.codigo || '', len);
    return api;
  };
})(window.Corriente = window.Corriente || {});
