/* Dojo de código · Perfil: tu foto, tu nombre, tu rango y todo lo que has conseguido, en una página.
   Al final, VistaFicha: los compañeros de la ficha y el panel del instructor.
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
    el.append(h('div', { class: 'columna' }, cab, ctx.ficha ? ctx.ficha() : null,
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

/* ───────────── Tu ficha: compañeros (aprendiz) y panel del instructor ─────────────
   Solo con cuenta y cuando la base de datos ya tiene el SQL del panel (supabase/esquema.sql). Mientras no lo tenga,
   no aparece nada de esto: ni el botón en «Tu cuenta», ni el enlace del perfil, ni se publica el resumen.
   · Cada aprendiz publica un resumen de su avance al guardar: «companeros» (Nucleo.niveles.perfilCompaneros, lo
     único que ven sus compañeros) e «instructor» (foto pequeña, racha, último día, temas y exámenes).
   · Los compañeros salen en orden alfabético, sin ranking.
   · El instructor ve sus fichas, los aprendices de cada una, el avance de cada uno y descarga la lista para Excel. */
raiz.VistaFicha = function (ctx) {
  const { P, N, D, U, aviso, cuenta } = ctx;
  const { $, h } = U;
  const NV = N.niveles, CAT = NV.catalogo();
  const st = { rol: null, revisando: false, sinPanel: false, fichas: null, ficha: null, aprendices: null, detalle: null,
    companeros: null, cargando: false, error: '', quitar: null, publicado: '', publicando: false, otraVez: false, foto: { de: '', mini: '' } };
  const hay = () => !!(cuenta && cuenta.sesion && cuenta.sesion());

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
  /* Tras guardar el progreso en la cuenta: sube el resumen si cambió (sin molestar si falla) */
  async function publica() {
    if (!hay() || st.sinPanel) return;
    if (st.publicando) { st.otraVez = true; return; }
    st.publicando = true;
    try {
      const r = await resumen(P.d), txt = JSON.stringify(r);
      if (txt !== st.publicado) { await cuenta.guardaResumen(r); st.publicado = txt; }
    } catch (e) { if (e && e.codigo === 'sin_tabla') st.sinPanel = true; }
    finally { st.publicando = false; if (st.otraVez) { st.otraVez = false; publica(); } }
  }
  /* Al entrar con la cuenta: ¿hay panel? ¿aprendiz o instructor? */
  async function revisa() {
    if (!hay() || st.revisando) return;
    st.revisando = true;
    try { st.rol = await cuenta.miRol(); st.sinPanel = false; }
    catch (e) { st.rol = null; if (e && e.codigo === 'sin_tabla') st.sinPanel = true; }
    finally { st.revisando = false; }
    ctx.alCambiar(); publica();
  }
  function olvida() { Object.assign(st, { rol: null, sinPanel: false, fichas: null, ficha: null, aprendices: null, detalle: null, companeros: null, cargando: false, error: '', quitar: null, publicado: '' }); }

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

  /* ── Carga ── */
  function carga(fn) {
    st.cargando = true; st.error = ''; pinta();
    return fn().then(() => { st.cargando = false; }, e => { st.cargando = false; st.error = e && e.codigo === 'sin_tabla' ? 'Esto todavía no está disponible.' : (e && e.message) || 'No se pudo cargar.'; })
      .finally(() => { if (visible()) pinta(); });
  }
  const visible = () => { const el = $('#v-ficha'); return !!el && !el.hidden; };
  const cargaCompaneros = () => carga(async () => { st.companeros = await cuenta.companeros(); });
  const cargaFichas = () => carga(async () => { st.fichas = await cuenta.misFichas(); });
  const cargaAprendices = f => carga(async () => { st.aprendices = null; const l = await cuenta.aprendicesDeFicha(f); if (st.ficha === f) st.aprendices = l; });

  /* ── Aprendiz: sus compañeros ── */
  function pintaCompaneros(el) {
    const s = cuenta.sesion(), ficha = (s && s.user.ficha) || '';
    el.append(U.cabezaVista({ titulo: 'Compañeros de tu ficha', desc: `Ficha ${ficha}. En orden alfabético y sin ranking: cada uno avanza a su ritmo.` }));
    if (st.companeros === null && !st.cargando && !st.error) { cargaCompaneros(); return; }
    if (st.error) { el.append(estado(st.error, true)); return; }
    if (st.companeros === null) { el.append(estado('Cargando a tus compañeros…')); return; }
    if (!st.companeros.length) { el.append(h('section', { class: 'tarjeta' }, h('p', { class: 'tenue' }, 'Todavía no hay más aprendices de tu ficha en el Dojo.'))); return; }
    el.append(h('ul', { class: 'lista-companeros', 'aria-label': 'Compañeros' }, ...st.companeros.map(x => {
      const c = x.resumen || {};
      return h('li', { class: 'tarjeta companero' },
        h('div', { class: 'fila' }, avatar(x.nombre, null, 40), h('h2', null, x.nombre)),
        listaNiveles(c),
        sinDatos(c) ? null : h('p', { class: 'tenue' }, `Inglés: ${fraccion(c.ingles, 'dominadas', 'total')} unidades · Habla: ${fraccion(c.habla, 'dominados', 'total')} bloques`),
        Array.isArray(c.insignias) && c.insignias.length ? h('p', null, h('span', { class: 'etiqueta' }, 'Insignias '), c.insignias.map(nombreLang).join(', ')) : null);
    })));
  }

  /* ── Instructor: sus fichas ── */
  function pintaFichas(el) {
    el.append(U.cabezaVista({ titulo: 'Tus fichas', desc: 'Elige una ficha para ver el avance de cada aprendiz. Ves su nombre, su foto y su avance; nunca su correo ni sus proyectos.' }));
    if (st.fichas === null && !st.cargando && !st.error) { cargaFichas(); return; }
    if (st.error) el.append(estado(st.error, true));
    if (st.fichas === null) { if (!st.error) el.append(estado('Cargando tus fichas…')); return; }
    const lista = st.fichas.length ? h('ul', { class: 'lista-fichas', 'aria-label': 'Tus fichas' }, ...st.fichas.map(f => {
      const n = Number(f.aprendices) || 0, armado = st.quitar === f.ficha;
      return h('li', null,
        h('button', { class: 'abrir-ficha', type: 'button', onclick: () => abreFicha(f.ficha) }, h('b', null, 'Ficha ' + f.ficha), h('span', { class: 'tenue' }, n === 1 ? '1 aprendiz' : `${n} aprendices`)),
        h('button', { class: 'btn plano chico' + (armado ? ' peligro-suave' : ''), type: 'button', 'aria-label': armado ? `Toca otra vez para quitar la ficha ${f.ficha}` : `Quitar la ficha ${f.ficha}`, onclick: () => quitaFicha(f.ficha) }, armado ? 'Toca otra vez' : 'Quitar'));
    })) : h('p', { class: 'tenue' }, 'Todavía no tienes fichas. Añade la primera abajo.');
    const campo = h('input', { class: 'campo', id: 'nueva-ficha', inputmode: 'numeric', autocomplete: 'off', maxlength: 10, placeholder: 'Por ejemplo, 2834567' });
    const error = h('p', { class: 'error-campo', role: 'alert', hidden: true });
    const form = h('form', { class: 'pila', novalidate: true, onsubmit: async e => {
      e.preventDefault(); const v = campo.value.trim();
      if (!/^[0-9]{4,10}$/.test(v)) { error.textContent = 'La ficha son solo números (entre 4 y 10 cifras).'; error.hidden = false; campo.focus(); return; }
      try { await cuenta.agregaFicha(v); st.fichas = null; aviso(`Ficha ${v} añadida.`); cargaFichas(); }
      catch (x) { error.textContent = (x && x.message) || 'No se pudo añadir la ficha.'; error.hidden = false; }
    } }, h('label', { class: 'pila', for: 'nueva-ficha' }, h('span', { class: 'etiqueta' }, 'Número de la ficha'), campo), error,
      h('div', { class: 'fila' }, h('button', { class: 'btn', type: 'submit' }, 'Añadir la ficha')));
    el.append(h('section', { class: 'tarjeta' }, h('h2', null, 'Fichas'), lista), h('section', { class: 'tarjeta' }, h('h2', null, 'Añadir una ficha'), form));
  }
  async function quitaFicha(f) {
    if (st.quitar !== f) { st.quitar = f; pinta(); setTimeout(() => { if (st.quitar === f) { st.quitar = null; if (visible()) pinta(); } }, 4000); return; }
    st.quitar = null;
    try { await cuenta.quitaFicha(f); aviso(`Ficha ${f} quitada de tu panel. Sus aprendices no cambian.`); st.fichas = null; cargaFichas(); }
    catch (e) { aviso((e && e.message) || 'No se pudo quitar la ficha.', 5000); }
  }
  function abreFicha(f) { st.ficha = f; st.detalle = null; st.aprendices = null; cargaAprendices(f); }
  const aFichas = () => { st.ficha = null; st.detalle = null; st.aprendices = null; st.error = ''; pinta(); };
  const aFicha = () => { st.detalle = null; pinta(); };

  /* ── Instructor: los aprendices de una ficha ── */
  function pintaFicha(el) {
    const l = st.aprendices, n = l ? l.length : 0;
    el.append(U.cabezaVista({ migas: [['Tus fichas', aFichas]], titulo: 'Ficha ' + st.ficha,
      desc: l ? (n === 1 ? '1 aprendiz' : `${n} aprendices`) + ', en orden alfabético. Toca un nombre para ver su avance.' : '',
      extra: l && n ? h('button', { class: 'btn', type: 'button', id: 'descargar-lista', onclick: descargaLista }, 'Descargar lista (Excel)') : null }));
    if (st.error) { el.append(estado(st.error, true)); return; }
    if (!l) { if (!st.cargando) cargaAprendices(st.ficha); el.append(estado('Cargando a los aprendices…')); return; }
    if (!n) { el.append(h('section', { class: 'tarjeta' }, h('p', { class: 'tenue' }, 'Todavía no hay aprendices de esta ficha en el Dojo. Aparecen cuando crean su cuenta con este número de ficha.'))); return; }
    const th = t => h('th', { scope: 'col' }, t);
    const tabla = h('table', { class: 'tabla-ficha' },
      h('caption', { class: 'sr-only' }, `Avance de los aprendices de la ficha ${st.ficha}`),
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
    el.append(U.cabezaVista({ migas: [['Tus fichas', aFichas], ['Ficha ' + st.ficha, aFicha]], titulo: x.nombre, marca: avatar(x.nombre, s.foto, 56),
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
    const nombre = `ficha-${st.ficha}-${N.hoyClave()}.csv`;
    const url = URL.createObjectURL(new Blob([csv(st.ficha, st.aprendices || [])], { type: 'text/csv;charset=utf-8' }));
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
  /* Al entrar en la sección: datos frescos */
  function entra() { st.error = ''; if (st.rol === 'aprendiz') st.companeros = null; else if (st.rol === 'instructor' && !st.ficha) st.fichas = null; }
  const titulo = () => st.rol === 'instructor' ? 'Tus fichas' : 'Compañeros de tu ficha';

  /* ── En «Tu cuenta» (Plan): ir a la ficha y canjear el código de instructor ── */
  function enCuenta() {
    if (!hay() || !st.rol) return null;
    const boton = h('button', { class: 'btn primario', type: 'button', id: 'abrir-ficha', onclick: () => ctx.ir('ficha') }, st.rol === 'instructor' ? 'Abrir el panel del instructor' : 'Ver a tus compañeros de ficha');
    if (st.rol === 'instructor') return h('div', { class: 'pila' }, h('p', null, 'Tu cuenta es de ', h('b', null, 'instructor'), ': ves el avance de los aprendices de tus fichas.'), h('div', { class: 'fila' }, boton));
    const campo = h('input', { class: 'campo', id: 'codigo-instructor', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', maxlength: 20, placeholder: 'ABCD-1234-EF56' });
    const error = h('p', { class: 'error-campo', role: 'alert', hidden: true }), enviar = h('button', { class: 'btn', type: 'submit' }, 'Usar el código');
    const form = h('form', { class: 'pila', novalidate: true, onsubmit: async e => {
      e.preventDefault(); error.hidden = true; enviar.disabled = true;
      try {
        if (await cuenta.canjeaCodigo(campo.value)) { st.rol = 'instructor'; st.fichas = null; aviso('Listo: tu cuenta ya es de instructor.', 5000); ctx.ir('ficha'); return; }
        error.textContent = 'Ese código no vale o ya se usó. Pídele uno nuevo a quien administra el Dojo.'; error.hidden = false;
      } catch (x) { error.textContent = (x && x.message) || 'No se pudo usar el código.'; error.hidden = false; }
      finally { enviar.disabled = false; }
    } }, h('label', { class: 'pila', for: 'codigo-instructor' }, h('span', { class: 'etiqueta' }, 'Código de instructor'), campo), error, h('div', { class: 'fila' }, enviar));
    return h('div', { class: 'pila' }, h('div', { class: 'fila' }, boton),
      h('details', { class: 'desplegable' }, h('summary', null, '¿Eres instructor? Usa tu código'),
        h('p', { class: 'tenue' }, 'Con el código que te dio quien administra el Dojo, tu cuenta pasa a ser de instructor y verás el avance de tu ficha. Cada código sirve una sola vez.'), form));
  }
  /* En el perfil: el enlace a la ficha */
  function enPerfil() {
    if (!hay() || !st.rol) return null;
    return h('section', { class: 'tarjeta' }, h('h2', null, st.rol === 'instructor' ? 'Tus fichas' : 'Tu ficha'),
      h('p', { class: 'tenue' }, st.rol === 'instructor' ? 'El avance de los aprendices de tus fichas.' : 'Mira cómo van tus compañeros de ficha. Ellos ven lo mismo de ti: tu nombre, tus niveles, tus insignias, Inglés y Habla.'),
      h('div', { class: 'fila' }, h('button', { class: 'btn', type: 'button', onclick: () => ctx.ir('ficha') }, st.rol === 'instructor' ? 'Abrir el panel del instructor' : 'Ver a tus compañeros')));
  }
  /* Historial (atrás del móvil): la ficha y el aprendiz abiertos */
  const toma = () => ({ ficha: st.ficha, detalle: st.detalle });
  const llave = f => (f && f.ficha ? f.ficha : '') + ':' + (f && f.detalle !== null && f.detalle !== undefined ? f.detalle : '');
  function pon(f) {
    const ficha = f && f.ficha ? f.ficha : null;
    if (ficha !== st.ficha) { st.ficha = ficha; st.aprendices = null; if (ficha) cargaAprendices(ficha); }
    st.detalle = f && f.detalle !== null && f.detalle !== undefined ? f.detalle : null;
  }
  return { pinta, entra, titulo, revisa, publica, olvida, enCuenta, enPerfil, toma, llave, pon, csv, resumen, estado: st };
};
})(window);
