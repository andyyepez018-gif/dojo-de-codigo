(function (raiz) {
'use strict';

const inicio = `{
  const avisar = globalThis.postMessage.bind(globalThis);
  let total = 0;
  const escribir = (...valores) => {
    if (total >= 65536) return;
    const texto = (valores.map(valor => typeof valor === 'object' && valor !== null
      ? formatear(valor) : String(valor)).join(' ') + '\\n').slice(0, 65536 - total);
    total += texto.length;
    avisar({ tipo: 'salida', valor: texto });
  };
  function formatear(valor) {
    try { return JSON.stringify(valor) ?? String(valor); } catch { return String(valor); }
  }
  globalThis.console = { log: escribir, info: escribir, warn: escribir, error: escribir };
`;

const fuente = (codigo, entradas) => inicio +
  '  const cola = ' + JSON.stringify(entradas).replace(/[\u2028\u2029]/g, c => c === '\u2028' ? '\\u2028' : '\\u2029') + ';\n' +
  '  globalThis.readline = globalThis.prompt = () => cola.length ? cola.shift() : null;\n' +
  '  (async function () {\n' + codigo + '\n  })().then(\n' +
  "    () => avisar({ tipo: 'fin' }),\n" +
  "    error => avisar({ tipo: 'error', valor: { mensaje: String(error), stack: String(error?.stack || '') } })\n" +
  '  );\n}';
const lineas = inicio.split('\n').length + 2;

const VERSION_PHP = '8.4';
const BINARIO_PHP = '6733ae879e026f8b36961884052b87de4def4e15.wasm';
const INI_PHP = [
  'display_errors=0', 'html_errors=0', 'log_errors=1', 'error_log=/dev/stderr',
  'error_reporting=32767', 'allow_url_fopen=0', 'allow_url_include=0',
  'disable_classes=Vrzno',
  'disable_functions=vrzno_eval,vrzno_run,vrzno_timeout,vrzno_await,vrzno_env,vrzno_shared,vrzno_import,vrzno_target,vrzno_zval,fsockopen,pfsockopen,stream_socket_client,stream_socket_server,stream_socket_sendto,mail,dl,readline',
  'memory_limit=64M'
].join('\n');

let cargarPHP;
let instanciaPHP;
let flujosPHP;
function prepararPHP() {
  if (typeof module !== 'undefined' && module.exports) {
    return import('php-wasm/PhpNode').then(({ PhpNode }) => flujos =>
      new PhpNode({ version: VERSION_PHP, autoTransaction: false, ini: INI_PHP, ...flujos }));
  }
  const carpeta = raiz.dojoDirectorioPHP;
  const urlWasm = new URL(BINARIO_PHP, carpeta).href;
  const fetchLocal = raiz.fetch.bind(raiz);
  let bytesWasm;
  raiz.fetch = async url => {
    if (String(url) === 'data:,') return new Response('');
    if (String(url) !== urlWasm) throw new Error('PHP solo puede cargar su binario local.');
    bytesWasm ??= fetchLocal(urlWasm, { credentials: 'omit', redirect: 'error' }).then(r => {
      if (!r.ok) throw new Error('El binario PHP local no está disponible.');
      return r.arrayBuffer();
    });
    return new Response(await bytesWasm, { headers: { 'Content-Type': 'application/wasm' } });
  };
  raiz.WebSocket = raiz.XMLHttpRequest = undefined;
  // La distribución web inicializa una tabla de destinos SDL incluso sin usar SDL.
  // Son referencias de compatibilidad vacías, sin acceso a un documento real.
  raiz.document = Object.freeze({});
  raiz.window = Object.freeze({});
  return Promise.all([
    import(new URL('PhpBase.mjs', carpeta).href),
    import(new URL('php8.4-web.mjs', carpeta).href)
  ]).then(([{ PhpBase }, binario]) => flujos =>
    new PhpBase(Promise.resolve(binario), { version: VERSION_PHP, autoTransaction: false, ini: INI_PHP, ...flujos }));
}

function rutaProyecto(nombre) {
  const partes = nombre.split('/');
  if (partes.some(p => !p || p === '.' || p === '..' || /[\\\0]/.test(p))) {
    throw new Error('Ruta de archivo del proyecto no válida: ' + nombre);
  }
  return '/proyecto/' + nombre;
}

function literalPHP(valor) {
  return "'" + JSON.stringify(valor).replace(/[\\']/g, c => '\\' + c) + "'";
}

function erroresPHP(stderr, ejercicio) {
  const avisos = [];
  const lineas = stderr.replace(/\r\n/g, '\n').split('\n');
  for (let i = 0; i < lineas.length; i++) {
    const texto = lineas[i].replace(/^\[[^\]]+\]\s*/, '').trim();
    if (!texto) continue;
    const diagnostico = /^(?:PHP )?(Parse error|Fatal error|Warning|Notice|Deprecated):\s*(.*)$/.exec(texto);
    if (!diagnostico) {
      if (!/^(?:Stack trace:|#\d+\s|thrown in )/.test(texto)) avisos.push({ mensaje: texto, tipo: 'ejecucion' });
      continue;
    }
    const [, tipo, detalle] = diagnostico;
    const ubicacion = / in (\/proyecto\/.*?) on line (\d+)$/.exec(detalle) ||
      / in (\/proyecto\/.*):(\d+)$/.exec(detalle);
    let pista = {
      'Parse error': 'Error de sintaxis. Revisa los signos y las palabras de esa línea.',
      'Fatal error': 'PHP detuvo la ejecución por un error.',
      Warning: 'Advertencia de PHP.',
      Notice: 'Aviso de PHP.',
      Deprecated: 'PHP desaconseja usar esta función o sintaxis.'
    }[tipo];
    if (/Undefined variable/.test(detalle)) pista += ' Declara la variable antes de usarla.';
    if (/undefined function/i.test(detalle)) pista += ' Comprueba el nombre de la función y si está definida.';
    if (/Failed opening|Failed to open stream/i.test(detalle)) pista += ' Comprueba la ruta y los archivos del proyecto.';
    const mensaje = pista + ' ' + texto.replaceAll('/proyecto/', '');
    const archivo = ubicacion?.[1].slice('/proyecto/'.length);
    const categoria = tipo === 'Parse error' ? 'sintaxis' : /Allowed memory size.*exhausted/i.test(detalle) ? 'recursos' : 'ejecucion';
    avisos.push(ubicacion ? {
      ...(ejercicio && archivo === '.dojo-entrada.php' ? {} : { archivo }), linea: Number(ubicacion[2]), mensaje, tipo: categoria
    } : { mensaje, tipo: categoria });
  }
  return avisos;
}

function canalSalida(enviar) {
  const buffer = new Uint8Array(4096);
  const decoder = new TextDecoder();
  let pos = 0;
  let recibidos = 0;
  const vaciar = (stream = false) => {
    const texto = decoder.decode(buffer.subarray(0, pos), { stream });
    pos = 0;
    if (texto) enviar(texto);
  };
  return {
    byte(valor) {
      if (valor === null) return vaciar(true);
      if (recibidos >= 65536) return;
      buffer[pos++] = valor;
      recibidos++;
      if (pos === buffer.length || valor === 10) vaciar(true);
    },
    vaciar
  };
}

async function inicializarPHP() {
  if (instanciaPHP) return;
  cargarPHP ??= prepararPHP();
  const crear = await cargarPHP;
  instanciaPHP = crear({
    stdout: valor => flujosPHP?.salida.byte(valor),
    stderr: valor => flujosPHP?.diagnosticos.byte(valor)
  });
  await instanciaPHP.binary;
}

async function ejecutarPHP({ codigo, entradas, archivos, entrada, get, post }, avisar) {
  let stderr = '';
  const salida = canalSalida(texto => avisar({ tipo: 'salida', valor: texto }));
  const diagnosticos = canalSalida(texto => { stderr += texto; });
  const php = instanciaPHP;
  instanciaPHP = null;
  flujosPHP = { salida, diagnosticos };
  const { FS } = await php.binary;
  FS.mkdir('/proyecto');
  for (const [nombre, contenido] of Object.entries(archivos)) {
    const ruta = rutaProyecto(nombre);
    FS.mkdirTree(ruta.slice(0, ruta.lastIndexOf('/')));
    FS.writeFile(ruta, String(contenido));
  }
  // Respeta las líneas originales y permite mezclar bloques PHP con HTML.
  const ruta = rutaProyecto(entrada ?? '.dojo-entrada.php');
  if (entrada === undefined) FS.writeFile(ruta, codigo);
  FS.chdir(ruta.slice(0, ruta.lastIndexOf('/')));
  const bytes = new TextEncoder().encode(entradas.map(dato => dato + '\n').join(''));
  for (let pos = 0; pos < bytes.length; pos += 8192) php.input(bytes.subarray(pos, pos + 8192));
  const estado = await php.run('<?php ' +
    'if (!defined("STDIN")) define("STDIN", fopen("php://stdin", "r"));' +
    'if (!function_exists("readline")) { function readline($prompt = "") { echo $prompt; $linea = fgets(STDIN); return $linea === false ? false : rtrim($linea, "\\r\\n"); } }' +
    '$_GET = json_decode(' + literalPHP(get) + ', true);' +
    '$_POST = json_decode(' + literalPHP(post) + ', true);' +
    '$_REQUEST = array_replace($_GET, $_POST);' +
    '$_SERVER["REQUEST_METHOD"] = $_POST ? "POST" : "GET";' +
    '$_SERVER["QUERY_STRING"] = http_build_query($_GET, "", "&");' +
    '$_SERVER["SCRIPT_NAME"] = $_SERVER["PHP_SELF"] = json_decode(' + literalPHP('/' + (entrada ?? '.dojo-entrada.php')) + ');' +
    '$_SERVER["REQUEST_URI"] = $_SERVER["SCRIPT_NAME"] . ($_SERVER["QUERY_STRING"] === "" ? "" : "?" . $_SERVER["QUERY_STRING"]);' +
    '$_SERVER["HTTP_HOST"] = $_SERVER["SERVER_NAME"] = "localhost";' +
    'require json_decode(' + literalPHP(ruta) + ');');
  salida.vaciar();
  diagnosticos.vaciar();
  const errores = erroresPHP(stderr, entrada === undefined);
  if (estado && !errores.length) errores.push({ mensaje: 'PHP terminó con el código ' + estado + '.', tipo: 'ejecucion' });
  avisar({ tipo: 'fin', valor: errores });
}

async function atenderPHP(datos, avisar) {
  try {
    if (datos.tipo === 'preparar') {
      await inicializarPHP();
      avisar({ tipo: 'listo' });
    } else {
      await ejecutarPHP(datos, avisar);
    }
  } catch (error) {
    avisar({ tipo: 'fallo', valor: String(error.message || error) });
  } finally {
    flujosPHP = null;
  }
}

const PISTAS_PYTHON = {
  NameError: 'Nombre no definido. Comprueba cómo lo escribiste y dónde lo declaraste.',
  TypeError: 'La operación recibió un tipo de valor que no admite.',
  IndentationError: 'Revisa la sangría y alinea las instrucciones del mismo bloque.',
  TabError: 'Usa espacios o tabuladores de forma consistente en la sangría.',
  SyntaxError: 'Error de sintaxis. Revisa los signos y las palabras de esa línea.',
  ZeroDivisionError: 'La división o el resto tienen un divisor igual a cero.',
  IndexError: 'El índice está fuera del rango de la secuencia.',
  KeyError: 'La clave no existe en el diccionario.',
  ModuleNotFoundError: 'No se encontró el módulo. Revisa su nombre y los archivos del proyecto.'
};

const EJECUTAR_PYTHON = `
import io, json, os, sys, types

def ejecutar(codigo, ruta, entrada):
    sys.stdin = io.TextIOWrapper(io.BytesIO(entrada.encode("utf-8")), encoding="utf-8")
    sys.stdout.reconfigure(line_buffering=True, write_through=True)
    sys.stderr.reconfigure(line_buffering=True, write_through=True)
    sys.path[:0] = list(dict.fromkeys([os.getcwd(), "/proyecto"]))
    sys.argv = [ruta]
    principal = types.ModuleType("__main__")
    principal.__file__ = ruta
    sys.modules["__main__"] = principal
    try:
        exec(compile(codigo, ruta, "exec", dont_inherit=True), principal.__dict__)
    except BaseException as error:
        if isinstance(error, SystemExit) and error.code in (None, 0):
            return "null"
        archivo = linea = None
        traza = error.__traceback__
        while traza:
            nombre = traza.tb_frame.f_code.co_filename
            if nombre.startswith("/proyecto/"):
                archivo, linea = nombre, traza.tb_lineno
            traza = traza.tb_next
        if isinstance(error, SyntaxError) and (error.filename or "").startswith("/proyecto/"):
            archivo, linea = error.filename, error.lineno
        return json.dumps([type(error).__name__, str(error), archivo, linea])
    return "null"
`;

let instanciaPython;
async function inicializarPython() {
  if (instanciaPython) return;
  const node = typeof module !== 'undefined' && module.exports;
  const carpeta = raiz.dojoDirectorioPython;
  if (!node) {
    const recursos = new Set(['pyodide.asm.wasm', 'pyodide-lock.json', 'python_stdlib.zip']
      .map(nombre => new URL(nombre, carpeta).href));
    const fetchLocal = raiz.fetch.bind(raiz);
    raiz.fetch = (recurso, opciones) => {
      if (!recursos.has(String(recurso))) return Promise.reject(new Error('Python solo puede cargar su runtime local.'));
      return fetchLocal(recurso, { ...opciones, credentials: 'omit', redirect: 'error' });
    };
  }
  const { loadPyodide } = await (node ? import('pyodide') : import(new URL('pyodide.mjs', carpeta).href));
  instanciaPython = await loadPyodide({
    ...(node ? {} : { indexURL: carpeta, packageBaseUrl: carpeta }),
    jsglobals: Object.create(null)
  });
}

function ejecutarPython({ codigo, entradas, archivos, entrada }, avisar) {
  const python = instanciaPython;
  const { FS } = python;
  FS.mkdir('/proyecto');
  for (const [nombre, contenido] of Object.entries(archivos)) {
    const ruta = rutaProyecto(nombre);
    FS.mkdirTree(ruta.slice(0, ruta.lastIndexOf('/')));
    FS.writeFile(ruta, String(contenido));
  }
  const ruta = rutaProyecto(entrada ?? '.dojo-entrada.py');
  FS.chdir(ruta.slice(0, ruta.lastIndexOf('/')));
  const origen = entrada === undefined ? codigo : FS.readFile(ruta, { encoding: 'utf8' });
  const salida = canalSalida(texto => avisar({ tipo: 'salida', valor: texto }));
  python.setStdout({ raw: salida.byte });
  python.setStderr({ raw: salida.byte });
  const contexto = python.toPy({});
  let ejecutar;
  let diagnostico;
  try {
    python.runPython(EJECUTAR_PYTHON, { globals: contexto });
    ejecutar = contexto.get('ejecutar');
    diagnostico = JSON.parse(ejecutar(origen, ruta, entradas.map(dato => dato + '\n').join('')));
  } finally {
    ejecutar?.destroy();
    contexto.destroy();
    salida.vaciar();
  }
  const errores = [];
  if (diagnostico) {
    const [tipo, detalle, archivo, linea] = diagnostico;
    const pista = Object.hasOwn(PISTAS_PYTHON, tipo) ? PISTAS_PYTHON[tipo] + ' ' : '';
    errores.push({
      ...(archivo && (entrada !== undefined || archivo !== ruta) ? { archivo: archivo.slice('/proyecto/'.length) } : {}),
      ...(linea > 0 ? { linea } : {}),
      mensaje: pista + tipo + (detalle ? ': ' + detalle : '')
    });
  }
  avisar({ tipo: 'fin', valor: errores });
}

async function atenderPython(datos, avisar) {
  try {
    if (datos.tipo === 'preparar') {
      await inicializarPython();
      avisar({ tipo: 'listo' });
    } else {
      ejecutarPython(datos, avisar);
    }
  } catch (error) {
    avisar({ tipo: 'fallo', valor: String(error.message || error) });
  }
}

if (typeof module !== 'undefined' && module.exports) {
  const { parentPort, workerData } = require('node:worker_threads');
  if (parentPort && workerData?.lang === 'php') {
    parentPort.on('message', datos => atenderPHP(datos, mensaje => parentPort.postMessage(mensaje)));
  } else if (parentPort && workerData?.lang === 'python') {
    parentPort.on('message', datos => atenderPython(datos, mensaje => parentPort.postMessage(mensaje)));
  } else if (parentPort && workerData?.codigo !== undefined) {
    const vm = require('node:vm');
    const contexto = vm.createContext(Object.create(null), { codeGeneration: { strings: false, wasm: false } });
    // Solo se crean funciones dentro del contexto, sin entregar callbacks de Node.
    vm.runInContext('const mensajes = []; globalThis.postMessage = datos => mensajes.push(datos);', contexto);
    let fallo;
    try {
      vm.runInContext(fuente(workerData.codigo, workerData.entradas), contexto, { filename: 'alumno.js' });
    } catch (error) {
      const linea = Number(/alumno\.js:(\d+)/.exec(error?.stack)?.[1]) - lineas;
      fallo = { tipo: 'error', valor: { mensaje: String(error), linea, fase: 'sintaxis' } };
    }
    if (fallo) parentPort.postMessage(fallo);
    else {
      const publicar = () => {
        const mensajes = JSON.parse(vm.runInContext('JSON.stringify(mensajes.splice(0))', contexto));
        for (const mensaje of mensajes) {
          if (mensaje.tipo === 'error') {
            mensaje.valor.linea = Number(/alumno\.js:(\d+)/.exec(mensaje.valor.stack)?.[1]) - lineas;
            mensaje.valor.fase = 'ejecucion';
          }
          parentPort.postMessage(mensaje);
        }
        return mensajes.some(m => m.tipo === 'fin' || m.tipo === 'error');
      };
      setImmediate(() => {
        if (publicar()) return;
        const reloj = setInterval(() => { if (publicar()) clearInterval(reloj); }, 10);
      });
    }
  }
} else if (raiz.dojoDirectorioPHP) {
  raiz.onmessage = ({ data }) => atenderPHP(data, mensaje => raiz.postMessage(mensaje));
} else if (raiz.dojoDirectorioPython) {
  raiz.onmessage = ({ data }) => atenderPython(data, mensaje => raiz.postMessage(mensaje));
} else {
  raiz.TrabajadorWeb = { fuente, lineas };
}
})(typeof window === 'undefined' ? globalThis : window);
