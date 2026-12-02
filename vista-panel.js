/* Dojo de código · Panel del instructor y compañeros de ficha.
   - «Tu ficha» (#ficha): los compañeros de tu ficha (nombre, foto, niveles, inglés y habla). Sin ranking.
   - «Panel del instructor» (#panel): los aprendices de sus fichas con su avance, y la lista para Excel (CSV).
   - En Plan: la tarjeta para entrar a esas pantallas y para canjear el código de instructor.
   Todo sale de funciones de Supabase (supabase/esquema.sql). Si Andy aún no ejecutó ese SQL, rol() da null y
   no aparece nada: la app sigue como siempre. Nunca se ve el correo ni los proyectos del laboratorio. */
(function (raiz) {
'use strict';
raiz.VistaPanel = function (ctx) {
  const { N, D, I, J, U, cuenta, ir, aviso } = ctx;
  const { $, h } = U;
  const st = { rol: undefined, pidiendoRol: false, ficha: null, panel: null, error: '' };
  const NOMBRE_LENGUAJE = { python: 'Python', cpp: 'C++', javascript: 'JavaScript', php: 'PHP' };
  const NOMBRE_HERRAMIENTA = { pseint: 'PSeInt', html: 'HTML', css: 'CSS', htmlcss: 'HTML y CSS' };
  const nombreDe = (id, tabla) => tabla[id] || String(id || '');
  const fechaLarga = k => { try { return new Date(k + 'T12:00:00').toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return k; } };
  const iniciales = n => (String(n || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0].toUpperCase()).join('') || '道');

  /* Una fila de la base de datos → lo que se muestra (siempre pasando por normaliza y perfilCompaneros) */
  function resumen(f) {
    const d = N.normaliza(JSON.parse(JSON.stringify(f.datos || {})), D, I, J);
    const pc = N.niveles.perfilCompaneros(d), pf = d.perfil || {};
    const dias = Object.keys(d.dias || {}).filter(k => { const x = d.dias[k]; return x && (x.retos > 0 || x.foco > 0 || x.ingles > 0 || x.jerga > 0); }).sort();
    const rg = N.rangoActual(d);
    return {
      id: f.id, ficha: String(f.ficha || ''), nombre: String(pf.nombre || f.nombre || pc.nombre || 'Aprendiz'),
      foto: typeof pf.foto === 'string' && /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(pf.foto) ? pf.foto : '',
      lenguajes: pc.lenguajes, herramientas: pc.herramientas, insignias: pc.insignias, ingles: pc.ingles, habla: pc.habla,
      racha: N.racha(d), ultimo: dias.length ? dias[dias.length - 1] : '', dias: dias.length,
      temas: N.dominados(d, D), totalTemas: D.temas.length, rango: rg.rango ? rg.rango.n : '',
      examenes: ((d.examenes && d.examenes.historial) || []).filter(x => x.aprobado).length
    };
  }
  const textoLenguajes = r => r.lenguajes.map(l => `${nombreDe(l.id, NOMBRE_LENGUAJE)}: nivel ${l.nivel} de ${l.maximo}`).join(' · ') || 'Sin lenguaje';
  function avatar(r, tam) {
    const a = h('span', { class: 'avatar', style: `--tam:${tam}px;--color:var(--ai)`, 'aria-hidden': 'true' });
    if (r.foto) a.append(h('img', { src: r.foto, alt: '', width: tam, height: tam, decoding: 'async' })); else a.append(h('span', { class: 'iniciales' }, iniciales(r.nombre)));
    return a;
  }
  const filaDato = (t, v) => [h('dt', null, t), h('dd', null, v)];

  /* ── Lista para Excel: UTF-8 con BOM, separador «;», sin correos ── */
  const celda = v => { let s = String(v === null || v === undefined ? '' : v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  function csv(rs) {
    const cab = ['Ficha', 'Nombre', 'Rango', 'Racha (días)', 'Último día que practicó', 'Días practicados', 'Lenguajes y niveles', 'Temas dominados', 'Exámenes aprobados', 'Inglés (unidades dominadas)', 'Habla (bloques dominados)'];
    const filas = rs.map(r => [r.ficha, r.nombre, r.rango, r.racha, r.ultimo, r.dias, textoLenguajes(r), `${r.temas}/${r.totalTemas}`, r.examenes, `${r.ingles.dominadas}/${r.ingles.total}`, `${r.habla.dominados}/${r.habla.total}`]);
    return '﻿' + [cab, ...filas].map(f => f.map(celda).join(';')).join('\r\n') + '\r\n';
  }
  function descarga(rs) {
    const a = h('a', { href: 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv(rs)), download: 'lista-dojo-' + new Date().toISOString().slice(0, 10) + '.csv', hidden: true });
    document.body.append(a); a.click(); a.remove(); aviso('Lista descargada. Ábrela con Excel.');
  }

  /* ── Compañeros de ficha ── */
  function tarjetaCompanero(r) {
    return h('li', { class: 'tarjeta companero' },
      h('div', { class: 'fila' }, avatar(r, 48), h('div', { class: 'pila', style: 'gap:0;min-width:0' }, h('b', null, r.nombre), h('small', { class: 'tenue' }, textoLenguajes(r)))),
      h('dl', { class: 'datos-cuenta' },
        ...filaDato('Inglés', `${r.ingles.dominadas} de ${r.ingles.total} unidades`), ...filaDato('Habla', `${r.habla.dominados} de ${r.habla.total} bloques`),
        ...(r.insignias.length ? filaDato('Insignias', String(r.insignias.length)) : [])));
  }
  function pintaFicha() {
    const el = $('#v-ficha'); if (!el) return; el.textContent = '';
    const cab = h('section', { class: 'tarjeta' }, h('h1', null, 'Tu ficha'),
      h('p', { class: 'tenue' }, 'Tus compañeros de la misma ficha y lo que han avanzado. Sin clasificaciones: cada quien va a su ritmo. Solo ves el nombre, la foto y los niveles; nunca el correo ni los proyectos.'));
    const cuerpo = h('div', { id: 'ficha-lista' }, h('p', { class: 'tenue' }, 'Cargando…'));
    el.append(h('div', { class: 'columna' }, cab, cuerpo));
    if (!cuenta || !cuenta.sesion()) { cuerpo.textContent = 'Entra con tu cuenta para ver a tu ficha.'; return; }
    cuenta.companeros().then(fs => {
      if (!cuerpo.isConnected) return;
      cuerpo.textContent = '';
      if (fs === null) { cuerpo.append(h('p', { class: 'tenue' }, 'Esta parte todavía no está disponible.')); return; }
      if (!fs.length) { cuerpo.append(h('p', { class: 'tenue', id: 'ficha-vacia' }, 'Todavía no hay compañeros de tu ficha con cuenta. Cuando se registren, aparecerán aquí.')); return; }
      cuerpo.append(h('ul', { class: 'lista-companeros' }, ...fs.map(resumen).map(tarjetaCompanero)));
    }, e => { if (cuerpo.isConnected) cuerpo.textContent = e && e.message ? e.message : 'No se pudo cargar tu ficha.'; });
  }

  /* ── Panel del instructor ── */
  function tarjetaAprendiz(r) {
    return h('li', { class: 'tarjeta companero aprendiz-panel' },
      h('div', { class: 'fila' }, avatar(r, 48), h('div', { class: 'pila', style: 'gap:0;min-width:0' }, h('b', null, r.nombre), h('small', { class: 'tenue' }, `${r.rango} · ${textoLenguajes(r)}`))),
      h('dl', { class: 'datos-cuenta' },
        ...filaDato('Racha', r.racha === 1 ? '1 día' : r.racha + ' días'),
        ...filaDato('Último día que practicó', r.ultimo ? fechaLarga(r.ultimo) : 'Todavía no ha practicado'),
        ...filaDato('Temas dominados', `${r.temas} de ${r.totalTemas}`), ...filaDato('Exámenes aprobados', String(r.examenes)),
        ...filaDato('Inglés', `${r.ingles.dominadas} de ${r.ingles.total} unidades`), ...filaDato('Habla', `${r.habla.dominados} de ${r.habla.total} bloques`)));
  }
  function pintaPanel() {
    const el = $('#v-panel'); if (!el) return; el.textContent = '';
    const cuerpo = h('div', { id: 'panel-lista' }, h('p', { class: 'tenue' }, 'Cargando…'));
    const descargar = h('button', { class: 'btn', type: 'button', id: 'panel-descargar', disabled: true }, 'Descargar lista');
    el.append(h('div', { class: 'columna' }, h('section', { class: 'tarjeta' }, h('h1', null, 'Panel del instructor'),
      h('p', { class: 'tenue' }, 'El avance de los aprendices de tus fichas. No se muestran correos ni proyectos del laboratorio. «Descargar lista» baja un archivo que Excel abre bien, también sin correos.'),
      h('div', { class: 'fila' }, descargar)), cuerpo));
    if (!cuenta || !cuenta.sesion()) { cuerpo.textContent = 'Entra con tu cuenta de instructor.'; return; }
    cuenta.panelInstructor().then(fs => {
      if (!cuerpo.isConnected) return;
      cuerpo.textContent = '';
      const rs = fs.map(resumen); st.panel = rs;
      if (!rs.length) { cuerpo.append(h('p', { class: 'tenue', id: 'panel-vacio' }, 'Todavía no hay aprendices con cuenta en tus fichas.')); return; }
      descargar.disabled = false; descargar.onclick = () => descarga(rs);
      const fichas = [...new Set(rs.map(r => r.ficha))];
      for (const f of fichas) {
        const de = rs.filter(r => r.ficha === f);
        cuerpo.append(h('section', { class: 'pila' }, h('h2', null, `Ficha ${f} · ${de.length} ${de.length === 1 ? 'aprendiz' : 'aprendices'}`), h('ul', { class: 'lista-companeros' }, ...de.map(tarjetaAprendiz))));
      }
    }, e => { if (cuerpo.isConnected) cuerpo.textContent = e && e.message ? e.message : 'No se pudo cargar el panel.'; });
  }

  /* ── Tarjeta de Plan: entrar a la ficha o al panel, y canjear el código de instructor ── */
  function tarjetaPlan() {
    const caja = h('div', { id: 'ficha-plan' });
    const pinta = () => {
      caja.textContent = '';
      if (st.rol === undefined || st.rol === null) return;   // sin SQL nuevo (o sin cargar aún): no aparece nada
      if (st.rol === 'instructor') {
        caja.append(h('section', { class: 'tarjeta' }, h('h2', null, 'Panel del instructor'),
          h('p', { class: 'tenue' }, 'Mira el avance de los aprendices de tus fichas y descarga la lista para Excel.'),
          h('div', { class: 'fila' }, h('a', { class: 'btn primario', href: '#panel', id: 'ir-panel' }, 'Abrir el panel'))));
        return;
      }
      const codigo = h('input', { class: 'campo', id: 'codigo-instructor', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'Código de instructor', 'aria-label': 'Código de instructor', maxlength: 40 });
      const msg = h('p', { class: 'tenue', id: 'codigo-mensaje', role: 'status' });
      const enviar = h('button', { class: 'btn', type: 'submit', id: 'canjear-codigo' }, 'Usar código');
      caja.append(h('section', { class: 'tarjeta' }, h('h2', null, 'Tu ficha'),
        h('p', { class: 'tenue' }, 'Mira a tus compañeros de ficha y cómo van.'),
        h('div', { class: 'fila' }, h('a', { class: 'btn primario', href: '#ficha', id: 'ir-ficha' }, 'Ver mi ficha')),
        h('details', { class: 'desplegable' }, h('summary', null, '¿Eres instructor?'),
          h('form', { class: 'pila', onsubmit: async e => {
            e.preventDefault(); enviar.disabled = true; msg.textContent = '';
            try { await cuenta.canjeaCodigo(codigo.value); st.rol = 'instructor'; aviso('Listo: ahora eres instructor.'); pinta(); }
            catch (x) { msg.textContent = x && x.message ? x.message : 'No se pudo usar el código.'; enviar.disabled = false; }
          } }, h('p', { class: 'tenue' }, 'Si Andy te dio un código de instructor, escríbelo aquí. Sirve una sola vez.'), codigo, enviar, msg))));
    };
    if (cuenta && cuenta.sesion && cuenta.sesion()) {
      if (st.rol === undefined && !st.pidiendoRol) { st.pidiendoRol = true; cuenta.rol().then(r => { st.rol = r; st.pidiendoRol = false; if (caja.isConnected) pinta(); }, () => { st.pidiendoRol = false; }); }
      pinta();
    }
    return caja;
  }
  return { pintaFicha, pintaPanel, tarjetaPlan, olvida: () => { st.rol = undefined; st.panel = null; }, csv, resumen };
};
})(window);
