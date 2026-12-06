/* Dojo de código · las pantallas: Hoy, Retos, Inglés, Habla, Ruta, Laboratorio, Plan y examen.
   La lógica sin pantalla está en nucleo.js; las piezas visuales en ui.js; la ejecución en ejecutor.js;
   el curso de inglés en ingles.js (contenido) y vista-ingles.js (pantalla); la voz en voz.js. */
(function () {
'use strict';
const D = window.Dojo, W = window.Escribir, M = window.Motor, N = window.Nucleo, U = window.UI, E = window.Ejecutor, I = window.Ingles, J = window.Habla, Voz = window.Voz;
/* Python del Laboratorio: CPython real (python-lab.js). Si no se puede cargar, se usa el intérprete del Dojo avisándolo. */
const PL = window.PythonLab, DP = window.DiagnosticoPython;
const { $, h, ls, mmss, NL, aviso, bloqueCodigo, salidaBloque, cinturon, CINTURONES } = U;
const LANGS = N.LANGS, VERSION = N.VERSION;
const URL_APP = 'https://andyyepez018-gif.github.io/dojo-de-codigo/';
const enClaude = !!(window.claude && window.claude.use);
/* Cuentas de los aprendices (Supabase): solo en la app instalable; en Claude ya los identifica su cuenta */
const C = window.Cuenta, conCuentas = !enClaude && !!C && C.activa();
document.documentElement.lang = 'es';

/* ───────────── Progreso: en la cuenta (versión de Claude) o en este dispositivo ───────────── */
const P = {
  d: N.normaliza(ls.get('progreso', null), D, I, J), ref: null, escribiendo: false, otraVez: false, t: null, enCuenta: false, enNube: false, pendiente: false,
  de: null,   // la cuenta de la que es el progreso de esta pestaña (otra pestaña puede entrar con otra cuenta)
  async iniciar() {
    if (conCuentas) { if (C.sesion()) await this.cargaNube(); else muestraAcceso(); return; }
    try {
      if (!enClaude) return;
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      const id = user ? await user.id() : null;
      if (!db || !id) return;
      this.ref = db.doc('data/users/' + id + '/progreso');
      let primera = true;
      this.ref.onSnapshot(snap => {
        const remoto = snap.exists ? snap.data() : null;
        if (primera && !snap.metadata.fromCache) { primera = false; this.enCuenta = true; pintaPie(); if (!remoto || (remoto.actualizado || 0) < this.d.actualizado) this.guardar(); }
        if (remoto && (remoto.actualizado || 0) > this.d.actualizado && !this.t && !this.escribiendo) {
          this.d = N.normaliza(JSON.parse(JSON.stringify(remoto)), D, I, J); ls.set('progreso', this.d); repintar();
        }
      }, () => { this.ref = null; pintaPie(); });
    } catch (e) { this.ref = null; }
  },
  cambio() { this.d.actualizado = Date.now(); ls.set('progreso', this.d); clearTimeout(this.t); this.t = setTimeout(() => { this.t = null; this.guardar(); }, 2000); },
  /* Al entrar con la cuenta: el progreso de la base de datos manda; el de este aparato solo si es suyo y más nuevo */
  async cargaNube(pasarLocal) {
    const s = C.sesion(); if (!s) { muestraAcceso(); return; }
    const dueno = ls.get('progreso-de', null), local = this.d, mio = dueno === s.user.id;
    if (!mio && dueno) this.d = N.NUEVO();   // en este aparato hay progreso de otra persona: no se mezcla
    try {
      const r = await C.leeProgreso();
      if (r && r.datos && Object.keys(r.datos).length) {
        const remoto = N.normaliza(r.datos, D, I, J);
        this.d = mio && local.actualizado > remoto.actualizado ? local : remoto;
        /* Lo que no se pudo subir la última vez que esta cuenta salió de este aparato */
        const guardado = ls.get('progreso-pendiente-' + s.user.id, null);
        if (guardado && (guardado.actualizado || 0) > (this.d.actualizado || 0)) { this.d = N.normaliza(guardado, D, I, J); ls.set('progreso-pendiente-' + s.user.id, null); this.subirYa = true; }
        else if (guardado) ls.set('progreso-pendiente-' + s.user.id, null);
      } else if (!dueno && pasarLocal) this.d = local;
      else if (!mio) { this.d = N.NUEVO(); }
      this.enNube = true; this.de = s.user.id; ls.set('progreso-de', s.user.id); ls.set('progreso', this.d);
      VF.revisa();   // ¿hay panel de la ficha? ¿aprendiz o instructor?
      if (!r || this.d === local || this.subirYa) { this.subirYa = false; await this.guardar(); }
    } catch (e) {
      if (e && e.codigo === 'sin_sesion') { await saleCuenta(true); return; }
      this.enNube = true; this.de = s.user.id; this.pendiente = true; if (!mio) { this.d = N.NUEVO(); }
      ls.set('progreso-de', s.user.id); aviso('Sin conexión: tu progreso se guarda aquí y se sube cuando vuelva internet.', 5000);
    }
    reto = null; repintar(); pintaPie();
  },
  /* ¿La sesión abierta es la dueña del progreso de esta pestaña? Si otra pestaña entró con otra cuenta, no se sube nada */
  esMio() { const s = C.sesion(); return !!s && !!this.de && s.user.id === this.de; },
  async guardar() {
    if (this.enNube) {
      if (!this.esMio()) { if (!C.sesion()) { await saleCuenta(true); } return; }
      if (this.escribiendo) { this.otraVez = true; return; }
      this.escribiendo = true;
      try { await C.guardaProgreso(JSON.parse(JSON.stringify(this.d))); this.pendiente = false; VF.publica(); }
      catch (e) { this.pendiente = true; if (e && e.codigo === 'sin_sesion') { this.escribiendo = false; await saleCuenta(true); return; } }
      finally { this.escribiendo = false; if (this.otraVez) { this.otraVez = false; this.guardar(); } }
      return;
    }
    if (!this.ref) return;
    if (this.escribiendo) { this.otraVez = true; return; }
    this.escribiendo = true;
    try { await this.ref.set(JSON.parse(JSON.stringify(this.d))); }
    catch (e) { if (e && e.code === 'invalid_argument') this.ref = null; }
    finally { this.escribiendo = false; if (this.otraVez) { this.otraVez = false; this.guardar(); } }
  },
  sustituye(d) { this.d = d; this.cambio(); }
};
/* Varias pestañas abiertas a la vez: cuando otra guarda un progreso más nuevo, esta lo adopta (si no,
   la pestaña atrasada, al guardar, borraría lo practicado en la otra). */
window.addEventListener('storage', e => {
  if (e.key !== 'dojo-progreso' || !e.newValue) return;
  /* Con cuentas: solo si ese progreso es de la cuenta de esta pestaña (otra pestaña pudo entrar con otra cuenta) */
  if (conCuentas) { const s = C.sesion(), de = ls.get('progreso-de', null); if (!s || de !== s.user.id || (P.de && P.de !== s.user.id)) return; }
  try {
    const otro = JSON.parse(e.newValue);
    if (!otro || !((otro.actualizado || 0) > (P.d.actualizado || 0))) return;
    P.d = N.normaliza(otro, D, I, J); clearTimeout(P.t); P.t = null;
    if (vista !== 'examen') { reto = null; repintar(); }
  } catch (x) { /* valor ilegible: se ignora */ }
});
/* Otra pestaña cerró la sesión o entró con otra cuenta: esta pestaña tiene el progreso de la cuenta anterior.
   Lo no subido se guarda aparte para esa cuenta (se sube cuando vuelva a entrar) y la pestaña se recarga con la
   sesión nueva, para no publicar nunca el progreso de una cuenta con la sesión de otra. */
window.addEventListener('storage', e => {
  if (!conCuentas || e.key !== 'dojo-sesion' || !P.de) return;
  const s = C.sesion(); if (s && s.user.id === P.de) return;   // la misma cuenta (p. ej. renovó la sesión)
  if (P.t || P.pendiente || P.escribiendo) ls.set('progreso-pendiente-' + P.de, P.d);
  clearTimeout(P.t); P.t = null; P.de = null; P.enNube = false; VF.olvida();
  location.reload();
});
/* Al volver internet, se sube lo que quedó pendiente */
window.addEventListener('online', () => { if (P.pendiente) P.guardar(); });
const est = id => N.estadoTema(P.d, D, id);
const temaActual = () => N.temaActual(P.d, D);
const dominados = () => N.dominados(P.d, D);
function pintaPie() {
  const el = $('#pie-lateral'); if (!el) return; el.textContent = '';
  const s = conCuentas && C.sesion();
  if (s && P.enNube) el.append(h('span', { class: 'sesion-pie' }, h('b', null, s.user.nombre || s.user.email), s.user.ficha ? ` · ficha ${s.user.ficha}` : ''), h('br'), 'Tu progreso se guarda en tu cuenta. ', h('button', { class: 'btn plano chico', id: 'cerrar-sesion', onclick: () => saleCuenta() }, 'Cerrar sesión'), h('br'));
  else el.append(P.enCuenta ? 'Tu progreso se guarda en tu cuenta: es el mismo en el PC y en el móvil.' : 'Tu progreso se guarda en este dispositivo.');
  el.append(' Versión ' + VERSION + '.');
}
/* ── Entrar o crear la cuenta (correo, contraseña, nombre y ficha del SENA) ── */
function muestraAvisoRegistro() {
  const dialogo = h('dialog', { id: 'bienvenida-registro', class: 'tarjeta bienvenida-registro',
    'aria-labelledby': 'bienvenida-registro-t', onclose: () => dialogo.remove() },
    h('header', { class: 'bienvenida-registro-cabecera' },
      h('span', { class: 'sello', 'aria-hidden': 'true' }, '道'),
      h('h2', { id: 'bienvenida-registro-t' }, '¡Te damos la bienvenida al Dojo!')),
    h('div', { class: 'bienvenida-registro-cuerpo' },
      h('p', null, 'El Dojo está en desarrollo. Todavía faltan funciones por implementar, así que la app se actualizará con frecuencia.'),
      h('p', { class: 'bienvenida-registro-reporte' },
        h('strong', null, '¿Encontraste un error? Avísame por WhatsApp.'), ' Cuéntame en qué parte de la app estabas y qué pasó. Si puedes, adjunta una captura de pantalla o una foto.'),
      h('button', { class: 'btn primario grande', type: 'button', onclick: () => dialogo.close() }, 'Entendido')));
  document.body.append(dialogo);
  dialogo.showModal();
}
function muestraAcceso(modo = 'entrar', mensaje = '') {
  $('#bienvenida-registro')?.remove();
  let capa = $('#acceso'); if (capa) capa.remove();
  document.querySelectorAll('body > .app, body > .aviso').forEach(x => { x.inert = true; });
  const error = h('p', { class: 'error-acceso', role: 'alert' }, mensaje);
  const campo = (id, etiqueta, o) => h('label', { class: 'ajuste', for: id }, h('span', null, etiqueta), h('input', Object.assign({ class: 'campo', id, name: id, required: true }, o)));
  const enviar = async (form, boton, accion) => {
    error.textContent = ''; error.classList.remove('bien'); boton.disabled = true; const texto = boton.textContent; boton.textContent = 'Un momento…';
    try { await accion(new FormData(form)); }
    catch (e) { error.textContent = e && e.message ? e.message : 'Algo falló. Vuelve a intentarlo.'; }
    finally { if (boton.isConnected) { boton.disabled = false; boton.textContent = texto; } }
  };
  const tabs = h('div', { class: 'chips acceso-tabs', role: 'tablist' },
    h('button', { class: 'chip', role: 'tab', 'aria-selected': String(modo === 'entrar'), onclick: () => muestraAcceso('entrar') }, 'Entrar'),
    h('button', { class: 'chip', role: 'tab', 'aria-selected': String(modo === 'registro'), onclick: () => muestraAcceso('registro') }, 'Crear cuenta'));
  let form;
  if (modo === 'entrar') {
    const b = h('button', { class: 'btn primario grande', type: 'submit', id: 'acceso-entrar' }, 'Entrar');
    form = h('form', { class: 'pila', novalidate: true, onsubmit: e => { e.preventDefault(); enviar(form, b, async f => { await C.entra({ correo: f.get('acceso-correo'), clave: f.get('acceso-clave') }); await entraCuenta(); }); } },
      campo('acceso-correo', 'Correo', { type: 'email', autocomplete: 'email', inputmode: 'email' }), campo('acceso-clave', 'Contraseña', { type: 'password', autocomplete: 'current-password' }), error, b,
      h('p', { class: 'tenue', style: 'font-size:13.5px' }, '¿Es tu primera vez? ', h('button', { class: 'btn plano chico', type: 'button', onclick: () => muestraAcceso('registro') }, 'Crea tu cuenta')));
  } else {
    const b = h('button', { class: 'btn primario grande', type: 'submit', id: 'acceso-crear' }, 'Crear mi cuenta');
    const acepta = h('input', { type: 'checkbox', id: 'acceso-acepta', name: 'acceso-acepta' });
    form = h('form', { class: 'pila', novalidate: true, onsubmit: e => { e.preventDefault(); enviar(form, b, async f => {
      const r = await C.registra({ nombre: f.get('acceso-nombre'), correo: f.get('acceso-correo'), ficha: f.get('acceso-ficha'), clave: f.get('acceso-clave'), clave2: f.get('acceso-clave2'), acepta: acepta.checked });
      if (r.confirmar) {
        muestraAcceso('entrar', 'Cuenta creada. Te enviamos un correo para confirmarla: ábrelo (mira también en spam) y luego entra aquí.');
        $('#acceso .error-acceso').classList.add('bien');
        muestraAvisoRegistro();
        return;
      }
      await entraCuenta(true);
    }); } },
      campo('acceso-nombre', 'Nombre y apellido', { type: 'text', autocomplete: 'name', maxlength: '80' }),
      campo('acceso-correo', 'Correo', { type: 'email', autocomplete: 'email', inputmode: 'email' }),
      campo('acceso-ficha', 'Ficha del SENA', { type: 'text', inputmode: 'numeric', autocomplete: 'off', pattern: '[0-9]*', maxlength: '10', placeholder: 'Solo números, por ejemplo 2834567' }),
      campo('acceso-clave', 'Contraseña (mínimo 8, con letras y números)', { type: 'password', autocomplete: 'new-password', minlength: '8' }),
      campo('acceso-clave2', 'Repite la contraseña', { type: 'password', autocomplete: 'new-password', minlength: '8' }),
      h('label', { class: 'acepta-datos', for: 'acceso-acepta' }, acepta, h('span', null, 'Acepto el tratamiento de mis datos personales según el aviso de abajo.')),
      h('details', { class: 'desplegable aviso-datos' }, h('summary', null, 'Aviso de tratamiento de datos'),
        h('p', null, 'El Dojo de código guarda tu nombre, tu correo, tu número de ficha del SENA y tu progreso en la app (puntos, niveles, ejercicios) en una base de datos de Supabase. Se usan para que entres con tu cuenta, no pierdas tu avance desde ningún aparato y el instructor de tu ficha pueda acompañarte. Tu contraseña la guarda Supabase cifrada: nadie puede leerla, ni siquiera quien administra el Dojo.'),
        h('p', null, 'El instructor de tu ficha y tus compañeros pueden ver tu perfil y tu avance. Tu correo es privado. Tus datos no se venden ni se comparten fuera del Dojo. Puedes conocerlos, corregirlos o borrarlos cuando quieras: en Plan → «Tu cuenta» está el botón para borrar tu cuenta y todos tus datos (Ley 1581 de 2012 de protección de datos personales).')),
      error, b);
  }
  capa = h('div', { id: 'acceso', class: 'capa-acceso', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'acceso-t' },
    h('section', { class: 'tarjeta acceso-tarjeta' },
      h('div', { class: 'marca' }, h('span', { class: 'sello', 'aria-hidden': 'true' }, '道'), h('span', null, h('b', null, 'Dojo de código'), h('small', null, 'Código · Inglés · Habla'))),
      h('h1', { id: 'acceso-t' }, modo === 'entrar' ? 'Entra con tu cuenta' : 'Crea tu cuenta'),
      h('p', { class: 'tenue' }, modo === 'entrar' ? 'Tu progreso se guarda en tu cuenta: entra desde cualquier PC o celular y sigue donde ibas.' : 'Solo una vez. Con tu cuenta, tu progreso queda guardado aunque cambies de aparato.'),
      tabs, form));
  document.body.append(capa);
  const primero = capa.querySelector('input'); if (primero) primero.focus();
}
function quitaAcceso() { const c = $('#acceso'); if (c) c.remove(); document.querySelectorAll('body > .app, body > .aviso').forEach(x => { x.inert = false; }); }
/* Tras entrar o registrarse: si este aparato tenía progreso sin cuenta, se ofrece pasarlo */
async function entraCuenta(nueva) {
  const s = C.sesion(); if (!s) return;
  const dueno = ls.get('progreso-de', null), local = P.d, hayLocal = !dueno && (local.puntos > 0 || Object.keys(local.dias).length > 0);
  let pasar = false;
  if (hayLocal) {
    let r; try { r = await C.leeProgreso(); } catch (e) { r = null; }
    if (!r || !r.datos || !Object.keys(r.datos).length) pasar = await preguntaPasar(local);
  }
  const caja = $('#acceso .acceso-tarjeta'); if (caja) caja.append(h('p', { class: 'tenue', role: 'status' }, 'Cargando tu progreso…'));
  await P.cargaNube(pasar); quitaAcceso();   // la pantalla de entrar se queda hasta tener su progreso
  if (nueva) muestraAvisoRegistro();
  else aviso(`Hola, ${(s.user.nombre || '').split(' ')[0] || 'de nuevo'}.`, 4000);
}
function preguntaPasar(local) {
  return new Promise(res => {
    const form = $('#acceso form'); if (!form) { res(false); return; }
    const caja = h('div', { class: 'pila pasar-progreso', role: 'group', 'aria-label': 'Progreso de este aparato' },
      h('p', null, h('b', null, `En este aparato hay progreso sin cuenta (${U.miles(local.puntos)} puntos). `), '¿Es tuyo? Puedes pasarlo a tu cuenta o empezar de cero.'),
      h('div', { class: 'fila' }, h('button', { class: 'btn primario', type: 'button', id: 'pasar-si', onclick: () => res(true) }, 'Es mío: pasarlo a mi cuenta'), h('button', { class: 'btn', type: 'button', id: 'pasar-no', onclick: () => res(false) }, 'Empezar de cero')));
    form.replaceWith(caja);
  });
}
/* Cerrar sesión: el progreso se queda en la cuenta y se borra de este aparato (puede ser un PC compartido) */
async function saleCuenta(caducada) {
  if (!caducada && P.enNube) { clearTimeout(P.t); P.t = null; try { await P.guardar(); } catch (e) { /* lo que no se subió se pierde de este aparato */ } }
  if (!caducada && P.enNube) await VP.antesDeSalir();   // los proyectos del laboratorio también
  /* Si la subida falló (sin conexión), lo no subido se guarda aparte para esa cuenta y se sube cuando vuelva a entrar */
  { const s = C.sesion(); if (s && P.pendiente) ls.set('progreso-pendiente-' + s.user.id, P.d); }
  await C.sale();
  ls.set('progreso', null); ls.set('progreso-de', null); P.enNube = false; P.de = null; P.pendiente = false; VPF.olvidaCuenta(); VF.olvida();
  P.d = N.NUEVO(); reto = null; repintar(); pintaPie();
  muestraAcceso('entrar', caducada ? 'Tu sesión caducó: vuelve a entrar.' : '');
}
window.addEventListener('online', () => { if (P.enNube && P.pendiente) P.guardar(); });

/* ───────────── App instalable y actualizable (fuera de Claude) ───────────── */
const instalada = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const esIphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
let pedirInstalar = null, actualizando = false;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); pedirInstalar = e; pintaInstalar(); });
window.addEventListener('appinstalled', () => { pedirInstalar = null; pintaInstalar(); aviso('App instalada. Ponla en la pantalla de inicio, donde estaba TikTok.', 5000); });
async function instalar() { if (!pedirInstalar) return; const e = pedirInstalar; pedirInstalar = null; e.prompt(); try { await e.userChoice; } catch (x) { /* nada */ } pintaInstalar(); }
function pintaInstalar() { document.querySelectorAll('.boton-instalar').forEach(b => { b.hidden = !pedirInstalar; }); if (vista === 'plan') PINTA.plan(); }
/* Versiones nuevas. La app instalada en el móvil casi nunca se cierra del todo (queda en «recientes»), así que la
   versión nueva se quedaba esperando en el aviso y no llegaba nunca. Ahora se aplica sola cuando es seguro:
   - al abrir la app, si ya estaba descargada o llega en los primeros segundos, antes de que toques nada;
   - al salir de la app (pasa a segundo plano): se recarga sin que se vea y al volver ya está la nueva.
   Nunca a mitad de un examen (recargar lo daría por suspendido) ni con un programa ejecutándose ni mientras se sube
   el progreso: entonces queda el aviso y se aplica en la siguiente salida. El progreso y los borradores ya están
   guardados en el aparato, y al recargar el de la cuenta se sube si es más nuevo. */
let registroSW = null, buscandoVersion = false;
let ARRANQUE = Date.now(), tocado = false, ocultaDesde = 0;
['pointerdown', 'keydown'].forEach(t => window.addEventListener(t, () => { tocado = true; }, { capture: true }));
/* La huella de esta página (la pone construir.py). Si en el móvil ya no está guardada la suya pero sí otra, el
   navegador ya activó una versión nueva y esta página es vieja: pasa al reabrir la app, que el móvil activa la
   versión nueva pero enseña todavía la página que tenía. */
const COMPILACION = ((document.querySelector('meta[name="dojo-compilacion"]') || {}).content) || '';
async function paginaVieja() {
  if (!/^[0-9a-f]{10}$/.test(COMPILACION) || !navigator.serviceWorker.controller || !window.caches) return false;
  const ks = (await caches.keys()).filter(k => k.startsWith('dojo-'));
  return ks.length > 0 && !ks.some(k => k.endsWith('-' + COMPILACION));
}
/* Nunca recargar en bucle: si ya se recargó desde esta misma página vieja hace menos de un minuto, no se repite */
function puedeRecargar() {
  try { const [de, t] = (sessionStorage.getItem('dojo-recarga-version') || '|0').split('|'); return de !== COMPILACION || Date.now() - (+t || 0) > 60e3; }
  catch (e) { return true; }
}
/* Lo que una recarga echaría a perder: un examen a medias, un programa del Laboratorio o de Proyectos ejecutándose
   (o esperando un dato) y el progreso subiéndose. Lo miran todas las formas de recargar, también justo antes de
   hacerlo: entre pedir la versión nueva y que llegue puede empezar algo. */
function enUso() {
  if (ls.get('examen-en-curso', null) || P.t || P.escribiendo) return true;
  try { if (ejec && ejec.activo) return true; } catch (e) { /* aún sin laboratorio */ }
  try { if (VP._st.ejecutando) return true; } catch (e) { /* aún sin Proyectos */ }
  return false;
}
/* Recarga para poner la versión nueva, salvo que mientras tanto haya empezado algo: entonces se espera a la
   siguiente salida de la app (la página vieja se detecta entonces con paginaVieja) */
function recargaVersion() {
  if (!actualizando) return;
  if (enUso()) { actualizando = false; mostrarActualizacion(null); return; }
  location.reload();
}
/* pedida: la pidió el aprendiz con un botón; si hay algo a medias, se le dice por qué no se pone todavía */
function aplicaVersion(sw, pedida = false) {
  if (actualizando) return;
  if (enUso()) {
    if (pedida) aviso('Termina primero lo que tienes a medias (el examen, el programa o la subida de tu progreso): la versión nueva se pondrá sola al salir de la app.', 5000);
    mostrarActualizacion(sw); return;
  }
  actualizando = true;
  const el = $('#actualizacion');
  if (el && document.visibilityState === 'visible') { el.hidden = false; el.textContent = 'Actualizando el Dojo…'; }
  if (!sw) {   // la versión nueva ya está activa: basta con recargar (y se apunta, para no repetirlo en bucle)
    try { sessionStorage.setItem('dojo-recarga-version', COMPILACION + '|' + Date.now()); } catch (e) { /* sin almacenamiento */ }
    location.reload(); return;
  }
  sw.postMessage('actualizar');
  setTimeout(recargaVersion, 10e3);   // por si el navegador no avisa del cambio
}
/* ¿Se puede poner ya? Al abrir (sin tocar nada aún) o con la app en segundo plano, y sin nada a medias */
async function intentaAplicar() {
  const reg = registroSW; if (!reg || !navigator.serviceWorker.controller || actualizando) return;
  const espera = reg.waiting || null;
  if (!espera && !(await paginaVieja() && puedeRecargar())) return;
  const alAbrir = !tocado && Date.now() - ARRANQUE < 20e3, oculta = document.visibilityState === 'hidden';
  if ((alAbrir || oculta) && !enUso()) aplicaVersion(espera);
  else {
    mostrarActualizacion(espera);
    if (oculta) setTimeout(intentaAplicar, 3000);   // estaba subiendo el progreso: se reintenta mientras siga fuera
  }
}
/* Desde «La app» (Plan): mira ahora si hay una versión nueva */
async function buscaVersion() {
  if (!registroSW || buscandoVersion) return;
  buscandoVersion = true; if (vista === 'plan') PINTA.plan();
  let hay = false, fallo = false;
  try {
    await registroSW.update();
    const n = registroSW.installing;
    if (n) await new Promise(r => { n.addEventListener('statechange', () => { if (n.state !== 'installing') r(); }); setTimeout(r, 60e3); });
  } catch (e) { fallo = true; }
  hay = !!registroSW.waiting || await paginaVieja();
  buscandoVersion = false;
  if (hay) aplicaVersion(registroSW.waiting, true);
  else aviso(fallo ? 'No se pudo mirar si hay una versión nueva. Revisa la conexión a internet.' : 'Ya tienes la última versión del Dojo.', 4000);
  if (vista === 'plan') PINTA.plan();
}
if (!enClaude && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  navigator.serviceWorker.register('sw.js').then(reg => {
    registroSW = reg;
    intentaAplicar();
    /* Al reabrir, la versión nueva puede estar activándose justo ahora (borra la caché vieja): se mira al acabar */
    if (reg.active && reg.active.state !== 'activated') reg.active.addEventListener('statechange', () => intentaAplicar());
    setTimeout(intentaAplicar, 3000);
    /* La versión nueva puede estar ya descargándose al abrir (el navegador la busca al cargar la página): se sigue
       también esa, no solo las que empiecen después (en el PC pasaba y el aviso no llegaba) */
    const vigila = n => { if (n) n.addEventListener('statechange', () => { if (n.state === 'installed') intentaAplicar(); }); };
    vigila(reg.installing);
    reg.addEventListener('updatefound', () => vigila(reg.installing));
    reg.update().catch(() => {});   // al abrir, siempre se mira si hay versión nueva
    setInterval(() => reg.update().catch(() => {}), 30 * 60e3);
  }).catch(() => {});
  document.addEventListener('visibilitychange', () => {
    if (!registroSW) return;
    if (document.visibilityState === 'visible') {
      /* Volver tras un buen rato fuera es como abrir la app: si llega una versión nueva, se pone enseguida */
      if (ocultaDesde && Date.now() - ocultaDesde > 5 * 60e3) { ARRANQUE = Date.now(); tocado = false; }
      ocultaDesde = 0; intentaAplicar(); registroSW.update().catch(() => {});
    } else { ocultaDesde = Date.now(); intentaAplicar(); }
  });
  /* En el PC la ventana casi nunca pasa a segundo plano: al volver a ella también se mira (como mucho, una vez por minuto) */
  let ultimaBusqueda = 0;
  window.addEventListener('focus', () => {
    if (!registroSW) return; intentaAplicar();
    if (Date.now() - ultimaBusqueda > 60e3) { ultimaBusqueda = Date.now(); registroSW.update().catch(() => {}); }
  });
  window.addEventListener('pageshow', e => { if (e.persisted && registroSW) registroSW.update().catch(() => {}); });   // vuelve de la caché del navegador
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (actualizando) recargaVersion(); else intentaAplicar(); });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
function mostrarActualizacion(sw) {
  const el = $('#actualizacion'); if (!el || actualizando) return; el.hidden = false; el.textContent = '';
  el.append(h('span', null, 'Hay una versión nueva del Dojo. Se pondrá sola al salir de la app.'), h('button', { class: 'btn chico', onclick: () => aplicaVersion(sw, true) }, 'Actualizar ahora'));
}

/* ───────────── Cabecera: tu foto, tus niveles por lenguaje y la racha ─────────────
   El rango general (un solo título con puntos) se retiró de las pantallas: cada lenguaje tiene sus niveles. */
function pintaRango() {
  actualizaInsignia();
  const r = N.racha(P.d), niv = VPF.nivelesResumen();
  const corto = niv.length ? niv.map(x => `${x.nombre} ${x.nivel}`).join(' · ') : 'Elige tus lenguajes en Plan';
  const largo = niv.length ? 'Tus niveles: ' + niv.map(x => `${x.nombre}, nivel ${x.nivel}`).join('; ') : 'Todavía no elegiste tus lenguajes';
  for (const id of ['rango-lateral', 'rango-cabecera']) {
    const el = $('#' + id); if (!el) continue; el.textContent = '';
    el.append(VPF.botonPerfil(id === 'rango-lateral' ? 40 : 32),
      h('span', { class: 'rango-texto' }, h('b', { class: 'rango-nombre' }, VPF.nombreVisible()), h('small', { class: 'niveles-cabecera', title: largo }, h('span', { 'aria-hidden': 'true' }, corto), h('span', { class: 'sr-only' }, largo))),
      h('span', { class: 'insignia kihada num', title: 'Días seguidos practicando (5 retos, 5 ejercicios de inglés o 10 min de foco)' }, `${r} ${r === 1 ? 'día' : 'días'}`));
  }
}
/* Después de cualquier respuesta: guardar, repintar la cabecera y vibrar. Los niveles se celebran en su examen
   por lenguaje (vista-examen.js); el rango general ya no se anuncia. */
function trataPuntos(res, ok) {
  U.vibra(ok ? 18 : [40, 50, 40], P.d.ajustes.vibrar);
  P.cambio(); pintaRango(); tic();
}
/* Los puntos generales ya no se muestran: lo que cuenta es el avance de cada lenguaje (en el perfil) */
function chipPuntos() { return null; }
/* ───────────── Navegación ───────────── */
const ICONOS = {
  hoy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  retos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',
  estudio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 5.5C4.5 4 7.5 4 12 6c4.5-2 7.5-2 10-.5V19c-2.5-1.5-5.5-1.5-10 .5-4.5-2-7.5-2-10-.5z"/><path d="M12 6v13.5"/></svg>',
  habla: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/><path d="m9 9-2 2 2 2M15 9l2 2-2 2"/></svg>',
  ingles: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8.5 8.5 0 0 1-12.4 7.5L3 21l1.5-5.2A8.5 8.5 0 1 1 21 12z"/><path d="M8 15.5 10.3 8.5h.4l2.3 7M8.8 13.3h3.4M14.8 10h3"/></svg>',
  ruta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h8a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h8"/></svg>',
  lab: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3M12 15h5"/></svg>',
  plan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>'
};
ICONOS.mas = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>';
ICONOS.plegar = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 10l-2 2 2 2"/></svg>';
/* Las secciones, agrupadas por para qué sirven. «corta» es el nombre en la barra del móvil; «desc», la
   descripción emergente (riel plegado) y la línea de la hoja «Más». «movil» marca las 4 de la barra. */
const VISTAS = [
  { id: 'hoy', n: 'Hoy', grupo: null, movil: true, desc: 'Tu práctica de hoy y lo siguiente que toca' },
  { id: 'estudio', n: 'Estudio', grupo: 'Aprender', movil: true, desc: 'Guías completas de cada lenguaje, desde cero' },
  { id: 'ruta', n: 'Ruta', grupo: 'Aprender', desc: 'Los 10 temas y sus cinturones' },
  { id: 'retos', n: 'Retos', grupo: 'Practicar', movil: true, desc: 'Retos de 30 segundos con repaso espaciado' },
  { id: 'ingles', n: 'Inglés', grupo: 'Practicar', desc: 'Inglés para programar: escuchar, leer, escribir y hablar' },
  { id: 'habla', n: 'Habla', grupo: 'Practicar', desc: 'Cómo habla un profesional, en español e inglés' },
  { id: 'lab', n: 'Laboratorio', corta: 'Lab', grupo: 'Crear', movil: true, desc: 'Escribe, ejecuta y depura proyectos' },
  { id: 'plan', n: 'Plan', grupo: 'Ajustes', desc: 'Tu plan, recordatorios, copia y ajustes' }
];
const NOMBRE_VISTA = Object.fromEntries(VISTAS.map(x => [x.id, x.n]));
let vista = 'hoy';
/* Lo que hay que hacer al entrar en una sección desde el menú (empezar por su portada) */
function alEntrar(v, e) {
  if (v === 'lab') lab.modo = 'editar'; if (v === 'ruta') temaAbierto = null; if (v === 'retos') practicaFoco = null; if (v === 'ingles') VI.inicio(); if (v === 'habla') VH.inicio(); if (v === 'estudio') VS.inicio();
  cierraMas();
  if (location.hash === '#' + v) { e.preventDefault(); mostrar(v, true); }
}
function enlaceMenu(x, corto) {
  return h('a', { href: '#' + x.id, class: 'enlace-menu', 'aria-current': x.id === vista ? 'page' : null, 'data-tip': x.n,
    html: ICONOS[x.id] + `<span class="rotulo">${U.esc(corto && x.corta ? x.corta : x.n)}</span>`, onclick: e => alEntrar(x.id, e) });
}
/* Pendientes de repaso: el número que se ve junto a «Hoy» */
function cuentaPendientes() {
  try { return N.pendientes(P.d, D).length + N.pendientesIngles(P.d, I).length + N.pendientesJerga(P.d, J).length; } catch (e) { return 0; }
}
function pintaMenus() {
  const lat = $('#menu-lateral'), pend = cuentaPendientes();
  lat.textContent = '';
  let grupo, lista = null;
  for (const x of VISTAS) {
    if (x.grupo !== grupo || !lista) {
      grupo = x.grupo;
      const g = h('div', { class: 'grupo-menu' + (x.grupo === 'Ajustes' ? ' abajo' : ''), role: 'group', 'aria-label': x.grupo || 'Inicio' });
      if (x.grupo && x.grupo !== 'Ajustes') g.append(h('span', { class: 'titulo-grupo', 'aria-hidden': 'true' }, x.grupo));
      lista = g; lat.append(g);
    }
    const a = enlaceMenu(x);
    if (x.id === 'hoy' && pend) a.append(h('span', { class: 'cuenta-menu num', title: `${pend} repasos pendientes`, 'aria-label': `${pend} repasos pendientes` }, pend > 99 ? '99+' : String(pend)));
    lista.append(a);
  }
  const plegado = document.documentElement.dataset.riel === 'si';
  lat.append(h('button', { class: 'enlace-menu plegar-menu', type: 'button', 'aria-pressed': plegado ? 'true' : 'false', 'data-tip': plegado ? 'Desplegar el menú' : 'Plegar el menú',
    html: ICONOS.plegar + `<span class="rotulo">${plegado ? 'Desplegar' : 'Plegar el menú'}</span>`, onclick: () => cambiaRiel(!plegado) }));
  /* Móvil: 4 secciones + «Más» */
  const pes = $('#menu-pestanas'); pes.textContent = '';
  for (const x of VISTAS.filter(v => v.movil)) {
    const a = enlaceMenu(x, true);
    if (x.id === 'hoy' && pend) a.append(h('span', { class: 'cuenta-menu num', 'aria-label': `${pend} repasos pendientes` }, pend > 99 ? '99+' : String(pend)));
    pes.append(a);
  }
  const enMas = VISTAS.find(v => v.id === vista && !v.movil);
  pes.append(h('button', { type: 'button', class: 'enlace-menu', id: 'boton-mas', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'aria-current': enMas ? 'page' : null,
    html: (enMas ? ICONOS[enMas.id] : ICONOS.mas) + `<span class="rotulo">${enMas ? U.esc(enMas.n) : 'Más'}</span>`, onclick: abreMas }));
}
/* Riel: el menú lateral solo con iconos (se recuerda en este dispositivo) */
function cambiaRiel(si) { ls.set('riel', si ? 'si' : 'no'); aplicaRiel(); pintaMenus(); }
function aplicaRiel() { const v = ls.get('riel', null); if (v) document.documentElement.dataset.riel = v; else delete document.documentElement.dataset.riel; }
/* Hoja «Más» del móvil: el resto de secciones, con lo que hay en cada una */
function abreMas() {
  let d = $('#hoja-mas');
  if (!d) {
    d = h('dialog', { id: 'hoja-mas', class: 'panel-mas', 'aria-labelledby': 'hoja-mas-titulo', onclick: e => { if (e.target === d) cierraMas(); }, onclose: () => { const b = $('#boton-mas'); if (b) { b.setAttribute('aria-expanded', 'false'); b.focus(); } } });
    document.body.append(d);
  }
  d.textContent = '';
  const grupos = {};
  for (const x of VISTAS.filter(v => !v.movil)) (grupos[x.grupo] = grupos[x.grupo] || []).push(x);
  d.append(h('div', { class: 'hoja-asa', 'aria-hidden': 'true' }), h('h2', { id: 'hoja-mas-titulo' }, 'Más secciones'),
    ...Object.entries(grupos).map(([g, xs]) => h('div', { class: 'hoja-grupo' }, h('span', { class: 'etiqueta' }, g),
      ...xs.map(x => h('a', { href: '#' + x.id, class: 'hoja-enlace', 'aria-current': x.id === vista ? 'page' : null, onclick: e => alEntrar(x.id, e) },
        h('span', { class: 'hoja-icono', html: ICONOS[x.id] }), h('span', null, h('b', null, x.n), h('small', null, x.desc)))))),
    h('button', { type: 'button', class: 'btn', onclick: cierraMas }, 'Cerrar'));
  d.showModal(); const b = $('#boton-mas'); if (b) b.setAttribute('aria-expanded', 'true');
}
function cierraMas() { const d = $('#hoja-mas'); if (d && d.open) d.close(); }
function ir(v) { if (location.hash !== '#' + v) location.hash = v; else mostrar(v); }
function mostrar(v, forzar) {
  if (!VISTAS.some(x => x.id === v) && v !== 'examen' && v !== 'perfil' && v !== 'entrega' && v !== 'avanzada' && v !== 'insignia' && v !== 'ficha') v = 'hoy';
  if (vista === 'examen' && v !== 'examen') VE.salir();   // salir a mitad del examen es abandonarlo
  const cambia = v !== vista || forzar;
  if (v === 'ficha' && cambia) VF.entra();   // al entrar, la lista se pide de nuevo
  if (vista === 'lab' && v !== 'lab') { pantallaCompleta(false); detenerEjecucion(); VP.salir(); const l = $('#v-lab'); if (l) { l.textContent = ''; l.classList.remove('ancho'); } }   // no dejar programas vivos al salir del laboratorio
  if (vista === 'ingles' && v !== 'ingles') { Voz.callar(); Voz.parar(); }
  const primera = !mostrar.hecho; mostrar.hecho = true;
  vista = v; pintaMenus();
  const nombre = NOMBRE_VISTA[v] || (v === 'perfil' ? 'Tu perfil' : v === 'entrega' ? 'Entrega del nivel' : v === 'avanzada' ? 'Práctica del nivel' : v === 'insignia' ? 'Insignia' : v === 'ficha' ? VF.titulo() : 'Exámenes');
  document.title = nombre + ' · Dojo de código';
  const sc = $('#seccion-cabecera'); if (sc) sc.textContent = v === 'hoy' ? 'Dojo de código' : nombre;   // en el móvil, la cabecera dice dónde estás
  document.querySelectorAll('[data-vista]').forEach(s => { s.hidden = s.dataset.vista !== v; });
  PINTA[v]();
  anotaVista(v);
  if (cambia) {
    window.scrollTo(0, 0); const s = $('#v-' + v); if (s && !U.reduceMovimiento()) { s.classList.remove('aparece'); void s.offsetWidth; s.classList.add('aparece'); }
    if (!primera) enVista(v, false);
  }
}
window.addEventListener('hashchange', () => {
  const v = location.hash.slice(1), s = history.state && history.state.sub;
  if (s && s.v === v && FOTO[v]) FOTO[v].pon(s.foto);   // volver atrás a otra sección: se abre donde estaba
  mostrar(v);
});

/* ───────────── Que lo que se abre quede a la vista ─────────────
   Cada sección dice qué pantalla muestra ahora (su «clave»). Cuando la clave cambia porque se abrió algo dentro
   (un tema, una unidad, un capítulo, el paso a paso…), la página sube al principio, el foco pasa al título nuevo
   y este se resalta un momento. Así nunca se queda uno abajo sin ver lo que acaba de abrir. */
const CLAVE = {
  ruta: () => temaAbierto || 'lista',
  ingles: () => VI.estado.modo + ':' + (VI.estado.abierta || ''),
  habla: () => VH.estado.modo + ':' + (VH.estado.abierto || ''),
  lab: () => lab.modo + ':' + (lab.ejercicio || ''),
  estudio: () => { const s = VS.estado; return [s.modo, s.lang, s.cap, s.personal, s.guiado, s.webEj, VA && VA.estado.item ? VA.estado.item.id : ''].join(':'); },
  examen: () => (VE.estado.nivel ? VE.estado.nivel.id + ':' : '') + (VE.estado.fase || ''),
  ficha: () => VF.llave(VF.toma())
};
/* Las secciones con historial propio: al abrir algo dentro queda un paso en el historial, y el botón atrás del
   móvil o del navegador vuelve a la pantalla anterior de la sección en vez de salir de ella (Estudio lleva el suyo
   en vista-estudio.js). Reglas para que cada «atrás» cambie de pantalla o salga de la sección:
   · «llave» resume qué pantalla se reconstruye con esa foto; las de paso (una práctica, el paso a paso) llevan «~».
   · Subir a la pantalla de debajo (migas, «volver») es un «atrás» de verdad: no se apila otra copia.
   · Desde una pantalla de paso, ir a otra sitio sustituye esa entrada en vez de apilar encima.
   «pon» solo restaura pantallas que se pueden reconstruir; las de paso vuelven a la portada de la sección. */
const FOTO = {
  ficha: { toma: () => VF.toma(), llave: f => VF.llave(f), pon: f => VF.pon(f) },
  ruta: { toma: () => ({ tema: temaAbierto }), llave: f => f.tema || '', pon: f => { temaAbierto = (f && f.tema) || null; } },
  ingles: { toma: () => ({ modo: VI.estado.modo, abierta: VI.estado.abierta }),
    llave: f => f.modo === 'unidad' && f.abierta ? 'u:' + f.abierta : f.modo === 'inicio' ? '' : '~' + f.modo,
    pon: f => { Voz.callar(); if (f && f.modo === 'unidad' && f.abierta) Object.assign(VI.estado, { modo: 'unidad', abierta: f.abierta }); else VI.inicio(); } },
  habla: { toma: () => ({ modo: VH.estado.modo, abierto: VH.estado.abierto }),
    llave: f => f.modo === 'bloque' && f.abierto ? 'b:' + f.abierto : f.modo === 'inicio' ? '' : '~' + f.modo,
    pon: f => { if (f && f.modo === 'bloque' && f.abierto) Object.assign(VH.estado, { modo: 'bloque', abierto: f.abierto }); else VH.inicio(); } },
  lab: { toma: () => ({ modo: lab.modo, ejercicio: lab.ejercicio, lang: lab.lang }),
    llave: f => f.modo === 'traza' ? '~traza' : f.lang + ':' + (f.ejercicio || ''),
    pon: f => {
      detenerEjecucion();
      if (f && f.lang && f.lang !== lab.lang) { if (lab.lang === 'proyectos') VP.salir(); lab.lang = f.lang; ls.set('lab-lang', f.lang); }
      lab.ejercicio = f && f.ejercicio && D.ejercicioPorId(f.ejercicio) ? f.ejercicio : null; lab.modo = f && f.modo === 'traza' && lab.traza ? 'traza' : 'editar'; resultados = null;
    } }
};
const claveVista = {}, fotoVista = {}, pila = {};   // pila[v][n]: la llave de cada entrada del historial de la sección
let restaurando = false, focoPendiente = null;
const leeClave = v => { try { return CLAVE[v] ? CLAVE[v]() : null; } catch (e) { return null; } };
function anotaVista(v) { claveVista[v] = leeClave(v); if (FOTO[v]) fotoVista[v] = FOTO[v].toma(); }
/* Sube al principio, pasa el foco al título de la pantalla y (si se pide) lo resalta un momento */
function enVista(v, resalta) {
  const s = $('#v-' + v); if (!s) return;
  window.scrollTo(0, 0);
  const t = s.querySelector('h1') || s.querySelector('h2'); if (!t) return;
  if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
  t.focus({ preventScroll: true }); focoPendiente = { v, hasta: Date.now() + 4000 };
  if (resalta && !U.reduceMovimiento()) { const c = t.closest('.cabeza-vista') || t; c.classList.remove('recien'); void c.offsetWidth; c.classList.add('recien'); }
}
/* Apunta en el historial el cambio de pantalla dentro de la sección v */
function anotaHistorial(v, fotoAntes, fotoNueva) {
  const F = FOTO[v], hash = location.hash || '#' + v, nueva = F.llave(fotoNueva);
  let e = history.state && history.state.sub && history.state.sub.v === v ? history.state.sub : null;
  if (!e) { e = { v, foto: fotoAntes, n: 0 }; history.replaceState({ sub: e }, '', hash); pila[v] = [F.llave(fotoAntes)]; }
  const p = pila[v] || (pila[v] = []); p[e.n] = F.llave(e.foto);
  if (e.n > 0 && p[e.n - 1] === nueva) { history.back(); return; }   // es volver a la pantalla de debajo
  if (p[e.n][0] === '~') { history.replaceState({ sub: { v, foto: fotoNueva, n: e.n } }, '', hash); p[e.n] = nueva; return; }   // desde una de paso: se sustituye
  history.pushState({ sub: { v, foto: fotoNueva, n: e.n + 1 } }, '', hash); p[e.n + 1] = nueva; p.length = e.n + 2;
}
function trasPintar() {
  const v = vista; if (!CLAVE[v] || restaurando) return;
  const k = leeClave(v), antes = claveVista[v];
  if (k === antes && focoPendiente && focoPendiente.v === v && Date.now() < focoPendiente.hasta && document.activeElement === document.body) {
    const t = $('#v-' + v).querySelector('h1') || $('#v-' + v).querySelector('h2');   // se volvió a pintar justo después: el foco vuelve al título
    if (t) { if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
  }
  if (k === null || k === antes) return;
  const fotoAntes = fotoVista[v]; anotaVista(v);
  if (antes === undefined) return;
  if (FOTO[v] && fotoAntes) try { anotaHistorial(v, fotoAntes, fotoVista[v]); } catch (e) { /* sin historial */ }
  enVista(v, true);
}
new MutationObserver(trasPintar).observe($('.principal .columna'), { childList: true, subtree: true });
window.addEventListener('popstate', e => {
  const v = location.hash.slice(1) || 'hoy', s = e.state && e.state.sub;
  if (!FOTO[v] || v !== vista) return;   // otra sección: lo resuelve «hashchange»
  const f = s && s.v === v ? s.foto : null;
  if (f && fotoVista[v] && FOTO[v].llave(f) === FOTO[v].llave(fotoVista[v])) { anotaVista(v); return; }   // ya se ve esa pantalla (un «volver» que se hizo con atrás)
  restaurando = true;
  try { FOTO[v].pon(f); PINTA[v](); anotaVista(v); } finally { restaurando = false; }
  enVista(v, true);
});
/* En el móvil la consola queda debajo del editor: al ejecutar se lleva a la vista */
function consolaALaVista(caja) {
  if (!caja || window.innerWidth >= 1100) return;
  const r = caja.getBoundingClientRect(); if (r.top >= 70 && r.top < window.innerHeight - 160) return;
  caja.scrollIntoView({ block: 'center' });
}
function repintar() { U.aplicaAspecto(P.d.ajustes.aspecto); aplicaTemaCodigo(); pintaRango(); pintaBandas(); pintaMenus(); PINTA[vista](); }

/* ───────────── Sesiones y bloque de foco ───────────── */
ls.set('espera', null);   // el antiguo modo «esperas de Claude» ya no existe: se limpia lo que quedara guardado
let foco = ls.get('foco', null);       // { inicio, minutos }
/* Sesiones según el tiempo que tengas: 5 minutos (retos y repasos) o 20 (un poco de todo).
   «Una hora» es el bloque de foco de 60 minutos. */
/* Ojo: se guarda en «sesion-estudio». Hasta la 1.16 usaba «sesion», la MISMA clave que la sesión de la cuenta
   (cuenta.js): con cuenta, al recargar se leía la sesión de la cuenta como si fuera una de estudio y la app no
   arrancaba (pantalla en blanco). Además, una sesión con forma rara se descarta en vez de romper la app. */
let sesion = ls.get('sesion-estudio', null);   // { tipo, inicio, minutos, base, cumplida }
const SESIONES = {
  corta: { minutos: 5, n: 'Sesión de 5 minutos', metas: [['retos', 'Retos', 5, 'retos']] },
  media: { minutos: 20, n: 'Sesión de 20 minutos', metas: [['retos', 'Retos', 8, 'retos'], ['ingles', 'Inglés', 5, 'ingles'], ['jerga', 'Habla', 5, 'habla']] }
};
const sesionValida = x => !!(x && SESIONES[x.tipo] && Number.isFinite(x.inicio) && Number.isFinite(x.minutos) && x.base && ['retos', 'ingles', 'jerga'].every(k => Number.isFinite(x.base[k])));
if (!sesionValida(sesion) || Date.now() - sesion.inicio > (sesion.minutos + 30) * 60e3) { sesion = null; ls.set('sesion-estudio', null); }
const hechosSesion = () => { const x = N.leeDia(P.d), b = sesion.base; return { retos: x.retos - b.retos, ingles: x.ingles - b.ingles, jerga: x.jerga - b.jerga }; };
function empiezaSesion(tipo) {
  if (tipo === 'larga') { empiezaFoco(60); return; }
  if (foco) { aviso('Estás en un bloque de foco: termínalo primero.'); return; }
  const x = N.leeDia(P.d);
  sesion = { tipo, inicio: Date.now(), minutos: SESIONES[tipo].minutos, base: { retos: x.retos, ingles: x.ingles, jerga: x.jerga }, cumplida: false };
  ls.set('sesion-estudio', sesion); pintaBandas();
  if (tipo === 'corta' && N.pendientes(P.d, D).filter(x => langsRetos().includes(x.lang)).length >= 3) { P.d.ajustes.tema = 'repaso'; P.cambio(); aviso('Empezamos por tus repasos de hoy: es lo que más rinde en 5 minutos.', 4000); }
  nuevoReto(); ir('retos');
}
function terminaSesion(porTiempo) {
  if (!sesion) return;
  const x = hechosSesion(), min = Math.max(1, Math.round((Date.now() - sesion.inicio) / 60e3));
  sesion = null; ls.set('sesion-estudio', null); pintaBandas();
  aviso(`${porTiempo ? 'Tiempo cumplido' : 'Sesión terminada'}: ${x.retos} ${x.retos === 1 ? 'reto' : 'retos'}, ${x.ingles} de inglés y ${x.jerga} de habla en ${min} min.`, 6000);
  if (vista === 'hoy') PINTA.hoy();
}
function empiezaFoco(minutos) {
  if (sesion) terminaSesion(false);
  foco = { inicio: Date.now(), minutos: minutos || P.d.ajustes.foco }; ls.set('foco', foco); pintaBandas();
  if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => {});
  abrirTema(temaActual().id);
}
function terminaFoco(completo) {
  if (!foco) return;
  const min = completo ? foco.minutos : Math.min(foco.minutos, Math.floor((Date.now() - foco.inicio) / 60e3));
  N.dia(P.d).foco += min; const pf = N.sumaPuntos(P.d, min * N.PUNTOS.focoMin, 'codigo'); foco = null; ls.set('foco', null); trataPuntos(pf, true); pintaBandas();
  aviso(min > 0 ? `Bloque de foco: ${min} min sumados. Ya puedes mirar qué hizo Claude.` : 'Bloque cancelado.');
  if (vista === 'hoy') PINTA.hoy();
}
function pintaBandas() {
  const el = $('#bandas'); el.textContent = '';
  if (sesion && !foco) {
    const S = SESIONES[sesion.tipo];
    el.append(h('div', { class: 'banda sesion', role: 'status' },
      h('span', { class: 'reloj', id: 'reloj-sesion' }, '--:--'),
      h('span', { class: 'texto' }, h('b', null, S.n), ' · ', h('span', { id: 'texto-sesion' }, '')),
      h('span', { class: 'fila', style: 'gap:6px' }, ...S.metas.map(([k, n, , v]) => h('button', { class: 'btn chico', id: 'ses-' + k, onclick: () => (v === 'retos' ? ir('retos') : v === 'ingles' ? VI.practicar() : VH.practicar()) }, n))),
      h('button', { class: 'btn chico', onclick: () => terminaSesion(false) }, 'Terminar')));
  } else if (foco) {
    el.append(h('div', { class: 'banda foco', role: 'status' },
      h('span', { class: 'reloj', id: 'reloj-foco' }, '--:--'),
      h('span', { class: 'texto' }, h('b', null, 'Bloque de foco'), ' · sin interrupciones.'),
      h('button', { class: 'btn chico', onclick: () => terminaFoco(false) }, 'Terminar')));
  }
  tic();
}
function tic() {
  if (sesion && !foco) {
    const S = SESIONES[sesion.tipo], quedan = sesion.minutos * 60 - (Date.now() - sesion.inicio) / 1000, x = hechosSesion();
    if (quedan <= 0) { terminaSesion(true); return; }
    const r = $('#reloj-sesion'); if (r) r.textContent = mmss(quedan);
    for (const [k, n, meta] of S.metas) { const b = $('#ses-' + k); if (b) b.textContent = `${n} ${Math.min(x[k], meta)}/${meta}${x[k] >= meta ? ' ✓' : ''}`; }
    const t = $('#texto-sesion'), cumplida = S.metas.every(([k, , meta]) => x[k] >= meta);
    if (t) t.textContent = cumplida ? '¡Hecho! Sigue si quieres' : 'cuando acabe el tiempo, te aviso';
    if (cumplida && !sesion.cumplida) { sesion.cumplida = true; ls.set('sesion-estudio', sesion); aviso('Sesión cumplida. Si te queda tiempo, sigue; si no, ¡bien hecho!', 4500); }
  }
  if (foco) {
    const quedan = foco.minutos * 60 - (Date.now() - foco.inicio) / 1000; const r = $('#reloj-foco');
    if (quedan <= 0) { terminaFoco(true); return; }   // también si terminó con la app cerrada: los minutos cuentan
    if (r) r.textContent = mmss(quedan);
  }
}
setInterval(tic, 1000);

/* ───────────── El tutor: Claude dentro de la página, o la pregunta lista para copiar ───────────── */
let sample = null, tutorApagado = false;
if (enClaude) window.claude.use('sample').then(s => { sample = s; if (vista !== 'hoy') PINTA[vista](); }).catch(() => {});
const sampleActivo = () => (tutorApagado ? null : sample);
const REGLAS_TUTOR = 'Eres un profesor de programación paciente. Hablas en español sencillo, de tú, a alguien que está empezando. Frases cortas, sin saludos ni felicitaciones, sin formato Markdown (nada de asteriscos ni almohadillas). Solo cosas básicas de un primer curso.';
function botonTutor(texto, hacerPrompt) {
  const caja = h('div', { class: 'tutor', hidden: true, 'aria-live': 'polite' });
  if (!sample || tutorApagado) {
    const b = h('button', { class: 'btn chico', onclick: async () => {
      const ok = await U.copia(hacerPrompt());
      if (ok) aviso('Pregunta copiada. Pégala en Claude y te lo explica.'); else { caja.hidden = false; caja.textContent = hacerPrompt(); aviso('Selecciona el texto y cópialo para preguntárselo a Claude.'); }
    } }, 'Copiar la pregunta para Claude');
    return h('div', { class: 'pila-tutor' }, h('div', { class: 'fila' }, b), caja);
  }
  const btn = h('button', { class: 'btn chico', onclick: async () => {
    btn.disabled = true; caja.hidden = false; caja.textContent = 'Pensando…';
    try {
      const { text } = await sample(hacerPrompt(), { modelTier: 'quick', onText: ({ text }) => { caja.textContent = text; } });
      caja.textContent = text;
    } catch (e) {
      if (e && ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled'].includes(e.code)) { tutorApagado = true; caja.textContent = 'El tutor no está disponible aquí. Todo lo demás funciona igual.'; btn.remove(); return; }
      caja.textContent = e && e.code === 'rate_limited' ? 'Has usado mucho a Claude ahora mismo. Prueba en un rato.' : (e && e.text) || 'No se pudo preguntar. Prueba otra vez.';
    } finally { btn.disabled = false; }
  } }, texto);
  return h('div', { class: 'pila-tutor' }, h('div', { class: 'fila' }, btn, h('span', { class: 'tenue', style: 'font-size:12.5px' }, 'Usa tu cuenta de Claude')), caja);
}

/* ───────────── HOY ───────────── */
const PINTA = {};
/* El examen de ascenso general ya no está en las pantallas: los exámenes son por lenguaje, desde el perfil.
   N.siguientePaso todavía puede proponer ese examen, su proyecto, su repaso o lo que le falta. Entonces se pide el
   paso a un progreso sin examen general pendiente (una copia, que no se guarda), y lo siguiente es lo de siempre. */
const PASOS_EXAMEN_GENERAL = ['proyecto', 'repaso-examen', 'requisito', 'examen'];
function pasoDeHoy() {
  const estado = { foco: !!foco, sinExamenGeneral: true };
  let paso = N.siguientePaso(P.d, D, estado, I);
  if (PASOS_EXAMEN_GENERAL.includes(paso.id)) {
    const copia = Object.assign({}, P.d, { rangoMax: N.RANGOS.length - 1 });
    try { paso = N.siguientePaso(copia, D, estado, I); } catch (e) { paso = null; }
    if (!paso || PASOS_EXAMEN_GENERAL.includes(paso.id)) paso = { id: 'niveles', titulo: 'Mira qué te falta para tu siguiente nivel', texto: 'Cada lenguaje tiene sus temas, su entrega y su examen. En tu perfil ves lo que falta y lo abres desde ahí.', accion: 'perfil', boton: 'Ver qué te falta' };
  }
  return paso;
}
let retoDirigido = null;
function accionPaso(p) {
  if (p.accion === 'retos') { nuevoReto(); ir('retos'); }
  else if (p.accion === 'repaso') { P.d.ajustes.tema = 'repaso'; P.cambio(); nuevoReto(); ir('retos'); }
  else if (p.accion === 'ejercicio') { const t = temaActual(); const ej = t.ejercicios.find(e => !N.ejercicioHecho(P.d, e.id)) || t.ejercicios[0]; abrirLab({ ejercicio: ej.id }); }
  else if (p.accion === 'ingles') VI.practicar();
  else if (p.accion === 'perfil') ir('perfil');
  else if (p.accion === 'foco') empiezaFoco();
  else if (p.accion === 'tema') abrirTema(temaActual().id);
  else abrirLab({});
}
/* ───────────── Tus lenguajes: los que te asignó tu instructor (Nucleo.niveles) ───────────── */
const NV = N.niveles;
const CATALOGO_RUTAS = NV.catalogo();
const DESC_RUTA = {
  python: 'Datos, automatizar tareas e inteligencia artificial.', cpp: 'Rápido y exigente: videojuegos, sistemas y competencias.',
  js: 'Lo que hace interactiva una página web.', php: 'Lo que responde desde el servidor web.',
  pseint: 'Pseudocódigo en español para pensar el algoritmo.', html: 'La estructura de una página web.', css: 'Cómo se ve una página web.'
};
/* Los retos y sus filtros siguen la selección actual de lenguajes y herramientas. */
const RETOS_WEB = ['js', 'php'];
let practicaFoco = null;
/* Mientras se ejecuta un programa escrito en JavaScript o PHP para corregirlo */
let comprobandoEscrito = false;
const PISTA_HOJA = { cpp: ' En C++ basta con lo de dentro de main.', js: ' Para leer un dato, usa prompt().', php: ' Para leer un dato, usa readline(). Puedes empezar sin <?php.' };
function aplicaSeleccion(sel) {
  const motores = [...sel.lenguajes, ...sel.herramientas].map(id => CATALOGO_RUTAS.find(x => x.id === id).motor);
  const retos = LANGS.filter(l => motores.includes(l)), web = RETOS_WEB.filter(l => motores.includes(l));
  const disponibles = [...retos, ...web];
  P.d.ajustes.lang = disponibles.length === 1 ? disponibles[0] : 'mezcla';
  reto = null; retoListo = null; practicaFoco = null; retoDirigido = null; colaSesion.length = 0;
  const labLang = retos.find(l => l !== 'ps') || retos[0] || (motores.includes('html') ? 'html' : null);
  if (labLang && labLang !== lab.lang && vista !== 'lab') { lab.lang = labLang; ls.set('lab-lang', labLang); }
}
/* ── Niveles por lenguaje: cada práctica corregida cuenta para el nivel del lenguaje elegido que la corre ── */
const rutaDeMotor = motor => ((P.d.niveles || {}).lenguajes || []).find(id => (CATALOGO_RUTAS.find(x => x.id === id) || {}).motor === motor) || null;
const nombreRuta = id => (CATALOGO_RUTAS.find(x => x.id === id) || { nombre: id }).nombre;
const avisaNivel = (id, puntos) => { if (puntos > 0) aviso(`+${puntos} puntos para tu nivel de ${nombreRuta(id)}.`, 4500); };
/* muestra: { tipo: 'reto', id, lang, semilla, formato, ok } o { tipo: 'escribe', id, lang, codigo } (el núcleo lo vuelve a corregir) */
function practicaNivel(tema, muestra) {
  const id = rutaDeMotor(muestra && muestra.lang); if (!id || !tema) return null;
  const d = P.d;
  let r = null; try { r = NV.registraPractica(d, id, tema, muestra); } catch (e) { r = null; }
  /* Con JavaScript y PHP, lo escrito se corrige ejecutándolo (asíncrono): se guarda después de acreditar, y solo si
     el progreso de la pantalla sigue siendo el mismo (no cambió la cuenta ni llegó otro de otra pestaña) */
  if (r && typeof r.then === 'function') {
    r.then(x => { if (x === null || x === undefined || P.d !== d) return; P.cambio(); avisaNivel(id, x); if (vista === 'perfil') PINTA.perfil(); }, () => {});
    return null;
  }
  if (r !== null) { P.cambio(); avisaNivel(id, r); }
  return r;
}
/* ── La entrega de cada nivel (N.niveles.consigna y .entrega): un proyecto por pasos, escrito en el editor ──
   Cada paso se comprueba con sus pruebas; el código se guarda como borrador y sigue al paso siguiente, porque
   cada paso amplía el programa anterior. Con JavaScript y PHP la corrección es asíncrona. */
const entrega = { id: ls.get('entrega-ruta', null), res: null, comprobando: false };
function abrirEntrega(id) { entrega.id = id; entrega.res = null; entrega.comprobando = false; ls.set('entrega-ruta', id); ir('entrega'); }
/* El borrador es de quien lo escribe: en un aparato compartido, otra cuenta no recibe el programa de la anterior.
   Un paso con su propio programa inicial (las reparaciones de los niveles avanzados) tiene su borrador aparte. */
const duenoEntrega = () => { const s = conCuentas && C.sesion(); return s ? s.user.id : 'local'; };
const claveEntrega = (id, c, act) => `entrega-${duenoEntrega()}-${id}-${c.id}` + (act && act.inicio ? `-${act.id}` : '');
function pruebasEntrega(resultados) {
  const rs = Array.isArray(resultados) ? resultados : [];
  if (rs.length && rs.every(x => x && Array.isArray(x.entradas))) return listaPruebas(rs);
  return h('ul', { class: 'pruebas' }, ...rs.map((x, k) => h('li', { class: 'prueba ' + (x && x.ok ? 'si' : 'no') }, (x && x.ok ? '✓ ' : '✗ ') + `Prueba ${k + 1}`)));
}
function compruebaEntrega(codigo) {
  const id = entrega.id, d = P.d, e = NV.estado(d, id); if (!e || !e.requisitos || entrega.comprobando) return;
  if (!codigo.trim()) { aviso('Escribe tu programa primero.'); return; }
  const paso = e.requisitos.entrega.pasos, c = NV.consigna(d, id);
  const fin = r => {
    entrega.comprobando = false;
    if (P.d !== d || entrega.id !== id) return;   // cambió la cuenta o la entrega mientras se corregía
    if (!r) { aviso('Ese paso ya no es el siguiente. Recargo la entrega.'); entrega.res = null; if (vista === 'entrega') PINTA.entrega(); return; }
    entrega.res = { ok: r.ok, resultados: r.resultados, paso };
    if (r.ok) {
      P.cambio(); avisaNivel(id, r.puntos || 0);
      const hechos = NV.estado(d, id).requisitos ? NV.estado(d, id).requisitos.entrega.pasos : paso + 1;
      aviso(c && hechos >= c.pasos.length ? `Entrega completa: «${c.titulo}».` : `Paso ${paso + 1} aprobado. Sigue con el ${paso + 2}.`, 4000);
    }
    if (vista === 'entrega') PINTA.entrega();
  };
  let r = null; try { r = NV.entrega(d, id, paso, codigo); } catch (err) { r = null; }
  if (r && typeof r.then === 'function') {
    entrega.comprobando = true; PINTA.entrega();
    r.then(fin, () => { entrega.comprobando = false; aviso('No se pudo ejecutar tu programa. Revisa la conexión y vuelve a intentarlo.', 5000); if (vista === 'entrega') PINTA.entrega(); });
    return;
  }
  fin(r);
}
PINTA.entrega = () => {
  const el = $('#v-entrega'); el.textContent = '';
  const id = entrega.id, cat = CATALOGO_RUTAS.find(x => x.id === id), e = cat && NV.estado(P.d, id);
  const volver = h('button', { type: 'button', class: 'btn plano chico', onclick: () => ir('perfil') }, '← Tu perfil');
  if (!e || !e.requisitos) {
    el.append(h('div', { class: 'columna' }, volver, h('h1', null, 'Entrega del nivel'),
      h('p', { class: 'tenue' }, cat && e ? `No hay ninguna entrega pendiente en ${cat.nombre}.` : 'Elige la entrega desde tu perfil, en «Tus niveles por lenguaje».')));
    return;
  }
  const c = NV.consigna(P.d, id), total = c ? c.pasos.length : 0, hechos = Math.min(e.requisitos.entrega.pasos, total);
  const act = (c.actividades || [])[hechos] || null, propio = !!(act && act.inicio);
  const lang = cat.motor, k = claveEntrega(id, c, act);
  const pasos = h('ol', { class: 'pasos-entrega' }, ...c.pasos.map((t, i) => h('li', { class: i < hechos ? 'hecho' : i === hechos ? 'actual' : '', 'aria-current': i === hechos ? 'step' : null },
    h('span', { class: 'marca-requisito', 'aria-hidden': 'true' }, i < hechos ? '✓' : String(i + 1)),
    h('span', null, h('b', null, `Paso ${i + 1}`), h('span', { class: 'sr-only' }, i < hechos ? ' (aprobado)' : i === hechos ? ' (el que toca)' : ' (después)'), ': ', t))));
  const cab = h('div', { class: 'pila' }, volver,
    h('h1', { class: 'fila' }, U.marcaLang(lang), `Entrega del nivel ${e.siguiente.nivel} de ${cat.nombre}`),
    h('p', null, h('b', null, c.titulo), `. Un proyecto en ${total} pasos: cada paso amplía el programa del anterior y se comprueba con varios datos.`));
  const col = h('div', { class: 'columna' }, cab, h('section', { class: 'tarjeta', 'aria-labelledby': 't-pasos-entrega' }, h('h2', { id: 't-pasos-entrega' }, `Pasos: ${hechos} de ${total}`), pasos));
  if (hechos >= total) {
    col.append(h('div', { class: 'respuesta si', role: 'status' }, h('h3', null, 'Entrega completa'),
      h('p', null, `Aprobaste los ${total} pasos de «${c.titulo}». Cuenta para el nivel ${e.siguiente.nivel} de ${cat.nombre}.`),
      h('div', { class: 'fila' }, h('button', { class: 'btn primario', onclick: () => ir('perfil') }, 'Ver lo que falta en tu perfil'))));
    el.append(col); return;
  }
  const res = entrega.res && entrega.res.paso === hechos - (entrega.res.ok ? 1 : 0) ? entrega.res : null;
  let codigo = ls.get(k, null); if (codigo === null) codigo = propio ? act.inicio : '';
  const hoja = U.hojaPapel({ id: 'hoja-entrega', etiqueta: `Tu programa en ${cat.nombre}, paso ${hechos + 1}`, valor: codigo, lang, filas: 14, bloqueada: entrega.comprobando,
    alCambiar: v => { codigo = v; ls.set(k, v); }, alComprobar: () => compruebaEntrega(codigo) });
  col.append(h('section', { class: 'tarjeta pila', 'aria-labelledby': 't-paso-entrega' },
    h('h2', { id: 't-paso-entrega' }, `Paso ${hechos + 1} de ${total}`), h('p', { class: 'enunciado' }, c.pasos[hechos]),
    h('p', { class: 'tenue', style: 'font-size:13px' }, (propio ? 'Este paso trae su propio programa: ya está en el editor para que lo repares o lo completes. ' : hechos ? 'Parte de tu programa del paso anterior: ya está en el editor. ' : '') + 'Se guarda solo mientras escribes.' + (PISTA_HOJA[lang] || '')),
    hoja,
    h('div', { class: 'fila' }, h('button', { class: 'btn primario', id: 'comprobar-entrega', disabled: entrega.comprobando || null, 'aria-busy': entrega.comprobando ? 'true' : null, onclick: () => compruebaEntrega(codigo) },
      entrega.comprobando ? 'Comprobando…' : `Comprobar el paso ${hechos + 1}`), h('span', { class: 'atajos' }, 'Ctrl+Enter comprueba'))));
  if (res) col.append(h('div', { class: 'respuesta ' + (res.ok ? 'si' : 'no'), role: 'status', id: 'resultado-entrega' },
    h('h3', null, res.ok ? `Paso ${res.paso + 1} aprobado` : `El paso ${res.paso + 1} todavía no funciona`), pruebasEntrega(res.resultados)));
  el.append(col);
};
/* ── La práctica de los niveles 6 a 13 (N.niveles.practicaAvanzada): grupos con tareas de escribir y preguntas de leer ──
   Cada grupo pendiente del perfil abre aquí. Una tarea se corrige ejecutándola con todas sus pruebas; una pregunta
   tiene la semilla del día y, si se falla, queda bloqueada hasta mañana. Al fallar no se enseña la respuesta: al día
   siguiente vuelve otra versión (o la misma decisión con las opciones en otro orden) y no basta con recordarla. */
const avz = { id: ls.get('avanzada-ruta', null), grupo: ls.get('avanzada-grupo', null), item: null, res: null, elegida: null };
function abrirAvanzada(id, grupo) {
  Object.assign(avz, { id, grupo: grupo || null, item: null, res: null, elegida: null });
  ls.set('avanzada-ruta', id); ls.set('avanzada-grupo', avz.grupo); ir('avanzada');
}
const claveAvanzada = (id, tarea) => `avanzada-${duenoEntrega()}-${id}-${tarea}`;
const fechaAvanzada = dia => { try { return new Date(dia + 'T12:00:00').toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' }); } catch (e) { return dia; } };
function abreItemAvanzada(item) { avz.item = item; avz.res = null; avz.elegida = null; PINTA.avanzada(); window.scrollTo(0, 0); }
function compruebaTareaAvanzada(t, codigo) {
  const id = avz.id, cat = CATALOGO_RUTAS.find(x => x.id === id), d = P.d;
  if (!codigo.trim()) { aviso('Escribe tu programa primero.'); return; }
  let r = null; try { r = NV.registraPractica(d, id, avz.grupo, { tipo: 'tarea-avanzada', id: t.id, lang: cat.motor, codigo }); } catch (e) { r = null; }
  if (!r) { aviso('Esa tarea ya no es de tu nivel. Vuelvo a cargar la práctica.'); avz.item = null; PINTA.avanzada(); return; }
  /* el núcleo solo dice si pasa: para enseñar qué datos fallan, se vuelve a correr con el mismo corrector */
  let resultados = [];
  if (!r.ok) { const A = window.Avanzado, plan = A && A.planNivel(NV.estado(d, id).siguiente.nivel), tarea = plan && plan.grupos.flatMap(g => g.tareas).find(x => x.id === t.id);
    try { resultados = tarea ? A.corrigeNivel(tarea, codigo, cat.motor, M).resultados : []; } catch (e) { resultados = []; } }
  P.cambio(); avisaNivel(id, r.puntos || 0);
  avz.res = { tarea: t.id, ok: r.ok, resultados };
  PINTA.avanzada();
}
function respondeAvanzada(q, k) {
  const id = avz.id, cat = CATALOGO_RUTAS.find(x => x.id === id);
  if (avz.res || q.hecho || q.bloqueadaHasta) return;
  let r = null; try { r = NV.registraPractica(P.d, id, avz.grupo, { tipo: 'lectura-avanzada', id: q.id, lang: cat.motor, semilla: q.semilla, opcion: k }); } catch (e) { r = null; }
  if (!r) { aviso('Esa pregunta cambió (empezó otro día). Te pongo la de hoy.'); avz.item = { tipo: 'pregunta', id: q.id }; avz.res = null; PINTA.avanzada(); return; }
  avz.elegida = k; avz.res = { pregunta: q.id, ok: r.ok, bloqueadaHasta: r.bloqueadaHasta || null };
  P.cambio(); avisaNivel(id, r.puntos || 0);
  PINTA.avanzada();
}
PINTA.avanzada = () => {
  const el = $('#v-avanzada'); el.textContent = '';
  const id = avz.id, cat = CATALOGO_RUTAS.find(x => x.id === id), e = cat && NV.estado(P.d, id);
  const volver = h('button', { type: 'button', class: 'btn plano chico', onclick: () => ir('perfil') }, '← Tu perfil');
  let grupos = []; try { grupos = e ? NV.practicaAvanzada(P.d, id) : []; } catch (err) { grupos = []; }
  if (!grupos.length) {
    const msj = !cat || !e ? 'Elige qué practicar desde tu perfil, en «Tus niveles por lenguaje».'
      : !e.siguiente ? `Llegaste al nivel más alto de ${cat.nombre}: ya no queda práctica del nivel.`
      : e.siguiente.nivel <= 5 ? `No hay práctica avanzada pendiente en ${cat.nombre}: se abre al llegar al nivel 5.`
      : `La práctica del nivel ${e.siguiente.nivel} de ${cat.nombre} todavía no está disponible.`;
    el.append(h('div', { class: 'columna' }, volver, h('h1', null, 'Práctica del nivel'), h('p', { class: 'tenue' }, msj)));
    return;
  }
  /* un nivel con un solo grupo (del 8 al 13, «Justifica tus decisiones») abre ese grupo sin pasar por la portada */
  const n = e.siguiente.nivel, lang = cat.motor, g = grupos.find(x => x.id === avz.grupo) || (grupos.length === 1 ? grupos[0] : null);
  if (g && avz.grupo !== g.id) { avz.grupo = g.id; ls.set('avanzada-grupo', g.id); }
  const hechosDe = x => x.tareas.filter(t => t.hecho).length + x.preguntas.filter(q => q.hecho).length, totalDe = x => x.tareas.length + x.preguntas.length;
  const nav = h('div', { class: 'fila' }, volver);
  const cab = h('div', { class: 'pila' }, nav,
    h('h1', { class: 'fila' }, U.marcaLang(lang), g ? g.titulo : `Práctica del nivel ${n} de ${cat.nombre}`),
    h('p', null, g ? `Para el nivel ${n} · ${e.siguiente.nombre} de ${cat.nombre}. Cada ejercicio hecho cuenta una vez.`
      : `${e.siguiente.descripcion} Demuéstralo en cada grupo: las tareas se comprueban ejecutándolas y las preguntas cambian cada día.`));
  const col = h('div', { class: 'columna' }, cab);
  if (!g) {   // la portada: todos los grupos del nivel, con lo hecho
    col.append(h('ul', { class: 'grupos-avanzados' }, ...grupos.map(x => { const hechos = hechosDe(x), total = totalDe(x), listo = hechos >= total;
      return h('li', null, h('button', { type: 'button', class: 'tarjeta acceso item-av' + (listo ? ' hecho' : ''), onclick: () => { avz.grupo = x.id; ls.set('avanzada-grupo', x.id); avz.item = null; avz.res = null; PINTA.avanzada(); window.scrollTo(0, 0); } },
        h('b', null, (listo ? '✓ ' : '') + x.titulo), h('span', { class: 'tenue' }, `${hechos} de ${total} hechos` + (x.tareas.length ? ` · ${x.tareas.length} para escribir y ${x.preguntas.length} para leer` : ` · ${x.preguntas.length === 1 ? '1 pregunta' : `${x.preguntas.length} preguntas`}`))));
    })));
    el.append(col); return;
  }
  const aGrupos = h('button', { type: 'button', class: 'btn plano chico', onclick: () => { avz.grupo = null; ls.set('avanzada-grupo', null); avz.item = null; avz.res = null; PINTA.avanzada(); } }, `Todos los grupos del nivel ${n}`);
  if (grupos.length > 1) nav.append(aGrupos);
  const lista = h('ol', { class: 'pasos-entrega items-avanzados' },
    ...g.tareas.map((t, k) => h('li', { class: t.hecho ? 'hecho' : '' }, h('span', { class: 'marca-requisito', 'aria-hidden': 'true' }, t.hecho ? '✓' : '○'),
      h('button', { type: 'button', class: 'btn plano item-avanzado', 'aria-pressed': String(!!(avz.item && avz.item.id === t.id)), onclick: () => abreItemAvanzada({ tipo: 'tarea', id: t.id }) },
        h('span', null, h('b', null, `Escribir ${k + 1}`), h('span', { class: 'sr-only' }, t.hecho ? ' (hecho)' : ' (falta)'), ': ', t.enunciado.split('\n')[0].slice(0, 90) + (t.enunciado.length > 90 ? '…' : ''))))),
    ...g.preguntas.map((q, k) => h('li', { class: q.hecho ? 'hecho' : '' }, h('span', { class: 'marca-requisito', 'aria-hidden': 'true' }, q.hecho ? '✓' : '○'),
      h('button', { type: 'button', class: 'btn plano item-avanzado', 'aria-pressed': String(!!(avz.item && avz.item.id === q.id)), onclick: () => abreItemAvanzada({ tipo: 'pregunta', id: q.id }) },
        h('span', null, h('b', null, g.tareas.length ? 'Leer código' : `Pregunta ${k + 1}`), h('span', { class: 'sr-only' }, q.hecho ? ' (hecha)' : ' (falta)'),
          q.hecho ? '' : q.bloqueadaHasta ? ` · vuelve el ${fechaAvanzada(q.bloqueadaHasta)}` : '')))));
  col.append(h('section', { class: 'tarjeta', 'aria-labelledby': 't-items-av' }, h('h2', { id: 't-items-av' }, `Hechos: ${hechosDe(g)} de ${totalDe(g)}`), lista));
  const it = avz.item, t = it && it.tipo === 'tarea' && g.tareas.find(x => x.id === it.id), q = it && it.tipo === 'pregunta' && g.preguntas.find(x => x.id === it.id);
  if (t) {
    const k = claveAvanzada(id, t.id), res = avz.res && avz.res.tarea === t.id ? avz.res : null;
    let codigo = ls.get(k, null) || '';
    const hoja = U.hojaPapel({ id: 'hoja-avanzada', etiqueta: `Tu programa en ${cat.nombre}`, valor: codigo, lang, filas: 14,
      alCambiar: v => { codigo = v; ls.set(k, v); }, alComprobar: () => compruebaTareaAvanzada(t, codigo) });
    col.append(h('section', { class: 'tarjeta pila', 'aria-labelledby': 't-tarea-av' },
      h('h2', { id: 't-tarea-av' }, t.hecho ? 'Escríbelo tú · hecha ✓' : 'Escríbelo tú'), h('p', { class: 'enunciado', style: 'white-space:pre-line' }, t.enunciado),
      h('p', { class: 'tenue', style: 'font-size:13px' }, 'Se comprueba con muchos datos, también algunos que no ves. Se guarda solo mientras escribes.' + (lang === 'cpp' ? ' En C++ escribe el programa entero, con su main.' : '')),
      hoja, h('div', { class: 'fila' }, h('button', { class: 'btn primario', id: 'comprobar-avanzada', onclick: () => compruebaTareaAvanzada(t, codigo) }, 'Comprobar'), h('span', { class: 'atajos' }, 'Ctrl+Enter comprueba'))));
    if (res) col.append(h('div', { class: 'respuesta ' + (res.ok ? 'si' : 'no'), role: 'status', id: 'resultado-avanzada' },
      h('h3', null, res.ok ? 'Funciona: pasa todas las pruebas' : 'Todavía no funciona'), res.ok ? h('p', null, 'Cuenta para tu nivel una sola vez.') : pruebasEntrega(res.resultados)));
  } else if (q) {
    let p = null; try { p = NV.preguntaAvanzada(id, n, q.id, q.semilla); } catch (err) { p = null; }
    const res = avz.res && avz.res.pregunta === q.id ? avz.res : null, cerrada = !!(res || q.hecho || q.bloqueadaHasta);
    const sec = h('section', { class: 'tarjeta reto pila', 'aria-labelledby': 't-pregunta-av' });
    if (!p) sec.append(h('h2', { id: 't-pregunta-av' }, 'Pregunta'), h('p', { class: 'tenue' }, 'Esta pregunta no se pudo preparar. Prueba con otra.'));
    else {
      sec.append(...[h('h2', { id: 't-pregunta-av' }, p.pregunta ? 'Lee y elige' : '¿Qué muestra este programa?'), p.pregunta ? h('p', { class: 'enunciado' }, p.pregunta) : null,
        p.entradas && p.entradas.length ? h('p', { class: 'fila' }, h('span', { class: 'tenue' }, 'El usuario escribe:'), ...p.entradas.map(x => h('span', { class: 'insignia ai mono' }, x))) : null,
        p.codigo ? bloqueCodigo(p.codigo, lang) : null].filter(Boolean));   // append de DOM escribiría «null»
      if (q.hecho && !res) sec.append(h('div', { class: 'respuesta si', role: 'status' }, h('h3', null, 'Ya la resolviste'), h('p', null, 'Cuenta para tu nivel. Sigue con lo que falta del grupo.')));
      else if (q.bloqueadaHasta && !res) sec.append(h('div', { class: 'respuesta no', role: 'status' }, h('h3', null, 'Esta vuelve mañana'), h('p', null, `Ya la fallaste hoy. El ${fechaAvanzada(q.bloqueadaHasta)} te sale otra versión.`)));
      else {
        const usaCodigo = p.opciones.some(o => String(o).split('\n').length > 1);
        sec.append(h('div', { class: 'opciones una', role: 'group', 'aria-label': 'Opciones' }, ...p.opciones.map((o, k) => {
          const b = h('button', { class: 'opcion', type: 'button', disabled: cerrada || null, 'aria-pressed': String(avz.elegida === k), onclick: () => respondeAvanzada(q, k) },
            h('span', { class: 'letra', 'aria-hidden': 'true' }, String(k + 1)), usaCodigo ? h('pre', null, o === '' ? '(no muestra nada)' : o) : h('span', { class: 'texto-opcion' }, o === '' ? '(no muestra nada)' : o));
          if (res && k === avz.elegida) b.classList.add(res.ok ? 'correcta' : 'fallada');   // al fallar no se marca la buena
          return b;
        })));
        if (res) sec.append(h('div', { class: 'respuesta ' + (res.ok ? 'si' : 'no'), role: 'status', id: 'resultado-avanzada' },
          h('h3', null, res.ok ? 'Correcto' : 'No era esa'),
          h('p', null, res.ok ? 'Cuenta para tu nivel.' : `No te decimos cuál era: el ${fechaAvanzada(res.bloqueadaHasta)} te sale otra versión. Mientras tanto, repasa el tema en Estudio.`)));
      }
    }
    col.append(sec);
  }
  el.append(col);
};
/* ── Las insignias de las herramientas (N.niveles.acreditaInsignia): HTML, CSS y PSeInt ──
   HTML: una página con sus regiones y un formulario accesible. CSS: una composición que a 360 px tiene una columna
   y a 1024 px dos, sin salirse por la derecha; se mide en un marco aislado y sin scripts, así que la página no puede
   dar sus propias medidas. PSeInt: cinco programas. El código es de cada cuenta, como el borrador de la entrega. */
const NOMBRE_INSIGNIA = { html: 'HTML', css: 'CSS', pseint: 'PSeInt' };
const ENTREGA_INSIGNIA = { html: 'pagina-html', css: 'composicion-css', pseint: 'programas-pseint' };
const PARTES_PSEINT = { entradas: 'Datos de entrada', decisiones: 'Decisiones', bucles: 'Bucles', funciones: 'Funciones', arreglos: 'Arreglos' };
const INICIO_INSIGNIA = {
  html: '<!doctype html>\n<html lang="es">\n<head>\n  <meta charset="utf-8">\n  <title>Mi página</title>\n</head>\n<body>\n\n</body>\n</html>\n',
  css: '<!doctype html>\n<html lang="es">\n<head>\n  <meta charset="utf-8">\n  <title>Mis tarjetas</title>\n  <style>\n    main { }\n  </style>\n</head>\n<body>\n  <main>\n    <article><h2>Uno</h2><p>La primera tarjeta.</p></article>\n    <article><h2>Dos</h2><p>La segunda tarjeta.</p></article>\n  </main>\n</body>\n</html>\n',
  pseint: 'Algoritmo MiPrograma\n    \nFinAlgoritmo\n'
};
const insignia = { id: ls.get('insignia-id', null), parte: 0, res: null, resParte: null, comprobando: false, ancho: 360 };
function abrirInsignia(id) { Object.assign(insignia, { id, parte: 0, res: null, resParte: null, comprobando: false }); ls.set('insignia-id', id); ir('insignia'); }
const claveInsignia = (id, parte) => `insignia-${duenoEntrega()}-${id}` + (parte ? '-' + parte : '');
const codigoInsignia = (id, parte) => { const v = ls.get(claveInsignia(id, parte), null); return typeof v === 'string' ? v : INICIO_INSIGNIA[id]; };
/* Monta la página en un marco del ancho pedido, sin scripts (sandbox sin allow-scripts), y la mide: cuántas columnas
   forman los hijos de <main> (cuántas posiciones distintas tienen a la izquierda) y si algo se sale por la derecha.
   Lo que queda dentro de una caja con su propio desplazamiento (overflow) no cuenta: no saca la página de la pantalla. */
/* La página sin sus scripts ni sus atributos on…: en el marco aislado no se ejecutarían, y así el navegador no avisa */
function sinScripts(html) {
  const doc = new DOMParser().parseFromString(String(html), 'text/html');
  doc.querySelectorAll('script').forEach(x => x.remove());
  doc.querySelectorAll('*').forEach(x => { for (const a of [...x.attributes]) if (/^on/i.test(a.name)) x.removeAttribute(a.name); });
  return (doc.doctype ? '<!doctype html>' : '') + doc.documentElement.outerHTML;
}
function midePagina(html, ancho) {
  return new Promise(resuelve => {
    const f = h('iframe', { sandbox: 'allow-same-origin', title: `Medición de la página a ${ancho} px`, 'aria-hidden': 'true', tabindex: '-1',
      style: `position:fixed;left:-20000px;top:0;width:${ancho}px;height:800px;border:0;visibility:hidden;pointer-events:none` });
    let hecho = false, t = 0;
    const fin = r => { if (hecho) return; hecho = true; clearTimeout(t); f.remove(); resuelve(r); };
    t = setTimeout(() => fin(null), 8000);
    f.addEventListener('load', () => {
      try {
        const doc = f.contentDocument, win = f.contentWindow, raizDoc = doc.documentElement, vw = raizDoc.clientWidth;
        const caja = el => el.getBoundingClientRect(), visible = el => { const r = caja(el); return r.width > 0 && r.height > 0; };
        const main = doc.querySelector('main'), hijos = main ? [...main.children].filter(visible) : [];
        const columnas = hijos.length >= 2 ? new Set(hijos.map(x => Math.round(caja(x).left))).size : hijos.length;
        const recortado = el => { for (let x = el.parentElement; x && x !== doc.body && x !== raizDoc; x = x.parentElement) if (win.getComputedStyle(x).overflowX !== 'visible') return true; return false; };
        const sale = doc.body ? [...doc.body.querySelectorAll('*')].slice(0, 3000).some(el => { const r = caja(el); return r.width > 0 && r.right > vw + 1 && !recortado(el); }) : false;
        fin({ columnas, hijos: hijos.length, desborda: raizDoc.scrollWidth > vw + 1 || sale });
      } catch (e) { fin(null); }
    });
    f.srcdoc = sinScripts(html); document.body.append(f);
  });
}
const herramientaElegida = id => !!NOMBRE_INSIGNIA[id] && ((P.d.niveles || {}).herramientas || []).includes(id);
const insigniaConseguida = id => !!((P.d.niveles || {}).insignias || {})[id];
function correPseint(regla) {
  const c = NV.consignaPseint(regla), t = c && W.porId[c.id]; if (!t) return null;
  try { return W.corrige(codigoInsignia('pseint', regla), 'ps', t.pruebas, D); } catch (e) { return null; }
}
async function compruebaInsignia() {
  const id = insignia.id, d = P.d; if (insignia.comprobando || !herramientaElegida(id) || insigniaConseguida(id)) return;
  insignia.comprobando = true; insignia.res = null; insignia.resParte = null; PINTA.insignia();
  let res = null, ok = false;
  try {
    if (id === 'html') {
      const codigo = codigoInsignia('html'), CW = window.ComprobarWeb;
      const partes = await Promise.all(['html-regiones', 'html-correo'].map(x => CW.ejercicio(window.Web.ejercicios.find(e => e.id === x), codigo)));
      res = { checks: partes.flatMap(r => r.resultados) };
      if (partes.every(r => r.ok)) ok = await NV.acreditaInsignia(d, 'html', ENTREGA_INSIGNIA.html, () => codigo);
    } else if (id === 'css') {
      const codigo = codigoInsignia('css'), e = await midePagina(codigo, 360), a = await midePagina(codigo, 1024);
      const cols = m => !m ? 'No se pudo medir la página.' : m.hijos < 2 ? `Dentro de <main> hay ${m.hijos === 1 ? 'una tarjeta' : 'ninguna tarjeta'}: pon al menos dos.` : (m.columnas === 1 ? 'Se ve una columna.' : `Se ven ${m.columnas} columnas.`);
      res = { checks: [
        { ok: !!e && e.hijos >= 2 && e.columnas === 1, que: 'En un celular (360 px), las tarjetas van en una columna', detalle: cols(e) },
        { ok: !!e && e.desborda === false, que: 'En un celular (360 px), nada se sale por la derecha', detalle: e ? 'Algo es más ancho que la pantalla.' : 'No se pudo medir la página.' },
        { ok: !!a && a.hijos >= 2 && a.columnas === 2, que: 'En un computador (1024 px), las tarjetas van en dos columnas', detalle: cols(a) },
        { ok: !!a && a.desborda === false, que: 'En un computador (1024 px), nada se sale por la derecha', detalle: a ? 'Algo es más ancho que la pantalla.' : 'No se pudo medir la página.' }] };
      if (res.checks.every(x => x.ok)) ok = await NV.acreditaInsignia(d, 'css', ENTREGA_INSIGNIA.css, (regla, entrega, ancho) => midePagina(codigo, ancho));
    } else {
      const reglas = NV.reglasInsignias().pseint;
      res = { checks: reglas.map(r => { const x = correPseint(r); return { ok: !!(x && x.ok), que: `${PARTES_PSEINT[r] || r}: ${NV.consignaPseint(r).enunciado}`, detalle: x && x.vacio ? 'Todavía no lo has escrito.' : 'Todavía no pasa sus pruebas.' }; }) };
      if (res.checks.every(x => x.ok)) ok = await NV.acreditaInsignia(d, 'pseint', ENTREGA_INSIGNIA.pseint, regla => codigoInsignia('pseint', regla));
    }
  } catch (err) { res = null; }
  insignia.comprobando = false;
  if (P.d !== d || insignia.id !== id) return;   // cambió la cuenta o la insignia mientras se comprobaba
  insignia.res = res || { checks: [], error: true };
  if (ok) { P.cambio(); aviso(`¡Conseguiste la insignia de ${NOMBRE_INSIGNIA[id]}!`, 5000); }
  if (vista === 'insignia') PINTA.insignia();
}
function vistaPreviaInsignia(id, codigo) {
  const marco = h('iframe', { class: 'vista-ejemplo vista-insignia', id: 'vista-insignia', title: 'Así se ve tu página', sandbox: '', referrerpolicy: 'no-referrer' });
  const pon = v => { marco.srcdoc = sinScripts(v); };
  if (id === 'css') marco.style.width = insignia.ancho + 'px';
  pon(codigo);
  const anchos = id === 'css' ? h('div', { class: 'fila', role: 'group', 'aria-label': 'Ancho de la vista previa' }, ...[[360, 'Celular (360 px)'], [1024, 'Computador (1024 px)']].map(([w, t]) =>
    h('button', { type: 'button', class: 'btn chico' + (insignia.ancho === w ? ' primario' : ''), 'aria-pressed': String(insignia.ancho === w), onclick: ev => {
      insignia.ancho = w; marco.style.width = w + 'px';
      ev.currentTarget.parentNode.querySelectorAll('button').forEach(b => { const si = b === ev.currentTarget; b.setAttribute('aria-pressed', String(si)); b.classList.toggle('primario', si); });
    } }, t))) : null;
  return { el: h('div', { class: 'pila' }, h('span', { class: 'etiqueta' }, 'Así se ve'), anchos, h('div', { class: 'marco-insignia', tabindex: '0', role: 'region', 'aria-label': 'Vista previa de tu página (se desplaza a los lados)' }, marco)), pon };
}
function checksInsignia(res) {
  if (res.error) return h('p', null, 'No se pudo comprobar. Vuelve a intentarlo.');
  if (res.checks.every(x => x.ok)) return h('p', null, 'Todo lo de la lista se cumple, pero la insignia no se pudo guardar. Vuelve a comprobarla.');
  return h('ul', { class: 'checks' }, ...res.checks.map(x => h('li', { class: x.ok ? 'si' : '' }, (x.ok ? '✓ ' : '○ ') + x.que, !x.ok && x.detalle ? h('small', { class: 'tenue', style: 'display:block' }, x.detalle) : null)));
}
PINTA.insignia = () => {
  const el = $('#v-insignia'); el.textContent = '';
  const id = insignia.id, nombre = NOMBRE_INSIGNIA[id], cat = CATALOGO_RUTAS.find(x => x.id === id);
  const volver = h('button', { type: 'button', class: 'btn plano chico', onclick: () => ir('perfil') }, '← Tu perfil');
  if (!nombre || !cat || !herramientaElegida(id)) {
    el.append(h('div', { class: 'columna' }, volver, h('h1', null, 'Insignias'),
      h('p', { class: 'tenue' }, nombre ? `${nombre} no está entre tus herramientas. Elígela en «Ajustes y cuenta» para conseguir su insignia.` : 'Elige la insignia desde tu perfil, en «Tus herramientas».')));
    return;
  }
  const col = h('div', { class: 'columna' }, h('div', { class: 'pila' }, volver, h('h1', { class: 'fila' }, U.marcaLang(cat.motor), `Insignia de ${nombre}`),
    h('p', null, {
      html: 'Escribe una sola página que tenga sus regiones (una cabecera con un menú de enlaces, el contenido principal con un único título h1 y un pie) y un formulario con un campo de correo accesible.',
      css: 'Escribe una página con al menos dos tarjetas dentro de <main>. Con CSS, en un celular (360 px de ancho) deben ir una debajo de otra, en una columna; en un computador (1024 px), en dos columnas. En ningún ancho puede salirse nada por la derecha.',
      pseint: 'Escribe cinco programas en PSeInt, uno por cada parte. Cada uno se comprueba con varios datos distintos.'
    }[id])));
  if (insigniaConseguida(id)) {
    col.append(h('div', { class: 'respuesta si', role: 'status' }, h('h2', null, `Insignia de ${nombre} conseguida`),
      h('p', null, 'Queda en tu perfil. Las herramientas no suben tus niveles: demuestran lo que sabes hacer.'),
      h('div', { class: 'fila' }, h('button', { class: 'btn primario', onclick: () => ir('perfil') }, 'Volver a tu perfil'))));
    el.append(col); return;
  }
  const ocupado = insignia.comprobando;
  const boton = h('button', { class: 'btn primario', id: 'comprobar-insignia', disabled: ocupado || null, 'aria-busy': ocupado ? 'true' : null, onclick: () => compruebaInsignia() },
    ocupado ? 'Comprobando…' : 'Comprobar y pedir la insignia');
  if (id === 'pseint') {
    const reglas = NV.reglasInsignias().pseint, i = Math.min(insignia.parte, reglas.length - 1), regla = reglas[i], c = NV.consignaPseint(regla);
    const estados = reglas.map(r => { const x = correPseint(r); return !!(x && x.ok); });
    const partes = h('ol', { class: 'pasos-entrega' }, ...reglas.map((r, k) => h('li', { class: estados[k] ? 'hecho' : k === i ? 'actual' : '', 'aria-current': k === i ? 'step' : null },
      h('span', { class: 'marca-requisito', 'aria-hidden': 'true' }, estados[k] ? '✓' : String(k + 1)),
      h('button', { type: 'button', class: 'btn chico plano', onclick: () => { insignia.parte = k; insignia.resParte = null; PINTA.insignia(); } },
        `${PARTES_PSEINT[r] || r}${estados[k] ? ' (funciona)' : ''}`))));
    let codigo = codigoInsignia('pseint', regla);
    const comprobarParte = () => {
      ls.set(claveInsignia('pseint', regla), codigo);
      const x = correPseint(regla); insignia.resParte = { parte: i, ok: !!(x && x.ok), vacio: !!(x && x.vacio), resultados: x ? x.resultados : [] }; PINTA.insignia();
    };
    const hoja = U.hojaPapel({ id: 'hoja-insignia', etiqueta: `Tu programa en PSeInt: ${PARTES_PSEINT[regla]}`, valor: codigo, lang: 'ps', filas: 12, bloqueada: ocupado,
      alCambiar: v => { codigo = v; ls.set(claveInsignia('pseint', regla), v); }, alComprobar: comprobarParte });
    const rp = insignia.resParte && insignia.resParte.parte === i ? insignia.resParte : null;
    col.append(h('section', { class: 'tarjeta', 'aria-labelledby': 't-partes-insignia' }, h('h2', { id: 't-partes-insignia' }, `Programas que funcionan: ${estados.filter(Boolean).length} de ${reglas.length}`), partes),
      h('section', { class: 'tarjeta pila', 'aria-labelledby': 't-parte-insignia' },
        h('h2', { id: 't-parte-insignia' }, `${i + 1}. ${PARTES_PSEINT[regla]}`), h('p', { class: 'enunciado' }, c.enunciado),
        h('p', { class: 'tenue', style: 'font-size:13px' }, 'Se guarda solo mientras escribes.'), hoja,
        h('div', { class: 'fila' }, h('button', { class: 'btn', id: 'comprobar-parte', disabled: ocupado || null, onclick: comprobarParte }, 'Comprobar este programa'), h('span', { class: 'atajos' }, 'Ctrl+Enter comprueba')),
        rp ? h('div', { class: 'respuesta ' + (rp.ok ? 'si' : 'no'), role: 'status', id: 'resultado-parte' }, h('h3', null, rp.ok ? 'Este programa funciona' : rp.vacio ? 'Escribe tu programa primero' : 'Este programa todavía no funciona'),
          rp.resultados.length ? U.listaPruebas(rp.resultados) : null) : null),
      h('div', { class: 'fila' }, boton, h('span', { class: 'tenue', style: 'font-size:13px' }, 'Se comprueban los cinco programas.')));
  } else {
    let codigo = codigoInsignia(id);
    const previa = vistaPreviaInsignia(id, codigo);
    const hoja = U.hojaPapel({ id: 'hoja-insignia', etiqueta: `Tu página (${id === 'css' ? 'HTML con su CSS' : 'HTML'})`, valor: codigo, lang: 'html', filas: 16, bloqueada: ocupado,
      alCambiar: v => { codigo = v; ls.set(claveInsignia(id), v); clearTimeout(vistaPreviaInsignia.t); vistaPreviaInsignia.t = setTimeout(() => previa.pon(codigo), 300); }, alComprobar: () => compruebaInsignia() });
    col.append(h('section', { class: 'tarjeta pila', 'aria-labelledby': 't-pagina-insignia' }, h('h2', { id: 't-pagina-insignia' }, 'Tu página'),
      h('p', { class: 'tenue', style: 'font-size:13px' }, (id === 'css' ? 'Escribe el CSS dentro de <style>. La página se mide sin scripts. ' : '') + 'Se guarda solo mientras escribes.'),
      hoja, previa.el, h('div', { class: 'fila' }, boton, h('span', { class: 'atajos' }, 'Ctrl+Enter comprueba'))));
  }
  if (insignia.res) col.append(h('div', { class: 'respuesta no', role: 'status', id: 'resultado-insignia' },
    h('h3', null, 'Todavía no está'), checksInsignia(insignia.res)));
  el.append(col);
};
/* Paga lo que ya se cumplió del siguiente nivel (Inglés y Habla se acreditan así): tras guardarlos y al abrir el perfil */
function acreditaNiveles() {
  let total = 0;
  for (const id of ((P.d.niveles || {}).lenguajes || [])) { let r = 0; try { r = NV.acredita(P.d, id) || 0; } catch (e) { r = 0; } if (r > 0) { total += r; avisaNivel(id, r); } }
  if (total > 0) P.cambio();
  return total;
}
/* Las rutas elegidas son la fuente de los botones, la mezcla y los repasos. */
function langsMezcla() { return [...LANGS, ...RETOS_WEB].filter(l => asignados().includes(l)); }
function langsRetos() {
  const seleccionados = langsMezcla();
  return seleccionados.includes(P.d.ajustes.lang) ? [P.d.ajustes.lang] : seleccionados;
}
function sincronizaLenguajesRetos() {
  const seleccionados = langsMezcla(), aj = P.d.ajustes;
  if (aj.lang !== 'mezcla' && !seleccionados.includes(aj.lang)) aj.lang = 'mezcla';
  if (practicaFoco && !seleccionados.includes(practicaFoco.lang)) practicaFoco = null;
  if (retoDirigido && retoDirigido.lang && !langsRetos().includes(retoDirigido.lang)) retoDirigido = null;
  if (reto && !(practicaFoco ? [practicaFoco.lang] : langsRetos()).includes(reto.lang)) { reto = null; retoListo = null; }
}

const asignados = () => { const n = P.d.niveles || {}; return [...(n.lenguajes || []), ...(n.herramientas || [])].map(id => (CATALOGO_RUTAS.find(x => x.id === id) || {}).motor).filter(Boolean); };
/* El selector: lenguajes y herramientas por separado; Inglés y Habla van siempre. sel = { lenguajes, herramientas } */
function eligeRutas(sel, alCambiar) {
  const opcion = x => {
    const lista = x.tipo === 'lenguaje' ? sel.lenguajes : sel.herramientas;
    const b = h('button', { type: 'button', class: 'opcion-ruta', 'aria-pressed': String(lista.includes(x.id)), onclick: () => {
      const k = lista.indexOf(x.id); if (k >= 0) lista.splice(k, 1); else lista.push(x.id);
      b.setAttribute('aria-pressed', String(k < 0)); if (alCambiar) alCambiar();
    } }, U.marcaLang(x.motor, 'media'), h('span', { class: 'texto-opcion' }, h('b', null, x.nombre), h('small', null, DESC_RUTA[x.id] + (x.maximo === 1 ? ' Por ahora, nivel 1: su contenido para subir llega pronto.' : ''))));
    return b;
  };
  const grupo = (titulo, ayuda, tipo) => h('fieldset', { class: 'grupo-rutas' }, h('legend', null, titulo), h('p', { class: 'tenue' }, ayuda),
    h('div', { class: 'opciones-ruta' }, ...CATALOGO_RUTAS.filter(x => x.tipo === tipo).map(opcion)));
  return h('div', { class: 'elige-rutas' },
    grupo('Lenguajes', 'Marca los que te asignó tu instructor. Cada uno tiene sus propios niveles.', 'lenguaje'),
    grupo('Herramientas', 'También las que vas a usar. No tienen niveles: dan insignias.', 'herramienta'),
    h('div', { class: 'siempre-rutas' }, h('span', { class: 'etiqueta' }, 'Para todos'),
      h('p', null, h('b', null, 'Inglés'), ' y ', h('b', null, 'Habla'), ' van siempre: el inglés que usan los programadores y cómo explicar tu trabajo como un profesional.')));
}
function guardaSeleccion(sel, error) {
  const v = NV.validaSeleccion(sel);
  if (!v.ok) { error.textContent = 'Marca al menos un lenguaje. Si por ahora solo te asignaron PSeInt, marca también el lenguaje que verás después (pregúntale a tu instructor).'; error.hidden = false; return false; }
  error.hidden = true; NV.selecciona(P.d, v); aplicaSeleccion(v); P.cambio(); return true;
}

/* ───────────── Cómo funciona el Dojo: la guía de cada sección (bienvenida y Plan) ───────────── */
const GUIA_SECCIONES = [
  ['hoy', 'Hoy', 'Tu punto de partida. Eliges cuánto tiempo tienes (5 minutos, 20 o una hora) y el Dojo te arma la práctica. «Siguiente paso» te dice qué toca.'],
  ['estudio', 'Estudio', 'La guía de cada lenguaje, desde cero: capítulos con ejemplos que puedes ejecutar y cambiar, los errores típicos, una chuleta y un diccionario. Aquí no se ganan ni se pierden puntos.'],
  ['ruta', 'Ruta', 'Los temas en orden. Cada uno trae su lección y sus ejercicios, y al dominarlo ganas su cinturón.'],
  ['retos', 'Retos', 'Preguntas de 30 segundos. Cada acierto suma y cada fallo resta; lo que fallas vuelve en el repaso.'],
  ['ingles', 'Inglés', 'El inglés que usan los programadores, por unidades: escuchar, leer, escribir y hablar.'],
  ['habla', 'Habla', 'Cómo habla un profesional: explicar tu código, pedir ayuda y contar tus avances, en español y en inglés.'],
  ['lab', 'Laboratorio', null],
  ['plan', 'Plan', 'Tus lenguajes, tus metas del día, el recordatorio, tu cuenta y los ajustes. Aquí puedes volver a leer esta guía.']
];
function guiaLab() {
  return h('ol', { class: 'pasos guia-lab' },
    h('li', null, h('b', null, 'Elige el lenguaje '), 'en las pestañas de arriba: PSeInt, Python, C++ o HTML. «Proyectos» es para trabajos con varios archivos; ahí también van JavaScript y PHP.'),
    h('li', null, h('b', null, 'Escribe en el editor. '), 'Lo que escribes se guarda solo. Ctrl + / comenta una línea.'),
    h('li', null, h('b', null, 'Pulsa «Ejecutar» '), '(o Ctrl + Enter). El resultado sale en la consola. Si tu programa pide datos, escríbelos en la consola y pulsa Enter. «Detener» lo para si se queda dando vueltas.'),
    h('li', null, h('b', null, '«Paso a paso» '), 'recorre tu programa línea por línea y te muestra cómo cambian las variables. Úsalo cuando el resultado no sea el que esperabas.'),
    h('li', null, h('b', null, 'Si vienes de un ejercicio de la Ruta, '), '«Comprobar el ejercicio» revisa tu solución con varias pruebas y te dice cuál falló.'),
    h('li', null, h('b', null, 'Si algo falla, '), 'la consola te dice en qué línea y qué revisar. Encima de la consola salen avisos de cosas sospechosas, aunque el programa corra.'),
    h('li', null, h('b', null, '«Volver a empezar» '), 'borra lo que escribiste y deja el código inicial. Pide que lo confirmes.'));
}
function guiaDojo() {
  return h('ul', { class: 'guia-secciones' }, ...GUIA_SECCIONES.map(([id, n, texto]) => h('li', { class: 'guia-seccion' + (id === 'lab' ? ' guia-seccion-lab' : '') },
    h('span', { class: 'icono-guia', html: ICONOS[id] }),
    h('div', null, h('b', null, n), texto ? h('p', null, texto) : h('div', null, h('p', null, 'Donde escribes y ejecutas tu código. Así se usa:'), guiaLab())))));
}

/* ───────────── Bienvenida: 1) tus lenguajes y 2) cómo funciona el Dojo ───────────── */
const bienvenida = { paso: 1, sel: { lenguajes: [], herramientas: [] } };
function tarjetaBienvenida() {
  const aj = P.d.ajustes;
  if (bienvenida.paso === 2) return h('section', { class: 'tarjeta bienvenida', 'aria-labelledby': 'bienvenida-t' },
    h('span', { class: 'etiqueta' }, 'Paso 2 de 2'),
    h('h1', { id: 'bienvenida-t', tabindex: '-1' }, 'Así funciona el Dojo'),
    h('p', { class: 'tenue' }, 'Cada sección está en el menú. Cada lenguaje tiene su propio nivel. Para subir de nivel, completa los requisitos de ese lenguaje y aprueba su examen sin ayuda. En Ruta, los cinturones muestran cuántos temas dominas.'),
    guiaDojo(),
    h('div', { class: 'fila' },
      h('button', { class: 'btn', onclick: () => { bienvenida.paso = 1; PINTA.hoy(); $('#bienvenida-t').focus(); } }, 'Atrás'),
      h('button', { class: 'btn primario grande', onclick: () => { P.d.bienvenida = true; bienvenida.paso = 1; P.cambio(); PINTA.hoy(); window.scrollTo(0, 0); aviso('Listo. Cada rato libre, vuelve aquí.'); } }, 'Empezar')));
  const error = h('p', { class: 'error-campo', role: 'alert', hidden: true });
  const chips = (clave, opciones) => h('div', { class: 'chips', role: 'group', 'aria-label': 'Retos al día' }, ...opciones.map(([v, n]) => h('button', { class: 'chip', 'aria-pressed': String(aj[clave] === v), onclick: e => { aj[clave] = v; P.cambio(); e.currentTarget.parentNode.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', String(c === e.currentTarget))); } }, n)));
  return h('section', { class: 'tarjeta bienvenida', 'aria-labelledby': 'bienvenida-t' },
    h('span', { class: 'etiqueta' }, 'Bienvenido al Dojo · paso 1 de 2'),
    h('h1', { id: 'bienvenida-t', tabindex: '-1' }, '¿Qué te asignó tu instructor?'),
    h('p', { class: 'tenue' }, 'El Dojo arma tu práctica con lo que marques. Lo puedes cambiar cuando quieras en Plan.'),
    eligeRutas(bienvenida.sel, () => { error.hidden = true; }),
    h('div', { class: 'ajuste' }, h('span', { class: 'etiqueta' }, 'Retos al día'), chips('meta', [[10, '10'], [20, '20'], [30, '30']])),
    error,
    h('div', { class: 'fila' }, h('button', { class: 'btn primario grande', onclick: () => {
      if (!guardaSeleccion(bienvenida.sel, error)) return;
      bienvenida.paso = 2; PINTA.hoy(); window.scrollTo(0, 0); $('#bienvenida-t').focus();
    } }, 'Seguir')));
}
PINTA.hoy = function () {
  const el = $('#v-hoy'); el.textContent = '';
  if (!P.d.bienvenida) { el.append(h('div', { class: 'columna' }, tarjetaBienvenida())); return; }
  const d = N.leeDia(P.d), meta = P.d.ajustes.meta, metaI = P.d.ajustes.metaIngles, t = temaActual(), et = est(t.id), i = dominados();
  const boton = (tipo, titulo, sub) => h('button', { class: 'btn tiempo', onclick: () => empiezaSesion(tipo) }, h('b', null, titulo), h('small', null, sub));
  const portada = h('div', { class: 'portada' },
    h('span', { class: 'kanji', 'aria-hidden': 'true' }, '道'),
    h('span', { class: 'etiqueta' }, foco ? 'Bloque de foco en marcha' : sesion ? 'Sesión en marcha' : 'Practicar ahora'),
    h('h1', null, foco ? 'Ahora toca escribir código' : sesion ? 'Lo tienes en la barra de arriba' : '¿Cuánto tiempo tienes?'),
    h('p', null, foco ? 'Abre la lección del tema actual (o tu proyecto) y escribe código con calma.' : sesion ? 'Toca Retos, Inglés o Habla en la barra para ir a cada parte. Te aviso cuando acabe el tiempo.' : 'Elige y el Dojo te prepara la práctica. En el bus, en una fila o antes de dormir.'),
    foco ? h('button', { class: 'btn primario grande', onclick: () => abrirTema(t.id) }, 'Abrir la lección')
      : sesion ? h('button', { class: 'btn primario grande', onclick: () => ir('retos') }, 'Seguir practicando')
      : h('div', { class: 'pila' }, h('div', { class: 'tiempos' }, boton('corta', '5 minutos', 'Retos y repasos'), boton('media', '20 minutos', 'Retos, inglés y habla'), boton('larga', '1 hora', 'Lección, laboratorio o proyecto'))));
  const paso = pasoDeHoy();
  const siguiente = h('section', { class: 'tarjeta siguiente', 'aria-labelledby': 'sig-t' },
    h('div', { class: 'entre' }, h('span', { class: 'etiqueta' }, 'Siguiente paso'), h('span', { class: 'insignia ai' }, `Tema ${D.temas.indexOf(t) + 1}: ${t.titulo}`)),
    h('h2', { id: 'sig-t' }, paso.titulo), h('p', { class: 'tenue' }, paso.texto),
    h('div', { class: 'fila' }, h('button', { class: 'btn primario', onclick: () => accionPaso(paso) }, paso.boton)));
  const metrica = (etq, valor, de, barra, pct, nota) => h('div', { class: 'metrica' }, h('span', { class: 'etiqueta' }, etq), h('b', { class: 'num' }, String(valor), h('small', null, de)), h('div', { class: 'barra ' + barra, role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(pct)), 'aria-label': etq }, h('i', { style: `width:${Math.min(100, pct)}%` })), h('small', null, nota));
  const metricas = h('div', { class: 'metricas' },
    metrica('Retos hoy', d.retos, ` / ${meta}`, '', d.retos / meta * 100, d.retos ? `${Math.round(d.aciertos / d.retos * 100)} % de aciertos` : 'Empieza por uno'),
    metrica('Inglés hoy', d.ingles, ` / ${metaI}`, '', d.ingles / metaI * 100, d.ingles ? `${Math.round(d.inglesOk / d.ingles * 100)} % bien` : 'Escuchar y hablar'),
    metrica('Foco hoy', d.foco, ` / ${P.d.ajustes.foco} min`, 'kihada', d.foco / P.d.ajustes.foco * 100, 'Escribir código con calma'),
    metrica('Racha', N.racha(P.d), N.racha(P.d) === 1 ? ' día' : ' días', 'bien', Math.min(100, N.racha(P.d) / 7 * 100), 'Días seguidos practicando'));
  const niv = VPF.nivelesResumen();
  const nivelesT = h('section', { class: 'tarjeta', id: 'niveles-hoy', 'aria-labelledby': 'niveles-hoy-t' },
    h('div', { class: 'entre' }, h('h2', { id: 'niveles-hoy-t' }, 'Tus niveles'), h('button', { type: 'button', class: 'btn chico', onclick: () => ir(niv.length ? 'perfil' : 'plan') }, niv.length ? 'Ver qué te falta' : 'Elegir lenguajes')),
    niv.length ? h('ul', { class: 'niveles-ficha' }, ...niv.map(x => h('li', null, U.marcaLang(x.motor), h('span', null, h('b', null, `${x.nombre}: nivel ${x.nivel}`), ` · ${x.nombreNivel}`))))
      : h('p', { class: 'tenue' }, 'Elige en Plan los lenguajes que te asignó tu instructor: cada uno tiene sus propios niveles.'));
  const rango = h('section', { class: 'tarjeta' },
    h('div', { class: 'entre' }, h('div', { class: 'fila' }, cinturon(i), h('h2', null, 'Cinturón: ' + CINTURONES[i].n)), h('span', { class: 'insignia num' }, `${i} de ${D.temas.length} temas`)),
    i >= 10 ? h('p', null, 'Dominaste los 10 temas. Ya sabes lo básico de los tres lenguajes: toca hacer un proyecto pequeño tuyo.')
      : h('p', { class: 'tenue' }, `Para el siguiente cinturón domina «${t.titulo}»: acierta 8 de los últimos 10 retos del tema y resuelve uno de sus ejercicios en el laboratorio.`),
    i < 10 ? h('div', { class: 'fila', style: 'gap:14px' },
      h('div', { style: 'flex:1 1 200px;display:grid;gap:6px' }, h('small', { class: 'tenue' }, et.n ? `Retos del tema: ${Math.round(et.prop * 100)} % de los últimos ${et.n}` : 'Aún no hay retos de este tema'), h('div', { class: 'barra' }, h('i', { style: `width:${Math.round(et.prop * 100)}%` }))),
      h('span', { class: 'insignia ' + (et.ej ? 'bien' : '') }, et.ej ? 'Ejercicio resuelto' : 'Falta un ejercicio'),
      h('button', { class: 'btn chico', onclick: () => abrirTema(t.id) }, 'Ver la lección')) : null);
  // Lenguajes y puntos débiles
  const pl = P.d.porLang, hayDatos = LANGS.some(l => pl[l].retos > 0);
  const lenguajes = h('section', { class: 'tarjeta' }, h('h2', null, 'Tus lenguajes'),
    hayDatos ? h('div', { class: 'lenguajes' }, ...LANGS.map(l => { const x = pl[l], p = x.retos ? x.aciertos / x.retos : 0; return h('div', { class: 'lenguaje' }, h('div', { class: 'entre' }, h('b', null, NL[l]), h('span', { class: 'tenue num' }, x.retos ? `${Math.round(p * 100)} % · ${x.retos} retos` : 'sin retos')), h('div', { class: 'barra' + (p >= 0.8 ? ' bien' : p < 0.5 && x.retos ? ' mal' : '') }, h('i', { style: `width:${Math.round(p * 100)}%` }))); }))
      : h('p', { class: 'tenue' }, 'Aquí verás qué tal vas en PSeInt, Python y C++ en cuanto respondas unos retos.'));
  const deb = N.debiles(P.d, D);
  const debiles = h('section', { class: 'tarjeta' }, h('h2', null, 'Tus puntos débiles'),
    deb.length ? h('ul', { class: 'debiles' }, ...deb.map(x => h('li', null, h('div', null, h('b', null, x.titulo), h('small', { class: 'tenue' }, `${D.temas.find(t2 => t2.id === x.tema).titulo} · ${Math.round(x.prop * 100)} % de aciertos · fallas más en ${NL[x.peorLang]}`)), h('button', { class: 'btn chico', onclick: () => { retoDirigido = { tpl: x.tpl, lang: x.peorLang }; nuevoReto(); ir('retos'); } }, 'Practicar'))))
      : h('p', { class: 'tenue' }, 'Cuando falles el mismo tipo de reto varias veces, aparecerá aquí para que lo practiques a propósito.'));
  const focoT = foco ? null : h('section', { class: 'tarjeta' },
    h('div', { class: 'entre' }, h('h2', null, `Bloque de foco · ${P.d.ajustes.foco} min`), h('span', { class: 'insignia kihada' }, 'Una vez al día')),
    h('p', { class: 'tenue' }, 'Los ratos cortos sirven para repasar; lo nuevo se aprende escribiendo código con calma, sin interrupciones. Silencia el móvil y elige la lección o el proyecto antes de empezar.'),
    h('div', { class: 'fila' }, h('button', { class: 'btn primario', onclick: () => empiezaFoco() }, 'Empezar el bloque'), h('button', { class: 'btn plano', onclick: () => ir('plan') }, 'Por qué funciona')));
  const sem = N.semana(P.d), tope = Math.max(meta, ...sem.map(v => v.retos)), letras = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
  const barras = h('div', { class: 'semana', role: 'img', 'aria-label': 'Retos de los últimos 7 días: ' + sem.map(v => v.retos).join(', ') },
    ...sem.map((v, j) => h('div', { class: 'dia' + (j === 6 ? ' hoy' : ''), title: `${v.retos} retos` }, h('span', { class: v.retos >= meta ? 'lleno' : '', style: `height:${Math.max(3, v.retos / tope * 100)}%` }), letras[new Date(v.k + 'T12:00').getDay()])));
  const tot = N.totales(P.d), r = N.racha(P.d);
  const semana = h('section', { class: 'tarjeta' }, h('div', { class: 'entre' }, h('h2', null, 'Tu semana'), h('span', { class: 'tenue', style: 'font-size:13px' }, `Racha: ${r} ${r === 1 ? 'día' : 'días'} (5 retos, 5 de inglés o 10 min de foco)`)),
    tot.retos ? barras : h('p', { class: 'tenue' }, 'Aún no hay retos. Las barras de cada día aparecerán aquí.'),
    tot.retos || tot.ingles ? h('p', { class: 'tenue num', style: 'font-size:13px' }, `En total: ${tot.retos} retos${tot.retos ? ` (${Math.round(tot.aciertos / tot.retos * 100)} % bien)` : ''}, ${tot.ingles} ejercicios de inglés, ${tot.foco} min de foco y ${Math.round(tot.segEspera / 60)} min de esperas convertidas en práctica, en ${tot.dias} ${tot.dias === 1 ? 'día' : 'días'}.`) : null);
  const u = N.unidadActual(P.d, I), eu = N.estadoUnidad(P.d, I, u.id), pendI = N.pendientesIngles(P.d, I).length;
  const inglesT = h('section', { class: 'tarjeta' },
    h('div', { class: 'entre' }, h('h2', null, 'Inglés para programar'), h('span', { class: 'insignia ai' }, VI.NIVEL[u.nivel])),
    h('p', { class: 'tenue' }, `Unidad ${u.n} de ${I.unidades.length}: «${u.titulo}». ${u.tema}.`),
    h('div', { class: 'pila', style: 'gap:6px' }, h('small', { class: 'tenue' }, eu.n ? `${Math.round(eu.prop * 100)} % de los últimos ${eu.n} ejercicios · ${eu.conversa ? 'conversación hecha' : 'falta la conversación'}` : 'Empieza por las palabras de la unidad'), h('div', { class: 'barra' }, h('i', { style: `width:${Math.round(eu.prop * 100)}%` }))),
    h('div', { class: 'fila' }, h('button', { class: 'btn primario', onclick: () => VI.practicar() }, 'Practicar'), h('button', { class: 'btn', onclick: () => VI.conversar(u.id) }, 'Conversar'),
      pendI ? h('button', { class: 'btn plano', onclick: () => VI.repasar() }, `Repasar (${pendI})`) : null));
  const b = N.bloqueActual(P.d, J), eb = N.estadoBloque(P.d, J, b.id), pendJ = N.pendientesJerga(P.d, J).length;
  const hablaT = h('section', { class: 'tarjeta' },
    h('div', { class: 'entre' }, h('h2', null, 'Habla de programador'), h('span', { class: 'insignia ai' }, `Bloque ${b.n} de ${J.bloques.length}`)),
    h('p', { class: 'tenue' }, `«${b.titulo}»: ${b.tema}. Términos y forma profesional, en español y en inglés.`),
    h('div', { class: 'pila', style: 'gap:6px' }, h('small', { class: 'tenue' }, eb.n ? `${Math.round(eb.prop * 100)} % de los últimos ${eb.n}` : 'Empieza por los términos'), h('div', { class: 'barra' }, h('i', { style: `width:${Math.round(eb.prop * 100)}%` }))),
    h('div', { class: 'fila' }, h('button', { class: 'btn primario', onclick: () => VH.practicar() }, 'Practicar'), pendJ ? h('button', { class: 'btn plano', onclick: () => ir('habla') }, `Repasos (${pendJ})`) : null));
  el.append(h('div', { class: 'columna' }, portada, siguiente, metricas, nivelesT, h('div', { class: 'dos-col' }, inglesT, hablaT), rango, h('div', { class: 'dos-col' }, lenguajes, debiles), focoT, semana));
};

/* ───────────── RETOS ───────────── */
let retoPintado = null, reto = null, respondido = false, elegida = null, armado = [], resultadoOrden = null, ultimaPlantilla = null, ultimoRes = null;
const colaSesion = [];
const azar = arr => arr[Math.floor(Math.random() * arr.length)];
const semilla = () => 1 + Math.floor(Math.random() * 2147483646);   // entre 1 y 2³¹ − 1 (el núcleo descarta el 0)
function tipoAlAzar() { const w = [['salida', 35], ['hueco', 20], ['ordenar', 15], ['error', 15], ['traducir', 15]]; let x = Math.random() * 100; for (const [t, p] of w) { if ((x -= p) < 0) return t; } return 'salida'; }
/* El equilibrio entre reconocer y escribir: al empezar un tema, solo leer (es más fácil y se aprende viendo);
   después, una cuarta parte de escribir; cuando ya lo dominas leyendo, el 40 %. Escribir es lo que más cuesta
   y lo que de verdad enseña a programar: en papel, en el bloc de notas o donde sea. */
function cuotaEscritura(temaId) { const e = est(temaId); return e.n < 3 ? 0 : e.prop >= 0.6 ? 0.4 : 0.25; }
function tareaPara(temaId) {
  const ts = W.tareas.filter(t => t.tema === temaId); if (!ts.length) return null;
  const peso = t => { const x = P.d.escritos[t.id] || { aciertos: 0, fallos: 0 }; return 1 + x.fallos * 2 / (1 + x.aciertos) + (x.aciertos ? 0 : 2); };
  return sorteo(ts, peso);
}
function sorteo(items, peso) { const ps = items.map(peso), tot = ps.reduce((a, b) => a + b, 0); let x = Math.random() * tot; for (let k = 0; k < items.length; k++) { if ((x -= ps[k]) < 0) return items[k]; } return items[items.length - 1]; }
/* Práctica para el nivel de un lenguaje (desde el perfil): practicaFoco = { lang, tema } fija el lenguaje y el tema
   hasta que se domina o se elige otra cosa */
function practicaParaNivel(lang, tema) {
  practicaFoco = { lang, tema }; reto = null; retoListo = null;
  if (vista === 'retos') PINTA.retos(); else ir('retos');
}
/* «Recuerda lo aprendido» (nivel 13): retos de ese lenguaje y solo de él, aunque los retos estuvieran en otro o en una
   práctica dirigida. Primero los que viste hace más de dos semanas (son los que cuentan); si no hay, los que aún no has
   visto, que contarán dentro de dos semanas. Sin «traducir», que el núcleo no cuenta: `estricto` impide que `D.generar`
   lo elija como alternativa cuando el tipo pedido no encaja (entonces sale «¿Qué muestra?»). */
const ESPERA_RETENCION = 14;
function retosRetencion(lang) {
  const id = rutaDeMotor(lang), r = id && ((P.d.niveles || {}).rutas || {})[id], visto = (r && r.vistoCodigo) || {}, limite = N.diasAtras(ESPERA_RETENCION);
  let todas = []; try { todas = D.plantillasNivel(lang) || []; } catch (e) { todas = []; }
  return { todas, viejas: todas.filter(t => visto[t.id] && visto[t.id] <= limite), nuevas: todas.filter(t => !visto[t.id]) };
}
function repasoRetencion(lang) {
  practicaFoco = { lang, repaso: true }; retoDirigido = null; reto = null; retoListo = null;
  if (vista === 'retos') PINTA.retos(); else ir('retos');
}
function specRetencion(lang) {
  const { todas, viejas, nuevas } = retosRetencion(lang), cands = viejas.length ? viejas : nuevas.length ? nuevas : todas;
  if (!cands.length) return null;
  const t = sorteo(cands, x => (x.id === ultimaPlantilla && cands.length > 1 ? 0.15 : 1)); ultimaPlantilla = t.id;
  const tipo = RETOS_WEB.includes(lang) ? 'salida' : tipoAlAzar();
  return { tpl: t.id, lang, tipo: tipo === 'traducir' ? 'salida' : tipo, seed: semilla(), estricto: true, marca: 'Recuerda' };
}
/* Un reto de salida de JavaScript o PHP para su nivel: de un tema que falta (o del indicado) */
function specWeb(lang, tema) {
  const id = rutaDeMotor(lang), e = id && NV.estado(P.d, id), faltan = (e && e.requisitos && e.requisitos.temas) || [];
  const todas = D.plantillasNivel(lang);
  let cands = tema ? todas.filter(t => t.tema === tema) : [];
  if (!cands.length && faltan.length) cands = todas.filter(t => faltan.includes(t.tema));
  if (!cands.length) cands = todas;
  const t = sorteo(cands, x => (x.id === ultimaPlantilla && cands.length > 1 ? 0.15 : 1));
  ultimaPlantilla = t.id;
  const ta = pideEscrito(lang, t.tema) && tareaNivel(lang, t.tema);
  if (ta) return { escribe: ta.id, tema: t.tema, lang };
  return { tpl: t.id, lang, tipo: 'salida', seed: semilla() };
}
/* El dominio de un tema en el nivel pide también un programa escrito y aprobado. Las muestras del tema en ese nivel: */
const muestrasNivel = (lang, tema) => { const id = rutaDeMotor(lang), r = id && ((P.d.niveles || {}).rutas || {})[id]; return (r && r.temas && r.temas[tema]) || []; };
/* ¿Toca escribir? Siempre, si es lo único que falta del tema; a veces, cuando ya hay algo practicado */
function pideEscrito(lang, tema) {
  const m = muestrasNivel(lang, tema);
  if (m.some(x => x.tipo === 'escribe' && x.ok)) return false;
  const retosOk = m.filter(x => x.tipo === 'reto' && x.ok);
  if (retosOk.length >= 6 && new Set(retosOk.map(x => x.id)).size >= 3) return true;
  return m.length >= 5 && Math.random() < 0.3;
}
/* Una tarea escrita de práctica del tema (el núcleo deja fuera la que se reserva para el examen) */
function tareaNivel(lang, tema) {
  const id = rutaDeMotor(lang); if (!id || !tema) return null;
  let ids = []; try { ids = NV.tareasPractica(id, tema) || []; } catch (e) { ids = []; }
  const ts = ids.map(x => W.porId[x]).filter(t => t && t.sol[lang]);
  return ts.length ? azar(ts) : null;
}
function elegirSpec() {
  sincronizaLenguajesRetos();
  const aj = P.d.ajustes;
  colaSesion.forEach(x => { x.tras++; });
  if (practicaFoco && practicaFoco.repaso) {
    const spec = specRetencion(practicaFoco.lang); if (spec) return spec;
    practicaFoco = null;
  }
  if (practicaFoco) {
    const f = practicaFoco, id = rutaDeMotor(f.lang), e = id && NV.estado(P.d, id);
    if (!e || !e.requisitos || !e.requisitos.temas.includes(f.tema)) { practicaFoco = null; if (e) aviso(`Ya dominas ese tema en ${NL[f.lang] || f.lang}.`, 4000); }
    else if (RETOS_WEB.includes(f.lang)) return Object.assign(specWeb(f.lang, f.tema), { marca: 'Para tu nivel' });
    else {
      const ta = pideEscrito(f.lang, f.tema) && tareaNivel(f.lang, f.tema);
      if (ta) return { escribe: ta.id, tema: f.tema, lang: f.lang, marca: 'Para tu nivel' };
      const cands = D.plantillas.filter(t => t.tema === f.tema && D.langsDe(t).includes(f.lang));
      if (cands.length) { const t = azar(cands); ultimaPlantilla = t.id; return { tpl: t.id, lang: f.lang, tipo: (P.d.temas[f.tema] || { intentos: 0 }).intentos < 3 ? 'salida' : tipoAlAzar(), seed: semilla(), marca: 'Para tu nivel' }; }
      practicaFoco = null;
    }
  }
  const todos = langsRetos(), web = todos.filter(l => RETOS_WEB.includes(l));
  const langsOk = todos.filter(l => LANGS.includes(l));
  /* JavaScript y PHP: su parte de la mezcla son retos de salida para su nivel */
  /* Si se eligió un tema concreto («Qué practicar» o «Retos de este tema» en la Ruta), también para ellos */
  const temaElegido = !['auto', 'repaso', 'todo'].includes(aj.tema) && D.temas.some(t => t.id === aj.tema) ? aj.tema : null;
  /* Los fallos vuelven «Otra vez» tres retos después (también los de JavaScript y PHP) */
  const k = colaSesion.findIndex(x => x.tras >= 3 && todos.includes(x.lang));
  if (!retoDirigido && k >= 0 && Math.random() < 0.6) { const x = colaSesion.splice(k, 1)[0]; return { tpl: x.tpl, lang: x.lang, tipo: x.tipo, seed: x.seed, marca: 'Otra vez' }; }
  if (web.length && (!langsOk.length || Math.random() < web.length / todos.length)) return specWeb(azar(web), temaElegido);
  if (retoDirigido && retoDirigido.pieza) { retoDirigido = null; return { pieza: true, tema: temaActual().id, marca: 'Los colores' }; }
  if (retoDirigido) { const r = retoDirigido; retoDirigido = null; return { tpl: r.tpl, lang: r.lang, tipo: tipoAlAzar(), seed: semilla(), marca: 'Práctica dirigida' }; }
  const pend = N.pendientes(P.d, D).filter(x => todos.includes(x.lang));
  if (aj.tema === 'repaso') {
    if (pend.length) { const x = pend[0]; return { tpl: x.tpl, lang: x.lang, tipo: tipoAlAzar(), seed: semilla(), marca: 'Repaso' }; }
    aj.tema = 'auto'; P.cambio(); aviso('No quedan repasos para hoy. Seguimos con tu tema actual.');
  } else if (pend.length && Math.random() < 0.35) { const x = azar(pend.slice(0, 5)); return { tpl: x.tpl, lang: x.lang, tipo: tipoAlAzar(), seed: semilla(), marca: 'Repaso' }; }
  const actual = D.temas.indexOf(temaActual());
  const temaId = aj.tema === 'todo' ? D.temas[Math.floor(Math.random() * (actual + 1))].id
    : aj.tema !== 'auto' && aj.tema !== 'repaso' ? aj.tema
    : actual > 0 && Math.random() < 0.25 ? D.temas[Math.floor(Math.random() * actual)].id : D.temas[actual].id;
  let cands = D.plantillas.filter(t => t.tema === temaId && D.langsDe(t).some(l => langsOk.includes(l)));
  if (!cands.length) cands = D.plantillas.filter(t => D.langsDe(t).some(l => langsOk.includes(l)));
  const cajaMin = t => Math.min(...D.langsDe(t).filter(l => langsOk.includes(l)).map(l => (P.d.tarjetas[t.id + '|' + l] || { caja: -1 }).caja), 9);
  const t = sorteo(cands, x => (x.id === ultimaPlantilla && cands.length > 1 ? 0.15 : cajaMin(x) < 0 ? 4 : 1 + (5 - cajaMin(x)) * 0.6));
  ultimaPlantilla = t.id;
  const ok = D.langsDe(t).filter(l => langsOk.includes(l));
  if (Math.random() < 0.12) return { pieza: true, tema: temaId };   // de vez en cuando: ¿qué pieza es?
  if (Math.random() < cuotaEscritura(temaId)) {
    if (Math.random() < 0.45) { const ta = tareaPara(temaId); if (ta) return { escribe: ta.id, tema: temaId, lang: azar(langsOk) }; }
    return { tpl: t.id, lang: azar(ok.length ? ok : D.langsDe(t)), tipo: 'completa', seed: semilla(), estricto: true };
  }
  return { tpl: t.id, lang: azar(ok.length ? ok : D.langsDe(t)), tipo: (P.d.temas[temaId] || { intentos: 0 }).intentos < 3 ? 'salida' : tipoAlAzar(), seed: semilla() };
}
/* Genera un reto sin tocar el que está en pantalla */
function generaReto() {
  for (let intento = 0; intento < 4; intento++) {
    const spec = elegirSpec();
    if (spec.pieza) { const r = generaPieza(spec.tema, P.d.ajustes.lang === 'mezcla' ? azar(langsMezcla().filter(l => LANGS.includes(l))) : P.d.ajustes.lang); if (r) { r.marca = spec.marca || ''; return r; } continue; }
    if (spec.escribe) { const ta = W.porId[spec.escribe]; return { tipo: 'escribe', tema: spec.tema, lang: spec.lang, tarea: ta, spec, entradas: [], marca: spec.marca || '' }; }
    let r = null; try { r = D.generar({ ...spec, lenguajes: langsMezcla() }) || D.generar(Object.assign({}, spec, { tipo: 'salida', lenguajes: langsMezcla() })); } catch (e) { try { r = D.generar(Object.assign({}, spec, { tipo: 'salida', lenguajes: langsMezcla() })); } catch (x) { r = null; } }
    if (r) { r.marca = spec.marca || ''; return r; }
  }
  return null;
}
function nuevoReto() {
  retoListo = null; comprobandoEscrito = false;
  const r = generaReto(); if (!r) return;
  reto = r; respondido = false; elegida = null; armado = []; resultadoOrden = null; escrito = {}; resultadoEscrito = null;
}
/* El siguiente reto se prepara en segundo plano mientras respondes el actual: «Siguiente» sale al instante */
let retoListo = null;
const claveAjustes = () => langsMezcla().join(',') + '|' + P.d.ajustes.lang + '|' + P.d.ajustes.tema + '|' + (practicaFoco ? practicaFoco.lang + ':' + (practicaFoco.repaso ? 'repaso' : practicaFoco.tema) : '');
function preparaSiguiente() {
  if (retoListo || retoDirigido) return;
  const hazlo = () => { if (retoListo || retoDirigido) return; const r = generaReto(); if (r) retoListo = { reto: r, clave: claveAjustes() }; };
  if (window.requestIdleCallback) requestIdleCallback(hazlo, { timeout: 1500 }); else setTimeout(hazlo, 200);
}
function siguienteReto() {
  comprobandoEscrito = false;
  if (retoListo && retoListo.clave === claveAjustes() && !retoDirigido) { reto = retoListo.reto; respondido = false; elegida = null; armado = []; resultadoOrden = null; escrito = {}; resultadoEscrito = null; }
  else nuevoReto();
  retoListo = null; PINTA.retos();
}
function registra(ok) {
  /* JavaScript y PHP: el reto cuenta solo para su nivel (el núcleo de rangos solo conoce PSeInt, Python y C++) */
  if (RETOS_WEB.includes(reto.lang)) {
    const escribe = reto.tipo === 'escribe';
    /* El día (retos de hoy, racha y meta) cuenta cada respuesta; los puntos van solo al nivel del lenguaje */
    let dia = null;
    try { dia = N.registraReto(P.d, D, escribe ? { tema: reto.tema, lang: reto.lang, tipo: 'escribe', tarea: reto.tarea.id, ok } : { tema: reto.tema, lang: reto.lang, tipo: 'salida', tpl: reto.spec.tpl, ok }); } catch (e) { dia = null; }
    const p = escribe ? practicaNivel(reto.tema, { tipo: 'escribe', id: reto.tarea.id, lang: reto.lang, codigo: (resultadoEscrito && resultadoEscrito.codigo) || '' })
      : practicaNivel(reto.tema, { tipo: 'reto', id: reto.spec.tpl, lang: reto.lang, semilla: reto.spec.seed, formato: reto.tipo, ok });
    if (!ok && !escribe) colaSesion.push({ tpl: reto.spec.tpl, lang: reto.lang, tipo: reto.tipo, seed: (reto.spec.seed + 104728) % 2147483646 + 1, tras: 0 });
    ultimoRes = p > 0 ? { puntos: p } : null; trataPuntos(null, ok);
    if (dia && dia.metaCumplida) aviso(`Meta de hoy cumplida: ${P.d.ajustes.meta} retos. ¡Bien hecho!`);
    return;
  }
  const res = N.registraReto(P.d, D, { tema: reto.tema, tpl: reto.tipo === 'escribe' || reto.tipo === 'pieza' ? null : reto.spec.tpl, tarea: reto.tipo === 'escribe' ? reto.tarea.id : null, tipo: reto.tipo, lang: reto.lang, ok });
  if (reto.tipo === 'escribe') practicaNivel(reto.tema, { tipo: 'escribe', id: reto.tarea.id, lang: reto.lang, codigo: (resultadoEscrito && resultadoEscrito.codigo) || '' });
  else if (reto.tipo !== 'pieza' && reto.spec && reto.spec.tpl) practicaNivel(reto.tema, { tipo: 'reto', id: reto.spec.tpl, lang: reto.lang, semilla: reto.spec.seed, formato: reto.tipo, ok });
  if (!ok && reto.tipo !== 'escribe' && reto.tipo !== 'pieza') colaSesion.push({ tpl: reto.spec.tpl, lang: reto.lang, tipo: reto.tipo, seed: (reto.spec.seed + 104728) % 2147483646 + 1, tras: 0 });
  ultimoRes = res; trataPuntos(res, ok);
  if (ok && reto.tipo === 'pieza') ls.set('pieza-aciertos', ls.get('pieza-aciertos', 0) + 1);
  if (res.cinturon) U.celebra(res.cinturon, `Dominaste «${D.temas.find(t => t.id === reto.tema).titulo}». Siguiente tema: «${temaActual().titulo}».`);
  else if (res.metaCumplida) aviso(`Meta de hoy cumplida: ${P.d.ajustes.meta} retos.${N.PUNTOS.meta ? ` +${N.PUNTOS.meta} puntos.` : ' ¡Bien hecho!'}`);
}
function responde(k) { if (respondido || !reto) return; respondido = true; elegida = k; registra(k === reto.correcta); PINTA.retos(); }
const letraOpcion = k => h('span', { class: 'letra', 'aria-hidden': 'true' }, String(k + 1));
function opcionesTexto(textos, vacio) {
  const g = h('div', { class: 'opciones' + (textos.some(t => t.length > 28 || t.split('\n').length > 3) ? ' una' : ''), role: 'group', 'aria-label': 'Opciones' });
  textos.forEach((tx, k) => {
    const b = h('button', { class: 'opcion', disabled: respondido || null, onclick: () => responde(k), 'aria-label': `Opción ${k + 1}: ${tx === '' && vacio ? vacio : tx}` }, letraOpcion(k), tx === '' && vacio ? h('pre', { class: 'tenue', style: 'font-family:var(--f-texto);font-style:italic' }, vacio) : h('pre', null, tx));
    if (respondido) { if (k === reto.correcta) b.classList.add('correcta'); else if (k === elegida) b.classList.add('fallada'); }
    g.append(b);
  });
  return g;
}
function chipsEntradas() {
  if (!reto.entradas.length) return null;
  return h('p', { class: 'fila' }, h('span', { class: 'tenue' }, 'El usuario escribe:'), ...reto.entradas.map(e => h('span', { class: 'insignia ai mono' }, e)));
}
function cuerpoReto() {
  const r = reto, l = r.lang, partes = [];
  if (r.tipo === 'salida') partes.push(h('h2', null, '¿Qué muestra este programa?'), chipsEntradas(), bloqueCodigo(r.codigo, l), opcionesTexto(r.opciones, '(no muestra nada)'));
  else if (r.tipo === 'hueco') partes.push(h('h2', null, '¿Qué va en el hueco?'), h('p', { class: 'tenue' }, 'Para que el programa muestre exactamente esto:'), salidaBloque(r.salida), chipsEntradas(), bloqueCodigo(r.codigo, l, { hueco: r.hueco, relleno: respondido ? r.opciones[elegida] : null }), opcionesTexto(r.opciones));
  else if (r.tipo === 'ordenar') {
    const quedan = r.piezas.map((t, k) => k).filter(k => !armado.includes(k));
    const zona = h('div', { class: 'armado', role: 'group', 'aria-label': 'Tu programa' }, ...armado.map((k, j) => h('button', { class: 'pieza', disabled: respondido || null, 'aria-label': `Quitar la línea ${r.piezas[k].trim()}`, onclick: () => { armado.splice(j, 1); PINTA.retos(); } }, r.piezas[k])));
    partes.push(h('h2', null, 'Ordena las líneas'), h('p', { class: 'tenue' }, 'Arma el programa para que muestre exactamente esto:'), salidaBloque(r.salida), chipsEntradas(), h('span', { class: 'etiqueta' }, 'Tu programa'), zona);
    if (!respondido) partes.push(quedan.length ? h('span', { class: 'etiqueta' }, 'Líneas sueltas') : null,
      h('div', { class: 'piezas' }, ...quedan.map(k => h('button', { class: 'pieza', 'aria-label': `Añadir la línea ${r.piezas[k].trim()}`, onclick: () => { armado.push(k); PINTA.retos(); } }, r.piezas[k]))),
      h('div', { class: 'fila' }, h('button', { class: 'btn primario', disabled: quedan.length ? true : null, onclick: () => {
        resultadoOrden = D.compruebaOrden(r, armado.map(k => r.piezas[k])); respondido = true; elegida = resultadoOrden.ok ? 0 : 1; r.correcta = 0; registra(resultadoOrden.ok); PINTA.retos();
      } }, 'Comprobar'), armado.length ? h('button', { class: 'btn', onclick: () => { armado = []; PINTA.retos(); } }, 'Empezar de nuevo') : null));
  } else if (r.tipo === 'error') {
    partes.push(h('h2', null, 'Encuentra el error'), h('p', { class: 'tenue' }, 'Este programa tiene un error. Toca la línea donde está.'), chipsEntradas());
    const b = bloqueCodigo(r.codigoMal, l, respondido ? {} : { tocar: i => { r.correcta = r.lineaMal; responde(i); } });
    if (respondido) { const lis = b.querySelectorAll('li'); lis[r.lineaMal].classList.add('buena'); if (elegida !== r.lineaMal && lis[elegida]) lis[elegida].classList.add('marcada'); }
    partes.push(b);
  } else if (r.tipo === 'completa') {
    partes.push(h('h2', null, 'Escribe la línea que falta'), h('p', { class: 'tenue' }, 'Sin opciones: escríbela tú. El programa tiene que mostrar exactamente esto:'), salidaBloque(r.salida), chipsEntradas(),
      bloqueCodigo(r.codigoConHueco, l));
    const campo = h('input', { class: 'campo mono linea-escrita', id: 'linea-escrita', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': `La línea ${r.linea + 1}, escrita por ti en ${NL[l]}`, placeholder: `Línea ${r.linea + 1}`, disabled: respondido || null,
      onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); compruebaLinea(campo.value); } } });
    if (escrito.linea !== undefined) campo.value = escrito.linea;
    campo.addEventListener('input', () => { escrito.linea = campo.value; });
    partes.push(campo, respondido ? null : h('div', { class: 'fila' }, h('button', { class: 'btn primario', onclick: () => compruebaLinea(campo.value) }, 'Comprobar')));
  } else if (r.tipo === 'pieza') {
    partes.push(h('h2', null, '¿Qué pieza es la marcada?'), h('p', { class: 'tenue' }, r.sinColor ? 'Sin colores, como en papel o en el bloc de notas: fíjate en la forma.' : 'Fíjate en el color y en la forma.'),
      codigoConMarca(r), opcionesTexto(r.opciones));
  } else if (r.tipo === 'escribe') {
    const t = r.tarea;
    if (l === 'py' && PL && !respondido) PL.precargar();   // Python se carga mientras se escribe: Comprobar responde al momento
    partes.push(h('h2', null, `Escríbelo en ${NL[l]}`), h('p', { class: 'enunciado' }, t.enunciado),
      h('p', { class: 'tenue', style: 'font-size:13px' }, 'Hoja en blanco: sin autocompletar ni pistas, como si lo escribieras en papel o en el bloc de notas. Se comprobará con varios datos distintos.' + (PISTA_HOJA[l] || '')),
      hojaPapel('hoja-escribe', `Tu programa en ${NL[l]}`, respondido || comprobandoEscrito, () => compruebaEscrito(), l));
    if (!respondido) partes.push(h('div', { class: 'fila' }, h('button', { class: 'btn primario', onclick: compruebaEscrito, disabled: comprobandoEscrito || null, 'aria-busy': comprobandoEscrito ? 'true' : null }, comprobandoEscrito ? 'Comprobando…' : 'Comprobar'), h('span', { class: 'atajos' }, 'Tab pone 4 espacios · Ctrl+Enter comprueba')));
  } else if (r.tipo === 'traducir') {
    partes.push(h('h2', null, `¿Cuál es este programa en ${NL[l]}?`), h('span', { class: 'etiqueta' }, 'En ' + NL[r.origen]), bloqueCodigo(r.codigoOrigen, r.origen), chipsEntradas());
    const g = h('div', { class: 'opciones una', role: 'group', 'aria-label': 'Opciones' });
    r.opciones.forEach((cod, k) => {
      const b = h('button', { class: 'opcion', disabled: respondido || null, onclick: () => responde(k), 'aria-label': `Opción ${k + 1}` }, letraOpcion(k), bloqueCodigo(cod, l));
      if (respondido) { if (k === r.correcta) b.classList.add('correcta'); else if (k === elegida) b.classList.add('fallada'); }
      g.append(b);
    });
    partes.push(g);
  }
  return partes;
}
/* ¿Qué pieza es? Se marca un trozo del código y hay que decir de qué categoría es. Primero con colores;
   cuando ya aciertas, la mitad de las veces sin colores, como en papel. */
const CATEGORIAS = {
  clave: { n: 'Palabra clave', ex: 'Es una palabra reservada del lenguaje: una orden o una parte de una orden (Escribir, def, int, if…). Las de control (si, mientras, if, while, for, return) deciden por dónde sigue el programa.', dojo: 'azul claro', vscode: 'azul; las de control, morado' },
  texto: { n: 'Texto (entre comillas)', ex: 'Va entre comillas y sale tal cual. Si se te olvida cerrar las comillas, todo lo de detrás se pinta de este color: así se ve el error.', dojo: 'amarillo', vscode: 'naranja' },
  numero: { n: 'Número', ex: 'Un valor numérico escrito directamente en el código.', dojo: 'salmón', vscode: 'verde claro' },
  funcion: { n: 'Función', ex: 'Un nombre seguido de paréntesis: hace una tarea (print, input, len, Longitud…). Las tuyas también se pintan así.', dojo: 'verde menta', vscode: 'amarillo' },
  variable: { n: 'Variable', ex: 'Un nombre que tú inventas para guardar un valor (total, n, nombre…).', dojo: 'blanco', vscode: 'celeste' },
  comentario: { n: 'Comentario', ex: 'Una nota para personas: el programa la ignora. En Python empieza con #; en PSeInt y C++, con //.', dojo: 'gris en cursiva', vscode: 'verde' }
};
const CAT_DE = { kw: 'clave', ctl: 'clave', dir: 'clave', str: 'texto', nu: 'numero', fn: 'funcion', var: 'variable', com: 'comentario' };
const NO_PREGUNTAR = new Set(['cout', 'cin', 'endl', 'std', 'main', 'string', 'int', 'str', 'float', 'list', 'Algoritmo', 'FinAlgoritmo']);
const COMENTARIOS = ['calcula el total', 'pide los datos', 'muestra el resultado', 'empieza el programa', 'comprueba el valor'];
const CLASE_CAT = { com: 'com', dir: 'kw ctl', str: 'str', nu: 'nu', ctl: 'kw ctl', kw: 'kw', fn: 'fn', var: 'var' };
function generaPieza(temaId, lang) {
  // se prueba con varios programas del tema (y si no, de cualquier tema) hasta que haya al menos dos clases de pieza
  for (let k = 0; k < 12; k++) { const r = intentaPieza(k < 8 ? temaId : null, lang); if (r) return r; }
  return null;
}
function intentaPieza(temaId, lang) {
  const cands = D.plantillas.filter(t => (!temaId || t.tema === temaId) && D.langsDe(t).includes(lang)); if (!cands.length) return null;
  const t = azar(cands); let base = null; try { base = D.generar({ tpl: t.id, lang, tipo: 'salida', seed: semilla() }); } catch (e) { base = null; } if (!base) return null;
  let codigo = base.codigo;
  if (Math.random() < 0.3) codigo = (lang === 'py' ? '# ' : '// ') + azar(COMENTARIOS) + '\n' + codigo;
  const ls_ = codigo.split('\n').map(l => U.piezas(l, lang)), porCat = {};
  ls_.forEach((ps, i) => ps.forEach((x, k) => { const c = CAT_DE[x.c]; if (c && !NO_PREGUNTAR.has(x.t.trim())) (porCat[c] = porCat[c] || []).push({ i, k }); }));
  const cats = Object.keys(porCat); if (cats.length < 2) return null;
  const cat = azar(cats), sitio = azar(porCat[cat]);
  const otras = Object.keys(CATEGORIAS).filter(c => c !== cat).sort(() => Math.random() - 0.5).slice(0, 3);
  const ops = [cat, ...otras].sort(() => Math.random() - 0.5);
  const aciertos = ls.get('pieza-aciertos', 0);
  return { tipo: 'pieza', tema: t.tema, lang, codigo, lineas: ls_, sitio, cat, ops, opciones: ops.map(c => CATEGORIAS[c].n), correcta: ops.indexOf(cat), sinColor: aciertos >= 5 && Math.random() < 0.5, spec: {}, entradas: [], token: ls_[sitio.i][sitio.k].t.trim() };
}
function codigoConMarca(r) {
  const ol = h('ol');
  r.lineas.forEach((ps, i) => {
    const li = h('li');
    ps.forEach((x, k) => { const marcada = i === r.sitio.i && k === r.sitio.k; li.append(CLASE_CAT[x.c] || marcada ? h('span', { class: (CLASE_CAT[x.c] || '') + (marcada ? ' marcada' : '') }, x.t) : document.createTextNode(x.t)); });
    if (!ps.length) li.textContent = ' ';
    ol.append(li);
  });
  return h('div', { class: 'codigo' + (r.sinColor ? ' sin-color' : ''), role: 'group', 'aria-label': `Código en ${NL[r.lang]}; la pieza marcada es «${r.token}»` }, ol);
}
function respuestaPieza() {
  const r = reto, ok = elegida === r.correcta, C = CATEGORIAS[r.cat], art = { clave: 'una', funcion: 'una', variable: 'una' }[r.cat] || 'un';
  return h('div', { class: 'respuesta ' + (ok ? 'si' : 'no'), role: 'status' },
    h('div', { class: 'entre' }, h('h3', null, ok ? 'Correcto' : 'No era esa'), chipPuntos(ultimoRes)),
    h('p', null, h('code', { class: 'mono' }, r.token), ` es ${art} `, h('b', null, C.n.toLowerCase()), '. ', C.ex),
    h('p', { class: 'tenue' }, `Color en el Dojo: ${C.dojo}. En VS Code (tema oscuro): ${C.vscode}.`),
    h('div', { class: 'fila' }, h('button', { class: 'btn primario', id: 'siguiente', onclick: siguienteReto }, 'Siguiente reto'), h('button', { class: 'btn plano', onclick: () => { temaAbierto = 'colores'; ir('ruta'); } }, 'Ver la lección de los colores')));
}

const EJEMPLO_COLORES = {
  ps: '// Pide la edad y la compara\nLeer edad\nSi edad >= 18 Entonces\n    Escribir "Eres mayor de edad"\nFinSi\nEscribir Longitud("Ana")',
  py: '# Pide la edad y la compara\nedad = int(input())\nif edad >= 18:\n    print("Eres mayor de edad")\nprint(len("Ana"))',
  cpp: '// Pide la edad y la compara\nint edad;\ncin >> edad;\nif (edad >= 18) {\n    cout << "Eres mayor de edad" << endl;\n}'
};
const MUESTRA = { clave: { ps: 'Si', py: 'if', cpp: 'if' }, texto: { ps: '"Eres mayor…"', py: '"Eres mayor…"', cpp: '"Eres mayor…"' }, numero: { ps: '18', py: '18', cpp: '18' }, funcion: { ps: 'Longitud', py: 'print', cpp: 'endl' }, variable: { ps: 'edad', py: 'edad', cpp: 'edad' }, comentario: { ps: '// Pide…', py: '# Pide…', cpp: '// Pide…' } };
const CLASE_MUESTRA = { clave: 'kw ctl', texto: 'str', numero: 'nu', funcion: 'fn', variable: 'var', comentario: 'com' };
function leccionColores() {
  const aj = P.d.ajustes;
  const tema = h('div', { class: 'chips', role: 'group', 'aria-label': 'Colores del código' }, ...[['dojo', 'Colores del Dojo'], ['vscode', 'Colores de VS Code']].map(([v, n]) => h('button', { class: 'chip', 'aria-pressed': String(aj.temaCodigo === v), onclick: () => { aj.temaCodigo = v; P.cambio(); aplicaTemaCodigo(); PINTA.ruta(); } }, n)));
  return h('div', { class: 'columna' },
    h('div', { class: 'barra-migas' }, U.migas([['Ruta', () => { temaAbierto = null; PINTA.ruta(); }]], 'Leer el código por colores')),
    h('section', { class: 'tarjeta' }, h('span', { class: 'etiqueta' }, 'Lección'), h('h1', null, 'Leer el código por colores'),
      h('p', null, 'Los editores de código (VS Code, PyCharm, Notepad++…) pintan cada pieza del código según lo que es. Se llama ', h('b', null, 'resaltado de sintaxis'), '. No cambia lo que hace el programa: solo te ayuda a leerlo de un vistazo y a ver errores, como unas comillas sin cerrar.'),
      h('p', { class: 'tenue' }, 'Los colores no son universales: los decide el tema del editor. Lo universal son las categorías. Si sabes qué es cada pieza, la reconoces en cualquier editor, con cualquier tema, y también en papel.'),
      h('div', { class: 'ajuste' }, h('span', { class: 'etiqueta' }, 'Ver con los colores de'), tema)),
    h('section', { class: 'tarjeta' }, h('h2', null, 'Las seis categorías'),
      h('div', { class: 'categorias' }, ...Object.entries(CATEGORIAS).map(([k, C]) => h('div', { class: 'categoria' },
        h('div', { class: 'muestra codigo' }, h('span', { class: CLASE_MUESTRA[k] }, MUESTRA[k].py)),
        h('div', { class: 'pila', style: 'gap:2px' }, h('b', null, C.n), h('span', { class: 'tenue' }, C.ex), h('small', { class: 'tenue' }, `Dojo: ${C.dojo} · VS Code: ${C.vscode}`)))))),
    h('section', { class: 'tarjeta' }, h('h2', null, 'El mismo programa en los tres lenguajes'),
      h('div', { class: 'lenguajes3' }, ...['ps', 'py', 'cpp'].map(l => h('div', { class: 'pila' }, h('span', { class: 'etiqueta' }, NL[l]), bloqueCodigo(EJEMPLO_COLORES[l], l)))),
      h('p', { class: 'tenue', style: 'font-size:13.5px' }, 'Fíjate: las palabras clave cambian de un lenguaje a otro (Si / if), pero la categoría es la misma. Y el texto entre comillas siempre se ve igual.')),
    h('section', { class: 'tarjeta' }, h('h2', null, 'En VS Code'),
      h('ul', { class: 'lista' },
        h('li', null, 'Su tema oscuro por defecto (Dark+) pinta las palabras clave de azul y las de control (if, while, for, return) de morado; los textos de naranja, los números de verde claro, las funciones de amarillo, las variables de celeste y los comentarios de verde.'),
        h('li', null, 'Python y C++ ya vienen coloreados; para PSeInt hace falta instalar una extensión (busca «PSeInt» en Extensiones).'),
        h('li', null, 'Puedes cambiar de tema en Archivo → Preferencias → Tema de color. El código es el mismo: solo cambia cómo se ve.')),
      h('div', { class: 'fila' }, h('button', { class: 'btn primario', onclick: () => { retoDirigido = { pieza: true }; nuevoReto(); ir('retos'); } }, 'Practicar: ¿qué pieza es?'))));
}
/* El tema de colores del código: el del Dojo o el de VS Code (Dark+) */
function aplicaTemaCodigo() { document.documentElement.setAttribute('data-codigo', P.d.ajustes.temaCodigo === 'vscode' ? 'vscode' : 'dojo'); }

/* Escribir: lo escrito se guarda por reto (si la pantalla se repinta, no se pierde) */
let escrito = {};
const hojaPapel = (id, etiqueta, bloqueada, alComprobar, lang) => U.hojaPapel({ id, etiqueta, bloqueada, lang, valor: escrito[id] || '', alCambiar: v => { escrito[id] = v; }, alComprobar });
let resultadoEscrito = null;
function compruebaLinea(valor) {
  if (respondido || !reto) return;
  if (!String(valor || '').trim()) { aviso('Escribe la línea primero.'); return; }
  resultadoEscrito = D.compruebaCompleta(reto, valor); resultadoEscrito.escrita = valor.trim();
  respondido = true; elegida = resultadoEscrito.ok ? 0 : 1; reto.correcta = 0; registra(resultadoEscrito.ok); PINTA.retos();
}
async function compruebaEscrito() {
  if (respondido || !reto) return;
  const codigo = escrito['hoja-escribe'] || '';
  if (!codigo.trim()) { aviso('Escribe tu programa primero.'); return; }
  if (comprobandoEscrito) return;
  const r = reto;
  const termina = x => {
    comprobandoEscrito = false;
    if (reto !== r || respondido) return;   // mientras se ejecutaba, se pasó a otro reto
    resultadoEscrito = x; resultadoEscrito.codigo = codigo;
    respondido = true; elegida = x.ok ? 0 : 1; r.correcta = 0; registra(x.ok); if (vista === 'retos') PINTA.retos();
  };
  /* Python se corrige con CPython real: así un programa válido nunca se da por malo por un límite del Dojo */
  if (r.lang === 'py' && PL) {
    comprobandoEscrito = true; aviso('Comprobando con Python…', 2500); if (vista === 'retos') PINTA.retos();
    let conCPython = null;
    try { conCPython = await PL.compruebaPruebas(W.prepara(codigo, 'py', D), r.tarea.pruebas); } catch (e) { conCPython = null; }
    if (conCPython) { termina({ ok: conCPython.every(y => y.ok), resultados: conCPython }); return; }
    comprobandoEscrito = false;
    if (reto !== r || respondido) return;
    aviso('Python completo no está disponible ahora: se corrigió con el intérprete del Dojo, que entiende solo una parte de Python.', 6000);
  }
  let x = null; try { x = W.corrige(codigo, r.lang, r.tarea.pruebas, D); } catch (e) { x = null; }
  /* JavaScript y PHP se corrigen ejecutándolos en segundo plano */
  if (x && typeof x.then === 'function') {
    comprobandoEscrito = true; PINTA.retos();
    x.then(termina, () => { comprobandoEscrito = false; if (reto !== r) return; aviso(`No se pudo ejecutar tu programa en ${NL[r.lang]}. Revisa la conexión y vuelve a intentarlo.`, 5000); if (vista === 'retos') PINTA.retos(); });
    return;
  }
  if (x) termina(x);
}
const listaPruebas = U.listaPruebas;
function respuestaEscribe() {
  const r = reto, x = resultadoEscrito, ok = x.ok, sol = r.tarea.sol[r.lang];
  const caja = h('div', { class: 'respuesta ' + (ok ? 'si' : 'no'), role: 'status' }, h('div', { class: 'entre' }, h('h3', null, ok ? 'Funciona: lo escribiste tú' : 'Todavía no funciona'), chipPuntos(ultimoRes)));
  caja.append(listaPruebas(x.resultados));
  caja.append(h('details', { class: 'desplegable' }, h('summary', null, ok ? 'Comparar con otra solución' : 'Ver una solución'), bloqueCodigo(sol, r.lang),
    h('p', { class: 'tenue', style: 'font-size:13px' }, 'Hay muchas formas correctas. Si la miras, escríbela tú otra vez más tarde sin mirarla: así se queda.')));
  caja.append(h('div', { class: 'fila' }, h('button', { class: 'btn primario', id: 'siguiente', onclick: siguienteReto }, 'Siguiente reto'),
    RETOS_WEB.includes(r.lang) ? null : h('button', { class: 'btn plano', onclick: () => abrirLab({ lang: r.lang, codigo: W.prepara(x.codigo, r.lang, D), entradas: r.tarea.pruebas[0].entradas }) }, 'Abrir lo mío en el laboratorio')));
  caja.append(botonTutor('Explícame qué falla', () => `${REGLAS_TUTOR}

Un alumno escribió este programa en ${NL[r.lang]} para esta tarea: «${r.tarea.enunciado}».

Su programa:
${x.codigo}

${ok ? 'Funciona. Dile en 2 o 3 frases qué hizo bien y una cosa que podría escribir más clara.' : 'No pasa las pruebas. Explícale en 3 a 5 frases qué falla y cómo pensarlo, sin darle el programa entero.'}

Pruebas:
${x.resultados.map(p => `Datos: ${p.entradas.join(', ') || '(ninguno)'} · Debía mostrar: ${p.esperado} · Mostró: ${p.error ? 'error: ' + p.error.message : p.salida}`).join('\n')}`));
  return caja;
}
function respuestaReto() {
  if (reto.tipo === 'escribe') return respuestaEscribe();
  if (reto.tipo === 'pieza') return respuestaPieza();
  const r = reto, ok = elegida === r.correcta;
  const caja = h('div', { class: 'respuesta ' + (ok ? 'si' : 'no'), role: 'status' }, h('div', { class: 'entre' }, h('h3', null, ok ? 'Correcto' : r.tipo === 'ordenar' ? 'Ese orden no da lo mismo' : 'No era esa'), chipPuntos(ultimoRes)));
  if (r.tipo === 'completa') {
    const x = resultadoEscrito;
    caja.append(h('p', null, 'Escribiste: ', h('code', { class: 'mono' }, x.escrita)));
    if (!x.ok) caja.append(h('p', null, x.error ? `Con tu línea, el programa da un error: ${x.error.message}` : 'Con tu línea, el programa muestra:'), x.error ? '' : salidaBloque(x.salida || ''));
    caja.append(h('p', null, ok ? 'Una forma de escribirla: ' : 'La línea era: ', h('code', { class: 'mono' }, r.lineaQuitada)), h('p', null, r.explica));
  } else if (r.tipo === 'error') caja.append(h('p', null, `El error está en la línea ${r.lineaMal + 1}. ${r.explicaError}`), h('p', { class: 'tenue' }, `El Dojo lo avisaría así: «${r.mensajeMotor}»`));
  else if (r.tipo === 'ordenar') {
    if (!ok) caja.append(h('p', null, resultadoOrden.error ? `Con tu orden el programa da un error en la línea ${resultadoOrden.error.linea}: ${resultadoOrden.error.message}` : 'Con tu orden el programa muestra:'), resultadoOrden.error ? '' : salidaBloque(resultadoOrden.salida), h('span', { class: 'etiqueta' }, 'Un orden que funciona'), bloqueCodigo(r.codigo, r.lang));
    caja.append(h('p', null, r.explica));
  } else if (r.tipo === 'traducir') {
    if (!ok && r.motivos[elegida]) caja.append(h('p', { style: 'white-space:pre-wrap' }, 'La que elegiste: ' + r.motivos[elegida]));
    caja.append(h('p', null, r.explica));
  } else {
    caja.append(h('p', null, r.explica));
    if (r.tipo === 'hueco') caja.append(h('ul', { class: 'lista' }, ...r.opciones.map((op, k) => h('li', null, h('span', { class: 'mono' }, `«${op}»`), r.consecuencias[k].error ? ` da un error: ${r.consecuencias[k].error}` : k === r.correcta ? ' muestra lo pedido.' : ` mostraría: ${r.consecuencias[k].salida.split('\n').join(' · ') || '(nada)'}`))));
    else if (!ok) caja.append(h('span', { class: 'etiqueta' }, 'Lo que muestra de verdad'), salidaBloque(r.salida));
  }
  const et = est(r.tema);
  if (et.retos && !et.ej) caja.append(h('p', { class: 'insignia kihada', style: 'white-space:normal' }, `Ya dominas los retos de «${D.temas.find(t => t.id === r.tema).titulo}». Para subir de cinturón falta uno de sus ejercicios de escribir código.`));
  const codigo = r.tipo === 'error' ? r.codigoMal : r.codigo;
  caja.append(h('div', { class: 'fila' },
    h('button', { class: 'btn primario', id: 'siguiente', onclick: siguienteReto }, 'Siguiente reto'),
    /* El laboratorio no corre JavaScript ni PHP: sin paso a paso ni «Abrir en el laboratorio» para ellos */
    r.tipo !== 'error' && !RETOS_WEB.includes(r.lang) ? h('button', { class: 'btn', onclick: () => abrirLab({ lang: r.lang, codigo: D.completo(codigo, r.lang), entradas: r.entradas, traza: true }) }, 'Ver paso a paso') : null,
    RETOS_WEB.includes(r.lang) ? null : h('button', { class: 'btn plano', onclick: () => abrirLab({ lang: r.lang, codigo: D.completo(codigo, r.lang), entradas: r.entradas }) }, 'Abrir en el laboratorio')));
  caja.append(botonTutor('Explícamelo mejor', () => `${REGLAS_TUTOR}\n\nExplica en 3 a 5 frases cortas ${r.tipo === 'error' ? 'dónde está el error de este programa y por qué es un error' : 'por qué este programa muestra exactamente lo que muestra'}. Ve paso a paso con los valores reales.\n\nLenguaje: ${NL[r.lang]}\nPrograma:\n${codigo}\n${r.entradas.length ? '\nEl usuario escribe: ' + r.entradas.join(', ') + '\n' : ''}\n${r.tipo === 'error' ? 'El error está en la línea ' + (r.lineaMal + 1) + ': ' + r.explicaError : 'Lo que muestra de verdad:\n' + (r.salida || '(nada)')}\n\nEl alumno ${ok ? 'acertó' : 'se equivocó'}.`));
  return caja;
}
PINTA.retos = function () {
  const el = $('#v-retos'); el.textContent = '';
  sincronizaLenguajesRetos();
  if (!reto) nuevoReto();
  const aj = P.d.ajustes, pend = N.pendientes(P.d, D).filter(x => langsRetos().includes(x.lang)).length;
  const chipLang = (v, n) => h('button', { class: 'chip', 'aria-pressed': String(!practicaFoco && aj.lang === v), onclick: () => { aj.lang = v; practicaFoco = null; P.cambio(); retoDirigido = null; nuevoReto(); PINTA.retos(); } }, n);
  const sel = h('select', { class: 'campo', id: 'tema-retos', 'aria-label': 'Qué practicar', onchange: e => { aj.tema = e.target.value; practicaFoco = null; P.cambio(); nuevoReto(); PINTA.retos(); } },
    h('option', { value: 'auto' }, `Tu tema actual (${temaActual().titulo})`), h('option', { value: 'repaso' }, `Solo repasos de hoy (${pend})`), h('option', { value: 'todo' }, 'Mezcla de todo lo visto'),
    ...D.temas.map((t, k) => h('option', { value: t.id }, `${k + 1}. ${t.titulo}`)));
  sel.value = aj.tema || 'auto';
  const r = reto, d = N.leeDia(P.d);
  const tarjeta = h('article', { class: 'tarjeta reto' + (retoPintado !== r ? ' entra' : ''), 'aria-live': 'polite' },
    h('div', { class: 'reto-cab' }, h('span', { class: 'etiqueta' }, D.NOMBRE_TIPO[r.tipo]),
      h('span', { class: 'fila', style: 'gap:6px' }, r.marca ? h('span', { class: 'insignia kihada' }, r.marca) : null, h('span', { class: 'insignia' }, D.temas.find(t => t.id === r.tema).titulo), h('span', { class: 'insignia ai' }, NL[r.lang]))),
    ...cuerpoReto(), respondido ? respuestaReto() : null);
  retoPintado = r;   // la animación de entrada solo con un reto nuevo
  el.append(h('div', { class: 'columna' }, h('h1', { class: 'sr-only' }, 'Retos'),
    h('div', { class: 'entre' }, h('div', { class: 'chips', role: 'group', 'aria-label': 'Lenguaje de los retos' }, chipLang('mezcla', 'Tus lenguajes'), ...langsMezcla().map(l => chipLang(l, NL[l]))), sel),
    practicaFoco && practicaFoco.repaso ? h('p', { class: 'foco-nivel fila' }, h('span', null, `Repasas lo aprendido en ${NL[practicaFoco.lang] || practicaFoco.lang}. `,
      retosRetencion(practicaFoco.lang).viejas.length ? 'Cuentan los retos que viste hace más de dos semanas.' : 'Aún no hay retos que vieras hace más de dos semanas: los de hoy contarán como repaso dentro de dos semanas.'),
      h('button', { type: 'button', class: 'btn chico plano', onclick: () => { practicaFoco = null; nuevoReto(); PINTA.retos(); } }, 'Volver a la mezcla'))
    : practicaFoco ? h('p', { class: 'foco-nivel fila' }, h('span', null, `Practicas para tu nivel de ${NL[practicaFoco.lang] || practicaFoco.lang}: `, h('b', null, (D.temas.find(t => t.id === practicaFoco.tema) || {}).titulo || practicaFoco.tema)),
      h('button', { type: 'button', class: 'btn chico plano', onclick: () => { practicaFoco = null; nuevoReto(); PINTA.retos(); } }, 'Volver a la mezcla')) : null,
    tarjeta,
    h('div', { class: 'entre' }, h('span', { class: 'tenue num', style: 'font-size:13.5px' }, `Hoy: ${d.retos} ${d.retos === 1 ? 'reto' : 'retos'}${d.retos ? ` · ${Math.round(d.aciertos / d.retos * 100)} % de aciertos` : ''}${pend ? ` · ${pend} repasos pendientes` : ''}`),
      h('span', { class: 'atajos' }, 'Teclado: 1 a 4 para responder · Enter para el siguiente'))));
  if (respondido) { const s = $('#siguiente'); if (s && document.activeElement && document.activeElement.closest && document.activeElement.closest('#v-retos')) s.focus({ preventScroll: true }); }
  else preparaSiguiente();
};
document.addEventListener('keydown', e => {
  if (vista !== 'retos' || !reto || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.capa')) return;
  if (e.target.closest && e.target.closest('input, textarea, select')) return;
  if (!respondido && /^[1-9]$/.test(e.key) && reto.opciones && reto.tipo !== 'ordenar' && reto.tipo !== 'error') { const k = +e.key - 1; if (k < reto.opciones.length) { e.preventDefault(); responde(k); } }
  else if (respondido && e.key === 'Enter' && !(e.target.closest && e.target.closest('button'))) { e.preventDefault(); siguienteReto(); }
});

/* ───────────── RUTA ───────────── */
let temaAbierto = null, langEjemplo = ls.get('lang-ejemplo', 'py');
function abrirTema(id) { temaAbierto = id; if (vista === 'ruta') PINTA.ruta(); else ir('ruta'); }
PINTA.ruta = function () {
  const el = $('#v-ruta'); el.textContent = '';
  if (temaAbierto === 'colores') { el.append(leccionColores()); return; }
  if (temaAbierto) { el.append(detalleTema(D.temas.find(t => t.id === temaAbierto))); return; }
  const actual = temaActual();
  const lista = h('ol', { class: 'temas' }, ...D.temas.map((t, k) => {
    const e = est(t.id), hechos = t.ejercicios.filter(x => N.ejercicioHecho(P.d, x.id)).length;
    const estado = e.dominado ? 'Dominado' : t === actual ? 'Tu tema ahora' : e.visto ? 'Empezado' : 'Por ver';
    return h('li', null, h('button', { class: 'tema' + (e.dominado ? ' hecho' : t === actual ? ' actual' : ''), onclick: () => abrirTema(t.id) },
      h('span', { class: 'n', 'aria-hidden': 'true' }, e.dominado ? '✓' : String(k + 1)),
      h('span', { class: 'detalle' }, h('b', null, t.titulo), h('span', { class: 'tenue', style: 'font-size:13.5px' }, t.corto),
        h('span', { class: 'fila', style: 'gap:10px' }, h('span', { class: 'barra', style: 'flex:1 1 120px' }, h('i', { style: `width:${Math.round(e.prop * 100)}%` })), h('small', { class: 'tenue num' }, e.n ? `${Math.round(e.prop * 100)} %` : ''))),
      h('span', { class: 'lado' }, h('span', { class: 'insignia' + (e.dominado ? ' bien' : t === actual ? ' ai' : '') }, estado),
        h('span', { class: 'tenue', style: 'font-size:12px' }, `Ejercicios: ${hechos} de ${t.ejercicios.length}`))));
  }));
  const htmlHechas = D.html.filter(x => P.d.html[x.id]).length;
  el.append(h('div', { class: 'columna' },
    h('div', { class: 'tarjeta presentacion' }, h('h1', null, 'La ruta'),
      h('p', { class: 'tenue' }, 'Diez temas en orden. Cada uno explica una idea una sola vez y la enseña en los tres lenguajes a la vez: aprendes la lógica con PSeInt y ves cómo se escribe en Python y en C++. Cada tema dominado es un cinturón nuevo.'),
      h('p', { class: 'tenue', style: 'font-size:13.5px' }, 'Dominar un tema = acertar 8 de los últimos 10 retos del tema y resolver al menos uno de sus dos ejercicios en el laboratorio, en el lenguaje que quieras.')),
    h('section', { class: 'tarjeta leccion-colores-tarjeta' }, h('div', { class: 'entre' }, h('h2', null, 'Lección: leer el código por colores'), h('span', { class: 'insignia ai' }, 'Para todos los temas')),
      h('p', { class: 'tenue' }, 'Qué significa cada color: palabras clave, textos, números, funciones, variables y comentarios. Y cómo se ven en VS Code, para que al pasar a programar allí ya los reconozcas.'),
      h('div', { class: 'fila' }, h('button', { class: 'btn primario', onclick: () => abrirTema('colores') }, 'Abrir la lección'), h('button', { class: 'btn', onclick: () => { retoDirigido = { pieza: true }; nuevoReto(); ir('retos'); } }, 'Practicar: ¿qué pieza es?'))),
    lista,
    h('section', { class: 'tarjeta' }, h('div', { class: 'entre' }, h('h2', null, 'Rama extra: HTML'), h('span', { class: 'insignia' + (htmlHechas === D.html.length ? ' bien' : '') }, `${htmlHechas} de ${D.html.length}`)),
      h('p', { class: 'tenue' }, 'Tres lecciones cortas para hacer tu primera página web. No es programación, pero se aprende en una tarde y ves el resultado al momento.'),
      h('div', { class: 'fila' }, h('button', { class: 'btn primario', onclick: () => abrirLab({ lang: 'html' }) }, 'Abrir la rama de HTML')))));
};
function detalleTema(t) {
  const k = D.temas.indexOf(t), e = est(t.id);
  const pestanas = h('div', { class: 'chips', role: 'tablist', 'aria-label': 'Lenguaje del ejemplo' });
  const zona = h('div', { class: 'pila', role: 'tabpanel' });
  const pintaEjemplo = () => {
    pestanas.textContent = ''; zona.textContent = '';
    LANGS.forEach(l => pestanas.append(h('button', { class: 'chip', role: 'tab', 'aria-selected': String(l === langEjemplo), onclick: () => { langEjemplo = l; ls.set('lang-ejemplo', l); pintaEjemplo(); } }, NL[l])));
    const ent = { leer: ['16'], decisiones: ['7'] }[t.id] || [];
    const res = M.correr(t.ejemplo[langEjemplo], langEjemplo, ent);
    zona.append(bloqueCodigo(t.ejemplo[langEjemplo], langEjemplo),
      h('span', { class: 'etiqueta' }, ent.length ? `Lo que muestra (si el usuario escribe ${ent.join(', ')})` : 'Lo que muestra'), salidaBloque(D.limpia(res.salida)),
      h('div', { class: 'fila' }, h('button', { class: 'btn', onclick: () => abrirLab({ lang: langEjemplo, codigo: t.ejemplo[langEjemplo], entradas: ent, traza: true }) }, 'Ver paso a paso'),
        h('button', { class: 'btn plano', onclick: () => abrirLab({ lang: langEjemplo, codigo: t.ejemplo[langEjemplo], entradas: ent }) }, 'Abrir en el laboratorio')));
  };
  pintaEjemplo();
  const ejercicios = t.ejercicios.map((ej, j) => {
    const hecho = P.d.ejercicios[ej.id] || {};
    return h('section', { class: 'tarjeta' }, h('div', { class: 'entre' }, h('h2', null, `Ejercicio ${j + 1}: escríbelo tú`), h('span', { class: 'insignia' + (N.ejercicioHecho(P.d, ej.id) ? ' bien' : ' kihada') }, N.ejercicioHecho(P.d, ej.id) ? 'Resuelto' : 'Pendiente')),
      h('p', { style: 'white-space:pre-line' }, ej.enunciado),
      h('div', { class: 'fila' }, ...LANGS.map(l => h('button', { class: 'btn' + (l === langEjemplo && !hecho[l] ? ' primario' : ''), onclick: () => abrirLab({ lang: l, ejercicio: ej.id }) }, hecho[l] ? `${NL[l]} ✓` : `Resolver en ${NL[l]}`))));
  });
  return h('div', { class: 'columna' },
    h('div', { class: 'barra-migas' }, U.migas([['Ruta', () => { temaAbierto = null; PINTA.ruta(); }]], `Tema ${k + 1}: ${t.titulo}`)),
    h('div', { class: 'tarjeta' },
      h('div', { class: 'entre' }, h('span', { class: 'etiqueta' }, `Tema ${k + 1} de ${D.temas.length}`), h('span', { class: 'insignia' + (e.dominado ? ' bien' : '') }, e.dominado ? 'Dominado' : `Retos: ${Math.round(e.prop * 100)} %`)),
      h('h1', null, t.titulo), ...t.idea.map(p => h('p', null, p))),
    h('section', { class: 'tarjeta' }, h('div', { class: 'entre' }, h('h2', null, 'El mismo programa en los tres'), pestanas), zona),
    h('section', { class: 'tarjeta' }, h('h2', null, 'Lo que cambia entre lenguajes'), h('ul', { class: 'lista' }, ...t.diferencias.map(d => h('li', null, d)))),
    ...ejercicios,
    h('section', { class: 'tarjeta' }, h('h2', null, 'Practicar este tema'), h('p', { class: 'tenue' }, 'Retos de este tema en tus lenguajes seleccionados, hasta que lo domines.'),
      h('div', { class: 'fila' }, h('button', { class: 'btn primario', onclick: () => { P.d.ajustes.tema = t.id; practicaFoco = null; P.cambio(); nuevoReto(); ir('retos'); } }, 'Retos de este tema'),
        P.d.ajustes.tema === t.id ? h('button', { class: 'btn plano', onclick: () => { P.d.ajustes.tema = 'auto'; P.cambio(); nuevoReto(); aviso('Los retos vuelven a seguir tu tema actual.'); PINTA.ruta(); } }, 'Volver al tema automático') : null)));
}

/* ───────────── LABORATORIO ───────────── */
const lab = { lang: ls.get('lab-lang', 'py'), ejercicio: null, html: ls.get('lab-html', 'html-1'), modo: 'editar', traza: null, paso: 0, datos: '' };
if (lab.lang === 'css') lab.lang = 'html';
if (!['ps', 'py', 'cpp', 'js', 'php', 'html', 'proyectos'].includes(lab.lang)) lab.lang = 'py';
let editor = null, ejec = null, resultados = null, ultimoFallo = null, entradasRun = [], avisosRun = [];
const claveBorrador = () => lab.lang === 'html' ? 'html-' + lab.html : lab.ejercicio ? `ej-${lab.ejercicio}-${lab.lang}` : 'libre-' + lab.lang;
const INICIO_LIBRE = {
  ps: 'Algoritmo MiPrograma\n    Escribir "Hola desde PSeInt"\nFinAlgoritmo\n',
  py: 'nombre = input("¿Cómo te llamas? ")\nprint("Hola,", nombre)\n',
  cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hola desde C++" << endl;\n    return 0;\n}\n'
};
function codigoInicial() {
  const b = ls.get('borrador-' + claveBorrador(), null); if (typeof b === 'string') return b;
  if (lab.lang === 'html') return D.html.find(x => x.id === lab.html).inicio;
  if (lab.ejercicio) {
    const x = D.ejercicioPorId(lab.ejercicio);
    if (lab.ejercicio.endsWith('-1')) { const viejo = ls.get(`borrador-ej-${x.tema.id}-${lab.lang}`, null); if (typeof viejo === 'string') return viejo; }   // borradores de la versión 1
    return x.ej.inicio[lab.lang];
  }
  return INICIO_LIBRE[lab.lang];
}
function detenerEjecucion() { if (ejec && ejec.activo) ejec.detener(); ejec = null; }
function abrirLab(o = {}) {
  detenerEjecucion();
  lab.ejercicio = o.ejercicio && D.ejercicioPorId(o.ejercicio) ? o.ejercicio : null;
  if (lab.lang === 'proyectos' && vista === 'lab') VP.salir();
  /* Un ejercicio, un ejemplo o un código concreto se abren en el editor rápido, no en los proyectos */
  lab.lang = o.lang || ((lab.ejercicio || o.codigo) && (lab.lang === 'html' || lab.lang === 'proyectos') ? 'py' : lab.lang); ls.set('lab-lang', lab.lang);
  if (o.codigo) ls.set('borrador-' + claveBorrador(), o.codigo);
  lab.datos = (o.entradas || []).join('\n'); resultados = null; ultimoFallo = null; lab.modo = 'editar'; lab.traza = null;
  if (vista === 'lab') PINTA.lab(); else ir('lab');
  if (o.traza) pasoAPaso(codigoInicial());   // el código pedido, no el que tuviera el editor antes
}
/* Colores ANSI (\x1b[31m…): el programa decide cómo se ve su salida; la consola no la cambia por su cuenta. */
const ANSI_COLOR = ['negro', 'rojo', 'verde', 'amarillo', 'azul', 'magenta', 'cian', 'blanco'];
function textoAnsi(s, claseBase) {
  const frag = document.createDocumentFragment();
  if (!s.includes('\x1b[')) { frag.append(claseBase ? h('span', { class: claseBase }, s) : document.createTextNode(s)); return frag; }
  let estilo = {};
  const re = /\x1b\[([\d;]*)m/g; let pos = 0, m;
  const mete = t => { if (!t) return; const cl = [claseBase, estilo.fg && 'ansi-' + estilo.fg, estilo.bg && 'ansi-fondo-' + estilo.bg, estilo.negrita && 'ansi-negrita', estilo.subrayado && 'ansi-subrayado', estilo.tenue && 'ansi-tenue'].filter(Boolean).join(' '); frag.append(cl ? h('span', { class: cl }, t) : document.createTextNode(t)); };
  while ((m = re.exec(s))) {
    mete(s.slice(pos, m.index)); pos = re.lastIndex;
    for (const c of (m[1] || '0').split(';').map(Number)) {
      if (c === 0) estilo = {}; else if (c === 1) estilo.negrita = true; else if (c === 2) estilo.tenue = true; else if (c === 4) estilo.subrayado = true;
      else if (c === 22) estilo.negrita = estilo.tenue = false; else if (c === 24) estilo.subrayado = false;
      else if (c >= 30 && c <= 37) estilo.fg = ANSI_COLOR[c - 30]; else if (c >= 90 && c <= 97) estilo.fg = ANSI_COLOR[c - 90] + '-claro'; else if (c === 39) estilo.fg = null;
      else if (c >= 40 && c <= 47) estilo.bg = ANSI_COLOR[c - 40]; else if (c === 49) estilo.bg = null;
    }
  }
  mete(s.slice(pos).replace(/\x1b\[[\d;]*[A-Za-z]/g, ''));
  return frag;
}
function pintaEventos(caja, eventos) {
  const anuncio = $('#consola-anuncio');
  if (anuncio) {
    const total = eventos.filter(e => e.t === 'out' || e.t === 'err').map(e => e.s).join('');
    const previo = caja.dataset.leido || '';
    anuncio.textContent = total.startsWith(previo) ? total.slice(previo.length).slice(-500) : total.slice(-500);
    caja.dataset.leido = total;
  }
  caja.textContent = '';
  for (const ev of eventos) {
    if (ev.t === 'borrar') { caja.textContent = ''; continue; }   // Borrar Pantalla
    if (ev.t === 'dib') continue;   // los dibujos de turtle van al lienzo
    if (ev.t === 'out') caja.append(textoAnsi(ev.s));
    else if (ev.t === 'err') caja.append(textoAnsi(ev.s, 'salida-err'));
    else caja.append(h('span', { class: 'in' }, ev.s.endsWith('\n') ? ev.s : ev.s + '\n'));
  }
}
/* Un error explicado: de quién es, qué pasó, una pista y, aparte, el mensaje original de Python. */
function cajaError(er) {
  /* Errores del intérprete del Dojo (PSeInt, C++): su tipo dice si es un límite del laboratorio */
  if (!er.deQuien && er.tipo) er = Object.assign({}, er, { deQuien: er.tipo === 'limitacion' || er.tipo === 'interno' ? 'laboratorio' : 'alumno' });
  const delLab = er.deQuien === 'laboratorio';
  return h('div', { class: 'err caja-error' + (delLab ? ' del-lab' : ''), role: 'alert' },
    er.deQuien ? h('span', { class: 'insignia ' + (delLab ? 'ai' : 'mal'), style: 'margin-bottom:6px' }, delLab ? 'Límite del laboratorio: tu código puede estar bien' : er.tipo === 'sintaxis' ? 'Error de sintaxis' : er.tipo === 'entrada' ? 'Faltan datos' : er.tipo === 'recursos' ? 'El programa se pasó de recursos' : er.tipo === 'modulo-inexistente' ? 'Módulo que no existe' : 'Error al ejecutar') : null,
    h('div', null, h('b', null, er.linea ? `Línea ${er.linea}${er.columna ? ', columna ' + er.columna : ''}: ` : delLab ? '' : 'Error: '), er.message),
    er.pista ? h('div', { class: 'tenue', style: 'margin-top:4px' }, er.pista) : null,
    er.original && er.original !== er.message ? h('details', { class: 'original' }, h('summary', null, 'Mensaje original de Python'), h('pre', { class: 'mono' }, er.detalle || er.original)) : null);
}
const usaCPython = () => lab.lang === 'py' && !!PL;
/* Lienzo de turtle: aparece encima de la consola cuando el programa dibuja */
let lienzo = null, dibLeido = '';
function reiniciaLienzo() { dibLeido = ''; const panel = $('#panel-lienzo'); if (panel) panel.remove(); lienzo = null; }
function dibujos(eventos) {
  if (!window.LienzoLab) return;
  const texto = eventos.filter(e => e.t === 'dib').map(e => e.s).join('');
  if (!texto || texto === dibLeido) return;
  const nuevo = texto.startsWith(dibLeido) ? texto.slice(dibLeido.length) : (reiniciaLienzo(), texto);
  const fin = nuevo.lastIndexOf('\n'); if (fin < 0) return;
  dibLeido += nuevo.slice(0, fin + 1);
  const ops = nuevo.slice(0, fin).split('\n').map(l => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean);
  if (!lienzo) {
    lienzo = window.LienzoLab.crear();
    const guardar = h('button', { class: 'btn plano icono-lab', title: 'Guardar el dibujo como imagen PNG', onclick: () => { const a = h('a', { href: lienzo.png(), download: (lienzo.titulo || 'dibujo').replace(/[^\w-]+/g, '_') + '.png' }); document.body.append(a); a.click(); a.remove(); } }, 'Guardar imagen');
    const panel = h('section', { class: 'panel-lienzo', id: 'panel-lienzo', 'aria-label': 'Dibujo de turtle' }, h('div', { class: 'cab-consola' }, h('span', { class: 'etiqueta' }, 'Dibujo (turtle)'), h('span', { class: 'herramientas-lab' }, guardar)), lienzo.el);
    const cab = document.querySelector('#lab-caja .lab-salida .cab-consola'); if (cab) cab.before(panel);
  }
  lienzo.agrega(ops);
}
function pintaAvisos() {
  const caja = $('#avisos-lab'); if (!caja) return; caja.textContent = '';
  for (const a of avisosRun) caja.append(h('div', { class: 'aviso-codigo', role: 'note' }, h('b', null, `Aviso, línea ${a.linea}: `), a.texto));
}
function botonesEjecucion() {
  const b = $('#btn-ejecutar'); if (!b) return;
  const corre = !!(ejec && ejec.activo);
  b.textContent = corre ? 'Detener' : 'Ejecutar'; b.classList.toggle('peligro', corre);
}
function ejecutar(conMotorDojo) {
  if (ejec && ejec.activo) { ejec.detener(); return; }
  const caja = $('#consola'); if (!caja || !editor) return;
  editor.marca(0); caja.textContent = ''; caja.dataset.leido = ''; caja.append(h('span', { class: 'fin' }, 'Ejecutando…'));
  consolaALaVista(caja);
  entradasRun = []; ultimoFallo = null; let eventos = [];
  reiniciaLienzo();
  const pinta = () => { pintaEventos(caja, eventos); dibujos(eventos); };
  const real = usaCPython() && conMotorDojo !== true;
  const t0 = Date.now(); let lento = null;
  estadoConsola('Ejecutando…', 'corre');
  const callbacks = {
    modo: inf => estadoConsola(`Python ${inf.version} (CPython) · ejecutando…`, 'corre'),
    cargando: () => { estadoConsola('Preparando Python…', 'corre'); caja.textContent = ''; caja.append(h('span', { class: 'fin' }, 'Preparando Python 3 completo… Tarda unos segundos al abrir la app (la primera vez, además, descarga unos 6 MB; después funciona sin internet).')); },
    avisos: a => { avisosRun = a; pintaAvisos(); },
    salida: ev => { eventos = ev; pinta(); },
    pide: () => {
      pinta();
      const inp = h('input', { 'aria-label': 'Dato para el programa: escríbelo y pulsa Enter', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'send' });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); entradasRun.push(inp.value); ejec.enviar(inp.value); } });
      caja.append(inp, h('div', { class: 'fin' }, 'El programa espera un dato: escríbelo y pulsa Enter.'));
      setTimeout(() => inp.focus({ preventScroll: true }), 0);
    },
    fin: () => { estadoConsola(`Terminó bien · ${((Date.now() - t0) / 1000).toFixed(1)} s`, 'bien'); pinta(); caja.append(h('div', { class: 'fin' }, (eventos.length ? '— fin del programa —' : '(El programa terminó sin mostrar nada.)') + (real ? ` · ${((Date.now() - t0) / 1000).toFixed(1)} s` : ''))); lab.datos = entradasRun.join('\n'); terminaRun(); },
    error: er => {
      if (real && er.clase === 'CargaFallida') {   // sin Python completo: el intérprete del Dojo, dicho claramente
        ejec = null; ejecutar(true);
        const c = $('#avisos-lab'); if (c) c.append(h('div', { class: 'aviso-codigo', role: 'note' }, h('b', null, 'Python completo no se pudo cargar. '), 'Se usa el intérprete del Dojo, que entiende solo una parte de Python. Si algo válido no funciona, es un límite suyo, no tu error. ', er.pista || ''));
        return;
      }
      const delLab = er.deQuien === 'laboratorio' || er.tipo === 'limitacion' || er.tipo === 'interno';
      estadoConsola(delLab ? 'Límite del laboratorio' : 'Terminó con un error', delLab ? 'aviso' : 'mal');
      pinta(); ultimoFallo = { tipo: 'error', linea: er.linea, mensaje: er.message, pista: er.pista, delLab: er.deQuien === 'laboratorio' || er.tipo === 'limitacion' || er.tipo === 'interno',
        contexto: real && DP ? DP.paraTutor(er) : (er.tipo === 'limitacion' || er.tipo === 'interno') ? `El intérprete del Dojo (no el alumno) no pudo con la línea ${er.linea}: ${er.message} IMPORTANTE: es un límite del laboratorio; no digas que el código está mal escrito.` : null };
      if (er.linea) { if (editor.marcaError) editor.marcaError(er); else editor.marca(er.linea); }
      caja.append(cajaError(er));
      terminaRun();
    },
    detenido: () => { estadoConsola('Detenido', 'aviso'); pinta(); caja.append(h('div', { class: 'fin' }, '— detenido —')); terminaRun(); }
  };
  if (real) {
    callbacks.pide = () => {
      estadoConsola('Esperando un dato: escríbelo y pulsa Enter', 'espera');
      pinta();
      const inp = h('input', { 'aria-label': 'Dato para el programa: escríbelo y pulsa Enter', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'send' });
      inp.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); estadoConsola('Ejecutando…', 'corre'); entradasRun.push(inp.value); ejec.enviar(inp.value); }
        else if ((e.key === 'd' || e.key === 'z') && e.ctrlKey && !inp.value) { e.preventDefault(); ejec.finEntrada && ejec.finEntrada(); }   // fin de la entrada (EOF)
      });
      caja.append(inp);
      setTimeout(() => inp.focus({ preventScroll: true }), 0);
    };
    /* Un programa que no pide nada ni termina: se avisa sin cortarlo (puede ser un cálculo largo) */
    lento = setTimeout(() => { if (ejec && ejec.activo && !ejec.esperando) { const c = $('#consola'); if (c && !c.querySelector('.aviso-lento')) c.append(h('div', { class: 'fin aviso-lento' }, 'Sigue ejecutándose… Si es un bucle que no termina, pulsa «Detener».')); } }, 8000);
    ejec = PL.ejecutar(editor.ta.value, callbacks);
  } else ejec = E.ejecutar(editor.ta.value, lab.lang, callbacks);
  const fin0 = callbacks.fin, err0 = callbacks.error, det0 = callbacks.detenido;
  callbacks.fin = x => { clearTimeout(lento); fin0(x); }; callbacks.error = x => { clearTimeout(lento); err0(x); }; callbacks.detenido = () => { clearTimeout(lento); det0(); };
  botonesEjecucion();
}
function terminaRun() { botonesEjecucion(); pintaPistaLab(); }
async function pasoAPaso(codigoPedido) {
  if (lab.lang === 'html') return;
  detenerEjecucion();
  const codigo = typeof codigoPedido === 'string' ? codigoPedido : lab.modo === 'traza' && lab.traza && lab.traza.codigo ? lab.traza.codigo : editor && editor.ta.isConnected ? editor.ta.value : codigoInicial();
  const lang = lab.lang;
  const entradas = lab.datos === '' ? [] : lab.datos.replace(/\n$/, '').split('\n');
  lab.modo = 'traza'; lab.traza = { cargando: true, codigo, lang }; if (vista === 'lab') PINTA.lab();
  let r = lang === 'py' && PL ? await PL.ejecutarConDatos(codigo, entradas, { traza: true }) : null;
  let conDojo = false;
  if (!r || (r.error && r.error.clase === 'CargaFallida')) { conDojo = !!r; r = await E.ejecutarConDatos(codigo, lang, entradas, { traza: true }); }
  const salida = r.eventos.filter(ev => ev.t === 'out').map(ev => ev.s).join('');
  const usoDatos = r.eventos.some(ev => ev.t === 'in') || (r.error && /pidió un dato/.test(r.error.message));
  lab.traza = { pasos: r.traza || [], salida, error: r.error, codigo, lang, usoDatos, cortada: r.cortada || (r.traza || []).length >= 3000, conDojo };
  lab.paso = 0; if (vista === 'lab') PINTA.lab();
}
function vistaTraza() {
  const T = lab.traza;
  const volver = h('button', { class: 'btn', onclick: () => { lab.modo = 'editar'; PINTA.lab(); } }, '← Volver al editor');
  if (T.cargando) return [h('div', { class: 'tarjeta' }, h('p', { class: 'tenue' }, 'Preparando el paso a paso…'))];
  const datos = h('textarea', { class: 'campo mono', id: 'datos-traza', rows: '3', 'aria-label': 'Datos de entrada, uno por línea', placeholder: 'Un dato por línea' }); datos.value = lab.datos;
  datos.addEventListener('change', () => { lab.datos = datos.value; });
  const panelDatos = (T.usoDatos || lab.datos) ? h('section', { class: 'tarjeta' }, h('h2', null, 'Datos de entrada'),
    h('p', { class: 'tenue' }, 'Lo que «escribe el usuario» cuando el programa pide datos. Uno por línea.'), datos,
    h('div', { class: 'fila' }, h('button', { class: 'btn', onclick: () => { lab.datos = datos.value; pasoAPaso(); } }, 'Repetir con estos datos'))) : null;
  if (!T.pasos.length) {
    const er = T.error;
    return [h('div', { class: 'fila' }, volver), h('section', { class: 'tarjeta' }, h('h2', null, 'No se puede seguir paso a paso'),
      h('p', null, er ? (er.linea ? `Línea ${er.linea}: ` : '') + er.message : 'El programa no tiene instrucciones.'), er && er.pista ? h('p', { class: 'tenue' }, er.pista) : null,
      h('p', { class: 'tenue' }, er && /pidió un dato/.test(er.message) ? 'Escribe abajo los datos que pide y repite.' : 'Corrige el error en el editor y vuelve a intentarlo.')), panelDatos];
  }
  const n = T.pasos.length, k = Math.max(0, Math.min(lab.paso, n - 1)), p = T.pasos[k], prev = k > 0 ? T.pasos[k - 1] : null;
  const ir_ = x => { lab.paso = Math.max(0, Math.min(n - 1, x)); PINTA.lab(); const b = $('#traza-sig'); if (b) b.focus({ preventScroll: true }); };
  const antes = new Map((prev ? prev.vars : []).map(v => [v.n + '|' + v.donde, v.v]));
  const rango = h('input', { type: 'range', min: '0', max: String(n - 1), value: String(k), 'aria-label': 'Elegir paso', oninput: e => ir_(+e.target.value) });
  const controles = h('div', { class: 'controles-traza' },
    h('button', { class: 'btn chico', onclick: () => ir_(0), disabled: k === 0 || null, 'aria-label': 'Primer paso' }, '⏮'),
    h('button', { class: 'btn chico', onclick: () => ir_(k - 1), disabled: k === 0 || null, 'aria-label': 'Paso anterior' }, '◀ Anterior'),
    h('span', { class: 'num contador', 'aria-live': 'polite' }, `Paso ${k + 1} de ${n}`),
    h('button', { class: 'btn chico primario', id: 'traza-sig', onclick: () => ir_(k + 1), disabled: k === n - 1 || null, 'aria-label': 'Paso siguiente' }, 'Siguiente ▶'),
    h('button', { class: 'btn chico', onclick: () => ir_(n - 1), disabled: k === n - 1 || null, 'aria-label': 'Último paso' }, '⏭'));
  const estado = p.fin ? h('p', { class: 'estado-traza fin' }, 'El programa terminó.')
    : p.error ? h('p', { class: 'estado-traza err' }, `Error en la línea ${p.linea}: ${p.error}`)
    : h('p', { class: 'estado-traza' }, `▶ Ahora se va a ejecutar la línea ${p.linea}`, p.pila.length ? h('span', { class: 'insignia ai', style: 'margin-left:8px' }, 'Dentro de ' + p.pila.map(f => f + '()').join(' › ')) : null);
  const codigo = bloqueCodigo(T.codigo, T.lang, { actual: p.fin ? 0 : p.linea });
  const vars = p.vars.length ? h('table', { class: 'variables' }, h('thead', null, h('tr', null, h('th', null, 'Variable'), h('th', null, 'Valor'), h('th', null, 'Tipo'))),
    h('tbody', null, ...p.vars.map(v => { const cambio = !prev || antes.get(v.n + '|' + v.donde) !== v.v; return h('tr', { class: cambio && k > 0 ? 'cambio' : '' }, h('td', { class: 'mono' }, v.n, v.donde ? h('small', { class: 'tenue' }, ' ' + v.donde) : null), h('td', { class: 'mono valor' }, v.v), h('td', { class: 'tenue' }, v.t)); })))
    : h('p', { class: 'tenue' }, 'Todavía no hay variables.');
  setTimeout(() => { const li = document.querySelector('#v-lab .codigo li.actual'); if (li) li.scrollIntoView({ block: 'nearest' }); }, 0);
  return [h('div', { class: 'entre' }, volver, h('span', { class: 'tenue', style: 'font-size:12.5px' }, 'Teclado: ← y → para moverte')),
    h('section', { class: 'tarjeta traza' }, controles, rango, estado,
      h('div', { class: 'dos' }, h('div', { class: 'pila' }, codigo), h('div', { class: 'pila' }, h('span', { class: 'etiqueta' }, 'Variables'), vars,
        h('span', { class: 'etiqueta' }, 'Lo que se ha mostrado'), salidaBloque(T.salida.slice(p.desde || 0, p.salida)))),
      T.cortada ? h('p', { class: 'tenue', style: 'font-size:13px' }, 'Solo se registran los primeros 3.000 pasos.') : null,
      T.conDojo ? h('p', { class: 'tenue', style: 'font-size:13px' }, 'Python completo no se pudo cargar: este paso a paso usa el intérprete del Dojo, que entiende solo una parte de Python.') : null),
    panelDatos];
}
let comprobando = false;
async function comprobar() {
  const x = D.ejercicioPorId(lab.ejercicio); if (!x || !editor || comprobando) return;
  const ejercicioId = lab.ejercicio, lang = lab.lang, codigo = editor.ta.value;
  let conCPython = null;
  if (usaCPython()) {
    const caja = $('#resultados'); if (caja) { caja.textContent = ''; caja.append(h('p', { class: 'tenue', role: 'status' }, 'Comprobando con Python…')); }
    comprobando = true; try { conCPython = await PL.compruebaPruebas(codigo, x.ej.pruebas); } finally { comprobando = false; }
    if (lab.ejercicio !== ejercicioId || lab.lang !== lang || vista !== 'lab') return;   // se cambió de ejercicio o de lenguaje mientras tanto
    if (!conCPython) aviso('Python completo no está disponible ahora: se comprobó con el intérprete del Dojo, que entiende solo una parte de Python.', 6000);
  }
  resultados = conCPython || D.compruebaEjercicio(codigo, lang, x.ej.pruebas);
  if (resultados.every(r => r.ok)) {
    const r = N.registraEjercicio(P.d, D, ejercicioId, lang); trataPuntos(r, true); ultimoFallo = null;
    if (r.cinturon) U.celebra(r.cinturon, `Dominaste «${x.tema.titulo}» resolviendo su ejercicio: +${N.PUNTOS.ejercicio + N.PUNTOS.cinturon} puntos. Siguiente tema: «${temaActual().titulo}».`);
    else aviso(r.nuevo ? `Ejercicio resuelto en ${NL[lang]}: +${N.PUNTOS.ejercicio} puntos.` : 'Sigue funcionando. Bien.', 5000);
  } else {
    const f = resultados.find(r => !r.ok);
    ultimoFallo = f.error ? { tipo: 'error', linea: f.error.linea, mensaje: f.error.message } : { tipo: 'prueba', entradas: f.entradas, esperado: f.esperado, salida: f.salida };
    trataPuntos(N.registraFallo(P.d, N.PUNTOS.ejercicioFallo, 'codigo'), false); aviso(`El ejercicio aún no pasa las pruebas: −${-N.PUNTOS.ejercicioFallo} puntos. Mira qué falla abajo.`, 4500);
    if (f.error && f.error.linea) editor.marca(f.error.linea);
    lab.datos = f.entradas.join('\n');
  }
  pintaResultados(); pintaPistaLab();
}
function pintaResultados() {
  const caja = $('#resultados'); if (!caja) return; caja.textContent = '';
  if (!resultados) return;
  const todos = resultados.every(r => r.ok);
  caja.append(h('p', { role: 'status' }, h('b', null, todos ? 'Todas las pruebas pasan.' : `Pasan ${resultados.filter(r => r.ok).length} de ${resultados.length} pruebas.`), todos ? ' Ejercicio resuelto.' : ' Mira la que falla (con «Paso a paso» verás qué hace tu programa con esos datos):'));
  resultados.forEach((r, k) => caja.append(h('div', { class: 'prueba ' + (r.ok ? 'si' : 'no') },
    h('b', null, `${r.ok ? '✓' : '✗'} Prueba ${k + 1}`, r.entradas.length ? h('span', { class: 'tenue', style: 'font-weight:400' }, ` · el usuario escribe: ${r.entradas.join(', ')}`) : null),
    r.ok ? null : h('div', null, h('span', { class: 'etiqueta' }, 'Esperaba'), h('pre', null, r.esperado)),
    r.ok ? null : h('div', null, h('span', { class: 'etiqueta' }, r.error ? 'Error' : 'Salió'), h('pre', null, r.error ? `Línea ${r.error.linea}: ${r.error.message}` : (r.salida || '(nada)'))))));
}
function pintaPistaLab() {
  const caja = $('#pista-lab'); if (!caja) return; caja.textContent = '';
  if (!editor) return;
  const x = lab.ejercicio ? D.ejercicioPorId(lab.ejercicio) : null;
  caja.append(botonTutor(ultimoFallo ? 'Pedir una pista' : 'Que revise mi código', () => {
    let estado = 'El código funciona sin errores.';
    if (ultimoFallo && ultimoFallo.tipo === 'error') estado = ultimoFallo.contexto || `Da un error en la línea ${ultimoFallo.linea}: ${ultimoFallo.mensaje}`;
    else if (ultimoFallo && ultimoFallo.tipo === 'prueba') estado = `Una prueba falla. ${ultimoFallo.entradas.length ? 'El usuario escribe: ' + ultimoFallo.entradas.join(', ') + '. ' : ''}Se esperaba:\n${ultimoFallo.esperado}\nY salió:\n${ultimoFallo.salida || '(nada)'}`;
    const motorUsado = usaCPython() && !(PL.info && PL.info.caido) ? 'Se ejecutó con CPython 3 real (Python completo, con su biblioteca estándar).' : lab.lang === 'py' || lab.lang === 'cpp' ? 'Se ejecutó con el intérprete educativo del Dojo, que entiende solo una parte del lenguaje: si un error parece ir contra código válido, dilo y no culpes al alumno.' : '';
    const conLineas = editor.ta.value.split('\n').map((l, i) => `${String(i + 1).padStart(3)}| ${l}`).join('\n');
    return `${REGLAS_TUTOR}\n\nReglas de honestidad: basa tu explicación en el resultado real que te doy; no inventes errores. Si el problema es un límite del laboratorio (no del código), dilo claramente. Las líneas van numeradas: usa esos números.\n\n${x ? 'El ejercicio es:\n' + x.ej.enunciado + '\n\n' : ''}Lenguaje: ${NL[lab.lang]}. ${motorUsado}\nSu código (con número de línea):\n${conLineas}\n\nResultado: ${estado}\n\nDale UNA pista concreta, de 2 a 4 frases, para que encuentre el problema por sí mismo. No escribas el código resuelto ni la línea corregida completa. Si el código ya está bien, díselo y sugiere una mejora pequeña.`;
  }));
}
let reinicioArmado = false, labCompleto = false;
/* Pantalla completa del laboratorio: el editor y la consola ocupan toda la ventana (Esc para salir) */
function pantallaCompleta(forzar) {
  labCompleto = forzar === undefined ? !labCompleto : forzar;
  const c = $('#lab-caja'); if (c) c.classList.toggle('lab-completo', labCompleto);
  document.body.classList.toggle('con-lab-completo', labCompleto);
  const b = $('#lab-caja [aria-label="Pantalla completa"]'); if (b) b.setAttribute('aria-pressed', String(labCompleto));
  if (editor && editor.foco) editor.foco();
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && labCompleto && !e.defaultPrevented && !document.querySelector('.cm-tooltip-autocomplete, .cm-panel.cm-search')) pantallaCompleta(false); });
function estadoConsola(texto, clase) { const e = $('#estado-consola'); if (e) { e.textContent = texto; e.className = 'estado-consola' + (clase ? ' ' + clase : ''); } }
/* Editores de un archivo para los motores web ya disponibles en Proyectos. */
function pintaLaboratorioWeb(el, tabs) {
  const lang = lab.lang;
  const inicial = {
    js: 'const nombre = prompt("¿Cómo te llamas?");\nconsole.log("Hola,", nombre);\n',
    php: '<?php\n$nombre = trim(readline("¿Cómo te llamas? "));\necho "Hola, " . $nombre . PHP_EOL;\n'
  };
  if (editor && editor.destruir) editor.destruir();
  const borrador = ls.get('borrador-libre-' + lang, inicial[lang]);
  editor = (window.EditorLab ? window.EditorLab.crear : U.editor)({
    valor: borrador, lang,
    alCambiar: texto => ls.set('borrador-libre-' + lang, texto),
    alEjecutar: () => boton.click()
  });
  const datos = h('textarea', { class: 'campo mono', id: 'lab-web-entrada', rows: '3', 'aria-label': 'Datos de entrada, uno por línea',
    oninput: e => ls.set('lab-entrada-' + lang, e.target.value) });
  datos.value = ls.get('lab-entrada-' + lang, '');
  const salida = h('pre', { class: 'consola', id: 'consola', role: 'region', 'aria-label': 'Consola', tabindex: '0' });
  const estado = h('span', { class: 'tenue', role: 'status' });
  const boton = h('button', { class: 'btn primario', id: 'btn-ejecutar', onclick: async () => {
    const codigo = editor.ta.value;
    if (ejec && ejec.activo) { ejec.detener(); return; }
    const control = { activo: true, detener() { this.activo = false; boton.textContent = 'Ejecutar'; estado.textContent = 'Detenido'; } };
    ejec = control; boton.textContent = 'Detener'; estado.textContent = 'Ejecutando…'; salida.textContent = '';
    try {
      const r = await window.EjecutorWeb.ejecutar({ lang, codigo, entradas: datos.value ? datos.value.replace(/\n$/, '').split('\n') : [],
        limiteMs: 8000, alProgreso: texto => { if (control.activo) estado.textContent = texto; } });
      if (!control.activo || !el.contains(salida)) return;
      salida.textContent = [r.salida, ...(r.errores || []).map(e => (e.linea ? 'Línea ' + e.linea + ': ' : '') + e.mensaje)].filter(Boolean).join('\n');
      estado.textContent = r.errores && r.errores.length ? 'Terminó con un error' : 'Terminó bien';
    } catch (error) {
      if (control.activo && el.contains(salida)) { salida.textContent = error.message || 'No se pudo ejecutar el programa.'; estado.textContent = 'Error'; }
    } finally {
      control.activo = false;
      if (ejec === control) { ejec = null; boton.textContent = 'Ejecutar'; }
    }
  } }, 'Ejecutar');
  el.append(h('div', { class: 'columna' }, tabs,
    h('div', { class: 'lab lab-web', id: 'lab-web-caja' },
      h('div', { class: 'lab-editor' }, h('div', { class: 'fila barra-editor' }, boton, estado), editor.el),
      h('div', { class: 'lab-salida' }, h('div', { class: 'pila' },
        h('label', { for: 'lab-web-entrada' }, 'Datos de entrada, uno por línea'), datos, salida)))));
}

PINTA.lab = function () {
  const el = $('#v-lab'); reinicioArmado = false;
  const tabs = h('div', { class: 'chips pestanas-seccion', role: 'tablist', 'aria-label': 'Lenguaje' }, ...[...LANGS, 'js', 'php', 'html', 'proyectos'].map(l => h('button', { class: 'chip' + (l === 'proyectos' ? ' chip-proyectos' : ''), role: 'tab', 'aria-label': l === 'proyectos' ? 'Proyectos' : l === 'html' ? 'HTML y CSS' : NL[l], title: l === 'proyectos' ? 'Proyectos' : l === 'html' ? 'HTML y CSS' : NL[l], 'aria-selected': String(lab.lang === l), onclick: () => {
    if (lab.lang === l) return; detenerEjecucion(); if (lab.lang === 'proyectos') VP.salir(); lab.lang = l; ls.set('lab-lang', l); resultados = null; ultimoFallo = null; avisosRun = []; lab.modo = 'editar';
    lab.ejercicio = null; PINTA.lab();
  } }, l === 'proyectos' ? h('span', { class: 'marca-lenguaje proyectos', 'aria-hidden': 'true', html: ICONOS.lab }) : l === 'html' ? [U.marcaLang('html'), U.marcaLang('css')] : U.marcaLang(l))));
  el.classList.toggle('ancho', lab.lang === 'proyectos');
  /* Proyectos: el IDE de varios archivos (vista-proyectos.js). No se repinta si ya está montado. */
  if (lab.lang === 'proyectos') {
    if (el.querySelector('#ide-raiz')) return;
    el.textContent = ''; const caja = h('div', { id: 'ide-raiz' }); el.append(tabs, caja); VP.mostrar(caja); return;
  }
  el.textContent = '';
  if (['js', 'php'].includes(lab.lang)) { pintaLaboratorioWeb(el, tabs); return; }
  if (lab.lang === 'html') { el.append(h('div', { class: 'columna' }, tabs, ...pintaHtml())); return; }
  const x = lab.ejercicio ? D.ejercicioPorId(lab.ejercicio) : null;
  const nTema = x ? D.temas.indexOf(x.tema) + 1 : 0;
  const cab = x ? h('div', { class: 'pila' },
      U.cabezaVista({ migas: [['Laboratorio', () => abrirLab({ lang: lab.lang })], [`Tema ${nTema}: ${x.tema.titulo}`, () => abrirTema(x.tema.id)]], titulo: `Ejercicio ${x.tema.ejercicios.findIndex(e2 => e2.id === lab.ejercicio) + 1}`, marca: U.marcaLang(lab.lang, 'grande') }),
      h('section', { class: 'tarjeta enunciado-lab', 'aria-label': 'Enunciado' },
        h('div', { class: 'entre' }, h('span', { class: 'etiqueta' }, 'Enunciado'),
          h('div', { class: 'chips' }, ...x.tema.ejercicios.map((e2, j) => h('button', { class: 'chip', 'aria-pressed': String(e2.id === lab.ejercicio), onclick: () => abrirLab({ lang: lab.lang, ejercicio: e2.id }) }, `Ejercicio ${j + 1}${N.ejercicioHecho(P.d, e2.id) ? ' ✓' : ''}`)))),
        h('p', { style: 'white-space:pre-line' }, x.ej.enunciado),
        (P.d.ejercicios[lab.ejercicio] || {})[lab.lang] ? h('span', { class: 'insignia bien' }, `Resuelto en ${NL[lab.lang]}`) : null,
        h('div', { class: 'fila' }, h('button', { class: 'btn plano', onclick: () => abrirTema(x.tema.id) }, 'Ver la lección'), h('button', { class: 'btn plano', onclick: () => abrirLab({ lang: lab.lang }) }, 'Salir al espacio libre'))))
    : U.cabezaVista({ titulo: 'Laboratorio', marca: U.marcaLang(lab.lang, 'grande'),
      desc: `Escribe ${NL[lab.lang]} y ejecútalo aquí mismo, sin instalar nada. Con «Paso a paso» ves qué hace cada línea y cómo cambian las variables.`,
      extra: h('details', { class: 'que-entiende' }, h('summary', null, 'Qué entiende'),
        lab.lang === 'py' && PL
          ? h('div', { class: 'tenue' }, h('p', null, h('b', null, 'Python 3 completo (CPython). '), 'Todo el lenguaje y su biblioteca estándar: import de math, random, ast, operator, json, re, datetime…, comillas triples, *args, lambdas, clases, generadores, decoradores, excepciones y más. input() pide los datos en la consola.'),
              h('p', null, h('b', null, 'Dibujar: '), 'import turtle funciona aquí: los trazos salen en un lienzo encima de la consola y lo puedes guardar como imagen.'),
              h('p', null, h('b', null, 'Lo que no hay en el navegador: '), 'ventanas de escritorio (tkinter), procesos, red y bibliotecas externas que se instalan con pip (numpy, pygame…). Si usas algo de eso, el laboratorio te dirá que es un límite suyo, no un error tuyo.'),
              h('p', null, 'La primera vez descarga Python (unos 6 MB); después funciona sin internet. Para varios archivos usa «Proyectos».'))
          : h('p', { class: 'tenue' }, (lab.lang === 'cpp' ? 'C++ lo ejecuta el intérprete del Dojo (en el navegador no hay un compilador real): entiende ' : 'Entiende ') + 'variables, decisiones, bucles, arreglos, funciones y texto' + (lab.lang === 'cpp' ? ', vector, string, struct, clases, punteros, map y algoritmos. Si algo válido no funciona, el laboratorio lo dirá como un límite suyo.' : '') + '. Para programas de varios archivos usa «Proyectos».')) });
  if (lab.modo === 'traza' && lab.traza) { el.append(h('div', { class: 'columna' }, tabs, cab, ...vistaTraza().filter(Boolean))); return; }
  if (editor && editor.destruir) editor.destruir();
  editor = (window.EditorLab ? window.EditorLab.crear : U.editor)({ valor: codigoInicial(), lang: lab.lang, alCambiar: v => ls.set('borrador-' + claveBorrador(), v), alEjecutar: ejecutar });
  const reiniciar = h('button', { class: 'btn plano', onclick: () => {
    if (!reinicioArmado) { reinicioArmado = true; reiniciar.textContent = '¿Seguro? Toca otra vez'; setTimeout(() => { if (reiniciar.isConnected) { reinicioArmado = false; reiniciar.textContent = 'Volver a empezar'; } }, 3000); return; }
    ls.set('borrador-' + claveBorrador(), null); if (lab.ejercicio && lab.ejercicio.endsWith('-1')) ls.set(`borrador-ej-${D.ejercicioPorId(lab.ejercicio).tema.id}-${lab.lang}`, null);
    resultados = null; ultimoFallo = null; PINTA.lab();
  } }, 'Volver a empezar');
  const letra = d => { if (editor.letra) { const n = editor.letra(d); aviso(`Letra del código: ${n} px`, 1200); } };
  const completa = h('button', { class: 'btn plano icono-lab', 'aria-label': 'Pantalla completa', title: 'Pantalla completa (Esc para salir)', 'aria-pressed': 'false', onclick: () => pantallaCompleta() }, '⛶');
  const acciones = h('div', { class: 'fila barra-editor' },
    h('button', { class: 'btn primario', id: 'btn-ejecutar', onclick: ejecutar, title: 'Ctrl + Enter' }, 'Ejecutar'),
    h('button', { class: 'btn', onclick: () => pasoAPaso(editor.ta.value) }, 'Paso a paso'),
    x ? h('button', { class: 'btn exito', onclick: comprobar }, 'Comprobar el ejercicio') : null,
    reiniciar,
    h('span', { class: 'herramientas-lab' },
      h('button', { class: 'btn plano icono-lab', 'aria-label': 'Letra más pequeña', title: 'Letra más pequeña (Ctrl + −)', onclick: () => letra(-1) }, 'A−'),
      h('button', { class: 'btn plano icono-lab', 'aria-label': 'Letra más grande', title: 'Letra más grande (Ctrl + =)', onclick: () => letra(1) }, 'A+'),
      completa),
    h('span', { class: 'atajos' }, 'Ctrl + Enter ejecuta · Ctrl + F busca · Ctrl + / comenta'));
  /* Cabecera de la consola: qué motor ejecuta, en qué estado está y herramientas (limpiar, copiar, guardar) */
  const motorTexto = usaCPython() ? (PL.info.listo ? `Python ${PL.info.version} (CPython)` : 'Python 3 (CPython)') : lab.lang === 'cpp' ? 'C++ · intérprete del Dojo' : lab.lang === 'ps' ? 'PSeInt · intérprete del Dojo' : NL[lab.lang];
  const textoConsola = () => { const c = $('#consola'); return c ? [...c.childNodes].filter(n => !(n.classList && (n.classList.contains('fin') || n.classList.contains('caja-error')))).map(n => n.textContent).join('') : ''; };
  const cabConsola = h('div', { class: 'cab-consola' },
    h('span', { class: 'etiqueta' }, 'Consola'), h('span', { class: 'estado-consola', id: 'estado-consola' }, motorTexto),
    h('span', { class: 'herramientas-lab' },
      h('button', { class: 'btn plano icono-lab', title: 'Limpiar la consola', 'aria-label': 'Limpiar la consola', onclick: () => { const c = $('#consola'); if (c && !(ejec && ejec.activo)) { c.textContent = ''; c.append(h('span', { class: 'fin' }, 'Consola limpia.')); } } }, 'Limpiar'),
      h('button', { class: 'btn plano icono-lab', title: 'Copiar lo que mostró el programa', 'aria-label': 'Copiar la salida', onclick: async () => { const t = textoConsola(); if (!t) return aviso('La consola está vacía.'); aviso(await U.copia(t) ? 'Salida copiada.' : 'No se pudo copiar.'); } }, 'Copiar'),
      h('button', { class: 'btn plano icono-lab', title: 'Guardar la salida en un archivo .txt', 'aria-label': 'Guardar la salida', onclick: () => { const t = textoConsola(); if (!t) return aviso('La consola está vacía.'); const a = h('a', { href: URL.createObjectURL(new Blob([t], { type: 'text/plain;charset=utf-8' })), download: 'salida.txt' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); } }, 'Guardar')));
  /* Separador arrastrable entre el editor y la consola (pantallas anchas). Se recuerda. */
  const separador = h('div', { class: 'separador-lab', role: 'separator', 'aria-orientation': 'vertical', 'aria-label': 'Arrastra para cambiar el ancho del editor y la consola', tabindex: '0' });
  const labCaja = h('div', { class: 'lab' + (labCompleto ? ' lab-completo' : ''), id: 'lab-caja' },
    h('div', { class: 'lab-editor' }, acciones, editor.el), separador,
    h('div', { class: 'lab-salida' }, h('div', { id: 'avisos-lab', class: 'pila' }),
      cabConsola, h('div', { class: 'sr-only', id: 'consola-anuncio', 'aria-live': 'polite' }), h('div', { class: 'consola', id: 'consola', role: 'region', 'aria-label': 'Consola', tabindex: '0' }, h('span', { class: 'fin' }, 'Pulsa «Ejecutar» para ver lo que hace tu programa.')),
      h('div', { class: 'pruebas', id: 'resultados' }), h('div', { id: 'pista-lab' })));
  const reparto = Number(ls.get('lab-reparto', 0)); if (reparto >= 30 && reparto <= 75) labCaja.style.setProperty('--reparto', reparto + '%');
  const mueve = xCliente => { const r = labCaja.getBoundingClientRect(); const pct = Math.max(30, Math.min(75, Math.round((xCliente - r.left) / r.width * 100))); labCaja.style.setProperty('--reparto', pct + '%'); ls.set('lab-reparto', pct); };
  separador.addEventListener('pointerdown', e => { e.preventDefault(); separador.setPointerCapture(e.pointerId); const mv = ev => mueve(ev.clientX); const fin = () => { separador.removeEventListener('pointermove', mv); separador.removeEventListener('pointerup', fin); }; separador.addEventListener('pointermove', mv); separador.addEventListener('pointerup', fin); });
  separador.addEventListener('keydown', e => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault(); const r = labCaja.getBoundingClientRect(); const actual = parseFloat(getComputedStyle(labCaja).getPropertyValue('--reparto')) || 58; mueve(r.left + r.width * (actual + (e.key === 'ArrowRight' ? 3 : -3)) / 100); });
  el.append(h('div', { class: 'columna' }, cab, tabs, labCaja));
  completa.setAttribute('aria-pressed', String(labCompleto));
  pintaAvisos(); pintaResultados(); pintaPistaLab(); botonesEjecucion();
  if (usaCPython()) PL.precargar();   // Python se va cargando mientras se escribe
};
document.addEventListener('keydown', e => {
  if (vista !== 'lab' || lab.modo !== 'traza' || !lab.traza || !lab.traza.pasos || e.target.closest('input, textarea, select')) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); lab.paso = Math.max(0, Math.min(lab.traza.pasos.length - 1, lab.paso + (e.key === 'ArrowRight' ? 1 : -1))); PINTA.lab(); }
});

/* HTML: vista previa al momento, en una caja aislada (sin scripts) */
let vistaT = null, editorCss = null;
function limpiaHtml(src) {
  // 1.º se quitan del texto los atributos on…= (así el navegador ni siquiera los lee); 2.º se limpia el árbol;
  // 3.º la política de seguridad de la página bloquearía cualquier script que quedara.
  const doc = new DOMParser().parseFromString(src.replace(/[\s/]on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, ' '), 'text/html');
  doc.querySelectorAll('script, iframe, object, embed, link, meta, base, frame, frameset, template').forEach(n => n.remove());
  doc.querySelectorAll('*').forEach(n => {
    for (const a of [...n.attributes]) if (/^on/i.test(a.name) || /^\s*(javascript|data|vbscript):/i.test(a.value) && /^(href|src|action|formaction|xlink:href)$/i.test(a.name)) n.removeAttribute(a.name);
    if (n.tagName === 'A') { n.setAttribute('target', '_blank'); n.setAttribute('rel', 'noopener noreferrer'); }
  });
  return doc;
}
function pintaVistaHtml() {
  const caja = $('#vista-html'); if (!caja || !editor) return;
  const src = editor.ta.value, doc = limpiaHtml(src);
  const raiz = caja.shadowRoot || caja.attachShadow({ mode: 'open' });
  raiz.innerHTML = '<style>:host{all:initial;display:block;font:16px/1.5 system-ui,sans-serif;color:#111;background:#fff}</style>' + [...doc.head.querySelectorAll('style')].map(s => s.outerHTML).join('');
  raiz.append(doc.body.cloneNode(true));
  const estiloCss = document.createElement('style');
  estiloCss.textContent = editorCss ? editorCss.ta.value : '';
  raiz.append(estiloCss);
  raiz.querySelectorAll('form').forEach(f => f.addEventListener('submit', e => e.preventDefault()));
  const lec = D.html.find(x => x.id === lab.html), checks = lec.comprobar(doc, src);
  const lista = $('#checks-html'); lista.textContent = '';
  checks.forEach(c => lista.append(h('li', { class: c.ok ? 'si' : '' }, (c.ok ? '✓ ' : '○ ') + c.texto)));
  if (checks.every(c => c.ok) && !P.d.html[lec.id]) { P.d.html[lec.id] = true; trataPuntos(N.sumaPuntos(P.d, N.PUNTOS.html, 'codigo'), true); aviso(`Lección de HTML «${lec.titulo}» completada: +${N.PUNTOS.html} puntos.`); }
}
function pintaHtml() {
  const lec = D.html.find(x => x.id === lab.html) || D.html[0];
  editor = U.editor({ valor: codigoInicial(), lang: 'html', alCambiar: v => { ls.set('borrador-' + claveBorrador(), v); clearTimeout(vistaT); vistaT = setTimeout(pintaVistaHtml, 250); } });
  editorCss = U.editor({ id: 'editor-css', etiqueta: 'Tu CSS', lang: 'css', valor: ls.get('borrador-libre-css', ''),
    alCambiar: v => { ls.set('borrador-libre-css', v); clearTimeout(vistaT); vistaT = setTimeout(pintaVistaHtml, 250); } });
  const chips = h('div', { class: 'chips' }, ...D.html.map((x, k) => h('button', { class: 'chip', 'aria-pressed': String(x.id === lab.html), onclick: () => { lab.html = x.id; ls.set('lab-html', x.id); PINTA.lab(); } }, `${k + 1}. ${x.titulo}${P.d.html[x.id] ? ' ✓' : ''}`)));
  setTimeout(pintaVistaHtml, 0);
  return [h('div', { class: 'tarjeta' }, h('span', { class: 'etiqueta' }, 'Rama extra: HTML'), chips, h('h1', null, lec.titulo), ...lec.idea.map(p => h('p', null, p)),
      h('p', null, h('b', null, 'Tu tarea: '), lec.tarea), h('ul', { class: 'checks', id: 'checks-html' })),
    h('div', { class: 'dos' }, h('div', { class: 'lab' }, h('span', { class: 'etiqueta' }, 'Tu HTML'), editor.el, h('span', { class: 'etiqueta' }, 'Tu CSS'), editorCss.el), h('div', { class: 'lab' }, h('span', { class: 'etiqueta' }, 'Así se ve'), h('div', { class: 'vista-html', id: 'vista-html' })))];
}

/* ───────────── PLAN ───────────── */
const REGLAS = [
  { e: 'Disparador', t: 'Misma señal, otra respuesta', p: 'Decide de antemano qué haces cuando llega un rato muerto: «si estoy esperando (el bus, una fila, una descarga), entonces abro el Dojo». Los planes «si… entonces» funcionan mucho mejor que las buenas intenciones: en un análisis de 94 estudios con más de 8.000 personas tuvieron un efecto entre medio y grande.', f: 'Gollwitzer y Sheeran (2006), metaanálisis de las intenciones de implementación.', u: 'https://doi.org/10.1016/S0065-2601(06)38002-1' },
  { e: 'Trabas', t: 'Ponle trabas a TikTok y quítaselas al Dojo', p: 'Lo que está a un toque gana. Saca TikTok de la pantalla de inicio, ponle un límite diario y pon el Dojo en su sitio. Abrirlo tiene que costar menos que abrir TikTok.' },
  { e: 'Recordar', t: 'Practica sacando la respuesta de tu cabeza', p: 'Por eso aquí casi todo son preguntas y no lecturas. Responder fija lo aprendido mucho más que releer: en clases reales, las preguntas cortas mejoraron lo aprendido en torno a media desviación típica.', f: 'Yang y otros (2021), metaanálisis de estudios en clase, Psychological Bulletin.', u: 'https://doi.org/10.1037/bul0000309' },
  { e: 'Espaciar', t: 'Lo que fallas vuelve, y lo que aciertas también', p: 'Cada tipo de reto tiene su calendario: si lo fallas vuelve pronto; si lo aciertas, vuelve en 1, 3, 7, 16 y 35 días. Repasar justo antes de olvidar es de lo mejor respaldado de la psicología del aprendizaje.', f: 'Carpenter, Pan y Butler (2022), Nature Reviews Psychology.', u: 'https://www.nature.com/articles/s44159-022-00089-1' },
  { e: 'Ordenar', t: 'Ordenar líneas antes de escribirlas', p: 'Los retos de ordenar líneas (los «problemas de Parsons») ayudan a practicar más rápido y con menos atascos, sobre todo a quien todavía no se ve capaz de programar, y se aprende lo mismo que escribiendo desde cero.', f: 'Hou, Ericson y Wang (2023), Universidad de Míchigan.', u: 'https://arxiv.org/abs/2311.18115' },
  { e: 'Ver', t: 'Mira lo que pasa por dentro', p: 'Con «Paso a paso» ves qué línea se ejecuta y cómo cambian las variables. Ver el programa por dentro es la forma más rápida de entender por qué falla.' },
  { e: 'Foco', t: 'Lo nuevo se aprende con calma', p: 'Los ratos cortos sirven para repasar. Un tema nuevo se aprende con un rato seguido escribiendo código sin interrupciones: el bloque de foco. Antes de empezarlo, silencia el móvil y elige qué vas a hacer.' },
  { e: 'Avisos', t: 'Que Claude te avise; no lo vigiles', p: 'Si Claude te avisa cuando termina, no hace falta estar pendiente de la pantalla. Y si te distraes, tócalo en «Me distraje»: no resta nada, sirve para que lo veas.' }
];
function selector(id, etiqueta, valor, opciones, al) {
  const s = h('select', { class: 'campo', id }, ...opciones.map(([v, n]) => h('option', { value: String(v) }, n)));
  s.value = String(valor); s.addEventListener('change', () => al(s.value));
  return h('label', { class: 'ajuste', for: id }, h('span', null, etiqueta), s);
}
PINTA.plan = function () {
  const el = $('#v-plan'); el.textContent = ''; const aj = P.d.ajustes;
  const regla = h('textarea', { class: 'campo', id: 'regla', rows: '3', maxlength: '500', 'aria-label': 'Tu regla si-entonces' }); regla.value = P.d.plan.regla;
  regla.addEventListener('change', () => { P.d.plan.regla = regla.value.trim().slice(0, 500) || P.d.plan.regla; P.cambio(); aviso('Regla guardada.'); });
  el.append(h('div', { class: 'columna' },
    tarjetaCuenta(), tarjetaLenguajes(),
    h('div', { class: 'tarjeta presentacion' }, h('h1', null, 'Tu plan contra el scroll'),
      h('p', null, 'Lo que te pasa tiene explicación: cada rato muerto (una espera, una fila, una pausa) es la señal que te lleva a TikTok. TikTok gana porque está a un toque y premia al instante. No se arregla con fuerza de voluntad: se arregla decidiendo qué haces en ese mismo momento y poniéndole trabas a lo otro.'),
      h('p', { class: 'tenue' }, 'Este Dojo está hecho para esos ratos: retos de 30 segundos en el móvil o en el PC. Y una vez al día, un bloque de foco para aprender de verdad.')),
    h('section', { class: 'tarjeta' }, h('h2', null, 'Las ideas que lo sostienen'),
      ...REGLAS.map(r => h('div', { class: 'regla' }, h('span', { class: 'insignia ai' }, r.e), h('div', null, h('h3', null, r.t), h('p', { class: 'tenue' }, r.p), r.f ? h('p', { class: 'fuente' }, 'Fuente: ', h('a', { href: r.u, target: '_blank', rel: 'noopener noreferrer' }, r.f)) : null)))),
    h('section', { class: 'tarjeta', id: 'puntos' }, h('h2', null, 'Niveles por lenguaje'),
      h('p', { class: 'tenue' }, 'Cada lenguaje que elegiste tiene su propia escalera de 13 niveles, de Aprendiz a Ingeniero de élite. Lo que practicas en un lenguaje cuenta para ese lenguaje.'),
      h('p', { class: 'tenue' }, 'Para subir de nivel hay que dominar los temas, hacer la entrega, aprobar el examen del lenguaje sin ayudas y cumplir los mínimos de Inglés y Habla.'),
      h('div', { class: 'fila' }, h('button', { type: 'button', class: 'btn chico', onclick: () => ir('perfil') }, 'Ver tus niveles'))),
    tarjetaGuia(),
    tarjetaRecordatorio(),
    h('section', { class: 'tarjeta' }, h('h2', null, 'Tu regla «si… entonces»'), h('p', { class: 'tenue' }, 'Escríbela con tus palabras. Concreta y con un momento fijo funciona mejor.'), regla),
    h('section', { class: 'tarjeta' }, h('h2', null, 'Ajustes'),
      h('div', { class: 'ajustes' },
        selector('aj-meta', 'Retos al día', aj.meta, [[10, '10'], [20, '20'], [30, '30'], [50, '50']], v => { aj.meta = +v; P.cambio(); }),
        selector('aj-meta-ingles', 'Ejercicios de inglés al día', aj.metaIngles, [[5, '5'], [10, '10'], [15, '15'], [20, '20']], v => { aj.metaIngles = +v; P.cambio(); }),
        selector('aj-foco', 'Bloque de foco', aj.foco, [[15, '15 min'], [25, '25 min'], [45, '45 min'], [60, '60 min']], v => { aj.foco = +v; P.cambio(); }),
        selector('aj-lang', 'Lenguaje de los retos', aj.lang, [['mezcla', 'Tus lenguajes'], ...langsMezcla().map(l => [l, NL[l]])], v => { aj.lang = v; P.cambio(); reto = null; }),
        selector('aj-tema-codigo', 'Colores del código', aj.temaCodigo, [['dojo', 'Los del Dojo'], ['vscode', 'Como VS Code (oscuro)']], v => { aj.temaCodigo = v; P.cambio(); aplicaTemaCodigo(); }),
        selector('aj-aspecto', 'Aspecto', aj.aspecto, [['sistema', 'Como el sistema'], ['claro', 'Claro'], ['oscuro', 'Oscuro']], v => { aj.aspecto = v; P.cambio(); U.aplicaAspecto(v); }),
        selector('aj-vibrar', 'Vibrar al responder', aj.vibrar ? 'si' : 'no', [['si', 'Sí'], ['no', 'No']], v => { aj.vibrar = v === 'si'; P.cambio(); U.vibra(18, aj.vibrar); }))),
    tarjetaApp(), tarjetaCopia(), tarjetaPrivacidad()));
};
/* ───────────── Recordatorio diario (un evento del calendario que se repite) e insignia del icono ───────────── */
const dos = n => String(n).padStart(2, '0');
function archivoRecordatorio(hora) {
  const [hh, mm] = hora.split(':').map(Number), hoy = new Date(), ahora = new Date();
  const inicio = `${hoy.getFullYear()}${dos(hoy.getMonth() + 1)}${dos(hoy.getDate())}T${dos(hh)}${dos(mm)}00`;
  const sello = `${ahora.getUTCFullYear()}${dos(ahora.getUTCMonth() + 1)}${dos(ahora.getUTCDate())}T${dos(ahora.getUTCHours())}${dos(ahora.getUTCMinutes())}00Z`;
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dojo de codigo//ES', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:dojo-diario-${Date.now()}@dojo-de-codigo`, `DTSTAMP:${sello}`, `DTSTART:${inicio}`, 'DURATION:PT25M', 'RRULE:FREQ=DAILY',
    'SUMMARY:Dojo de código: retos\\, inglés y habla', `DESCRIPTION:Tu rato de práctica. Abre el Dojo: ${URL_APP}`, `URL:${URL_APP}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Hora del Dojo', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
async function guardaRecordatorio(hora) {
  const datos = archivoRecordatorio(hora), nombre = 'dojo-recordatorio-diario.ics';
  try {
    if (enClaude) {
      const dl = await window.claude.use('downloads');
      if (!dl) { aviso('Aquí no se pueden guardar archivos. Hazlo desde la app instalable.', 5000); return; }
      await dl.save({ filename: nombre, data: datos });
    } else {
      const url = URL.createObjectURL(new Blob([datos], { type: 'text/calendar' }));
      const a = h('a', { href: url, download: nombre }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
    }
    aviso('Ábrelo y elige «Añadir» en tu calendario: sonará cada día a las ' + hora + '.', 6000);
  } catch (e) { aviso(e && e.code === 'host_unavailable' ? 'Esta app de Claude no guarda archivos: ábrelo en el navegador o en la app instalable.' : 'No se guardó el recordatorio.', 5000); }
}
/* Plan → tus lenguajes: los mismos botones de la bienvenida; al quitar uno, su avance se conserva */
function tarjetaLenguajes() {
  const n = P.d.niveles || {}, sel = { lenguajes: [...(n.lenguajes || [])], herramientas: [...(n.herramientas || [])] };
  const error = h('p', { class: 'error-campo', role: 'alert', hidden: true }), guardar = h('button', { class: 'btn primario', disabled: true, onclick: () => {
    if (!guardaSeleccion(sel, error)) return; guardar.disabled = true; aviso('Tus lenguajes quedaron guardados.');
  } }, 'Guardar mis lenguajes');
  return h('section', { class: 'tarjeta', id: 'tus-lenguajes', 'aria-labelledby': 'tus-lenguajes-t' }, h('h2', { id: 'tus-lenguajes-t' }, 'Tus lenguajes'),
    h('p', { class: 'tenue' }, 'Los que te asignó tu instructor. Si quitas uno, lo que llevas en él no se pierde: vuelve al marcarlo otra vez.'),
    eligeRutas(sel, () => { error.hidden = true; guardar.disabled = false; }), error, h('div', { class: 'fila' }, guardar));
}
function tarjetaGuia() {
  return h('section', { class: 'tarjeta', 'aria-labelledby': 'guia-t' }, h('h2', { id: 'guia-t' }, 'Cómo funciona el Dojo'),
    h('details', { class: 'desplegable' }, h('summary', null, 'Ver la guía de cada sección'), guiaDojo()));
}
function tarjetaRecordatorio() {
  let hora = ls.get('recordatorio-hora', '18:00');
  const sel = h('select', { class: 'campo', id: 'hora-recordatorio', 'aria-label': 'Hora del recordatorio', onchange: e => { hora = e.target.value; ls.set('recordatorio-hora', hora); } },
    ...Array.from({ length: 36 }, (_, k) => { const m = 6 * 60 + k * 30; const v = `${dos(Math.floor(m / 60))}:${dos(m % 60)}`; return h('option', { value: v }, v); }));
  sel.value = hora;
  return h('section', { class: 'tarjeta', id: 'recordatorio' }, h('h2', null, 'Recordatorio diario'),
    h('p', { class: 'tenue' }, 'Un aviso cada día a tu hora, para que el Dojo le gane a TikTok. Se guarda en el calendario de tu móvil o de tu PC (Google Calendar, el de Samsung, el del iPhone o Outlook) y suena aunque la app esté cerrada.'),
    h('div', { class: 'fila' }, h('label', { class: 'ajuste', for: 'hora-recordatorio' }, h('span', null, 'Hora'), sel), h('button', { class: 'btn primario', onclick: () => guardaRecordatorio(sel.value) }, 'Añadir al calendario')),
    h('p', { class: 'tenue', style: 'font-size:13px' }, 'Se descarga un archivo de calendario: ábrelo y elige «Añadir» o «Guardar». Para quitarlo, bórralo desde tu calendario.'));
}
/* El número de cosas pendientes sobre el icono de la app instalada (donde el sistema lo permite) */
function actualizaInsignia() {
  try {
    if (!navigator.setAppBadge) return;
    const n = N.pendientes(P.d, D).length + N.pendientesIngles(P.d, I).length + N.pendientesJerga(P.d, J).length;
    (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
  } catch (e) { /* sin insignia */ }
}
function tarjetaApp() {
  const partes = [h('h2', null, 'La app')];
  if (enClaude) partes.push(h('p', { class: 'tenue' }, 'Estás usando la versión dentro de Claude: guarda tu progreso en tu cuenta y tiene el tutor.'),
    h('p', null, 'La app instalable (con su icono, sin internet y con actualizaciones solas) está aquí: ', h('a', { href: URL_APP, target: '_blank', rel: 'noopener noreferrer' }, URL_APP)),
    h('p', { class: 'tenue', style: 'font-size:13px' }, 'Para llevarte tu progreso a la app instalable, usa «Copiar mi progreso» aquí abajo y pégalo allí.'));
  else if (instalada()) partes.push(h('p', null, h('span', { class: 'insignia bien' }, 'Instalada'), ' Se actualiza sola: la versión nueva se pone al abrirla o al salir de ella.'));
  else if (pedirInstalar) partes.push(h('p', { class: 'tenue' }, 'Instálala para tenerla con su icono, en su propia ventana y sin internet. Se actualiza sola.'), h('div', { class: 'fila' }, h('button', { class: 'btn primario', onclick: instalar }, 'Instalar la app')));
  else if (esIphone()) partes.push(h('p', null, 'En iPhone se instala desde Safari: toca Compartir (el cuadrado con la flecha) y luego «Añadir a la pantalla de inicio».'));
  else partes.push(h('p', { class: 'tenue' }, 'Para instalarla como app de verdad, ábrela en Chrome y elige «Instalar app» en el menú ⋮ (en el PC, el icono de instalar de la barra de direcciones). Si la instalas desde Edge, solo crea un acceso directo con su logo.'));
  partes.push(h('p', { class: 'tenue num', style: 'font-size:12.5px' }, 'Versión ' + VERSION + (/^[0-9a-f]{10}$/.test(COMPILACION) ? ' · compilación ' + COMPILACION : '')));
  if (registroSW) partes.push(h('div', { class: 'fila' }, h('button', { class: 'btn chico', id: 'buscar-version', disabled: buscandoVersion, onclick: buscaVersion }, buscandoVersion ? 'Buscando…' : 'Buscar actualizaciones')));
  return h('section', { class: 'tarjeta' }, ...partes);
}
let cargaArmada = false, borrarArmado = false;
function tarjetaCopia() {
  const salida = h('textarea', { class: 'campo mono', id: 'codigo-progreso', rows: '3', readonly: true, hidden: true, 'aria-label': 'Tu código de progreso' });
  const entrada = h('textarea', { class: 'campo mono', id: 'pegar-progreso', rows: '3', placeholder: 'Pega aquí el código (empieza por DOJO1:)', 'aria-label': 'Código de progreso de otro dispositivo' });
  const cargar = h('button', { class: 'btn', onclick: () => {
    let d; try { d = N.leeCodigoProgreso(entrada.value, D, I, J); } catch (e) { aviso(e.message, 5000); return; }
    if (!cargaArmada) { cargaArmada = true; cargar.textContent = 'Sustituye el progreso de este dispositivo. Toca otra vez'; setTimeout(() => { if (cargar.isConnected) { cargaArmada = false; cargar.textContent = 'Cargar este progreso'; } }, 4000); return; }
    cargaArmada = false; d.bienvenida = true; P.sustituye(d); reto = null; repintar(); aviso('Progreso cargado.');
  } }, 'Cargar este progreso');
  return h('section', { class: 'tarjeta' }, h('h2', null, 'Pasar tu progreso a otro dispositivo'),
    h('p', { class: 'tenue' }, 'Copia el código aquí, mándatelo (por ejemplo, por WhatsApp a ti mismo) y pégalo en el otro dispositivo.'),
    h('div', { class: 'fila' }, h('button', { class: 'btn primario', onclick: async () => {
      const c = N.codigoProgreso(P.d); salida.value = c;
      if (await U.copia(c)) aviso('Código copiado. Pégalo en el otro dispositivo.'); else { salida.hidden = false; salida.focus(); salida.select(); aviso('Selecciona el código y cópialo.'); }
    } }, 'Copiar mi progreso')), salida, entrada, h('div', { class: 'fila' }, cargar));
}
let borrarCuentaArmado = false;
function tarjetaCuenta() {
  if (!conCuentas || !P.enNube) return null;
  const s = C.sesion(); if (!s) return null;
  const borrar = h('button', { class: 'btn peligro-suave', id: 'borrar-cuenta', onclick: async () => {
    if (!borrarCuentaArmado) { borrarCuentaArmado = true; borrar.textContent = 'Se borran tu cuenta, tus datos y tu progreso para siempre. Toca otra vez'; setTimeout(() => { if (borrar.isConnected) { borrarCuentaArmado = false; borrar.textContent = 'Borrar mi cuenta'; } }, 4000); return; }
    borrarCuentaArmado = false; borrar.disabled = true;
    try { await C.borraCuenta(); VF.olvida(); ls.set('progreso', null); ls.set('progreso-de', null); P.enNube = false; P.de = null; P.d = N.NUEVO(); repintar(); pintaPie(); muestraAcceso('registro', ''); aviso('Tu cuenta y todos tus datos se borraron.', 5000); }
    catch (e) { borrar.disabled = false; aviso(e && e.message ? e.message : 'No se pudo borrar la cuenta.', 5000); }
  } }, 'Borrar mi cuenta');
  return h('section', { class: 'tarjeta', id: 'tu-cuenta' }, h('h2', null, 'Tu cuenta'),
    h('dl', { class: 'datos-cuenta' }, h('dt', null, 'Nombre'), h('dd', null, s.user.nombre || '—'), h('dt', null, 'Correo'), h('dd', null, s.user.email), h('dt', null, 'Ficha del SENA'), h('dd', null, s.user.ficha || '—')),
    h('p', { class: 'tenue' }, P.pendiente ? 'Hay cambios sin subir (sin conexión): se suben solos cuando vuelva internet.' : 'Tu progreso está guardado en tu cuenta. Entra desde cualquier aparato con tu correo y tu contraseña.'),
    VF.enCuenta(),
    h('div', { class: 'fila' }, h('button', { class: 'btn', onclick: () => saleCuenta() }, 'Cerrar sesión'), borrar));
}
function tarjetaPrivacidad() {
  const borrar = h('button', { class: 'btn peligro-suave', onclick: () => {
    if (!borrarArmado) { borrarArmado = true; borrar.textContent = 'Se borra todo y no se puede deshacer. Toca otra vez'; setTimeout(() => { if (borrar.isConnected) { borrarArmado = false; borrar.textContent = 'Borrar mi progreso'; } }, 4000); return; }
    borrarArmado = false; const n = N.NUEVO(); n.bienvenida = false; P.sustituye(n); reto = null; colaSesion.length = 0; VI.inicio(); repintar(); ir('hoy'); aviso('Progreso borrado. Empiezas de cero.');
  } }, 'Borrar mi progreso');
  return h('section', { class: 'tarjeta' }, h('h2', null, 'Tus datos'),
    h('p', { class: 'tenue' }, enClaude ? 'Tu progreso se guarda en tu cuenta de Claude, en un espacio privado que solo tú puedes leer.' : P.enNube ? 'Tu nombre, tu correo, tu ficha y tu progreso se guardan en tu cuenta (en Supabase). El instructor de tu ficha y tus compañeros pueden ver tu perfil y tu avance; tu correo es privado. Puedes borrarlo todo con «Borrar mi cuenta». La app no tiene anuncios ni rastreadores.' : 'Tu progreso se guarda solo en este dispositivo. La app no tiene anuncios, no envía datos a ningún servidor y no usa rastreadores.'),
    h('p', { class: 'tenue' }, enClaude ? 'La voz y el dictado de los ejercicios de inglés los pone Claude; tu voz no se guarda en el Dojo.' : 'Si usas el micrófono en inglés, quien convierte tu voz en texto es el navegador (en Chrome y Edge, con los servidores de Google o de Microsoft). El Dojo solo recibe el texto y no lo guarda.'),
    h('p', { class: 'tenue' }, 'El código que escribes en el laboratorio se ejecuta aquí mismo, en tu dispositivo.'),
    h('div', { class: 'fila' }, borrar));
}

/* ───────────── INGLÉS (vista-ingles.js) ───────────── */
const VE = window.VistaExamen({ P, N, D, I, J, W, U, Voz, ir, aviso, vista: () => vista, dueno: () => duenoEntrega() });
/* Rutas web: ir a los proyectos del laboratorio y los puntos de lo web (una sola vez por ejercicio, paso o proyecto) */
function irAProyectos() { if (lab.lang !== 'proyectos') { lab.lang = 'proyectos'; ls.set('lab-lang', 'proyectos'); } lab.ejercicio = null; if (vista === 'lab') { const l = $('#v-lab'); if (l) l.textContent = ''; PINTA.lab(); } else ir('lab'); }
function alAprobarWeb(x) {
  if (typeof N.sumaPuntosWeb !== 'function') return 0;
  const r = N.sumaPuntosWeb(P.d, x); if (!r || !r.nuevo) return 0;
  trataPuntos(r, true); P.cambio(); return r.delta || 0;
}
/* Logros de la práctica avanzada (rangos 6–13): una vez cada uno, validados contra el catálogo */
function alLogro(x) {
  if (typeof N.registraLogro !== 'function') return null;
  const r = N.registraLogro(P.d, x); if (r && r.nuevo) trataPuntos(r, true); P.cambio(); return r;
}
function alEvaluacionWeb(lang, bien, total) { if (typeof N.registraEvaluacionWeb !== 'function') return null; const r = N.registraEvaluacionWeb(P.d, lang, bien, total); if (r && r.nuevo) trataPuntos(r, true); P.cambio(); return r; }
/* Tu ficha: compañeros y panel del instructor (vista-perfil.js; solo con cuenta y con el SQL del panel en Supabase) */
const VF = window.VistaFicha({ P, N, D, U, ir, aviso, cuenta: conCuentas ? C : null, dueno: () => P.de,
  alCambiar: () => { if (vista === 'plan') PINTA.plan(); else if (vista === 'perfil') VPF.pinta(); else if (vista === 'ficha') VF.pinta(); } });
PINTA.ficha = () => VF.pinta();
/* Perfil (se entra tocando la foto) */
const VPF = window.VistaPerfil({ P, N, D, I, J, U, ir, aviso, cuenta: conCuentas ? C : null, ficha: () => VF.enPerfil(),
  abre: { practica: (motor, tema) => practicaParaNivel(motor, tema), unidad: id => VI.abrirUnidad(id), bloque: id => VH.abrirBloque(id), entrega: id => abrirEntrega(id), avanzada: (id, grupo) => abrirAvanzada(id, grupo), retencion: motor => repasoRetencion(motor), insignia: id => abrirInsignia(id), examen: id => VE.abreNivel(id), repaso: id => VE.abreNivel(id, true) },
  proyectos: () => VP.todos().then(l => l.length), alCambiar: () => { pintaRango(); if (vista === 'perfil') VPF.pinta(); } });
PINTA.perfil = () => { acreditaNiveles(); VPF.pinta(); };
const VA = window.VistaAvanzado ? window.VistaAvanzado({ U, D, M, W, aviso, alLogro: x => alLogro(x), logros: () => P.d.logros || {}, proyectos: () => VP, irAProyectos: () => irAProyectos(), pinta: () => VS.pinta() }) : null;
/* Lo de Estudio que antes solo vivía en el aparato ahora va en el perfil (d.estudio, se guarda en la cuenta).
   La primera vez que se lee una clave que aún está solo en el aparato, se pasa al perfil. */
const lsPerfil = {
  get(k, def) {
    const e = P.d.estudio || (P.d.estudio = {});
    if (!(k in e)) { const viejo = ls.get(k, undefined); if (viejo !== undefined && viejo !== null) { e[k] = viejo; P.cambio(); } }
    return k in e ? e[k] : def;
  },
  set(k, v) { const e = P.d.estudio || (P.d.estudio = {}); if (v === null || v === undefined) delete e[k]; else e[k] = v; P.cambio(); }
};
const VS = window.VistaEstudio({ asignados: () => asignados(), alPractica: (tema, m) => practicaNivel(tema, m), D, G: window.Estudio, W, M, U, ir, aviso, abrirLab, avanzado: VA, lsPerfil, hechosWeb: () => (P.d.web && P.d.web.hechos) || {}, alEvaluacionWeb: (l, b, t) => alEvaluacionWeb(l, b, t), proyectos: () => VP, irAProyectos: () => irAProyectos(), alAprobarWeb: x => alAprobarWeb(x), Personalizado: window.Personalizado, Armar: window.Armar, botonTutor, sample: sampleActivo, apagaTutor: () => { tutorApagado = true; }, vista: () => vista });
PINTA.estudio = () => VS.pinta();
const trataPuntosIdioma = (r, ok) => { trataPuntos(r, ok); acreditaNiveles(); };   // Inglés y Habla también cuentan para los niveles
const VH = window.VistaHabla({ P, N, J, U, Voz, ir, aviso, botonTutor, trataPuntos: trataPuntosIdioma, chipPuntos, vista: () => vista });
PINTA.habla = () => VH.pinta();
PINTA.examen = () => VE.pinta();
/* Los proyectos del laboratorio se guardan también en la cuenta (Supabase) si hay cuentas y se entró */
const nubeProyectos = conCuentas ? { activa: () => !!C.sesion() && P.enNube, usuario: () => (C.sesion() || { user: {} }).user.id, listaProyectos: C.listaProyectos, leeProyecto: C.leeProyecto, guardaProyecto: C.guardaProyecto, borraProyecto: C.borraProyecto } : null;
const VP = window.VistaProyectos({ U, IDE: window.IDE, M, E, aviso, alAprobarWeb: x => alAprobarWeb(x), alLogro: x => alLogro(x), nube: nubeProyectos });
const VI = window.VistaIngles({ P, N, I, U, Voz, ir, aviso, botonTutor, trataPuntos: trataPuntosIdioma, chipPuntos, sample: sampleActivo, apagaTutor: () => { tutorApagado = true; }, vista: () => vista });
PINTA.ingles = () => VI.pinta();

/* ───────────── Arranque ───────────── */
U.aplicaAspecto(P.d.ajustes.aspecto); aplicaTemaCodigo();
if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => U.aplicaAspecto(P.d.ajustes.aspecto));
document.querySelectorAll('.boton-instalar').forEach(b => b.addEventListener('click', instalar));
Voz.iniciar(enClaude);
VE.revisaAbandono();
pintaRango(); pintaBandas(); pintaPie(); pintaInstalar();
vista = '';
aplicaRiel();
mostrar(location.hash.slice(1) || 'hoy');
P.iniciar();
})();
