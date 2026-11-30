'use strict';

const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { pathToFileURL, fileURLToPath } = require('node:url');
const { runInThisContext, constants } = require('node:vm');
const { Worker, parentPort, workerData } = require('node:worker_threads');
const { ejecutar, vistaPrevia, precargaPHP, precargaPython } = require('../ejecutor-web');

const bucle = '<?php $s = 0; for ($i = 0; $i < 1000000; $i++) $s += $i; echo $s;';
const auxiliar = '<?php function saludo() { return "hola"; }';
const principalPHP = '<?php require __DIR__ . "/ayuda.php"; echo saludo();';

async function medirPHP(familia) {
  const inicio = performance.now();
  let correr, escribir;
  if (familia === 'Sean Morris') {
    const { PhpNode } = await import('php-wasm/PhpNode');
    const php = new PhpNode({ version: '8.4', autoTransaction: false });
    let salida = '';
    php.onoutput = ({ detail: [texto] }) => { salida += texto; };
    correr = async ({ code, scriptPath }) => {
      salida = '';
      assert.equal(await php.run(code || '<?php require "' + scriptPath + '";'), 0);
      return salida;
    };
    escribir = (ruta, texto) => php.writeFile(ruta, texto);
  } else {
    const { PHP, loadPHPRuntime } = await import('@php-wasm/universal');
    const { getPHPLoaderModule } = await import('@php-wasm/node-8-4');
    const php = new PHP(await loadPHPRuntime(await getPHPLoaderModule()));
    correr = opciones => php.runStream(opciones).then(r => r.stdoutText);
    escribir = (ruta, texto) => php.writeFile(ruta, texto);
  }
  const version = await correr({ code: '<?php echo PHP_VERSION;' });
  const arranqueMs = performance.now() - inicio;
  await escribir('/ayuda.php', auxiliar);
  await escribir('/principal.php', principalPHP);
  const tiempos = { arranqueMs };
  for (const [nombre, opciones, esperado] of [
    ['echoMs', { code: '<?php echo "hola";' }, 'hola'],
    ['bucleMs', { code: bucle }, '499999500000'],
    ['includeMs', { scriptPath: '/principal.php' }, 'hola']
  ]) {
    const antes = performance.now();
    const salida = await correr(opciones);
    tiempos[nombre] = performance.now() - antes;
    assert.equal(salida, esperado);
  }
  return { version, ...tiempos };
}

async function benchmark() {
  for (const familia of ['Sean Morris', 'WordPress Playground']) {
    const muestras = [];
    for (let i = 0; i < 5; i++) {
      muestras.push(await new Promise((resolve, reject) => {
        const hilo = new Worker(__filename, { workerData: { familia } });
        hilo.once('message', resultado => { void hilo.terminate(); resolve(resultado); });
        hilo.once('error', reject);
        hilo.once('exit', codigo => reject(new Error('El benchmark terminó con código ' + codigo)));
      }));
    }
    const mediana = clave => muestras.map(m => m[clave]).sort((a, b) => a - b)[2].toFixed(3);
    console.log(familia, muestras[0].version,
      ...['arranqueMs', 'echoMs', 'bucleMs', 'includeMs'].map(k => k + '=' + mediana(k)));
    console.log(JSON.stringify(muestras));
  }
}

function arrancarPruebaWeb() {
  const raiz = join(__dirname, '..');
  globalThis.dojoDirectorioPHP = pathToFileURL(join(raiz, 'php') + '/').href;
  globalThis.fetch = async url => {
    parentPort.postMessage({ tipo: 'descarga', valor: String(url) });
    return new Response(readFileSync(fileURLToPath(url)), { headers: { 'Content-Type': 'application/wasm' } });
  };
  globalThis.eval = () => { throw new EvalError('La política de prueba prohíbe eval'); };
  globalThis.postMessage = mensaje => parentPort.postMessage(mensaje);
  const trabajador = readFileSync(join(raiz, 'trabajador-web.js'), 'utf8');
  runInThisContext('(function(module) {\n' + trabajador + '\n})(undefined)', {
    importModuleDynamically: constants.USE_MAIN_CONTEXT_DEFAULT_LOADER
  });
  parentPort.on('message', data => globalThis.onmessage({ data }));
}

async function probarBinarioWeb() {
  const hilo = new Worker(__filename, { workerData: { web: true } });
  let reloj;
  try {
    await new Promise((resolve, reject) => {
      let salida = '';
      let terminadas = 0;
      const descargas = [];
      const datos = {
        codigo: '<?php require "ayuda.php"; echo PHP_VERSION, " ", saludo(), " ", fgets(STDIN);',
        archivos: { 'ayuda.php': auxiliar }, entradas: ['web'], get: {}, post: {}
      };
      reloj = setTimeout(() => reject(new Error('Tiempo agotado al iniciar el binario web')), 10000);
      hilo.on('error', reject);
      hilo.on('message', ({ tipo, valor }) => {
        try {
          if (tipo === 'fallo') throw new Error(valor);
          if (tipo === 'descarga') descargas.push(valor);
          if (tipo === 'salida') salida += valor;
          if (tipo === 'listo') hilo.postMessage(datos);
          if (tipo !== 'fin') return;
          assert.deepEqual(valor, []);
          assert.equal(salida, '8.4.1 hola web\n');
          assert.equal(descargas.length, 1);
          assert.match(descargas[0], /\/php\/[a-f0-9]{40}\.wasm$/);
          if (++terminadas === 2) return resolve();
          salida = '';
          hilo.postMessage({ tipo: 'preparar' });
        } catch (error) { reject(error); }
      });
      hilo.postMessage({ tipo: 'preparar' });
    });
  } finally {
    clearTimeout(reloj);
    await hilo.terminate();
  }
}

async function probarNavegador() {
  const { chromium } = require('playwright');
  const docs = process.env.DOJO_DOCS || join(__dirname, '../docs');
  const pagina = readFileSync(join(docs, 'index.html'), 'utf8');
  const csp = /<meta http-equiv="Content-Security-Policy"[^>]*>/.exec(pagina)[0];
  const browser = await chromium.launch({ executablePath: process.env.DOJO_CHROMIUM });
  try {
    const page = await browser.newPage();
    await page.route('http://localhost/**', ruta => {
      const nombre = new URL(ruta.request().url()).pathname.slice(1);
      if (/^(?:ejecutor-web|trabajador-web)\.js$/.test(nombre)) {
        return ruta.fulfill({ path: join(docs, nombre), contentType: 'text/javascript' });
      }
      if (/^(?:php|python)\/[\w.-]+\.(?:mjs|wasm|zip|json)$/.test(nombre)) {
        const tipos = { mjs: 'text/javascript', wasm: 'application/wasm',
          zip: 'application/zip', json: 'application/json' };
        return ruta.fulfill({ path: join(docs, nombre),
          contentType: tipos[nombre.split('.').at(-1)] });
      }
      return ruta.fulfill({ contentType: 'text/html', body: '<!doctype html>' + csp +
        '<script src="trabajador-web.js"></script><script src="ejecutor-web.js"></script>' });
    });
    await page.goto('http://localhost/');
    const ejecutarEnPagina = codigo => page.evaluate(codigo =>
      window.EjecutorWeb.ejecutar({ lang: 'js', codigo, entradas: ['Ana'] }), codigo);
    const resultado = await ejecutarEnPagina('console.log(prompt(), typeof document, location.origin);\nfaltante();');
    assert.equal(resultado.salida, 'Ana undefined null\n');
    assert.equal(resultado.errores[0].linea, 2);
    assert.match(resultado.errores[0].mensaje, /Nombre no definido/);
    assert.equal(await page.evaluate(async () =>
      (await window.EjecutorWeb.ejecutar({ lang: 'js', codigo: 'while (true) {}', limiteMs: 300 })).cortado), true);
    const vista = await page.evaluate(() => new Promise((resolve, reject) => {
      const iframe = document.createElement('iframe');
      const reloj = setTimeout(() => reject(new Error('La vista no envió su consola')), 3000);
      window.addEventListener('message', evento => {
        if (evento.source !== iframe.contentWindow || evento.data?.tipo !== 'consola') return;
        clearTimeout(reloj);
        resolve(evento.data.valor);
      });
      iframe.setAttribute('sandbox', 'allow-scripts');
      iframe.srcdoc = window.EjecutorWeb.vistaPrevia({ archivos: {
        'index.html': '<link rel="stylesheet" href="tema.css"><main>hola</main><script src="main.js"></script>',
        'tema.css': 'main { color: red; }',
        'main.js': 'console.log(getComputedStyle(document.querySelector("main")).color)'
      } });
      document.body.append(iframe);
    }));
    assert.deepEqual(vista, { nivel: 'log', texto: 'rgb(255, 0, 0)' });
    const php = await page.evaluate(() => window.EjecutorWeb.ejecutar({
      lang: 'php', limiteMs: 12000, codigo: '<?php require "datos.php"; echo fgets(STDIN);',
      entradas: ['Ada'], archivos: { 'datos.php': '<?php echo PHP_VERSION . ": ";' }
    }));
    assert.deepEqual(php.errores, []);
    assert.equal(php.salida, '8.4.1: Ada\n');
    const python = await page.evaluate(() => window.EjecutorWeb.ejecutar({
      lang: 'python', codigo: 'import saludo\nprint(saludo.texto, input())',
      archivos: { 'saludo.py': 'texto = "Hola"' }, entradas: ['Ada']
    }));
    assert.deepEqual(python.errores, []);
    assert.equal(python.salida, 'Hola Ada\n');
  } finally {
    await browser.close();
  }
}

async function principal() {
  let bien = 0, mal = 0;
  async function caso(nombre, prueba) {
    try { await prueba(); bien++; }
    catch (error) { mal++; console.error(nombre, error); }
  }
  const js = (codigo, opciones) => ejecutar({ lang: 'js', codigo, ...opciones });
  await caso('consola', async () => {
    const r = await js('console.log("a", 1); console.info("b"); console.warn("c"); console.error("d")');
    assert.equal(r.salida, 'a 1\nb\nc\nd\n');
    assert.deepEqual(r.errores, []);
  });
  await caso('prompt', async () => {
    assert.equal((await js('console.log(prompt(), prompt(), prompt())', { entradas: ['Ana', 9] })).salida, 'Ana 9 null\n');
  });
  await caso('ReferenceError y salida parcial', async () => {
    const r = await js('console.log("inicio");\nfaltante();');
    assert.equal(r.salida, 'inicio\n');
    assert.equal(r.errores[0].linea, 2);
    assert.match(r.errores[0].mensaje, /Nombre no definido/);
  });
  await caso('SyntaxError', async () => {
    const r = await js('const a = 1;\nconst b = ;');
    assert.equal(r.errores[0].linea, 2);
    assert.match(r.errores[0].mensaje, /sintaxis/);
  });
  await caso('TypeError', async () => {
    const r = await js('1;\nlet x = 2;\nx();');
    assert.equal(r.errores[0].linea, 3);
    assert.match(r.errores[0].mensaje, /no es una función/);
  });
  await caso('corte y siguiente ejecución', async () => {
    assert.equal((await js('while (true) {}', { limiteMs: 250 })).cortado, true);
    assert.equal((await js('console.log("listo")')).salida, 'listo\n');
  });
  await caso('sin objetos de página ni Node', async () => {
    const r = await js('console.log(typeof document, typeof localStorage, typeof process, typeof require)');
    assert.equal(r.salida, 'undefined undefined undefined undefined\n');
  });
  await caso('vista previa autocontenida', () => {
    const html = vistaPrevia({ archivos: {
      'proyecto/index.html': '<link rel=stylesheet href="../tema.css"><script src="./main.js"></script><script src="https://example.org/x.js"></script><main>Dojo</main>',
      'tema.css': 'main { color: red; }',
      'proyecto/main.js': 'console.log("hola");'
    }, entrada: 'proyecto/index.html' });
    assert.match(html, /<style>main \{ color: red; \}<\/style>/);
    assert.match(html, /console\.log\(/);
    assert.match(html, /<main>Dojo<\/main>/);
    assert.match(html, /default-src 'none'/);
    assert.doesNotMatch(html, /example\.org/);
  });
  await caso('vista previa escapa código y CSS', () => {
    const html = vistaPrevia({ archivos: {
      'index.html': '<script src=x.js></script><link rel=stylesheet href=x.css>',
      'x.js': 'console.log("</script><img src=a>&");',
      'x.css': 'p::before { content: "</style>"; }'
    } });
    assert.match(html, /&lt;\/script>&lt;img src=a>&amp;/);
    assert.equal((html.match(/<\/script>/g) || []).length, 1);
    assert.equal((html.match(/<\/style>/g) || []).length, 1);
  });
  await caso('hash CSP del arranque', () => {
    const html = vistaPrevia({ archivos: {} });
    const fuente = /<script[^>]*>([\s\S]*?)<\/script>/.exec(html)[1];
    const hash = createHash('sha256').update(fuente).digest('base64');
    assert.ok(html.includes("'sha256-" + hash + "'"));
  });
  await caso('PHP binario web en un hilo, sin eval y con una sola descarga local', probarBinarioWeb);
  if (process.argv.includes('--navegador')) await caso('navegador y CSP del montaje', probarNavegador);
  let instalado = true;
  try {
    require.resolve('php-wasm/PhpNode');
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error;
    instalado = false;
    console.log('PHP omitido: falta la dependencia de desarrollo php-wasm.');
  }
  if (instalado) {
    const php = (codigo, opciones) => ejecutar({ lang: 'php', codigo, limiteMs: 8000, ...opciones });
    await caso('PHP precarga compartida y carga lenta fuera del plazo', async () => {
      const hilos = require('node:worker_threads');
      let creados = 0;
      let atrasos = 2;
      hilos.Worker = class extends Worker {
        constructor(...args) { super(...args); creados++; }
        emit(evento, mensaje, ...resto) {
          if (evento === 'message' && mensaje.tipo === 'listo' && atrasos > 0) {
            atrasos--;
            setTimeout(() => super.emit(evento, mensaje, ...resto), 500);
            return true;
          }
          return super.emit(evento, mensaje, ...resto);
        }
      };
      try {
        const precarga = precargaPHP();
        const segunda = precargaPHP();
        const progreso = [];
        const r = await php('<?php echo "listo";', { limiteMs: 400, alProgreso: texto => progreso.push(texto) });
        assert.deepEqual(await Promise.all([precarga, segunda]), [true, true]);
        assert.equal(creados, 1);
        assert.equal(r.cortado, false);
        assert.equal(r.salida, 'listo');
        assert.ok(r.ms >= 500);
        assert.deepEqual(progreso, ['Preparando PHP…']);
      } finally {
        hilos.Worker = Worker;
      }
    });
    await caso('PHP entrada real en subcarpeta y diagnóstico relativo', async () => {
      const r = await php('<?php echo "ignorado";', { entrada: 'admin/index.php', archivos: {
        'admin/index.php': '<?php require "lib.php"; require __DIR__ . "/../config.php";\necho __FILE__, "|", __DIR__;',
        'admin/lib.php': '<?php echo "lib|";\necho $faltante;',
        'config.php': '<?php echo "config|";'
      } });
      assert.equal(r.salida, 'lib|config|/proyecto/admin/index.php|/proyecto/admin');
      assert.deepEqual(r.errores.map(({ archivo, linea }) => [archivo, linea]), [['admin/lib.php', 2]]);
      const fallo = await php('', { entrada: 'admin/index.php', archivos: {
        'admin/index.php': '<?php\necho ;'
      } });
      assert.equal(fallo.errores[0].archivo, 'admin/index.php');
      assert.equal(fallo.errores[0].linea, 2);
    });
    await caso('PHP $_SERVER y $_REQUEST para GET y POST', async () => {
      const codigo = '<?php echo json_encode([$_SERVER["REQUEST_METHOD"], $_SERVER["QUERY_STRING"],' +
        '$_SERVER["SCRIPT_NAME"], $_SERVER["PHP_SELF"], $_SERVER["REQUEST_URI"], $_SERVER["HTTP_HOST"],' +
        '$_SERVER["SERVER_NAME"], $_REQUEST["q"]]);';
      for (const [metodo, post, valor] of [['GET', {}, 'a b'], ['POST', { q: 'form' }, 'form']]) {
        const r = await php('', { entrada: 'admin/index.php', archivos: { 'admin/index.php': codigo },
          get: { q: 'a b' }, post });
        assert.deepEqual(r.errores, []);
        assert.deepEqual(JSON.parse(r.salida), [metodo, 'q=a+b', '/admin/index.php',
          '/admin/index.php', '/admin/index.php?q=a+b', 'localhost', 'localhost', valor]);
      }
    });
    for (const [nombre, codigo, esperado, opciones] of [
      ['echo', '<?php echo "hola";', 'hola'],
      ['bucle', bucle, '499999500000'],
      ['arreglos', '<?php echo implode(",", [1, 2, 3]);', '1,2,3'],
      ['funciones', '<?php function doble($n) { return $n * 2; } echo doble(4);', '8'],
      ['clases', '<?php class A { function valor() { return 7; } } echo (new A)->valor();', '7'],
      ['include relativo', '<?php require "sub/principal.php";', 'hola',
        { archivos: { 'sub/principal.php': principalPHP, 'sub/ayuda.php': auxiliar } }],
      ['GET y POST', '<?php echo $_GET["modo"], ":", $_POST["nombre"], ":", $_POST["opciones"][0];',
        "alta:O'Brien:uno", { get: { modo: 'alta' }, post: { nombre: "O'Brien", opciones: ['uno'] } }],
      ['htmlspecialchars', '<?php echo htmlspecialchars("<b>");', '&lt;b&gt;'],
      ['STDIN UTF-8, readline y fin de archivo', '<?php echo fgets(STDIN), readline("> "); var_export(fgets(STDIN));',
        'Ágata\n> línea dosfalse', { entradas: ['Ágata', 'línea dos'] }],
      ['sin red ni puente PHP–JS', '<?php echo json_encode([ini_get("allow_url_fopen"), function_exists("fsockopen"), get_extension_funcs("vrzno"), get_class_methods("Vrzno")]);',
        '["0",false,[],[]]']
    ]) {
      await caso('PHP ' + nombre, async () => {
        const r = await php(codigo, opciones);
        assert.deepEqual(r.errores, []);
        assert.equal(r.salida, esperado);
      });
    }
    await caso('PHP HTML con vista previa', async () => {
      const r = await php('<p><?= htmlspecialchars("<Dojo>") ?></p>');
      assert.equal(r.salida, '<p>&lt;Dojo&gt;</p>');
      assert.match(r.html, /<p>&lt;Dojo&gt;<\/p>/);
    });
    await caso('PHP Parse error con línea', async () => {
      const r = await php('<?php\necho "hola";\necho ;');
      assert.equal(r.errores[0].linea, 3);
      assert.match(r.errores[0].mensaje, /Error de sintaxis/);
    });
    await caso('PHP Warning y Fatal error con línea', async () => {
      const r = await php('<?php\necho $faltante;\nnoExiste();');
      assert.deepEqual(r.errores.map(e => e.linea), [2, 3]);
      assert.match(r.errores[0].mensaje, /Declara la variable/);
      assert.match(r.errores[1].mensaje, /PHP detuvo la ejecución/);
    });
    await caso('PHP se puede cortar terminando el hilo', async () => {
      const r = await php('<?php echo "entró\n"; flush(); while (true) {}', { limiteMs: 3500 });
      assert.equal(r.salida, 'entró\n');
      assert.equal(r.cortado, true);
      const siguiente = await php('<?php echo isset($_POST["nombre"]) ? "fuga" : "listo";');
      assert.equal(siguiente.salida, 'listo');
    });
  }
  const python = (codigo, opciones) => ejecutar({ lang: 'python', codigo, ...opciones });
  await caso('Python imprime Unicode y conserva stdout y stderr', async () => {
    const r = await python("import sys\nprint('¡Hola!')\nprint('aviso', file=sys.stderr)");
    assert.equal(r.salida, '¡Hola!\naviso\n');
    assert.deepEqual(r.errores, []);
  });
  await caso('Python lee input y sys.stdin hasta EOF', async () => {
    const r = await python("import sys\nprint(input('Nombre: '))\nprint(repr(input()))\nprint(repr(sys.stdin.read()))",
      { entradas: ['Luz', '', 'última'] });
    assert.equal(r.salida, "Nombre: Luz\n''\n'última\\n'\n");
    assert.deepEqual(r.errores, []);
  });
  await caso('Python importa archivos del proyecto y de la carpeta de entrada', async () => {
    const r = await python(undefined, {
      entrada: 'src/inicio.py',
      archivos: {
        'src/inicio.py': 'from local import uno\nfrom utilidades import dos\nprint(uno + dos)',
        'src/local.py': 'uno = 1', 'utilidades.py': 'dos = 2'
      }
    });
    assert.equal(r.salida, '3\n');
    assert.deepEqual(r.errores, []);
  });
  await caso('Python lee datos del proyecto con open', async () => {
    const r = await python("with open('datos.txt', encoding='utf-8') as f:\n    print(f.read(), end='')",
      { archivos: { 'datos.txt': 'pingüino\n' } });
    assert.equal(r.salida, 'pingüino\n');
    assert.deepEqual(r.errores, []);
  });
  await caso('Python ubica errores de ejecución y sintaxis en el archivo importado', async () => {
    for (const [fuente, mensaje] of [
      ['x = 1\nx / 0', /divisor igual a cero.*ZeroDivisionError/],
      ['x = 1\nx = (', /Error de sintaxis.*SyntaxError/]
    ]) {
      const r = await python('import utilidades', { archivos: { 'utilidades.py': fuente } });
      assert.equal(r.errores[0].archivo, 'utilidades.py');
      assert.equal(r.errores[0].linea, 2);
      assert.match(r.errores[0].mensaje, mensaje);
    }
  });
  await caso('Python corta un bucle y permite volver a ejecutar', async () => {
    const precarga = precargaPython();
    const estados = [];
    const r = await python("print('entró')\nwhile True:\n    pass", {
      limiteMs: 1000, alProgreso: estado => estados.push(estado)
    });
    assert.equal(await precarga, true);
    assert.deepEqual(estados, ['Preparando Python…']);
    assert.equal(r.salida, 'entró\n');
    assert.equal(r.cortado, true);
    const siguiente = await python("print('listo')");
    assert.equal(siguiente.salida, 'listo\n');
    assert.deepEqual(siguiente.errores, []);
  });
  await caso('Python admite f-strings, comprensiones, diccionarios, clases y dataclasses', async () => {
    const r = await python(`
from dataclasses import dataclass

@dataclass
class Cuadrado:
    lado: int

    def area(self):
        return self.lado ** 2

areas = {n: Cuadrado(n).area() for n in [i for i in range(1, 4)]}
print(f"Áreas: {areas}")
`);
    assert.equal(r.salida, 'Áreas: {1: 1, 2: 4, 3: 9}\n');
    assert.deepEqual(r.errores, []);
  });
  console.log(`${bien} bien, ${mal} mal`);
  if (mal) process.exitCode = 1;
}

if (workerData?.web) {
  arrancarPruebaWeb();
} else if (parentPort) {
  medirPHP(workerData.familia).then(datos => parentPort.postMessage(datos))
    .catch(error => { setImmediate(() => { throw error; }); });
} else {
  const tarea = process.argv.includes('--benchmark') ? benchmark : principal;
  tarea().catch(error => { console.error(error); process.exitCode = 1; });
}
