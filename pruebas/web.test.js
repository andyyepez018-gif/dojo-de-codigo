// Pruebas de las rutas web sin dependencias: node pruebas/web.test.js
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { readFileSync } = require('node:fs');
const { spawnSync } = require('node:child_process');
const Web = require('../web.js');

let bien = 0, mal = 0;
function prueba(nombre, verificar) {
  try {
    verificar();
    bien++;
  } catch (error) {
    mal++;
    console.log('✗ ' + nombre + ' → ' + error.message);
  }
}
const texto = x => typeof x === 'string' && x.trim().length > 0;
const lista = (x, min = 1) => Array.isArray(x) && x.length >= min;
const textos = (obj, ...claves) => assert.ok(claves.every(c => texto(obj[c])), 'Campos de texto: ' + claves.join(', '));
const unicos = arr => assert.equal(new Set(arr).size, arr.length, 'Valores repetidos');

function ejecutaJs(codigo, caso = {}) {
  const salida = [];
  const consola = (...args) => salida.push(args.join(' '));
  const ctx = vm.createContext({
    console: { log: consola, info: consola, warn: consola, error: consola },
    EventTarget, Event, entrada: caso.entrada || []
  }, { microtaskMode: 'afterEvaluate' });
  const ejecutar = fuente => vm.runInContext(fuente, ctx, { timeout: 250 });
  const resultado = ejecutar(codigo);
  const expresion = caso.llamada ? '(' + caso.llamada + ')' : '__resultado';
  ctx.__resultado = resultado;
  ejecutar('Promise.resolve(' + expresion + ').then(valor => { globalThis.__ok = true; globalThis.__valor = valor; }, error => { globalThis.__error = String(error); });');
  assert.ok(ctx.__ok, ctx.__error || 'La ejecución dejó una promesa pendiente');
  return { valor: ctx.__valor, salida: salida.join('\n') };
}
function compruebaJs(codigo, caso) {
  if (caso.llamada) textos(caso, 'llamada');
  else assert.equal(typeof caso.espera, 'string');
  assert.ok('espera' in caso);
  if ('entrada' in caso) assert.ok(Array.isArray(caso.entrada));
  const { valor, salida } = ejecutaJs(codigo, caso);
  if (caso.llamada) assert.deepEqual(JSON.parse(JSON.stringify(valor)), caso.espera);
  else assert.equal(salida, caso.espera);
}

const versionPhp = spawnSync('php', ['-r', 'echo PHP_VERSION_ID;'], { encoding: 'utf8', timeout: 1500 });
const phpDisponible = versionPhp.status === 0 && Number(versionPhp.stdout) >= 80100;
// Revisión básica de los fragmentos PHP del curso. El runtime, cuando existe, añade php -l.
function revisaPhp(codigo) {
  assert.ok(codigo.startsWith('<?php\n'));
  const limpio = codigo.replace(/"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\/\*[\s\S]*?\*\/|\/\/[^\n]*|#[^\n]*/g, 'DATO');
  assert.equal((limpio.match(/<\?php\b/g) || []).length, 1);
  assert.ok(!limpio.includes('?>'), 'Los ejemplos usan un único bloque PHP abierto');
  const pila = [];
  const cierra = { ')': '(', ']': '[', '}': '{' };
  for (const ficha of limpio.match(/[()[\]{}]/g) || []) {
    if (ficha in cierra) assert.equal(pila.pop(), cierra[ficha], 'Delimitadores desbalanceados');
    else pila.push(ficha);
  }
  assert.deepEqual(pila, []);
  assert.match(limpio, /;\s*(?:} *\s*)*$/);
  assert.doesNotMatch(limpio, /(?:^|[;{}]\s*) *(?:echo|return|throw|exit)\b[^;{}\n]*(?:\n\s*}|\s+})/, 'Una sentencia parece carecer de punto y coma');
  if (phpDisponible) {
    const lint = spawnSync('php', ['-l'], { input: codigo, encoding: 'utf8', timeout: 3000 });
    assert.equal(lint.status, 0, lint.stderr || lint.stdout || String(lint.error));
  }
}
function validaCasoPhp(caso) {
  assert.equal(typeof caso.espera, 'string');
  if ('entradas' in caso) assert.ok(Array.isArray(caso.entradas) && caso.entradas.every(e => typeof e === 'string'));
  if (caso.peticion) {
    assert.match(caso.peticion.metodo, /^(GET|POST)$/);
    assert.ok(Number.isInteger(caso.estado) && caso.estado >= 100 && caso.estado <= 599);
    if (caso.peticion.campos) assert.equal(typeof caso.peticion.campos, 'object');
  }
}
function salidaPhp(codigo, caso) {
  const stdin = (caso.entradas || []).map(linea => linea + '\n').join('');
  const r = spawnSync('php', ['-r', codigo.slice('<?php\n'.length)], { input: stdin, encoding: 'utf8', timeout: 3000 });
  assert.equal(r.status, 0, r.stderr || String(r.error));
  assert.equal(r.stderr, '');
  return r.stdout;
}

function validaEstructural(caso) {
  assert.ok(['doctype', 'etiqueta', 'css'].includes(caso.que));
  if (caso.que === 'etiqueta') textos(caso, 'selector');
  if (caso.que === 'css') textos(caso, 'propiedad');
  for (const k of ['selector', 'atributo', 'propiedad', 'valor']) {
    if (caso[k] !== undefined) assert.equal(typeof caso[k], 'string');
  }
  if ('cuenta' in caso) assert.ok(Number.isInteger(caso.cuenta) && caso.cuenta >= 0);
  if ('existe' in caso) assert.equal(typeof caso.existe, 'boolean');
  if ('contexto' in caso) assert.ok(Array.isArray(caso.contexto) && caso.contexto.every(texto));
}

const comprueba = Web.compruebaEstructura;
let ejemplos = 0, capitulos = 0, preguntas = 0, pasos = 0;
prueba('Exportaciones para Node y navegador', () => {
  assert.deepEqual(Web.LANGS, ['html', 'css', 'js', 'php']);
  const navegador = { window: {} };
  vm.runInNewContext(readFileSync(require.resolve('../web.js'), 'utf8'), navegador, { timeout: 250 });
  assert.deepEqual([...navegador.window.Web.LANGS], Web.LANGS);
  assert.deepEqual(Web.diccionario('desconocido'), []);
});
prueba('IDs únicos de ejercicios y proyectos', () => {
  unicos(Web.ejercicios.map(e => e.id));
  unicos(Web.proyectos.map(p => p.id));
});

for (const lang of Web.LANGS) {
  const guia = Web.guias[lang];
  prueba(lang + ': guía', () => {
    textos(guia, 'nombre', 'intro');
    assert.equal(guia.lang, lang);
    assert.ok(lista(guia.capitulos, { html: 10, css: 11, js: 13, php: 12 }[lang]));
    unicos(guia.capitulos.map(c => c.id));
    assert.ok(lista(guia.chuleta, 10) && guia.chuleta.every(fila => fila.length === 2 && fila.every(texto)));
  });
  for (const c of guia.capitulos) {
    capitulos++;
    const nombre = lang + '/' + c.id;
    prueba(nombre + ': capítulo', () => {
      textos(c, 'id', 'titulo', 'objetivo');
      assert.ok(lista(c.secciones, 3) && c.secciones.some(s => s.ej) && lista(c.palabras, 2) && lista(c.errores));
      assert.ok(c.practica === null || texto(c.practica));
    });
    for (const w of c.palabras) prueba(nombre + ': palabra ' + w.palabra, () => textos(w, 'palabra', 'que', 'ejemplo'));
    for (const x of c.errores) prueba(nombre + ': error ' + x.pasa, () => textos(x, 'pasa', 'porque', 'arreglo'));
    for (const s of c.secciones) {
      prueba(nombre + ': sección ' + s.t, () => {
        textos(s, 't');
        assert.ok(lista(s.p) && s.p.every(texto));
        assert.ok(s.ej === null || typeof s.ej === 'object');
      });
      if (!s.ej) continue;
      ejemplos++;
      prueba(nombre + ': ejemplo ' + s.t, () => {
        const e = s.ej;
        textos(e, 'codigo', 'nota');
        assert.equal(e.lang, lang);
        assert.ok(Array.isArray(e.entradas) && e.entradas.every(x => typeof x === 'string'));
        if (lang === 'js') assert.ok(ejecutaJs(e.codigo, { entrada: e.entradas }).salida.length > 0);
        else if (lang === 'php') revisaPhp(e.codigo);
        else {
          assert.ok(comprueba(e.codigo, { que: 'doctype' }));
          assert.ok(comprueba(e.codigo, { que: 'etiqueta', selector: 'html > body', cuenta: 1 }));
          if (lang === 'css') assert.ok(comprueba(e.codigo, { que: 'etiqueta', selector: 'head > style', cuenta: 1 }));
        }
      });
    }
  }
  prueba(lang + ': diccionario', () => {
    const palabras = Web.diccionario(lang);
    assert.equal(palabras.length, guia.capitulos.reduce((n, c) => n + c.palabras.length, 0));
    palabras.forEach((w, i) => {
      const c = guia.capitulos.find(c => c.id === w.capitulo);
      assert.equal(c.titulo, w.tituloCapitulo);
      assert.ok(c.palabras.some(p => p.palabra === w.palabra && p.que === w.que && p.ejemplo === w.ejemplo));
      if (i) assert.ok(palabras[i - 1].palabra.localeCompare(w.palabra, 'es') <= 0);
    });
  });

  const ejercicios = Web.ejercicios.filter(e => e.lang === lang);
  prueba(lang + ': ejercicios de los cinco niveles', () => {
    assert.ok(ejercicios.length >= 12);
    assert.deepEqual([...new Set(ejercicios.map(e => e.nivel))], [1, 2, 3, 4, 5]);
  });
  for (const e of ejercicios) {
    prueba(e.id + ': formato', () => {
      textos(e, 'id', 'titulo', 'enunciado', 'inicio', 'solucion', 'pista');
      assert.notEqual(e.inicio, e.solucion);
      assert.ok(lista(e.pruebas));
    });
    if (lang === 'php') prueba(e.id + ': sintaxis PHP', () => {
      assert.equal(e.runtime, 'php');
      revisaPhp(e.inicio);
      revisaPhp(e.solucion);
    });
    if (lang === 'js') prueba(e.id + ': los dos programas se cargan', () => {
      ejecutaJs(e.solucion);
      ejecutaJs(e.inicio);
    });
    let aciertosInicio = 0;
    e.pruebas.forEach((caso, i) => prueba(e.id + ': caso ' + (i + 1), () => {
      if (lang === 'js') {
        compruebaJs(e.solucion, caso);
        try {
          compruebaJs(e.inicio, caso);
          aciertosInicio++;
        } catch {
          // Un resultado distinto o una excepción cuenta como fallo del inicio.
        }
      } else if (lang === 'php') {
        validaCasoPhp(caso);
        if (phpDisponible) {
          assert.equal(salidaPhp(e.solucion, caso), caso.espera);
          if (salidaPhp(e.inicio, caso) === caso.espera) aciertosInicio++;
        }
      } else {
        validaEstructural(caso);
        assert.ok(comprueba(e.solucion, caso), JSON.stringify(caso));
        if (comprueba(e.inicio, caso)) aciertosInicio++;
      }
    }));
    if (lang !== 'php' || phpDisponible) prueba(e.id + ': inicio incompleto', () => {
      assert.ok(aciertosInicio < e.pruebas.length);
    });
  }

  const quiz = Web.evaluaciones[lang];
  prueba(lang + ': 15 preguntas distintas', () => {
    assert.equal(quiz.length, 15);
    unicos(quiz.map(q => q.id));
    unicos(quiz.map(q => q.pregunta));
  });
  for (const q of quiz) {
    preguntas++;
    prueba(q.id + ': pregunta y respuesta', () => {
      textos(q, 'id', 'pregunta', 'explica');
      assert.ok(lista(q.opciones, 3) && q.opciones.every(texto));
      unicos(q.opciones);
      assert.ok(Number.isInteger(q.correcta) && q.correcta >= 0 && q.correcta < q.opciones.length);
      assert.equal(q.opciones.filter((_, i) => i === q.correcta).length, 1);
    });
  }
}

prueba('Al menos cuatro proyectos', () => assert.ok(lista(Web.proyectos, 4)));
for (const proyecto of Web.proyectos) {
  prueba(proyecto.id + ': proyecto', () => {
    textos(proyecto, 'id', 'titulo', 'enunciado');
    assert.ok(lista(proyecto.pasos, 3) && proyecto.pasos.length <= 5);
    unicos(proyecto.pasos.map(p => p.id));
  });
  proyecto.pasos.forEach((paso, i) => {
    pasos++;
    prueba(paso.id + ': archivos incrementales', () => {
      textos(paso, 'id', 'titulo', 'enunciado');
      for (const archivos of [paso.archivos, paso.solucion]) {
        textos(archivos, 'index.html', 'estilos.css');
        assert.ok(Object.keys(archivos).length >= 2 && Object.values(archivos).every(texto));
        assert.ok(comprueba(archivos['index.html'], { que: 'etiqueta', selector: 'link[rel=stylesheet][href="estilos.css"]' }));
        if (archivos['procesar.php']) revisaPhp(archivos['procesar.php']);
      }
      if (i) assert.deepEqual(paso.archivos, proyecto.pasos[i - 1].solucion);
      assert.notDeepEqual(paso.archivos, paso.solucion);
      assert.ok(lista(paso.pruebas));
    });
    paso.pruebas.forEach((caso, j) => prueba(paso.id + ': caso ' + (j + 1), () => {
      textos(caso, 'archivo');
      const codigo = paso.solucion[caso.archivo];
      assert.ok(texto(codigo));
      if (caso.archivo.endsWith('.js')) compruebaJs(codigo, caso);
      else if (caso.archivo.endsWith('.php')) {
        validaCasoPhp(caso);
        if (phpDisponible && !caso.peticion) assert.equal(salidaPhp(codigo, caso), caso.espera);
      } else {
        validaEstructural(caso);
        const html = caso.archivo.endsWith('.css') ? '<style>' + codigo + '</style>' : codigo;
        assert.ok(comprueba(html, caso), JSON.stringify(caso));
      }
    }));
  });
}

const documento = '<!doctype html><!-- <img alt=señuelo> --><MAIN><img alt=real src=/img/luna.png>'
  + '<input required data-x="a > b"><section class="ficha grande"><style>'
  + '/* p { display: none; } */ @layer base { @media (min-width: 20rem) {'
  + '.ficha:has(a), p { color: navy; content: "<a>; {  a  }"; background: rgb(10, 20, 30) } } }'
  + '</style><p id=noticia>Hola</p><script>const x = "<img alt=trampa>";</script>'
  + '<textarea><input></textarea></section></MAIN>';

for (const [nombre, caso, resultado = true] of [
  ['doctype', { que: 'doctype' }],
  ['atributo sin comillas con barras', { que: 'etiqueta', selector: 'main > img', atributo: 'src', valor: '/img/luna.png', cuenta: 1 }],
  ['elementos vacíos y atributo booleano', { que: 'etiqueta', selector: 'main > input[required][data-x="a > b"]', cuenta: 1 }],
  ['comentarios', { que: 'etiqueta', selector: 'img[alt=señuelo]', existe: false }],
  ['script sin etiquetas falsas', { que: 'etiqueta', selector: 'img[alt=trampa]', existe: false }],
  ['textarea sin etiquetas falsas', { que: 'etiqueta', selector: 'textarea input', existe: false }],
  ['descendientes y clases múltiples', { que: 'etiqueta', selector: 'main .grande.ficha > p#noticia' }],
  ['control del padre inmediato', { que: 'etiqueta', selector: 'main > p', existe: false }],
  ['selector inválido sin coincidencia', { que: 'etiqueta', selector: '>p' }, false],
  ['estilo anidado y selector agrupado', { que: 'css', selector: 'p', propiedad: 'color', valor: 'navy', contexto: ['@layer base', '@media (min-width: 20rem)'] }],
  ['comentario CSS sin declaración falsa', { que: 'css', selector: 'p', propiedad: 'display', existe: false }],
  ['CSS con signos y espacios en cadenas', { que: 'css', selector: '.ficha:has(a)', propiedad: 'content', valor: '"<a>; {  a  }"' }],
  ['última declaración sin punto y coma y comas en función', { que: 'css', selector: 'p', propiedad: 'background', valor: 'rgb(10, 20, 30)' }]
]) prueba('Tokenizador: ' + nombre, () => assert.equal(comprueba(documento, caso), resultado));

console.log('PHP: ' + (phpDisponible ? 'lint y casos de consola con runtime. Casos HTTP registrados.' : 'revisión estructural y salidas esperadas. Runtime PHP 8.1+ no disponible.'));
console.log('Capítulos: ' + capitulos + ' · ejemplos: ' + ejemplos + ' · ejercicios: ' + Web.ejercicios.length
  + ' · proyectos: ' + Web.proyectos.length + ' (' + pasos + ' pasos) · preguntas: ' + preguntas);
console.log(bien + ' bien, ' + mal + ' mal');
process.exitCode = mal ? 1 : 0;
