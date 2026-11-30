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
    el.append(h('div', { class: 'columna' }, cab,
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
