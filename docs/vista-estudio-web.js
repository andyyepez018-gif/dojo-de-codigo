/* Dojo de código · Rutas web en Estudio (HTML, CSS, JavaScript y PHP): ejemplos que se ejecutan de verdad,
   ejercicios corregidos con pruebas, evaluación y proyectos guiados que se abren en el laboratorio de proyectos.
   El contenido está en web.js (sin DOM). La corrección (ComprobarWeb) la usan también los proyectos del IDE.
   JS y PHP se ejecutan con EjecutorWeb (Workers aislados); HTML y CSS se comprueban con Web.compruebaEstructura. */
(function (raiz) {
'use strict';

/* ── Corrección: un caso de prueba contra un código o un proyecto ── */
const X = () => raiz.EjecutorWeb, WB = () => raiz.Web;
const igualJSON = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const recorta = s => String(s == null ? '' : s).replace(/\r\n/g, '\n').replace(/\s+$/, '');
/* Describe un caso en español, para la lista de comprobaciones */
function describe(c) {
  if (c.llamada) return `${c.llamada} devuelve ${JSON.stringify(c.espera)}`;
  if (c.que === 'doctype') return c.existe === false ? 'Sin doctype' : 'Empieza con <!doctype html>';
  if (c.que === 'etiqueta') return `${c.cuenta !== undefined ? c.cuenta + ' × ' : c.existe === false ? 'No hay ' : 'Hay '}${c.selector}${c.atributo ? ` con ${c.atributo}${c.valor !== undefined ? `="${c.valor}"` : ''}` : ''}`;
  if (c.que === 'css') return `${c.selector ? c.selector + ' { ' : ''}${c.propiedad}${c.valor !== undefined ? ': ' + c.valor : ''}${c.selector ? ' }' : ''}${c.contexto ? ' dentro de ' + c.contexto.join(' ') : ''}`;
  if (c.peticion) return `Petición ${c.peticion.metodo || 'GET'} con ${Object.entries(c.peticion.campos || {}).map(([k, v]) => `${k}=${v}`).join(', ') || 'nada'} → muestra lo esperado`;
  return `${c.entradas && c.entradas.length ? 'Con los datos ' + c.entradas.map(x => `«${x}»`).join(', ') + ', m' : 'M'}uestra «${String(c.espera).slice(0, 60)}»`;
}
/* Ejecuta un caso. codigo: el texto del archivo del caso; archivos: todos los del proyecto (para include y CSS) */
async function caso(lang, c, codigo, archivos) {
  try {
    if (lang === 'html' || lang === 'css' || c.que) {
      const r = WB().compruebaEstructura(codigo, c);
      return { ok: r === true, que: describe(c) };
    }
    if (lang === 'js') {
      const cuerpo = `const entrada = ${JSON.stringify(c.entrada || [])};\n${codigo}\n;` +
        (c.llamada ? `\nconsole.log('__R__' + JSON.stringify((${c.llamada})));` : '');
      const r = await X().ejecutar({ lang: 'js', codigo: cuerpo, entradas: (c.entrada || []).map(String), limiteMs: 3000 });
      if (r.errores && r.errores.length) return { ok: false, que: describe(c), detalle: r.errores[0].mensaje };
      if (c.llamada) {
        const k = (r.salida || '').lastIndexOf('__R__'); let v; try { v = k < 0 ? undefined : JSON.parse((r.salida || '').slice(k + 5).split('\n')[0]); } catch (e) { v = undefined; }
        return { ok: k >= 0 && igualJSON(v, c.espera), que: describe(c), detalle: k < 0 ? 'No devolvió nada' : `Devolvió ${JSON.stringify(v)}` };
      }
      return { ok: recorta(r.salida) === recorta(c.espera), que: describe(c), detalle: 'Mostró: ' + recorta(r.salida).slice(0, 120) };
    }
    if (lang === 'php') {
      const p = c.peticion || {}, post = (p.metodo || 'GET').toUpperCase() === 'POST' ? (p.campos || {}) : {}, get = (p.metodo || 'GET').toUpperCase() === 'GET' ? (p.campos || {}) : {};
      const r = await X().ejecutar({ lang: 'php', codigo, archivos: archivos || {}, entrada: c.archivo && archivos && c.archivo in archivos ? c.archivo : undefined, entradas: c.entradas || [], post, get, limiteMs: 6000 });
      /* Un error fatal, de sintaxis o un corte por tiempo suspende aunque antes se imprimiera lo esperado */
      const grave = (r.errores || []).find(e => /Fatal error|Parse error|Uncaught|excepci|no se pudo|tiempo/i.test(e.mensaje || ''));
      if (r.cortado || grave || ((r.errores || []).length && !r.salida)) return { ok: false, que: describe(c), detalle: (grave || (r.errores || [])[0] || { mensaje: 'Se cortó por tiempo' }).mensaje };
      const sal = recorta(r.salida);
      /* En una petición web basta con que la página contenga lo esperado (lleva más HTML alrededor) */
      const ok = c.peticion ? sal.includes(recorta(c.espera)) : sal === recorta(c.espera);
      return { ok, que: describe(c), detalle: 'Mostró: ' + sal.slice(0, 160) };
    }
  } catch (e) { return { ok: false, que: describe(c), detalle: e.message || String(e) }; }
  return { ok: false, que: describe(c), detalle: 'Lenguaje desconocido' };
}
/* Un ejercicio (un solo archivo) */
async function ejercicio(ej, codigo) {
  const res = [];
  for (const c of ej.pruebas) res.push(await caso(ej.lang, c, codigo));
  return { ok: res.every(r => r.ok), resultados: res };
}
/* Un paso de un proyecto guiado (varios archivos: cada caso dice a qué archivo se aplica) */
async function pasoProyecto(paso, archivos) {
  const res = [];
  for (const c of paso.pruebas) {
    const ruta = c.archivo || 'index.html', lang = c.que ? 'html' : (raiz.IDE ? raiz.IDE.langDe(ruta) : ruta.split('.').pop());
    if (!(ruta in archivos)) { res.push({ ok: false, que: describe(c), detalle: `Falta el archivo ${ruta}` }); continue; }
    /* Para el CSS de un proyecto, se mira la página con sus hojas de estilo enlazadas metidas dentro */
    let codigo = archivos[ruta];
    if (c.que === 'css' && /\.html?$/.test(ruta)) codigo = conEstilos(codigo, archivos);
    if (c.que === 'css' && /\.css$/.test(ruta)) codigo = `<style>${codigo}</style>`;
    res.push(Object.assign(await caso(lang, c, codigo, archivos), { archivo: ruta }));
  }
  return { ok: res.every(r => r.ok), resultados: res };
}
function conEstilos(html, archivos) {
  return html.replace(/<link\b[^>]*rel=["']?stylesheet["']?[^>]*>/gi, m => { const h = /href=["']?([^"'\s>]+)/i.exec(m); return h && h[1] in archivos ? `<style>${archivos[h[1]]}</style>` : m; });
}
raiz.ComprobarWeb = { caso, ejercicio, pasoProyecto, describe };

/* ── La parte visual en Estudio ── */
raiz.EstudioWeb = function (ctx) {
  const { U, aviso, proyectos, alAprobar } = ctx;
  const { h, ls, bloqueCodigo } = U;
  const NIVEL = ['', 'Inicial', 'Básico', 'Intermedio', 'Avanzado', 'Experto'];
  /* Lo resuelto se guarda en el perfil (d.web.hechos, en la cuenta); sin núcleo web, en el aparato */
  const hechos = () => (ctx.hechos && ctx.hechos()) || ls.get('web-hechos', {}) || {};
  const marcaHecho = id => { if (ctx.hechos) return !ctx.hechos()[id]; const x = ls.get('web-hechos', {}) || {}; if (!x[id]) { x[id] = Date.now(); ls.set('web-hechos', x); return true; } return false; };

  /* Un ejemplo: se ve el resultado (página, consola o salida de PHP) aquí mismo */
  function ejemplo(ej, lang) {
    const l = ej.lang || lang, out = h('div', { class: 'pila', hidden: true, 'aria-live': 'polite' });
    const ver = async () => {
      out.hidden = false; out.textContent = '';
      if (l === 'html' || l === 'css') {
        const f = h('iframe', { class: 'vista-ejemplo', title: 'Resultado del ejemplo', sandbox: 'allow-scripts', referrerpolicy: 'no-referrer' });
        f.srcdoc = X().vistaPrevia({ archivos: { 'index.html': ej.codigo } }); out.append(h('span', { class: 'etiqueta' }, 'Así se ve'), f); return;
      }
      out.append(h('span', { class: 'tenue' }, l === 'php' ? 'Ejecutando PHP… (la primera vez tarda unos segundos)' : 'Ejecutando…'));
      const r = await X().ejecutar({ lang: l, codigo: ej.codigo, entradas: ej.entradas || [], limiteMs: 5000 });
      out.textContent = '';
      if (l === 'php' && r.html) { const f = h('iframe', { class: 'vista-ejemplo', title: 'Página que genera el ejemplo', sandbox: 'allow-scripts' }); f.srcdoc = r.html; out.append(h('span', { class: 'etiqueta' }, 'La página que genera'), f); }
      else out.append(h('span', { class: 'etiqueta' }, 'Lo que muestra'), h('pre', { class: 'salida' }, r.salida || '(no muestra nada)'));
      (r.errores || []).forEach(e => out.append(h('p', { class: 'aviso-codigo' }, (e.linea ? `Línea ${e.linea}: ` : '') + e.mensaje)));
    };
    return h('div', { class: 'ejemplo-estudio pila' }, bloqueCodigo(ej.codigo, l === 'css' ? 'html' : l),
      ej.nota ? h('p', { class: 'tenue nota-ejemplo' }, ej.nota) : null,
      h('div', { class: 'fila' }, h('button', { class: 'btn chico', onclick: ver }, l === 'html' || l === 'css' ? 'Ver el resultado' : 'Ejecutar'),
        h('button', { class: 'btn chico plano', onclick: () => abreEnProyectos(`Ejemplo de ${NOMBRE[l]}`, archivosDeEjemplo(ej.codigo, l)) }, 'Cambiarlo en Proyectos')),
      out);
  }
  const NOMBRE = { html: 'HTML', css: 'CSS', js: 'JavaScript', php: 'PHP' };
  const archivosDeEjemplo = (codigo, l) => l === 'php' ? { 'index.php': codigo } : l === 'js' ? { 'main.js': codigo } : { 'index.html': codigo };
  async function abreEnProyectos(nombre, archivos, entrada, guia) {
    const VP = proyectos(); if (!VP) { aviso('Los proyectos no están disponibles.'); return; }
    await VP.abreArchivos(nombre, archivos, entrada, guia); ctx.irAProyectos();
  }

  /* Ejercicios del lenguaje, por nivel; cada uno se abre en una hoja de trabajo */
  function ejercicios(lang, st, pinta) {
    const lista = WB().ejercicios.filter(e => e.lang === lang), hh = hechos();
    if (st.webEj) {
      const ej = lista.find(e => e.id === st.webEj); if (ej) return hoja(ej, st, pinta);
    }
    const porNivel = {}; lista.forEach(e => (porNivel[e.nivel] = porNivel[e.nivel] || []).push(e));
    const n = lista.filter(e => hh[e.id]).length;
    return h('section', { class: 'tarjeta', id: 'ejercicios-web' }, h('div', { class: 'entre' }, h('h2', null, 'Ejercicios'), h('span', { class: 'insignia num' }, `${n} de ${lista.length} resueltos`)),
      h('p', { class: 'tenue' }, 'Se corrigen ejecutando tu código con pruebas. La primera vez que resuelves cada uno suma puntos de código (más cuanto más difícil).'),
      ...Object.keys(porNivel).sort().map(k => h('div', { class: 'pila' }, h('span', { class: 'etiqueta' }, `Nivel ${k} · ${NIVEL[k] || ''}`),
        h('div', { class: 'lista-ejercicios-web' }, ...porNivel[k].map(e => h('button', { class: 'tarjeta acceso ejercicio-web' + (hh[e.id] ? ' hecho' : ''), onclick: () => { st.webEj = e.id; pinta(); window.scrollTo(0, 0); } },
          h('b', null, (hh[e.id] ? '✓ ' : '') + e.titulo), h('span', { class: 'tenue' }, e.enunciado.slice(0, 110) + (e.enunciado.length > 110 ? '…' : ''))))))));
  }
  function hoja(ej, st, pinta) {
    const clave = 'web-borrador-' + ej.id, est = st.webRes || (st.webRes = {});
    const ed = U.editor({ id: 'web-editor', valor: ls.get(clave, null) || ej.inicio, lang: ej.lang === 'css' ? 'html' : ej.lang, etiqueta: 'Tu código', alCambiar: v => ls.set(clave, v), alEjecutar: () => comprueba() });
    const res = h('div', { class: 'pila', id: 'web-resultado', 'aria-live': 'polite' });
    const pintaRes = r => {
      res.textContent = ''; if (!r) return;
      res.append(h('p', null, h('b', { class: r.ok ? 'bien' : 'mal' }, r.ok ? '¡Resuelto! Todas las pruebas pasan.' : `${r.resultados.filter(x => x.ok).length} de ${r.resultados.length} pruebas pasan`)),
        h('ul', { class: 'checks' }, ...r.resultados.map(x => h('li', { class: x.ok ? 'si' : '' }, (x.ok ? '✓ ' : '○ ') + x.que, !x.ok && x.detalle ? h('small', { class: 'tenue', style: 'display:block' }, x.detalle) : null))));
    };
    async function comprueba() {
      res.textContent = ''; res.append(h('span', { class: 'tenue' }, ej.lang === 'php' ? 'Comprobando con PHP…' : 'Comprobando…'));
      const r = await ejercicio(ej, ed.ta.value); est[ej.id] = r; pintaRes(r);
      if (r.ok && marcaHecho(ej.id)) { const pts = alAprobar && alAprobar({ tipo: 'ejercicio', id: ej.id, nivel: ej.nivel }); aviso(pts ? `Ejercicio resuelto: +${pts} puntos.` : 'Ejercicio resuelto.'); }
    }
    const vista = (ej.lang === 'html' || ej.lang === 'css') ? h('iframe', { class: 'vista-ejemplo', title: 'Así se ve tu página', sandbox: 'allow-scripts' }) : null;
    const refresca = () => { if (vista) vista.srcdoc = X().vistaPrevia({ archivos: { 'index.html': ed.ta.value } }); };
    if (vista) { ed.ta.addEventListener('input', () => { clearTimeout(refresca.t); refresca.t = setTimeout(refresca, 300); }); setTimeout(refresca, 0); }
    const sol = h('details', null, h('summary', null, 'Ver la solución'), bloqueCodigo(ej.solucion, ej.lang === 'css' ? 'html' : ej.lang));
    setTimeout(() => pintaRes(est[ej.id]), 0);
    return h('section', { class: 'tarjeta lab' },
      h('div', { class: 'barra-migas' }, U.migas([['Ejercicios', () => { st.webEj = null; pinta(); }]], ej.titulo)),
      h('span', { class: 'etiqueta' }, `${NOMBRE[ej.lang]} · nivel ${ej.nivel} (${NIVEL[ej.nivel] || ''})`), h('h1', null, ej.titulo), h('p', { style: 'white-space:pre-line' }, ej.enunciado),
      ed.el, vista ? h('div', { class: 'pila' }, h('span', { class: 'etiqueta' }, 'Así se ve'), vista) : null,
      h('div', { class: 'fila' }, h('button', { class: 'btn primario', id: 'web-comprobar', onclick: comprueba }, 'Comprobar'),
        h('button', { class: 'btn plano', onclick: () => { ed.pon(ej.inicio); ls.set(clave, null); } }, 'Empezar de nuevo'),
        h('button', { class: 'btn plano', onclick: () => abreEnProyectos(ej.titulo, archivosDeEjemplo(ed.ta.value, ej.lang)) }, 'Abrir en Proyectos')),
      res, ej.pista ? h('details', null, h('summary', null, 'Una pista'), h('p', null, ej.pista)) : null, sol);
  }

  /* Proyectos guiados que usan este lenguaje */
  function proyectosGuiados(lang) {
    const ext = { html: /\.html?$/, css: /\.css$/, js: /\.js$/, php: /\.php$/ }[lang];
    const lista = WB().proyectos.filter(p => p.pasos.some(s => Object.keys(s.archivos).some(r => ext.test(r))));
    if (!lista.length) return null;
    return h('section', { class: 'tarjeta' }, h('h2', null, 'Proyectos guiados'),
      h('p', { class: 'tenue' }, 'Proyectos reales de varios archivos, por pasos. Se abren en el laboratorio de proyectos, donde cada paso se comprueba y suma puntos la primera vez.'),
      h('div', { class: 'lista-ejercicios-web' }, ...lista.map(p => h('button', { class: 'tarjeta acceso', onclick: () => { const s = p.pasos[0]; abreEnProyectos(p.titulo, Object.assign({}, s.archivos), entradaDe(s.archivos), { id: p.id, paso: 0 }); } },
        h('b', null, p.titulo), h('span', { class: 'tenue' }, p.enunciado), h('span', { class: 'insignia' }, `${p.pasos.length} pasos`)))));
  }
  const entradaDe = archivos => ['index.html', 'index.php', 'main.js'].find(r => r in archivos) || Object.keys(archivos)[0];

  /* Evaluación: las preguntas del lenguaje, mezcladas, con la explicación de la correcta */
  function empiezaEvaluacion(lang, st) {
    const qs = WB().evaluaciones[lang].slice().sort(() => Math.random() - .5);
    st.webEval = { lang, qs, i: 0, elegida: null, bien: 0 };
  }
  function evaluacion(st, pinta, volver) {
    const e = st.webEval, q = e.qs[e.i];
    if (!q) {
      const nota = Math.round(e.bien / e.qs.length * 100), clave = 'web-eval-' + e.lang, mejor = ls.get(clave, 0);
      if (nota > mejor) ls.set(clave, nota);
      if (!e.registrada && ctx.alEvaluacion) { e.registrada = true; ctx.alEvaluacion(e.lang, e.bien, e.qs.length); }
      return h('section', { class: 'tarjeta' }, h('h1', null, `${e.bien} de ${e.qs.length} (${nota} %)`),
        h('p', null, nota >= 90 ? 'Dominas lo esencial. Pasa a los proyectos guiados.' : nota >= 70 ? 'Vas bien: repasa los capítulos de lo que fallaste.' : 'Repasa la guía con calma y vuelve a intentarlo.'),
        h('div', { class: 'fila' }, h('button', { class: 'btn primario', onclick: () => { empiezaEvaluacion(e.lang, st); pinta(); } }, 'Repetir'), h('button', { class: 'btn', onclick: volver }, 'Volver a la guía')));
    }
    const resp = e.elegida !== null;
    return h('article', { class: 'tarjeta reto' }, h('div', { class: 'reto-cab' }, h('span', { class: 'etiqueta' }, `Pregunta ${e.i + 1} de ${e.qs.length} · evaluación de ${NOMBRE[e.lang]}`)),
      h('h2', null, q.pregunta), q.codigo ? bloqueCodigo(q.codigo, e.lang === 'css' ? 'html' : e.lang) : null,
      h('div', { class: 'opciones una', role: 'group', 'aria-label': 'Opciones' }, ...q.opciones.map((o, k) => {
        const b = h('button', { class: 'opcion', disabled: resp || null, onclick: () => { e.elegida = k; if (k === q.correcta) e.bien++; pinta(); } }, h('span', { class: 'letra', 'aria-hidden': 'true' }, String(k + 1)), h('pre', null, o));
        if (resp) { if (k === q.correcta) b.classList.add('correcta'); else if (k === e.elegida) b.classList.add('fallada'); }
        return b;
      })),
      resp ? h('div', { class: 'respuesta ' + (e.elegida === q.correcta ? 'si' : 'no') }, h('h3', null, e.elegida === q.correcta ? 'Correcto' : 'No era esa'), h('p', null, q.explica),
        h('button', { class: 'btn primario', id: 'web-siguiente', onclick: () => { e.i++; e.elegida = null; pinta(); } }, e.i + 1 < e.qs.length ? 'Siguiente' : 'Ver el resultado')) : null);
  }
  return { ejemplo, ejercicios, proyectosGuiados, empiezaEvaluacion, evaluacion, abreEnProyectos, NOMBRE };
};
})(typeof window !== 'undefined' ? window : globalThis);
