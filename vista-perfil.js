/* Dojo de código · Perfil: tu foto, tu nombre, tu rango y todo lo que has conseguido, en una página.
   Se entra tocando la foto (en el menú o arriba en el móvil). La foto, el nombre para mostrar y la frase se
   guardan en el progreso (en la cuenta, si hay cuenta). La foto se reduce aquí a 192×192 (JPEG) antes de guardarla. */
(function (raiz) {
'use strict';
raiz.VistaPerfil = function (ctx) {
  const { P, N, D, I, J, U, ir, aviso, escalera, cuenta, proyectos } = ctx;
  const { $, h } = U;
  const st = { editando: false, datosCuenta: null, nProyectos: null };

  /* Iniciales del nombre (para cuando no hay foto) */
  const iniciales = n => (String(n || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0].toUpperCase()).join('') || '道');
  function nombreVisible() {
    const pf = P.d.perfil || {}, c = st.datosCuenta || (cuenta && cuenta.sesion && cuenta.sesion() ? { nombre: (cuenta.sesion().user || {}).nombre } : null);
    return pf.nombre || (c && c.nombre) || 'Aprendiz del Dojo';
  }
  /* La foto (o las iniciales sobre el color del rango): la usan el menú, la cabecera y el perfil */
  function avatar(tam = 36, clase = '') {
    const pf = P.d.perfil || {}, rg = N.rangoActual(P.d), color = U.COLORES_RANGO[Math.min(rg.i, U.COLORES_RANGO.length - 1)];
    const el = h('span', { class: 'avatar ' + clase, style: `--tam:${tam}px;--color:${color}`, 'aria-hidden': 'true' });
    if (pf.foto) el.append(h('img', { src: pf.foto, alt: '', width: tam, height: tam, decoding: 'async' }));
    else el.append(h('span', { class: 'iniciales' }, iniciales(nombreVisible())));
    return el;
  }
  /* Botón con la foto que lleva al perfil (como en las redes sociales) */
  const botonPerfil = (tam, clase) => h('a', { href: '#perfil', class: 'boton-perfil ' + (clase || ''), 'aria-label': 'Tu perfil: ' + nombreVisible(), title: 'Tu perfil' }, avatar(tam));

  /* Reduce la foto a 192×192 (recorte cuadrado centrado) y la guarda como JPEG */
  function eligeFoto() {
    const i = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/gif', hidden: true });
    i.addEventListener('change', () => {
      const f = i.files && i.files[0]; i.remove(); if (!f) return;
      if (f.size > 15 * 1024 * 1024) { aviso('La imagen es demasiado grande (máximo 15 MB).'); return; }
      /* Sin URL blob: (la política de seguridad de la app no la permite en imágenes): createImageBitmap o data: */
      const dibuja = (fuente, ancho, alto) => {
        const lado = Math.min(ancho, alto), c = document.createElement('canvas'); c.width = c.height = 192;
        c.getContext('2d').drawImage(fuente, (ancho - lado) / 2, (alto - lado) / 2, lado, lado, 0, 0, 192, 192);
        let datos = c.toDataURL('image/jpeg', 0.85); if (datos.length > 150000) datos = c.toDataURL('image/jpeg', 0.6);
        P.d.perfil = Object.assign({}, P.d.perfil, { foto: datos }); P.cambio(); ctx.alCambiar(); aviso('Foto de perfil actualizada.');
      };
      const falla = () => aviso('No se pudo leer esa imagen.');
      if (typeof createImageBitmap === 'function') createImageBitmap(f).then(bm => { dibuja(bm, bm.width, bm.height); bm.close && bm.close(); }, falla);
      else { const r = new FileReader(); r.onload = () => { const img = new Image(); img.onload = () => dibuja(img, img.naturalWidth, img.naturalHeight); img.onerror = falla; img.src = r.result; }; r.onerror = falla; r.readAsDataURL(f); }
    });
    document.body.append(i); i.click();
  }

  function estadisticas() {
    const tot = N.totales(P.d), dom = N.dominados(P.d, D), uni = N.unidadesDominadas(P.d, I), blo = N.bloquesDominados(P.d, J);
    const web = Object.keys((P.d.web && P.d.web.hechos) || {}).length, logros = Object.keys(P.d.logros || {}).length;
    const aprobados = (P.d.examenes.historial || []).filter(x => x.aprobado).length;
    const caja = (n, t, sub) => h('div', { class: 'dato-perfil' }, h('b', { class: 'num' }, String(n)), h('span', null, t), sub ? h('small', { class: 'tenue' }, sub) : null);
    return h('div', { class: 'datos-perfil' },
      caja(N.racha(P.d), N.racha(P.d) === 1 ? 'día de racha' : 'días de racha'), caja(tot.dias, 'días practicando'),
      caja(U.miles(tot.retos), 'retos', tot.retos ? `${Math.round(tot.aciertos / tot.retos * 100)} % de aciertos` : null),
      caja(U.miles(tot.ingles), 'ejercicios de inglés'), caja(`${dom}/${D.temas.length}`, 'cinturones'), caja(`${uni}/${I.unidades.length}`, 'unidades de inglés'),
      caja(`${blo}/${J.bloques.length}`, 'bloques de habla'), caja(web, 'ejercicios web'), caja(logros, 'logros avanzados'),
      caja(aprobados, aprobados === 1 ? 'examen aprobado' : 'exámenes aprobados'), st.nProyectos !== null ? caja(st.nProyectos, st.nProyectos === 1 ? 'proyecto' : 'proyectos') : null);
  }
  function historialExamenes() {
    const h2 = (P.d.examenes.historial || []).filter(x => x.aprobado).slice().reverse();
    if (!h2.length) return h('p', { class: 'tenue' }, 'Todavía no has aprobado ningún examen de ascenso. Cuando llenes las partes, domines lo que entra y hagas el proyecto, se abre el primero.');
    const fecha = d => { try { return new Date(d + 'T12:00:00').toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return d; } };
    return h('ol', { class: 'logros-perfil' }, ...h2.map(x => h('li', null, U.emblema(x.rango, 30, N.RANGOS[x.rango] ? N.RANGOS[x.rango].n : ''), h('span', null, h('b', null, N.RANGOS[x.rango] ? N.RANGOS[x.rango].n : 'Rango ' + (x.rango + 1)), h('small', { class: 'tenue' }, 'Aprobado el ' + fecha(x.dia))))));
  }
  function formulario() {
    const pf = P.d.perfil || {}, conCuenta = !!(st.datosCuenta && st.datosCuenta.nombre);
    const nombre = h('input', { class: 'campo', id: 'perfil-nombre', maxlength: 40, value: pf.nombre || '', placeholder: conCuenta ? st.datosCuenta.nombre : 'Tu nombre' });
    const bio = h('textarea', { class: 'campo', id: 'perfil-bio', maxlength: 160, rows: 2, placeholder: 'Una frase sobre ti: qué aprendes, para qué…' }); bio.value = pf.bio || '';
    return h('form', { class: 'pila editar-perfil', onsubmit: e => {
      e.preventDefault();
      P.d.perfil = Object.assign({}, P.d.perfil, { nombre: nombre.value.trim().slice(0, 40), bio: bio.value.trim().slice(0, 160) });
      if (!P.d.perfil.nombre) delete P.d.perfil.nombre; if (!P.d.perfil.bio) delete P.d.perfil.bio;
      P.cambio(); st.editando = false; ctx.alCambiar(); aviso('Perfil guardado.');
    } },
      h('label', { class: 'pila', for: 'perfil-nombre' }, h('span', { class: 'etiqueta' }, conCuenta ? 'Nombre para mostrar (si lo dejas vacío, el de tu cuenta)' : 'Nombre'), nombre),
      h('label', { class: 'pila', for: 'perfil-bio' }, h('span', { class: 'etiqueta' }, 'Sobre ti'), bio),
      h('div', { class: 'fila' }, h('button', { class: 'btn primario', type: 'submit' }, 'Guardar'), h('button', { class: 'btn', type: 'button', onclick: () => { st.editando = false; pinta(); } }, 'Cancelar')));
  }
  /* ── Tus niveles por lenguaje (Nucleo.niveles): el nivel, los puntos y lo que falta para el siguiente ── */
  const NV = N.niveles, CAT = NV.catalogo(), abre = ctx.abre || {};
  const tituloTema = id => (D.temas.find(t => t.id === id) || { titulo: id }).titulo;
  const tituloUnidad = id => { const u = I.porId && I.porId[id]; return u ? `Unidad ${u.n}: ${u.titulo}` : id; };
  const tituloBloque = id => { const b = J.porId && J.porId[id]; return b ? b.titulo : id; };
  const enlaces = (ids, titulo, abrir, etiqueta) => h('span', { class: 'enlaces-requisito' }, ...ids.map(id => abrir
    ? h('button', { type: 'button', class: 'btn chico plano', onclick: () => abrir(id), 'aria-label': `${etiqueta}: ${titulo(id)}` }, titulo(id))
    : h('span', null, titulo(id))));
  /* Cada tema que falta lleva a practicarlo en ese lenguaje. Los grupos de la práctica avanzada (niveles 6 a 13)
     todavía no tienen pantalla aquí: salen como texto. */
  function temasPendientes(ids, c) {
    return h('span', { class: 'enlaces-requisito' }, ...ids.map(id => D.temas.some(t => t.id === id) && abre.practica
      ? h('button', { type: 'button', class: 'btn chico plano', onclick: () => abre.practica(c.motor, id), 'aria-label': `Practicar en ${c.nombre}: ${tituloTema(id)}` }, tituloTema(id))
      : h('span', { class: 'tenue' }, tituloTema(id))));
  }
  function requisito(hecho, nombre, detalle) {
    return h('li', { class: hecho ? 'hecho' : '' }, h('span', { class: 'marca-requisito', 'aria-hidden': 'true' }, hecho ? '✓' : '○'),
      h('span', { class: 'pila', style: 'gap:4px;min-width:0' }, h('b', null, nombre, h('span', { class: 'sr-only' }, hecho ? ' (hecho)' : ' (falta)')), detalle));
  }
  function tarjetaLenguaje(id) {
    const c = CAT.find(x => x.id === id), e = NV.estado(P.d, id); if (!c || !e) return null;
    const lang = c.nombre, q = e.requisitos;
    const art = h('article', { class: 'nivel-lang', 'aria-labelledby': 'nivel-' + id },
      h('div', { class: 'entre' }, h('h3', { id: 'nivel-' + id, class: 'fila' }, U.marcaLang(c.motor), lang),
        h('span', { class: 'insignia' }, `Nivel ${e.nivel} · ${e.nombre}`)),
      h('p', { class: 'tenue' }, e.descripcion, ' ', h('b', { class: 'puntos-nivel' }, `${U.miles(e.puntos)} ${e.puntos === 1 ? 'punto' : 'puntos'}`), ` en ${lang}.`));
    if (!e.siguiente) { art.append(h('p', null, `Llegaste al nivel más alto de ${lang}.`)); return art; }
    const sig = `Nivel ${e.siguiente.nivel} · ${e.siguiente.nombre}`;
    if (!q) {
      art.append(h('p', { class: 'nivel-pendiente' }, h('b', null, sig), `: ${e.siguiente.descripcion} `, h('span', { class: 'tenue' }, 'Todavía no disponible: su contenido se está preparando.')));
      return art;
    }
    const ent = q.entrega || { pasos: 0, total: 0 };
    const lista = h('ul', { class: 'requisitos-nivel' },
      requisito(!q.temas.length, q.temas.length ? `Domina en ${lang}: ${q.temas.length === 1 ? 'falta 1 tema' : `faltan ${q.temas.length} temas`}` : `Temas dominados en ${lang}`,
        q.temas.length ? temasPendientes(q.temas, c) : null),
      requisito(ent.total > 0 && ent.pasos >= ent.total, `Entrega del nivel: ${ent.pasos} de ${ent.total} pasos`,
        abre.entrega ? h('span', { class: 'enlaces-requisito' }, h('button', { type: 'button', class: 'btn chico plano', onclick: () => abre.entrega(id), 'aria-label': `${ent.pasos >= ent.total ? 'Ver' : ent.pasos ? 'Seguir' : 'Empezar'} la entrega de ${lang}` },
          ent.pasos >= ent.total ? 'Ver la entrega' : ent.pasos ? `Seguir con el paso ${ent.pasos + 1}` : 'Empezar la entrega'))
          : h('small', { class: 'tenue' }, 'Un proyecto paso a paso.')),
      requisito(!q.unidades.length, q.unidades.length ? 'Inglés: completa' : 'Inglés al día', q.unidades.length ? enlaces(q.unidades, tituloUnidad, abre.unidad, 'Abrir en Inglés') : null),
      requisito(!q.bloques.length, q.bloques.length ? 'Habla: completa' : 'Habla al día', q.bloques.length ? enlaces(q.bloques, tituloBloque, abre.bloque, 'Abrir en Habla') : null),
      q.repaso > 0 ? requisito(false, `Repasa ${q.repaso === 1 ? 'la pregunta que fallaste' : `las ${q.repaso} preguntas que fallaste`} en el examen`,
        abre.repaso ? h('span', { class: 'enlaces-requisito' }, h('button', { type: 'button', class: 'btn chico plano', onclick: () => abre.repaso(id), 'aria-label': `Repasar el examen de ${lang}` }, 'Repasar')) : null) : null,
      requisito(false, `Examen de ${lang} para el nivel ${e.siguiente.nivel}`,
        e.examenDisponible && abre.examen ? h('span', { class: 'enlaces-requisito' }, h('button', { type: 'button', class: 'btn chico primario', onclick: () => abre.examen(id), 'aria-label': `Hacer el examen de ${lang}` }, 'Hacer el examen'))
          : h('small', { class: 'tenue' }, q.repaso > 0 ? 'Se abre de nuevo al terminar el repaso.' : 'Se abre cuando tengas todo lo de arriba.')));
    art.append(h('p', null, h('b', null, `Para el ${sig.charAt(0).toLowerCase() + sig.slice(1)}`), `: ${e.siguiente.descripcion}`), lista);
    return art;
  }
  function escaleraLenguaje(id) {
    const c = CAT.find(x => x.id === id), e = NV.estado(P.d, id); if (!c || !e) return null;
    return h('details', { class: 'desplegable' }, h('summary', null, `Los ${c.niveles.length} niveles de ${c.nombre}`),
      h('ol', { class: 'escalera-lenguaje' }, ...c.niveles.map(n => h('li', { class: n.nivel === e.nivel ? 'actual' : n.nivel < e.nivel ? 'hecho' : '', 'aria-current': n.nivel === e.nivel ? 'step' : null },
        h('b', null, n.nombre), ` · ${n.descripcion}`, n.disponible ? null : h('small', { class: 'tenue' }, ' (todavía no disponible)')))));
  }
  function nivelesLenguaje() {
    const ids = ((P.d.niveles || {}).lenguajes || []).filter(id => CAT.some(x => x.id === id && x.tipo === 'lenguaje'));
    if (!ids.length) return null;
    return h('section', { class: 'tarjeta', id: 'niveles-lenguaje', 'aria-labelledby': 'titulo-niveles' },
      h('div', { class: 'entre' }, h('h2', { id: 'titulo-niveles' }, 'Tus niveles por lenguaje'), h('button', { type: 'button', class: 'btn chico plano', onclick: () => ir('plan') }, 'Cambiar lenguajes')),
      h('p', { class: 'tenue' }, 'Cada lenguaje tiene sus propios niveles. Lo que practicas en un lenguaje cuenta para ese lenguaje.'),
      ...ids.map(id => h('div', { class: 'pila' }, tarjetaLenguaje(id), escaleraLenguaje(id))));
  }
  /* ── Tus herramientas (HTML, CSS y PSeInt): no suben niveles; tienen su progreso y su insignia ── */
  const PIDE_INSIGNIA = {
    html: 'Una página con sus regiones y un formulario de correo accesible.',
    css: 'Una composición que en un celular va en una columna y en un computador en dos, sin salirse de la pantalla.',
    pseint: 'Cinco programas: datos de entrada, decisiones, bucles, funciones y arreglos.'
  };
  function herramientas() {
    const ids = ((P.d.niveles || {}).herramientas || []).filter(id => CAT.some(x => x.id === id && x.tipo === 'herramienta'));
    if (!ids.length) return null;
    const resumen = NV.perfilCompaneros(P.d).herramientas, insignias = (P.d.niveles || {}).insignias || {};
    const progreso = (id, n) => {
      if (id === 'pseint') return `${n} de ${D.temas.length} temas con un ejercicio de PSeInt hecho.`;
      const total = raiz.Web ? raiz.Web.ejercicios.filter(x => x.lang === id).length : 0;
      return `${n}${total ? ` de ${total}` : ''} ejercicios de ${id === 'css' ? 'CSS' : 'HTML'} hechos en Estudio.`;
    };
    return h('section', { class: 'tarjeta', id: 'herramientas-perfil', 'aria-labelledby': 'titulo-herramientas' },
      h('div', { class: 'entre' }, h('h2', { id: 'titulo-herramientas' }, 'Tus herramientas'), h('button', { type: 'button', class: 'btn chico plano', onclick: () => ir('plan') }, 'Cambiar herramientas')),
      h('p', { class: 'tenue' }, 'Las herramientas no suben tus niveles: tienen su propio progreso y una insignia que demuestra que sabes usarlas.'),
      h('div', { class: 'pila' }, ...ids.map(id => {
        const c = CAT.find(x => x.id === id), r = resumen.find(x => x.id === id) || { completados: 0 }, ya = !!insignias[id];
        return h('article', { class: 'nivel-lang herramienta-perfil', 'aria-labelledby': 'herramienta-' + id },
          h('div', { class: 'entre' }, h('h3', { id: 'herramienta-' + id, class: 'fila' }, U.marcaLang(c.motor), c.nombre),
            ya ? h('span', { class: 'insignia' }, '✓ Insignia conseguida') : null),
          h('p', { class: 'tenue' }, progreso(id, r.completados)),
          ya ? null : h('p', { class: 'requisito-insignia' }, h('b', null, 'Para la insignia: '), PIDE_INSIGNIA[id] || ''),
          ya || !abre.insignia ? null : h('div', { class: 'fila' }, h('button', { type: 'button', class: 'btn chico primario', onclick: () => abre.insignia(id), 'aria-label': `Conseguir la insignia de ${c.nombre}` }, 'Conseguir la insignia')));
      })));
  }
  function pinta() {
    const el = $('#v-perfil'); if (!el) return; el.textContent = '';
    const pf = P.d.perfil || {}, rg = N.rangoActual(P.d), R = rg.rango, color = U.COLORES_RANGO[Math.min(rg.i, U.COLORES_RANGO.length - 1)];
    const desde = Object.keys(P.d.dias || {}).sort()[0];
    const cab = h('section', { class: 'tarjeta perfil-cabecera' },
      h('div', { class: 'portada-perfil', style: `--color:${color}` }, h('span', { class: 'kanji', 'aria-hidden': 'true' }, '道')),
      h('div', { class: 'cuerpo-perfil' },
        h('div', { class: 'foto-perfil' }, avatar(132, 'grande'),
          h('button', { class: 'btn chico cambiar-foto', type: 'button', onclick: eligeFoto, 'aria-label': pf.foto ? 'Cambiar la foto de perfil' : 'Poner una foto de perfil' }, pf.foto ? 'Cambiar foto' : 'Poner foto')),
        h('div', { class: 'pila', style: 'gap:4px;min-width:0' },
          h('h1', { id: 'perfil-nombre-visible' }, nombreVisible()),
          st.datosCuenta && st.datosCuenta.ficha ? h('span', { class: 'tenue' }, `Ficha ${st.datosCuenta.ficha}`) : null,
          pf.bio ? h('p', { class: 'bio-perfil' }, pf.bio) : null,
          h('div', { class: 'fila rango-perfil' }, U.emblema(rg.i, 34, R.n), h('span', { class: 'pila', style: 'gap:0' }, h('b', null, R.n), h('small', { class: 'tenue' }, `Rango ${rg.i + 1} de ${N.RANGOS.length} · ${U.miles(P.d.puntos)} puntos`))),
          desde ? h('small', { class: 'tenue' }, 'En el Dojo desde el ' + new Date(desde + 'T12:00:00').toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' })) : null,
          h('div', { class: 'fila' }, st.editando ? null : h('button', { class: 'btn', type: 'button', onclick: () => { st.editando = true; pinta(); } }, 'Editar perfil'),
            pf.foto ? h('button', { class: 'btn plano', type: 'button', onclick: () => { const x = Object.assign({}, P.d.perfil); delete x.foto; P.d.perfil = x; P.cambio(); ctx.alCambiar(); } }, 'Quitar la foto') : null,
            h('button', { class: 'btn plano', type: 'button', onclick: () => ir('plan') }, 'Ajustes y cuenta')))),
      st.editando ? formulario() : null);
    el.append(h('div', { class: 'columna' }, cab, nivelesLenguaje(), herramientas(),
      h('section', { class: 'tarjeta' }, h('h2', null, 'Lo que sabe un ' + R.n), (R.sabe || []).length ? h('ul', { class: 'lista sabe' }, ...R.sabe.map(x => h('li', null, typeof x === 'string' ? x : x.texto))) : h('p', { class: 'tenue' }, R.lema)),
      h('section', { class: 'tarjeta' }, h('h2', null, 'Tus números'), estadisticas()),
      h('section', { class: 'tarjeta' }, h('h2', null, 'Rangos conseguidos'), historialExamenes()),
      h('section', { class: 'tarjeta' }, h('details', { class: 'desplegable' }, h('summary', null, `La escalera de los ${N.RANGOS.length} rangos`), escalera()))));
    /* Datos de la cuenta y número de proyectos (asíncronos): se piden una vez */
    if (cuenta && cuenta.sesion && cuenta.sesion() && !st.pidiendo && !st.datosCuenta) { st.pidiendo = true; cuenta.perfil().then(x => { st.datosCuenta = x || {}; ctx.alCambiar(); }, () => { st.datosCuenta = {}; }); }
    if (proyectos && st.nProyectos === null && !st.contando) { st.contando = true; proyectos().then(n => { st.nProyectos = n; st.contando = false; if ($('#v-perfil') && !$('#v-perfil').hidden) pinta(); }, () => { st.contando = false; }); }
  }
  return { pinta, avatar, botonPerfil, nombreVisible, olvidaCuenta: () => { st.datosCuenta = null; st.pidiendo = false; } };
};
})(window);
