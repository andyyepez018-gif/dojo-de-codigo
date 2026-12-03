/* Editor del Laboratorio: CodeMirror (vendor/editor.js, el mismo de Proyectos) con resaltado, autocompletado,
   plegado, buscar y reemplazar (Ctrl+F), parejas de paréntesis, errores marcados mientras se escribe y caracteres
   invisibles visibles. Mientras CodeMirror se descarga (o si no se puede), se usa el editor sencillo de ui.js y se
   cambia solo, sin perder lo escrito.
   Interfaz igual que UI.editor: { el, ta: {value, isConnected}, marca(linea), pon(texto) } más
   marcaError(error), letra(px) y foco(). */
(function (raiz) {
'use strict';
const h = (...a) => raiz.UI.h(...a);
let cargaCM = null;
function cargaEditor() {
  if (raiz.CM) return Promise.resolve(raiz.CM);
  return cargaCM || (cargaCM = new Promise((ok, mal) => {
    const s = document.createElement('script'); s.src = 'vendor/editor.js'; s.async = true;
    s.onload = () => raiz.CM ? ok(raiz.CM) : mal(new Error('CodeMirror no se registró'));
    s.onerror = () => { cargaCM = null; mal(new Error('No se pudo cargar el editor')); };
    document.head.append(s);
  }));
}
const LETRA = { min: 12, max: 24, clave: 'dojo-lab-letra' };
const leeLetra = () => { try { const n = Number(localStorage.getItem(LETRA.clave)); return n >= LETRA.min && n <= LETRA.max ? n : 15; } catch (e) { return 15; } };
const guardaLetra = n => { try { localStorage.setItem(LETRA.clave, String(n)); } catch (e) { /* sin almacenamiento */ } };

const PALABRAS = {
  py: 'print input len range int float str bool list dict set tuple type isinstance enumerate zip map filter sorted reversed sum min max abs round open help dir repr format any all chr ord divmod pow hex bin iter next super property staticmethod classmethod object Exception ValueError TypeError KeyError IndexError ZeroDivisionError NameError import from as def return class if elif else for while break continue pass try except finally raise with lambda yield global nonlocal assert del in is not and or True False None self __init__ __name__ __main__ math random ast operator json re datetime time collections itertools functools string statistics fractions decimal sqrt pi sin cos tan log append extend insert pop remove index count sort split join strip replace upper lower startswith endswith find keys values items get update',
  cpp: 'include iostream string vector map set pair using namespace std int double float char bool void auto const return if else while for do switch case default break continue cout cin endl getline push_back pop_back size length substr empty begin end sort reverse find struct class public private protected virtual override template typename true false nullptr setprecision fixed iomanip algorithm cmath sqrt pow abs max min',
  ps: 'Algoritmo FinAlgoritmo Proceso FinProceso Definir Como Entero Real Caracter Cadena Logico Dimension Escribir Leer Si Entonces SiNo FinSi Mientras Hacer FinMientras Para Hasta Con Paso FinPara Repetir Hasta Que Segun FinSegun De Otro Modo Funcion FinFuncion SubProceso FinSubProceso Verdadero Falso MOD Longitud Subcadena Mayusculas Minusculas Concatenar ConvertirANumero ConvertirATexto Aleatorio Azar RC TRUNC Redon Abs Sin Saltar'
};
const COMENTARIO = { py: '#', cpp: '//', ps: '//' };

/* PSeInt: «<=», «>=», «<>» y «<-» se ven como ≤ ≥ ≠ ←, igual que en el programa PSeInt. Solo cambia cómo se ven:
   el texto sigue siendo «<=» (se copia, se guarda y se ejecuta igual) y no se toca dentro de textos ni comentarios.
   El símbolo cuenta como una sola pieza: el cursor lo salta entero y borrar lo quita entero. Lo usan el
   Laboratorio y Proyectos (archivos .psc). */
const SIMBOLOS_PS = { '<=': '≤', '>=': '≥', '<>': '≠', '<-': '←' };
const simbolosHechos = new WeakMap();
function simbolosPseint(C) {
  if (!C || !C.WidgetType || !C.MatchDecorator) return [];
  if (simbolosHechos.has(C)) return simbolosHechos.get(C);
  class Simbolo extends C.WidgetType {
    constructor(texto) { super(); this.texto = texto; }
    eq(otro) { return otro.texto === this.texto; }
    toDOM() { const e = document.createElement('span'); e.className = 'cm-simbolo-ps'; e.textContent = SIMBOLOS_PS[this.texto]; e.title = this.texto; return e; }
    ignoreEvent() { return false; }
  }
  const enTextoOComentario = (estado, pos) => /string|comment/i.test(C.syntaxTree(estado).resolveInner(pos, 1).name);
  const buscador = new C.MatchDecorator({
    regexp: /<=|>=|<>|<-/g,
    decorate: (añade, desde, hasta, m, vista) => { if (!enTextoOComentario(vista.state, desde)) añade(desde, hasta, C.Decoration.replace({ widget: new Simbolo(m[0]) })); }
  });
  const plugin = C.ViewPlugin.fromClass(class {
    constructor(vista) { this.decorations = buscador.createDeco(vista); }
    update(u) { this.decorations = buscador.updateDeco(u, this.decorations); }
  }, {
    decorations: p => p.decorations,
    provide: p => C.EditorView.atomicRanges.of(vista => { const x = vista.plugin(p); return x ? x.decorations : C.Decoration.none; })
  });
  simbolosHechos.set(C, plugin);
  return plugin;
}

function crear(op) {
  const { lang } = op;
  const caja = h('div', { class: 'editor-lab', 'data-lang': lang });
  let simple = raiz.UI.editor(op), vista = null, CMx = null, compLetra = null, letra = leeLetra(), errorRun = null;
  caja.style.setProperty('--ed', letra + 'px');
  caja.append(simple.el);
  const obj = {
    el: caja,
    ta: { get value() { return vista ? vista.state.doc.toString() : simple.ta.value; }, set value(v) { obj.pon(v); }, get isConnected() { return caja.isConnected; } },
    get conCodeMirror() { return !!vista; },
    marca(l) { if (!vista) return simple.marca(l); if (!l) { errorRun = null; CMx && vista.dispatch(CMx.setDiagnostics(vista.state, [])); } else obj.marcaError({ linea: l }); },
    marcaError(er) {
      if (!vista) return simple.marca(er && er.linea);
      const doc = vista.state.doc; if (!er || !er.linea) return;
      const ln = doc.line(Math.max(1, Math.min(doc.lines, er.linea)));
      const desde = er.columna ? Math.min(ln.to, ln.from + Math.max(0, er.columna - 1)) : ln.from;
      errorRun = [{ from: desde, to: Math.max(desde + 1 > ln.to ? ln.to : desde + 1, ln.to), severity: er.deQuien === 'laboratorio' ? 'info' : 'error', message: (er.message || '') + (er.pista ? '\n' + er.pista : '') }];
      vista.dispatch(CMx.setDiagnostics(vista.state, errorRun), { effects: CMx.EditorView.scrollIntoView(desde, { y: 'center' }), selection: { anchor: desde } });
    },
    pon(v) { if (!vista) return simple.pon(v); vista.dispatch({ changes: { from: 0, to: vista.state.doc.length, insert: v } }); },
    foco() { if (vista) vista.focus(); else simple.ta.focus(); },
    letra(delta) {
      letra = Math.max(LETRA.min, Math.min(LETRA.max, letra + delta)); guardaLetra(letra); caja.style.setProperty('--ed', letra + 'px');
      if (vista) vista.dispatch({ effects: compLetra.reconfigure(temaLetra()) });
      return letra;
    },
    destruir() { if (vista) vista.destroy(); }
  };
  const temaLetra = () => CMx.EditorView.theme({ '&': { fontSize: letra + 'px' } });

  /* Errores al escribir: Python con CPython (exacto); PSeInt y C++ con el analizador del Dojo. */
  function fuenteErrores() {
    return CMx.linter(async v => {
      const src = v.state.doc.toString(), doc = v.state.doc, out = [];
      const en = (n, col, sev, msg) => { const ln = doc.line(Math.max(1, Math.min(doc.lines, n || 1))); const f = col ? Math.min(ln.to, ln.from + col - 1) : ln.from; out.push({ from: f, to: Math.max(f, ln.to), severity: sev, message: msg }); };
      if (lang === 'py' && raiz.PythonLab) {
        const er = await raiz.PythonLab.compilar(src);
        if (er === undefined) return errorRun || [];            // Python ocupado o sin cargar: no se marca nada nuevo
        if (er) en(er.linea, er.columna, 'error', er.message + (er.pista ? '\n' + er.pista : '') + '\n(' + er.original + ')');
      } else if ((lang === 'cpp' || lang === 'ps') && raiz.Motor) {
        try {
          const m = raiz.Motor.crear(src, lang);
          if (!m.maquina) { const e = m.avanzar().error || {}; en(e.linea, 0, e.tipo === 'limitacion' ? 'info' : 'error', (e.message || 'Error') + (e.pista ? '\n' + e.pista : '')); }
          (m.avisos || []).forEach(a => en(a.linea, 0, 'warning', a.texto));
        } catch (e) { /* el analizador no pudo: sin marcas */ }
      }
      return out;
    }, { delay: 600 });
  }
  function estilo() {
    const t = CMx.tags;
    return CMx.HighlightStyle.define([
      { tag: [t.keyword, t.controlKeyword, t.moduleKeyword, t.operatorKeyword, t.definitionKeyword, t.modifier], color: 'var(--pz-kw)' },
      { tag: [t.string, t.special(t.string), t.regexp], color: 'var(--pz-str)' },
      { tag: [t.number, t.bool, t.null, t.atom], color: 'var(--pz-num)' },
      { tag: [t.function(t.variableName), t.function(t.propertyName), t.standard(t.variableName)], color: 'var(--pz-fn)' },
      { tag: [t.comment, t.lineComment, t.blockComment], color: 'var(--pz-com)', fontStyle: 'italic' },
      { tag: [t.typeName, t.className], color: 'var(--pz-kw)' },
      { tag: [t.propertyName], color: 'var(--pz-fn)' },
      { tag: [t.variableName, t.definition(t.variableName)], color: 'var(--pz-var, var(--pz-texto))' },
      { tag: [t.processingInstruction, t.meta], color: 'var(--pz-com)' },
      { tag: t.invalid, color: 'var(--mal)' }
    ]);
  }
  function idioma() {
    if (lang === 'py') return CMx.python();
    if (lang === 'cpp') return CMx.cpp();
    if (lang === 'html') return CMx.html();
    if (lang === 'ps') return CMx.StreamLanguage.define({
      name: 'pseint',
      token(s) {
        if (s.eatSpace()) return null;
        if (s.match('//')) { s.skipToEnd(); return 'comment'; }
        if (s.match(/^"[^"]*"?/) || s.match(/^'[^']*'?/)) return 'string';
        if (s.match(/^\d+(\.\d+)?/)) return 'number';
        if (s.match(/^[A-Za-zÁÉÍÓÚÜáéíóúüÑñ_][\wÁÉÍÓÚÜáéíóúüÑñ]*/)) return new RegExp('^(' + PALABRAS.ps.split(' ').join('|') + ')$', 'i').test(s.current()) ? 'keyword' : 'variableName';
        s.next(); return 'operator';
      },
      languageData: { commentTokens: { line: '//' } }
    });
    return [];
  }
  function montar(C) {
    if (!caja.isConnected && !caja.parentNode) { /* aún no está en la página: se monta igual */ }
    CMx = C; compLetra = new C.Compartment();
    const valor = simple.ta.value, sel = simple.ta.selectionStart || 0;
    const palabras = PALABRAS[lang] ? [C.EditorState.languageData.of(() => [{ autocomplete: C.completeFromList([...new Set(PALABRAS[lang].split(' '))].map(w => ({ label: w, type: /^[A-Z]/.test(w) && lang !== 'ps' ? 'class' : 'keyword' }))) }])] : [];
    const tema = C.EditorView.theme({
      '&': { color: 'var(--pz-texto)', backgroundColor: 'var(--pizarra)', maxHeight: 'var(--alto-editor, 70vh)' },
      '.cm-scroller': { fontFamily: 'var(--f-codigo)', lineHeight: '1.6', minHeight: '300px' },
      '.cm-content': { caretColor: 'var(--pz-str)', padding: '10px 0' },
      '.cm-gutters': { backgroundColor: 'var(--pizarra)', color: 'var(--pz-tenue)', border: 'none' },
      '.cm-activeLine': { backgroundColor: 'color-mix(in srgb, var(--pz-sel) 55%, transparent)' },
      '.cm-activeLineGutter': { backgroundColor: 'transparent', color: 'var(--pz-texto)' },
      '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': { backgroundColor: 'var(--pz-sel) !important' },
      '&.cm-focused .cm-cursor': { borderLeftColor: 'var(--pz-str)', borderLeftWidth: '2px' },
      '&.cm-focused': { outline: 'none' },
      '.cm-tooltip': { backgroundColor: 'var(--superficie)', color: 'var(--tinta)', border: '1px solid var(--linea)', borderRadius: '8px', fontFamily: 'var(--f-texto)', maxWidth: '420px' },
      '.cm-tooltip-lint': { whiteSpace: 'pre-wrap' },
      '.cm-tooltip-autocomplete ul li[aria-selected]': { backgroundColor: 'var(--ai)', color: 'var(--sobre-ai)' },
      '.cm-panels': { backgroundColor: 'var(--superficie)', color: 'var(--tinta)' },
      '.cm-searchMatch': { backgroundColor: 'color-mix(in srgb, var(--kihada-vivo, #f3c677) 35%, transparent)' },
      '.cm-matchingBracket': { backgroundColor: 'color-mix(in srgb, var(--pz-fn) 28%, transparent)', outline: 'none' },
      '.cm-specialChar': { color: 'var(--mal)', backgroundColor: 'color-mix(in srgb, var(--mal) 25%, transparent)' },
      '.cm-lintRange-error': { backgroundImage: 'none', textDecoration: 'underline wavy var(--mal)', textUnderlineOffset: '3px' },
      '.cm-lintRange-info': { backgroundImage: 'none', textDecoration: 'underline dotted var(--ai)' }
    }, { dark: true });
    const teclas = [
      { key: 'Mod-Enter', run: () => { op.alEjecutar && op.alEjecutar(); return true; } },
      { key: 'Mod-/', run: C.toggleComment },
      { key: 'Mod-=', run: () => { obj.letra(1); return true; } }, { key: 'Mod--', run: () => { obj.letra(-1); return true; } }
    ];
    /* Pegar: se conserva el código, salvo espacios invisibles de chats y páginas web (U+00A0, ancho cero…) */
    const pegar = C.EditorView.domEventHandlers({ paste(e, v) {
      const t = e.clipboardData && e.clipboardData.getData('text/plain'); if (!t) return false;
      const limpio = t.replace(/\r\n?/g, '\n').replace(/^[ \t\u00a0\u2007\u202f]+/gm, m => m.replace(/[\u00a0\u2007\u202f]/g, ' ')).replace(/[\u200b\u2060\ufeff]/g, '');
      if (limpio === t) return false;
      e.preventDefault(); v.dispatch(v.state.replaceSelection(limpio)); return true;
    } });
    const estado = C.EditorState.create({
      doc: valor,
      selection: { anchor: Math.min(sel, valor.length) },
      extensions: [
        C.lineNumbers(), C.highlightActiveLineGutter(), C.highlightSpecialChars(), C.history(), C.foldGutter(), C.drawSelection(), C.dropCursor(),
        C.indentOnInput(), C.syntaxHighlighting(estilo()), C.bracketMatching(), C.closeBrackets(), C.highlightActiveLine(), C.highlightSelectionMatches(),
        C.search({ top: true }), C.autocompletion({ activateOnTyping: true }), C.lintGutter(), fuenteErrores(), pegar,
        C.keymap.of([...teclas, ...C.closeBracketsKeymap, ...C.defaultKeymap, ...C.searchKeymap, ...C.historyKeymap, ...C.foldKeymap, ...C.completionKeymap, ...C.lintKeymap, C.indentWithTab]),
        C.EditorState.tabSize.of(4), C.indentUnit.of('    '), idioma(), lang === 'ps' ? simbolosPseint(C) : [], ...palabras, compLetra.of(temaLetra()), tema,
        C.EditorView.updateListener.of(u => { if (u.docChanged) { errorRun = null; op.alCambiar && op.alCambiar(u.state.doc.toString()); } }),
        C.EditorView.contentAttributes.of({ 'aria-label': op.etiqueta || 'Tu código', spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off', id: op.id || 'editor-codigo' })
      ]
    });
    const enfocado = document.activeElement === simple.ta;
    simple.el.remove();
    vista = new C.EditorView({ state: estado, parent: caja });
    caja.classList.add('con-cm');
    if (enfocado) vista.focus();
  }
  cargaEditor().then(montar, () => { /* sin CodeMirror: se queda el editor sencillo */ });
  return obj;
}

raiz.EditorLab = { crear, cargaEditor, simbolosPseint };
})(typeof window !== 'undefined' ? window : globalThis);
