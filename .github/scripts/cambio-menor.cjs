// Solo autoriza la ruta rápida para documentación y correcciones pequeñas de texto visible.
const { execFileSync } = require('node:child_process');

const base = process.argv[2];
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
const archivos = git('diff', '--name-only', '--no-renames', '-z', base, 'HEAD')
  .split('\0').filter(archivo => archivo && !archivo.startsWith('docs/'));
const documentos = new Set(['README.md', 'MENSAJES.md', 'COLABORACION.md']);
const pantalla = /^(app|vista-[a-z-]+)\.js$/;
const etiquetas = new Set(['a', 'b', 'button', 'em', 'h1', 'h2', 'h3', 'label', 'legend',
  'li', 'p', 'small', 'span', 'strong', 'summary']);

function esDocumento(archivo) {
  return documentos.has(archivo) ||
    (archivo.startsWith('docs-tecnicos/') && archivo.endsWith('.md') && archivo !== 'docs-tecnicos/plan-celular.md');
}

function extraeTextos(codigo, parse) {
  const arbol = parse(codigo, { ecmaVersion: 'latest' });
  const textos = [];
  function visita(nodo) {
    if (!nodo || typeof nodo !== 'object') return;
    if (nodo.type === 'CallExpression' && nodo.callee.type === 'Identifier' && nodo.callee.name === 'h' &&
        etiquetas.has(nodo.arguments[0]?.value)) {
      // h(etiqueta, atributos, ...hijos) crea nodos de texto para los hijos literales.
      for (const hijo of nodo.arguments.slice(2)) {
        if (hijo.type !== 'Literal' || typeof hijo.value !== 'string') continue;
        textos.push(hijo.value);
        hijo.value = '';
      }
    }
    for (const valor of Object.values(nodo)) visita(valor);
  }
  visita(arbol);
  const estructura = JSON.stringify(arbol, function (clave, valor) {
    if (clave === 'start' || clave === 'end' || (clave === 'raw' && this.type === 'Literal')) return undefined;
    if (typeof valor === 'bigint') return String(valor);
    return valor;
  });
  return { estructura, textos };
}

function esMenor() {
  const codigo = archivos.filter(archivo => !esDocumento(archivo));
  if (codigo.length === 0) return true;
  if (!codigo.every(archivo => pantalla.test(archivo))) return false;

  const { parse } = require(process.argv[3]);
  let cambios = 0;
  for (const archivo of codigo) {
    const antes = extraeTextos(git('show', `${base}:${archivo}`), parse);
    const despues = extraeTextos(git('show', `HEAD:${archivo}`), parse);
    if (antes.estructura !== despues.estructura) return false;
    for (const [i, texto] of despues.textos.entries()) {
      if (texto === antes.textos[i]) continue;
      if (++cambios > 12 || Math.max(texto.length, antes.textos[i].length) > 500) return false;
    }
  }
  return true;
}

try {
  console.log(esMenor() ? 'false' : 'true');
} catch (error) {
  console.error('Se ejecutarán las pruebas completas:', error.message);
  console.log('true');
}
