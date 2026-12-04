/* Laboratorio de proyectos: la pantalla (explorador, pestañas, editor CodeMirror, consola, vista previa,
   problemas, pruebas, búsqueda en el proyecto, ajustes del editor). La lógica está en ide.js.
   CodeMirror (vendor/editor.js) y el formateador (vendor/formato.js) se cargan la primera vez que se abren
   los proyectos; si no cargan, el editor pasa a ser un área de texto y todo lo demás sigue funcionando. */
(function (raiz) {
'use strict';
raiz.VistaProyectos = function (dep) {
const { U, IDE, M, E, aviso } = dep;
const WB = () => raiz.Web, CW = () => raiz.ComprobarWeb;
const { $, h, ls } = U;
const W = () => raiz.EjecutorWeb;

/* ── Carga perezosa de scripts propios ── */
const cargados = {};
function carga(src) {
  return cargados[src] || (cargados[src] = new Promise((ok, mal) => {
    const s = document.createElement('script'); s.src = src; s.async = true;
    s.onload = () => ok(); s.onerror = () => { delete cargados[src]; mal(new Error('No se pudo cargar ' + src)); };
    document.head.append(s);
  }));
}

/* ── Estado ── */
/* Un almacén por cuenta en este aparato: cambiar de cuenta cambia de almacén y nunca borra el trabajo de otra */
let almacenDe = null, almacen = IDE.almacen();
/* Con una sesión ya abierta de la misma cuenta que usó este aparato, se arranca en su almacén */
try { const yo0 = dep.nube && dep.nube.usuario && dep.nube.usuario(); if (yo0 && ls.get('ide-dueno', null) === yo0) { almacen = IDE.almacen('dojo-proyectos-' + yo0); almacenDe = yo0; } } catch (e) { /* sin sesión */ }
const diario = IDE.diario(ls);
const AJ_DEF = { letra: 14, tab: 2, ajuste: false, autocompletar: true, mapa: true };
const st = {
  p: null, lista: [], cargando: false, estados: new Map(), vista: null, cm: null, listo: false, fallo: null,
  panel: ls.get('ide-panel', 'consola'), explorador: ls.get('ide-explorador', true), abiertasCarpetas: new Set(ls.get('ide-carpetas', [])),
  consola: [], problemas: [], pruebas: null, ejecutando: null, entradas: ls.get('ide-entradas', ''), post: ls.get('ide-post', ''), get: ls.get('ide-get', ''),
  busca: { q: '', por: '', mayus: false, palabra: false, regex: false, res: [] }, guardado: 'guardado', ajustes: Object.assign({}, AJ_DEF, ls.get('ide-ajustes', {})),
  srcdoc: ''
};
let tGuardar = null, tDiario = null, tLint = null, contenedor = null;

/* ── Guardado: diario al momento, almacén con un pequeño retardo, y al ocultar o cerrar la app ── */
function cambiado(ruta) {
  st.guardado = 'pendiente'; pintaEstado();
  clearTimeout(tDiario); tDiario = setTimeout(() => { if (st.p && ruta) diario.anota(st.p, ruta); }, 150);
  clearTimeout(tGuardar); tGuardar = setTimeout(guarda, 700);
}
async function guarda() {
  clearTimeout(tGuardar); if (!st.p) return true;
  const p = st.p, t = p.modificado; st.guardado = 'guardando'; pintaEstado();
  try { await almacen.guarda(p); diario.limpia(p.id, t); programaSubida(p); if (st.p === p && p.modificado === t) { st.guardado = 'guardado'; pintaEstado(); } return st.p === p && p.modificado === t; }
  catch (e) { st.guardado = 'error'; pintaEstado(); aviso('No se pudo guardar el proyecto: ' + (e.message || e) + '. Exporta una copia (.zip) para no perder el trabajo.', 7000); return false; }
}
async function guardaProyecto(cerrar = false) {
  const p = st.p;
  if (!p || !await guarda() || st.p !== p) return;
  if (!cerrar) { aviso('Proyecto guardado en este aparato.'); return; }
  if (st.ejecutando) detener();
  st.p = null; st.estados.clear(); ls.set('ide-ultimo', null);
  await refrescaLista(); pinta();
}
/* ── Copia en la cuenta (Supabase): cada proyecto se sube al guardarse y se baja en los otros aparatos.
   El aparato es la caché (y funciona sin internet); la cuenta, la copia que no se pierde. Gana la versión
   más reciente, sin mezclar. Los borrados dejan una marca para llegar a los demás aparatos. ── */
const nube = dep.nube || null, LIMITE_NUBE = 2800000;
st.nube = 'local'; st.grandes = new Set();
const enCuenta = () => !!(nube && nube.activa());
const estadoNube = e => e && e.codigo === 'sin_tabla' ? 'sin_tabla' : e && e.codigo === 'red' ? 'sin_red' : e && e.codigo === 'sin_sesion' ? 'local' : 'error';
const tSubidas = new Map();   // una subida pendiente por proyecto (guardar dos seguidos no pierde la del primero)
let tSubida = null;
function programaSubida(p) { if (!enCuenta()) return; clearTimeout(tSubidas.get(p.id)); if (st.nube !== 'sin_tabla') st.nube = 'subiendo'; tSubidas.set(p.id, setTimeout(() => { tSubidas.delete(p.id); subeUno(p).then(() => { if (st.nube !== 'grande') st.nube = 'ok'; pintaEstado(); }, e => { st.nube = estadoNube(e); pintaEstado(); }); }, 1500)); }
async function subeUno(p) {
  if (JSON.stringify(p).length > LIMITE_NUBE) { st.grandes.add(p.id); if (st.p && st.p.id === p.id) st.nube = 'grande'; return; }
  st.grandes.delete(p.id); await nube.guardaProyecto(p);
}
let sincronizando = null;
function sincroniza() {
  if (!enCuenta()) { if (almacenDe !== null) { almacen = IDE.almacen(); almacenDe = null; st.p = null; st.estados.clear(); if (contenedor && contenedor.isConnected) refrescaLista().then(pinta); } st.nube = 'local'; pintaEstado(); return Promise.resolve(); }
  if (sincronizando) return sincronizando;
  sincronizando = (async () => {
    let recargar = false; st.nube = 'sincronizando'; pintaEstado();
    try {
      /* En un aparato compartido: si ahora entra otra cuenta, los proyectos de la anterior se quitan del aparato
         (siguen en su cuenta). Lo que había sin cuenta pasa a ser de quien entra. */
      const yo = nube.usuario(), dueno = ls.get('ide-dueno', null);
      if (almacenDe !== yo) {
        const suyo = IDE.almacen('dojo-proyectos-' + yo);
        /* Lo hecho sin cuenta en este aparato pasa a la primera cuenta que entra (como el progreso); lo de otra
           cuenta se queda en su almacén, intacto, hasta que esa cuenta vuelva a entrar y lo suba */
        if (!dueno) for (const x of await almacen.lista()) { const q = await almacen.carga(x.id); if (q && !(await suyo.carga(q.id))) await suyo.guarda(q); }
        almacen = suyo; almacenDe = yo; st.p = null; st.estados.clear(); recargar = true;
      }
      ls.set('ide-dueno', yo);
      const clavesB = 'ide-borrados-' + yo;
      const filas = await nube.listaProyectos(), locales = await almacen.lista(), borrados = ls.get(clavesB, {}) || {};
      const plan = IDE.planSincronia(locales.map(x => ({ id: x.id, modificado: x.modificado })), filas.map(f => ({ id: f.id, modificado: Number(f.modificado) || 0, borrado: !!f.borrado })), borrados);
      for (const id of plan.bajar) {
        const f = await nube.leeProyecto(id); if (!f || f.borrado) continue;
        let q; try { q = IDE.sanea(f.datos); } catch (e) { continue; }
        q.modificado = Number(f.modificado) || q.modificado;
        if (st.p && st.p.id === id && st.guardado !== 'guardado') continue;   // aquí hay cambios sin guardar: se suben después
        await almacen.guarda(q); if (st.p && st.p.id === id) { st.p = q; st.estados.clear(); recargar = true; }
      }
      for (const id of plan.subir) { const q = await almacen.carga(id); if (q) await subeUno(q); }
      for (const id of plan.borrarLocal) { await almacen.borra(id); diario.limpia(id); if (st.p && st.p.id === id) { st.p = null; ls.set('ide-ultimo', null); recargar = true; } }
      for (const id of plan.marcarBorrado) await nube.borraProyecto(id, borrados[id]);
      for (const id of [...plan.olvidar, ...plan.marcarBorrado]) delete borrados[id];
      ls.set(clavesB, borrados);
      st.nube = st.p && st.grandes.has(st.p.id) ? 'grande' : 'ok';
      if (plan.bajar.length || plan.borrarLocal.length) recargar = true;
    } catch (e) { st.nube = estadoNube(e); }
    finally { sincronizando = null; }
    await refrescaLista();
    /* Tras cambiar de almacén, se vuelve al último proyecto abierto (si es de esta cuenta) */
    if (recargar && !st.p) { const u = ls.get('ide-ultimo', null); if (u && st.lista.some(x => x.id === u) && contenedor && contenedor.isConnected) { await abreProyecto(u); return; } }
    if (recargar && contenedor && contenedor.isConnected) pinta(); else pintaEstado();
  })();
  return sincronizando;
}
/* Borrar un proyecto: del aparato y de la cuenta (si no hay conexión, la marca queda para la próxima vez) */
/* Antes de cerrar la sesión: guardar y subir lo que falte */
async function antesDeSalir() { try { await guarda(); for (const t of tSubidas.values()) clearTimeout(t); tSubidas.clear(); if (st.p && enCuenta()) await subeUno(st.p); await sincroniza(); } catch (e) { /* sin conexión: queda en el aparato */ } }
async function borraProyecto(id) {
  await almacen.borra(id); diario.limpia(id); if (ls.get('ide-ultimo') === id) ls.set('ide-ultimo', null);
  if (!enCuenta()) return;
  const kb = 'ide-borrados-' + nube.usuario(), b = ls.get(kb, {}) || {}; b[id] = Date.now(); ls.set(kb, b);
  try { await nube.borraProyecto(id, b[id]); delete b[id]; ls.set(kb, b); } catch (e) { st.nube = estadoNube(e); }
}
window.addEventListener('online', () => { if (contenedor && contenedor.isConnected) sincroniza(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && st.guardado !== 'guardado') { if (st.p && st.p.activo) diario.anota(st.p, st.p.activo); guarda(); } });
/* Otra pestaña pudo cambiar el mismo proyecto: al volver aquí, si lo guardado es más nuevo y aquí no hay
   cambios pendientes, se carga lo nuevo (así esta pestaña no pisa el trabajo de la otra) */
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible' || !st.p || !contenedor || st.guardado !== 'guardado') return;
  try {
    const x = await almacen.carga(st.p.id);
    if (x && x.modificado > st.p.modificado && st.guardado === 'guardado') { guardaEstadoActual(); st.p = IDE.sanea(x); st.estados.clear(); pinta(); aviso('El proyecto cambió en otra pestaña: se cargó la versión más nueva.'); }
  } catch (e) { /* sin almacén: nada */ }
});
window.addEventListener('pagehide', () => { if (st.p && st.p.activo && st.guardado !== 'guardado') diario.anota(st.p, st.p.activo); });

async function refrescaLista() { try { st.lista = (await almacen.lista()).sort((a, b) => b.modificado - a.modificado); } catch (e) { st.lista = []; } }
async function abreProyecto(id) {
  await guarda();
  const x = await almacen.carga(id); if (!x) { aviso('Ese proyecto ya no existe.'); return; }
  let p; try { p = IDE.sanea(x); } catch (e) { aviso('El proyecto está dañado: ' + e.message); return; }
  const rec = diario.recupera(p);
  st.p = p; st.estados.clear(); st.consola = []; st.problemas = []; st.pruebas = null; st.srcdoc = '';
  ls.set('ide-ultimo', p.id);
  if (rec.length) { aviso(`Se recuperaron cambios sin guardar de ${rec.join(', ')}.`, 6000); await guarda(); }
  /* Un proyecto con PHP: el motor se prepara en segundo plano para que «Ejecutar» vaya al momento */
  if (W() && W().precargaPHP && Object.keys(p.archivos).some(r => IDE.langDe(r) === 'php')) W().precargaPHP().catch(() => {});
  if (W() && W().precargaPython && p.motorPy === 'completo') W().precargaPython().catch(() => {});
  pinta();
}
async function creaProyecto(nombre, plantilla, archivos, entrada, guia, guiaAv) {
  if (st.lista.length >= IDE.LIMITES.proyectos) { aviso(`Puedes tener hasta ${IDE.LIMITES.proyectos} proyectos: borra o exporta alguno.`); return; }
  let p = IDE.nuevoProyecto(nombre, plantilla);
  if (archivos) { p = IDE.sanea(Object.assign(p, { archivos, carpetas: [], abiertos: [], activo: null, entrada: entrada || '' })); p.abiertos = [p.entrada].filter(Boolean); p.activo = p.entrada || null; }
  if (guia) { p.guia = { id: guia.id, paso: guia.paso || 0, hechos: [] }; st.panel = 'guia'; }
  if (guiaAv) { p.guiaAv = { tipo: guiaAv.tipo, id: guiaAv.id }; st.panel = 'guia'; }
  await almacen.guarda(p); await refrescaLista(); await abreProyecto(p.id);
}

/* ── CodeMirror ── */
let CM = null, compLang, compTab, compAjuste, compAuto, compLetra, temaCM;
const PALABRAS = {
  js: 'console log error warn table document querySelector querySelectorAll getElementById addEventListener createElement append appendChild remove textContent innerHTML classList add toggle contains value dataset style setAttribute getAttribute preventDefault target window localStorage getItem setItem JSON parse stringify Math round floor ceil random max min abs Number parseInt parseFloat isNaN toFixed String length toUpperCase toLowerCase trim split includes startsWith endsWith slice replace replaceAll padStart Array isArray push pop shift unshift map filter reduce forEach find findIndex some every sort reverse join concat indexOf at flat Object keys values entries assign freeze Set Map has delete get set size Promise then catch finally async await fetch setTimeout setInterval clearTimeout clearInterval Date now toISOString class constructor extends super static return const let function new this typeof instanceof try throw Error',
  php: 'echo print isset empty unset array count strlen str_replace explode implode trim strtolower strtoupper ucfirst htmlspecialchars json_encode json_decode array_map array_filter array_reduce array_keys array_values in_array array_key_exists array_push array_pop sort usort ksort printf sprintf number_format round floor ceil intdiv str_contains str_starts_with match fn function return class interface trait extends implements public private protected static readonly new namespace use require require_once include include_once foreach as while for if elseif else switch case default break continue try catch finally throw declare strict_types password_hash password_verify filter_var FILTER_VALIDATE_EMAIL PDO prepare execute fetch fetchAll',
  cpp: 'include iostream string vector using namespace std int double float char bool void auto const return if else while for do switch case default break continue cout cin endl getline push_back size length substr struct class public private true false nullptr setprecision fixed iomanip algorithm sort',
  ps: 'Algoritmo FinAlgoritmo Definir Como Entero Real Caracter Cadena Logico Dimension Escribir Leer Si Entonces SiNo FinSi Mientras Hacer FinMientras Para Hasta Con Paso FinPara Repetir Hasta Que Segun FinSegun De Otro Modo Funcion FinFuncion SubProceso FinSubProceso Verdadero Falso MOD Longitud Subcadena Mayusculas Minusculas Concatenar ConvertirANumero ConvertirATexto Aleatorio Azar RC TRUNC Redon Abs'
};
function lenguaje(ruta) {
  const l = IDE.langDe(ruta);
  switch (l) {
    case 'html': case 'svg': return CM.html();
    case 'css': return CM.css();
    case 'js': case 'json': return CM.javascript();
    case 'php': return CM.php();
    case 'py': return CM.python();
    case 'cpp': return CM.cpp();
    case 'ps': return [pseint(), window.EditorLab && window.EditorLab.simbolosPseint ? window.EditorLab.simbolosPseint(CM) : []];   // ≤ ≥ ≠ ← como en PSeInt
    default: return [];
  }
}
let psLang = null;
function pseint() {
  if (psLang) return psLang;
  const KW = /^(algoritmo|finalgoritmo|proceso|finproceso|definir|como|entero|real|caracter|cadena|texto|logico|numero|dimension|escribir|imprimir|mostrar|leer|si|entonces|sino|finsi|mientras|hacer|finmientras|para|hasta|con|paso|finpara|repetir|que|segun|finsegun|de|otro|modo|caso|funcion|finfuncion|subproceso|finsubproceso|verdadero|falso|y|o|no|mod|cada|borrar|pantalla|esperar|tecla|sin|saltar)$/i;
  const sl = CM.StreamLanguage.define({
    name: 'pseint',
    token(s) {
      if (s.eatSpace()) return null;
      if (s.match('//')) { s.skipToEnd(); return 'comment'; }
      if (s.match(/^"[^"]*"?/) || s.match(/^'[^']*'?/)) return 'string';
      if (s.match(/^\d+(\.\d+)?/)) return 'number';
      if (s.match(/^[A-Za-zÁÉÍÓÚÜáéíóúüÑñ_][\wÁÉÍÓÚÜáéíóúüÑñ]*/)) return KW.test(s.current()) ? 'keyword' : s.peek() === '(' ? 'function' : 'variableName';
      s.next(); return 'operator';
    },
    languageData: { commentTokens: { line: '//' } }
  });
  psLang = sl; return sl;
}
function completarExtra(ruta) {
  const l = IDE.langDe(ruta), lista = PALABRAS[l];
  if (!lista) return [];
  const src = CM.completeFromList([...new Set(lista.split(' '))].map(w => ({ label: w, type: /^[A-Z_]{2,}$/.test(w) ? 'constant' : /^[A-Z]/.test(w) ? 'class' : l === 'ps' ? 'keyword' : 'function' })));
  return [CM.EditorState.languageData.of(() => [{ autocomplete: src }])];
}
/* Errores al escribir: el analizador del Dojo (PSeInt, Python, C++) o el árbol de sintaxis (el resto) */
function linterPara(ruta) {
  const l = IDE.langDe(ruta);
  return CM.linter(async view => {
    const doc = view.state.doc, src = doc.toString(), out = [];
    const enLinea = (n, sev, msg) => { const ln = doc.line(Math.max(1, Math.min(doc.lines, n || 1))); out.push({ from: ln.from, to: Math.max(ln.from, ln.to), severity: sev, message: msg }); };
    if (l === 'py' && raiz.PythonLab) {
      /* Python completo: la sintaxis la revisa CPython (el intérprete del Dojo solo entiende una parte) */
      const er = await raiz.PythonLab.compilar(src);
      if (er) enLinea(er.linea, 'error', er.message + (er.pista ? ' · ' + er.pista : '') + ' (' + er.original + ')');
      if (er === undefined) arbol();   // Python del Laboratorio sin cargar u ocupado: el árbol de sintaxis del editor
    } else if ((l === 'py' || l === 'cpp' || l === 'ps') && M) {
      try {
        const m = M.crear(src, l);
        if (!m.maquina) { const e = m.avanzar().error || {}; enLinea(e.linea, e.tipo === 'limitacion' ? 'info' : 'error', (e.message || 'Error') + (e.pista ? ' · ' + e.pista : '')); }
        (m.avisos || []).forEach(a => enLinea(a.linea, 'warning', a.texto));
      } catch (e) { /* el analizador no pudo: sin marcas */ }
    } else if (['js', 'json', 'css', 'html', 'php'].includes(l)) arbol();
    function arbol() {
      let n = 0;
      CM.syntaxTree(view.state).iterate({ enter: nodo => {
        if (n > 20 || !nodo.type.isError) return;
        n++; const ln = doc.lineAt(nodo.from);
        out.push({ from: nodo.from, to: Math.min(Math.max(nodo.to, nodo.from + 1), ln.to), severity: 'error', message: 'Error de sintaxis aquí: revisa lo que falta o sobra (paréntesis, llaves, comillas, «;»…).' });
      } });
    }
    st.problemas = out.map(d => ({ ruta, linea: doc.lineAt(d.from).number, severidad: d.severity, mensaje: d.message }));
    pintaContadorProblemas(); if (st.panel === 'problemas') pintaPanel();
    return out;
  }, { delay: 450 });
}
function estiloResaltado() {
  const t = CM.tags;
  return CM.HighlightStyle.define([
    { tag: [t.keyword, t.controlKeyword, t.moduleKeyword, t.operatorKeyword, t.definitionKeyword, t.modifier], color: 'var(--pz-kw)' },
    { tag: [t.string, t.special(t.string), t.regexp, t.attributeValue], color: 'var(--pz-str)' },
    { tag: [t.number, t.bool, t.null, t.atom, t.unit], color: 'var(--pz-num)' },
    { tag: [t.function(t.variableName), t.function(t.propertyName), t.standard(t.variableName)], color: 'var(--pz-fn)' },
    { tag: [t.comment, t.lineComment, t.blockComment], color: 'var(--pz-com)', fontStyle: 'italic' },
    { tag: [t.tagName, t.typeName, t.className], color: 'var(--pz-kw)' },
    { tag: [t.attributeName, t.propertyName], color: 'var(--pz-fn)' },
    { tag: [t.variableName, t.definition(t.variableName)], color: 'var(--pz-var)' },
    { tag: [t.processingInstruction, t.meta], color: 'var(--pz-com)' },
    { tag: t.invalid, color: 'var(--mal)' }
  ]);
}
async function preparaEditor() {
  if (CM || st.fallo) return;
  try { await carga('vendor/editor.js'); CM = raiz.CM; } catch (e) { st.fallo = e.message; return; }
  compLang = new CM.Compartment(); compTab = new CM.Compartment(); compAjuste = new CM.Compartment(); compAuto = new CM.Compartment(); compLetra = new CM.Compartment();
  temaCM = CM.EditorView.theme({
    '&': { color: 'var(--pz-texto)', backgroundColor: 'var(--pizarra)', height: '100%' },
    '.cm-content': { fontFamily: 'var(--f-codigo)', caretColor: 'var(--pz-texto)' },
    '.cm-gutters': { backgroundColor: 'var(--pizarra)', color: 'var(--pz-tenue)', border: 'none' },
    '.cm-activeLine': { backgroundColor: 'color-mix(in srgb, var(--pz-sel) 55%, transparent)' },
    '.cm-activeLineGutter': { backgroundColor: 'transparent', color: 'var(--pz-texto)' },
    '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': { backgroundColor: 'var(--pz-sel) !important' },
    '&.cm-focused .cm-cursor': { borderLeftColor: 'var(--pz-texto)' },
    '.cm-tooltip': { backgroundColor: 'var(--superficie)', color: 'var(--tinta)', border: '1px solid var(--linea)', borderRadius: '8px' },
    '.cm-tooltip-autocomplete ul li[aria-selected]': { backgroundColor: 'var(--ai)', color: 'var(--sobre-ai)' },
    '.cm-panels': { backgroundColor: 'var(--superficie)', color: 'var(--tinta)' },
    '.cm-searchMatch': { backgroundColor: 'color-mix(in srgb, var(--kihada-vivo) 35%, transparent)' },
    '.cm-matchingBracket': { backgroundColor: 'color-mix(in srgb, var(--pz-fn) 25%, transparent)', outline: 'none' }
  }, { dark: true });
}
function letraExt() { return CM.EditorView.theme({ '&': { fontSize: st.ajustes.letra + 'px' } }); }
function extensiones(ruta) {
  const a = st.ajustes;
  const teclas = [
    { key: 'Mod-Enter', run: () => { ejecutar(); return true; } },
    { key: 'Mod-s', run: () => { guardaProyecto(); return true; } },
    { key: 'Mod-p', run: () => { abreRapido(); return true; } },
    { key: 'Shift-Alt-f', run: () => { formatea(); return true; } },
    { key: 'Mod-Shift-f', run: () => { muestraPanel('buscar'); setTimeout(() => { const i = $('#ide-q'); if (i) i.focus(); }, 0); return true; } }
  ];
  return [
    CM.lineNumbers(), CM.highlightActiveLineGutter(), CM.highlightSpecialChars(), CM.history(), CM.foldGutter(), CM.drawSelection(), CM.dropCursor(),
    CM.EditorState.allowMultipleSelections.of(true), CM.indentOnInput(), CM.syntaxHighlighting(estiloResaltado()), CM.bracketMatching(), CM.closeBrackets(),
    CM.rectangularSelection(), CM.crosshairCursor(), CM.highlightActiveLine(), CM.highlightSelectionMatches(), CM.lintGutter(), CM.search({ top: true }),
    CM.keymap.of([...teclas, ...CM.closeBracketsKeymap, ...CM.defaultKeymap, ...CM.searchKeymap, ...CM.historyKeymap, ...CM.foldKeymap, ...CM.completionKeymap, ...CM.lintKeymap, CM.indentWithTab]),
    compLang.of([lenguaje(ruta), completarExtra(ruta), linterPara(ruta)]),
    compTab.of([CM.EditorState.tabSize.of(a.tab), CM.indentUnit.of(' '.repeat(a.tab))]),
    compAjuste.of(a.ajuste ? CM.EditorView.lineWrapping : []),
    compAuto.of(a.autocompletar ? CM.autocompletion({ activateOnTyping: true }) : []),
    compLetra.of(letraExt()), temaCM,
    CM.EditorView.updateListener.of(u => { if (u.docChanged && st.p && st.p.activo === ruta) { try { IDE.escribir(st.p, ruta, u.state.doc.toString()); cambiado(ruta); } catch (e) { aviso(e.message); } } }),
    CM.EditorView.contentAttributes.of({ tabindex: '0', 'aria-label': 'Editor de ' + ruta, spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off' })
  ];
}
function estadoDe(ruta) {
  let s = st.estados.get(ruta);
  if (!s || s.doc.toString() !== st.p.archivos[ruta]) { s = CM.EditorState.create({ doc: st.p.archivos[ruta], extensions: extensiones(ruta) }); st.estados.set(ruta, s); }
  return s;
}
function historialEditor(rehacer = false) {
  if (!CM || !st.vista) return;
  const aplicado = (rehacer ? CM.redo : CM.undo)(st.vista);
  if (!aplicado) aviso(rehacer ? 'No hay cambios para rehacer.' : 'No hay cambios para deshacer.');
  st.vista.focus();
}
function guardaEstadoActual() { if (st.vista && st.p && st.p.activo && st.vistaRuta === st.p.activo) st.estados.set(st.vistaRuta, st.vista.state); }
function montaEditor(caja) {
  const ruta = st.p.activo;
  if (!ruta) { caja.append(h('div', { class: 'ide-vacio' }, h('p', null, 'No hay ningún archivo abierto.'), h('button', { class: 'btn', onclick: () => nuevoArchivo('') }, 'Crear un archivo'))); st.vista = null; return; }
  if (CM) {
    if (st.vista) { guardaEstadoActual(); st.vista.destroy(); }
    st.vista = new CM.EditorView({ state: estadoDe(ruta), parent: caja }); st.vistaRuta = ruta;
    setTimeout(() => st.vista && st.vista.focus(), 0);
  } else {
    /* Sin CodeMirror: área de texto sencilla (sigue guardando, ejecutando y buscando) */
    const ta = h('textarea', { class: 'ide-textarea', spellcheck: 'false', 'aria-label': 'Editor de ' + ruta, oninput: () => { try { IDE.escribir(st.p, ruta, ta.value); cambiado(ruta); } catch (e) { aviso(e.message); } },
      onkeydown: e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); ejecutar(); } if (e.key === 'Tab') { e.preventDefault(); const i = ta.selectionStart; ta.setRangeText(' '.repeat(st.ajustes.tab), i, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); } } });
    ta.value = st.p.archivos[ruta]; ta.style.fontSize = st.ajustes.letra + 'px'; caja.append(ta); st.vista = null;
  }
}
function irALinea(ruta, linea, col) {
  if (!st.p || !(ruta in st.p.archivos)) return;
  if (st.p.activo !== ruta) { guardaEstadoActual(); IDE.abrir(st.p, ruta); revela(ruta); pinta(); }
  if (st.vista) {
    const d = st.vista.state.doc, ln = d.line(Math.max(1, Math.min(d.lines, linea))), pos = Math.min(ln.to, ln.from + Math.max(0, (col || 1) - 1));
    st.vista.dispatch({ selection: { anchor: pos }, scrollIntoView: true }); st.vista.focus();
  }
}
function reconfigura() {
  ls.set('ide-ajustes', st.ajustes);
  st.estados.clear();
  if (st.vista && CM) { const a = st.ajustes;
    st.vista.dispatch({ effects: [compTab.reconfigure([CM.EditorState.tabSize.of(a.tab), CM.indentUnit.of(' '.repeat(a.tab))]), compAjuste.reconfigure(a.ajuste ? CM.EditorView.lineWrapping : []), compAuto.reconfigure(a.autocompletar ? CM.autocompletion() : []), compLetra.reconfigure(letraExt())] }); }
}

/* ── Ejecutar ── */
function escribeConsola(tipo, texto) { st.consola.push({ tipo, texto: String(texto) }); if (st.consola.length > 2000) st.consola.splice(0, st.consola.length - 2000); if (st.panel === 'consola') pintaPanel(); }
function lineas(x) { return String(x || '').split('\n').filter((l, k, a) => !(k === a.length - 1 && l === '')); }
function detener() { if (st.ejecutando && st.ejecutando.detener) st.ejecutando.detener(); st.ejecutando = null; pintaBarra(); }
function parsePares(txt) { const o = {}; for (const l of String(txt).split('\n')) { const k = l.indexOf('='); if (k > 0) o[l.slice(0, k).trim()] = l.slice(k + 1).trim(); } return o; }
async function ejecutar(rutaPedida) {
  if (!st.p) return;
  if (st.ejecutando) detener();
  guardaEstadoActual();
  const d = IDE.destino(st.p, rutaPedida || undefined);
  st.consola = []; st.pruebas = null;
  if (d.tipo === 'nada') { escribeConsola('error', d.motivo); muestraPanel('consola'); return; }
  const archivos = Object.assign({}, st.p.archivos), entradas = lineas(st.entradas);
  escribeConsola('info', `▶ ${d.ruta}`);
  if (d.tipo === 'web') {
    if (!W()) { escribeConsola('error', 'La vista previa no está disponible en esta versión.'); return; }
    if (!d.ruta) { escribeConsola('error', 'Para ver el CSS hace falta una página .html que lo enlace.'); return; }
    st.srcdoc = W().vistaPrevia({ archivos, entrada: d.ruta }); muestraPanel('vista'); return;
  }
  if (d.tipo === 'js' || d.tipo === 'php') {
    if (!W()) { escribeConsola('error', `Ejecutar ${d.lang === 'js' ? 'JavaScript' : 'PHP'} no está disponible en esta versión.`); return; }
    muestraPanel('consola');
    const codigo = d.tipo === 'js' ? codigoJS(d.ruta) : archivos[d.ruta];
    let cancelado = false; st.ejecutando = { detener: () => { cancelado = true; escribeConsola('info', '■ Detenido.'); } }; pintaBarra();
    try {
      const r = await W().ejecutar({ lang: d.lang, codigo, entradas, archivos, ruta: d.ruta, entrada: d.ruta, get: parsePares(st.get), post: parsePares(st.post), limiteMs: 8000, alProgreso: t => escribeConsola('info', t + ' (la primera vez tarda unos segundos)') });
      if (cancelado) return;
      st.ejecutando = null;
      if (r.salida) lineas(r.salida).forEach(l => escribeConsola('salida', l));
      (r.errores || []).forEach(e => escribeConsola('error', (e.archivo ? `${e.archivo}${e.linea ? ', línea ' + e.linea : ''}: ` : e.linea ? `Línea ${e.linea}: ` : '') + e.mensaje));
      if (r.cortado) escribeConsola('error', 'Se cortó: tardaba demasiado (¿un bucle que no termina?).');
      escribeConsola('info', `■ Terminado en ${Math.round(r.ms || 0)} ms.`);
      if (d.tipo === 'php' && r.html) { st.srcdoc = r.html; st.htmlPhp = true; }
      else if (d.tipo === 'php' && /<(html|body|h1|p|div|form|ul|table)\b/i.test(r.salida || '')) { st.srcdoc = W().vistaPrevia({ archivos: Object.assign({}, archivos, { 'index.html': r.salida }), entrada: 'index.html' }); }
    } catch (e) { if (!cancelado) escribeConsola('error', e.message || String(e)); }
    st.ejecutando = null; pintaBarra(); pintaPanel(); return;
  }
  /* Python completo (CPython con Pyodide): módulos de la biblioteca estándar, clases, excepciones, archivos del proyecto */
  if (d.tipo === 'motor' && d.lang === 'py' && st.p.motorPy === 'completo') {
    if (!W() || !W().ejecutar) { escribeConsola('error', 'Python completo no está disponible en esta versión.'); return; }
    muestraPanel('consola');
    let cancelado = false; st.ejecutando = { detener: () => { cancelado = true; escribeConsola('info', '■ Detenido.'); st.ejecutando = null; pintaBarra(); } }; pintaBarra();
    try {
      const r = await W().ejecutar({ lang: 'python', codigo: archivos[d.ruta], entrada: d.ruta, archivos, entradas, limiteMs: 10000, alProgreso: t => escribeConsola('info', t + ' (la primera vez tarda unos segundos)') });
      if (cancelado) return;
      if (r.salida) lineas(r.salida).forEach(l => escribeConsola('salida', l));
      (r.errores || []).forEach(e => escribeConsola('error', (e.archivo ? `${e.archivo}${e.linea ? ', línea ' + e.linea : ''}: ` : e.linea ? `Línea ${e.linea}: ` : '') + e.mensaje));
      if (r.cortado) escribeConsola('error', 'Se cortó: tardaba demasiado (¿un bucle que no termina?).');
      escribeConsola('info', `■ Terminado en ${Math.round(r.ms || 0)} ms.`);
    } catch (e) { if (!cancelado) escribeConsola('error', e.message || String(e)); }
    st.ejecutando = null; pintaBarra(); pintaPanel(); return;
  }
  /* PSeInt, Python, C++: el motor del Dojo, con consola que pide datos */
  muestraPanel('consola');
  const cola = entradas.slice(), base = st.consola.length;
  let ctl = null;
  ctl = E.ejecutar(archivos[d.ruta], d.lang, {
    /* Los eventos del motor son acumulativos (el último texto va creciendo): se rehace su parte de la consola */
    salida: evs => {
      const out = []; let texto = '';
      const vuelca = () => { if (texto) { lineas(texto).forEach(l => out.push({ tipo: 'salida', texto: l })); texto = ''; } };
      for (const ev of evs) {
        if (ev.t === 'borrar') { out.length = 0; texto = ''; continue; }
        if (ev.t === 'out') { texto += ev.s; continue; }
        if (ev.t === 'in') { if (texto && !texto.endsWith('\n')) texto += ev.s + '\n'; else { vuelca(); out.push({ tipo: 'entrada', texto: ev.s }); } }
      }
      vuelca();
      st.consola = st.consola.slice(0, base).concat(out); if (st.panel === 'consola') pintaPanel();
    },
    pide: () => { if (cola.length) ctl.enviar(cola.shift()); else { st.pideDato = true; pintaPanel(); } },
    avisos: av => av.forEach(a => escribeConsola('aviso', `Línea ${a.linea}: ${a.texto}`)),
    error: e => { escribeConsola('error', `Línea ${e.linea || '?'}: ${e.message}${e.pista ? ' · ' + e.pista : ''}`); fin(); },
    fin: () => { escribeConsola('info', '■ Terminado.'); fin(); },
    detenido: () => { escribeConsola('info', '■ Detenido.'); fin(); }
  });
  function fin() { st.ejecutando = null; st.pideDato = false; pintaBarra(); pintaPanel(); }
  st.ejecutando = { detener: () => ctl.detener(), enviar: v => { st.pideDato = false; ctl.enviar(v); } };
  pintaBarra();
}
/* JavaScript de varios archivos: los .js del proyecto como en una página, el de entrada el último */
function codigoJS(entrada) {
  const otros = Object.keys(st.p.archivos).filter(r => IDE.langDe(r) === 'js' && r !== entrada && !/(^|\/)pruebas?[^/]*\.js$/.test(r)).sort();
  return otros.length ? [...otros, entrada].map(r => st.p.archivos[r]).join('\n;\n') : st.p.archivos[entrada];
}
async function probar() {
  if (!st.p) return;
  const ruta = Object.keys(st.p.archivos).find(r => /(^|\/)pruebas?\.js$/.test(r));
  if (!ruta) { aviso('Crea un archivo pruebas.js con prueba("nombre", () => igual(a, b)) para probar tu código.', 6000); return; }
  if (!W()) { aviso('Las pruebas de JavaScript no están disponibles en esta versión.'); return; }
  guardaEstadoActual();
  st.pruebas = { cargando: true }; muestraPanel('pruebas');
  const r = await W().ejecutar({ lang: 'js', codigo: IDE.codigoPruebas(st.p, ruta), entradas: [], limiteMs: 8000 });
  const x = IDE.leePruebas(r.salida || '');
  st.pruebas = x ? Object.assign(x, { errores: r.errores || [], cortado: r.cortado }) : { resultados: [], salida: r.salida || '', errores: r.errores || [{ mensaje: 'Las pruebas no llegaron a terminar.' }], cortado: r.cortado };
  pintaPanel(); pintaContadorPruebas();
}
async function formatea() {
  if (!st.p || !st.p.activo) return;
  const ruta = st.p.activo, l = IDE.langDe(ruta);
  if (!['html', 'css', 'js', 'json', 'svg'].includes(l)) { aviso('El formateo automático está para HTML, CSS, JavaScript y JSON.'); return; }
  try { await carga('vendor/formato.js'); } catch (e) { aviso('No se pudo cargar el formateador.'); return; }
  const F = raiz.Formato, o = { indent_size: st.ajustes.tab, end_with_newline: true, max_preserve_newlines: 2 };
  const src = st.p.archivos[ruta];
  const out = l === 'css' ? F.css(src, o) : l === 'html' || l === 'svg' ? F.html(src, Object.assign({ indent_inner_html: false, extra_liners: [] }, o)) : F.js(src, o);
  if (out === src) { aviso('Ya estaba bien formateado.'); return; }
  if (st.vista) st.vista.dispatch({ changes: { from: 0, to: st.vista.state.doc.length, insert: out } });
  else { IDE.escribir(st.p, ruta, out); cambiado(ruta); pinta(); }
  aviso('Formateado.');
}

/* ── Acciones con archivos ── */
function pregunta(titulo, valor, ayuda) {
  return new Promise(ok => {
    const d = h('dialog', { class: 'dialogo-ide', 'aria-label': titulo });
    const i = h('input', { class: 'campo', value: valor || '', spellcheck: 'false', autocapitalize: 'off' });
    const err = h('p', { class: 'mal', role: 'alert', style: 'font-size:13px;min-height:1em' });
    const f = h('form', { method: 'dialog', onsubmit: e => { e.preventDefault(); if (!i.value.trim()) { err.textContent = 'Escribe un nombre.'; return; } d.close(); ok(i.value.trim()); } },
      h('h2', null, titulo), ayuda ? h('p', { class: 'tenue', style: 'font-size:13px' }, ayuda) : null, i, err,
      h('div', { class: 'fila' }, h('button', { class: 'btn primario', type: 'submit' }, 'Aceptar'), h('button', { class: 'btn', type: 'button', onclick: () => { d.close(); ok(null); } }, 'Cancelar')));
    d.append(f); d.addEventListener('close', () => { setTimeout(() => d.remove(), 0); ok(null); }); document.body.append(d); d.showModal(); i.select();
  });
}
function confirma(texto, boton = 'Borrar') {
  return new Promise(ok => {
    const d = h('dialog', { class: 'dialogo-ide', role: 'alertdialog', 'aria-label': texto });
    d.append(h('p', null, texto), h('div', { class: 'fila' }, h('button', { class: 'btn peligro', onclick: () => { d.close(); ok(true); } }, boton), h('button', { class: 'btn', autofocus: true, onclick: () => { d.close(); ok(false); } }, 'Cancelar')));
    d.addEventListener('close', () => { setTimeout(() => d.remove(), 0); ok(false); }); document.body.append(d); d.showModal();
  });
}
/* Despliega las carpetas que llevan a un archivo, para que se vea en el explorador */
function revela(ruta) { let c = IDE.carpetaDe(ruta); while (c) { st.abiertasCarpetas.add(c); c = IDE.carpetaDe(c); } ls.set('ide-carpetas', [...st.abiertasCarpetas]); }
async function nuevoArchivo(carpeta) {
  const r = await pregunta('Nuevo archivo', carpeta ? carpeta + '/' : '', 'Puedes poner carpetas: css/estilos.css. La extensión decide el lenguaje (.html .css .js .php .py .cpp .psc).');
  if (!r) return;
  try { const ruta = IDE.crearArchivo(st.p, r, ''); guardaEstadoActual(); IDE.abrir(st.p, ruta); revela(ruta); cambiado(); pinta(); } catch (e) { aviso(e.message); }
}
async function nuevaCarpeta(carpeta) {
  const r = await pregunta('Nueva carpeta', carpeta ? carpeta + '/' : ''); if (!r) return;
  try { const c = IDE.crearCarpeta(st.p, r); st.abiertasCarpetas.add(c); cambiado(); pinta(); } catch (e) { aviso(e.message); }
}
async function renombra(ruta) {
  const r = await pregunta('Renombrar o mover', ruta, 'Cambia el nombre o la carpeta (por ejemplo js/app.js).'); if (!r || r === ruta) return;
  try { guardaEstadoActual(); const n = IDE.renombrar(st.p, ruta, r); revela(n + '/x'); for (const k of [...st.estados.keys()]) if (k === ruta || k.startsWith(ruta + '/')) st.estados.delete(k); cambiado(); pinta(); aviso(`Ahora es «${n}».`); } catch (e) { aviso(e.message); }
}
async function borra(ruta, carpeta) {
  if (!await confirma(carpeta ? `¿Borrar la carpeta «${ruta}» y todo lo que tiene?` : `¿Borrar «${ruta}»?`)) return;
  try { IDE.borrar(st.p, ruta); for (const k of [...st.estados.keys()]) if (k === ruta || k.startsWith(ruta + '/')) st.estados.delete(k); cambiado(); pinta(); } catch (e) { aviso(e.message); }
}
async function duplica(ruta) {
  try { const n = IDE.crearArchivo(st.p, IDE.nombreLibre(st.p, ruta), st.p.archivos[ruta]); IDE.abrir(st.p, n); cambiado(); pinta(); } catch (e) { aviso(e.message); }
}
function descarga(nombre, datos, tipo) {
  const url = URL.createObjectURL(new Blob([datos], { type: tipo }));
  const a = h('a', { href: url, download: nombre }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
const nombreArchivo = s => (s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '') || 'proyecto');
function exporta() { if (!st.p) return; descarga(nombreArchivo(st.p.nombre) + '.zip', IDE.aZip(st.p), 'application/zip'); aviso('Proyecto exportado (.zip).'); }
function importa(nuevo) {
  const i = h('input', { type: 'file', accept: '.zip,application/zip,.html,.css,.js,.json,.php,.py,.cpp,.h,.psc,.md,.txt,.svg', multiple: true, hidden: true });
  i.addEventListener('change', async () => {
    const fs = [...i.files]; i.remove(); if (!fs.length) return;
    try {
      if (fs.length === 1 && /\.zip$/i.test(fs[0].name)) {
        const r = await IDE.deZip(new Uint8Array(await fs[0].arrayBuffer()));
        if (!Object.keys(r.archivos).length) { aviso('El .zip no tiene archivos de texto que se puedan abrir.'); return; }
        await creaProyecto(r.carpeta || fs[0].name.replace(/\.zip$/i, ''), 'vacio', r.archivos);
        aviso(`Importado: ${Object.keys(r.archivos).length} archivos${r.omitidos.length ? ` (${r.omitidos.length} omitidos: ${r.omitidos.slice(0, 3).map(o => `${o.ruta}, ${o.motivo}`).join('; ')}${r.omitidos.length > 3 ? '…' : ''})` : ''}.`, 7000);
        return;
      }
      if (nuevo || !st.p) await creaProyecto('Importado', 'vacio');
      let n = 0;
      for (const f of fs) {
        if (f.size > IDE.LIMITES.bytesArchivo) { aviso(`«${f.name}» pesa más de 1 MB.`); continue; }
        const texto = await f.text(); const ruta = IDE.nombreLibre(st.p, IDE.normaliza(f.name));
        IDE.crearArchivo(st.p, ruta, texto); IDE.abrir(st.p, ruta); n++;
      }
      cambiado(); pinta(); aviso(`${n} ${n === 1 ? 'archivo importado' : 'archivos importados'}.`);
    } catch (e) { aviso('No se pudo importar: ' + e.message, 6000); }
  });
  document.body.append(i); i.click();
}

/* ── Abrir rápido (Ctrl+P) ── */
function abreRapido() {
  if (!st.p) return;
  const d = h('dialog', { class: 'dialogo-ide rapido', 'aria-label': 'Abrir archivo' });
  const i = h('input', { class: 'campo', placeholder: 'Nombre del archivo…', 'aria-label': 'Buscar archivo', spellcheck: 'false', role: 'combobox', 'aria-controls': 'rapido-lista', 'aria-expanded': 'true' });
  const ul = h('ul', { id: 'rapido-lista', role: 'listbox' });
  let sel = 0, res = [];
  const filtra = () => {
    const q = i.value.toLowerCase(); res = Object.keys(st.p.archivos).filter(r => { let k = 0; for (const c of r.toLowerCase()) if (c === q[k]) k++; return k === q.length; }).slice(0, 30);
    sel = Math.min(sel, Math.max(0, res.length - 1)); ul.textContent = '';
    res.forEach((r, k) => ul.append(h('li', { role: 'option', 'aria-selected': String(k === sel), onclick: () => elige(r) }, h('b', null, IDE.nombreDe(r)), h('small', null, ' ' + IDE.carpetaDe(r)))));
  };
  const elige = r => { d.close(); guardaEstadoActual(); IDE.abrir(st.p, r); revela(r); pinta(); };
  i.addEventListener('input', () => { sel = 0; filtra(); });
  i.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { sel = Math.min(res.length - 1, sel + 1); filtra(); e.preventDefault(); } if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); filtra(); e.preventDefault(); } if (e.key === 'Enter' && res[sel]) { e.preventDefault(); elige(res[sel]); } });
  d.append(i, ul); d.addEventListener('close', () => setTimeout(() => d.remove(), 0)); document.body.append(d); d.showModal(); filtra();
}

/* ── Pintar ── */
const ICO = {
  archivo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>',
  carpeta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg>',
  stop: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg>'
};
/* Colores con contraste ≥ 4,5:1 con el texto blanco (WCAG AA) */
const COLOR_LANG = { html: '#B3471E', css: '#2160C4', js: '#806200', json: '#5E5E5E', php: '#555E9E', py: '#2C5F96', cpp: '#3B66A0', ps: '#22704F', md: '#5E5E5E', txt: '#5E5E5E', svg: '#B3471E' };
const marcaLang = ruta => h('span', { class: 'marca-lang', style: `--c:${COLOR_LANG[IDE.langDe(ruta)] || '#999'}`, 'aria-hidden': 'true' }, (IDE.extension(ruta) || '·').slice(0, 3));

function pintaEstado() {
  const e = $('#ide-estado'); if (!e) return;
  const local = { guardado: 'Guardado', pendiente: 'Cambios…', guardando: 'Guardando…', error: 'No se pudo guardar' }[st.guardado];
  const NUBE = { ok: ' · en tu cuenta', subiendo: ' · subiendo a tu cuenta…', sincronizando: ' · sincronizando…', sin_red: ' · sin conexión: se subirá al volver', sin_tabla: ' · solo en este aparato (falta preparar la cuenta)', error: ' · no se pudo subir a tu cuenta', grande: ' · demasiado grande para la cuenta: solo en este aparato', local: enCuenta() ? '' : nube ? ' · solo en este aparato (entra con tu cuenta para guardarlo)' : ' · en este aparato' };
  e.textContent = local + (st.guardado === 'guardado' ? NUBE[st.nube] || '' : '');
  e.className = 'ide-estado ' + st.guardado + (st.guardado === 'guardado' && ['sin_tabla', 'error', 'grande'].includes(st.nube) ? ' aviso-nube' : '');
  e.title = st.nube === 'sin_tabla' ? 'La base de datos de la cuenta aún no tiene la tabla de proyectos (supabase/esquema.sql).' : '';
}
function pintaBarra() {
  const b = $('#ide-ejecutar'); if (!b) return;
  const corre = !!st.ejecutando;
  b.innerHTML = (corre ? ICO.stop : ICO.play) + `<span>${corre ? 'Detener' : 'Ejecutar'}</span>`;
  b.className = 'btn ' + (corre ? 'peligro' : 'primario'); b.title = corre ? 'Detener' : 'Ejecutar (Ctrl + Enter)';
}
function pintaContadorProblemas() {
  const t = $('#ide-tab-problemas'); if (!t) return;
  const n = st.problemas.length; t.querySelector('.n').textContent = n ? String(n) : ''; t.classList.toggle('hay', n > 0);
}
function pintaContadorPruebas() {
  const t = $('#ide-tab-pruebas'); if (!t || !st.pruebas || !st.pruebas.resultados) return;
  const r = st.pruebas.resultados, ok = r.filter(x => x.ok).length; t.querySelector('.n').textContent = r.length ? `${ok}/${r.length}` : '';
  t.classList.toggle('hay', ok < r.length);
}
function muestraPanel(p) { st.panel = p; ls.set('ide-panel', p); document.querySelectorAll('.ide-pestanas-panel [role=tab]').forEach(t => t.setAttribute('aria-selected', String(t.dataset.p === p))); pintaPanel(); alaVista($('.ide-abajo')); }
/* En pantallas estrechas el panel (consola, vista previa…) queda debajo del editor: al usarlo, se lleva a la vista */
function alaVista(el) {
  if (!el || window.innerWidth >= 900) return;
  const r = el.getBoundingClientRect(); if (r.top >= 0 && r.top < window.innerHeight - 140) return;
  el.scrollIntoView({ block: 'start' });
}
function pintaPanel() {
  const c = $('#ide-panel'); if (!c) return; c.textContent = '';
  if (st.panel === 'consola') {
    const caja = h('div', { class: 'consola ide-consola', role: 'log', 'aria-live': 'polite' },
      ...(st.consola.length ? st.consola.map(l => h('div', { class: 'linea-consola ' + l.tipo }, l.tipo === 'entrada' ? '› ' + l.texto : l.texto)) : [h('span', { class: 'fin' }, 'Pulsa «Ejecutar» (Ctrl + Enter). Lo que muestre tu programa aparece aquí.')]));
    c.append(caja);
    if (st.ejecutando && st.ejecutando.enviar && st.pideDato) {
      const i = h('input', { class: 'campo mono', placeholder: 'Escribe el dato y pulsa Intro', 'aria-label': 'Dato para el programa', onkeydown: e => { if (e.key === 'Enter') { st.ejecutando.enviar(i.value); } } });
      c.append(i); setTimeout(() => i.focus(), 0);
    }
    c.append(h('details', { class: 'ide-datos' }, h('summary', null, 'Datos de entrada, GET y POST'),
      h('label', null, h('span', { class: 'etiqueta' }, 'Entrada (un dato por línea: input(), prompt(), cin, Leer, fgets(STDIN))'), h('textarea', { class: 'campo mono', rows: 3, oninput: e => { st.entradas = e.target.value; ls.set('ide-entradas', st.entradas); } }, st.entradas)),
      h('div', { class: 'dos-col' },
        h('label', null, h('span', { class: 'etiqueta' }, '$_GET en PHP (clave=valor por línea)'), h('textarea', { class: 'campo mono', rows: 2, oninput: e => { st.get = e.target.value; ls.set('ide-get', st.get); } }, st.get)),
        h('label', null, h('span', { class: 'etiqueta' }, '$_POST en PHP (clave=valor por línea)'), h('textarea', { class: 'campo mono', rows: 2, oninput: e => { st.post = e.target.value; ls.set('ide-post', st.post); } }, st.post)))));
    caja.scrollTop = caja.scrollHeight;
  } else if (st.panel === 'vista') {
    if (!st.srcdoc) { c.append(h('p', { class: 'tenue' }, 'Ejecuta una página .html (o un .php que genere HTML) para verla aquí.')); return; }
    const f = h('iframe', { class: 'ide-vista', title: 'Vista previa', sandbox: 'allow-scripts allow-forms allow-modals', referrerpolicy: 'no-referrer' });
    f.srcdoc = st.srcdoc; st.iframe = f;
    c.append(h('div', { class: 'fila' }, h('button', { class: 'btn chico', onclick: () => { f.srcdoc = st.srcdoc; } }, 'Recargar'), h('span', { class: 'tenue', style: 'font-size:12.5px' }, 'Aislada: sin acceso a tus datos ni a internet. Lo que muestre con console.log sale en la consola.')), f);
  } else if (st.panel === 'problemas') {
    if (!st.problemas.length) { c.append(h('p', { class: 'tenue' }, 'Sin problemas en el archivo abierto.')); return; }
    c.append(h('ul', { class: 'ide-problemas' }, ...st.problemas.map(x => h('li', null, h('button', { class: 'enlace ' + x.severidad, onclick: () => irALinea(x.ruta, x.linea) }, h('b', null, `${x.severidad === 'error' ? 'Error' : 'Aviso'} · línea ${x.linea}`), ' ', x.mensaje)))));
  } else if (st.panel === 'pruebas') {
    const r = st.pruebas;
    if (!r) { c.append(h('p', { class: 'tenue' }, 'Escribe pruebas en pruebas.js — prueba("nombre", () => igual(suma(2, 3), 5)) — y pulsa «Probar». También hay cierto(valor) y lanza(() => …).')); return; }
    if (r.cargando) { c.append(h('p', { class: 'tenue' }, 'Probando…')); return; }
    const okN = r.resultados.filter(x => x.ok).length;
    c.append(h('p', null, h('b', { class: okN === r.resultados.length && r.resultados.length ? 'bien' : 'mal' }, `${okN} de ${r.resultados.length} pruebas pasan`)),
      h('ul', { class: 'checks' }, ...r.resultados.map(x => h('li', { class: x.ok ? 'si' : '' }, (x.ok ? '✓ ' : '✗ ') + x.nombre + (x.error ? ' — ' + x.error : '')))),
      ...(r.errores || []).map(e => h('p', { class: 'mal' }, (e.linea ? `Línea ${e.linea}: ` : '') + e.mensaje)),
      r.salida ? h('pre', { class: 'consola' }, r.salida) : null);
  } else if (st.panel === 'buscar') {
    const B = st.busca;
    const corre = () => { try { B.res = IDE.buscar(st.p, B.q, B); B.error = ''; } catch (e) { B.res = []; B.error = e.message; } pintaPanel(); setTimeout(() => { const i = $('#ide-q'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 0); };
    const op = (k, t, tip) => h('button', { class: 'chip', 'aria-pressed': String(!!B[k]), title: tip, onclick: () => { B[k] = !B[k]; corre(); } }, t);
    c.append(h('div', { class: 'ide-buscar' },
      h('input', { id: 'ide-q', class: 'campo mono', placeholder: 'Buscar en el proyecto', 'aria-label': 'Buscar en el proyecto', value: B.q, oninput: e => { B.q = e.target.value; clearTimeout(B.t); B.t = setTimeout(corre, 200); } }),
      op('mayus', 'Aa', 'Distinguir mayúsculas'), op('palabra', 'ab', 'Palabra completa'), op('regex', '.*', 'Expresión regular')),
      h('div', { class: 'ide-buscar' }, h('input', { class: 'campo mono', placeholder: 'Reemplazar por', 'aria-label': 'Reemplazar por', value: B.por, oninput: e => { B.por = e.target.value; } }),
        h('button', { class: 'btn chico', disabled: !B.res.length, onclick: async () => {
          if (!await confirma(`¿Reemplazar ${B.res.length} coincidencias en ${new Set(B.res.map(x => x.ruta)).size} archivos?`, 'Reemplazar')) return;
          guardaEstadoActual(); try { const n = IDE.reemplazar(st.p, B.q, B.por, B); st.estados.clear(); cambiado(); aviso(`${n} reemplazos.`); pinta(); corre(); } catch (e) { aviso(e.message); }
        } }, 'Reemplazar todo')),
      B.error ? h('p', { class: 'mal' }, B.error) : null,
      B.q && !B.error ? h('p', { class: 'tenue', style: 'font-size:13px' }, `${B.res.length}${B.res.length >= 500 ? '+' : ''} coincidencias`) : null,
      h('ul', { class: 'ide-resultados' }, ...B.res.slice(0, 300).map(x => h('li', null, h('button', { class: 'enlace', onclick: () => irALinea(x.ruta, x.linea, x.col) },
        h('span', { class: 'tenue mono' }, `${x.ruta}:${x.linea}`), ' ', h('span', { class: 'mono' }, x.texto.slice(Math.max(0, x.col - 30), x.col - 1)), h('mark', null, x.texto.substr(x.col - 1, x.largo)), h('span', { class: 'mono' }, x.texto.slice(x.col - 1 + x.largo, x.col + 60)))))));
  } else if (st.panel === 'guia' && st.p.guia && proyectoGuiado()) {
    pintaGuia(c);
  } else if (st.panel === 'guia' && st.p.guiaAv && avanzadoGuiado()) {
    pintaGuiaAv(c);
  } else if (st.panel === 'ajustes') {
    const A = st.ajustes, cambia = (k, v) => { A[k] = v; reconfigura(); pintaPanel(); };
    c.append(h('div', { class: 'ide-ajustes' },
      h('label', null, 'Tamaño de letra ', h('input', { type: 'range', min: 11, max: 24, value: A.letra, oninput: e => { A.letra = +e.target.value; reconfigura(); e.target.nextSibling.textContent = A.letra + ' px'; } }), h('span', { class: 'num' }, A.letra + ' px')),
      h('label', null, 'Sangría ', h('select', { class: 'campo', onchange: e => cambia('tab', +e.target.value) }, ...[2, 4].map(n => h('option', { value: n, selected: n === A.tab }, n + ' espacios')))),
      h('label', { class: 'casilla' }, h('input', { type: 'checkbox', checked: A.ajuste, onchange: e => cambia('ajuste', e.target.checked) }), ' Ajustar líneas largas'),
      h('label', { class: 'casilla' }, h('input', { type: 'checkbox', checked: A.autocompletar, onchange: e => cambia('autocompletar', e.target.checked) }), ' Autocompletar mientras escribes'),
      h('h3', null, 'Atajos'),
      h('dl', { class: 'atajos-ide' }, ...[['Ctrl + Z', 'Deshacer edición'], ['Ctrl + Shift + Z', 'Rehacer edición'], ['Ctrl + Enter', 'Ejecutar'], ['Ctrl + S', 'Guardar ahora (se guarda solo)'], ['Ctrl + P', 'Abrir archivo por nombre'], ['Ctrl + F / Ctrl + H', 'Buscar / reemplazar en el archivo'], ['Ctrl + Shift + F', 'Buscar en todo el proyecto'], ['Shift + Alt + F', 'Formatear'], ['Ctrl + /', 'Comentar'], ['Ctrl + Espacio', 'Sugerencias'], ['Alt + clic', 'Varios cursores'], ['Ctrl + Shift + [ / ]', 'Plegar / desplegar']].flatMap(([k, v]) => [h('dt', null, h('kbd', null, k)), h('dd', null, v)])),
      st.fallo ? h('p', { class: 'mal' }, 'El editor avanzado no pudo cargar (' + st.fallo + '): se usa uno sencillo.') : null));
  }
}
/* ── Proyecto avanzado (rangos 11–13): mantenimiento, pruebas, refactorización, diseño o integración ── */
function avanzadoGuiado() { const PA = raiz.ProyectosAvanzados; return PA && st.p && st.p.guiaAv ? PA.itemDe(st.p.guiaAv.tipo, st.p.guiaAv.id) : null; }
const NOMBRE_AV = { mantenimiento: 'Mantenimiento de código ajeno', tests: 'Escribir pruebas', refactor: 'Refactorización', diseno: 'Diseño de un sistema', integracion: 'Integración full-stack' };
function pintaGuiaAv(c) {
  const g = st.p.guiaAv, item = avanzadoGuiado();
  c.append(h('div', { class: 'pila guia-ide' }, h('span', { class: 'etiqueta' }, NOMBRE_AV[g.tipo] || g.tipo), h('h3', null, item.titulo || item.id),
    h('p', { style: 'white-space:pre-line' }, item.enunciado),
    item.interfaz && g.tipo === 'diseno' ? h('p', { class: 'tenue', style: 'font-size:13px' }, 'Interfaz que deben ofrecer los módulos: ' + Object.entries(item.interfaz).map(([f, fs]) => `${f}: ${[].concat(fs).join(', ')}`).join(' · ')) : null,
    h('div', { class: 'fila' }, h('button', { class: 'btn primario chico', id: 'ide-comprobar-paso', onclick: comprobarAv }, 'Comprobar mi trabajo'),
      st.guiaRes && st.guiaRes.ok ? h('span', { class: 'insignia bien' }, '¡Superado!') : null),
    st.guiaRes ? h('div', { class: 'pila' }, h('b', { class: st.guiaRes.ok ? 'bien' : 'mal' }, st.guiaRes.ok ? 'Todo correcto.' : `${st.guiaRes.resultados.filter(x => x.ok).length} de ${st.guiaRes.resultados.length} comprobaciones`),
      h('ul', { class: 'checks' }, ...st.guiaRes.resultados.map(x => h('li', { class: x.ok ? 'si' : '' }, (x.ok ? '✓ ' : '○ ') + x.que, !x.ok && x.detalle ? h('small', { class: 'tenue', style: 'display:block' }, x.detalle) : null)))) : null));
}
async function comprobarAv() {
  const g = st.p.guiaAv, item = avanzadoGuiado(); if (!item) return;
  guardaEstadoActual(); const b = $('#ide-comprobar-paso'); if (b) { b.disabled = true; b.textContent = 'Comprobando…'; }
  let r; try { r = await raiz.ProyectosAvanzados.corrigeProyecto(g.tipo, item, st.p.archivos); } catch (e) { r = { ok: false, resultados: [{ ok: false, que: 'No se pudo comprobar', detalle: e.message || String(e) }] }; }
  st.guiaRes = r;
  if (r.ok && dep.alLogro) { const x = dep.alLogro({ tipo: g.tipo, id: g.id, lang: item.lang }); aviso('¡Superado!' + (x && x.delta ? ` +${x.delta} puntos.` : '')); }
  pintaPanel();
}
/* ── Proyecto guiado: el paso actual, comprobarlo y pasar al siguiente ── */
function proyectoGuiado() { const W_ = WB(); return W_ && st.p && st.p.guia ? W_.proyectos.find(x => x.id === st.p.guia.id) : null; }
function pintaGuia(c) {
  const g = st.p.guia, pr = proyectoGuiado(), paso = pr.pasos[g.paso], ultimo = g.paso + 1 >= pr.pasos.length, hecho = g.hechos.includes(g.paso);
  c.append(h('div', { class: 'pila guia-ide' },
    h('span', { class: 'etiqueta' }, `${pr.titulo} · paso ${g.paso + 1} de ${pr.pasos.length}`), h('h3', null, paso.titulo), h('p', { style: 'white-space:pre-line' }, paso.enunciado || pr.enunciado),
    h('div', { class: 'fila' }, h('button', { class: 'btn primario chico', id: 'ide-comprobar-paso', onclick: comprobarPaso }, 'Comprobar el paso'),
      hecho && !ultimo ? h('button', { class: 'btn chico', onclick: siguientePaso }, 'Ir al paso siguiente →') : null,
      hecho && ultimo ? h('span', { class: 'insignia bien' }, '¡Proyecto terminado!') : null,
      h('details', { class: 'ide-solucion' }, h('summary', null, 'Ver la solución de este paso'), h('ul', null, ...Object.keys(paso.solucion || {}).map(r => h('li', null, h('button', { class: 'enlace', onclick: () => verSolucion(r, paso.solucion[r]) }, r)))))),
    st.guiaRes ? h('div', { class: 'pila' }, h('b', { class: st.guiaRes.ok ? 'bien' : 'mal' }, st.guiaRes.ok ? 'Paso superado.' : `${st.guiaRes.resultados.filter(x => x.ok).length} de ${st.guiaRes.resultados.length} comprobaciones`),
      h('ul', { class: 'checks' }, ...st.guiaRes.resultados.map(x => h('li', { class: x.ok ? 'si' : '' }, (x.ok ? '✓ ' : '○ ') + (x.archivo ? x.archivo + ': ' : '') + x.que, !x.ok && x.detalle ? h('small', { class: 'tenue', style: 'display:block' }, x.detalle) : null)))) : null));
}
async function comprobarPaso() {
  const g = st.p.guia, pr = proyectoGuiado(); if (!pr || !CW()) return;
  guardaEstadoActual(); st.guiaRes = { ok: false, resultados: [] }; pintaPanel();
  const b = $('#ide-comprobar-paso'); if (b) { b.disabled = true; b.textContent = 'Comprobando…'; }
  const r = await CW().pasoProyecto(pr.pasos[g.paso], st.p.archivos); st.guiaRes = r;
  if (r.ok && !g.hechos.includes(g.paso)) {
    g.hechos.push(g.paso); cambiado();
    let pts = dep.alAprobarWeb ? dep.alAprobarWeb({ tipo: 'paso', id: pr.pasos[g.paso].id, proyectoId: pr.id }) : 0;
    if (g.paso + 1 >= pr.pasos.length && dep.alAprobarWeb) pts += dep.alAprobarWeb({ tipo: 'proyecto', id: pr.id });
    aviso((g.paso + 1 >= pr.pasos.length ? '¡Proyecto terminado!' : 'Paso superado.') + (pts ? ` +${pts} puntos.` : ''));
  }
  pintaPanel();
}
async function siguientePaso() {
  const g = st.p.guia, pr = proyectoGuiado(), sig = pr.pasos[g.paso + 1]; if (!sig) return;
  if (!await confirma('El paso siguiente empieza con sus propios archivos de partida (los de tu solución actual quedan en la carpeta «mi-paso-' + (g.paso + 1) + '»). ¿Seguir?', 'Seguir')) return;
  guardaEstadoActual();
  const copia = 'mi-paso-' + (g.paso + 1);
  for (const [r, v] of Object.entries(st.p.archivos)) if (!/^mi-paso-\d+\//.test(r)) { try { IDE.crearArchivo(st.p, IDE.nombreLibre(st.p, copia + '/' + r), v); } catch (e) { /* lleno */ } }
  for (const [r, v] of Object.entries(sig.archivos)) { if (r in st.p.archivos) IDE.escribir(st.p, r, v); else IDE.crearArchivo(st.p, r, v); }
  g.paso++; st.guiaRes = null; st.estados.clear(); cambiado(); pinta();
}
function verSolucion(ruta, texto) {
  const d = h('dialog', { class: 'dialogo-ide', 'aria-label': 'Solución de ' + ruta, style: 'width:min(820px, calc(100vw - 32px))' });
  d.append(h('h2', null, 'Solución: ' + ruta), U.bloqueCodigo(texto, IDE.langDe(ruta) === 'css' ? 'html' : IDE.langDe(ruta)), h('button', { class: 'btn', onclick: () => d.close() }, 'Cerrar'));
  d.addEventListener('close', () => setTimeout(() => d.remove(), 0)); document.body.append(d); d.showModal();
}
function pintaArbol(nodo, nivel) {
  const out = [];
  for (const n of nodo.hijos) {
    if (n.tipo === 'carpeta') {
      const abierta = st.abiertasCarpetas.has(n.ruta);
      out.push(h('li', { role: 'treeitem', 'aria-expanded': String(abierta), 'aria-level': nivel },
        h('div', { class: 'nodo', style: `--n:${nivel - 1}` },
          h('button', { class: 'nombre-nodo', onclick: () => { abierta ? st.abiertasCarpetas.delete(n.ruta) : st.abiertasCarpetas.add(n.ruta); ls.set('ide-carpetas', [...st.abiertasCarpetas]); pintaExplorador(); } },
            h('span', { class: 'flecha', 'aria-hidden': 'true' }, abierta ? '▾' : '▸'), h('span', { class: 'ico', html: ICO.carpeta }), n.nombre),
          menuNodo(n.ruta, true)),
        abierta ? h('ul', { role: 'group' }, ...pintaArbol(n, nivel + 1)) : null));
    } else {
      out.push(h('li', { role: 'treeitem', 'aria-level': nivel, 'aria-selected': String(n.ruta === st.p.activo) },
        h('div', { class: 'nodo' + (n.ruta === st.p.activo ? ' activo' : ''), style: `--n:${nivel - 1}` },
          h('button', { class: 'nombre-nodo', title: n.ruta, onclick: () => { guardaEstadoActual(); IDE.abrir(st.p, n.ruta); if (innerWidth < 900) { st.explorador = false; } pinta(); } },
            marcaLang(n.ruta), h('span', { class: 'texto-nodo' }, n.nombre), n.ruta === st.p.entrada ? h('span', { class: 'insignia chica', title: 'Se ejecuta con «Ejecutar»' }, '▶') : null),
          menuNodo(n.ruta, false))));
    }
  }
  return out;
}
function menuNodo(ruta, carpeta) {
  const d = h('details', { class: 'menu-nodo' }, h('summary', { 'aria-label': 'Acciones de ' + ruta, title: 'Acciones' }, '⋯'));
  const op = (t, f) => h('button', { onclick: () => { d.open = false; f(); } }, t);
  d.append(h('div', { class: 'menu-flotante', role: 'menu' },
    carpeta ? op('Nuevo archivo aquí', () => nuevoArchivo(ruta)) : null,
    carpeta ? op('Nueva carpeta aquí', () => nuevaCarpeta(ruta)) : null,
    !carpeta && /\.(html?|js|php|py|cpp|psc)$/i.test(ruta) && ruta !== st.p.entrada ? op('Ejecutar este al pulsar «Ejecutar»', () => { st.p.entrada = ruta; cambiado(); pinta(); }) : null,
    !carpeta ? op('Duplicar', () => duplica(ruta)) : null,
    op('Renombrar o mover', () => renombra(ruta)),
    h('button', { class: 'peligro', onclick: () => { d.open = false; borra(ruta, carpeta); } }, 'Borrar')));
  return d;
}
function pintaExplorador() {
  const c = $('#ide-arbol'); if (!c) return; c.textContent = '';
  c.append(h('ul', { role: 'tree', 'aria-label': 'Archivos del proyecto' }, ...pintaArbol(IDE.arbol(st.p), 1)));
  const t = IDE.tamano(st.p);
  const pie = $('#ide-pie-arbol'); if (pie) pie.textContent = `${Object.keys(st.p.archivos).length} archivos · ${t < 1024 ? t + ' B' : (t / 1024).toFixed(1) + ' KB'}`;
}
function pintaPestanas() {
  const c = $('#ide-pestanas'); if (!c) return; c.textContent = '';
  for (const r of st.p.abiertos) {
    c.append(h('div', { class: 'pestana-ide' + (r === st.p.activo ? ' activa' : '') },
      h('button', { class: 'abre', title: r, 'aria-current': r === st.p.activo ? 'page' : null, onclick: () => { if (r === st.p.activo) return; guardaEstadoActual(); IDE.abrir(st.p, r); pinta(); }, onauxclick: e => { if (e.button === 1) { guardaEstadoActual(); IDE.cerrar(st.p, r); pinta(); } } }, marcaLang(r), IDE.nombreDe(r)),
      h('button', { class: 'cierra', 'aria-label': 'Cerrar ' + r, title: 'Cerrar', onclick: () => { guardaEstadoActual(); IDE.cerrar(st.p, r); st.estados.delete(r); pinta(); } }, '×')));
  }
}
/* Portada: los proyectos guardados y crear uno nuevo */
function pintaPortada(el) {
  const fecha = t => new Date(t).toLocaleString('es', { dateStyle: 'medium', timeStyle: 'short' });
  el.append(h('div', { class: 'tarjeta' }, h('h1', null, 'Proyectos'),
    h('p', { class: 'tenue' }, 'Un editor de verdad para programas de varios archivos: carpetas, pestañas, colores, sugerencias, errores al momento, buscar y reemplazar, formateo, consola, vista previa de páginas, PHP y pruebas automáticas. Se guarda solo en este dispositivo (y se recupera si la app se cierra de golpe); expórtalo en .zip para llevártelo.'),
    h('h2', { class: 'etiqueta', style: 'margin-top:14px' }, 'Empezar un proyecto nuevo'),
    h('div', { class: 'plantillas-ide' }, ...Object.entries(IDE.PLANTILLAS).map(([k, pl]) => h('button', { class: 'plantilla-ide', onclick: async () => { const n = await pregunta('Nombre del proyecto', pl.nombre); if (n) creaProyecto(n, k); } },
      h('b', null, pl.nombre), h('small', null, Object.keys(pl.archivos).join(' · ') || 'Sin archivos')))),
    h('div', { class: 'fila', style: 'margin-top:10px' }, h('button', { class: 'btn', onclick: () => importa(true) }, 'Importar .zip o archivos'))));
  if (st.lista.length) el.append(h('div', { class: 'tarjeta' }, h('h2', null, 'Tus proyectos'),
    h('ul', { class: 'lista-proyectos' }, ...st.lista.map(x => h('li', null,
      h('button', { class: 'proyecto-ide', onclick: () => abreProyecto(x.id) }, h('b', null, x.nombre), h('small', { class: 'tenue' }, `${x.n} archivos · ${fecha(x.modificado)}`)),
      h('button', { class: 'btn plano chico', 'aria-label': 'Borrar ' + x.nombre, onclick: async () => { if (await confirma(`¿Borrar el proyecto «${x.nombre}»? Se borra también de tu cuenta y de tus otros aparatos. No se puede deshacer (si quieres, expórtalo antes).`)) { await borraProyecto(x.id); await refrescaLista(); pinta(); } } }, 'Borrar'))))));
}
function pinta() {
  const el = contenedor; if (!el) return;
  if (st.vista) { guardaEstadoActual(); st.vista.destroy(); st.vista = null; }
  el.textContent = '';
  if (!st.p) { pintaPortada(el); return; }
  const p = st.p, d = IDE.destino(p);
  const menuProyecto = h('details', { class: 'menu-nodo menu-proyecto' }, h('summary', { class: 'btn chico', 'aria-label': 'Menú del proyecto' }, h('span', { html: ICO.menu }), h('span', { class: 'nombre-proyecto' }, p.nombre)));
  const op = (t, f, cl) => h('button', { class: cl || null, onclick: () => { menuProyecto.open = false; f(); } }, t);
  menuProyecto.append(h('div', { class: 'menu-flotante', role: 'menu' },
    op('Nuevo archivo', () => nuevoArchivo('')), op('Nueva carpeta', () => nuevaCarpeta('')), op('Importar archivos o .zip aquí', () => importa(false)),
    op('Exportar el proyecto (.zip)', exporta), op('Renombrar el proyecto', async () => { const n = await pregunta('Nombre del proyecto', p.nombre); if (n) { p.nombre = n.slice(0, 80); cambiado(); pinta(); } }),
    op('Otros proyectos…', () => guardaProyecto(true)),
    op('Borrar el proyecto', async () => { if (await confirma(`¿Borrar el proyecto «${p.nombre}»? Se borra también de tu cuenta y de tus otros aparatos. No se puede deshacer.`)) { const id = p.id; st.p = null; await borraProyecto(id); await refrescaLista(); pinta(); } }, 'peligro')));
  const barra = h('div', { class: 'ide-barra' },
    h('button', { class: 'btn chico icono-solo', 'aria-label': st.explorador ? 'Ocultar el explorador' : 'Mostrar el explorador', 'aria-pressed': String(st.explorador), title: 'Explorador', html: ICO.carpeta, onclick: () => { st.explorador = !st.explorador; ls.set('ide-explorador', st.explorador); pinta(); } }),
    menuProyecto,
    h('button', { class: 'btn chico', id: 'ide-deshacer', disabled: !CM, title: 'Deshacer edición (Ctrl + Z)', onclick: () => historialEditor() }, 'Deshacer'),
    h('button', { class: 'btn chico', id: 'ide-rehacer', disabled: !CM, title: 'Rehacer edición (Ctrl + Shift + Z)', onclick: () => historialEditor(true) }, 'Rehacer'),
    h('button', { class: 'btn chico', id: 'ide-guardar', onclick: () => guardaProyecto() }, 'Guardar'),
    h('button', { class: 'btn chico', id: 'ide-guardar-salir', onclick: () => guardaProyecto(true) }, 'Guardar y salir'),
    h('button', { class: 'btn chico', id: 'ide-salir', onclick: () => guardaProyecto(true), title: 'Volver a tus proyectos. Los cambios se guardan automáticamente.' }, 'Salir'),
    h('button', { id: 'ide-ejecutar', class: 'btn primario', onclick: () => st.ejecutando ? detener() : ejecutar() }),
    h('span', { class: 'tenue ide-destino', title: 'Lo que ejecuta «Ejecutar»' }, d.ruta ? '▶ ' + d.ruta : ''),
    d.tipo === 'motor' && d.lang === 'py' ? h('select', { class: 'campo selector-motor', 'aria-label': 'Motor de Python', title: 'Dojo: errores explicados y paso a paso (lo de un primer curso). Completo: CPython de verdad, con toda la biblioteca estándar.',
      onchange: e => { if (e.target.value === 'completo') { p.motorPy = 'completo'; if (W() && W().precargaPython) W().precargaPython().catch(() => {}); } else delete p.motorPy; cambiado(); } },
      h('option', { value: 'dojo', selected: p.motorPy !== 'completo' }, 'Python del Dojo'), h('option', { value: 'completo', selected: p.motorPy === 'completo' }, 'Python completo (CPython)')) : null,
    Object.keys(p.archivos).some(r => /(^|\/)pruebas?\.js$/.test(r)) ? h('button', { class: 'btn chico', onclick: probar, title: 'Ejecuta pruebas.js' }, 'Probar') : null,
    h('button', { class: 'btn chico', onclick: formatea, title: 'Formatear (Shift + Alt + F)' }, 'Formatear'),
    h('button', { class: 'btn chico', onclick: abreRapido, title: 'Abrir archivo (Ctrl + P)' }, 'Ir a…'),
    h('span', { id: 'ide-estado', class: 'ide-estado', role: 'status' }));
  const explorador = st.explorador ? h('aside', { class: 'ide-explorador', 'aria-label': 'Explorador' },
    h('div', { class: 'entre' }, h('span', { class: 'etiqueta' }, 'Archivos'),
      h('span', { class: 'fila', style: 'gap:2px' }, h('button', { class: 'btn plano chico', title: 'Nuevo archivo', 'aria-label': 'Nuevo archivo', onclick: () => nuevoArchivo('') }, '+ archivo'), h('button', { class: 'btn plano chico', title: 'Nueva carpeta', 'aria-label': 'Nueva carpeta', onclick: () => nuevaCarpeta('') }, '+ carpeta'))),
    h('div', { id: 'ide-arbol', class: 'ide-arbol' }), h('small', { id: 'ide-pie-arbol', class: 'tenue' })) : null;
  const caja = h('div', { class: 'ide-editor' });
  const tab = (k, t, id) => h('button', { role: 'tab', 'data-p': k, id: id || null, 'aria-selected': String(st.panel === k), onclick: () => muestraPanel(k) }, t, h('span', { class: 'n' }));
  el.append(h('div', { class: 'ide' + (st.explorador ? '' : ' sin-explorador') }, barra, explorador,
    h('div', { class: 'ide-centro' }, h('nav', { id: 'ide-pestanas', class: 'ide-pestanas', 'aria-label': 'Archivos abiertos' }), caja),
    h('section', { class: 'ide-abajo', 'aria-label': 'Consola y herramientas' },
      h('div', { class: 'ide-pestanas-panel', role: 'tablist' }, (p.guia && proyectoGuiado()) || (p.guiaAv && avanzadoGuiado()) ? tab('guia', 'Guía') : null, tab('consola', 'Consola'), tab('vista', 'Vista previa'), tab('problemas', 'Problemas', 'ide-tab-problemas'), tab('pruebas', 'Pruebas', 'ide-tab-pruebas'), tab('buscar', 'Buscar'), tab('ajustes', 'Ajustes')),
      h('div', { id: 'ide-panel', class: 'ide-panel', role: 'tabpanel' }))));
  if (explorador) pintaExplorador();
  pintaPestanas(); montaEditor(caja); pintaBarra(); pintaEstado(); pintaPanel(); pintaContadorProblemas(); pintaContadorPruebas();
}

/* ── Entrada desde fuera ── */
async function mostrar(el) {
  contenedor = el;
  if (!CM && !st.fallo) { el.textContent = ''; el.append(h('p', { class: 'tenue' }, 'Cargando el editor…')); await preparaEditor(); }
  if (contenedor !== el || !el.isConnected) return;
  if (!st.p) { await refrescaLista(); const u = ls.get('ide-ultimo', null); if (u && st.lista.some(x => x.id === u)) { await abreProyecto(u); sincroniza(); return; } }
  pinta(); sincroniza();
}
/* Para abrir un proyecto ya hecho (por ejemplo, un proyecto guiado de las rutas web) */
async function abreArchivos(nombre, archivos, entrada, guia, guiaAv) { await refrescaLista(); await creaProyecto(nombre, 'vacio', archivos, entrada, guia, guiaAv); }
function salir() { if (st.ejecutando) detener(); guarda(); if (st.vista) { guardaEstadoActual(); st.vista.destroy(); st.vista = null; } contenedor = null; }
/* Atajos del IDE en toda la pantalla (no solo con el cursor en el editor): si no, Ctrl+P abriría «Imprimir».
   Dentro del editor los atiende CodeMirror (y aquí no se repiten). */
document.addEventListener('keydown', e => {
  if (!contenedor || !contenedor.isConnected || !st.p || document.querySelector('dialog[open]')) return;
  if (e.target && e.target.closest && e.target.closest('.cm-editor')) return;
  const mod = e.ctrlKey || e.metaKey; if (!mod) return;
  const k = e.key.toLowerCase();
  if (k === 'p' && !e.shiftKey) { e.preventDefault(); abreRapido(); }
  else if (k === 'enter') { e.preventDefault(); st.ejecutando ? detener() : ejecutar(); }
  else if (k === 's') { e.preventDefault(); guardaProyecto(); }
  else if (k === 'f' && e.shiftKey) { e.preventDefault(); muestraPanel('buscar'); setTimeout(() => { const i = $('#ide-q'); if (i) i.focus(); }, 0); }
});
/* Consola de la vista previa: lo que la página manda con console.log */
window.addEventListener('message', e => {
  const d = e.data; if (!st.iframe || e.source !== st.iframe.contentWindow || !d || d.canal !== 'dojo-vista-previa' || d.tipo !== 'consola') return;
  const v = d.valor || {}, tipo = v.nivel === 'error' ? 'error' : v.nivel === 'warn' ? 'aviso' : 'salida';
  lineas(String(v.texto).slice(0, 5000)).forEach(texto => st.consola.push({ tipo, texto }));
  if (st.panel === 'consola') pintaPanel();
  if (st.consola.length > 2000) st.consola.splice(0, st.consola.length - 2000);
});
return { mostrar, salir, abreArchivos, guarda, sincroniza, antesDeSalir, todos: async () => { const l = await almacen.lista(); const out = []; for (const x of l) { const q = await almacen.carga(x.id); if (q) out.push(q); } return out; }, restaura: async lista => { let n = 0; for (const x of lista) { try { const q = IDE.sanea(x); await almacen.guarda(q); programaSubida(q); n++; } catch (e) { /* uno dañado: se salta */ } } await refrescaLista(); return n; }, _st: st };
};
})(window);
