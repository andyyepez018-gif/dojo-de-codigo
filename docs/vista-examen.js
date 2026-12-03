/* Dojo de código · el examen de cada nivel de cada lenguaje (N.niveles).
   Evalúa lo que debe saber ese nivel: código del lenguaje, inglés y habla de programador. Sin ninguna ayuda: ni
   tutor, ni pistas, ni pronunciación escrita, ni «paso a paso», y no se sabe si una respuesta está bien hasta el
   final. Salir de la pantalla o cerrar la app a mitad cuenta como no aprobado. Un fallo no resta puntos: deja lo
   fallado en un repaso (con su corrección) y, al terminarlo, se puede repetir con otras preguntas.
   El examen de ascenso del rango general ya no está: sin lenguaje elegido, #examen enseña los de cada lenguaje.
   La lógica (qué entra, la nota, subir de nivel) está en nucleo.js; aquí solo la pantalla. */
(function (raiz) {
'use strict';
raiz.VistaExamen = function (ctx) {
  const { P, N, D, I, J, W, U, Voz, ir, aviso, vista } = ctx;
  const { $, h, ls, NL, bloqueCodigo, salidaBloque } = U;
  const NV = N.niveles;
  /* st.nivel: el examen abierto, { id, nombre, motor, nivel, semilla, d }; null en la lista de exámenes */
  const LANGS = ['ps', 'py', 'cpp'];
  const st = { fase: 'intro', nivel: null, preguntas: [], i: 0, resp: null, armado: [], res: null, langEsc: ls.get('lang-escribir', null) };
  const langEscribir = () => st.langEsc || (LANGS.includes(P.d.ajustes.lang) ? P.d.ajustes.lang : 'py');
  const EN_CURSO = 'examen-en-curso';
  /* Tipos de pregunta de los rangos 6 en adelante (examen-extra.js) */
  const XE = raiz.ExamenExtra ? raiz.ExamenExtra({ U, D, M: raiz.Motor, W, NL, st, langEscribir: () => langEscribir(), siguiente: () => siguiente(), corrigeRepaso: () => corrigeRepaso(), pinta: () => pinta() }) : { es: () => false, prepara: async () => true };
  // Solo para las pruebas automáticas: deja ver el examen en curso
  try { if (localStorage.getItem('dojo-pruebas') === '1') raiz.__examen = () => st; } catch (e) { /* sin almacenamiento */ }

  /* Si la app se cerró a mitad de un examen, cuenta como suspenso (si no, bastaría con recargar para huir de él) */
  function revisaAbandono() {
    const x = ls.get(EN_CURSO, null); if (!x) return;
    if (x.nivel) {   // un examen por lenguaje: el núcleo lo anota con todas sin responder (no sube y abre el repaso)
      if (ctx.dueno && x.dueno !== ctx.dueno()) return;   // era de otra cuenta: espera a que vuelva la suya
      ls.set(EN_CURSO, null);
      let r = null; try { r = NV.registraExamen(P.d, x.nivel, Array.from({ length: x.total || 0 }, () => false)); } catch (e) { r = null; }
      if (r) { P.cambio(); aviso('El último examen de nivel se quedó a medias: cuenta como no aprobado. Repasa lo que quedó pendiente y vuelve a intentarlo.', 5500); }
      return;
    }
    ls.set(EN_CURSO, null);   // un examen de ascenso general a medias, de antes de retirarlo: ya no cuenta
  }

  /* Las preguntas propias de los niveles 6 a 13 (spec.avanzada): leer código y escribir o reparar un programa.
     k es su índice en el plan del núcleo, que las corrige con la semilla del intento. */
  function generaAvanzada(x, k) {
    const id = st.nivel && st.nivel.id; if (!id) return null;
    if (x.area === 'lectura') {
      let p = null; try { p = NV.preguntaAvanzada(id, x.spec.nivel, x.spec.id, x.spec.seed); } catch (e) { p = null; }
      return p ? { area: 'lectura', av: true, p, lang: x.spec.lang, spec: x.spec, k } : null;
    }
    if (x.area === 'escribe-av' || x.area === 'algoritmo') {
      let a = null; try { a = NV.actividadExamenAvanzado(x.spec); } catch (e) { a = null; }
      return a ? { area: x.area, av: true, a, lang: x.spec.lang, spec: x.spec, k } : null;
    }
    return null;
  }
  function generaPregunta(x, k) {
    if (x.spec && x.spec.avanzada) return generaAvanzada(x, k);
    if (XE.es(x.area)) return XE.T[x.area].generar(x);
    if (x.area === 'escribe') {
      const tarea = W.porId[x.spec.tarea]; if (!tarea) return null;
      const spec = Object.assign({}, x.spec, { lang: x.spec.lang || langEscribir() });
      return { area: 'escribe', tarea, lang: spec.lang, spec };
    }
    if (x.area === 'codigo') {
      let r = null;
      try { r = D.generar(x.spec); } catch (e) { r = null; }
      let spec = x.spec;
      if (!r) { spec = Object.assign({}, x.spec, { tipo: 'salida' }); try { r = D.generar(spec); } catch (e) { r = null; } }
      return r ? { area: 'codigo', r, spec } : null;
    }
    let e = null; try { e = x.area === 'habla' ? J.generar(x.spec) : I.generar(x.spec, { sale: Voz.sale, entra: false }); } catch (err) { e = null; }
    return e ? { area: x.area, e, spec: x.spec } : null;
  }
  /* ── El examen por lenguaje (N.niveles): el de un nivel de un lenguaje, desde el perfil ── */
  const intentoNivel = () => ({ id: st.nivel.id, nivel: st.nivel.nivel, semilla: st.nivel.semilla });
  const semillaNueva = () => { try { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % 0x7fffffff + 1; } catch (e) { return Math.floor(Math.random() * 0x7ffffffe) + 1; } };
  function abreNivel(id, repasar) {
    const c = NV.catalogo().find(x => x.id === id); if (!c) return;
    st.nivel = { id, nombre: c.nombre, motor: c.motor, d: P.d }; st.res = null; st.fase = 'intro';
    if (repasar) preparaRepasoNivel(null);
    if (vista() !== 'examen') ir('examen'); else { pinta(); window.scrollTo(0, 0); }
  }
  async function empiezaNivel() {
    const x = st.nivel, e = x && NV.estado(P.d, x.id);
    if (!e || !e.examenDisponible) { aviso('Este examen todavía no está disponible.'); pinta(); return; }
    const semilla = semillaNueva();
    let plan = null; try { plan = NV.planExamen(P.d, x.id, semilla); } catch (err) { plan = null; }
    if (!plan) { aviso('No se pudo preparar el examen. No cuenta como intento.', 6000); return; }
    // con PHP, el ejecutor se descarga antes de empezar: así se pueden corregir sus programas
    const EW = raiz.EjecutorWeb;
    if (x.motor === 'php' && EW && EW.precargaPHP) {
      st.preparando = true; pinta();
      const listo = await EW.precargaPHP().catch(() => false);
      st.preparando = false;
      if (st.nivel !== x || vista() !== 'examen') return;
      if (!listo) { pinta(); aviso('No se pudo preparar PHP para corregir el examen. La primera vez hace falta conexión a internet. No cuenta como intento.', 7000); return; }
    }
    Object.assign(x, { nivel: plan.nivel, semilla, d: P.d });
    const preguntas = plan.preguntas.map((q, k) => { const x = generaPregunta(q, k); if (x) x.k = k; return x; });   // k: su índice en el plan
    if (preguntas.some(q => !q)) { pinta(); aviso('No se pudo preparar el examen completo. No cuenta como intento.', 6000); return; }
    Object.assign(st, { fase: 'preguntas', preguntas, i: 0, resp: null, armado: [], res: null });
    ls.set(EN_CURSO, { nivel: intentoNivel(), dueno: ctx.dueno ? ctx.dueno() : 'local', total: preguntas.length, inicio: Date.now() });
    pinta(); window.scrollTo(0, 0); hablaSiToca();
  }
  const actual = () => st.preguntas[st.i];
  function hablaSiToca() { const q = actual(); if (q && q.area === 'ingles' && q.e.audio && Voz.sale) Voz.decir(q.e.audio); }

  /* ── Corregir (solo al final) ── */
  function esCorrecta(q) {
    const v = q.resp; if (v === null || v === undefined) return false;
    if (q.av) {
      if (q.area === 'lectura') return v === q.p.correcta;
      const r = NV.corrigeEscrituraAvanzada(P.d, intentoNivel(), q.k, v); return !!(r && r.ok);
    }
    if (XE.es(q.area)) return XE.T[q.area].corrige(q);
    // con JavaScript y PHP la corrección es asíncrona (se ejecuta el programa)
    if (q.area === 'escribe') return Promise.resolve(W.corrige(v, q.lang, q.tarea.pruebas, D)).then(r => !!(r && r.ok));
    if (q.area === 'codigo') {
      const r = q.r;
      if (r.tipo === 'completa') return D.compruebaCompleta(r, v).ok;
      if (r.tipo === 'error') return v === r.lineaMal;
      if (r.tipo === 'ordenar') return D.compruebaOrden(r, v).ok;
      return v === r.correcta;
    }
    const e = q.e;
    if (q.area === 'habla') return v === e.correcta;
    if (e.tipo === 'ordenar') return I.compruebaOrden(e, v);
    if (e.tipo === 'traducir' || e.tipo === 'dictado') return I.comparaTexto(v, e.en, e.alt).ok;
    return v === e.correcta;
  }
  function siguiente() {
    const q = actual(); q.resp = st.resp;
    Voz.callar();
    if (st.i + 1 < st.preguntas.length) { st.i++; st.resp = null; st.armado = []; pinta(); hablaSiToca(); const t = $('#v-examen .pregunta'); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'nearest' }); return; }
    terminar();
  }
  async function terminar(abandonado = false) {
    if (!abandonado) { st.corrigiendo = true; pinta(); }
    const oks = abandonado ? st.preguntas.map(() => false) : await Promise.all(st.preguntas.map(q => Promise.resolve().then(() => esCorrecta(q)).catch(() => false)));
    st.corrigiendo = false;
    st.preguntas.forEach((q, k) => { q.ok = !!oks[k]; });
    const bien = abandonado ? 0 : st.preguntas.filter(q => q.ok).length, total = st.preguntas.length;
    if (st.nivel) terminaNivel(abandonado, bien, total);
  }
  /* El examen por lenguaje: el núcleo recibe un acierto o fallo por pregunta, en el orden del plan.
     Sin multa: un fallo deja el nivel como estaba y abre el repaso de lo fallado. */
  function terminaNivel(abandonado, bien, total) {
    const x = st.nivel; ls.set(EN_CURSO, null);
    let r = null;
    if (P.d === x.d) try { r = NV.registraExamen(P.d, intentoNivel(), st.preguntas.map(q => !abandonado && !!q.ok)); } catch (e) { r = null; }
    if (r) P.cambio();
    else if (!abandonado) aviso('No se pudo anotar el examen: tu progreso cambió mientras lo hacías. No cuenta como intento.', 6000);
    st.res = r ? Object.assign({}, r, { bien, total }) : null;
    st.fase = r && !abandonado ? 'resultado' : 'intro';
    if (r && r.aprobado) {
      const e = NV.estado(P.d, x.id);
      U.celebra(0, `${r.puntos > 0 ? `+${U.miles(r.puntos)} puntos en ${x.nombre}. ` : ''}Lo demostraste sin ayuda.`,
        { figura: U.marcaLang(x.motor, 'grande'), etiqueta: `Nivel nuevo en ${x.nombre}`, titulo: `Nivel ${r.nivel} · ${e ? e.nombre : ''}` });
    }
    if (!abandonado) { pinta(); window.scrollTo(0, 0); }
  }
  /* Llamada por la app al cambiar de pantalla: salir a mitad es abandonar */
  function salir() {
    if (st.fase === 'resultado' || st.fase === 'repaso') { st.fase = 'intro'; st.nivel = null; return; }
    if (st.fase !== 'preguntas' || st.corrigiendo) { if (!st.corrigiendo) st.nivel = null; return; }   // mientras se corrige, el examen ya está entregado
    Voz.callar(); terminar(true); st.nivel = null;
    aviso('Saliste del examen: cuenta como no aprobado. Repasa lo que fallaste y vuelve a intentarlo.', 5500);
  }

  /* ── Pintar una pregunta ── */
  function opciones(textos, enCodigo, lang, esIngles) {
    const g = h('div', { class: 'opciones' + (enCodigo || textos.some(t => t.length > 28 || t.split('\n').length > 3) ? ' una' : ''), role: 'group', 'aria-label': 'Opciones' });
    textos.forEach((t, k) => g.append(h('button', { class: 'opcion', 'aria-pressed': String(st.resp === k), 'aria-label': `Opción ${k + 1}`, onclick: () => { st.resp = k; pinta(); } },
      h('span', { class: 'letra', 'aria-hidden': 'true' }, String(k + 1)),
      enCodigo ? bloqueCodigo(t, lang) : h('pre', { class: esIngles ? 'texto-opcion' : null, lang: esIngles ? 'en' : null }, t === '' ? '(no muestra nada)' : t))));
    return g;
  }
  function entradas(r) { return r.entradas && r.entradas.length ? h('p', { class: 'fila' }, h('span', { class: 'tenue' }, 'El usuario escribe:'), ...r.entradas.map(e => h('span', { class: 'insignia ai mono' }, e))) : null; }
  /* Escribir en el examen: una hoja en blanco (o una línea), con colores pero sin autocompletar ni pistas */
  function campoLinea(r) {
    const c = h('input', { class: 'campo mono linea-escrita', id: 'ex-linea', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': `La línea ${r.linea + 1}, escrita por ti`, placeholder: `Línea ${r.linea + 1}`,
      oninput: () => { st.resp = c.value.trim() ? c.value : null; const b = $('#ex-siguiente'); if (b) b.disabled = !st.resp; },
      onkeydown: ev => { if (ev.key === 'Enter' && st.resp) { ev.preventDefault(); if (st.fase === 'repaso') corrigeRepaso(); else siguiente(); } } });
    c.value = st.resp || ''; return c;
  }
  function cuerpoEscribe(q) {
    const hoja = U.hojaPapel({ id: 'ex-hoja', etiqueta: `Tu programa en ${NL[q.lang]}`, valor: st.resp || '', filas: 9, lang: q.lang,
      alCambiar: v => { st.resp = v.trim() ? v : null; const b = $('#ex-siguiente'); if (b) b.disabled = !st.resp; },
      alComprobar: () => { if (st.resp) { if (st.fase === 'repaso') corrigeRepaso(); else siguiente(); } } });
    return [h('h2', null, `Escríbelo en ${NL[q.lang]}`), h('p', { class: 'enunciado' }, q.tarea.enunciado),
      h('p', { class: 'tenue', style: 'font-size:13px' }, 'Hoja en blanco: sin autocompletar ni pistas. Se comprobará con varios datos.' + (q.lang === 'cpp' ? ' En C++ basta con lo de dentro de main.' : '')), hoja];
  }
  function cuerpoCodigo(r) {
    const l = r.lang;
    if (r.tipo === 'completa') return [h('h2', null, 'Escribe la línea que falta'), h('p', { class: 'tenue' }, 'Para que muestre exactamente esto:'), salidaBloque(r.salida), entradas(r), bloqueCodigo(r.codigoConHueco, l), campoLinea(r)];
    if (r.tipo === 'salida') return [h('h2', null, '¿Qué muestra este programa?'), entradas(r), bloqueCodigo(r.codigo, l), opciones(r.opciones)];
    if (r.tipo === 'hueco') return [h('h2', null, '¿Qué va en el hueco?'), h('p', { class: 'tenue' }, 'Para que muestre exactamente esto:'), salidaBloque(r.salida), entradas(r), bloqueCodigo(r.codigo, l, { hueco: r.hueco, relleno: st.resp !== null ? r.opciones[st.resp] : null }), opciones(r.opciones)];
    if (r.tipo === 'traducir') return [h('h2', null, `¿Cuál es este programa en ${NL[l]}?`), h('span', { class: 'etiqueta' }, 'En ' + NL[r.origen]), bloqueCodigo(r.codigoOrigen, r.origen), entradas(r), opciones(r.opciones, true, l)];
    if (r.tipo === 'error') {
      const b = bloqueCodigo(r.codigoMal, l, { tocar: i => { st.resp = i; pinta(); } });
      if (st.resp !== null) { const li = b.querySelectorAll('li')[st.resp]; if (li) { li.classList.add('elegida'); li.setAttribute('aria-selected', 'true'); } }
      return [h('h2', null, 'Encuentra el error'), h('p', { class: 'tenue' }, 'Toca la línea donde está el error.'), entradas(r), b];
    }
    // ordenar
    const quedan = r.piezas.map((t, k) => k).filter(k => !st.armado.includes(k));
    st.resp = quedan.length ? null : st.armado.map(k => r.piezas[k]);
    return [h('h2', null, 'Ordena las líneas'), h('p', { class: 'tenue' }, 'Para que muestre exactamente esto:'), salidaBloque(r.salida), entradas(r),
      h('div', { class: 'armado', role: 'group', 'aria-label': 'Tu programa' }, ...st.armado.map((k, j) => h('button', { class: 'pieza', 'aria-label': 'Quitar ' + r.piezas[k].trim(), onclick: () => { st.armado.splice(j, 1); pinta(); } }, r.piezas[k]))),
      h('div', { class: 'piezas' }, ...quedan.map(k => h('button', { class: 'pieza', 'aria-label': 'Añadir ' + r.piezas[k].trim(), onclick: () => { st.armado.push(k); pinta(); } }, r.piezas[k])))];
  }
  function campo(placeholder) {
    const c = h('input', { class: 'campo respuesta-en', id: 'ex-texto', type: 'text', lang: 'en', autocomplete: 'off', spellcheck: 'false', placeholder, 'aria-label': 'Tu respuesta en inglés',
      oninput: () => { st.resp = c.value.trim() ? c.value : null; const b = $('#ex-siguiente'); if (b) b.disabled = !st.resp; },
      onkeydown: ev => { if (ev.key === 'Enter' && st.resp) { ev.preventDefault(); if (st.fase === 'repaso') corrigeRepaso(); else siguiente(); } } });
    c.value = st.resp || ''; return c;
  }
  const botonOir = (t, texto) => (Voz.sale ? h('button', { class: 'btn oir grande', type: 'button', onclick: () => Voz.decir(t) }, texto) : null);
  function cuerpoIngles(e) {
    if (e.tipo === 'significado') return [h('h2', null, '¿Qué significa?'), h('p', { class: 'en-grande', lang: 'en' }, e.en), opciones(e.opciones)];
    if (e.tipo === 'palabra') return [h('h2', null, '¿Cómo se dice en inglés?'), h('p', { class: 'es-grande' }, e.es), opciones(e.opciones, false, null, true)];
    if (e.tipo === 'escucha') return [h('h2', null, 'Escucha y elige lo que oíste'), botonOir(e.audio, 'Escuchar'), opciones(e.opciones, false, null, true)];
    if (e.tipo === 'hueco') return [h('h2', null, 'Completa la frase'), h('p', { class: 'frase-en', lang: 'en' }, e.conHueco), opciones(e.opciones, false, null, true)];
    if (e.tipo === 'error') return [h('h2', null, '¿Qué te dice este error?'), h('div', { class: 'salida mono', lang: 'en' }, e.mensaje), opciones(e.opciones)];
    if (e.tipo === 'traducir') return [h('h2', null, 'Escríbelo en inglés'), h('p', { class: 'es-grande' }, e.es), campo('En inglés')];
    if (e.tipo === 'dictado') return [h('h2', null, 'Escucha y escríbelo'), botonOir(e.audio, 'Escuchar'), campo('Lo que oyes')];
    // ordenar
    const quedan = e.fichas.map((t, k) => k).filter(k => !st.armado.includes(k));
    st.resp = st.armado.length ? st.armado.map(k => e.fichas[k]) : null;
    return [h('h2', null, 'Ordena la frase'), h('p', null, 'En inglés: «', h('b', null, e.es), '»'),
      h('div', { class: 'armado fichas-armadas', role: 'group', lang: 'en', 'aria-label': 'Tu frase' }, ...st.armado.map((k, j) => h('button', { class: 'ficha', 'aria-label': 'Quitar ' + e.fichas[k], onclick: () => { st.armado.splice(j, 1); pinta(); } }, e.fichas[k]))),
      h('div', { class: 'fichas', lang: 'en' }, ...quedan.map(k => h('button', { class: 'ficha', 'aria-label': 'Añadir ' + e.fichas[k], onclick: () => { st.armado.push(k); pinta(); } }, e.fichas[k])))];
  }
  function cuerpoHabla(e) {
    const ing = e.tipo === 'ingles' || e.tipo === 'frase-en';
    if (e.tipo === 'definicion') return [h('h2', null, '¿Qué término es?'), h('p', { class: 'es-grande' }, e.def), opciones(e.opciones)];
    if (e.tipo === 'termino') return [h('h2', null, `¿Qué significa «${e.es}»?`), opciones(e.opciones)];
    if (e.tipo === 'ingles') return [h('h2', null, `¿Cómo se dice «${e.es}» en inglés?`), opciones(e.opciones, false, null, true)];
    if (e.tipo === 'hueco') return [h('h2', null, 'Completa con el término correcto'), h('p', { class: 'frase-en' }, e.conHueco), opciones(e.opciones)];
    if (e.tipo === 'profesional') return [h('h2', null, '¿Cómo lo dice un profesional?'), h('p', { class: 'situacion' }, e.situacion), opciones(e.opciones)];
    return [h('h2', null, 'Dilo en inglés profesional'), h('p', { class: 'situacion' }, e.situacion), h('p', { class: 'es-grande' }, '«' + e.es + '»'), opciones(e.opciones, false, null, ing)];
  }
  /* Niveles 6 a 13: leer código (con o sin programa) y escribir o reparar uno en la hoja */
  function cuerpoAvanzado(q) {
    if (q.area === 'lectura') {
      const p = q.p;
      return [h('h2', null, p.pregunta ? 'Lee y elige' : '¿Qué muestra este programa?'), p.pregunta ? h('p', { class: 'enunciado' }, p.pregunta) : null,
        entradas(p), p.codigo ? bloqueCodigo(p.codigo, q.lang) : null, opciones(p.opciones)];
    }
    const inicio = q.a.inicio || '';
    const hoja = U.hojaPapel({ id: 'ex-hoja', etiqueta: `Tu programa en ${NL[q.lang]}`, valor: st.resp !== null ? st.resp : inicio, filas: 12, lang: q.lang,
      alCambiar: v => { st.resp = v.trim() ? v : null; const b = $('#ex-siguiente'); if (b) b.disabled = !st.resp; },
      alComprobar: () => { if (st.resp) { if (st.fase === 'repaso') corrigeRepaso(); else siguiente(); } } });
    return [h('h2', null, inicio ? 'Repara o completa el programa' : `Escríbelo en ${NL[q.lang]}`), h('p', { class: 'enunciado' }, q.a.enunciado),
      h('p', { class: 'tenue', style: 'font-size:13px' }, (inicio ? 'El programa ya está en la hoja: cámbialo para que cumpla el enunciado. ' : 'Hoja en blanco: sin autocompletar ni pistas. ') + 'Se comprobará con varios datos.' + (q.lang === 'cpp' ? ' En C++ basta con lo de dentro de main (y las funciones arriba).' : '')), hoja];
  }
  const NOMBRE_AREA = { codigo: 'Código', ingles: 'Inglés', habla: 'Habla de programador', escribe: 'Escribir código', lectura: 'Leer código', 'escribe-av': 'Escribir código', web: 'Desarrollo web', test: 'Conocimientos', algoritmo: 'Algoritmos' };
  const cuerpoDe = q => q.av ? cuerpoAvanzado(q) : XE.es(q.area) ? XE.T[q.area].cuerpo(q) : (q.area === 'escribe' ? cuerpoEscribe(q) : q.area === 'codigo' ? cuerpoCodigo(q.r) : q.area === 'habla' ? cuerpoHabla(q.e) : cuerpoIngles(q.e));
  const insigniaLang = q => q.av ? h('span', { class: 'insignia ai' }, NL[q.lang] || q.lang) : q.lang && XE.es(q.area) ? h('span', { class: 'insignia ai' }, NL[q.lang] || q.lang) : q.r && XE.es(q.area) ? h('span', { class: 'insignia ai' }, NL[q.r.lang]) : (q.area === 'codigo' ? h('span', { class: 'insignia ai' }, NL[q.r.lang]) : q.area === 'escribe' ? h('span', { class: 'insignia ai' }, NL[q.lang]) : null);
  function vistaPregunta() {
    const q = actual(), n = st.preguntas.length;
    const partes = cuerpoDe(q);
    const ultima = st.i + 1 === n;
    return h('div', { class: 'columna' }, h('h1', { class: 'sr-only' }, 'Examen'),
      h('div', { class: 'tarjeta examen-cab' },
        h('div', { class: 'entre' }, h('span', { class: 'etiqueta' }, `Examen de ${st.nivel.nombre} · nivel ${st.nivel.nivel}`), h('span', { class: 'insignia num' }, `Pregunta ${st.i + 1} de ${n}`)),
        h('div', { class: 'barra', role: 'progressbar', 'aria-label': 'Avance del examen', 'aria-valuemin': '0', 'aria-valuemax': String(n), 'aria-valuenow': String(st.i) }, h('i', { style: `width:${Math.round(st.i / n * 100)}%` })),
        h('p', { class: 'tenue', style: 'font-size:13px' }, `Sin ayuda: no verás si aciertas hasta el final. Si sales de esta pantalla, el examen cuenta como no aprobado.`)),
      h('article', { class: 'tarjeta reto pregunta' + (st.pintada !== q ? ' entra' : '') },
        h('div', { class: 'reto-cab' }, h('span', { class: 'etiqueta' }, NOMBRE_AREA[q.area]), insigniaLang(q)),
        ...partes,
        h('div', { class: 'fila' }, h('button', { class: 'btn primario', id: 'ex-siguiente', disabled: st.resp === null ? true : null, onclick: siguiente }, ultima ? 'Terminar y ver la nota' : 'Siguiente'))));
  }

  /* ── Resultado ── */
  function correctaTexto(q) {
    if (q.av) {
      if (q.area !== 'lectura') return 'Alguna de las pruebas no pasó. En el repaso vuelves a escribirlo y ves qué datos fallan.';
      /* una lectura de los niveles 6 a 13 fallada no enseña la respuesta: la versión que vuelve otro día podría ser la misma */
      if (!q.ok) return st.fase === 'repaso' ? 'No te decimos cuál era. Mañana te sale otra versión para quitarla del repaso.' : 'No te decimos cuál era: en el repaso te sale otra versión de esta pregunta.';
      const ok = q.p.opciones[q.p.correcta], ex = q.p.explica && q.p.explica !== ok ? '\n' + q.p.explica : '';
      return 'Era: ' + (ok === '' ? '(no muestra nada)' : ok) + ex;
    }
    if (XE.es(q.area)) return XE.T[q.area].solucion(q);
    if (q.area === 'escribe') return `Una solución en ${NL[q.lang]} (hay muchas formas correctas):\n${q.tarea.sol[q.lang]}`;
    if (q.area === 'codigo') {
      const r = q.r;
      if (r.tipo === 'completa') return 'La línea era: ' + r.lineaQuitada;
      if (r.tipo === 'error') return `El error estaba en la línea ${r.lineaMal + 1}: ${r.explicaError}`;
      if (r.tipo === 'ordenar') return 'Un orden que funciona:\n' + r.codigo;
      if (r.tipo === 'traducir') return 'Era:\n' + r.opciones[r.correcta];
      return 'Era: ' + (r.opciones[r.correcta] === '' ? '(no muestra nada)' : r.opciones[r.correcta]);
    }
    const e = q.e;
    if (q.area === 'habla') return 'Era: ' + e.opciones[e.correcta] + (e.tipo === 'profesional' ? `\nEn inglés: ${e.en}` : e.es && e.tipo !== 'definicion' ? `\n(${e.es} = ${e.en}: ${e.def || ''})` : '');
    if (['ordenar', 'traducir', 'dictado'].includes(e.tipo)) return 'Era: ' + e.en;
    return 'Era: ' + e.opciones[e.correcta] + (e.en && e.tipo !== 'palabra' && e.tipo !== 'escucha' ? ` (${e.en})` : '');
  }
  function queEra(q) {
    if (q.av) return `${NOMBRE_AREA[q.area]} · ${NL[q.lang] || q.lang} · nivel ${q.spec.nivel}`;
    if (XE.es(q.area)) return XE.T[q.area].que(q);
    if (q.area === 'escribe') return `Escríbelo tú · ${NL[q.lang]} · ${D.temas.find(t => t.id === q.tarea.tema).titulo}`;
    if (q.area === 'codigo') return `${D.NOMBRE_TIPO[q.r.tipo]} · ${NL[q.r.lang]} · ${D.temas.find(t => t.id === q.r.tema).titulo}`;
    if (q.area === 'habla') return `${J.NOMBRE_TIPO[q.e.tipo]} · habla de programador, bloque ${J.porId[q.e.bloque].n}`;
    return `${I.NOMBRE_TIPO[q.e.tipo]} · inglés, unidad ${I.porId[q.e.unidad].n}`;
  }
  /* El repaso de lo fallado: un solo envío (clic y teclado a la vez no corrigen dos veces) */
  function corrigeRepaso() {
    if (st.corrigiendoRepaso || st.corregida || !st.nivel) return;
    corrigeRepasoNivel();
  }

  /* ── El examen por lenguaje: portada, resultado y repaso (N.niveles) ── */
  const fechaLarga = dia => { try { return new Date(dia + 'T12:00:00').toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' }); } catch (e) { return dia; } };
  const pendientesNivel = () => { const r = st.nivel && ((P.d.niveles || {}).rutas || {})[st.nivel.id]; return (r && r.repaso && r.repaso.pendientes) || []; };
  function vistaIntroNivel() {
    const x = st.nivel, e = NV.estado(P.d, x.id), q = e && e.requisitos;
    const volver = h('div', null, h('button', { type: 'button', class: 'btn plano', onclick: () => ir('perfil') }, '← Tu perfil'));
    if (!q) return h('div', { class: 'columna' }, volver, h('section', { class: 'tarjeta' }, h('h1', null, `Examen de ${x.nombre}`),
      h('p', { class: 'tenue' }, e && !e.siguiente ? `Llegaste al nivel más alto de ${x.nombre}.` : `No hay ningún examen de ${x.nombre} pendiente por ahora.`)));
    const n = e.siguiente.nivel, avanzado = n > 5;
    const estado = e.examenDisponible
      ? h('div', { class: 'fila' }, h('button', { class: 'btn primario grande', id: 'ex-empezar', onclick: empiezaNivel }, 'Empezar el examen'), h('button', { class: 'btn', onclick: () => ir('perfil') }, 'Ahora no'))
      : q.repaso ? h('div', { class: 'pila' }, h('p', { class: 'insignia mal', style: 'white-space:normal' }, `Antes de repetirlo, repasa ${q.repaso === 1 ? 'la pregunta que fallaste' : `las ${q.repaso} preguntas que fallaste`}.`),
          h('div', { class: 'fila' }, h('button', { class: 'btn primario', id: 'ex-repasar', onclick: () => empiezaRepasoNivel() }, 'Repasar lo que fallé')))
      : h('div', { class: 'pila' }, h('p', { class: 'insignia kihada', style: 'white-space:normal' }, 'El examen se abre cuando tengas todo lo demás del nivel: los temas, la entrega, Inglés y Habla.'),
          h('div', { class: 'fila' }, h('button', { class: 'btn primario', onclick: () => ir('perfil') }, 'Ver lo que falta')));
    return h('div', { class: 'columna' }, volver,
      h('section', { class: 'tarjeta examen-intro' },
        h('div', { class: 'cabeza-rango' }, U.marcaLang(x.motor, 'grande'), h('div', { class: 'pila', style: 'gap:2px' },
          h('span', { class: 'etiqueta' }, `Examen de ${x.nombre} · para subir al nivel ${n}`), h('h1', null, `Nivel ${n} · ${e.siguiente.nombre}`), h('span', { class: 'tenue' }, e.siguiente.descripcion))),
        h('ul', { class: 'lista' },
          h('li', null, h('b', null, 'Preguntas mezcladas: '), avanzado ? `leer y escribir código en ${x.nombre} (de este nivel y del anterior), inglés y habla de programador.` : `código en ${x.nombre} (leer y escribir), inglés y habla de programador.`),
          h('li', null, h('b', null, 'Escribir de verdad: '), avanzado ? 'programas que escribes o reparas en la hoja, sin autocompletar ni pistas.' : 'programas desde cero, sin autocompletar ni pistas: como en papel.'),
          h('li', null, h('b', null, 'Para aprobar, todas bien. '), 'Un solo fallo y el nivel no sube todavía.'),
          h('li', null, h('b', null, 'Sin ninguna ayuda: '), 'no sabrás si aciertas hasta el final.'),
          h('li', null, h('b', null, 'Sin salir: '), 'si cambias de pantalla o cierras la app, cuenta como no aprobado.'),
          h('li', null, h('b', null, 'Si fallas, no pierdes puntos: '), `repasas lo que fallaste y lo repites con otras preguntas. Aprobar da +${U.miles(NV.PUNTOS.examen)} puntos en ${x.nombre}.`)),
        estado));
  }
  function vistaResultadoNivel() {
    const r = st.res, x = st.nivel, nota = Math.round(r.bien / r.total * 100), fallos = st.preguntas.filter(q => !q.ok);
    const e = NV.estado(P.d, x.id);
    return h('div', { class: 'columna' },
      h('section', { class: 'tarjeta resultado-examen ' + (r.aprobado ? 'aprobado' : 'suspendido'), role: 'status' },
        h('span', { class: 'etiqueta' }, `Examen de ${x.nombre} · nivel ${x.nivel}`),
        h('h1', null, r.aprobado ? `Aprobado: nivel ${r.nivel} en ${x.nombre}` : 'Suspendido'),
        h('p', { class: 'nota-examen num' }, `${nota} %`, h('small', null, ` · ${r.bien} de ${r.total} bien · hacía falta acertarlas todas`)),
        r.aprobado ? h('p', null, `${r.puntos > 0 ? `+${U.miles(r.puntos)} puntos en ${x.nombre}. ` : ''}Ya eres ${e ? e.nombre : ''}.${e && e.siguiente ? ` Mira en tu perfil lo que pide el nivel ${e.siguiente.nivel}.` : ''}`)
          : h('p', null, `Tu nivel no cambia y no pierdes puntos. Repasa ${fallos.length === 1 ? 'la pregunta que fallaste' : `las ${fallos.length} preguntas que fallaste`}; después podrás repetirlo, con otras preguntas.`),
        h('div', { class: 'fila' }, r.aprobado ? h('button', { class: 'btn primario', onclick: () => ir('perfil') }, 'Ver tu perfil')
          : h('button', { class: 'btn primario', id: 'ex-repasar', onclick: () => empiezaRepasoNivel() }, 'Repasar lo que fallé'))),
      fallos.length ? h('section', { class: 'tarjeta' }, h('h2', null, `Lo que fallaste (${fallos.length})`),
        h('ol', { class: 'repaso-examen' }, ...fallos.map(q => h('li', null, h('b', null, queEra(q)), h('span', { class: 'tenue', style: 'white-space:pre-wrap' }, correctaTexto(q)))))) : null);
  }
  /* Sin un lenguaje elegido (#examen a secas): los exámenes de cada lenguaje del aprendiz, cada uno con su estado */
  function vistaExamenes() {
    const cat = NV.catalogo(), ids = ((P.d.niveles || {}).lenguajes || []).filter(id => cat.some(c => c.id === id));
    const tarjeta = id => {
      const c = cat.find(x => x.id === id); let e = null; try { e = NV.estado(P.d, id); } catch (err) { e = null; }
      if (!e) return null;
      const q = e.requisitos, sig = e.siguiente;
      /* sin requisitos, el nivel siguiente todavía no tiene contenido: no se pide nada que no se pueda hacer */
      const [texto, boton] = !sig ? [`Llegaste al nivel más alto de ${c.nombre}.`, null]
        : !q ? [`El nivel ${sig.nivel} todavía no está disponible: su contenido se está preparando.`, null]
        : e.examenDisponible ? [`El examen para subir al nivel ${sig.nivel} está abierto.`, h('button', { class: 'btn primario', onclick: () => abreNivel(id) }, `Hacer el examen de ${c.nombre}`)]
        : q.repaso ? [`Antes de repetir el examen del nivel ${sig.nivel}, repasa lo que fallaste.`, h('button', { class: 'btn primario', onclick: () => abreNivel(id, true) }, `Repasar el examen de ${c.nombre}`)]
        : [`El examen del nivel ${sig.nivel} se abre cuando tengas lo demás: los temas, la entrega, Inglés y Habla.`, h('button', { class: 'btn', onclick: () => ir('perfil') }, 'Ver lo que falta')];
      return h('li', { class: 'tarjeta examen-lenguaje' },
        h('div', { class: 'cabeza-rango' }, U.marcaLang(c.motor, 'grande'), h('div', { class: 'pila', style: 'gap:2px' },
          h('h2', null, c.nombre), h('span', { class: 'tenue' }, `Nivel ${e.nivel} · ${e.nombre}`))),
        h('p', null, texto), boton ? h('div', { class: 'fila' }, boton) : null);
    };
    const lista = ids.map(tarjeta).filter(Boolean);
    return h('div', { class: 'columna' },
      h('section', { class: 'tarjeta examen-intro' }, h('h1', null, 'Exámenes por lenguaje'),
        h('p', { class: 'tenue' }, 'Cada lenguaje que elegiste tiene un examen por nivel. Se abre cuando tienes todo lo demás del nivel y se hace sin ninguna ayuda.')),
      lista.length ? h('ul', { class: 'examenes-lenguaje' }, ...lista)
        : h('section', { class: 'tarjeta' }, h('p', null, 'Todavía no elegiste tus lenguajes.'), h('div', { class: 'fila' }, h('button', { class: 'btn primario', onclick: () => ir('plan') }, 'Elegir lenguajes'))));
  }
  /* El repaso: cada pregunta fallada, con su corrección. Las de leer código de los niveles 6 a 13 que se fallan
     quedan bloqueadas hasta el día siguiente, y ese día sale otra parecida (lo decide el núcleo). */
  function preparaRepasoNivel(desde) {
    const x = st.nivel, rp = (((P.d.niveles || {}).rutas || {})[x.id] || {}).repaso;
    if (!rp || !rp.pendientes.length) { st.fase = 'intro'; return false; }
    Object.assign(x, { nivel: rp.nivel, semilla: rp.semilla, d: P.d });
    const orden = desde === null || desde === undefined ? rp.pendientes.slice() : [...rp.pendientes.filter(i => i > desde), ...rp.pendientes.filter(i => i <= desde)];
    let elegida = null;
    for (const idx of orden) {
      let a = null; try { a = NV.repaso(P.d, x.id, idx); } catch (e) { a = null; }
      const q = a && generaPregunta(a, idx); if (!q) continue;
      q.k = idx; q.bloqueadaHasta = a.bloqueadaHasta || null;
      if (!q.bloqueadaHasta) { elegida = q; break; }
      if (!elegida) elegida = q;
    }
    if (!elegida) { st.fase = 'intro'; return false; }
    Object.assign(st, { fase: 'repaso', preguntas: [elegida], i: 0, resp: null, armado: [], corregida: null });
    return true;
  }
  function empiezaRepasoNivel(desde) {
    if (preparaRepasoNivel(desde === undefined ? null : desde)) { pinta(); window.scrollTo(0, 0); hablaSiToca(); }
    else { pinta(); aviso('No queda nada que repasar en este examen.'); }
  }
  async function corrigeRepasoNivel() {
    const q = actual(), x = st.nivel; if (!q || q.bloqueadaHasta) return;
    st.corrigiendoRepaso = true; q.resp = st.resp;
    let ok = false;
    try {
      if (q.av && q.area === 'lectura') {
        // el núcleo comprueba la opción con la pregunta que se mostró y anota el fallo (bloquea hasta mañana)
        let r = null; try { r = NV.repaso(P.d, x.id, q.k, { opcion: q.resp, spec: q.spec }); } catch (e) { r = null; }
        if (!r || typeof r.resuelto !== 'boolean') { aviso('Esa pregunta cambió. Vuelvo a cargar el repaso.'); st.corrigiendoRepaso = false; empiezaRepasoNivel(); return; }
        ok = r.resuelto; P.cambio();
      } else {
        ok = !!(await Promise.resolve().then(() => esCorrecta(q)).catch(() => false));
        if (actual() !== q || P.d !== x.d) return;   // cambió la pantalla o la cuenta mientras se corregía
        if (ok) { NV.repaso(P.d, x.id, q.k, true); P.cambio(); }
      }
    } finally { st.corrigiendoRepaso = false; }
    q.ok = ok; st.corregida = { ok }; pinta();
  }
  function vistaRepasoNivel() {
    const q = actual(), x = st.nivel, c = st.corregida, quedan = pendientesNivel().length;
    const partes = cuerpoDe(q), bloqueada = q.bloqueadaHasta && !c;
    const otra = quedan > (c && c.ok ? 0 : 1);
    const sigue = () => { if (pendientesNivel().length) empiezaRepasoNivel(q.k); else { st.fase = 'intro'; pinta(); window.scrollTo(0, 0); const e = NV.estado(P.d, x.id); aviso(e && e.examenDisponible ? '¡Repaso hecho! Ya puedes repetir el examen.' : 'Repaso hecho. Completa lo que falte del nivel y repite el examen.', 5000); } };
    return h('div', { class: 'columna' }, h('h1', { class: 'sr-only' }, 'Repaso del examen'),
      h('div', { class: 'tarjeta examen-cab' }, h('div', { class: 'entre' }, h('span', { class: 'etiqueta' }, `Repaso del examen de ${x.nombre} · nivel ${x.nivel}`), h('span', { class: 'insignia num' }, `Quedan ${quedan}`)),
        h('p', { class: 'tenue', style: 'font-size:13px' }, q.av && q.area === 'lectura' ? 'Lo que fallaste en el examen, en otra versión: acierta cada una para quitarla del repaso.' : 'Lo que fallaste en el examen. Aquí sí ves la corrección: acierta cada una para quitarla del repaso.')),
      h('article', { class: 'tarjeta reto pregunta' + (st.pintada !== q ? ' entra' : '') },
        h('div', { class: 'reto-cab' }, h('span', { class: 'etiqueta' }, NOMBRE_AREA[q.area]), insigniaLang(q)),
        ...(c || bloqueada ? [h('div', { class: 'tapa-pregunta', inert: true }, ...partes)] : partes),
        bloqueada ? h('div', { class: 'respuesta no', role: 'status' }, h('h3', null, 'Esta vuelve mañana'),
            h('p', null, `Ya la fallaste hoy. El ${fechaLarga(q.bloqueadaHasta)} te sale otra parecida para quitarla del repaso.`),
            h('div', { class: 'fila' }, otra ? h('button', { class: 'btn primario', id: 'ex-siguiente', onclick: sigue }, 'Siguiente') : h('button', { class: 'btn primario', id: 'ex-siguiente', onclick: () => ir('perfil') }, 'Volver a tu perfil')))
        : c ? h('div', { class: 'respuesta ' + (q.ok ? 'si' : 'no'), role: 'status' }, h('h3', null, q.ok ? 'Correcto: quitada del repaso' : 'No era esa: se queda en el repaso'),
            h('p', { style: 'white-space:pre-wrap' }, correctaTexto(q)), q.area === 'codigo' && q.r.explica ? h('p', { class: 'tenue' }, q.r.explica) : null,
            h('div', { class: 'fila' }, h('button', { class: 'btn primario', id: 'ex-siguiente', onclick: sigue }, quedan ? 'Siguiente' : 'Terminar el repaso')))
        : h('div', { class: 'fila' }, h('button', { class: 'btn primario', id: 'ex-siguiente', disabled: st.resp === null ? true : null, onclick: corrigeRepaso }, 'Comprobar'))));
  }

  function pinta() {
    const el = $('#v-examen'); if (!el) return;
    const foco = document.activeElement && document.activeElement.id;
    el.textContent = '';
    if (st.corrigiendo) el.append(h('div', { class: 'columna' }, h('section', { class: 'tarjeta', role: 'status' }, h('h1', null, 'Corrigiendo…'), h('p', { class: 'tenue' }, 'Se ejecuta cada respuesta con sus pruebas. No cierres la app.'))));
    else if (st.preparando) el.append(h('div', { class: 'columna' }, h('section', { class: 'tarjeta', role: 'status' }, h('h1', null, 'Preparando el examen…'), h('p', { class: 'tenue' }, 'Cargando lo necesario para ejecutar tus respuestas (la primera vez puede tardar).'))));
    else if (st.fase === 'preguntas' && actual()) { el.append(vistaPregunta()); st.pintada = actual(); }
    else if (st.nivel && st.fase === 'resultado' && st.res) el.append(vistaResultadoNivel());
    else if (st.nivel && st.fase === 'repaso' && actual()) { el.append(vistaRepasoNivel()); st.pintada = actual(); }
    else if (st.nivel) { st.fase = 'intro'; el.append(vistaIntroNivel()); }
    else { st.fase = 'intro'; el.append(vistaExamenes()); }
    if (foco && document.getElementById(foco) && el.contains(document.getElementById(foco))) document.getElementById(foco).focus({ preventScroll: true });
  }
  // Teclado: 1 a 4 eligen, Enter pasa a la siguiente
  document.addEventListener('keydown', ev => {
    if (vista() !== 'examen' || (st.fase !== 'preguntas' && !(st.fase === 'repaso' && !st.corregida)) || ev.ctrlKey || ev.metaKey || ev.altKey || document.querySelector('.capa')) return;
    if (ev.target.closest && ev.target.closest('input, textarea, select')) return;
    const q = actual(); if (!q || q.area === 'escribe' || q.area === 'escribe-av' || q.area === 'web' || q.area === 'algoritmo') return; const ops = q.av ? (q.area === 'lectura' && !q.bloqueadaHasta ? q.p.opciones : null) : XE.es(q.area) ? (XE.T[q.area].opciones ? XE.T[q.area].opciones(q) : null) : q.area === 'codigo' ? (!['error', 'ordenar', 'completa'].includes(q.r.tipo) ? q.r.opciones : null) : q.e.opciones;
    if (ops && /^[1-4]$/.test(ev.key) && +ev.key <= ops.length) { ev.preventDefault(); st.resp = +ev.key - 1; pinta(); }
    else if (ev.key === 'Enter' && st.resp !== null && !(ev.target.closest && ev.target.closest('button'))) { ev.preventDefault(); if (st.fase === 'repaso') corrigeRepaso(); else siguiente(); }
  });

  return { pinta, salir, revisaAbandono, abreNivel, enCurso: () => st.fase === 'preguntas', estado: st };
};
})(window);
