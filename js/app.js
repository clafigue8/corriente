/* Pantallas de Corriente. (c) 2026 Claudia Isabel Figueroa. Todos los derechos reservados. */
(function (C) {
  'use strict';

  const $ = (s, n) => (n || document).querySelector(s);
  const esc = C.escapar;
  const principal = $('#principal');
  const TACTIL = matchMedia('(pointer: coarse)').matches;
  const VISTA = !!window.claude || !!C.SIN_SERVICIO; /* vista previa dentro de otra página: no puede descargar archivos */

  const nodo = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  /* **negrita** y `código` dentro de los textos de las lecciones */
  const rico = (t) => esc(t).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');

  let relojAviso = 0;
  function avisar(t) {
    const a = $('#aviso');
    a.textContent = t;
    a.classList.add('ver');
    clearTimeout(relojAviso);
    relojAviso = setTimeout(() => a.classList.remove('ver'), 2600);
  }

  /* ------------------------------------------------------- lo guardado */
  const memoria = {};
  const guardar = {
    leer(k, d) { try { const v = localStorage.getItem('corriente.' + k); return v === null ? (k in memoria ? memoria[k] : d) : JSON.parse(v); } catch (e) { return k in memoria ? memoria[k] : d; } },
    poner(k, v) { memoria[k] = v; try { localStorage.setItem('corriente.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };
  let programas = guardar.leer('programas', []);
  let avance = guardar.leer('avance', { hechas: {}, borradores: {} });
  avance.hechas = avance.hechas || {};
  avance.borradores = avance.borradores || {};
  const guardarProgramas = () => guardar.poner('programas', programas);
  const guardarAvance = () => guardar.poner('avance', avance);
  const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  function programaNuevo(len, codigo, nombre) {
    return { id: nuevoId(), len, nombre: nombre || '', codigo: codigo === undefined ? C.LENGUAJES[len].inicio : codigo, fecha: Date.now() };
  }
  let abierto = programas.find((x) => x.id === guardar.leer('abierto', '')) || programaNuevo(guardar.leer('lenguaje', 'python') in C.LENGUAJES ? guardar.leer('lenguaje', 'python') : 'python');

  const nombreDe = (x) => x.nombre || 'Sin nombre';
  const fechaDe = (n) => new Date(n).toLocaleDateString('es', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

  function guardarAbierto() {
    abierto.fecha = Date.now();
    const i = programas.findIndex((x) => x.id === abierto.id);
    if (i < 0) programas.unshift(abierto); else programas[i] = abierto;
    guardar.poner('abierto', abierto.id);
    if (!guardarProgramas()) avisar('Este navegador no deja guardar. Copia tu programa antes de salir.');
  }

  /* ------------------------------------------------------------ taller */
  const ICONO_CORRER = '<svg viewBox="0 0 16 18" aria-hidden="true"><path d="M1 1l14 8-14 8z"/></svg>';
  const ICONO_PARAR = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1 1h14v14H1z"/></svg>';
  let abiertos = [];
  let serie = 0;

  function errorHtml(e, titulo) {
    return `<div class="problema"><h3>${esc(titulo || e.titulo)}</h3>
      ${e.linea ? `<div class="donde">Línea ${e.linea}${e.texto_linea ? ': ' + esc(e.texto_linea) : ''}</div>` : ''}
      <p>${esc(e.que)}</p>${e.revisa ? `<p><b>Qué revisar:</b> ${esc(e.revisa)}</p>` : ''}
      ${e.original ? `<p class="original">En inglés lo dice así: <code lang="en">${esc(e.original)}</code></p>` : ''}</div>`;
  }

  /* op: len, codigo, ancho, lineas, alCambiar, etiqueta, extra (botones junto a Correr) */
  function crearTaller(op) {
    serie += 1;
    const caja = nodo(`<div class="taller${op.ancho ? ' ancho' : ''}" data-estado="quieto">
      <div class="editor"></div>
      <div class="controles">
        <div class="teclas" role="group" aria-label="Signos y teclas"></div>
        <div class="mando"><button type="button" class="correr">${ICONO_CORRER}<span>Correr</span></button>
          <div class="cable" aria-hidden="true"><svg viewBox="0 0 100 54" preserveAspectRatio="none"><path class="hilo-base" d="M0 27C30 27 30 40 55 38S80 27 100 27"/><path class="pulso" d="M0 27C30 27 30 40 55 38S80 27 100 27"/></svg></div>
          <svg class="bombillo" viewBox="0 0 44 54" aria-hidden="true"><path class="rayos" d="M22 1v4M5 8l3 3M39 8l-3 3M1 24h3M40 24h3"/><path class="vidrio" d="M22 9a13 13 0 0 0-8 23c2 2 3 4 3 6h10c0-2 1-4 3-6a13 13 0 0 0-8-23z"/><path class="hilo" d="M18 37v-9l4-5 4 5v9"/><path class="base" d="M17 40h10v3H17zM18 45h8v3h-8z"/></svg>
        </div>
      </div>
      <div class="asiste" aria-live="polite" hidden></div>
      <div class="salida"><div class="rotulo"><span>Pantalla</span><button type="button" class="borrar" hidden>Limpiar</button></div><div class="carga" hidden></div><div class="cuerpo" aria-live="polite"><p class="nada">Aquí aparece el resultado.</p></div></div>
    </div>`);
    let len = op.len;
    let mando = null;
    let ultima = null;
    const cuerpo = $('.cuerpo', caja);
    const boton = $('.correr', caja);
    const editor = C.crearEditor($('.editor', caja), { id: 't' + serie, len, codigo: op.codigo, lineas: op.lineas, etiqueta: op.etiqueta, alCorrer: () => correr(), alCambiar: (v) => { if (caja.dataset.estado !== 'corre') caja.dataset.estado = 'quieto'; vigilar(); if (op.alCambiar) op.alCambiar(v); } });
    const area = editor.area;
    area.addEventListener('scroll', () => { $('.papel pre', caja).style.transform = `translateX(${-area.scrollLeft}px)`; });

    function teclas() {
      const z = $('.teclas', caja);
      z.innerHTML = `<button type="button" class="correr-corto" data-a="correr">Correr</button><button type="button" class="accion" data-a="tab" aria-label="Tabulación, cuatro espacios">⇥</button>` +
        C.LENGUAJES[len].teclas.map((t) => `<button type="button" data-t="${esc(t)}">${esc(t)}</button>`).join('') +
        '<button type="button" class="accion" data-a="izq" aria-label="Mover a la izquierda">←</button><button type="button" class="accion" data-a="der" aria-label="Mover a la derecha">→</button><button type="button" class="accion" data-a="des">Deshacer</button><button type="button" class="accion" data-a="reh">Rehacer</button>';
      z.scrollLeft = 0;
    }
    teclas();
    /* Sin esto, tocar una tecla quita el foco y esconde el teclado. */
    $('.teclas', caja).addEventListener('mousedown', (e) => e.preventDefault());
    $('.teclas', caja).addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const a = b.dataset.a;
      if (a === 'correr') { correr(); return; }
      if (a === 'izq') { editor.mover(-1); return; }
      if (a === 'der') { editor.mover(1); return; }
      editor.enfocar();
      if (a === 'tab') editor.tabular(false);
      else if (a === 'des') editor.deshacer();
      else if (a === 'reh') editor.rehacer();
      else editor.insertar(b.dataset.t);
    });

    /* ---- ayuda mientras se escribe */
    const asiste = $('.asiste', caja);
    const paraMirar = op.ejercicio && { casos: op.ejercicio.casos, variables: op.ejercicio.variables, funciones: op.ejercicio.funciones, usa: op.ejercicio.usa, evita: op.ejercicio.evita };
    let espera = 0;
    let ultimaNota = null;
    let ultimoError = null;

    function decirNota(x, breve) {
      ultimaNota = x;
      asiste.hidden = !x;
      if (!x) return;
      const otras = x.otras || [];
      const cambio = x.arreglo && !(op.ejercicio && op.ejercicio.manual) ? x.arreglo : null;
      /* Después de correr, el error ya se explicó arriba: solo se repite si la nota es de otra línea. */
      if (breve && (otras.length || !ultimoError || x.linea !== ultimoError.linea)) breve = false;
      if (breve && !cambio) { asiste.hidden = true; return; }
      asiste.dataset.tono = x.tono;
      asiste.innerHTML = `${breve ? '' : `<p><b>${x.linea ? `Línea ${x.linea}. ` : ''}${esc(x.titulo)}.</b> ${esc([x.que, cambio ? '' : x.revisa].filter(Boolean).join(' '))}</p>`}${cambio ? `<div class="cambio"><span>${breve ? `La línea ${x.linea} quedaría así:` : 'Quedaría así:'}</span><pre>${C.pintar(cambio.linea, len)}</pre><button type="button" class="corregir">Corregir</button></div>` : ''}${otras.length ? `<p class="otras"><b>También revisa:</b> ${otras.slice(0, 5).map((o) => `línea ${o.linea} (${esc(o.titulo)})`).join('; ')}${otras.length > 5 ? ` y ${otras.length - 5} más` : ''}.</p>` : ''}`;
      if (cambio) $('.corregir', asiste).onclick = () => { asiste.hidden = true; editor.cambiarTodo(cambio.codigo); };
    }
    /* ---- avance de la descarga de Python */
    const barra = $('.carga', caja);
    const mega = (n) => (n / 1048576).toFixed(1);
    let vistaCarga = '';
    let puesta = false;
    function pintarCarga(c) {
      if (caja.isConnected) puesta = true; else if (puesta) { soltar(); return; }
      const activa = len === 'python' && c.fase !== 'nada' && c.fase !== 'lista' && !(c.fase === 'enciende' && c.guardado && !(caja.dataset.estado === 'corre'));
      barra.hidden = !activa;
      if (!activa) { vistaCarga = ''; return; }
      const cien = Math.floor(100 * c.hecho / c.total);
      const falla = c.fase === 'falla';
      const clase = falla ? 'falla' : 'marcha';
      if (vistaCarga !== clase) {
        vistaCarga = clase;
        barra.innerHTML = '<p></p>' + (falla ? '<button type="button" class="boton">Seguir descargando</button>' : '<progress max="100"></progress>') + '<p class="suave"></p>';
        if (falla) $('button', barra).onclick = () => C.prepararPython();
      }
      const [p, q] = barra.querySelectorAll('p');
      if (!falla) $('progress', barra).value = cien;
      p.textContent = falla ? 'Se cortó la descarga de Python.' : c.fase === 'enciende' ? 'Encendiendo Python…' : `Descargando Python: ${cien} % (${mega(c.hecho)} de ${mega(c.total)} MB)`;
      q.textContent = falla ? `Llevas ${cien} %, y eso quedó guardado. Revisa tu conexión.` : c.fase === 'lenta' ? 'Tu conexión va lenta. Sigo intentando, y lo que ya bajó no se pierde.' : c.guardado ? '' : 'Solo pasa la primera vez. Mientras tanto puedes escribir.';
    }
    const soltar = C.alCargar((c) => pintarCarga(c));

    async function mirar(breve) {
      if (len !== 'python') return;
      const codigo = editor.valor;
      if (!C.pythonListo()) {
        const r = C.repasar(codigo);
        if (r && !breve && caja.dataset.estado !== 'corre') decirNota(r);
      }
      const x = await C.mirar(codigo, paraMirar);
      if (!caja.isConnected || codigo !== editor.valor || caja.dataset.estado === 'corre') return;
      if (breve || !x) { decirNota(x && x.tono === 'mal' ? x : null, true); return; }
      /* Una línea a medio escribir no es un error: se espera un poco más. */
      const aqui = area.value.slice(0, area.selectionStart).split('\n').length;
      if (x.linea === aqui && document.activeElement === area && x.tono !== 'bien') { espera = setTimeout(() => { if (codigo === editor.valor && caja.dataset.estado !== 'corre') decirNota(x); }, 1300); return; }
      const lejos = (x.otras || []).filter((o) => o.linea !== aqui);
      if (x.otras && lejos.length < x.otras.length && document.activeElement === area) {
        decirNota({ ...x, otras: lejos });
        espera = setTimeout(() => { if (codigo === editor.valor && caja.dataset.estado !== 'corre') decirNota(x); }, 1300);
        return;
      }
      decirNota(x);
    }
    function vigilar() {
      clearTimeout(espera);
      if (len !== 'python') return;
      ultimoError = null;
      if (ultimaNota && !asiste.hidden && ultimaNota.tono === 'bien') asiste.hidden = true;
      espera = setTimeout(() => mirar(false), 900);
    }

    function limpiar() {
      cuerpo.textContent = '';
      ultima = null;
    }
    $('.borrar', caja).onclick = () => { if (mando) mando.detener(true); limpiar(); cuerpo.innerHTML = '<p class="nada">Aquí aparece el resultado.</p>'; caja.dataset.estado = 'quieto'; $('.borrar', caja).hidden = true; editor.marcar(null); };

    function texto(t, clase) {
      if (!ultima) { ultima = nodo('<pre class="texto"></pre>'); cuerpo.append(ultima); }
      if (clase) { const s = document.createElement('span'); s.className = clase; s.textContent = t; ultima.append(s); } else ultima.append(t);
    }

    function estado(t) {
      let n = $('.espera', cuerpo);
      if (!t) { if (n) n.remove(); return; }
      if (!n) { n = nodo('<p class="espera suave"></p>'); cuerpo.append(n); }
      n.textContent = t + '…';
    }

    function pedir(aviso) {
      estado('');
      if (aviso) texto(aviso);
      const f = nodo(`<div class="pregunta"><label for="r-${serie}">Tu programa espera una respuesta</label><input id="r-${serie}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" placeholder="Escríbela aquí"><button type="button">Enviar</button></div>`);
      cuerpo.append(f);
      const i = $('input', f);
      const mandar = () => {
        const v = C.enderezar(i.value);
        f.remove();
        texto(v + '\n', 'dado');
        if (mando) mando.responder(v);
      };
      $('button', f).onclick = mandar;
      i.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); mandar(); } });
      i.focus({ preventScroll: true });
      f.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    function parar(b) {
      boton.innerHTML = b ? ICONO_PARAR + '<span>Detener</span>' : ICONO_CORRER + '<span>Correr</span>';
      boton.dataset.corre = b ? '1' : '';
    }

    function correr() {
      if (mando) mando.detener(true);
      const codigo = editor.valor;
      limpiar();
      editor.marcar(null);
      $('.borrar', caja).hidden = false;
      if (TACTIL) area.blur();
      if (!codigo.trim()) { cuerpo.innerHTML = '<p>El cuadro está vacío. Escribe una instrucción y toca Correr.</p>'; caja.dataset.estado = 'quieto'; return; }
      caja.dataset.estado = 'corre';
      clearTimeout(espera);
      decirNota(null);
      ultimoError = null;
      parar(true);
      let hubo = false;
      let mal = false;
      const mio = {};
      caja.turno = mio;
      /* Mientras Python carga, los descuidos comunes ya se pueden señalar. */
      if (len === 'python' && !C.pythonListo()) { decirNota(C.repasar(codigo)); pintarCarga(C.carga); }
      const si = (f) => (...x) => { if (caja.turno === mio) f(...x); };
      mando = C.correr(len, codigo, {
        alEstado: si(estado),
        alTexto: si((t) => { hubo = true; texto(t); }),
        alImagen: si((src) => { hubo = true; ultima = null; const im = new Image(); im.src = src; im.alt = 'Gráfica hecha por tu programa'; cuerpo.append(im); }),
        alTabla: si((col, filas, mas) => {
          hubo = true;
          ultima = null;
          const t = nodo('<div class="tabla" tabindex="0" role="region" aria-label="Resultado"><table><thead><tr></tr></thead><tbody></tbody></table></div>');
          for (const c of col) { const th = document.createElement('th'); th.textContent = c; $('tr', t).append(th); }
          for (const f of filas) { const tr = document.createElement('tr'); for (const v of f) { const td = document.createElement('td'); td.textContent = v === null ? 'NULL' : typeof v === 'number' && !Number.isInteger(v) ? +v.toFixed(6) : v; tr.append(td); } $('tbody', t).append(tr); }
          cuerpo.append(t, nodo(`<p class="suave chico">${filas.length + mas} ${filas.length + mas === 1 ? 'fila' : 'filas'}${mas ? ', se muestran 200' : ''}</p>`));
        }),
        alPagina: si((m) => { hubo = true; ultima = null; cuerpo.append(m); }),
        alAviso: si((e) => { mal = true; caja.dataset.estado = 'mal'; cuerpo.append(nodo(errorHtml(e))); }),
        alPedir: si(pedir),
        alTerminar: si((r) => {
          estado('');
          const f = $('.pregunta', cuerpo);
          if (f) f.remove();
          parar(false);
          if (len !== 'html' && len !== 'react') mando = null;
          if (r.detenido) { caja.dataset.estado = 'quieto'; if (!r.callado) cuerpo.append(nodo('<p class="suave">Detenido.</p>')); return; }
          if (len === 'python') pintarCarga(C.carga);
          if (r.ok) {
            decirNota(null);
            if (!mal) caja.dataset.estado = 'bien';
            if (!hubo) cuerpo.append(nodo(`<p class="suave">El programa corrió bien, pero no mostró nada.${len === 'python' ? ' Para ver algo se usa print( ).' : ''}</p>`));
          } else {
            caja.dataset.estado = 'mal';
            if (r.error.linea) editor.marcar(r.error.linea);
            ultimoError = r.error;
            cuerpo.append(nodo(errorHtml(r.error)));
            mirar(true);
          }
          const s = $('.salida', caja).getBoundingClientRect();
          if (s.top > innerHeight * 0.6) $('.salida', caja).scrollIntoView({ block: 'center', behavior: 'smooth' });
        })
      });
    }
    boton.onclick = () => { if (boton.dataset.corre && mando) mando.detener(); else correr(); };

    /* Con el teclado abierto, los signos quedan justo encima de él. */
    const controles = $('.controles', caja);
    const vv = window.visualViewport;
    let apagarReloj = 0;
    function acomodar() {
      if (!vv) return;
      const teclado = document.activeElement === area && innerHeight - vv.height > 140;
      caja.classList.toggle('pegado', teclado);
      document.body.classList.toggle('escribiendo', teclado);
      controles.style.top = teclado ? vv.offsetTop + vv.height - controles.offsetHeight + 'px' : '';
    }
    if (TACTIL && vv) {
      vv.addEventListener('resize', acomodar);
      vv.addEventListener('scroll', acomodar);
      area.addEventListener('focus', () => { clearTimeout(apagarReloj); setTimeout(acomodar, 350); });
      area.addEventListener('blur', () => { apagarReloj = setTimeout(acomodar, 60); });
    }

    const charla = document.createElement('div');
    C.asistente.then((preguntar) => {
      if (!preguntar || !caja.isConnected || op.sinCharla) return;
      charla.append(C.crearConversacion(preguntar, () => ({
        lenguaje: C.LENGUAJES[len].nombre,
        ejercicio: op.ejercicio && { tipo: op.ejercicio.nivel ? 'Reto' : 'Ejercicio', titulo: op.ejercicio.titulo || '', pide: op.ejercicio.pide, pistas: op.ejercicio.pistas },
        codigo: editor.valor,
        pantalla: [...cuerpo.querySelectorAll('.texto')].map((x) => x.textContent).join('\n').trim(),
        error: ultimoError ? `${ultimoError.linea ? 'Línea ' + ultimoError.linea + '. ' : ''}${ultimoError.titulo}. ${ultimoError.original || ''}` : '',
        nota: ultimaNota && ultimaNota.tono !== 'bien' ? `${ultimaNota.linea ? 'línea ' + ultimaNota.linea + ', ' : ''}${ultimaNota.titulo}${(ultimaNota.otras || []).map((o) => `; línea ${o.linea}, ${o.titulo}`).join('')}` : ''
      })));
    });

    const api = {
      caja, editor, correr, charla,
      fallo(e) { ultimoError = e || null; },
      detener() { if (mando) { mando.detener(true); mando = null; } },
      cambiarLenguaje(l) { api.detener(); clearTimeout(espera); decirNota(null); len = l; teclas(); pintarCarga(C.carga); if (l === 'python') C.prepararPython(); },
      mostrar(html) { if (mando) mando.detener(true); limpiar(); cuerpo.innerHTML = html; $('.borrar', caja).hidden = false; parar(false); },
      estado(e) { caja.dataset.estado = e; },
      cerrar() { api.detener(); clearTimeout(espera); if (charla.firstChild) charla.firstChild.cerrar(); if (vv) { vv.removeEventListener('resize', acomodar); vv.removeEventListener('scroll', acomodar); } document.body.classList.remove('escribiendo'); }
    };
    abiertos.push(api);
    return api;
  }

  /* --------------------------------------------------------- practicar */
  const siguiente = () => C.LECCIONES.find((l) => !avance.hechas[l.id]);
  const hechas = () => C.LECCIONES.filter((l) => avance.hechas[l.id]).length;

  function bajar(nombre, contenido, tipo) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([contenido], { type: tipo || 'text/plain' }));
    a.download = nombre;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  const archivoDe = (x) => (nombreDe(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'programa') + '.' + C.LENGUAJES[x.len].ext;

  async function copiar(t) {
    try { await navigator.clipboard.writeText(t); avisar('Copiado'); } catch (e) { avisar('No se pudo copiar. Selecciónalo con el dedo.'); }
  }
  async function compartir(x) {
    try {
      const f = new File([x.codigo], archivoDe(x) + (navigator.canShare && navigator.canShare({ files: [new File([''], archivoDe(x), { type: 'text/plain' })] }) ? '' : '.txt'), { type: 'text/plain' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: nombreDe(x) }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    bajar(archivoDe(x), x.codigo);
  }

  function verPracticar() {
    const s = siguiente();
    const n = hechas();
    const guia = n === 0
      ? ['¿Nunca has programado?', 'Empieza por la lección 1. No hace falta saber nada.', C.LECCIONES[0].id]
      : s ? [`Sigue: ${s.titulo}`, `Llevas ${n} de ${C.LECCIONES.length} lecciones.`, s.id] : null;
    const hoja = nodo(`<section class="hoja">
      <div class="fila">
        <label class="saltar" for="lenguaje">Lenguaje</label>
        <select id="lenguaje" class="boton">${Object.entries(C.LENGUAJES).map(([k, v]) => `<option value="${k}">${v.nombre}</option>`).join('')}</select>
        <button type="button" class="boton" id="nuevo">Nuevo</button>
      </div>
      <p id="consejo">Escribe en el cuadro oscuro, toca <b>Correr</b> y mira el resultado en la pantalla de abajo.</p>
      <div id="lugar"></div>
      <div class="fila">
        <label class="saltar" for="nombre">Nombre del programa</label>
        <input id="nombre" class="campo crece" style="flex:1 1 200px" placeholder="Ponle nombre para encontrarlo después" maxlength="60" autocomplete="off">
        <button type="button" class="boton" id="copiar">Copiar</button>
        ${VISTA ? '' : '<button type="button" class="boton" id="compartir">Compartir</button>'}
      </div>
      <p class="chico suave" id="guardado">Se guarda solo en este teléfono o computadora mientras escribes.</p>
      <div id="tablas"></div>
      ${guia ? `<a class="guia" href="#leccion-${guia[2]}"><span><b>${esc(guia[0])}</b>${esc(guia[1])}</span><span class="flecha" aria-hidden="true">→</span></a>` : ''}
    </section>`);
    const taller = crearTaller({ len: abierto.len, codigo: abierto.codigo, ancho: true, lineas: 6, alCambiar: (v) => { abierto.codigo = v; guardarAbierto(); } });
    $('#lugar', hoja).append(taller.caja, taller.charla);
    const selector = $('#lenguaje', hoja);
    selector.value = abierto.len;
    const nombre = $('#nombre', hoja);
    nombre.value = abierto.nombre;

    function tablas() {
      $('#tablas', hoja).innerHTML = abierto.len === 'sql' ? `<div class="guia" style="display:block"><b>Tablas para practicar (datos inventados)</b>${C.ESQUEMA_SQL.map(([t, c]) => `<p class="chico"><code>${t}</code> ${c.join(', ')}</p>`).join('')}<p class="chico">Cada vez que corres, empiezan de nuevo.</p></div>` : '';
    }
    tablas();

    function abrir(x) {
      abierto = x;
      taller.cambiarLenguaje(x.len);
      taller.editor.poner(x.codigo, x.len);
      taller.mostrar('<p class="nada">Aquí aparece el resultado.</p>');
      taller.estado('quieto');
      selector.value = x.len;
      nombre.value = x.nombre;
      guardar.poner('lenguaje', x.len);
      tablas();
    }
    selector.onchange = () => { abrir(programaNuevo(selector.value)); };
    $('#nuevo', hoja).onclick = () => { abrir(programaNuevo(abierto.len, '')); taller.editor.enfocar(); avisar('Programa nuevo. El anterior está en Guardados.'); };
    nombre.oninput = () => { abierto.nombre = nombre.value.trim(); guardarAbierto(); };
    $('#copiar', hoja).onclick = () => copiar(taller.editor.valor);
    if (!VISTA) $('#compartir', hoja).onclick = () => { abierto.codigo = taller.editor.valor; compartir(abierto); };
    principal.replaceChildren(hoja);
  }

  /* ---------------------------------------------------------- aprender */
  function verAprender() {
    const s = siguiente();
    const n = hechas();
    const fila = (x, i, ruta) => `<li><a class="renglon" href="#${ruta}${x.id}"><span class="punto ${avance.hechas[x.id] ? 'hecho' : x === s ? 'sigue' : ''}">${avance.hechas[x.id] ? '✓' : i + 1}</span><span class="crece"><b>${esc(x.titulo)}</b><small>${esc(x.idea || (avance.hechas[x.id] ? 'Resuelto' : 'Sin resolver'))}</small></span>${x.nivel ? `<span class="sello">${x.nivel}</span>` : ''}</a></li>`;
    principal.replaceChildren(nodo(`<section class="hoja lectura">
      <h1>Desde cero</h1>
      <p>${n === 0 ? 'Cada lección tiene ejemplos que se corren aquí mismo y un ejercicio que se revisa solo.' : `Llevas ${n} de ${C.LECCIONES.length} lecciones.`}</p>
      <div class="medidor" role="progressbar" aria-label="Avance" aria-valuemin="0" aria-valuemax="${C.LECCIONES.length}" aria-valuenow="${n}"><div style="width:${n / C.LECCIONES.length * 100}%"></div></div>
      ${s ? `<a class="boton lleno" href="#leccion-${s.id}">${n ? 'Seguir con' : 'Empezar'}: ${esc(s.titulo)}</a>` : '<p><b>Terminaste todas las lecciones.</b> Los retos te esperan abajo.</p>'}
      <h2>Lecciones de Python</h2>
      <ol class="lista">${C.LECCIONES.map((l, i) => fila(l, i, 'leccion-')).join('')}</ol>
      <h2>Retos</h2>
      <p class="suave">Problemas sin explicación, para cuando quieras probarte.</p>
      <ol class="lista">${C.RETOS.map((l, i) => fila(l, i, '')).join('')}</ol>
    </section>`));
  }

  function bloqueEjercicio(x, clave, alLograr) {
    const e = nodo(`<div class="ejercicio"><h2>${clave === 'reto' ? 'El reto' : 'Ahora tú'}</h2><p class="pide">${rico(x.pide)}</p><div class="lugar"></div>
      <div class="fila"><button type="button" class="boton lleno revisar">Revisar mi respuesta</button><button type="button" class="boton pista">Dame una pista</button><button type="button" class="boton otra">Empezar de nuevo</button></div>
      <div class="veredicto" aria-live="polite"></div><ol class="pistas"></ol></div>`);
    const inicio = x.inicio || '';
    const taller = crearTaller({ len: 'python', lineas: 6, codigo: avance.borradores[x.id] !== undefined ? avance.borradores[x.id] : inicio, etiqueta: 'Tu respuesta', ejercicio: x, alCambiar: (v) => { avance.borradores[x.id] = v; guardarAvance(); } });
    $('.lugar', e).append(taller.caja, taller.charla);
    const v = $('.veredicto', e);
    let dadas = 0;
    $('.pista', e).onclick = () => {
      if (dadas < x.pistas.length) { $('.pistas', e).append(nodo(`<li><b>Pista ${dadas + 1} de ${x.pistas.length}.</b> ${rico(x.pistas[dadas])}</li>`)); dadas += 1; }
      if (dadas >= x.pistas.length) { $('.pista', e).disabled = true; $('.pista', e).textContent = 'No hay más pistas'; }
      $('.pistas', e).lastElementChild.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    let seguro = 0;
    $('.otra', e).onclick = (ev) => {
      if (Date.now() - seguro > 4000) { seguro = Date.now(); ev.target.textContent = 'Toca otra vez para borrar'; setTimeout(() => { ev.target.textContent = 'Empezar de nuevo'; }, 4000); return; }
      seguro = 0;
      ev.target.textContent = 'Empezar de nuevo';
      taller.editor.poner(inicio, 'python');
      delete avance.borradores[x.id];
      guardarAvance();
      v.textContent = '';
    };
    const revisar = $('.revisar', e);
    revisar.onclick = async () => {
      revisar.disabled = true;
      taller.detener();
      taller.estado('corre');
      const r = await C.revisar(taller.editor.valor, { casos: x.casos, variables: x.variables, funciones: x.funciones, usa: x.usa, evita: x.evita }, (t) => { revisar.textContent = t + '…'; });
      revisar.disabled = false;
      revisar.textContent = 'Revisar mi respuesta';
      if (!e.isConnected) return;
      if (r.ok) {
        taller.estado('bien');
        const primera = !avance.hechas[x.id];
        avance.hechas[x.id] = avance.hechas[x.id] || Date.now();
        guardarAvance();
        v.replaceChildren(alLograr(primera));
      } else {
        taller.estado('mal');
        if (r.error && r.error.linea) taller.editor.marcar(r.error.linea);
        taller.fallo(r.error || { titulo: r.mensaje });
        const caja = document.createElement('div');
        caja.innerHTML = `<div class="problema"><h3>Todavía no</h3><p>${esc(r.mensaje)}</p>${r.obtenido !== undefined && r.obtenido !== '' ? `<div class="compara"><div><b class="chico">Lo que muestra tu programa</b><pre>${esc(r.obtenido)}</pre></div>${r.esperado ? `<div><b class="chico">Lo que se espera</b><pre>${esc(r.esperado)}</pre></div>` : ''}</div>` : ''}</div>${r.error ? errorHtml(r.error) : ''}`;
        v.replaceChildren(caja);
      }
      v.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    return e;
  }

  function verLeccion(l, i) {
    const hoja = nodo(`<section class="hoja lectura leccion">
      <a class="suave" href="#aprender" style="min-height:44px;display:inline-flex;align-items:center">← Todas las lecciones</a>
      <div><p class="suave">Lección ${i + 1} de ${C.LECCIONES.length}</p><h1>${esc(l.titulo)}</h1></div></section>`);
    for (const b of l.partes) {
      if (b.t === 'p') hoja.append(nodo(`<p class="p">${rico(b.x)}</p>`));
      else if (b.t === 'codigo') {
        const d = document.createElement('div');
        d.append(crearTaller({ len: 'python', codigo: b.c, lineas: 2, etiqueta: 'Ejemplo para probar', sinCharla: true }).caja);
        if (b.nota) d.append(nodo(`<p class="nota">${rico(b.nota)}</p>`));
        hoja.append(d);
      } else {
        const a = nodo(`<div class="adivina"><h3>Antes de correrlo: ¿qué aparece en pantalla?</h3><pre>${C.pintar(b.c, 'python')}</pre><div class="opciones">${b.opciones.map((o, k) => `<button type="button" data-k="${k}">${esc(o)}</button>`).join('')}</div><p class="porque" aria-live="polite"></p></div>`);
        $('.opciones', a).onclick = (e) => {
          const t = e.target.closest('button');
          if (!t) return;
          const bien = Number(t.dataset.k) === b.buena;
          t.classList.add(bien ? 'si' : 'no');
          $('.porque', a).textContent = bien ? 'Eso es. ' + b.porque : 'No es esa. Prueba con otra.';
        };
        hoja.append(a);
      }
    }
    const sig = C.LECCIONES[i + 1];
    hoja.append(bloqueEjercicio(Object.assign({ id: l.id, titulo: l.titulo }, l.ejercicio), 'leccion', () => nodo(`<div class="logro"><h3>¡Lo lograste!</h3><p>${sig ? 'La siguiente lección es ' + esc(sig.titulo.toLowerCase()) + '.' : 'Era la última lección. Ya puedes con los retos.'}</p><a class="boton lleno" href="#${sig ? 'leccion-' + sig.id : 'aprender'}">${sig ? 'Siguiente lección' : 'Ver los retos'}</a></div>`)));
    hoja.append(nodo(`<div><h2>Palabras en inglés</h2><p class="suave chico">Los errores y la documentación las usan mucho.</p><dl class="palabras">${l.palabras.map(([a, b]) => `<div><dt lang="en">${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></div>`));
    principal.replaceChildren(hoja);
  }

  function verReto(r, i) {
    const hoja = nodo(`<section class="hoja lectura leccion">
      <a class="suave" href="#aprender" style="min-height:44px;display:inline-flex;align-items:center">← Lecciones y retos</a>
      <div><p class="suave">Reto ${i + 1} de ${C.RETOS.length}, ${r.nivel.toLowerCase()}</p><h1>${esc(r.titulo)}</h1></div></section>`);
    const sig = C.RETOS[i + 1];
    hoja.append(bloqueEjercicio(r, 'reto', () => nodo(`<div class="logro"><h3>¡Reto resuelto!</h3><p>Tu programa pasó todas las pruebas.</p><a class="boton lleno" href="#${sig ? sig.id : 'aprender'}">${sig ? 'Siguiente reto' : 'Volver a la lista'}</a></div>`)));
    principal.replaceChildren(hoja);
  }

  /* --------------------------------------------------------- ejemplos */
  function verEjemplos() {
    const hoja = nodo(`<section class="hoja lectura"><h1>Ejemplos</h1><p>Toca uno para abrirlo en Practicar. Puedes cambiarle lo que quieras.</p>
      ${Object.entries(C.LENGUAJES).map(([k, v]) => `<div><h2>${v.nombre}</h2><p class="suave">${esc(v.para)}</p><ul class="lista" style="margin-top:10px">${C.EJEMPLOS.map((e, i) => e.len === k && !(C.RUTAS.sinPaquetes && /import (numpy|matplotlib)/.test(e.codigo)) ? `<li><button type="button" class="renglon" data-i="${i}"><span class="crece"><b>${esc(e.titulo)}</b><small>${esc(e.nota)}</small></span><span aria-hidden="true">→</span></button></li>` : '').join('')}</ul></div>`).join('')}</section>`);
    hoja.onclick = (e) => {
      const b = e.target.closest('[data-i]');
      if (!b) return;
      const x = C.EJEMPLOS[b.dataset.i];
      abierto = programaNuevo(x.len, x.codigo, x.titulo);
      guardar.poner('lenguaje', x.len);
      location.hash = '#practicar';
    };
    principal.replaceChildren(hoja);
  }

  /* -------------------------------------------------------- guardados */
  function verGuardados() {
    const hoja = nodo(`<section class="hoja lectura"><h1>Guardados</h1>
      ${programas.length ? `<ul class="lista">${programas.slice().sort((a, b) => b.fecha - a.fecha).map((x) => `<li><div class="fila" style="flex-wrap:nowrap"><button type="button" class="renglon crece" data-abrir="${x.id}"><span class="crece"><b>${esc(nombreDe(x))}</b><small>${C.LENGUAJES[x.len].nombre}, ${esc(fechaDe(x.fecha))}</small><small><code>${esc((x.codigo.split('\n').find((l) => l.trim()) || 'vacío').slice(0, 40))}</code></small></span></button><button type="button" class="boton" data-borrar="${x.id}" aria-label="Borrar ${esc(nombreDe(x))}">Borrar</button></div></li>`).join('')}</ul>` : '<p>Todavía no hay nada. Lo que escribas en Practicar se guarda aquí solo.</p>'}
      <h2>Copia de seguridad</h2>
      <p>Tus programas y tu avance viven solo en este navegador. Si borras sus datos, se van. Guarda una copia de vez en cuando, o úsala para pasarte a otro aparato.</p>
      <div class="fila">${VISTA ? '<button type="button" class="boton" id="copia">Copiar todo</button>' : '<button type="button" class="boton lleno" id="bajar">Descargar copia</button>'}
      <label class="boton" for="subir" tabindex="0">Abrir una copia</label><input id="subir" type="file" accept=".json,application/json,text/plain" hidden></div>
    </section>`);
    const todo = () => JSON.stringify({ corriente: 1, fecha: new Date().toISOString(), programas, avance }, null, 1);
    let porBorrar = '';
    hoja.onclick = (e) => {
      const a = e.target.closest('[data-abrir]');
      const b = e.target.closest('[data-borrar]');
      if (a) { abierto = programas.find((x) => x.id === a.dataset.abrir); guardar.poner('abierto', abierto.id); location.hash = '#practicar'; }
      if (b) {
        if (porBorrar !== b.dataset.borrar) {
          hoja.querySelectorAll('[data-borrar]').forEach((n) => { n.textContent = 'Borrar'; n.classList.remove('peligro'); });
          porBorrar = b.dataset.borrar; b.textContent = '¿Seguro?'; b.classList.add('peligro'); return;
        }
        programas = programas.filter((x) => x.id !== porBorrar);
        if (abierto.id === porBorrar) abierto = programaNuevo('python');
        guardarProgramas();
        verGuardados();
        avisar('Borrado');
      }
    };
    if (VISTA) $('#copia', hoja).onclick = () => copiar(todo());
    else $('#bajar', hoja).onclick = () => { bajar('corriente-copia.json', todo(), 'application/json'); };
    $('#subir', hoja).onchange = async (e) => {
      try {
        const d = JSON.parse(await e.target.files[0].text());
        if (!d || d.corriente !== 1 || !Array.isArray(d.programas)) throw new Error();
        let n = 0;
        for (const x of d.programas) {
          if (!x || typeof x.codigo !== 'string' || !(x.len in C.LENGUAJES)) continue;
          const limpio = { id: /^[a-z0-9]{4,24}$/.test(x.id) ? x.id : nuevoId(), len: x.len, nombre: String(x.nombre || '').slice(0, 60), codigo: x.codigo, fecha: Number(x.fecha) || Date.now() };
          const i = programas.findIndex((y) => y.id === limpio.id);
          if (i < 0) programas.push(limpio); else if (programas[i].fecha < limpio.fecha) programas[i] = limpio; else continue;
          n += 1;
        }
        const conocidos = new Set([...C.LECCIONES, ...C.RETOS].map((x) => x.id));
        for (const k of Object.keys((d.avance && d.avance.hechas) || {})) if (conocidos.has(k)) avance.hechas[k] = avance.hechas[k] || Number(d.avance.hechas[k]) || Date.now();
        for (const k of Object.keys((d.avance && d.avance.borradores) || {})) if (conocidos.has(k) && avance.borradores[k] === undefined) avance.borradores[k] = String(d.avance.borradores[k]);
        guardarProgramas();
        guardarAvance();
        const y = programas.find((x) => x.id === abierto.id);
        if (y) abierto = y;
        verGuardados();
        avisar(n === 1 ? 'Se agregó 1 programa' : `Se agregaron ${n} programas`);
      } catch (err) { avisar('Ese archivo no es una copia de Corriente'); }
      e.target.value = '';
    };
    principal.replaceChildren(hoja);
  }

  /* ----------------------------------------------------------- ayuda */
  function verAyuda() {
    principal.replaceChildren(nodo(`<section class="hoja lectura ayudas"><h1>Ayuda</h1>
      <h2>Ponla como app en el iPhone</h2>
      <ol><li>Abre esta página en Safari.</li><li>Toca el botón de compartir.</li><li>Elige <b>Agregar a inicio</b>.</li></ol>
      <p>Así se abre a pantalla completa. Hazlo antes de escribir mucho: la app del inicio guarda sus programas aparte de los de Safari. Para pasarlos, usa la copia de seguridad en Guardados.</p>
      <h2>El asistente</h2>
      <p>Mientras escribes Python, revisa tu programa y avisa debajo del cuadro: la línea, qué pasa y cómo quedaría. Si hay varias líneas con error, las nombra todas. En los ejercicios también nota si falta una parte de lo que se pide.</p>
      <p>${VISTA ? 'Con el botón <b>Preguntar al asistente</b> puedes hacerle preguntas. Ve tu programa, el error y el ejercicio, así que no hay que mandarle capturas.' : 'Hacerle preguntas y que conteste funciona solo en la copia privada de esta página que se abre dentro de claude.ai, porque ahí usa tu cuenta. Aquí funciona la revisión automática, sin cuenta y sin internet.'}</p>
      ${VISTA ? '<h2>Gráficas</h2><p>Las gráficas y herramientas como numpy corren solo en la versión de GitHub, porque se bajan de internet. Esta copia necesita conexión para abrirse.</p>' : `<h2>Sin internet</h2><p>Después de correr Python una vez con conexión, sigue funcionando sin ella. Los demás lenguajes también, si ya los usaste. Las gráficas y otras herramientas se descargan la primera vez que las pide un programa.</p>`}
      <h2>Qué corre aquí</h2>
      <ul>${Object.values(C.LENGUAJES).map((v) => `<li><b>${v.nombre}.</b> ${esc(v.para)}</li>`).join('')}</ul>
      <p>Todo corre dentro de tu aparato. Lo que escribes no se envía a ningún lado${VISTA ? ', salvo cuando le preguntas al asistente: ahí se envía tu programa para poder contestarte' : ''}.</p>
      <h2>Qué no está y por qué</h2>
      <p>Java, C#, C, C++, Go, Rust, Scala, Dart, Swift y Zig necesitan un compilador que no viene listo para un teléfono, o un servidor aparte. R, Ruby y PHP sí pueden correr en un navegador, pero pesan decenas de megas, y las versiones de R y PHP traen licencias que obligan a abrir el código. Por eso no aparecen en la lista.</p>
      <h2>Trucos del editor</h2>
      <ul><li>Endereza solo las comillas curvas del teclado.</li><li>Los signos difíciles están debajo del cuadro. Desliza la fila para ver más.</li><li>La tecla ⇥ pone los espacios del inicio de línea.</li><li>En computadora, Ctrl + Enter corre el programa.</li></ul>
      <h2>Sobre este sitio</h2>
      <p>Las lecciones 1 a 13 siguen los temas de la semana 0 de CS50P y las otras adelantan lo que viene. Los textos y ejercicios son propios. Este sitio es independiente y no pertenece a Harvard ni a CS50.</p>
      <p><a href="CREDITOS.html">Créditos de terceros</a></p>
      <p class="pie">© 2026 Claudia Isabel Figueroa. Todos los derechos reservados.</p></section>`));
  }

  /* ----------------------------------------------------------- rutas */
  function ir() {
    const r = decodeURIComponent(location.hash.slice(1)) || 'practicar';
    abiertos.forEach((t) => t.cerrar());
    abiertos = [];
    let seccion = r;
    let titulo = '';
    const iL = C.LECCIONES.findIndex((l) => r === 'leccion-' + l.id);
    const iR = C.RETOS.findIndex((l) => r === l.id);
    if (iL >= 0) { verLeccion(C.LECCIONES[iL], iL); seccion = 'aprender'; titulo = C.LECCIONES[iL].titulo; }
    else if (iR >= 0) { verReto(C.RETOS[iR], iR); seccion = 'aprender'; titulo = C.RETOS[iR].titulo; }
    else if (r === 'aprender') { verAprender(); titulo = 'Aprender'; }
    else if (r === 'ejemplos') { verEjemplos(); titulo = 'Ejemplos'; }
    else if (r === 'guardados') { verGuardados(); titulo = 'Guardados'; }
    else if (r === 'ayuda') { verAyuda(); titulo = 'Ayuda'; }
    else if (r === 'principal') { principal.focus(); return; }
    else { seccion = 'practicar'; verPracticar(); }
    document.title = titulo ? titulo + ' · Corriente' : 'Corriente';
    document.querySelectorAll('[data-ruta]').forEach((a) => { if (a.dataset.ruta === seccion) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    scrollTo(0, 0);
  }
  addEventListener('hashchange', ir);
  ir();

  /* Python se va preparando desde que se abre la página, para que el primer Correr no tarde. */
  if (abierto.len === 'python') setTimeout(() => C.prepararPython(), 300);
  /* Solo para pruebas: ?medir enseña cuánto bajó y cuánto tardó. */
  if (new URLSearchParams(location.search).has('medir')) {
    const p = nodo('<pre id="medidas" style="margin:16px;white-space:pre-wrap;font:13px/1.5 monospace"></pre>');
    principal.after(p);
    const peso = (t) => performance.getEntriesByType('resource').filter((x) => x.name.includes(t)).map((x) => x.encodedBodySize || x.transferSize).pop();
    let antes = '';
    C.alCargar((c) => { p.textContent = `fase ${c.fase}\nbajó de la red ${c.deRed} de ${c.total}\ndescarga ${c.tiempos.descarga} ms\nencendido ${c.tiempos.encendido} ms\nmodo ${C.puestos.python.modo}\n${antes}`; });
    if (new URLSearchParams(location.search).get('medir') === 'antes') {
      (async () => {
        const t = performance.now();
        await Promise.all(['pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide.asm.mjs'].map(async (f) => { await (await fetch(C.RUTAS.pyodide + f + '?antes', { cache: 'no-store' })).arrayBuffer(); }));
        antes = `forma anterior: ${Math.round(performance.now() - t)} ms, wasm ${peso('asm.wasm?antes')}, zip ${peso('stdlib.zip?antes')}, mjs ${peso('asm.mjs?antes')}`;
        C.ponerCarga({});
      })().catch((e) => { antes = String(e); C.ponerCarga({}); });
    }
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
})(window.Corriente = window.Corriente || {});
