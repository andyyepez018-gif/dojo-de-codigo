/* Dojo de código · Tipos de pregunta del examen de los rangos 6 en adelante (los generan N.planExamen y avanzado.js/web.js):
     lectura      ¿qué muestra este programa? (Python/C++ intermedio y avanzado; la respuesta la calcula el motor)
     escribe-av   escribir desde cero una tarea intermedia/avanzada (se corrige ejecutándola con varias pruebas)
     web          un ejercicio de HTML/CSS/JS/PHP (se corrige ejecutándolo de verdad con EjecutorWeb)
     test         pregunta de opción múltiple (evaluaciones web, diseño de software, revisión de código)
     algoritmo    un problema de algoritmos con pruebas (Python/C++ con el motor; JavaScript con EjecutorWeb)
   Cada tipo: generar(x) → q | null, cuerpo(q) → nodos, corrige(q) → bool | Promise<bool>, solucion(q), que(q), opciones(q).
   Todo lo que se corrige ejecutando código se ejecuta aislado (motor del Dojo o Workers de EjecutorWeb). */
(function (raiz) {
'use strict';
raiz.ExamenExtra = function (ctx) {
  const { U, D, M, W, NL, st, langEscribir, siguiente, corrigeRepaso } = ctx;
  const { h, bloqueCodigo } = U;
  const A = () => raiz.Avanzado, WB = () => raiz.Web, X = () => raiz.EjecutorWeb, CW = () => raiz.ComprobarWeb;
  const NOMBRE = Object.assign({}, NL, { css: 'CSS', js: 'JavaScript', php: 'PHP' });
  const listo = () => { const b = document.getElementById('ex-siguiente'); if (b) b.disabled = st.resp === null; };
  const avanza = () => { if (st.resp === null) return; if (st.fase === 'repaso') corrigeRepaso(); else siguiente(); };
  const recorta = s => String(s == null ? '' : s).replace(/\r\n/g, '\n').replace(/\s+$/, '');
  const langPyCpp = l => (l === 'py' || l === 'cpp') ? l : (langEscribir() === 'cpp' ? 'cpp' : 'py');
  /* Hoja en blanco con colores, sin autocompletar ni pistas (como el resto del examen) */
  function hoja(etiqueta, lang, filas) {
    return U.hojaPapel({ id: 'ex-hoja', etiqueta, valor: st.resp || '', filas: filas || 12, lang: lang === 'css' ? 'html' : lang,
      alCambiar: v => { st.resp = v.trim() ? v : null; listo(); }, alComprobar: avanza });
  }
  function opcionesNodo(textos, enCodigo, lang) {
    const g = h('div', { class: 'opciones' + (enCodigo || textos.some(t => t.length > 28 || t.split('\n').length > 3) ? ' una' : ''), role: 'group', 'aria-label': 'Opciones' });
    textos.forEach((t, k) => g.append(h('button', { class: 'opcion', 'aria-pressed': String(st.resp === k), 'aria-label': `Opción ${k + 1}`, onclick: () => { st.resp = k; ctx.pinta(); } },
      h('span', { class: 'letra', 'aria-hidden': 'true' }, String(k + 1)), enCodigo ? bloqueCodigo(t, lang) : h('pre', null, t === '' ? '(no muestra nada)' : t))));
    return g;
  }
  const entradasNodo = e => e && e.length ? h('p', { class: 'fila' }, h('span', { class: 'tenue' }, 'El usuario escribe:'), ...e.map(x => h('span', { class: 'insignia ai mono' }, x))) : null;
  /* Ejecuta un programa de JavaScript con entradas y compara lo que muestra */
  async function pruebaJS(codigo, p) {
    const r = await X().ejecutar({ lang: 'js', codigo, entradas: (p.entradas || []).map(String), limiteMs: 4000 });
    return !(r.errores && r.errores.length) && !r.cortado && recorta(r.salida) === recorta(p.salida);
  }

  const T = {
    lectura: {
      generar(x) {
        if (!A() || !A().pregunta) return null;
        try { const r = A().pregunta(x.spec.id, x.spec.lang, x.spec.seed, M); return r ? { area: 'lectura', r: Object.assign({ lang: x.spec.lang }, r), spec: x.spec } : null; } catch (e) { return null; }
      },
      cuerpo: q => [h('h2', null, '¿Qué muestra este programa?'), bloqueCodigo(q.r.codigo, q.r.lang), entradasNodo(q.r.entradas), opcionesNodo(q.r.opciones, false)],
      corrige: q => q.resp === q.r.correcta,
      solucion: q => 'Era: ' + (q.r.opciones[q.r.correcta] === '' ? '(no muestra nada)' : q.r.opciones[q.r.correcta]) + (q.r.explica ? '\n' + q.r.explica : ''),
      que: q => `¿Qué muestra? · ${NOMBRE[q.r.lang]} · ${competencia(q.r.competencia || q.spec.id)}`,
      opciones: q => q.r.opciones
    },
    'escribe-av': {
      generar(x) {
        const t = A() && (A().tareas || []).find(z => z.id === x.spec.tarea); if (!t) return null;
        const lang = langPyCpp(x.spec.lang); if (!t.sol[lang]) return null;
        return { area: 'escribe-av', tarea: t, lang, spec: Object.assign({}, x.spec, { lang }) };
      },
      cuerpo: q => [h('h2', null, `Escríbelo en ${NOMBRE[q.lang]}`), h('p', { class: 'enunciado', style: 'white-space:pre-line' }, q.tarea.enunciado),
        h('p', { class: 'tenue', style: 'font-size:13px' }, 'Hoja en blanco: sin autocompletar ni pistas. Se comprobará con varios datos, incluidos casos límite.' + (q.lang === 'cpp' ? ' En C++ puedes escribir el programa completo o solo lo de dentro de main (y tus funciones/clases antes).' : '')),
        hoja(`Tu programa en ${NOMBRE[q.lang]}`, q.lang, 14)],
      corrige: q => !!q.resp && W.corrige(q.resp, q.lang, q.tarea.pruebas, D).ok,
      solucion: q => `Una solución en ${NOMBRE[q.lang]} (hay muchas formas correctas):\n${q.tarea.sol[q.lang]}`,
      que: q => `Escríbelo tú · ${NOMBRE[q.lang]} · ${competencia(q.tarea.competencia)}`
    },
    web: {
      generar(x) {
        const e = WB() && WB().ejercicios.find(z => z.id === x.spec.ejercicio); if (!e) return null;
        return { area: 'web', ej: e, spec: x.spec, lang: e.lang };
      },
      cuerpo: q => [h('h2', null, `${q.ej.titulo} · ${NOMBRE[q.ej.lang]}`), h('p', { class: 'enunciado', style: 'white-space:pre-line' }, q.ej.enunciado),
        h('p', { class: 'tenue', style: 'font-size:13px' }, 'Parte del código de inicio y complétalo. Se comprobará ejecutándolo (o revisando la estructura de la página), sin ayudas.'),
        (st.resp === null && (st.resp = q.ej.inicio), hoja(`Tu código (${NOMBRE[q.ej.lang]})`, q.ej.lang, 14))],
      corrige: async q => { if (!q.resp || q.resp === q.ej.inicio) return false; try { return (await CW().ejercicio(q.ej, q.resp)).ok; } catch (e) { return false; } },
      solucion: q => `Una solución:\n${q.ej.solucion}`,
      que: q => `Ejercicio web · ${NOMBRE[q.ej.lang]} · nivel ${q.ej.nivel}: ${q.ej.titulo}`
    },
    test: {
      generar(x) {
        let p = null;
        if (x.spec.fuente === 'web-eval' && WB()) for (const l of Object.keys(WB().evaluaciones)) { p = WB().evaluaciones[l].find(z => z.id === x.spec.id) || p; if (p) { p = Object.assign({ lang: l }, p); break; } }
        if (x.spec.fuente === 'diseno' && A()) p = (A().cuestionario || (A().diseno && A().diseno.cuestionario) || []).find(z => z.id === x.spec.id) || null;
        if (x.spec.fuente === 'revision' && A()) { p = (A().revisionExamen || []).find(z => z.id === x.spec.id) || null; if (p) p = Object.assign({}, p, { lang: ({ python: 'py', javascript: 'js' })[p.lang] || p.lang }); }
        return p ? { area: 'test', p, spec: x.spec } : null;
      },
      cuerpo: q => [h('h2', null, q.p.pregunta), q.p.codigo ? bloqueCodigo(q.p.codigo, q.p.lang === 'css' ? 'html' : q.p.lang) : null, opcionesNodo(q.p.opciones, false)],
      corrige: q => q.resp === q.p.correcta,
      solucion: q => 'Era: ' + q.p.opciones[q.p.correcta] + (q.p.explica ? '\n' + q.p.explica : ''),
      que: q => q.spec.fuente === 'diseno' ? 'Diseño de software' : q.spec.fuente === 'revision' ? `Revisión de código · ${NOMBRE[q.p.lang] || q.p.lang}` : `Evaluación de ${NOMBRE[q.p.lang] || 'web'}`,
      opciones: q => q.p.opciones
    },
    algoritmo: {
      generar(x) {
        const a = A() && (A().algoritmos || []).find(z => z.id === x.spec.id); if (!a) return null;
        let lang = x.spec.lang || langEscribir(); if (!a.langs.includes(lang)) lang = a.langs.includes('py') ? 'py' : a.langs[0];
        return { area: 'algoritmo', a, lang, spec: Object.assign({}, x.spec, { lang }) };
      },
      cuerpo: q => [h('h2', null, q.a.titulo), h('p', { class: 'enunciado', style: 'white-space:pre-line' }, q.a.enunciado),
        h('p', { class: 'tenue', style: 'font-size:13px' }, `Escríbelo en ${NOMBRE[q.lang]}. Se comprueba con varias pruebas, algunas grandes: una solución lenta no pasa.`), hoja(`Tu solución en ${NOMBRE[q.lang]}`, q.lang, 16)],
      corrige: async q => {
        if (!q.resp) return false;
        if (q.lang === 'js') { for (const p of q.a.pruebas) if (!await pruebaJS(q.resp, p)) return false; return true; }
        return W.corrige(q.resp, q.lang, q.a.pruebas, D).ok;
      },
      solucion: q => `Una solución en ${NOMBRE[q.lang]}:\n${q.a.sol[q.lang]}`,
      que: q => `Algoritmos · ${NOMBRE[q.lang]} · ${q.a.titulo}`
    }
  };
  function competencia(id) { const c = A() && (A().competencias || []).find(z => z.id === id); return c ? c.titulo : id || ''; }
  /* Para empezar un examen con preguntas web o de algoritmos en JS, PHP tiene que poder cargarse */
  async function prepara(plan) {
    const necesitaPHP = plan.some(x => x.area === 'web' && WB() && (WB().ejercicios.find(e => e.id === x.spec.ejercicio) || {}).lang === 'php');
    if (necesitaPHP && X() && X().precargaPHP) { const ok = await X().precargaPHP().catch(() => false); if (!ok) throw new Error('Este examen incluye PHP y no se pudo preparar. La primera vez hace falta conexión a internet.'); }
    return true;
  }
  return { T, es: area => !!T[area], prepara };
};
})(typeof window !== 'undefined' ? window : globalThis);
