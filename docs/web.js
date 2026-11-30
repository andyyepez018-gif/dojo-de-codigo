/* Rutas web y corrección estructural, sin dependencias del navegador. */
(function (raiz) {
'use strict';
const LANGS = ['html', 'css', 'js', 'php'];
const S = (t, p, ej) => ({ t, p: [].concat(p), ej: ej || null });
const E = (codigo, nota, entradas) => ({ codigo, nota: nota || '', entradas: (entradas || []).map(String) });
const W = (palabra, que, ejemplo) => ({ palabra, que, ejemplo });
const X = (pasa, porque, arreglo) => ({ pasa, porque, arreglo });
const C = (id, titulo, objetivo, secciones, palabras, errores, practica) => ({ id, titulo, objetivo, secciones, palabras, errores, practica: practica || null });

const pagina = (cuerpo, estilos = '', meta = '') => `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Práctica del Dojo</title>${meta ? '\n  ' + meta : ''}${estilos ? '\n  <style>\n' + estilos + '\n  </style>' : ''}
</head>
<body>
${cuerpo}
</body>
</html>`;
const programaPhp = codigo => '<?php\ndeclare(strict_types=1);\n' + codigo;


// Cada lección desarrolla una idea, la demuestra y cierra con una práctica de trabajo.
function leccion(lang, id, titulo, objetivo, idea, codigo, nota, practica, palabras, errores) {
  return C(id, titulo, objetivo, [
    S('La idea', idea),
    S('Prueba el ejemplo', nota, { ...E(codigo, nota), lang }),
    S('Buena práctica', practica)
  ], palabras.map(w => W(...w)), errores.map(x => X(...x)));
}
const H = (id, titulo, objetivo, idea, cuerpo, nota, practica, palabras, errores, meta) =>
  leccion('html', id, titulo, objetivo, idea, pagina(cuerpo, '', meta), nota, practica, palabras, errores);
const F = (id, titulo, objetivo, idea, cuerpo, reglas, nota, practica, palabras, errores) =>
  leccion('css', id, titulo, objetivo, idea, pagina(cuerpo, reglas), nota, practica, palabras, errores);
const J = (...datos) => leccion('js', ...datos);

const P = (id, titulo, objetivo, idea, codigo, nota, practica, palabras, errores) =>
  leccion('php', id, titulo, objetivo, idea, programaPhp(codigo), nota, practica, palabras, errores);

const js = [
  J('valores', 'Valores y tipos', 'Reconocer los valores que manipula un programa.',
    ['Un valor puede ser un número, texto, booleano, undefined, null, bigint, símbolo u objeto. Los primeros siete son primitivos. Las listas y las funciones también son objetos, aunque typeof informa function para las funciones.', 'undefined suele indicar un valor que falta. null expresa una ausencia deliberada. typeof ayuda a explorar, pero por historia devuelve object para null.'],
    'console.log(typeof 7, typeof "7", typeof true);\nconsole.log(null === undefined, Array.isArray([]));',
    'Compara los dos sietes y observa la diferencia de tipo.', 'Antes de calcular, comprueba el tipo de los datos que vienen de un formulario.',
    [['typeof', 'Devuelve una cadena que describe el tipo.', 'typeof 7'], ['null', 'Ausencia explícita de valor.', 'const encontrado = null;']],
    [['typeof dice object para una lista', 'Las listas son objetos.', 'Comprueba con Array.isArray(valor).']]),
  J('variables', 'Variables y alcance', 'Declarar valores con const y let y reconocer dónde se pueden usar.',
    ['const fija la referencia guardada en un nombre. let permite reasignar. Ambos nombres existen dentro del bloque delimitado por llaves donde los declaras.', 'Un objeto guardado con const admite cambios en sus propiedades. El nombre sigue apuntando al mismo objeto.'],
    'const ficha = { visitas: 0 };\nlet turno = 1;\n{ const paso = 2; turno += paso; }\nficha.visitas += 1;\nconsole.log(turno, ficha.visitas);',
    'El valor de turno cambia y la ficha conserva su identidad.', 'Empieza con const y usa let cuando de verdad necesites reasignar.',
    [['const', 'Declara un nombre que no se reasigna.', 'const ficha = {};'], ['let', 'Declara una variable de bloque reasignable.', 'let turno = 1;']],
    [['ReferenceError fuera de las llaves', 'El nombre solo existe dentro del bloque.', 'Declara afuera el dato que necesites después.']]),
  J('decisiones', 'Operadores y condiciones', 'Combinar comparaciones y decidir qué código se ejecuta.',
    ['Usa === para comparar sin conversiones y !== para desigualdad. && y || cortocircuitan cuando el primer valor decide el resultado. ?? da un valor alternativo solo ante null o undefined.', 'if ejecuta su bloque si la condición se convierte a verdadero. else ejecuta la alternativa. El resto % ayuda a detectar divisibilidad.'],
    'const entrada = 0;\nconst turnos = entrada ?? 3;\nif (turnos === 0) {\n  console.log("Sin turnos");\n} else if (turnos % 2 === 0) {\n  console.log("Cantidad par");\n} else {\n  console.log("Cantidad impar");\n}',
    'Cambia entrada por undefined y luego por 4.', 'Pon nombres a las condiciones largas y comprueba los valores límite.',
    [['===', 'Igualdad estricta.', 'turnos === 0'], ['??', 'Alternativa para un valor ausente.', 'entrada ?? 3']],
    [['Un cero válido se reemplaza', '|| también trata cero como falso.', 'Usa ?? cuando solo quieras cubrir ausencias.']]),
  J('bucles', 'Bucles', 'Repetir un cálculo y detener la repetición a tiempo.',
    ['for...of recorre los valores de una colección. Un for clásico tiene inicio, condición y avance. while repite mientras la condición siga siendo verdadera.', 'break sale del bucle próximo y continue salta a la vuelta siguiente. Para acumular, crea la variable antes de entrar al bucle.'],
    'let total = 0;\nfor (const precio of [5, -2, 7]) {\n  if (precio < 0) continue;\n  total += precio;\n}\nconsole.log(total);',
    'El total queda en 12 porque se salta el valor negativo.', 'Comprueba el caso vacío y el último elemento para detectar errores de límite.',
    [['for...of', 'Recorre valores de un iterable.', 'for (const precio of precios)'], ['continue', 'Pasa a la próxima vuelta.', 'if (precio < 0) continue;']],
    [['Un bucle con índices visita undefined', 'El último índice es length - 1.', 'Usa i < lista.length o for...of.']]),
  J('funciones', 'Funciones y cierres', 'Recibir datos, devolver resultados y conservar un estado privado.',
    ['Los parámetros son nombres locales. return termina la llamada y entrega un resultado. Una función flecha con expresión devuelve ese resultado sin escribir return.', 'Una función interna conserva acceso a las variables del entorno donde nació. Cada llamada a la función exterior puede crear su propio estado.'],
    'function contarDesde(inicio = 0) {\n  let cuenta = inicio;\n  return () => ++cuenta;\n}\nconst a = contarDesde();\nconst b = contarDesde(10);\nconsole.log(a(), a(), b());',
    'Los dos cierres cuentan por separado y muestran 1, 2 y 11.', 'Separa el cálculo de la impresión para poder probar el resultado de una función.',
    [['return', 'Devuelve un resultado y termina la llamada.', 'return total;'], ['cierre', 'Función con acceso a su entorno de creación.', '() => ++cuenta']],
    [['La función flecha devuelve undefined', 'Agregaste llaves y olvidaste return.', 'Escribe () => valor o () => { return valor; }.']]),
  J('listas', 'Listas y métodos', 'Transformar, seleccionar y acumular valores.',
    ['El primer índice es 0. map devuelve una lista transformada. filter conserva los elementos que cumplen una condición. reduce acumula un único resultado.', 'Proporciona un valor inicial a reduce. Así también funciona con una lista vacía y puedes elegir el tipo de resultado.'],
    'const precios = [4, 9, 12];\nconst total = precios.filter(n => n >= 9).map(n => n * 2).reduce((suma, n) => suma + n, 0);\nconsole.log(total, precios.length);',
    'Se conservan 9 y 12, se duplican y se suman. La lista original conserva sus tres precios.', 'Si encadenas muchos pasos, nombra los resultados intermedios para poder inspeccionarlos.',
    [['map()', 'Transforma cada elemento.', '[1, 2].map(n => n * 2)'], ['reduce()', 'Combina elementos en un acumulador.', 'precios.reduce((s, n) => s + n, 0)']],
    [['El filtro se queda vacío', 'La función de prueba no devuelve un booleano útil.', 'Devuelve la comparación con n => n >= 9.']]),
  J('objetos', 'Objetos, desestructuración y copias', 'Leer propiedades y crear una variante de un objeto.',
    ['Un objeto asocia claves con valores. Usa punto para una clave conocida y corchetes para una clave calculada. La desestructuración extrae propiedades en variables.', 'Spread copia las propiedades propias enumerables. Las posteriores reemplazan claves repetidas. Los objetos anidados siguen compartidos si no los copias también.'],
    'const original = { nombre: "Luz", ajustes: { tema: "claro" } };\nconst copia = { ...original, ajustes: { ...original.ajustes, tema: "oscuro" } };\nconst { nombre, ajustes: { tema } } = copia;\nconsole.log(nombre, tema, original.ajustes.tema);',
    'La copia cambia de tema y el original queda en claro.', 'Copia solo las ramas que cambian y conserva datos sin mutarlos cuando necesites comparar versiones.',
    [['desestructuración', 'Extrae propiedades en variables.', 'const { nombre } = ficha;'], ['...', 'Copia o expande elementos o propiedades.', '{ ...ficha, activo: true }']],
    [['Cambiar la copia altera el original', 'La propiedad anidada apunta al mismo objeto.', 'Copia también esa propiedad antes de editarla.']]),
  J('texto', 'Cadenas y plantillas', 'Limpiar y componer texto sin perder los caracteres del usuario.',
    ['Las cadenas son inmutables. trim, slice y replace devuelven cadenas nuevas. Una plantilla usa acentos graves e inserta expresiones con el marcador de dólar y llaves.', 'length cuenta unidades UTF-16. Con spread puedes recorrer puntos de código. Una letra visible puede contener varios puntos de código, como una letra con tilde combinada.'],
    'const nombre = "  Luz  ".trim();\nconst icono = "🌱";\nconsole.log("Hola, " + nombre, icono.length, [...icono].length);',
    'La planta ocupa dos unidades UTF-16 y un punto de código.', 'Para cortar texto de pantalla por caracteres visibles, usa segmentación por grafemas.',
    [['trim()', 'Quita espacios en los extremos.', '" Luz ".trim()'], ['slice()', 'Extrae un intervalo sin incluir el final.', '"Dojo".slice(0, 2)']],
    [['El texto conserva los espacios', 'Llamaste a trim sin usar su resultado.', 'Guarda o devuelve el resultado de trim.']]),
  J('errores', 'Errores y recuperación', 'Detectar entradas inválidas y responder a fallos previstos.',
    ['throw interrumpe la ejecución y entrega un error. try encierra una operación que puede fallar, catch recibe el error y finally se ejecuta al salir del bloque.', 'Usa Error o un tipo más preciso, como RangeError. Captura solo donde puedas explicar, recuperar o propagar el fallo con contexto.'],
    'function mitad(n) {\n  if (!Number.isFinite(n)) throw new TypeError("Se esperaba un número");\n  return n / 2;\n}\ntry {\n  console.log(mitad("8"));\n} catch (error) {\n  console.log(error.message);\n}',
    'La función rechaza el texto antes de dividir.', 'En el límite de la aplicación, muestra un mensaje para el usuario y conserva el detalle técnico para depurar.',
    [['throw', 'Lanza un error.', 'throw new Error("Dato inválido");'], ['catch', 'Recibe un fallo del bloque try.', 'catch (error) { console.log(error.message); }']],
    [['Un fallo parece un éxito', 'El catch quedó vacío.', 'Comunica el fallo o vuelve a lanzar el error.']]),
  J('modulos', 'Clases y módulos', 'Agrupar estado y separar responsabilidades entre archivos.',
    ['Una clase define cómo construir objetos con new. constructor inicializa cada instancia. En una llamada como contador.subir(), this es contador. Si separas el método y lo llamas como una función, pierde ese receptor.', 'Un módulo da un alcance propio a un archivo. Puedes escribir export class Contador en contador.js e importarla con import { Contador } from "./contador.js". En HTML, carga el archivo de entrada con script type="module" y sirve los archivos con HTTP local.'],
    'class Contador {\n  #valor = 0;\n  subir() { return ++this.#valor; }\n}\nconst a = new Contador();\nconst b = new Contador();\nconsole.log(a.subir(), a.subir(), b.subir());',
    'Cada instancia lleva su cuenta. El ejemplo deja la clase en el mismo archivo para ejecutarla en la consola.',
    'Exporta las funciones o clases que otros archivos necesitan y deja los detalles privados.',
    [['class', 'Plantilla para instancias con métodos.', 'class Contador {}'], ['import', 'Importa un nombre exportado por otro módulo.', 'import { Contador } from "./contador.js";']],
    [['this no apunta al objeto', 'Pasaste un método separado de su instancia.', 'Invócalo con una flecha: () => contador.subir().']]),
  J('dom', 'DOM y eventos', 'Actualizar una interfaz cuando ocurre una acción.',
    ['El DOM representa el documento como nodos. querySelector busca un nodo y devuelve null si no existe. textContent escribe texto literal.', 'addEventListener registra una reacción. El evento puede propagarse desde el nodo que lo originó a sus antecesores. En un formulario, escucha submit para cubrir tanto el clic como el teclado.'],
    'function conectar(boton, salida) {\n  let veces = 0;\n  boton.addEventListener("click", () => { salida.textContent = String(++veces); });\n}\nif (typeof document !== "undefined") {\n  const boton = document.createElement("button");\n  boton.type = "button";\n  boton.textContent = "Contar";\n  const salida = document.createElement("output");\n  document.body.append(boton, salida);\n  conectar(boton, salida);\n} else {\n  let alClic;\n  const boton = { addEventListener(tipo, accion) { if (tipo === "click") alClic = accion; } };\n  const salida = { textContent: "" };\n  conectar(boton, salida);\n  alClic();\n  console.log(salida.textContent);\n}',
    'En el Dojo, un botón simulado llama al manejador y muestra 1. Si cargas el código como script defer en una página, aparece un botón real.', 'Guarda los datos en un estado pequeño y actualiza el DOM desde ese estado.',
    [['textContent', 'Lee o escribe el texto de un nodo.', 'salida.textContent = "1";'], ['addEventListener()', 'Registra una función para un tipo de evento.', 'boton.addEventListener("click", contar);']],
    [['No puedes leer addEventListener de null', 'El selector falló o ejecutaste antes de cargar el elemento.', 'Revisa el selector y carga el script con defer.']]),
  J('asincronia', 'Promesas, await y fetch', 'Esperar operaciones y manejar respuestas HTTP fallidas.',
    ['Una promesa puede estar pendiente, cumplirse con un valor o rechazarse con un error. Una función async siempre devuelve una promesa y await suspende esa función hasta que llega el resultado.', 'fetch puede cumplir su promesa aunque la respuesta sea 404 o 500. Revisa response.ok antes de leer el cuerpo. response.json() también devuelve una promesa.'],
    'async function leer(url, pedir = fetch) {\n  const respuesta = await pedir(url);\n  if (!respuesta.ok) throw new Error("HTTP " + respuesta.status);\n  return respuesta.json();\n}\nconst pendiente = leer("/agenda.json", async () => ({ ok: true, json: async () => ["Taller"] }));\nconsole.log("La llamada devuelve una promesa:", pendiente instanceof Promise);\npendiente.then(datos => console.log(datos[0])).catch(error => console.log(error.message));',
    'El Dojo muestra la primera línea al ejecutar el código síncrono. Pega el ejemplo en la consola del navegador para ver también Taller cuando se cumpla la promesa. Cambia ok a false y añade status: 404 para ver el rechazo.', 'Prueba tanto el resultado válido como la respuesta HTTP fallida y el rechazo por red.',
    [['await', 'Obtiene un resultado asíncrono dentro de async o un módulo.', 'const datos = await respuesta.json();'], ['fetch()', 'Solicita un recurso y devuelve una promesa.', 'fetch("/agenda.json")']],
    [['Un 404 llega a la ruta de éxito', 'fetch no rechaza por ese estado HTTP.', 'Comprueba response.ok.']]),
  J('persistencia', 'JSON y almacenamiento local', 'Guardar datos pequeños y recuperar una versión válida.',
    ['JSON.stringify convierte datos compatibles a texto. JSON.parse lee ese texto y puede lanzar un error. localStorage guarda cadenas por origen y conserva datos entre visitas.', 'Un dato guardado puede estar vacío, dañado o escrito por una versión anterior. Comprueba la forma al cargarlo y ten un estado inicial.'],
    'const datos = new Map();\ntry {\n  const almacen = typeof document === "undefined" ? {\n    setItem: (k, v) => datos.set(k, v),\n    getItem: k => datos.get(k) ?? null\n  } : localStorage;\n  almacen.setItem("dojo:agenda:v1", JSON.stringify(["Leer"]));\n  const agenda = JSON.parse(almacen.getItem("dojo:agenda:v1") ?? "[]");\n  console.log(Array.isArray(agenda) && agenda.length ? agenda[0] : "Agenda vacía");\n} catch (error) {\n  console.log("No se pudo usar el almacenamiento: " + error.message);\n}',
    'El Dojo usa un mapa en memoria. Al cargar el código en una página con acceso a almacenamiento, usa localStorage. El bloque try cubre tanto el acceso como la lectura y la escritura.', 'Pon una versión en la clave y guarda preferencias pequeñas sin secretos.',
    [['JSON.parse()', 'Lee una cadena JSON.', 'JSON.parse("[1,2]")'], ['setItem()', 'Escribe una cadena bajo una clave.', 'almacen.setItem("tema", "claro")']],
    [['Lees [object Object]', 'Guardaste un objeto sin convertirlo a JSON.', 'Guarda el resultado de JSON.stringify.']]),
  J('iteracion', 'Iteradores, depuración y pruebas', 'Generar valores bajo demanda y comprobar casos límite.',
    ['Un iterador devuelve objetos con value y done mediante next(). Un generador declara function* y se pausa en yield. Puedes recorrerlo con for...of o recoger una secuencia finita con spread.', 'Al depurar, pon un punto de interrupción justo antes de yield e inspecciona i. Una prueba compara el resultado real con el esperado y debe fallar si se rompe el acuerdo.'],
    'function* rango(n) {\n  for (let i = 0; i < n; i++) yield i;\n}\nfunction prueba(n, esperado) {\n  const real = [...rango(n)];\n  if (JSON.stringify(real) !== JSON.stringify(esperado)) throw new Error("Rango incorrecto para " + n);\n}\nprueba(0, []);\nprueba(3, [0, 1, 2]);\nconsole.log("Dos pruebas correctas");',
    'Cambia < por <= y mira qué caso detecta el fallo primero.', 'Mantén cálculos puros, conserva entradas sin mutar y añade una prueba por cada regresión que puedas reproducir.',
    [['yield', 'Entrega un valor y pausa el generador.', 'yield i;'], ['next()', 'Avanza el iterador.', 'rango(3).next()']],
    [['Un segundo recorrido no produce valores', 'El iterador ya se agotó.', 'Llama otra vez a rango para crear un iterador nuevo.']])
];

const php = [
  P('peticion', 'PHP y el servidor', 'Distinguir una petición HTTP de su respuesta.',
    ['El navegador pide una dirección con un método como GET. Un servidor con PHP ejecuta el archivo y devuelve una respuesta con un estado, cabeceras y cuerpo.', 'En consola puedes ejecutar php ejemplo.php. Para servir ejemplos locales, inicia php -S localhost:8000 desde su carpeta. El navegador recibe el resultado de echo.'],
    'echo "<p>Hola desde PHP</p>";', 'En consola ves las etiquetas. En el navegador, la respuesta se dibuja como un párrafo.',
    'Usa el servidor integrado para desarrollo local y envía las cabeceras antes del cuerpo.',
    [['<?php', 'Abre un bloque de código PHP.', '<?php echo "Hola";'], ['echo', 'Emite texto en el cuerpo o consola.', 'echo "Hola";']],
    [['El navegador muestra el código PHP', 'Abriste el archivo directamente o el servidor sirve el código como texto.', 'Ejecuta el archivo con un servidor local que procese PHP.']]),
  P('variables', 'Variables, tipos y salida', 'Guardar y mostrar números, texto y booleanos.',
    ['Los nombres de variables empiezan con $. Un valor puede ser int, float, string, bool, null, array u object, entre otros. Las asignaciones terminan en punto y coma.', 'var_dump muestra tipo y valor. Las comillas dobles interpolan variables y las simples las dejan como texto literal. El punto concatena cadenas.'],
    '$nombre = "Ana";\n$turnos = 2;\necho "$nombre tiene " . $turnos . " turnos";',
    'La cadena usa interpolación para el nombre y concatenación para el número.', 'Usa nombres que indiquen qué guarda cada dato y prueba tipos con var_dump al depurar.',
    [['$', 'Prefijo de los nombres de variables.', '$turnos = 2;'], ['.', 'Une dos textos.', '"Hola " . $nombre']],
    [['Sale el nombre de la variable', 'Usaste comillas simples al esperar interpolación.', 'Usa comillas dobles o concatena.']]),
  P('decisiones', 'Operadores, if y match', 'Comparar valores y traducir códigos a mensajes.',
    ['=== compara valor y tipo. && y || combinan condiciones. Usa ?? para dar un valor alternativo si falta una clave o el valor es null.', 'if y elseif deciden qué bloque ejecutar. match compara estrictamente y devuelve un resultado. Incluye default si puede llegar un valor desconocido.'],
    '$codigo = 200;\n$mensaje = match ($codigo) {\n    200 => "Correcto",\n    404 => "No encontrado",\n    default => "Otro estado",\n};\nif ($codigo >= 400) { echo "Error: "; }\necho $mensaje;',
    'Prueba el entero 404 y luego la cadena "404" para distinguir comparaciones.', 'Valida datos externos antes de compararlos con números.',
    [['===', 'Igualdad sin conversiones.', '$codigo === 200'], ['match', 'Expresión que elige con comparación estricta.', 'match ($n) { 1 => "uno", default => "otro" }']],
    [['match termina con UnhandledMatchError', 'Ningún brazo coincide y falta default.', 'Cubre el valor o añade default.']]),
  P('bucles', 'Bucles', 'Repetir acciones y acumular resultados.',
    ['foreach recorre una colección. Con $clave => $valor, obtienes ambos. for sirve para un contador y while comprueba una condición antes de cada vuelta.', 'continue pasa a la próxima vuelta y break termina el bucle más cercano. Inicializa el acumulador antes del primer recorrido.'],
    '$suma = 0;\nforeach ([3, -1, 6] as $n) {\n    if ($n < 0) { continue; }\n    $suma += $n;\n}\necho $suma;',
    'El resultado es 9 porque se ignora el único negativo.', 'Usa foreach cuando lo que necesitas ya está en una colección.',
    [['foreach', 'Recorre elementos de una colección.', 'foreach ($lista as $n)'], ['+=', 'Suma al valor almacenado.', '$suma += $n;']],
    [['while no termina', 'La variable de la condición nunca cambia.', 'Actualiza el contador en todas las rutas o usa un for.']]),
  P('listas', 'Arrays y sus funciones', 'Elegir entre una lista y datos identificados por claves.',
    ['El array de PHP es un mapa ordenado. Las listas suelen empezar en el índice 0. En un array asociativo declaras claves, como "nombre" => "Ana".', 'array_map transforma valores y array_filter conserva los que cumplen una condición, con sus claves originales. array_values vuelve a numerarlos.'],
    '$precios = ["pan" => 4, "fruta" => 8];\n$caros = array_filter($precios, fn (int $n): bool => $n >= 5);\necho implode(", ", array_keys($caros));',
    'Se imprime fruta porque su precio supera el límite.', 'Elige claves estables cuando identifican entidades y usa array_values cuando el consumidor espera una lista consecutiva.',
    [['=>', 'Relaciona una clave con su valor.', '["pan" => 4]'], ['array_filter()', 'Conserva elementos que pasan una prueba.', 'array_filter($precios, fn ($n) => $n > 0)']],
    [['Una lista filtrada se codifica como objeto JSON', 'Quedaron huecos entre sus índices.', 'Aplica array_values antes de json_encode.']]),
  P('funciones', 'Funciones y contratos de tipos', 'Declarar parámetros, resultados y valores por defecto.',
    ['function declara una operación reutilizable. Los tipos expresan el contrato. Para los parámetros escalares, declare(strict_types=1) se aplica en el archivo desde el que llamas. Para el retorno se aplica en el archivo que define la función. PHP acepta un int donde declaras float.', 'Los parámetros con valor por defecto se pueden omitir. Un argumento con nombre usa el nombre del parámetro y permite omitir opciones intermedias.'],
    'function importe(int $precio, int $cantidad = 1, int $envio = 0): int {\n    return $precio * $cantidad + $envio;\n}\necho importe(7, envio: 3);',
    'El resultado es 10 porque se usa la cantidad por defecto.', 'Separa funciones de cálculo de echo para probarlas sin capturar texto.',
    [[': int', 'Tipo de retorno entero.', 'function total(): int'], ['envio:', 'Pasa un argumento por nombre.', 'importe(7, envio: 3)']],
    [['Falla una llamada por nombre tras renombrar un parámetro', 'El nombre también forma parte del contrato de esa llamada.', 'Actualiza los llamadores y conserva nombres estables en la API.']]),
  P('texto', 'Cadenas y codificación', 'Limpiar texto y distinguir bytes de caracteres.',
    ['trim quita espacios de los extremos. str_replace cambia coincidencias y explode separa una cadena por un delimitador. implode hace la operación inversa para una lista.', 'strlen cuenta bytes. Para contar puntos de código en UTF-8 usa mb_strlen con la extensión mbstring. Elige la unidad según lo que quieras medir.'],
    '$entrada = " pan, fruta ";\n$elementos = array_map("trim", explode(",", $entrada));\necho implode(" y ", $elementos);',
    'Se imprime pan y fruta, sin los espacios originales.', 'Conserva UTF-8 desde el formulario hasta la respuesta y define qué significa el límite de longitud.',
    [['explode()', 'Divide por un delimitador.', 'explode(",", $entrada)'], ['strlen()', 'Cuenta los bytes de una cadena.', 'strlen("á")']],
    [['El límite rechaza nombres cortos con tildes', 'Mediste bytes en lugar de caracteres.', 'Usa mb_strlen con UTF-8 para contar puntos de código.']]),
  P('formularios', 'GET, POST y validación', 'Leer datos externos y mostrarlos en HTML de forma segura.',
    ['PHP rellena $_GET desde la consulta de la URL y $_POST desde formularios POST con formatos compatibles. Un campo puede faltar o llegar como un array. Comprueba el tipo antes de llamar a trim.', 'Validar comprueba si aceptas un dato. Escapar prepara el dato para un contexto de salida. En texto HTML y atributos de texto entre comillas usa htmlspecialchars con UTF-8, ENT_QUOTES y ENT_SUBSTITUTE. Si aceptas una URL en href, valida también su esquema.'],
    'function saludo(array $campos): string {\n    $dato = $campos["nombre"] ?? null;\n    if (!is_string($dato) || trim($dato) === "") { return "Indica el nombre"; }\n    return "Hola, " . htmlspecialchars(trim($dato), ENT_QUOTES | ENT_SUBSTITUTE, "UTF-8");\n}\necho saludo(["nombre" => "Ana & Luis"]);',
    'La muestra simula campos. En un servidor llama a saludo($_POST) desde el formulario.', 'Controla el método HTTP y valida en el servidor incluso si los campos del navegador son obligatorios.',
    [['$_POST', 'Campos recibidos en un formulario POST.', '$_POST["nombre"] ?? null'], ['htmlspecialchars()', 'Escapa caracteres especiales para texto HTML.', 'htmlspecialchars($dato, ENT_QUOTES | ENT_SUBSTITUTE, "UTF-8")']],
    [['trim lanza TypeError', 'El campo llegó como array o faltaba.', 'Comprueba is_string antes de usarlo.']]),
  P('objetos', 'Clases, interfaces y traits', 'Definir un contrato y compartir comportamiento.',
    ['Una clase combina estado y métodos. El constructor inicializa cada objeto. private restringe el acceso a miembros desde fuera de la clase.', 'Una interfaz dice qué métodos deben estar disponibles. Un trait comparte implementaciones entre clases que lo incorporan con use.'],
    'interface Etiquetable { public function etiqueta(): string; }\ntrait ConEtiqueta {\n    public function etiqueta(): string { return "Turno " . $this->numero; }\n}\nfinal class Turno implements Etiquetable {\n    use ConEtiqueta;\n    public function __construct(private int $numero) {}\n}\necho (new Turno(3))->etiqueta();',
    'La clase cumple la interfaz usando un método del trait.', 'Expresa el contrato con una interfaz pequeña y usa un trait solo cuando compartir su implementación simplifique las clases.',
    [['implements', 'Declara que una clase cumple una interfaz.', 'class Turno implements Etiquetable'], ['trait', 'Comparte miembros entre clases.', 'trait ConEtiqueta { /* métodos */ }']],
    [['No se puede instanciar la clase', 'Falta un método público exigido por la interfaz.', 'Implementa su firma con parámetros y retorno compatibles.']]),
  P('errores', 'Errores y excepciones', 'Capturar fallos que puedes manejar y conservar detalles.',
    ['throw propaga una excepción. try y catch separan la operación de su recuperación. finally sirve para liberar recursos al salir.', 'Throwable abarca Exception y Error. Captura un tipo concreto cuando conozcas la recuperación. En un servidor registra detalles internos y ofrece un mensaje breve al usuario.'],
    'function dividir(int $a, int $b): float {\n    if ($b === 0) { throw new InvalidArgumentException("Divisor cero"); }\n    return $a / $b;\n}\ntry {\n    echo dividir(8, 0);\n} catch (InvalidArgumentException $error) {\n    echo $error->getMessage();\n}',
    'Cambia el divisor a 2 y compara las dos rutas.', 'Prueba entradas válidas e inválidas. Conserva la causa original si envuelves una excepción.',
    [['throw', 'Lanza una excepción o un error.', 'throw new InvalidArgumentException("Divisor cero");'], ['finally', 'Ejecuta limpieza al salir del bloque.', 'finally { cerrarRecurso(); }']],
    [['El usuario ve rutas internas del servidor', 'La excepción se imprime directamente.', 'Registra el error y muestra un mensaje apropiado para el usuario.']]),
  P('seguridad', 'Seguridad de formularios y datos', 'Aplicar la protección adecuada en cada frontera.',
    ['Para prevenir XSS, escapa para el contexto donde escribes el dato. Para SQL, prepara una sentencia con un marcador por valor. Por ejemplo, $consulta = $pdo->prepare("SELECT id FROM usuarios WHERE correo = :correo"). Luego llama a $consulta->execute(["correo" => $correo]). Para nombres de columnas usa un conjunto permitido.', 'Guarda el hash de la contraseña con password_hash y verifica con password_verify. Para cambiar estado, usa POST y guarda en la sesión un token generado con bin2hex(random_bytes(32)). Envía una copia en un campo oculto. Rechaza la petición si falta el token, no es una cadena o no coincide con hash_equals($tokenSesion, $tokenRecibido). Comprueba también la autorización.'],
    '$hash = password_hash("clave de demostración", PASSWORD_DEFAULT);\necho password_verify("clave de demostración", $hash) ? "Válida" : "Inválida";',
    'El hash puede variar en cada ejecución. La verificación conserva el resultado Válida.',
    'Prueba la aplicación con cuentas sin permisos, tokens ausentes y entradas inesperadas. Mantén credenciales y contraseñas fuera de los registros.',
    [['prepare()', 'Prepara SQL con marcadores para datos.', '$pdo->prepare("SELECT id FROM usuarios WHERE correo = :correo")'], ['password_hash()', 'Genera un hash de contraseña con sal.', 'password_hash($clave, PASSWORD_DEFAULT)'], ['CSRF', 'Riesgo de que otro sitio induzca una acción usando la sesión del usuario.', 'hash_equals($tokenSesion, $tokenRecibido)']],
    [['La consulta falla al recibir apóstrofos', 'Pegaste el dato recibido al texto SQL.', 'Vincula el valor en una sentencia preparada.']]),
  P('moderno', 'PHP 8 y tipos expresivos', 'Modelar resultados ausentes y reducir estados ambiguos.',
    ['PHP 8 añade tipos unión como int|string, propiedades promovidas en el constructor y el operador nullsafe ?->. El nullsafe detiene la cadena si el receptor es null. ?? ofrece un valor alternativo.', 'PHP 8.1 añade enums para conjuntos cerrados y readonly para propiedades asignables una sola vez. readonly conserva la referencia de una propiedad, pero un objeto referido puede seguir siendo mutable.'],
    'enum Estado: string { case Listo = "listo"; }\nfinal class Tarea {\n    public function __construct(public readonly Estado $estado) {}\n}\nfunction texto(?Tarea $tarea): string {\n    return $tarea?->estado->value ?? "pendiente";\n}\necho texto(new Tarea(Estado::Listo)) . " / " . texto(null);',
    'En PHP 8.1 o posterior, la salida distingue listo de pendiente.',
    'Declara la versión mínima según las funciones que uses y ejecuta tus pruebas en esa versión.',
    [['?->', 'Accede a un miembro si el receptor existe.', '$tarea?->estado'], ['enum', 'Define un conjunto finito de casos.', 'enum Estado { case Listo; }'], ['readonly', 'Evita reasignar una propiedad inicializada.', 'public readonly Estado $estado']],
    [['El servidor no reconoce enum', 'Está ejecutando PHP anterior a 8.1.', 'Usa un runtime compatible con la versión mínima del proyecto.']])
];

function guia(lang, nombre, intro, capitulos) {
  return {
    lang, nombre, intro, capitulos,
    chuleta: capitulos.map(c => [c.palabras[0].palabra, c.palabras[0].ejemplo])
  };
}

function diccionario(lang) {
  return (guias[lang]?.capitulos || []).flatMap(c => c.palabras.map(w => ({
    capitulo: c.id, tituloCapitulo: c.titulo, ...w
  }))).sort((a, b) => a.palabra.localeCompare(b.palabra, 'es'));
}

const vacios = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));
const textoCrudo = new Set(['script', 'style', 'textarea', 'title']);

function tokenizaHtml(html) {
  const nodos = [];
  const abiertos = [];
  const token = /<!--[\s\S]*?(?:-->|$)|<![^>]*>|<(\/?)([a-z][\w:-]*)(?=[\s/>])((?:"[^"]*"|'[^']*'|[^'"<>])*)>/gi;
  for (let m; (m = token.exec(html));) {
    if (!m[2]) continue;
    const etiqueta = m[2].toLowerCase();
    if (m[1]) {
      const i = abiertos.map(n => n.etiqueta).lastIndexOf(etiqueta);
      if (i >= 0) abiertos.length = i;
      continue;
    }
    const atributos = Object.create(null);
    const atributo = /([^\s=/"'<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>]+)))?/g;
    for (const [, nombre, doble, simple, libre] of m[3].matchAll(atributo)) {
      const clave = nombre.toLowerCase();
      if (!(clave in atributos)) atributos[clave] = doble ?? simple ?? libre ?? '';
    }
    const nodo = { etiqueta, atributos, padre: abiertos[abiertos.length - 1], texto: '' };
    nodos.push(nodo);
    if (textoCrudo.has(etiqueta)) {
      const cierre = new RegExp('</' + etiqueta + '\\s*>', 'ig');
      cierre.lastIndex = token.lastIndex;
      const fin = cierre.exec(html);
      nodo.texto = html.slice(token.lastIndex, fin ? fin.index : html.length);
      token.lastIndex = fin ? cierre.lastIndex : html.length;
    } else if (!vacios.has(etiqueta)) {
      abiertos.push(nodo);
    }
  }
  return nodos;
}

// Selectores estructurales: tipo, *, id, clases, atributos y combinadores de hijo/descendiente.
const parteSelector = /^(?:([\w:-]+|\*))?((?:[.#][\w-]+|\[[^\]]+\])*)$/;
function coincideParte(nodo, parte) {
  if (!nodo || !parte) return false;
  const m = parteSelector.exec(parte);
  if (!m || (m[1] && m[1] !== '*' && nodo.etiqueta !== m[1].toLowerCase())) return false;
  for (const pieza of m[2].matchAll(/([.#])([\w-]+)|\[([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s\]]+)))?\]/g)) {
    const [completa, signo, nombre, atributo, doble, simple, libre] = pieza;
    if (signo === '#' && nodo.atributos.id !== nombre) return false;
    if (signo === '.' && !nodo.atributos.class?.split(/\s+/).includes(nombre)) return false;
    if (completa[0] === '[') {
      const real = nodo.atributos[atributo.toLowerCase()];
      const esperado = doble ?? simple ?? libre;
      if (real === undefined || (esperado !== undefined && real !== esperado)) return false;
    }
  }
  return !m[2].replace(/[.#][\w-]+|\[[\w:-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s\]]+))?\]/g, '');
}

function selecciona(nodo, selector) {
  const partes = selector.trim().match(/(?:\[[^\]]+\]|[^\s>[[])+|>/g) || [];
  function desde(actual, i) {
    if (!coincideParte(actual, partes[i])) return false;
    if (i === 0) return true;
    if (partes[i - 1] === '>') return desde(actual.padre, i - 2);
    for (let padre = actual.padre; padre; padre = padre.padre) {
      if (desde(padre, i - 1)) return true;
    }
    return false;
  }
  return desde(nodo, partes.length - 1);
}

// Separa delimitadores CSS fuera de comillas, funciones y selectores de atributo.
function* fichasCss(css) {
  const fichas = /\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\\[\s\S]|[()[\]{};,]|[^"'\\/()[\]{};,]+|./gs;
  let profundidad = 0;
  let texto = '';
  for (const [ficha] of css.matchAll(fichas)) {
    if (ficha.startsWith('/*')) continue;
    if (ficha === '(' || ficha === '[') profundidad++;
    if (ficha === ')' || ficha === ']') profundidad--;
    if (!profundidad && /^[{};,]$/.test(ficha)) {
      yield [texto.trim(), ficha];
      texto = '';
    } else {
      texto += ficha;
    }
  }
  if (texto.trim()) yield [texto.trim(), ''];
}

const limpiaCss = valor => valor.trim().replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\s+/gs, (m, literal) => literal || ' ');
function* declaraciones(css) {
  const reglas = [];
  let pendiente = '';
  for (const [texto, fin] of fichasCss(css)) {
    if (fin === ',') {
      pendiente += texto + ',';
      continue;
    }
    const contenido = pendiente + texto;
    pendiente = '';
    if (fin === '{') {
      reglas.push(contenido);
      continue;
    }
    const selector = reglas[reglas.length - 1];
    const declaracion = /^([\w-]+)\s*:\s*([\s\S]+)$/.exec(contenido);
    if (selector && selector[0] !== '@' && declaracion) {
      const propiedad = declaracion[1];
      yield { selector, propiedad: propiedad.startsWith('--') ? propiedad : propiedad.toLowerCase(), valor: limpiaCss(declaracion[2]), contexto: reglas.slice(0, -1).map(limpiaCss) };
    }
    if (fin === '}') reglas.pop();
  }
}

// que: doctype, etiqueta o css. En css se comprueba una declaración escrita, no el estilo calculado.
function compruebaEstructura(html, prueba) {
  const { que, selector, atributo, propiedad, valor, cuenta, contexto, existe = true } = prueba;
  if (que === 'doctype') return /^\s*(?:<!--[\s\S]*?-->\s*)*<!doctype\s+html\s*>/i.test(html) === existe;
  const nodos = tokenizaHtml(html);
  let cantidad;
  if (que === 'etiqueta' && typeof selector === 'string') {
    cantidad = nodos.filter(n => selecciona(n, selector) && (!atributo ||
      (atributo.toLowerCase() in n.atributos && (valor === undefined || n.atributos[atributo.toLowerCase()] === valor)))).length;
  } else if (que === 'css' && typeof propiedad === 'string') {
    cantidad = nodos.filter(n => n.etiqueta === 'style').flatMap(n => [...declaraciones(n.texto)]).filter(d =>
      d.propiedad === (propiedad.startsWith('--') ? propiedad : propiedad.toLowerCase()) &&
      (valor === undefined || d.valor === limpiaCss(valor)) &&
      (!contexto || (d.contexto.length === contexto.length && contexto.every((c, i) => limpiaCss(c) === d.contexto[i]))) &&
      (!selector || d.selector === selector.trim() || [...fichasCss(d.selector)].some(([parte]) => parte === selector.trim()))
    ).length;
  } else {
    return false;
  }
  return cuenta === undefined ? (cantidad > 0) === existe : cantidad === cuenta;
}

const etiqueta = (selector, extras) => ({ que: 'etiqueta', selector, ...extras });
const atributo = (selector, nombre, valor) => etiqueta(selector, { atributo: nombre, valor });
const regla = (selector, propiedad, valor) => ({ que: 'css', selector, propiedad, valor });
function ejercicio(lang, id, nivel, titulo, enunciado, inicio, solucion, pruebas, pista) {
  return { id: lang + '-' + id, lang, nivel, titulo, enunciado, inicio, solucion, pruebas, pista };
}
const EH = (id, nivel, titulo, enunciado, antes, despues, pruebas, pista, meta) =>
  ejercicio('html', id, nivel, titulo, enunciado, pagina(antes), pagina(despues, '', meta), pruebas, pista);
const EF = (id, nivel, titulo, enunciado, cuerpo, antes, despues, pruebas, pista) =>
  ejercicio('css', id, nivel, titulo, enunciado, pagina(cuerpo, antes), pagina(cuerpo, despues), pruebas, pista);
const EJ = (id, nivel, titulo, enunciado, firma, cuerpo, casos, pista, inicial = 'return null;') =>
  ejercicio('js', id, nivel, titulo, enunciado, firma + ' { ' + inicial + ' }', firma + ' {\n' + cuerpo + '\n}',
    casos.map(([llamada, espera]) => ({ llamada, espera })), pista);
// Entradas de PHP por línea, vía STDIN; espera es stdout exacto, sin salto implícito.
const EP = (id, nivel, titulo, enunciado, antes, despues, casos, pista) => ({
  ...ejercicio('php', id, nivel, titulo, enunciado, programaPhp(antes), programaPhp(despues),
    casos.map(([espera, entradas]) => entradas ? { entradas, espera } : { espera }), pista),
  runtime: 'php'
});

const ejercicios = [
  EH('encabezado', 1, 'Presenta el sitio', 'Pon el nombre del sitio en un h1 y deja la descripción en el párrafo.',
    '<p>Huerto del barrio</p><p>Aprende a sembrar.</p>', '<h1>Huerto del barrio</h1><p>Aprende a sembrar.</p>',
    [etiqueta('body > h1', { cuenta: 1 }), etiqueta('body > p', { cuenta: 1 })], 'Cambia las dos etiquetas que rodean el nombre.'),
  EH('enlace', 1, 'Enlace a la agenda', 'Convierte Agenda en un enlace al encabezado con id agenda.',
    '<p>Agenda</p><h2 id=\"agenda\">Horarios</h2>', '<a href=\"#agenda\">Agenda</a><h2 id=\"agenda\">Horarios</h2>',
    [atributo('a', 'href', '#agenda'), etiqueta('h2#agenda')], 'Escribe el fragmento con # dentro de href.'),
  EH('lista', 1, 'Receta de dos pasos', 'Usa una lista ordenada con un elemento para cada paso.',
    '<p>Lava la fruta.</p><p>Córtala.</p>', '<ol><li>Lava la fruta.</li><li>Córtala.</li></ol>',
    [etiqueta('ol > li', { cuenta: 2 })], 'ol encierra todos los li.'),
  EH('imagen', 2, 'Alternativa de una imagen', 'Da a la imagen la alternativa textual Luna creciente.',
    '<img src=\"luna.png\">', '<img src=\"luna.png\" alt=\"Luna creciente\">',
    [atributo('img', 'alt', 'Luna creciente')], 'Añade alt en la etiqueta de apertura.'),
  EH('tabla', 2, 'Horarios con cabeceras', 'Añade un caption y marca las dos celdas de la primera fila como cabeceras de columna.',
    '<table><tr><td>Día</td><td>Hora</td></tr><tr><td>Lunes</td><td>8:00</td></tr></table>',
    '<table><caption>Horarios</caption><thead><tr><th scope=\"col\">Día</th><th scope=\"col\">Hora</th></tr></thead><tbody><tr><td>Lunes</td><td>8:00</td></tr></tbody></table>',
    [etiqueta('table > caption'), etiqueta('table th[scope=col]', { cuenta: 2 })], 'caption va al principio de table.'),
  EH('correo', 2, 'Campo de correo', 'Pon un campo correo con id y name correo, type email, required y una etiqueta explícita.',
    '<form><input name=\"correo\"><button>Enviar</button></form>',
    '<form><label for=\"correo\">Correo</label><input id=\"correo\" name=\"correo\" type=\"email\" required><button>Enviar</button></form>',
    [etiqueta('form label[for=correo]'), etiqueta('form input#correo[name=correo][type=email][required]')], 'for coincide con id.'),
  EH('regiones', 3, 'Divide la página en regiones', 'Ubica nav dentro de header, h1 dentro de main y el pie en footer.',
    '<div><a href=\"#taller\">Taller</a></div><h1 id=\"taller\">Taller</h1><p>Dojo</p>',
    '<header><nav><a href=\"#taller\">Taller</a></nav></header><main><h1 id=\"taller\">Taller</h1></main><footer>Dojo</footer>',
    [etiqueta('header > nav > a'), etiqueta('main > h1', { cuenta: 1 }), etiqueta('body > footer')], 'Las regiones principales pueden ser hermanas dentro de body.'),
  EH('limites', 3, 'Controla la cantidad', 'En un formulario POST, limita cantidad a enteros entre 1 y 8 con un campo numérico obligatorio.',
    '<form><label for=\"cantidad\">Cantidad</label><input id=\"cantidad\" name=\"cantidad\"><button>Reservar</button></form>',
    '<form method=\"post\"><label for=\"cantidad\">Cantidad</label><input id=\"cantidad\" name=\"cantidad\" type=\"number\" min=\"1\" max=\"8\" step=\"1\" required><button>Reservar</button></form>',
    [etiqueta('form[method=post] input#cantidad[type=number][min=1][max=8][step=1][required]')], 'Usa min, max y step en el input.'),
  EH('subtitulos', 3, 'Ofrece subtítulos', 'Añade controles y una pista de subtítulos accesibles en español desde es.vtt.',
    '<video src=\"taller.mp4\"></video>',
    '<video src=\"taller.mp4\" controls><track kind=\"captions\" src=\"es.vtt\" srclang=\"es\" label=\"Español\"></video>',
    [etiqueta('video[controls] > track[kind=captions][src=\"es.vtt\"][srclang=es][label]')], 'La pista es un track dentro de video.'),
  EH('descripcion', 4, 'Resume para el buscador', 'Añade en head una meta description con el texto Horarios y turnos del taller.',
    '<main><h1>Turnos</h1></main>', '<main><h1>Turnos</h1></main>',
    [atributo('head > meta[name=description]', 'content', 'Horarios y turnos del taller.')], 'La descripción se declara en content.',
    '<meta name=\"description\" content=\"Horarios y turnos del taller.\">'),
  EH('ayuda', 4, 'Asocia la ayuda al campo', 'Relaciona el campo alias con el texto cuya id es formato usando aria-describedby.',
    '<label for=\"alias\">Alias</label><input id=\"alias\"><p id=\"formato\">Usa solo letras.</p>',
    '<label for=\"alias\">Alias</label><input id=\"alias\" aria-describedby=\"formato\"><p id=\"formato\">Usa solo letras.</p>',
    [atributo('input#alias', 'aria-describedby', 'formato'), etiqueta('p#formato')], 'Conserva label para el nombre.'),
  EH('salto', 5, 'Navegación por teclado', 'Añade un enlace directo de body a main#contenido y da a nav el nombre del encabezado #menu.',
    '<header><nav><h2 id=\"menu\">Secciones</h2></nav></header><main id=\"contenido\"><h1>Portada</h1></main>',
    '<a href=\"#contenido\">Saltar al contenido</a><header><nav aria-labelledby=\"menu\"><h2 id=\"menu\">Secciones</h2></nav></header><main id=\"contenido\"><h1>Portada</h1></main>',
    [etiqueta('body > a[href=\"#contenido\"]'), etiqueta('main#contenido'), etiqueta('nav[aria-labelledby=menu] > h2#menu')], 'Usa un fragmento para el salto y un id sin # en aria-labelledby.'),

  EF('clase', 1, 'Colorea el aviso', 'Da color maroon a la clase aviso.', '<p>Normal</p><p class="aviso">Aviso</p>',
    'p { color: navy; }', 'p { color: navy; } .aviso { color: maroon; }', [regla('.aviso', 'color', 'maroon')], 'Un punto selecciona una clase.'),
  EF('caja', 1, 'Conserva el ancho', 'Usa border-box y añade 1rem de relleno a .ficha.', '<p class="ficha">Ficha</p>',
    '.ficha { width: 10rem; }', '.ficha { width: 10rem; box-sizing: border-box; padding: 1rem; }',
    [regla('.ficha', 'box-sizing', 'border-box'), regla('.ficha', 'padding', '1rem')], 'El relleno debe contar dentro de width.'),
  EF('lectura', 1, 'Párrafos para leer', 'Pon line-height: 1.6 y max-width: 60ch en p.', '<p>Un párrafo de prueba.</p>',
    'p { color: #17202a; }', 'p { color: #17202a; line-height: 1.6; max-width: 60ch; }',
    [regla('p', 'line-height', '1.6'), regla('p', 'max-width', '60ch')], 'El interlineado lleva un número sin unidad.'),
  EF('insignia', 2, 'Etiqueta en la esquina', 'Fija span al borde superior de article con position absoluta y top: 0.', '<article><span>Nuevo</span><p>Agenda</p></article>',
    'article { padding: 1rem; }', 'article { padding: 1rem; position: relative; } span { position: absolute; top: 0; }',
    [regla('article', 'position', 'relative'), regla('span', 'position', 'absolute'), regla('span', 'top', '0')], 'El artículo establece la referencia.'),
  EF('menu', 2, 'Menú flexible', 'Usa flex en nav con separación .5rem y permite salto de línea.', '<nav><a href="#a">A</a><a href="#b">B</a></nav>',
    'nav { padding: 1rem; }', 'nav { display: flex; flex-wrap: wrap; gap: .5rem; padding: 1rem; }',
    [regla('nav', 'display', 'flex'), regla('nav', 'flex-wrap', 'wrap'), regla('nav', 'gap', '.5rem')], 'Activa flex-wrap.'),
  EF('cuadricula', 2, 'Dos columnas iguales', 'Usa grid en main y crea dos pistas 1fr 1fr.', '<main><article>Uno</article><article>Dos</article></main>',
    'main { display: block; }', 'main { display: grid; grid-template-columns: 1fr 1fr; }',
    [regla('main', 'display', 'grid'), regla('main', 'grid-template-columns', '1fr 1fr')], 'Una fracción igual para cada pista.'),
  EF('tema', 3, 'Color compartido', 'Declara --acento: navy en :root y aplícalo a los enlaces con var(--acento).', '<a href="#menu">Menú</a>',
    'a { color: navy; }', ':root { --acento: navy; } a { color: var(--acento); }',
    [regla(':root', '--acento', 'navy'), regla('a', 'color', 'var(--acento)')], 'Pon el valor compartido en la raíz.'),
  EF('responsive', 3, 'Columna lateral', 'Declara una pista 1fr y añade 2fr 1fr en una consulta min-width de 40rem.', '<main><article>Noticias</article><aside>Archivo</aside></main>',
    'main { display: grid; grid-template-columns: 1fr; }',
    'main { display: grid; grid-template-columns: 1fr; } @media (min-width: 40rem) { main { grid-template-columns: 2fr 1fr; } }',
    [regla('main', 'grid-template-columns', '1fr'), { ...regla('main', 'grid-template-columns', '2fr 1fr'), contexto: ['@media (min-width: 40rem)'] }], 'Redefine la propiedad dentro de @media.'),
  EF('transicion', 3, 'Sombra al enfocar', 'Transiciona box-shadow en 150ms en button y añade la sombra 0 0 6px navy al foco visible.', '<button type="button">Abrir</button>',
    'button { padding: .5rem; }', 'button { padding: .5rem; transition: box-shadow 150ms; } button:focus-visible { box-shadow: 0 0 6px navy; }',
    [regla('button', 'transition', 'box-shadow 150ms'), regla('button:focus-visible', 'box-shadow', '0 0 6px navy')], 'Deja transition en el estado base.'),
  EF('fluido', 4, 'Título con límites', 'Pon font-size: clamp(1rem, 4vw, 2rem) en h1.', '<h1>Agenda abierta</h1>',
    'h1 { font-size: 4vw; }', 'h1 { font-size: clamp(1rem, 4vw, 2rem); }',
    [regla('h1', 'font-size', 'clamp(1rem, 4vw, 2rem)')], 'clamp recibe mínimo, preferido y máximo.'),
  EF('relacion', 4, 'Destaca fichas con enlace', 'Da borde 1px solid navy a .ficha cuando contenga un enlace.', '<article class="ficha"><a href="#ver">Ver</a></article><article class="ficha">Próximamente</article>',
    '.ficha { padding: 1rem; }', '.ficha { padding: 1rem; } .ficha:has(a) { border: 1px solid navy; }',
    [regla('.ficha:has(a)', 'border', '1px solid navy')], 'Comprueba si existe el enlace con :has(a).'),
  EF('contenedor', 5, 'Ficha según su zona', 'Habilita consultas de ancho en .zona. En una consulta de 30rem, da a .ficha un Grid con pistas 1fr 1fr en la capa componentes.',
    '<section class="zona"><article class="ficha"><h2>Agenda</h2><p>Este lunes.</p></article></section>',
    '.ficha { padding: 1rem; }',
    '@layer componentes { .zona { container-type: inline-size; } @container (min-width: 30rem) { .ficha { display: grid; grid-template-columns: 1fr 1fr; } } }',
    [regla('.zona', 'container-type', 'inline-size'), ...['display', 'grid-template-columns'].map((p, i) => ({
      ...regla('.ficha', p, ['grid', '1fr 1fr'][i]), contexto: ['@layer componentes', '@container (min-width: 30rem)']
    }))], 'La consulta mira la zona, antecesora de la ficha.'),

  EJ('suma', 1, 'Suma dos números', 'Devuelve la suma de a y b.', 'function sumar(a, b)', '  return a + b;',
    [['sumar(2, 3)', 5], ['sumar(-4, 1)', -3]], 'Usa return para entregar el total.'),
  EJ('par', 1, 'Reconoce pares', 'Devuelve true si el entero es par, incluyendo cero y negativos.', 'function esPar(n)', '  return n % 2 === 0;',
    [['esPar(0)', true], ['esPar(-3)', false], ['esPar(-8)', true]], 'Comprueba el resto de dividir por dos.'),
  EJ('alternativa', 1, 'Cantidad por defecto', 'Devuelve cantidad salvo si es null o undefined. En ese caso devuelve 3.', 'function turnos(cantidad)', '  return cantidad ?? 3;',
    [['turnos(0)', 0], ['turnos()', 3], ['turnos(7)', 7], ['turnos(null)', 3]], 'Cero es un valor válido.'),
  EJ('acumulador', 2, 'Suma los positivos', 'Usa un bucle para sumar los números mayores que cero.', 'function totalPositivo(numeros)',
    '  let suma = 0;\n  for (const n of numeros) if (n > 0) suma += n;\n  return suma;',
    [['totalPositivo([-5, 2, 4])', 6], ['totalPositivo([])', 0], ['totalPositivo([1, 3, -6, 3])', 7]], 'Empieza con una suma igual a cero.'),
  EJ('lista', 2, 'Transforma precios', 'Devuelve los precios de al menos 5, duplicados y en su orden original.', 'function oferta(precios)',
    '  return precios.filter(n => n >= 5).map(n => n * 2);',
    [['oferta([2, 9, 5])', [18, 10]], ['oferta([1, 4])', []], ['oferta([6, 7])', [12, 14]]], 'Filtra primero y transforma después.'),
  EJ('nombre', 2, 'Limpia un nombre', 'Une las partes con un espacio tras limpiar extremos y eliminar partes vacías.', 'function nombreCompleto(partes)',
    '  return partes.map(p => p.trim()).filter(Boolean).join(" ");',
    [['nombreCompleto([" Ana ", " ", "Sol"])', 'Ana Sol'], ['nombreCompleto(["", "Luz"])', 'Luz'], ['nombreCompleto([])', '']], 'Limpia antes de filtrar.'),
  EJ('copia', 3, 'Cambia una preferencia', 'Devuelve una ficha nueva con ajustes.tema actualizado. Preserva los demás datos y el original.', 'function cambiarTema(ficha, tema)',
    '  return { ...ficha, ajustes: { ...ficha.ajustes, tema } };',
    [['cambiarTema({ id: 2, ajustes: { tema: "claro", zoom: 2 } }, "oscuro")', {id: 2, ajustes: {tema: 'oscuro', zoom: 2}}],
     ['(() => { const f = { ajustes: { tema: "claro" } }; const g = cambiarTema(f, "gris"); return [g !== f, g.ajustes !== f.ajustes, f.ajustes.tema, g.ajustes.tema]; })()', [true, true, 'claro', 'gris']]], 'Copia la ficha y sus ajustes.'),
  EJ('contador', 3, 'Contadores independientes', 'Crea una función que al llamarla aumenta y devuelve su contador, inicializado con inicio.', 'function contador(inicio)',
    '  let valor = inicio;\n  return () => ++valor;',
    [['(() => { const a = contador(0), b = contador(8); return [a(), a(), b(), a()]; })()', [1, 2, 9, 3]], ['contador(-2)()', -1]], 'Declara el estado en la función exterior.', 'return () => 0;'),
  EJ('formato', 3, 'Lee una lista JSON', 'Devuelve la lista que contiene el texto JSON. Devuelve [] si falla la lectura o si contiene otra cosa.', 'function leerLista(texto)',
    '  try {\n    const lista = JSON.parse(texto);\n    return Array.isArray(lista) ? lista : [];\n  } catch (error) {\n    if (!(error instanceof SyntaxError)) throw error;\n    return [];\n  }',
    [['leerLista("[1,2]")', [1,2]], ['leerLista("{")', []], ['leerLista("{}")', []], ['leerLista("null")', []]], 'Analiza en try y comprueba Array.isArray.'),
  EJ('frecuencias', 4, 'Cuenta códigos', 'Devuelve un objeto con el número de apariciones de cada código de texto.', 'function frecuencias(codigos)',
    '  const cuentas = new Map();\n  for (const codigo of codigos) cuentas.set(codigo, (cuentas.get(codigo) ?? 0) + 1);\n  return Object.fromEntries(cuentas);',
    [['frecuencias(["A","B","A"])', {A:2,B:1}], ['frecuencias([])', {}], ['frecuencias(["constructor","constructor"])', {constructor:2}]], 'Usa Map para separar las claves de las propiedades heredadas.'),
  EJ('fetch', 4, 'Valida una respuesta HTTP', 'Implementa validarRespuesta(respuesta) para llamarla justo después de await fetch(url). Si ok es verdadero, devuelve el mismo objeto. Si es falso, lanza Error con el texto HTTP seguido de un espacio y el estado. La función recibe una respuesta ya disponible.',
    'function validarRespuesta(respuesta)', '  if (!respuesta.ok) throw new Error("HTTP " + respuesta.status);\n  return respuesta;',
    [['(() => { const r = { ok: true, status: 204 }; return validarRespuesta(r) === r; })()', true],
     ['(() => { try { validarRespuesta({ ok: false, status: 404 }); } catch (error) { return [error instanceof Error, error.message]; } return null; })()', [true, 'HTTP 404']],
     ['(() => { try { validarRespuesta({ ok: false, status: 503 }); } catch (error) { return error.message; } return null; })()', 'HTTP 503']],
    'Comprueba respuesta.ok. La lectura con await respuesta.json() le corresponde al código que llama.'),
  EJ('rango', 5, 'Genera un intervalo', 'Crea un generador de enteros desde inicio incluido hasta fin excluido, avanzando de uno en uno.', 'function* intervalo(inicio, fin)',
    '  for (let n = inicio; n < fin; n++) yield n;',
    [['[...intervalo(2, 5)]', [2, 3, 4]], ['[...intervalo(5, 5)]', []], ['[...intervalo(-2, 1)]', [-2,-1,0]]], 'Usa yield en cada vuelta.'),

  EP('salida', 1, 'Saludo en consola', 'Muestra exactamente Hola, Dojo, sin salto de línea.',
    'echo "Hola";', 'echo "Hola, Dojo";', [['Hola, Dojo']], 'Escribe la cadena completa en echo.'),
  EP('producto', 1, 'Precio de varias unidades', 'Lee primero el precio y luego la cantidad, ambos enteros por línea. Imprime el producto.',
    '$precio = (int) trim(fgets(STDIN));\n$cantidad = (int) trim(fgets(STDIN));\necho $precio;',
    '$precio = (int) trim(fgets(STDIN));\n$cantidad = (int) trim(fgets(STDIN));\necho $precio * $cantidad;',
    [['21', ['7','3']], ['0', ['12','0']]], 'Multiplica con *.'),
  EP('paridad', 1, 'Par o impar', 'Lee un entero. Imprime par para los pares e impar para los demás.',
    '$n = (int) trim(fgets(STDIN));\necho "par";',
    '$n = (int) trim(fgets(STDIN));\nif ($n % 2 === 0) { echo "par"; } else { echo "impar"; }',
    [['par', ['0']], ['impar', ['-3']], ['par', ['12']]], 'Revisa el resto con %.'),
  EP('estado', 2, 'Etiqueta un estado', 'Lee un entero y usa match. Imprime listo para 1, pendiente para 0 y desconocido en los demás casos.',
    '$n = (int) trim(fgets(STDIN));\necho "pendiente";',
    '$n = (int) trim(fgets(STDIN));\necho match ($n) { 1 => "listo", 0 => "pendiente", default => "desconocido" };',
    [['listo', ['1']], ['pendiente', ['0']], ['desconocido', ['2']]], 'Añade un brazo default.'),
  EP('conteo', 2, 'Cuenta valores altos', 'Lee enteros separados por espacios en una línea. Cuenta los valores de 5 en adelante.',
    '$linea = trim(fgets(STDIN));\n$numeros = preg_split("/\\s+/", $linea, -1, PREG_SPLIT_NO_EMPTY);\necho count($numeros);',
    '$linea = trim(fgets(STDIN));\n$numeros = preg_split("/\\s+/", $linea, -1, PREG_SPLIT_NO_EMPTY);\n$total = 0;\nforeach ($numeros as $n) { if ((int) $n >= 5) { $total++; } }\necho $total;',
    [['2', ['2 5 9']], ['2', [' 7\t3  8 ']], ['0', ['0 -1']], ['0', ['']]], 'Incrementa solo si la condición se cumple.'),
  EP('agenda', 2, 'Busca un turno', 'Lee el día. Imprime 08:00 para lunes, 09:30 para martes y cerrado para cualquier otro día.',
    '$dia = trim(fgets(STDIN));\n$agenda = ["lunes" => "08:00", "martes" => "09:30"];\necho $dia;',
    '$dia = trim(fgets(STDIN));\n$agenda = ["lunes" => "08:00", "martes" => "09:30"];\necho $agenda[$dia] ?? "cerrado";',
    [['08:00', ['lunes']], ['09:30', ['martes']], ['cerrado', ['viernes']]], 'Accede por clave y usa ?? si no existe.'),
  EP('partes', 3, 'Lista sin huecos', 'Lee una lista separada por comas. Limpia cada parte, quita las vacías y únelas con /, conservando el texto 0.',
    '$linea = trim(fgets(STDIN));\necho $linea;',
    '$linea = trim(fgets(STDIN));\n$partes = array_map("trim", explode(",", $linea));\n$validas = array_filter($partes, fn (string $parte): bool => $parte !== "");\necho implode("/", $validas);',
    [['pan/fruta', [' pan, , fruta ']], ['0/luz', ['0, luz']], ['', [' , ']]], 'Filtra comparando literalmente con la cadena vacía.'),
  EP('parametros', 3, 'Configura el total', 'Define importe con precio, cantidad por defecto 2 y envío por defecto 0. Lee precio y envío y llama con envío por nombre.',
    '$precio = (int) trim(fgets(STDIN));\n$envio = (int) trim(fgets(STDIN));\necho $precio + $envio;',
    'function importe(int $precio, int $cantidad = 2, int $envio = 0): int {\n    return $precio * $cantidad + $envio;\n}\n$precio = (int) trim(fgets(STDIN));\n$envio = (int) trim(fgets(STDIN));\necho importe($precio, envio: $envio);',
    [['17', ['7','3']], ['8', ['4','0']]], 'Usa envio: $envio en la llamada.'),
  EP('escape', 3, 'Muestra un título seguro', 'Lee un título. Tras limpiar los extremos, imprime Falta título si queda vacío y escapa el resto para HTML UTF-8.',
    '$titulo = trim(fgets(STDIN));\necho $titulo;',
    '$titulo = trim(fgets(STDIN));\necho $titulo === "" ? "Falta título" : htmlspecialchars($titulo, ENT_QUOTES | ENT_SUBSTITUTE, "UTF-8");',
    [['A &amp; B', [' A & B ']], ['&lt;p&gt;', ['<p>']], ['&quot;Café&quot; &#039;hoy&#039;', ['"Café" \'hoy\'']], ['Falta título', [' ']]], 'Aplica htmlspecialchars después de validar.'),
  EP('interfaz', 4, 'Etiqueta una tarea', 'Crea la interfaz Etiquetable y una clase Tarea con id privado. Lee un entero y muestra Tarea # seguido de ese id.',
    '$id = (int) trim(fgets(STDIN));\necho $id;',
    'interface Etiquetable { public function etiqueta(): string; }\nfinal class Tarea implements Etiquetable {\n    public function __construct(private int $id) {}\n    public function etiqueta(): string { return "Tarea #" . $this->id; }\n}\n$id = (int) trim(fgets(STDIN));\necho (new Tarea($id))->etiqueta();',
    [['Tarea #4', ['4']], ['Tarea #12', ['12']]], 'Declara etiqueta en la interfaz y define su cuerpo en la clase.'),
  EP('excepcion', 4, 'Rechaza un divisor cero', 'Lee dos enteros. Haz que dividir lance una excepción con Sin divisor si el segundo es cero. Captúrala e imprime su mensaje. Si hay resultado, imprímelo.',
    '$a = (int) trim(fgets(STDIN));\n$b = (int) trim(fgets(STDIN));\necho $a;',
    'function dividir(int $a, int $b): float {\n    if ($b === 0) { throw new InvalidArgumentException("Sin divisor"); }\n    return $a / $b;\n}\n$a = (int) trim(fgets(STDIN));\n$b = (int) trim(fgets(STDIN));\ntry { echo dividir($a, $b); } catch (InvalidArgumentException $error) { echo $error->getMessage(); }',
    [['2.5', ['5','2']], ['Sin divisor', ['5','0']]], 'Valida el divisor dentro de la función.'),
  EP('enum', 5, 'Decodifica un estado', 'Define un enum Estado con valores abierto y cerrado. Lee una cadena, usa tryFrom y escribe el valor válido o Estado inválido.',
    '$texto = trim(fgets(STDIN));\necho $texto;',
    'enum Estado: string { case Abierto = "abierto"; case Cerrado = "cerrado"; }\n$texto = trim(fgets(STDIN));\necho Estado::tryFrom($texto)?->value ?? "Estado inválido";',
    [['abierto', ['abierto']], ['cerrado', ['cerrado']], ['Estado inválido', ['archivado']]], 'tryFrom devuelve null para valores ajenos al enum.')
];






const html = [
  H('documento', 'Tu primer documento', 'Separar los datos de la página del contenido visible.',
    ['HTML describe la estructura del contenido. Una etiqueta de apertura y otra de cierre rodean el contenido de un elemento. Los atributos van en la apertura y añaden datos.', 'El doctype pide el modo estándar. html encierra el documento, head configura la página y body contiene lo que lees. meta es un elemento vacío y no lleva cierre.'],
    '<h1>Mi primer sitio</h1>\n<p>Hoy empiezo con HTML.</p>', 'Busca el título de la pestaña y compáralo con el encabezado visible.',
    'Declara el idioma real en html y guarda el archivo en UTF-8 para conservar las tildes.',
    [['<!doctype html>', 'Declaración del modo estándar.', '<!doctype html>'], ['lang', 'Idioma principal del contenido.', 'lang="es"']],
    [['Las tildes se ven mal', 'La codificación del archivo y la declaración no coinciden.', 'Guarda en UTF-8 y declara meta charset al comienzo de head.']]),
  H('texto', 'Encabezados y texto', 'Organizar un texto con una jerarquía que se pueda recorrer.',
    ['h1 identifica el tema principal. h2 abre una sección y h3 una subsección. El número expresa el nivel de la sección.', 'p agrupa una idea. strong señala importancia y em cambia el énfasis de lectura. Escribe &lt; para mostrar el carácter < sin abrir una etiqueta.'],
    '<h1>Cuaderno</h1>\n<h2>Hoy</h2>\n<p>Trae <strong>agua</strong> y llega <em>temprano</em>.</p>', 'Cambia h2 a h3 y observa cómo cambia la jerarquía.',
    'Ordena primero los encabezados. Ajusta su tamaño después con CSS.',
    [['h2', 'Encabezado de segundo nivel.', '<h2>Hoy</h2>'], ['&lt;', 'Referencia al carácter menor que.', '<code>&lt;p&gt;</code>']],
    [['El texto queda pegado', 'En texto normal el navegador reúne espacios y saltos consecutivos.', 'Separa las ideas con párrafos.']]),
  H('recursos', 'Enlaces e imágenes', 'Conectar páginas y representar imágenes con una alternativa.',
    ['a con href lleva a una dirección. Una ruta relativa se resuelve desde la URL base, que normalmente es la del documento. Un fragmento con # busca un id de la página.', 'img usa src para localizar el archivo. Escribe en alt el contenido o la función que una persona necesita para entender la imagen en ese contexto. Una imagen puramente decorativa lleva alt vacío.'],
    '<a href="#foto">Ir a la muestra</a>\n<h2 id="foto">Muestra</h2>\n<img width="40" height="40" alt="Círculo verde" src="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 40 40%27%3E%3Ccircle cx=%2720%27 cy=%2720%27 r=%2718%27 fill=%27green%27/%3E%3C/svg%3E">',
    'Pulsa el enlace. La imagen está incluida en la dirección y funciona sin conexión.',
    'Escribe enlaces que indiquen su destino y declara ancho y alto para reservar espacio antes de cargar la imagen.',
    [['href', 'Destino de un enlace.', 'href="#foto"'], ['alt', 'Alternativa textual de una imagen.', 'alt="Círculo verde"']],
    [['El enlace interno no te lleva al destino', 'El fragmento y el id son distintos.', 'Haz coincidir href="#foto" con id="foto".']]),
  H('listas', 'Listas y pasos', 'Elegir entre una lista ordenada y una sin orden.',
    ['Usa ol si el orden cambia el significado, como en una receta. Usa ul si puedes reordenar los puntos sin cambiar la idea.', 'Cada punto es un li. Si un punto tiene subpuntos, coloca la segunda lista dentro de ese li.'],
    '<ol>\n  <li>Prepara el equipo<ul><li>Carga la batería</li></ul></li>\n  <li>Enciende el equipo</li>\n</ol>',
    'La sublista conserva su relación con el primer paso.', 'Deja que el navegador genere la numeración cuando puedes usar ol.',
    [['ol', 'Lista ordenada.', '<ol><li>Mezcla</li></ol>'], ['li', 'Elemento de una lista.', '<li>Carga la batería</li>']],
    [['La sublista queda al mismo nivel', 'Cerraste li antes de abrirla.', 'Mueve ul antes de </li>.']]),
  H('tablas', 'Tablas de datos', 'Relacionar las celdas con sus encabezados.',
    ['caption pone nombre a la tabla. Cada tr es una fila. Usa th para encabezados y td para datos.', 'scope="col" indica que un encabezado corresponde a su columna. scope="row" hace lo propio con la fila. thead y tbody agrupan las filas.'],
    '<table>\n  <caption>Turnos</caption>\n  <thead><tr><th scope="col">Día</th><th scope="col">Hora</th></tr></thead>\n  <tbody><tr><th scope="row">Lunes</th><td>08:00</td></tr></tbody>\n</table>',
    'Lee la celda 08:00 junto con sus dos encabezados.', 'Reserva las tablas para datos que tengan una relación entre filas y columnas.',
    [['scope', 'Asocia una cabecera a una fila o columna.', 'scope="row"'], ['caption', 'Título de la tabla.', '<caption>Turnos</caption>']],
    [['Una columna aparece corrida', 'Una fila tiene una celda de más o de menos.', 'Cuenta las celdas por fila y revisa colspan si lo usas.']]),
  H('formularios', 'Formularios y validación', 'Etiquetar campos y definir restricciones de entrada.',
    ['label con for usa el id de un control. name identifica el valor cuando se envía. Durante la validación del navegador, required exige un valor y type="email" revisa la forma básica de la dirección.', 'Usa GET para consultas sin cambios de estado. Los valores aparecen en la URL, así que evita enviar datos sensibles por GET. Usa POST para los cambios y valida siempre en el servidor.'],
    '<form method="get">\n  <label for="correo">Correo</label>\n  <input id="correo" name="correo" type="email" required>\n  <button type="submit">Enviar</button>\n</form>',
    'Intenta enviar el campo vacío o con una dirección incompleta. La vista previa permite ver la validación. Para probar el envío con una dirección válida, abre el documento como página independiente.', 'Explica el formato antes de que el usuario se equivoque y conserva los campos válidos tras un fallo del servidor.',
    [['name', 'Clave que se envía con el valor.', 'name="correo"'], ['required', 'Atributo booleano que exige un valor.', '<input required>']],
    [['El formulario envía un campo menos', 'El campo tiene id pero carece de name.', 'Añade name al control.']]),
  H('semantica', 'Regiones y secciones', 'Elegir elementos según la función del contenido.',
    ['header presenta una página o sección. nav agrupa navegación relevante y main contiene el contenido principal visible.', 'article tiene sentido como pieza independiente. section reúne contenido sobre un tema y suele tener encabezado. footer cierra su región con información secundaria.'],
    '<header><nav><a href="#agenda">Agenda</a></nav></header>\n<main id="agenda"><h1>Agenda</h1><article><h2>Taller</h2><p>El lunes a las ocho.</p></article></main>\n<footer>Dojo</footer>',
    'En el ejemplo puedes identificar la navegación y el contenido principal leyendo las etiquetas.', 'Usa un único main visible y conserva el orden lógico del contenido en el documento.',
    [['main', 'Región del contenido principal.', '<main id="agenda">…</main>'], ['article', 'Pieza que se puede leer por separado.', '<article>…</article>']],
    [['Cuesta distinguir el contenido principal', 'Todas las regiones están hechas con div.', 'Usa main, nav y otros elementos semánticos donde corresponda.']]),
  H('accesibilidad', 'Teclado, nombres y ARIA', 'Dar nombre a controles y regiones de forma accesible.',
    ['Prueba Tab, Mayús+Tab y Enter. Los enlaces y botones nativos ya tienen interacción con teclado. Un enlace de salto reduce el recorrido repetido hasta main.', 'ARIA añade información para tecnologías de asistencia. aria-labelledby toma el nombre del elemento indicado y aria-describedby aporta una descripción. Prioriza el nombre nativo de un botón o un campo.'],
    '<a href="#principal">Saltar al contenido</a>\n<nav aria-labelledby="temas"><h2 id="temas">Temas</h2><a href="#ayuda">Ayuda</a></nav>\n<main id="principal" tabindex="-1"><h1>Preferencias</h1>\n  <button type="button" aria-describedby="ayuda">Guardar</button><p id="ayuda">Guarda en este dispositivo.</p>\n</main>',
    'Activa el enlace de salto con Enter y pulsa Tab para llegar a Guardar. tabindex="-1" permite que main reciba el foco del salto sin sumar otra parada a la secuencia de Tab.', 'Revisa nombres, foco visible, alternativas de imágenes y etiquetas de campos con teclado y un lector de pantalla.',
    [['aria-labelledby', 'Relaciona el nombre con otro elemento por id.', 'aria-labelledby="temas"'], ['landmark', 'Región que permite navegar por partes de la página.', '<main>…</main>']],
    [['Un div con role="button" no responde a Enter', 'El rol aporta semántica pero no comportamiento.', 'Usa button para tener foco y activación nativos.']]),
  H('multimedia', 'Audio y vídeo', 'Preparar medios con controles y alternativas.',
    ['audio y video con controls ofrecen pausa y volumen. source permite ofrecer más de un formato y el navegador selecciona uno compatible.', 'Para vídeo, track puede aportar subtítulos en WebVTT. La transcripción ayuda a quien necesita leer o buscar el contenido.'],
    '<audio controls preload="none" src="data:audio/wav;base64,UklGRiUAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQEAAACA">Tu navegador no admite audio.</audio>\n<p>Transcripción de la muestra: silencio.</p>',
    'La muestra incluye un audio muy corto en el documento. Puedes inspeccionar los controles sin bajar archivos.', 'Evita la reproducción automática. Para vídeo incorpora subtítulos sincronizados y prueba un formato alternativo.',
    [['controls', 'Activa los controles nativos.', '<audio controls>'], ['track', 'Asocia subtítulos u otras pistas al vídeo.', '<track kind="captions" src="es.vtt" srclang="es" label="Español">']],
    [['Los subtítulos no se pueden elegir', 'Falta la pista o su archivo WebVTT no carga.', 'Revisa src y que el archivo comience con WEBVTT.']]),
  H('metadatos', 'Metadatos y revisión final', 'Preparar una página para móviles, buscadores y mantenimiento.',
    ['title identifica la página en pestañas y resultados. La descripción resume el contenido y un buscador puede usarla para el fragmento del resultado.', 'viewport hace que el ancho de diseño se ajuste al dispositivo. Los títulos y enlaces descriptivos ayudan a entender el tema y a encontrar páginas relacionadas.'],
    '<main><h1>Horario del taller</h1><p>Lunes, 08:00.</p></main>', 'Inspecciona head y localiza la descripción. Personaliza también title para una página real.',
    'Antes de publicar, valida el HTML, revisa enlaces y prueba zoom, teclado y pantalla estrecha.',
    [['meta description', 'Resumen breve y específico de una página.', '<meta name="description" content="Horarios del taller">'], ['viewport', 'Ajusta la ventana de diseño al ancho del dispositivo.', 'content="width=device-width, initial-scale=1"']],
    [['Varias páginas se confunden en las pestañas', 'Compartes el mismo title en todas.', 'Pon un título único y descriptivo por página.']], '<meta name="description" content="Consulta el horario semanal del taller.">')
];

const css = [
  F('cascada', 'Selectores y cascada', 'Predecir qué declaración gana.',
    ['Una regla une un selector y declaraciones. p elige etiquetas, .aviso elige clases y #entrada elige un id.', 'La cascada compara el origen, la importancia y la capa antes de mirar la especificidad. Dentro de la misma capa y con igual importancia, un id pesa más que una clase y una clase pesa más que un tipo. Si también empatan en especificidad y proximidad de ámbito, gana la última declaración. Una propiedad heredable usa el valor del padre si no hay una declaración que lo reemplace.'],
    '<p class="aviso">Revisa el horario.</p>', 'p { color: navy; }\n.aviso { color: maroon; }', 'La clase pesa más que el selector de tipo. Invierte las dos reglas y compruébalo.',
    'Usa clases de baja especificidad para que puedas ajustar una variante sin recurrir a !important.', [['selector', 'Patrón para elegir elementos.', '.aviso'], ['cascada', 'Orden que resuelve declaraciones en competencia.', '.aviso { color: maroon; }']],
    [['Una regla posterior no gana', 'Su selector tiene menor especificidad.', 'Inspecciona las reglas aplicadas y simplifica el selector más fuerte.']]),
  F('caja', 'El modelo de caja', 'Distinguir contenido, relleno, borde y margen.',
    ['Cada caja tiene contenido, padding alrededor, border y margin por fuera. Con content-box, width mide solo el contenido.', 'Con border-box, el ancho incluye padding y borde. El margen sigue fuera. max-width limita una caja cuando sobra sitio.'],
    '<div class="ficha">Mide mi caja.</div>', '.ficha { box-sizing: border-box; width: 200px; max-width: 100%; padding: 1rem; border: 2px solid; margin: 1rem auto; }',
    'Inspecciona la caja y cambia box-sizing para ver cuánto ocupa.', 'Configura border-box de forma coherente y deja que el alto crezca con el contenido.', [['padding', 'Espacio entre contenido y borde.', 'padding: 1rem'], ['margin', 'Espacio exterior al borde.', 'margin: 1rem auto']],
    [['Una tarjeta de 200 px ocupa más', 'content-box suma borde y relleno al ancho.', 'Usa box-sizing: border-box.']]),
  F('medidas', 'Colores y unidades', 'Elegir una medida según qué debe escalar.',
    ['px es una unidad CSS. rem depende del tamaño de letra de la raíz y em suele depender de la letra del elemento. En font-size, em toma la referencia del padre.', 'El porcentaje depende de la propiedad. En width suele mirar el ancho del contenedor. Puedes escribir colores por nombre, hexadecimal o rgb().'],
    '<p class="mensaje">Texto legible sobre fondo claro.</p>', '.mensaje { color: #18283c; background: rgb(230 240 250); width: 80%; padding: 1rem; }',
    'Reduce el ancho de la vista y observa cómo cambia el 80%.', 'Prueba el contraste entre texto y fondo y transmite los avisos también con palabras.', [['rem', 'Unidad relativa a la fuente raíz.', 'padding: 1rem'], ['rgb()', 'Color por canales rojo, verde y azul.', 'rgb(230 240 250)']],
    [['La separación crece en una lista anidada', 'Aplicaste font-size en em a cada nivel.', 'Usa rem para un tamaño estable entre niveles.']]),
  F('tipografia', 'Tipografía legible', 'Ajustar familia, interlineado y longitud de lectura.',
    ['Da a font-family una lista de alternativas y termina con una familia genérica. font-weight decide el peso de la letra.', 'line-height sin unidad multiplica el tamaño de cada elemento. ch aproxima el ancho del carácter cero y permite limitar la longitud de una línea.'],
    '<article><h1>Cuaderno de campo</h1><p>Cuando las líneas son muy largas, cuesta encontrar el comienzo de la siguiente. Aumenta el texto para probar la lectura.</p></article>',
    'article { font-family: system-ui, sans-serif; line-height: 1.6; max-width: 60ch; }\nh1 { font-weight: 700; }', 'Haz zoom y observa cómo conserva espacio entre líneas.',
    'Prueba párrafos reales y tamaños grandes antes de ajustar el diseño al píxel.', [['line-height', 'Altura de la línea.', 'line-height: 1.6'], ['ch', 'Unidad basada en el ancho del cero.', 'max-width: 60ch']],
    [['Las letras se recortan al ampliar', 'Una caja tiene altura fija.', 'Deja que el bloque crezca con el texto.']]),
  F('flujo', 'Flujo, display y posición', 'Saber cuándo una caja ocupa espacio en el flujo.',
    ['Un bloque suele empezar en una línea nueva, mientras que una caja inline participa en la línea. inline-block participa en la línea y admite ancho y alto.', 'relative mantiene el hueco en el flujo y puede servir de referencia a absolute. absolute saca la caja del flujo. fixed se fija normalmente a la ventana y sticky se pega dentro de su contenedor al llegar a un umbral.'],
    '<article><span>Nuevo</span><h1>Agenda</h1><p>Turno de mañana</p></article>', 'article { position: relative; padding: 2rem 1rem 1rem; border: 1px solid; }\nspan { position: absolute; top: .5rem; right: .5rem; }',
    'Quita relative y observa qué referencia usa la etiqueta.', 'Reserva espacio para las capas que puedan cruzar el texto, especialmente con zoom.', [['display', 'Controla cómo participa una caja en el diseño.', 'display: inline-block'], ['position', 'Elige el esquema de posicionamiento.', 'position: relative']],
    [['Un distintivo aparece en una esquina de la pantalla', 'Su padre no establece la referencia esperada.', 'Pon position: relative en el contenedor.']]),
  F('flex', 'Flexbox', 'Alinear elementos en una dirección y dejar que se envuelvan.',
    ['display: flex convierte a los hijos directos en elementos flexibles. flex-direction define el eje principal. justify-content distribuye en ese eje y align-items alinea en el transversal.', 'gap crea separación entre elementos. flex-wrap abre otra fila si las cajas no caben. flex-basis da el tamaño inicial en el eje principal.'],
    '<nav><a href="#inicio">Inicio</a><a href="#agenda">Agenda</a><a href="#equipo">Equipo</a></nav>',
    'nav { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; }\na { padding: .5rem; }', 'Estrecha la vista hasta que los enlaces ocupen dos líneas.',
    'Mantén el orden del DOM en el orden de lectura y del teclado.', [['flex-wrap', 'Permite que los elementos se repartan en varias líneas.', 'flex-wrap: wrap'], ['gap', 'Separación entre cajas.', 'gap: 1rem']],
    [['justify-content parece alinear verticalmente', 'Con column el eje principal es vertical.', 'Identifica el eje antes de elegir la propiedad.']]),
  F('grid', 'Cuadrículas con Grid', 'Diseñar columnas y filas coordinadas.',
    ['Grid crea pistas en dos direcciones. grid-template-columns declara los tamaños de las columnas y fr reparte el espacio restante.', 'repeat evita repetir una definición. minmax define límites. auto-fit crea las pistas que quepan y colapsa las que queden vacías después de colocar los elementos.'],
    '<main><article>Pan</article><article>Fruta</article><article>Agua</article></main>',
    'main { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); gap: 1rem; }\narticle { border: 1px solid; padding: 1rem; }',
    'Prueba tres anchos de ventana y cuenta las columnas.', 'Permite que el contenido largo se parta y evita mínimos que desborden una pantalla pequeña.', [['fr', 'Fracción del espacio disponible en Grid.', '1fr'], ['minmax()', 'Límites de una pista.', 'minmax(12rem, 1fr)']],
    [['Aparece desplazamiento horizontal', 'La pista tiene un mínimo mayor que la ventana.', 'Acota el mínimo con min(100%, 12rem).']]),
  F('responsive', 'Diseño adaptable', 'Cambiar el diseño cuando el contenido necesita sitio.',
    ['Empieza con una columna y añade pistas cuando quepan. Las consultas @media comprueban características de la ventana o preferencias del dispositivo.', 'Una consulta con min-width se aplica desde ese ancho. Para imágenes usa max-width: 100% y height: auto si quieres conservar su proporción.'],
    '<main><article>Actividades</article><aside>Horario</aside></main>', 'main { display: grid; gap: 1rem; }\n@media (min-width: 40rem) { main { grid-template-columns: 2fr 1fr; } }',
    'Prueba la vista a ambos lados de 40rem.', 'Elige el punto de cambio observando cuándo dejan de caber los contenidos.', [['@media', 'Aplica reglas si se cumple una consulta de medios.', '@media (min-width: 40rem)'], ['min-width', 'Ancho mínimo consultado.', '(min-width: 40rem)']],
    [['En móvil la consulta parece ignorada', 'Falta viewport y el navegador usa un ancho virtual mayor.', 'Añade la meta viewport estándar.']]),
  F('variables', 'Propiedades personalizadas', 'Compartir decisiones de diseño y cambiarlas por contexto.',
    ['Un nombre que empieza por -- define una propiedad personalizada. Por defecto, cada hijo hereda su valor calculado del padre y puede redefinirlo en su propio selector.', 'var(--nombre, valor) toma el valor alternativo si la propiedad no está disponible. Las referencias var() dentro de una propiedad personalizada se resuelven antes de heredar su valor.'],
    '<p class="tarjeta">Agenda general</p><p class="tarjeta aviso">Cambio de horario</p>',
    ':root { --borde: navy; }\n.tarjeta { border-inline-start: .3rem solid var(--borde, black); padding: .5rem; }\n.aviso { --borde: maroon; }',
    'Cambia --borde en :root y comprueba cuál de los dos bordes cambia.', 'Nombra las propiedades por su función para poder cambiar el color sin cambiar el nombre.', [[':root', 'Selecciona el elemento raíz.', ':root { --borde: navy; }'], ['var()', 'Lee una propiedad personalizada.', 'var(--borde, black)']],
    [['El valor alternativo no aparece', 'La variable existe pero su valor no sirve para esa propiedad.', 'Revisa el valor de la variable en el elemento que la usa.']]),
  F('movimiento', 'Transiciones y animaciones', 'Añadir movimiento breve respetando las preferencias.',
    ['transition interpola dos estados cuando cambia una propiedad animable. @keyframes describe una secuencia con puntos de inicio, fin y pasos intermedios.', 'transform suele mover una caja sin recalcular el flujo. prefers-reduced-motion permite ofrecer una variante sin movimiento.'],
    '<button type="button">Explorar</button>',
    'button { animation: aparecer 250ms ease-out; transition: transform 150ms ease-out; }\nbutton:hover, button:focus-visible { transform: translateY(-2px); }\n@keyframes aparecer { from { opacity: .4; } to { opacity: 1; } }\n@media (prefers-reduced-motion: reduce) { button { animation: none; transition: none; } button:hover, button:focus-visible { transform: none; } }',
    'Pasa el puntero por el botón y luego dale foco con Tab.', 'Anima propiedades concretas y conserva el significado del diseño cuando se desactiva el movimiento.', [['transition', 'Interpolación entre estados.', 'transition: opacity 150ms'], ['@keyframes', 'Define los pasos de una animación.', '@keyframes aparecer { to { opacity: 1; } }']],
    [['El cambio de estado da un salto al volver', 'La transición solo está declarada en :hover.', 'Declárala en el estado base.']]),
  F('componentes', 'CSS moderno y arquitectura', 'Organizar reglas que se puedan reutilizar en distintos contenedores.',
    ['BEM usa bloque, elemento y modificador, como ficha__titulo y ficha--destacada. @layer ordena grupos de reglas. En declaraciones normales, las capas posteriores ganan sobre las anteriores y las reglas sin capa ganan sobre las reglas en capas.', ':has() selecciona según relaciones con otros elementos. Una consulta @container adapta un componente al ancho de su contenedor. clamp(mínimo, preferido, máximo) limita un tamaño fluido.'],
    '<section class="zona"><article class="ficha ficha--destacada"><h2 class="ficha__titulo">Taller</h2><p>Inscripciones abiertas.</p><a href="#turnos">Turnos</a></article></section>',
    '@layer base, componentes;\n@layer base { h2 { margin-block: 0; } }\n@layer componentes {\n  .zona { container-type: inline-size; }\n  .ficha { padding: 1rem; }\n  .ficha--destacada:has(a) { border: 2px solid; }\n  .ficha__titulo { font-size: clamp(1.25rem, 3vw, 2rem); }\n  @container (min-width: 30rem) { .ficha { display: grid; grid-template-columns: 2fr 1fr; } }\n}',
    'Estrecha la zona y quita el enlace para probar las dos condiciones.', 'Da al componente un diseño base usable y añade mejoras donde se admita la función moderna.',
    [['@layer', 'Agrupa reglas en una capa de la cascada.', '@layer base, componentes;'], [':has()', 'Comprueba una relación en un selector.', '.ficha:has(a)'], ['@container', 'Consulta un contenedor antecesor.', '@container (min-width: 30rem)'], ['clamp()', 'Acota un valor entre dos límites.', 'clamp(1rem, 3vw, 2rem)']],
    [['La consulta del componente no se aplica', 'Ningún antecesor habilita consultas de tamaño.', 'Declara container-type: inline-size en la zona.']])
];

const guias = {
  html: guia('html', 'HTML', 'HTML da estructura a una página. Empieza por un documento mínimo y termina con una página que puedes recorrer con teclado y compartir.', html),
  css: guia('css', 'CSS', 'CSS decide cómo se presenta el contenido. Aprende a leer la cascada y construye componentes que se adapten al espacio disponible.', css),
  js: guia('js', 'JavaScript', 'JavaScript toma decisiones y responde a acciones. Empieza en la consola y luego conecta los cálculos con una interfaz.', js),
  php: guia('php', 'PHP', 'PHP prepara respuestas en el servidor. Practica primero en consola y después con formularios y objetos. Usa PHP 8.1 o posterior.', php)
};

const enArchivo = (archivo, ...pruebas) => pruebas.map(prueba => ({ archivo, ...prueba }));
const portada = (cuerpo, js = false) => pagina(cuerpo, '', '<link rel="stylesheet" href="estilos.css">' +
  (js ? '\n  <script src="app.js" defer></script>' : ''));
function proyecto(id, titulo, enunciado, base, fases) {
  let archivos = base;
  const pasos = fases.map(([titulo, enunciado, cambios, pruebas], i) => {
    const solucion = { ...archivos, ...cambios };
    const paso = { id: id + '-' + (i + 1), titulo, enunciado, archivos, solucion, pruebas };
    archivos = solucion;
    return paso;
  });
  return { id, titulo, enunciado, pasos };
}

const perfil = '<main id="trabajos"><h1>Portafolio de Luz</h1><section class="fichas"><h2>Trabajos</h2><article><h3>Huerto</h3><p>Guía de siembra.</p></article><article><h3>Mapa</h3><p>Recorridos del barrio.</p></article></section></main>';
const listaForm = '<main><h1>Mis tareas</h1><form><label for="tarea">Tarea</label><input id="tarea" name="tarea" required><button>Añadir</button></form><ul id="tareas"></ul><p id="estado" role="status"></p></main>';
const agregar = [
  'function agregar(tareas, texto) {',
  '  const titulo = texto.trim();',
  '  return titulo ? [...tareas, titulo] : tareas;',
  '}'
].join('\n');
const persistir = [
  'function recuperar(almacen, clave) {',
  '  try {',
  '    const datos = JSON.parse(almacen.getItem(clave) ?? "[]");',
  '    return Array.isArray(datos) ? datos.filter(t => typeof t === "string") : [];',
  '  } catch (error) { return []; }',
  '}',
  'function guardar(almacen, clave, tareas) {',
  '  try {',
  '    almacen.setItem(clave, JSON.stringify(tareas));',
  '    return true;',
  '  } catch (error) { return false; }',
  '}',
  'if (typeof document !== "undefined") {',
  '  const form = document.querySelector("form");',
  '  const lista = document.querySelector("#tareas");',
  '  const campo = document.querySelector("#tarea");',
  '  const estado = document.querySelector("#estado");',
  '  const clave = "dojo:tareas:v1";',
  '  let almacen;',
  '  try { almacen = localStorage; } catch (error) { estado.textContent = "Almacenamiento no disponible"; }',
  '  let tareas = recuperar(almacen, clave);',
  '  function pintar() {',
  '    lista.replaceChildren(...tareas.map(titulo => {',
  '      const li = document.createElement("li");',
  '      li.textContent = titulo;',
  '      return li;',
  '    }));',
  '  }',
  '  form.addEventListener("submit", evento => {',
  '    evento.preventDefault();',
  '    tareas = agregar(tareas, campo.value);',
  '    estado.textContent = guardar(almacen, clave, tareas) ? "" : "No se pudieron guardar las tareas";',
  '    campo.value = "";',
  '    pintar();',
  '  });',
  '  pintar();',
  '}'
].join('\n');

const contacto = '<main><h1>Contacto</h1><form method="post" action="procesar.php"><label for="nombre">Nombre</label><input id="nombre" name="nombre" required maxlength="80"><button>Enviar</button></form></main>';
const blog = '<main><h1>Blog de aula</h1><form method="post" action="procesar.php"><label for="titulo">Título</label><input id="titulo" name="titulo" maxlength="100" required><label for="entrada">Entrada</label><textarea id="entrada" name="entrada" maxlength="1000" required></textarea><button>Previsualizar</button></form></main>';
const validar = [
  'function campo(mixed $valor, int $limite): ?string {',
  '    if (!is_string($valor)) { return null; }',
  '    $valor = trim($valor);',
  '    return preg_match("/^.{1," . $limite . "}$/usD", $valor) === 1 ? $valor : null;',
  '}',
  'function escapar(string $texto): string {',
  '    return htmlspecialchars($texto, ENT_QUOTES | ENT_SUBSTITUTE, "UTF-8");',
  '}'
].join('\n');
const porPost = [
  'header("Content-Type: text/html; charset=utf-8");',
  'if ($_SERVER["REQUEST_METHOD"] !== "POST") {',
  '    header("Allow: POST");',
  '    http_response_code(405);',
  '    exit("Usa POST");',
  '}'
].join('\n');
const procesar = [
  'function respuesta(array $datos): string {',
  '    $nombre = campo($datos["nombre"] ?? null, 80);',
  '    return $nombre === null ? "Nombre inválido" : "Hola, " . escapar($nombre);',
  '}'
].join('\n');
const borrador = [
  'function leerEntrada(array $datos): ?array {',
  '    $titulo = campo($datos["titulo"] ?? null, 100);',
  '    $texto = campo($datos["entrada"] ?? null, 1000);',
  '    return $titulo === null || $texto === null ? null : [$titulo, $texto];',
  '}'
].join('\n');
const mostrarEntrada = [
  '$entrada = leerEntrada($_POST);',
  'if ($entrada === null) {',
  '    http_response_code(422);',
  '    exit("Entrada inválida");',
  '}',
  '[$titulo, $texto] = $entrada;',
  'echo "<article><h1>" . escapar($titulo) . "</h1><p>" . nl2br(escapar($texto)) . "</p></article>";'
].join('\n');
const basePhp = titulo => ({
  'index.html': portada('<h1>' + titulo + '</h1>'),
  'estilos.css': 'form { display: grid; gap: .5rem; max-width: 30rem; }',
  'procesar.php': programaPhp('echo "Pendiente";')
});
const peticion = (metodo, estado, espera, campos) => ({ peticion: { metodo, campos }, estado, espera });

const proyectos = [
  proyecto('perfil', 'Portafolio adaptable', 'Publica dos fichas de trabajo y prueba el portafolio con teclado y una ventana estrecha.',
    { 'index.html': portada('<p>Portafolio de Luz</p>'), 'estilos.css': 'body { font-family: system-ui; }' }, [
      ['Estructura los trabajos', 'Añade main#trabajos con el título y dos artículos en .fichas.', { 'index.html': portada(perfil) },
        enArchivo('index.html', etiqueta('main#trabajos > h1'), etiqueta('.fichas > article', { cuenta: 2 }))],
      ['Ajusta la cuadrícula', 'Da a .fichas un Grid con dos pistas 1fr desde 40rem.', {
        'estilos.css': 'body { font-family: system-ui; } .fichas { display: grid; gap: 1rem; } .fichas h2 { grid-column: 1 / -1; } @media (min-width: 40rem) { .fichas { grid-template-columns: 1fr 1fr; } }'
      }, enArchivo('estilos.css', regla('.fichas', 'display', 'grid'),
        { ...regla('.fichas', 'grid-template-columns', '1fr 1fr'), contexto: ['@media (min-width: 40rem)'] })],
      ['Añade un salto', 'Pon al inicio de body un enlace a #trabajos y pruébalo con Tab y Enter.',
        { 'index.html': portada('<a href="#trabajos">Saltar a los trabajos</a>' + perfil) },
        enArchivo('index.html', etiqueta('body > a[href="#trabajos"]'), etiqueta('main#trabajos'))]
    ]),
  proyecto('tareas', 'Lista de tareas local', 'Añade tareas desde un formulario y recupéralas al recargar la página.',
    { 'index.html': portada('<h1>Mis tareas</h1>', true), 'estilos.css': 'form { display: flex; flex-wrap: wrap; gap: .5rem; }', 'app.js': '// Añade aquí la lógica.' }, [
      ['Prepara la interfaz', 'Crea un formulario con el campo obligatorio #tarea, una lista #tareas y un aviso #estado.',
        { 'index.html': portada(listaForm, true) }, enArchivo('index.html', etiqueta('form label[for=tarea]'),
          etiqueta('form input#tarea[required]'), etiqueta('ul#tareas'), etiqueta('#estado[role=status]'))],
      ['Valida el texto', 'Implementa agregar(tareas, texto). Limpia extremos y conserva la lista si el texto queda vacío.',
        { 'app.js': agregar }, enArchivo('app.js', { llamada: 'agregar(["Leer"], " Comprar ")', espera: ['Leer', 'Comprar'] },
          { llamada: 'agregar(["Leer"], " ")', espera: ['Leer'] })],
      ['Guarda y conecta', 'Implementa guardar y recuperar con JSON. Conecta submit, dibuja con textContent y comprueba que una recarga conserva la tarea.',
        { 'app.js': agregar + '\n' + persistir }, enArchivo('app.js',
          { llamada: 'recuperar({getItem: () => "[\\"Leer\\",2]"}, "t")', espera: ['Leer'] },
          { llamada: 'recuperar({getItem: () => "{"}, "t")', espera: [] },
          { llamada: '(() => { let v; guardar({setItem: (k, dato) => { v = [k, dato]; }}, "t", ["Leer"]); return v; })()', espera: ['t', '["Leer"]'] })]
    ]),
  proyecto('contacto', 'Formulario de contacto', 'Procesa un nombre por POST y devuelve una confirmación escapada. Sirve la carpeta con PHP para probar el envío.',
    basePhp('Contacto'), [
      ['Crea el formulario', 'Envía nombre a procesar.php por POST. Añade label, required y un máximo de 80.', { 'index.html': portada(contacto) },
        enArchivo('index.html', etiqueta('form[method=post][action="procesar.php"] input#nombre[name=nombre][required][maxlength=80]'), etiqueta('form label[for=nombre]'))],
      ['Valida el nombre', 'Acepta de 1 a 80 caracteres tras limpiar extremos. Prueba en consola leyendo una línea.',
        { 'procesar.php': programaPhp(validar + '\n' + procesar + '\necho respuesta(["nombre" => fgets(STDIN)]);') },
        enArchivo('procesar.php', { entradas: [' Ana '], espera: 'Hola, Ana' }, { entradas: [' '], espera: 'Nombre inválido' })],
      ['Enlaza la respuesta HTTP', 'Responde al POST. Usa estado 405 para otros métodos y 422 si el nombre es inválido.',
        { 'procesar.php': programaPhp(validar + '\n' + procesar + '\n' + porPost + '\n$salida = respuesta($_POST);\nif ($salida === "Nombre inválido") { http_response_code(422); }\necho $salida;') },
        enArchivo('procesar.php', peticion('POST', 200, 'Hola, Ana &amp; Luis', { nombre: 'Ana & Luis' }),
          peticion('GET', 405, 'Usa POST'), peticion('GET', 405, 'Usa POST', { nombre: 'Ana' }),
          peticion('POST', 422, 'Nombre inválido', { nombre: '' }), peticion('POST', 422, 'Nombre inválido', { nombre: ['Ana'] }))]
    ]),
  proyecto('blog', 'Mini blog con vista previa', 'Valida el título y el cuerpo de una entrada y genera una vista previa en el servidor.',
    basePhp('Blog de aula'), [
      ['Prepara el editor', 'Añade un formulario POST con título de hasta 100 caracteres y cuerpo de hasta 1000. Etiqueta y exige ambos.',
        { 'index.html': portada(blog) }, enArchivo('index.html',
          etiqueta('form[method=post][action="procesar.php"] input#titulo[name=titulo][maxlength=100][required]'),
          etiqueta('form textarea#entrada[name=entrada][maxlength=1000][required]'), etiqueta('label[for=titulo]'), etiqueta('label[for=entrada]'))],
      ['Valida el borrador', 'Normaliza los campos, devuelve null para entradas inválidas y prueba en consola leyendo título y cuerpo.',
        { 'procesar.php': programaPhp(validar + '\n' + borrador + '\necho leerEntrada(["titulo" => fgets(STDIN), "entrada" => fgets(STDIN)]) === null ? "Entrada inválida" : "Entrada válida";') },
        enArchivo('procesar.php', { entradas: [' Agenda ', 'Este lunes'], espera: 'Entrada válida' },
          { entradas: [' ', 'Este lunes'], espera: 'Entrada inválida' }, { entradas: ['a'.repeat(101), 'Este lunes'], espera: 'Entrada inválida' })],
      ['Presenta la vista previa', 'Al recibir POST, responde con un artículo que escape los campos y conserve saltos de línea. Usa 422 si falta un campo.',
        { 'procesar.php': programaPhp(validar + '\n' + borrador + '\n' + porPost + '\n' + mostrarEntrada) },
        enArchivo('procesar.php',
          peticion('POST', 200, '<article><h1>A &amp; B</h1><p>&lt;b&gt;Hola&lt;/b&gt;</p></article>', { titulo: 'A & B', entrada: '<b>Hola</b>' }),
          peticion('POST', 422, 'Entrada inválida', { titulo: 'Agenda' }),
          peticion('POST', 422, 'Entrada inválida', { titulo: 'Agenda', entrada: ['Hola'] }))]
    ])
];

function cuestionario(lang, preguntas) {
  return preguntas.map(([pregunta, buena, otra, tercera, explica], i) => {
    const correcta = (i * 2 + Math.floor(i / 3)) % 3;
    const opciones = [otra, tercera];
    opciones.splice(correcta, 0, buena);
    return { id: lang + '-' + (i + 1), pregunta, opciones, correcta, explica };
  });
}
const evaluaciones = {
  html: cuestionario('html', [
    ['¿Qué pide <!doctype html>?', 'Modo estándar', 'Modo sin estilos', 'Codificación UTF-8', 'El doctype activa el modo estándar. La codificación se declara aparte.'],
    ['¿Dónde va title?', 'En head', 'Dentro de h1', 'Al final de body', 'title identifica el documento en la pestaña y pertenece a head.'],
    ['¿Qué sigue a h2 para abrir una subsección?', 'h3', 'h1', 'strong', 'h3 representa el nivel inmediatamente inferior a h2.'],
    ['¿Qué enlace busca id="agenda" en la página actual?', 'href="#agenda"', 'href="agenda"', 'src="#agenda"', 'El fragmento tras # identifica un destino del documento.'],
    ['¿Qué alt corresponde a una imagen puramente decorativa?', 'alt=""', 'alt="Imagen"', 'alt="Decoración"', 'El texto alternativo vacío permite omitir la imagen decorativa.'],
    ['¿Qué lista usarías para instrucciones en orden?', 'ol', 'ul', 'nav', 'Los pasos tienen una secuencia que expresa ol.'],
    ['¿Dónde se coloca una sublista de un punto?', 'Dentro de su li', 'Después de cerrar li', 'En un párrafo aparte', 'Así conserva la relación con su punto padre.'],
    ['¿Cómo marcas una cabecera de fila?', '<th scope="row">', '<td scope="col">', '<tr scope="row">', 'th identifica la cabecera y scope fija su alcance.'],
    ['Si id="correo", ¿qué atributo asocia su label?', 'for="correo"', 'name="correo"', 'src="correo"', 'for referencia el id exacto del control.'],
    ['¿Qué atributo identifica un valor enviado?', 'name', 'id', 'class', 'name es la clave del campo al construir los datos de formulario.'],
    ['¿Qué elemento conviene para una acción que guarda?', 'button', 'div', 'span', 'button aporta activación y foco mediante teclado.'],
    ['¿Qué elemento delimita el contenido principal?', 'main', 'footer', 'nav', 'main crea la región de contenido principal.'],
    ['¿Cuándo usarías aria-describedby?', 'Para asociar un texto de ayuda', 'Para enviar un campo', 'Para convertir un enlace en formulario', 'La descripción complementa el nombre del control.'],
    ['¿Qué aporta una pista WebVTT al vídeo?', 'Subtítulos sincronizados', 'Validación de formularios', 'Una imagen de fondo', 'track puede enlazar subtítulos o captions en ese formato.'],
    ['¿Qué puede usar un buscador como resumen?', 'meta name="description"', 'meta charset', 'aria-labelledby', 'El buscador puede elegir la descripción para su fragmento.']
  ]),
  css: cuestionario('css', [
    ['¿Qué selector tiene más especificidad en la misma capa?', '#menu', '.menu', 'nav', 'Un id pesa más que una clase y esta más que un tipo.'],
    ['¿Qué decide un empate de especificidad en la misma capa, a igual proximidad de ámbito y con reglas normales?', 'El orden de aparición', 'El número de propiedades', 'El ancho de pantalla', 'La declaración que aparece más tarde gana el empate.'],
    ['¿Qué incluye width con border-box?', 'Contenido, relleno y borde', 'Contenido y margen', 'Solo contenido', 'border-box mide hasta el borde. El margen permanece fuera.'],
    ['¿De qué depende rem?', 'Del tamaño de letra raíz', 'Del ancho del padre', 'De la altura de ventana', 'La letra de la raíz da una medida compartida.'],
    ['¿Qué expresa line-height: 1.5?', 'Una altura de línea de 1,5 veces la fuente', 'Una altura fija de 1,5 píxeles', 'Un ancho de 1,5 caracteres', 'Sin unidad, el número multiplica el tamaño de letra.'],
    ['¿Qué sucede con position: absolute?', 'La caja sale del flujo', 'Su margen se vuelve relleno', 'Desactiva el contenido visual', 'Las cajas del flujo no reservan sitio para esa caja.'],
    ['¿Qué establece el eje principal de Flexbox?', 'flex-direction', 'align-items', 'font-family', 'flex-direction decide si el recorrido principal es fila o columna.'],
    ['¿Qué permite saltar a otra línea en Flexbox?', 'flex-wrap: wrap', 'align-items: stretch', 'justify-content: center', 'wrap reparte los elementos en otra línea cuando hace falta.'],
    ['¿Qué define columnas en una cuadrícula?', 'grid-template-columns', 'flex-basis', 'border-spacing', 'La propiedad enumera las pistas de columna.'],
    ['¿Qué significa @media (min-width: 40rem)?', 'Consulta desde 40rem de ancho de ventana', 'Consulta hasta 40rem', 'Limitar cada caja a 40rem', 'min-width incluye el umbral y anchos superiores.'],
    ['¿Cómo se lee --acento?', 'var(--acento)', 'value(acento)', ':root(--acento)', 'var sustituye una referencia a la propiedad personalizada.'],
    ['¿Qué consulta detecta preferencia por reducir movimiento?', 'prefers-reduced-motion', 'min-width', 'prefers-color-scheme', 'La consulta permite reducir o desactivar animaciones.'],
    ['¿Qué gana entre dos declaraciones normales de autor: una con capa y otra sin capa?', 'La declaración sin capa', 'La declaración con capa', 'La que tenga el nombre más largo', 'El orden de capas se resuelve antes de comparar la especificidad.'],
    ['¿Qué selecciona .ficha:has(a)?', 'Una ficha con un enlace descendiente', 'Todos los enlaces de una ficha', 'Las fichas anteriores a un enlace', ':has(a) comprueba la existencia de un enlace dentro de la ficha.'],
    ['¿Qué habilita una consulta de ancho en una zona?', 'container-type: inline-size', 'display: contents', 'position: sticky', 'inline-size crea un contenedor para consultas del eje en línea.']
  ]),
  js: cuestionario('js', [
    ['¿Qué devuelve typeof "4"?', '"string"', '"number"', '"object"', 'Las comillas crean texto aunque representen un dígito.'],
    ['¿Qué permite const ficha = {}?', 'Añadir una propiedad a ficha', 'Reasignar ficha a otro objeto', 'Acceder a ficha fuera de su bloque', 'const fija la referencia y el objeto puede seguir siendo mutable.'],
    ['¿Qué devuelve 0 ?? 8?', '0', '8', 'undefined', 'Solo null o undefined activan el valor alternativo.'],
    ['¿Qué recorre for (const x of lista)?', 'Los valores', 'La longitud', 'Los nombres de las propiedades', 'for...of consume el iterador, que entrega los valores en una lista.'],
    ['¿Qué permite un cierre?', 'Conservar acceso a variables del entorno', 'Compartir todos los nombres entre módulos', 'Eliminar un parámetro de otra función', 'La función interna mantiene acceso al entorno donde se creó.'],
    ['¿Qué método conserva elementos que pasan una prueba?', 'filter', 'map', 'reduce', 'filter mantiene los elementos cuyo callback da un valor verdadero.'],
    ['¿Qué queda compartido al copiar con {...objeto}?', 'Los objetos anidados', 'La referencia al objeto exterior', 'Todas las variables locales', 'Spread copia referencias a los objetos internos.'],
    ['¿Qué hace " Ana ".trim()?', 'Devuelve "Ana"', 'Devuelve " Ana"', 'Devuelve un número', 'trim elimina espacios de los dos extremos y devuelve una cadena.'],
    ['¿Dónde recibes un error lanzado en try?', 'En catch', 'En const', 'En import', 'catch puede recibir y manejar el error.'],
    ['¿Cómo cargas un módulo de entrada en HTML?', '<script type="module" src="app.js">', '<script type="class" src="app.js">', '<link rel="module" href="app.js">', 'type="module" permite usar import y export en el archivo.'],
    ['¿Qué propiedad escribe texto literal en un nodo?', 'textContent', 'innerHTML', 'tagName', 'textContent usa el valor como texto sin interpretarlo como HTML.'],
    ['¿Qué compruebas después de fetch antes de leer un JSON?', 'response.ok', 'document.readyState', 'typeof URL', 'Un estado HTTP fallido puede llegar en una promesa cumplida.'],
    ['¿Qué guarda localStorage como valor?', 'Una cadena', 'Un objeto de JavaScript', 'Una función que se ejecuta al volver', 'Convierte objetos a JSON si quieres guardarlos como cadenas recuperables.'],
    ['¿Qué hace yield en un generador?', 'Entrega un valor y pausa', 'Reinicia el recorrido', 'Convierte el valor a JSON', 'La próxima llamada continúa después de la pausa.'],
    ['¿Qué caso prueba mejor el límite inferior de rango(n)?', 'rango(0) produce una secuencia vacía', 'rango(20) devuelve números', 'rango(40) imprime un título', 'El cero detecta si incluiste una iteración de más.']
  ]),
  php: cuestionario('php', [
    ['¿Quién ejecuta el código PHP de una web?', 'El servidor que tiene PHP', 'La hoja CSS', 'El navegador tras recibir HTML', 'El servidor ejecuta PHP y envía el resultado.'],
    ['¿Qué operador une dos cadenas?', '.', '=>', '??', 'El punto concatena los dos operandos como texto.'],
    ['¿Qué evalúa match al comparar brazos?', 'Igualdad estricta', 'Coincidencia de prefijo', 'Igualdad que convierte tipos', 'match distingue por ejemplo 1 de "1".'],
    ['¿Qué bucle da clave y valor de un array?', 'foreach ($datos as $k => $v)', 'while ($datos)', 'for ($i = 0; $i < 1; $i++)', 'La forma clave => valor asigna ambos por vuelta.'],
    ['¿Qué hace array_values después de array_filter?', 'Renumerar los índices', 'Ordenar por valor', 'Convertir el array en texto', 'array_filter conserva claves, y array_values genera índices consecutivos.'],
    ['¿Cómo pasas un argumento por nombre?', 'importe(7, envio: 3)', 'importe(7, envio => 3)', 'importe(7, $envio = 3)', 'El nombre del parámetro seguido de dos puntos precede el argumento.'],
    ['¿Qué devuelve strlen para una cadena UTF-8?', 'Cantidad de bytes', 'Cantidad de palabras', 'Cantidad de grafemas', 'strlen mide almacenamiento en bytes y algunos caracteres ocupan varios.'],
    ['¿Qué contiene $_GET?', 'Parámetros de la consulta URL', 'Contraseñas de la sesión', 'Todos los datos recibidos en JSON', 'PHP construye el array a partir de la consulta de la URL.'],
    ['¿Por qué comprobar is_string en un campo externo?', 'Puede llegar como array', 'PHP convierte todo valor en int', 'trim solo acepta números', 'El formato de entrada puede producir arrays aunque tu formulario tenga una sola caja.'],
    ['¿Qué convierte & para mostrar texto en HTML?', 'htmlspecialchars', 'password_hash', 'array_values', 'htmlspecialchars representa caracteres especiales con entidades HTML.'],
    ['¿Qué mecanismo comparte una implementación entre clases?', 'trait', 'interface', 'enum', 'Una clase incorpora los miembros de un trait con use.'],
    ['¿Qué bloque se usa para liberar recursos al salir del try?', 'finally', 'match', 'foreach', 'finally permite limpiar tanto tras un resultado como ante un fallo.'],
    ['¿Cómo introduces un valor del usuario en SQL con PDO?', 'Con un marcador y un valor vinculado', 'Concatenándolo directamente', 'Con htmlspecialchars antes de pegarlo', 'La sentencia preparada mantiene el valor separado del código SQL.'],
    ['¿Qué verificas para impedir CSRF en formularios de sesión que cambian estado?', 'Un token ligado a la sesión', 'Solo que el método sea POST', 'El color del botón', 'El token permite comprobar que el formulario conoce un valor de la sesión.'],
    ['¿Qué devuelve Estado::tryFrom si no hay caso para el valor?', 'null', 'El primer caso', 'Una cadena vacía', 'En un enum con valor asociado, tryFrom señala la ausencia con null.']
  ])
};

const Web = { guias, LANGS, ejercicios, proyectos, evaluaciones, diccionario, compruebaEstructura };
if (typeof module !== 'undefined' && module.exports) module.exports = Web; else raiz.Web = Web;
})(typeof window !== 'undefined' ? window : globalThis);


