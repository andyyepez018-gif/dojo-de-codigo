# Informe para Claude en la rama diseno

La fase 1 agrega niveles por lenguaje al núcleo. Python y C++ permiten ascender hasta el nivel 5. JavaScript y PHP arrancan como Aprendiz y esperan contenido de ascenso. La escalera enumera 13 niveles con los nombres y descripciones acordados.

## Integración con el progreso

En el navegador usa `const L = Nucleo.niveles` después de cargar los módulos actuales. En Node usa `require('./nucleo.js').niveles`. Las llamadas que reciben `d` esperan el objeto de progreso creado con `Nucleo.NUEVO()` o devuelto por `Nucleo.normaliza(d, Dojo, Ingles, Habla)`. Guarda el objeto completo por el canal actual de la pantalla para persistir los cambios.

El esquema limpio está en `d.niveles`, con `v: 5`, `lenguajes`, `herramientas`, `rutas` e `insignias`. Las rutas guardan muestras recientes por tema, pasos aprobados de cada entrega, requisitos pagados por nivel y los índices pendientes del último repaso. El nivel y el saldo se calculan con las acreditaciones. Se guardan el identificador interno de cada entrega de insignia y el lenguaje de servidor de Full-stack. La selección puede cambiar y al volver a marcar un lenguaje se recupera su progreso.

El contenedor conserva la versión 4 para mantener la pantalla vigente y sus importaciones. Los rangos históricos del contenedor quedan fuera de las rutas v5. Inglés y Habla siguen en los campos actuales `d.ingles` y `d.jerga`. El predeterminado de recuperación es Python, con herramientas vacías. En el registro pide una selección explícita y valida antes de guardar.

Los IDs del catálogo son `python`, `cpp`, `js`, `php`, `html`, `css` y `pseint`. Para el motor básico usa el campo `motor` del catálogo. Python usa `py` y PSeInt usa `ps`. Los IDs de insignia son `html`, `css`, `pseint`, `frontend` y `fullstack`.

## API de Nucleo.niveles

Los ejemplos usan abreviaturas en resultados grandes. `d` empieza en Aprendiz y `lista` representa un progreso que ya cumple los requisitos para el examen de Python.

| Llamada | Recibe y devuelve |
| --- | --- |
| `L.catalogo()` | Devuelve los datos de las opciones y sus niveles, por ejemplo `[{id:'python', nombre:'Python', tipo:'lenguaje', motor:'py', maximo:5, servidor:true, niveles:[{nivel:1, nombre:'Aprendiz', descripcion:'Empieza su ruta de programación.', disponible:true}, …]}, …]`. Una herramienta trae `niveles: []`. |
| `L.validaSeleccion({lenguajes:['cpp','cpp','ps'], herramientas:['html']})` | Filtra y ordena por catálogo. Devuelve `{ok:true,lenguajes:['cpp'],herramientas:['html']}`. Cero lenguajes válidos da `ok:false`. Los IDs desconocidos y duplicados se descartan. |
| `L.normaliza(null)` | Reconstruye el subdocumento de datos guardados y admite datos raros. Devuelve `{v:5,lenguajes:['python'],herramientas:[],rutas:{},insignias:{}}`. Para el guardado corriente basta con `Nucleo.normaliza`. |
| `L.selecciona(d,{lenguajes:['python','cpp'],herramientas:['css']})` | Guarda una selección válida y devuelve `true`. Con selección inválida devuelve `false`. |
| `L.estado(d,'python')` | Devuelve `{id:'python',nivel:1,nombre:'Aprendiz',descripcion:'Empieza su ruta de programación.',maximo:5,puntos:0,siguiente:{nivel:2,nombre:'Iniciado',descripcion:'Hace cálculos con variables y operaciones.'},requisitos:{temas:['salida','variables','operaciones'],entrega:{id:'propinas',pasos:0,total:4},unidades:['u1'],bloques:['b1'],repaso:0,pagados:[]},examenDisponible:false}` para una ruta nueva. Los temas, unidades y bloques que aparecen son los pendientes. Devuelve `null` para una ruta sin seleccionar. Cuando se alcanza el máximo disponible devuelve `requisitos:null` y los datos del nivel siguiente para mostrarlo como pendiente de contenido. |
| `L.PUNTOS` | Tabla fija `{dominio:200,entrega:150,ingles:25,habla:25,examen:100}`. |
| `L.acredita(d,'python')` | Acredita requisitos cumplidos del próximo nivel. Llama después de guardar Inglés o Habla y al abrir la ruta. Devuelve los puntos recién pagados, por ejemplo `25` si faltaba acreditar la primera unidad. |
| `L.registraPractica(d,'python','salida',{tipo:'reto',id:'dos-lineas',lang:'py',semilla:27,ok:true})` | Recibe el resultado del corrector del reto. Usa la semilla del reto entre 1 y 2³¹ − 1 y pasa su formato en `formato`. Devuelve puntos recién acreditados, por ejemplo `0`, o `null` para una evidencia que no corresponde. Con `tipo:'escribe'` pasa `id` de Escribir y `codigo` en vez de `semilla` y `ok`. La escritura se ejecuta contra el corrector del lenguaje. |
| `L.consigna(d,'python')` | Devuelve `{id:'propinas',titulo:'Calculadora de propinas',pasos:[…]}` con los enunciados en orden, o `null`. |
| `L.entrega(d,'python',0,'print("Cuenta: 80")')` | Recibe el índice del siguiente paso desde cero y código fuente. Devuelve `{ok:true,resultados:[…],puntos:0}` cuando pasa, `{ok:false,resultados:[…],puntos:0}` ante un fallo o `null` si está fuera de orden. El corrector es síncrono y puede correrse desde un Worker. |
| `L.planExamen(lista,'python',314)` | Devuelve `{id:'python',nivel:2,semilla:314,preguntas:[…]}` si está habilitado, o `null`. Escoge una semilla entera positiva de 32 bits. Renderiza los descriptores con los bancos actuales y conserva el orden. Los campos `area` y `spec` siguen el formato antiguo. |
| `L.registraExamen(lista,plan,plan.preguntas.map(() => true))` | Recibe el plan y un booleano del corrector por pregunta, en el orden original. Devuelve `{aprobado:true,puntos:100,nivel:2}` si ya estaban pagados los demás requisitos, o `null` si el intento es inválido. Un solo fallo deja el nivel intacto y abre repaso. Registra las preguntas sin responder como fallos si se abandona. Genera una semilla nueva para el próximo intento. |
| `L.repaso(lista,'python',0)` | Devuelve la pregunta del índice 0 si está pendiente, por ejemplo `{area:'codigo',tema:'salida',nueva:true,spec:{…}}`. Pasa `true` como cuarto argumento tras un acierto comprobado para resolverla. Devuelve `null` para un índice sin pendiente. Tras recargar, recorre los índices en orden consultando `d.niveles.rutas.python.repaso.pendientes`. |
| `L.reglasInsignias()` | Devuelve un mapa de arreglos con las comprobaciones requeridas, por ejemplo `{html:['estructura','formulario-accesible'],…}`. |
| `L.consignaPseint('entradas')` | Devuelve `{id:'doble',enunciado:'Pide un número entero y muestra su doble.'}` para una regla de PSeInt, o `null`. |
| `await L.acreditaInsignia(d,'html','entrega-html',comprobar)` | Ejecuta cada comprobación con `comprobar(regla,idEntrega,ancho)` sobre la misma entrega. Devuelve `true` al acreditar la insignia y `false` si falta un requisito o ya se acreditó. Para Full-stack pasa el ID de servidor como quinto argumento. |
| `L.perfilCompaneros(d)` | Devuelve `{nombre:'Ana',lenguajes:[{id:'python',nivel:1,nombre:'Aprendiz',descripcion:'Empieza su ruta de programación.',maximo:5}],herramientas:[],insignias:[],ingles:{dominadas:0,total:14},habla:{dominados:0,total:8}}` para un perfil nuevo. Cada herramienta seleccionada trae `{id,acreditada,completados}`. `completados` cuenta temas con ejercicio de PSeInt o ejercicios de HTML/CSS. |

Para las insignias, `comprobar` debe venir del evaluador de la app y devolver `true` solo tras ejecutar la comprobación. Para HTML devuelve el código de una misma página con regiones semánticas y el formulario accesible de los ejercicios `html-regiones` y `html-correo`. El núcleo aplica los casos de ambos ejercicios. Para CSS monta la entrega en la vista previa al ancho indicado y devuelve `{columnas,desborda}`. A 360 px se exige una columna, a 1024 px se exigen dos y en ambos anchos se exige que el contenido no se desborde. Teclado, interacción y conexión requieren pruebas de la entrega en la vista previa o en el ejecutor aislado. En PSeInt, devuelve el código fuente de la consigna. El núcleo ejecuta los casos en el motor. Full-stack requiere Frontend, un proyecto distinto y un lenguaje de servidor seleccionado. Para su regla `persistencia`, devuelve `{abre}`. El núcleo abre una sesión, llama `guarda(dato)` con un valor de prueba, abre una sesión nueva y comprueba `recupera()`. Aísla el almacenamiento de prueba de los datos del aprendiz. Las demás comprobaciones del proyecto se conectan junto a la pantalla.

## Pendientes de interfaz

- En registro y Plan, ofrece lenguajes y herramientas por separado. Pide al menos un lenguaje. Al guardar Plan, conserva los avances de las rutas que se desmarquen.
- En el perfil propio, muestra el nivel por lenguaje, el saldo y los requisitos. Usa el catálogo para los niveles sin contenido y estudios para las tareas y los retos. Reserva la primera tarea de escritura de cada tema para examen. El enlace de entrega debe abrir la consigna v5.
- En examen, fija el lenguaje del plan. Corrige con los bancos de código, Inglés y Habla. Usa las opciones sin voz cuando corresponda, oculta ayudas durante el intento y abre el repaso de los fallos antes de volver a intentar.
- En herramientas e insignias, muestra el avance y conecta los evaluadores para cada rúbrica. Evalúa las comprobaciones de navegador en la vista previa aislada.
- En compañeros, publica únicamente el objeto de `perfilCompaneros` por un canal con acceso limitado a la ficha. La consulta de compañeros y su control de acceso requieren integración del servidor. En el perfil propio permanece el acceso al progreso privado.
- Texto propuesto para el aviso de datos «El instructor de tu ficha y tus compañeros pueden ver tu perfil y tu avance. Tu correo es privado».

La API actual `N.RANGOS`, `rangoActual`, `estadoExamen`, `planExamen`, `registraExamen`, los puntos generales y sus registros siguen sosteniendo las pantallas actuales. El rango general, sus umbrales de puntos y sus exámenes quedan obsoletos cuando la pantalla nueva use las rutas. Los correctores y cursos de Inglés y Habla siguen vigentes.

## Verificación y contenido

Ejecuta `node pruebas/niveles.test.js` para selección, ascensos, prácticas por lenguaje, calificación de entregas, repaso, pagos, persistencia y privacidad. Ejecuta `node pruebas/simulacion-rangos.js` para la simulación anterior y los cruces de las 15 selecciones de lenguajes con las ocho de herramientas. Las demás suites se enumeran en `PRUEBAS` de `construir.py`.

Los niveles 6–13 esperan sus evaluaciones. JavaScript y PHP todavía requieren los bancos de los niveles 2–5. El inventario por nivel está en la sección «Contenido que falta». C++ tiene tres familias en el tema de entradas, suficientes para el mínimo de dominio. [Especificación y contenido faltante](rangos-personalizados.md)

## Resultados en Node

Se ejecutaron las 16 suites de `PRUEBAS` y la simulación directa. Todas terminaron con código 0. Se instalaron las dependencias de desarrollo fijadas en el repositorio con `npm ci` y se repitieron las tres suites que las requieren.

| Suite | Correctas | Fallos |
| --- | ---: | ---: |
| motor | 192 | 0 |
| pseint | 152 | 0 |
| contenido | 9945 | 0 |
| soluciones | 91 | 0 |
| escribir | 444 | 0 |
| estudio | 734 | 0 |
| web | 848 | 0 |
| armar | 107 | 0 |
| cuenta | 28 | 0 |
| ingles | 16860 | 0 |
| habla | 3016 | 0 |
| nucleo | 1416 | 0 |
| ide | 92 | 0 |
| ejecutor-web | 35 | 0 |
| avanzado | 5724 | 0 |
| niveles | Suite completa | 0 |

La simulación conservó los perfiles de rangos y pasó las 120 configuraciones de niveles nuevos. La prueba de Full-stack guardó y recuperó un dato en un archivo temporal a través de dos sesiones.
