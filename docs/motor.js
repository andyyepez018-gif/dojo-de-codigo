/* Motor del Dojo de código: ejecuta PSeInt, Python y C++ (los subconjuntos de un primer curso)
   dentro del navegador, sin instalar nada. Un solo intérprete para los tres: cada lenguaje tiene su
   propio lector (parser) y todos producen el mismo árbol. Funciona igual en Node para las pruebas. */
(function (raiz) {
'use strict';

class ErrorDojo extends Error {
  constructor(msg, linea, pista, tipo = 'ejecucion') {
    super(msg); this.linea = linea || 0; this.pista = pista || ''; this.tipo = tipo;
  }
}
const limitacion = (que, linea, pista) =>
  new ErrorDojo('El Dojo todavía no entiende «' + que + '» (limitación del laboratorio; tu código puede estar bien).', linea, pista, 'limitacion');
class Real { constructor(v) { this.v = v; } }
const R = v => new Real(v);
const esR = x => x instanceof Real;
class ScannerJava {}
class Car { constructor(c) { this.c = c; } }   // un char de C++
class Dic { constructor() { this.m = new Map(); } }   // un diccionario de Python (conserva el orden)
class Conjunto {
  constructor(valores, L) {
    this.m = new Map();
    for (const v of valores) this.agrega(v, L);
  }
  agrega(v, L) {
    const k = claveDic(v, L);
    if (!this.m.has(k)) this.m.set(k, v);
  }
}
class IteradorPy {
  constructor(nombre, cursor) { this.nombre = nombre; this.cursor = cursor; }
}
class ClasePy {
  constructor(n, base = null, metodos = new Map()) { Object.assign(this, { n, base, metodos }); }
  busca(n) { return this.metodos.get(n) || this.base?.busca(n); }
  deriva(base) { return this === base || !!this.base?.deriva(base); }
}
class ObjetoPy {
  constructor(clase) { this.clase = clase; this.campos = new Map(); }
}
class ObjetoCpp {
  constructor(clase) { this.clase = clase; this.campos = new Map(); }
}
class Puntero {
  constructor(celda, nombre) { this.celda = celda; this.nombre = nombre; }
}
class ParCpp {
  constructor(primero, segundo) { this.primero = primero; this.segundo = segundo; }
}
class MapaCpp {
  constructor(tipo) { this.tipo = tipo; this.m = new Map(); }
}
class IteradorMapa {
  constructor(mapa, par) { this.mapa = mapa; this.par = par; }
}
class ExcepcionPy extends ErrorDojo {
  constructor(clase, mensaje, L, pista, objeto = null) {
    super(mensaje, L, pista || 'Revisa el valor o captura esta excepción con except.');
    this.name = clase.n; this.clase = clase; this.objeto = objeto || new ObjetoPy(clase);
    if (!objeto) {
      this.objeto.mensaje = mensaje;
      this.objeto.campos.set('args', tuplaPy([mensaje]));
    }
  }
}
const excepcionesPy = new Map();
for (const [n, base] of [
  ['BaseException'], ['Exception', 'BaseException'], ['ArithmeticError', 'Exception'],
  ['ZeroDivisionError', 'ArithmeticError'], ['LookupError', 'Exception'],
  ['IndexError', 'LookupError'], ['KeyError', 'LookupError'], ['ValueError', 'Exception'],
  ['TypeError', 'Exception'], ['NameError', 'Exception'], ['AttributeError', 'Exception'],
  ['RuntimeError', 'Exception'], ['AssertionError', 'Exception'],
  ['ImportError', 'Exception'], ['ModuleNotFoundError', 'ImportError'], ['StopIteration', 'Exception']
]) excepcionesPy.set(n, new ClasePy(n, excepcionesPy.get(base)));
excepcionesPy.get('BaseException').metodos.set('__init__', { initExcepcion: true });
const errorPy = (tipo, msg, L, pista) => new ExcepcionPy(excepcionesPy.get(tipo), msg, L, pista);
function tuplaPy(xs) { xs.tupla = true; return xs; }
class Manip { constructor(tipo, n) { this.tipo = tipo; this.n = n; } }   // fixed, setprecision(n), setw(n)…
const esNum = x => typeof x === 'number' || x instanceof Real || typeof x === 'boolean' || x instanceof Car;
const N = x => (x instanceof Real ? x.v : typeof x === 'boolean' ? (x ? 1 : 0) : x instanceof Car ? x.c.charCodeAt(0) : x);
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
class Corte { constructor(tipo, valor) { this.tipo = tipo; this.valor = valor; } }
const LIMITE_PASOS = 300000;

function distancia(a, b) {
  const m = a.length, n = b.length; const d = [];
  for (let i = 0; i <= m; i++) { d[i] = [i]; }
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}
function parecido(nombre, candidatos) {
  let mejor = null, dm = 3;
  for (const c of candidatos) {
    if (c === nombre) continue;
    if (c.toLowerCase() === nombre.toLowerCase()) return c;
    const d = distancia(nombre.toLowerCase(), c.toLowerCase());
    if (d < dm && d <= Math.max(1, Math.floor(nombre.length / 3))) { dm = d; mejor = c; }
  }
  return mejor;
}

/* ───────────── Escáner: texto → fichas ───────────── */
const OPS = {
  ps: ['<-', '<=', '>=', '<>', '==', '!=', '=', '<', '>', '+', '-', '*', '/', '^', '%', '(', ')', '[', ']', ',', ':', ';', '&', '|', '~'],
  py: ['**=', '//=', '**', '//', '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '%=', '=', '<', '>', '+', '-', '*', '/', '%', '(', ')', '[', ']', ',', ':', '.', ';', '{', '}', '|', '&', '^', '@'],
  java: ['<=', '>=', '==', '!=', '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '%=', '=', '<', '>', '+', '-', '*', '/', '%', '!', '(', ')', '[', ']', '{', '}', ';', '.'],
  cpp: ['<<=', '>>=', '::', '<<', '>>', '<=', '>=', '==', '!=', '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '%=', '->', '=', '<', '>', '+', '-', '*', '/', '%', '!', '(', ')', '[', ']', '{', '}', ',', ';', '.', '&', '?', ':', '|', '^', '~']
};
for (const k in OPS) OPS[k].sort((a, b) => b.length - a.length);

function escanear(src, lang) {
  src = src.replace(/\r\n?/g, '\n');
  const ops = OPS[lang]; const toks = []; const n = src.length;
  let i = 0, linea = 1, prof = 0, inicioLinea = true; const pila = [0];
  const add = (t, v, extra) => { const tk = { t, v, linea }; if (extra) Object.assign(tk, extra); toks.push(tk); return tk; };
  while (i < n) {
    let c = src[i];
    if (lang === 'py' && inicioLinea && prof === 0) {
      let w = 0, j = i;
      while (j < n && (src[j] === ' ' || src[j] === '\t')) { w += src[j] === '\t' ? 4 : 1; j++; }
      if (j >= n || src[j] === '\n' || src[j] === '#') {
        while (j < n && src[j] !== '\n') j++;
        i = j < n ? j + 1 : j; if (j < n) linea++; continue;
      }
      i = j; inicioLinea = false;
      const tope = pila[pila.length - 1];
      if (w > tope) { pila.push(w); add('indent', w); }
      else if (w < tope) {
        while (pila.length > 1 && w < pila[pila.length - 1]) { pila.pop(); add('dedent', w); }
        if (pila[pila.length - 1] !== w) throw new ErrorDojo('La sangría (los espacios al inicio) de esta línea no coincide con ninguna de las de arriba.', linea, 'En Python cada bloque usa exactamente la misma sangría. Lo normal son 4 espacios por nivel.');
      }
      continue;
    }
    if (c === '\n') {
      if (lang === 'ps' || (lang === 'py' && prof === 0)) { if (toks.length && toks[toks.length - 1].t !== 'nl') add('nl'); }
      i++; linea++; if (lang !== 'py' || prof === 0) inicioLinea = true; continue;
    }
    if (c === ' ' || c === '\t') { i++; continue; }
    if (lang === 'py' && c === '#') { while (i < n && src[i] !== '\n') i++; continue; }
    if (lang !== 'py' && c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if ((lang === 'cpp' || lang === 'java') && c === '/' && src[i + 1] === '*') {
      i += 2; while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') linea++; i++; } i += 2; continue;
    }
    if (lang === 'cpp' && c === '#') {
      const L = linea, inicio = i;
      while (i < n && src[i] !== '\n') i++;
      const directiva = src.slice(inicio, i);
      if (!/^#\s*include\s*<[\w./+-]+>/.test(directiva)) throw limitacion(directiva, L);
      continue;
    }
    if (lang === 'cpp' && /^(?:u8|u|U|L)?R"/.test(src.slice(i, i + 4))) throw limitacion('cadenas literales sin escape de C++', linea);
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      let j = i, real = false;
      while (j < n && /[0-9]/.test(src[j])) j++;
      if (src[j] === '.' && /[0-9]/.test(src[j + 1] || '')) { real = true; j++; while (j < n && /[0-9]/.test(src[j])) j++; }
      else if (src[j] === '.' && lang !== 'ps' && !/[A-Za-z_.]/.test(src[j + 1] || '')) { real = true; j++; }
      if (/[eE]/.test(src[j] || '') && /[0-9]/.test(src[j + 1] === '-' || src[j + 1] === '+' ? (src[j + 2] || '') : (src[j + 1] || ''))) {
        real = true; j++; if (src[j] === '-' || src[j] === '+') j++; while (j < n && /[0-9]/.test(src[j])) j++;
      }
      const v = parseFloat(src.slice(i, j));
      if (lang === 'cpp') while (j < n && /[fFlLuU]/.test(src[j])) { if (/[fF]/.test(src[j])) real = true; j++; }
      add('num', v, { real }); i = j; continue;
    }
    const prefijo = lang === 'py' ? /^[frbu]{1,2}(?=["'])/i.exec(src.slice(i, i + 3))?.[0].toLowerCase() : '';
    if (c === '"' || c === "'" || c === '“' || c === '”' || prefijo) {
      if (prefijo && !['f', 'r', 'fr', 'rf', 'u'].includes(prefijo)) throw limitacion('cadenas con prefijo ' + prefijo, linea);
      if (prefijo) { i += prefijo.length; c = src[i]; }
      const q = (c === '“' || c === '”') ? null : c;
      const triple = lang === 'py' && q && src.startsWith(q.repeat(3), i);
      const cierre = triple ? q.repeat(3) : q;
      let j = i + (triple ? 3 : 1), s = '', finLinea = linea;
      const sinCierre = () => new ErrorDojo('Falta cerrar las comillas de este texto.', linea, 'Usa las mismas comillas que abrieron el texto.', 'sintaxis');
      while (j < n && (cierre ? !src.startsWith(cierre, j) : (src[j] !== '”' && src[j] !== '“'))) {
        if (src[j] === '\n') { if (!triple) throw sinCierre(); finLinea++; }
        if (src[j] === '\\' && lang !== 'ps') {
          const e = src[j + 1]; const m = { n: '\n', t: '\t', '\\': '\\', '"': '"', "'": "'", '0': '\0' };
          if (e === '\n') finLinea++;
          if (prefijo?.includes('r')) s += '\\' + e;
          else if (e !== '\n') s += (e in m) ? m[e] : '\\' + e;
          j += 2; continue;
        }
        s += src[j]; j++;
      }
      if (j >= n) throw sinCierre();
      i = j + (triple ? 3 : 1);
      if ((lang === 'cpp' || lang === 'java') && q === "'") add('chr', s); else if (prefijo?.includes('f')) add('fstr', s); else add('str', s);
      linea = finLinea;
      continue;
    }
    if (/[A-Za-z_À-ſ]/.test(c)) {
      let j = i + 1; while (j < n && /[\wÀ-ſ]/.test(src[j])) j++;
      const v = src.slice(i, j); add('id', v, { k: norm(v) }); i = j; continue;
    }
    if (c === '←') { add('op', '<-'); i++; continue; }
    if (c === '≤' || c === '≥' || c === '≠') { add('op', c === '≤' ? '<=' : c === '≥' ? '>=' : '<>'); i++; continue; }
    let m = null; for (const o of ops) if (src.startsWith(o, i)) { m = o; break; }
    if (!m) throw new ErrorDojo(`No entiendo el símbolo «${c}».`, linea, 'Revisa si se coló un carácter raro al copiar o escribir.', 'sintaxis');
    if (lang === 'py') { if ('([{'.includes(m)) prof++; else if (')]}'.includes(m)) prof = Math.max(0, prof - 1); }
    add('op', m); i += m.length;
  }
  if ((lang === 'py' || lang === 'ps') && toks.length && toks[toks.length - 1].t !== 'nl') add('nl');
  if (lang === 'py') while (pila.length > 1) { pila.pop(); add('dedent', 0); }
  add('eof');
  if (lang === 'ps') {
    // «Fin Si» → «FinSi», «Sino» igual que «SiNo»
    const out = [];
    for (let k = 0; k < toks.length; k++) {
      const t = toks[k], s = toks[k + 1];
      if (t.t === 'id' && t.k === 'fin' && s && s.t === 'id' && s.linea === t.linea) { out.push({ t: 'id', v: 'Fin' + s.v, k: 'fin' + s.k, linea: t.linea }); k++; }
      else out.push(t);
    }
    return out;
  }
  return toks;
}

/* ───────────── Base de los lectores ───────────── */
class Lector {
  constructor(toks, lang) { this.k = toks; this.p = 0; this.lang = lang; }
  get t() { return this.k[this.p]; }
  mira(o) { return this.k[Math.min(this.p + o, this.k.length - 1)]; }
  sig() { const t = this.k[this.p]; if (this.p < this.k.length - 1) this.p++; return t; }
  esOp(v) { const t = this.t; return t.t === 'op' && t.v === v; }
  esId(v) { const t = this.t; return t.t === 'id' && (this.lang === 'ps' ? t.k === v : t.v === v); }
  tomaOp(v) { return this.esOp(v) ? this.sig() : null; }
  tomaId(v) { return this.esId(v) ? this.sig() : null; }
  previa() { return this.k[Math.max(0, this.p - 1)]; }
  err(msg, pista, tk) { return new ErrorDojo(msg, (tk || this.t).linea, pista, 'sintaxis'); }
  pideOp(v, msg, pista) { if (this.esOp(v)) return this.sig(); throw this.err(msg || `Falta «${v}».`, pista); }
  desc(t) { t = t || this.t; if (t.t === 'eof') return 'el final del programa'; if (t.t === 'nl') return 'el final de la línea'; if (t.t === 'str') return 'el texto "' + t.v + '"'; return '«' + t.v + '»'; }
}

/* ───────────── Lector de Python ───────────── */
function leerPy(src) {
  const P = new Lector(escanear(src, 'py'), 'py');
  const cuerpo = [];
  while (P.t.t !== 'eof') { if (P.t.t === 'nl') { P.sig(); continue; } cuerpo.push(stmtPy(P)); }
  return { cuerpo, funcs: [] };
}
function dosPuntosPy(P, que) {
  if (P.tomaOp(':')) return;
  if (que === 'else' && P.esId('if')) throw P.err('En Python no existe «else if»: se escribe «elif».', 'Así:  elif x > 1:');
  if (P.esOp('=')) throw P.err('Para comparar se usan dos iguales: «==».', 'Un solo «=» guarda un valor; «==» pregunta si dos cosas son iguales.');
  throw new ErrorDojo(`Falta «:» al final de la línea del ${que}.`, P.previa().linea, 'En Python, if, elif, else, for, while y def terminan siempre con dos puntos.');
}
function bloquePy(P, que, L) {
  if (P.t.t === 'nl') {
    P.sig();
    if (P.t.t !== 'indent') throw P.err(`La línea que va dentro del ${que} (línea ${L}) necesita sangría: 4 espacios al inicio.`, 'Python sabe qué está dentro de un if, for, while o def por los espacios al inicio de la línea.');
    P.sig(); const c = [];
    while (P.t.t !== 'dedent' && P.t.t !== 'eof') { if (P.t.t === 'nl') { P.sig(); continue; } c.push(stmtPy(P)); }
    if (P.t.t === 'dedent') P.sig();
    return c;
  }
  const s = simplePy(P); finPy(P); return [s];
}
function finPy(P) {
  if (P.t.t === 'nl') { P.sig(); return; }
  if (P.esOp(';')) { P.sig(); if (P.t.t === 'nl') P.sig(); return; }
  if (P.t.t === 'eof' || P.t.t === 'dedent') return;
  const prev = P.previa();
  let pista = 'Revisa si falta un operador, una coma o un paréntesis.';
  if (prev.t === 'id' && prev.v === 'print') pista = 'En Python 3, print lleva paréntesis: print("hola").';
  else if (P.esOp('=')) pista = 'A la izquierda de «=» solo puede ir una variable.';
  throw P.err(`No entiendo esta línea a partir de ${P.desc()}.`, pista);
}
function stmtPy(P) {
  const t = P.t, L = t.linea;
  if (['async', 'with', 'assert', 'yield', 'nonlocal'].some(k => P.esId(k)) || P.esOp('@') ||
      (P.esId('match') && P.mira(1).t === 'id')) throw limitacion(t.v, L);
  if (t.t === 'indent') throw P.err('Esta línea tiene espacios de más al inicio y no está dentro de ningún bloque.', 'Quita los espacios del inicio, o revisa si la línea de arriba debía terminar en «:».');
  if (t.t === 'id') {
    if (t.v === 'if') return siPy(P);
    if (t.v === 'try') return intentaPy(P);
    if (t.v === 'class') {
      P.sig(); const n = P.sig();
      if (n.t !== 'id') throw P.err('Después de class va el nombre de la clase.');
      let base = null;
      if (P.tomaOp('(')) {
        if (!P.esOp(')')) base = exprPy(P);
        if (P.esOp(',') && P.mira(1).v !== ')' || P.esOp('=')) throw limitacion('bases múltiples u opciones de clase', L);
        P.tomaOp(','); P.pideOp(')', 'Falta cerrar la clase con «)».');
      }
      dosPuntosPy(P, 'class');
      return { k: 'clasePy', n: n.v, base, cuerpo: bloquePy(P, 'class', L), linea: L };
    }
    if (t.v === 'raise') {
      P.sig(); const e = ['nl', 'eof', 'dedent'].includes(P.t.t) ? null : exprPy(P);
      finPy(P); return { k: 'raise', e, linea: L };
    }
    if (t.v === 'while') { P.sig(); const c = exprPy(P); dosPuntosPy(P, 'while'); return { k: 'mientras', c, cuerpo: bloquePy(P, 'while', L), linea: L }; }
    if (t.v === 'for') {
      P.sig(); const vs = [];
      do vs.push(objetivoForPy(P, L)); while (P.tomaOp(','));
      if (!P.tomaId('in')) throw P.err('Falta «in»: se escribe  for variable in ...', 'Por ejemplo: for i in range(5):');
      const iter = exprPy(P); dosPuntosPy(P, 'for');
      const v = vs.length === 1 ? vs[0] : { k: 'tupla', els: vs, linea: L };
      return { k: 'paracada', v, iter, cuerpo: bloquePy(P, 'for', L), linea: L };
    }
    if (t.v === 'def') {
      P.sig(); const nm = P.sig(); if (nm.t !== 'id') throw P.err('Después de «def» va el nombre de la función.');
      P.pideOp('(', 'Falta «(» después del nombre de la función.', 'Se escribe: def nombre(parametro):');
      const params = []; let soloNombre = false, tieneResto = false, tieneOpciones = false;
      while (!P.esOp(')')) {
        if (P.esOp('/')) throw limitacion('parámetros solo por posición', P.t.linea);
        const modo = P.tomaOp('**') ? 'opciones' : P.tomaOp('*') ? 'resto' : soloNombre ? 'nombre' : 'posicion';
        if (tieneOpciones || (modo === 'resto' && soloNombre)) throw P.err('Este parámetro está fuera de orden.');
        if (modo === 'resto' && P.tomaOp(',')) { soloNombre = true; continue; }
        const p = P.sig(); if (p.t !== 'id') throw P.err('Esperaba el nombre de un parámetro.', '', p);
        if (params.some(x => x.id === p.v)) throw P.err('Este parámetro está repetido.', '', p);
        if (P.tomaOp(':')) exprPy(P);
        let def = null;
        if (P.tomaOp('=')) {
          if (modo === 'resto' || modo === 'opciones') throw P.err('Este parámetro no lleva valor por defecto.');
          def = exprPy(P);
        }
        if (modo === 'posicion' && !def && params.some(x => x.def)) throw P.err('Un parámetro obligatorio va antes de los valores por defecto.', '', p);
        params.push({ n: p.v, id: p.v, def, modo });
        if (modo === 'resto') soloNombre = tieneResto = true;
        if (modo === 'opciones') tieneOpciones = true;
        if (!P.tomaOp(',')) break;
      }
      if (soloNombre && !tieneResto && !params.some(p => p.modo === 'nombre')) throw P.err('Después de * falta un parámetro por nombre.');
      P.pideOp(')', 'Falta «)» al cerrar los parámetros.');
      if (P.esOp('-') && P.mira(1).v === '>') { P.sig(); P.sig(); exprPy(P); }
      dosPuntosPy(P, 'def');
      return { k: 'func', n: nm.v, id: nm.v, params, cuerpo: bloquePy(P, 'def', L), linea: L };
    }
    if (t.v === 'elif' || t.v === 'else') throw P.err(`«${t.v}» sin un «if» justo antes, o con distinta sangría que su if.`, 'El else/elif tiene que estar alineado exactamente con su if.');
  }
  const s = simplePy(P); finPy(P); return s;
}
function intentaPy(P) {
  const L = P.sig().linea;
  const bloque = (n, linea) => { dosPuntosPy(P, n); return bloquePy(P, n, linea); };
  const cuerpo = bloque('try', L), capturas = [];
  while (P.esId('except')) {
    const linea = P.sig().linea, tipo = P.esOp(':') ? null : exprPy(P);
    let n = null;
    if (P.tomaId('as')) {
      const t = P.sig(); if (t.t !== 'id') throw P.err('Después de as va el nombre de la excepción.');
      n = t.v;
    }
    capturas.push({ tipo, n, linea, cuerpo: bloque('except', linea) });
    if (!tipo && P.esId('except')) throw P.err('El except sin tipo debe ir al final.');
  }
  const normal = capturas.length && P.esId('else') ? bloque('else', P.sig().linea) : null;
  const final = P.esId('finally') ? bloque('finally', P.sig().linea) : null;
  if (!capturas.length && !final) throw new ErrorDojo('Después del try falta except o finally.', L, 'Alinea except o finally con try.');
  return { k: 'try', cuerpo, capturas, normal, final, linea: L };
}
function siPy(P) {
  const L = P.t.linea; P.sig();
  const c = exprPy(P); dosPuntosPy(P, 'if'); const a = bloquePy(P, 'if', L); let b = null;
  if (P.esId('elif')) b = [siPy(P)];
  else if (P.esId('else')) { const Le = P.t.linea; P.sig(); dosPuntosPy(P, 'else'); b = bloquePy(P, 'else', Le); }
  return { k: 'si', c, a, b, linea: L };
}
function destinoPy(P, e) {
  if (['var', 'idx', 'attr'].includes(e.k)) return;
  if (e.k === 'tupla' || e.k === 'lista') {
    if (e.els.filter(x => x.k === 'expansionPy').length > 1) throw P.err('Solo puede haber un destino con * en cada grupo.');
    e.els.forEach(x => destinoPy(P, x.k === 'expansionPy' ? x.e : x)); return;
  }
  if (e.k === 'call') throw new ErrorDojo('No se puede guardar un valor en una llamada a función.', e.linea, '¿Querías comparar con «==»?');
  throw new ErrorDojo('A la izquierda de «=» solo puede ir una variable.', e.linea, 'Escribe primero la variable y después el valor: x = 5');
}
function simplePy(P) {
  const t = P.t, L = t.linea;
  if (t.t === 'id') {
    if (t.v === 'return') { P.sig(); const e = (P.t.t === 'nl' || P.t.t === 'eof' || P.esOp(';')) ? null : listaExprPy(P); return { k: 'ret', e, linea: L }; }
    if (t.v === 'break') { P.sig(); return { k: 'break', linea: L }; }
    if (t.v === 'continue') { P.sig(); return { k: 'cont', linea: L }; }
    if (t.v === 'pass') { P.sig(); return { k: 'pass', linea: L }; }
    if (t.v === 'del') { P.sig(); const ts = []; do { const x = postPy(P); if (x.k !== 'idx') throw P.err('del se usa para borrar un elemento:  del lista[0]  o  del d["clave"]'); ts.push(x); } while (P.tomaOp(',')); return { k: 'borrar', ts, linea: L }; }
    if (t.v === 'global') { P.sig(); const ns = []; do { ns.push(P.sig().v); } while (P.tomaOp(',')); return { k: 'global', ns, linea: L }; }
    if (t.v === 'import' || t.v === 'from') return importaPy(P);
  }
  const e = listaExprPy(P);
  if (P.esOp(':') && ['var', 'attr', 'idx'].includes(e.k)) throw limitacion('asignación con anotación de tipo', P.t.linea);
  if (P.esOp('=')) {
    const ts = [e]; while (P.tomaOp('=')) ts.push(listaExprPy(P));
    const val = ts.pop(); ts.forEach(x => destinoPy(P, x));
    return { k: 'asig', ts, e: val, op: '=', linea: L };
  }
  for (const op of ['+=', '-=', '*=', '/=', '//=', '%=', '**=']) if (P.esOp(op)) {
    P.sig(); const v = exprPy(P); destinoPy(P, e); return { k: 'asig', ts: [e], e: v, op, linea: L };
  }
  return { k: 'expr', e, linea: L };
}
function importaPy(P) {
  const t = P.sig(), ns = [];
  const nombre = () => {
    const token = P.sig();
    if (token.t !== 'id') throw P.err('Falta un nombre en la importación.', '', token);
    return token.v;
  };
  const modulo = () => {
    if (P.esOp('.')) throw limitacion('importaciones relativas', P.t.linea);
    let ruta = nombre();
    while (P.tomaOp('.')) ruta += '.' + nombre();
    return ruta;
  };
  const desde = t.v === 'from' ? modulo() : null;
  if (desde && !P.tomaId('import')) throw P.err('Falta «import».');
  if (P.esOp('*')) throw limitacion('import *', P.t.linea);
  const parentesis = desde && P.tomaOp('(');
  do {
    if (ns.length && parentesis && P.esOp(')')) break;
    const n = desde ? nombre() : modulo();
    ns.push({ n, alias: P.tomaId('as') ? nombre() : n });
  } while (P.tomaOp(','));
  if (parentesis) P.pideOp(')');
  return { k: 'importa', desde, ns, linea: t.linea };
}
function listaExprPy(P) {
  const L = P.t.linea; const e = elementoPy(P);
  if (e.k === 'expansionPy' && !P.esOp(',')) throw P.err('El desempaquetado con * debe estar dentro de una colección o separado por comas.');
  if (!P.esOp(',')) return e;
  const els = [e];
  while (P.tomaOp(',')) { if (P.t.t === 'nl' || P.esOp('=') || P.t.t === 'eof') break; els.push(elementoPy(P)); }
  return { k: 'tupla', els, linea: L };
}
function elementoPy(P) {
  const t = P.tomaOp('*');
  return t ? { k: 'expansionPy', e: exprPy(P), linea: t.linea } : exprPy(P);
}
function exprPy(P) {
  if (P.esId('lambda')) {
    const L = P.sig().linea, params = [];
    while (!P.esOp(':')) {
      const t = P.sig(); if (t.t !== 'id') throw P.err('Esperaba un parámetro de lambda.');
      const def = P.tomaOp('=') ? exprPy(P) : null;
      params.push({ n: t.v, id: t.v, def });
      if (!P.tomaOp(',')) break;
    }
    dosPuntosPy(P, 'lambda');
    return { k: 'lambdaPy', n: 'lambda', params, e: exprPy(P), linea: L };
  }
  const L = P.t.linea; const a = orPy(P);
  if (P.esId('if') ) { P.sig(); const c = orPy(P); if (!P.tomaId('else')) throw P.err('Falta «else» en la expresión «a if condición else b».'); const b = exprPy(P); return { k: 'tern', c, a, b, linea: L }; }
  return a;
}
function orPy(P) { let a = andPy(P); while (P.esId('or')) { const L = P.sig().linea; a = { k: 'log', op: 'o', a, b: andPy(P), linea: L }; } return a; }
function andPy(P) { let a = notPy(P); while (P.esId('and')) { const L = P.sig().linea; a = { k: 'log', op: 'y', a, b: notPy(P), linea: L }; } return a; }
function notPy(P) { if (P.esId('not')) { const L = P.sig().linea; return { k: 'un', op: 'no', a: notPy(P), linea: L }; } return cmpPy(P); }
const CMP = ['==', '!=', '<', '>', '<=', '>='];
function cmpPy(P) {
  const L = P.t.linea; const es = [bitsPy(P, 0)], ops = [];
  for (;;) {
    let op = null;
    if (P.t.t === 'op' && CMP.includes(P.t.v)) op = P.sig().v;
    else if (P.esId('in')) { P.sig(); op = 'in'; }
    else if (P.esId('not') && P.mira(1).t === 'id' && P.mira(1).v === 'in') { P.sig(); P.sig(); op = 'notin'; }
    else if (P.esId('is')) { P.sig(); op = P.tomaId('not') ? '!=' : '=='; }
    if (!op) break; ops.push(op); es.push(bitsPy(P, 0));
  }
  if (!ops.length) return es[0];
  return { k: 'cmp', ops, es, linea: L };
}
function bitsPy(P, nivel) {
  const op = ['|', '^', '&'][nivel];
  if (!op) return sumPy(P);
  let a = bitsPy(P, nivel + 1);
  while (P.esOp(op)) { const linea = P.sig().linea; a = { k: 'bin', op, a, b: bitsPy(P, nivel + 1), linea }; }
  return a;
}
function sumPy(P) { let a = mulPy(P); while (P.esOp('+') || P.esOp('-')) { const t = P.sig(); a = { k: 'bin', op: t.v, a, b: mulPy(P), linea: t.linea }; } return a; }
function mulPy(P) { let a = unPy(P); while (P.esOp('*') || P.esOp('/') || P.esOp('//') || P.esOp('%')) { const t = P.sig(); a = { k: 'bin', op: t.v, a, b: unPy(P), linea: t.linea }; } return a; }
function unPy(P) { if (P.esOp('-') || P.esOp('+')) { const t = P.sig(); return { k: 'un', op: t.v, a: unPy(P), linea: t.linea }; } return powPy(P); }
function powPy(P) { const a = postPy(P); if (P.esOp('**')) { const t = P.sig(); return { k: 'bin', op: '**', a, b: unPy(P), linea: t.linea }; } return a; }
/* Lo que va entre «for» e «in»: un nombre o, entre paréntesis, varios (anidables): for i, (x, y) in … */
function objetivoForPy(P, L) {
  if (P.tomaOp('(')) {
    const els = []; let coma = false; do { els.push(objetivoForPy(P, L)); coma = !!P.tomaOp(','); } while (coma && !P.esOp(')'));
    if (!P.tomaOp(')')) throw P.err('Falta cerrar el paréntesis «)» después de las variables del for.');
    return els.length === 1 && !coma ? els[0] : { k: 'tupla', els, linea: L };   // (x) es x; (x,) es una tupla
  }
  const v = P.sig(); if (v.t !== 'id') throw P.err('Después de «for» va el nombre de una variable.', '', v);
  return { k: 'var', n: v.v, id: v.v, linea: L };
}
function comprensionPy(P, e, L) {
  P.sig(); const vs = [];
  do vs.push(objetivoForPy(P, L)); while (P.tomaOp(','));
  if (!P.tomaId('in')) throw P.err('Falta «in»:  [x for x in lista]');
  const iter = orPy(P); let cond = null;
  if (P.tomaId('if')) cond = orPy(P);
  return { k: 'compr', e, v: vs.length === 1 ? vs[0] : { k: 'tupla', els: vs, linea: L }, iter, cond, linea: L };
}
function argsPy(P) {
  const pos = [], opciones = [], nombres = new Set();
  let hayOpciones = false;
  while (!P.esOp(')')) {
    if (P.t.t === 'eof' || P.t.t === 'nl') throw P.err('Falta cerrar el paréntesis «)».');
    if (P.esOp('*') || P.esOp('**')) {
      const t = P.sig();
      if (hayOpciones && t.v === '*') throw P.err('Después de ** no se puede usar *.', '', t);
      hayOpciones ||= t.v === '**';
      (t.v === '*' ? pos : opciones).push({ modo: t.v, e: exprPy(P) });
    } else if (P.t.t === 'id' && P.mira(1).t === 'op' && P.mira(1).v === '=') {
      const n = P.sig().v; P.sig();
      if (nombres.has(n)) throw P.err(`El argumento «${n}» aparece dos veces.`);
      nombres.add(n);
      opciones.push({ modo: 'nombre', n, e: exprPy(P) });
    } else {
      if (opciones.length) throw P.err('Los argumentos por posición van antes de los argumentos por nombre.');
      const x = exprPy(P);
      pos.push({ modo: 'posicion', e: P.esId('for') ? comprensionPy(P, x, x.linea) : x });
    }
    if (!P.tomaOp(',')) break;
  }
  P.pideOp(')', 'Falta cerrar el paréntesis «)».', 'Cada «(» necesita su «)».');
  // Python evalúa los argumentos por posición antes de las opciones por nombre.
  return [...pos, ...opciones];
}
function postPy(P) {
  let e = atomoPy(P);
  for (;;) {
    const L = P.t.linea;
    if (P.tomaOp('(')) {
      const orden = argsPy(P);
      if (e.k === 'var') e = { k: 'call', f: e.n, id: e.id, orden, linea: L };
      else if (e.k === 'attr') e = { k: 'met', obj: e.obj, m: e.n, orden, linea: L };
      else e = { k: 'invocaPy', f: e, orden, linea: L };
      continue;
    }
    if (P.esOp('[')) {
      P.sig(); let a = null, b = null, s = null, esCorte = false;
      if (!P.esOp(':')) a = exprPy(P);
      if (P.tomaOp(':')) { esCorte = true; if (!P.esOp(']') && !P.esOp(':')) b = exprPy(P); if (P.tomaOp(':')) { if (!P.esOp(']')) s = exprPy(P); } }
      P.pideOp(']', 'Falta cerrar el corchete «]».');
      e = esCorte ? { k: 'corte', obj: e, a, b, s, linea: L } : { k: 'idx', obj: e, is: [a], linea: L }; continue;
    }
    if (P.esOp('.')) { P.sig(); const nm = P.sig(); if (nm.t !== 'id') throw P.err('Después del punto va un nombre.'); e = { k: 'attr', obj: e, n: nm.v, linea: L }; continue; }
    return e;
  }
}
function atomoPy(P) {
  if (P.esOp('*') || P.esOp('**')) throw limitacion('desempaquetado fuera de una llamada', P.t.linea);
  const t = P.t, L = t.linea;
  if (t.t === 'num') { P.sig(); return { k: 'num', v: t.v, real: t.real, linea: L }; }
  if (t.t === 'str') { P.sig(); let v = t.v; while (P.t.t === 'str') v += P.sig().v; return { k: 'str', v, linea: L }; }
  if (t.t === 'fstr') { P.sig(); return fstringPy(t.v, L); }
  if (t.t === 'id') {
    if (t.v === 'True' || t.v === 'False') { P.sig(); return { k: 'bool', v: t.v === 'True', linea: L }; }
    if (t.v === 'None') { P.sig(); return { k: 'none', linea: L }; }
    P.sig(); return { k: 'var', n: t.v, id: t.v, linea: L };
  }
  if (P.esOp('(')) {
    P.sig(); if (P.tomaOp(')')) return { k: 'tupla', els: [], linea: L };
    let e = elementoPy(P);
    if (P.esId('for')) e = comprensionPy(P, e, L);
    if (P.esOp(',')) { const els = [e]; while (P.tomaOp(',')) { if (P.esOp(')')) break; els.push(elementoPy(P)); } P.pideOp(')', 'Falta cerrar el paréntesis «)».'); return { k: 'tupla', els, linea: L }; }
    if (e.k === 'expansionPy') throw P.err('Falta la coma del desempaquetado.');
    P.pideOp(')', 'Falta cerrar el paréntesis «)».', 'Cada «(» necesita su «)».'); return e;
  }
  if (P.esOp('[')) {
    P.sig(); const els = [];
    while (!P.esOp(']')) {
      if (P.t.t === 'eof') throw P.err('Falta cerrar el corchete «]».');
      const x = elementoPy(P);
      if (!els.length && P.esId('for')) { const c = comprensionPy(P, x, L); P.pideOp(']', 'Falta cerrar el corchete «]».'); return c; }
      els.push(x); if (!P.tomaOp(',')) break;
    }
    P.pideOp(']', 'Falta cerrar el corchete «]».'); return { k: 'lista', els, linea: L };
  }
  if (P.esOp('{')) {
    P.sig(); const pares = [];
    if (P.tomaOp('}')) return { k: 'dic', pares, linea: L };
    let k = P.esOp('**') ? null : elementoPy(P);
    if (k && !P.esOp(':')) {
      const els = [k];
      while (P.tomaOp(',') && !P.esOp('}')) els.push(elementoPy(P));
      P.pideOp('}', 'Falta cerrar la llave «}» del conjunto.');
      return { k: 'conjunto', els, linea: L };
    }
    while (!P.esOp('}')) {
      if (!k) P.pideOp('**');
      else P.pideOp(':', 'En un diccionario cada clave lleva «:» y su valor.');
      pares.push([k, exprPy(P)]); if (!P.tomaOp(',')) break;
      if (P.esOp('}')) break;
      k = P.esOp('**') ? null : exprPy(P);
    }
    P.pideOp('}', 'Falta cerrar la llave «}».'); return { k: 'dic', pares, linea: L };
  }
  if (t.t === 'nl' || t.t === 'eof') throw P.err('La línea termina antes de tiempo: falta algo al final.', 'Por ejemplo, el valor después de un «=» o de un operador.');
  if (P.esOp('=')) throw P.err('Aquí sobra un «=».', '¿Querías comparar? Entonces es «==».');
  throw P.err(`No esperaba ${P.desc()} aquí.`);
}
function fstringPy(txt, L) {
  const partes = []; let i = 0, s = '';
  while (i < txt.length) {
    const c = txt[i];
    if (c === '{' && txt[i + 1] === '{') { s += '{'; i += 2; continue; }
    if (c === '}' && txt[i + 1] === '}') { s += '}'; i += 2; continue; }
    if (c === '{') {
      let j = i + 1, prof = 0, fin = -1, dos = -1;
      for (; j < txt.length; j++) {
        const d = txt[j];
        if ('([{'.includes(d)) prof++; else if (')]'.includes(d)) prof--;
        else if (d === '}') { if (prof === 0) { fin = j; break; } prof--; }
        else if (d === ':' && prof === 0 && dos < 0) dos = j;
      }
      if (fin < 0) throw new ErrorDojo('Falta cerrar una llave «}» dentro de la f-string.', L);
      const ex = txt.slice(i + 1, dos >= 0 ? dos : fin); const fmt = dos >= 0 ? txt.slice(dos + 1, fin) : '';
      if (s) { partes.push(s); s = ''; }
      const Q = new Lector(escanear(ex, 'py').filter(t => t.t !== 'nl').map(t => Object.assign(t, { linea: L })), 'py');
      partes.push({ e: exprPy(Q), fmt }); i = fin + 1; continue;
    }
    s += c; i++;
  }
  if (s) partes.push(s);
  return { k: 'fstr', partes, linea: L };
}

/* ───────────── Lector de PSeInt ───────────── */
const FIN_PS = { si: 'FinSi', mientras: 'FinMientras', para: 'FinPara', segun: 'FinSegun', algoritmo: 'FinAlgoritmo', funcion: 'FinFuncion', subproceso: 'FinSubProceso' };
const INSTR_PS = ['Escribir', 'Leer', 'Definir', 'Dimension', 'Si', 'Mientras', 'Para', 'Repetir', 'Segun', 'Borrar', 'Limpiar', 'Esperar'];
function leerPs(src) {
  const P = new Lector(escanear(src, 'ps'), 'ps'); P.avisos = [];
  const funcs = []; let cuerpo = null; const sueltos = [];
  saltaNlPs(P);
  while (P.t.t !== 'eof') {
    if (P.esId('algoritmo') || P.esId('proceso')) {
      const L = P.t.linea; P.sig(); if (P.t.t === 'id') P.sig(); finPs(P);
      if (cuerpo) throw new ErrorDojo('Solo puede haber un Algoritmo.', L);
      cuerpo = bloquePs(P, q => q.esId('finalgoritmo') || q.esId('finproceso'), { que: 'Algoritmo', fin: 'FinAlgoritmo', linea: L });
      P.sig(); finPs(P);
    } else if (P.esId('funcion') || P.esId('subproceso') || P.esId('subalgoritmo')) funcs.push(funcPs(P));
    else sueltos.push(stmtPs(P));
    saltaNlPs(P);
  }
  if (cuerpo && sueltos.length) throw new ErrorDojo('Hay instrucciones fuera del Algoritmo.', sueltos[0].linea, 'Todo lo que hace el programa va entre «Algoritmo nombre» y «FinAlgoritmo».');
  return { cuerpo: cuerpo || sueltos, funcs, avisos: P.avisos };
}
function saltaNlPs(P) { while (P.t.t === 'nl' || P.esOp(';')) P.sig(); }
function finPs(P) {
  if (P.t.t === 'nl' || P.esOp(';')) { saltaNlPs(P); return; }
  if (P.t.t === 'eof') return;
  throw P.err(`Sobra algo en esta línea: ${P.desc()}.`, 'Cada instrucción va en su propia línea.');
}
function bloquePs(P, esFin, abre) {
  const c = []; saltaNlPs(P);
  while (!esFin(P)) {
    const t = P.t;
    if (t.t === 'eof' || (t.t === 'id' && (t.k.startsWith('fin') || t.k === 'sino' || t.k === 'hasta')))
      throw new ErrorDojo(`Falta «${abre.fin}» para cerrar el «${abre.que}» de la línea ${abre.linea}.`, abre.linea, t.t === 'eof' ? `Todo ${abre.que} se cierra con su ${abre.fin}.` : `Antes de «${t.v}» (línea ${t.linea}) tiene que cerrarse el ${abre.que} con ${abre.fin}.`);
    c.push(stmtPs(P)); saltaNlPs(P);
  }
  return c;
}
function pideIdPs(P, k, msg, pista, L) {
  if (P.tomaId(k)) return;
  throw new ErrorDojo(msg, L || P.t.linea, pista);
}
/* «Entonces» y «Hacer» pueden ir al final de la línea o solos en la línea siguiente (estilo clásico de PSeInt) */
function tomaIdCabecera(P, k) {
  if (P.tomaId(k)) return true;
  const g = P.p; saltaNlPs(P);
  if (P.tomaId(k)) return true;
  P.p = g; return false;
}
function pideCabeceraPs(P, k, msg, pista, L) { if (!tomaIdCabecera(P, k)) throw new ErrorDojo(msg, L || P.t.linea, pista); }
function lineaDeCaso(P) {
  // ¿La línea que empieza aquí es una etiqueta de caso («1, 2:» o «Caso 3:»)?
  if (P.esId('caso')) return true;
  for (let j = P.p; j < P.k.length; j++) {
    const t = P.k[j]; if (t.t === 'nl' || t.t === 'eof' || (t.t === 'op' && t.v === ';')) return false;
    if (t.t === 'op' && t.v === ':') return true;
    if (t.t === 'id' && ['escribir', 'leer', 'si', 'mientras', 'para', 'imprimir', 'mostrar'].includes(t.k) && j === P.p) return false;
  }
  return false;
}
function stmtPs(P) {
  const t = P.t, L = t.linea;
  if (t.t !== 'id') {
    if (t.t === 'str') throw P.err('Esta línea empieza con un texto suelto.', 'Para mostrarlo en pantalla: Escribir "texto"');
    throw P.err(`No entiendo esta línea: empieza con ${P.desc()}.`);
  }
  switch (t.k) {
    case 'definir': {
      P.sig(); const ns = [];
      do { const v = P.sig(); if (v.t !== 'id') throw P.err('Esperaba el nombre de una variable.', '', v); ns.push({ n: v.v, id: v.k }); } while (P.tomaOp(','));
      pideIdPs(P, 'como', 'Falta «Como»: se escribe  Definir x Como Entero', 'Los tipos son Entero, Real, Caracter (texto) y Logico.', L);
      const tp = P.sig(); const tipos = { entero: 'entero', real: 'real', numero: 'real', numerico: 'real', caracter: 'texto', texto: 'texto', cadena: 'texto', logico: 'logico' };
      if (tp.t !== 'id' || !tipos[tp.k]) throw P.err(`«${tp.v}» no es un tipo de PSeInt.`, 'Usa Entero, Real, Caracter o Logico.', tp);
      finPs(P); return { k: 'definir', ns, tipo: tipos[tp.k], linea: L };
    }
    case 'dimension': case 'dimensionar': {
      P.sig(); const ds = [];
      do {
        const v = P.sig(); if (v.t !== 'id') throw P.err('Esperaba el nombre del arreglo.', '', v);
        P.pideOp('[', 'Falta «[»: se escribe  Dimension a[10]');
        const dims = [exprPs(P)]; while (P.tomaOp(',')) dims.push(exprPs(P));
        P.pideOp(']', 'Falta «]».'); ds.push({ n: v.v, id: v.k, dims });
      } while (P.tomaOp(','));
      finPs(P); return { k: 'dimension', ds, linea: L };
    }
    case 'escribir': case 'imprimir': case 'mostrar': {
      P.sig(); const args = []; let salto = true;
      const sinSalto = () => { if (P.esId('sin') && (P.mira(1).k === 'saltar' || P.mira(1).k === 'bajar')) { P.sig(); P.sig(); salto = false; return true; } return false; };
      sinSalto();
      if (!(P.t.t === 'nl' || P.t.t === 'eof' || P.esOp(';') || P.esId('sin'))) {
        do { args.push(exprPs(P)); } while (P.tomaOp(',') || (['str', 'num', 'id'].includes(P.t.t) && !P.esId('sin')));
      }
      if (!sinSalto() && P.esId('sin')) throw P.err('Se escribe «Sin Saltar» (o «Sin Bajar») para seguir en la misma línea.', 'Por ejemplo: Escribir "Hola" Sin Saltar');
      finPs(P); return { k: 'escribir', args, salto, linea: L };
    }
    case 'leer': {
      P.sig(); const ts = [];
      do {
        const e = postPs(P);
        if (e.k !== 'var' && e.k !== 'idx') throw new ErrorDojo('Leer guarda lo que escribe el usuario en una variable.', L, 'Por ejemplo: Leer edad', 'sintaxis');
        ts.push(e);
      } while (P.tomaOp(',') || P.t.t === 'id');
      finPs(P); return { k: 'leer', ts, linea: L };
    }
    case 'si': {
      P.sig(); const c = exprPs(P);
      if (!tomaIdCabecera(P, 'entonces')) {
        if (P.esId('es')) throw limitacion('comparaciones coloquiales de PSeInt', P.t.linea, 'Puedes usar los operadores =, < y >.');
        if (P.esOp('<-')) throw P.err('En la condición del Si se compara con «=», no con «<-».', '«<-» guarda un valor; para preguntar si son iguales: Si x = 5 Entonces');
        throw new ErrorDojo('Falta «Entonces» al final de la línea del Si.', L, 'Se escribe: Si condición Entonces');
      }
      const a = bloquePs(P, q => q.esId('sino') || q.esId('finsi'), { que: 'Si', fin: 'FinSi', linea: L }); let b = null;
      if (P.esId('sino')) { const Ls = P.sig().linea; b = bloquePs(P, q => q.esId('finsi'), { que: 'Si', fin: 'FinSi', linea: L }); void Ls; }
      P.sig(); finPs(P); return { k: 'si', c, a, b, linea: L };
    }
    case 'mientras': {
      P.sig(); const c = exprPs(P);
      pideCabeceraPs(P, 'hacer', 'Falta «Hacer» al final de la línea del Mientras.', 'Se escribe: Mientras condición Hacer', L);
      const cuerpo = bloquePs(P, q => q.esId('finmientras'), { que: 'Mientras', fin: 'FinMientras', linea: L });
      P.sig(); finPs(P); return { k: 'mientras', c, cuerpo, linea: L };
    }
    case 'repetir': {
      P.sig(); finPs(P);
      const esFin = q => q.esId('hasta') || (q.esId('mientras') && q.mira(1).t === 'id' && q.mira(1).k === 'que');
      const cuerpo = bloquePs(P, esFin, { que: 'Repetir', fin: 'Hasta Que', linea: L });
      const hasta = !!P.tomaId('hasta'); if (!hasta) P.sig();
      pideIdPs(P, 'que', 'Falta «Que»: se escribe  Hasta Que condición', '', P.t.linea);
      const c = exprPs(P); finPs(P); return { k: 'repetir', cuerpo, c, hasta, linea: L };
    }
    case 'para': {
      P.sig(); const v = P.sig(); if (v.t !== 'id') throw P.err('Después de «Para» va el nombre de la variable que cuenta.', 'Por ejemplo: Para i <- 1 Hasta 10 Hacer', v);
      if (v.k === 'cada' && P.t.t === 'id' && P.mira(1).t === 'id' && P.mira(1).k === 'de') {
        const x = P.sig(); P.sig(); const arr = postPs(P);
        if (arr.k !== 'var') throw new ErrorDojo('«Para Cada» recorre un arreglo: se escribe  Para Cada x de arreglo Hacer', L);
        pideCabeceraPs(P, 'hacer', 'Falta «Hacer» al final de la línea del Para Cada.', 'Por ejemplo: Para Cada x de v Hacer', L);
        const cuerpo = bloquePs(P, q => q.esId('finpara'), { que: 'Para', fin: 'FinPara', linea: L });
        P.sig(); finPs(P); return { k: 'paracadaps', v: { k: 'var', n: x.v, id: x.k, linea: L }, arr, cuerpo, linea: L };
      }
      const coloquial = !!P.tomaId('desde');
      if (!coloquial && !P.tomaOp('<-') && !P.tomaOp('=')) throw P.err('Falta «<-» o «Desde» después de la variable del Para.', 'Por ejemplo: Para i <- 1 Hasta 10 Hacer');
      const desde = exprPs(P);
      pideIdPs(P, 'hasta', 'Falta «Hasta» en el Para.', 'Por ejemplo: Para i <- 1 Hasta 10 Hacer', L);
      const hasta = exprPs(P); let paso = null;
      if (P.tomaId('con')) { pideIdPs(P, 'paso', 'Falta «Paso»: se escribe  Con Paso 2', '', L); paso = exprPs(P); }
      const numLit = e => e.k === 'num' ? Number(e.v) : e.k === 'un' && e.op === '-' && e.a.k === 'num' ? -Number(e.a.v) : null;
      if (!paso && numLit(desde) !== null && numLit(hasta) !== null && numLit(desde) > numLit(hasta))
        P.avisos.push({ linea: L, texto: `Este Para va de ${numLit(desde)} a ${numLit(hasta)} sin «Con Paso -1»: suma 1 en cada vuelta, así que no da ninguna. Para contar hacia atrás escribe «Con Paso -1».` });
      if (!coloquial || P.t.t !== 'nl') pideCabeceraPs(P, 'hacer', 'Falta «Hacer» al final de la línea del Para.', 'Por ejemplo: Para i <- 1 Hasta 10 Hacer', L);
      const cuerpo = bloquePs(P, q => q.esId('finpara'), { que: 'Para', fin: 'FinPara', linea: L });
      P.sig(); finPs(P); return { k: 'para', v: { k: 'var', n: v.v, id: v.k, linea: L }, desde, hasta, paso, cuerpo, linea: L };
    }
    case 'segun': {
      P.sig(); const e = exprPs(P);
      pideCabeceraPs(P, 'hacer', 'Falta «Hacer» al final de la línea del Segun.', 'Se escribe: Segun variable Hacer', L);
      saltaNlPs(P); const casos = []; let otro = null;
      const finCaso = q => q.esId('finsegun') || (q.esId('de') && q.mira(1).k === 'otro') || lineaDeCaso(q);
      while (!P.esId('finsegun')) {
        if (P.t.t === 'eof') throw new ErrorDojo('Falta «FinSegun».', L);
        if (P.esId('de') && P.mira(1).k === 'otro') { P.sig(); P.sig(); pideIdPs(P, 'modo', 'Falta «Modo»: De Otro Modo:'); P.pideOp(':', 'Falta «:» después de De Otro Modo.'); otro = bloquePs(P, q => q.esId('finsegun'), { que: 'Segun', fin: 'FinSegun', linea: L }); break; }
        P.tomaId('caso'); const vals = [exprPs(P)]; while (P.tomaOp(',')) vals.push(exprPs(P));
        P.pideOp(':', 'Falta «:» después del valor del caso.', 'Por ejemplo:  1: Escribir "uno"');
        const cuerpo = []; saltaNlPs(P);
        while (!finCaso(P)) { if (P.t.t === 'eof') throw new ErrorDojo('Falta «FinSegun».', L); cuerpo.push(stmtPs(P)); saltaNlPs(P); }
        casos.push({ vals, cuerpo });
      }
      P.sig(); finPs(P); return { k: 'segun', e, casos, otro, caida: false, linea: L };
    }
    case 'borrar': case 'limpiar':
      P.sig(); if (!P.tomaId('pantalla')) throw P.err(`Se escribe «${t.v} Pantalla».`, 'Borra todo lo que se había mostrado.');
      finPs(P); return { k: 'borrapantalla', linea: L };
    case 'esperar':
      while (!(P.t.t === 'nl' || P.t.t === 'eof' || P.esOp(';'))) P.sig(); finPs(P); return { k: 'pass', linea: L };
    default: {
      if (t.k.startsWith('fin') || ['sino', 'hasta', 'entonces', 'hacer'].includes(t.k))
        throw P.err(`«${t.v}» está fuera de lugar: aquí no hay ningún bloque abierto que cierre.`, '¿Cerraste antes otro bloque, o falta el Si/Mientras/Para que lo abre?');
      const tgt = postPs(P);
      if (P.esOp('<-') || P.esOp('=')) { P.sig(); const e = exprPs(P); finPs(P); return { k: 'asig', ts: [tgt], e, op: '=', linea: L }; }
      if (tgt.k === 'call') { finPs(P); return { k: 'expr', e: tgt, linea: L }; }
      if (tgt.k === 'var' && (P.t.t === 'nl' || P.t.t === 'eof' || P.esOp(';'))) { finPs(P); return { k: 'expr', e: { k: 'call', f: tgt.n, id: tgt.id, args: [], linea: L }, linea: L }; }
      const sug = parecido(t.v, INSTR_PS);
      throw new ErrorDojo(`No entiendo «${t.v}».`, L, sug ? `¿Quisiste decir «${sug}»?` : 'Para guardar un valor se usa «<-», por ejemplo: x <- 5');
    }
  }
}
function funcPs(P) {
  const L = P.t.linea; const tipo = P.sig().k; const finK = tipo === 'funcion' ? 'finfuncion' : (tipo === 'subproceso' ? 'finsubproceso' : 'finsubalgoritmo');
  let a = P.sig(); if (a.t !== 'id') throw P.err('Falta el nombre de la función.', '', a);
  let ret = null, nombre = a;
  if (P.tomaOp('<-') || P.tomaOp('=')) { ret = { n: a.v, id: a.k }; nombre = P.sig(); if (nombre.t !== 'id') throw P.err('Falta el nombre de la función.', '', nombre); }
  const params = [];
  if (P.tomaOp('(')) {
    while (!P.esOp(')')) {
      const p = P.sig(); if (p.t !== 'id') throw P.err('Esperaba el nombre de un parámetro.', '', p);
      let ref = false; if (P.tomaId('por')) { if (P.tomaId('referencia')) ref = true; else P.tomaId('valor'); }
      params.push({ n: p.v, id: p.k, ref }); if (!P.tomaOp(',')) break;
    }
    P.pideOp(')', 'Falta «)» al cerrar los parámetros.');
  }
  finPs(P);
  const cuerpo = bloquePs(P, q => q.t.t === 'id' && (q.t.k === finK || q.t.k === 'finfuncion' || q.t.k === 'finsubproceso'), { que: tipo === 'funcion' ? 'Funcion' : 'SubProceso', fin: tipo === 'funcion' ? 'FinFuncion' : 'FinSubProceso', linea: L });
  P.sig(); finPs(P);
  return { k: 'func', n: nombre.v, id: nombre.k, params, cuerpo, ret, linea: L };
}
function exprPs(P) { let a = yPs(P); while (P.esId('o') || P.esOp('|')) { const L = P.sig().linea; a = { k: 'log', op: 'o', a, b: yPs(P), linea: L }; } return a; }
function yPs(P) { let a = noPs(P); while (P.esId('y') || P.esOp('&')) { const L = P.sig().linea; a = { k: 'log', op: 'y', a, b: noPs(P), linea: L }; } return a; }
function noPs(P) { if (P.esId('no') || P.esOp('~')) { const L = P.sig().linea; return { k: 'un', op: 'no', a: noPs(P), linea: L }; } return cmpPs(P); }
function cmpPs(P) {
  const a = sumPs(P); const t = P.t;
  if (t.t === 'op' && ['=', '==', '<>', '!=', '<', '>', '<=', '>='].includes(t.v)) {
    P.sig(); const op = t.v === '=' ? '==' : t.v === '<>' ? '!=' : t.v;
    return { k: 'cmp', ops: [op], es: [a, sumPs(P)], linea: t.linea };
  }
  return a;
}
function sumPs(P) { let a = mulPs(P); while (P.esOp('+') || P.esOp('-')) { const t = P.sig(); a = { k: 'bin', op: t.v, a, b: mulPs(P), linea: t.linea }; } return a; }
function mulPs(P) { let a = powPs(P); while (P.esOp('*') || P.esOp('/') || P.esOp('%') || P.esId('mod')) { const t = P.sig(); a = { k: 'bin', op: (t.v === '*' || t.v === '/') ? t.v : '%', a, b: powPs(P), linea: t.linea }; } return a; }
function powPs(P) { const a = unPs(P); if (P.esOp('^')) { const t = P.sig(); return { k: 'bin', op: '**', a, b: powPs(P), linea: t.linea }; } return a; }
function unPs(P) { if (P.esOp('-') || P.esOp('+')) { const t = P.sig(); return { k: 'un', op: t.v, a: unPs(P), linea: t.linea }; } return postPs(P); }
function postPs(P) {
  const t = P.t, L = t.linea;
  if (t.t === 'num') { P.sig(); return { k: 'num', v: t.v, real: t.real, linea: L }; }
  if (t.t === 'str') { P.sig(); return { k: 'str', v: t.v, linea: L }; }
  if (P.esOp('(')) { P.sig(); const e = exprPs(P); P.pideOp(')', 'Falta cerrar el paréntesis «)».'); return e; }
  if (t.t === 'id') {
    if (t.k === 'verdadero' || t.k === 'falso') { P.sig(); return { k: 'bool', v: t.k === 'verdadero', linea: L }; }
    P.sig();
    if (P.esOp('(')) {
      P.sig(); const args = [];
      while (!P.esOp(')')) { if (P.t.t === 'nl' || P.t.t === 'eof') throw P.err('Falta cerrar el paréntesis «)».'); args.push(exprPs(P)); if (!P.tomaOp(',')) break; }
      P.pideOp(')', 'Falta cerrar el paréntesis «)».'); return { k: 'call', f: t.v, id: t.k, args, linea: L };
    }
    if (P.esOp('[')) {
      P.sig(); const is = [exprPs(P)]; while (P.tomaOp(',')) is.push(exprPs(P));
      P.pideOp(']', 'Falta cerrar el corchete «]».');
      let e = { k: 'idx', obj: { k: 'var', n: t.v, id: t.k, linea: L }, is, linea: L, base1: true };
      while (P.esOp('[')) { P.sig(); const j = [exprPs(P)]; P.pideOp(']'); e = { k: 'idx', obj: e, is: j, linea: L, base1: true }; }
      return e;
    }
    return { k: 'var', n: t.v, id: t.k, linea: L };
  }
  if (t.t === 'nl' || t.t === 'eof') throw P.err('La línea termina antes de tiempo: falta un valor.', 'Por ejemplo, después de «<-» o de un operador.');
  throw P.err(`No esperaba ${P.desc()} aquí.`);
}

/* ───────────── Lector de C++ ───────────── */
const TIPOS_CPP = new Set(['int', 'double', 'float', 'bool', 'string', 'char', 'long', 'short', 'unsigned', 'signed', 'void', 'auto', 'const', 'vector', 'map', 'pair', 'size_t']);
function quitaStd(P) { if (P.esId('std') && P.mira(1).t === 'op' && P.mira(1).v === '::') { P.sig(); P.sig(); } }
function esTipoCpp(P) {
  const t = P.t; if (t.t !== 'id') return false;
  if (TIPOS_CPP.has(t.v) || P.clases.busca(t.v)) return true;
  return t.v === 'std' && P.mira(1).v === '::' && TIPOS_CPP.has(P.mira(2).v);
}
function cierraAngulo(P) {
  if (P.esOp('>')) { P.sig(); return; }
  if (P.esOp('>>')) {
    const t = { ...P.t, v: '>' };
    P.k.splice(P.p, 1, t, { ...t }); P.sig(); return;
  }
  throw P.err('Falta «>» al cerrar el tipo.', 'Por ejemplo: vector<int> numeros;');
}
function tipoCpp(P) {
  let constante = false;
  while (P.esId('const') || P.esId('signed')) { if (P.sig().v === 'const') constante = true; }
  quitaStd(P);
  const t = P.sig(); let base = t.v;
  if (base === 'unsigned') { if (P.esId('int') || P.esId('long') || P.esId('short') || P.esId('char')) P.sig(); base = 'int'; }
  else if (base === 'long') { if (P.esId('long')) P.sig(); if (P.esId('int')) P.sig(); if (P.tomaId('double')) base = 'double'; else base = 'int'; }
  else if (base === 'short' || base === 'size_t') { if (P.esId('int')) P.sig(); base = 'int'; }
  else if (base === 'float') base = 'double';
  const tipo = { base, constante };
  const clase = P.clases.busca(base);
  if (clase) tipo.clase = clase;
  if (['vector', 'map', 'pair'].includes(base)) {
    P.pideOp('<', `Falta «<» después de ${base}.`);
    tipo.elem = punterosCpp(P, tipoCpp(P));
    if (base !== 'vector') { P.pideOp(',', `${base} necesita dos tipos separados por coma.`); tipo.segundo = punterosCpp(P, tipoCpp(P)); }
    cierraAngulo(P);
  }
  return tipo;
}
function usandoCpp(P) {
  const t = P.sig();
  const espacio = P.tomaId('namespace');
  if (!P.tomaId('std')) throw limitacion('declaración using', t.linea);
  if (!espacio) {
    if (!P.tomaOp('::')) throw limitacion('alias de tipo con using', t.linea);
    const n = P.sig();
    if (n.t !== 'id') throw P.err('Falta el nombre después de std::.', '', n);
  }
  P.pideOp(';');
}
function punterosCpp(P, tipo) {
  while (P.tomaOp('*')) tipo = { base: 'puntero', elem: tipo, constante: !!P.tomaId('const') };
  return tipo;
}
/* ───────────── Prueba mínima de Java (J1) ───────────── */
function palabraJava(P, palabra) {
  if (!P.tomaId(palabra)) throw P.err(`Se esperaba «${palabra}».`);
}
function nombreJava(P) {
  const t = P.sig();
  if (t.t !== 'id') throw P.err('Se esperaba un nombre.', '', t);
  return t.v;
}
function finJava(P) {
  if (!P.tomaOp(';')) throw P.err('Falta «;» al final de esta instrucción.', '', P.previa());
}
function leerJava(src) {
  const P = new Lector(escanear(src, 'java'), 'java');
  P.scannerImportado = !!P.tomaId('import');
  if (P.scannerImportado) {
    palabraJava(P, 'java'); P.pideOp('.');
    palabraJava(P, 'util'); P.pideOp('.');
    palabraJava(P, 'Scanner'); finJava(P);
  }
  P.tomaId('public');
  palabraJava(P, 'class'); nombreJava(P); P.pideOp('{');
  for (const palabra of ['public', 'static', 'void', 'main']) palabraJava(P, palabra);
  const linea = P.previa().linea;
  P.pideOp('('); palabraJava(P, 'String'); P.pideOp('['); P.pideOp(']');
  nombreJava(P); P.pideOp(')');
  const cuerpo = bloqueJava(P).cuerpo;
  P.pideOp('}');
  if (P.t.t !== 'eof') throw limitacion('más declaraciones después de la clase principal', P.t.linea);
  return { cuerpo: [], funcs: [{ n: 'main', id: 'main', params: [], cuerpo, linea }] };
}
function bloqueJava(P) {
  const { linea } = P.pideOp('{');
  const cuerpo = [];
  while (!P.tomaOp('}')) {
    if (P.t.t === 'eof') throw new ErrorDojo('Falta «}» para cerrar el bloque.', linea, '', 'sintaxis');
    cuerpo.push(stmtJava(P));
  }
  return { k: 'bloque', cuerpo, linea };
}
function stmtJava(P) {
  const { linea } = P.t;
  if (P.esOp('{')) return bloqueJava(P);
  if (P.tomaOp(';')) return { k: 'pass', linea };
  if (P.tomaId('if')) {
    P.pideOp('('); const c = exprCpp(P); P.pideOp(')');
    const a = [stmtJava(P)];
    const b = P.tomaId('else') ? [stmtJava(P)] : null;
    return { k: 'si', c, a, b, linea };
  }
  if (P.tomaId('for')) {
    P.pideOp('(');
    const init = stmtSimpleJava(P);
    const c = P.esOp(';') ? null : exprCpp(P);
    finJava(P);
    const upd = P.esOp(')') ? null : exprCpp(P);
    P.pideOp(')');
    return { k: 'forc', init, c, upd, cuerpo: [stmtJava(P)], linea };
  }
  if (P.tomaId('System')) {
    P.pideOp('.'); palabraJava(P, 'out'); P.pideOp('.'); palabraJava(P, 'println');
    P.pideOp('('); const e = exprCpp(P); P.pideOp(')'); finJava(P);
    return { k: 'imprimeJava', e, linea };
  }
  return stmtSimpleJava(P);
}
function stmtSimpleJava(P) {
  const { linea, v: base } = P.t;
  if (P.tomaOp(';')) return { k: 'pass', linea };
  if (P.tomaId('int') || P.tomaId('Scanner')) {
    const n = nombreJava(P);
    let init = null;
    if (base === 'Scanner') {
      if (!P.scannerImportado) throw P.err('Falta importar Scanner con «import java.util.Scanner;».');
      P.pideOp('='); palabraJava(P, 'new'); palabraJava(P, 'Scanner');
      P.pideOp('('); palabraJava(P, 'System'); P.pideOp('.'); palabraJava(P, 'in'); P.pideOp(')');
      init = { k: 'scannerJava', linea };
    } else if (P.tomaOp('=')) init = exprCpp(P);
    finJava(P);
    return { k: 'decl', ds: [{ n, id: n, tipo: { base }, init, linea }], linea };
  }
  const e = exprCpp(P);
  if (e.k !== 'asigx' && e.k !== 'inc') throw limitacion('esta instrucción de Java', linea);
  finJava(P);
  return { k: 'expr', e, linea };
}
function postJava(P) {
  const { t, v, linea, real } = P.t;
  if (P.tomaOp('(')) {
    const e = exprCpp(P); P.pideOp(')'); return e;
  }
  if (t === 'num' && !real && v <= 2147483647) { P.sig(); return { k: 'num', v, linea }; }
  if (t === 'str') { P.sig(); return { k: 'str', v, linea }; }
  if (t === 'id') {
    P.sig();
    if (v === 'true' || v === 'false') return { k: 'bool', v: v === 'true', linea };
    const obj = { k: 'var', n: v, id: v, linea };
    if (P.tomaOp('.')) {
      palabraJava(P, 'nextInt'); P.pideOp('('); P.pideOp(')');
      return { k: 'nextIntJava', obj, linea };
    }
    if (P.esOp('++') || P.esOp('--')) return { k: 'inc', op: P.sig().v, pre: false, t: obj, linea };
    return obj;
  }
  throw limitacion('esta expresión de Java', linea);
}

function leerCpp(src) {
  const P = new Lector(escanear(src, 'cpp'), 'cpp'); P.avisos = []; P.clases = new Ambito(null);
  const funcs = [], cuerpo = [];
  while (P.t.t !== 'eof') {
    if (P.esId('using')) { usandoCpp(P); continue; }
    if (P.esId('struct') || P.esId('class')) { claseCpp(P); continue; }
    if (esTipoCpp(P)) {
      const guarda = P.p; const tipo = punterosCpp(P, tipoCpp(P)); const nm = P.t;
      if (nm.t === 'id' && P.mira(1).t === 'op' && P.mira(1).v === '(' && esDefFuncion(P)) { const f = funcCpp(P, tipo); if (f) funcs.push(f); continue; }
      P.p = guarda;
    }
    cuerpo.push(stmtCpp(P));
  }
  return { cuerpo, funcs, avisos: P.avisos };
}
function claseCpp(P) {
  const t = P.sig(), n = P.sig();
  if (n.t !== 'id') throw P.err('Falta el nombre del tipo después de struct o class.');
  if (P.clases.m.has(n.v)) throw P.err(`El tipo «${n.v}» ya está definido.`);
  const clase = { n: n.v, campos: new Map(), metodos: new Map(), ctor: null };
  P.clases.m.set(n.v, clase);
  if (P.esOp(':')) throw limitacion('herencia en C++', P.t.linea);
  if (P.esOp(';')) throw limitacion('declaración adelantada de una clase', n.linea);
  P.pideOp('{', 'Falta «{» para abrir el tipo.');
  let publico = t.v === 'struct';
  while (!P.esOp('}')) {
    if (P.tomaOp(';')) continue;
    if (['virtual', 'protected', 'friend', 'static', 'template'].some(k => P.esId(k)) || P.esOp('~')) throw limitacion(P.t.v, P.t.linea);
    if (P.esId('public') || P.esId('private')) {
      publico = P.sig().v === 'public'; P.pideOp(':', 'Falta «:» en la etiqueta de acceso.'); continue;
    }
    if (P.esId(n.v) && P.mira(1).v === '(') {
      if (clase.ctor) throw limitacion('sobrecarga de constructores', P.t.linea);
      const ctor = funcCpp(P, { base: 'void' }, true);
      if (!ctor) throw limitacion('constructor definido fuera de la clase', P.previa().linea);
      clase.ctor = { ...ctor, publico }; continue;
    }
    if (!esTipoCpp(P)) throw P.err('Se esperaba el tipo de un campo o método, o «}» para cerrar la clase.');
    const inicio = P.p, tipo = punterosCpp(P, tipoCpp(P));
    if (P.mira(1).v === '(' && esDefFuncion(P)) {
      const f = funcCpp(P, tipo);
      if (f) {
        if (clase.metodos.has(f.n)) throw limitacion('sobrecarga de métodos', f.linea);
        if (clase.campos.has(f.n)) throw P.err(`El nombre «${f.n}» ya se usó para un campo.`);
        clase.metodos.set(f.n, { ...f, publico });
      }
    } else {
      P.p = inicio;
      const d = declCpp(P);
      for (const campo of d.ds) {
        if (campo.tipo.base === clase.n) throw P.err('Un tipo no puede contener un campo de su mismo tipo por valor.', 'Usa un puntero si quieres guardar una dirección.');
        if (campo.ref || campo.dims || campo.ctor) throw limitacion('campo con referencia, arreglo o inicialización directa', campo.linea);
        if (clase.campos.has(campo.n) || clase.metodos.has(campo.n)) throw P.err(`El miembro «${campo.n}» está repetido.`);
        clase.campos.set(campo.n, { ...campo, publico });
      }
    }
  }
  P.sig();
  if (!P.tomaOp(';')) throw new ErrorDojo(`Falta «;» después de ${t.v} ${n.v}.`, P.previa().linea, 'Termina la definición con };');
}
function esDefFuncion(P) {
  let j = P.p + 2, prof = 1;
  for (; j < P.k.length && prof > 0; j++) { const t = P.k[j]; if (t.t === 'op' && t.v === '(') prof++; else if (t.t === 'op' && t.v === ')') prof--; else if (t.t === 'eof') return false; }
  const sig = P.k[j];
  if (sig && (sig.v === '{' || (sig.v === 'const' && P.k[j + 1]?.v === '{'))) return true;
  if (sig && sig.t === 'op' && sig.v === ';') { const pri = P.k[P.p + 2]; return (pri.t === 'op' && pri.v === ')') || (pri.t === 'id' && TIPOS_CPP.has(pri.v)) || (pri.t === 'id' && pri.v === 'std'); }
  return false;
}
function funcCpp(P, tipo, constructor = false) {
  const nm = P.sig(); const L = nm.linea; P.sig();
  const params = paramsCpp(P);
  const constante = !constructor && !!P.tomaId('const');
  const iniciales = [];
  if (constructor && P.tomaOp(':')) {
    do {
      const n = P.sig();
      if (n.t !== 'id') throw P.err('Se esperaba un atributo en la lista de inicialización.');
      const abre = P.sig().v;
      if (abre !== '(' && abre !== '{') throw P.err('Inicializa el atributo con paréntesis o llaves.');
      const e = exprCpp(P);
      P.pideOp(abre === '(' ? ')' : '}');
      iniciales.push({ n: n.v, e });
    } while (P.tomaOp(','));
  }
  if (P.tomaOp(';')) return null;
  if (!P.esOp('{')) throw P.err('Falta «{» para abrir el cuerpo de la función.');
  const b = stmtCpp(P);
  return { k: 'func', n: nm.v, id: nm.v, params, cuerpo: b.cuerpo, tipo, constante, iniciales, linea: L };
}
function paramsCpp(P) {
  const params = [];
  while (!P.esOp(')')) {
    if (P.t.t === 'eof') throw P.err('Falta «)» al cerrar los parámetros.');
    if (P.esId('void') && P.mira(1).v === ')') { P.sig(); break; }
    const inicio = P.p;
    const tp = punterosCpp(P, tipoCpp(P)); const ref = !!P.tomaOp('&');
    const tipoEscrito = P.k.slice(inicio, P.p).map(t => t.v).join(' ');
    const pn = P.sig(); if (pn.t !== 'id') throw P.err('Esperaba el nombre del parámetro.', '', pn);
    let arr = false; while (P.tomaOp('[')) { if (!P.esOp(']')) exprCpp(P); P.pideOp(']'); arr = true; }
    params.push({ n: pn.v, id: pn.v, ref, tipo: tp, arr, tipoEscrito }); if (!P.tomaOp(',')) break;
  }
  P.pideOp(')', 'Falta «)» al cerrar los parámetros.');
  return params;
}
function finCpp(P) {
  if (P.tomaOp(';')) return;
  const prev = P.previa();
  throw new ErrorDojo('Falta «;» al final de esta línea.', prev.linea, 'En C++ casi todas las instrucciones terminan en punto y coma.');
}
function condCpp(P, que, L) {
  if (!P.tomaOp('(')) throw new ErrorDojo(`Falta «(»: en C++ la condición del ${que} va entre paréntesis.`, L, `Por ejemplo: ${que} (x > 5)`);
  const c = exprCpp(P);
  if (!P.tomaOp(')')) throw new ErrorDojo(`Falta «)» al cerrar la condición del ${que}.`, P.previa().linea, 'Cada «(» necesita su «)».');
  if (P.avisos && c.k === 'asigx' && c.op === '=') P.avisos.push({ linea: L, texto: `En la condición del ${que} hay un solo «=», que GUARDA un valor. Para comparar se usa «==».` });
  if (P.avisos && P.esOp(';') && que !== 'do') P.avisos.push({ linea: L, texto: `El «;» justo después del ${que} (...) lo termina ahí: ${que === 'while' ? 'el bucle no repite nada y puede no acabar nunca' : 'lo de abajo se ejecuta siempre'}.` });
  return c;
}
function stmtCpp(P) {
  const t = P.t, L = t.linea;
  if (t.t === 'id' && ['template', 'namespace', 'try', 'throw', 'enum', 'union', 'typedef', 'static_assert', 'constexpr', 'goto'].includes(t.v)) throw limitacion(t.v, L);
  if (P.esOp('{')) {
    P.sig(); const c = [], clases = P.clases;
    P.clases = new Ambito(clases);
    while (!P.esOp('}')) { if (P.t.t === 'eof') throw new ErrorDojo(`Falta «}» para cerrar la llave «{» de la línea ${L}.`, L, 'Cada «{» necesita su «}».'); c.push(stmtCpp(P)); }
    P.sig(); P.clases = clases; return { k: 'bloque', cuerpo: c, linea: L };
  }
  if (P.esOp(';')) { P.sig(); return { k: 'pass', linea: L }; }
  if (P.esOp('}')) throw P.err('Esta «}» sobra: no cierra ninguna llave abierta.');
  if (t.t === 'id') switch (t.v) {
    case 'using': usandoCpp(P); return { k: 'pass', linea: L };
    case 'struct': case 'class': claseCpp(P); return { k: 'pass', linea: L };
    case 'if': { P.sig(); const c = condCpp(P, 'if', L); const a = stmtCpp(P); let b = null; if (P.tomaId('else')) b = [stmtCpp(P)]; return { k: 'si', c, a: [a], b, linea: L }; }
    case 'while': { P.sig(); const c = condCpp(P, 'while', L); return { k: 'mientras', c, cuerpo: [stmtCpp(P)], linea: L }; }
    case 'do': {
      P.sig(); const cu = stmtCpp(P);
      if (!P.tomaId('while')) throw P.err('Falta «while (condición);» después del do { }.');
      const c = condCpp(P, 'do', P.previa().linea); finCpp(P);
      return { k: 'repetir', cuerpo: [cu], c, hasta: false, linea: L };
    }
    case 'for': {
      P.sig(); P.pideOp('(', 'Falta «(» después de for.', 'Por ejemplo: for (int i = 0; i < 10; i++)');
      if (esTipoCpp(P)) {
        const g = P.p; const tp = punterosCpp(P, tipoCpp(P)); const ref = !!P.tomaOp('&'); const v = P.t;
        if (tp.base === 'auto' && P.tomaOp('[')) {
          const nombres = [];
          do { const n = P.sig(); if (n.t !== 'id') throw P.err('Se esperaba un nombre en la desestructuración.'); nombres.push(n.v); } while (P.tomaOp(','));
          P.pideOp(']'); P.pideOp(':'); const iter = exprCpp(P); P.pideOp(')');
          if (nombres.length !== 2) throw P.err('La pareja tiene dos componentes: escribe [clave, valor].');
          return { k: 'paracada', nombres, ref, tipo: tp, iter, cuerpo: [stmtCpp(P)], linea: L };
        }
        if (v.t === 'id' && P.mira(1).t === 'op' && P.mira(1).v === ':') {
          P.sig(); P.sig(); const it = exprCpp(P); P.pideOp(')', 'Falta «)».');
          return { k: 'paracada', v: { k: 'var', n: v.v, id: v.v, linea: L }, tipo: tp, ref, decl: true, iter: it, cuerpo: [stmtCpp(P)], linea: L };
        }
        P.p = g;
      }
      let init = null;
      if (esTipoCpp(P)) init = declCpp(P); else if (P.tomaOp(';')) init = null; else { init = { k: 'expr', e: exprCpp(P), linea: L }; finCpp(P); }
      const c = P.esOp(';') ? null : exprCpp(P);
      if (!P.tomaOp(';')) throw new ErrorDojo('El for lleva dos «;» entre sus tres partes.', L, 'Así: for (int i = 0; i < 10; i++)');
      const upd = P.esOp(')') ? null : exprCpp(P);
      P.pideOp(')', 'Falta «)» al cerrar el for.');
      return { k: 'forc', init, c, upd, cuerpo: [stmtCpp(P)], linea: L };
    }
    case 'return': { P.sig(); const e = P.esOp(';') ? null : exprCpp(P); finCpp(P); return { k: 'ret', e, linea: L }; }
    case 'break': P.sig(); finCpp(P); return { k: 'break', linea: L };
    case 'continue': P.sig(); finCpp(P); return { k: 'cont', linea: L };
    case 'switch': {
      P.sig(); const e = condCpp(P, 'switch', L); P.pideOp('{', 'Falta «{» después del switch.');
      const casos = []; let otro = null, cur = null;
      while (!P.esOp('}')) {
        if (P.t.t === 'eof') throw new ErrorDojo('Falta «}» al final del switch.', L);
        if (P.tomaId('case')) { const v = exprCpp(P); P.pideOp(':', 'Falta «:» después del case.'); cur = { vals: [v], cuerpo: [] }; casos.push(cur); continue; }
        if (P.tomaId('default')) { P.pideOp(':', 'Falta «:» después de default.'); cur = { vals: null, cuerpo: [] }; casos.push(cur); otro = cur; continue; }
        if (!cur) throw P.err('Dentro del switch todo va después de un «case valor:».');
        cur.cuerpo.push(stmtCpp(P));
      }
      P.sig(); return { k: 'segun', e, casos, otro: null, caida: true, linea: L };
    }
    case 'else': throw P.err('«else» sin un if justo antes.', '¿Pusiste un «;» justo después del if (...)? Eso termina el if ahí.');
  }
  if (esTipoCpp(P)) return declCpp(P);
  const e = exprCpp(P);
  if (t.t === 'id' && P.t.t === 'id' && P.previa() === t) throw P.err(`No conozco el tipo «${t.v}».`, 'Los tipos que puedes usar: int, double, bool, char, string y vector<...>.');
  finCpp(P); return { k: 'expr', e, linea: L };
}
function declCpp(P) {
  const L = P.t.linea; const tipo = tipoCpp(P); const ds = [];
  if (tipo.base === 'void') throw P.err('Una variable no puede ser void.');
  do {
    const tp = punterosCpp(P, tipo), ref = !!P.tomaOp('&');
    const nm = P.sig(); if (nm.t !== 'id') throw P.err('Esperaba el nombre de la variable.', '', nm);
    const d = { n: nm.v, id: nm.v, tipo: tp, ref, dims: null, init: null, ctor: null, linea: nm.linea };
    if (P.esOp('[')) { d.dims = []; while (P.tomaOp('[')) { d.dims.push(P.esOp(']') ? null : exprCpp(P)); P.pideOp(']', 'Falta «]».'); } }
    if (P.tomaOp('=')) d.init = P.esOp('{') ? llavesCpp(P) : asigCpp(P);
    else if (P.esOp('{')) d.init = llavesCpp(P);
    else if (P.esOp('(')) { P.sig(); d.ctor = []; while (!P.esOp(')')) { d.ctor.push(asigCpp(P)); if (!P.tomaOp(',')) break; } P.pideOp(')', 'Falta «)».'); }
    ds.push(d);
  } while (P.tomaOp(','));
  finCpp(P); return { k: 'decl', tipo, ds, linea: L };
}
function llavesCpp(P) {
  const L = P.sig().linea; const els = [];
  while (!P.esOp('}')) { els.push(P.esOp('{') ? llavesCpp(P) : asigCpp(P)); if (!P.tomaOp(',')) break; }
  P.pideOp('}', 'Falta «}» al cerrar la lista de valores.'); return { k: 'lista', els, linea: L };
}
function exprCpp(P) { return asigCpp(P); }
function esLvalor(e) { return ['var', 'idx', 'attr', 'deref'].includes(e.k); }
function asigCpp(P) {
  const L = P.t.linea; const a = ternCpp(P);
  for (const op of ['=', '+=', '-=', '*=', '/=', '%=']) if (P.esOp(op)) {
    P.sig(); if (!esLvalor(a)) throw new ErrorDojo('A la izquierda de «' + op + '» tiene que ir una variable.', L, op === '=' ? '¿Querías comparar? Se compara con «==».' : '');
    return { k: 'asigx', op, t: a, e: asigCpp(P), linea: L };
  }
  return a;
}
function ternCpp(P) { const a = orCpp(P); if (P.esOp('?')) { const L = P.sig().linea; const x = asigCpp(P); P.pideOp(':', 'Falta «:» en la expresión con «?».'); const y = asigCpp(P); return { k: 'tern', c: a, a: x, b: y, linea: L }; } return a; }
function orCpp(P) { let a = andCpp(P); while (P.esOp('||') || (P.lang === 'cpp' && P.esId('or'))) { const L = P.sig().linea; a = { k: 'log', op: 'o', a, b: andCpp(P), linea: L }; } return a; }
function andCpp(P) { let a = eqCpp(P); while (P.esOp('&&') || (P.lang === 'cpp' && P.esId('and'))) { const L = P.sig().linea; a = { k: 'log', op: 'y', a, b: eqCpp(P), linea: L }; } return a; }
function eqCpp(P) { let a = relCpp(P); while (P.esOp('==') || P.esOp('!=')) { const t = P.sig(); a = { k: 'cmp', ops: [t.v], es: [a, relCpp(P)], linea: t.linea }; } return a; }
function relCpp(P) { let a = shCpp(P); while (['<', '>', '<=', '>='].some(o => P.esOp(o))) { const t = P.sig(); a = { k: 'cmp', ops: [t.v], es: [a, shCpp(P)], linea: t.linea }; } return a; }
function shCpp(P) { let a = sumCpp(P); while (P.esOp('<<') || P.esOp('>>')) { const t = P.sig(); a = { k: 'flujo', op: t.v, a, b: sumCpp(P), linea: t.linea }; } return a; }
function sumCpp(P) { let a = mulCpp(P); while (P.esOp('+') || P.esOp('-')) { const t = P.sig(); a = { k: 'bin', op: t.v, a, b: mulCpp(P), linea: t.linea }; } return a; }
function mulCpp(P) { let a = unCpp(P); while (P.esOp('*') || P.esOp('/') || P.esOp('%')) { const t = P.sig(); a = { k: 'bin', op: t.v, a, b: unCpp(P), linea: t.linea }; } return a; }
function unCpp(P) {
  const t = P.t, L = t.linea;
  if (P.lang !== 'java' && (P.esOp('&') || P.esOp('*'))) { P.sig(); return { k: t.v === '&' ? 'direccion' : 'deref', a: unCpp(P), linea: L }; }
  if (P.esOp('!') || (P.lang === 'cpp' && P.esId('not'))) { P.sig(); return { k: 'un', op: 'no', a: unCpp(P), linea: L }; }
  if (P.esOp('-') || P.esOp('+')) { P.sig(); return { k: 'un', op: t.v, a: unCpp(P), linea: L }; }
  if (P.esOp('++') || P.esOp('--')) { P.sig(); const a = unCpp(P); if (!esLvalor(a)) throw P.err(`«${t.v}» solo funciona sobre una variable.`); return { k: 'inc', op: t.v, pre: true, t: a, linea: L }; }
  if (P.lang !== 'java' && P.esOp('(') && P.mira(1).t === 'id' && ['int', 'double', 'float', 'bool', 'char', 'long'].includes(P.mira(1).v) && P.mira(2).v === ')') {
    P.sig(); const tp = tipoCpp(P); P.sig(); return { k: 'cast', tipo: tp, e: unCpp(P), linea: L };
  }
  return P.lang === 'java' ? postJava(P) : postCpp(P);
}
function postCpp(P) {
  let e = atomoCpp(P);
  for (;;) {
    const L = P.t.linea;
    if (P.esOp('(')) {
      P.sig(); const args = []; while (!P.esOp(')')) { if (P.t.t === 'eof') throw P.err('Falta «)».'); args.push(P.esOp('{') ? llavesCpp(P) : asigCpp(P)); if (!P.tomaOp(',')) break; }
      P.pideOp(')', 'Falta cerrar el paréntesis «)».');
      if (e.k === 'var') e = { k: 'call', f: e.n, id: e.id, clase: e.clase, args, linea: L };
      else if (e.k === 'attr') e = { k: 'met', obj: e.obj, m: e.n, args, linea: L };
      else throw P.err('Esto no se puede llamar como función.');
      continue;
    }
    if (P.esOp('[')) { P.sig(); const i = exprCpp(P); P.pideOp(']', 'Falta «]».'); e = { k: 'idx', obj: e, is: [i], linea: L }; continue; }
    if (P.esOp('.') || P.esOp('->')) {
      const op = P.sig(), nm = P.sig();
      if (nm.t !== 'id') throw P.err('Después del operador de miembro va un nombre.');
      if (op.v === '->') e = { k: 'deref', a: e, linea: L };
      e = { k: 'attr', obj: e, n: nm.v, linea: L }; continue;
    }
    if (P.esOp('++') || P.esOp('--')) { const t = P.sig(); if (!esLvalor(e)) throw P.err(`«${t.v}» solo funciona sobre una variable.`); e = { k: 'inc', op: t.v, pre: false, t: e, linea: L }; continue; }
    return e;
  }
}
function atomoCpp(P) {
  const t = P.t, L = t.linea;
  if (P.tomaOp('[')) {
    if (!P.tomaOp(']')) throw limitacion('lambda con captura', L);
    if (!P.tomaOp('(')) throw limitacion('lambda sin lista de parámetros explícita', L);
    const params = paramsCpp(P);
    if (!P.esOp('{')) throw P.err('Falta el cuerpo entre llaves de la lambda.');
    return { k: 'lambdaCpp', n: 'lambda', params, cuerpo: stmtCpp(P).cuerpo, tipo: { base: 'auto' }, linea: L };
  }
  if (t.t === 'num') { P.sig(); return { k: 'num', v: t.v, real: t.real, linea: L }; }
  if (t.t === 'str') { P.sig(); let v = t.v; while (P.t.t === 'str') v += P.sig().v; return { k: 'str', v, linea: L }; }
  if (t.t === 'chr') { P.sig(); if (t.v.length !== 1) throw P.err("Entre comillas simples va un solo carácter: 'a'.", 'Para textos largos usa comillas dobles: "hola".', t); return { k: 'chr', v: t.v, linea: L }; }
  if (t.t === 'id') {
    quitaStd(P); const u = P.sig();
    if (u.v === 'nullptr') return { k: 'none', linea: L };
    if (u.v === 'static_cast') {
      P.pideOp('<', 'Escribe el tipo entre < y > después de static_cast.');
      const tipo = punterosCpp(P, tipoCpp(P)); cierraAngulo(P);
      P.pideOp('(');
      const e = exprCpp(P); P.pideOp(')');
      return { k: 'cast', tipo, e, linea: L };
    }
    const clase = P.clases.busca(u.v);
    if (clase && P.esOp('{')) return { k: 'call', f: u.v, id: u.v, clase, args: llavesCpp(P).els, linea: L };
    if (u.v === 'true' || u.v === 'false') return { k: 'bool', v: u.v === 'true', linea: L };
    if (u.v === 'string' && P.esOp('::')) { P.sig(); const q = P.sig(); if (q.v !== 'npos') throw P.err('Solo conozco string::npos.'); return { k: 'num', v: -1, real: false, linea: L }; }
    if (u.v === 'static_cast') { P.pideOp('<'); const tp = tipoCpp(P); cierraAngulo(P); P.pideOp('('); const e = exprCpp(P); P.pideOp(')'); return { k: 'cast', tipo: tp, e, linea: L }; }
    if (['int', 'double', 'float', 'char', 'bool', 'long'].includes(u.v) && P.esOp('(')) { P.p--; P.k[P.p] = u; const tp = tipoCpp(P); P.sig(); const e = exprCpp(P); P.pideOp(')'); return { k: 'cast', tipo: tp, e, linea: L }; }
    return { k: 'var', n: u.v, id: u.v, clase, linea: L };
  }
  if (P.esOp('(')) { P.sig(); const e = exprCpp(P); P.pideOp(')', 'Falta cerrar el paréntesis «)».'); return e; }
  if (P.esOp('{')) return llavesCpp(P);
  if (t.t === 'eof') throw P.err('El programa termina antes de tiempo.', '¿Falta cerrar una llave o un paréntesis?');
  if (P.esOp(';')) throw P.err('Falta un valor antes del «;».');
  throw P.err(`No esperaba ${P.desc()} aquí.`);
}

/* ───────────── Cómo se muestra cada valor ───────────── */
function exponentePy(s) {
  let [m, ex] = s.split('e'); const sg = ex[0] === '-' ? '-' : '+'; ex = ex.replace(/^[+-]/, '');
  if (ex.length < 2) ex = '0' + ex; return m + 'e' + sg + ex;
}
function reprFloat(x) {
  if (!isFinite(x)) return isNaN(x) ? 'nan' : (x > 0 ? 'inf' : '-inf');
  const a = Math.abs(x);
  if (a >= 1e16 || (a < 1e-4 && x !== 0)) return exponentePy(x.toExponential());
  if (Number.isInteger(x)) return x.toFixed(1);
  return String(x);
}
function fmtG(x, prec = 6) {
  if (!isFinite(x)) return isNaN(x) ? 'nan' : (x > 0 ? 'inf' : '-inf');
  if (x === 0) return '0';
  const p = Math.max(1, prec);
  const [m0, ex] = x.toExponential(p - 1).split('e'); const exp = parseInt(ex, 10);
  if (exp < -4 || exp >= p) { const m = m0.includes('.') ? m0.replace(/\.?0+$/, '') : m0; return m + 'e' + (exp < 0 ? '-' : '+') + String(Math.abs(exp)).padStart(2, '0'); }
  let f = x.toFixed(Math.max(0, p - 1 - exp)); if (f.includes('.')) f = f.replace(/\.?0+$/, ''); return f;
}
function fmtPs(x) {
  if (Number.isInteger(x)) return String(x);
  if (!isFinite(x)) return String(x);
  return String(parseFloat(x.toFixed(10)));
}
function textoDe(v, lang) {
  if (v instanceof IteradorPy) return '<' + v.nombre + '>';
  if (v instanceof Puntero) return '→ ' + v.nombre;
  if (v instanceof Conjunto) return v.m.size ? '{' + [...v.m.values()].map(reprPy).join(', ') + '}' : 'set()';
  if (v instanceof ClasePy) return `<class '${v.n}'>`;
  if (typeof v === 'string') return v;
  if (v instanceof Car) return v.c;
  if (typeof v === 'boolean' && lang === 'java') return String(v);
  if (v instanceof ScannerJava) return 'Scanner';
  if (typeof v === 'boolean') return lang === 'py' ? (v ? 'True' : 'False') : lang === 'ps' ? (v ? 'VERDADERO' : 'FALSO') : (v ? '1' : '0');
  if (v === null) return lang === 'py' ? 'None' : '';
  if (v instanceof Real) return lang === 'py' ? reprFloat(v.v) : lang === 'cpp' ? fmtG(v.v) : fmtPs(v.v);
  if (typeof v === 'number') return lang === 'ps' ? fmtPs(v) : String(v);
  if (v instanceof Dic) return '{' + [...v.m.values()].map(([k, x]) => reprPy(k) + ': ' + reprPy(x)).join(', ') + '}';
  if (Array.isArray(v) && lang === 'py') {
    if (v.rango) return v.rango;
    const dentro = v.map(x => reprPy(x)).join(', ');
    return v.tupla ? '(' + dentro + (v.length === 1 ? ',)' : ')') : '[' + dentro + ']';
  }
  if (v && v.fn) return '<function ' + v.fn.n + '>';
  return String(v);
}
function reprPy(v) {
  if (typeof v === 'string') return (v.includes("'") && !v.includes('"')) ? '"' + v + '"' : "'" + v.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n') + "'";
  return textoDe(v, 'py');
}
function nombreTipo(v, lang) {
  if (typeof v === 'string') return lang === 'py' ? 'texto (str)' : lang === 'ps' ? 'texto' : 'texto (string)';
  if (typeof v === 'boolean') return lang === 'ps' ? 'lógico' : 'booleano';
  if (v instanceof Real) return lang === 'py' ? 'decimal (float)' : lang === 'ps' ? 'número' : 'decimal (double)';
  if (typeof v === 'number') return lang === 'py' ? 'entero (int)' : lang === 'ps' ? 'número' : 'entero (int)';
  if (Array.isArray(v)) return lang === 'py' ? (v.tupla ? 'tupla' : 'lista') : lang === 'ps' ? 'arreglo' : 'arreglo';
  if (v instanceof Dic) return 'diccionario (dict)';
  if (v === null) return 'None';
  return 'valor';
}
function formatoPy(v, spec, L) {
  const m = /^([<>^]?)(\d*)(?:\.(\d+))?([fdse%]?)$/.exec(spec);
  if (!m) throw new ErrorDojo(`No conozco el formato «:${spec}» de la f-string.`, L, 'Los más usados: {x:.2f} (dos decimales) y {x:5} (ancho 5).');
  let s;
  const [, ali, ancho, dec, tipo] = m;
  if (tipo === 'f' || (dec !== undefined && tipo === '')) { if (!esNum(v)) throw new ErrorDojo('El formato «.Nf» es para números.', L); s = N(v).toFixed(dec === undefined ? 6 : +dec); }
  else if (tipo === 'd') { if (!esNum(v) || esR(v)) throw new ErrorDojo('El formato «d» es para números enteros.', L); s = String(N(v)); }
  else if (tipo === '%') s = (N(v) * 100).toFixed(dec === undefined ? 6 : +dec) + '%';
  else s = textoDe(v, 'py');
  if (ancho) {
    const w = +ancho; const izq = ali === '<' || (!ali && typeof v === 'string');
    if (ali === '^') { const tot = Math.max(0, w - s.length), a = Math.floor(tot / 2); s = ' '.repeat(a) + s + ' '.repeat(tot - a); }
    else s = izq ? s.padEnd(w) : s.padStart(w);
  }
  return s;
}

/* ───────────── Variables ───────────── */
class Ambito {
  constructor(padre) { this.m = new Map(); this.padre = padre; this.globalesDecl = null; }
  busca(id) { let a = this; while (a) { const c = a.m.get(id); if (c) return c; a = a.padre; } return null; }
  todos() { const s = []; let a = this; while (a) { for (const c of a.m.values()) s.push(c.n); a = a.padre; } return s; }
}
const FLUJO_COUT = { flujo: 'cout' }, FLUJO_CIN = { flujo: 'cin' }, ENDL = { endl: true };

/* ───────────── La máquina ───────────── */
function crearArreglo(dims, relleno) {
  const a = new Array(dims[0]);
  for (let k = 0; k < dims[0]; k++) a[k] = dims.length > 1 ? crearArreglo(dims.slice(1), relleno) : relleno;
  return a;
}
function copia(x) {
  if (Array.isArray(x)) return x.map(copia);
  const copiaCelda = c => ({ ...c, v: copia(c.v) });
  if (x instanceof ObjetoCpp) {
    const o = new ObjetoCpp(x.clase);
    for (const [n, c] of x.campos) o.campos.set(n, copiaCelda(c));
    return o;
  }
  if (x instanceof ParCpp) return new ParCpp(copiaCelda(x.primero), copiaCelda(x.segundo));
  if (x instanceof MapaCpp) {
    const m = new MapaCpp(x.tipo);
    for (const [k, p] of x.m) m.m.set(k, copia(p));
    return m;
  }
  return x;
}
function valorCero(tp) { const b = tp && tp.base; return b === 'double' ? R(0) : b === 'bool' ? false : b === 'string' ? '' : b === 'char' ? new Car('\0') : b === 'vector' ? [] : b === 'puntero' ? null : 0; }
function nombreExpr(e) {
  if (e.k === 'deref') return '*' + nombreExpr(e.a);
  if (!e) return 'esto';
  if (e.k === 'var') return e.n;
  if (e.k === 'idx') return nombreExpr(e.obj) + '[' + e.is.map(x => x.k === 'num' ? x.v : x.k === 'var' ? x.n : '…').join(', ') + ']';
  if (e.k === 'attr') return nombreExpr(e.obj) + '.' + e.n;
  return 'esto';
}
const RE_NUM = /^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/;
const MAX_TRAZA = 3000;
function claveDic(k, L) {
  if (typeof k === 'string') return 's' + k;
  if (esNum(k)) return 'n' + N(k);
  if (k === null) return 'none';
  if (Array.isArray(k) && k.tupla) return 't' + JSON.stringify(k.map(x => claveDic(x, L)));
  throw errorPy('TypeError', `Un valor de tipo ${nombreClasePy(k)} no puede ser la clave de un diccionario ni un elemento de un conjunto (TypeError).`, L, 'Usa textos, números o tuplas de valores inmutables.');
}
function nombreClasePy(x) {
  if (x instanceof IteradorPy) return x.nombre;
  if (x instanceof ObjetoPy) return x.clase.n;
  if (x instanceof Conjunto) return 'set';
  if (x instanceof ClasePy) return 'type';
  return x === null ? 'NoneType' : typeof x === 'boolean' ? 'bool' : typeof x === 'string' ? 'str' : esR(x) ? 'float' : typeof x === 'number' ? 'int' : x instanceof Dic ? 'dict' : Array.isArray(x) ? (x.tupla ? 'tuple' : 'list') : 'function';
}

class Maquina {
  constructor(prog, lang, opciones = {}) {
    this.prog = prog; this.lang = lang; this.out = []; this.eventos = []; this.pasos = 0; this.prof = 0;
    this.funcs = new Map(); this.globales = new Ambito(null); this.buf = ''; this.linea = 0;
    this.limite = opciones.limite || LIMITE_PASOS; this.traza = opciones.traza ? [] : null; this.trazaCortada = false;
    this.pila = []; this.nSalida = 0; this.borrado = 0; this.pausas = !!opciones.pausas; this.maxSalida = opciones.maxSalida || 200000; this.declarados = new Set(); this.cout = { fixed: false, prec: 6, ancho: 0, izq: false };
  }
  /* Paso a paso: una foto de la línea, las variables visibles y cuánto se había mostrado */
  marca(linea, amb) {
    if (!this.traza) return;
    if (this.traza.length >= MAX_TRAZA) { this.trazaCortada = true; return; }
    this.traza.push({ linea, vars: this.instantanea(amb), salida: this.nSalida, desde: this.borrado, pila: this.pila.slice() });
  }
  instantanea(amb) {
    const vars = [], vistos = new Set();
    const mete = (c, donde) => { if (vistos.has(c.n)) return; vistos.add(c.n); vars.push({ n: c.n, v: this.muestra(c.v), t: this.tipoCorto(c), donde }); };
    if (this.lang === 'py') {
      for (let a = amb; a; a = a.padre) for (const c of a.m.values()) mete(c, a === this.globales ? (a === amb ? '' : 'global') : 'local');
    }
    else if (this.lang === 'ps') for (const c of amb.m.values()) mete(c, '');
    else {
      let a = amb;
      while (a) {
        for (const c of a.m.values()) mete(c, a === this.globales && amb !== this.globales ? 'global' : '');
        if (a.objetoCpp) mete({ n: 'this', v: a.objetoCpp, tipo: { base: a.objetoCpp.clase.n } }, 'local');
        a = a.padre;
      }
    }
    return vars;
  }
  muestra(v, prof = 0) {
    if (prof > 2) return '…';
    if (v instanceof Puntero) return '→ ' + v.nombre;
    if (v instanceof ObjetoCpp) return v.clase.n + '{' + [...v.campos].slice(0, 30).map(([n, c]) => n + ': ' + this.muestra(c.v, prof + 1)).join(', ') + '}';
    if (v instanceof ParCpp) return '(' + this.muestra(v.primero.v, prof + 1) + ', ' + this.muestra(v.segundo.v, prof + 1) + ')';
    if (v instanceof MapaCpp) return '{' + this.paresMapa(v).slice(0, 30).map(p => this.muestra(p.primero.v, prof + 1) + ': ' + this.muestra(p.segundo.v, prof + 1)).join(', ') + '}';
    if (v instanceof IteradorMapa) return v.par ? 'iterador → ' + this.muestra(v.par, prof + 1) : 'iterador al final';
    if (v === null && this.lang === 'cpp') return 'nullptr';
    if (v instanceof ClasePy) return 'clase ' + v.n;
    if (v instanceof ObjetoPy) return v.clase.n + '{' + [...v.campos].slice(0, 30).map(([n, x]) => n + ': ' + this.muestra(x, prof + 1)).join(', ') + '}';
    if (v instanceof Conjunto) return v.m.size ? '{' + [...v.m.values()].slice(0, 30).map(x => this.muestra(x, prof + 1)).join(', ') + '}' : 'set()';
    if (v === undefined) return '?';
    if (typeof v === 'string') return this.lang === 'py' ? reprPy(v) : '"' + v + '"';
    if (v instanceof Car) return "'" + v.c + "'";
    if (Array.isArray(v)) {
      const xs = v.slice(0, 40).map(x => prof > 2 ? '…' : this.muestra(x, prof + 1)); if (v.length > 40) xs.push('…');
      return this.lang === 'cpp' ? '{' + xs.join(', ') + '}' : v.tupla ? '(' + xs.join(', ') + (v.length === 1 ? ',' : '') + ')' : '[' + xs.join(', ') + ']';
    }
    if (v instanceof Dic) return '{' + [...v.m.values()].slice(0, 30).map(([k, x]) => this.muestra(k, prof + 1) + ': ' + this.muestra(x, prof + 1)).join(', ') + (v.m.size > 30 ? ', …' : '') + '}';
    if (v && v.fn) return 'función ' + v.fn.n;
    return textoDe(v, this.lang);
  }
  tipoCorto(c) {
    if (this.lang === 'ps') return c.dims ? 'arreglo' : ({ entero: 'Entero', real: 'Real', texto: 'Caracter', logico: 'Logico' })[c.tipo] || '';
    if (this.lang === 'py') return c.v === undefined ? '' : nombreClasePy(c.v);
    const t = c.tipo; if (!t) return '';
    const nom = x => {
      if (x.base === 'puntero') return nom(x.elem) + '*';
      if (x.elem) return x.base + '<' + nom(x.elem) + (x.segundo ? ', ' + nom(x.segundo) : '') + '>';
      return x.base;
    };
    return nom(t) + (t.dims ? t.dims.map(d => `[${d}]`).join('') : '');
  }
  iterable(it, L, vivo) {
    if (typeof it === 'string') return [...it];
    if (Array.isArray(it)) return vivo ? it : it.slice();
    if (it instanceof Dic) return [...it.m.values()].map(par => par[0]);
    if (it instanceof Conjunto) return [...it.m.values()];
    if (it instanceof MapaCpp) return this.paresMapa(it);
    if (this.lang === 'py') throw errorPy('TypeError', `Un ${nombreTipo(it, 'py')} no se puede recorrer.`, L, esNum(it) ? 'Para contar hasta un número usa range(n).' : 'Usa un objeto iterable, como una lista.');
    throw new ErrorDojo(`Un ${nombreTipo(it, this.lang)} no se puede recorrer.`, L, this.lang === 'py' && esNum(it) ? 'Para contar hasta un número usa range:  for i in range(n):' : 'Se recorre un texto, una lista o un diccionario.');
  }
  cursorPy(it, L) {
    if (it instanceof IteradorPy) return it.cursor;
    const cursor = (Array.isArray(it) || typeof it === 'string' ? it : this.iterable(it, L))[Symbol.iterator]();
    return function* () { return cursor.next(); };
  }
  *listaPy(it, L) {
    const cursor = this.cursorPy(it, L), valores = [];
    for (let x = yield* cursor(); !x.done; x = yield* cursor()) { this.paso(L); valores.push(x.value); }
    return valores;
  }
  escribe(s) {
    if (!s) return;
    if (this.nSalida + s.length > this.maxSalida) throw new ErrorDojo(`El programa mostró más de ${this.maxSalida.toLocaleString('es-ES')} letras y lo detuve.`, this.linea, '¿Hay un bucle que muestra algo sin parar?', 'recursos');
    this.out.push(s); this.nSalida += s.length;
    const u = this.eventos[this.eventos.length - 1];
    if (u && u.t === 'out') u.s += s; else this.eventos.push({ t: 'out', s });
  }
  /* Borrar Pantalla: lo mostrado antes ya no se ve (la salida empieza de nuevo aquí) */
  borra() { this.borrado = this.nSalida; this.eventos.push({ t: 'borrar' }); }
  *pideLinea() { const v = yield { pide: true }; const s = v == null ? '' : String(v); this.eventos.push({ t: 'in', s }); return s; }
  paso(L) {
    if (++this.pasos > this.limite) throw new ErrorDojo(`El programa dio más de ${this.limite.toLocaleString('es-ES')} pasos y lo detuve. ¿Hay un bucle que nunca termina?`, L || this.linea, 'Revisa que dentro del bucle cambie algo que haga falsa la condición alguna vez.', 'recursos');
  }
  *correr() {
    const p = this.prog, L = this.lang;
    this.ambitoFinal = this.globales;
    for (const f of p.funcs) {
      if (this.funcs.has(f.id)) {
        const anterior = this.funcs.get(f.id);
        if (L === 'cpp' && f.id !== 'main' && !this.mismaFirmaCpp(anterior, f)) throw limitacion('sobrecarga de funciones', f.linea);
        throw new ErrorDojo(`La función «${f.n}» está escrita dos veces.`, f.linea, '', 'sintaxis');
      }
      this.funcs.set(f.id, f);
    }
    try {
      if (L === 'py') yield* this.bloque(p.cuerpo, this.globales);
      else if (L === 'ps') { this.ambitoFinal = new Ambito(null); yield* this.bloque(p.cuerpo, this.ambitoFinal); }
      else {
        yield* this.bloque(p.cuerpo, this.globales);
        const main = this.funcs.get('main');
        if (main) {
          if (main.params.length) throw limitacion('argumentos de línea de comandos en main', main.linea);
          this.ambitoFinal = new Ambito(this.globales);
          yield* this.bloque(main.cuerpo, this.ambitoFinal);
        }
      }
    } catch (c) {
      if (!(c instanceof Corte)) throw c;
      if (c.tipo === 'ret' && L === 'cpp') return;
      if (c.tipo === 'ret') throw new ErrorDojo('«return» fuera de una función.', this.linea);
      throw new ErrorDojo(c.tipo === 'break' ? '«break» fuera de un bucle.' : '«continue» fuera de un bucle.', this.linea);
    }
  }
  *bloque(stmts, amb) { for (const s of stmts) yield* this.exec(s, amb); }
  *vuelta(cuerpo, amb) {
    try { yield* this.bloque(cuerpo, amb); }
    catch (c) { if (c instanceof Corte) { if (c.tipo === 'break') return 'break'; if (c.tipo === 'cont') return 'cont'; } throw c; }
    return null;
  }
  *exec(s, amb) {
    this.paso(s.linea); this.linea = s.linea;
    if (this.traza && s.k !== 'bloque') this.marca(s.linea, amb);
    if (this.pausas && this.pasos % 25000 === 0) yield { pausa: true };
    switch (s.k) {
      case 'pass': return;
      case 'borrar':
        for (const t of s.ts) {
          const obj = yield* this.ev(t.obj, amb); const i = yield* this.ev(t.is[0], amb);
          if (obj instanceof Dic) { const k = claveDic(i, s.linea); if (!obj.m.has(k)) throw errorPy("KeyError", `La clave ${reprPy(i)} no está en el diccionario (KeyError).`, s.linea); obj.m.delete(k); }
          else if (Array.isArray(obj)) obj.splice(this.posicion(obj, i, t), 1);
          else throw new ErrorDojo('del borra un elemento de una lista o de un diccionario.', s.linea);
        }
        return;
      case 'expr': yield* this.ev(s.e, amb); return;
      case 'imprimeJava': this.escribe(textoDe(yield* this.ev(s.e, amb), 'java') + '\n'); return;
      case 'asig': {
        if (s.op === '=') { const v = yield* this.ev(s.e, amb); for (const t of s.ts) yield* this.asignar(t, v, amb, s.linea); return; }
        const t = s.ts[0]; const act = yield* this.ev(t, amb); const r = yield* this.ev(s.e, amb);
        let v;
        if (this.lang === 'py' && s.op === '+=' && Array.isArray(act)) { if (!Array.isArray(r)) throw new ErrorDojo('A una lista solo se le puede sumar otra lista.', s.linea, 'Para añadir un elemento usa .append(x).'); act.push(...r); v = act; }
        else v = this.opBin(s.op.slice(0, -1), act, r, s.linea);
        yield* this.asignar(t, v, amb, s.linea); return;
      }
      case 'escribir': {
        let txt = '';
        for (const a of s.args) {
          const v = yield* this.ev(a, amb);
          if (Array.isArray(v)) throw new ErrorDojo('No se puede escribir un arreglo entero de una vez.', s.linea, 'Recórrelo con un Para y escribe cada posición.');
          txt += textoDe(v, 'ps');
        }
        this.escribe(txt + (s.salto ? '\n' : '')); return;
      }
      case 'leer':
        for (const t of s.ts) {
          const txt = yield* this.pideLinea(); const tipo = this.tipoDestino(t, amb);
          yield* this.asignar(t, this.convierteLeidoPs(txt, tipo, t, s.linea), amb, s.linea);
        }
        return;
      case 'definir':
        for (const d of s.ns) {
          const c = amb.m.get(d.id);
          if (c && c.tipo) throw new ErrorDojo(`La variable «${d.n}» ya estaba definida.`, s.linea);
          if (c) c.tipo = s.tipo; else amb.m.set(d.id, { n: d.n, v: undefined, tipo: s.tipo });
        }
        return;
      case 'dimension':
        for (const d of s.ds) {
          const dims = [];
          for (const e of d.dims) { const x = yield* this.ev(e, amb); if (!esNum(x) || !Number.isInteger(N(x)) || N(x) < 1) throw new ErrorDojo('El tamaño de un arreglo tiene que ser un número entero mayor que 0.', s.linea); dims.push(N(x)); }
          let c = amb.m.get(d.id); if (!c) { c = { n: d.n, tipo: null }; amb.m.set(d.id, c); }
          c.v = crearArreglo(dims, undefined); c.dims = dims;
        }
        return;
      case 'si': { const c = yield* this.ev(s.c, amb); if (this.verdad(c, s.linea)) yield* this.bloque(s.a, amb); else if (s.b) yield* this.bloque(s.b, amb); return; }
      case 'bloque': yield* this.bloque(s.cuerpo, new Ambito(amb)); return;
      case 'mientras':
        for (let vuelta = 0; ; vuelta++) { this.paso(s.linea); if (vuelta) this.marca(s.linea, amb); const c = yield* this.ev(s.c, amb); if (!this.verdad(c, s.linea)) break; if ((yield* this.vuelta(s.cuerpo, amb)) === 'break') break; }
        return;
      case 'repetir':
        for (;;) {
          this.paso(s.linea); if ((yield* this.vuelta(s.cuerpo, amb)) === 'break') break;
          const c = this.verdad(yield* this.ev(s.c, amb), s.linea); if (s.hasta ? c : !c) break;
        }
        return;
      case 'para': {
        const ini = yield* this.ev(s.desde, amb), fin = yield* this.ev(s.hasta, amb);
        const pa = s.paso ? yield* this.ev(s.paso, amb) : 1;
        if (!esNum(ini) || !esNum(fin) || !esNum(pa)) throw new ErrorDojo('El Para cuenta con números: revisa el inicio, el final y el paso.', s.linea);
        const p = N(pa); if (p === 0) throw new ErrorDojo('El paso del Para no puede ser 0.', s.linea);
        let i = N(ini); const f = N(fin);
        for (let vuelta = 0; p > 0 ? i <= f : i >= f; vuelta++) {
          this.paso(s.linea); if (vuelta) this.marca(s.linea, amb); yield* this.asignar(s.v, i, amb, s.linea);
          if ((yield* this.vuelta(s.cuerpo, amb)) === 'break') break;
          i = N(yield* this.ev(s.v, amb)) + p;
        }
        return;
      }
      case 'paracada': {
        const it = yield* this.ev(s.iter, amb);
        if (this.lang === 'py') {
          const cursor = this.cursorPy(it, s.linea);
          for (let k = 0, x = yield* cursor(); !x.done; k++, x = yield* cursor()) {
            this.paso(s.linea); if (k) this.marca(s.linea, amb);
            yield* this.asignar(s.v, x.value, amb, s.linea);
            if ((yield* this.vuelta(s.cuerpo, amb)) === 'break') break;
          }
          return;
        }
        const lista = this.iterable(it, s.linea, true);
        const soloLectura = this.lang === 'cpp' && s.ref && (s.tipo.constante || this.esConstCpp(s.iter, amb));
        if (s.decl) this.declarados.add(s.v.n);
        for (let k = 0; k < lista.length; k++) {
          this.paso(s.linea); if (k) this.marca(s.linea, amb); let sc = amb;
          if (this.lang === 'cpp') {
            sc = new Ambito(amb);
            const el = lista[k];
            if (s.nombres) {
              if (!(el instanceof ParCpp)) throw new ErrorDojo('Se necesita una pareja para desestructurar dos valores.', s.linea, 'Usa un map o una colección de pair.');
              for (const [i, n] of s.nombres.entries()) {
                const c = i === 0 ? el.primero : el.segundo;
                sc.m.set(n, s.ref ? this.aliasCpp(c, n, soloLectura) : { ...c, n, v: copia(c.v), tipo: { ...c.tipo, constante: c.tipo.constante || s.tipo.constante } });
              }
            }
            else if (s.ref && Array.isArray(it)) {
              const tipo = s.tipo.base === 'auto' ? this.infiereCpp(el) : s.tipo;
              sc.m.set(s.v.id, { n: s.v.n, tipo: { ...tipo, constante: soloLectura }, get v() { return it[k]; }, set v(x) { it[k] = x; } });
            }
            else if (s.ref && it instanceof MapaCpp) sc.m.set(s.v.id, { n: s.v.n, tipo: { ...this.infiereCpp(el), constante: soloLectura }, v: el });
            else { const el = typeof it === 'string' ? new Car(lista[k]) : lista[k]; sc.m.set(s.v.id, { n: s.v.n, tipo: s.tipo, v: s.tipo.base === 'auto' ? copia(el) : this.coerce(s.tipo, copia(el), s.linea) }); }
          } else yield* this.asignar(s.v, lista[k], amb, s.linea);
          if ((yield* this.vuelta(s.cuerpo, sc)) === 'break') break;
        }
        return;
      }
      case 'paracadaps': {
        // Recorre todas las casillas del arreglo (también las de 2 dimensiones, fila a fila).
        // Como en PSeInt, cambiar la variable dentro del bucle cambia la casilla.
        const arr = yield* this.ev(s.arr, amb);
        if (!Array.isArray(arr)) throw new ErrorDojo(`«${s.arr.n}» no es un arreglo: Para Cada recorre arreglos.`, s.linea, 'Créalo antes con Dimension, por ejemplo: Dimension v[5]');
        const casillas = []; const junta = a => { for (let k = 0; k < a.length; k++) { if (Array.isArray(a[k])) junta(a[k]); else casillas.push([a, k]); } }; junta(arr);
        for (let k = 0; k < casillas.length; k++) {
          const [fila, j] = casillas[k];
          this.paso(s.linea); if (k) this.marca(s.linea, amb);
          if (fila[j] === undefined) throw new ErrorDojo(`La casilla ${k + 1} de «${s.arr.n}» todavía no tiene valor.`, s.linea, 'Dale valor a todas las casillas antes de recorrerlas.');
          yield* this.asignar(s.v, fila[j], amb, s.linea);
          const r = yield* this.vuelta(s.cuerpo, amb);
          fila[j] = yield* this.ev(s.v, amb);
          if (r === 'break') break;
        }
        return;
      }
      case 'borrapantalla': this.borra(); return;
      case 'forc': {
        const sc = new Ambito(amb);
        if (s.init) yield* this.exec(s.init, sc);
        for (let vuelta = 0; ; vuelta++) {
          this.paso(s.linea); if (vuelta) this.marca(s.linea, sc);
          if (s.c && !this.verdad(yield* this.ev(s.c, sc), s.linea)) break;
          if ((yield* this.vuelta(s.cuerpo, sc)) === 'break') break;
          if (s.upd) yield* this.ev(s.upd, sc);
        }
        return;
      }
      case 'segun': {
        const v = yield* this.ev(s.e, amb);
        if (!s.caida) {
          for (const cs of s.casos) for (const ve of cs.vals) { if (this.igual(v, yield* this.ev(ve, amb))) { yield* this.bloque(cs.cuerpo, amb); return; } }
          if (s.otro) yield* this.bloque(s.otro, amb); return;
        }
        let ini = -1;
        for (let k = 0; k < s.casos.length && ini < 0; k++) { const cs = s.casos[k]; if (cs.vals && this.igual(v, yield* this.ev(cs.vals[0], amb))) ini = k; }
        if (ini < 0) ini = s.casos.findIndex(c => !c.vals);
        if (ini < 0) return;
        const sc = new Ambito(amb);
        try { for (let k = ini; k < s.casos.length; k++) yield* this.bloque(s.casos[k].cuerpo, sc); }
        catch (c) { if (c instanceof Corte && c.tipo === 'break') return; throw c; }
        return;
      }
      case 'func':
        if (this.lang === 'py') amb.m.set(s.id, { n: s.n, v: yield* this.creaFuncionPy(s, amb) });
        else this.funcs.set(s.id, s);
        return;
      case 'clasePy': {
        const base = s.base ? yield* this.ev(s.base, amb) : null;
        if (s.base && !(base instanceof ClasePy)) throw errorPy('TypeError', 'La clase base debe ser una clase.', s.linea);
        const clase = new ClasePy(s.n, base);
        for (const f of s.cuerpo) {
          if (f.k === 'pass') continue;
          if (f.k !== 'func') throw limitacion('instrucciones en el cuerpo de una clase', f.linea, 'Este modo admite métodos y pass en ese bloque.');
          const metodo = yield* this.creaFuncionPy(f, amb);
          metodo.clase = clase; clase.metodos.set(f.id, metodo);
        }
        amb.m.set(s.n, { n: s.n, v: clase });
        return;
      }
      case 'try': yield* this.intenta(s, amb); return;
      case 'raise': {
        if (!s.e) {
          if (this.excepcionActiva) throw this.excepcionActiva;
          throw errorPy('RuntimeError', 'No hay una excepción activa para repetir con raise.', s.linea);
        }
        let x = yield* this.ev(s.e, amb);
        if (x instanceof ClasePy && x.deriva(excepcionesPy.get('BaseException'))) x = yield* this.invocaPy(x, { pos: [] }, s.linea);
        if (!(x instanceof ObjetoPy) || !x.clase.deriva(excepcionesPy.get('BaseException'))) throw errorPy('TypeError', 'raise necesita una excepción que herede de BaseException.', s.linea, 'Por ejemplo: raise ValueError("Dato inválido").');
        throw new ExcepcionPy(x.clase, x.clase.n + (x.mensaje ? ': ' + x.mensaje : ''), s.linea, '', x);
      }
      case 'ret': { const v = s.e ? yield* this.ev(s.e, amb) : this.lang === 'cpp' ? undefined : null; throw new Corte('ret', v); }
      case 'break': throw new Corte('break');
      case 'cont': throw new Corte('cont');
      case 'global': if (!amb.globalesDecl) amb.globalesDecl = new Set(); s.ns.forEach(n => amb.globalesDecl.add(n)); return;
      case 'importa': {
        for (const { n, alias } of s.ns) {
          const modulo = this.moduloPy(s.desde || n, s.linea);
          const v = s.desde ? this.atributoPy(modulo, n, s.linea, true) : modulo;
          (amb.globalesDecl?.has(alias) ? this.globales : amb).m.set(alias, { n: alias, v });
        }
        return;
      }
      case 'decl': yield* this.declarar(s, amb); return;
    }
    throw new ErrorDojo('Instrucción desconocida: ' + s.k, s.linea);
  }
  infiereCpp(v) {
    if (v?.k === 'lambdaCpp') return { base: 'lambda' };
    if (v instanceof ObjetoCpp) return { base: v.clase.n, clase: v.clase };
    if (v instanceof Puntero) return { base: 'puntero', elem: v.celda.tipo };
    if (v instanceof MapaCpp) return v.tipo;
    if (v instanceof ParCpp) return { base: 'pair', elem: v.primero.tipo, segundo: v.segundo.tipo };
    if (Array.isArray(v)) return { base: 'vector', elem: this.infiereCpp(v[0]) };
    if (v instanceof IteradorMapa) return { base: 'iterador' };
    return { base: v instanceof Real ? 'double' : typeof v === 'string' ? 'string' : typeof v === 'boolean' ? 'bool' : v instanceof Car ? 'char' : 'int' };
  }
  mismoTipoCpp(a, b) {
    return !!a && !!b && a.base === b.base && a.clase === b.clase && (!b.elem || this.mismoTipoCpp(a.elem, b.elem)) && (!b.segundo || this.mismoTipoCpp(a.segundo, b.segundo));
  }
  mismaFirmaCpp(a, b) {
    return a.params.length === b.params.length && a.params.every((p, i) => {
      const q = b.params[i];
      return p.tipoEscrito === q.tipoEscrito && p.arr === q.arr;
    });
  }
  aliasCpp(c, n, constante = false) {
    return { n, origen: c.origen || c, objeto: c.objeto, indice: c.indice, tipo: { ...c.tipo, constante: constante || c.tipo?.constante }, get v() { return c.v; }, set v(x) { c.v = x; } };
  }
  guardaCpp(c, v, L) {
    if (c.tipo?.constante) throw new ErrorDojo(`No se puede modificar «${c.n}» porque es const.`, L, 'Usa una variable modificable o devuelve un valor nuevo.');
    c.v = this.coerce(c.tipo, v, L);
  }
  leeCpp(c, L) {
    if (c.v === undefined) throw new ErrorDojo(`«${c.n}» todavía no tiene valor.`, L, 'Inicializa ese dato antes de leerlo.');
    return c.v;
  }
  *construyeCpp(tipo, args, amb, L, inicializa = true) {
    this.paso(L);
    const clase = tipo.clase;
    const o = new ObjetoCpp(clase), loc = new Ambito(this.globales);
    loc.objetoCpp = o;
    if (!clase.ctor && (args.length > clase.campos.size || (args.length && [...clase.campos.values()].some(c => !c.publico)))) throw new ErrorDojo(`No se puede inicializar ${clase.n} con esos valores.`, L, 'Revisa los campos públicos o declara un constructor.');
    let i = 0;
    for (const d of clase.campos.values()) {
      let v;
      if (!clase.ctor && i < args.length) v = this.coerce(d.tipo, args[i], L);
      else if (!clase.ctor) {
        if (d.init) v = this.coerce(d.tipo, yield* this.ev(d.init, loc), L);
        else if (d.tipo.clase) v = yield* this.construyeCpp(d.tipo, [], loc, L, inicializa);
        else if (d.tipo.base === 'map') v = new MapaCpp(d.tipo);
        else if (inicializa || ['string', 'vector'].includes(d.tipo.base)) v = valorCero(d.tipo);
      }
      o.campos.set(d.n, { n: d.n, tipo: d.tipo, v });
      i++;
    }
    if (clase.ctor) {
      this.accesoCpp(clase.ctor, clase, amb, L);
      yield* this.llamarUsuario(clase.ctor, { args: args.map(v => ({ k: 'valorCpp', v, linea: L })), linea: L }, amb, o, true);
    }
    return o;
  }
  accesoCpp(miembro, clase, amb, L) {
    if (!miembro.publico && this.contextoCpp(amb)?.objetoCpp.clase !== clase) throw new ErrorDojo(`«${miembro.n}» es privado en ${clase.n}.`, L, 'Usa un método público para acceder al estado.');
  }
  contextoCpp(amb) {
    for (let a = amb; a; a = a.padre) if (a.objetoCpp) return a;
    return null;
  }
  miembroCpp(o, n, amb, L) {
    if (o instanceof ParCpp) {
      if (n === 'first') return o.primero;
      if (n === 'second') return o.segundo;
    }
    if (o instanceof ObjetoCpp && o.campos.has(n)) {
      this.accesoCpp(o.clase.campos.get(n), o.clase, amb, L);
      return o.campos.get(n);
    }
    throw new ErrorDojo(`El objeto no tiene el campo «${n}».`, L, 'Revisa el nombre tras el punto o la flecha.');
  }
  desreferencia(p, L) {
    if (p === null) throw new ErrorDojo('No se puede desreferenciar nullptr.', L, 'Comprueba p != nullptr antes de usar *p o p->campo.');
    if (p?.iter !== undefined || p instanceof IteradorMapa) throw limitacion('desreferenciar un iterador con *', L);
    if (!(p instanceof Puntero)) throw new ErrorDojo('Solo se puede desreferenciar un puntero.', L, 'Obtén una dirección con &variable.');
    return p.celda;
  }
  claveMapa(m, x, L) {
    const v = this.coerce(m.tipo.elem, x, L);
    return [v instanceof Car ? v.c : N(v), v];
  }
  celdaMapa(m, x, L) {
    const [k, v] = this.claveMapa(m, x, L);
    if (!m.m.has(k)) {
      const tipo = m.tipo.segundo;
      const cero = tipo.base === 'map' ? new MapaCpp(tipo) : valorCero(tipo);
      m.m.set(k, new ParCpp({ n: 'first', tipo: { ...m.tipo.elem, constante: true }, v }, { n: 'second', tipo, v: cero }));
      m.orden = null;
    }
    return m.m.get(k).segundo;
  }
  paresMapa(m) {
    if (!m.orden) m.orden = [...m.m].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([, p]) => p);
    return m.orden;
  }
  *declarar(s, amb) {
    for (const d of s.ds) {
      const tipo = d.tipo;
      this.declarados.add(d.n);
      if (amb.m.has(d.id)) throw new ErrorDojo(`La variable «${d.n}» ya está declarada aquí.`, d.linea, `Para cambiar su valor no repitas el tipo: escribe solo  ${d.n} = ...;`);
      if (d.ref) {
        if (d.init && esLvalor(d.init)) {
          const c = yield* this.celdaRef(d.init, amb);
          if (this.mismoTipoCpp(c.tipo, tipo) && (tipo.constante || !c.tipo.constante)) {
            amb.m.set(d.id, this.aliasCpp(c, d.n, tipo.constante)); continue;
          }
          if (!tipo.constante) throw new ErrorDojo('Una referencia modificable necesita una variable de su mismo tipo.', d.linea);
        }
        if (!tipo.constante || !d.init) throw new ErrorDojo('Una referencia necesita una variable al declararse.', d.linea, 'Por ejemplo: int& alias = dato;');
      }
      if (d.dims) {
        const dims = [];
        for (const e of d.dims) { if (e === null) { dims.push(null); continue; } const x = yield* this.ev(e, amb); if (!esNum(x) || esR(x) || N(x) < 1) throw new ErrorDojo('El tamaño de un arreglo tiene que ser un número entero mayor que 0.', d.linea); dims.push(N(x)); }
        let ini = null;
        if (d.init) { if (d.init.k !== 'lista') throw new ErrorDojo('Un arreglo se inicia con llaves: {1, 2, 3}.', d.linea); ini = yield* this.ev(d.init, amb); }
        if (dims[0] === null) { if (!ini) throw new ErrorDojo('Si no pones el tamaño del arreglo, dale los valores: int a[] = {1, 2, 3};', d.linea); dims[0] = ini.length; }
        if (dims.some(x => x === null)) throw new ErrorDojo('Falta el tamaño del arreglo.', d.linea);
        const v = crearArreglo(dims, undefined);
        if (ini) {
          const llena = (dst, src, ds) => {
            if (src.length > ds[0]) throw new ErrorDojo('Hay más valores entre llaves que espacio en el arreglo.', d.linea);
            for (let k = 0; k < ds[0]; k++) {
              if (ds.length > 1) llena(dst[k], Array.isArray(src[k]) ? src[k] : [], ds.slice(1));
              else dst[k] = k < src.length ? this.coerce({ base: tipo.base }, src[k], d.linea) : valorCero(tipo);
            }
          };
          llena(v, ini, dims);
        }
        amb.m.set(d.id, { n: d.n, v, tipo: { ...tipo, dims } }); continue;
      }
      let v;
      if (tipo.clase) {
        const args = d.init?.k === 'lista' ? yield* this.evArgs(d.init.els, amb) : d.ctor ? yield* this.evArgs(d.ctor, amb) : [];
        v = d.init && d.init.k !== 'lista' ? this.coerce(tipo, yield* this.ev(d.init, amb), d.linea) : yield* this.construyeCpp(tipo, args, amb, d.linea, !!(d.init || d.ctor));
      } else if (tipo.base === 'vector') {
        if (d.init?.k === 'lista' && tipo.elem.clase) {
          v = [];
          for (const e of d.init.els) {
            const valor = e.k === 'lista' ? yield* this.construyeCpp(tipo.elem, yield* this.evArgs(e.els, amb), amb, e.linea) : this.coerce(tipo.elem, yield* this.ev(e, amb), e.linea);
            v.push(valor);
          }
        } else if (d.init) v = this.coerce(tipo, yield* this.ev(d.init, amb), d.linea);
        else if (d.ctor && d.ctor.length) {
          const nn = yield* this.ev(d.ctor[0], amb);
          if (!esNum(nn) || esR(nn) || N(nn) < 0) throw new ErrorDojo('El tamaño del vector tiene que ser un número entero.', d.linea);
          const rel = d.ctor[1] ? yield* this.ev(d.ctor[1], amb) : valorCero(tipo.elem);
          v = [];
          for (let k = 0; k < N(nn); k++) {
            this.paso(d.linea);
            if (!d.ctor[1] && tipo.elem.clase) v.push(yield* this.construyeCpp(tipo.elem, [], amb, d.linea));
            else v.push(this.coerce(tipo.elem, copia(rel), d.linea));
          }
        } else v = [];
      } else if (tipo.base === 'map') {
        v = d.init ? this.coerce(tipo, yield* this.ev(d.init, amb), d.linea) : new MapaCpp(tipo);
      } else if (tipo.base === 'pair') {
        v = this.coerce(tipo, d.init ? yield* this.ev(d.init, amb) : d.ctor ? yield* this.evArgs(d.ctor, amb) : [], d.linea);
      } else if (d.init) { const x = yield* this.ev(d.init, amb); v = tipo.base === 'auto' ? copia(x) : this.coerce(tipo, x, d.linea); }
      else if (d.ctor && d.ctor.length) v = this.coerce(tipo, yield* this.ev(d.ctor[0], amb), d.linea);
      else v = tipo.base === 'string' ? '' : undefined;
      let tp = tipo;
      if (tipo.base === 'auto') tp = { ...this.infiereCpp(v), constante: tipo.constante };
      amb.m.set(d.id, { n: d.n, v, tipo: tp });
    }
  }
  coerce(tipo, x, L) {
    if (this.lang === 'java' && tipo && x !== undefined) {
      if (tipo.base === 'int' ? Number.isInteger(x) : x instanceof ScannerJava) return x;
      throw new ErrorDojo(`Se esperaba un valor de tipo ${tipo.base}.`, L);
    }
    if (this.lang !== 'cpp' || !tipo || x === undefined) return x;
    if (tipo.dims && tipo.dims.length) throw new ErrorDojo('En C++ un arreglo no se puede copiar entero con «=».', L, 'Cópialo posición por posición con un for, o usa vector, que sí se puede copiar.');
    const malTexto = (pista) => new ErrorDojo(`No se puede guardar un texto en una variable ${tipo.base}.`, L, pista);
    if (tipo.clase) {
      if (!(x instanceof ObjetoCpp) || x.clase !== tipo.clase) throw new ErrorDojo(`Se esperaba un objeto de tipo ${tipo.base}.`, L);
      return copia(x);
    }
    if (Array.isArray(x) && !['vector', 'auto', 'map', 'pair'].includes(tipo.base)) throw new ErrorDojo(`No se puede guardar una lista de valores en una variable ${tipo.base}.`, L);
    switch (tipo.base) {
      case 'puntero':
        if (x !== null && (!(x instanceof Puntero) || !this.mismoTipoCpp(x.celda.tipo, tipo.elem) || (x.celda.tipo?.constante && !tipo.elem.constante))) throw new ErrorDojo('El puntero necesita una dirección de su mismo tipo o nullptr.', L, 'Usa &variable para obtener la dirección.');
        return x;
      case 'pair': {
        if (x instanceof ParCpp) x = [x.primero.v, x.segundo.v];
        if (!Array.isArray(x) || x.length > 2) throw new ErrorDojo('Un pair necesita dos valores.', L, 'Por ejemplo: pair<string,int> p{"Ana", 5};');
        return new ParCpp({ n: 'first', tipo: tipo.elem, v: this.coerce(tipo.elem, x[0] ?? valorCero(tipo.elem), L) }, { n: 'second', tipo: tipo.segundo, v: this.coerce(tipo.segundo, x[1] ?? valorCero(tipo.segundo), L) });
      }
      case 'map': {
        if (x instanceof MapaCpp) return copia(x);
        if (!Array.isArray(x)) throw new ErrorDojo('Se esperaba un map o una lista de parejas entre llaves.', L);
        const m = new MapaCpp(tipo);
        for (const par of x) {
          if (!Array.isArray(par) || par.length !== 2) throw new ErrorDojo('Cada entrada del map lleva clave y valor.', L);
          this.celdaMapa(m, par[0], L).v = this.coerce(tipo.segundo, par[1], L);
        }
        return m;
      }
      case 'int': if (typeof x === 'string') throw malTexto('Si el texto tiene un número, conviértelo con stoi(texto).'); if (!esNum(x)) throw new ErrorDojo('Se esperaba un entero.', L); return Math.trunc(N(x));
      case 'double': if (typeof x === 'string') throw malTexto('Si el texto tiene un número, conviértelo con stod(texto).'); return R(N(x));
      case 'bool': if (typeof x === 'string') throw malTexto(''); return N(x) !== 0;
      case 'char':
        if (x instanceof Car) return x;
        if (typeof x === 'string') { if (x.length === 1) return new Car(x); throw new ErrorDojo("Un char guarda un solo carácter, con comillas simples: 'a'.", L, 'Para guardar palabras usa string.'); }
        return new Car(String.fromCharCode(Math.trunc(N(x))));
      case 'string':
        if (typeof x === 'string') return x; if (x instanceof Car) return x.c;
        throw new ErrorDojo('No se puede guardar un número en un string.', L, 'Conviértelo primero con to_string(n).');
      case 'vector': if (!Array.isArray(x)) throw new ErrorDojo(`Aquí hace falta un vector y llegó un ${nombreTipo(x, 'cpp')}.`, L); return x.map(e => this.coerce(tipo.elem, copia(e), L));
    }
    return copia(x);
  }
  compruebaPs(tipo, v, L, nombre) {
    if (!tipo || v === undefined) return v;
    if (Array.isArray(v)) throw new ErrorDojo('No se puede guardar un arreglo entero en una variable.', L);
    const que = esNum(v) && typeof v !== 'boolean' ? 'el número ' + fmtPs(N(v)) : typeof v === 'string' ? 'un texto' : 'un valor lógico';
    const mal = t => new ErrorDojo(`«${nombre}» es de tipo ${t} y le quieres guardar ${que}.`, L, 'Cada variable guarda un solo tipo de dato: el que pusiste en Definir.');
    switch (tipo) {
      case 'entero':
        if (!esNum(v) || typeof v === 'boolean') throw mal('Entero');
        if (!Number.isInteger(N(v))) throw new ErrorDojo(`«${nombre}» es Entero y no puede guardar ${fmtPs(N(v))}, que tiene decimales.`, L, 'Defínela como Real, o quita los decimales con TRUNC(...) o REDON(...).');
        return N(v);
      case 'real': if (!esNum(v) || typeof v === 'boolean') throw mal('Real'); return N(v);
      case 'texto': if (typeof v !== 'string') throw mal('Caracter (texto)'); return v;
      case 'logico': if (typeof v !== 'boolean') throw mal('Logico'); return v;
    }
    return v;
  }
  convierteLeidoPs(txt, tipo, t, L) {
    const s = txt.trim(); const nom = nombreExpr(t);
    switch (tipo) {
      case 'entero': if (!/^[-+]?\d+$/.test(s)) throw new ErrorDojo(`Se esperaba un número entero para «${nom}» y se escribió «${txt}».`, L, `«${nom}» es Entero: solo acepta números sin decimales.`); return parseInt(s, 10);
      case 'real': if (!RE_NUM.test(s)) throw new ErrorDojo(`Se esperaba un número para «${nom}» y se escribió «${txt}».`, L, 'Los decimales van con punto: 2.5'); return parseFloat(s);
      case 'logico': if (/^(verdadero|v)$/i.test(s)) return true; if (/^(falso|f)$/i.test(s)) return false; throw new ErrorDojo('Se esperaba VERDADERO o FALSO.', L);
      case 'texto': return txt;
    }
    return RE_NUM.test(s) ? parseFloat(s) : txt;
  }
  /* variables */
  celda(e, amb) {
    if (this.lang === 'py') return (amb.globalesDecl?.has(e.id) ? this.globales : amb).busca(e.id);
    if (this.lang === 'ps') return amb.m.get(e.id) || null;
    for (let a = amb; a; a = a.padre) {
      if (a.m.has(e.id)) return a.m.get(e.id);
      if (a.objetoCpp?.campos.has(e.id)) return this.aliasCpp(a.objetoCpp.campos.get(e.id), e.n, a.constanteCpp);
    }
    return null;
  }
  nombresVisibles(amb) {
    const s = new Set();
    if (this.lang === 'py') { for (const c of amb.m.values()) s.add(c.n); for (const c of this.globales.m.values()) s.add(c.n); }
    else amb.todos().forEach(n => s.add(n));
    for (const f of this.funcs.values()) s.add(f.n);
    return [...s];
  }
  leerVar(e, amb) {
    const c = this.celda(e, amb), L = e.linea;
    if (c) {
      if (c.v === undefined) {
        if (this.lang === 'cpp') throw new ErrorDojo(`Usas «${e.n}» sin haberle dado un valor.`, L, `En C++ de verdad tendría basura (un número cualquiera). Dale un valor al declararla:  ${c.tipo && c.tipo.base === 'double' ? 'double' : 'int'} ${e.n} = 0;`);
        throw new ErrorDojo(`«${e.n}» está definida pero todavía no tiene valor.`, L, 'Dale un valor con «<-» o con Leer antes de usarla.');
      }
      return c.v;
    }
    if (this.lang === 'py') {
      if (excepcionesPy.has(e.id)) return excepcionesPy.get(e.id);
      if (INTEGRADAS_PY.includes(e.id)) return { integrada: e.id };
    }
    if (this.lang === 'cpp') {
      if (e.id === 'this') {
        const loc = this.contextoCpp(amb);
        if (!loc) throw new ErrorDojo('this solo se usa dentro de un método.', L);
        return new Puntero({ n: 'this', tipo: { ...this.infiereCpp(loc.objetoCpp), constante: loc.constanteCpp }, v: loc.objetoCpp }, 'this');
      }
      if (e.id === 'cout') return FLUJO_COUT; if (e.id === 'cin') return FLUJO_CIN; if (e.id === 'endl') return ENDL; if (e.id === 'M_PI') return R(Math.PI);
      if (e.id === 'fixed') return new Manip('fixed'); if (e.id === 'left') return new Manip('izq'); if (e.id === 'right') return new Manip('der');
    }
    if (this.lang === 'ps' && e.id === 'pi') return Math.PI;
    const sug = parecido(e.n, this.nombresVisibles(amb));
    if (this.lang === 'py') {
      if (['true', 'false'].includes(e.id)) throw errorPy('NameError', `Si buscabas el valor lógico, se escribe ${e.id === 'true' ? 'True' : 'False'}, con mayúscula.`, L);
      if (BUILTINS_PY_PENDIENTES.has(e.id)) throw limitacion(e.id + ' de Python', L, 'Usa Ejecutar para Python completo.');
      throw errorPy('NameError', `«${e.n}» no existe: no hay ninguna variable con ese nombre (NameError).`, L, sug ? `¿Quisiste decir «${sug}»?` : 'Dale un valor antes de usarla, o revisa cómo la escribiste (las mayúsculas cuentan). Si es un texto, va entre comillas.');
    }
    if (this.lang === 'ps') throw new ErrorDojo(`La variable «${e.n}» todavía no tiene valor.`, L, sug ? `¿Quisiste decir «${sug}»?` : 'Dale un valor con «<-» o con Leer antes de usarla. Si es un texto, va entre comillas.');
    if (e.id === 'print' || e.id === 'printf') throw new ErrorDojo('En C++ se muestra con cout.', L, 'Así:  cout << "hola" << endl;');
    throw new ErrorDojo(`La variable «${e.n}» no está declarada.`, L, this.pistaAlcance(e.n) || (sug ? `¿Quisiste decir «${sug}»?` : `Declárala antes con su tipo, por ejemplo  int ${e.n} = 0;  (si es un texto, va entre comillas dobles).`));
  }
  pistaAlcance(n) {
    return this.declarados.has(n) ? `«${n}» existía dentro de un bloque (unas llaves { } o un for) que ya terminó. Una variable solo vive dentro del bloque donde se declara: si la necesitas después, declárala antes, fuera del bloque.` : '';
  }
  tipoDestino(t, amb) {
    if (t.k === 'var') { const c = this.celda(t, amb); return c ? c.tipo : null; }
    return this.tipoElemento(t, amb);
  }
  tipoElemento(t, amb) {
    let niv = 0, e = t; while (e.k === 'idx') { niv += e.is.length; e = e.obj; }
    if (e.k !== 'var') return null; const c = this.celda(e, amb); if (!c || !c.tipo) return null;
    let tp = c.tipo; if (this.lang === 'ps') return tp;
    for (let k = 0; k < niv; k++) {
      if (tp.dims && tp.dims.length) tp = tp.dims.length > 1 ? { base: tp.base, dims: tp.dims.slice(1) } : { base: tp.base };
      else if (tp.base === 'vector') tp = tp.elem;
      else if (tp.base === 'string') tp = { base: 'char' };
      else return null;
    }
    return tp;
  }
  asignaVar(t, v, amb, L) {
    if (this.lang === 'py') {
      let dst = amb; if (amb !== this.globales && amb.globalesDecl && amb.globalesDecl.has(t.id)) dst = this.globales;
      const c = dst.m.get(t.id); if (c) c.v = v; else dst.m.set(t.id, { n: t.n, v }); return;
    }
    if (this.lang === 'ps') {
      let c = amb.m.get(t.id); if (!c) { c = { n: t.n, v: undefined, tipo: null }; amb.m.set(t.id, c); }
      if (c.dims) throw new ErrorDojo(`«${t.n}» es un arreglo: para guardar un valor di en qué posición, por ejemplo ${t.n}[1].`, L);
      c.v = this.compruebaPs(c.tipo, v, L, t.n); return;
    }
    const c = this.celda(t, amb);
    if (!c) { const sug = parecido(t.n, this.nombresVisibles(amb)); throw new ErrorDojo(`La variable «${t.n}» no está declarada.`, L, this.pistaAlcance(t.n) || (sug ? `¿Quisiste decir «${sug}»?` : `Declárala antes con su tipo, por ejemplo:  int ${t.n} = 0;`)); }
    this.guardaCpp(c, v, L);
  }
  *asignar(t, v, amb, L) {
    if (t.k === 'var') { this.asignaVar(t, v, amb, L); return; }
    if (this.lang === 'cpp' && (t.k === 'attr' || t.k === 'deref')) {
      this.guardaCpp(yield* this.celdaRef(t, amb), v, L); return;
    }
    if (this.lang === 'py' && t.k === 'attr') {
      const o = yield* this.ev(t.obj, amb);
      if (!(o instanceof ObjetoPy)) throw errorPy('AttributeError', 'Este valor no admite atributos nuevos.', L, 'Guarda el atributo en una instancia, por ejemplo self.nombre.');
      o.campos.set(t.n, v); return;
    }
    if (this.lang === 'py' && (t.k === 'tupla' || t.k === 'lista')) {
      const vals = yield* this.listaPy(v, L), estrella = t.els.findIndex(x => x.k === 'expansionPy');
      if (estrella < 0 && vals.length !== t.els.length || estrella >= 0 && vals.length < t.els.length - 1) {
        throw errorPy('ValueError', `Hay ${t.els.length} destinos a la izquierda y ${vals.length} valores a la derecha.`, L);
      }
      const extra = vals.length - t.els.length + 1;
      for (const [k, x] of t.els.entries()) {
        if (k === estrella) yield* this.asignar(x.e, vals.slice(k, k + extra), amb, L);
        else yield* this.asignar(x, vals[estrella >= 0 && k > estrella ? k + extra - 1 : k], amb, L);
      }
      return;
    }
    if (t.k === 'idx') {
      const obj = yield* this.ev(t.obj, amb); const is = []; for (const e of t.is) is.push(yield* this.ev(e, amb));
      if (this.lang === 'cpp' && this.esConstCpp(t.obj, amb)) throw new ErrorDojo('No se puede modificar un elemento de una colección const.', L);
      if (obj instanceof MapaCpp) { this.guardaCpp(this.celdaMapa(obj, is[0], L), v, L); return; }
      if (obj instanceof Dic) { obj.m.set(claveDic(is[0], L), [is[0], v]); return; }
      if (obj?.tupla) throw errorPy('TypeError', 'Una tupla no se puede modificar.', L, 'Usa una lista si necesitas cambiar posiciones.');
      if (typeof obj === 'string') {
        if (this.lang === 'cpp') { const k = this.posicion(obj, is[0], t); const ch = this.coerce({ base: 'char' }, v, L).c; yield* this.asignar(t.obj, obj.slice(0, k) + ch + obj.slice(k + 1), amb, L); return; }
        throw new ErrorDojo(this.lang === 'py' ? 'En Python no se puede cambiar una letra de un texto: los textos no se modifican.' : 'No se puede cambiar una letra así.', L, this.lang === 'py' ? 'Crea un texto nuevo, por ejemplo:  s = s[:i] + "x" + s[i+1:]' : '');
      }
      if (!Array.isArray(obj)) throw this.errorEjecucion('TypeError', `«${nombreExpr(t.obj)}» no es ${this.lang === 'py' ? 'una lista' : 'un arreglo'}: no se le puede poner [ ].`, L, this.lang === 'ps' ? 'Primero hay que crearlo con Dimension.' : '');
      let arr = obj;
      for (let d = 0; d < is.length - 1; d++) { arr = arr[this.posicion(arr, is[d], t)]; if (!Array.isArray(arr)) throw new ErrorDojo('Ese arreglo no tiene tantas dimensiones.', L); }
      const k = this.posicion(arr, is[is.length - 1], t); const tp = this.tipoElemento(t, amb);
      arr[k] = this.lang === 'cpp' ? this.coerce(tp, v, L) : this.lang === 'ps' ? this.compruebaPs(tp, v, L, nombreExpr(t)) : v;
      return;
    }
    throw new ErrorDojo('Aquí no se puede guardar un valor.', L, 'A la izquierda solo puede ir una variable o una posición de una lista.');
  }
  posicion(arr, i, t) {
    const L = t.linea, len = arr.length;
    const que = typeof arr === 'string' ? 'el texto' : this.lang === 'py' ? 'la lista' : this.lang === 'ps' ? 'el arreglo' : 'el arreglo';
    if (!esNum(i) || esR(i) || i instanceof Car) throw this.errorEjecucion('TypeError', 'La posición tiene que ser un número entero.', L, this.lang === 'py' && typeof i === 'string' ? 'Si viene de input(), conviértela con int(...).' : '');
    let k = N(i);
    if (this.lang === 'ps') {
      if (k < 1 || k > len) throw new ErrorDojo(`La posición ${k} no existe: ${que} «${nombreExpr(t.obj || t)}» va de 1 a ${len}.`, L, k === 0 ? 'En PSeInt las posiciones empiezan en 1, no en 0.' : 'Revisa el final del Para que recorre el arreglo.');
      return k - 1;
    }
    if (this.lang === 'py' && k < 0) k += len;
    if (k < 0 || k >= len) {
      if (this.lang === 'py') throw errorPy('IndexError', `La posición ${N(i)} no existe: ${que} tiene ${len} elemento(s), de la posición 0 a la ${len - 1} (IndexError).`, L, 'En Python se cuenta desde 0: la última posición es len(...) - 1.');
      throw new ErrorDojo(`La posición ${k} se sale: ${que} va de 0 a ${len - 1}.`, L, 'En C++ de verdad esto no avisa: lee basura de la memoria o el programa se cae. Revisa los límites del bucle.');
    }
    return k;
  }
  indexar(o, is, e) {
    const L = e.linea; let v = o;
    for (const i of is) {
      if (v instanceof MapaCpp) { v = this.celdaMapa(v, i, L).v; continue; }
      if (v instanceof Dic) {
        const k = claveDic(i, L);
        if (!v.m.has(k)) throw errorPy("KeyError", `La clave ${reprPy(i)} no está en el diccionario (KeyError).`, L, 'Puedes comprobarlo antes con  if clave in d:  o usar  d.get(clave, valor_por_defecto).');
        v = v.m.get(k)[1]; continue;
      }
      if (typeof v === 'string') {
        if (this.lang === 'ps') throw new ErrorDojo('En PSeInt las letras de un texto se sacan con Subcadena(texto, desde, hasta).', L);
        const k = this.posicion(v, i, e); v = this.lang === 'cpp' ? new Car(v[k]) : v[k]; continue;
      }
      if (!Array.isArray(v)) throw this.errorEjecucion('TypeError', `«${nombreExpr(e.obj)}» no es ${this.lang === 'py' ? 'una lista' : 'un arreglo'}: no se le puede poner [ ].`, L, this.lang === 'ps' ? 'Primero hay que crearlo con Dimension.' : '');
      v = v[this.posicion(v, i, e)];
    }
    if (v === undefined) throw new ErrorDojo(`${nombreExpr(e)} todavía no tiene valor.`, L, this.lang === 'cpp' ? 'En C++ de verdad tendría basura. Dale valor antes, o inicia el arreglo con llaves:  int a[5] = {0};' : 'Dale valor a esa posición antes de usarla.');
    return v;
  }
  verdad(v, L) {
    if (this.lang === 'cpp' && (v === null || v instanceof Puntero)) return v !== null;
    if (this.lang === 'py') { if (v === null || v === false || v === 0 || v === '') return false; if (v instanceof Real) return v.v !== 0; if (Array.isArray(v)) return v.length > 0; if (v instanceof Dic || v instanceof Conjunto) return v.m.size > 0; return true; }
    if (typeof v === 'boolean') return v;
    if (this.lang === 'ps') throw new ErrorDojo('La condición tiene que ser verdadera o falsa, por ejemplo  x > 5.', L, esNum(v) ? 'Para comparar se usa «=», «<», «>»… y los valores lógicos se unen con Y / O.' : '');
    if (this.lang !== 'java' && esNum(v)) return N(v) !== 0;
    throw new ErrorDojo('Aquí hace falta una condición (verdadera o falsa).', L);
  }
  igual(a, b) {
    if (a instanceof Puntero && b instanceof Puntero) return (a.celda.origen || a.celda) === (b.celda.origen || b.celda) || (a.celda.objeto && a.celda.objeto === b.celda.objeto && a.celda.indice === b.celda.indice);
    if (a instanceof IteradorMapa && b instanceof IteradorMapa) return a.mapa === b.mapa && a.par?.primero === b.par?.primero;
    if (a?.iter !== undefined && b?.iter !== undefined) return a.iter === b.iter && a.pos === b.pos;
    if (a instanceof Conjunto && b instanceof Conjunto) return a.m.size === b.m.size && [...a.m.keys()].every(k => b.m.has(k));
    if (a instanceof Car && typeof b === 'string') return a.c === b;
    if (b instanceof Car && typeof a === 'string') return a === b.c;
    if (esNum(a) && esNum(b)) return N(a) === N(b);
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, k) => this.igual(x, b[k]));
    if (a instanceof Dic && b instanceof Dic) return a.m.size === b.m.size && [...a.m].every(([k, par]) => b.m.has(k) && this.igual(par[1], b.m.get(k)[1]));
    return a === b;
  }
  *compara(op, a, b, L) {
    if (this.lang === 'java' && !(Number.isInteger(a) && Number.isInteger(b))) {
      if (!['==', '!='].includes(op) || typeof a !== 'boolean' || typeof b !== 'boolean')
        throw limitacion('la comparación de estos tipos en Java', L);
    }
    if (op === '==') return this.igual(a, b);
    if (op === '!=') return !this.igual(a, b);
    if (op === 'in' || op === 'notin') {
      let r;
      if (b instanceof Dic || b instanceof Conjunto) r = b.m.has(claveDic(a, L));
      else if (typeof b === 'string') { if (typeof a !== 'string') throw errorPy('TypeError', 'Para buscar dentro de un texto, lo que buscas también tiene que ser texto.', L); r = b.includes(a); }
      else if (Array.isArray(b)) r = b.some(x => this.igual(x, a));
      else if (b instanceof IteradorPy) {
        r = false;
        for (let x = yield* b.cursor(); !x.done; x = yield* b.cursor()) {
          if (this.igual(x.value, a)) { r = true; break; }
        }
      }
      else throw errorPy('TypeError', 'El valor a la derecha de «in» debe ser iterable.', L);
      return op === 'in' ? r : !r;
    }
    if (this.lang === 'py' && Array.isArray(a) && Array.isArray(b) && !!a.tupla === !!b.tupla) {
      for (let i = 0; i < Math.min(a.length, b.length); i++) if (!this.igual(a[i], b[i])) return yield* this.compara(op, a[i], b[i], L);
      return yield* this.compara(op, a.length, b.length, L);
    }
    let x, y;
    if (typeof a === 'string' && typeof b === 'string') { x = a; y = b; }
    else if (esNum(a) && esNum(b)) { x = N(a); y = N(b); }
    else {
      const msg = `No se puede comparar un ${nombreTipo(a, this.lang)} con un ${nombreTipo(b, this.lang)}.`;
      if (this.lang === 'py') throw errorPy('TypeError', msg, L, 'Comprueba que los valores o las claves tengan tipos compatibles.');
      throw new ErrorDojo(msg, L);
    }
    return op === '<' ? x < y : op === '>' ? x > y : op === '<=' ? x <= y : x >= y;
  }
  opBin(op, a, b, L) {
    const lang = this.lang;
    const error = (msg, pista) => lang === 'py' ? errorPy('TypeError', msg, L, pista) : new ErrorDojo(msg, L, pista);
    if (a instanceof Conjunto && b instanceof Conjunto && ['|', '&', '-', '^'].includes(op)) {
      const valores = [];
      for (const [k, v] of a.m) {
        this.paso(L);
        if (op === '|' || b.m.has(k) === (op === '&')) valores.push(v);
      }
      if (op === '|' || op === '^') for (const [k, v] of b.m) { this.paso(L); if (!a.m.has(k)) valores.push(v); }
      return new Conjunto(valores, L);
    }
    if (op === '+') {
      if (typeof a === 'string' || typeof b === 'string') {
        if (typeof a === 'string' && typeof b === 'string') return a + b;
        if (lang === 'java') {
          if (a instanceof ScannerJava || b instanceof ScannerJava) throw limitacion('convertir Scanner a texto', L);
          return textoDe(a, lang) + textoDe(b, lang);
        }
        if (lang === 'cpp' && typeof a === 'string' && b instanceof Car) return a + b.c;
        if (lang === 'cpp' && a instanceof Car && typeof b === 'string') return a.c + b;
        const pista = lang === 'py' ? 'Convierte el número a texto con str(n), o usa una f-string: f"Tengo {n} años". Si el texto viene de input(), conviértelo con int(...).'
          : lang === 'ps' ? 'Para mostrar texto y números juntos usa comas:  Escribir "Tengo ", n, " años"'
          : 'Usa to_string(n), o encadena con <<:  cout << "Tengo " << n;';
        throw error(`No se puede sumar un ${nombreTipo(a, lang)} con un ${nombreTipo(b, lang)}.`, pista);
      }
      if (lang === 'py' && Array.isArray(a) && Array.isArray(b)) return a.concat(b);
    }
    if (op === '*' && lang === 'py') {
      if (typeof a === 'string' && typeof b === 'number') return a.repeat(Math.max(0, b));
      if (typeof b === 'string' && typeof a === 'number') return b.repeat(Math.max(0, a));
      if (Array.isArray(a) && typeof b === 'number') { let r = []; for (let k = 0; k < b; k++) r = r.concat(a); return r; }
    }
    if (!esNum(a) || !esNum(b)) {
      if (lang === 'py' && (typeof a === 'string' || typeof b === 'string')) throw error(`No se puede usar «${op}» con un texto y un número.`, 'Si el texto viene de input(), conviértelo antes con int(...) o float(...).');
      throw error(`No se puede usar «${op}» con un ${nombreTipo(a, lang)} y un ${nombreTipo(b, lang)}.`);
    }
    if (lang === 'java' && !(Number.isInteger(a) && Number.isInteger(b)))
      throw error(`«${op}» requiere dos enteros en esta prueba de Java.`);
    const real = esR(a) || esR(b), x = N(a), y = N(b);
    const num = v => lang === 'java' ? v | 0 : lang === 'ps' ? v : real ? R(v) : v;
    const div0 = () => this.errorEjecucion('ZeroDivisionError', 'División entre cero.', L, 'Revisa que el divisor no valga 0.');
    switch (op) {
      case '+': return num(x + y);
      case '-': return num(x - y);
      case '*': return lang === 'java' ? Math.imul(x, y) : num(x * y);
      case '/': if (y === 0) throw div0(); if (lang === 'ps') return x / y; if (lang === 'py') return R(x / y); return real ? R(x / y) : num(Math.trunc(x / y));
      case '//': if (y === 0) throw div0(); return num(Math.floor(x / y));
      case '%':
        if (y === 0) throw div0();
        if (lang === 'py') return num(x - y * Math.floor(x / y));
        if (lang === 'cpp' && real) throw new ErrorDojo('En C++ «%» solo funciona con números enteros.', L, 'Para decimales existe fmod(a, b).');
        return x % y;
      case '**': { if (lang === 'py' && x === 0 && y < 0) throw div0(); const r = Math.pow(x, y); return lang === 'py' ? ((!real && y >= 0) ? r : R(r)) : r; }
    }
    throw new ErrorDojo('Operador desconocido: ' + op, L);
  }
  *evArgs(args, amb) { const r = []; for (const a of args) r.push(yield* this.ev(a, amb)); return r; }
  *elementosPy(els, amb) {
    const valores = [];
    for (const x of els) {
      if (x.k !== 'expansionPy') valores.push(yield* this.ev(x, amb));
      else {
        const cursor = this.cursorPy(yield* this.ev(x.e, amb), x.linea);
        for (let v = yield* cursor(); !v.done; v = yield* cursor()) { this.paso(x.linea); valores.push(v.value); }
      }
    }
    return valores;
  }
  errorEjecucion(tipo, msg, L, pista) { return this.lang === 'py' ? errorPy(tipo, msg, L, pista) : new ErrorDojo(msg, L, pista); }
  *ev(e, amb) {
    switch (e.k) {
      case 'num': return (e.real && this.lang !== 'ps') ? R(e.v) : e.v;
      case 'str': return e.v;
      case 'chr': return new Car(e.v);
      case 'bool': return e.v;
      case 'none': return null;
      case 'valorCpp': return e.v;
      case 'scannerJava': return new ScannerJava();
      case 'nextIntJava': {
        const scanner = yield* this.ev(e.obj, amb);
        if (!(scanner instanceof ScannerJava)) throw new ErrorDojo('nextInt() necesita un Scanner.', e.linea);
        const dato = yield* this.tokenCin();
        const n = Number(dato);
        if (!/^[+-]?[0-9]+$/.test(dato) || n < -2147483648 || n > 2147483647)
          throw new ErrorDojo('Scanner.nextInt() esperaba un número entero de 32 bits.', e.linea);
        return n | 0;
      }
      case 'lambdaCpp': return e;
      case 'direccion':
        if (!esLvalor(e.a)) throw new ErrorDojo('«&» necesita una variable, un campo o una posición.', e.linea, 'Por ejemplo: int* p = &x;');
        return new Puntero(yield* this.celdaRef(e.a, amb), nombreExpr(e.a));
      case 'deref': {
        const c = yield* this.celdaRef(e, amb);
        return this.leeCpp(c, e.linea);
      }
      case 'var': return this.leerVar(e, amb);
      case 'fstr': {
        let s = '';
        for (const p of e.partes) { if (typeof p === 'string') s += p; else { const v = yield* this.ev(p.e, amb); s += p.fmt ? formatoPy(v, p.fmt, e.linea) : yield* this.textoPy(v, e.linea); } }
        return s;
      }
      case 'lista': case 'tupla': {
        const a = yield* this.elementosPy(e.els, amb);
        return e.k === 'tupla' ? tuplaPy(a) : a;
      }
      case 'dic': {
        const d = new Dic();
        for (const [ke, ve] of e.pares) {
          if (ke) {
            const k = yield* this.ev(ke, amb);
            d.m.set(claveDic(k, e.linea), [k, yield* this.ev(ve, amb)]);
          } else {
            const origen = yield* this.ev(ve, amb);
            if (!(origen instanceof Dic)) throw errorPy('TypeError', 'Después de ** va un diccionario.', ve.linea);
            for (const [clave, par] of origen.m) d.m.set(clave, par);
          }
        }
        return d;
      }
      case 'compr': {
        const lista = yield* this.listaPy(yield* this.ev(e.iter, amb), e.linea); const r = [];
        const loc = new Ambito(amb);
        for (const x of lista) { this.paso(e.linea); yield* this.asignar(e.v, x, loc, e.linea); if (e.cond && !this.verdad(yield* this.ev(e.cond, loc), e.linea)) continue; r.push(yield* this.ev(e.e, loc)); }
        return r;
      }
      case 'idx': {
        const o = yield* this.ev(e.obj, amb);
        if (o instanceof MapaCpp && this.esConstCpp(e.obj, amb)) throw new ErrorDojo('«[]» puede insertar claves y no se usa en un map const.', e.linea, 'Consulta con find o count.');
        const is = yield* this.evArgs(e.is, amb); return this.indexar(o, is, e);
      }
      case 'corte': {
        const o = yield* this.ev(e.obj, amb);
        if (typeof o !== 'string' && !Array.isArray(o)) throw new ErrorDojo('Solo se pueden cortar textos y listas.', e.linea);
        const len = o.length; const st = e.s ? N(yield* this.ev(e.s, amb)) : 1;
        if (st === 0) throw errorPy('ValueError', 'El paso de un corte no puede ser 0.', e.linea);
        let a = e.a ? N(yield* this.ev(e.a, amb)) : (st > 0 ? 0 : len - 1);
        let b = e.b ? N(yield* this.ev(e.b, amb)) : (st > 0 ? len : -len - 1);
        if (a < 0) a += len; if (b < 0) b += len;
        const lim = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
        if (st > 0) { a = lim(a, 0, len); b = lim(b, 0, len); } else { a = lim(a, -1, len - 1); b = lim(b, -1, len - 1); }
        const r = []; if (st > 0) for (let k = a; k < b; k += st) r.push(o[k]); else for (let k = a; k > b; k += st) r.push(o[k]);
        return typeof o === 'string' ? r.join('') : r;
      }
      case 'bin': { const a = yield* this.ev(e.a, amb); const b = yield* this.ev(e.b, amb); return this.opBin(e.op, a, b, e.linea); }
      case 'log': {
        const a = yield* this.ev(e.a, amb);
        if (this.lang === 'py') { const va = this.verdad(a); if (e.op === 'y') return va ? yield* this.ev(e.b, amb) : a; return va ? a : yield* this.ev(e.b, amb); }
        const va = this.verdad(a, e.linea);
        if (e.op === 'y' && !va) return false; if (e.op === 'o' && va) return true;
        return this.verdad(yield* this.ev(e.b, amb), e.linea);
      }
      case 'cmp': {
        let a = yield* this.ev(e.es[0], amb);
        for (let k = 0; k < e.ops.length; k++) { const b = yield* this.ev(e.es[k + 1], amb); if (!(yield* this.compara(e.ops[k], a, b, e.linea))) return false; a = b; }
        return true;
      }
      case 'un': {
        const a = yield* this.ev(e.a, amb);
        if (e.op === 'no') return !this.verdad(a, e.linea);
        if (this.lang === 'java' && Number.isInteger(a)) return e.op === '-' ? (-a | 0) : a;
        if (!esNum(a) || this.lang === 'java') throw this.errorEjecucion('TypeError', `No se puede poner «${e.op}» delante de un ${nombreTipo(a, this.lang)}.`, e.linea);
        if (e.op === '-') return esR(a) ? R(-a.v) : -N(a);
        return esR(a) ? a : N(a);
      }
      case 'tern': return this.verdad(yield* this.ev(e.c, amb), e.linea) ? yield* this.ev(e.a, amb) : yield* this.ev(e.b, amb);
      case 'call': return yield* this.llamar(e, amb);
      case 'met': return yield* this.metodo(e, amb);
      case 'attr': return yield* this.atributo(e, amb);
      case 'conjunto': return new Conjunto(yield* this.elementosPy(e.els, amb), e.linea);
      case 'lambdaPy': return yield* this.creaFuncionPy(e, amb);
      case 'invocaPy': return yield* this.invocaPy(yield* this.ev(e.f, amb), yield* this.argumentosPy(e, amb), e.linea);
      case 'asigx': {
        let v;
        if (e.op === '=') v = yield* this.ev(e.e, amb);
        else { const act = yield* this.ev(e.t, amb); const r = yield* this.ev(e.e, amb); v = this.opBin(e.op.slice(0, -1), act, r, e.linea); }
        yield* this.asignar(e.t, v, amb, e.linea); return yield* this.ev(e.t, amb);
      }
      case 'inc': {
        const old = yield* this.ev(e.t, amb);
        if (old?.iter !== undefined || old instanceof IteradorMapa || old instanceof Puntero) throw limitacion('incremento o decremento de punteros e iteradores', e.linea);
        if (!esNum(old)) throw new ErrorDojo(`«${e.op}» solo funciona con números.`, e.linea);
        yield* this.asignar(e.t, this.opBin(e.op === '++' ? '+' : '-', old, 1, e.linea), amb, e.linea);
        return e.pre ? yield* this.ev(e.t, amb) : old;
      }
      case 'cast': return this.coerce(e.tipo, yield* this.ev(e.e, amb), e.linea);
      case 'flujo': return yield* this.flujo(e, amb);
    }
    throw new ErrorDojo('Expresión desconocida en el motor del Dojo: ' + e.k, e.linea, '', 'interno');
  }
  /* entrada y salida de C++ */
  *flujo(e, amb) {
    const izq = yield* this.ev(e.a, amb);
    if (izq === FLUJO_COUT) {
      if (e.op !== '<<') throw new ErrorDojo('Con cout se usa «<<»: las flechas apuntan hacia cout.', e.linea, 'Así:  cout << "hola";   («>>» es para cin).');
      const v = yield* this.ev(e.b, amb);
      if (v instanceof Manip) {
        if (v.tipo === 'fixed') this.cout.fixed = true; else if (v.tipo === 'prec') this.cout.prec = v.n;
        else if (v.tipo === 'ancho') this.cout.ancho = v.n; else this.cout.izq = v.tipo === 'izq';
        return FLUJO_COUT;
      }
      if (v === ENDL) this.escribe('\n');
      else if (v === FLUJO_CIN || v === FLUJO_COUT) throw new ErrorDojo('No se puede mandar cin o cout a cout.', e.linea);
      else if (Array.isArray(v)) throw new ErrorDojo('cout no puede mostrar un arreglo o un vector entero.', e.linea, 'Recórrelo con un for y muestra cada elemento.');
      else {
        let txt = v instanceof Real ? (this.cout.fixed ? v.v.toFixed(this.cout.prec) : fmtG(v.v, this.cout.prec)) : textoDe(v, 'cpp');
        if (this.cout.ancho > txt.length) txt = this.cout.izq ? txt.padEnd(this.cout.ancho) : txt.padStart(this.cout.ancho);
        this.cout.ancho = 0; this.escribe(txt);
      }
      return FLUJO_COUT;
    }
    if (izq === FLUJO_CIN) {
      if (e.op !== '>>') throw new ErrorDojo('Con cin se usa «>>»: las flechas apuntan hacia la variable.', e.linea, 'Así:  cin >> edad;   («<<» es para cout).');
      if (e.b.k === 'var' && e.b.id === 'ws' && !this.celda(e.b, amb)) {
        yield* this.espaciosCin(); return FLUJO_CIN;
      }
      if (!esLvalor(e.b)) throw new ErrorDojo('cin guarda lo que escribe el usuario en una variable.', e.linea, 'Así:  cin >> edad;');
      const tp = this.tipoDestino(e.b, amb);
      const tok = yield* this.tokenCin(tp);
      yield* this.asignar(e.b, this.convierteCin(tok, tp, e), amb, e.linea);
      return FLUJO_CIN;
    }
    if (izq === ENDL) throw new ErrorDojo('endl va al final, después de cout << ...', e.linea);
    const der = yield* this.ev(e.b, amb);
    if (!esNum(izq) || !esNum(der) || esR(izq) || esR(der)) throw new ErrorDojo(`«${e.op}» se usa con cout y cin.`, e.linea, '¿Falta escribir  cout <<  al principio?');
    return e.op === '<<' ? (N(izq) << N(der)) : (N(izq) >> N(der));
  }
  *tokenCin(tp) {
    for (;;) {
      const k = this.buf.search(/\S/);
      if (k >= 0) {
        if (tp && tp.base === 'char') { const ch = this.buf[k]; this.buf = this.buf.slice(k + 1); return ch; }
        const m = /^\S+/.exec(this.buf.slice(k)); this.buf = this.buf.slice(k + m[0].length); return m[0];
      }
      this.buf = (yield* this.pideLinea()) + '\n';
    }
  }
  *espaciosCin() {
    while (!/\S/.test(this.buf)) this.buf = (yield* this.pideLinea()) + '\n';
    this.buf = this.buf.replace(/^\s+/, '');
  }
  *lineaCin() {
    if (this.buf === '') this.buf = (yield* this.pideLinea()) + '\n';
    const k = this.buf.indexOf('\n'); const s = this.buf.slice(0, k); this.buf = this.buf.slice(k + 1); return s;
  }
  convierteCin(tok, tp, e) {
    const b = tp ? tp.base : null, L = e.linea, nom = nombreExpr(e.b);
    if (b === 'int') { if (!/^[-+]?\d+$/.test(tok)) throw new ErrorDojo(`cin esperaba un número entero para «${nom}» y llegó «${tok}».`, L, 'Introduce un entero. En C++ compilado conviene comprobar el estado de cin después de leer.'); return parseInt(tok, 10); }
    if (b === 'double') { if (!RE_NUM.test(tok)) throw new ErrorDojo(`cin esperaba un número para «${nom}» y llegó «${tok}».`, L, 'Los decimales van con punto: 2.5'); return R(parseFloat(tok)); }
    if (b === 'bool') { if (tok === '1' || tok === '0') return tok === '1'; throw new ErrorDojo('cin lee un bool como 1 o 0.', L); }
    if (b === 'char') return new Car(tok[0]);
    return tok;
  }
  *atributo(e, amb) {
    if (this.lang === 'py') return this.atributoPy(yield* this.ev(e.obj, amb), e.n, e.linea);
    if (this.lang === 'cpp') return this.leeCpp(yield* this.celdaRef(e, amb), e.linea);
    throw new ErrorDojo(`No conozco «${nombreExpr(e)}».`, e.linea, `Si es una función o un método, lleva paréntesis:  ${nombreExpr(e)}()`);
  }
  moduloPy(n, L) {
    if (n === 'math' || n === 'random') return { modulo: n };
    if (ESTANDAR_PY.has(n.split('.')[0])) throw limitacion('import ' + n, L, 'El modo paso a paso solo trae partes de math y random. Usa Ejecutar para Python completo.');
    throw errorPy('ModuleNotFoundError', 'ModuleNotFoundError: no se encontró el módulo «' + n + '».', L, 'Revisa el nombre. Para módulos de un proyecto usa Python completo.');
  }
  atributoPy(o, n, L, importando = false) {
    if (o?.modulo) {
      if (o.modulo === 'math' && Object.hasOwn(CONSTANTES_MATH_PY, n)) return CONSTANTES_MATH_PY[n];
      if (Object.hasOwn(o.modulo === 'math' ? MATH_PY : RANDOM_PY, n)) return { modulo: o.modulo, miembro: n };
      if ((o.modulo === 'math' ? LIMITES_MATH_PY : LIMITES_RANDOM_PY).has(n)) throw limitacion(o.modulo + '.' + n, L, 'Usa Ejecutar para Python completo.');
      throw errorPy(importando ? 'ImportError' : 'AttributeError', 'El módulo «' + o.modulo + '» no tiene «' + n + '».', L);
    }
    const objeto = o?.receptorSuper || o;
    if (o instanceof ObjetoPy && o.campos.has(n)) return o.campos.get(n);
    const metodo = (o?.receptorSuper ? o.base : o?.clase || o)?.busca?.(n);
    if (metodo) return o instanceof ClasePy ? metodo : { ...metodo, receptor: objeto };
    throw errorPy('AttributeError', `El objeto no tiene el atributo «${n}».`, L, 'Revisa el nombre y si asignaste el atributo dentro de __init__.');
  }
  *intenta(s, amb) {
    try {
      let normal = false;
      try { yield* this.bloque(s.cuerpo, amb); normal = true; }
      catch (e) {
        if (!(e instanceof ExcepcionPy)) throw e;
        for (const c of s.capturas) {
          if (c.tipo) {
            const t = yield* this.ev(c.tipo, amb), tipos = t?.tupla ? t : [t];
            if (tipos.some(x => !(x instanceof ClasePy) || !x.deriva(excepcionesPy.get('BaseException')))) throw errorPy('TypeError', 'except necesita una clase de excepción.', c.linea);
            if (!tipos.some(x => e.clase.deriva(x))) continue;
          }
          const anterior = this.excepcionActiva;
          this.excepcionActiva = e;
          if (c.n) this.asignaVar({ id: c.n, n: c.n }, e.objeto, amb, c.linea);
          try { this.marca(c.linea, amb); yield* this.bloque(c.cuerpo, amb); }
          finally { if (c.n) (amb.globalesDecl?.has(c.n) ? this.globales : amb).m.delete(c.n); this.excepcionActiva = anterior; }
          return;
        }
        throw e;
      }
      if (normal && s.normal) yield* this.bloque(s.normal, amb);
    } finally {
      if (s.final) yield* this.bloque(s.final, amb);
    }
  }
  *creaFuncionPy(fn, amb) {
    const defaults = new Map();
    for (const p of fn.params) if (p.def) defaults.set(p.id, yield* this.ev(p.def, amb));
    return { fn, amb, defaults };
  }
  *argumentosPy(e, amb) {
    const pos = [], kw = Object.create(null);
    const agrega = (k, v) => {
      if (typeof k !== 'string') throw errorPy('TypeError', 'Los nombres de los argumentos deben ser textos.', e.linea);
      if (Object.hasOwn(kw, k)) throw errorPy('TypeError', 'El argumento «' + k + '» recibió dos valores.', e.linea);
      kw[k] = v;
    };
    for (const arg of e.orden) {
      const v = yield* this.ev(arg.e, amb);
      if (arg.modo === 'posicion') pos.push(v);
      else if (arg.modo === '*') {
        const cursor = this.cursorPy(v, e.linea);
        for (let x = yield* cursor(); !x.done; x = yield* cursor()) { this.paso(e.linea); pos.push(x.value); }
      } else if (arg.modo === '**') {
        if (!(v instanceof Dic)) throw errorPy('TypeError', 'Después de ** va un diccionario.', e.linea);
        for (const [k, valor] of v.m.values()) agrega(k, valor);
      } else agrega(arg.n, v);
    }
    return { pos, kw };
  }
  *invocaPy(f, { pos, kw = {} }, L) {
    this.paso(L);
    if (f?.initExcepcion) {
      if (Object.keys(kw).length) throw errorPy('TypeError', 'La excepción recibe argumentos por posición.', L);
      const args = tuplaPy(pos);
      f.receptor.campos.set('args', args);
      f.receptor.mensaje = !args.length ? '' : args.length === 1 ? yield* this.textoPy(args[0], L) : textoDe(args, 'py');
      return null;
    }
    if (f instanceof ClasePy) {
      const o = new ObjetoPy(f), init = f.busca('__init__');
      if (init) {
        const resultado = yield* this.invocaPy({ ...init, receptor: o }, { pos, kw }, L);
        if (resultado !== null) throw errorPy('TypeError', '__init__ debe terminar sin devolver un valor.', L);
      } else if (pos.length || Object.keys(kw).length) throw errorPy('TypeError', `«${f.n}» no recibe argumentos.`, L);
      return o;
    }
    if (f?.integrada) return yield* this.builtinPy(f.integrada, pos, kw, L);
    if (f?.miembro) {
      if (Object.keys(kw).length) throw limitacion('argumentos por nombre de ' + f.modulo + '.' + f.miembro, L);
      if (f.modulo === 'math') return this.mathPy(f.miembro, pos, L);
      return RANDOM_PY[f.miembro](pos, L);
    }
    if (!f?.fn) throw errorPy('TypeError', 'Este valor no se puede llamar como función.', L, 'Pasa una función, por ejemplo key=lambda x: x.');
    const { fn } = f, loc = new Ambito(f.amb);
    const args = f.receptor ? [f.receptor, ...pos] : pos;
    const pista = f.receptor ? 'El primer parámetro del método recibe la instancia. Se suele llamar self.' : `Parámetros de ${fn.n}: ${fn.params.map(p => p.n).join(', ')}.`;
    const mal = msg => errorPy('TypeError', `«${fn.n}»: ${msg}`, L, pista);
    const opciones = new Dic(), pendientes = new Set(Object.keys(kw));
    let i = 0;
    for (const p of fn.params) {
      if (p.modo === 'opciones') { loc.m.set(p.id, { n: p.n, v: opciones }); continue; }
      if (p.modo === 'resto') { loc.m.set(p.id, { n: p.n, v: tuplaPy(args.slice(i)) }); i = args.length; continue; }
      const porNombre = Object.hasOwn(kw, p.id);
      const porPosicion = p.modo !== 'nombre' && i < args.length;
      if (porPosicion && porNombre) throw mal(`«${p.n}» recibió dos valores.`);
      if (!porPosicion && !porNombre && !f.defaults.has(p.id)) throw mal(`falta el argumento «${p.n}».`);
      pendientes.delete(p.id);
      loc.m.set(p.id, { n: p.n, v: porPosicion ? args[i++] : porNombre ? kw[p.id] : f.defaults.get(p.id) });
    }
    if (i < args.length) throw mal('recibió demasiados argumentos.');
    for (const k of pendientes) {
      if (!fn.params.some(p => p.modo === 'opciones')) throw mal(`no existe el parámetro «${k}».`);
      opciones.m.set(claveDic(k, L), [k, kw[k]]);
    }
    if (++this.prof > 150) { this.prof--; throw new ErrorDojo('Demasiadas llamadas una dentro de otra.', L, 'Revisa el caso base o reduce la profundidad de la recursión.', 'recursos'); }
    if (f.clase && args[0] instanceof ObjetoPy) loc.contextoMetodo = { receptorSuper: args[0], base: f.clase.base };
    this.pila.push(fn.n);
    try {
      if (fn.e) { this.marca(fn.linea, loc); return yield* this.ev(fn.e, loc); }
      yield* this.bloque(fn.cuerpo, loc); return null;
    } catch (c) {
      if (c instanceof Corte) {
        if (c.tipo === 'ret') return c.valor;
        throw new ErrorDojo(`«${c.tipo === 'break' ? 'break' : 'continue'}» fuera de un bucle.`, this.linea);
      }
      throw c;
    } finally { this.prof--; this.pila.pop(); }
  }
  *textoPy(v, L) {
    if (v instanceof ObjetoPy) {
      const f = v.clase.busca('__str__');
      if (f) {
        const x = yield* this.invocaPy({ ...f, receptor: v }, { pos: [] }, L);
        if (typeof x !== 'string') throw errorPy('TypeError', '__str__ debe devolver un texto.', L, 'Devuelve un string con return.');
        return x;
      }
      return v.clase.deriva(excepcionesPy.get('BaseException')) ? v.mensaje || '' : this.muestra(v);
    }
    return textoDe(v, 'py');
  }
  /* llamadas */
  *llamar(e, amb) {
    if (this.lang === 'py') {
      if (e.id === 'super' && !this.celda({ id: e.id }, amb)) {
        if (e.orden.length) throw limitacion('super con argumentos', e.linea);
        if (!amb.contextoMetodo) throw errorPy('RuntimeError', 'Usa super() sin argumentos dentro de un método de instancia.', e.linea);
        return amb.contextoMetodo;
      }
      if (this.celda(e, amb) || excepcionesPy.has(e.id)) return yield* this.invocaPy(this.leerVar({ ...e, n: e.f }, amb), yield* this.argumentosPy(e, amb), e.linea);
      return yield* this.integradaPy(e, amb);
    }
    const f = this.funcs.get(e.id);
    if (this.lang === 'cpp') {
      const lambda = this.celda(e, amb)?.v;
      if (lambda?.k === 'lambdaCpp') return yield* this.llamarUsuario(lambda, e, amb);
      const ctx = this.contextoCpp(amb), m = ctx?.objetoCpp.clase.metodos.get(e.id);
      if (m) {
        if (ctx.constanteCpp && !m.constante) throw new ErrorDojo('Un método const solo puede llamar a otros métodos const de la instancia.', e.linea);
        return yield* this.llamarUsuario(m, e, amb, ctx.objetoCpp);
      }
      if (e.clase) return yield* this.construyeCpp({ base: e.id, clase: e.clase }, yield* this.evArgs(e.args, amb), amb, e.linea);
    }
    if (f && f.id !== 'main') return yield* this.llamarUsuario(f, e, amb);
    if (this.lang === 'ps') return this.integradaPs(e, yield* this.evArgs(e.args, amb));
    return yield* this.integradaCpp(e, amb);
  }
  *llamarUsuario(f, e, amb, objeto = null, constructor = false) {
    const L = e.linea, lang = this.lang, n = e.args.length;
    const minimo = f.params.filter(p => !p.def).length;
    if (n > f.params.length || n < minimo) throw new ErrorDojo(`«${f.n}» espera ${f.params.length} dato(s) entre paréntesis y le diste ${n}.`, L, `Así la escribiste:  ${f.n}(${f.params.map(p => p.n).join(', ')})`);
    if (++this.prof > 150) { this.prof--; throw new ErrorDojo('Demasiadas llamadas una dentro de otra.', L, 'Revisa el caso base o reduce la profundidad de la recursión.', 'recursos'); }
    this.pila.push(f.n);
    try {
      const loc = new Ambito(lang === 'cpp' ? this.globales : null);
      if (objeto) { loc.objetoCpp = objeto; loc.constanteCpp = f.constante; }
      for (let k = 0; k < f.params.length; k++) {
        const p = f.params[k], a = e.args[k];
        if (a === undefined) { loc.m.set(p.id, { n: p.n, v: yield* this.ev(p.def, this.globales) }); continue; }
        if (p.ref) {
          if (lang === 'cpp') {
            if (esLvalor(a)) {
              const c = yield* this.celdaRef(a, amb, p);
              if (this.mismoTipoCpp(c.tipo, p.tipo) && (!c.tipo.constante || p.tipo.constante)) {
                loc.m.set(p.id, this.aliasCpp(c, p.n, p.tipo.constante)); continue;
              }
              if (!p.tipo.constante) throw new ErrorDojo(`La referencia «${p.n}» necesita una variable modificable de su mismo tipo.`, L);
              loc.m.set(p.id, { n: p.n, tipo: p.tipo, v: this.coerce(p.tipo, c.v, L) }); continue;
            }
            if (p.tipo.constante) {
              loc.m.set(p.id, { n: p.n, tipo: p.tipo, v: this.coerce(p.tipo, yield* this.ev(a, amb), L) }); continue;
            }
          }
          if (!esLvalor(a)) throw new ErrorDojo(`El parámetro «${p.n}» es por referencia: hay que pasarle una variable, no un valor suelto.`, L);
          loc.m.set(p.id, yield* this.celdaRef(a, amb, p)); continue;
        }
        let v = yield* this.ev(a, amb);
        let tipo = null, dims;
        if (lang === 'cpp') { if (p.arr) { if (!Array.isArray(v)) throw new ErrorDojo(`«${p.n}» espera un arreglo.`, L); tipo = { base: p.tipo.base, dims: [v.length] }; } else { v = this.coerce(p.tipo, v, L); tipo = p.tipo; } }
        if (lang === 'ps' && Array.isArray(v)) dims = [v.length];
        loc.m.set(p.id, { n: p.n, v, tipo, dims });
      }
      if (constructor) {
        const iniciales = new Map(f.iniciales.map(d => [d.n, d.e]));
        if (iniciales.size !== f.iniciales.length || [...iniciales.keys()].some(n => !objeto.campos.has(n))) throw new ErrorDojo('La lista de inicialización contiene un campo repetido o desconocido.', f.linea);
        for (const [n, c] of objeto.campos) {
          const init = iniciales.get(n) || objeto.clase.campos.get(n).init;
          if (init) c.v = this.coerce(c.tipo, yield* this.ev(init, loc), f.linea);
          else if (c.tipo.base === 'string' || c.tipo.base === 'vector') c.v = valorCero(c.tipo);
          else if (c.tipo.base === 'map') c.v = new MapaCpp(c.tipo);
        }
      }
      if (lang === 'ps' && f.ret && !loc.m.has(f.ret.id)) loc.m.set(f.ret.id, { n: f.ret.n, v: undefined, tipo: null });
      let res;
      try { yield* this.bloque(f.cuerpo, loc); }
      catch (c) {
        if (!(c instanceof Corte)) throw c;
        if (c.tipo !== 'ret') throw new ErrorDojo(`«${c.tipo === 'break' ? 'break' : 'continue'}» fuera de un bucle.`, this.linea);
        res = c.valor;
      }
      if (lang === 'ps') {
        if (!f.ret) return null;
        const c = loc.m.get(f.ret.id);
        if (c.v === undefined) throw new ErrorDojo(`La función «${f.n}» termina sin guardar nada en «${f.ret.n}».`, f.linea, `Antes de FinFuncion escribe  ${f.ret.n} <- (el resultado)`);
        return c.v;
      }
      if (lang === 'cpp') {
        if (f.tipo.base === 'void') return null;
        if (res === undefined || (res === null && f.tipo.base !== 'puntero')) throw new ErrorDojo(`La función «${f.n}» terminó sin devolver un valor.`, f.linea, `Una función ${f.tipo.base} tiene que devolver un valor con return.`);
        return this.coerce(f.tipo, res, L);
      }
      return res ?? null;
    } finally { this.prof--; this.pila.pop(); }
  }
  *celdaRef(a, amb, p) {
    if (a.k === 'deref') {
      const p = yield* this.ev(a.a, amb);
      if (p instanceof IteradorMapa) {
        if (!p.par) throw new ErrorDojo('No se puede desreferenciar el iterador end().', a.linea, 'Comprueba it != m.end() antes de usar it->second.');
        return { n: 'entrada', v: p.par, tipo: this.infiereCpp(p.par) };
      }
      const c = this.desreferencia(p, a.linea);
      return this.esConstCpp(a, amb) ? this.aliasCpp(c, c.n, true) : c;
    }
    if (a.k === 'attr') {
      const c = this.miembroCpp(yield* this.ev(a.obj, amb), a.n, amb, a.linea);
      return this.esConstCpp(a.obj, amb) ? this.aliasCpp(c, c.n, true) : c;
    }
    if (a.k === 'var') {
      let c = this.celda(a, amb);
      if (!c) { if (this.lang === 'ps') { c = { n: a.n, v: undefined, tipo: null }; amb.m.set(a.id, c); } else throw new ErrorDojo(`La variable «${a.n}» no está declarada.`, a.linea); }
      return c;
    }
    const obj = yield* this.ev(a.obj, amb); const is = yield* this.evArgs(a.is, amb);
    if (obj instanceof MapaCpp) {
      if (this.esConstCpp(a.obj, amb)) throw new ErrorDojo('«[]» puede insertar claves y no se usa en un map const.', a.linea, 'Consulta con find o count.');
      return this.celdaMapa(obj, is[0], a.linea);
    }
    let arr = obj; for (let d = 0; d < is.length - 1; d++) arr = arr[this.posicion(arr, is[d], a)];
    const k = this.posicion(arr, is[is.length - 1], a);
    const tipo = this.tipoElemento(a, amb);
    return { n: nombreExpr(a), objeto: arr, indice: k, get v() { return arr[k]; }, set v(x) { arr[k] = x; }, tipo: this.lang === 'cpp' ? { ...(tipo || this.infiereCpp(arr[k])), constante: this.esConstCpp(a.obj, amb) } : tipo };
  }
  esConstCpp(e, amb) {
    if (e.k === 'var') return !!this.celda(e, amb)?.tipo?.constante;
    if (e.k === 'deref' && e.a.k === 'var') {
      if (e.a.id === 'this') return !!this.contextoCpp(amb)?.constanteCpp;
      return !!this.celda(e.a, amb)?.tipo?.elem?.constante;
    }
    return e.obj ? this.esConstCpp(e.obj, amb) : false;
  }
  ordena(arr, L) {
    if (arr.every(x => esNum(x))) arr.sort((x, y) => N(x) - N(y));
    else if (arr.every(x => typeof x === 'string')) arr.sort((x, y) => (x < y ? -1 : x > y ? 1 : 0));
    else throw new ErrorDojo('No se puede ordenar una lista que mezcla números y textos.', L);
  }
  *ordenaCon(arr, antes, L) {
    let origen = arr.slice(), destino = new Array(arr.length);
    for (let ancho = 1; ancho < arr.length; ancho *= 2) {
      for (let inicio = 0; inicio < arr.length; inicio += 2 * ancho) {
        const mitad = Math.min(inicio + ancho, arr.length), fin = Math.min(mitad + ancho, arr.length);
        let i = inicio, j = mitad;
        for (let k = inicio; k < fin; k++) {
          this.paso(L);
          if (this.pausas && this.pasos % 25000 === 0) yield { pausa: true };
          destino[k] = j < fin && (i === mitad || (yield* antes(origen[j], origen[i]))) ? origen[j++] : origen[i++];
        }
      }
      [origen, destino] = [destino, origen];
    }
    return origen;
  }
  *clavesOrden(xs, key, L) {
    const pares = [];
    for (const x of xs) {
      this.paso(L);
      pares.push([x, key == null ? x : yield* this.invocaPy(key, { pos: [x] }, L)]);
    }
    return pares;
  }
  *ordenPy(xs, kw, L) {
    const pares = yield* this.clavesOrden(xs, kw.key, L);
    const op = this.verdad(kw.reverse ?? false) ? '>' : '<';
    const orden = yield* this.ordenaCon(pares, function* (a, b) { return yield* this.compara(op, a[1], b[1], L); }.bind(this), L);
    return orden.map(p => p[0]);
  }
  num1(args, nombre, L) {
    if (args.length < 1 || !esNum(args[0])) throw new ErrorDojo(`${nombre} necesita un número entre paréntesis.`, L);
    return N(args[0]);
  }
  *integradaPy(e, amb) {
    const { pos, kw } = yield* this.argumentosPy(e, amb);
    return yield* this.builtinPy(e.f, pos, kw, e.linea);
  }
  *builtinPy(n, args, kw, L) {
    const uno = () => { if (args.length !== 1) throw errorPy('TypeError', `${n}() lleva un solo dato entre paréntesis.`, L); return args[0]; };
    switch (n) {
      case 'print': {
        const sep = 'sep' in kw ? textoDe(kw.sep, 'py') : ' ', end = 'end' in kw ? textoDe(kw.end, 'py') : '\n';
        const textos = [];
        for (const a of args) textos.push(yield* this.textoPy(a, L));
        this.escribe(textos.join(sep) + end); return null;
      }
      case 'input': if (args.length) this.escribe(textoDe(args[0], 'py')); return yield* this.pideLinea();
      case 'int': {
        const x = args.length ? args[0] : 0;
        if (typeof x === 'string') {
          const s = x.trim();
          if (!/^[-+]?\d+$/.test(s)) throw errorPy('ValueError', `int() no puede convertir «${x}» en un número entero (ValueError).`, L, /^[-+]?\d*\.\d+$/.test(s) ? 'Tiene decimales: para eso está float(...).' : 'Solo convierte textos que sean números enteros, como "42".');
          return parseInt(s, 10);
        }
        if (esNum(x)) return Math.trunc(N(x));
        throw errorPy("TypeError", `int() no puede convertir un ${nombreTipo(x, 'py')}.`, L);
      }
      case 'float': {
        const x = args.length ? args[0] : 0;
        if (typeof x === 'string') { const s = x.trim(); if (!RE_NUM.test(s)) throw errorPy('ValueError', `float() no puede convertir «${x}» en un número (ValueError).`, L, 'Los decimales van con punto: 2.5, no 2,5.'); return R(parseFloat(s)); }
        if (esNum(x)) return R(N(x));
        throw errorPy("TypeError", `float() no puede convertir un ${nombreTipo(x, 'py')}.`, L);
      }
      case 'str': return args.length ? yield* this.textoPy(uno(), L) : '';
      case 'bool': return args.length ? this.verdad(args[0]) : false;
      case 'len': { const x = uno(); if (typeof x === 'string' || Array.isArray(x)) return x.length; if (x instanceof Dic || x instanceof Conjunto) return x.m.size; throw errorPy("TypeError", `len() no funciona con un ${nombreTipo(x, 'py')}.`, L, 'len() sirve para textos, listas y diccionarios.'); }
      case 'dict': { const d = new Dic(); if (args[0] instanceof Dic) for (const [k, par] of args[0].m) d.m.set(k, [par[0], par[1]]); for (const k in kw) d.m.set(claveDic(k, L), [k, kw[k]]); return d; }
      case 'type': return `<class '${nombreClasePy(uno())}'>`;
      case 'range': {
        if (!args.length || args.length > 3) throw new ErrorDojo('range() lleva de 1 a 3 números.', L);
        if (args.some(a => !esNum(a) || esR(a))) throw new ErrorDojo('range() solo acepta números enteros.', L, args.some(a => typeof a === 'string') ? 'Si el número viene de input(), conviértelo con int(...).' : '');
        const [a, b, s] = args.length === 1 ? [0, N(args[0]), 1] : [N(args[0]), N(args[1]), args.length > 2 ? N(args[2]) : 1];
        if (s === 0) throw new ErrorDojo('El paso de range() no puede ser 0.', L);
        const r = []; if (s > 0) for (let k = a; k < b; k += s) r.push(k); else for (let k = a; k > b; k += s) r.push(k);
        if (r.length > LIMITE_PASOS) throw new ErrorDojo('Ese range supera el tamaño que puede manejar el Dojo.', L, '', 'recursos');
        r.rango = 'range(' + args.map(x => N(x)).join(', ') + ')'; return r;
      }
      case 'abs': { const x = uno(); if (!esNum(x)) throw new ErrorDojo('abs() necesita un número.', L); return esR(x) ? R(Math.abs(x.v)) : Math.abs(N(x)); }
      case 'round': {
        const x = args[0]; if (!esNum(x)) throw new ErrorDojo('round() necesita un número.', L);
        const d = args.length > 1 && args[1] !== null ? N(args[1]) : null; const f = Math.pow(10, d || 0); const y = N(x) * f;
        let r = Math.round(y); if (Math.abs(y % 1) === 0.5) r = 2 * Math.round(y / 2);
        return d === null ? r : R(r / f);
      }
      case 'max': case 'min': {
        if (Object.keys(kw).some(k => !['default', 'key'].includes(k)) || (args.length !== 1 && Object.hasOwn(kw, 'default'))) throw errorPy('TypeError', `${n}() admite key y, para un solo iterable, default.`, L);
        const l = args.length === 1 ? (yield* this.listaPy(args[0], L)) : args;
        if (!l.length) {
          if (args.length === 1 && Object.hasOwn(kw, 'default')) return kw.default;
          throw errorPy(args.length ? 'ValueError' : 'TypeError', `${n}() necesita valores para comparar.`, L);
        }
        const pares = yield* this.clavesOrden(l, kw.key, L);
        let best = pares[0];
        for (const par of pares.slice(1)) if (yield* this.compara(n === 'max' ? '>' : '<', par[1], best[1], L)) best = par;
        return best[0];
      }
      case 'sum': { const l = (yield* this.listaPy(uno(), L)); let s = 0; for (const x of l) { this.paso(L); s = this.opBin('+', s, x, L); } return s; }
      case 'sorted':
        if (Object.keys(kw).some(k => !['key', 'reverse'].includes(k))) throw errorPy('TypeError', 'sorted() admite las opciones key y reverse.', L);
        return yield* this.ordenPy((yield* this.listaPy(uno(), L)), kw, L);
      case 'list': return args.length ? (yield* this.listaPy(uno(), L)) : [];
      case 'set': return new Conjunto(args.length ? (yield* this.listaPy(uno(), L)) : [], L);
      case 'reversed': { const x = uno(); return (typeof x === 'string' ? [...x] : x.slice()).reverse(); }
      case 'callable': { const x = uno(); return !!(x?.fn || x?.integrada || x?.miembro || x instanceof ClasePy); }
      case 'iter': {
        if (args.length === 2) throw limitacion('iter con centinela', L);
        const x = uno();
        return x instanceof IteradorPy ? x : new IteradorPy('iterador', this.cursorPy(x, L));
      }
      case 'next': {
        if (args.length < 1 || args.length > 2 || !(args[0] instanceof IteradorPy)) {
          throw errorPy('TypeError', 'next() recibe un iterador y un valor por defecto opcional.', L);
        }
        const x = yield* args[0].cursor();
        if (!x.done) return x.value;
        if (args.length === 2) return args[1];
        throw errorPy('StopIteration', 'El iterador ya se agotó.', L);
      }
      case 'map': case 'filter': case 'enumerate': case 'zip':
        return this.iteradorPy(n, args, kw, L);
      case 'ord': { const x = uno(); if (typeof x !== 'string' || x.length !== 1) throw new ErrorDojo('ord() recibe una sola letra.', L); return x.charCodeAt(0); }
      case 'chr': return String.fromCharCode(N(uno()));
    }
    const sug = parecido(n, [...INTEGRADAS_PY, ...[...this.funcs.values()].map(f => f.n)]);
    if (Object.hasOwn(MATH_PY, n)) throw new ErrorDojo(`«${n}» está en el módulo math.`, L, `Escribe arriba  import math  y úsala así:  math.${n}(...)`);
    if (BUILTINS_PY_PENDIENTES.has(n)) throw limitacion(n + ' de Python', L, 'Usa Ejecutar para Python completo.');
    throw errorPy('NameError', `La función «${n}» no existe (NameError).`, L, sug ? `¿Quisiste decir «${sug}»?` : 'Si es tuya, escríbela con def antes de usarla.');
  }
  iteradorPy(n, args, kw, L) {
    const nombres = Object.keys(kw);
    const mal = msg => errorPy('TypeError', msg, L);
    const inicio = kw.start ?? args[1] ?? 0;
    const estricto = this.verdad(kw.strict ?? false);
    let fn = null, fuentes = args;
    if (n === 'enumerate') {
      if (!args.length || args.length > 2 || nombres.some(k => k !== 'start') ||
          (args.length === 2 && nombres.length) || !esNum(inicio) || esR(inicio) || kw.start === null || args[1] === null) {
        throw mal('enumerate necesita un iterable y un inicio entero opcional.');
      }
      fuentes = args.slice(0, 1);
    } else if (n === 'zip') {
      if (nombres.some(k => k !== 'strict')) throw mal('La ?nica opci?n por nombre de zip es strict.');
    } else {
      if (nombres.some(k => n !== 'map' || k !== 'strict') || args.length < 2 || (n === 'filter' && args.length !== 2)) {
        throw mal(n + ' necesita una funci?n y al menos un iterable.');
      }
      [fn, ...fuentes] = args;
    }
    const cursores = fuentes.map(x => this.cursorPy(x, L));
    let i = N(inicio), terminado = false;
    return new IteradorPy(n, function* () {
      while (!terminado && cursores.length) {
        const valores = [];
        for (const [k, cursor] of cursores.entries()) {
          const x = yield* cursor();
          if (x.done) {
            terminado = true;
            if ((n === 'zip' || n === 'map') && estricto) {
              const error = () => errorPy('ValueError', n + ' con strict=True necesita iterables de la misma longitud.', L);
              if (k) throw error();
              for (const otro of cursores.slice(1)) {
                if (!(yield* otro()).done) throw error();
              }
            }
            return { done: true };
          }
          valores.push(x.value);
        }
        this.paso(L);
        if (n === 'zip') return { value: tuplaPy(valores) };
        if (n === 'enumerate') return { value: tuplaPy([i++, valores[0]]) };
        if (n === 'map') return { value: yield* this.invocaPy(fn, { pos: valores }, L) };
        const pasa = fn === null ? valores[0] : yield* this.invocaPy(fn, { pos: valores }, L);
        if (this.verdad(pasa, L)) return { value: valores[0] };
      }
      return { done: true };
    }.bind(this));
  }
  mathPy(m, args, L) {
    const f = MATH_PY[m]; if (!f) throw new ErrorDojo(`El módulo math no tiene «${m}».`, L);
    if (!args.length || !args.every(esNum)) throw errorPy('TypeError', `math.${m}() necesita números.`, L);
    const x = N(args[0]);
    if (m === 'log' && args.length === 2) {
      const base = N(args[1]);
      if (x <= 0 || base <= 0) throw errorPy('ValueError', 'El logaritmo requiere un número y una base positivos.', L);
      if (base === 1) throw errorPy('ZeroDivisionError', 'La base del logaritmo no puede ser 1.', L);
      return R(Math.log(x) / Math.log(base));
    }
    if (args.length !== (m === 'pow' ? 2 : 1)) throw errorPy('TypeError', 'Cantidad de argumentos incorrecta para math.' + m + '().', L);
    if ((m === 'sqrt' && x < 0) || (m === 'log' && x <= 0)) throw errorPy('ValueError', 'El número está fuera del dominio de math.' + m + '().', L);
    return f(x, args.length > 1 ? N(args[1]) : undefined);
  }
  integradaPs(e, args) {
    const L = e.linea, n = e.id;
    const txt = (k) => { if (typeof args[k] !== 'string') throw new ErrorDojo(`${e.f} necesita un texto.`, L); return args[k]; };
    const numk = (k) => { if (!esNum(args[k]) || typeof args[k] === 'boolean') throw new ErrorDojo(`${e.f} necesita un número.`, L); return N(args[k]); };
    switch (n) {
      case 'raiz': case 'rc': { const x = numk(0); if (x < 0) throw new ErrorDojo('No existe la raíz cuadrada de un número negativo.', L); return Math.sqrt(x); }
      case 'abs': return Math.abs(numk(0));
      case 'trunc': return Math.trunc(numk(0));
      case 'redon': return Math.round(numk(0));
      case 'azar': return Math.floor(Math.random() * numk(0));
      case 'aleatorio': { const a = numk(0), b = numk(1); return a + Math.floor(Math.random() * (b - a + 1)); }
      case 'sen': return Math.sin(numk(0)); case 'cos': return Math.cos(numk(0)); case 'tan': return Math.tan(numk(0));
      case 'asen': case 'acos': { const x = numk(0); if (x < -1 || x > 1) throw new ErrorDojo(`${e.f} solo acepta números entre -1 y 1.`, L); return n === 'asen' ? Math.asin(x) : Math.acos(x); }
      case 'atan': return Math.atan(numk(0));
      case 'ln': return Math.log(numk(0)); case 'exp': return Math.exp(numk(0));
      case 'longitud': return txt(0).length;
      case 'mayusculas': return txt(0).toUpperCase();
      case 'minusculas': return txt(0).toLowerCase();
      case 'subcadena': {
        const s = txt(0), a = numk(1), b = numk(2);
        if (a < 1 || b > s.length) throw new ErrorDojo(`Subcadena fuera del texto: «${s}» tiene posiciones de 1 a ${s.length}.`, L, 'En PSeInt las posiciones del texto empiezan en 1.');
        return s.substring(a - 1, b);
      }
      case 'concatenar': return txt(0) + txt(1);
      case 'convertiranumero': { const s = txt(0).trim(); if (!RE_NUM.test(s)) throw new ErrorDojo(`«${s}» no es un número.`, L); return parseFloat(s); }
      case 'convertiratexto': return fmtPs(numk(0));
    }
    const sug = parecido(e.f, [...INTEGRADAS_PS, ...[...this.funcs.values()].map(f => f.n)]);
    throw new ErrorDojo(`No existe la función «${e.f}».`, L, sug ? `¿Quisiste decir «${sug}»?` : 'Si es tuya, escríbela con Funcion ... FinFuncion.');
  }
  *integradaCpp(e, amb) {
    const L = e.linea, n = e.f;
    if (n === 'getline') {
      if (e.args.length === 3) throw limitacion('getline con delimitador', L);
      if (e.args.length !== 2 || !esLvalor(e.args[1])) throw new ErrorDojo('getline se usa así:  getline(cin, texto);', L);
      if ((yield* this.ev(e.args[0], amb)) !== FLUJO_CIN) throw limitacion('getline con un flujo distinto de cin', L);
      yield* this.asignar(e.args[1], yield* this.lineaCin(), amb, L); return FLUJO_CIN;
    }
    if (n === 'swap') {
      if (e.args.length !== 2 || !e.args.every(esLvalor)) throw new ErrorDojo('swap intercambia dos variables:  swap(a, b);', L);
      const a = yield* this.ev(e.args[0], amb), b = yield* this.ev(e.args[1], amb);
      yield* this.asignar(e.args[0], b, amb, L); yield* this.asignar(e.args[1], a, amb, L); return null;
    }
    const args = yield* this.evArgs(e.args, amb);
    const x = () => this.num1(args, n, L);
    switch (n) {
      case 'setprecision': case 'setw': { const v = x(); if (!Number.isInteger(v) || v < 0) throw new ErrorDojo(`${n} recibe un número entero.`, L); return new Manip(n === 'setw' ? 'ancho' : 'prec', v); }
      case 'sqrt': { const v = x(); if (v < 0) throw new ErrorDojo('sqrt de un número negativo da «nan» (no es un número).', L); return R(Math.sqrt(v)); }
      case 'pow': if (args.length !== 2) throw new ErrorDojo('pow lleva dos números: pow(base, exponente).', L); return R(Math.pow(N(args[0]), N(args[1])));
      case 'abs': return esR(args[0]) ? R(Math.abs(x())) : Math.abs(x());
      case 'fabs': return R(Math.abs(x()));
      case 'floor': return R(Math.floor(x())); case 'ceil': return R(Math.ceil(x()));
      case 'round': { const v = x(); return R(Math.sign(v) * Math.round(Math.abs(v))); }
      case 'max': case 'min': {
        if (args.length !== 2) throw new ErrorDojo(`${n} compara dos valores: ${n}(a, b).`, L);
        const [a, b] = args; const r = (yield* this.compara(n === 'max' ? '>=' : '<=', a, b, L)) ? a : b;
        return (esR(a) || esR(b)) && esNum(r) ? R(N(r)) : r;
      }
      case 'to_string': { const v = args[0]; if (!esNum(v)) throw new ErrorDojo('to_string convierte un número en texto.', L); return esR(v) ? v.v.toFixed(6) : String(N(v)); }
      case 'stoi': { const s = String(args[0] && args[0].c !== undefined ? args[0].c : args[0]); const m = /^\s*[-+]?\d+/.exec(s); if (!m) throw new ErrorDojo(`stoi no puede convertir «${s}» en número.`, L, 'En C++ de verdad esto lanza una excepción y el programa se detiene.'); return parseInt(m[0], 10); }
      case 'stod': { const s = String(args[0]); const m = /^\s*[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?/.exec(s); if (!m) throw new ErrorDojo(`stod no puede convertir «${s}» en número.`, L); return R(parseFloat(m[0])); }
      case 'make_pair':
        if (args.length !== 2) throw new ErrorDojo('make_pair necesita dos valores.', L);
        return this.coerce({ base: 'pair', elem: this.infiereCpp(args[0]), segundo: this.infiereCpp(args[1]) }, args, L);
      case 'sort': case 'reverse': {
        const [a, b, cmp] = args;
        if (!a || !b || !a.iter || a.iter !== b.iter) throw new ErrorDojo(`${n} se usa así:  ${n}(v.begin(), v.end());`, L);
        if (a.constante || b.constante) throw new ErrorDojo('No se puede reordenar un vector const.', L);
        if (args.length > (n === 'sort' ? 3 : 2)) throw new ErrorDojo(`Demasiados argumentos para ${n}.`, L);
        let parte = a.iter.slice(a.pos, b.pos);
        if (n === 'reverse') parte.reverse();
        else if (args.length === 2) this.ordena(parte, L);
        else {
          if (cmp?.k !== 'lambdaCpp' || cmp.params.length !== 2) throw new ErrorDojo('El comparador necesita una lambda de dos parámetros.', L, 'Por ejemplo: [](int a, int b) { return a > b; }.');
          const antes = function* (x, y) {
            const valores = [x, y].map(v => ({ k: 'valorCpp', v, linea: L }));
            return this.verdad(yield* this.llamarUsuario(cmp, { args: valores, linea: L }, amb), L);
          }.bind(this);
          parte = yield* this.ordenaCon(parte, antes, L);
        }
        for (let k = 0; k < parte.length; k++) a.iter[a.pos + k] = parte[k];
        return null;
      }
      case 'toupper': case 'tolower': { const c = args[0]; const ch = c instanceof Car ? c.c : String.fromCharCode(N(c)); return new Car(n === 'toupper' ? ch.toUpperCase() : ch.toLowerCase()); }
      case 'isdigit': case 'isalpha': case 'isupper': case 'islower': {
        const c = args[0]; const ch = c instanceof Car ? c.c : String.fromCharCode(N(c));
        return n === 'isdigit' ? /[0-9]/.test(ch) : n === 'isalpha' ? /[A-Za-z]/.test(ch) : n === 'isupper' ? /[A-Z]/.test(ch) : /[a-z]/.test(ch);
      }
      case 'rand': return Math.floor(Math.random() * 32768);
      case 'srand': return null; case 'time': return 0;
      case 'printf': case 'scanf': throw limitacion(n, L, 'En el Dojo puedes usar ' + (n === 'printf' ? 'cout <<.' : 'cin >>.'));
      case 'main': throw new ErrorDojo('No se llama a main: el programa empieza ahí solo.', L);
    }
    if (ALGORITMOS_CPP.has(n)) throw limitacion(n + ' de la biblioteca de C++', L);
    const sug = parecido(n, [...INTEGRADAS_CPP, ...[...this.funcs.values()].map(f => f.n)]);
    throw new ErrorDojo(`No existe la función «${n}».`, L, sug ? `¿Quisiste decir «${sug}»?` : 'Si es tuya, escríbela antes de main con su tipo, por ejemplo:  int doble(int x) { return x * 2; }');
  }
  *metodo(e, amb) {
    const L = e.linea, m = e.m;
    if (this.lang === 'ps') throw new ErrorDojo('PSeInt no usa el punto: las funciones van así:  Longitud(texto).', L);
    const o = yield* this.ev(e.obj, amb);
    if (o instanceof ObjetoCpp) {
      const f = o.clase.metodos.get(m);
      if (!f) throw new ErrorDojo(`El tipo ${o.clase.n} no tiene el método «${m}».`, L);
      this.accesoCpp(f, o.clase, amb, L);
      if (this.esConstCpp(e.obj, amb) && !f.constante) throw new ErrorDojo(`El método «${m}» debe ser const para llamarlo sobre un objeto const.`, L);
      return yield* this.llamarUsuario(f, e, amb, o);
    }
    if (this.lang === 'py') {
      const { pos: args, kw } = yield* this.argumentosPy(e, amb);
      if (o instanceof ObjetoPy || o instanceof ClasePy || o?.receptorSuper || o?.modulo) return yield* this.invocaPy(this.atributoPy(o, m, L), { pos: args, kw }, L);
      if (Array.isArray(o) && !o.tupla && m === 'sort') { const orden = yield* this.ordenPy(o, kw, L); for (let k = 0; k < orden.length; k++) o[k] = orden[k]; return null; }
      return this.metodoPy(o, m, args, kw, e);
    }
    return yield* this.metodoCpp(o, m, yield* this.evArgs(e.args, amb), e, amb);
  }
  metodoPy(o, m, args, kw, e) {
    const L = e.linea;
    if (o instanceof Conjunto && ['add', 'remove', 'discard'].includes(m)) {
      if (args.length !== 1) throw errorPy('TypeError', `.${m}() recibe un elemento.`, L);
      const v = args[0];
      if (m === 'add') o.agrega(v, L);
      else if (!o.m.delete(claveDic(v, L)) && m === 'remove') throw errorPy('KeyError', `El elemento ${reprPy(v)} no está en el conjunto (KeyError).`, L, 'Usa discard si el elemento puede faltar.');
      return null;
    }
    if (o instanceof Dic) switch (m) {
      case 'keys': return [...o.m.values()].map(p => p[0]);
      case 'values': return [...o.m.values()].map(p => p[1]);
      case 'items': return [...o.m.values()].map(p => { const t = [p[0], p[1]]; t.tupla = true; return t; });
      case 'get': { const k = claveDic(args[0], L); return o.m.has(k) ? o.m.get(k)[1] : (args.length > 1 ? args[1] : null); }
      case 'pop': { const k = claveDic(args[0], L); if (o.m.has(k)) { const v = o.m.get(k)[1]; o.m.delete(k); return v; } if (args.length > 1) return args[1]; throw errorPy("KeyError", `La clave ${reprPy(args[0])} no está en el diccionario (KeyError).`, L); }
      case 'setdefault': { const k = claveDic(args[0], L); if (!o.m.has(k)) o.m.set(k, [args[0], args.length > 1 ? args[1] : null]); return o.m.get(k)[1]; }
      case 'update': { if (!(args[0] instanceof Dic)) throw new ErrorDojo('.update() recibe otro diccionario.', L); for (const [k, par] of args[0].m) o.m.set(k, [par[0], par[1]]); return null; }
      case 'clear': o.m.clear(); return null;
      case 'copy': { const d = new Dic(); for (const [k, par] of o.m) d.m.set(k, [par[0], par[1]]); return d; }
    }
    const t0 = () => { if (typeof args[0] !== 'string') throw new ErrorDojo(`.${m}() necesita un texto entre paréntesis.`, L); return args[0]; };
    if (typeof o === 'string') switch (m) {
      case 'upper': return o.toUpperCase(); case 'lower': return o.toLowerCase();
      case 'strip': return o.trim(); case 'lstrip': return o.replace(/^\s+/, ''); case 'rstrip': return o.replace(/\s+$/, '');
      case 'title': return o.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
      case 'capitalize': return o.charAt(0).toUpperCase() + o.slice(1).toLowerCase();
      case 'split': return args.length ? o.split(t0()) : o.trim().split(/\s+/).filter(x => x);
      case 'replace': return o.split(t0()).join(String(args[1]));
      case 'count': return o.split(t0()).length - 1;
      case 'find': return o.indexOf(t0());
      case 'startswith': return o.startsWith(t0()); case 'endswith': return o.endsWith(t0());
      case 'isdigit': return /^\d+$/.test(o); case 'isalpha': return /^[A-Za-zÁÉÍÓÚáéíóúÑñÜü]+$/.test(o);
      case 'isupper': return /[A-Z]/.test(o) && o === o.toUpperCase(); case 'islower': return /[a-z]/.test(o) && o === o.toLowerCase();
      case 'join': {
        const l = args[0]; if (!Array.isArray(l)) throw new ErrorDojo('.join() une los textos de una lista.', L);
        if (l.some(x => typeof x !== 'string')) throw new ErrorDojo('.join() solo une textos.', L, 'Convierte los números antes con str(...).');
        return l.join(o);
      }
    }
    if (Array.isArray(o) && (!o.tupla || ['count', 'index'].includes(m))) switch (m) {
      case 'append': if (args.length !== 1) throw new ErrorDojo('.append() añade un solo elemento.', L); o.push(args[0]); return null;
      case 'pop': { if (!o.length) throw errorPy("IndexError", 'No se puede sacar nada de una lista vacía.', L); if (args.length) return o.splice(this.posicion(o, args[0], e), 1)[0]; return o.pop(); }
      case 'insert': { let k = N(args[0]); if (k < 0) k += o.length; o.splice(Math.max(0, Math.min(o.length, k)), 0, args[1]); return null; }
      case 'remove': { const k = o.findIndex(x => this.igual(x, args[0])); if (k < 0) throw errorPy('ValueError', `${reprPy(args[0])} no está en la lista.`, L); o.splice(k, 1); return null; }
      case 'index': { const k = o.findIndex(x => this.igual(x, args[0])); if (k < 0) throw errorPy('ValueError', `${reprPy(args[0])} no está en la lista.`, L); return k; }
      case 'count': return o.filter(x => this.igual(x, args[0])).length;
      case 'reverse': o.reverse(); return null;
      case 'clear': o.length = 0; return null;
      case 'copy': return o.slice();
      case 'extend': o.push(...args[0]); return null;
    }
    if (o instanceof Dic) { const sug = parecido(m, ['keys', 'values', 'items', 'get', 'pop', 'setdefault', 'update', 'clear', 'copy']); throw new ErrorDojo(`Un diccionario no tiene el método «.${m}()».`, L, sug ? `¿Quisiste decir «.${sug}()»?` : 'Los más usados: .keys(), .values(), .items() y .get(clave).'); }
    const metodos = typeof o === 'string' ? ['upper', 'lower', 'strip', 'split', 'replace', 'count', 'find', 'join', 'startswith', 'endswith', 'title', 'capitalize', 'isdigit'] : Array.isArray(o) ? ['append', 'pop', 'insert', 'remove', 'index', 'count', 'sort', 'reverse', 'clear', 'copy', 'extend'] : [];
    const sug = parecido(m, metodos);
    throw errorPy('AttributeError', `Un ${nombreTipo(o, 'py')} no tiene el método «.${m}()».`, L, sug ? `¿Quisiste decir «.${sug}()»?` : 'Comprueba qué métodos admite el tipo.');
  }
  *metodoCpp(o, m, args, e, amb) {
    const L = e.linea;
    const constante = this.esConstCpp(e.obj, amb);
    if (o instanceof MapaCpp) {
      if (m === 'size') return o.m.size;
      if (m === 'empty') return o.m.size === 0;
      if (m === 'end') return new IteradorMapa(o, null);
      if (m === 'find' || m === 'count') {
        if (args.length !== 1) throw new ErrorDojo(`.${m}() necesita una clave.`, L, 'Pasa la clave entre paréntesis.');
        const [k] = this.claveMapa(o, args[0], L), par = o.m.get(k);
        return m === 'count' ? Number(!!par) : new IteradorMapa(o, par ? (constante ? new ParCpp(par.primero, this.aliasCpp(par.segundo, 'second', true)) : par) : null);
      }
      throw new ErrorDojo(`map no tiene el método «${m}» en el Dojo.`, L, 'Prueba count(clave), find(clave) o end().');
    }
    if (constante && ['append', 'push_back', 'emplace_back', 'pop_back', 'clear', 'resize', 'insert', 'erase'].includes(m)) throw new ErrorDojo('No se puede modificar una colección const.', L);
    const chOtxt = v => v instanceof Car ? v.c : v;
    if (typeof o === 'string') switch (m) {
      case 'length': case 'size': return o.length;
      case 'empty': return o.length === 0;
      case 'substr': {
        const p = N(args[0]); if (p > o.length) throw new ErrorDojo('substr empieza fuera del texto.', L, `El texto tiene ${o.length} letras (posiciones 0 a ${o.length - 1}).`);
        return o.substr(p, args.length > 1 ? N(args[1]) : o.length);
      }
      case 'find': return o.indexOf(chOtxt(args[0]));
      case 'at': return new Car(o[this.posicion(o, args[0], e)]);
      case 'push_back': case 'append': yield* this.asignar(e.obj, o + chOtxt(args[0]), amb, L); return null;
      case 'pop_back': yield* this.asignar(e.obj, o.slice(0, -1), amb, L); return null;
      case 'begin': return { iter: o, pos: 0, constante }; case 'end': return { iter: o, pos: o.length, constante };
    }
    if (Array.isArray(o)) switch (m) {
      case 'push_back': case 'emplace_back': {
        const tp = this.tipoElemento({ k: 'idx', obj: e.obj, is: [{ k: 'num', v: 0 }], linea: L }, amb);
        if (tp?.clase && (m === 'emplace_back' || Array.isArray(args[0]))) o.push(yield* this.construyeCpp(tp, Array.isArray(args[0]) ? args[0] : args, amb, L));
        else {
          if (args.length !== 1) throw new ErrorDojo(`.${m}() necesita un elemento.`, L);
          o.push(this.coerce(tp, args[0], L));
        }
        return null;
      }
      case 'pop_back': if (!o.length) throw new ErrorDojo('pop_back sobre un vector vacío.', L, 'En C++ de verdad eso rompe el programa.'); o.pop(); return null;
      case 'size': return o.length; case 'empty': return o.length === 0; case 'clear': o.length = 0; return null;
      case 'back': if (!o.length) throw new ErrorDojo('back() de un vector vacío.', L); return o[o.length - 1];
      case 'front': if (!o.length) throw new ErrorDojo('front() de un vector vacío.', L); return o[0];
      case 'at': return o[this.posicion(o, args[0], e)];
      case 'begin': return { iter: o, pos: 0, constante }; case 'end': return { iter: o, pos: o.length, constante };
    }
    if (o === FLUJO_COUT || o === FLUJO_CIN) throw new ErrorDojo(`No conozco «${nombreExpr(e.obj)}.${m}()».`, L);
    throw new ErrorDojo(`Un ${nombreTipo(o, 'cpp')} no tiene «.${m}()».`, L, typeof o === 'number' ? 'Los números no tienen métodos.' : '');
  }
}
// Nombres de la biblioteca est?ndar de CPython 3.14, para distinguir m?dulos conocidos de nombres ausentes.
const ESTANDAR_PY = new Set([
  '__future__ _abc _aix_support _android_support _apple_support _ast _ast_unparse _asyncio _bisect',
  '_blake2 _bz2 _codecs _codecs_cn _codecs_hk _codecs_iso2022 _codecs_jp _codecs_kr _codecs_tw',
  '_collections _collections_abc _colorize _compat_pickle _contextvars _csv _ctypes _curses',
  '_curses_panel _datetime _dbm _decimal _elementtree _frozen_importlib _frozen_importlib_external',
  '_functools _gdbm _hashlib _heapq _hmac _imp _interpchannels _interpqueues _interpreters _io',
  '_ios_support _json _locale _lsprof _lzma _markupbase _md5 _multibytecodec _multiprocessing _opcode',
  '_opcode_metadata _operator _osx_support _overlapped _pickle _posixshmem _posixsubprocess _py_abc',
  '_py_warnings _pydatetime _pydecimal _pyio _pylong _pyrepl _queue _random _remote_debugging _scproxy',
  '_sha1 _sha2 _sha3 _signal _sitebuiltins _socket _sqlite3 _sre _ssl _stat _statistics _string',
  '_strptime _struct _suggestions _symtable _sysconfig _thread _threading_local _tkinter _tokenize',
  '_tracemalloc _types _typing _uuid _warnings _weakref _weakrefset _winapi _wmi _zoneinfo _zstd abc',
  'annotationlib antigravity argparse array ast asyncio atexit base64 bdb binascii bisect builtins bz2',
  'cProfile calendar cmath cmd code codecs codeop collections colorsys compileall compression concurrent',
  'configparser contextlib contextvars copy copyreg csv ctypes curses dataclasses datetime dbm decimal',
  'difflib dis doctest email encodings ensurepip enum errno faulthandler fcntl filecmp fileinput fnmatch',
  'fractions ftplib functools gc genericpath getopt getpass gettext glob graphlib grp gzip hashlib heapq',
  'hmac html http idlelib imaplib importlib inspect io ipaddress itertools json keyword linecache locale',
  'logging lzma mailbox marshal math mimetypes mmap modulefinder msvcrt multiprocessing netrc nt ntpath',
  'nturl2path numbers opcode operator optparse os pathlib pdb pickle pickletools pkgutil platform',
  'plistlib poplib posix posixpath pprint profile pstats pty pwd py_compile pyclbr pydoc pydoc_data',
  'pyexpat queue quopri random re readline reprlib resource rlcompleter runpy sched secrets select',
  'selectors shelve shlex shutil signal site smtplib socket socketserver sqlite3 sre_compile',
  'sre_constants sre_parse ssl stat statistics string stringprep struct subprocess symtable sys',
  'sysconfig syslog tabnanny tarfile tempfile termios textwrap this threading time timeit tkinter token',
  'tokenize tomllib trace traceback tracemalloc tty turtle turtledemo types typing unicodedata unittest',
  'urllib uuid venv warnings wave weakref webbrowser winreg winsound wsgiref xml xmlrpc zipapp zipfile',
  'zipimport zlib zoneinfo'
].join(' ').split(' '));
const CONSTANTES_MATH_PY = { pi: R(Math.PI), e: R(Math.E), inf: R(Infinity), nan: R(NaN), tau: R(2 * Math.PI) };
const LIMITES_MATH_PY = new Set([
  'acos acosh asin asinh atan atan2 atanh cbrt comb copysign cosh degrees dist erf erfc exp exp2 expm1',
  'factorial fma fmod frexp fsum gamma gcd hypot isclose isfinite isinf isnan isqrt lcm ldexp lgamma',
  'log10 log1p log2 modf nextafter perm prod radians remainder sinh sumprod tan tanh ulp'
].join(' ').split(' '));
const LIMITES_RANDOM_PY = new Set([
  'Random SystemRandom betavariate binomialvariate choice choices expovariate gammavariate gauss',
  'getrandbits getstate lognormvariate normalvariate paretovariate randbytes randrange sample seed',
  'setstate shuffle triangular vonmisesvariate weibullvariate'
].join(' ').split(' '));
const RANDOM_PY = {
  random(args, L) {
    if (args.length) throw errorPy('TypeError', 'random() no recibe argumentos.', L);
    return R(Math.random());
  },
  randint(args, L) {
    if (args.length !== 2 || !args.every(x => esNum(x) && !esR(x))) throw errorPy('TypeError', 'randint() recibe dos enteros.', L);
    const [a, b] = args.map(N);
    if (a > b) throw errorPy('ValueError', 'El intervalo de randint() est? vac?o.', L);
    return a + Math.floor(Math.random() * (b - a + 1));
  },
  uniform(args, L) {
    if (args.length !== 2 || !args.every(esNum)) throw errorPy('TypeError', 'uniform() recibe dos n?meros.', L);
    const [a, b] = args.map(N);
    return R(a + (b - a) * Math.random());
  }
};
const MATH_PY = {
  sqrt: x => R(Math.sqrt(x)), floor: x => Math.floor(x), ceil: x => Math.ceil(x), pow: (x, y) => R(Math.pow(x, y)),
  fabs: x => R(Math.abs(x)), trunc: x => Math.trunc(x), sin: x => R(Math.sin(x)), cos: x => R(Math.cos(x)), log: x => R(Math.log(x))
};
const INTEGRADAS_PY = ['print', 'input', 'int', 'float', 'str', 'bool', 'len', 'range', 'abs', 'round', 'max', 'min', 'sum', 'sorted', 'list', 'dict', 'set', 'type', 'reversed', 'enumerate', 'zip', 'map', 'filter', 'callable', 'iter', 'next', 'ord', 'chr'];
const BUILTINS_PY_PENDIENTES = new Set([
  'aiter all anext any ascii bin breakpoint bytearray bytes classmethod compile complex delattr dir',
  'divmod eval exec format frozenset getattr globals hasattr hash help hex id isinstance issubclass',
  'locals memoryview object oct open pow property repr setattr slice staticmethod tuple vars'
].join(' ').split(' '));
const INTEGRADAS_PS = ['RAIZ', 'RC', 'ABS', 'LN', 'EXP', 'SEN', 'COS', 'TAN', 'ASEN', 'ACOS', 'ATAN', 'TRUNC', 'REDON', 'AZAR', 'ALEATORIO', 'Longitud', 'Mayusculas', 'Minusculas', 'Subcadena', 'Concatenar', 'ConvertirANumero', 'ConvertirATexto'];
const INTEGRADAS_CPP = ['setprecision', 'setw', 'sqrt', 'pow', 'abs', 'fabs', 'floor', 'ceil', 'round', 'max', 'min', 'to_string', 'stoi', 'stod', 'getline', 'swap', 'sort', 'reverse', 'toupper', 'tolower', 'isdigit', 'isalpha'];
const ALGORITMOS_CPP = new Set(('accumulate all_of any_of binary_search copy count count_if fill find find_if for_each ' +
  'lower_bound max_element min_element next none_of prev put_time quoted remove remove_if replace setbase setfill ' +
  'stable_sort transform unique upper_bound').split(' '));

/* ───────────── Lo que usa la app ───────────── */
function leer(src, lang) {
  try { return lang === 'py' ? leerPy(src) : lang === 'ps' ? leerPs(src) : lang === 'java' ? leerJava(src) : leerCpp(src); }
  catch (error) {
    if (error instanceof ErrorDojo && error.tipo === 'ejecucion') error.tipo = 'sintaxis';
    throw error;
  }
}
function crear(src, lang, opciones) {
  let prog;
  try { prog = leer(src, lang); }
  catch (e) {
    if (!(e instanceof ErrorDojo)) {
      e = e instanceof RangeError
        ? new ErrorDojo('El Dojo se quedó sin capacidad para leer este programa.', 0, '', 'recursos')
        : new ErrorDojo('Fallo interno del Dojo al leer: ' + e.message, 0, '', 'interno');
    }
    return { maquina: null, eventos: [], avisos: [], traza: () => [], avanzar: () => ({ estado: 'error', error: e }), salida: () => '' };
  }
  const m = new Maquina(prog, lang, opciones); const gen = m.correr(); let fin = false;
  return {
    maquina: m, eventos: m.eventos, avisos: prog.avisos || [], salida: () => m.out.join('').slice(m.borrado),
    traza: () => {
      if (!m.traza) return [];
      const u = m.traza[m.traza.length - 1];
      if (fin && (!u || (!u.fin && !u.error))) m.traza.push({ linea: 0, vars: m.instantanea(m.ambitoFinal), salida: m.nSalida, desde: m.borrado, pila: [], fin: true });
      return m.traza;
    },
    avanzar(entrada) {
      if (fin) return { estado: 'fin' };
      try { const r = gen.next(entrada); if (r.done) { fin = true; return { estado: 'fin' }; } return { estado: r.value && r.value.pausa ? 'pausa' : 'pide' }; }
      catch (e) {
        fin = true;
        if (e instanceof ErrorDojo) { if (m.traza) m.traza.push({ linea: e.linea, vars: [], salida: m.nSalida, desde: m.borrado, pila: m.pila.slice(), error: e.message }); return { estado: 'error', error: e }; }
        if (e instanceof RangeError) return { estado: 'error', error: new ErrorDojo('El Dojo alcanzó un límite de ejecución.', m.linea, '', 'recursos') };
        return { estado: 'error', error: new ErrorDojo('Fallo interno del Dojo: ' + e.message, m.linea, '', 'interno') };
      }
    }
  };
}
function correr(src, lang, entradas, opciones) {
  const ej = crear(src, lang, opciones); const cola = (entradas || []).map(String); let r = ej.avanzar();
  while (r.estado === 'pide' || r.estado === 'pausa') {
    if (r.estado === 'pausa') { r = ej.avanzar(); continue; }
    if (!cola.length) { r = { estado: 'error', error: new ErrorDojo('El programa pidió un dato y no había ninguno preparado.', ej.maquina ? ej.maquina.linea : 0, 'Escribe los datos en «Entrada», uno por línea.', 'recursos') }; break; }
    r = ej.avanzar(cola.shift());
  }
  return { salida: ej.salida(), error: r.estado === 'error' ? r.error : null, eventos: ej.eventos, avisos: ej.avisos, traza: opciones && opciones.traza ? ej.traza() : null };
}
const Motor = { correr, crear, leer, escanear, ErrorDojo, textoDe, LIMITE_PASOS };
if (typeof module !== 'undefined' && module.exports) module.exports = Motor; else raiz.Motor = Motor;
})(typeof window !== 'undefined' ? window : globalThis);
