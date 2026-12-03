/* Banco de dominio para los ascensos. Los programas de referencia y las pruebas
   se ejecutan mediante los mismos contratos que usa el laboratorio. */
(function (raiz) {
'use strict';

const ambos = ['py', 'cpp'];
const competencias = [
  ['diccionarios', 6, 'Diccionarios', 'Agrupa y consulta datos por clave sin perder ocurrencias.', 'diccionarios', 'map-pair'],
  ['tuplas-conjuntos', 6, 'Tuplas y conjuntos', 'Distingue registros ordenados de colecciones de elementos únicos.', 'tuplas-conjuntos', 'map-pair'],
  ['excepciones', 6, 'Validación y excepciones', 'Separa las entradas válidas de las inválidas y procesa el resto.', 'excepciones'],
  ['funciones-avanzadas', 6, 'Funciones avanzadas', 'Descompone un cálculo en funciones que reciben opciones y criterios.', 'funciones-avanzadas', 'vector-algoritmos'],
  ['struct', 6, 'Registros', 'Modela y consulta datos compuestos con campos independientes.', 'clases', 'struct'],
  ['punteros', 6, 'Referencias y punteros', 'Razona sobre identidad, alias y actualización indirecta.', 'clases', 'punteros'],
  ['vector-algoritmos', 6, 'Vectores y algoritmos', 'Ordena colecciones con criterios y aplica límites de rango.', 'orden-superior', 'vector-algoritmos'],
  ['clases', 7, 'Clases y objetos', 'Mantiene estados independientes mediante instancias y métodos.', 'clases', 'encapsulacion'],
  ['herencia', 7, 'Herencia y especialización', 'Especializa operaciones y conserva el comportamiento compartido.', 'herencia', 'encapsulacion'],
  ['constructores', 7, 'Encapsulación y constructores', 'Establece invariantes al construir y actualizar un objeto.', 'clases', 'constructores'],
  ['map-pair', 7, 'Map y pair', 'Combina y recorre datos compuestos por clave con un orden explícito.', 'diccionarios', 'map-pair'],
  ['recursion', 7, 'Recursión', 'Formula un caso base y demuestra que cada llamada reduce el problema.', 'funciones-avanzadas', 'recursion'],
  ['algoritmos-clasicos', 7, 'Algoritmos clásicos', 'Elige y aplica una búsqueda de frontera sobre datos ordenados.', 'algoritmos', 'vector-algoritmos'],
  ['depuracion', 11, 'Depuración', 'Aísla defectos reproducibles y corrige sus causas sin romper el contrato.'],
  ['pruebas', 11, 'Pruebas unitarias', 'Escribe pruebas que aceptan la implementación correcta y detectan defectos distintos.'],
  ['refactorizacion', 11, 'Refactorización', 'Reduce duplicación y conserva el comportamiento que observan los clientes.'],
  ['revision', 11, 'Revisión de código', 'Relaciona cada hallazgo con un caso reproducible y verifica su corrección.'],
  ['diseno-modular', 12, 'Diseño modular', 'Divide una especificación en módulos que se pueden probar por separado.'],
  ['modelado', 12, 'Modelado de datos', 'Representa identidades, restricciones y transiciones del dominio.'],
  ['interfaces', 12, 'Interfaces y responsabilidades', 'Define contratos públicos y dirige las dependencias entre capas.'],
  ['decisiones', 12, 'Evaluación de alternativas', 'Justifica una decisión con restricciones, costes y consecuencias medibles.'],
  ['complejidad', 13, 'Algoritmos y complejidad', 'Selecciona estructuras y algoritmos que cumplen límites exigentes.'],
  ['integracion-fullstack', 13, 'Integración full-stack', 'Integra interfaz, API y reglas del dominio mediante un contrato verificable.']
].map(([id, rango, titulo, sabe, py, cpp]) => ({ id, rango, titulo, sabe, capitulos: { ...(py && { py }), ...(cpp && { cpp }) } }));

const caso = (entradas, salida) => ({ entradas: entradas.map(String), salida: String(salida) });
const cpp = (cuerpo, cabecera = '') => `#include <iostream>
#include <string>
#include <vector>
#include <map>
#include <algorithm>
#include <utility>
using namespace std;
${cabecera}
int main() {
${cuerpo}
}`;
const leerPy = 'n = int(input())\na = [int(x) for x in input().split()]\n';
const leerCpp = 'int n; cin >> n; vector<int> a(n); for (int i=0; i<n; i++) cin >> a[i];\n';
const leerJs = 'const n = Number(prompt());\nconst a = prompt().trim().split(/\\s+/).filter(Boolean).map(Number);\n';
const enLista = 'Lee n y en la segunda línea n enteros separados por espacios (línea vacía si n es 0). ';
const listas = [[], [5], [3, -2, 3, 0, 5, -2], [8, 8, 8, 1], [-9, -1, 4, 2, 6, 3]];
const listaCaso = (a, salida, extras = []) => caso([a.length, a.join(' '), ...extras], salida);
const tareas = [];

function familia(id, consigna, variantes, construye, datos = listas) {
  for (const [indice, [objetivo, esperado]] of variantes.entries()) {
    const programa = construye(indice);
    const generaPruebas = semilla => {
      const r = azar(semilla ^ Math.imul(indice + 1, 0x9e3779b9));
      return [2, 2, 4, 4, 6, 6, 10, 10].map(n => {
        const a = Array.from({ length:n }, () => r(31) - 15);
        return listaCaso(a, esperado(a));
      });
    };
    tareas.push({ id: id + '-' + (indice + 1), competencia: id, langs: ambos,
      enunciado: consigna + objetivo, pruebas: [...datos.map(a => listaCaso(a, esperado(a))), ...generaPruebas(72)],
      generaPruebas, sol: programa });
  }
}
const frecuencias = a => {
  const f = new Map();
  for (const x of a) f.set(x, (f.get(x) ?? 0) + 1);
  return [...f];
};
const suma = a => a.reduce((s, x) => s + x, 0);
const cuenta = (a, f) => a.filter(f).length;

familia('diccionarios', enLista + 'Construye un contador por valor. ', [
  ['Muestra cuántas claves distintas hay.', a => frecuencias(a).length],
  ['Muestra cuántas claves aparecen una sola vez.', a => cuenta(frecuencias(a), p => p[1] === 1)],
  ['Muestra la mayor frecuencia, o 0 si no hay datos.', a => Math.max(0, ...frecuencias(a).map(p => p[1]))],
  ['Muestra cuántas apariciones corresponden a valores que se repiten.', a => suma(frecuencias(a).filter(p => p[1] > 1).map(p => p[1]))]
], i => ({
  py: leerPy + 'f = {}\nfor x in a:\n    f[x] = f.get(x, 0) + 1\n' + [
    'print(len(f))', 'print(sum([1 for v in f.values() if v == 1]))',
    'print(max(f.values(), default=0))', 'print(sum([v for v in f.values() if v > 1]))'][i],
  cpp: cpp(leerCpp + 'map<int,int> f; for (int x : a) f[x]++; int r=0;\n' + [
    'r=f.size();', 'for (const auto& kv : f) if (kv.second==1) r++;',
    'for (const auto& kv : f) if (kv.second>r) r=kv.second;',
    'for (const auto& kv : f) if (kv.second>1) r+=kv.second;'][i] + '\ncout << r;')
}));

const bloques = a => [new Set(a.filter((_, i) => i % 2 === 0)), new Set(a.filter((_, i) => i % 2 === 1))];
familia('tuplas-conjuntos', enLista + 'Separa los valores de posiciones pares e impares (desde 0) en dos conjuntos. ', [
  ['Muestra el tamaño de la unión.', a => new Set(a).size],
  ['Muestra cuántos valores están en ambos conjuntos.', a => { const [p, q] = bloques(a); return cuenta([...p], x => q.has(x)); }],
  ['Muestra cuántos valores aparecen exclusivamente en posiciones pares.', a => { const [p, q] = bloques(a); return cuenta([...p], x => !q.has(x)); }],
  ['Muestra cuántos valores aparecen en exactamente uno de los conjuntos.', a => { const [p, q] = bloques(a); return cuenta([...p], x => !q.has(x)) + cuenta([...q], x => !p.has(x)); }]
], i => ({
  py: leerPy + 'pares, impares = set(a[::2]), set(a[1::2])\nprint(len(' + ['pares | impares', 'pares & impares', 'pares - impares', 'pares ^ impares'][i] + '))',
  cpp: cpp(leerCpp + 'map<int,int> m;\nfor(int j=0;j<n;j++){ int lado=j%2+1; if(m[a[j]]==0) m[a[j]]=lado; else if(m[a[j]]!=lado) m[a[j]]=3; }\nint r=0;\n' +
    'for (const auto& e : m) if (' + ['e.second>0', 'e.second==3',
      'e.second==1', 'e.second!=3'][i] + ') r++;\ncout<<r;')
}));

familia('excepciones', enLista + 'Un dato válido está entre 0 y 100, inclusive. En Python usa una excepción de validación. En C++ usa un resultado explícito de validación. ', [
  ['Muestra la cantidad válida.', a => cuenta(a, x => x >= 0 && x <= 100)],
  ['Muestra la cantidad rechazada.', a => cuenta(a, x => x < 0 || x > 100)],
  ['Suma los datos válidos.', a => suma(a.filter(x => x >= 0 && x <= 100))],
  ['Muestra el máximo válido, o -1 si no hay.', a => Math.max(-1, ...a.filter(x => x >= 0 && x <= 100))]
], i => ({
  py: leerPy + 'def valida(x):\n    if not 0 <= x <= 100:\n        raise ValueError("fuera de rango")\n    return x\nbuenos = []\nmalos = 0\nfor x in a:\n    try:\n        buenos.append(valida(x))\n    except ValueError:\n        malos += 1\nprint(' +
    ['len(buenos)', 'malos', 'sum(buenos)', 'max(buenos, default=-1)'][i] + ')',
  cpp: cpp(leerCpp + 'int buenos=0, malos=0, total=0, mayor=-1;\nfor (int x:a) { if(!valida(x)){ malos++; continue; } buenos++; total+=x; if(x>mayor) mayor=x; }\ncout<<' +
    ['buenos', 'malos', 'total', 'mayor'][i] + ';', 'bool valida(int x) { return x>=0 && x<=100; }')
}), [...listas, [-4, -1, 101], [0, 100, 101, -1]]);

const affine = 'def transforma(x, m=1, b=0):\n    return m*x+b\n';
const affineCpp = 'int transforma(int x,int m,int b) { return m*x+b; }';
familia('funciones-avanzadas', enLista + 'Escribe transforma(x, m, b) para calcular m*x+b. En Python define m=1 y b=0 por defecto. ', [
  ['Duplica cada valor y muestra la suma transformada.', a=>suma(a.map(x=>2*x))],
  ['Añade 3 a cada valor y cuenta cuántos resultados son estrictamente positivos.', a=>cuenta(a,x=>x+3>0)],
  ['Aplica m=-1, b=2. Muestra el resultado mayor o 0 para vacío.', a=>a.length ? Math.max(...a.map(x=>2-x)) : 0],
  ['Usa m=2, b=-1 para las posiciones pares y conserva las impares. Muestra la suma.', a=>suma(a.map((x,i)=>i%2 ? x : 2*x-1))]
], i => ({
  py: leerPy + affine + [
    'print(sum([transforma(x, m=2) for x in a]))',
    'print(sum([1 for x in a if transforma(x, b=3)>0]))',
    'print(max([transforma(x, b=2, m=-1) for x in a], default=0))',
    'print(sum([transforma(x, m=2, b=-1) if j%2==0 else transforma(x) for j,x in enumerate(a)]))'
  ][i],
  cpp: cpp(leerCpp + 'int r=0;' + [
    'for(int x:a) r+=transforma(x,2,0);',
    'for(int x:a) if(transforma(x,1,3)>0) r++;',
    'if(n){r=transforma(a[0],-1,2);for(int x:a)r=max(r,transforma(x,-1,2));}',
    'for(int j=0;j<n;j++)r+=j%2==0 ? transforma(a[j],2,-1) : transforma(a[j],1,0);'
  ][i] + 'cout<<r;', affineCpp)
}));

const puntos = a => a.map((x, i) => ({ x, y: i + 1 }));
familia('struct', enLista + 'Crea un registro por dato con campos x (su valor) e y (su posición desde 1). Usa struct en C++ y una clase en Python. ', [
  ['Suma los campos y de los registros de x positivo.', a => suma(puntos(a).filter(p => p.x > 0).map(p => p.y))],
  ['Suma x*y de todos los registros.', a => suma(puntos(a).map(p => p.x * p.y))],
  ['Cuenta cuántos registros tienen x menor que y.', a => cuenta(puntos(a), p => p.x < p.y)],
  ['Si hay registros, muestra y del primero con máximo x. En vacío muestra 0.', a => a.length ? a.indexOf(Math.max(...a)) + 1 : 0]
], i => ({
  py: leerPy + 'class P:\n    def __init__(self, x, y):\n        self.x = x\n        self.y = y\npuntos = [P(x, j) for j, x in enumerate(a, start=1)]\nprint(' +
    ['sum([p.y for p in puntos if p.x > 0])', 'sum([p.x*p.y for p in puntos])',
      'sum([1 for p in puntos if p.x < p.y])', 'max(puntos, key=lambda p: p.x).y if puntos else 0'][i] + ')',
  cpp: cpp(leerCpp + 'vector<P> puntos; for(int j=0;j<n;j++) puntos.push_back({a[j],j+1}); int r=0;\n' +
    ['for(const P& p:puntos) if(p.x>0) r+=p.y;', 'for(const P& p:puntos) r+=p.x*p.y;',
      'for(const P& p:puntos) if(p.x<p.y) r++;', 'if(n>0) {int mayor=puntos[0].x; r=1; for(const P& p:puntos) if(p.x>mayor){mayor=p.x;r=p.y;} }'][i] +
    '\ncout << r;', 'struct P {int x; int y;};')
}));

const actualizaciones = [
  ['Duplica cada posición.', 'x * 2', (x, i) => x * 2],
  ['Cambia el signo de cada posición.', '-x', (x, i) => -x],
  ['Suma a cada valor su índice desde cero.', 'x + i', (x, i) => x + i],
  ['Sustituye los negativos por cero y conserva los demás.', '(0 if x < 0 else x)', (x, i) => Math.max(0, x)]
];
familia('punteros', enLista + 'Actualiza la colección original desde una función usando un alias. En C++ pasa un puntero a la posición. ', actualizaciones.map(([texto, _, op]) => [
  texto + ' Muestra la suma de la colección actualizada.', a => suma(a.map(op))
]), i => {
  const e = actualizaciones[i][1];
  return {
    py: leerPy + `def cambia(datos, i):\n    x = datos[i]\n    datos[i] = ${e}\nalias = a\nfor i in range(n):\n    cambia(alias, i)\nprint(sum(a))`,
    cpp: cpp(leerCpp + 'int r=0; for(int i=0;i<n;i++){ cambia(&a[i],i); r+=a[i]; } cout<<r;',
      'void cambia(int* p,int i){int x=*p; *p=' + (i === 3 ? '(x<0 ? 0 : x)' : e) + ';}')
  };
});

const ordenAsc = (a,b) => a-b;
const ordenAbs = (a,b) => Math.abs(a)-Math.abs(b) || a-b;
familia('vector-algoritmos', enLista + 'Ordena con un algoritmo de biblioteca. ', [
  ['Muestra la mediana inferior, o 0 para vacío.', a => a.length ? a.slice().sort(ordenAsc)[Math.floor((a.length-1)/2)] : 0],
  ['Muestra la suma de los tres mayores, o de todos si hay menos de tres.', a => suma(a.slice().sort(ordenAsc).slice(-3))],
  ['Ordena por magnitud y luego por valor ascendente. Muestra el primer valor, o 0 para vacío.', a => a.slice().sort(ordenAbs)[0] ?? 0],
  ['Ordena de mayor a menor y muestra la suma de las posiciones pares, desde 0.', a => suma(a.slice().sort((a,b)=>b-a).filter((_,i)=>i%2===0))]
], i => ({
  py: leerPy + 'v = sorted(a' + ['', '', ', key=lambda x: (abs(x), x)', ', reverse=True'][i] + ')\nprint(' +
    ['v[(n-1)//2] if n else 0', 'sum(v[-3:])', 'v[0] if n else 0', 'sum(v[::2])'][i] + ')',
  cpp: cpp(leerCpp + 'std::sort(a.begin(), a.end()' + ['', '', ', [](int x,int y){ if(abs(x)==abs(y)) return x<y; return abs(x)<abs(y); }', ', [](int x,int y){return x>y;}'][i] +
    '); int r=0;\n' + ['if(n) r=a[(n-1)/2];', 'for(int j=max(0,n-3);j<n;j++) r+=a[j];',
      'if(n) r=a[0];', 'for(int j=0;j<n;j+=2) r+=a[j];'][i] + '\ncout<<r;', '#include <cstdlib>')
}));

const procesadores = [
  ['Suma el total de ambas cuentas.', 'p.total() + q.total()', a => suma(a)],
  ['Muestra el saldo mayor.', 'max(p.total(), q.total())', a => Math.max(suma(a.filter((_,i)=>i%2===0)), suma(a.filter((_,i)=>i%2===1)))],
  ['Muestra saldo de la primera menos saldo de la segunda.', 'p.total() - q.total()', a => suma(a.map((x,i)=>i%2===0 ? x : -x))],
  ['Muestra cuántas de las dos cuentas quedaron en cero.', '(p.total() == 0) + (q.total() == 0)', a => Number(suma(a.filter((_,i)=>i%2===0))===0)+Number(suma(a.filter((_,i)=>i%2===1))===0)]
];
familia('clases', enLista + 'Mantén dos objetos Cuenta, inicialmente en 0. Aplica movimientos de índice par a la primera e impar a la segunda. ', procesadores.map(([t,_,f]) => [t,f]), i => ({
  py: leerPy + 'class Cuenta:\n    def __init__(self):\n        self.saldo = 0\n    def mueve(self, x):\n        self.saldo += x\n    def total(self):\n        return self.saldo\np, q = Cuenta(), Cuenta()\nfor i, x in enumerate(a):\n    if i % 2 == 0:\n        p.mueve(x)\n    else:\n        q.mueve(x)\nprint(' + procesadores[i][1] + ')',
  cpp: cpp(leerCpp + 'Cuenta p,q; for(int j=0;j<n;j++){if(j%2==0)p.mueve(a[j]);else q.mueve(a[j]);} cout<<(' + procesadores[i][1] + ');',
    'class Cuenta { int saldo=0; public: void mueve(int x){saldo+=x;} int total() const {return saldo;} };')
}));

const especializaciones = [
  ['Añade un fijo de 3 a cada cálculo.', 'base + 3', 'base+3', x=>2*x+3],
  ['Limita el resultado a un mínimo de 0.', 'max(0, base)', 'max(0,base)', x=>Math.max(0,2*x)],
  ['Añade un premio de 5 solo para x de al menos 4.', 'base + (5 if x >= 4 else 0)', 'base+(x>=4 ? 5 : 0)', x=>2*x+(x>=4 ? 5 : 0)],
  ['Si x es negativo, entrega su magnitud como penalización positiva. En el resto conserva el cálculo.', '-x if x < 0 else base', 'x<0 ? -x : base', x=>x<0 ? -x : 2*x]
];
familia('herencia', enLista + 'Base calcula el doble de x. Especializa ese cálculo con herencia en Python y composición en C++ del Dojo. ',
  especializaciones.map(([t,_,__,op])=>[t+' Muestra la suma de los cálculos especializados.', a=>suma(a.map(op))]), i => {
    const [,py,cc] = especializaciones[i];
    return {
      py: leerPy + `class Base:\n    def calcula(self, x):\n        return x * 2\nclass Especial(Base):\n    def calcula(self, x):\n        base = super().calcula(x)\n        return ${py}\nf = Especial()\nprint(sum([f.calcula(x) for x in a]))`,
      cpp: cpp(leerCpp + 'Especial f; int r=0; for(int x:a) r+=f.calcula(x);cout<<r;',
        `struct Base {int calcula(int x) const {return x*2;}}; class Especial { Base original; public: int calcula(int x) const {int base=original.calcula(x);return ${cc};} };`)
    };
  });

const acota = x=>Math.min(7, Math.max(-3,x));
familia('constructores', enLista + 'Cada objeto Acotado inicializa su valor en el intervalo cerrado [-3,7]. Conserva privado el valor en C++ y expón una consulta. ', [
  ['Muestra la suma de los valores acotados.', a=>suma(a.map(acota))],
  ['Muestra cuántas entradas cambian durante la inicialización.', a=>cuenta(a,x=>acota(x)!==x)],
  ['Muestra la suma de las distancias de cada entrada a su valor acotado.', a=>suma(a.map(x=>Math.abs(x-acota(x))))],
  ['Cuenta cuántos objetos quedan en uno de los dos extremos, aunque sus entradas ya estuvieran en el intervalo.', a=>cuenta(a,x=>acota(x)===-3||acota(x)===7)]
], i => ({
  py: leerPy + 'class Acotado:\n    def __init__(self,x):\n        self.valor=min(7,max(-3,x))\n    def lee(self):\n        return self.valor\nr=0\nfor x in a:\n    y=Acotado(x).lee()\n    r+=' +
    ['y', '(1 if y!=x else 0)', 'abs(y-x)', '(1 if y==-3 or y==7 else 0)'][i] + '\nprint(r)',
  cpp: cpp(leerCpp + 'int r=0; for(int x:a){Acotado v(x);int y=v.lee(); r+=' +
    ['y','(y!=x ? 1 : 0)','abs(y-x)','(y==-3 || y==7 ? 1 : 0)'][i] + ';} cout<<r;',
    '#include <cstdlib>\nclass Acotado { int valor; public: Acotado(int x):valor(min(7,max(-3,x))){} int lee() const{return valor;} };')
}));

familia('map-pair', enLista + 'Agrupa cada valor con su frecuencia y ordena las parejas por clave ascendente. ', [
  ['Muestra las parejas como clave:frecuencia, separadas por espacios. Si no hay parejas, muestra vacío.', a => frecuencias(a).sort((a,b)=>a[0]-b[0]).map(p=>p.join(':')).join(' ')],
  ['Muestra las claves que se repiten, separadas por espacios. En vacío muestra vacío.', a=>frecuencias(a).filter(p=>p[1]>1).map(p=>p[0]).sort(ordenAsc).join(' ')],
  ['Muestra la clave de máxima frecuencia, con empate por menor clave. En vacío muestra 0.', a=>frecuencias(a).sort((a,b)=>b[1]-a[1]||a[0]-b[0])[0]?.[0]??0],
  ['Muestra la suma de clave por frecuencia para las claves negativas.', a=>suma(a.filter(x=>x<0))]
], i => ({
  py: leerPy + 'f = {}\nfor x in a:\n    f[x] = f.get(x, 0) + 1\np = sorted(f.items())\n' + [
    'print(" ".join([str(k)+":"+str(v) for k,v in p]))', 'print(" ".join([str(k) for k,v in p if v>1]))',
    'print(max(p, key=lambda par: par[1])[0] if p else 0)', 'print(sum([k*v for k,v in p if k<0]))'][i],
  cpp: cpp(leerCpp + 'map<int,int> f;for(int x:a) f[x]++;\n' + [
    'bool primero=true; for(const auto& [k,v]:f){if(!primero) cout<<" "; cout<<k<<":"<<v; primero=false;}',
    'bool primero=true; for(const auto& [k,v]:f) if(v>1){if(!primero) cout<<" ";cout<<k;primero=false;}',
    'int r=0,m=0; for(const auto& [k,v]:f) if(v>m){m=v;r=k;}cout<<r;',
    'int r=0; for(const auto& [k,v]:f) if(k<0) r+=k*v;cout<<r;'][i])
}));

const aportes = [
  ['Suma los elementos.', 'x', x=>x], ['Cuenta los negativos.', '(1 if x<0 else 0)', x=>Number(x<0)],
  ['Suma los cuadrados.', 'x*x', x=>x*x], ['Cuenta los múltiplos de 3.', '(1 if x%3==0 else 0)', x=>Number(x%3===0)]
];
familia('recursion', enLista + 'Resuelve la reducción con recursión sobre un índice. ', aportes.map(([t,_,f]) => [t,a=>suma(a.map(f))]), i => ({
  py: leerPy + `def reduce(a,i):\n    if i == len(a):\n        return 0\n    x = a[i]\n    return ${aportes[i][1]} + reduce(a,i+1)\nprint(reduce(a,0))`,
  cpp: cpp(leerCpp + 'cout<<reduce(a,0);', 'int reduce(const vector<int>& a,int i){ if(i==a.size()) return 0; int x=a[i]; return ' +
    ['x','(x<0 ? 1 : 0)','x*x','(x%3==0 ? 1 : 0)'][i] + '+reduce(a,i+1); }')
}));

familia('algoritmos-clasicos', enLista + 'Ordena los datos y consulta la frontera de 3 con búsqueda binaria. ', [
  ['Muestra cuántos valores son estrictamente menores que 3.', a=>cuenta(a,x=>x<3)],
  ['Muestra cuántos valores son menores o iguales a 3.', a=>cuenta(a,x=>x<=3)],
  ['Muestra cuántos valores son exactamente 3.', a=>cuenta(a,x=>x===3)],
  ['Muestra el mayor valor estrictamente menor que 3, o 0 si no existe.', a=>{const v=a.filter(x=>x<3);return v.length ? Math.max(...v) : 0;}]
], i => ({
  py: leerPy + 'v=sorted(a)\ndef frontera(inclusiva):\n    lo,hi=0,len(v)\n    while lo<hi:\n        m=(lo+hi)//2\n        if v[m]<3 or (inclusiva and v[m]==3):\n            lo=m+1\n        else:\n            hi=m\n    return lo\nf=frontera(False)\nprint(' +
    ['f','frontera(True)','frontera(True)-f','v[f-1] if f else 0'][i] + ')',
  cpp: cpp(leerCpp + 'sort(a.begin(),a.end());int f=frontera(a,false); cout<<(' +
    ['f','frontera(a,true)','frontera(a,true)-f','f ? a[f-1] : 0'][i] + ');',
    'int frontera(const vector<int>& v,bool inclusiva){int l=0,r=v.size();while(l<r){int m=(l+r)/2;if(v[m]<3||(inclusiva&&v[m]==3))l=m+1;else r=m;}return l;}')
}));

function azar(seed) {
  let estado = Math.imul(seed ^ 0x85ebca6b, 0x9e3779b9) >>> 0;
  return n => {
    estado = (Math.imul(1664525, estado) + 1013904223) >>> 0;
    return Math.floor(estado / 4294967296 * n);
  };
}

const lectura = competencias.filter(c => c.rango === 6 || c.rango === 7).map(c => {
  const candidatas = tareas.filter(t => t.competencia === c.id && t.id !== 'map-pair-1' && t.id !== 'map-pair-2');
  return { id: 'lectura-' + c.id, competencia: c.id, langs: ambos, generar(seed, lang) {
    if (!ambos.includes(lang)) throw new RangeError('Lenguaje de lectura desconocido.');
    const r = azar(seed);
    const t = candidatas[r(candidatas.length)];
    const a = Array.from({ length: 3 + r(6) }, () => r(23) - 10);
    return { codigo: t.sol[lang], entradas: [String(a.length), a.join(' ')] };
  } };
});

const clavesLectura = {
  diccionarios: 'Distingue la frecuencia de una clave del número de claves.',
  'tuplas-conjuntos': 'Elimina duplicados en cada grupo antes de combinarlo con el otro.',
  excepciones: 'El camino de rechazo solo se ejecuta para los datos fuera del intervalo.',
  'funciones-avanzadas': 'Sustituye los parámetros por los valores efectivos de la llamada.',
  struct: 'Los campos del registro contienen valores distintos. Sigue el campo que usa la expresión.',
  punteros: 'La modificación se escribe a través del alias y se lee después en la colección original.',
  'vector-algoritmos': 'Aplica el criterio de ordenación antes de examinar posiciones.',
  clases: 'Cada objeto conserva su propio saldo. Sigue cada instancia por separado.',
  herencia: 'Resuelve el cálculo compartido antes de aplicar la especialización.',
  constructores: 'El constructor aplica ambos límites antes de que se consulte el valor.',
  'map-pair': 'Cada par conserva la clave y su frecuencia. Revisa el criterio de empate.',
  recursion: 'Sigue la reducción hasta el caso base y combina las contribuciones al volver.',
  'algoritmos-clasicos': 'Compara las fronteras estricta e inclusiva. Los iguales quedan entre ambas.'
};

function pregunta(id, lang, seed, M) {
  const plantilla = lectura.find(x => x.id === id);
  if (!plantilla) throw new RangeError('Lectura desconocida: ' + id);
  const { codigo, entradas } = plantilla.generar(seed, lang);
  const resultado = M.correr(codigo, lang, entradas);
  if (resultado.error) throw resultado.error;
  const salida = resultado.salida;
  const resultadoNumerico = Number(salida);
  const terminacion = salida.endsWith('\n') ? '\n' : '';
  const datos = entradas[1].split(' ').map(Number);
  const alternativos = {
    diccionarios:[datos.length,new Set(datos).size],
    'tuplas-conjuntos':[datos.length,new Set(datos.filter((_,i)=>i%2===0)).size],
    excepciones:[datos.length,cuenta(datos,x=>x>0)],
    'vector-algoritmos':[datos[0],datos.at(-1)],
    clases:[suma(datos),suma(datos.filter((_,i)=>i%2===0))],
    herencia:[2*suma(datos),suma(datos)],
    'algoritmos-clasicos':[cuenta(datos,x=>x<3),cuenta(datos,x=>x<=3),cuenta(datos,x=>x===3)]
  };
  const candidatos = [...(alternativos[plantilla.competencia] || [suma(datos), datos[0]]),
    resultadoNumerico - 1, resultadoNumerico + 1, 0, resultadoNumerico + 2];
  const opciones = [salida];
  for (const n of candidatos) {
    const opcion = n + terminacion;
    if (!opciones.includes(opcion)) opciones.push(opcion);
    if (opciones.length === 4) break;
  }
  const r = azar((seed ^ 0x6d2b79f5) >>> 0);
  for (let i = opciones.length - 1; i > 0; i--) {
    const j = r(i + 1);
    [opciones[i], opciones[j]] = [opciones[j], opciones[i]];
  }
  return { codigo, entradas, opciones, correcta: opciones.indexOf(salida), explica: clavesLectura[plantilla.competencia] };
}

const marca = 'PRUEBAS_OK';
const json = JSON.stringify;
const extensiones = { python: 'py', js: 'js', php: 'php' };

function suiteDe(lang, llamadas, dependencia = 'dominio') {
  const casos = llamadas.map(([nombre, args, valor], i) => {
    if (lang === 'js') return `comprueba(${nombre}(${args.map(a=>json(a)).join(',')}), ${json(valor)}, ${i+1});`;
    if (lang === 'php') return `comprueba(${nombre}(${args.map(a=>json(a)).join(',')}), ${json(valor)}, ${i+1});`;
    return `comprueba(${nombre}(${args.map(a=>json(a)).join(',')}), ${json(valor)}, ${i+1})`;
  }).join('\n');
  if (lang === 'python') return `from ${dependencia} import *\nfallos = []\ndef comprueba(a, b, n):\n    if a != b:\n        fallos.append((n, a, b))\n${casos}\nif fallos:\n    raise AssertionError(fallos)\nprint("${marca}")\n`;
  if (lang === 'php') return `<?php\nrequire __DIR__ . '/${dependencia}.php';\n$fallos = [];\nfunction comprueba($a, $b, $n) { global $fallos; if ($a !== $b) $fallos[] = [$n,$a,$b]; }\n${casos}\nif ($fallos) throw new Exception(json_encode($fallos));\necho "${marca}\\n";\n`;
  // El ejecutor JS del laboratorio concatena scripts de la entrada. Aquí se
  // usa el mismo ámbito de scripts cargados en orden, como en un HTML clásico.
  return `const fallos = [];\nfunction comprueba(a,b,n){if(JSON.stringify(a)!==JSON.stringify(b)) fallos.push([n,a,b]);}\n${casos}\nif(fallos.length) throw new Error(JSON.stringify(fallos));\nconsole.log("${marca}");\n`;
}

function proyectoConFallos(id, lang, titulo, enunciado, fuentes, fallos, casos) {
  const ext = extensiones[lang], entrada = 'pruebas.' + ext;
  const suite = suiteDe(lang, casos);
  const solucion = { ...fuentes, [entrada]: suite };
  const archivos = { ...solucion };
  for (const { archivo, correcto, defectuoso } of fallos) {
    if (!archivos[archivo].includes(correcto)) throw new Error('La mutación no se aplica: ' + id);
    archivos[archivo] = archivos[archivo].replace(correcto, defectuoso);
  }
  return { id, lang, titulo, enunciado, archivos, entrada, pruebas: { archivo: entrada }, solucion, fallos };
}

const mantenimiento = [
  proyectoConFallos('envios', 'python', 'Cotización de envíos', 'Reproduce los errores del cálculo de portes. El peso de 10 aún cuesta 5 y el envío estándar es gratuito desde 50 de subtotal.', {
    'tarifas.py': 'def porte(peso):\n    return 5 if peso <= 10 else 12\n',
    'dominio.py': 'from tarifas import porte\ndef cotiza(subtotal, peso):\n    return subtotal + (0 if subtotal >= 50 else porte(peso))\n'
  }, [
    { archivo:'tarifas.py', correcto:'peso <= 10', defectuoso:'peso < 10', evidencia:'El peso de 10 cruza la frontera incorrecta.' },
    { archivo:'dominio.py', correcto:'subtotal >= 50', defectuoso:'subtotal > 50', evidencia:'Con subtotal exactamente 50 se cobran portes.' }
  ], [['cotiza',[12,10],17],['cotiza',[50,11],50],['cotiza',[49,11],61],['cotiza',[51,10],51]]),
  proyectoConFallos('horas', 'python', 'Horas de soporte', 'Redondea hacia arriba el tiempo a bloques de 15 minutos y aplica un suplemento fijo de 3 solo de noche.', {
    'reloj.py':'def bloques(minutos):\n    return (minutos + 14) // 15\n',
    'dominio.py':'from reloj import bloques\ndef factura(minutos, noche):\n    return 4 * bloques(minutos) + (3 if noche else 0)\n'
  }, [
    { archivo:'reloj.py', correcto:'minutos + 14', defectuoso:'minutos + 15', evidencia:'Un múltiplo exacto cobra un bloque extra.' },
    { archivo:'dominio.py', correcto:'3 if noche else 0', defectuoso:'0 if noche else 3', evidencia:'Se invierte la aplicación del suplemento nocturno.' }
  ], [['factura',[0,0],0],['factura',[15,0],4],['factura',[16,1],11],['factura',[4,1],7]]),
  proyectoConFallos('asientos', 'js', 'Asignación de asientos', 'Una fila contiene plazas numeradas desde 1. Reserva solo plazas válidas y distintas. Devuelve las plazas libres en orden.', {
    'numeracion.js':'function valida(plaza, capacidad) { return plaza >= 1 && plaza <= capacidad; }',
    'dominio.js':'function libres(capacidad,reservadas){const ocupadas=new Set(reservadas.filter(p=>valida(p,capacidad))); const r=[];for(let i=1;i<=capacidad;i++) if(!ocupadas.has(i)) r.push(i); return r;}'
  }, [
    { archivo:'numeracion.js', correcto:'plaza <= capacidad', defectuoso:'plaza < capacidad', evidencia:'La última plaza no se puede ocupar.' },
    { archivo:'dominio.js', correcto:'i<=capacidad', defectuoso:'i<capacidad', evidencia:'El recorrido omite la última plaza libre.' }
  ], [['libres',[3,[3,3]],[1,2]],['libres',[3,[0,1]],[2,3]],['libres',[1,[]],[1]],['libres',[0,[1]],[]]]),
  proyectoConFallos('abonos', 'js', 'Abonos de clientes', 'Solo acredita movimientos positivos. El cliente premium suma un bono de 2 por operación de al menos 10.', {
    'reglas.js':'function bono(x,premium){return premium && x>=10 ? 2 : 0;}',
    'dominio.js':'function acredita(movimientos,premium){let total=0;for(const x of movimientos) if(x>0) total+=x+bono(x,premium);return total;}'
  }, [
    { archivo:'reglas.js', correcto:'x>=10', defectuoso:'x>10', evidencia:'Una operación de exactamente 10 pierde el bono.' },
    { archivo:'dominio.js', correcto:'if(x>0)', defectuoso:'if(x!==0)', evidencia:'Se contabilizan importes negativos.' }
  ], [['acredita',[[10],1],12],['acredita',[[-3,4,0],0],4],['acredita',[[15,9],0],24],['acredita',[[],1],0]]),
  proyectoConFallos('alquiler', 'php', 'Liquidación de alquiler', 'Suma 8 por día o 6 por día a partir de 7 días. El seguro cuesta 5 por todo el alquiler si se contrató.', {
    'tarifa.php':'<?php function tarifa($dias){return $dias >= 7 ? 6 : 8;}',
    'dominio.php':"<?php require_once __DIR__.'/tarifa.php'; function factura($dias,$seguro){return $dias*tarifa($dias)+($seguro ? 5 : 0);}"
  }, [
    { archivo:'tarifa.php', correcto:'$dias >= 7', defectuoso:'$dias > 7', evidencia:'La semana completa no recibe tarifa semanal.' },
    { archivo:'dominio.php', correcto:'$seguro ? 5 : 0', defectuoso:'$seguro ? 5*$dias : 0', evidencia:'El seguro fijo se cobra cada día.' }
  ], [['factura',[7,0],42],['factura',[2,1],21],['factura',[6,0],48],['factura',[10,1],65]]),
  proyectoConFallos('puntos', 'php', 'Puntos de un programa de compras', 'Solo se puntúan compras de al menos 3. Cada 3 unidades completas da un punto. Los socios reciben el doble.', {
    'tramos.php':'<?php function tramos($compra){return intdiv($compra,3);}',
    'dominio.php':"<?php require_once __DIR__.'/tramos.php'; function puntos($compra,$socio){return tramos($compra)*($socio ? 2 : 1);}"
  }, [
    { archivo:'tramos.php', correcto:'intdiv($compra,3)', defectuoso:'intdiv($compra+2,3)', evidencia:'Se redondea hacia arriba un tramo incompleto.' },
    { archivo:'dominio.php', correcto:'$socio ? 2 : 1', defectuoso:'$socio ? 1 : 2', evidencia:'Se aplica el multiplicador al perfil contrario.' }
  ], [['puntos',[2,0],0],['puntos',[6,1],4],['puntos',[7,0],2],['puntos',[0,1],0]])
].map(p => ({ ...p, competencia:'depuracion', competencias:['depuracion','revision'] }));

const revision = mantenimiento.map(p => {
  const [primero, segundo] = p.fallos;
  const opciones = [
    primero.evidencia + ' ' + segundo.evidencia,
    primero.evidencia + ' El segundo comportamiento ya cumple la especificación.',
    segundo.evidencia + ' El primer comportamiento ya cumple la especificación.',
    'Ambos comportamientos cumplen la especificación; hay que cambiar las expectativas de la suite.'
  ];
  const i = mantenimiento.indexOf(p) % opciones.length;
  [opciones[0], opciones[i]] = [opciones[i], opciones[0]];
  return {
    id:'revision-'+p.id, competencia:'revision', lang:p.lang, archivos:p.archivos,
    pregunta:p.enunciado + ' ¿Qué hallazgos deben aparecer en la revisión de los dos módulos?',
    opciones, correcta:i, explica:`${primero.archivo}: ${primero.evidencia} ${segundo.archivo}: ${segundo.evidencia}`
  };
});

const especificacionesPruebas = [
  ['limita', 'limita(x, minimo, maximo) conserva x dentro del intervalo cerrado y satura fuera. minimo ≤ maximo.',
    'function limita(x,lo,hi){return Math.max(lo,Math.min(hi,x));}', [
      'function limita(x,lo,hi){return Math.min(hi,x);}',
      'function limita(x,lo,hi){return Math.max(lo,x);}',
      'function limita(x,lo,hi){return Math.max(lo,Math.min(hi-1,x));}'
    ], [['limita',[-5,0,9],0],['limita',[20,0,9],9],['limita',[3,1,3],3],['limita',[1,1,1],1]]],
  ['promedio', 'promedio(xs) devuelve 0 para vacío y el promedio aritmético con decimales para el resto.',
    'function promedio(xs){return xs.length ? xs.reduce((s,x)=>s+x,0)/xs.length : 0;}', [
      'function promedio(xs){return xs.reduce((s,x)=>s+x,0)/xs.length;}',
      'function promedio(xs){return xs.length ? Math.trunc(xs.reduce((s,x)=>s+x,0)/xs.length) : 0;}',
      'function promedio(xs){return xs.length ? xs.reduce((s,x)=>s+Math.abs(x),0)/xs.length : 0;}'
    ], [['promedio',[[]],0],['promedio',[[2,3]],2.5],['promedio',[[-4,1]],-1.5],['promedio',[[0]],0]]],
  ['vigente', 'vigente(p,i,f) devuelve 1 si p está en [i,f), o 0 en otro caso. Un intervalo degenerado está vacío.',
    'function vigente(p,i,f){return Number(i<=p && p<f);}', [
      'function vigente(p,i,f){return Number(i<=p && p<=f);}',
      'function vigente(p,i,f){return Number(i<p && p<f);}',
      'function vigente(p,i,f){return Number(i<=p || p<f);}'
    ], [['vigente',[2,2,5],1],['vigente',[5,2,5],0],['vigente',[1,2,5],0],['vigente',[4,4,4],0]]],
  ['unicos', 'unicos(xs) devuelve los elementos en orden de primera aparición, sin repetirlos.',
    'function unicos(xs){return [...new Set(xs)];}', [
      'function unicos(xs){return [...new Set(xs)].sort((a,b)=>a-b);}',
      'function unicos(xs){return xs.filter(x=>xs.filter(y=>y===x).length===1);}',
      'function unicos(xs){return xs.filter((x,i)=>i===0||x!==xs[i-1]);}'
    ], [['unicos',[[4,1,4,2]],[4,1,2]],['unicos',[[5,5]],[5]],['unicos',[[]],[]],['unicos',[[0,-1,0]],[0,-1]]]]
];
const escribirPruebas = especificacionesPruebas.map(([id,enunciado,codigo,mutantes,casos]) => ({
  id:'tests-'+id, competencia:'pruebas', lang:'js', titulo:'Pruebas de '+id,
  enunciado: enunciado + ' Escribe pruebas que lancen un error ante cualquier resultado incorrecto. Al completar todas las comprobaciones imprime ' + marca + '.',
  archivos:{ 'dominio.js':codigo }, entrada:'pruebas.js', pruebas:{ archivo:'pruebas.js' },
  mutantes:mutantes.map(c=>({ 'dominio.js':c })), solucion:{ 'pruebas.js':suiteDe('js',casos) }
}));

const refactorizacion = [
  ['tasas','precio','reembolso','base','subtotal', 'return subtotal + Math.trunc(subtotal * tasa / 100);', [[10,20,12],[99,5,103],[0,70,0],[-20,15,-23]]],
  ['escalas','ida','vuelta','escala','n', 'return Math.max(0, Math.min(120, n * tasa));', [[12,2,24],[90,3,120],[-5,4,0],[0,1,0]]],
  ['cupos','urbanos','rurales','capacidad','n', 'return Math.max(0, n - tasa);', [[10,2,8],[3,8,0],[0,0,0],[40,1,39]]],
  ['turnos','manana','tarde','bloques','n', 'return Math.ceil(n / tasa);', [[11,4,3],[12,4,3],[0,7,0],[13,2,7]]]
].map(([id,a,b,helper,x,cuerpo,casos]) => {
  const duplicado = `function ${a}(${x}, tasa) { ${cuerpo} }\nfunction ${b}(${x}, tasa) { ${cuerpo} }`;
  const delega = n => `function ${n}(${x}, tasa) { return ${helper}(${x}, tasa); }`;
  const archivo = 'dominio.js', entrada = 'pruebas.js';
  return { id:'refactor-'+id, competencia:'refactorizacion', lang:'js', titulo:'Refactorizar ' + id,
    enunciado:`Conserva ${a} y ${b}. Extrae el comportamiento a ${helper}(${x}, tasa) y haz que ambas funciones se limiten a delegar con los argumentos en el mismo orden.`,
    archivos:{ [archivo]:duplicado }, entrada,
    pruebas:{ archivo:entrada, codigo:suiteDe('js', casos.flatMap(([v,t,r])=>[[a,[v,t],r],[b,[v,t],r]])) },
    criterio:{ tipo:'delegacion', archivo, helper, publicas:[a,b], parametros:[x,'tasa'] },
    solucion:{ [archivo]:`function ${helper}(${x}, tasa) { ${cuerpo} }\n${delega(a)}\n${delega(b)}` }
  };
});

function compruebaEstructura(proyecto, archivos) {
  const c = proyecto.criterio;
  if (!c || c.tipo !== 'delegacion') return false;
  const codigo = sinComentarios(archivos[c.archivo] || '');
  return c.publicas.every(n => new RegExp(patronDelega(c,n)).test(codigo));
}

function sinComentarios(texto) {
  return texto.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
}

function patronDelega(c,n) {
  const entrada = c.parametros.join('\\s*,\\s*');
  return '\\bfunction\\s+' + n + '\\s*\\(\\s*' + entrada + '\\s*\\)\\s*\\{\\s*return\\s+' +
    c.helper + '\\s*\\(\\s*' + entrada + '\\s*\\)\\s*;?\\s*\\}';
}

async function corrigePruebas(tarea, codigo, ejecutar) {
  const ejecutarCon = archivos => ejecutaSuite(ejecutar,tarea.lang,archivos,tarea.entrada,codigo);
  const original = await ejecutarCon(tarea.archivos);
  if (!pasaSuite(original)) return { ok:false, original, mutantes:[] };
  const mutantes = [];
  for (const archivos of tarea.mutantes) {
    const r = await ejecutarCon(archivos);
    mutantes.push({ detectado:!r.cortado && r.errores.length > 0, resultado:r });
  }
  return { ok:mutantes.every(m=>m.detectado), original, mutantes };
}

function ejecutaSuite(ejecutar, lang, archivos, entrada, pruebas) {
  if (lang === 'js') {
    const fuentes = Object.entries(archivos)
      .filter(([ruta]) => ruta !== entrada && ruta.endsWith('.js'))
      .map(([,codigo]) => codigo);
    return ejecutar({ lang, codigo:[...fuentes, pruebas].join('\n;\n') });
  }
  return ejecutar({ lang, entrada, archivos:{ ...archivos, [entrada]:pruebas } });
}

function pasaSuite(r) {
  return !r.cortado && !r.errores.length && r.salida.trim() === marca;
}

async function corrigeMantenimiento(p, archivos, ejecutar) {
  const entrada = p.pruebas.archivo;
  const resultado = await ejecutaSuite(ejecutar,p.lang,archivos,entrada,p.solucion[entrada]);
  return { ok:pasaSuite(resultado), resultado };
}

async function corrigeRefactor(p, archivos, ejecutar) {
  const estructura = compruebaEstructura(p,archivos);
  const chequeos = p.criterio.publicas.map(n =>
    `if (!(new RegExp(${json('^'+patronDelega(p.criterio,n)+'$')})).test((${sinComentarios})(Function.prototype.toString.call(${n})))) throw new Error("La función ${n} debe delegar.");`
  );
  const resultado = await ejecutaSuite(ejecutar,p.lang,archivos,p.entrada,[...chequeos,p.pruebas.codigo].join('\n'));
  return { ok:estructura && pasaSuite(resultado), estructura, resultado };
}

const diseno = [
  {
    id:'biblioteca', titulo:'Préstamos de biblioteca', competencia:'diseno-modular',
    competencias:['diseno-modular','modelado','interfaces','decisiones'], lang:'js',
    enunciado:'Separa regla, almacenamiento y servicio. En dominio.js define diasPermitidos(tipo) (profesor: 14, alumno: 7, otros: 0). En repositorio.js define creaPrestamos(), que devuelve { tiene(id), guarda(id), quita(id) }. Cada repositorio es independiente. En servicio.js define creaBiblioteca(repo), que devuelve { presta(id,tipo), devuelve(id) }. Presta devuelve los días o 0 si se rechaza por tipo inválido o registro existente. Devuelve entrega 1 si existía y 0 si faltaba. Justifica dónde se valida el tipo y cómo se cambiaría el almacenamiento.',
    interfaz:{ 'dominio.js':['diasPermitidos'], 'repositorio.js':['creaPrestamos'], 'servicio.js':['creaBiblioteca'] },
    solucion:{
      'dominio.js':'function diasPermitidos(tipo){ return tipo==="profesor" ? 14 : tipo==="alumno" ? 7 : 0; }',
      'repositorio.js':'function creaPrestamos(){const ids=new Set(); return {tiene:id=>ids.has(id), guarda:id=>ids.add(id), quita:id=>ids.delete(id)};}',
      'servicio.js':'function creaBiblioteca(repo){return {presta(id,tipo){const dias=diasPermitidos(tipo);if(!dias||repo.tiene(id)) return 0;repo.guarda(id);return dias;},devuelve(id){return Number(repo.quita(id));}};}'
    },
    unitarias:[
      ['dominio.js','[diasPermitidos("alumno"),diasPermitidos("visita"),diasPermitidos("profesor")]',[7,0,14]],
      ['repositorio.js','(()=>{let a=creaPrestamos(),b=creaPrestamos();a.guarda("x");return [a.tiene("x"),b.tiene("x"),a.quita("x"),a.quita("x")];})()',[true,false,true,false]]
    ],
    aceptacion:'const a=creaBiblioteca(creaPrestamos()), b=creaBiblioteca(creaPrestamos()); return [a.presta("x","otro"),a.presta("x","alumno"),a.presta("x","profesor"),b.presta("x","profesor"),a.devuelve("y"),a.devuelve("x"),a.presta("x","profesor")];',
    esperada:[0,7,0,14,0,1,14],
    colaboracion:['function diasPermitidos(tipo){return tipo==="externo" ? 21 : 0;}',
      'creaBiblioteca({tiene:()=>false,guarda:()=>{}}).presta("m","externo")',21],
    inyeccion:'let idGuardado="";const repo={tiene:id=>id==="ocupado",guarda:id=>{idGuardado=id;},quita:id=>id==="existente"};const s=creaBiblioteca(repo);return [s.presta("ocupado","alumno"),s.presta("nuevo","profesor"),idGuardado,s.devuelve("existente")];',
    esperaInyeccion:[0,14,'nuevo',1]
  },
  {
    id:'reservas', titulo:'Reservas sin solapamientos', competencia:'modelado',
    competencias:['diseno-modular','modelado','interfaces','decisiones'], lang:'js',
    enunciado:'Modela intervalos [inicio,fin). dominio.js exporta por script cruza(a,b), que devuelve un booleano para objetos { inicio, fin }. repositorio.js aporta creaAgenda(), con lista(sala) que devuelve una copia de sus intervalos y anota(sala, tramo). servicio.js aporta creaReservas(repo).reserva(sala,inicio,fin), que devuelve 1 si registra un intervalo de enteros no negativos con inicio < fin, o 0 si es inválido o se solapa en la misma sala. Explica cómo evitarías que dos peticiones concurrentes reserven el mismo tramo.',
    interfaz:{ 'dominio.js':['cruza'], 'repositorio.js':['creaAgenda'], 'servicio.js':['creaReservas'] },
    solucion:{
      'dominio.js':'function cruza(a,b){return a.inicio<b.fin && b.inicio<a.fin;}',
      'repositorio.js':'function creaAgenda(){const datos=new Map();return {lista:s=>(datos.get(s)||[]).map(t=>({...t})),anota(s,t){datos.set(s,[...this.lista(s),{...t}]);}};}',
      'servicio.js':'function creaReservas(repo){return {reserva(sala,inicio,fin){if(!Number.isInteger(inicio)||!Number.isInteger(fin)||inicio<0||inicio>=fin)return 0;const t={inicio,fin};if(repo.lista(sala).some(x=>cruza(x,t)))return 0;repo.anota(sala,t);return 1;}};}'
    },
    unitarias:[
      ['dominio.js','[cruza({inicio:1,fin:3},{inicio:3,fin:4}),cruza({inicio:1,fin:3},{inicio:2,fin:4})]',[false,true]],
      ['repositorio.js','(()=>{const a=creaAgenda();a.anota("A",{inicio:1,fin:2});const copia=a.lista("A");copia[0].fin=50;return [a.lista("A"),a.lista("B")];})()',[[{inicio:1,fin:2}],[]]]
    ],
    aceptacion:'const r=creaReservas(creaAgenda());return [r.reserva("a",2,2),r.reserva("a",1,4),r.reserva("a",3,5),r.reserva("a",4,5),r.reserva("b",3,5),r.reserva("b",-1,1),r.reserva("c",1.5,2)];',
    esperada:[0,1,0,1,1,0,0],
    colaboracion:['function cruza(){return true;}',
      'creaReservas({lista:()=>[{inicio:1,fin:2}],anota:()=>{}}).reserva("a",4,6)',0],
    inyeccion:'let guardado=null;const repo={lista:()=>[{inicio:1,fin:4}],anota:(s,t)=>{guardado=[s,t];}};const r=creaReservas(repo);return [r.reserva("c",2,3),r.reserva("c",4,5),guardado];',
    esperaInyeccion:[0,1,['c',{inicio:4,fin:5}]]
  },
  {
    id:'inventario', titulo:'Inventario con movimientos', competencia:'interfaces',
    competencias:['diseno-modular','modelado','interfaces','decisiones'], lang:'js',
    enunciado:'dominio.js define nuevoStock(actual,cambio), que devuelve null si cambio es un entero cero o inválido, o si el saldo quedaría negativo. repositorio.js aporta creaStock() con lee(id) (0 por defecto) y fija(id,n). servicio.js aporta creaInventario(repo).mueve(id,cambio), que devuelve el nuevo saldo o null si se rechaza. Una operación rechazada no escribe. Justifica el contrato de errores y el punto donde registrarías una auditoría.',
    interfaz:{ 'dominio.js':['nuevoStock'], 'repositorio.js':['creaStock'], 'servicio.js':['creaInventario'] },
    solucion:{
      'dominio.js':'function nuevoStock(actual,cambio){if(!Number.isInteger(cambio)||cambio===0||actual+cambio<0)return null;return actual+cambio;}',
      'repositorio.js':'function creaStock(){const datos=new Map();return {lee:id=>datos.get(id)??0,fija:(id,n)=>datos.set(id,n)};}',
      'servicio.js':'function creaInventario(repo){return {mueve(id,cambio){const saldo=nuevoStock(repo.lee(id),cambio);if(saldo!==null)repo.fija(id,saldo);return saldo;}};}'
    },
    unitarias:[
      ['dominio.js','[nuevoStock(3,-3),nuevoStock(2,-3),nuevoStock(8,0),nuevoStock(2,1.5)]',[0,null,null,null]],
      ['repositorio.js','(()=>{const a=creaStock(),b=creaStock();a.fija("id",8);return [a.lee("id"),b.lee("id"),a.lee("otro")];})()',[8,0,0]]
    ],
    aceptacion:'const a=creaInventario(creaStock());return [a.mueve("x",-2),a.mueve("x",10),a.mueve("x",-5),a.mueve("y",-1),a.mueve("x",0),a.mueve("x",-5),a.mueve("x",-1)];',
    esperada:[null,10,5,null,null,0,null],
    colaboracion:['function nuevoStock(){return 42;}',
      'creaInventario({lee:()=>1,fija:()=>{}}).mueve("a",5)',42],
    inyeccion:'const escrituras=[];const repo={lee:()=>4,fija:(id,n)=>escrituras.push([id,n])};const s=creaInventario(repo);return [s.mueve("x",-5),s.mueve("x",3),escrituras];',
    esperaInyeccion:[null,7,[['x',7]]]
  }
];
for (const p of diseno) {
  p.entrada = 'aceptacion.js';
  p.archivos = Object.fromEntries(Object.entries(p.interfaz).map(([f,nombres]) => [f, '// Implementa: ' + nombres.join(', ') + '\n']));
  p.rubrica = [
    'Explica qué responsabilidad tiene cada módulo con un ejemplo concreto del dominio.',
    'Identifica un requisito que pueda cambiar y describe qué módulo debe cambiar.',
    'Compara dos alternativas con una ventaja, un coste y un escenario que favorezca cada una.'
  ];
  p.pruebas = {
    archivo:p.entrada,
    unitarias:p.unitarias.map(([archivo,expr,espera],i)=>({
      archivo, codigo:`const r=${expr}; if(JSON.stringify(r)!==${json(json(espera))}) throw new Error("Unidad ${i+1}"); console.log("${marca}");`
    })),
    colaboracion:{
      archivos:{ 'dominio.js':p.colaboracion[0] },
      archivo:'servicio.js',
      codigo:`if ((${p.colaboracion[1]})!==${json(p.colaboracion[2])}) throw new Error("El servicio debe usar el dominio"); console.log("${marca}");`
    },
    codigo:`const resultados=[(()=>{${p.aceptacion}})(),(()=>{${p.inyeccion}})()];\nif(JSON.stringify(resultados)!==${json(json([p.esperada,p.esperaInyeccion]))}) throw new Error("Incumplimiento del contrato");\nconsole.log("${marca}");`
  };
  delete p.unitarias;
  delete p.aceptacion;
  delete p.esperada;
  delete p.inyeccion;
  delete p.esperaInyeccion;
  delete p.colaboracion;
}

async function corrigeDiseno(p, archivos, ejecutar) {
  const faltantes = Object.keys(p.interfaz).filter(f => typeof archivos[f] !== 'string' || !archivos[f].trim());
  if (faltantes.length) return { ok:false, faltantes, unitarias:[] };
  const unitarias = [];
  for (const unidad of p.pruebas.unitarias) {
    const resultado = await ejecutaSuite(ejecutar,p.lang,{[unidad.archivo]:archivos[unidad.archivo]},p.entrada,unidad.codigo);
    unitarias.push({ archivo:unidad.archivo, resultado, ok:pasaSuite(resultado) });
  }
  const c = p.pruebas.colaboracion;
  const colaboracion = await ejecutaSuite(ejecutar,p.lang,{...c.archivos,[c.archivo]:archivos[c.archivo]},p.entrada,c.codigo);
  const resultado = await ejecutaSuite(ejecutar,p.lang,archivos,p.entrada,p.pruebas.codigo);
  return { ok:unitarias.every(u=>u.ok) && pasaSuite(colaboracion) && pasaSuite(resultado), faltantes, unitarias, colaboracion, resultado };
}

const preguntasDiseno = [
  ['cohesion','¿Qué cambio aumenta la cohesión del módulo de facturación?', 'Concentrar allí impuestos, redondeo y totales de factura', 'Añadir autenticación por comodidad', 'Mezclar envío de correos con cálculo', 'Trasladar sus reglas a una utilidad general', 'Los cambios de cálculo de factura quedan agrupados por responsabilidad.'],
  ['acoplamiento','¿Qué señal indica acoplamiento accidental entre interfaz y almacenamiento?', 'La vista necesita conocer columnas internas de la base', 'La vista conoce los campos documentados de la API', 'El repositorio ejecuta sus consultas internas', 'El servicio transforma una entidad en DTO', 'Cambiar el esquema obliga a tocar una vista que solo debería conocer el contrato público.'],
  ['responsabilidad','Dos cambios independientes, impuestos y formato de PDF, modifican siempre la misma clase. ¿Qué mejora separa sus motivos de cambio?', 'Extraer un calculador y un renderizador', 'Convertir toda la clase en funciones estáticas', 'Crear una subclase por formato que recalcule impuestos', 'Exponer métodos privados para dividir el trabajo', 'Cambios fiscales y visuales tienen ritmos y dependencias diferentes.'],
  ['abierto','Se agregan medios de pago cada mes. ¿Qué diseño permite sumar uno sin modificar la selección de reglas del núcleo?', 'Inyectar estrategias que implementan un contrato común', 'Añadir un if por medio en el servicio central', 'Copiar el servicio para cada proveedor', 'Guardar los secretos de proveedores en la entidad Pago', 'La extensión se agrega en implementaciones y configuración, preservando el núcleo.'],
  ['sustitucion','Un repositorio promete devolver [] cuando no hay resultados. ¿Qué sustitución rompe su contrato?', 'Una implementación devuelve null cuando no hay resultados', 'Una implementación usa un índice interno', 'Una implementación usa almacenamiento en memoria', 'Una implementación crea una nueva lista en cada consulta', 'El consumidor puede recorrer [] sin comprobaciones extra.'],
  ['segregacion','Un cliente solo consulta movimientos. ¿Qué interfaz reduce su dependencia?', 'Una interfaz de consulta con listar y buscar', 'Una interfaz con todas las operaciones administrativas', 'Una API de escritura con filtros añadidos', 'Un acceso a una conexión SQL compartida', 'El cliente solo depende de operaciones que utiliza.'],
  ['inversion','¿Cómo separas el dominio de un proveedor de correo?', 'El dominio conoce un puerto de notificación y un adaptador lo implementa', 'El dominio importa directamente el SDK del proveedor', 'El controlador expone el SDK como variable global', 'El dominio serializa peticiones con el formato del proveedor', 'La implementación externa depende del contrato consumido por el núcleo.'],
  ['capas','La regla de cupo debe aplicarse igual desde web y consola. ¿Dónde debe residir?', 'En el dominio o servicio de aplicación que ambos usan', 'En el formulario web', 'En el texto de ayuda de consola', 'En el módulo de estilos', 'Un punto compartido evita que una entrada omita la regla.'],
  ['puerto','Para probar un servicio sin red, ¿qué dependencia conviene sustituir?', 'El adaptador de red mediante el mismo contrato', 'La regla de negocio que se está probando', 'El compilador', 'Todos los objetos por valores constantes', 'El doble mantiene la forma de interacción y elimina la E/S externa.'],
  ['identidad','Pueden existir dos usuarios con el mismo nombre y el nombre puede cambiar. ¿Qué identifica un préstamo?', 'Un identificador estable de usuario', 'El nombre actual', 'El índice en una lista ordenada por nombre', 'El número de caracteres del nombre', 'Una identidad estable sobrevive a cambios y evita colisiones por homónimos.'],
  ['normalizacion','Varias filas de préstamo repiten el correo actual del socio y hay que actualizarlo una sola vez. ¿Qué modelo encaja?', 'Guardar el correo en Socio y referenciar su identidad', 'Duplicar el correo en cada fila y actualizar al leer', 'Guardar el correo como clave de cada préstamo', 'Derivar el correo del título del libro', 'Una sola fuente evita copias divergentes del dato actual.'],
  ['historico','Una factura debe preservar el precio estampado al emitirla. ¿Qué dato necesita?', 'El precio histórico copiado al renglón de factura', 'Solo una referencia al precio vigente del catálogo', 'Solo el nombre actual del producto', 'Un cálculo con el precio del día de consulta', 'La copia guarda un hecho histórico distinto del precio actual.'],
  ['cardinalidad','Un pedido tiene varias líneas y cada línea pertenece exactamente a un pedido. ¿Qué relación representa esto?', 'Uno a muchos desde Pedido a Línea', 'Muchos a muchos entre Pedido y Línea', 'Uno a uno desde Pedido a Producto', 'Ninguna relación entre Pedido y Línea', 'Una clave del pedido en cada línea representa la pertenencia.'],
  ['restriccion','Dos altas simultáneas no deben crear el mismo identificador. ¿Dónde se garantiza la unicidad persistente?', 'En una restricción única atómica del almacenamiento', 'En un aviso visual antes de enviar el formulario', 'En un temporizador en el navegador', 'En una consulta previa sin protección concurrente', 'Las dos consultas previas podrían observar ausencia al mismo tiempo.'],
  ['intervalos','Para que [10,12) y [12,14) sean compatibles, ¿qué condición indica solapamiento de [a,b) y [c,d)?', 'a < d y c < b', 'a <= d y c <= b', 'a < c y b < d', 'a == c y b == d', 'Las desigualdades estrictas dejan libres los extremos contiguos.'],
  ['transaccion','Una transferencia debe descontar una cuenta y abonar otra juntas. ¿Qué propiedad se requiere?', 'Atomicidad de las dos escrituras', 'Caché de la pantalla de saldo', 'Orden alfabético de claves', 'Una réplica de lectura por cuenta', 'Tras un fallo deben quedar ambas escrituras o ninguna.'],
  ['idempotencia','Un cliente puede repetir la creación de un cobro tras un timeout. ¿Cómo evitas cobros duplicados?', 'Registrar y reutilizar el resultado de una clave de idempotencia', 'Crear otro cobro en cada reintento', 'Aumentar el timeout sin cambiar el contrato', 'Responder siempre éxito antes de procesar', 'El mismo identificador de operación permite reconocer una repetición.'],
  ['get','¿Qué operación encaja en GET bajo semántica HTTP segura?', 'Consultar el estado de un pedido', 'Confirmar un pago pendiente', 'Eliminar un usuario al abrir un enlace', 'Reservar una plaza antes de mostrar el formulario', 'El propósito de GET es recuperar información sin solicitar un cambio de estado.'],
  ['conflicto','La petición es válida pero intenta reservar una plaza ya ocupada. ¿Qué estado expresa un conflicto con el estado actual?', '409', '200', '404', '503', '409 expresa un conflicto con el recurso que el cliente puede resolver.'],
  ['versionado','Clientes viejos leen solo campos documentados y toleran campos extra. ¿Qué cambio suele conservar compatibilidad?', 'Agregar un campo opcional sin cambiar los existentes', 'Renombrar un campo obligatorio', 'Cambiar un importe numérico por un objeto', 'Convertir un estado válido en error sin aviso', 'La ampliación opcional preserva el contrato conocido por clientes existentes.'],
  ['paginacion','La lista se recorre mientras llegan altas y tiene una clave de orden única e inmutable. ¿Qué diseño evita desplazamientos por inserciones al comienzo?', 'Usar cursor con la última clave vista', 'Repetir siempre la página 1', 'Usar offset sin orden', 'Pedir un límite cada vez mayor y borrar los primeros elementos', 'El cursor ancla la continuación a una posición lógica estable.'],
  ['errores','Un cliente debe tratar CUPOS_AGOTADOS independientemente del idioma. ¿Qué expone la API?', 'Un código estable y un mensaje traducible', 'Solo la traza textual del servidor', 'Solo un texto libre localizado', 'Un booleano sin motivo', 'El código permite decisiones por contrato y el mensaje ayuda a personas.'],
  ['consistencia','Después de confirmar un cambio, el autor exige verlo en su próxima lectura. ¿Qué requisito describes?', 'Lectura de las propias escrituras', 'Particionado geográfico', 'Compresión de respuestas', 'Retención de logs', 'La siguiente lectura de ese cliente debe observar su actualización confirmada.'],
  ['latencia','Hay que medir la experiencia de los usuarios lentos aunque la mediana sea buena. ¿Qué métrica usarías?', 'Percentil 95 de latencia', 'Número de archivos', 'Tamaño del código fuente', 'Mediana sin ningún percentil alto', 'Un percentil alto refleja la cola que la mediana puede ocultar.'],
  ['indice','Una consulta por identificador es frecuente y las escrituras son menos frecuentes. ¿Cuál es el coste relevante al agregar un índice?', 'Más espacio y actualizaciones del índice al escribir', 'Pérdida inevitable de todos los datos viejos', 'Pérdida de la semántica de igualdad', 'Desactivación de las transacciones', 'Se intercambia coste de escritura y espacio por búsquedas más rápidas.'],
  ['cache','Un caché reduce latencia pero sirve precios viejos. ¿Qué decisión requiere un dato de negocio?', 'El máximo tiempo tolerable de precio desactualizado', 'La tipografía del editor', 'El número de llaves en la implementación', 'El nombre del método get', 'Ese tiempo guía expiración e invalidación.'],
  ['despliegue','Un equipo pequeño necesita una transacción local y despliega un único producto. ¿Qué ventaja aporta empezar con módulos en un proceso?', 'Evitar coordinación de despliegues y transacciones distribuidas al inicio', 'Garantizar escala ilimitada por módulo', 'Eliminar toda necesidad de contratos internos', 'Tener fallos físicos independientes entre todos los módulos', 'Se mantienen límites lógicos con menor coste distribuido bajo esos requisitos.'],
  ['observabilidad','¿Qué evidencia une el fallo de una petición entre varios servicios?', 'Un identificador de correlación propagado en la petición', 'El nombre del navegador únicamente', 'Un contador global sin etiquetas', 'Copiar el código fuente en cada log', 'La correlación permite reconstruir el recorrido de un caso concreto.'],
  ['contratos','¿Qué prueba detecta que un adaptador de pagos dejó de respetar los campos que espera el consumidor?', 'Una prueba de contrato del adaptador', 'Una prueba de colores de la interfaz', 'Una prueba que simula todo el adaptador sin llamarlo', 'Una medición del tamaño del ejecutable', 'Compara solicitudes y respuestas contra la interfaz acordada.'],
  ['decisiones','Cuando dos diseños cumplen requisitos, ¿qué registro ayuda a revisar la elección al cambiar el contexto?', 'Restricciones, alternativas, decisión y consecuencias comprobables', 'Solo el nombre de quien decidió', 'Solo el nombre del patrón elegido', 'Una lista de archivos sin motivos', 'La justificación revela qué supuesto invalidaría la decisión.']
];
const cuestionario = preguntasDiseno.map(([id,pregunta,buena,...resto], i) => {
  const explica = resto.pop(), correcta = (i*3+1)%4;
  resto.splice(correcta,0,buena);
  return { id:'diseno-'+id, pregunta, opciones:resto, correcta, explica, competencia:
    i < 9 ? 'diseno-modular' : i < 16 ? 'modelado' : i < 23 ? 'interfaces' : 'decisiones' };
});

const algoritmos = [];
function problema(id,titulo,enunciado,pruebas,py,cc,js,complejidad,estres = '') {
  algoritmos.push({ id, competencia:'complejidad', titulo, enunciado:enLista+enunciado, langs:['py','cpp','js'],
    pruebas, sol:{ py:leerPy+py, cpp:cpp(leerCpp+cc), js:leerJs+js }, complejidad, estres });
}
const crecientes = n => Array.from({length:n},(_,i)=>i);
const serie = (n,fn) => Array.from({length:n},(_,i)=>fn(i));
const A = listaCaso;
const leeKp = 'k=int(input())\n';
const leeKc = 'int k;cin>>k;\n';
const leeKj = 'const k=Number(prompt());\n';
const motorEstres = 'La solución cuadrática de contraste en Python alcanza el límite de 300.000 pasos del motor del Dojo.';

problema('frontera-repetidos','Contar ocurrencias por fronteras',
  'La lista está ordenada. La tercera línea contiene k. Muestra cuántos elementos son iguales a k. Usa dos búsquedas de frontera.',
  [A([],0,[7]),A([1,2,2,2,4],3,[2]),A([-3,-1,4],0,[3]),A(serie(2600,i=>Math.floor(i/2)),2,[800])],
  leeKp+`def frontera(inclusivo):
    l,r=0,n
    while l<r:
        m=(l+r)//2
        if a[m]<k or (inclusivo and a[m]==k):
            l=m+1
        else:
            r=m
    return l
print(frontera(True)-frontera(False))`,
  leeKc+`int l=0,r=n;
while(l<r){int m=(l+r)/2; if(a[m]<k) l=m+1; else r=m;}
int primera=l;r=n;
while(l<r){int m=(l+r)/2; if(a[m]<=k) l=m+1; else r=m;}
cout<<l-primera;`,
  leeKj+`function frontera(inclusivo){let l=0,r=n;while(l<r){const m=Math.floor((l+r)/2);if(a[m]<k||(inclusivo&&a[m]===k))l=m+1;else r=m;}return l;}
console.log(frontera(true)-frontera(false));`,
  'O(log n) para consultar; O(n) para leer.');

problema('mezcla','Mezclar dos tramos ordenados','La tercera línea contiene k. Los primeros k elementos y los siguientes n-k están ordenados por separado. Combínalos en orden ascendente. Muestra un entero por línea; en vacío no escribas.',
  [A([],'',[0]),A([1,5,2,3,7],'1\n2\n3\n5\n7',[2]),A([0,0,-2,0],'-2\n0\n0\n0',[2]),A([2,4],'2\n4',[0]),A([2,4],'2\n4',[2])],
  leeKp+`i,j=0,k
while i<k or j<n:
    if j==n or (i<k and a[i]<=a[j]):
        print(a[i])
        i+=1
    else:
        print(a[j])
        j+=1`,
  leeKc+'int i=0,j=k;while(i<k||j<n){if(j==n||(i<k&&a[i]<=a[j]))cout<<a[i++]<<endl;else cout<<a[j++]<<endl;}',
  leeKj+'let i=0,j=k;while(i<k||j<n){if(j===n||(i<k&&a[i]<=a[j]))console.log(a[i++]);else console.log(a[j++]);}',
  'O(n) tiempo y O(1) memoria adicional aparte de la entrada.');

problema('pareja-objetivo','Dos posiciones con suma objetivo','La lista está ordenada. La tercera línea es k. Muestra 1 si dos posiciones distintas suman k, o 0 si no existen.',
  [A([],0,[0]),A([3],0,[6]),A([-4,2,2,8],1,[4]),A([-4,0,3,9],1,[5]),A(crecientes(4000),0,[-1])],
  leeKp+`i,j=0,n-1
r=0
while i<j:
    s=a[i]+a[j]
    if s==k:
        r=1
        break
    if s<k:
        i+=1
    else:
        j-=1
print(r)`,
  leeKc+'int i=0,j=n-1,r=0;while(i<j){int s=a[i]+a[j];if(s==k){r=1;break;}if(s<k)i++;else j--;}cout<<r;',
  leeKj+'let i=0,j=n-1,r=0;while(i<j){const s=a[i]+a[j];if(s===k){r=1;break;}if(s<k)i++;else j--;}console.log(r);',
  'O(n) tiempo y O(1) memoria adicional.', motorEstres);

problema('subarreglos-suma','Subarreglos con suma dada','La tercera línea es k. Cuenta los subarreglos contiguos no vacíos cuya suma es k. Hay ceros y números negativos.',
  [A([],0,[2]),A([1,2,1,2],3,[3]),A([1,-1,1,-1],4,[0]),A([0,0],3,[0]),A(serie(2200,()=>0),2421100,[0])],
  leeKp+`f={0:1}
s,r=0,0
for x in a:
    s+=x
    r+=f.get(s-k,0)
    f[s]=f.get(s,0)+1
print(r)`,
  leeKc+'map<int,int> f;f[0]=1;int s=0,r=0;for(int x:a){s+=x;r+=f[s-k];f[s]++;}cout<<r;',
  leeKj+'const f=new Map([[0,1]]);let s=0,r=0;for(const x of a){s+=x;r+=f.get(s-k)??0;f.set(s,(f.get(s)??0)+1);}console.log(r);',
  'O(n) tiempo esperado con tabla hash; O(n log n) con map de C++. O(n) memoria.', motorEstres);

problema('ventana-distinta','Ventana sin repetidos','Muestra la longitud máxima de un segmento contiguo sin valores repetidos.',
  [A([],0),A([4],1),A([2,2,2],1),A([1,2,1,3,2,4],4),A(crecientes(3200),3200)],
  `ultimo={}
l,r=0,0
for i,x in enumerate(a):
    l=max(l,ultimo.get(x,-1)+1)
    ultimo[x]=i
    r=max(r,i-l+1)
print(r)`,
  'map<int,int> ultimo;int l=0,r=0;for(int i=0;i<n;i++){if(ultimo.count(a[i]))l=max(l,ultimo[a[i]]+1);ultimo[a[i]]=i;r=max(r,i-l+1);}cout<<r;',
  'const ultimo=new Map();let l=0,r=0;for(let i=0;i<n;i++){const x=a[i];l=Math.max(l,(ultimo.get(x)??-1)+1);ultimo.set(x,i);r=Math.max(r,i-l+1);}console.log(r);',
  'O(n) esperado con hash u O(n log n) con mapa ordenado; O(n) memoria.', motorEstres);

const salidaOrden = a=>a.map((_,i)=>i).sort((i,j)=>a[i]-a[j]||i-j).join('\n');
problema('orden-estable','Ordenación de índices con empate','Ordena los índices desde 0 por su valor ascendente, desempatando por índice ascendente. Muestra un índice por línea; en vacío no escribas.',
  [[],[4],[2,-1,2,-1,0],[8,8,8],serie(1800,i=>(17*i)%79)].map(a=>A(a,salidaOrden(a))),
  'for i in sorted(range(n), key=lambda i: (a[i],i)):\n    print(i)',
  'vector<pair<int,int>> p;for(int i=0;i<n;i++)p.push_back({a[i],i});sort(p.begin(),p.end(),[](const pair<int,int>& x,const pair<int,int>& y){if(x.first==y.first)return x.second<y.second;return x.first<y.first;});for(const auto& e:p)cout<<e.second<<endl;',
  'const indices=Array.from({length:n},(_,i)=>i);indices.sort((i,j)=>a[i]-a[j]||i-j);for(const i of indices)console.log(i);',
  'O(n log n) tiempo y O(n) memoria adicional.', motorEstres);

problema('subconjuntos','Contar subconjuntos por retroceso','La tercera línea es k. Cuenta los subconjuntos de posiciones cuya suma es k, incluido el vacío. Valores no negativos, n ≤ 12; posiciones de igual valor cuentan por separado.',
  [A([],1,[0]),A([2,2,0],4,[2]),A([1,2,3],2,[3]),A([5],0,[1]),A(serie(12,()=>1),924,[6])],
  leeKp+`def visita(i,s):
    if s>k:
        return 0
    if i==n:
        return 1 if s==k else 0
    return visita(i+1,s)+visita(i+1,s+a[i])
print(visita(0,0))`,
  // Pila explícita de estados (índice, suma). Conserva los dos caminos del árbol.
  leeKc+'vector<pair<int,int>> pila; pila.push_back({0,0});int total=0;while(pila.size()){auto p=pila.back();pila.pop_back();int i=p.first,s=p.second;if(s>k)continue;if(i==n){if(s==k)total++;continue;}pila.push_back({i+1,s});pila.push_back({i+1,s+a[i]});}cout<<total;',
  leeKj+'function visita(i,s){if(s>k)return 0;if(i===n)return Number(s===k);return visita(i+1,s)+visita(i+1,s+a[i]);}console.log(visita(0,0));',
  'O(2^n) en el peor caso, O(n) de pila; la poda descarta sumas superiores a k.');

const grilla = 'La lista representa una cuadrícula en orden de filas: 0 transitable, 1 muro. La tercera línea contiene el número de columnas k > 0 y n es múltiplo de k. Vecinos solo por lado. ';
const gPy = leeKp+`def vecinos(x):
    v=[]
    if x>=k:
        v.append(x-k)
    if x+k<n:
        v.append(x+k)
    if x%k>0:
        v.append(x-1)
    if x%k+1<k:
        v.append(x+1)
    return v
`;
const gCc = leeKc+'vector<int> dist(n,-1), pila;\n';
const vecinosCc = 'vector<int> v;if(x>=k)v.push_back(x-k);if(x+k<n)v.push_back(x+k);if(x%k>0)v.push_back(x-1);if(x%k+1<k)v.push_back(x+1);';
const gJs = leeKj+`function vecinos(x){const v=[];if(x>=k)v.push(x-k);if(x+k<n)v.push(x+k);if(x%k>0)v.push(x-1);if(x%k+1<k)v.push(x+1);return v;}
const d=Array(n).fill(-1);
`;
problema('distancia-cuadricula','Distancia mínima en cuadrícula',grilla+'Muestra la distancia en pasos desde la casilla 0 hasta la última, o -1 si no hay ruta, hay un extremo bloqueado o n=0.',
  [A([],-1,[1]),A([0],0,[1]),A([1],-1,[1]),A([0,1,0,1,0,0],3,[2]),A([0,1,1,0],-1,[2]),A(serie(1200,()=>0),68,[30])],
  gPy+`d=[-1]*n
if n and a[0]==0 and a[-1]==0:
    d[0]=0
    cola=[0]
    i=0
    while i<len(cola):
        x=cola[i]
        i+=1
        for y in vecinos(x):
            if a[y]==0 and d[y]<0:
                d[y]=d[x]+1
                cola.append(y)
print(d[-1] if n else -1)`,
  gCc+'if(n>0&&a[0]==0&&a[n-1]==0){dist[0]=0;pila.push_back(0);for(int i=0;i<pila.size();i++){int x=pila[i];'+vecinosCc+
  'for(int y:v)if(a[y]==0&&dist[y]<0){dist[y]=dist[x]+1;pila.push_back(y);}}}cout<<(n ? dist[n-1] : -1);',
  gJs+'if(n&&a[0]===0&&a[n-1]===0){d[0]=0;const cola=[0];for(let i=0;i<cola.length;i++){const x=cola[i];for(const y of vecinos(x))if(a[y]===0&&d[y]<0){d[y]=d[x]+1;cola.push(y);}}}console.log(n?d[n-1]:-1);',
  'BFS O(n) tiempo y O(n) memoria con una cola de índice creciente; evita desplazar la primera posición.');

problema('componentes-cuadricula','Componentes conexas en cuadrícula',grilla+'Cuenta las regiones transitables conectadas.',
  [A([],0,[1]),A([1],0,[1]),A([0,1,1,0],2,[2]),A([0,0,1,0,1,0,0,0,0],1,[3]),A(serie(900,i=>(i+Math.floor(i/30))%2),450,[30])],
  gPy+`visto=[False]*n
r=0
for i in range(n):
    if a[i]==0 and not visto[i]:
        r+=1
        pila=[i]
        visto[i]=True
        while pila:
            x=pila.pop()
            for y in vecinos(x):
                if a[y]==0 and not visto[y]:
                    visto[y]=True
                    pila.append(y)
print(r)`,
  gCc+'int r=0;for(int i=0;i<n;i++)if(a[i]==0&&dist[i]<0){r++;dist[i]=0;pila.push_back(i);while(pila.size()){int x=pila.back();pila.pop_back();'+vecinosCc+
  'for(int y:v)if(a[y]==0&&dist[y]<0){dist[y]=0;pila.push_back(y);}}}cout<<r;',
  gJs+'let r=0;for(let i=0;i<n;i++)if(a[i]===0&&d[i]<0){r++;d[i]=0;const pila=[i];while(pila.length){const x=pila.pop();for(const y of vecinos(x))if(a[y]===0&&d[y]<0){d[y]=0;pila.push(y);}}}console.log(r);',
  'DFS iterativa O(n) tiempo y O(n) memoria.');

problema('cambio-minimo','Cambio mínimo','Los valores son denominaciones positivas. La tercera línea contiene k entre 0 y 700. Con monedas de uso ilimitado, muestra la cantidad mínima para sumar k o -1 si no se puede.',
  [A([],0,[0]),A([], -1,[5]),A([1,3,4],2,[6]),A([2,4],-1,[7]),A([1,7,11],64,[700])],
  leeKp+`d=[k+1]*(k+1)
d[0]=0
for i in range(1,k+1):
    for moneda in a:
        if moneda<=i:
            d[i]=min(d[i],1+d[i-moneda])
print(d[k] if d[k]<=k else -1)`,
  leeKc+'vector<int> d(k+1,k+1);d[0]=0;for(int i=1;i<=k;i++)for(int m:a)if(m<=i)d[i]=min(d[i],1+d[i-m]);cout<<(d[k]<=k?d[k]:-1);',
  leeKj+'const d=Array(k+1).fill(k+1);d[0]=0;for(let i=1;i<=k;i++)for(const m of a)if(m<=i)d[i]=Math.min(d[i],1+d[i-m]);console.log(d[k]<=k?d[k]:-1);',
  'Programación dinámica O(nk) tiempo y O(k) memoria.');

problema('no-adyacentes','Suma máxima sin adyacencias','Elige posiciones no adyacentes para maximizar su suma. Puedes elegir ninguna. Muestra la suma máxima.',
  [A([],0),A([-5,-8],0),A([2,9,4,1,7],16),A([6,10,6],12),A(serie(8000,()=>1),4000)],
  `previo,actual=0,0
for x in a:
    previo,actual=actual,max(actual,previo+x)
print(actual)`,
  'int prev=0,act=0;for(int x:a){int siguiente=max(act,prev+x);prev=act;act=siguiente;}cout<<act;',
  'let previo=0,actual=0;for(const x of a)[previo,actual]=[actual,Math.max(actual,previo+x)];console.log(actual);',
  'DP O(n) tiempo y O(1) espacio adicional.', 'La recursión exhaustiva sin memoización alcanza el límite de 150 llamadas activas del motor del Dojo.');

problema('subsecuencia-creciente','Subsecuencia creciente más larga','Muestra la longitud de la subsecuencia estrictamente creciente más larga. Las posiciones elegidas pueden ser no contiguas.',
  [A([],0),A([5,5,5],1),A([2,5,1,4,8,3,9],4),A([4,3,2,1],1),A(crecientes(2800),2800)],
  `colas=[]
for x in a:
    l,r=0,len(colas)
    while l<r:
        m=(l+r)//2
        if colas[m]<x:
            l=m+1
        else:
            r=m
    if l==len(colas):
        colas.append(x)
    else:
        colas[l]=x
print(len(colas))`,
  'vector<int> colas;for(int x:a){int l=0,r=colas.size();while(l<r){int m=(l+r)/2;if(colas[m]<x)l=m+1;else r=m;}if(l==colas.size())colas.push_back(x);else colas[l]=x;}cout<<colas.size();',
  'const colas=[];for(const x of a){let l=0,r=colas.length;while(l<r){const m=Math.floor((l+r)/2);if(colas[m]<x)l=m+1;else r=m;}colas[l]=x;}console.log(colas.length);',
  'O(n log n) tiempo y O(n) memoria. Mantiene el mínimo final para cada longitud.', motorEstres);

const integracion = {
  id:'solicitudes-stock', competencia:'integracion-fullstack', lang:'php', titulo:'Solicitudes de inventario',
  enunciado:'Construye un formulario accesible para solicitar inventario, un cliente JavaScript que envíe POST a api.php y una API PHP que consulte catalogo.php y decida en dominio.php. El catálogo inicial es pluma=5 y papel=12. La cantidad debe ser un entero positivo; una solicitud aceptada devuelve {"ok":true,"restante":n}; datos inválidos, producto desconocido y stock insuficiente devuelven {"ok":false,"error":codigo} con códigos cantidad, producto y stock, y estados HTTP 422, 404 y 409 respectivamente. La solicitud calcula disponibilidad para una simulación con catálogo fijo. Usa texto literal para mostrar el resultado del servidor y muestra un mensaje claro si se cae la red.',
  archivos:{ 'index.html':'<!doctype html><html lang="es"><title>Inventario</title></html>', 'cliente.js':'', 'api.php':'<?php', 'catalogo.php':'<?php', 'dominio.php':'<?php' },
  entrada:'index.html',
  solucion:{
    'index.html':`<!doctype html>
<html lang="es">
<head><meta charset="utf-8"><title>Solicitudes de inventario</title><script src="cliente.js" defer></script></head>
<body><main><h1>Solicitudes de inventario</h1>
<form id="solicitud"><label for="producto">Producto</label><input id="producto" name="producto" required>
<label for="cantidad">Cantidad</label><input id="cantidad" name="cantidad" type="number" min="1" step="1" required>
<button type="submit">Consultar disponibilidad</button></form>
<p id="resultado" role="status"></p></main></body></html>`,
    'cliente.js':`const form = document.querySelector('#solicitud');
const resultado = document.querySelector('#resultado');
form.addEventListener('submit', async evento => {
  evento.preventDefault();
  resultado.textContent = 'Consultando…';
  try {
    const respuesta = await fetch('api.php', { method:'POST', body:new FormData(form) });
    const datos = await respuesta.json();
    resultado.textContent = datos.ok ? 'Disponible. Restan ' + datos.restante : 'Solicitud rechazada: ' + datos.error;
  } catch {
    resultado.textContent = 'No se pudo consultar el inventario.';
  }
});`,
    'catalogo.php':"<?php function catalogo(){return ['pluma'=>5, 'papel'=>12];}",
    'dominio.php':`<?php
function solicita(array $stock, string $producto, string $cantidad): array {
    $n = filter_var($cantidad, FILTER_VALIDATE_INT, ['options'=>['min_range'=>1]]);
    if ($n === false) return [422, ['ok'=>false,'error'=>'cantidad']];
    if (!array_key_exists($producto, $stock)) return [404, ['ok'=>false,'error'=>'producto']];
    if ($n > $stock[$producto]) return [409, ['ok'=>false,'error'=>'stock']];
    return [200, ['ok'=>true,'restante'=>$stock[$producto]-$n]];
}`,
    'api.php':`<?php
require_once __DIR__.'/catalogo.php';
require_once __DIR__.'/dominio.php';
header('Content-Type: application/json; charset=utf-8');
$producto = $_POST['producto'] ?? '';
$cantidad = $_POST['cantidad'] ?? '';
[$estado,$respuesta] = solicita(catalogo(), is_string($producto) ? $producto : '', is_string($cantidad) ? $cantidad : '');
http_response_code($estado);
echo json_encode($respuesta);`
  },
  pruebas:{
    api:[
      { post:{producto:'pluma',cantidad:'5'}, estado:200, json:{ok:true,restante:0} },
      { post:{producto:'papel',cantidad:'1'}, estado:200, json:{ok:true,restante:11} },
      { post:{producto:'papel',cantidad:'13'}, estado:409, json:{ok:false,error:'stock'} },
      { post:{producto:'pluma',cantidad:'0'}, estado:422, json:{ok:false,error:'cantidad'} },
      { post:{producto:'pluma',cantidad:'2.5'}, estado:422, json:{ok:false,error:'cantidad'} },
      { post:{producto:'otra',cantidad:'1'}, estado:404, json:{ok:false,error:'producto'} }
    ],
    interfaz:{ formulario:'#solicitud', salida:'#resultado', endpoint:'api.php', campos:['producto','cantidad'] }
  }
};

// Las opciones de «entrada» se ejecutan contra el contrato en la suite.
const casosRevisionExamen = [
  ['minimo', 'Se admite a partir de 18 años, inclusive.', ['17', '18', '19', '30'], 1, [0, 1, 1, 1], 'El límite inclusivo quedó convertido en un límite estricto.',
    ['int(x > 18)', 'Number(x > 18)', '(int) ($x > 18)']],
  ['cupo', 'Una reserva ocupa como máximo 5 plazas y debe ocupar al menos una.', ['1', '3', '5', '6'], 3, [1, 1, 1, 0], 'La comparación acepta una plaza por encima del máximo.',
    ['int(1 <= x <= 6)', 'Number(x >= 1 && x <= 6)', '(int) ($x >= 1 && $x <= 6)']],
  ['minutos', 'Convierte minutos a segundos, sin redondear.', ['0', '1', '2', '3'], 3, [0, 60, 120, 180], 'La rama de tres minutos devuelve minutos en vez de segundos.',
    ['x if x == 3 else x * 60', 'x === 3 ? x : x * 60', '$x === 3 ? $x : $x * 60']],
  ['inventario', 'Una venta válida descuenta una unidad de un saldo positivo. El saldo mínimo es cero.', ['0', '1', '2', '3'], 0, [0, 0, 1, 2], 'Falta tratar el saldo cero antes de descontar.',
    ['x - 1', 'x - 1', '$x - 1']]
];
const lenguajesRevision = ['py', 'js', 'php'];
const entradasRevision = casosRevisionExamen.flatMap(([id, contrato, opciones, correcta, esperadas, explica, expresiones]) =>
  lenguajesRevision.map((lang, i) => ({
    id: `revision-examen-${lang}-${id}`, lang,
    codigo: [`def responde(x):\n    return ${expresiones[i]}`, `function responde(x) { return ${expresiones[i]}; }`,
      `<?php\nfunction responde(int $x): int { return ${expresiones[i]}; }`][i],
    pregunta: contrato + ' ¿Con qué entrada se incumple ese contrato?',
    opciones, correcta, explica, caso: { esperadas }
  })));
const comentariosRevision = [
  ['py', 'sql', 'def cuota(db, correo):\n    return db.execute("SELECT cuota FROM cuentas WHERE correo = \'" + correo + "\'")',
    'correo llega desde el formulario. ¿Qué comentario identifica el riesgo?',
    ['El tipo de cuota debe ser decimal.', 'El correo se concatena en la consulta. Debe pasarse como parámetro.', 'El nombre de la función oculta la variable de conexión.', 'SELECT requiere paginación.'], 1,
    'Los datos externos deben tratarse como un valor enlazado, separado de la sintaxis SQL.'],
  ['py', 'copia', 'def agrega(etiquetas, nueva):\n    original = etiquetas\n    original.append(nueva)\n    return original',
    'La función debe devolver otra lista y preservar la entrada. ¿Cuál es el defecto?',
    ['El alias modifica la lista recibida.', 'append ordena la lista.', 'return elimina la última entrada.', 'El nombre nueva es una palabra reservada.'], 0,
    'Asignar la referencia a otra variable conserva el mismo objeto mutable.'],
  ['py', 'errores', 'def carga(archivo):\n    try:\n        return lee_configuracion(archivo)\n    except Exception:\n        return {}',
    'Sólo debe usar la configuración vacía cuando el archivo no existe. ¿Qué revisión corresponde?',
    ['El bloque try convierte las claves a cadenas.', 'Un diccionario vacío se reutiliza entre llamadas.', 'Los errores de formato o lectura también se silencian.', 'La función debe devolver siempre una lista.'], 2,
    'La excepción genérica hace indistinguibles una ausencia prevista y un fallo real.'],
  ['py', 'pruebas', 'def tiene_stock(cantidad):\n    return cantidad > 1',
    'Debe admitir una unidad. ¿Qué prueba identifica directamente la regresión?',
    ['assert tiene_stock(4)', 'assert not tiene_stock(0)', 'assert not tiene_stock(-1)', 'assert tiene_stock(1)'], 3,
    'La frontera de una unidad es precisamente la admitida por el contrato y excluida por > 1.',
    { esperadas: [1, 0, 0, 1], valores: [4, 0, -1, 1], funcion: 'tiene_stock' }],
  ['js', 'xss', 'function pinta(nombre, nodo) {\n  nodo.innerHTML = nombre;\n}',
    'nombre procede del usuario y debe mostrarse como texto literal. ¿Qué cambio corrige el defecto?',
    ['Convertir nombre a String antes de asignarlo a innerHTML.', 'Asignar el valor a textContent.', 'Usar una interpolación en lugar de una asignación.', 'Mover la asignación a otra función.'], 1,
    'textContent inserta texto literal y evita que el navegador interprete el dato como marcado.'],
  ['js', 'orden', 'function ascendente(numeros) {\n  return [...numeros].sort();\n}',
    'Se necesita orden numérico ascendente y conservar la entrada. ¿Qué revisión es correcta?',
    ['La copia modifica el arreglo original.', 'sort siempre cambia los números a cadenas en el resultado.', 'Falta un comparador numérico.', 'sort ordena en sentido descendente por defecto.'], 2,
    'El orden por defecto compara representaciones de texto. La copia sí protege la entrada.'],
  ['js', 'asincronia', 'async function guardarYConfirmar(registro) {\n  repositorio.guarda(registro);\n  return "guardado";\n}',
    'guarda devuelve una promesa y puede rechazarla. La confirmación sólo debe llegar tras persistir. ¿Cuál es el defecto?',
    ['El literal de retorno se convierte en JSON.', 'El nombre de la función oculta el registro.', 'async bloquea siempre el hilo principal.', 'No espera la promesa de guarda ni propaga su rechazo.'], 3,
    'Sin await ni un encadenamiento, se devuelve la confirmación mientras la escritura aún puede fallar.'],
  ['js', 'nulos', 'function disponible(cantidad) {\n  return cantidad || 10;\n}',
    'El valor por defecto sólo corresponde a null o undefined. ¿Qué comentario describe el defecto?',
    ['Un cero válido recibe el valor por defecto.', 'El resultado siempre es booleano.', 'null se devuelve sin tratar.', 'El número 10 se asigna al parámetro.'], 0,
    'El operador || sustituye todos los valores falsy, incluido el cero válido.'],
  ['php', 'validacion', '<?php\nfunction filas(array $consulta): int { return (int) $consulta["limite"]; }',
    'El límite de filas debe ser un entero entre 1 y 100. ¿Qué comentario identifica el riesgo?',
    ['Los arrays no pueden contener números en PHP.', 'El valor de retorno debe ser un array.', 'Convertir a entero no valida el rango permitido.', 'El nombre de la clave debe escribirse en mayúsculas.'], 2,
    'El cast no rechaza límites negativos o excesivos. Hay que validar antes de consultar.'],
  ['php', 'html', '<?php\nfunction titulo(string $nombre): string { return "<h1>" . $nombre . "</h1>"; }',
    'El nombre llega del formulario y se imprime como texto dentro de h1. ¿Qué revisión corresponde?',
    ['Hay que usar una variable global.', 'Hay que escapar el texto al construir el HTML.', 'Hay que quitar el cierre de h1.', 'Hay que convertir nombre a entero.'], 1,
    'Codificar caracteres de marcado en la salida preserva el nombre como texto literal.'],
  ['php', 'ausencia', '<?php\nfunction saldo(array $linea): int { return $linea["saldo"] ?: 50; }',
    'El valor cero es válido. El valor por defecto se usa cuando falta la clave. ¿Cuál es el defecto?',
    ['El tipo de retorno no permite 50.', 'PHP copia la clave aunque falte.', 'El operador cambia todos los saldos positivos a 50.', 'La condición trata el cero como falta de valor.'], 3,
    'La variante corta del ternario comprueba verdad lógica. Una comprobación de ausencia mantiene el cero.'],
  ['php', 'autorizacion', '<?php\nfunction ficha($usuario, int $id, $repo) { return $repo->busca($id); }',
    'Sólo se pueden leer fichas propias. El repositorio busca por identificador sin comprobar permisos. ¿Qué revisión importa?',
    ['Antes de devolver la ficha hay que comprobar si pertenece al usuario.', 'El repositorio debe convertir el identificador en texto.', 'La función debe aceptar sólo un argumento.', 'El identificador debe ir antes de usuario.'], 0,
    'La consulta ignora el usuario. La comprobación de pertenencia debe formar parte del acceso.']
].map(([lang, id, codigo, pregunta, opciones, correcta, explica, caso]) =>
  ({ id: `revision-examen-${lang}-${id}`, lang, codigo, pregunta, opciones, correcta, explica, ...(caso && { caso }) }));
const revisionExamen = [...entradasRevision, ...comentariosRevision];

// Banco de ascensos por lenguaje. Los rangos generales conservan sus propios proyectos.
const pasoNivel = (id, enunciado, pruebas, sol, extras) => ({ id, enunciado, pruebas, sol, ...extras });
const aplicacionNivel = {
  id: 'resumen-medidas',
  titulo: 'Informe de mediciones',
  pasos: [
    pasoNivel('entrada-medidas', 'Lee cuántas mediciones habrá y luego un dato por línea. Acepta solo líneas con uno o más dígitos del 0 al 9. Muestra cuántos son válidos y cuántos se rechazaron, separados por un espacio.',
      [caso([0], '0 0'), caso([1, 0], '1 0'), caso([4, 4, -1, 'x', 2], '2 2'), caso([3, '3 4', '', '04'], '1 2')],
      { py: 'def valido(s):\n    if not s:\n        return False\n    for c in s:\n        if c not in "0123456789":\n            return False\n    return True\nv = 0\nn = int(input())\nfor _ in range(n):\n    if valido(input()):\n        v += 1\nprint(v, n-v)',
        cpp: cpp('int n,v=0;string s;cin>>n;getline(cin,s);for(int i=0;i<n;i++){getline(cin,s);if(valido(s))v++;}cout<<v<<" "<<n-v;',
          'bool valido(string s){if(s.length()==0)return false;for(int i=0;i<s.length();i++)if(s[i]<\'0\'||s[i]>\'9\')return false;return true;}') }),
    pasoNivel('regla-medidas', 'Lee n y una lista de n enteros válidos separados por espacios. Calcula la cantidad y la suma con una función. Muestra ambos valores separados por un espacio.',
      [listaCaso([], '0 0'), listaCaso([0], '1 0'), listaCaso([4, 2, 9, 4], '4 19')],
      { py: leerPy + 'def resumen(a):\n    return len(a), sum(a)\ncantidad, total = resumen(a)\nprint(cantidad, total)',
        cpp: cpp(leerCpp + 'cout<<a.size()<<" "<<total(a);', 'int total(const vector<int>& a){int s=0;for(int x:a)s+=x;return s;}') }),
    pasoNivel('informe-medidas', 'Integra entrada, validación e informe. Lee n y luego n datos (cada uno contiene como máximo cinco caracteres). Acepta solo dígitos de 0 a 9. Muestra tres líneas con «Válidas: », «Rechazadas: » y «Suma: » seguidas de sus valores.',
      [caso([0], 'Válidas: 0\nRechazadas: 0\nSuma: 0'), caso([2, 'x', '-1'], 'Válidas: 0\nRechazadas: 2\nSuma: 0'),
        caso([5, '-1', '003', '2a', 10, 0], 'Válidas: 3\nRechazadas: 2\nSuma: 13'),
        caso([3, '3 4', '', '04'], 'Válidas: 1\nRechazadas: 2\nSuma: 4')],
      { py: 'def medir(s):\n    if not s:\n        return -1\n    for c in s:\n        if c not in "0123456789":\n            return -1\n    return int(s)\ndef informe(a, r):\n    print("Válidas:", len(a))\n    print("Rechazadas:", r)\n    print("Suma:", sum(a))\nn = int(input())\na = []\nfor _ in range(n):\n    m = medir(input())\n    if m >= 0:\n        a.append(m)\ninforme(a, n-len(a))',
        cpp: cpp('int n,validas=0,suma=0;string s;cin>>n;getline(cin,s);for(int i=0;i<n;i++){getline(cin,s);int m=medir(s);if(m>=0){validas++;suma+=m;}}informe(validas,n-validas,suma);',
          'int medir(string s){if(s.length()==0)return -1;int v=0;for(int i=0;i<s.length();i++){if(s[i]<\'0\'||s[i]>\'9\')return -1;v=v*10+s[i]-\'0\';}return v;}\nvoid informe(int a,int r,int s){cout<<"Válidas: "<<a<<endl<<"Rechazadas: "<<r<<endl<<"Suma: "<<s;}') })
  ]
};

const reparacionesNivel = [
  pasoNivel('repara-umbral', 'Repara el conteo de valores mayores o iguales a 5. Los valores se leen como una lista de n enteros separados por espacios. Muestra el conteo.',
    [listaCaso([], 0), listaCaso([1, 4, 6, 8], 2), listaCaso([5, 5, 6, 4], 3)],
    { py: leerPy + 'print(sum(1 for x in a if x >= 5))',
      cpp: cpp(leerCpp + 'int cantidad=0;for(int x:a)if(x>=5)cantidad++;cout<<cantidad;') },
    { mutacion: ['>= 5', '> 5', '>=5', '>5'] }),
  pasoNivel('repara-maximo', 'Repara el cálculo del máximo. Lee n y después n enteros separados por espacios. Muestra el máximo, o 0 si la lista está vacía.',
    [listaCaso([], 0), listaCaso([0, 6, 2], 6), listaCaso([-4, -7, -2], -2)],
    { py: leerPy + 'm = a[0] if a else 0\nfor x in a:\n    if x > m:\n        m = x\nprint(m)',
      cpp: cpp(leerCpp + 'int m=n?a[0]:0;for(int x:a)if(x>m)m=x;cout<<m;') },
    { mutacion: ['a[0] if a else 0', '0', 'n?a[0]:0', '0'] })
];
for (const paso of reparacionesNivel) {
  const [py, bugPy, cc, bugCc] = paso.mutacion;
  paso.inicio = { py: paso.sol.py.replace(py, bugPy), cpp: paso.sol.cpp.replace(cc, bugCc) };
  delete paso.mutacion;
}

function suiteNivel(id, enunciado, funciones, pruebas) {
  const envoltorio = {
    py: 'print("pasa" if prueba() else "falla")',
    cpp: 'int main(){cout<<(prueba()?"pasa":"falla");}'
  };
  const sol = {
    py: 'def prueba():\n    return ' + pruebas.map(([llamada, esperado]) => llamada + ' == ' + esperado).join(' and '),
    cpp: 'bool prueba(){return ' + pruebas.map(([llamada, esperado]) => llamada + ' == ' + esperado).join(' && ') + ';}'
  };
  return pasoNivel(id, enunciado + ' Escribe solo la función prueba sin parámetros. Debe devolver verdadero si todas tus comprobaciones se cumplen. No leas entradas ni imprimas.',
    [], sol, { suite: { funciones, envoltorio } });
}
const suitesNivel = [
  suiteNivel('prueba-recorte', 'Comprueba recorta(n). Devuelve 0 debajo de 0, el propio n entre 0 y 100, y 100 por encima.',
    {
      py: ['def recorta(n): return max(0, min(100, n))', 'def recorta(n): return min(100, n)', 'def recorta(n): return max(0, n)', 'def recorta(n): return 0',
        'def recorta(n): return 1 if n == 0 else max(0, min(100, n))', 'def recorta(n): return 99 if n == 100 else max(0, min(100, n))'],
      cpp: ['int recorta(int n){return n<0?0:(n>100?100:n);}', 'int recorta(int n){return n>100?100:n;}', 'int recorta(int n){return n<0?0:n;}', 'int recorta(int n){return 0;}',
        'int recorta(int n){return n==0?1:(n<0?0:(n>100?100:n));}', 'int recorta(int n){return n==100?99:(n<0?0:(n>100?100:n));}']
    }, [['recorta(-1)', 0], ['recorta(0)', 0], ['recorta(20)', 20], ['recorta(100)', 100], ['recorta(101)', 100]]),
  suiteNivel('prueba-intervalo', 'Comprueba hayCupo(n, capacidad). Devuelve 1 cuando n es no negativo y estrictamente menor que la capacidad. En otro caso devuelve 0.',
    {
      py: ['def hayCupo(n,c): return int(0 <= n < c)', 'def hayCupo(n,c): return int(0 <= n <= c)',
        'def hayCupo(n,c): return int(n < c)', 'def hayCupo(n,c): return int(0 < n < c)'],
      cpp: ['int hayCupo(int n,int c){return 0<=n&&n<c;}', 'int hayCupo(int n,int c){return 0<=n&&n<=c;}',
        'int hayCupo(int n,int c){return n<c;}', 'int hayCupo(int n,int c){return 0<n&&n<c;}']
    }, [['hayCupo(0, 2)', 1], ['hayCupo(2, 2)', 0], ['hayCupo(-1, 2)', 0], ['hayCupo(0, 0)', 0]])
];

function delegacionNivel(id, titulo, publica, auxiliar, regla, expresiones, casos) {
  const nombres = publica.map(n => n + '(n)').join(' y ');
  const llamadaPy = publica.map(n => 'print(' + n + '(int(input())))').join('\n');
  const llamadaCc = 'int main(){int n;cin>>n;cout<<' + publica[0] + '(n)<<endl;cin>>n;cout<<' + publica[1] + '(n);}';
  const py = 'def ' + auxiliar + '(n):\n    return ' + expresiones.py + '\n' +
    publica.map(n => 'def ' + n + '(n):\n    return ' + auxiliar + '(n)').join('\n');
  const cc = 'int ' + auxiliar + '(int n){return ' + expresiones.cpp + ';}\n' +
    publica.map(n => 'int ' + n + '(int n){return ' + auxiliar + '(n);}').join('\n');
  const inicio = {
    py: publica.map(n => 'def ' + n + '(n):\n    return ' + expresiones.py).join('\n'),
    cpp: publica.map(n => 'int ' + n + '(int n){return ' + expresiones.cpp + ';}').join('\n')
  };
  return pasoNivel(id, titulo + '. Conserva las funciones ' + nombres + '. ' + regla +
    ' Extrae la regla a ' + auxiliar + '(n) y haz que ambas funciones solo devuelvan su resultado. Escribe las definiciones, sin programa principal.',
    casos.map(([entradas, salida]) => caso(entradas, salida)), { py, cpp: cc },
    { inicio, llamadas: { py: llamadaPy, cpp: llamadaCc }, delegacion: { publica, auxiliar } });
}
const refactorNivel = [
  delegacionNivel('refactor-recargo', 'Unifica el recargo', ['importeCaja', 'importeWeb'], 'conRecargo',
    'Si n supera 100, suma 10. Para los demás valores conserva n.', { py: 'n + 10 if n > 100 else n', cpp: 'n>100?n+10:n' },
    [[[100, 101], '100\n111'], [[1000, 0], '1010\n0'], [[-8, 130], '-8\n140']]),
  delegacionNivel('refactor-cupo', 'Unifica los límites de cupo', ['cupoCurso', 'cupoTaller'], 'cupoPermitido',
    'Limita n al intervalo cerrado de 0 a 30.', { py: '0 if n < 0 else (30 if n > 30 else n)', cpp: 'n<0?0:(n>30?30:n)' },
    [[[30, 31], '30\n30'], [[-1, 17], '0\n17'], [[4, -10], '4\n0']])
];

function disenoNivel(id, titulo, regla, funciones, fuente, lecturas, ejemplos) {
  const { unidad, flujo, py, cc } = funciones;
  const verUnidad = {
    py: 'print(' + unidad + '(int(input())))',
    cpp: 'int main(){int n;cin>>n;cout<<' + unidad + '(n);}'
  };
  const verFlujo = {
    py: 'n = int(input())\nm = int(input())\nprint(' + flujo + '(n, m))',
    cpp: 'int main(){int n,m;cin>>n>>m;cout<<' + flujo + '(n,m);}'
  };
  return [
    pasoNivel(id + '-unidad', titulo + '. Define solo ' + unidad + ' con un parámetro entero n. ' + regla,
      lecturas.map(([entrada, salida]) => caso([entrada], salida)), { py, cpp: cc }, { llamadas: verUnidad }),
    pasoNivel(id + '-flujo', 'Integra ' + unidad + ' con ' + flujo + '(n, m). ' + fuente.instruccion +
      ' Escribe ambas funciones y deja la lectura y la salida al programa que te llama.',
      ejemplos.map(([entradas, salida]) => caso(entradas, salida)), { py: py + '\n' + fuente.py, cpp: cc + '\n' + fuente.cpp },
      { llamadas: verFlujo, unitarias: { llamadas: verUnidad, pruebas: lecturas.map(([entrada, salida]) => caso([entrada], salida)) } })
  ];
}
const disenoRuta = [
  ...disenoNivel('diseno-envios', 'Sistema de envíos', 'Devuelve el precio de la banda de peso: menos de 1 devuelve 0, de 1 a 10 devuelve 5 y de 11 a 30 devuelve 9. Por encima de 30 devuelve 0.',
    { unidad: 'tarifa', flujo: 'cotiza', py: 'def tarifa(n):\n    if n < 1 or n > 30:\n        return 0\n    return 5 if n <= 10 else 9',
      cc: 'int tarifa(int n){if(n<1||n>30)return 0;return n<=10?5:9;}' },
    { instruccion: 'Si alguno de los dos paquetes se rechaza, devuelve -1. En otro caso devuelve la suma de las dos tarifas.',
      py: 'def cotiza(n, m):\n    a,b = tarifa(n),tarifa(m)\n    return -1 if a == 0 or b == 0 else a+b',
      cpp: 'int cotiza(int n,int m){int a=tarifa(n),b=tarifa(m);return a==0||b==0?-1:a+b;}' },
    [[0, 0], [1, 5], [10, 5], [11, 9], [30, 9], [31, 0]], [[[2, 6], 10], [[11, 10], 14], [[21, 25], 18], [[0, 10], -1], [[1, 31], -1]]),
  ...disenoNivel('diseno-prestamos', 'Sistema de préstamos', 'Devuelve los días permitidos según membresía: 0 devuelve 7 días, 1 devuelve 14. Otro valor devuelve 0.',
    { unidad: 'plazo', flujo: 'fechaDevolucion', py: 'def plazo(n):\n    return 7 if n == 0 else (14 if n == 1 else 0)',
      cc: 'int plazo(int n){return n==0?7:(n==1?14:0);}' },
    { instruccion: 'Recibe el tipo de membresía n y el día inicial m. Devuelve el día inicial más el plazo. Devuelve -1 si el tipo no existe o el día es negativo.',
      py: 'def fechaDevolucion(n, m):\n    d = plazo(n)\n    return -1 if m < 0 or d == 0 else m+d',
      cpp: 'int fechaDevolucion(int n,int m){int d=plazo(n);return m<0||d==0?-1:m+d;}' },
    [[-1, 0], [0, 7], [1, 14], [2, 0]], [[[0, 0], 7], [[1, 10], 24], [[2, 10], -1], [[0, -1], -1]])
];

const casosNiveles = [
  [6, 'validacion-limite', 'Al contar valores válidos del 0 al 10, ¿qué par distingue una comparación inclusiva bien hecha de otra que rechaza el 10?', '9 y 10', '3 y 5', '11 y 12'],
  [7, 'busqueda-costo', 'Una lista de un millón de elementos ya está ordenada y quieres saber si contiene un valor. ¿Qué alternativa evita recorrer toda la lista?', 'Búsqueda binaria', 'Búsqueda lineal', 'Ordenar de nuevo'],
  [7, 'recursion-base', 'Una función recursiva procesa la lista desde el índice i. ¿Cuál es el caso base que también cubre la lista vacía?', 'i == longitud', 'i == longitud - 1', 'i > longitud'],
  [8, 'contrato', '¿Dónde se debe convertir una línea de entrada a entero antes de llamar a una función que recibe números?', 'En la capa de entrada', 'Dentro de la salida a pantalla', 'Después de imprimir el informe'],
  [8, 'integracion-error', '¿Qué prueba distingue si la validación y la suma están correctamente conectadas?', 'Con datos válidos e inválidos juntos, solo se suman los válidos', 'Con cero datos, se imprime algo', 'Se comprueba el nombre de cada función'],
  [9, 'revision-umbral', 'La condición usa x > 5 y el contrato acepta x >= 5. ¿Con qué entrada se reproduce la diferencia?', '5', '6', '4'],
  [9, 'revision-maximo', 'El máximo se inicializa en 0 y la lista siempre contiene al menos un dato. ¿Qué entrada reproduce el error?', '[-4, -7, -2]', '[0, 7, -2]', '[7, 4, 2]'],
  [10, 'mutante-igual', 'Una implementación incorrecta acepta n igual a capacidad. ¿Qué comprobación la detecta?', 'hayCupo(2, 2) devuelve 0', 'hayCupo(1, 2) devuelve 1', 'hayCupo(3, 2) devuelve 0'],
  [10, 'mutante-negativo', 'Una versión incorrecta de recorta devuelve el negativo sin cambiarlo. ¿Qué par entrada/salida la distingue?', '-1 → 0', '0 → 0', '101 → 100'],
  [11, 'regresion-recargo', 'Si el recargo aplica solo cuando n supera 100, ¿qué prueba detecta que una función pública cambió el límite al refactorizar?', 'importeWeb(100) devuelve 100', 'importeWeb(101) devuelve 111', 'importeWeb(0) devuelve 0'],
  [11, 'regresion-cupo', 'Si el cupo se limita a 30, ¿qué prueba reproduce el fallo de una función que devuelve la entrada directamente?', 'cupoCurso(31) devuelve 30', 'cupoCurso(20) devuelve 20', 'cupoCurso(30) devuelve 30'],
  [13, 'ventana-distinta', '¿Qué información permite mover el inicio de una ventana hasta después del duplicado sin volver a recorrerla?', 'El último índice de cada valor', 'El valor más pequeño de la ventana', 'La suma total de la entrada'],
  [13, 'prefijos', 'Al contar subarreglos con suma k, el prefijo actual vale s. ¿Qué prefijos anteriores pueden iniciar un subarreglo válido?', 'Los que valen s − k', 'Los que valen k − s', 'Solo los que valen cero']
];
const decisionesNivel = casosNiveles.map(([nivel, id, pregunta, correcta, ...distractores]) =>
  ({ nivel, id, pregunta, opciones: [correcta, ...distractores], correcta: 0 }));

const ordenSubsecuencia = { ...algoritmos.find(t => t.id === 'subsecuencia-creciente') };
ordenSubsecuencia.enunciado += ' En el motor del Dojo, programa la búsqueda binaria con un bucle.';

const proyectosNiveles = {
  6: { id: 'modela-inventario', titulo: 'Consultas de inventario', pasos: tareas.filter(t => ['diccionarios-3', 'excepciones-3'].includes(t.id)) },
  7: { id: 'demuestra-algoritmos', titulo: 'Búsqueda, orden y recursión',
    pasos: [...tareas.filter(t => ['recursion-3', 'algoritmos-clasicos-3'].includes(t.id)), algoritmos.find(t => t.id === 'mezcla')] },
  8: aplicacionNivel,
  9: { id: 'depura-programas', titulo: 'Repara dos programas', pasos: reparacionesNivel },
  10: { id: 'pruebas-de-contrato', titulo: 'Pruebas que detectan defectos', pasos: suitesNivel },
  11: { id: 'refactoriza-programas', titulo: 'Dos refactorizaciones verificables', pasos: refactorNivel },
  12: { id: 'disena-sistemas', titulo: 'Contratos para dos sistemas', pasos: disenoRuta },
  13: { id: 'eficiencia', titulo: 'Cuatro problemas de eficiencia',
    pasos: ['pareja-objetivo', 'subarreglos-suma', 'ventana-distinta', 'subsecuencia-creciente']
      .map((id, i) => ({ ...(id === 'subsecuencia-creciente' ? ordenSubsecuencia : algoritmos.find(t => t.id === id)), presupuesto: [{ py: 35000, cpp: 50000 }, { py: 18000, cpp: 25000 },
        { py: 45000, cpp: 36000 }, { py: 160000, cpp: 200000 }][i] })) }
};

function planNivel(nivel) {
  if (!proyectosNiveles[nivel]) return null;
  const grupos = nivel === 6 || nivel === 7 ? porCompetencia(nivel).map(({ id, titulo }) => ({
    id, titulo, tareas: tareas.filter(t => t.competencia === id).slice(0, 2),
    preguntas: [lectura.find(t => t.competencia === id)]
  })) : [];
  const preguntas = nivel === 12 ? ['diseno-modular', 'modelado', 'interfaces', 'decisiones']
    .flatMap(id => cuestionario.filter(q => q.competencia === id).slice(0, 2))
    : decisionesNivel.filter(q => q.nivel === nivel);
  if (preguntas.length) grupos.push({ id: 'decisiones-' + nivel, titulo: 'Justifica tus decisiones', tareas: [], preguntas });
  return { proyecto: proyectosNiveles[nivel], grupos };
}

// Preguntas reservadas. Los identificadores y las situaciones son independientes de la práctica.
const lecturasExamen = {
  6: [
    ['frecuencias', 'Un contador guarda la frecuencia de cada nombre. Llegan dos registros de Sol y uno de Luz. ¿Qué indica la cantidad de claves?', 'Hay dos nombres distintos', 'Hay tres llegadas', 'Sol aparece una sola vez'],
    ['registro', 'Una lista contiene registros con nombre y nota. ¿Cómo conservas la nota del primer registro al cambiar la del segundo?', 'Modifica únicamente el registro de la segunda posición', 'Sustituye todos los registros por el segundo', 'Cambia el nombre del primer registro']
  ],
  7: [
    ['orden-repes', 'Al ordenar registros por fecha, dos fechas empatan. ¿Qué significa conservar el orden estable?', 'Los registros empatados mantienen su orden de llegada', 'Cada fecha aparece solo una vez', 'La fecha más cercana se mueve al principio'],
    ['busca-frontera', 'En [2, 4, 4, 4, 8], ¿dónde debe terminar una búsqueda del primer valor estrictamente mayor que 4?', 'En el índice 4', 'En el índice 1', 'En el índice 3']
  ],
  8: [
    ['salida-sin-entrada', 'Un informe de ventas calcula el total correctamente, pero lo imprime sin el encabezado exigido. ¿Qué prueba lo detecta al nivel adecuado?', 'Verificar la salida completa a partir de una entrada de ventas', 'Comprobar solo la suma en la función de cálculo', 'Contar cuántas variables tiene el programa'],
    ['contrato-reservas', 'El módulo de reservas recibe una lista ya validada. ¿Qué debe hacer el módulo que lee cada línea?', 'Separar los datos válidos y enviar solo esos datos al módulo de reservas', 'Enviar texto crudo al módulo de reservas', 'Dar por válida una línea vacía']
  ],
  9: [
    ['reproduce-descuento', 'Un descuento se aplica solo desde 20 unidades. La implementación lo aplica a partir de 19. ¿Con qué cantidad se distingue el fallo?', '19', '18', '20'],
    ['preserva-casos', 'Al reparar la suma de una lista vacía, ¿qué debe seguir ejecutándose junto al caso vacío?', 'Los casos de listas no vacías que ya pasaban', 'Solo el caso vacío varias veces', 'Solo una inspección del nombre de la función']
  ],
  10: [
    ['mutation-minimo', 'Una función devuelve 10 para cantidades inferiores a 10. Una variante devuelve 9 cuando recibe 10. ¿Qué prueba detecta esa variante?', 'entrada 10, salida 10', 'entrada 9, salida 10', 'entrada 11, salida 11'],
    ['suite-no-acepta', 'Una suite falla con la implementación correcta y también con dos variantes defectuosas. ¿Qué evidencia falta?', 'Que la suite acepte el comportamiento correcto', 'Que haya al menos dos fallos en total', 'Que los archivos se llamen igual']
  ],
  11: [
    ['contrato-publico', 'Dos funciones públicas devuelven el mismo cálculo. Tras extraerlo a una función común, una deja de aceptar cero. ¿Qué demuestra este resultado?', 'Cambió el contrato observable de una función pública', 'Se eliminó duplicación correctamente y eso basta', 'El cálculo común nunca se ejecuta'],
    ['hallazgo', '¿Qué comentario de revisión permite verificar un cambio de comportamiento?', 'Con importe 100, antes devolvía 100 y ahora 110', 'Esta función se ve rara', 'El nombre del archivo no me gusta']
  ],
  12: [
    ['identidad', 'Un servicio de pedidos debe distinguir dos compras iguales de una misma persona. ¿Qué dato conviene usar como identidad?', 'Un identificador distinto en cada pedido', 'El importe total', 'El nombre de la persona'],
    ['contrato-repo', 'Un servicio debe funcionar tanto con una memoria local como con una base de datos. ¿Qué contrato permite probar ambos?', 'Las mismas operaciones para guardar y consultar los registros', 'El nombre de una tabla interna', 'La ruta física de un archivo'],
    ['modulos', 'Las reglas de recargo cambian más a menudo que la forma de imprimir la factura. ¿Dónde conviene poner la regla?', 'En un módulo de cálculo que pueda probarse aparte', 'En la función que imprime el texto', 'En el módulo que lee el teclado'],
    ['decide-coste', 'El catálogo se consulta con frecuencia y cambia poco. ¿Con qué evidencia justificas una caché?', 'Menor latencia y un límite medido de datos desactualizados', 'La aplicación tiene más archivos', 'Todas las consultas usan el mismo nombre']
  ],
  13: [
    ['coste-orden', 'Un algoritmo recorre la lista una vez después de ordenarla. Si la ordenación cuesta O(n log n), ¿cuál es el coste total?', 'O(n log n)', 'O(n)', 'O(n²)'],
    ['espacio-prefijos', 'Un programa almacena un prefijo diferente por posición. ¿Qué orden puede alcanzar la memoria adicional?', 'O(n)', 'O(1)', 'O(n²)']
  ]
};

const lecturasExamenNuevas = {
  6: [
    ['histograma', 'Se leen las etiquetas rojo, azul, rojo, verde, azul y rojo. ¿Qué valor debe guardar el contador para azul?', '2', '1', '3'],
    ['conjunto', 'Dos listas incluyen los identificadores [3, 7, 7] y [7, 9]. ¿Cuántos identificadores distintos están en las dos listas a la vez?', '1', '2', '3'],
    ['orden-registros', 'Cada registro contiene nombre y nota. Quieres ordenar por nota sin desasociar los nombres. ¿Qué se ordena?', 'Los registros completos, usando la nota como clave', 'Solo la lista de notas', 'Solo la lista de nombres'],
    ['acumula-por-clave', 'Los pedidos de A son de 5 y 8 unidades, y el de B es de 9. ¿Qué valor debe quedar en la clave A si el mapa guarda el total por cliente?', '13', '8', '2']
  ],
  7: [
    ['insercion-frontera', 'En [1, 4, 4, 9], ¿en qué índice, contando desde 0, se inserta un 4 nuevo después de todos los 4 existentes?', '3', '1', '2'],
    ['mezcla', 'Mezclas [2, 5, 8] y [1, 3, 7] en orden ascendente. Después de emitir 1, 2 y 3, ¿qué valor sigue?', '5', '7', '8'],
    ['base-recursiva', 'Una función llama a f(n−2) a partir de n = 7. Si el caso base solo comprueba n == 0, ¿qué cambio detiene también la secuencia impar al llegar a 1?', 'Comprobar n ≤ 1 como caso base', 'Restar 2 después de la llamada', 'Comprobar si n es par antes de retornar'],
    ['empate-entregas', 'Llegan los registros A con prioridad 2, B con prioridad 1 y C con prioridad 2. ¿Qué orden da una ordenación ascendente estable por prioridad?', 'B, A, C', 'B, C, A', 'A, C, B']
  ],
  8: [
    ['salida-informe', 'El informe exige «Total: 8», pero se imprime «8». ¿Qué prueba detecta el defecto en el texto?', 'Ejecutar el programa y comparar la línea completa', 'Comprobar que la suma interna es 8', 'Verificar que existe una función llamada total'],
    ['separa-varias-lineas', 'El lector recibe tres líneas, una inválida entre dos válidas. El requisito pide procesar las válidas y notificar la inválida. ¿Qué debe entregar el lector al cálculo?', 'Solo los dos registros válidos', 'Las tres líneas sin separar', 'Una lista vacía siempre que haya un error'],
    ['caso-vacio-informe', 'El requisito pide emitir un encabezado y «Sin ventas» cuando no se recibe ningún registro. ¿Qué entrada comprueba esa rama?', 'Una lista vacía', 'Una venta de importe cero', 'Dos ventas con el mismo importe'],
    ['limite-modulo', 'El redondeo es una regla del cálculo y debe coincidir al imprimir o exportar. ¿Dónde debe aplicarse?', 'En el módulo de cálculo que comparten ambas salidas', 'En cada salida con su propia regla', 'En el código que lee el nombre del archivo']
  ],
  9: [
    ['limite-tarifa', 'La tarifa especial aplica a partir de 30 minutos, pero el programa usa estrictamente más de 30. ¿Qué entrada reproduce el defecto?', '30 minutos', '29 minutos', '31 minutos'],
    ['paso-depuracion', 'Una suma sale baja solo si el último valor es positivo. ¿Qué observación ayuda a localizar un error que omite el último elemento?', 'Los índices y el acumulador a lo largo del recorrido', 'La longitud del nombre de la variable', 'El color que el editor usa para los números'],
    ['recorte-diagnostico', 'El informe falla con un solo registro cuyo nombre termina en espacio. ¿Qué caso conviene guardar para comprobar una reparación?', 'Ese registro con el espacio y su salida esperada', 'Solo una lista grande de nombres sin espacios', 'Una captura del editor sin la entrada'],
    ['regresion-unico', 'Al reparar una lista vacía, ¿qué prueba ayuda a detectar si ahora se pierde el único elemento de una lista no vacía?', 'Una lista de un elemento con salida conocida', 'Una segunda lista vacía sin verificar la salida', 'Un inventario de nombres de variables']
  ],
  10: [
    ['mutante-inclusion', 'La función acepta edades de 18 a 65, incluidos los extremos. Un mutante rechaza 65. ¿Qué prueba lo distingue?', '65, debe aceptar', '64, debe aceptar', '66, debe rechazar'],
    ['mutante-salida', 'El programa correcto devuelve 0 cuando la lista está vacía. Una variante devuelve 1. ¿Qué comprobación detecta la variante?', 'Con [], exigir una salida de 0', 'Con [], comprobar solo que termina', 'Con [2], exigir una salida de 2'],
    ['mutante-no-cubierto', 'Todas las pruebas pasan tanto con la función correcta como con una versión que omite el último elemento. ¿Qué prueba añadirías a una suma?', 'Una lista cuyo último valor sea distinto de cero, con la suma esperada', 'Una lista que termine en cero', 'Otra ejecución de los mismos casos sin cambiar entradas'],
    ['prueba-que-falla', 'Una prueba de descuento rechaza la implementación correcta porque espera 80 para una rebaja del 10 % sobre 100. ¿Qué debes corregir?', 'El resultado esperado debe ser 90', 'La función correcta debe devolver 80', 'La prueba debe ignorar el resultado']
  ],
  11: [
    ['auxiliar-contrato', 'Dos funciones exponen descuentos con distintos redondeos y se quiere compartir el cálculo exacto. ¿Qué pueden conservar las funciones públicas?', 'Su propio redondeo al usar el cálculo compartido', 'Un único redondeo nuevo sin actualizar el contrato', 'Solo el nombre, aunque cambien los resultados'],
    ['revision-entrada-vacia', 'Un cambio dice mantener la interfaz. ¿Qué hallazgo describe un cambio verificable?', 'Con lista vacía antes salía 0 y ahora se produce un error', 'La variable nueva es corta', 'El archivo perdió dos líneas'],
    ['extraer-sin-cambiar', 'Se extrae la validación a una función común. ¿Qué prueba aporta evidencia de que el cambio respetó la interfaz?', 'Ejecutar los mismos casos de las funciones públicas y comparar sus salidas', 'Medir solo el número de funciones', 'Verificar que cambió el nombre del auxiliar'],
    ['firma-publica', 'Un auxiliar calcula el recargo con un parámetro adicional. ¿Cómo lo usas sin exigir parámetros nuevos a los clientes de la función pública?', 'La función pública llama al auxiliar y le proporciona ese parámetro', 'La función pública exige el parámetro a todos sus clientes', 'Se eliminan las pruebas de los clientes actuales']
  ],
  12: [
    ['identidad-envios', 'Dos envíos tienen el mismo destino y peso. Se puede cancelar uno sin afectar el otro. ¿Con qué dato debe identificarse cada envío?', 'Con un identificador propio e inmutable', 'Con el peso del paquete', 'Con la dirección compartida'],
    ['contrato-notifica', 'El servicio debe poder enviar avisos por correo o registrar una notificación de prueba. ¿Qué debería depender del proveedor concreto?', 'La implementación de envío detrás de un contrato común', 'La decisión de negocio de cuándo avisar', 'El formato de todos los pedidos de la aplicación'],
    ['modulo-reglas', 'La regla de elegibilidad de un préstamo se usa desde una app móvil y una web. ¿Dónde la sitúas para probarla una sola vez?', 'En un módulo común de dominio', 'En el botón de la app móvil', 'En los estilos de ambas pantallas'],
    ['coste-envio', 'Enviar varios avisos juntos mejora el rendimiento, pero retrasa el primer aviso. ¿Qué indicadores sirven para decidir?', 'Avisos por segundo y tiempo hasta su entrega', 'Solo el número de archivos del módulo', 'Solo el nombre de cada proveedor']
  ],
  13: [
    ['coste-busqueda', 'Tras construir un índice en O(n), el programa hace n búsquedas de O(log n) cada una. ¿Cuál es el coste total?', 'O(n log n)', 'O(n)', 'O(log n)'],
    ['coste-pares', 'Se compara cada elemento de la lista con todos los que vienen después. ¿Cuál es el orden del número de comparaciones?', 'O(n²)', 'O(n)', 'O(log n)'],
    ['espacio-acumulador', 'Se recorren n datos de una lista ya disponible y solo se conserva el máximo y su índice. ¿Cuál es el espacio adicional?', 'O(1)', 'O(n)', 'O(n²)'],
    ['coste-secuencial', 'El programa hace dos recorridos lineales consecutivos sobre la misma lista. ¿Cuál es su coste total?', 'O(n)', 'O(n²)', 'O(log n)']
  ]
};

const incluyeRango = 'Lee n y los n enteros de la lista. Muestra cuántos valores quedan dentro del intervalo cerrado de 10 a 20.';
const solIncluyeRango = {
  py: leerPy + 'print(sum(1 for x in a if 10 <= x <= 20))',
  cpp: cpp(leerCpp + 'int c=0;for(int x:a)if(10<=x&&x<=20)c++;cout<<c;')
};
const ordenExamen = algoritmos.find(x => x.id === 'orden-estable');
const ejerciciosExamen = {
  8: [pasoNivel('examen-balance-temperaturas', enLista + 'Calcula en una función cuántas temperaturas son negativas y la suma de las positivas. Imprime ambos resultados en ese orden, separados por un espacio.',
    [listaCaso([], '0 0'), listaCaso([0, -3, 2, -1, 7], '2 9'), listaCaso([-2, -5], '2 0'), listaCaso([0, 3, 4], '0 7')],
    { py: leerPy + 'def balance(a):\n    return sum(1 for x in a if x < 0), sum(x for x in a if x > 0)\nnegativas, total = balance(a)\nprint(negativas, total)',
      cpp: cpp(leerCpp + 'pair<int,int> r=balance(a);cout<<r.first<<" "<<r.second;', 'pair<int,int> balance(const vector<int>& a){int c=0,s=0;for(int x:a){if(x<0)c++;else s+=x;}return {c,s};}') })],
  9: [pasoNivel('examen-repara-intervalo', 'Corrige el programa. ' + incluyeRango,
    [listaCaso([], 0), listaCaso([9, 10, 12, 20, 21], 3), listaCaso([20, 20], 2), listaCaso([1, 9, 21, 25], 0)],
    solIncluyeRango, { inicio: { py: solIncluyeRango.py.replace('x <= 20', 'x < 20'), cpp: solIncluyeRango.cpp.replace('x<=20', 'x<20') } })],
  10: [suiteNivel('examen-prueba-minimo', 'Comprueba cobra(n). Devuelve n si n es 10 o más. Para cualquier entero menor devuelve 10.',
    { py: ['def cobra(n): return max(n, 10)', 'def cobra(n): return n', 'def cobra(n): return 10', 'def cobra(n): return 9 if n == 10 else max(n, 10)'],
      cpp: ['int cobra(int n){return n<10?10:n;}', 'int cobra(int n){return n;}', 'int cobra(int n){return 10;}', 'int cobra(int n){return n==10?9:(n<10?10:n);}'] },
    [['cobra(-3)', 10], ['cobra(10)', 10], ['cobra(17)', 17]])],
  11: [delegacionNivel('examen-refactor-tarifa', 'Unifica la tarifa', ['tarifaLocal', 'tarifaRemota'], 'conTarifa',
    'Si n es negativo, devuelve 0. En otro caso suma 4 al valor.', { py: '0 if n < 0 else n + 4', cpp: 'n<0?0:n+4' },
    [[[0, 3], '4\n7'], [[12, -1], '16\n0'], [[-7, 15], '0\n19']])],
  12: disenoNivel('examen-diseno-aportes', 'Sistema de aportes', 'Devuelve n si está entre 1 y 20. En otro caso devuelve 0.',
    { unidad: 'validaAporte', flujo: 'acumulaAportes', py: 'def validaAporte(n):\n    return n if 1 <= n <= 20 else 0',
      cc: 'int validaAporte(int n){return 1<=n&&n<=20?n:0;}' },
    { instruccion: 'Devuelve la suma de los aportes válidos. Si ninguno es válido, devuelve 0.',
      py: 'def acumulaAportes(n, m):\n    return validaAporte(n) + validaAporte(m)',
      cpp: 'int acumulaAportes(int n,int m){return validaAporte(n)+validaAporte(m);}' },
    [[0, 0], [1, 1], [20, 20], [21, 0]], [[[2, 6], 8], [[21, 20], 20], [[-2, 0], 0]]).slice(-1),
  13: [{ ...ordenExamen, id: 'examen-orden-estable', presupuesto: { py: 90000, cpp: 110000 },
    generaPruebas(semilla) {
      const r = azar(semilla);
      const corta = Array.from({ length: 18 }, () => r(11) - 5);
      const larga = Array.from({ length: 1800 + r(201) }, () => r(90) - 45);
      return [listaCaso(corta, salidaOrden(corta)), listaCaso(larga, salidaOrden(larga))];
    } }]
};

function bancoExamenNivel(nivel, soloOriginales = false) {
  if (!Number.isInteger(nivel) || nivel < 6 || nivel > 13) return { preguntas: [], tareas: [] };
  const lecturas = soloOriginales ? lecturasExamen[nivel] : [...lecturasExamen[nivel], ...lecturasExamenNuevas[nivel]];
  const preguntas = lecturas.map(([id, pregunta, ...opciones]) => ({
    id: 'examen-' + nivel + '-' + id, pregunta, opciones, correcta: 0
  }));
  const tareasReservadas = nivel === 6 || nivel === 7
    ? tareas.filter(t => t.id.endsWith('-4') && porCompetencia(nivel).some(c => c.id === t.competencia))
    : ejerciciosExamen[nivel] || [];
  return { preguntas, tareas: tareasReservadas };
}

function compruebaDelegacionNivel(paso, codigo, lang, motor) {
  if (!paso.delegacion) return true;
  let programa;
  try { programa = motor.leer(codigo, lang); }
  catch { return false; }
  const funciones = lang === 'cpp' ? programa.funcs : programa.cuerpo;
  if (lang === 'py' && funciones.some(f => f.k !== 'func')) return false;
  const { publica, auxiliar } = paso.delegacion;
  if (funciones.filter(f => f.n === auxiliar).length !== 1) return false;
  return publica.every(nombre => {
    const definiciones = funciones.filter(f => f.n === nombre);
    if (definiciones.length !== 1) return false;
    const { params, cuerpo } = definiciones[0];
    if (params.length !== 1 || cuerpo.length !== 1 || cuerpo[0].k !== 'ret') return false;
    const llamada = cuerpo[0].e;
    if (llamada?.k !== 'call' || llamada.f !== auxiliar) return false;
    /* Python guarda los argumentos en `orden` ({ modo, e }); C++ sigue con `args` y `kw` */
    const orden = llamada.orden || (llamada.args || []).map(e => ({ modo: 'posicion', e })).concat(Object.keys(llamada.kw || {}).map(n => ({ modo: 'nombre', n })));
    if (orden.length !== 1 || orden[0].modo !== 'posicion') return false;
    const arg = orden[0].e;
    return arg.k === 'var' && arg.n === params[0].n;
  });
}

function preguntaNivel(nivel, id, lang, semilla, motor) {
  const item = [...(planNivel(nivel)?.grupos.flatMap(g => g.preguntas) || []), ...bancoExamenNivel(nivel).preguntas].find(q => q.id === id);
  if (!item || !ambos.includes(lang)) return null;
  if (item.generar) return pregunta(item.id, lang, semilla, motor);
  const r = azar(semilla);
  const opciones = item.opciones.slice();
  for (let i = opciones.length - 1; i > 0; i--) {
    const j = r(i + 1);
    [opciones[i], opciones[j]] = [opciones[j], opciones[i]];
  }
  return { ...item, opciones, correcta: opciones.indexOf(item.opciones[item.correcta]),
    explica: item.explica || item.opciones[item.correcta] };
}

function corrigeNivel(paso, codigo, lang, motor, semilla) {
  const ejecuta = (programa, pruebas) => pruebas.map(({ entradas, salida: esperado }) => {
    const r = motor.correr(programa, lang, entradas, { limite: paso.presupuesto?.[lang] });
    const salida = r.salida.trimEnd();
    return { entradas, esperado, salida, error: r.error, ok: !r.error && salida === esperado };
  });
  if (!codigo.trim()) return { ok: false, resultados: [] };
  const cc = lang === 'cpp' ? '#include <iostream>\nusing namespace std;\n' : '';
  if (paso.suite) {
    const resultados = paso.suite.funciones[lang].map((implementacion, i) => ejecuta(
      [cc, implementacion, codigo, paso.suite.envoltorio[lang]].join('\n'),
      [{ entradas: [], salida: i === 0 ? 'pasa' : 'falla' }])[0]);
    return { ok: resultados.every(r => r.ok), resultados };
  }
  const fuente = llamadas => llamadas ? [cc, codigo, llamadas[lang]].join('\n') : codigo;
  const pruebas = semilla && paso.generaPruebas ? [...paso.pruebas, ...paso.generaPruebas(semilla)] : paso.pruebas;
  const resultados = ejecuta(fuente(paso.llamadas), pruebas);
  if (paso.unitarias) resultados.push(...ejecuta(fuente(paso.unitarias.llamadas), paso.unitarias.pruebas));
  const estructura = compruebaDelegacionNivel(paso, codigo, lang, motor);
  return { ok: estructura && resultados.every(r => r.ok), resultados, estructura };
}

function porCompetencia(rango) {
  return competencias.filter(c=>c.rango===rango);
}

function itemsDeRango(rango) {
  const ids = new Set(porCompetencia(rango).map(c=>c.id));
  const bancos = { tareas, lectura, mantenimiento, revision, escribirPruebas, refactorizacion, diseno, cuestionario, algoritmos, integracion:[integracion] };
  return Object.entries(bancos).flatMap(([tipo,banco]) => banco
    .filter(item => ids.has(item.competencia))
    .map(item => ({ ...item, tipo, rango })));
}

const Avanzado = { competencias, tareas, lectura, pregunta, mantenimiento, revision, revisionExamen, corrigeMantenimiento,
  escribirPruebas, corrigePruebas, refactorizacion, compruebaEstructura, corrigeRefactor,
  diseno, corrigeDiseno, cuestionario, algoritmos, integracion, porCompetencia, itemsDeRango, planNivel, preguntaNivel, bancoExamenNivel, corrigeNivel };
if (typeof module !== 'undefined' && module.exports) module.exports = Avanzado;
else raiz.Avanzado = Avanzado;
})(typeof window !== 'undefined' ? window : globalThis);





