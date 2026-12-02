// Pruebas de las rutas web: npm ci && node pruebas/web.test.js
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { readFileSync } = require('node:fs');
const EjecutorWeb = require('../ejecutor-web.js');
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

// Carga el corrector que usa Estudio, con el ejecutor real y sin montar la interfaz.
const navegador = { Web, EjecutorWeb };
vm.runInNewContext(readFileSync(require.resolve('../vista-estudio-web.js'), 'utf8'),
  { window: navegador }, { timeout: 250 });
const comprobacionesRuntime = [];
const pruebaRuntime = (nombre, verificar) => comprobacionesRuntime.push([nombre, verificar]);

function sinErrores(resultado) {
  assert.equal(resultado.cortado, false, 'La ejecución se interrumpió');
  assert.equal(resultado.errores.length, 0, resultado.errores.map(e => e.mensaje).join('\n'));
}

function ejecutaJs(codigo, caso = {}) {
  const salida = [];
  const consola = (...args) => salida.push(args.join(' '));
  const ctx = vm.createContext({
    console: { log: consola, info: consola, warn: consola, error: consola },
    entrada: caso.entrada || []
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

const salidasEjemplosPhp = {
  peticion: '<p>Hola desde PHP</p>',
  variables: 'Ana tiene 2 turnos',
  decisiones: 'Correcto',
  bucles: '9',
  listas: 'fruta',
  funciones: '10',
  texto: 'pan y fruta',
  formularios: 'Hola, Ana &amp; Luis',
  objetos: 'Turno 3',
  errores: 'Divisor cero',
  seguridad: 'Válida',
  moderno: 'listo / pendiente'
};
function validaCasoPhp(caso) {
  assert.equal(typeof caso.espera, 'string');
  if ('entradas' in caso) assert.ok(Array.isArray(caso.entradas) && caso.entradas.every(e => typeof e === 'string'));
  if (caso.peticion) {
    assert.match(caso.peticion.metodo, /^(GET|POST)$/);
    assert.ok(Number.isInteger(caso.estado) && caso.estado >= 100 && caso.estado <= 599);
    if (caso.peticion.campos) assert.equal(typeof caso.peticion.campos, 'object');
  }
}
async function salidaPhp(codigo, caso = {}, archivos) {
  const { metodo, campos = {} } = caso.peticion || {};
  const resultado = await EjecutorWeb.ejecutar({
    lang: 'php', codigo, archivos, entrada: caso.archivo, entradas: caso.entradas,
    get: metodo === 'GET' ? campos : {}, post: metodo === 'POST' ? campos : {},
    limiteMs: caso.limiteMs ?? 8000
  });
  sinErrores(resultado);
  return resultado.salida;
}
pruebaRuntime('El ejecutor carga PHP 8.4 WASM', async () => {
  assert.match(await salidaPhp('<?php echo PHP_VERSION;'), /^8\.4\./);
});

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
        else if (lang !== 'php') {
          assert.ok(comprueba(e.codigo, { que: 'doctype' }));
          assert.ok(comprueba(e.codigo, { que: 'etiqueta', selector: 'html > body', cuenta: 1 }));
          if (lang === 'css') assert.ok(comprueba(e.codigo, { que: 'etiqueta', selector: 'head > style', cuenta: 1 }));
        }
      });
      if (lang === 'php') pruebaRuntime(nombre + ': salida en PHP WASM', async () => {
        assert.ok(Object.hasOwn(salidasEjemplosPhp, c.id));
        // El ejemplo ejecuta bcrypt dos veces en WASM con el costo por defecto de PHP.
        const caso = c.id === 'seguridad' ? { ...s.ej, limiteMs: 45000 } : s.ej;
        assert.equal(await salidaPhp(caso.codigo, caso), salidasEjemplosPhp[c.id]);
      });
      if (lang === 'js') pruebaRuntime(nombre + ': salida en el ejecutor web', async () => {
        const r = await EjecutorWeb.ejecutar({ lang, codigo: s.ej.codigo, entradas: s.ej.entradas });
        sinErrores(r);
        assert.ok(texto(r.salida), 'El ejemplo no mostró nada');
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
    if (lang === 'php') prueba(e.id + ': formato PHP', () => {
      assert.equal(e.runtime, 'php');
      e.pruebas.forEach(validaCasoPhp);
    });
    if (lang === 'js') prueba(e.id + ': los dos programas se cargan', () => {
      ejecutaJs(e.solucion);
      ejecutaJs(e.inicio);
    });
    let aciertosInicio = 0;
    let aciertosInicioRuntime = 0;
    e.pruebas.forEach((caso, i) => {
      const nombre = e.id + ': caso ' + (i + 1);
      if (lang === 'php') {
        pruebaRuntime(nombre + ' en PHP WASM', async () => {
          assert.equal(await salidaPhp(e.solucion, caso), caso.espera);
          if (await salidaPhp(e.inicio, caso) === caso.espera) aciertosInicioRuntime++;
        });
        return;
      }
      if (lang === 'js') {
        prueba(nombre + ' en node:vm', () => {
          compruebaJs(e.solucion, caso);
          try {
            compruebaJs(e.inicio, caso);
            aciertosInicio++;
          } catch {
            // Un resultado distinto o una excepción cuenta como fallo del inicio.
          }
        });
        pruebaRuntime(nombre + ' con el corrector de Estudio', async () => {
          const solucion = await navegador.ComprobarWeb.caso(lang, caso, e.solucion);
          const inicio = await navegador.ComprobarWeb.caso(lang, caso, e.inicio);
          assert.equal(solucion.ok, true, solucion.detalle);
          if (inicio.ok) aciertosInicioRuntime++;
        });
      } else prueba(nombre, () => {
        validaEstructural(caso);
        assert.ok(comprueba(e.solucion, caso), JSON.stringify(caso));
        if (comprueba(e.inicio, caso)) aciertosInicio++;
      });
    });
    if (lang !== 'php') prueba(e.id + ': inicio incompleto', () => {
      assert.ok(aciertosInicio < e.pruebas.length);
    });
    if (lang === 'js' || lang === 'php') pruebaRuntime(e.id + ': inicio incompleto en el ejecutor web', () => {
      assert.ok(aciertosInicioRuntime < e.pruebas.length);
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
      }
      if (i) assert.deepEqual(paso.archivos, proyecto.pasos[i - 1].solucion);
      assert.notDeepEqual(paso.archivos, paso.solucion);
      assert.ok(lista(paso.pruebas));
    });
    if (paso.solucion['procesar.php'] && !paso.pruebas.some(c => c.archivo.endsWith('.php'))) {
      pruebaRuntime(paso.id + ': los archivos iniciales del servidor se ejecutan', async () => {
        const archivo = 'procesar.php';
        assert.equal(await salidaPhp(paso.solucion[archivo], { archivo }, paso.solucion), 'Pendiente');
      });
    }
    paso.pruebas.forEach((caso, j) => {
      const nombre = paso.id + ': caso ' + (j + 1);
      if (caso.archivo.endsWith('.php')) pruebaRuntime(nombre + ' en PHP WASM', async () => {
        validaCasoPhp(caso);
        const salida = await salidaPhp(paso.solucion[caso.archivo], caso, paso.solucion);
        if (caso.peticion) assert.ok(salida.includes(caso.espera), 'Mostró: ' + salida);
        else assert.equal(salida, caso.espera);
      });
      else if (caso.archivo.endsWith('.js')) pruebaRuntime(nombre + ' con el corrector de Estudio', async () => {
        const r = await navegador.ComprobarWeb.caso('js', caso, paso.solucion[caso.archivo], paso.solucion);
        assert.equal(r.ok, true, r.detalle);
      });
      prueba(nombre, () => {
        textos(caso, 'archivo');
        const codigo = paso.solucion[caso.archivo];
        assert.ok(texto(codigo));
        if (caso.archivo.endsWith('.js')) compruebaJs(codigo, caso);
        else if (!caso.archivo.endsWith('.php')) {
          validaEstructural(caso);
          const html = caso.archivo.endsWith('.css') ? '<style>' + codigo + '</style>' : codigo;
          assert.ok(comprueba(html, caso), JSON.stringify(caso));
        }
      });
    });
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

async function termina() {
  for (const [nombre, verificar] of comprobacionesRuntime) {
    try {
      await verificar();
      bien++;
    } catch (error) {
      mal++;
      console.log('✗ ' + nombre + ' → ' + error.message);
    }
  }
  console.log('Comprobaciones con el ejecutor web: ' + comprobacionesRuntime.length);
  console.log('Capítulos: ' + capitulos + ' · ejemplos: ' + ejemplos + ' · ejercicios: ' + Web.ejercicios.length
    + ' · proyectos: ' + Web.proyectos.length + ' (' + pasos + ' pasos) · preguntas: ' + preguntas);
  console.log(bien + ' bien, ' + mal + ' mal');
  process.exitCode = mal ? 1 : 0;
}
termina().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
