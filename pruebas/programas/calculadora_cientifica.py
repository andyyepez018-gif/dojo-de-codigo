import math
import ast
import operator

# Calculadora científica de consola: evalúa expresiones de forma segura con ast.
OPERADORES = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.FloorDiv: operator.floordiv,
    ast.Mod: operator.mod,
    ast.Pow: operator.pow,
    ast.USub: operator.neg,
    ast.UAdd: operator.pos,
}

estado = {"modo": "grados", "memoria": 0.0}


def a_radianes(x):
    return math.radians(x) if estado["modo"] == "grados" else x


def de_radianes(x):
    return math.degrees(x) if estado["modo"] == "grados" else x


FUNCIONES = {
    "sqrt": math.sqrt,
    "sin": lambda x: math.sin(a_radianes(x)),
    "cos": lambda x: math.cos(a_radianes(x)),
    "tan": lambda x: math.tan(a_radianes(x)),
    "asin": lambda x: de_radianes(math.asin(x)),
    "log": lambda x, base=10: math.log(x, base),
    "ln": math.log,
    "factorial": lambda n: math.factorial(int(n)),
    "abs": abs,
    "round": round,
    "max": max,
    "min": min,
}

CONSTANTES = {"pi": math.pi, "e": math.e}


def evaluar_nodo(nodo):
    if isinstance(nodo, ast.Expression):
        return evaluar_nodo(nodo.body)
    if isinstance(nodo, ast.Constant) and isinstance(nodo.value, (int, float)):
        return nodo.value
    if isinstance(nodo, ast.BinOp) and type(nodo.op) in OPERADORES:
        izquierda = evaluar_nodo(nodo.left)
        derecha = evaluar_nodo(nodo.right)
        return OPERADORES[type(nodo.op)](izquierda, derecha)
    if isinstance(nodo, ast.UnaryOp) and type(nodo.op) in OPERADORES:
        return OPERADORES[type(nodo.op)](evaluar_nodo(nodo.operand))
    if isinstance(nodo, ast.Name):
        if nodo.id == "ans":
            return estado["memoria"]
        if nodo.id in CONSTANTES:
            return CONSTANTES[nodo.id]
        raise NameError(f"No conozco el nombre '{nodo.id}'")
    if isinstance(nodo, ast.Call) and isinstance(nodo.func, ast.Name):
        nombre = nodo.func.id
        if nombre not in FUNCIONES:
            raise NameError(f"La función '{nombre}' no existe")
        argumentos = [evaluar_nodo(a) for a in nodo.args]
        return llamar(nombre, argumentos)
    raise ValueError("Expresión no permitida")


def llamar(nombre, argumentos):
    return FUNCIONES[nombre](*argumentos)


def calcular(texto):
    # ^ se lee como potencia, igual que en una calculadora de mano
    arbol = ast.parse(texto.replace("^", "**"), mode="eval")
    return evaluar_nodo(arbol)


AYUDA = """
=== Calculadora científica ===
Escribe una expresión, por ejemplo:  (5 + 3) * sqrt(81)
Funciones: sqrt, sin, cos, tan, asin, log, ln, factorial, abs, round, max, min
Constantes: pi, e      Último resultado: ans
Comandos: 'grados', 'radianes', 'ayuda', 'salir'
"""


def main():
    print(AYUDA)
    while True:
        try:
            texto = input(f"[{estado['modo']}] > ").strip()
        except EOFError:
            break
        if not texto:
            continue
        if texto == "salir":
            print("¡Hasta luego!")
            break
        if texto in ("grados", "radianes"):
            estado["modo"] = texto
            print(f"Modo: {texto}")
            continue
        if texto == "ayuda":
            print(AYUDA)
            continue
        try:
            resultado = calcular(texto)
        except ZeroDivisionError:
            print("Error: división entre cero")
        except (SyntaxError, NameError, ValueError, TypeError) as error:
            print(f"Error: {error}")
        else:
            if isinstance(resultado, float) and resultado.is_integer():
                resultado = int(resultado)
            estado["memoria"] = resultado
            print(f"= {resultado}")


if __name__ == "__main__":
    main()
