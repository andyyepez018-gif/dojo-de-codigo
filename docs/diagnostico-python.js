/* Explica en español los errores de CPython (los que da Python de verdad) sin cambiar su sentido.
   Entrada: lo que devuelve trabajador-python.js ({clase, mensaje, linea, columna, pila, modulo, nombre, sugerencia,
   del_programa}). Salida: { tipo, clase, message, pista, linea, columna, original, deQuien }.
   tipo: 'sintaxis' | 'ejecucion' | 'modulo-inexistente' | 'modulo-externo' | 'modulo-no-disponible' | 'limitacion'
         | 'recursos' | 'interrumpido' | 'entrada' | 'interno'.
   deQuien: 'alumno' (hay que cambiar el programa) o 'laboratorio' (el código puede estar bien; es un límite del Dojo).
   Regla: nunca se dice que el código está mal cuando el problema es del laboratorio. */
(function (raiz) {
'use strict';

/* Módulos de la biblioteca estándar que no pueden funcionar dentro de un navegador */
const NO_NAVEGADOR = new Set(['tkinter', '_tkinter', 'turtledemo', 'idlelib', 'curses', 'msvcrt', 'winsound', 'winreg',
  'readline', 'termios', 'tty', 'pty', 'multiprocessing', 'concurrent', 'dbm', 'venv', 'ensurepip', 'lib2to3', 'pydoc_data']);
/* Bibliotecas externas conocidas (se instalan con pip; no son parte de Python) */
const EXTERNAS = new Set(['numpy', 'pandas', 'matplotlib', 'scipy', 'requests', 'pygame', 'flask', 'django', 'sympy', 'PIL', 'pillow',
  'sklearn', 'seaborn', 'bs4', 'colorama', 'rich', 'termcolor', 'openpyxl', 'pytest', 'fastapi', 'kivy', 'customtkinter', 'pyautogui']);

const comillas = s => `«${s}»`;
const PATRONES = [
  // ── Sintaxis ──
  [/^unterminated triple-quoted string literal/, () => ['Un texto con comillas triples («"""» o «\'\'\'») se abre aquí y nunca se cierra.', 'Busca las tres comillas que lo cierran; tienen que ser del mismo tipo que las que lo abren.']],
  [/^unterminated string literal/, () => ['Falta cerrar las comillas de este texto.', 'Un texto empieza y termina con la misma comilla en la misma línea. Para varias líneas usa comillas triples («"""»).']],
  [/^unterminated f-string literal/, () => ['Falta cerrar las comillas de esta f-string.', 'Revisa que la f-string termine con la misma comilla con la que empieza.']],
  [/^'(.)' was never closed/, m => [`El ${comillas(m[1])} que se abre aquí nunca se cierra.`, 'Cada paréntesis, corchete o llave que abres necesita su pareja.']],
  [/^unmatched '(.)'/, m => [`Sobra un ${comillas(m[1])}: no hay nada abierto que cierre.`, 'Cuenta los que abres y los que cierras en esta línea y las anteriores.']],
  [/^closing parenthesis '(.)' does not match opening parenthesis '(.)'/, m => [`Cierras con ${comillas(m[1])} algo que se abrió con ${comillas(m[2])}.`, 'Cada uno se cierra con su pareja: ( ), [ ], { }.']],
  [/^expected ':'/, () => ['Falta «:» al final de esta línea.', 'if, elif, else, for, while, def, class, try y except terminan con dos puntos.']],
  [/^expected an indented block after '(\w+)' statement on line (\d+)/, m => [`Las líneas que van dentro del ${m[1]} (línea ${m[2]}) necesitan sangría.`, 'Ponles 4 espacios al inicio, más que a la línea del ' + m[1] + '.']],
  [/^expected an indented block after function definition on line (\d+)/, m => [`El cuerpo de la función (línea ${m[1]}) necesita sangría.`, 'Las líneas de dentro de la función van con 4 espacios más.']],
  [/^expected an indented block after class definition on line (\d+)/, m => [`El cuerpo de la clase (línea ${m[1]}) necesita sangría.`, 'Las líneas de dentro de la clase van con 4 espacios más.']],
  [/^expected an indented block/, () => ['Aquí debía empezar un bloque con sangría.', 'Las líneas de dentro de un bloque van con 4 espacios más que su cabecera.']],
  [/^unexpected indent/, () => ['Esta línea tiene sangría y no debería.', 'Solo llevan sangría las líneas que van dentro de un bloque (if, for, def…). Alinéala con la anterior.']],
  [/^unindent does not match any outer indentation level/, () => ['La sangría de esta línea no coincide con la de ningún bloque de arriba.', 'Alinéala exactamente con el bloque al que pertenece (mismo número de espacios).']],
  [/^inconsistent use of tabs and spaces/, () => ['Mezclas tabuladores y espacios en la sangría.', 'Usa solo espacios (4 por nivel). Selecciona el bloque y vuelve a sangrarlo.']],
  [/^invalid non-printable character U\+00A0/, () => ['Hay espacios «especiales» (espacio duro) que Python no acepta. Suele pasar al copiar código de una página o un chat.', 'Borra la sangría de esa línea y vuelve a escribirla con la barra espaciadora.']],
  [/^invalid non-printable character (U\+\w+)/, m => [`Hay un carácter invisible (${m[1]}) que Python no acepta. Suele venir de copiar y pegar.`, 'Borra ese trozo y vuelve a escribirlo a mano.']],
  [/^invalid character '(.)' \((U\+\w+)\)/, m => [`El carácter ${comillas(m[1])} no vale en Python (fuera de un texto).`, /[“”‘’]/.test(m[1]) ? 'Son comillas tipográficas: cámbialas por comillas rectas " o \'.' : 'Bórralo o escríbelo dentro de comillas si es parte de un texto.']],
  [/^Missing parentheses in call to 'print'/, () => ['A print le faltan los paréntesis.', 'En Python 3 se escribe  print("hola") , con paréntesis.']],
  [/^invalid syntax\. Perhaps you forgot a comma\?/, () => ['Python no entiende esta línea: parece que falta una coma.', 'Entre los elementos de una lista o los argumentos de una función va una coma.']],
  [/^invalid syntax\. Maybe you meant '==' or ':=' instead of '='\?/, () => ['Aquí hay un «=» donde Python esperaba una comparación.', 'Para comparar se usa «==»; «=» guarda un valor.']],
  [/^cannot assign to (.+?)(?: here)?\. Maybe you meant '==' instead of '='\?/, m => [`No se puede guardar un valor en ${m[1]}.`, 'Si querías comparar, usa «==».']],
  [/^cannot assign to (.+)/, m => [`No se puede guardar un valor en ${m[1]}.`, 'A la izquierda del «=» va el nombre de una variable.']],
  [/^invalid decimal literal/, () => ['Hay un número pegado a letras.', 'Los nombres de variable no pueden empezar por un número, y entre un número y una palabra va un operador.']],
  [/^'return' outside function/, () => ['«return» solo puede ir dentro de una función.', 'Revisa la sangría: quizá la línea quedó fuera del def.']],
  [/^'break' outside loop/, () => ['«break» solo puede ir dentro de un bucle.', 'Revisa la sangría: quizá la línea quedó fuera del for o del while.']],
  [/^'continue' not properly in loop/, () => ['«continue» solo puede ir dentro de un bucle.', 'Revisa la sangría.']],
  [/^expected 'except' or 'finally' block/, () => ['Un try necesita su except o su finally.', 'Después del bloque try escribe  except Exception as e:  (o el error concreto).']],
  [/^invalid syntax/, () => ['Python no entiende esta línea tal como está escrita.', 'Revisa los signos (paréntesis, comillas, dos puntos, comas) cerca de la marca.']],
  // ── Ejecución ──
  [/^name '(\w+)' is not defined/, m => [`${comillas(m[1])} no existe: no hay ninguna variable, función ni módulo con ese nombre (todavía).`, 'Revisa cómo lo escribiste (mayúsculas incluidas) y que esté definido o importado ANTES de esta línea.']],
  [/^cannot access local variable '(\w+)' where it is not associated with a value/, m => [`Usas la variable local ${comillas(m[1])} antes de darle un valor dentro de la función.`, 'Si querías la de fuera, pásala como parámetro (o usa global con cuidado).']],
  [/^can only concatenate str \(not "(\w+)"\) to str/, m => [`No se puede unir un texto con un ${m[1]} usando «+».`, 'Convierte el número a texto con str(...) o usa una f-string: f"Total: {total}".']],
  [/^unsupported operand type\(s\) for (.+): '(\w+)' and '(\w+)'/, m => [`La operación «${m[1]}» no funciona entre un ${m[2]} y un ${m[3]}.`, m[2] === 'str' || m[3] === 'str' ? 'Lo que llega de input() es texto: conviértelo con int(...) o float(...) antes de operar.' : 'Revisa qué tipo tiene cada valor.']],
  [/^'(\w+)' object is not callable/, m => [`Un valor de tipo ${m[1]} se está usando como si fuera una función (con paréntesis).`, '¿Le pusiste a una variable el mismo nombre que a una función?']],
  [/^'(\w+)' object is not subscriptable/, m => [`Un valor de tipo ${m[1]} no se puede indexar con [ ].`, 'Solo se indexan listas, textos, tuplas y diccionarios.']],
  [/^'(\w+)' object is not iterable/, m => [`Un valor de tipo ${m[1]} no se puede recorrer.`, m[1] === 'int' ? 'Para contar hasta un número usa range(n).' : 'Se recorren listas, textos, diccionarios, rangos…']],
  [/^'(\w+)' object has no attribute '(\w+)'/, m => [`Un ${m[1]} no tiene ${comillas(m[2])}.`, 'Revisa el nombre del método o atributo y sobre qué valor lo usas.']],
  [/^module '(\w+)' has no attribute '(\w+)'/, m => [`El módulo ${comillas(m[1])} no tiene nada llamado ${comillas(m[2])}.`, 'Revisa el nombre (mayúsculas incluidas).']],
  [/^(\w+)\(\) takes (\d+) positional arguments? but (\d+) (?:was|were) given/, m => [`${m[1]}() recibe ${m[2]} argumento(s) y se le pasaron ${m[3]}.`, 'Cuenta los argumentos de la llamada y los parámetros del def.']],
  [/^(\w+)\(\) missing (\d+) required positional arguments?: (.+)/, m => [`A ${m[1]}() le faltan argumentos: ${m[3]}.`, 'Pásale todos los datos que pide su def.']],
  [/^invalid literal for int\(\) with base 10: (.+)/, m => [`${m[1]} no es un número entero, así que int() no lo puede convertir.`, 'Si puede tener decimales usa float(...). Si es texto, comprueba lo que escribió el usuario.']],
  [/^could not convert string to float: (.+)/, m => [`${m[1]} no es un número, así que float() no lo puede convertir.`, 'Comprueba lo que escribió el usuario (los decimales van con punto: 3.5).']],
  [/^(?:float )?division by zero|^integer division or modulo by zero|^division by zero/, () => ['Se intentó dividir entre cero.', 'Antes de dividir comprueba con un if que el divisor no sea 0.']],
  [/^list index out of range/, () => ['La posición pedida no existe en la lista.', 'Las posiciones van de 0 a len(lista) - 1.']],
  [/^string index out of range/, () => ['La posición pedida no existe en el texto.', 'Las posiciones van de 0 a len(texto) - 1.']],
  [/^tuple index out of range/, () => ['La posición pedida no existe en la tupla.', 'Las posiciones van de 0 a len(tupla) - 1.']],
  [/^maximum recursion depth exceeded/, () => ['La función se llamó a sí misma demasiadas veces.', '¿Falta el caso base, o la llamada no se acerca a él?']],
  [/^math domain error/, () => ['Esa operación matemática no tiene resultado para ese valor (por ejemplo la raíz de un negativo o el logaritmo de 0).', 'Comprueba el valor antes de llamar a la función.']],
  [/^EOF when reading a line/, () => ['El programa pidió un dato y ya no había más.', 'Escribe el dato en la consola, o prepáralo en «Datos de entrada».']],
];

function explica(info, opciones = {}) {
  const clase = info && info.clase || 'Error', msj = String(info && info.mensaje || '');
  const original = clase + (msj ? ': ' + msj : '');
  const base = { clase, original, linea: info && info.linea || 0, columna: info && info.columna || 0, sugerencia: info && info.sugerencia || null, pila: info && info.pila || [], detalle: info && info.traza_original || '' };
  const da = (tipo, deQuien, message, pista) => Object.assign(base, { tipo, deQuien, message, pista });

  if (clase === 'ErrorInterno') return da('interno', 'laboratorio', 'Falló el laboratorio, no tu programa.', 'Prueba otra vez. Si se repite, avísale a tu instructor con una captura. Detalle: ' + msj.slice(-300));
  if (clase === 'CargaFallida') return da('interno', 'laboratorio', 'No se pudo preparar Python en este aparato.', msj || 'La primera vez necesitas conexión a internet. Después funciona sin ella.');
  if (clase === 'FaltaDato') return da('entrada', 'alumno', 'El programa pidió un dato y no había ninguno preparado.', 'Escribe los datos de entrada, uno por línea.');
  if (clase === 'SalidaExcesiva') return da('recursos', 'alumno', 'El programa escribió demasiado texto (más de 2 millones de caracteres) y se detuvo.', '¿Un bucle que no termina y que imprime en cada vuelta?');
  if (clase === 'TiempoAgotado') return da('recursos', 'alumno', `El programa tardó demasiado (más de ${msj} s) y se detuvo.`, '¿Un bucle que no termina? Revisa la condición del while o que la variable del bucle cambie en cada vuelta.');
  if (clase === 'MemoryError') return da('recursos', 'alumno', 'El programa se quedó sin memoria.', '¿Una lista que crece sin parar?');
  if (clase === 'KeyboardInterrupt') return da('interrumpido', 'alumno', 'Detuviste el programa.', '');
  if (clase === 'SystemExit') return da('ejecucion', 'alumno', `El programa terminó con sys.exit(${msj}).`, 'Un código distinto de 0 indica que terminó con un problema.');

  if (clase === 'ModuleNotFoundError' || clase === 'ImportError') {
    const mod = String(info.modulo || (/'([^']+)'/.exec(msj) || [])[1] || '').split('.')[0];
    if (NO_NAVEGADOR.has(mod)) return da('modulo-no-disponible', 'laboratorio', `${comillas(mod)} es parte de Python, pero no puede funcionar dentro de un navegador.`, mod === 'tkinter' ? 'Las ventanas de escritorio no existen en el navegador. Para dibujar aquí usa  import turtle  (sí funciona en el laboratorio). Tu código puede estar bien: pruébalo en tu PC con Python instalado.' : 'Tu código puede estar bien: es un límite del laboratorio. Pruébalo en tu PC con Python instalado.');
    if (EXTERNAS.has(mod) || /included in the Pyodide distribution/.test(msj)) return da('modulo-externo', 'laboratorio', `${comillas(mod)} es una biblioteca externa: no viene con Python, se instala con pip.`, 'El laboratorio todavía no instala bibliotecas externas. Tu código puede estar bien; en tu PC: pip install ' + mod + '.');
    if (/removed from the Python standard library in the Pyodide/.test(msj)) return da('modulo-no-disponible', 'laboratorio', `${comillas(mod)} es parte de Python, pero no está disponible en el navegador.`, 'Es un límite del laboratorio, no de tu código.');
    if (clase === 'ImportError' && /cannot import name '(\w+)'/.test(msj)) { const n = /cannot import name '(\w+)'/.exec(msj)[1]; return da('ejecucion', 'alumno', `El módulo ${comillas(mod)} no tiene nada llamado ${comillas(n)}.`, 'Revisa el nombre (mayúsculas incluidas).'); }
    return da('modulo-inexistente', 'alumno', `No existe ningún módulo llamado ${comillas(mod)}.`, 'Revisa cómo está escrito. Los módulos de Python vienen en minúsculas: math, random, ast, operator, json…');
  }
  if (clase === 'OSError' && /Errno (52|138|58)|not (implemented|supported)/i.test(msj) && !(info.del_programa && info.pila && info.pila.length && /open/.test(msj)))
    return da('limitacion', 'laboratorio', 'Esa operación del sistema (procesos, red o similar) no está disponible en el navegador.', 'Es un límite del laboratorio, no de tu código.');
  if (clase === 'RuntimeError' && /can't start new thread/.test(msj)) return da('limitacion', 'laboratorio', 'En el navegador Python no puede crear hilos (threading).', 'Es un límite del laboratorio, no de tu código. En tu PC con Python instalado sí funciona.');
  if (clase === 'RuntimeError' && /Cannot stack switch|stack switching/i.test(msj)) return da('limitacion', 'laboratorio', 'Esta forma de esperar (asyncio o similar) no está disponible en este navegador.', 'Es un límite del laboratorio. Prueba con Chrome o Edge actualizados, o en tu PC.');
  if (clase === 'OverflowError' && /index-sized integer/.test(msj)) return da('recursos', 'laboratorio', 'El objeto es demasiado grande para el Python del navegador (usa memoria de 32 bits).', 'En el laboratorio caben listas y textos de hasta unos cientos de millones de elementos.');
  if (!info.del_programa && !/Error$|Exception$|Warning$/.test(clase)) return da('interno', 'laboratorio', 'Falló el laboratorio, no tu programa.', 'Detalle: ' + original.slice(0, 300));

  const sintaxis = /^(SyntaxError|IndentationError|TabError)$/.test(clase);
  for (const [re, f] of PATRONES) {
    const m = re.exec(msj);
    if (m) {
      const [texto, pista] = f(m);
      let pistaFinal = pista;
      if (info.sugerencia) pistaFinal = `¿Quisiste decir ${comillas(info.sugerencia)}? ` + pista;
      return da(sintaxis ? 'sintaxis' : 'ejecucion', 'alumno', texto, pistaFinal);
    }
  }
  const nombres = { KeyError: `La clave ${msj} no está en el diccionario.`, ValueError: 'Un valor no es válido para esa operación.', TypeError: 'Una operación recibió un tipo de valor que no admite.', AttributeError: 'Ese valor no tiene ese atributo o método.', IndexError: 'La posición pedida no existe.', RecursionError: 'Demasiadas llamadas anidadas.', AssertionError: 'Un assert no se cumplió.', StopIteration: 'Se pidió el siguiente elemento de un iterador que ya terminó.', FileNotFoundError: 'El archivo no existe.' };
  return da(sintaxis ? 'sintaxis' : 'ejecucion', 'alumno', nombres[clase] || (sintaxis ? 'Python no entiende esta línea.' : `El programa lanzó ${clase}.`), (info.sugerencia ? `¿Quisiste decir ${comillas(info.sugerencia)}? ` : '') + (clase === 'KeyError' ? 'Comprueba con  if clave in diccionario:  antes de usarla, o usa .get().' : 'Lee el mensaje original de Python, abajo.'));
}

/* Texto corto para el tutor: lo que el motor sabe con certeza, para que no enseñe nada falso. */
function paraTutor(er) {
  if (!er) return 'El programa terminó sin errores.';
  const linea = er.linea ? ` en la línea ${er.linea}` : '';
  if (er.deQuien === 'laboratorio') return `El laboratorio (no el alumno) tuvo un problema${linea}: ${er.message} Mensaje original: ${er.original}. IMPORTANTE: no digas que el código está mal escrito; explica que es un límite del laboratorio.`;
  return `CPython (Python real) dio un error de tipo ${er.tipo === 'sintaxis' ? 'sintaxis' : 'ejecución'}${linea}. Mensaje original de Python: ${er.original}. Explicación del Dojo: ${er.message}`;
}

const DiagnosticoPython = { explica, paraTutor, NO_NAVEGADOR, EXTERNAS };
if (typeof module !== 'undefined' && module.exports) module.exports = DiagnosticoPython; else raiz.DiagnosticoPython = DiagnosticoPython;
})(typeof window !== 'undefined' ? window : globalThis);
