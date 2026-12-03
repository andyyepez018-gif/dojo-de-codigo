'use strict';
const assert = require('node:assert/strict');
const { correr } = require('../motor');

const consola = (cuerpo, cabeceras = []) => [
  ...['iostream', ...cabeceras].map(h => '#include <' + h + '>'),
  'using namespace std;', 'int main() {', ...cuerpo, '}'
].join('\n');

// Cada programa se puede compilar de forma independiente como C++17.
const programas = [
  { nombre: 'cin, if y para', codigo: consola([
    '  int n;', '  cin >> n;', '  int total = 0;',
    '  for (int i = 1; i <= n; i++) if (i % 2 == 0) total += i;',
    '  cout << total << endl;'
  ]), entradas: ['8'], salida: '20\n' },
  { nombre: 'referencias, structs, vector, string y map',
    codigo: [
      '#include <iostream>', '#include <vector>', '#include <map>', '#include <string>',
      'using namespace std;', 'struct Persona { string nombre; int puntos; };',
      'void sube(Persona& p) { p.puntos += 2; }',
      'int main() {', '  vector<Persona> equipo{{"Ana", 3}, {"Luis", 7}};',
      '  map<string, int> tabla;', '  for (auto& p : equipo) { sube(p); tabla[p.nombre] = p.puntos; }',
      '  auto it = tabla.find("Ana");', '  if (it != tabla.end()) cout << it->second << endl;',
      '  for (const auto& [nombre, puntos] : tabla) cout << nombre << " " << puntos << endl;', '}'
    ].join('\n'), salida: '5\nAna 5\nLuis 9\n' },
  { nombre: 'sobrecarga', codigo: [
    '#include <iostream>', 'int doble(int x) { return 2*x; }',
    'double doble(double x) { return 2*x; }',
    'int main() { std::cout << doble(2) << " " << doble(1.25) << "\\n"; }'
  ].join('\n'), salida: '4 2.5\n', limite: 3 },
  { nombre: 'clase y recursión', codigo: [
    '#include <iostream>', 'class Serie { int base; public:',
    '  Serie(int n) : base(n) {}',
    '  int potencia(int n) const { if (!n) return 1; return base * potencia(n-1); }',
    '};', 'int main() { Serie s(3); std::cout << s.potencia(4) << "\\n"; }'
  ].join('\n'), salida: '81\n' },
  { nombre: 'herencia', codigo: [
    '#include <iostream>', 'struct Base { int valor = 3; };',
    'struct Derivada', '  : Base { int doble() const { return valor * 2; } };',
    'int main() { Derivada d; std::cout << d.doble() << "\\n"; }'
  ].join('\n'), salida: '6\n', limite: 4 },
  { nombre: 'virtual', codigo: [
    '#include <iostream>', 'struct Base {', '  virtual int valor() const { return 1; }', '};',
    'struct Hija : Base { int valor() const override { return 7; } };',
    'int main() { Hija h; Base& b = h; std::cout << b.valor() << "\\n"; }'
  ].join('\n'), salida: '7\n', limite: 3 },
  { nombre: 'plantilla', codigo: [
    '#include <iostream>', 'template<class T>', 'T doble(T x) { return x + x; }',
    'int main() { std::cout << doble(6) << "\\n"; }'
  ].join('\n'), salida: '12\n', limite: 2 },
  { nombre: 'sort, reverse, iteradores de vector y lambda', codigo: consola([
    '  vector<int> v{2, 9, 1, 4};', '  sort(v.begin(), v.end(), [](int a, int b) { return a > b; });',
    '  reverse(v.begin(), v.end());', '  for (int x : v) cout << x;', '  cout << endl;'
  ], ['vector', 'algorithm']), salida: '1249\n' },
  { nombre: 'find de algorithm', codigo: consola([
    '  vector<int> v{2, 9, 1, 4};', '  cout << (find(v.begin(), v.end(), 9) != v.end()) << endl;'
  ], ['vector', 'algorithm']), salida: '1\n', limite: 7 },
  { nombre: 'lambda con captura', codigo: consola([
    '  int n = 7;', '  auto suma = [n](int x) { return n + x; };', '  cout << suma(1) << endl;'
  ]), salida: '8\n', limite: 5 },
  { nombre: 'excepciones', codigo: consola([
    '  try {', '    throw runtime_error("falló");', '  } catch (const runtime_error&) {', '    cout << "capturada" << endl;', '  }'
  ], ['stdexcept']), salida: 'capturada\n', limite: 5 },
  { nombre: 'getline después de cin y formato de iomanip', codigo: consola([
    '  int n;', '  string lugar;', '  cin >> n;', '  getline(cin >> ws, lugar);',
    '  cout << lugar << " " << fixed << setprecision(2) << setw(6) << n / 2.0 << endl;'
  ], ['string', 'iomanip']), entradas: ['5', '  Nueva Granada'], salida: 'Nueva Granada   2.50\n' },
  { nombre: 'preprocesador', codigo: [
    '#include <iostream>', '#define DATO 42', 'int main() { std::cout << DATO << "\\n"; }'
  ].join('\n'), salida: '42\n', limite: 2 },
  { nombre: 'biblioteca C disponible en C++', codigo: [
    '#include <cstdio>', 'int main() { std::printf("%d\\n", 8); }'
  ].join('\n'), salida: '8\n', limite: 2 }
];

if (require.main === module) {
  let bien = 0, mal = 0;
  for (const p of programas) {
    try {
      const r = correr(p.codigo, 'cpp', p.entradas);
      if (p.limite) {
        assert.equal(r.error?.tipo, 'limitacion', r.error?.message);
        assert.equal(r.error.linea, p.limite);
        assert.match(r.error.message, /limitación del laboratorio/);
      } else {
        assert.equal(r.error, null, r.error?.message);
        assert.equal(r.salida, p.salida);
      }
      bien++;
    } catch (error) { mal++; console.error(p.nombre, error); }
  }
  for (const [codigo, tipo, linea] of [
    ['int main() {\n  int n = 2\n}', 'sintaxis', 2],
    ['int main() {\n  cout << nombre;\n}', 'ejecucion', 2]
  ]) {
    const { error } = correr(codigo, 'cpp');
    assert.deepEqual([error?.tipo, error?.linea], [tipo, linea]);
    bien++;
  }
  console.log(bien + ' bien, ' + mal + ' mal');
  if (mal) process.exitCode = 1;
}
module.exports = programas;
