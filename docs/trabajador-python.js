/* Hilo de Python del Laboratorio: CPython real (Pyodide) con input() en vivo, paso a paso y diagnósticos.
   Cada hilo ejecuta UN programa (así cada ejecución empieza limpia); python-lab.js tiene uno de reserva ya cargado.

   Mensajes que recibe:
     {tipo:'preparar'}
     {tipo:'correr', codigo, entradas:[...], vivo:bool, finArchivo:bool, traza:bool, maxPasos, semilla}
     {tipo:'entrada', texto}      respuesta a 'pide' (texto null = fin de la entrada, como Ctrl+D)
   Mensajes que envía:
     {tipo:'listo', vivo:bool, version}     vivo = puede pausar en input() (JSPI)
     {tipo:'eventos', nuevos:[{t:'out'|'err'|'in', s}]}
     {tipo:'pide'}                         el programa espera una línea
     {tipo:'fin', error, traza, faltaDato, cortada}
     {tipo:'fallo', mensaje}               no se pudo cargar Python (error del laboratorio) */
(function (raiz) {
'use strict';

const ARCHIVO = '/lab/programa.py';

const ARNES = String.raw`
import sys, builtins, types, random, traceback

ARCHIVO = "/lab/programa.py"
MAX_SALIDA = 2_000_000


class FaltaDato(BaseException):
    """La entrada preparada se acabó (modo sin pausa)."""


class TrazaCortada(BaseException):
    """El paso a paso llegó a su límite de pasos."""


class SalidaExcesiva(BaseException):
    """El programa escribió demasiado."""


class _Salida:
    encoding = "utf-8"
    errors = "strict"

    def __init__(self, tipo, escribir):
        self._tipo = tipo
        self._escribir = escribir
        self.total = 0
        self.buffer = _Bytes(self)

    def write(self, s):
        if not isinstance(s, str):
            raise TypeError("write() argument must be str, not " + type(s).__name__)
        if s:
            _estado["salida"] += len(s)
            if _estado["salida"] > MAX_SALIDA:
                raise SalidaExcesiva()
            self._escribir(self._tipo, s)
        return len(s)

    def writelines(self, lineas):
        for l in lineas:
            self.write(l)

    def flush(self):
        pass

    def isatty(self):
        return False

    def writable(self):
        return True

    def readable(self):
        return False

    def fileno(self):
        raise OSError("la consola del Dojo no tiene descriptor de archivo")


class _Bytes:
    """sys.stdout.buffer: escribe bytes (UTF-8) en la misma consola."""

    def __init__(self, texto):
        self._texto = texto

    def write(self, b):
        self._texto.write(bytes(b).decode("utf-8", "replace"))
        return len(b)

    def flush(self):
        pass


class _Entrada:
    encoding = "utf-8"
    errors = "strict"

    def __init__(self, leer):
        self._leer = leer

    def readline(self, limite=-1):
        linea = self._leer()
        return "" if linea is None else linea + "\n"

    def read(self, n=-1):
        partes = []
        while True:
            l = self.readline()
            if not l:
                break
            partes.append(l)
        return "".join(partes)

    def readlines(self):
        return self.read().splitlines(True)

    def __iter__(self):
        return self

    def __next__(self):
        l = self.readline()
        if not l:
            raise StopIteration
        return l

    def isatty(self):
        return False

    def readable(self):
        return True

    def writable(self):
        return False

    def fileno(self):
        raise OSError("la consola del Dojo no tiene descriptor de archivo")

    def close(self):
        pass


_estado = {"salida": 0}

TIPOS = {
    int: "entero (int)", float: "decimal (float)", str: "texto (str)", bool: "booleano (bool)",
    list: "lista", tuple: "tupla", dict: "diccionario (dict)", set: "conjunto (set)",
    frozenset: "conjunto (frozenset)", complex: "complejo", bytes: "bytes", type(None): "None",
    range: "rango (range)",
}


def _tipo(v):
    return TIPOS.get(type(v), type(v).__name__)


_SEGUROS = (int, float, complex, bool, str, bytes, type(None), range)


def _repr_seguro(v, prof=0):
    """repr() sin llamar a código del alumno: los objetos de sus clases se muestran como <Clase>.
    Así el paso a paso no cambia lo que hace el programa (un __repr__ propio podría imprimir o cambiar datos)."""
    t = type(v)
    if t in _SEGUROS:
        return repr(v)
    if prof > 3:
        return "…"
    if t in (list, tuple, set, frozenset):
        elems = [_repr_seguro(x, prof + 1) for x in list(v)[:30]] + (["…"] if len(v) > 30 else [])
        if t is list:
            return "[" + ", ".join(elems) + "]"
        if t is tuple:
            return "(" + ", ".join(elems) + ("," if len(v) == 1 else "") + ")"
        return ("{" + ", ".join(elems) + "}") if v else t.__name__ + "()"
    if t is dict:
        pares = [_repr_seguro(k, prof + 1) + ": " + _repr_seguro(x, prof + 1) for k, x in list(v.items())[:30]]
        return "{" + ", ".join(pares + (["…"] if len(v) > 30 else [])) + "}"
    if getattr(t, "__module__", "") in ("builtins", "fractions", "decimal", "datetime", "collections"):
        try:
            return repr(v)
        except BaseException:
            pass
    return "<" + t.__name__ + ">"


def _muestra(v):
    try:
        r = _repr_seguro(v)
    except BaseException:
        r = "<" + type(v).__name__ + ">"
    return r if len(r) <= 120 else r[:117] + "..."


def _visible(nombre, v):
    if nombre.startswith("__") or nombre in ("_",):
        return False
    if isinstance(v, (types.ModuleType, types.FunctionType, types.BuiltinFunctionType, type)):
        return False
    return True


def _diagnostico(error, codigo):
    """Lo que se sabe del error, sin traducir (la traducción está en diagnostico-python.js)."""
    pila = []
    t = error.__traceback__
    while t is not None:
        f = t.tb_frame
        if f.f_code.co_filename == ARCHIVO:
            pila.append([f.f_code.co_name, t.tb_lineno])
        t = t.tb_next
    info = {
        "clase": type(error).__name__,
        "mensaje": str(error),
        "linea": pila[-1][1] if pila else None,
        "columna": None, "columna_fin": None,
        "pila": pila,
        "sugerencia": None,
        "modulo": getattr(error, "name", None) if isinstance(error, ImportError) else None,
        "nombre": getattr(error, "name", None) if isinstance(error, (NameError, AttributeError)) else None,
        "del_programa": bool(pila),
        "traza_original": "".join(traceback.format_exception(error)).replace(ARCHIVO, "programa.py")[-4000:],
    }
    if isinstance(error, SyntaxError):
        info["mensaje"] = error.msg
        if error.filename == ARCHIVO:
            info["linea"] = error.lineno
            info["columna"] = error.offset
            info["columna_fin"] = getattr(error, "end_offset", None)
            info["del_programa"] = True
    # Las sugerencias «Did you mean» de CPython salen del propio traceback
    # (con el traceback completo: para NameError CPython busca el parecido en las variables del marco)
    try:
        ultima = "".join(traceback.format_exception(error)).rstrip().splitlines()[-1]
        if "Did you mean" in ultima:
            resto = ultima.split("Did you mean", 1)[1]
            info["sugerencia"] = resto.split("'")[1] if resto.count("'") >= 2 else resto.strip(" :?'\".")
    except BaseException:
        pass
    return info


import gc


def _foto_base():
    """Estado limpio del intérprete, para dejarlo igual después de cada programa."""
    return {
        "modulos": {n: (m, dict(m.__dict__)) for n, m in list(sys.modules.items()) if m is not None and hasattr(m, "__dict__")},
        "builtins": dict(builtins.__dict__),
        "recursion": sys.getrecursionlimit(),
        "path": list(sys.path),
        "meta_path": list(sys.meta_path),
        "path_hooks": list(sys.path_hooks),
        "entorno": dict(__import__("os").environ),
        "cwd": __import__("os").getcwd(),
    }


_BASE = None


def limpiar():
    """Deja Python como recién cargado: quita módulos nuevos y deshace cambios en los que ya estaban."""
    global _BASE
    if _BASE is None:
        return
    # los archivos que creó el programa en su carpeta (/lab) no pasan al siguiente
    import os as _os, shutil as _shutil
    try:
        for nombre in _os.listdir("/lab"):
            ruta = "/lab/" + nombre
            if _os.path.isdir(ruta) and not _os.path.islink(ruta):
                _shutil.rmtree(ruta, ignore_errors=True)
            else:
                _os.remove(ruta)
    except OSError:
        pass
    for n in list(sys.modules):
        if n not in _BASE["modulos"]:
            del sys.modules[n]
    for n, (m, d) in _BASE["modulos"].items():
        sys.modules[n] = m
        if n == "__main__":
            continue
        actual = m.__dict__
        try:
            for k in [k for k in actual if k not in d]:
                del actual[k]
            for k, v in d.items():
                if actual.get(k, _BASE) is not v:
                    actual[k] = v
        except (TypeError, AttributeError):
            pass
    builtins.__dict__.clear()
    builtins.__dict__.update(_BASE["builtins"])
    sys.setrecursionlimit(_BASE["recursion"])
    sys.path[:] = _BASE["path"]
    sys.meta_path[:] = _BASE["meta_path"]
    sys.path_hooks[:] = _BASE["path_hooks"]
    sys.path_importer_cache.clear()
    entorno = __import__("os").environ
    entorno.clear()
    entorno.update(_BASE["entorno"])
    sys.settrace(None)
    try:
        __import__("os").chdir(_BASE["cwd"])
    except OSError:
        pass
    gc.collect()


def compilar(codigo):
    """Solo comprueba la sintaxis (para marcar errores mientras se escribe). Devuelve None o el diagnóstico."""
    try:
        compile(codigo, ARCHIVO, "exec", dont_inherit=True)
        return None
    except SyntaxError as error:
        return _diagnostico(error, codigo)
    except (ValueError, TypeError) as error:
        return {"clase": type(error).__name__, "mensaje": str(error), "linea": None, "pila": [], "del_programa": True}


def correr(codigo, entradas, leer_vivo, escribir, con_traza, max_pasos, semilla, fin_archivo=False):
    """Ejecuta el programa. Devuelve un dict con error, traza, faltaDato y cortada."""
    global _BASE
    if _BASE is None:
        _BASE = _foto_base()
    try:
        return _correr(codigo, entradas, leer_vivo, escribir, con_traza, max_pasos, semilla, fin_archivo)
    finally:
        limpiar()


def _correr(codigo, entradas, leer_vivo, escribir, con_traza, max_pasos, semilla, fin_archivo=False):
    cola = list(entradas)

    # Con datos preparados (fin_archivo), leer sys.stdin cuando ya no quedan da fin de archivo, como en CPython.
    # input() sigue avisando que falta un dato. Sin esa marca (modo que se repite), los dos piden el dato.
    def leer(de_stdin=False):
        sys.stdout.flush()
        if cola:
            linea = cola.pop(0)
        elif leer_vivo is not None:
            linea = leer_vivo()
        elif de_stdin and fin_archivo:
            return None
        else:
            raise FaltaDato()
        if linea is None:
            return None
        linea = str(linea)
        escribir("in", linea + "\n")
        return linea

    def entrada(prompt=""):
        if prompt != "":
            sys.stdout.write(str(prompt))
        linea = leer()
        if linea is None:
            raise EOFError("EOF when reading a line")
        return linea

    salida = _Salida("out", escribir)
    errores = _Salida("err", escribir)
    # Canal del lienzo (turtle): cada operación de dibujo viaja como una línea JSON en eventos «dib»
    import json as _json
    lienzo = types.ModuleType("__dojo_lienzo__")
    lienzo.enviar = lambda op: escribir("dib", _json.dumps(op) + "\n")
    sys.modules["__dojo_lienzo__"] = lienzo
    sys.stdout, sys.stderr = salida, errores
    sys.stdin = _Entrada(lambda: leer(True))
    builtins.input = entrada
    random.seed(semilla)

    principal = types.ModuleType("__main__")
    principal.__file__ = "programa.py"
    principal.__builtins__ = builtins
    sys.modules["__main__"] = principal
    sys.argv = ["programa.py"]

    pasos = []
    resultado = {"error": None, "traza": None, "faltaDato": False, "cortada": False, "pasos": 0}

    def foto(frame):
        vistos, vars_ = set(), []
        es_funcion = frame.f_code.co_name != "<module>"
        for n, v in list(frame.f_locals.items()):
            if _visible(n, v) and n not in vistos:
                vistos.add(n)
                vars_.append({"n": n, "v": _muestra(v), "t": _tipo(v), "donde": "local" if es_funcion else ""})
        if es_funcion:
            for n, v in list(frame.f_globals.items()):
                if _visible(n, v) and n not in vistos:
                    vistos.add(n)
                    vars_.append({"n": n, "v": _muestra(v), "t": _tipo(v), "donde": "global"})
        return vars_

    def pila_de(frame):
        nombres = []
        f = frame
        while f is not None:
            if f.f_code.co_filename == ARCHIVO and f.f_code.co_name != "<module>":
                nombres.append(f.f_code.co_name)
            f = f.f_back
        return nombres[::-1]

    def rastreo(frame, evento, arg):
        if frame.f_code.co_filename != ARCHIVO:
            return None
        if evento == "line":
            if len(pasos) >= max_pasos:
                resultado["cortada"] = True
                raise TrazaCortada()
            pasos.append({"linea": frame.f_lineno, "vars": foto(frame), "salida": _estado["salida_util"](), "desde": 0, "pila": pila_de(frame)})
        return rastreo

    try:
        compilado = compile(codigo, ARCHIVO, "exec", dont_inherit=True)
    except SyntaxError as error:
        resultado["error"] = _diagnostico(error, codigo)
        return resultado

    ultimo_frame = {}
    try:
        if con_traza:
            sys.settrace(rastreo)
        try:
            exec(compilado, principal.__dict__)
        finally:
            sys.settrace(None)
            ultimo_frame["g"] = principal.__dict__
    except FaltaDato:
        resultado["faltaDato"] = True
    except TrazaCortada:
        pass
    except SalidaExcesiva:
        resultado["error"] = {"clase": "SalidaExcesiva", "mensaje": "", "linea": None, "pila": [], "del_programa": False}
    except SystemExit as error:
        if error.code not in (None, 0):
            # sys.exit("mensaje") escribe el mensaje y termina con código 1, como en CPython: no es un final bueno
            if isinstance(error.code, str):
                errores.write(error.code + "\n")
            resultado["error"] = {"clase": "SystemExit", "mensaje": str(error.code), "linea": None, "pila": [], "del_programa": True}
    except BaseException as error:
        resultado["error"] = _diagnostico(error, codigo)
        if con_traza:
            pasos.append({"linea": resultado["error"]["linea"] or 0, "vars": [], "salida": _estado["salida_util"](), "desde": 0, "pila": [], "error": resultado["error"]["clase"] + ": " + resultado["error"]["mensaje"]})
    if con_traza:
        if resultado["error"] is None and not resultado["faltaDato"] and not resultado["cortada"]:
            g = ultimo_frame.get("g", {})
            vars_ = [{"n": n, "v": _muestra(v), "t": _tipo(v), "donde": ""} for n, v in list(g.items()) if _visible(n, v)]
            pasos.append({"linea": 0, "vars": vars_, "salida": _estado["salida_util"](), "desde": 0, "pila": [], "fin": True})
        resultado["traza"] = pasos
    return resultado
`;

let py = null, puedePausar = false, enviar = () => {}, fetchLocalTurtle = null;
let esperaEntrada = null;          // resolver de la línea que espera input() en modo vivo
let pendientes = [], ultimoEnvio = 0, textoUtil = 0;

function vacia() {
  if (pendientes.length) { enviar({ tipo: 'eventos', nuevos: pendientes }); pendientes = []; }
  ultimoEnvio = Date.now();
}
function escribir(tipo, s) {
  const u = pendientes[pendientes.length - 1];
  if (u && u.t === tipo) u.s += s; else pendientes.push({ t: tipo, s });
  if (tipo === 'out') textoUtil += s.length;
  if (Date.now() - ultimoEnvio > 40) vacia();
}

async function preparar(directorio) {
  if (py) return;
  const enNode = typeof process !== 'undefined' && process.versions && process.versions.node && typeof window === 'undefined' && !raiz.dojoDirectorioPython;
  let cargar;
  if (enNode) ({ loadPyodide: cargar } = await import('pyodide'));
  else {
    // El runtime solo puede leer sus propios archivos locales: nada de red.
    const permitidos = new Set(['pyodide.asm.wasm', 'pyodide-lock.json', 'python_stdlib.zip'].map(n => new URL(n, directorio).href));
    const fetchLocal = raiz.fetch.bind(raiz);
    fetchLocalTurtle = url => fetchLocal(url, { credentials: 'omit', redirect: 'error' });
    raiz.fetch = (recurso, opciones) => permitidos.has(String(recurso))
      ? fetchLocal(recurso, { ...opciones, credentials: 'omit', redirect: 'error' })
      : Promise.reject(new Error('Python del Dojo solo carga su runtime local.'));
    ({ loadPyodide: cargar } = await import(new URL('pyodide.mjs', directorio).href));
  }
  py = await cargar({ ...(enNode ? {} : { indexURL: directorio, packageBaseUrl: directorio }), jsglobals: Object.create(null), stdout: () => {}, stderr: () => {} });
  py.FS.mkdirTree('/lab'); py.FS.chdir('/lab');
  /* turtle para el navegador (python/dojo-turtle.py): el de Python necesita tkinter, que aquí no existe */
  try {
    const fuente = enNode ? require('node:fs').readFileSync(require('node:path').join(__dirname, 'python', 'dojo-turtle.py'), 'utf8')
      : await (await fetchLocalTurtle(new URL('dojo-turtle.py', directorio).href)).text();
    py.FS.mkdirTree('/dojo'); py.FS.writeFile('/dojo/turtle.py', fuente);
    py.runPython('import sys\nif "/dojo" not in sys.path: sys.path.insert(0, "/dojo")');
  } catch (e) { /* sin turtle: import turtle dará el aviso de módulo no disponible */ }
  py.runPython(ARNES, { globals: py.globals });
  // input() en vivo necesita JSPI (WebAssembly.Suspending): Chrome/Edge 137+ y Node 24. Sin JSPI se repite el programa.
  try { puedePausar = typeof WebAssembly.Suspending === 'function' && !!py.runPython('from pyodide.ffi import run_sync\nTrue'); } catch (e) { puedePausar = false; }
}

async function correr(m) {
  pendientes = []; textoUtil = 0; ultimoEnvio = Date.now();
  const vivo = !!m.vivo && puedePausar;
  const g = py.globals;
  g.set('_dojo_codigo', String(m.codigo));
  g.set('_dojo_entradas', py.toPy((m.entradas || []).map(String)));
  g.set('_dojo_escribir', escribir);
  g.set('_dojo_traza', !!m.traza);
  g.set('_dojo_max', m.maxPasos || 3000);
  g.set('_dojo_semilla', m.semilla == null ? 1 : m.semilla);
  g.set('_dojo_fin', !!m.finArchivo);
  g.set('_dojo_util', () => textoUtil);
  g.set('_dojo_pide', () => new Promise(resolve => { vacia(); esperaEntrada = resolve; enviar({ tipo: 'pide' }); }));
  py.runPython('_estado["salida"] = 0\n_estado["salida_util"] = _dojo_util');
  let r;
  try {
    const llamada = puedePausar && vivo
      ? 'from pyodide.ffi import run_sync as _rs\n_dojo_r = correr(_dojo_codigo, _dojo_entradas, lambda: _rs(_dojo_pide()), _dojo_escribir, _dojo_traza, _dojo_max, _dojo_semilla, _dojo_fin)\n_dojo_r'
      : '_dojo_r = correr(_dojo_codigo, _dojo_entradas, None, _dojo_escribir, _dojo_traza, _dojo_max, _dojo_semilla, _dojo_fin)\n_dojo_r';
    const res = puedePausar ? await py.runPythonAsync(llamada) : py.runPython(llamada);
    r = res.toJs({ dict_converter: Object.fromEntries, create_pyproxies: false });
    res.destroy && res.destroy();
  } catch (e) {
    vacia();
    enviar({ tipo: 'fin', error: { clase: 'ErrorInterno', mensaje: String(e && e.message || e).slice(-1500), linea: null, pila: [], del_programa: false }, traza: null, faltaDato: false, cortada: false });
    return;
  }
  vacia();
  enviar({ tipo: 'fin', error: r.error || null, traza: r.traza || null, faltaDato: !!r.faltaDato, cortada: !!r.cortada });
}

async function atender(m) {
  try {
    if (m.tipo === 'preparar') { await preparar(raiz.dojoDirectorioPython); enviar({ tipo: 'listo', vivo: puedePausar, version: py.runPython('import sys\nsys.version.split()[0]') }); }
    else if (m.tipo === 'correr') await correr(m);
    else if (m.tipo === 'compilar') {
      py.globals.set('_dojo_codigo', String(m.codigo));
      const r = py.runPython('compilar(_dojo_codigo)');
      enviar({ tipo: 'compilado', id: m.id, error: r && r.toJs ? r.toJs({ dict_converter: Object.fromEntries, create_pyproxies: false }) : null });
      if (r && r.destroy) r.destroy();
    }
    else if (m.tipo === 'entrada' && esperaEntrada) { const r = esperaEntrada; esperaEntrada = null; r(m.texto == null ? undefined : String(m.texto)); }   // undefined llega a Python como None (null sería jsnull)
  } catch (e) {
    enviar({ tipo: 'fallo', mensaje: String(e && e.message || e) });
  }
}

if (typeof require === 'function' && typeof module !== 'undefined' && module.exports) {
  const { parentPort } = require('node:worker_threads');
  if (parentPort) { enviar = m => parentPort.postMessage(m); parentPort.on('message', atender); }
  module.exports = { ARCHIVO };
} else {
  enviar = m => raiz.postMessage(m);
  raiz.onmessage = e => atender(e.data);
  if (raiz.dojoPendientes) { const p = raiz.dojoPendientes; raiz.dojoPendientes = null; p.forEach(e => atender(e.data)); }
}
})(typeof self !== 'undefined' ? self : globalThis);
