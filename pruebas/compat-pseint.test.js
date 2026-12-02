'use strict';
const assert = require('node:assert/strict');
const { correr } = require('../motor');

const programas = [
  ['Proceso saluda\nDefinir nombre Como Caracter\nDefinir edad Como Entero\nLeer nombre edad\nEscribir Sin Saltar "Hola " nombre\nEscribir ", " edad\nFin Proceso',
    ['Ana', '20'], 'Hola Ana, 20\n'],
  ['Algoritmo opciones\nDefinir n Como Entero\nLeer n\nSi n > 0 Entonces\nEscribir "positivo"\nSino\nEscribir "otro"\nFinSi\nSegun n Hacer\n1, 2: Escribir "bajo"\nDe Otro Modo: Escribir "alto"\nFinSegun\nFinAlgoritmo',
    ['2'], 'positivo\nbajo\n'],
  ['Proceso bucles\nn <- 3\nMientras n > 0 Hacer\nEscribir n Sin Saltar\nn <- n - 1\nFinMientras\nRepetir\nn <- n + 1\nHasta Que n = 2\nPara i Desde n Hasta 6 Con Paso 2 Hacer\nEscribir i\nFinPara\nFinProceso',
    [], '3212\n4\n6\n'],
  ['SubProceso llena(a Por Referencia)\na[1] <- 12\na[2] <- 8\nFinSubProceso\nFuncion r <- mitad(n)\nr <- n / 2\nFinFuncion\nAlgoritmo datos\nDefinir lista Como Entero\nDimension lista[2]\nllena(lista)\nEscribir mitad(lista[1] + lista[2])\nFinAlgoritmo',
    [], '10\n'],
  ['Proceso texto\nDefinir s Como Caracter\ns <- Concatenar("Do", "jo")\nEscribir Mayusculas(Subcadena(s, 1, 2)), " ", Longitud(s)\nEscribir Raiz(81), " ", Trunc(3.8), " ", Abs(-5)\nFinProceso',
    [], 'DO 4\n9 3 5\n']
];

for (const [codigo, entradas, salida] of programas) {
  const r = correr(codigo, 'ps', entradas);
  assert.equal(r.error, null, r.error?.message);
  assert.equal(r.salida, salida);
}

for (const [codigo, tipo, linea] of [
  ['Proceso p\nSi 4 Es Mayor Que 1 Entonces\nEscribir "sí"\nFinSi\nFinProceso', 'limitacion', 2],
  ['Proceso p\nSi 4 > 1\nEscribir "sí"\nFinSi\nFinProceso', 'sintaxis', 2],
  ['Proceso p\nEscribir 10/0\nFinProceso', 'ejecucion', 2],
  ['Proceso p\nLeer nombre\nFinProceso', 'recursos', 2]
]) {
  const { error } = correr(codigo, 'ps');
  assert.deepEqual([error?.tipo, error?.linea], [tipo, linea]);
}
console.log('9 bien, 0 mal');
