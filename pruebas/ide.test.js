// Pruebas del laboratorio de proyectos (sin navegador): node pruebas/ide.test.js
const I = require('../ide.js');
const zlib = require('zlib'), vm = require('vm');
let bien = 0, mal = 0; const ok = (n, c, d) => { if (c) bien++; else { mal++; console.log('✗ ' + n + (d !== undefined ? ' → ' + JSON.stringify(d) : '')); } };
const lanza = (f, re) => { try { f(); return false; } catch (e) { return re ? re.test(e.message) : true; } };

(async () => {
  /* Rutas */
  ok('normaliza barras y ./', I.normaliza('./css\\estilos.css') === 'css/estilos.css' && I.normaliza('/a//b/') === 'a/b');
  ok('rechaza ..', lanza(() => I.normaliza('../secreto'), /«\.»/));
  ok('rechaza caracteres prohibidos', lanza(() => I.normaliza('a<b>.txt'), /no permitidos/));
  ok('rechaza nombres vacíos', lanza(() => I.normaliza('  '), /Falta/));
  ok('rechaza espacios al borde de un nombre', lanza(() => I.normaliza('a/ b.txt'), /espacios/));
  ok('rechaza rutas demasiado profundas', lanza(() => I.normaliza(Array(12).fill('x').join('/')), /anidadas/));
  ok('lenguaje por extensión', I.langDe('a/b.PHP') === 'php' && I.langDe('x.psc') === 'ps' && I.langDe('LEEME') === 'txt');

  /* Plantillas */
  for (const [k, pl] of Object.entries(I.PLANTILLAS)) {
    const p = I.nuevoProyecto('', k);
    ok(`plantilla ${k}: entrada válida`, !pl.entrada || pl.entrada in p.archivos, p.entrada);
    ok(`plantilla ${k}: carpetas implícitas`, Object.keys(p.archivos).every(r => !r.includes('/') || p.carpetas.includes(I.carpetaDe(r))));
    ok(`plantilla ${k}: se sanea sin cambios`, JSON.stringify(I.sanea(JSON.parse(JSON.stringify(p))).archivos) === JSON.stringify(p.archivos));
  }
  // El JavaScript de las plantillas se ejecuta de verdad
  { const p = I.nuevoProyecto('t', 'js'); const salida = []; const ctx = vm.createContext({ console: { log: (...a) => salida.push(a.join(' ')) } });
    vm.runInContext(I.codigoPruebas(p), ctx, { timeout: 1000 });
    const r = I.leePruebas(salida.join('\n'));
    ok('plantilla js: sus pruebas pasan', r && r.resultados.length === 2 && r.resultados.every(x => x.ok), r);
    ok('plantilla js: la salida del programa se conserva aparte', r && /Media: 8\.13/.test(r.salida), r && r.salida);
    I.escribir(p, 'main.js', p.archivos['main.js'].replace('/ numeros.length', '/ (numeros.length + 1)'));
    const s2 = []; vm.runInContext(I.codigoPruebas(p), vm.createContext({ console: { log: (...a) => s2.push(a.join(' ')) } }), { timeout: 1000 });
    const r2 = I.leePruebas(s2.join('\n'));
    ok('una prueba que falla dice qué se esperaba', r2 && r2.resultados[0].ok === false && /se esperaba 3/.test(r2.resultados[0].error), r2);
  }
  { const p = I.nuevoProyecto('w', 'web'); ok('plantilla web: el HTML enlaza su CSS y su JS', /href="css\/estilos\.css"/.test(p.archivos['index.html']) && /src="js\/app\.js"/.test(p.archivos['index.html'])); }
  { const p = I.nuevoProyecto('php', 'php'); ok('plantilla php: escapa la salida (htmlspecialchars)', /htmlspecialchars/.test(p.archivos['funciones.php']) && !/<\?=\s*\$nombre\s*\?>/.test(p.archivos['index.php'])); }

  /* Operaciones */
  const p = I.nuevoProyecto('Mi web', 'web');
  const t0 = p.modificado;
  ok('crear archivo', I.crearArchivo(p, 'notas/ideas.md', '# Ideas') === 'notas/ideas.md' && p.carpetas.includes('notas') && p.modificado > t0);
  ok('no duplica archivos', lanza(() => I.crearArchivo(p, 'index.html'), /Ya existe/));
  ok('no crea dentro de un archivo', lanza(() => I.crearArchivo(p, 'index.html/x.js'), /es un archivo/));
  ok('crear carpeta vacía', I.crearCarpeta(p, 'img/iconos') === 'img/iconos' && p.carpetas.includes('img') && p.carpetas.includes('img/iconos'));
  I.abrir(p, 'css/estilos.css'); I.abrir(p, 'js/app.js');
  ok('renombrar archivo actualiza pestañas', I.renombrar(p, 'js/app.js', 'js/principal.js') && p.abiertos.includes('js/principal.js') && !p.abiertos.includes('js/app.js') && p.activo === 'js/principal.js');
  ok('mover carpeta entera', I.renombrar(p, 'css', 'estilos') && 'estilos/estilos.css' in p.archivos && !('css/estilos.css' in p.archivos) && p.abiertos.includes('estilos/estilos.css') && !p.carpetas.includes('css'));
  ok('no se mueve una carpeta dentro de sí misma', lanza(() => I.renombrar(p, 'img', 'img/dentro'), /sí misma/));
  ok('nombre libre', I.nombreLibre(p, 'index.html') === 'index 2.html' && I.nombreLibre(p, 'nuevo.js') === 'nuevo.js');
  ok('borrar carpeta borra su contenido', I.borrar(p, 'notas') === 1 && !Object.keys(p.archivos).some(r => r.startsWith('notas/')) && !p.carpetas.includes('notas'));
  I.cerrar(p, 'estilos/estilos.css');
  ok('cerrar pestaña', !p.abiertos.includes('estilos/estilos.css'));
  ok('borrar el archivo activo elige otro', (I.abrir(p, 'js/principal.js'), I.borrar(p, 'js/principal.js'), p.activo !== 'js/principal.js' && (p.activo === null || p.activo in p.archivos)));
  ok('borrar la entrada elige otra', (I.borrar(p, 'index.html'), p.entrada !== 'index.html'));
  ok('escribir: no cambia si es igual', I.crearArchivo(p, 'a.txt', 'x') && I.escribir(p, 'a.txt', 'x') === false && I.escribir(p, 'a.txt', 'y') === true);
  ok('límite por archivo', lanza(() => I.escribir(p, 'a.txt', 'x'.repeat(I.LIMITES.bytesArchivo + 1)), /1 MB/));
  { const q = I.nuevoProyecto('', 'vacio'); let fallo = null; try { for (let k = 0; k <= I.LIMITES.archivos; k++) I.crearArchivo(q, `f${k}.txt`); } catch (e) { fallo = e.message; }
    ok('límite de archivos', /Máximo/.test(fallo || '') && Object.keys(q.archivos).length === I.LIMITES.archivos); }

  /* Árbol */
  { const q = I.nuevoProyecto('', 'web'); I.crearArchivo(q, 'b.txt'); I.crearArchivo(q, 'A.txt'); I.crearArchivo(q, 'z/10.js'); I.crearArchivo(q, 'z/9.js');
    const a = I.arbol(q), nombres = a.hijos.map(n => n.nombre);
    ok('árbol: carpetas primero y orden natural', JSON.stringify(nombres) === JSON.stringify(['css', 'js', 'z', 'A.txt', 'b.txt', 'index.html']), nombres);
    ok('árbol: orden numérico dentro de carpetas', a.hijos[2].hijos.map(n => n.nombre).join() === '9.js,10.js'); }

  /* Buscar y reemplazar */
  { const q = I.nuevoProyecto('', 'web');
    const r = I.buscar(q, 'boton');
    ok('buscar en todos los archivos con línea y columna', r.length >= 3 && r.every(x => x.ruta && x.linea > 0 && x.col > 0) && r.some(x => x.ruta === 'index.html') && r.some(x => x.ruta === 'js/app.js'), r);
    ok('buscar sin distinguir mayúsculas por defecto', I.buscar(q, 'HOLA').length === 1 && I.buscar(q, 'HOLA', { mayus: true }).length === 0);
    ok('buscar palabra completa', I.buscar(q, 'veces', { palabra: true }).every(x => !/\wveces|veces\w/.test(x.texto.slice(x.col - 2, x.col + 6))));
    ok('regex inválida avisa', lanza(() => I.buscar(q, '(', { regex: true }), /no es válida/));
    ok('regex que coincide vacío no se cuelga', Array.isArray(I.buscar(q, 'x*', { regex: true, max: 50 })));
    const n = I.reemplazar(q, 'boton', 'btn', { mayus: true });
    ok('reemplazar en todo el proyecto', n >= 3 && I.buscar(q, 'boton', { mayus: true }).length === 0 && /#btn/.test(q.archivos['js/app.js']));
    ok('reemplazar con grupos de regex', I.reemplazar(q, 'let (\\w+) = 0', 'let $1 = 10', { regex: true }) === 1 && /let veces = 10/.test(q.archivos['js/app.js']));
    ok('reemplazar solo en un archivo', I.reemplazar(q, 'btn', 'B', { solo: 'index.html', mayus: true }) >= 1 && /btn/.test(q.archivos['js/app.js'])); }

  /* Destino de ejecución */
  { const q = I.nuevoProyecto('', 'web'); ok('web → vista previa del index', JSON.stringify(I.destino(q)) === JSON.stringify({ tipo: 'web', ruta: 'index.html', lang: 'html' }));
    ok('un css se ejecuta con su página', I.destino(q, 'css/estilos.css').ruta === 'index.html');
    ok('js → ejecutor de JavaScript', I.destino(q, 'js/app.js').tipo === 'js');
    ok('php', I.destino(I.nuevoProyecto('', 'php')).tipo === 'php');
    ok('py/cpp/ps → el motor del Dojo', ['py', 'cpp', 'ps'].every(l => { const d = I.destino(I.nuevoProyecto('', l)); return d.tipo === 'motor' && d.lang === l; }));
    I.crearArchivo(q, 'LEEME.md', 'hola'); ok('lo que no se ejecuta lo dice', I.destino(q, 'LEEME.md').tipo === 'nada'); }

  /* ZIP: ida y vuelta, compatible con otras herramientas */
  { const q = I.nuevoProyecto('zip', 'web'); I.crearArchivo(q, 'datos/ñandú — “ok”.txt', 'áéíóú ✓\n'); I.crearCarpeta(q, 'vacía');
    const z = I.aZip(q, new Date(2026, 10, 30, 10, 20, 30));
    ok('crc32 conocido', I.crc32(Buffer.from('123456789')) === 0xCBF43926);
    const r = await I.deZip(z);
    ok('zip: ida y vuelta exacta (UTF-8 incluido)', JSON.stringify(r.archivos) === JSON.stringify(Object.fromEntries(Object.entries(q.archivos).sort(([a], [b]) => a.localeCompare(b)))), Object.keys(r.archivos));
    // un zip con DEFLATE y carpeta raíz, como el de Windows o macOS
    const deflate = mkZip([['proyecto/', null], ['proyecto/index.html', '<h1>hola</h1>'], ['proyecto/js/app.js', 'console.log(1)'], ['proyecto/__MACOSX/._x', 'basura'], ['proyecto/img.png', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0xff, 0xfe, 0x00])]], true);
    const r2 = await I.deZip(deflate);
    ok('zip: DEFLATE y quita la carpeta raíz', JSON.stringify(r2.archivos) === JSON.stringify({ 'index.html': '<h1>hola</h1>', 'js/app.js': 'console.log(1)' }) && r2.carpeta === 'proyecto', r2);
    ok('zip: los binarios se omiten con motivo', r2.omitidos.some(o => o.ruta === 'img.png' && /binario/.test(o.motivo)), r2.omitidos);
    const malo = mkZip([['../../fuera.txt', 'x'], ['bien.txt', 'y']], false);
    const r3 = await I.deZip(malo);
    ok('zip: rutas con .. se rechazan (zip slip)', !Object.keys(r3.archivos).some(k => k.includes('..')) && r3.omitidos.length === 1 && 'bien.txt' in r3.archivos, r3);
    ok('zip: un archivo que no es zip avisa', await I.deZip(Buffer.from('hola')).then(() => false, e => /no es un archivo \.zip/i.test(e.message)));
    // el zip que exportamos lo entiende otra implementación (lector mínimo con zlib)
    ok('zip: legible por otro lector', leeConOtro(z)['js/app.js'] === q.archivos['js/app.js']);
  }

  /* Saneado de proyectos que llegan de fuera */
  ok('sanea rechaza basura', lanza(() => I.sanea({ nombre: 'x' }), /No es un proyecto/));
  { const s = I.sanea({ id: '<script>', nombre: 'x'.repeat(200), archivos: { 'a.js': '1', 'b': 3, 'c/d.txt': 'z' }, abiertos: ['nope', 'a.js'], activo: 'nope', entrada: 'nope' });
    ok('sanea: id seguro, nombre corto, solo textos, pestañas válidas', /^p/.test(s.id) && s.nombre.length === 80 && !('b' in s.archivos) && JSON.stringify(s.abiertos) === '["a.js"]' && s.activo === 'a.js' && s.entrada === 'a.js' && s.carpetas.includes('c')); }
  { const s = I.sanea({ archivos: { 'a.html': '' }, guia: { id: 'contacto', paso: '2', hechos: [0, 1, 'x', 99] } });
    ok('sanea conserva la guía de un proyecto guiado (y limpia sus datos)', s.guia && s.guia.id === 'contacto' && s.guia.paso === 2 && JSON.stringify(s.guia.hechos) === '[0,1]', s.guia);
    ok('sanea descarta una guía con id raro', !I.sanea({ archivos: {}, guia: { id: '<x>' } }).guia); }
  ok('sanea rechaza rutas peligrosas', lanza(() => I.sanea({ archivos: { '../x': '1' } })));

  /* Almacén y diario de recuperación */
  { const al = I.almacenMemoria(), q = I.nuevoProyecto('Guardado', 'py');
    await al.guarda(q); const l = await al.lista();
    ok('almacén: lista y carga', l.length === 1 && l[0].nombre === 'Guardado' && (await al.carga(q.id)).archivos['main.py'] === q.archivos['main.py']);
    const mapa = new Map(), ls = { get: (k, d) => mapa.has(k) ? JSON.parse(mapa.get(k)) : d, set: (k, v) => v == null ? mapa.delete(k) : mapa.set(k, JSON.stringify(v)) };
    const dia = I.diario(ls);
    const guardado = JSON.parse(JSON.stringify(q));
    I.escribir(q, 'main.py', 'print("cambio sin guardar")'); dia.anota(q, 'main.py');
    // la app se cierra: el almacén tiene la versión vieja
    const rec = dia.recupera(guardado);
    ok('diario: recupera lo que no llegó a guardarse', rec.join() === 'main.py' && guardado.archivos['main.py'] === 'print("cambio sin guardar")');
    const viejo = JSON.parse(JSON.stringify(guardado)); viejo.modificado = guardado.modificado + 10; viejo.archivos['main.py'] = 'nuevo de verdad';
    ok('diario: no pisa una versión más nueva', dia.recupera(viejo).length === 0 && viejo.archivos['main.py'] === 'nuevo de verdad');
    dia.limpia(q.id, q.modificado); ok('diario: se limpia al guardar', !(ls.get('ide-diario', {})[q.id])); }

  /* Sincronía con la cuenta */
  { const P = (l, n, b) => I.planSincronia(l, n, b), j = o => JSON.stringify(o);
    ok('sync: proyecto nuevo aquí se sube', j(P([{ id: 'a', modificado: 5 }], []).subir) === '["a"]');
    ok('sync: proyecto de otro aparato se baja', j(P([], [{ id: 'a', modificado: 5 }]).bajar) === '["a"]');
    ok('sync: gana el más reciente (nube)', j(P([{ id: 'a', modificado: 5 }], [{ id: 'a', modificado: 9 }]).bajar) === '["a"]');
    ok('sync: gana el más reciente (aquí)', j(P([{ id: 'a', modificado: 9 }], [{ id: 'a', modificado: 5 }]).subir) === '["a"]');
    { const r = P([{ id: 'a', modificado: 5 }], [{ id: 'a', modificado: 5 }]); ok('sync: iguales no hacen nada', !r.bajar.length && !r.subir.length && !r.borrarLocal.length); }
    ok('sync: borrado en otro aparato se borra aquí', j(P([{ id: 'a', modificado: 5 }], [{ id: 'a', modificado: 6, borrado: true }]).borrarLocal) === '["a"]');
    ok('sync: si aquí se cambió después del borrado, vuelve a subirse', j(P([{ id: 'a', modificado: 8 }], [{ id: 'a', modificado: 6, borrado: true }]).subir) === '["a"]');
    { const r = P([], [{ id: 'a', modificado: 5 }], { a: 7 }); ok('sync: borrado aquí sin conexión se propaga', j(r.marcarBorrado) === '["a"]' && !r.bajar.length); }
    { const r = P([], [{ id: 'a', modificado: 9 }], { a: 7 }); ok('sync: si otro aparato lo cambió después de borrarlo aquí, se recupera', j(r.bajar) === '["a"]' && j(r.olvidar) === '["a"]'); }
    { const r = P([{ id: 'p', modificado: 110 }], [{ id: 'p', modificado: 100, borrado: true }], { p: 120 }); ok('sync: un borrado local más nuevo que la copia no la resucita (revisión de Codex)', !r.subir.includes('p') && r.borrarLocal.includes('p'), r); }
    ok('sync: marcas de borrado ya aplicadas se olvidan', j(P([], [], { z: 1 }).olvidar) === '["z"]');
    ok('sync: un borrado en la nube no baja nada si aquí no existe', (() => { const r = P([], [{ id: 'a', modificado: 5, borrado: true }]); return !r.bajar.length && !r.borrarLocal.length; })()); }
  console.log(`\n${bien} bien, ${mal} mal`);
  process.exit(mal ? 1 : 0);
})();

/* Un .zip hecho a mano (con DEFLATE de zlib si se pide), para probar la lectura */
function mkZip(entradas, comprimir) {
  const loc = [], cen = []; let off = 0;
  for (const [nombre, datos] of entradas) {
    const n = Buffer.from(nombre), d = datos === null ? Buffer.alloc(0) : Buffer.isBuffer(datos) ? datos : Buffer.from(datos);
    const c = comprimir && d.length ? zlib.deflateRawSync(d) : d, metodo = comprimir && d.length ? 8 : 0, crc = I.crc32(d);
    const l = Buffer.alloc(30); l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(20, 4); l.writeUInt16LE(metodo, 8); l.writeUInt32LE(crc, 14); l.writeUInt32LE(c.length, 18); l.writeUInt32LE(d.length, 22); l.writeUInt16LE(n.length, 26);
    loc.push(l, n, c);
    const e = Buffer.alloc(46); e.writeUInt32LE(0x02014b50, 0); e.writeUInt16LE(20, 4); e.writeUInt16LE(20, 6); e.writeUInt16LE(metodo, 10); e.writeUInt32LE(crc, 16); e.writeUInt32LE(c.length, 20); e.writeUInt32LE(d.length, 24); e.writeUInt16LE(n.length, 28); e.writeUInt32LE(off, 42);
    cen.push(e, n); off += 30 + n.length + c.length;
  }
  const cb = Buffer.concat(cen), f = Buffer.alloc(22); f.writeUInt32LE(0x06054b50, 0); f.writeUInt16LE(entradas.length, 8); f.writeUInt16LE(entradas.length, 10); f.writeUInt32LE(cb.length, 12); f.writeUInt32LE(off, 16);
  return Buffer.concat([...loc, cb, f]);
}
/* Lector independiente: recorre las cabeceras locales (no la central) y comprueba el CRC */
function leeConOtro(z) {
  const b = Buffer.from(z), out = {}; let i = 0;
  while (b.readUInt32LE(i) === 0x04034b50) {
    const comp = b.readUInt32LE(i + 18), ln = b.readUInt16LE(i + 26), le = b.readUInt16LE(i + 28), crc = b.readUInt32LE(i + 14);
    const nombre = b.slice(i + 30, i + 30 + ln).toString('utf8'), d = b.slice(i + 30 + ln + le, i + 30 + ln + le + comp);
    if (I.crc32(d) !== crc) throw new Error('CRC mal en ' + nombre);
    out[nombre] = d.toString('utf8'); i += 30 + ln + le + comp;
  }
  return out;
}
