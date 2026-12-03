"""turtle para el navegador (Dojo de código).

El turtle de Python dibuja en una ventana de escritorio (tkinter), que no existe en el navegador. Este módulo
implementa la parte más usada de la misma API y manda los trazos al lienzo del Laboratorio. Los programas
escritos para el turtle de siempre funcionan igual: import turtle, Turtle(), forward, left, circle, color…
"""
import math as _math
import sys as _sys

__all__ = ["Vec2D", "Turtle", "Pen", "RawTurtle", "Screen", "done", "mainloop", "exitonclick", "bye", "colormode", "bgcolor",
           "title", "setup", "speed", "tracer", "update", "delay", "hideturtle", "showturtle", "Terminator"]

# El Laboratorio deja en sys.modules["__dojo_lienzo__"] la función que recibe cada operación de dibujo
_enviar = getattr(_sys.modules.get("__dojo_lienzo__"), "enviar", None)
_modo_color = [1.0]
_ops = [0]
_MAX_OPS = 200_000


class Vec2D(tuple):
    """Vector 2D, igual que el de turtle (posiciones): se muestra con 2 decimales."""

    def __new__(cls, x, y):
        return tuple.__new__(cls, (x, y))

    def __add__(self, other):
        return Vec2D(self[0] + other[0], self[1] + other[1])

    def __mul__(self, other):
        if isinstance(other, Vec2D):
            return self[0] * other[0] + self[1] * other[1]
        return Vec2D(self[0] * other, self[1] * other)

    def __rmul__(self, other):
        if isinstance(other, (int, float)):
            return Vec2D(self[0] * other, self[1] * other)
        return NotImplemented

    def __sub__(self, other):
        return Vec2D(self[0] - other[0], self[1] - other[1])

    def __neg__(self):
        return Vec2D(-self[0], -self[1])

    def __abs__(self):
        return _math.hypot(*self)

    def rotate(self, angle):
        c, s = _math.cos(_math.radians(angle)), _math.sin(_math.radians(angle))
        return Vec2D(self[0] * c - self[1] * s, self[1] * c + self[0] * s)

    def __getnewargs__(self):
        return (self[0], self[1])

    def __repr__(self):
        return "(%.2f,%.2f)" % self


class Terminator(Exception):
    pass


class TurtleGraphicsError(Exception):
    pass


def _manda(op):
    _ops[0] += 1
    if _ops[0] > _MAX_OPS:
        raise TurtleGraphicsError("demasiados trazos (más de 200 000)")
    if _enviar is not None:
        _enviar(op)


def _color(c):
    if isinstance(c, str):
        return c
    if isinstance(c, (tuple, list)) and len(c) == 3:
        r, g, b = c
        if _modo_color[0] == 1.0:
            r, g, b = (round(float(v) * 255) for v in (r, g, b))
        return "#%02x%02x%02x" % (int(r), int(g), int(b))
    raise TurtleGraphicsError("color no válido: %r" % (c,))


def colormode(cmode=None):
    if cmode is None:
        return 255 if _modo_color[0] == 255 else 1.0
    if cmode not in (1, 1.0, 255):
        raise TurtleGraphicsError("colormode debe ser 1.0 o 255")
    _modo_color[0] = 255 if cmode == 255 else 1.0


class _Pantalla:
    def __init__(self):
        self._fondo = "white"

    def bgcolor(self, *color):
        if not color:
            return self._fondo
        self._fondo = _color(color[0] if len(color) == 1 else color)
        _manda(["fondo", self._fondo])

    def title(self, texto):
        _manda(["titulo", str(texto)])

    def setup(self, width=None, height=None, startx=None, starty=None):
        _manda(["tamano", width if isinstance(width, int) else 600, height if isinstance(height, int) else 450])

    def screensize(self, canvwidth=None, canvheight=None, bg=None):
        if bg is not None:
            self.bgcolor(bg)

    def colormode(self, cmode=None):
        return colormode(cmode)

    def tracer(self, n=None, delay=None):
        if n is not None:
            _manda(["animar", bool(n)])

    def update(self):
        pass

    def delay(self, d=None):
        return 0

    def mainloop(self):
        pass

    done = mainloop

    def exitonclick(self):
        pass

    def bye(self):
        pass

    def listen(self, *a):
        pass

    def onkey(self, *a, **k):
        pass

    onkeypress = onkey

    def onclick(self, *a, **k):
        pass

    onscreenclick = onclick

    def ontimer(self, fun, t=0):
        pass

    def window_width(self):
        return 600

    def window_height(self):
        return 450

    def clear(self):
        _manda(["limpia"])

    clearscreen = clear
    reset = clear
    resetscreen = clear

    def turtles(self):
        return list(_tortugas)


_pantalla = _Pantalla()
_tortugas = []


def Screen():
    return _pantalla


class Turtle:
    def __init__(self, shape="classic", undobuffersize=1000, visible=True):
        self._x = 0.0
        self._y = 0.0
        self._rumbo = 0.0
        self._baja = True
        self._ancho = 1
        self._trazo = "black"
        self._relleno = "black"
        self._poligono = None
        self._visible = visible
        self._id = len(_tortugas)
        _tortugas.append(self)
        _manda(["tortuga", self._id, self._x, self._y, self._rumbo, visible])

    # ── movimiento ──
    def _ir(self, x, y):
        if self._baja:
            _manda(["linea", self._id, self._x, self._y, x, y, self._trazo, self._ancho])
        else:
            _manda(["mueve", self._id, x, y])
        self._x, self._y = float(x), float(y)
        if self._poligono is not None:
            self._poligono.append((self._x, self._y))

    def forward(self, distance):
        r = _math.radians(self._rumbo)
        self._ir(self._x + distance * _math.cos(r), self._y + distance * _math.sin(r))

    fd = forward

    def backward(self, distance):
        self.forward(-distance)

    bk = back = backward

    def right(self, angle):
        self._rumbo = (self._rumbo - angle) % 360
        _manda(["gira", self._id, self._rumbo])

    rt = right

    def left(self, angle):
        self._rumbo = (self._rumbo + angle) % 360
        _manda(["gira", self._id, self._rumbo])

    lt = left

    def goto(self, x, y=None):
        if y is None:
            x, y = x
        self._ir(float(x), float(y))

    setpos = setposition = goto

    def setx(self, x):
        self._ir(float(x), self._y)

    def sety(self, y):
        self._ir(self._x, float(y))

    def setheading(self, to_angle):
        self._rumbo = float(to_angle) % 360
        _manda(["gira", self._id, self._rumbo])

    seth = setheading

    def home(self):
        self.goto(0, 0)
        self.setheading(0)

    def circle(self, radius, extent=None, steps=None):
        extent = 360 if extent is None else extent
        if steps is None:
            steps = max(4, int(min(11 + abs(radius) / 6.0, 59.0) * abs(extent) / 360.0) + 1)
        w = float(extent) / steps
        w2 = 0.5 * w
        l = 2.0 * radius * _math.sin(_math.radians(w2))
        if radius < 0:
            l, w, w2 = -l, -w, -w2
        self.left(w2)
        for _ in range(steps):
            self.forward(l)
            self.left(w)
        self.left(-w2)

    def dot(self, size=None, *color):
        c = _color(color[0] if len(color) == 1 else color) if color else self._trazo
        _manda(["punto", self._id, self._x, self._y, size or max(self._ancho + 4, self._ancho * 2), c])

    def stamp(self):
        _manda(["punto", self._id, self._x, self._y, 8, self._relleno])
        return 0

    def write(self, arg, move=False, align="left", font=("Arial", 8, "normal")):
        _manda(["texto", self._id, self._x, self._y, str(arg), self._trazo, list(font) if isinstance(font, (tuple, list)) else ["Arial", 8, "normal"], align])

    # ── lápiz ──
    def penup(self):
        self._baja = False

    pu = up = penup

    def pendown(self):
        self._baja = True

    pd = down = pendown

    def isdown(self):
        return self._baja

    def pensize(self, width=None):
        if width is None:
            return self._ancho
        self._ancho = width

    width = pensize

    def pencolor(self, *args):
        if not args:
            return self._trazo
        self._trazo = _color(args[0] if len(args) == 1 else args)

    def fillcolor(self, *args):
        if not args:
            return self._relleno
        self._relleno = _color(args[0] if len(args) == 1 else args)

    def color(self, *args):
        if not args:
            return self._trazo, self._relleno
        if len(args) == 1:
            self._trazo = self._relleno = _color(args[0])
        elif len(args) == 2:
            self._trazo, self._relleno = _color(args[0]), _color(args[1])
        else:
            self._trazo = self._relleno = _color(args)

    def begin_fill(self):
        self._poligono = [(self._x, self._y)]

    def end_fill(self):
        if self._poligono and len(self._poligono) > 2:
            _manda(["relleno", self._id, [c for p in self._poligono for c in p], self._relleno])
        self._poligono = None

    def filling(self):
        return self._poligono is not None

    # ── estado ──
    def position(self):
        return Vec2D(self._x, self._y)

    pos = position

    def xcor(self):
        return self._x

    def ycor(self):
        return self._y

    def heading(self):
        # como CPython: se redondea a 10 decimales (los giros acumulan errores minúsculos de coma flotante)
        return round(self._rumbo, 10) % 360

    def towards(self, x, y=None):
        if y is None:
            x, y = x
        return _math.degrees(_math.atan2(y - self._y, x - self._x)) % 360

    def distance(self, x, y=None):
        if y is None:
            x, y = x
        return _math.hypot(x - self._x, y - self._y)

    def hideturtle(self):
        self._visible = False
        _manda(["visible", self._id, False])

    ht = hideturtle

    def showturtle(self):
        self._visible = True
        _manda(["visible", self._id, True])

    st = showturtle

    def isvisible(self):
        return self._visible

    def speed(self, speed=None):
        if speed is None:
            return 3
        _manda(["velocidad", speed if isinstance(speed, (int, float)) else {"fastest": 0, "fast": 10, "normal": 6, "slow": 3, "slowest": 1}.get(speed, 6)])

    def shape(self, name=None):
        return "classic"

    def shapesize(self, *a, **k):
        pass

    turtlesize = shapesize

    def clear(self):
        _manda(["limpia"])

    def reset(self):
        self.clear()
        self._x = self._y = self._rumbo = 0.0

    def getscreen(self):
        return _pantalla

    def onclick(self, *a, **k):
        pass

    def undo(self):
        pass


Pen = RawTurtle = Turtle
_principal = []


def _tortuga():
    if not _principal:
        _principal.append(Turtle())
    return _principal[0]


def _delega(nombre):
    def f(*a, **k):
        return getattr(_tortuga(), nombre)(*a, **k)
    f.__name__ = nombre
    return f


for _n in ["forward", "fd", "backward", "bk", "back", "right", "rt", "left", "lt", "goto", "setpos", "setposition", "setx",
           "sety", "setheading", "seth", "home", "circle", "dot", "stamp", "write", "penup", "pu", "up", "pendown", "pd", "down",
           "isdown", "pensize", "width", "pencolor", "fillcolor", "color", "begin_fill", "end_fill", "filling", "position", "pos",
           "xcor", "ycor", "heading", "towards", "distance", "hideturtle", "ht", "showturtle", "st", "isvisible", "speed", "shape",
           "shapesize", "turtlesize", "reset", "undo"]:
    globals()[_n] = _delega(_n)
    __all__.append(_n)

for _n in ["bgcolor", "title", "setup", "screensize", "tracer", "update", "delay", "mainloop", "done", "exitonclick", "bye",
           "listen", "onkey", "onkeypress", "onscreenclick", "ontimer", "window_width", "window_height", "clearscreen", "resetscreen", "turtles"]:
    globals()[_n] = getattr(_pantalla, _n)


def clear():
    _pantalla.clear()
