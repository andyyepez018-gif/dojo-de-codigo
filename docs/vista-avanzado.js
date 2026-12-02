/* Dojo de código · Práctica avanzada (rangos 6 a 13): donde se demuestra lo que piden los rangos altos.
   Rangos 6–7: tareas de escribir y lectura de código intermedio y avanzado (Python y C++, motor del Dojo).
   Rango 11: mantenimiento de proyectos ajenos con fallos, revisión de código, escribir pruebas que cazan
   implementaciones defectuosas y refactorizar sin cambiar el comportamiento. Rango 12: diseño de sistemas
   modulares y decisiones de diseño. Rango 13: algoritmos en Python, C++ y JavaScript e integración full-stack.
   El contenido y sus correctores están en avanzado.js; cada logro se registra con N.registraLogro (una vez,
   validado contra el catálogo). Los proyectos se abren en el laboratorio de proyectos con su panel «Guía». */
(function (raiz) {
'use strict';
/* ── Corrección de los proyectos (la usan la pantalla y el IDE) ── */
const A = () => raiz.Avanzado, X = () => raiz.EjecutorWeb;
const ejecutar = o => X().ejecutar(Object.assign({ limiteMs: 10000 }, o));
const recorta = s => String(s == null ? '' : s).replace(/\r\n/g, '\n').trim();
/* Integración full-stack: la API PHP responde a cada petición del contrato con el JSON esperado, y la página
   tiene el formulario, los campos, la salida y llama a la API */
async function corrigeIntegracion(p, archivos) {
  const res = [], c = p.pruebas, I = c.interfaz || {};
  for (const caso of c.api || []) {
    const r = await ejecutar({ lang: 'php', codigo: archivos[I.endpoint] || '', archivos, entrada: I.endpoint, post: caso.post || {}, get: caso.get || {} });
    let json = null; try { json = JSON.parse(recorta(r.salida)); } catch (e) { json = null; }
    res.push({ ok: JSON.stringify(json) === JSON.stringify(caso.json), que: `POST ${Object.entries(caso.post || {}).map(([k, v]) => `${k}=${v}`).join('&')} → ${JSON.stringify(caso.json)}`, detalle: (r.errores && r.errores[0] && r.errores[0].mensaje) || 'Respondió: ' + recorta(r.salida).slice(0, 160) });
  }
  const html = archivos[p.entrada] || archivos['index.html'] || '', W = raiz.Web;
  if (W && I.formulario) {
    const chk = (q, que) => res.push({ ok: W.compruebaEstructura(html, q) === true, que });
    chk({ que: 'etiqueta', selector: 'form' + I.formulario }, `Hay un formulario ${I.formulario}`);
    for (const campo of I.campos || []) chk({ que: 'etiqueta', selector: `form${I.formulario} [name=${campo}]` }, `El formulario ${I.formulario} contiene el campo «${campo}»`);
    if (I.salida) chk({ que: 'etiqueta', selector: I.salida }, `Hay una zona ${I.salida} para la respuesta`);
  }
  /* Solo cuenta el JavaScript que la página carga de verdad (y sin comentarios) */
  const cargados = [...html.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']?([^"'\s>]+)/gi)].map(m => m[1].replace(/^\.\//, '')).filter(r => r in archivos);
  res.push({ ok: cargados.length > 0, que: 'La página carga su JavaScript (<script src>)', detalle: 'No hay <script src> que apunte a un archivo del proyecto' });
  const js = cargados.map(r => archivos[r].replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '')).join('\n');
  if (I.endpoint) res.push({ ok: new RegExp(`fetch\\s*\\(\\s*['"\`][^'"\`]*${I.endpoint.replace('.', '\\.')}`).test(js), que: `El JavaScript que carga la página llama a ${I.endpoint} con fetch` });
  return { ok: res.every(x => x.ok), resultados: res };
}
/* Corrige un proyecto avanzado abierto en el IDE. Devuelve { ok, resultados: [{ ok, que, detalle }] } */
async function corrigeProyecto(tipo, item, archivos) {
  const Av = A(), lista = [];
  const resumen = (r, que) => ({ ok: !!r.ok, que, detalle: r.resultado ? ((r.resultado.errores && r.resultado.errores[0] && r.resultado.errores[0].mensaje) || (r.resultado.cortado ? 'Se cortó por tiempo' : recorta(r.resultado.salida).slice(0, 200))) : '' });
  if (tipo === 'mantenimiento') { const r = await Av.corrigeMantenimiento(item, archivos, ejecutar); lista.push(resumen(r, 'Pasan todas las pruebas (también las que no ves)')); }
  else if (tipo === 'tests') {
    const r = await Av.corrigePruebas(item, archivos[item.entrada] || '', ejecutar);
    const o = r.original || {}, okOriginal = !o.cortado && !(o.errores || []).length && recorta(o.salida) === 'PRUEBAS_OK';
    lista.push({ ok: okOriginal, que: 'Tus pruebas pasan con el código correcto y terminan con PRUEBAS_OK', detalle: (o.errores || [])[0] ? o.errores[0].mensaje : 'Mostró: ' + recorta(o.salida).slice(0, 120) });
    (r.mutantes || []).forEach((m, k) => lista.push({ ok: m.detectado, que: `Tus pruebas detectan la versión defectuosa ${k + 1}` }));
    return { ok: r.ok === true && lista.every(x => x.ok), resultados: lista };   // el veredicto del corrector manda
  }
  else if (tipo === 'refactor') { const r = await Av.corrigeRefactor(item, archivos, ejecutar); lista.push({ ok: !!r.estructura, que: 'La estructura pedida (sin código duplicado, delegando)' }, resumen(r, 'El comportamiento no cambia (pruebas ocultas)')); }
  else if (tipo === 'diseno') {
    const r = await Av.corrigeDiseno(item, archivos, ejecutar);
    if (r.faltantes && r.faltantes.length) lista.push({ ok: false, que: 'Faltan módulos: ' + r.faltantes.join(', ') });
    (r.unitarias || []).forEach(u => lista.push({ ok: u.ok, que: `Pruebas del módulo ${u.archivo}` }));
    if ('ok' in r && !(r.faltantes && r.faltantes.length)) lista.push({ ok: !!r.ok, que: 'Pruebas de aceptación del sistema completo' });
  }
  else if (tipo === 'integracion') return corrigeIntegracion(item, archivos);
  return { ok: lista.length > 0 && lista.every(x => x.ok), resultados: lista };
}
const TIPOS_PROYECTO = { mantenimiento: 'mantenimiento', tests: 'escribirPruebas', refactor: 'refactorizacion', diseno: 'diseno', integracion: 'integracion' };
const itemDe = (tipo, id) => { const b = A() && A()[TIPOS_PROYECTO[tipo]]; return Array.isArray(b) ? b.find(x => x.id === id) : b && b.id === id ? b : null; };
raiz.ProyectosAvanzados = { corrigeProyecto, corrigeIntegracion, itemDe, TIPOS: TIPOS_PROYECTO };

/* ── La pantalla ── */
raiz.VistaAvanzado = function (ctx) {
  const { U, D, M, W, aviso, alLogro, logros, proyectos, irAProyectos } = ctx;
  const { h, ls, bloqueCodigo } = U;
  const NL = { py: 'Python', cpp: 'C++', js: 'JavaScript', php: 'PHP', python: 'Python' };
  const st = { item: null, lang: ls.get('av-lang', 'py'), res: null, q: null };
  const hecho = (tipo, id, lang) => { const l = logros()[tipo + ':' + id]; return !!l && (!lang || !l.langs || !l.langs.length || l.langs.includes(lang)); };
  const registra = datos => { const r = alLogro(datos); return r; };

  /* Una tarea de escribir (rangos 6–7) o un algoritmo (rango 13) */
  function hojaCodigo(tipo, item, pinta) {
    const langs = tipo === 'algoritmo' ? item.langs : (item.langs || ['py', 'cpp']);
    if (!langs.includes(st.lang)) st.lang = langs[0];
    const clave = `av-borrador-${item.id}-${st.lang}`;
    const ed = U.editor({ id: 'av-editor', valor: ls.get(clave, null) || '', lang: st.lang, etiqueta: `Tu programa en ${NL[st.lang]}`, alCambiar: v => ls.set(clave, v), alEjecutar: () => comprueba() });
    const salida = h('div', { class: 'pila', id: 'av-resultado', 'aria-live': 'polite' });
    if (st.exito && st.exito.clave === item.id + st.lang) salida.append(h('p', { class: 'bien' }, h('b', null, '¡Correcto! '), st.exito.texto));
    async function comprueba() {
      const codigo = ed.ta.value; if (!codigo.trim()) { aviso('Escribe tu programa primero.'); return; }
      st.exito = null; salida.textContent = ''; salida.append(h('span', { class: 'tenue' }, 'Comprobando con todas las pruebas…'));
      let ok = false, detalle = '';
      if (st.lang === 'js') {
        ok = true;
        for (const p of item.pruebas) {
          const r = await X().ejecutar({ lang: 'js', codigo, entradas: (p.entradas || []).map(String), limiteMs: 4000 });
          if ((r.errores && r.errores.length) || r.cortado || recorta(r.salida) !== recorta(p.salida)) { ok = false; detalle = r.cortado ? 'Se cortó por tiempo: busca una solución más eficiente.' : (r.errores[0] ? r.errores[0].mensaje : `Con ${JSON.stringify(p.entradas)} se esperaba «${recorta(p.salida).slice(0, 60)}» y salió «${recorta(r.salida).slice(0, 60)}»`); break; }
        }
      } else {
        const r = W.corrige(codigo, st.lang, item.pruebas, D); ok = r.ok;
        const mal = (r.resultados || []).find(x => !x.ok); detalle = mal ? (mal.error ? `Línea ${mal.error.linea || '?'}: ${mal.error.message || 'error'}${mal.error.pista ? ' · ' + mal.error.pista : ''}` : `Con los datos ${JSON.stringify(mal.entradas || [])} se esperaba «${String(mal.esperado).slice(0, 60)}» y salió «${String(mal.salida).slice(0, 60)}»`) : '';
      }
      salida.textContent = '';
      if (!ok) { salida.append(h('p', { class: 'mal' }, h('b', null, 'Todavía no: '), detalle || 'alguna prueba no da lo esperado.')); return; }
      const r = registra(tipo === 'algoritmo' ? { tipo: 'algoritmo', id: item.id, lang: st.lang, estresOk: true } : { tipo: 'tarea', id: item.id, lang: st.lang });
      /* El mensaje se guarda para que sobreviva al repintado (que pone la marca ✓ del lenguaje) */
      st.exito = { clave: item.id + st.lang, texto: 'Pasa todas las pruebas' + (r && r.delta ? ` (+${r.delta} puntos)` : r && r.nuevo === false ? ' (ya estaba registrado)' : '') + '.' };
      pinta();
    }
    return [h('div', { class: 'chips', role: 'group', 'aria-label': 'Lenguaje' }, ...langs.map(l => h('button', { class: 'chip', 'aria-pressed': String(st.lang === l), onclick: () => { st.lang = l; ls.set('av-lang', l); pinta(); } }, NL[l] + (hecho(tipo === 'algoritmo' ? 'algoritmo' : 'tarea', item.id, l) ? ' ✓' : '')))),
      h('p', { class: 'enunciado', style: 'white-space:pre-line' }, item.enunciado),
      tipo === 'algoritmo' && item.complejidad ? h('p', { class: 'tenue', style: 'font-size:13px' }, 'Complejidad esperada: ' + item.complejidad + (item.estres ? ' · ' + item.estres : '')) : null,
      ed.el, h('div', { class: 'fila' }, h('button', { class: 'btn primario', id: 'av-comprobar', onclick: comprueba }, 'Comprobar'), h('span', { class: 'atajos' }, 'Ctrl + Enter comprueba')), salida,
      h('details', null, h('summary', null, 'Ver una solución'), bloqueCodigo((item.sol || {})[st.lang] || '', st.lang))];
  }
  /* Una pregunta de opción múltiple (lectura generada por el motor, revisión de código o decisión de diseño) */
  function pregunta(tipo, item, pinta) {
    if (!st.q || st.q.id !== item.id || st.q.lang !== st.lang) {
      if (tipo === 'lectura') { const langs = item.langs || ['py', 'cpp']; if (!langs.includes(st.lang)) st.lang = langs[0]; const r = A().pregunta(item.id, st.lang, Math.floor(Math.random() * 2e9), M); st.q = Object.assign({ id: item.id, lang: st.lang, elegida: null }, r); }
      else st.q = Object.assign({ id: item.id, lang: st.lang, elegida: null }, { pregunta: item.pregunta, opciones: item.opciones, correcta: item.correcta, explica: item.explica, archivos: item.archivos, codigo: item.codigo, lang2: item.lang });
    }
    const q = st.q, resp = q.elegida !== null;
    const ops = h('div', { class: 'opciones una', role: 'group', 'aria-label': 'Opciones' }, ...q.opciones.map((o, k) => {
      const b = h('button', { class: 'opcion', disabled: resp || null, onclick: () => {
        q.elegida = k;
        if (k === q.correcta) { const r = registra(tipo === 'lectura' ? { tipo: 'lectura', id: item.id, lang: q.lang } : { tipo, id: item.id, opcion: k }); q.puntos = r && r.delta; }
        pinta();
      } }, h('span', { class: 'letra', 'aria-hidden': 'true' }, String(k + 1)), h('pre', null, o === '' ? '(no muestra nada)' : o));
      if (resp) { if (k === q.correcta) b.classList.add('correcta'); else if (k === q.elegida) b.classList.add('fallada'); }
      return b;
    }));
    const lv = ({ python: 'py', javascript: 'js' })[q.lang2] || q.lang2 || q.lang;
    return [tipo === 'lectura' ? h('div', { class: 'chips', role: 'group', 'aria-label': 'Lenguaje' }, ...(item.langs || ['py', 'cpp']).map(l => h('button', { class: 'chip', 'aria-pressed': String(st.lang === l), onclick: () => { st.lang = l; ls.set('av-lang', l); st.q = null; pinta(); } }, NL[l] + (hecho('lectura', item.id, l) ? ' ✓' : '')))) : null,
      h('h2', null, tipo === 'lectura' ? '¿Qué muestra este programa?' : q.pregunta),
      q.codigo ? bloqueCodigo(q.codigo, tipo === 'lectura' ? q.lang : lv) : null,
      q.archivos ? h('div', { class: 'pila' }, ...Object.entries(q.archivos).map(([r, c]) => h('div', { class: 'pila' }, h('span', { class: 'etiqueta mono' }, r), bloqueCodigo(c, lv === 'python' ? 'py' : lv)))) : null,
      q.entradas && q.entradas.length ? h('p', { class: 'fila' }, h('span', { class: 'tenue' }, 'El usuario escribe:'), ...q.entradas.map(e => h('span', { class: 'insignia ai mono' }, e))) : null,
      ops,
      resp ? h('div', { class: 'respuesta ' + (q.elegida === q.correcta ? 'si' : 'no') }, h('h3', null, q.elegida === q.correcta ? 'Correcto' + (q.puntos ? ` (+${q.puntos} puntos)` : '') : 'No era esa'), q.explica ? h('p', null, q.explica) : null,
        h('button', { class: 'btn primario', onclick: () => { st.q = null; pinta(); } }, tipo === 'lectura' ? 'Otro programa' : 'Volver a intentarlo')) : null];
  }
  /* Un proyecto (mantenimiento, pruebas, refactorización, diseño, integración): se abre en el laboratorio */
  async function abreProyecto(tipo, item) {
    const VP = proyectos(); if (!VP) { aviso('Los proyectos no están disponibles.'); return; }
    await VP.abreArchivos(item.titulo || item.id, Object.assign({}, item.archivos), item.entrada || Object.keys(item.archivos)[0], null, { tipo, id: item.id });
    irAProyectos();
  }

  /* Portada: los bloques por rango, con lo hecho */
  function bloques() {
    const Av = A(); if (!Av) return [];
    const comp = Av.competencias, por = r => comp.filter(c => c.rango === r);
    const tareasDe = c => Av.tareas.filter(t => t.competencia === c.id), lectDe = c => Av.lectura.filter(t => t.competencia === c.id);
    const grupo = (titulo, rango, sub, filas) => h('section', { class: 'tarjeta' }, h('div', { class: 'entre' }, h('h2', null, titulo), h('span', { class: 'insignia' }, `Rango ${rango + 0}`)), h('p', { class: 'tenue' }, sub), ...filas);
    const fila = (tipo, item, titulo, detalle, n) => h('button', { class: 'tarjeta acceso item-av' + (hecho(tipo, item.id) ? ' hecho' : ''), onclick: () => { st.item = { tipo, id: item.id }; st.q = null; ctx.pinta(); window.scrollTo(0, 0); } },
      h('b', null, (hecho(tipo, item.id) ? '✓ ' : '') + titulo), detalle ? h('span', { class: 'tenue' }, detalle) : null);
    const comps = rango => por(rango).map(c => h('div', { class: 'pila' }, h('h3', null, c.titulo), h('p', { class: 'tenue', style: 'font-size:13.5px' }, c.sabe),
      h('div', { class: 'lista-ejercicios-web' }, ...tareasDe(c).map(t => fila('tarea', t, t.enunciado.split('\n')[0].slice(0, 70), 'Escribir · ' + (t.langs || ['py', 'cpp']).map(l => NL[l]).join(' y '))), ...lectDe(c).map(t => fila('lectura', t, 'Leer código: ' + c.titulo, '¿Qué muestra? (programas nuevos cada vez)')))));
    const lista = (tipo, items, detalle) => h('div', { class: 'lista-ejercicios-web' }, ...items.map(x => fila(tipo, x, x.titulo || x.pregunta || x.id, detalle(x))));
    return [
      grupo('Programador intermedio', 6, 'Colecciones, excepciones, funciones avanzadas, struct, referencias y punteros. Resuelve al menos dos tareas de cada competencia y su lectura, en Python y C++.', comps(6)),
      grupo('Programador avanzado', 7, 'Clases, herencia, constructores, map y pair, recursión y algoritmos clásicos.', comps(7)),
      grupo('Programador senior', 11, 'Trabajo con código ajeno: arreglar fallos reales, revisar, escribir pruebas que detectan errores y refactorizar sin romper nada.', [
        h('h3', null, 'Mantenimiento de proyectos con fallos'), lista('mantenimiento', Av.mantenimiento, x => `${NL[x.lang] || x.lang} · se abre en Proyectos`),
        h('h3', null, 'Revisión de código'), lista('revision', Av.revision, x => `${NL[x.lang] || x.lang} · ¿cuál es el hallazgo correcto?`),
        h('h3', null, 'Escribir pruebas'), lista('tests', Av.escribirPruebas, x => `${NL[x.lang] || x.lang} · tus pruebas deben cazar versiones defectuosas`),
        h('h3', null, 'Refactorización'), lista('refactor', Av.refactorizacion, x => `${NL[x.lang] || x.lang} · mismo comportamiento, mejor estructura`)]),
      grupo('Arquitecto de software', 12, 'Diseñar sistemas de varios módulos a partir de una especificación, y elegir bien entre alternativas.', [
        h('h3', null, 'Diseño de sistemas'), lista('diseno', Av.diseno, x => `${Object.keys(x.interfaz || {}).length} módulos · pruebas de aceptación ocultas`),
        h('h3', null, 'Decisiones de diseño'), lista('decisiones', Av.cuestionario, () => 'Elige y entiende por qué')]),
      grupo('Ingeniero de élite', 13, 'Algoritmos eficientes en tres lenguajes y una aplicación full-stack desde la especificación.', [
        h('h3', null, 'Algoritmos'), lista('algoritmo', Av.algoritmos, x => x.complejidad || ''),
        h('h3', null, 'Integración full-stack'), lista('integracion', [Av.integracion], () => 'Interfaz + API PHP · se abre en Proyectos')])
    ];
  }
  function vistaItem(pinta) {
    const Av = A(), { tipo, id } = st.item;
    const banco = { tarea: Av.tareas, lectura: Av.lectura, revision: Av.revision, decisiones: Av.cuestionario, algoritmo: Av.algoritmos }[tipo];
    const item = banco ? banco.find(x => x.id === id) : itemDe(tipo, id);
    if (!item) { st.item = null; return vista(pinta); }
    const volver = h('div', { class: 'barra-migas' }, U.migas([['Práctica avanzada', () => { st.item = null; st.q = null; pinta(); }]], item.titulo || 'Ejercicio'));
    const comp = Av.competencias.find(c => c.id === item.competencia);
    let cuerpo;
    if (tipo === 'tarea' || tipo === 'algoritmo') cuerpo = hojaCodigo(tipo, item, pinta);
    else if (tipo === 'lectura' || tipo === 'revision' || tipo === 'decisiones') cuerpo = pregunta(tipo, item, pinta);
    else cuerpo = [h('p', { class: 'enunciado', style: 'white-space:pre-line' }, item.enunciado),
      h('p', { class: 'tenue' }, 'Se abre como proyecto en el laboratorio, con todos sus archivos. Allí, en el panel «Guía», compruebas tu trabajo con pruebas que no ves.'),
      h('button', { class: 'btn primario', onclick: () => abreProyecto(tipo, item) }, hecho(tipo, item.id) ? 'Abrir otra vez en Proyectos' : 'Abrir en Proyectos')];
    return h('div', { class: 'columna' }, h('div', { class: 'fila' }, volver),
      h('section', { class: 'tarjeta lab' }, h('span', { class: 'etiqueta' }, (comp ? comp.titulo : tipo) + (hecho(tipo, item.id) ? ' · hecho ✓' : '')), h('h1', null, item.titulo || (tipo === 'lectura' ? 'Leer código' : tipo === 'tarea' ? 'Escríbelo tú' : 'Pregunta')), ...[].concat(cuerpo)));
  }
  function vista(pinta) {
    if (st.item) return vistaItem(pinta);
    if (!A()) return h('div', { class: 'columna' }, h('p', { class: 'tenue' }, 'La práctica avanzada no está disponible en esta versión.'));
    return h('div', { class: 'columna' },
      h('section', { class: 'tarjeta portada-estudio' }, h('span', { class: 'etiqueta' }, 'Práctica avanzada · rangos 6 a 13'), h('h1', null, 'Demuestra lo que dice tu rango'),
        h('p', null, 'Aquí se acredita lo de los rangos altos: cada tarea se corrige ejecutándola con pruebas (algunas ocultas), y cada logro cuenta una sola vez. Primero estudia el capítulo de la guía; luego, demuéstralo.')),
      ...bloques());
  }
  /* Abrir directamente un ítem (desde los requisitos de un examen) */
  function abre(accion) {
    const Av = A(); if (!Av || !accion) return;
    const tipos = ['tarea', 'lectura', 'revision', 'decisiones', 'algoritmo', ...Object.keys(TIPOS_PROYECTO)];
    for (const tipo of tipos) { const b = { tarea: Av.tareas, lectura: Av.lectura, revision: Av.revision, decisiones: Av.cuestionario, algoritmo: Av.algoritmos }[tipo]; const x = b ? b.find(y => y.id === accion.id) : itemDe(tipo, accion.id); if (x) { st.item = { tipo, id: x.id }; st.q = null; return; } }
    st.item = null;   // una competencia o un grupo: la portada
  }
  function portada() { st.item = null; st.q = null; st.exito = null; }
  return { vista, abre, portada, estado: st };
};
})(typeof window !== 'undefined' ? window : globalThis);
