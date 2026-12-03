/* Dojo de código · Perfil: tu foto, tu nombre, tus niveles por lenguaje y todo lo que has conseguido, en una página.
   Al final, VistaFicha: los compañeros de la ficha y el panel del instructor.
   Se entra tocando la foto (en el menú o arriba en el móvil). La foto, el nombre para mostrar y la frase se
   guardan en el progreso (en la cuenta, si hay cuenta). La foto se reduce aquí a 192×192 (JPEG) antes de guardarla. */
(function (raiz) {
'use strict';
raiz.VistaPerfil = function (ctx) {
  const { P, N, D, I, J, U, ir, aviso, cuenta, proyectos } = ctx;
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
    /* los exámenes de nivel aprobados en cada lenguaje (el examen de ascenso general ya no está) */
    const aprobados = Object.values(((P.d.niveles || {}).rutas) || {}).reduce((n, r) => n + Object.values((r && r.pagos) || {}).filter(x => Array.isArray(x) && x.includes('examen')).length, 0);
    const caja = (n, t, sub) => h('div', { class: 'dato-perfil' }, h('b', { class: 'num' }, String(n)), h('span', null, t), sub ? h('small', { class: 'tenue' }, sub) : null);
    return h('div', { class: 'datos-perfil' },
      caja(N.racha(P.d), N.racha(P.d) === 1 ? 'día de racha' : 'días de racha'), caja(tot.dias, 'días practicando'),
      caja(U.miles(tot.retos), 'retos', tot.retos ? `${Math.round(tot.aciertos / tot.retos * 100)} % de aciertos` : null),
      caja(U.miles(tot.ingles), 'ejercicios de inglés'), caja(`${dom}/${D.temas.length}`, 'cinturones'), caja(`${uni}/${I.unidades.length}`, 'unidades de inglés'),
      caja(`${blo}/${J.bloques.length}`, 'bloques de habla'), caja(web, 'ejercicios web'), caja(logros, 'logros avanzados'),
      caja(aprobados, aprobados === 1 ? 'examen aprobado' : 'exámenes aprobados'), st.nProyectos !== null ? caja(st.nProyectos, st.nProyectos === 1 ? 'proyecto' : 'proyectos') : null);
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
  /* Cada tema que falta lleva a practicarlo en ese lenguaje. En los niveles 6 a 13 lo que falta son los grupos de la
     práctica avanzada (N.niveles.practicaAvanzada): cada uno abre su práctica. */
  function gruposPendientes(ids, c) {
    let grupos = []; try { grupos = NV.practicaAvanzada(P.d, c.id); } catch (e) { grupos = []; }
    const titulo = id => (grupos.find(g => g.id === id) || { titulo: id }).titulo;
    return h('span', { class: 'enlaces-requisito' }, ...ids.map(id => abre.avanzada
      ? h('button', { type: 'button', class: 'btn chico plano', onclick: () => abre.avanzada(c.id, id), 'aria-label': `Practicar en ${c.nombre}: ${titulo(id)}` }, titulo(id))
      : h('span', { class: 'tenue' }, titulo(id))));
  }
  /* Nivel 13: recordar lo aprendido. Cuentan los repasos de lo que viste hace más de dos semanas */
  const NOMBRE_RETENCION = { codigo: 'Código', ingles: 'Inglés', habla: 'Habla' };
  /* dónde se repasa cada parte: los retos del lenguaje, las unidades de inglés y los bloques de habla */
  const REPASO_RETENCION = { codigo: ['retos', lang => `Repasar con retos de ${lang}`], ingles: ['ingles', () => 'Repasar inglés'], habla: ['habla', () => 'Repasar habla'] };
  function retencion(r, lang, motor) {
    return h('ul', { class: 'retencion-nivel' }, ...Object.entries(r).map(([area, x]) => { const rep = REPASO_RETENCION[area];
      return h('li', { class: x.cumple ? 'hecho' : '' },
        h('b', null, `${NOMBRE_RETENCION[area] || area}${area === 'codigo' ? ` en ${lang}` : ''}: `),
        x.cumple ? 'al día ✓' : `${x.bien} bien de ${x.total} repasos`,
        !x.cumple && rep ? h('button', { type: 'button', class: 'btn chico plano', onclick: () => area === 'codigo' && abre.retencion ? abre.retencion(motor) : ir(rep[0]) }, rep[1](lang)) : null); }));
  }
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
      e.siguiente.nivel > 5
        ? requisito(!q.temas.length, q.temas.length ? `Demuéstralo en ${lang}: ${q.temas.length === 1 ? 'falta 1 grupo' : `faltan ${q.temas.length} grupos`}` : `Práctica del nivel hecha en ${lang}`,
          q.temas.length ? gruposPendientes(q.temas, c) : null)
        : requisito(!q.temas.length, q.temas.length ? `Domina en ${lang}: ${q.temas.length === 1 ? 'falta 1 tema' : `faltan ${q.temas.length} temas`}` : `Temas dominados en ${lang}`,
          q.temas.length ? temasPendientes(q.temas, c) : null),
      q.retencion ? requisito(Object.values(q.retencion).every(x => x.cumple), 'Recuerda lo aprendido',
        h('span', { class: 'pila', style: 'gap:4px' }, h('small', { class: 'tenue' }, 'Repasa lo que viste hace más de dos semanas: al menos 10 repasos en cada parte, con 9 de cada 10 bien. En código cuentan los retos de ' + lang + '.'),
          retencion(q.retencion, lang, c.motor))) : null,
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
  /* Tus lenguajes con su nivel, en corto: la cabecera, Hoy y la cabecera del perfil */
  function nivelesResumen() {
    return ((P.d.niveles || {}).lenguajes || []).map(id => {
      const c = CAT.find(x => x.id === id && x.tipo === 'lenguaje'), e = c && NV.estado(P.d, id);
      return e ? { id, motor: c.motor, nombre: c.nombre, nivel: e.nivel, nombreNivel: e.nombre } : null;
    }).filter(Boolean);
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
    const pf = P.d.perfil || {}, rg = N.rangoActual(P.d), color = U.COLORES_RANGO[Math.min(rg.i, U.COLORES_RANGO.length - 1)];
    const niv = nivelesResumen(), desde = Object.keys(P.d.dias || {}).sort()[0];
    const cab = h('section', { class: 'tarjeta perfil-cabecera' },
      h('div', { class: 'portada-perfil', style: `--color:${color}` }, h('span', { class: 'kanji', 'aria-hidden': 'true' }, '道')),
      h('div', { class: 'cuerpo-perfil' },
        h('div', { class: 'foto-perfil' }, avatar(132, 'grande'),
          h('button', { class: 'btn chico cambiar-foto', type: 'button', onclick: eligeFoto, 'aria-label': pf.foto ? 'Cambiar la foto de perfil' : 'Poner una foto de perfil' }, pf.foto ? 'Cambiar foto' : 'Poner foto')),
        h('div', { class: 'pila', style: 'gap:4px;min-width:0' },
          h('h1', { id: 'perfil-nombre-visible' }, nombreVisible()),
          st.datosCuenta && st.datosCuenta.ficha ? h('span', { class: 'tenue' }, `Ficha ${st.datosCuenta.ficha}`) : null,
          pf.bio ? h('p', { class: 'bio-perfil' }, pf.bio) : null,
          niv.length ? h('ul', { class: 'niveles-ficha niveles-perfil', 'aria-label': 'Tus niveles por lenguaje' }, ...niv.map(x => h('li', null, U.marcaLang(x.motor),
            h('span', null, h('b', null, `${x.nombre}: nivel ${x.nivel}`), ` · ${x.nombreNivel}`)))) : null,
          desde ? h('small', { class: 'tenue' }, 'En el Dojo desde el ' + new Date(desde + 'T12:00:00').toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' })) : null,
          h('div', { class: 'fila' }, st.editando ? null : h('button', { class: 'btn', type: 'button', onclick: () => { st.editando = true; pinta(); } }, 'Editar perfil'),
            pf.foto ? h('button', { class: 'btn plano', type: 'button', onclick: () => { const x = Object.assign({}, P.d.perfil); delete x.foto; P.d.perfil = x; P.cambio(); ctx.alCambiar(); } }, 'Quitar la foto') : null,
            h('button', { class: 'btn plano', type: 'button', onclick: () => ir('plan') }, 'Ajustes y cuenta')))),
      st.editando ? formulario() : null);
    el.append(h('div', { class: 'columna' }, cab, nivelesLenguaje(), herramientas(), ctx.ficha ? ctx.ficha() : null,
      h('section', { class: 'tarjeta' }, h('h2', null, 'Tus números'), estadisticas())));
    /* Datos de la cuenta y número de proyectos (asíncronos): se piden una vez */
    if (cuenta && cuenta.sesion && cuenta.sesion() && !st.pidiendo && !st.datosCuenta) { st.pidiendo = true; cuenta.perfil().then(x => { st.datosCuenta = x || {}; ctx.alCambiar(); }, () => { st.datosCuenta = {}; }); }
    if (proyectos && st.nProyectos === null && !st.contando) { st.contando = true; proyectos().then(n => { st.nProyectos = n; st.contando = false; if ($('#v-perfil') && !$('#v-perfil').hidden) pinta(); }, () => { st.contando = false; }); }
  }
  return { pinta, avatar, botonPerfil, nombreVisible, nivelesResumen, olvidaCuenta: () => { st.datosCuenta = null; st.pidiendo = false; } };
};

/* ───────────── Tu ficha: compañeros (aprendiz) y panel del instructor ─────────────
   Solo con cuenta y cuando la base de datos ya tiene el SQL del panel (supabase/esquema.sql). Mientras no lo tenga,
   no aparece nada de esto: ni el botón en «Tu cuenta», ni el enlace del perfil, ni se publica el resumen.
   · Quién es de qué ficha lo dice el CÓDIGO DE FICHA, no el número que cada uno escribió al registrarse: el
     instructor crea la ficha en su panel, el Dojo le da el código y el aprendiz entra en la ficha con él.
   · Cada aprendiz publica un resumen de su avance al guardar: «companeros» (Nucleo.niveles.perfilCompaneros, lo
     único que ven sus compañeros) e «instructor» (foto pequeña, racha, último día, temas y exámenes).
   · Los compañeros salen en orden alfabético, sin ranking.
   · El instructor ve sus fichas, los aprendices de cada una, el avance de cada uno y descarga la lista para Excel. */
raiz.VistaFicha = function (ctx) {
  const { P, N, D, U, aviso, cuenta } = ctx;
  const { $, h } = U;
  const NV = N.niveles, CAT = NV.catalogo();
  /* «gen» cambia al salir de la cuenta: lo que llegue tarde de la cuenta anterior se descarta */
  const st = { gen: 0, rol: null, miFicha: '', revisando: false, sinPanel: false, fichas: null, ficha: null, numero: '', aprendices: null, detalle: null,
    companeros: null, cargando: false, error: '', armado: null, compartir: null, publicado: '', publicando: false, otraVez: false, foto: { de: '', mini: '' } };
  const hay = () => !!(cuenta && cuenta.sesion && cuenta.sesion());
  const yo = () => { const s = hay() && cuenta.sesion(); return s ? s.user.id : ''; };
  /* Botones que piden tocar dos veces (quitar, salir…): el primero arma, el segundo hace */
  function dosVeces(clave, hacer) {
    if (st.armado !== clave) { st.armado = clave; pinta(); setTimeout(() => { if (st.armado === clave) { st.armado = null; if (visible()) pinta(); } }, 4000); return; }
    st.armado = null; hacer();
  }
  const armado = clave => st.armado === clave;

  /* ── El resumen que se publica ── */
  function miniFoto(src) {
    if (typeof src !== 'string' || !src.startsWith('data:image/')) return Promise.resolve('');
    if (st.foto.de === src) return Promise.resolve(st.foto.mini);
    return new Promise(res => {
      const img = new Image();
      img.onload = () => { try { const c = document.createElement('canvas'); c.width = c.height = 96; c.getContext('2d').drawImage(img, 0, 0, 96, 96); const m = c.toDataURL('image/jpeg', 0.7); st.foto = { de: src, mini: m }; res(m); } catch (e) { res(''); } };
      img.onerror = () => res(''); img.src = src;
    });
  }
  const diasActivos = d => Object.keys(d.dias || {}).filter(k => { const x = d.dias[k] || {}; return x.retos > 0 || x.foco > 0 || x.ingles > 0 || x.jerga > 0; }).sort();
  async function resumen(d) {
    const act = diasActivos(d), hist = (d.examenes && d.examenes.historial) || [];
    return {
      companeros: NV.perfilCompaneros(d),
      instructor: { foto: await miniFoto(d.perfil && d.perfil.foto), racha: N.racha(d), ultimoDia: act[act.length - 1] || '', diasPracticados: act.length,
        temas: { dominados: N.dominados(d, D), total: D.temas.length }, examenes: { aprobados: hist.filter(x => x.aprobado).length, intentos: hist.length } }
    };
  }
  /* Tras guardar el progreso en la cuenta: sube el resumen si cambió (sin molestar si falla). El resumen se calcula
     y se sube para la cuenta que había al empezar: si mientras tanto se cambió de cuenta, no se sube. Tampoco si el
     progreso de esta pestaña es de otra cuenta que la sesión abierta (otra pestaña entró con otra cuenta). */
  const deEsta = () => (ctx.dueno ? ctx.dueno() : yo()) || '';
  async function publica() {
    if (!hay() || st.sinPanel) return;
    if (st.publicando) { st.otraVez = true; return; }
    st.publicando = true;
    const de = yo(), g = st.gen, d = P.d;
    if (!de || de !== deEsta()) { st.publicando = false; return; }
    try {
      const r = await resumen(d), txt = JSON.stringify(r);
      if (g === st.gen && de === yo() && de === deEsta() && txt !== st.publicado) { await cuenta.guardaResumen(r, de); if (g === st.gen) st.publicado = txt; }
    } catch (e) { if (e && e.codigo === 'sin_tabla' && g === st.gen) st.sinPanel = true; }
    finally { st.publicando = false; if (st.otraVez) { st.otraVez = false; publica(); } }
  }
  /* Al entrar con la cuenta: ¿hay panel? ¿aprendiz o instructor? ¿en qué ficha está? */
  async function revisa() {
    if (!hay() || st.revisando) return;
    st.revisando = true; const g = st.gen;
    try { const r = await cuenta.miPanel(); if (g === st.gen) { st.rol = r.rol; st.miFicha = r.ficha; st.sinPanel = false; } }
    catch (e) { if (g === st.gen) { st.rol = null; if (e && e.codigo === 'sin_tabla') st.sinPanel = true; } }
    finally { st.revisando = false; }
    if (g !== st.gen) return;
    ctx.alCambiar(); publica();
  }
  function olvida() {
    Object.assign(st, { gen: st.gen + 1, rol: null, miFicha: '', revisando: false, sinPanel: false, fichas: null, ficha: null, numero: '', aprendices: null, detalle: null,
      companeros: null, cargando: false, error: '', armado: null, compartir: null, publicado: '' });
  }

  /* ── Piezas ── */
  const nombreLang = id => (CAT.find(x => x.id === id) || { nombre: id }).nombre;
  const motorLang = id => (CAT.find(x => x.id === id) || {}).motor;
  const iniciales = n => (String(n || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0].toUpperCase()).join('') || '道');
  function avatar(nombre, foto, tam) {
    const el = h('span', { class: 'avatar', style: `--tam:${tam}px;--color:${U.COLORES_RANGO[0]}`, 'aria-hidden': 'true' });
    if (typeof foto === 'string' && foto.startsWith('data:image/')) el.append(h('img', { src: foto, alt: '', width: tam, height: tam, decoding: 'async' }));
    else el.append(h('span', { class: 'iniciales' }, iniciales(nombre)));
    return el;
  }
  const fecha = k => { try { return new Date(k + 'T12:00:00').toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return k; } };
  function ultimoTexto(k) {
    if (!k) return 'Todavía no';
    if (k === N.hoyClave()) return 'Hoy';
    if (k === N.diasAtras(1)) return 'Ayer';
    const dias = Math.round((new Date(N.hoyClave() + 'T12:00:00') - new Date(k + 'T12:00:00')) / 864e5);
    return dias > 0 && dias < 60 ? `Hace ${dias} días` : fecha(k);
  }
  /* La racha que se publicó sigue viva solo si practicó hoy o ayer */
  const rachaHoy = x => x && x.ultimoDia && x.ultimoDia >= N.diasAtras(1) ? Number(x.racha) || 0 : 0;
  const lenguajes = c => Array.isArray(c && c.lenguajes) ? c.lenguajes : [];
  const nivelesCorto = c => lenguajes(c).map(l => `${nombreLang(l.id)} ${l.nivel}`).join(' · ');
  const fraccion = (o, a, b) => o && Number.isFinite(+o[a]) && Number.isFinite(+o[b]) ? `${+o[a]}/${+o[b]}` : '—';
  const sinDatos = c => !c || !lenguajes(c).length;
  function listaNiveles(c) {
    if (sinDatos(c)) return h('p', { class: 'tenue' }, 'Todavía no ha entrado con la versión nueva del Dojo.');
    return h('ul', { class: 'niveles-ficha' }, ...lenguajes(c).map(l => h('li', null, U.marcaLang(motorLang(l.id)),
      h('span', null, h('b', null, `${nombreLang(l.id)}: nivel ${l.nivel}`), l.nombre ? ` · ${l.nombre}` : '', l.maximo ? h('small', { class: 'tenue' }, ` (de ${l.maximo} disponibles)`) : null))));
  }
  const estado = (texto, error) => h('p', { class: error ? 'error-campo' : 'tenue', role: error ? 'alert' : 'status' }, texto);

  /* ── Carga ── (lo que llega después de cambiar de cuenta se descarta) */
  function carga(pedir, poner) {
    const g = st.gen;
    st.cargando = true; st.error = ''; pinta();
    return pedir().then(x => { if (g !== st.gen) return; st.cargando = false; poner(x); },
      e => { if (g !== st.gen) return; st.cargando = false; st.error = e && e.codigo === 'sin_tabla' ? 'Esto todavía no está disponible.' : (e && e.message) || 'No se pudo cargar.'; })
      .finally(() => { if (g === st.gen && visible()) pinta(); });
  }
  const visible = () => { const el = $('#v-ficha'); return !!el && !el.hidden; };
  const cargaCompaneros = () => carga(() => cuenta.companeros(), l => { st.companeros = l; });
  const cargaFichas = () => carga(() => cuenta.misFichas(), l => { st.fichas = l; });
  const cargaAprendices = f => { st.aprendices = null; return carga(() => cuenta.aprendicesDeFicha(f), l => { if (st.ficha === f) st.aprendices = l; }); };
  /* Una acción (crear, entrar, salir…): si falla, el mensaje en «error»; si se cambia de cuenta a medias, nada */
  async function accion(hacer, error, boton) {
    const g = st.gen; if (error) error.hidden = true; if (boton) boton.disabled = true;
    try { const r = await hacer(); return g === st.gen ? { r } : null; }
    catch (x) { if (g === st.gen) { const m = (x && x.message) || 'No se pudo hacer.'; if (error) { error.textContent = m; error.hidden = false; } else aviso(m, 5000); } return null; }
    finally { if (boton) boton.disabled = false; }
  }
  /* Un formulario de una línea con su error debajo */
  function formulario({ id, etiqueta, ayuda, boton, valor = '', placeholder, numerico, max, valida, enviar }) {
    const campo = h('input', { class: 'campo', id, autocomplete: 'off', spellcheck: 'false', maxlength: max, placeholder, value: valor,
      inputmode: numerico ? 'numeric' : null, autocapitalize: numerico ? null : 'characters', 'aria-describedby': ayuda ? id + '-ayuda' : null });
    const error = h('p', { class: 'error-campo', role: 'alert', hidden: true }), btn = h('button', { class: 'btn', type: 'submit' }, boton);
    return h('form', { class: 'pila', novalidate: true, onsubmit: async e => {
      e.preventDefault(); const v = campo.value.trim(), mal = valida(v);
      if (mal) { error.textContent = mal; error.hidden = false; campo.focus(); return; }
      await enviar(v, error, btn, campo);
    } }, h('label', { class: 'pila', for: id }, h('span', { class: 'etiqueta' }, etiqueta), campo),
      ayuda ? h('p', { class: 'tenue chico', id: id + '-ayuda' }, ayuda) : null, error, h('div', { class: 'fila' }, btn));
  }
  const validaCodigoFicha = v => v.replace(/[^0-9A-Za-z]/g, '').length === 8 ? '' : 'El código de la ficha tiene 8 letras y números, como K7PM-2QXA.';
  const validaCodigoInstructores = v => v.replace(/[^0-9A-Za-z]/g, '').length === 10 ? '' : 'El código para instructores tiene 10 letras y números, como H4XR7-M2QPN.';
  const validaNumero = v => /^[0-9]{4,10}$/.test(v) ? '' : 'La ficha son solo números (entre 4 y 10 cifras).';

  /* ── Aprendiz: sus compañeros ── */
  /* Entrar en la ficha con el código que da el instructor */
  function pintaEntrar(el) {
    el.append(U.cabezaVista({ titulo: 'Entra en tu ficha', desc: 'Con el código de la ficha ves a tus compañeros, y tu instructor ve tu avance.' }));
    const form = formulario({ id: 'codigo-ficha', etiqueta: 'Código de la ficha', boton: 'Entrar en la ficha', placeholder: 'K7PM-2QXA', max: 12,
      ayuda: 'Te lo da tu instructor: son 8 letras y números. No es el número de la ficha.', valida: validaCodigoFicha,
      enviar: async (v, error, btn) => {
        const x = await accion(() => cuenta.uneFicha(v), error, btn); if (!x) return;
        if (!x.r) { error.textContent = 'Ese código no es de ninguna ficha. Revísalo o pídeselo otra vez a tu instructor.'; error.hidden = false; return; }
        st.miFicha = x.r; st.companeros = null; aviso(`Listo: ya estás en la ficha ${x.r}.`); ctx.alCambiar();
      } });
    el.append(h('section', { class: 'tarjeta' }, form));
  }
  function pintaCompaneros(el) {
    if (!st.miFicha) { pintaEntrar(el); return; }
    el.append(U.cabezaVista({ titulo: 'Compañeros de tu ficha', desc: `Ficha ${st.miFicha}. En orden alfabético y sin ranking: cada uno avanza a su ritmo.` }));
    const salir = h('section', { class: 'tarjeta' }, h('h2', null, '¿No es tu ficha?'),
      h('p', { class: 'tenue' }, 'Si entraste en una ficha que no es la tuya, sal de ella y entra en la tuya con su código.'),
      h('div', { class: 'fila' }, h('button', { class: 'btn plano' + (armado('salir') ? ' peligro-suave' : ''), type: 'button', id: 'salir-ficha',
        onclick: () => dosVeces('salir', async () => { if (await accion(() => cuenta.saleDeFicha())) { st.miFicha = ''; st.companeros = null; aviso('Saliste de la ficha.'); ctx.alCambiar(); } }) },
        armado('salir') ? 'Toca otra vez para salir' : 'Salir de esta ficha')));
    if (st.companeros === null && !st.cargando && !st.error) { cargaCompaneros(); return; }
    if (st.error) { el.append(estado(st.error, true)); return; }
    if (st.companeros === null) { el.append(estado('Cargando a tus compañeros…')); return; }
    if (!st.companeros.length) { el.append(h('section', { class: 'tarjeta' }, h('p', { class: 'tenue' }, 'Todavía no hay más aprendices en tu ficha. Aparecen cuando entran con el código.')), salir); return; }
    el.append(h('ul', { class: 'lista-companeros', 'aria-label': 'Compañeros' }, ...st.companeros.map(x => {
      const c = x.resumen || {};
      return h('li', { class: 'tarjeta companero' },
        h('div', { class: 'fila' }, avatar(x.nombre, null, 40), h('h2', null, x.nombre)),
        listaNiveles(c),
        sinDatos(c) ? null : h('p', { class: 'tenue' }, `Inglés: ${fraccion(c.ingles, 'dominadas', 'total')} unidades · Habla: ${fraccion(c.habla, 'dominados', 'total')} bloques`),
        Array.isArray(c.insignias) && c.insignias.length ? h('p', null, h('span', { class: 'etiqueta' }, 'Insignias '), c.insignias.map(nombreLang).join(', ')) : null);
    })), salir);
  }

  /* ── Instructor: sus fichas ── */
  function pintaFichas(el) {
    el.append(U.cabezaVista({ titulo: 'Tus fichas', desc: 'Elige una ficha para ver el avance de cada aprendiz. Ves su nombre, su foto y su avance; nunca su correo ni sus proyectos.' }));
    if (st.fichas === null && !st.cargando && !st.error) { cargaFichas(); return; }
    if (st.error) el.append(estado(st.error, true));
    if (st.fichas === null) { if (!st.error) el.append(estado('Cargando tus fichas…')); return; }
    const lista = st.fichas.length ? h('ul', { class: 'lista-fichas', 'aria-label': 'Tus fichas' }, ...st.fichas.map(f => {
      const n = Number(f.aprendices) || 0, kc = 'codigo:' + f.id, kd = 'dejar:' + f.id, ki = 'instructores:' + f.id;
      return h('li', { class: 'ficha-instructor' },
        h('button', { class: 'abrir-ficha', type: 'button', onclick: () => abreFicha(f) }, h('b', null, 'Ficha ' + f.numero), h('span', { class: 'tenue' }, n === 1 ? '1 aprendiz' : `${n} aprendices`)),
        h('p', { class: 'codigo-ficha' }, h('span', { class: 'tenue' }, 'Código para tus aprendices: '), h('b', { class: 'num' }, f.codigo)),
        h('div', { class: 'fila' },
          h('button', { class: 'btn plano chico', type: 'button', 'aria-label': armado(kc) ? `Toca otra vez para cambiar el código de la ficha ${f.numero}` : `Cambiar el código de la ficha ${f.numero}`,
            onclick: () => dosVeces(kc, async () => { const x = await accion(() => cuenta.nuevoCodigo(f.id)); if (x) { f.codigo = x.r; aviso(`Código nuevo de la ficha ${f.numero}: ${x.r}. El anterior ya no sirve.`, 5000); pinta(); } }) },
            armado(kc) ? 'Toca otra vez' : 'Cambiar el código'),
          h('button', { class: 'btn plano chico' + (armado(kd) ? ' peligro-suave' : ''), type: 'button', 'aria-label': armado(kd) ? `Toca otra vez para dejar la ficha ${f.numero}` : `Dejar la ficha ${f.numero}`,
            onclick: () => dosVeces(kd, async () => { if (await accion(() => cuenta.dejaFicha(f.id))) { aviso(`Dejaste la ficha ${f.numero}.`); st.fichas = null; cargaFichas(); } }) },
            armado(kd) ? 'Toca otra vez' : 'Dejar la ficha')),
        /* El código para otro instructor va aparte: el de los aprendices nunca da acceso de instructor */
        h('details', { class: 'desplegable compartir-ficha', open: st.compartir === f.id, ontoggle: e => { if (e.target.open) st.compartir = f.id; else if (st.compartir === f.id) st.compartir = null; } },
          h('summary', null, 'Compartir la ficha con otro instructor'),
          h('p', { class: 'tenue chico' }, 'Dale este código solo a otro instructor de la ficha: con él ve a tus aprendices, como tú. No se lo des a los aprendices.'),
          h('p', { class: 'codigo-instructores' }, h('span', { class: 'tenue' }, 'Código para instructores: '), h('b', { class: 'num' }, f.codigo_instructores || '')),
          h('div', { class: 'fila' },
            h('button', { class: 'btn plano chico', type: 'button', 'aria-label': armado(ki) ? `Toca otra vez para cambiar el código para instructores de la ficha ${f.numero}` : `Cambiar el código para instructores de la ficha ${f.numero}`,
              onclick: () => dosVeces(ki, async () => { const x = await accion(() => cuenta.nuevoCodigoInstructores(f.id)); if (x) { f.codigo_instructores = x.r; aviso(`Código nuevo para instructores de la ficha ${f.numero}: ${x.r}. El anterior ya no sirve.`, 5000); pinta(); } }) },
              armado(ki) ? 'Toca otra vez' : 'Cambiar el código para instructores'))));
    })) : h('p', { class: 'tenue' }, 'Todavía no tienes fichas. Crea la primera abajo.');
    const s = cuenta.sesion();
    const crear = formulario({ id: 'nueva-ficha', etiqueta: 'Número de la ficha', boton: 'Crear la ficha', numerico: true, max: 10, placeholder: 'Por ejemplo, 2834567',
      valor: st.fichas.length ? '' : (s && s.user.ficha) || '', valida: validaNumero,
      ayuda: 'El Dojo te da un código para la ficha. Tus aprendices entran en ella escribiéndolo en Plan → Tu cuenta.',
      enviar: async (v, error, btn) => { if (await accion(() => cuenta.creaFicha(v), error, btn)) { aviso(`Ficha ${v} creada.`); st.fichas = null; cargaFichas(); } } });
    const unirse = formulario({ id: 'codigo-otra-ficha', etiqueta: 'Código para instructores', boton: 'Compartir la ficha', placeholder: 'H4XR7-M2QPN', max: 14, valida: validaCodigoInstructores,
      ayuda: 'Son 10 letras y números. El código de 8 que usan los aprendices no sirve aquí.',
      enviar: async (v, error, btn) => {
        const x = await accion(() => cuenta.comparteFicha(v), error, btn); if (!x) return;
        if (!x.r) { error.textContent = 'Ese código no es de ninguna ficha. Pídele al otro instructor el código para instructores.'; error.hidden = false; return; }
        aviso(`Ya compartes la ficha ${x.r}.`); st.fichas = null; cargaFichas();
      } });
    el.append(h('section', { class: 'tarjeta' }, h('h2', null, 'Fichas'), lista),
      h('section', { class: 'tarjeta' }, h('h2', null, 'Crear una ficha'), crear),
      h('section', { class: 'tarjeta' }, h('h2', null, '¿Otro instructor ya creó la ficha?'), h('p', { class: 'tenue' }, 'Pídele el código para instructores (lo ve en su panel, en «Compartir la ficha con otro instructor») y escríbelo aquí. Así los dos ven a los mismos aprendices.'), unirse));
  }
  function abreFicha(f) { st.ficha = f.id; st.numero = f.numero; st.detalle = null; cargaAprendices(f.id); }
  const aFichas = () => { st.ficha = null; st.numero = ''; st.detalle = null; st.aprendices = null; st.error = ''; pinta(); };
  const aFicha = () => { st.detalle = null; pinta(); };
  const codigoDe = id => { const f = (st.fichas || []).find(x => x.id === id); return f ? f.codigo : ''; };

  /* ── Instructor: los aprendices de una ficha ── */
  function pintaFicha(el) {
    const l = st.aprendices, n = l ? l.length : 0;
    el.append(U.cabezaVista({ migas: [['Tus fichas', aFichas]], titulo: 'Ficha ' + st.numero,
      desc: l ? (n === 1 ? '1 aprendiz' : `${n} aprendices`) + ', en orden alfabético. Toca un nombre para ver su avance.' : '',
      extra: l && n ? h('button', { class: 'btn', type: 'button', id: 'descargar-lista', onclick: descargaLista }, 'Descargar lista (Excel)') : null }));
    if (st.error) { el.append(estado(st.error, true)); return; }
    if (!l) { if (!st.cargando) cargaAprendices(st.ficha); el.append(estado('Cargando a los aprendices…')); return; }
    if (!n) { const c = codigoDe(st.ficha); el.append(h('section', { class: 'tarjeta' }, h('p', { class: 'tenue' }, 'Todavía no hay aprendices en esta ficha. Aparecen cuando escriben ' + (c ? 'el código ' + c : 'el código de la ficha') + ' en el Dojo (Plan → Tu cuenta).'))); return; }
    const th = t => h('th', { scope: 'col' }, t);
    const tabla = h('table', { class: 'tabla-ficha' },
      h('caption', { class: 'sr-only' }, `Avance de los aprendices de la ficha ${st.numero}`),
      h('thead', null, h('tr', null, th('Aprendiz'), th('Niveles'), th('Racha'), th('Último día'), th('Temas'), th('Exámenes'), th('Inglés'), th('Habla'))),
      h('tbody', null, ...l.map((x, i) => {
        const c = x.companeros || {}, s = x.instructor || {};
        return h('tr', null,
          h('th', { scope: 'row' }, h('button', { class: 'nombre-aprendiz', type: 'button', onclick: () => { st.detalle = i; pinta(); } }, avatar(x.nombre, s.foto, 28), h('span', null, x.nombre))),
          h('td', null, sinDatos(c) ? h('span', { class: 'tenue' }, 'Sin datos') : nivelesCorto(c)),
          h('td', { class: 'num' }, String(rachaHoy(s))), h('td', null, ultimoTexto(s.ultimoDia)),
          h('td', { class: 'num' }, fraccion(s.temas, 'dominados', 'total')), h('td', { class: 'num' }, s.examenes ? String(+s.examenes.aprobados || 0) : '—'),
          h('td', { class: 'num' }, fraccion(c.ingles, 'dominadas', 'total')), h('td', { class: 'num' }, fraccion(c.habla, 'dominados', 'total')));
      })));
    el.append(h('section', { class: 'tarjeta' }, h('div', { class: 'tabla-desplaza', role: 'region', 'aria-label': 'Tabla de avance (se desplaza de lado)', tabindex: '0' }, tabla),
      h('p', { class: 'tenue chico' }, 'La racha cuenta los días seguidos hasta hoy. Temas: cinturones dominados. Exámenes: de ascenso aprobados.')));
  }

  /* ── Instructor: el avance de un aprendiz ── */
  function pintaAprendiz(el) {
    const x = st.aprendices[st.detalle], c = x.companeros || {}, s = x.instructor || {};
    el.append(U.cabezaVista({ migas: [['Tus fichas', aFichas], ['Ficha ' + st.numero, aFicha]], titulo: x.nombre, marca: avatar(x.nombre, s.foto, 56),
      desc: x.actualizado ? 'Datos de su última vez en el Dojo: ' + fecha(String(x.actualizado).slice(0, 10)) : 'Todavía no ha entrado con la versión nueva del Dojo.' }));
    const dato = (n, t) => h('div', { class: 'dato-perfil' }, h('b', { class: 'num' }, n), h('span', null, t));
    const herr = Array.isArray(c.herramientas) ? c.herramientas : [];
    el.append(
      h('section', { class: 'tarjeta' }, h('h2', null, 'Niveles por lenguaje'), listaNiveles(c)),
      h('section', { class: 'tarjeta' }, h('h2', null, 'Constancia'), h('div', { class: 'datos-perfil' },
        dato(String(rachaHoy(s)), rachaHoy(s) === 1 ? 'día de racha' : 'días de racha'), dato(ultimoTexto(s.ultimoDia), 'último día que practicó'),
        dato(String(+s.diasPracticados || 0), 'días practicando'))),
      h('section', { class: 'tarjeta' }, h('h2', null, 'Temas y exámenes'), h('div', { class: 'datos-perfil' },
        dato(fraccion(s.temas, 'dominados', 'total'), 'temas dominados'), dato(String(s.examenes ? +s.examenes.aprobados || 0 : 0), 'exámenes aprobados'),
        dato(String(s.examenes ? +s.examenes.intentos || 0 : 0), 'intentos de examen'))),
      h('section', { class: 'tarjeta' }, h('h2', null, 'Inglés y Habla'), h('div', { class: 'datos-perfil' },
        dato(fraccion(c.ingles, 'dominadas', 'total'), 'unidades de inglés'), dato(fraccion(c.habla, 'dominados', 'total'), 'bloques de habla'))),
      herr.length || (Array.isArray(c.insignias) && c.insignias.length) ? h('section', { class: 'tarjeta' }, h('h2', null, 'Herramientas e insignias'),
        h('ul', { class: 'lista' }, ...herr.map(t => h('li', null, h('b', null, nombreLang(t.id)), `: ${+t.completados || 0} ejercicios`, t.acreditada ? ' · insignia conseguida' : '')),
          ...(c.insignias || []).filter(i => !herr.some(t => t.id === i)).map(i => h('li', null, h('b', null, nombreLang(i)), ': insignia conseguida')))) : null);
    const ks = 'sacar:' + x.id, ficha = st.ficha;
    el.append(h('section', { class: 'tarjeta' }, h('h2', null, '¿No es de esta ficha?'),
      h('p', { class: 'tenue' }, 'Si entró con un código que no era para él, sácalo de la ficha y cambia el código.'),
      h('div', { class: 'fila' }, h('button', { class: 'btn plano' + (armado(ks) ? ' peligro-suave' : ''), type: 'button', id: 'sacar-de-ficha',
        onclick: () => dosVeces(ks, async () => { if (await accion(() => cuenta.sacaDeFicha(ficha, x.id))) { aviso(`${x.nombre} ya no está en la ficha ${st.numero}.`); st.detalle = null; st.fichas = null; cargaAprendices(ficha); } }) },
        armado(ks) ? 'Toca otra vez para sacarlo' : 'Sacar de la ficha'))));
  }

  /* ── La lista para Excel: UTF-8 con BOM, separador «;» y sin correos ── */
  function csv(ficha, lista) {
    const celda = v => { let t = String(v === undefined || v === null ? '' : v); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return /[;"\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
    const filas = [['Ficha', 'Aprendiz', 'Niveles por lenguaje', 'Racha (días)', 'Último día que practicó', 'Días practicando', 'Temas dominados', 'Exámenes aprobados', 'Inglés (unidades)', 'Habla (bloques)', 'Insignias']];
    for (const x of lista) {
      const c = x.companeros || {}, s = x.instructor || {};
      filas.push([ficha, x.nombre, nivelesCorto(c), rachaHoy(s), s.ultimoDia || '', +s.diasPracticados || 0, fraccion(s.temas, 'dominados', 'total'),
        s.examenes ? +s.examenes.aprobados || 0 : 0, fraccion(c.ingles, 'dominadas', 'total'), fraccion(c.habla, 'dominados', 'total'), (c.insignias || []).map(nombreLang).join(', ')]);
    }
    return '﻿' + filas.map(f => f.map(celda).join(';')).join('\r\n') + '\r\n';
  }
  function descargaLista() {
    const nombre = `ficha-${st.numero}-${N.hoyClave()}.csv`;
    const url = URL.createObjectURL(new Blob([csv(st.numero, st.aprendices || [])], { type: 'text/csv;charset=utf-8' }));
    const a = h('a', { href: url, download: nombre }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
    aviso('Lista descargada: ábrela con Excel.');
  }

  /* ── La pantalla ── */
  function pinta() {
    const el = $('#v-ficha'); if (!el) return; el.textContent = '';
    const col = h('div', { class: 'columna' }); el.append(col);
    if (!hay() || !st.rol) {
      col.append(U.cabezaVista({ titulo: 'Tu ficha' }), h('section', { class: 'tarjeta' }, h('p', { class: 'tenue' }, st.revisando ? 'Cargando…' : 'Esto aparece cuando entras con tu cuenta y tu ficha está lista en el Dojo.'),
        h('div', { class: 'fila' }, h('button', { class: 'btn', type: 'button', onclick: () => ctx.ir('hoy') }, 'Ir a Hoy'))));
      return;
    }
    if (st.rol === 'aprendiz') { pintaCompaneros(col); return; }
    if (st.ficha && st.aprendices && st.detalle !== null && st.aprendices[st.detalle]) pintaAprendiz(col);
    else if (st.ficha) pintaFicha(col);
    else pintaFichas(col);
  }
  /* Al entrar en la sección: datos frescos (y si el aprendiz sigue en su ficha: el instructor pudo sacarlo) */
  function entra() { st.error = ''; if (st.rol === 'aprendiz') { st.companeros = null; revisa(); } else if (st.rol === 'instructor' && !st.ficha) st.fichas = null; }
  const titulo = () => st.rol === 'instructor' ? 'Tus fichas' : st.miFicha ? 'Compañeros de tu ficha' : 'Entra en tu ficha';

  /* ── En «Tu cuenta» (Plan): ir a la ficha y canjear el código de instructor ── */
  function enCuenta() {
    if (!hay() || !st.rol) return null;
    const boton = h('button', { class: 'btn primario', type: 'button', id: 'abrir-ficha', onclick: () => ctx.ir('ficha') },
      st.rol === 'instructor' ? 'Abrir el panel del instructor' : st.miFicha ? 'Ver a tus compañeros de ficha' : 'Entrar en tu ficha con su código');
    if (st.rol === 'instructor') return h('div', { class: 'pila' }, h('p', null, 'Tu cuenta es de ', h('b', null, 'instructor'), ': ves el avance de los aprendices de tus fichas.'), h('div', { class: 'fila' }, boton));
    const campo = h('input', { class: 'campo', id: 'codigo-instructor', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', maxlength: 20, placeholder: 'ABCD-1234-EF56' });
    const error = h('p', { class: 'error-campo', role: 'alert', hidden: true }), enviar = h('button', { class: 'btn', type: 'submit' }, 'Usar el código');
    const form = h('form', { class: 'pila', novalidate: true, onsubmit: async e => {
      e.preventDefault(); error.hidden = true; enviar.disabled = true;
      try {
        const g = st.gen, vale = await cuenta.canjeaCodigo(campo.value); if (g !== st.gen) return;
        if (vale) { st.rol = 'instructor'; st.miFicha = ''; st.fichas = null; aviso('Listo: tu cuenta ya es de instructor.', 5000); ctx.ir('ficha'); return; }
        error.textContent = 'Ese código no vale o ya se usó. Pídele uno nuevo a quien administra el Dojo.'; error.hidden = false;
      } catch (x) { error.textContent = (x && x.message) || 'No se pudo usar el código.'; error.hidden = false; }
      finally { enviar.disabled = false; }
    } }, h('label', { class: 'pila', for: 'codigo-instructor' }, h('span', { class: 'etiqueta' }, 'Código de instructor'), campo), error, h('div', { class: 'fila' }, enviar));
    return h('div', { class: 'pila' }, h('div', { class: 'fila' }, boton),
      h('details', { class: 'desplegable' }, h('summary', null, '¿Eres instructor? Usa tu código'),
        h('p', { class: 'tenue' }, 'Con el código que te dio quien administra el Dojo, tu cuenta pasa a ser de instructor: creas tus fichas y ves el avance de sus aprendices. Cada código sirve una sola vez. No es el código de la ficha.'), form));
  }
  /* En el perfil: el enlace a la ficha */
  function enPerfil() {
    if (!hay() || !st.rol) return null;
    return h('section', { class: 'tarjeta' }, h('h2', null, st.rol === 'instructor' ? 'Tus fichas' : 'Tu ficha'),
      h('p', { class: 'tenue' }, st.rol === 'instructor' ? 'El avance de los aprendices de tus fichas.' : st.miFicha ? 'Mira cómo van tus compañeros de ficha. Ellos ven lo mismo de ti: tu nombre, tus niveles, tus insignias, Inglés y Habla.'
        : 'Entra en tu ficha con el código que te da tu instructor: verás a tus compañeros y él verá tu avance.'),
      h('div', { class: 'fila' }, h('button', { class: 'btn', type: 'button', onclick: () => ctx.ir('ficha') }, st.rol === 'instructor' ? 'Abrir el panel del instructor' : st.miFicha ? 'Ver a tus compañeros' : 'Entrar en tu ficha')));
  }
  /* Historial (atrás del móvil): la ficha y el aprendiz abiertos */
  const toma = () => ({ ficha: st.ficha, numero: st.numero, detalle: st.detalle });
  const llave = f => (f && f.ficha ? f.ficha : '') + ':' + (f && f.detalle !== null && f.detalle !== undefined ? f.detalle : '');
  function pon(f) {
    const ficha = f && f.ficha ? f.ficha : null;
    if (ficha !== st.ficha) { st.ficha = ficha; st.numero = ficha ? String(f.numero || '') : ''; st.aprendices = null; if (ficha) cargaAprendices(ficha); }
    st.detalle = f && f.detalle !== null && f.detalle !== undefined ? f.detalle : null;
  }
  return { pinta, entra, titulo, revisa, publica, olvida, enCuenta, enPerfil, toma, llave, pon, csv, resumen, estado: st };
};
})(window);
