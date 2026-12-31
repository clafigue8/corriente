/* Repaso rápido de Python: encuentra los descuidos más comunes sin esperar a que Python cargue.
   Solo avisa de lo que es seguro; Python hace después la revisión completa.
   (c) 2026 Claudia Isabel Figueroa. Todos los derechos reservados. */
(function (C) {
  'use strict';
  const CLAVES = new Set('and as assert async await break case class continue def del elif else except finally for from global if import in is lambda match nonlocal not or pass raise return try type while with yield print'.split(' '));
  const UNEN = new Set('and or not in is if else for return lambda yield await as from import assert raise del'.split(' '));

  /* Cambia cada texto entre comillas por marcas del mismo largo y dice si quedó uno abierto. */
  function mascara(linea) {
    let m = '';
    let abre = null;
    for (let i = 0; i < linea.length; i += 1) {
      const c = linea[i];
      if (abre) {
        m += '§';
        if (c === '\\') { i += 1; if (i < linea.length) m += '§'; } else if (c === abre) { abre = null; m = m.slice(0, -1) + '»'; }
      } else if (c === '"' || c === "'") { abre = c; m += '«'; } else if (c === '#') return { m, abierta: null, fin: i };
      else m += c;
    }
    return { m, abierta: abre, fin: linea.length };
  }
  const cuenta = (t, s) => t.split(s).length - 1;

  C.repasar = function (codigo) {
    if (/"""|'''|\\\n/.test(codigo)) return null;
    const lineas = codigo.split('\n');
    const notas = [];
    let hondo = 0;
    const nota = (i, titulo, que, nueva) => {
      const con = lineas.slice();
      if (nueva) con[i] = nueva;
      notas.push({ tono: 'mal', linea: i + 1, titulo, que, revisa: '', arreglo: nueva ? { codigo: con.join('\n'), linea: nueva.trim() } : null });
    };
    for (let i = 0; i < lineas.length; i += 1) {
      const linea = lineas[i];
      if (!linea.trim()) continue;
      if (/[“”„]/.test(mascara(linea).m)) { nota(i, 'Esas comillas no son las de programar', 'Las comillas curvas son para mensajes. Python solo entiende las rectas.', linea.replace(/[“”„]/g, '"')); return cerrar(notas); }
      const { m, abierta, fin } = mascara(linea);
      if (abierta) {
        const c = linea.match(/^(.*?)(\)+)\s*$/);
        nota(i, 'Falta cerrar unas comillas', 'Abriste comillas para empezar un texto y no aparecen las que lo cierran.', c ? c[1] + abierta + c[2] : null);
        return cerrar(notas);
      }
      if (!hondo) {
        let x = m.match(/^(\s*)(Print|PRINT|Input|INPUT)\s*\(/);
        if (x && !new RegExp('\\b' + x[2] + '\\s*=|def\\s+' + x[2]).test(codigo)) {
          nota(i, `${x[2]} se escribe ${x[2].toLowerCase()}`, 'Python distingue mayúsculas de minúsculas, así que para él son palabras distintas.', x[1] + x[2].toLowerCase() + linea.slice(x[1].length + x[2].length));
        }
        x = m.match(/^(\s*)([\p{L}_][\p{L}\p{N}_]*)\s*:\s*(=?)\s*(?=\S)/u);
        if (x && !CLAVES.has(x[2])) {
          const resto = m.slice(x[0].length);
          if (x[3] || /^([«\-\d[]|[fF]«|(input|int|float|str|len|round|sum|max|min)\s*\()/.test(resto)) {
            const nueva = `${x[1]}${x[2]} = ${linea.slice(x[0].length)}`;
            if (x[3]) nota(i, 'Sobran los dos puntos', 'Para guardar algo se usa solo el signo =, sin : antes.', nueva);
            else if (!/=/.test(resto.replace(/\([^)]*\)/g, ''))) nota(i, 'Aquí va = en lugar de dos puntos', `Los dos puntos no guardan nada: ${x[2]} se queda sin valor y el programa falla más abajo.`, nueva);
          }
        }
      }
      /* Dos cosas juntas dentro de los paréntesis, sin coma entre ellas. */
      const primero = m.indexOf('(');
      if (primero >= 0) {
        const dentro = m.slice(primero);
        const j = /([\p{L}_][\p{L}\p{N}_]*)(\s+)«|»(\s*)([\p{L}_][\p{L}\p{N}_]*)/gu;
        for (let x; (x = j.exec(dentro));) {
          if (UNEN.has(x[1] || x[4])) continue;
          const en = primero + x.index + (x[1] ? x[1].length : 1);
          nota(i, 'Falta una coma', 'Entre cada cosa que pones dentro de los paréntesis va una coma.', linea.slice(0, en) + ',' + (/^\s/.test(linea.slice(en)) ? '' : ' ') + linea.slice(en));
          break;
        }
      }
      const antes = hondo;
      hondo += cuenta(m, '(') + cuenta(m, '[') + cuenta(m, '{') - cuenta(m, ')') - cuenta(m, ']') - cuenta(m, '}');
      if (hondo < 0) return cerrar(notas);
      const sigue = lineas.slice(i + 1).find((l) => l.trim());
      if (!antes && hondo > 0 && cuenta(m, '(') - cuenta(m, ')') === hondo && /[»\p{L}\p{N}_)]\s*$/u.test(m) && (sigue === undefined || /^\s*(print\s*\(|[\p{L}_][\p{L}\p{N}_]*\s*=[^=])/u.test(sigue))) {
        nota(i, 'Falta cerrar (', 'Abriste ( y nunca aparece su pareja ).', linea.slice(0, fin).trimEnd() + ')'.repeat(hondo) + (fin < linea.length ? '  ' + linea.slice(fin) : ''));
        hondo = 0;
      }
    }
    return cerrar(notas);
  };

  function cerrar(notas) {
    const vistas = new Set();
    const lista = notas.filter((x) => !vistas.has(x.linea) && vistas.add(x.linea));
    if (!lista.length) return null;
    lista[0].otras = lista.slice(1).map((x) => ({ linea: x.linea, titulo: x.titulo }));
    return lista[0];
  }
})(window.Corriente = window.Corriente || {});
