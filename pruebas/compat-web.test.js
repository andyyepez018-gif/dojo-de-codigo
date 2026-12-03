'use strict';
const assert = require('node:assert/strict');
const { runInNewContext } = require('node:vm');
const { ejecutar, vistaPrevia } = require('../ejecutor-web');

async function principal() {
  const js = (codigo, opciones) => ejecutar({ lang: 'js', codigo, ...opciones });
  const r = await js([
    'class Saludo { async saluda(nombre) { return "Hola " + nombre; } }',
    'try { throw new Error("prueba"); } catch (error) { console.log(error.message); }',
    'console.log(await new Saludo().saluda(readline()), prompt());'
  ].join('\n'), { entradas: ['Ana', '20'] });
  assert.deepEqual([r.salida, r.errores], ['prueba\nHola Ana 20\n', []]);

  for (const [codigo, tipo, linea] of [
    ['await Promise.resolve();\nnoExiste()', 'ejecucion', 2],
    ['console.log("antes");\nconst n = ;', 'sintaxis', 2],
    ['// Entrada válida para un motor con ESM\nimport { dato } from "./datos.js";', 'limitacion', 2],
    ['await Promise.resolve();\nthrow new SyntaxError("en ejecución");', 'ejecucion', 2]
  ]) {
    const ruta = 'src/main.js';
    const { errores } = await js(undefined, { entrada: ruta, archivos: { [ruta]: codigo, 'src/datos.js': 'export const dato = 1;' } });
    assert.deepEqual([errores[0]?.tipo, errores[0]?.linea, errores[0]?.archivo], [tipo, linea, ruta], errores[0]?.mensaje);
  }

  const html = vistaPrevia({ entrada: 'src/index.html', archivos: {
    'src/index.html': '<link rel=stylesheet href="../tema.css">\n<script>\nconsole.log("local")\n</script>\n<script src="./main.js?v=1"></script>\n<script type=module>export const a = 1</script>',
    'src/main.js': 'noExiste();', 'tema.css': 'main { color: red; }'
  } });
  assert.match(html, /<style>main \{ color: red; \}<\/style>/);
  const [, atributos, arranque] = /<script data-dojo="([^"]+)">([\s\S]*?)<\/script>/.exec(html);
  const datos = JSON.parse(atributos.replace(/&(?:quot|lt|amp);/g, s => ({ '&quot;': '"', '&lt;': '<', '&amp;': '&' })[s]));
  assert.deepEqual(datos.scripts, ['\nconsole.log("local")\n', 'noExiste();']);
  assert.deepEqual(datos.ubicaciones, [{ archivo: 'src/index.html', linea: 2 }, { archivo: 'src/main.js', linea: 1 }]);
  const eventos = {}, mensajes = [];
  let siguiente = 0;
  runInNewContext(arranque, {
    addEventListener: (tipo, fn) => { eventos[tipo] = fn; },
    parent: { postMessage: m => mensajes.push(m) },
    console: { log() {}, info() {}, warn() {}, error() {} },
    Blob: class {},
    URL: { createObjectURL: () => 'blob:local/' + ++siguiente, revokeObjectURL() {} },
    document: {
      currentScript: { dataset: { dojo: JSON.stringify(datos) } },
      createElement: () => ({}),
      head: { append(script) {
        eventos.error({ message: 'Nombre ausente', filename: script.src, lineno: 2 });
        script.onload();
      } }
    }
  });
  await eventos.DOMContentLoaded();
  assert.deepEqual(mensajes.map(m => m.valor.texto), [
    'La vista previa del Dojo todavía no admite módulos JavaScript.',
    'src/index.html:3 · Nombre ausente', 'src/main.js:2 · Nombre ausente'
  ]);

  const php = opciones => ejecutar({ lang: 'php', ...opciones });
  const archivos = {
    'src/index.php': '<?php\ninclude __DIR__ . "/ayuda.php";\n$datos = ["nombre" => trim(fgets(STDIN)), "nota" => 4.5];\necho (new Informe())->imprimir($datos);',
    'src/ayuda.php': '<?php\nfunction nota($n) { return sprintf("%.2f", $n); }\nclass Informe { function imprimir($d) { return json_encode(["nombre" => $d["nombre"], "nota" => nota($d["nota"])]); } }'
  };
  const ok = await php({ entrada: 'src/index.php', archivos, entradas: ['Ana'] });
  assert.deepEqual([ok.salida, ok.errores], ['{"nombre":"Ana","nota":"4.50"}', []]);
  const errorPhp = await php({ entrada: 'src/index.php', archivos: { ...archivos, 'src/ayuda.php': '<?php\nfunction nota() {\n  $n = ;\n}' } });
  const e = errorPhp.errores[0];
  assert.deepEqual([e?.tipo, e?.archivo, e?.linea], ['sintaxis', 'src/ayuda.php', 3], e?.mensaje);
  const fallo = await php({ codigo: '<?php echo 1;', archivos: { '../invalido.php': '' } });
  assert.equal(fallo.errores[0]?.tipo, 'interno');
  console.log('9 bien, 0 mal');
}

principal().catch(error => { console.error(error); process.exitCode = 1; });
