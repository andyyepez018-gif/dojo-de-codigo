// Banco de ascensos, contratos ejecutables y pruebas de regresión.
'use strict';

const assert = require('node:assert/strict');
const vm = require('node:vm');
const M = require('../motor.js');
globalThis.Motor = M;
const A = require('../avanzado.js');
const D = require('../contenido.js');
const E = require('../escribir.js');
const Estudio = require('../estudio.js');
const Web = require('../ejecutor-web.js');

let bien = 0, mal = 0;
function falla(nombre, error) {
  mal++;
  if (mal <= 24) console.error('✗ ' + nombre + ': ' + error.message);
}
function prueba(nombre, fn) {
  try { fn(); bien++; } catch (error) { falla(nombre, error); }
}
async function pruebaAsync(nombre, fn) {
  try { await fn(); bien++; } catch (error) { falla(nombre, error); }
}

function js({ codigo, archivos = {}, entrada, entradas = [] }) {
  const cola = entradas.slice();
  let salida = '';
  const contexto = vm.createContext({
    prompt: () => cola.length ? cola.shift() : null,
    console: { log: (...xs) => { salida += xs.map(String).join(' ') + '\n'; } }
  });
  try {
    for (const [nombre, fuente] of Object.entries(archivos)) {
      if (nombre !== entrada) vm.runInContext(fuente, contexto, { filename:nombre, timeout:1500 });
    }
    if (codigo !== undefined || entrada) vm.runInContext(codigo ?? archivos[entrada], contexto, { filename:entrada, timeout:1500 });
    return { salida, errores:[], cortado:false };
  } catch (error) {
    return { salida, errores:[{ mensaje:error.message }], cortado:error.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT' };
  }
}
const ejecutar = o => o.lang === 'js' ? js(o) : Web.ejecutar({ ...o, limiteMs:12000 });
function pasa(r) {
  assert.equal(r.cortado, false);
  assert.deepEqual(r.errores, []);
  assert.equal(r.salida.trim(), 'PRUEBAS_OK');
}
const nombres = new Set();

for (const rango of [6,7,11,12,13]) prueba('banco de rango ' + rango, () => {
  const comps = A.porCompetencia(rango);
  const items = A.itemsDeRango(rango);
  assert.ok(comps.length > 0 && items.length > 0);
  for (const c of comps) {
    assert.ok(!nombres.has(c.id));
    nombres.add(c.id);
    for (const [lang,id] of Object.entries(c.capitulos)) assert.ok(Estudio.guias[lang].capitulos.some(cap => cap.id === id), id);
    assert.ok(items.some(x => x.competencia === c.id || x.competencias?.includes(c.id)));
    if (rango < 8) assert.ok(A.tareas.filter(t => t.competencia === c.id).length >= 4);
  }
});

for (const t of A.tareas) for (const lang of t.langs) {
  prueba(t.id + ' ' + lang, () => {
    assert.deepEqual(t.generaPruebas(54813),t.generaPruebas(54813));
    assert.notDeepEqual(t.generaPruebas(54813),t.generaPruebas(54814));
    const r = E.corrige(t.sol[lang], lang, [...t.pruebas,...t.generaPruebas(54813)], D);
    assert.ok(r.ok, JSON.stringify(r.resultados.filter(x=>!x.ok)).slice(0,500));
  });
  prueba(t.id + ' rechaza vacío, comentario y salida constante ' + lang, () => {
    assert.ok(!E.corrige('', lang, t.pruebas, D).ok);
    assert.ok(!E.corrige(lang === 'py' ? '# Escribe aquí' : '// Escribe aquí', lang, t.pruebas, D).ok);
    const fijo = JSON.stringify(t.pruebas[0].salida);
    assert.ok(!E.corrige(lang === 'py' ? `print(${fijo})` : `cout << ${fijo};`, lang, t.pruebas, D).ok);
  });
}

for (const lectura of A.lectura) for (const lang of lectura.langs) for (let semilla = 0; semilla < 200; semilla++) {
  prueba(lectura.id + ' ' + lang + ' semilla ' + semilla, () => {
    const resultado = A.pregunta(lectura.id, lang, semilla, M);
    const { codigo, entradas, opciones, correcta } = resultado;
    assert.deepEqual(resultado, A.pregunta(lectura.id, lang, semilla, M));
    const real = M.correr(codigo, lang, entradas);
    assert.ok(!real.error, real.error?.message);
    assert.equal(opciones[correcta], real.salida);
    assert.equal(opciones.length, 4);
    assert.equal(new Set(opciones.map(v=>v.trim())).size, 4);
  });
}
for (const l of A.lectura) prueba(l.id + ' cambia de programa entre semillas', () => {
  for (const lang of l.langs) {
    const programas = Array.from({ length:200 }, (_,i) => l.generar(i,lang).codigo);
    assert.equal(new Set(programas).size,l.competencia === 'map-pair' ? 2 : 4);
  }
});

for (const pregunta of [...A.cuestionario,...A.revision]) prueba(pregunta.id, () => {
  assert.equal(pregunta.opciones.length, 4);
  assert.equal(new Set(pregunta.opciones).size, 4);
  assert.ok(pregunta.opciones[pregunta.correcta]);
  assert.ok(pregunta.explica.length > 30);
});

for (const t of A.algoritmos) for (const lang of t.langs) for (const [i,p] of t.pruebas.entries()) {
  prueba(t.id + ' ' + lang + ' caso ' + (i+1), () => {
    const r = lang === 'js' ? js({codigo:t.sol.js,entradas:p.entradas}) : M.correr(t.sol[lang],lang,p.entradas);
    assert.ok(!r.error, r.error?.message);
    assert.ok(!r.errores?.length, r.errores?.[0]?.mensaje);
    assert.equal(r.salida.trim(),p.salida.trim());
  });
}

const ingenuas = [
  ['pareja-objetivo','k=int(input())\nr=0\nfor i in range(n):\n    for j in range(i+1,n):\n        if a[i]+a[j]==k:\n            r=1\nprint(r)'],
  ['subarreglos-suma','k=int(input())\nr=0\nfor i in range(n):\n    s=0\n    for j in range(i,n):\n        s+=a[j]\n        if s==k:\n            r+=1\nprint(r)'],
  ['ventana-distinta','r=0\nfor i in range(n):\n    visto=set()\n    for j in range(i,n):\n        if a[j] in visto:\n            break\n        visto.add(a[j])\n        r=max(r,len(visto))\nprint(r)'],
  ['orden-estable','p=list(range(n))\nfor i in range(1,n):\n    j=i\n    while j>0 and a[p[j-1]]>a[p[j]]:\n        p[j],p[j-1]=p[j-1],p[j]\n        j-=1\nfor i in p:\n    print(i)'],
  ['subsecuencia-creciente','d=[1]*n\nfor i in range(n):\n    for j in range(i):\n        if a[j]<a[i]:\n            d[i]=max(d[i],d[j]+1)\nprint(max(d, default=0))']
];
for (const [id,cuerpo] of ingenuas) prueba('el límite descarta una solución cuadrática de ' + id, () => {
  const t = A.algoritmos.find(a=>a.id===id);
  const codigo = 'n=int(input())\na=[int(x) for x in input().split()]\n' + cuerpo;
  const casos = t.pruebas;
  for (const p of casos.slice(0,-1)) {
    const r = M.correr(codigo,'py',p.entradas);
    assert.ok(!r.error,r.error?.message);
    assert.equal(r.salida.trim(),p.salida.trim());
  }
  assert.match(M.correr(codigo,'py',casos.at(-1).entradas).error?.message ?? '', /300\.000 pasos/);
});

prueba('la recursión exhaustiva sin memoización rebasa la profundidad del motor', () => {
  const t = A.algoritmos.find(a=>a.id==='no-adyacentes');
  const codigo = 'n=int(input())\na=[int(x) for x in input().split()]\ndef busca(i):\n    if i>=n:\n        return 0\n    return max(busca(i+1), a[i]+busca(i+2))\nprint(busca(0))';
  for (const p of t.pruebas.slice(0,-1)) {
    const r = M.correr(codigo,'py',p.entradas);
    assert.ok(!r.error,r.error?.message);
    assert.equal(r.salida.trim(),p.salida.trim());
  }
  assert.match(M.correr(codigo,'py',t.pruebas.at(-1).entradas).error?.message ?? '', /Demasiadas llamadas/);
});

async function principal() {
  prueba('revisión de examen: banco diverso con cuatro opciones únicas', () => {
    const ids = new Set(A.revisionExamen.map(q => q.id));
    assert.equal(ids.size, A.revisionExamen.length);
    assert.ok(ids.size >= 24);
    for (const lang of ['py', 'js', 'php']) {
      const items = A.revisionExamen.filter(x => x.lang === lang);
      assert.ok(items.length >= 8 && items.some(x => x.caso) && items.some(x => !x.caso));
    }
    for (const q of A.revisionExamen) {
      assert.ok(q.codigo && q.pregunta && q.explica);
      assert.equal(q.opciones.length, 4);
      assert.equal(new Set(q.opciones).size, 4);
      assert.ok(Number.isInteger(q.correcta) && q.opciones[q.correcta]);
    }
  });
  for (const q of A.revisionExamen.filter(x => x.caso)) await pruebaAsync(q.id + ': una sola opción revela el fallo', async () => {
    const { esperadas, valores = q.opciones.map(Number), funcion = 'responde' } = q.caso;
    const llamadas = valores.map(v => funcion + '(' + v + ')');
    const instrucciones = {
      py: llamadas.map(x => 'print(int(' + x + '))'),
      js: llamadas.map(x => 'console.log(Number(' + x + '));'),
      php: llamadas.map(x => 'echo (int) ' + x + ', PHP_EOL;')
    };
    const r = await ejecutar({ lang: q.lang === 'py' ? 'python' : q.lang, codigo: [q.codigo, ...instrucciones[q.lang]].join('\n') });
    assert.equal(r.cortado, false);
    assert.deepEqual(r.errores, []);
    const obtenidas = r.salida.trim().split(/\r?\n/).map(Number);
    assert.equal(obtenidas.length, q.opciones.length);
    assert.deepEqual(obtenidas.flatMap((v, i) => v === esperadas[i] ? [] : [i]), [q.correcta]);
  });
  const indicios = {
    'py-sql': [/\+ correo \+/, /se concatena .* parámetro/],
    'py-copia': [/original = etiquetas[\s\S]+original\.append/, /alias modifica la lista recibida/],
    'py-errores': [/except Exception:[\s\S]+return \{\}/, /formato o lectura también se silencian/],
    'js-xss': [/innerHTML = nombre/, /Asignar el valor a textContent/],
    'js-orden': [/\[\.\.\.numeros\]\.sort\(\)/, /Falta un comparador numérico/],
    'js-asincronia': [/repositorio\.guarda\(registro\);\s+return "guardado"/, /No espera la promesa .* ni propaga/],
    'js-nulos': [/return cantidad \|\| 10/, /Un cero válido recibe el valor por defecto/],
    'php-validacion': [/return \(int\) \$consulta\["limite"\]/, /entero no valida el rango/],
    'php-html': [/return "<h1>" \. \$nombre \. "<\/h1>"/, /escapar el texto al construir el HTML/],
    'php-ausencia': [/\$linea\["saldo"\] \?: 50/, /trata el cero como falta de valor/],
    'php-autorizacion': [/return \$repo->busca\(\$id\)/, /comprobar si pertenece al usuario/]
  };
  for (const q of A.revisionExamen.filter(x => !x.caso)) prueba(q.id + ': el comentario identifica el defecto concreto', () => {
    const [codigo, respuesta] = indicios[q.id.replace('revision-examen-', '')];
    assert.match(q.codigo, codigo);
    assert.deepEqual(q.opciones.flatMap((x, i) => respuesta.test(x) ? [i] : []), [q.correcta]);
  });
  for (const p of A.mantenimiento) {
    const corre = async archivos => (await A.corrigeMantenimiento(p,archivos,ejecutar)).resultado;
    await pruebaAsync(p.id + ' corregido', async()=>pasa(await corre(p.solucion)));
    await pruebaAsync(p.id + ' original falla', async()=>{
      const r = await corre(p.archivos);
      assert.equal(r.cortado,false);
      assert.ok(r.errores.length > 0 && !r.salida.includes('PRUEBAS_OK'), JSON.stringify(r));
    });
    for (const f of p.fallos) await pruebaAsync(p.id + ' detecta aisladamente ' + f.archivo, async()=>{
      const archivos = { ...p.solucion, [f.archivo]:p.solucion[f.archivo].replace(f.correcto,f.defectuoso) };
      const r = await corre(archivos);
      assert.equal(r.cortado,false);
      assert.ok(r.errores.length > 0 && !r.salida.includes('PRUEBAS_OK'), JSON.stringify(r));
    });
  }

  for (const t of A.escribirPruebas) {
    await pruebaAsync(t.id + ' acepta correcto y detecta cada mutante', async()=>{
      const r = await A.corrigePruebas(t,t.solucion[t.entrada],ejecutar);
      pasa(r.original);
      assert.equal(r.mutantes.length,3);
      assert.ok(r.ok && r.mutantes.every(m=>m.detectado));
    });
    await pruebaAsync(t.id + ' rechaza una suite que siempre pasa', async()=>{
      assert.equal((await A.corrigePruebas(t,'console.log("PRUEBAS_OK")',ejecutar)).ok,false);
    });
  }

  for (const t of A.refactorizacion) await pruebaAsync(t.id + ' conducta y estructura', async()=>{
    const corregida = await A.corrigeRefactor(t,t.solucion,ejecutar);
    pasa(corregida.resultado);
    assert.ok(corregida.ok);
    pasa(js({ archivos:t.archivos,codigo:t.pruebas.codigo }));
    assert.equal((await A.corrigeRefactor(t,t.archivos,ejecutar)).ok,false);
  });

  for (const d of A.diseno) {
    prueba(d.id + ' pruebas aisladas en cada módulo base', ()=>{
      for (const p of d.pruebas.unitarias) pasa(js({ archivos:{[p.archivo]:d.solucion[p.archivo]}, codigo:p.codigo }));
    });
    await pruebaAsync(d.id + ' aceptación, inyección y rechazo del esqueleto', async()=>{
      const r = await A.corrigeDiseno(d,d.solucion,ejecutar);
      pasa(r.resultado);
      pasa(r.colaboracion);
      assert.ok(r.ok);
      assert.equal((await A.corrigeDiseno(d,d.archivos,ejecutar)).ok,false);
    });
  }
  const biblioteca = A.diseno.find(d=>d.id==='biblioteca');
  await pruebaAsync('biblioteca rechaza un servicio que duplica la regla del dominio', async()=>{
    const archivos = { ...biblioteca.solucion, 'servicio.js':biblioteca.solucion['servicio.js']
      .replace('diasPermitidos(tipo)', '(tipo==="profesor" ? 14 : tipo==="alumno" ? 7 : 0)') };
    const r = await A.corrigeDiseno(biblioteca,archivos,ejecutar);
    assert.ok(r.unitarias.every(u=>u.ok));
    pasa(r.resultado);
    assert.match(r.colaboracion.errores[0]?.mensaje ?? '', /debe usar el dominio/);
    assert.equal(r.ok,false);
  });

  const p = A.integracion;
  const html = p.solucion[p.entrada];
  prueba(p.id + ' formulario accesible y script correctos', ()=>{
    for (const campo of p.pruebas.interfaz.campos) {
      assert.ok(html.includes('for="' + campo + '"'));
      assert.ok(html.includes('name="' + campo + '"'));
    }
    assert.match(html,/role="status"/);
    assert.match(html,/script src="cliente\.js" defer/);
  });
  const { ['index.html']:_, ['cliente.js']:cliente, ...fuentes } = p.solucion;
  async function api(post) {
    const r = await ejecutar({ lang:'php', archivos:{ ...fuentes,
      'aceptacion.php':"<?php ob_start(); require __DIR__.'/api.php'; $s=ob_get_clean(); echo json_encode([http_response_code(),json_decode($s,true)]);" },
      entrada:'aceptacion.php',post });
    assert.deepEqual(r.errores,[]);
    assert.equal(r.cortado,false);
    return JSON.parse(r.salida);
  }
  for (const [i,c] of p.pruebas.api.entries()) {
    await pruebaAsync(p.id + ' API caso ' + (i+1), async()=>assert.deepEqual(await api(c.post),[c.estado,c.json]));
  }
  await pruebaAsync(p.id + ' formulario conectado a la API PHP y recuperación de red',async()=>{
    let procesa;
    const formulario = { addEventListener(evento,fn){ assert.equal(evento,'submit');procesa = fn; } };
    const mensaje = { textContent:'' };
    let redCaida = false;
    const enviar = async (url,op) => {
      assert.equal(url,'api.php');
      assert.equal(op.method,'POST');
      if (redCaida) throw new Error('red caída');
      const [_,datos] = await api(op.body.campos);
      return { json:async()=>datos };
    };
    const contexto = vm.createContext({
      document:{ querySelector:s=>({ '#solicitud':formulario, '#resultado':mensaje })[s] },
      FormData:class { constructor(f){ this.campos=f.valores; } }, fetch:enviar
    });
    vm.runInContext(cliente,contexto,{timeout:1000});
    formulario.valores = {producto:'papel',cantidad:'4'};
    await procesa({preventDefault(){}});
    assert.equal(mensaje.textContent,'Disponible. Restan 8');
    formulario.valores = {producto:'papel',cantidad:'40'};
    await procesa({preventDefault(){}});
    assert.equal(mensaje.textContent,'Solicitud rechazada: stock');
    redCaida = true;
    await procesa({preventDefault(){}});
    assert.equal(mensaje.textContent,'No se pudo consultar el inventario.');
  });
}

principal().catch(e=>falla('pruebas',e)).finally(()=>{
  console.log(`${bien} bien, ${mal} mal`);
  process.exit(mal ? 1 : 0);
});

