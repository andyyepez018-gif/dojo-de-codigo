(function (raiz) {
'use strict';

// construir.py añade a la CSP el hash de este código fijo.
const ARRANQUE = String.raw`
(() => {
  const datos = JSON.parse(document.currentScript.dataset.dojo);
  const enviar = (tipo, valor) => parent.postMessage({ canal: datos.canal, tipo, valor }, '*');
  if (datos.modo === 'js') {
    let hilo, url;
    const cerrar = () => {
      hilo?.terminate();
      if (url) URL.revokeObjectURL(url);
      enviar('cerrado');
    };
    addEventListener('message', evento => {
      if (evento.source !== parent || evento.data?.canal !== datos.canal) return;
      if (evento.data.cerrar) return cerrar();
      if (hilo) return;
      try {
        url = URL.createObjectURL(new Blob([evento.data.fuente], { type: 'text/javascript' }));
        hilo = new Worker(url);
        hilo.onmessage = ({data}) => {
          if (data?.tipo === 'fin' || (data?.tipo === 'salida' && typeof data.valor === 'string')) {
            enviar(data.tipo, data.valor);
          } else if (data?.tipo === 'error' && typeof data.valor?.mensaje === 'string') {
            const linea = Number(/blob:[^\s)]+?:(\d+):\d+/.exec(data.valor.stack)?.[1]);
            enviar('error', { mensaje: data.valor.mensaje, linea, fase: 'ejecucion' });
          }
        };
        hilo.onerror = error => {
          error.preventDefault();
          enviar('error', { mensaje: error.message, linea: error.lineno });
        };
      } catch (error) {
        enviar('error', { mensaje: String(error), fase: 'interno' });
      }
    });
    addEventListener('pagehide', cerrar, { once: true });
    enviar('listo');
    return;
  }
  for (const nivel of ['log', 'info', 'warn', 'error']) {
    const original = console[nivel].bind(console);
    console[nivel] = (...valores) => {
      original(...valores);
      enviar('consola', { nivel, texto: valores.map(String).join(' ') });
    };
  }
  const ubicaciones = new Map();
  const reportar = (mensaje, url, linea) => {
    const sitio = ubicaciones.get(url);
    const ubicacion = sitio && linea > 0 ? sitio.archivo + ':' + (sitio.linea + linea - 1) + ' \u00b7 ' : '';
    enviar('consola', { nivel: 'error', texto: ubicacion + mensaje });
  };
  addEventListener('error', error => {
    if (error.message) reportar(error.message, error.filename, error.lineno);
  });
  addEventListener('unhandledrejection', error => {
    const marco = /(blob:[^\s)]+?):(\d+):\d+/.exec(error.reason?.stack || '');
    reportar(String(error.reason), marco?.[1], Number(marco?.[2]));
  });
  addEventListener('DOMContentLoaded', async () => {
    for (const aviso of datos.avisos) reportar(aviso);
    for (const [i, codigo] of datos.scripts.entries()) {
      const url = URL.createObjectURL(new Blob([codigo], { type: 'text/javascript' }));
      ubicaciones.set(url, datos.ubicaciones[i]);
      await new Promise(resolve => {
        const script = document.createElement('script');
        script.src = url;
        script.onload = resolve;
        script.onerror = () => { reportar('No se pudo cargar el script de la vista previa.', url, 1); resolve(); };
        document.head.append(script);
      });
      URL.revokeObjectURL(url);
    }
  }, { once: true });
})();
`;

const escapar = texto => texto.replace(/[&"<]/g, c => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;' })[c]);
const urlEjecutor = typeof document === 'undefined' ? null : document.currentScript?.src;
const urlsHilos = new WeakMap();
const motores = {
  php: { nombre: 'PHP' },
  python: { nombre: 'Python' }
};
const MAX_CARGA_MS = 90000;

function informarMotor(motor, alProgreso) {
  try { alProgreso?.('Preparando ' + motor.nombre + '…'); } catch { /* El estado visual no controla el hilo. */ }
}

function precargar(lang) {
  const motor = motores[lang];
  motor.precargando ??= ejecutarInterno({ lang }, true).finally(() => { motor.precargando = null; });
  return motor.precargando.then(resultado => resultado.errores.length === 0);
}

function crearHilo(lang) {
  if (typeof module !== 'undefined' && module.exports) {
    const { Worker } = require('node:worker_threads');
    return new Worker(require.resolve('./trabajador-web.js'), { workerData: { lang } });
  }
  const directorio = new URL(lang + '/', urlEjecutor || document.baseURI).href;
  const trabajador = new URL('trabajador-web.js', urlEjecutor || document.baseURI).href;
  // Un Worker blob hereda la CSP de la página.
  const variable = lang === 'php' ? 'dojoDirectorioPHP' : 'dojoDirectorioPython';
  const inicializar = 'self.' + variable + ' = ' + JSON.stringify(directorio) + '; ';
  // Pyodide requiere un Worker de módulo. Conserva los mensajes durante el import inicial.
  const fuente = inicializar + (lang === 'python'
    ? 'const pendientes = []; self.onmessage = e => pendientes.push(e); await import(' +
      JSON.stringify(trabajador) + '); for (const e of pendientes) self.onmessage(e);'
    : 'importScripts(' + JSON.stringify(trabajador) + ');');
  const url = URL.createObjectURL(new Blob([fuente], { type: 'text/javascript' }));
  try {
    const hilo = new Worker(url, { type: lang === 'python' ? 'module' : 'classic' });
    urlsHilos.set(hilo, url);
    return hilo;
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}
const inicio = (datos, permisos = '') =>
  '<!doctype html><meta charset="utf-8">' +
  '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; base-uri \'none\'; form-action \'none\'; ' +
  permisos + '">' +
  '<script data-dojo="' + escapar(JSON.stringify(datos)) + '">' + ARRANQUE + '</script>';

function errorJS(mensaje, linea, fase, archivo) {
  let texto = String(mensaje).replace(/^Uncaught\s+/, '');
  let tipo = fase || (/^SyntaxError:/.test(texto) ? 'sintaxis' : 'ejecucion');
  if ((tipo === 'sintaxis' && /Cannot use import statement outside a module|Unexpected token ['"]export['"]|import\.meta outside a module/i.test(texto)) ||
      (tipo === 'ejecucion' && /TypeError:.*dynamic import callback|TypeError: Failed to fetch dynamically imported module/i.test(texto))) {
    tipo = 'limitacion';
    texto = 'El Dojo ejecuta scripts clásicos. Los módulos JavaScript todavía están fuera de este modo.';
  } else if (tipo === 'interno') {
    texto = 'El Dojo no pudo preparar JavaScript. ' + texto;
  } else if (/ReferenceError:.*is not defined/.test(texto)) {
    texto = 'Nombre no definido. Comprueba cómo lo escribiste y si lo declaraste antes. ' + texto;
  } else if (/TypeError:.*is not a function/.test(texto)) {
    texto = 'El valor que intentas llamar no es una función. ' + texto;
  } else if (tipo === 'sintaxis') {
    texto = 'Error de sintaxis. Revisa los signos y las palabras de esa línea. ' + texto;
  } else if (/TypeError:/.test(texto)) {
    texto = 'La operación no es válida para ese valor. ' + texto;
  }
  return { ...(linea > 0 ? { linea } : {}), ...(archivo ? { archivo } : {}), mensaje: texto, tipo };
}

function ejecutar(opciones) {
  const motor = Object.hasOwn(motores, opciones.lang) ? motores[opciones.lang] : undefined;
  if (motor?.precargando) {
    const inicioMs = Date.now();
    informarMotor(motor, opciones.alProgreso);
    return motor.precargando.then(resultado => resultado.errores.length
      ? { ...resultado, ms: Date.now() - inicioMs }
      : ejecutarInterno({ ...opciones, alProgreso: undefined }, false, inicioMs));
  }
  return ejecutarInterno(opciones);
}

function ejecutarInterno({ lang, codigo, entradas = [], archivos = {}, entrada, get = {}, post = {},
  limiteMs = 5000, alProgreso }, soloPreparar = false, inicioMs = Date.now()) {
  const motor = Object.hasOwn(motores, lang) ? motores[lang] : undefined;
  const errorCarga = motor && (lang === 'php' ? 'El Dojo no pudo preparar PHP.' :
    'No se pudo preparar ' + motor.nombre + '. La primera vez necesitas conexión a internet.');
  const entradaProyecto = motor && typeof entrada === 'string' && Object.hasOwn(archivos, entrada)
    ? entrada : undefined;
  const archivoJS = lang === 'js' && typeof entrada === 'string' && Object.hasOwn(archivos, entrada)
    ? String(archivos[entrada]) : undefined;
  const codigoJS = lang === 'js' ? String(codigo ?? archivoJS ?? '') : undefined;
  const entradaJS = archivoJS !== undefined && archivoJS === codigoJS ? entrada : undefined;
  return new Promise(resolve => {
    let salida = '';
    let cerrar = () => {};
    let terminado = false;
    let jsIniciado = typeof module !== 'undefined' && !!module.exports;
    const fin = (errores = [], cortado = false) => {
      if (terminado) return;
      terminado = true;
      clearTimeout(reloj);
      cerrar();
      const resultado = { salida, errores, ms: Date.now() - inicioMs, cortado };
      if (lang === 'php' && /^\s*<(?:!doctype\s+html|[a-z][\w-]*(?:\s|\/?>))/i.test(salida)) {
        const rutaHTML = entradaProyecto ?? 'index.html';
        resultado.html = vistaPrevia({ archivos: { ...archivos, [rutaHTML]: salida }, entrada: rutaHTML });
      }
      resolve(resultado);
    };
    const cortar = () => {
      if (lang === 'js' && !jsIniciado) return fin([{ mensaje: 'El Dojo no pudo iniciar el Worker de JavaScript.', tipo: 'interno' }]);
      return fin([{ mensaje: 'Se agotó el tiempo de ejecución.', ...(lang !== 'python' ? { tipo: 'recursos' } : {}) }], true);
    };
    let reloj = motor ? undefined : setTimeout(cortar, limiteMs);
    if (lang !== 'js' && !motor) {
      fin([{ mensaje: 'Lenguaje desconocido.' }]);
      return;
    }
    const recibir = ({ tipo, valor }) => {
      if (tipo === 'salida') salida = (salida + valor).slice(0, 65536);
      if (tipo === 'fin') fin();
      if (tipo === 'error') fin([errorJS(valor.mensaje, valor.linea, valor.fase, entradaJS)]);
    };
    try {
      if (motor) {
        informarMotor(motor, alProgreso);
        const hilo = motor.disponible || crearHilo(lang);
        motor.disponible = null;
        let reutilizar = false;
        let preparando = true;
        const mensaje = ({ data }) => {
          if (data.tipo === 'listo') {
            clearTimeout(reloj);
            preparando = false;
            if (soloPreparar) {
              reutilizar = true;
              return fin();
            }
            reloj = setTimeout(cortar, limiteMs);
            try {
              hilo.postMessage({ codigo: String(codigo), entradas: entradas.map(String), archivos,
                entrada: entradaProyecto, get, post });
            } catch (error) { fallo(error); }
          } else if (data.tipo === 'fin') {
            reutilizar = lang === 'php';
            fin(data.valor);
          } else if (data.tipo === 'fallo') {
            fallo(data.valor);
          } else recibir(data);
        };
        const fallo = error => fin([{ mensaje: (preparando ? errorCarga : 'No se pudo ejecutar ' + motor.nombre + '.') +
          ' ' + (error.message || error), ...(lang === 'php' ? { tipo: 'interno' } : {}) }]);
        const falloMensaje = () => fallo('No se pudo leer la respuesta del hilo.');
        const falloSalida = () => fallo('El hilo terminó sin devolver un resultado.');
        const esNode = typeof hilo.on === 'function';
        const mensajeNode = data => mensaje({ data });
        cerrar = () => {
          if (esNode) {
            hilo.off('message', mensajeNode);
            hilo.off('error', fallo);
            hilo.off('messageerror', falloMensaje);
            hilo.off('exit', falloSalida);
          } else {
            hilo.onmessage = hilo.onerror = hilo.onmessageerror = null;
            const url = urlsHilos.get(hilo);
            if (url) {
              URL.revokeObjectURL(url);
              urlsHilos.delete(hilo);
            }
          }
          if (reutilizar && !motor.disponible) {
            motor.disponible = hilo;
            if (esNode) hilo.unref();
          } else void hilo.terminate();
        };
        if (esNode) {
          hilo.ref();
          hilo.on('message', mensajeNode);
          hilo.on('error', fallo);
          hilo.on('messageerror', falloMensaje);
          hilo.on('exit', falloSalida);
        } else {
          hilo.onmessage = mensaje;
          hilo.onerror = fallo;
          hilo.onmessageerror = falloMensaje;
        }
        reloj = setTimeout(() => fallo('Se agotó el tiempo de carga.'), MAX_CARGA_MS);
        hilo.postMessage({ tipo: 'preparar' });
        return;
      }
      if (typeof module !== 'undefined' && module.exports) {
        const { Worker } = require('node:worker_threads');
        const hilo = new Worker(require.resolve('./trabajador-web.js'), {
          workerData: { codigo: codigoJS, entradas: entradas.map(String) }
        });
        cerrar = () => { void hilo.terminate(); };
        hilo.on('message', recibir);
        hilo.on('error', error => fin([{ mensaje: error.message, tipo: 'interno' }]));
        hilo.on('exit', () => fin([{ mensaje: 'El hilo terminó sin devolver un resultado.', tipo: 'interno' }]));
        return;
      }
      const canal = crypto.randomUUID();
      const iframe = document.createElement('iframe');
      iframe.hidden = true;
      iframe.setAttribute('sandbox', 'allow-scripts');
      let retiro;
      const retirar = () => {
        clearTimeout(retiro);
        raiz.removeEventListener('message', escuchar);
        iframe.remove();
      };
      const escuchar = evento => {
        if (evento.source !== iframe.contentWindow || evento.data?.canal !== canal) return;
        if (evento.data.tipo === 'cerrado') return retirar();
        if (terminado) return;
        if (evento.data.tipo === 'listo') {
          jsIniciado = true;
          iframe.contentWindow.postMessage({ canal, fuente }, '*');
          return;
        }
        if (evento.data.tipo === 'error' && evento.data.valor.linea) {
          evento.data.valor.linea -= raiz.TrabajadorWeb.lineas;
        }
        recibir(evento.data);
      };
      const fuente = raiz.TrabajadorWeb.fuente(codigoJS, entradas.map(String));
      cerrar = () => {
        if (!iframe.contentWindow) return retirar();
        iframe.contentWindow.postMessage({ canal, cerrar: true }, '*');
        retiro = setTimeout(retirar, 100);
      };
      raiz.addEventListener('message', escuchar);
      iframe.srcdoc = inicio({ canal, modo: 'js' }, "script-src " + permisoArranque() + "; worker-src blob:");
      document.body.append(iframe);
    } catch (error) {
      fin([{ mensaje: motor ? errorCarga + ' ' + error.message : error.message, ...(lang !== 'python' ? { tipo: 'interno' } : {}) }]);
    }
  });
}

function rutaLocal(desde, enlace) {
  if (!enlace || /^(?:[\w+.-]+:|\/|\\)/.test(enlace)) return undefined;
  const partes = desde.split('/').slice(0, -1);
  for (const parte of enlace.split(/[?#]/, 1)[0].split('/')) {
    if (parte === '..') {
      if (!partes.length) return undefined;
      partes.pop();
    } else if (parte && parte !== '.') partes.push(parte);
  }
  return partes.join('/');
}
function archivoLocal(desde, enlace, archivos) {
  const ruta = rutaLocal(desde, enlace);
  return ruta !== undefined && Object.hasOwn(archivos, ruta) ? String(archivos[ruta]) : undefined;
}

function atributo(etiqueta, nombre) {
  const atributos = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  for (const [, clave, doble, simple, suelto] of etiqueta.matchAll(atributos)) {
    if (clave.toLowerCase() === nombre) return doble ?? simple ?? suelto ?? '';
  }
}

function vistaPrevia({ archivos, entrada = 'index.html' }) {
  const scripts = [], ubicaciones = [], avisos = [];
  const html = Object.hasOwn(archivos, entrada) ? String(archivos[entrada]) : '';
  const etiquetas = /<!--[\s\S]*?(?:-->|$)|<([a-z][^\s/>]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/gi;
  let cuerpo = '';
  let pos = 0;
  for (let token; (token = etiquetas.exec(html));) {
    const [etiqueta, tipo, atributos] = token;
    const nombre = tipo?.toLowerCase();
    cuerpo += html.slice(pos, token.index);
    if (['script', 'style', 'textarea', 'title'].includes(nombre)) {
      const cierre = new RegExp('</' + nombre + '\\s*>', 'gi');
      cierre.lastIndex = etiquetas.lastIndex;
      const final = cierre.exec(html);
      const contenido = html.slice(etiquetas.lastIndex, final?.index ?? html.length);
      etiquetas.lastIndex = final ? cierre.lastIndex : html.length;
      if (nombre === 'script') {
        const clase = atributo(atributos, 'type')?.toLowerCase();
        const src = atributo(atributos, 'src');
        if (!clase || clase === 'text/javascript' || clase === 'application/javascript') {
          const codigo = src === undefined ? contenido : archivoLocal(entrada, src, archivos);
          if (codigo !== undefined) {
            scripts.push(codigo);
            ubicaciones.push(src === undefined
              ? { archivo: entrada, linea: html.slice(0, token.index + etiqueta.length).split(/\r\n?|\n/).length }
              : { archivo: rutaLocal(entrada, src), linea: 1 });
          }
        } else if (clase === 'module') {
          avisos.push('La vista previa del Dojo todavía no admite módulos JavaScript.');
        } else if (['application/json', 'application/ld+json', 'text/plain'].includes(clase)) {
          cuerpo += html.slice(token.index, etiquetas.lastIndex);
        }
      } else cuerpo += html.slice(token.index, etiquetas.lastIndex);
    } else if (nombre === 'link') {
      const rel = atributo(atributos, 'rel')?.toLowerCase().split(/\s+/);
      const css = rel?.includes('stylesheet') && archivoLocal(entrada, atributo(atributos, 'href'), archivos);
      if (css !== false && css !== undefined) {
        const media = atributo(atributos, 'media');
        cuerpo += '<style' + (media ? ' media="' + escapar(media) + '"' : '') + '>' +
          css.replace(/<(?=\/style\b)/gi, '\\3c ') + '</style>';
      }
    } else if (nombre !== 'base' && !(nombre === 'meta' && atributo(atributos, 'http-equiv') !== undefined)) {
      cuerpo += etiqueta;
    }
    pos = etiquetas.lastIndex;
  }
  cuerpo += html.slice(pos);
  return inicio({ modo: 'vista', canal: 'dojo-vista-previa', scripts, ubicaciones, avisos }, "script-src blob: " + permisoArranque() + "; style-src 'unsafe-inline'; img-src data:") + cuerpo;
}

// La CSP interior de la vista también debe permitir el arranque fijo.
function permisoArranque() {
  return "'sha256-+F/qHjxh2n09gQbrp5gAGXCIgHkEz1RXIwtBC33ugLQ='";
}

const EjecutorWeb = { ejecutar, vistaPrevia, precargaPHP: () => precargar('php'),
  precargaPython: () => precargar('python') };
if (typeof module !== 'undefined' && module.exports) module.exports = EjecutorWeb;
else raiz.EjecutorWeb = EjecutorWeb;
})(typeof window === 'undefined' ? globalThis : window);
