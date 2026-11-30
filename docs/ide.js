/* Laboratorio de proyectos: la lógica sin pantalla (probada con Node en pruebas/ide.test.js).
   Un proyecto es { id, nombre, plantilla, creado, modificado, archivos: { ruta: texto }, carpetas: [ruta],
   abiertos: [ruta], activo, entrada }. Las rutas son relativas, con «/» y sin «..».
   Aquí: plantillas, operaciones con archivos y carpetas (con límites), árbol del explorador, búsqueda y
   reemplazo en todo el proyecto, ZIP (exportar e importar, sin bibliotecas), qué se ejecuta y cómo, y
   el almacén (IndexedDB en el navegador, memoria en Node) con un diario para recuperar el trabajo si la
   app se cierra de golpe. */
(function (raiz) {
'use strict';

const LIMITES = { archivos: 400, bytesArchivo: 1000000, bytesProyecto: 10000000, largoRuta: 160, profundidad: 10, proyectos: 200 };
const LANG_DE_EXT = {
  html: 'html', htm: 'html', css: 'css', js: 'js', mjs: 'js', cjs: 'js', json: 'json', php: 'php', py: 'py',
  cpp: 'cpp', cc: 'cpp', cxx: 'cpp', h: 'cpp', hpp: 'cpp', psc: 'ps', md: 'md', txt: 'txt', svg: 'svg', xml: 'svg', csv: 'txt'
};
const NOMBRE_LANG = { html: 'HTML', css: 'CSS', js: 'JavaScript', json: 'JSON', php: 'PHP', py: 'Python', cpp: 'C++', ps: 'PSeInt', md: 'Markdown', txt: 'Texto', svg: 'SVG' };
const extension = ruta => { const m = /\.([a-z0-9]+)$/i.exec(ruta); return m ? m[1].toLowerCase() : ''; };
const langDe = ruta => LANG_DE_EXT[extension(ruta)] || 'txt';
const nombreDe = ruta => ruta.slice(ruta.lastIndexOf('/') + 1);
const carpetaDe = ruta => ruta.includes('/') ? ruta.slice(0, ruta.lastIndexOf('/')) : '';
const bytes = s => (typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(s).length : Buffer.byteLength(s));

/* ── Rutas: se normalizan y se rechazan las peligrosas o inválidas, con el motivo en español ── */
function normaliza(ruta) {
  if (typeof ruta !== 'string') throw new Error('La ruta debe ser un texto.');
  const r = ruta.replace(/\\/g, '/').replace(/\/+/g, '/').replace(/^\.\//, '').replace(/^\/|\/$/g, '').trim();
  if (!r) throw new Error('Falta el nombre.');
  if (r.length > LIMITES.largoRuta) throw new Error(`La ruta es demasiado larga (máximo ${LIMITES.largoRuta} caracteres).`);
  const partes = r.split('/');
  if (partes.length > LIMITES.profundidad) throw new Error(`Demasiadas carpetas anidadas (máximo ${LIMITES.profundidad}).`);
  for (const p of partes) {
    if (p === '.' || p === '..') throw new Error('Las rutas no pueden usar «.» ni «..».');
    if (/[<>:"|?*\u0000-\u001f]/.test(p)) throw new Error(`«${p}» tiene caracteres no permitidos (< > : " | ? *).`);
    if (p !== p.trim()) throw new Error('Un nombre no puede empezar ni terminar con espacios.');
  }
  return partes.join('/');
}

/* ── Plantillas ── */
const PLANTILLAS = {
  web: {
    nombre: 'Página web (HTML + CSS + JavaScript)', entrada: 'index.html',
    archivos: {
      'index.html': '<!doctype html>\n<html lang="es">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>Mi página</title>\n  <link rel="stylesheet" href="css/estilos.css">\n</head>\n<body>\n  <main class="tarjeta">\n    <h1>Hola, web</h1>\n    <p>Pulsa el botón:</p>\n    <button id="boton" type="button">Contar</button>\n    <p>Pulsaciones: <output id="cuenta">0</output></p>\n  </main>\n  <script src="js/app.js"></script>\n</body>\n</html>\n',
      'css/estilos.css': 'body {\n  font-family: system-ui, sans-serif;\n  display: grid;\n  place-items: center;\n  min-height: 100vh;\n  margin: 0;\n  background: #f1f3f8;\n}\n\n.tarjeta {\n  background: white;\n  padding: 24px 32px;\n  border-radius: 16px;\n  box-shadow: 0 4px 16px rgb(0 0 0 / 0.08);\n}\n\nbutton {\n  font: inherit;\n  padding: 8px 16px;\n  border-radius: 8px;\n  border: 0;\n  background: #2b4c9b;\n  color: white;\n  cursor: pointer;\n}\n',
      'js/app.js': "const boton = document.querySelector('#boton');\nconst cuenta = document.querySelector('#cuenta');\nlet veces = 0;\n\nboton.addEventListener('click', () => {\n  veces++;\n  cuenta.textContent = veces;\n  console.log('Pulsaciones:', veces);\n});\n"
    }
  },
  php: {
    nombre: 'Sitio con PHP (formulario y funciones)', entrada: 'index.php',
    archivos: {
      'index.php': "<?php\nrequire 'funciones.php';\n\n$nombre = $_POST['nombre'] ?? '';\n$error = '';\nif ($_SERVER['REQUEST_METHOD'] === 'POST' && trim($nombre) === '') {\n    $error = 'Escribe tu nombre.';\n}\n?>\n<!doctype html>\n<html lang=\"es\">\n<head><meta charset=\"utf-8\"><title>Saludo</title></head>\n<body>\n  <h1><?= saludo($nombre) ?></h1>\n  <?php if ($error): ?><p style=\"color:#ae3828\"><?= e($error) ?></p><?php endif; ?>\n  <form method=\"post\">\n    <label>Nombre <input name=\"nombre\" value=\"<?= e($nombre) ?>\"></label>\n    <button>Enviar</button>\n  </form>\n</body>\n</html>\n",
      'funciones.php': "<?php\n/** Escapa un texto para mostrarlo en HTML sin riesgo (evita XSS). */\nfunction e(string $texto): string\n{\n    return htmlspecialchars($texto, ENT_QUOTES, 'UTF-8');\n}\n\nfunction saludo(string $nombre): string\n{\n    $nombre = trim($nombre);\n    return $nombre === '' ? 'Hola' : 'Hola, ' . e($nombre);\n}\n"
    }
  },
  js: {
    nombre: 'JavaScript (consola y pruebas)', entrada: 'main.js',
    archivos: {
      'main.js': "// Ejecuta con Ctrl + Enter. Lo que muestres con console.log sale en la consola.\nfunction media(numeros) {\n  if (numeros.length === 0) return 0;\n  return numeros.reduce((a, b) => a + b, 0) / numeros.length;\n}\n\nconst notas = [7, 9, 6.5, 10];\nconsole.log('Media:', media(notas).toFixed(2));\n",
      'pruebas.js': "// Pruebas automáticas: «Probar» ejecuta este archivo después de main.js.\nprueba('la media de [2, 4] es 3', () => igual(media([2, 4]), 3));\nprueba('la media de una lista vacía es 0', () => igual(media([]), 0));\n"
    }
  },
  py: { nombre: 'Python', entrada: 'main.py', archivos: { 'main.py': 'nombre = input("¿Cómo te llamas? ")\nprint("Hola,", nombre)\n' } },
  cpp: { nombre: 'C++', entrada: 'main.cpp', archivos: { 'main.cpp': '#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    string nombre;\n    cout << "¿Cómo te llamas? ";\n    cin >> nombre;\n    cout << "Hola, " << nombre << endl;\n    return 0;\n}\n' } },
  ps: { nombre: 'PSeInt', entrada: 'algoritmo.psc', archivos: { 'algoritmo.psc': 'Algoritmo saludo\n    Definir nombre Como Cadena\n    Escribir "¿Cómo te llamas?"\n    Leer nombre\n    Escribir "Hola, ", nombre\nFinAlgoritmo\n' } },
  vacio: { nombre: 'Proyecto vacío', entrada: '', archivos: {} }
};

let contadorId = 0;
const nuevoId = () => 'p' + Date.now().toString(36) + (++contadorId).toString(36) + Math.random().toString(36).slice(2, 6);
function nuevoProyecto(nombre, plantilla = 'web', ahora = Date.now()) {
  const pl = PLANTILLAS[plantilla]; if (!pl) throw new Error('Esa plantilla no existe.');
  const n = String(nombre || '').trim() || pl.nombre;
  const archivos = Object.assign({}, pl.archivos), rutas = Object.keys(archivos);
  const p = { id: nuevoId(), nombre: n.slice(0, 80), plantilla, creado: ahora, modificado: ahora, archivos, carpetas: [], abiertos: rutas.slice(0, 3), activo: pl.entrada || rutas[0] || null, entrada: pl.entrada || rutas[0] || '' };
  p.carpetas = carpetasImplicitas(p);
  return p;
}
function carpetasImplicitas(p) {
  const s = new Set(p.carpetas || []);
  for (const r of [...Object.keys(p.archivos), ...s]) { let c = carpetaDe(r); while (c) { s.add(c); c = carpetaDe(c); } }
  return [...s].sort();
}
/* Un proyecto que llega de fuera (almacén, importación): se valida y se deja en buen estado */
function sanea(x) {
  if (!x || typeof x !== 'object' || !x.archivos || typeof x.archivos !== 'object') throw new Error('No es un proyecto del Dojo.');
  const archivos = {}; let total = 0;
  for (const [r, v] of Object.entries(x.archivos)) {
    if (typeof v !== 'string') continue;
    const ruta = normaliza(r); total += bytes(v);
    if (bytes(v) > LIMITES.bytesArchivo) throw new Error(`«${ruta}» pesa más de 1 MB.`);
    if (Object.keys(archivos).length >= LIMITES.archivos) throw new Error(`El proyecto tiene demasiados archivos (máximo ${LIMITES.archivos}).`);
    archivos[ruta] = v;
  }
  if (total > LIMITES.bytesProyecto) throw new Error('El proyecto es demasiado grande (máximo 10 MB).');
  const p = { id: typeof x.id === 'string' && /^[\w-]{1,40}$/.test(x.id) ? x.id : nuevoId(), nombre: String(x.nombre || 'Proyecto').slice(0, 80),
    plantilla: PLANTILLAS[x.plantilla] ? x.plantilla : 'vacio', creado: +x.creado || Date.now(), modificado: +x.modificado || Date.now(), archivos,
    carpetas: (Array.isArray(x.carpetas) ? x.carpetas : []).flatMap(c => { try { return [normaliza(c)]; } catch (e) { return []; } }) };
  p.carpetas = carpetasImplicitas(p);
  p.abiertos = (Array.isArray(x.abiertos) ? x.abiertos : []).filter(r => r in archivos).slice(0, 12);
  p.activo = x.activo in archivos ? x.activo : p.abiertos[0] || Object.keys(archivos)[0] || null;
  p.entrada = typeof x.entrada === 'string' && x.entrada in archivos ? x.entrada : adivinaEntrada(p);
  if (x.motorPy === 'completo') p.motorPy = 'completo';
  if (x.guiaAv && /^(mantenimiento|tests|refactor|diseno|integracion)$/.test(x.guiaAv.tipo) && typeof x.guiaAv.id === 'string' && /^[\w-]{1,60}$/.test(x.guiaAv.id)) p.guiaAv = { tipo: x.guiaAv.tipo, id: x.guiaAv.id };
  /* Proyecto guiado (rutas web): qué proyecto y en qué paso va */
  if (x.guia && typeof x.guia.id === 'string' && /^[\w-]{1,60}$/.test(x.guia.id)) p.guia = { id: x.guia.id, paso: Math.max(0, Math.min(20, parseInt(x.guia.paso, 10) || 0)), hechos: (Array.isArray(x.guia.hechos) ? x.guia.hechos : []).filter(n => Number.isInteger(n) && n >= 0 && n < 21) };
  return p;
}
function adivinaEntrada(p) {
  const rs = Object.keys(p.archivos);
  for (const c of ['index.html', 'index.php', 'main.js', 'main.py', 'main.cpp', 'algoritmo.psc']) if (rs.includes(c)) return c;
  return rs.find(r => !r.includes('/') && /\.(html|php|js|py|cpp|psc)$/.test(r)) || rs[0] || '';
}

/* ── Operaciones (todas validan y lanzan Error con el motivo; marcan el proyecto como modificado) ── */
const tamano = p => Object.values(p.archivos).reduce((t, v) => t + bytes(v), 0);
const toca = p => { p.modificado = Math.max(Date.now(), (p.modificado || 0) + 1); };
function existe(p, ruta) { return ruta in p.archivos || p.carpetas.includes(ruta); }
function escribir(p, ruta, contenido) {
  if (!(ruta in p.archivos)) throw new Error(`«${ruta}» no existe.`);
  const nuevo = String(contenido);
  if (bytes(nuevo) > LIMITES.bytesArchivo) throw new Error('El archivo es demasiado grande (máximo 1 MB).');
  if (tamano(p) - bytes(p.archivos[ruta]) + bytes(nuevo) > LIMITES.bytesProyecto) throw new Error('El proyecto superaría los 10 MB.');
  if (p.archivos[ruta] === nuevo) return false;
  p.archivos[ruta] = nuevo; toca(p); return true;
}
function crearArchivo(p, ruta, contenido = '') {
  const r = normaliza(ruta);
  if (existe(p, r)) throw new Error(`Ya existe «${r}».`);
  if (Object.keys(p.archivos).length >= LIMITES.archivos) throw new Error(`Máximo ${LIMITES.archivos} archivos por proyecto.`);
  const padre = carpetaDe(r); if (padre && padre in p.archivos) throw new Error(`«${padre}» es un archivo, no una carpeta.`);
  if (bytes(contenido) > LIMITES.bytesArchivo || tamano(p) + bytes(contenido) > LIMITES.bytesProyecto) throw new Error('No cabe: el archivo o el proyecto es demasiado grande.');
  p.archivos[r] = String(contenido); p.carpetas = carpetasImplicitas(p);
  if (!p.entrada) p.entrada = r;
  toca(p); return r;
}
function crearCarpeta(p, ruta) {
  const r = normaliza(ruta);
  if (existe(p, r)) throw new Error(`Ya existe «${r}».`);
  const padre = carpetaDe(r); if (padre && padre in p.archivos) throw new Error(`«${padre}» es un archivo, no una carpeta.`);
  p.carpetas.push(r); p.carpetas = carpetasImplicitas(p); toca(p); return r;
}
/* Renombra o mueve un archivo o una carpeta entera (con lo de dentro) */
function renombrar(p, de, a) {
  const o = normaliza(de), d = normaliza(a);
  if (o === d) return d;
  if (existe(p, d)) throw new Error(`Ya existe «${d}».`);
  if (o in p.archivos) {
    const padre = carpetaDe(d); if (padre && padre in p.archivos) throw new Error(`«${padre}» es un archivo, no una carpeta.`);
    p.archivos[d] = p.archivos[o]; delete p.archivos[o];
    const cambia = r => r === o ? d : r;
    p.abiertos = p.abiertos.map(cambia); p.activo = cambia(p.activo); p.entrada = cambia(p.entrada);
  } else if (p.carpetas.includes(o)) {
    if (d === o || d.startsWith(o + '/')) throw new Error('No se puede mover una carpeta dentro de sí misma.');
    const cambia = r => r === o || (r && r.startsWith(o + '/')) ? d + r.slice(o.length) : r;
    p.archivos = Object.fromEntries(Object.entries(p.archivos).map(([r, v]) => [cambia(r), v]));
    p.carpetas = p.carpetas.map(cambia);
    p.abiertos = p.abiertos.map(cambia); p.activo = cambia(p.activo); p.entrada = cambia(p.entrada);
  } else throw new Error(`«${o}» no existe.`);
  p.carpetas = carpetasImplicitas(p); toca(p); return d;
}
function borrar(p, ruta) {
  const r = normaliza(ruta); let n = 0;
  if (r in p.archivos) { delete p.archivos[r]; n = 1; }
  else if (p.carpetas.includes(r)) {
    for (const k of Object.keys(p.archivos)) if (k.startsWith(r + '/')) { delete p.archivos[k]; n++; }
    p.carpetas = p.carpetas.filter(c => c !== r && !c.startsWith(r + '/'));
  } else throw new Error(`«${r}» no existe.`);
  const vivo = x => x in p.archivos;
  p.abiertos = p.abiertos.filter(vivo);
  if (!vivo(p.activo)) p.activo = p.abiertos[0] || Object.keys(p.archivos)[0] || null;
  if (!vivo(p.entrada)) p.entrada = adivinaEntrada(p);
  p.carpetas = carpetasImplicitas(p); toca(p); return n;
}
/* Un nombre libre parecido («copia», «copia 2»…) */
function nombreLibre(p, ruta) {
  if (!existe(p, ruta)) return ruta;
  const m = /^(.*?)(\.[^./]+)?$/.exec(ruta);
  for (let k = 2; k < 1000; k++) { const c = `${m[1]} ${k}${m[2] || ''}`; if (!existe(p, c)) return c; }
  throw new Error('No hay un nombre libre.');
}
function abrir(p, ruta) {
  if (!(ruta in p.archivos)) return;
  if (!p.abiertos.includes(ruta)) { p.abiertos.push(ruta); if (p.abiertos.length > 12) p.abiertos.splice(p.abiertos.findIndex(r => r !== ruta), 1); }
  p.activo = ruta;
}
function cerrar(p, ruta) {
  const k = p.abiertos.indexOf(ruta); if (k < 0) return;
  p.abiertos.splice(k, 1);
  if (p.activo === ruta) p.activo = p.abiertos[Math.min(k, p.abiertos.length - 1)] || null;
}

/* ── Árbol del explorador: carpetas primero, luego archivos, en orden natural ── */
function arbol(p) {
  const raizN = { tipo: 'carpeta', ruta: '', nombre: '', hijos: [] }, porRuta = { '': raizN };
  const asegura = c => {
    if (porRuta[c]) return porRuta[c];
    const n = { tipo: 'carpeta', ruta: c, nombre: nombreDe(c), hijos: [] };
    porRuta[c] = n; asegura(carpetaDe(c)).hijos.push(n); return n;
  };
  p.carpetas.forEach(asegura);
  for (const r of Object.keys(p.archivos)) asegura(carpetaDe(r)).hijos.push({ tipo: 'archivo', ruta: r, nombre: nombreDe(r), lang: langDe(r) });
  const orden = (a, b) => (a.tipo === b.tipo ? 0 : a.tipo === 'carpeta' ? -1 : 1) || a.nombre.localeCompare(b.nombre, 'es', { numeric: true, sensitivity: 'base' });
  const ordena = n => { n.hijos.sort(orden); n.hijos.forEach(h => h.hijos && ordena(h)); };
  ordena(raizN); return raizN;
}

/* ── Buscar y reemplazar en todo el proyecto ── */
function patron(consulta, op = {}) {
  if (!consulta) return null;
  let fuente = op.regex ? consulta : consulta.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (op.palabra) fuente = `\\b(?:${fuente})\\b`;
  try { return new RegExp(fuente, 'g' + (op.mayus ? '' : 'i') + 'u'); } catch (e) { throw new Error('La expresión regular no es válida: ' + e.message); }
}
function buscar(p, consulta, op = {}) {
  const re = patron(consulta, op); if (!re) return [];
  const out = [], max = op.max || 500;
  for (const ruta of Object.keys(p.archivos).sort()) {
    const lineas = p.archivos[ruta].split('\n');
    for (let i = 0; i < lineas.length; i++) {
      re.lastIndex = 0; let m;
      while ((m = re.exec(lineas[i]))) {
        out.push({ ruta, linea: i + 1, col: m.index + 1, largo: m[0].length, texto: lineas[i].slice(0, 300) });
        if (out.length >= max) return out;
        if (!m[0].length) re.lastIndex++;
      }
    }
  }
  return out;
}
function reemplazar(p, consulta, por, op = {}) {
  const re = patron(consulta, op); if (!re) return 0;
  let n = 0;
  for (const ruta of Object.keys(p.archivos)) {
    if (op.solo && op.solo !== ruta) continue;
    const antes = p.archivos[ruta];
    const despues = antes.replace(re, (...a) => { n++; return op.regex ? a[0].replace(new RegExp(re.source, re.flags.replace('g', '')), por) : por; });
    if (despues !== antes) escribir(p, ruta, despues);
  }
  return n;
}

/* ── Qué se ejecuta: el archivo de entrada (o el activo si se pide) y con qué motor ── */
function destino(p, ruta) {
  const r = ruta || p.entrada || p.activo;
  if (!r || !(r in p.archivos)) return { tipo: 'nada', motivo: 'No hay ningún archivo que ejecutar.' };
  const l = langDe(r);
  if (l === 'html' || l === 'css' || l === 'svg') return { tipo: 'web', ruta: l === 'html' ? r : (Object.keys(p.archivos).find(x => /\.html?$/.test(x)) || null), lang: 'html' };
  if (l === 'js') return { tipo: 'js', ruta: r, lang: 'js' };
  if (l === 'php') return { tipo: 'php', ruta: r, lang: 'php' };
  if (l === 'py' || l === 'cpp' || l === 'ps') return { tipo: 'motor', ruta: r, lang: l };
  return { tipo: 'nada', motivo: `Los archivos ${NOMBRE_LANG[l] || l} no se ejecutan: abre un .html, .js, .php, .py, .cpp o .psc.` };
}
/* Las pruebas automáticas de JavaScript: el código del proyecto + pruebas.js + un pequeño arnés */
const ARNES_PRUEBAS = `
const __res = [];
function igual(a, b, msg) { const A = JSON.stringify(a), B = JSON.stringify(b); if (A !== B) throw new Error((msg ? msg + ': ' : '') + 'se esperaba ' + B + ' y salió ' + A); }
function cierto(v, msg) { if (!v) throw new Error(msg || 'se esperaba algo verdadero'); }
function lanza(f, msg) { try { f(); } catch (e) { return; } throw new Error(msg || 'se esperaba un error'); }
function prueba(nombre, f) { try { f(); __res.push([true, nombre]); } catch (e) { __res.push([false, nombre, e && e.message || String(e)]); } }
`;
function codigoPruebas(p, ruta = 'pruebas.js') {
  if (!(ruta in p.archivos)) return null;
  const js = Object.keys(p.archivos).filter(r => langDe(r) === 'js' && r !== ruta && !/(^|\/)pruebas?[^/]*\.js$/.test(r)).sort((a, b) => (a === p.entrada ? -1 : b === p.entrada ? 1 : a.localeCompare(b)));
  return ARNES_PRUEBAS + js.map(r => `// ── ${r}\n${p.archivos[r]}`).join('\n;\n') + `\n;\n// ── ${ruta}\n${p.archivos[ruta]}\n;\nconsole.log('__PRUEBAS__' + JSON.stringify(__res));`;
}
function leePruebas(salida) {
  const k = salida.lastIndexOf('__PRUEBAS__'); if (k < 0) return null;
  try { const r = JSON.parse(salida.slice(k + 11).split('\n')[0]); return { resultados: r.map(([ok, nombre, error]) => ({ ok, nombre, error: error || '' })), salida: salida.slice(0, k).replace(/\n$/, '') }; } catch (e) { return null; }
}

/* ── ZIP sin bibliotecas: exporta sin comprimir (STORE); importa STORE y DEFLATE ── */
const TABLA_CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = TABLA_CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
const utf8 = s => new TextEncoder().encode(s);
function aZip(p, ahora = new Date()) {
  const fecha = ((ahora.getFullYear() - 1980) << 9) | ((ahora.getMonth() + 1) << 5) | ahora.getDate();
  const hora = (ahora.getHours() << 11) | (ahora.getMinutes() << 5) | (ahora.getSeconds() >> 1);
  const locales = [], centrales = []; let offset = 0;
  const entradas = Object.entries(p.archivos).sort(([a], [b]) => a.localeCompare(b)).map(([r, v]) => [r, utf8(v)]);
  for (const c of p.carpetas) if (!Object.keys(p.archivos).some(r => r.startsWith(c + '/'))) entradas.push([c + '/', new Uint8Array(0)]);
  for (const [ruta, datos] of entradas) {
    const nombre = utf8(ruta), crc = crc32(datos);
    const loc = new DataView(new ArrayBuffer(30));
    loc.setUint32(0, 0x04034b50, true); loc.setUint16(4, 20, true); loc.setUint16(6, 0x0800, true); loc.setUint16(8, 0, true);
    loc.setUint16(10, hora, true); loc.setUint16(12, fecha, true); loc.setUint32(14, crc, true); loc.setUint32(18, datos.length, true); loc.setUint32(22, datos.length, true);
    loc.setUint16(26, nombre.length, true); loc.setUint16(28, 0, true);
    locales.push(new Uint8Array(loc.buffer), nombre, datos);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true); cen.setUint16(8, 0x0800, true); cen.setUint16(10, 0, true);
    cen.setUint16(12, hora, true); cen.setUint16(14, fecha, true); cen.setUint32(16, crc, true); cen.setUint32(20, datos.length, true); cen.setUint32(24, datos.length, true);
    cen.setUint16(28, nombre.length, true); cen.setUint32(38, ruta.endsWith('/') ? 0x10 : 0, true); cen.setUint32(42, offset, true);
    centrales.push(new Uint8Array(cen.buffer), nombre);
    offset += 30 + nombre.length + datos.length;
  }
  const tamCentral = centrales.reduce((t, b) => t + b.length, 0);
  const fin = new DataView(new ArrayBuffer(22));
  fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, entradas.length, true); fin.setUint16(10, entradas.length, true);
  fin.setUint32(12, tamCentral, true); fin.setUint32(16, offset, true);
  const partes = [...locales, ...centrales, new Uint8Array(fin.buffer)], total = partes.reduce((t, b) => t + b.length, 0);
  const out = new Uint8Array(total); let k = 0; for (const b of partes) { out.set(b, k); k += b.length; }
  return out;
}
async function inflar(datos) {
  if (typeof DecompressionStream !== 'undefined') {
    const s = new Blob([datos]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  return new Uint8Array(require('zlib').inflateRawSync(datos));
}
/* Lee un .zip y devuelve { archivos, omitidos } (los binarios y lo que no cabe se omiten, con su motivo) */
async function deZip(bytesZip) {
  const b = bytesZip instanceof Uint8Array ? bytesZip : new Uint8Array(bytesZip), v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let e = -1; for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('No es un archivo .zip válido.');
  const n = v.getUint16(e + 10, true); let c = v.getUint32(e + 16, true);
  const archivos = {}, omitidos = []; let total = 0;
  const dec = new TextDecoder('utf-8', { fatal: true });
  for (let k = 0; k < n; k++) {
    if (v.getUint32(c, true) !== 0x02014b50) throw new Error('El .zip está dañado.');
    const metodo = v.getUint16(c + 10, true), comp = v.getUint32(c + 20, true), tam = v.getUint32(c + 24, true);
    const ln = v.getUint16(c + 28, true), lx = v.getUint16(c + 30, true), lc = v.getUint16(c + 32, true), off = v.getUint32(c + 42, true);
    const ruta = new TextDecoder().decode(b.subarray(c + 46, c + 46 + ln));
    c += 46 + ln + lx + lc;
    if (ruta.endsWith('/') || /(^|\/)(__MACOSX|\.git|node_modules)(\/|$)|(^|\/)\.DS_Store$/.test(ruta)) continue;
    let r; try { r = normaliza(ruta); } catch (x) { omitidos.push({ ruta, motivo: x.message }); continue; }
    if (tam > LIMITES.bytesArchivo) { omitidos.push({ ruta: r, motivo: 'pesa más de 1 MB' }); continue; }
    if (Object.keys(archivos).length >= LIMITES.archivos) { omitidos.push({ ruta: r, motivo: 'demasiados archivos' }); continue; }
    const ll = v.getUint16(off + 26, true), le = v.getUint16(off + 28, true), ini = off + 30 + ll + le;
    const crudo = b.subarray(ini, ini + comp);
    let datos;
    if (metodo === 0) datos = crudo; else if (metodo === 8) datos = await inflar(crudo); else { omitidos.push({ ruta: r, motivo: 'compresión no admitida' }); continue; }
    if (datos.length > LIMITES.bytesArchivo) { omitidos.push({ ruta: r, motivo: 'pesa más de 1 MB' }); continue; }   // el tamaño real, no el declarado
    let texto; try { texto = dec.decode(datos); } catch (x) { omitidos.push({ ruta: r, motivo: 'no es texto (imagen u otro binario)' }); continue; }
    if (total + datos.length > LIMITES.bytesProyecto) { omitidos.push({ ruta: r, motivo: 'el proyecto pasaría de 10 MB' }); continue; }
    total += datos.length; archivos[r] = texto;
  }
  /* Si todo viene dentro de una sola carpeta (lo normal al comprimir una carpeta), se quita ese nivel */
  const rutas = Object.keys(archivos), primera = rutas[0] && rutas[0].split('/')[0];
  if (rutas.length && rutas.every(r => r.startsWith(primera + '/'))) {
    const sin = {}; for (const r of rutas) sin[r.slice(primera.length + 1)] = archivos[r];
    const quita = o => o.ruta.startsWith(primera + '/') ? Object.assign({}, o, { ruta: o.ruta.slice(primera.length + 1) }) : o;
    return { archivos: sin, omitidos: omitidos.map(quita), carpeta: primera };
  }
  return { archivos, omitidos, carpeta: null };
}

/* ── Almacén: IndexedDB en el navegador (sin el límite de 5 MB de localStorage); memoria en Node.
   El diario (localStorage, síncrono) guarda al momento el último cambio de cada archivo; si la app se
   cierra antes de que el almacén termine de guardar, al volver se recupera desde ahí. ── */
function almacenMemoria() {
  const m = new Map();
  return { tipo: 'memoria', async lista() { return [...m.values()].map(resumen); }, async carga(id) { return m.has(id) ? JSON.parse(m.get(id).json) : null; },
    async guarda(p) { m.set(p.id, { json: JSON.stringify(p), id: p.id, nombre: p.nombre, modificado: p.modificado, plantilla: p.plantilla, n: Object.keys(p.archivos).length }); },
    async borra(id) { m.delete(id); } };
}
const resumen = x => ({ id: x.id, nombre: x.nombre, modificado: x.modificado, plantilla: x.plantilla, n: x.n });
function almacenIDB(nombreBD = 'dojo-proyectos') {
  let bd = null;
  const abre = () => bd || (bd = new Promise((ok, mal) => {
    const r = indexedDB.open(nombreBD, 1);
    r.onupgradeneeded = () => { const db = r.result; if (!db.objectStoreNames.contains('proyectos')) db.createObjectStore('proyectos', { keyPath: 'id' }); };
    r.onsuccess = () => ok(r.result); r.onerror = () => { bd = null; mal(r.error); }; r.onblocked = () => mal(new Error('La base de datos está bloqueada por otra pestaña.'));
  }));
  const tx = async (modo, f) => { const db = await abre(); return new Promise((ok, mal) => { const t = db.transaction('proyectos', modo), s = t.objectStore('proyectos'); let res; const q = f(s); if (q) q.onsuccess = () => { res = q.result; }; t.oncomplete = () => ok(res); t.onerror = () => mal(t.error); t.onabort = () => mal(t.error || new Error('Se canceló el guardado (¿sin espacio?).')); }); };
  return {
    tipo: 'indexeddb',
    async lista() { const xs = await tx('readonly', s => s.getAll()); return (xs || []).map(resumen); },
    async carga(id) { const x = await tx('readonly', s => s.get(id)); return x ? JSON.parse(x.json) : null; },
    async guarda(p) { await tx('readwrite', s => s.put({ id: p.id, nombre: p.nombre, modificado: p.modificado, plantilla: p.plantilla, n: Object.keys(p.archivos).length, json: JSON.stringify(p) })); },
    async borra(id) { await tx('readwrite', s => s.delete(id)); }
  };
}
function almacen(nombre) {
  try { if (typeof indexedDB !== 'undefined' && indexedDB) return almacenIDB(nombre || undefined); } catch (e) { /* sin IndexedDB */ }
  return almacenMemoria();
}
/* Diario de recuperación */
function diario(ls) {
  const K = 'ide-diario';
  return {
    anota(p, ruta) { const d = ls.get(K, {}) || {}; d[p.id] = Object.assign(d[p.id] || {}, { [ruta]: p.archivos[ruta] }, { __t: p.modificado }); try { ls.set(K, d); } catch (e) { /* lleno: se queda solo el almacén */ } },
    limpia(id, hasta) { const d = ls.get(K, {}) || {}; if (d[id] && (hasta === undefined || d[id].__t <= hasta)) { delete d[id]; ls.set(K, d); } },
    /* Aplica lo pendiente si el diario es más nuevo que lo guardado; devuelve las rutas recuperadas */
    recupera(p) {
      const d = (ls.get(K, {}) || {})[p.id]; if (!d || !(d.__t > p.modificado)) return [];
      const rec = [];
      for (const [r, v] of Object.entries(d)) if (r !== '__t' && r in p.archivos && p.archivos[r] !== v) { p.archivos[r] = v; rec.push(r); }
      if (rec.length) p.modificado = d.__t;
      return rec;
    }
  };
}

/* ── Sincronía con la cuenta: qué subir, qué bajar y qué borrar (gana la versión más reciente; nunca se mezcla).
   locales: [{ id, modificado }] · nube: [{ id, modificado, borrado }] · borrados: { id: cuándo se borró aquí } ── */
function planSincronia(locales, nube, borrados = {}) {
  const L = new Map(locales.map(x => [x.id, x])), Nb = new Map(nube.map(x => [x.id, x]));
  const plan = { bajar: [], subir: [], borrarLocal: [], marcarBorrado: [], olvidar: [] };
  /* Una copia local más vieja que su propio borrado local (estado intermedio) cuenta como borrada */
  for (const [id, b] of Object.entries(borrados)) { const l = L.get(id); if (l && b >= l.modificado) { L.delete(id); plan.borrarLocal.push(id); } }
  for (const [id, n] of Nb) {
    const l = L.get(id), b = borrados[id];
    if (n.borrado) {
      if (l && !(l.modificado > n.modificado)) plan.borrarLocal.push(id);      // se borró en otro aparato
      else if (l) plan.subir.push(id);                                          // aquí se cambió después: vuelve
      if (b !== undefined) plan.olvidar.push(id);
      continue;
    }
    if (!l) {
      if (b !== undefined && b >= n.modificado) plan.marcarBorrado.push(id);     // se borró aquí (sin conexión) después
      else { plan.bajar.push(id); if (b !== undefined) plan.olvidar.push(id); }
      continue;
    }
    if (n.modificado > l.modificado) plan.bajar.push(id);
    else if (l.modificado > n.modificado) plan.subir.push(id);
  }
  for (const [id] of L) if (!Nb.has(id)) plan.subir.push(id);
  for (const id of Object.keys(borrados)) if (!Nb.has(id) && !L.has(id)) plan.olvidar.push(id);
  return plan;
}
const IDE = { LIMITES, PLANTILLAS, LANG_DE_EXT, NOMBRE_LANG, langDe, nombreDe, carpetaDe, extension, normaliza, nuevoProyecto, sanea, adivinaEntrada,
  tamano, existe, escribir, crearArchivo, crearCarpeta, renombrar, borrar, nombreLibre, abrir, cerrar, arbol, buscar, reemplazar, destino,
  codigoPruebas, leePruebas, crc32, aZip, deZip, almacen, almacenMemoria, diario, planSincronia };
if (typeof module !== 'undefined' && module.exports) module.exports = IDE; else raiz.IDE = IDE;
})(typeof window !== 'undefined' ? window : globalThis);
