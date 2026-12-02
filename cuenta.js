/* Dojo de código · cuentas de los aprendices con Supabase (gratis): registrarse con correo, contraseña,
   nombre y ficha del SENA, entrar, salir y guardar el progreso de cada uno en la base de datos.
   Habla directamente con la API de Supabase (sin librerías). Las contraseñas las guarda Supabase
   cifradas: el Dojo solo las envía al entrar o registrarse y nunca las guarda.
   La base de datos se prepara con supabase/esquema.sql. Sin URL ni clave pública, las cuentas están
   apagadas y el Dojo funciona como siempre (progreso en el aparato o en la cuenta de Claude). */
(function (raiz) {
'use strict';
// Los dos datos públicos del proyecto (Supabase → Project Settings → API). La clave «anon» está hecha
// para ir en la página: la seguridad la ponen las reglas de la base de datos (cada uno ve solo lo suyo).
const CONFIG = { url: 'https://bfxptwtnsbwgwlchyegp.supabase.co', anon: 'sb_publishable__Tj8uxcA4equKJrFeKpC6g_o2d5vonN' };   // anon: la clave «publishable» (sb_publishable_…) o la clásica «anon» (eyJ…)

const CLAVE_SESION = 'dojo-sesion';
const lee = k => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } };
const guarda = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } };
function config() {
  // Solo en las pruebas automáticas se puede usar otro proyecto (uno de mentira)
  // (con la dirección vacía, las pruebas apagan las cuentas)
  const otra = lee('dojo-pruebas') === 1 ? lee('dojo-cuenta-config') : null;
  const c = otra && typeof otra === 'object' ? otra : CONFIG;
  return { url: String(c.url || '').replace(/\/+$/, ''), anon: String(c.anon || '') };
}
const activa = () => { const c = config(); return /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(c.url) && c.anon.length > 20; };

class ErrorCuenta extends Error { constructor(msg, codigo) { super(msg); this.codigo = codigo || ''; } }
const MENSAJES = {
  invalid_credentials: 'El correo o la contraseña no son correctos.',
  user_already_exists: 'Ya hay una cuenta con ese correo. Entra con tu contraseña.',
  email_exists: 'Ya hay una cuenta con ese correo. Entra con tu contraseña.',
  weak_password: 'La contraseña es muy débil: usa al menos 8 caracteres, con letras y números.',
  email_not_confirmed: 'Todavía no confirmaste tu correo: busca el mensaje de confirmación (también en spam).',
  over_email_send_rate_limit: 'Se enviaron demasiados correos. Espera unos minutos y vuelve a intentarlo.',
  over_request_rate_limit: 'Demasiados intentos. Espera un minuto y vuelve a intentarlo.',
  email_address_invalid: 'Ese correo no es válido.',
  validation_failed: 'Revisa los datos: el correo o la contraseña no son válidos.',
  signup_disabled: 'El registro está cerrado por ahora.',
  unexpected_failure: 'Supabase no pudo guardar la cuenta. Revisa que el nombre y la ficha sean válidos.',
  23514: 'Revisa tu nombre y tu ficha: la ficha son solo números (entre 4 y 10 cifras).'
};
async function pide(ruta, { metodo = 'GET', cuerpo, token, prefer } = {}) {
  const c = config(); if (!activa()) throw new ErrorCuenta('Las cuentas no están configuradas.', 'sin_config');
  // La clave pública va en «apikey»; «Authorization» solo lleva la sesión del aprendiz (así sirven tanto la clave
  // nueva «publishable» como la clásica «anon»)
  const cab = { apikey: c.anon, 'Content-Type': 'application/json' };
  if (token) cab.Authorization = 'Bearer ' + token; if (prefer) cab.Prefer = prefer;
  let r;
  try { r = await fetch(c.url + ruta, { method: metodo, headers: cab, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) }); }
  catch (e) { throw new ErrorCuenta('Sin conexión: revisa tu internet y vuelve a intentarlo.', 'red'); }
  let datos = null; const texto = await r.text(); try { datos = texto ? JSON.parse(texto) : null; } catch (e) { datos = null; }
  if (!r.ok) {
    const cod = (datos && (datos.error_code || datos.code || datos.error)) || String(r.status);
    const msg = MENSAJES[cod] || (r.status === 401 || r.status === 403 ? 'Tu sesión caducó: vuelve a entrar.' : (datos && (datos.msg || datos.message || datos.error_description)) || 'Algo falló al hablar con la base de datos.');
    throw new ErrorCuenta(msg, r.status === 401 ? 'sin_sesion' : cod);
  }
  return datos;
}

/* ── Sesión ── */
function sesion() { const s = lee(CLAVE_SESION); return s && s.access_token && s.user && s.user.id ? s : null; }
function ponSesion(d) {
  if (!d || !d.access_token) return null;
  const s = { access_token: d.access_token, refresh_token: d.refresh_token, expira: Date.now() + (Number(d.expires_in) || 3600) * 1000, user: { id: d.user.id, email: d.user.email, nombre: (d.user.user_metadata || {}).nombre || '', ficha: (d.user.user_metadata || {}).ficha || '' } };
  guarda(CLAVE_SESION, s); return s;
}
/* Renovar la sesión cuando está a punto de caducar. La renovación va atada a la sesión que la pidió: si mientras
   llega la respuesta se sale o se entra con otra cuenta (en esta pestaña o en otra), la respuesta no se guarda (no
   vuelve la cuenta anterior) y un error tardío no cierra la sesión nueva. */
let renovando = null;   // { rt: el refresh_token de la sesión que se renueva, promesa }
async function token() {
  const s = sesion(); if (!s) throw new ErrorCuenta('No has entrado.', 'sin_sesion');
  if (s.expira - Date.now() > 60000) return s.access_token;
  if (renovando && renovando.rt === s.refresh_token) return renovando.promesa;
  const rt = s.refresh_token, de = s.user.id, yo = { rt, promesa: null };
  const vigente = () => { const a = sesion(); return a && a.refresh_token === rt ? a : null; };
  yo.promesa = pide('/auth/v1/token?grant_type=refresh_token', { metodo: 'POST', cuerpo: { refresh_token: rt } })
    .then(d => {
      if (vigente()) return ponSesion(d).access_token;
      const a = sesion();
      if (a && a.user.id === de) return a.access_token;   // la misma cuenta ya renovó en otra pestaña (o volvió a entrar)
      throw new ErrorCuenta('La sesión cambió.', a ? 'otra_cuenta' : 'sin_sesion');
    }, e => {
      if (vigente()) { if (e.codigo !== 'red') guarda(CLAVE_SESION, null); throw e; }   // solo se cierra la sesión que falló al renovarse
      const a = sesion();
      if (a && a.user.id === de && a.expira - Date.now() > 60000) return a.access_token;   // otra pestaña ya la renovó
      throw e;
    })
    .finally(() => { if (renovando === yo) renovando = null; });
  renovando = yo;
  return yo.promesa;
}

/* ── Registrarse, entrar y salir ── */
const RE_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function validaRegistro({ nombre, correo, ficha, clave, clave2, acepta }) {
  const n = String(nombre || '').trim().replace(/\s+/g, ' ');
  if (n.length < 2 || n.length > 80) return 'Escribe tu nombre (y tu apellido).';
  if (!RE_CORREO.test(String(correo || '').trim())) return 'Escribe un correo válido, por ejemplo nombre@gmail.com.';
  if (!/^[0-9]{4,10}$/.test(String(ficha || '').trim())) return 'La ficha del SENA son solo números (entre 4 y 10 cifras).';
  if (String(clave || '').length < 8) return 'La contraseña tiene que tener al menos 8 caracteres.';
  if (!/[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(clave) || !/[0-9]/.test(clave)) return 'La contraseña tiene que tener letras y números.';
  if (clave2 !== undefined && clave !== clave2) return 'Las dos contraseñas no coinciden.';
  if (!acepta) return 'Para crear la cuenta tienes que aceptar el tratamiento de tus datos.';
  return '';
}
async function registra(datos) {
  const mal = validaRegistro(datos); if (mal) throw new ErrorCuenta(mal, 'validacion');
  const nombre = String(datos.nombre).trim().replace(/\s+/g, ' '), ficha = String(datos.ficha).trim(), correo = String(datos.correo).trim().toLowerCase();
  const d = await pide('/auth/v1/signup', { metodo: 'POST', cuerpo: { email: correo, password: datos.clave, data: { nombre, ficha, acepta_datos: true } } });
  // Si el proyecto pide confirmar el correo, Supabase no da sesión hasta que se confirme
  if (d && d.access_token) return { sesion: ponSesion(d), confirmar: false };
  return { sesion: null, confirmar: true };
}
async function entra({ correo, clave }) {
  if (!RE_CORREO.test(String(correo || '').trim()) || !clave) throw new ErrorCuenta('Escribe tu correo y tu contraseña.', 'validacion');
  const d = await pide('/auth/v1/token?grant_type=password', { metodo: 'POST', cuerpo: { email: String(correo).trim().toLowerCase(), password: clave } });
  return ponSesion(d);
}
async function sale() {
  const s = sesion(); guarda(CLAVE_SESION, null);
  if (s) { try { await pide('/auth/v1/logout', { metodo: 'POST', token: s.access_token }); } catch (e) { /* ya no hay sesión: da igual */ } }
}

/* ── Datos del aprendiz ── */
async function perfil() {
  const s = sesion(); if (!s) return null;
  const filas = await pide(`/rest/v1/perfiles?id=eq.${encodeURIComponent(s.user.id)}&select=nombre,ficha,correo`, { token: await token() });
  return filas && filas[0] ? filas[0] : { nombre: s.user.nombre, ficha: s.user.ficha, correo: s.user.email };
}
async function leeProgreso() {
  const s = sesion(); if (!s) throw new ErrorCuenta('No has entrado.', 'sin_sesion');
  const filas = await pide(`/rest/v1/progreso?id=eq.${encodeURIComponent(s.user.id)}&select=datos,actualizado`, { token: await token() });
  return filas && filas[0] ? filas[0] : null;
}
async function guardaProgreso(datos) {
  const s = sesion(); if (!s) throw new ErrorCuenta('No has entrado.', 'sin_sesion');
  await pide('/rest/v1/progreso?on_conflict=id', { metodo: 'POST', token: await token(), prefer: 'resolution=merge-duplicates,return=minimal', cuerpo: { id: s.user.id, datos, actualizado: Number(datos && datos.actualizado) || 0, modificado: new Date().toISOString() } });
}
/* ── Proyectos del laboratorio (tabla «proyectos»; si aún no existe en Supabase, codigo 'sin_tabla') ── */
const sinTabla = e => { if (e && (e.codigo === '42P01' || e.codigo === 'PGRST205' || /relation .*proyectos.* does not exist|Could not find the table/i.test(e.message || ''))) e.codigo = 'sin_tabla'; throw e; };
async function listaProyectos() {
  const s = sesion(); if (!s) throw new ErrorCuenta('No has entrado.', 'sin_sesion');
  return (await pide('/rest/v1/proyectos?select=id,nombre,modificado,borrado&order=modificado.desc', { token: await token() }).catch(sinTabla)) || [];
}
async function leeProyecto(id) {
  const s = sesion(); if (!s) throw new ErrorCuenta('No has entrado.', 'sin_sesion');
  const f = await pide(`/rest/v1/proyectos?id=eq.${encodeURIComponent(id)}&select=datos,modificado,borrado`, { token: await token() }).catch(sinTabla);
  return f && f[0] ? f[0] : null;
}
async function guardaProyecto(p) {
  const s = sesion(); if (!s) throw new ErrorCuenta('No has entrado.', 'sin_sesion');
  await pide('/rest/v1/proyectos?on_conflict=usuario,id', { metodo: 'POST', token: await token(), prefer: 'resolution=merge-duplicates,return=minimal',
    cuerpo: { usuario: s.user.id, id: p.id, nombre: String(p.nombre).slice(0, 80) || 'Proyecto', datos: p, modificado: Number(p.modificado) || 0, borrado: false } }).catch(sinTabla);
}
/* Borrar deja una marca (sin el contenido) para que el borrado llegue a los demás aparatos */
async function borraProyecto(id, cuando) {
  const s = sesion(); if (!s) throw new ErrorCuenta('No has entrado.', 'sin_sesion');
  await pide('/rest/v1/proyectos?on_conflict=usuario,id', { metodo: 'POST', token: await token(), prefer: 'resolution=merge-duplicates,return=minimal',
    cuerpo: { usuario: s.user.id, id, nombre: 'borrado', datos: {}, modificado: Number(cuando) || Date.now(), borrado: true } }).catch(sinTabla);
}
/* ── Panel del instructor y compañeros de ficha (P1) ──
   Mientras Andy no ejecute el SQL nuevo en Supabase, estas funciones fallan con codigo 'sin_tabla' y la app no
   muestra nada de esto. */
const NO_EXISTE = ['42P01', '42883', '42703', 'PGRST202', 'PGRST204', 'PGRST205'];
const sinPanel = e => { if (e && (NO_EXISTE.includes(e.codigo) || /does not exist|Could not find the (table|function)/i.test(e.message || ''))) e.codigo = 'sin_tabla'; throw e; };
const RE_FICHA = /^[0-9]{4,10}$/;
async function rpc(nombre, args) {
  if (!sesion()) throw new ErrorCuenta('No has entrado.', 'sin_sesion');
  return pide('/rest/v1/rpc/' + nombre, { metodo: 'POST', token: await token(), cuerpo: args || {} }).catch(sinPanel);
}
const RE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const id = x => { const v = String(x || ''); if (!RE_ID.test(v)) throw new ErrorCuenta('Esa ficha no existe.', 'validacion'); return v; };
/* Al entrar: { rol: 'aprendiz' | 'instructor', ficha: número de la ficha en la que está el aprendiz, o '' } */
async function miPanel() {
  const r = (await rpc('mi_panel')) || {};
  return { rol: r.rol === 'instructor' ? 'instructor' : 'aprendiz', ficha: r.ficha ? String(r.ficha) : '' };
}
/* El resumen del avance que ven los compañeros de la ficha y su instructor (nunca el correo ni los proyectos).
   «de» es la cuenta para la que se calculó: si mientras tanto entró otra, no se sube nada. */
async function guardaResumen({ companeros, instructor }, de) {
  const misma = () => { const s = sesion(); return !!s && s.user.id === de; };
  if (!de || !misma()) throw new ErrorCuenta('La sesión cambió.', 'otra_cuenta');
  const t = await token();
  if (!misma()) throw new ErrorCuenta('La sesión cambió.', 'otra_cuenta');
  await pide('/rest/v1/resumenes?on_conflict=id', { metodo: 'POST', token: t, prefer: 'resolution=merge-duplicates,return=minimal',
    cuerpo: { id: de, companeros: companeros || {}, instructor: instructor || {}, actualizado: new Date().toISOString() } }).catch(sinPanel);
}
const companeros = async () => (await rpc('companeros_de_mi_ficha')) || [];
/* Instructor: [{ id, numero, codigo, codigo_instructores, aprendices }] */
const misFichas = async () => (await rpc('mis_fichas')) || [];
const aprendicesDeFicha = async ficha => (await rpc('aprendices_de_ficha', { cual: id(ficha) })) || [];
async function creaFicha(numero) {
  const f = String(numero || '').trim(); if (!RE_FICHA.test(f)) throw new ErrorCuenta('La ficha son solo números (entre 4 y 10 cifras).', 'validacion');
  return rpc('crear_ficha', { num: f });
}
/* Aprendiz, con el código de la ficha que da el instructor: el número de la ficha, o '' si el código no existe */
async function uneFicha(codigo) {
  const c = String(codigo || '').replace(/[^0-9A-Za-z]/g, '');
  if (c.length !== 8) throw new ErrorCuenta('El código de la ficha tiene 8 letras y números, como K7PM-2QXA.', 'validacion');
  const r = await rpc('unirme_a_ficha', { clave: c }); return r ? String(r) : '';
}
/* Instructor, con el código para instructores de una ficha que creó otro: el número de la ficha, o '' si no existe */
async function comparteFicha(codigo) {
  const c = String(codigo || '').replace(/[^0-9A-Za-z]/g, '');
  if (c.length !== 10) throw new ErrorCuenta('El código para instructores tiene 10 letras y números, como H4XR7-M2QPN.', 'validacion');
  const r = await rpc('compartir_ficha', { clave: c }); return r ? String(r) : '';
}
const saleDeFicha = () => rpc('salir_de_mi_ficha');
const nuevoCodigo = async ficha => String((await rpc('nuevo_codigo_ficha', { cual: id(ficha) })) || '');
const nuevoCodigoInstructores = async ficha => String((await rpc('nuevo_codigo_instructores', { cual: id(ficha) })) || '');
const sacaDeFicha = (ficha, quien) => { const q = String(quien || ''); if (!/^[0-9A-Za-z-]{1,64}$/.test(q)) throw new ErrorCuenta('Ese aprendiz no existe.', 'validacion'); return rpc('sacar_de_ficha', { cual: id(ficha), quien: q }); };
const dejaFicha = ficha => rpc('dejar_ficha', { cual: id(ficha) });
/* true si el código valía y la cuenta ya es de instructor */
async function canjeaCodigo(codigo) {
  const c = String(codigo || '').replace(/[^0-9A-Za-z]/g, '');
  if (c.length !== 12) throw new ErrorCuenta('El código tiene 12 letras y números, como ABCD-1234-EF56.', 'validacion');
  return (await rpc('canjear_codigo_instructor', { clave: c })) === true;
}
async function borraCuenta() {
  await pide('/rest/v1/rpc/borrar_mi_cuenta', { metodo: 'POST', token: await token(), cuerpo: {} });
  guarda(CLAVE_SESION, null);
}

const Cuenta = { activa, config, sesion, registra, entra, sale, perfil, leeProgreso, guardaProgreso, listaProyectos, leeProyecto, guardaProyecto, borraProyecto, borraCuenta, miPanel, guardaResumen, companeros, misFichas, aprendicesDeFicha, creaFicha, uneFicha, comparteFicha, saleDeFicha, nuevoCodigo, nuevoCodigoInstructores, sacaDeFicha, dejaFicha, canjeaCodigo, validaRegistro, ErrorCuenta, MENSAJES };
if (typeof module !== 'undefined' && module.exports) module.exports = Cuenta; else raiz.Cuenta = Cuenta;
})(typeof window !== 'undefined' ? window : globalThis);
