"""Ayudante de Corriente: ejecuta programas, explica errores y revisa ejercicios.

(c) 2026 Claudia Isabel Figueroa. Todos los derechos reservados.
"""

import ast
import builtins
import difflib
import io
import json
import keyword
import linecache
import random
import re
import sys
import time
import traceback
import warnings

ARCHIVO = "programa.py"
LIMITE_SALIDA = 200_000


class NecesitaEntrada(BaseException):
    """Se lanza cuando falta una respuesta y hay que pedirla en la pantalla."""


class DemasiadaSalida(BaseException):
    """El programa escribió demasiado, casi siempre por un ciclo sin fin."""


class Pantalla(io.TextIOBase):
    """Salida del programa. Agrupa los textos para no saturar el teléfono."""

    encoding = "utf-8"

    def __init__(self, emitir, saltar=0):
        self.emitir = emitir
        self.saltar = saltar
        self.total = 0
        self.guardado = []
        self.ultimo = time.monotonic()

    def writable(self):
        return True

    def write(self, texto):
        texto = str(texto)
        largo = len(texto)
        self.total += largo
        if self.saltar:
            quitar = min(self.saltar, largo)
            self.saltar -= quitar
            texto = texto[quitar:]
        if texto:
            self.guardado.append(texto)
        if self.total > LIMITE_SALIDA:
            self.flush()
            raise DemasiadaSalida()
        if self.guardado and time.monotonic() - self.ultimo > 0.05:
            self.flush()
        return largo

    def flush(self):
        if self.guardado:
            self.emitir("".join(self.guardado))
            self.guardado = []
        self.ultimo = time.monotonic()


# ---------------------------------------------------------------- errores

PALABRAS = set(keyword.kwlist)
CONOCIDOS = PALABRAS | {n for n in dir(builtins) if not n.startswith("_")}
FUNCIONES = {
    n for n in dir(builtins)
    if callable(getattr(builtins, n)) and not n.startswith("_") and n.islower()
}
TIPOS = {
    "str": "texto (str)",
    "int": "número entero (int)",
    "float": "número decimal (float)",
    "list": "lista (list)",
    "dict": "diccionario (dict)",
    "tuple": "tupla (tuple)",
    "bool": "verdadero o falso (bool)",
    "NoneType": "nada (None)",
    "set": "conjunto (set)",
    "function": "función",
    "builtin_function_or_method": "función",
}


def tipo(nombre):
    return TIPOS.get(nombre, nombre)


def linea_de(codigo, numero):
    lineas = codigo.split("\n")
    if numero and 1 <= numero <= len(lineas):
        return lineas[numero - 1]
    return ""


def explicar_sintaxis(e, codigo):
    m = e.msg or ""
    linea = linea_de(codigo, e.lineno)
    primera = re.match(r"\s*([A-Za-zÁÉÍÓÚáéíóúñÑ]+)", linea)
    primera = primera.group(1) if primera else ""

    if "unterminated string" in m or "unterminated f-string" in m:
        return (
            "Falta cerrar unas comillas",
            "Abriste comillas para empezar un texto y Python llegó al final de la línea sin encontrar las que lo cierran.",
            'Cuenta las comillas de esa línea: deben ir en pareja, como en "Hola".',
        )
    if "unterminated triple-quoted" in m:
        return (
            "Falta cerrar tres comillas",
            "Un texto que empieza con tres comillas también termina con tres comillas.",
            "Busca dónde termina ese texto y ciérralo.",
        )
    if "was never closed" in m:
        signo = m[1:2]
        pareja = {"(": ")", "[": "]", "{": "}"}.get(signo, "")
        return (
            f"Falta cerrar {signo}",
            f"Abriste {signo} y nunca aparece su pareja {pareja}.",
            f"Agrega {pareja} donde termina esa parte.",
        )
    if m.startswith("unmatched"):
        return (
            "Sobra un signo de cierre",
            f"Hay un {m.split(' ')[1]} que no tiene con quién hacer pareja.",
            "Bórralo, o agrega el signo que abre antes.",
        )
    if "closing parenthesis" in m:
        return (
            "Los signos no hacen pareja",
            "Abriste con un tipo de signo y cerraste con otro.",
            "( va con ), [ va con ] y { va con }.",
        )
    if "Missing parentheses in call" in m:
        return (
            "Faltan los paréntesis",
            "Lo que quieres mostrar va siempre dentro de paréntesis.",
            "La forma es print( ... ), con lo que quieres mostrar adentro.",
        )
    if "invalid character" in m or "invalid non-printable" in m:
        signo = re.search(r"'(.+?)'", m)
        signo = signo.group(1) if signo else "un signo"
        if signo in "“”„«»":
            return (
                "Esas comillas no son las de programar",
                f"El signo {signo} es una comilla curva, de las que se usan al escribir mensajes. Python solo entiende las rectas.",
                'Bórralas y usa la tecla " que está debajo del editor.',
            )
        return (
            "Hay un signo que Python no conoce",
            f"Python no sabe qué hacer con {signo}.",
            "Suele colarse al copiar y pegar. Bórralo y escríbelo de nuevo.",
        )
    if re.match(r"\s*[^\W\d]\w*\s*:\s*=", linea):
        return (
            "Sobran los dos puntos",
            "Para guardar algo se usa solo el signo =, sin : antes.",
            "Borra los dos puntos de esa línea.",
        )
    if "expected ':'" in m:
        return (
            "Faltan los dos puntos",
            "Las líneas que empiezan con if, else, for, while o def terminan con dos puntos.",
            "Agrega : al final de esa línea.",
        )
    if "expected an indented block" in m:
        return (
            "Falta el espacio al inicio",
            "Después de una línea que termina en dos puntos, lo de abajo va corrido hacia la derecha. Así sabe Python qué va adentro.",
            "Pon 4 espacios al inicio de esa línea con la tecla de tabulación.",
        )
    if "unexpected indent" in m:
        return (
            "Sobra espacio al inicio",
            "Esta línea empieza con espacios y no está dentro de nada.",
            "Borra los espacios del principio de la línea.",
        )
    if "unindent does not match" in m or "inconsistent use of tabs" in m:
        return (
            "Los espacios no están alineados",
            "Esta línea no empieza a la misma altura que las otras de su grupo.",
            "Usa siempre 4 espacios por nivel.",
        )
    if primera and primera not in PALABRAS and primera.lower() in PALABRAS and primera != primera.lower():
        return (
            f"{primera} va en minúscula",
            f"Para Python, {primera} y {primera.lower()} son palabras distintas.",
            f"Escríbela así: {primera.lower()}",
        )
    if "Maybe you meant '=='" in m or "Did you mean '=='" in m:
        return (
            "Para comparar se usan dos signos igual",
            "Un solo = guarda un valor. Para preguntar si dos cosas son iguales se escribe ==.",
            "Cambia = por == en esa línea.",
        )
    if "forgot a comma" in m:
        return (
            "Quizá falta una coma o un signo +",
            "Hay dos cosas juntas y Python no sabe cómo se relacionan.",
            "Dentro de print puedes separarlas con una coma. Revisa también que el texto tenga sus dos comillas.",
        )
    if "cannot assign to" in m:
        return (
            "El nombre va a la izquierda",
            "A la izquierda del = va el nombre de la variable y a la derecha el valor que guarda.",
            "Por ejemplo: voltaje = 12",
        )
    if "invalid decimal literal" in m:
        return (
            "Un nombre no puede empezar con un número",
            "Python vio un número pegado a unas letras.",
            "Usa panel2 en lugar de 2panel. Si es una cuenta, falta el signo, como en 2 * x.",
        )
    if "leading zeros" in m:
        return (
            "Un entero no lleva ceros adelante",
            "Python no acepta números como 05.",
            "Escribe solo 5, o ponlo entre comillas si es un código.",
        )
    if "'return' outside function" in m:
        return (
            "return está fuera de una función",
            "return solo funciona dentro de un def.",
            "Revisa que esté corrido 4 espacios, debajo de su def.",
        )
    if "outside loop" in m:
        return (
            "break o continue está fuera de un ciclo",
            "Solo funcionan dentro de un for o un while.",
            "Revisa los espacios al inicio de esa línea.",
        )
    if "f-string" in m:
        return (
            "Algo no cuadra dentro de las llaves",
            "En un texto que empieza con f, dentro de { } va el nombre de una variable o una cuenta.",
            "Revisa que cada { tenga su } y que adentro no quede vacío.",
        )
    if "positional argument follows keyword" in m:
        return (
            "El orden de los datos no sirve",
            "Los datos con nombre, como sep=\"\", van de últimos.",
            "Muévelos al final, antes de cerrar el paréntesis.",
        )
    if "Did you mean" in m:
        sugerida = re.search(r"Did you mean '(.+?)'", m)
        if sugerida:
            return (
                "Una palabra está mal escrita",
                f"Parece que quisiste escribir {sugerida.group(1)}.",
                "Revisa esa palabra letra por letra.",
            )
    return (
        "Python no entendió esta línea",
        "Falta algo, sobra algo o está en otro orden.",
        "Revisa comillas, paréntesis, comas y dos puntos. A veces el error está en la línea de arriba.",
    )


def explicar_nombre(e, codigo, conocidos):
    nombre = getattr(e, "name", None)
    if not nombre:
        m = re.search(r"'(.+?)'", str(e))
        nombre = m.group(1) if m else "ese nombre"
    cambiada = con_dos_puntos(codigo, nombre)
    if cambiada:
        return (
            f"{nombre} no tiene nada guardado",
            f"En la línea {cambiada} usaste : después de {nombre}. Los dos puntos no guardan nada, por eso aquí Python no lo encuentra.",
            f"En la línea {cambiada}, cambia : por =.",
        )
    todos = set(conocidos) | CONOCIDOS
    if isinstance(e, UnboundLocalError):
        return (
            f"{nombre} todavía no tiene valor aquí",
            "Dentro de una función usaste esa variable antes de guardarle algo.",
            "Pásala como dato entre los paréntesis de la función, o guárdale un valor primero.",
        )
    iguales = [n for n in todos if n.lower() == nombre.lower() and n != nombre]
    if iguales:
        bien = iguales[0]
        return (
            f"{nombre} se escribe {bien}",
            "Python distingue mayúsculas de minúsculas, así que para él son palabras distintas.",
            f"Cambia {nombre} por {bien}.",
        )
    cerca = difflib.get_close_matches(nombre, sorted(set(conocidos) | FUNCIONES), 1, 0.72)
    if cerca:
        return (
            f"Python no conoce {nombre}",
            f"Se parece mucho a {cerca[0]}. Quizá se fue una letra.",
            "Compara las dos palabras letra por letra.",
        )
    return (
        f"Python no conoce {nombre}",
        "Lo que va sin comillas es para Python el nombre de algo guardado, y no hay nada guardado con ese nombre.",
        f'Si es un texto, ponlo entre comillas: "{nombre}". Si es una variable, guárdale un valor en una línea de más arriba.',
    )


def explicar_tipo(e, codigo):
    m = str(e)
    c = re.search(r'can only concatenate str \(not "(\w+)"\) to str', m)
    if c:
        return (
            "No se puede unir un texto con un número" if c.group(1) in ("int", "float") else "Solo se une texto con texto",
            f"El signo + une textos entre sí. Aquí hay un texto y algo de tipo {tipo(c.group(1))}.",
            "Convierte el número con str( ), usa una coma dentro de print, o escribe un texto con f y llaves.",
        )
    c = re.search(r"unsupported operand type\(s\) for (.+?): '(\w+)' and '(\w+)'", m)
    if c:
        a, b = c.group(2), c.group(3)
        extra = (
            "Lo que llega de input( ) siempre es texto. Conviértelo con int( ) o float( ) antes de hacer cuentas."
            if "str" in (a, b)
            else "Revisa qué guarda cada variable. Si una viene de una función, quizá le falta return."
            if "NoneType" in (a, b)
            else "Revisa qué guarda cada variable de esa línea."
        )
        return (
            "Esa cuenta mezcla cosas distintas",
            f"No se puede usar {c.group(1)} entre {tipo(a)} y {tipo(b)}.",
            extra,
        )
    c = re.search(r"'(.+?)' not supported between instances of '(\w+)' and '(\w+)'", m)
    if c:
        return (
            "No se pueden comparar",
            f"Quieres comparar {tipo(c.group(2))} con {tipo(c.group(3))}.",
            "Si el dato viene de input( ), conviértelo primero con int( ) o float( ).",
        )
    c = re.search(r"(\w+)\(\) missing (\d+) required positional argument", m)
    if c:
        return (
            f"A {c.group(1)} le faltan datos",
            f"Esa función espera {c.group(2)} dato{'s' if c.group(2) != '1' else ''} más entre los paréntesis.",
            "Mira la línea del def: necesitas darle un valor por cada nombre que aparece ahí.",
        )
    c = re.search(r"(\w+)\(\) takes (.+?) positional arguments? but (\d+)", m)
    if c:
        return (
            f"A {c.group(1)} le sobran datos",
            f"Le diste {c.group(3)} y espera {c.group(2).replace('from', 'de').replace(' to ', ' a ')}.",
            "Compara lo que le das con lo que pide su def.",
        )
    c = re.search(r"'(\w+)' object is not callable", m)
    if c:
        return (
            "Pusiste paréntesis a algo que no es una función",
            f"Eso es {tipo(c.group(1))}, y los paréntesis solo se usan para llamar funciones.",
            "Revisa si guardaste una variable con el nombre de una función, como print o input. Si es una multiplicación, falta el *.",
        )
    c = re.search(r"'(\w+)' object is not (iterable|subscriptable)", m)
    if c:
        return (
            "Eso no se puede recorrer ni partir",
            f"Es {tipo(c.group(1))}, y solo las listas y los textos tienen partes.",
            "Si querías repetir un número de veces, usa range( ).",
        )
    c = re.search(r"'(\w+)' object cannot be interpreted as an integer", m)
    if c:
        return (
            "Aquí hace falta un número entero",
            f"Recibió {tipo(c.group(1))}.",
            "Conviértelo con int( ).",
        )
    return (
        "Un dato no es del tipo que se necesita",
        "Python esperaba otra clase de dato en esa línea.",
        "Muestra el dato con print(type(tu_variable)) para ver qué es.",
    )


def explicar_valor(e, codigo):
    m = str(e)
    c = re.search(r"invalid literal for int\(\) with base 10: (.+)", m)
    if c:
        dato = c.group(1)
        limpio = dato.strip("'\"")
        if not limpio.strip():
            return ("No llegó ningún número", "int( ) recibió un texto vacío.", "Escribe un número cuando el programa pregunte.")
        if re.fullmatch(r"\s*-?\d+[.,]\d+\s*", limpio):
            return (
                "Ese número tiene decimales",
                f"int( ) solo convierte enteros y recibió {dato}.",
                "Para números con punto decimal usa float( ).",
            )
        return (
            "Eso no se puede convertir a número",
            f"int( ) recibió {dato}, que no es un número entero.",
            "Escribe solo dígitos, sin letras ni unidades.",
        )
    c = re.search(r"could not convert string to float: (.+)", m)
    if c:
        dato = c.group(1)
        if re.fullmatch(r"['\"]\s*-?\d+,\d+\s*['\"]", dato):
            return (
                "El decimal va con punto",
                f"Python recibió {dato}, con coma.",
                "Escribe 3.5 en lugar de 3,5.",
            )
        return (
            "Eso no se puede convertir a número",
            f"float( ) recibió {dato}, que no es un número.",
            "Escribe solo el número, sin letras ni unidades.",
        )
    if "not enough values to unpack" in m or "too many values to unpack" in m:
        return (
            "No coinciden los nombres con los valores",
            "Hay más nombres que valores, o al revés.",
            "Cuenta cuántos hay a cada lado del signo =.",
        )
    if "math domain error" in m or "expected a nonnegative" in m:
        return ("Esa cuenta no tiene resultado", "Por ejemplo, la raíz de un número negativo.", "Revisa el valor que le das a la función.")
    return ("Un valor no sirve para esa operación", "El tipo de dato es correcto, pero su contenido no.", "Muestra el valor con print antes de esa línea.")


def explicar(e, codigo, conocidos=()):
    if isinstance(e, SyntaxError):
        return explicar_sintaxis(e, codigo)
    if isinstance(e, NameError):
        return explicar_nombre(e, codigo, conocidos)
    if isinstance(e, TypeError):
        return explicar_tipo(e, codigo)
    if isinstance(e, ValueError) and not isinstance(e, UnicodeError):
        return explicar_valor(e, codigo)
    if isinstance(e, ZeroDivisionError):
        return ("No se puede dividir entre cero", "El número de abajo de la división vale 0.", "Revisa cuánto vale esa variable, o usa if para evitar ese caso.")
    if isinstance(e, IndexError):
        return ("Esa posición no existe", "Pediste un elemento que está más allá del final.", "Las posiciones empiezan en 0: en una lista de 3 son 0, 1 y 2.")
    if isinstance(e, KeyError):
        return ("Esa clave no está en el diccionario", f"No hay nada guardado con la clave {e}.", "Revisa cómo está escrita, con sus mayúsculas.")
    if isinstance(e, AttributeError):
        c = re.search(r"'(\w+)' object has no attribute '(\w+)'", str(e))
        if c:
            obj, atr = c.groups()
            clase = getattr(builtins, obj, None)
            cerca = difflib.get_close_matches(atr.lower(), dir(clase), 1, 0.6) if clase else []
            if cerca:
                return (f"No existe .{atr}", f"Se parece a .{cerca[0]}, que sí existe para {tipo(obj)}.", "Revisa cómo está escrito después del punto.")
            return (f"No existe .{atr}", f"Lo que está antes del punto es {tipo(obj)}, y no tiene esa función.", "Revisa qué guarda esa variable.")
        return ("Eso no existe después del punto", "El módulo o el dato no tiene nada con ese nombre.", "Revisa cómo está escrito.")
    if isinstance(e, ModuleNotFoundError):
        return (f"No se encontró {e.name}", "Ese módulo no viene incluido o está mal escrito.", "Los que sí funcionan aquí: math, random, datetime, numpy, matplotlib, sympy y pandas, entre otros.")
    if isinstance(e, ImportError):
        return ("Eso no está dentro del módulo", "El módulo existe, pero no tiene ese nombre adentro.", "Revisa la línea del import.")
    if isinstance(e, RecursionError):
        return ("La función se llama a sí misma sin parar", "Python la detuvo después de muchas vueltas.", "Agrega una condición que la haga terminar.")
    if isinstance(e, EOFError):
        return ("El programa pidió más datos de los que recibió", "Hay más input( ) de los que se esperaban.", "Revisa cuántas preguntas hace tu programa.")
    if isinstance(e, FileNotFoundError):
        return ("Ese archivo no existe", f"No se encontró {getattr(e, 'filename', '')}.", "Aquí solo se pueden leer archivos que el mismo programa creó antes.")
    if isinstance(e, AssertionError):
        return ("Una comprobación no se cumplió", "assert revisa que algo sea cierto, y aquí no lo fue.", "Compara el valor que tienes con el que esperabas.")
    if isinstance(e, KeyboardInterrupt):
        return ("Programa detenido", "Lo detuviste antes de que terminara.", "")
    if isinstance(e, MemoryError):
        return ("Se acabó la memoria", "El programa guardó demasiados datos.", "Prueba con una cantidad más pequeña.")
    if isinstance(e, DemasiadaSalida):
        return ("El programa no paraba de escribir", "Casi siempre es un ciclo que nunca termina.", "Revisa la condición del while: algo adentro tiene que cambiar para que se detenga.")
    return ("El programa se detuvo por un error", "Abajo está el mensaje original de Python.", "Revisa la línea marcada.")


def informe_error(e, codigo, conocidos=()):
    linea = None
    if isinstance(e, SyntaxError) and (e.filename in (ARCHIVO, None)):
        linea = e.lineno
    else:
        for marco, numero in traceback.walk_tb(e.__traceback__):
            if marco.f_code.co_filename == ARCHIVO:
                linea = numero
    titulo, que, revisa = explicar(e, codigo, conocidos)
    if isinstance(e, DemasiadaSalida):
        original = "La salida pasó de 200 000 caracteres"
    else:
        original = traceback.TracebackException.from_exception(e).format_exception_only()
        original = [t for t in original][-1].strip()
    return {
        "titulo": titulo,
        "que": que,
        "revisa": revisa,
        "linea": linea,
        "original": original,
        "texto_linea": linea_de(codigo, linea).strip() if linea else "",
    }


# ---------------------------------------------------------------- ejecutar

def nuevo_espacio():
    return {"__name__": "__main__", "__builtins__": builtins, "__file__": ARCHIVO}


def compilar(codigo):
    linecache.cache[ARCHIVO] = (len(codigo), None, [l + "\n" for l in codigo.split("\n")], ARCHIVO)
    return compile(codigo, ARCHIVO, "exec")


def recortar(e):
    """Quita de la traza lo que pertenece a este ayudante."""
    tb = e.__traceback__
    while tb and tb.tb_frame.f_code.co_filename != ARCHIVO:
        tb = tb.tb_next
    return e.with_traceback(tb) if tb else e


def preparar_graficos(codigo, mostrar):
    if "matplotlib" not in codigo and "sympy" not in codigo:
        return
    try:
        import matplotlib
        matplotlib.use("agg")
        import matplotlib.pyplot as plt
    except ImportError:
        return
    plt.close("all")

    def show(*args, **kwargs):
        import base64
        for numero in plt.get_fignums():
            memoria = io.BytesIO()
            plt.figure(numero).savefig(memoria, format="png", dpi=150, bbox_inches="tight")
            sys.stdout.flush()
            mostrar(base64.b64encode(memoria.getvalue()).decode())
        plt.close("all")

    plt.show = show


def cerrar_graficos():
    plt = sys.modules.get("matplotlib.pyplot")
    if plt and plt.get_fignums():
        plt.show()


def ejecutar(codigo, emitir, pedir, mostrar, respuestas_json="null", semilla=0, saltar=0):
    """Corre el programa. Con respuestas_json en "null", pedir() espera la
    respuesta de verdad; con una lista, se usan esas y al acabarse se avisa."""
    respuestas = json.loads(respuestas_json)
    repetir = respuestas is not None
    pantalla = Pantalla(emitir, saltar)
    entrada_original, sleep_original = builtins.input, time.sleep
    salida, errores = sys.stdout, sys.stderr
    pendientes = list(respuestas or [])
    agotada = [False]

    def entrada(aviso=""):
        if agotada[0]:
            raise NecesitaEntrada()
        aviso = str(aviso)
        if not repetir:
            pantalla.flush()
            dato = pedir(aviso)
            return "" if dato is None else str(dato)
        if pendientes:
            return pendientes.pop(0)
        agotada[0] = True
        pantalla.flush()
        pedir(aviso)
        raise NecesitaEntrada()

    def dormir(segundos):
        pantalla.flush()
        if not pantalla.saltar:
            sleep_original(segundos)

    espacio = nuevo_espacio()
    if repetir:
        random.seed(semilla)
    resultado = {"ok": True}
    try:
        builtins.input, time.sleep = entrada, dormir
        sys.stdout = sys.stderr = pantalla
        preparar_graficos(codigo, mostrar)
        exec(compilar(codigo), espacio)
        cerrar_graficos()
    except NecesitaEntrada:
        resultado = {"espera": True}
    except SystemExit as e:
        if isinstance(e.code, str):
            pantalla.write(e.code + "\n")
    except BaseException as e:
        if agotada[0]:
            resultado = {"espera": True}
        else:
            nombres = [n for n in espacio if not n.startswith("__")]
            resultado = {"ok": False, "error": informe_error(recortar(e), codigo, nombres)}
    finally:
        try:
            pantalla.flush()
        except BaseException:
            pass
        builtins.input, time.sleep = entrada_original, sleep_original
        sys.stdout, sys.stderr = salida, errores
    if agotada[0]:
        resultado = {"espera": True}
    resultado["emitido"] = pantalla.total
    return json.dumps(resultado)


# ---------------------------------------------------------------- revisar

def usa(arbol, codigo):
    """Qué piezas del lenguaje aparecen en el programa."""
    piezas = set()
    for n in ast.walk(arbol):
        if isinstance(n, ast.Call):
            if isinstance(n.func, ast.Name):
                piezas.add(n.func.id)
            elif isinstance(n.func, ast.Attribute):
                piezas.add("." + n.func.attr)
        elif isinstance(n, ast.JoinedStr):
            piezas.add("f-string")
        elif isinstance(n, ast.FunctionDef):
            piezas.add("def")
        elif isinstance(n, ast.Return) and n.value is not None:
            piezas.add("return")
        elif isinstance(n, ast.If):
            piezas.add("if")
            if n.orelse:
                piezas.add("else")
        elif isinstance(n, ast.For):
            piezas.add("for")
        elif isinstance(n, ast.While):
            piezas.add("while")
        elif isinstance(n, (ast.List, ast.ListComp)):
            piezas.add("lista")
        elif isinstance(n, ast.Assign):
            piezas.add("variable")
        elif isinstance(n, ast.BinOp):
            piezas.add("cuenta")
    if re.search(r"^\s*#|\s#", codigo, re.M):
        piezas.add("comentario")
    return piezas


def limpio(texto):
    lineas = [l.rstrip() for l in texto.replace("\r", "").split("\n")]
    while lineas and not lineas[-1]:
        lineas.pop()
    while lineas and not lineas[0]:
        lineas.pop(0)
    return "\n".join(lineas)


def suave(texto):
    return re.sub(r"\s+", " ", texto).strip().lower()


def con_datos(caso):
    datos = caso.get("entradas") or []
    if not datos:
        return ""
    return "Cuando se responde " + " y luego ".join(f"«{d}»" if d else "nada" for d in datos) + ": "


def falla(mensaje, **mas):
    return json.dumps({"ok": False, "mensaje": mensaje, **mas})


def revisar(codigo, ejercicio_json):
    ej = json.loads(ejercicio_json)
    if not codigo.strip():
        return falla("El cuadro está vacío. Escribe tu programa y vuelve a tocar Revisar.")
    try:
        programa = compilar(codigo)
        arbol = ast.parse(codigo)
    except SyntaxError as e:
        return falla("Antes de revisar, hay que arreglar un error.", error=informe_error(e, codigo))

    piezas = usa(arbol, codigo)
    casos = ej.get("casos") or [{}]
    entrada_original, sleep_original = builtins.input, time.sleep
    salida, errores = sys.stdout, sys.stderr
    for caso in casos:
        cola = list(caso.get("entradas") or [])
        memoria = io.StringIO()
        avisos = []

        def entrada(aviso=""):
            avisos.append(str(aviso))
            if not cola:
                raise EOFError("EOF when reading a line")
            return str(cola.pop(0))

        espacio = nuevo_espacio()
        try:
            builtins.input, time.sleep = entrada, lambda s: None
            sys.stdout = sys.stderr = memoria
            exec(programa, espacio)
        except SystemExit:
            pass
        except BaseException as e:
            nombres = [n for n in espacio if not n.startswith("__")]
            inicio = con_datos(caso)
            aviso = "tu programa se detuvo con un error." if inicio else "Tu programa se detuvo con un error."
            return falla(inicio + aviso, error=informe_error(recortar(e), codigo, nombres))
        finally:
            builtins.input, time.sleep = entrada_original, sleep_original
            sys.stdout, sys.stderr = salida, errores

        obtenido = limpio(memoria.getvalue())
        inicio = con_datos(caso)

        if cola:
            total = len(caso["entradas"])
            hechas = total - len(cola)
            if not hechas:
                return falla(f"Falta preguntar. El ejercicio pide {contar(total, 'dato')}, y cada pregunta es un input( ).")
            return falla(f"Vas bien, pero falta una parte. El ejercicio pide {contar(total, 'dato')} y tu programa pregunta {hechas}. Cada pregunta es un input( ).", obtenido=limpio(memoria.getvalue()))

        if "exacto" in caso:
            esperado = limpio(caso["exacto"])
            if obtenido != esperado:
                if not obtenido:
                    aviso = "Tu programa no mostró nada. Para mostrar algo se usa print( )."
                elif suave(obtenido) == suave(esperado):
                    aviso = "Casi. Las palabras están bien; revisa mayúsculas, espacios y saltos de línea."
                elif re.sub(r"[^\w ]", "", suave(obtenido)) == re.sub(r"[^\w ]", "", suave(esperado)):
                    aviso = "Casi. Las palabras están bien; revisa los signos y los espacios."
                else:
                    aviso = "Lo que se ve en pantalla todavía no es lo que pide el ejercicio."
                return falla(inicio + aviso, obtenido=obtenido, esperado=esperado)

        for parte in caso.get("contiene") or []:
            if suave(parte) not in suave(obtenido):
                aviso = "Tu programa no mostró nada. Para mostrar algo se usa print( )." if not obtenido else f"en pantalla debería aparecer «{parte}»."
                return falla(inicio + aviso if inicio else aviso[0].upper() + aviso[1:], obtenido=obtenido)

        for parte in caso.get("sin") or []:
            if suave(parte) in suave(obtenido):
                return falla(inicio + f"en pantalla no debería aparecer «{parte}».", obtenido=obtenido)

        if caso.get("lineas") and len([l for l in obtenido.split("\n") if l.strip()]) < caso["lineas"]:
            return falla(f"Se esperan al menos {caso['lineas']} líneas en pantalla.", obtenido=obtenido)

        for nombre, valor in (ej.get("variables") or {}).items():
            if nombre not in espacio:
                parecidos = [n for n in espacio if n.lower() == nombre.lower()]
                if parecidos:
                    return falla(f"La variable se debe llamar {nombre}, y la tuya se llama {parecidos[0]}. Las mayúsculas cuentan.")
                return falla(f"Falta la variable {nombre}.")
            real = espacio[nombre]
            numeros = type(real) in (int, float) and type(valor) in (int, float)
            if valor is not None and ((abs(real - valor) > 1e-9) if numeros else (type(real) is not type(valor) or real != valor)):
                return falla(f"{nombre} guarda {real!r} y debería guardar {valor!r}.")

        for f in ej.get("funciones") or []:
            nombre = f["nombre"]
            funcion = espacio.get(nombre)
            if not callable(funcion):
                return falla(f"Falta la función {nombre}. Empieza con def {nombre}( ... ):")
            for prueba in f["pruebas"]:
                datos, esperado = prueba["datos"], prueba["da"]
                llamada = f"{nombre}({', '.join(repr(d) for d in datos)})"
                memoria2 = io.StringIO()
                try:
                    sys.stdout = memoria2
                    real = funcion(*datos)
                except BaseException as e:
                    sys.stdout = salida
                    return falla(f"Al llamar {llamada} hubo un error.", error=informe_error(recortar(e), codigo, list(espacio)))
                finally:
                    sys.stdout = salida
                if real is None and esperado is not None:
                    extra = " Tu función muestra el resultado con print, pero no lo devuelve." if memoria2.getvalue() else ""
                    return falla(f"{llamada} no devolvió nada. Para devolver un resultado se usa return.{extra}")
                igual = (
                    abs(real - esperado) < 1e-6
                    if isinstance(real, (int, float)) and isinstance(esperado, (int, float)) and not isinstance(real, bool)
                    else real == esperado
                )
                if not igual:
                    return falla(f"{llamada} devolvió {real!r} y debería devolver {esperado!r}.")

    for pieza in ej.get("usa") or []:
        if pieza["pieza"] not in piezas:
            return falla(pieza["aviso"])
    for pieza in ej.get("evita") or []:
        if pieza["pieza"] in piezas:
            return falla(pieza["aviso"])
    return json.dumps({"ok": True})


# ---------------------------------------------------------------- mirar mientras se escribe

def error_de_sintaxis(codigo):
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            compile(codigo, ARCHIVO, "exec")
    except SyntaxError as e:
        return e
    except (ValueError, MemoryError, RecursionError):
        return None
    return None


def cambiar_linea(codigo, numero, nueva):
    lineas = codigo.split("\n")
    lineas[numero - 1] = nueva
    return "\n".join(lineas)


def arreglo(codigo, numero, nueva):
    return {"codigo": cambiar_linea(codigo, numero, nueva), "linea": nueva.strip()}


def intentos(linea, mensaje):
    """Cambios pequeños que suelen resolver un error de escritura."""
    base, cola = linea.rstrip(), []
    junto = re.match(r"(\s*[^\W\d]\w*)\s*:\s*=\s*(.+)$", base)
    if junto:
        cola.append(f"{junto.group(1)} = {junto.group(2)}")
    if "invalid character" in mensaje:
        rectas = re.sub("[“”„«»]", '"', re.sub("[‘’]", "'", base))
        if rectas != base:
            cola.append(rectas)
    if "unterminated" in mensaje and "triple" not in mensaje:
        for c in ('"', "'"):
            if base.count(c) % 2:
                abre = re.match(rf"(.*?\()\s*([^{c}(]+{c}\)*)$", base)
                if abre:
                    cola.append(abre.group(1) + c + abre.group(2))
                asigna = re.match(rf"(\s*\w+\s*=\s*)([^{c}(=]+{c})$", base)
                if asigna:
                    cola.append(asigna.group(1) + c + asigna.group(2))
                cierre = re.match(r"(.*?)(\)+)$", base)
                if cierre:
                    cola.append(cierre.group(1) + c + cierre.group(2))
                cola += [base + c, base + c + ")", base + c + "))"]
    if "was never closed" in mensaje:
        cierra = {"(": ")", "[": "]", "{": "}"}.get(mensaje[1:2], ")")
        cola += [base + cierra, base + cierra * 2]
        if base.endswith(":"):
            cola.append(base[:-1] + cierra + ":")
    if mensaje.startswith("unmatched") and len(mensaje.split(" ")) > 1:
        signo = mensaje.split(" ")[1].strip("'")
        lugar = base.rfind(signo)
        if lugar >= 0:
            cola.append(base[:lugar] + base[lugar + 1:])
    if "Missing parentheses" in mensaje:
        c = re.match(r"(\s*)print\s+(.+)$", base)
        if c:
            cola.append(f"{c.group(1)}print({c.group(2)})")
    if "expected ':'" in mensaje:
        cola.append(base + ":")
    if "expected an indented block" in mensaje:
        cola.append("    " + base)
    if "unexpected indent" in mensaje:
        cola.append(base.lstrip())
    if "==" in mensaje:
        cola.append(re.sub(r"(?<![=!<>])=(?!=)", "==", base, count=1))
    if "forgot a comma" in mensaje or "invalid syntax" in mensaje:
        cola.append(re.sub(r"([\"'])\s+(\w)", r"\1, \2", base, count=1))
        cola.append(re.sub(r"(\w)\s+([\"'])", r"\1, \2", base, count=1))
    c = re.match(r"(\s*)([^\W\d]\w*)(.*)$", base)
    if c and c.group(2) not in PALABRAS:
        palabra = c.group(2)
        cerca = [palabra.lower()] if palabra.lower() in PALABRAS else difflib.get_close_matches(palabra.lower(), ["if", "elif", "else", "for", "while", "def", "return", "import", "from"], 1, 0.7)
        for p in cerca:
            cola.append(c.group(1) + p + c.group(3))
            if not base.endswith(":"):
                cola.append(c.group(1) + p + c.group(3) + ":")
    return [x for x in cola if x != linea]


def arreglar_sintaxis(codigo, e):
    n = e.lineno
    if not n or n > len(codigo.split("\n")):
        return None
    linea = linea_de(codigo, n)
    if len(linea) > 300:
        return None
    for nueva in intentos(linea, e.msg or ""):
        otro = cambiar_linea(codigo, n, nueva)
        queda = error_de_sintaxis(otro)
        if queda is None or (queda.lineno or 0) > n:
            return arreglo(codigo, n, nueva)
    return None


def poner(codigo, nodo, texto, hasta=True):
    """Cambia en su línea lo que ocupa un nodo. Las columnas de ast vienen en bytes."""
    linea = linea_de(codigo, nodo.lineno).encode()
    fin = nodo.end_col_offset if hasta else nodo.col_offset
    nueva = (linea[:nodo.col_offset] + texto.encode() + linea[fin:]).decode()
    return arreglo(codigo, nodo.lineno, nueva)


def nota(tono, linea, titulo, que, revisa="", arreglo=None):
    return {"tono": tono, "linea": linea, "titulo": titulo, "que": que, "revisa": revisa, "arreglo": arreglo}


def es_llamada(n, *nombres):
    return isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id in nombres


def es_numero(n):
    return isinstance(n, ast.Constant) and type(n.value) in (int, float)


def parece_tipo(n, clases):
    """Si lo que va después de los dos puntos es de verdad el tipo de una variable."""
    if isinstance(n, ast.Name):
        return n.id in clases or isinstance(getattr(builtins, n.id, None), type)
    if isinstance(n, ast.Constant):
        return n.value is None or (isinstance(n.value, str) and (n.value in clases or isinstance(getattr(builtins, n.value, None), type)))
    if isinstance(n, ast.Subscript):
        return parece_tipo(n.value, clases)
    if isinstance(n, ast.Attribute):
        return parece_tipo(n.value, clases)
    if isinstance(n, ast.BinOp) and isinstance(n.op, ast.BitOr):
        return parece_tipo(n.left, clases) and parece_tipo(n.right, clases)
    return False


def mal_guardadas(arbol):
    """Líneas como nombre: input( ), donde : quedó en el lugar de =."""
    clases = {n.name for n in ast.walk(arbol) if isinstance(n, ast.ClassDef)}
    for n in ast.walk(arbol):
        if isinstance(n, (ast.Import, ast.ImportFrom)):
            clases.update((a.asname or a.name).split(".")[0] for a in n.names)
        elif isinstance(n, ast.TypeAlias):
            clases.add(n.name.id)
    return sorted((n for n in ast.walk(arbol) if isinstance(n, ast.AnnAssign) and n.value is None and isinstance(n.target, ast.Name) and not parece_tipo(n.annotation, clases)), key=lambda n: n.lineno)


def con_dos_puntos(codigo, nombre):
    try:
        arbol = ast.parse(codigo)
    except (SyntaxError, ValueError, MemoryError, RecursionError):
        return None
    return next((n.lineno for n in mal_guardadas(arbol) if n.target.id == nombre), None)


def mirar_dos_puntos(arbol, codigo):
    notas = []
    for n in mal_guardadas(arbol):
        linea = linea_de(codigo, n.lineno).encode()
        cambio = None
        if n.annotation.lineno == n.lineno:
            nueva = linea[:n.target.end_col_offset].decode() + " = " + linea[n.annotation.col_offset:].decode()
            cambio = arreglo(codigo, n.lineno, nueva)
        notas.append(nota("mal", n.lineno, "Aquí va = en lugar de dos puntos", f"Los dos puntos no guardan nada: {n.target.id} se queda sin valor y el programa falla más abajo.", f"Cambia : por = después de {n.target.id}.", cambio))
    return notas


def mirar_nombres(arbol, codigo):
    notas, puestos, primera = [], set(), {}
    for n in ast.walk(arbol):
        if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Store):
            puestos.add(n.id)
        elif isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            puestos.add(n.name)
        elif isinstance(n, ast.arg):
            puestos.add(n.arg)
        elif isinstance(n, (ast.Import, ast.ImportFrom)):
            for a in n.names:
                if a.name == "*":
                    return [], puestos
                puestos.add((a.asname or a.name).split(".")[0])
        elif isinstance(n, ast.ExceptHandler) and n.name:
            puestos.add(n.name)
        elif isinstance(n, (ast.MatchAs, ast.MatchStar)) and n.name:
            puestos.add(n.name)
        elif isinstance(n, (ast.Global, ast.Nonlocal)):
            puestos.update(n.names)
    conocidos = puestos | set(dir(builtins)) | {"__name__", "__file__"}
    ya = set()
    leidos = sorted((n for n in ast.walk(arbol) if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Load)), key=lambda n: (n.lineno, n.col_offset))
    for n in leidos:
        if n.id in conocidos or (n.id, n.lineno) in ya:
            continue
        ya.add((n.id, n.lineno))
        falso = NameError(f"name '{n.id}' is not defined")
        falso.name = n.id
        titulo, que, revisa = explicar_nombre(falso, codigo, puestos)
        iguales = [x for x in puestos | CONOCIDOS if x.lower() == n.id.lower()]
        cerca = iguales or difflib.get_close_matches(n.id, sorted(puestos | FUNCIONES), 1, 0.72)
        cambio = poner(codigo, n, cerca[0] if cerca else f'"{n.id}"')
        notas.append(nota("mal", n.lineno, titulo, que, revisa, cambio))
    # Usar algo antes de guardarlo, solo en lo que va fuera de funciones y ciclos.
    if not any(isinstance(n, (ast.FunctionDef, ast.For, ast.While, ast.Lambda, ast.ClassDef)) for n in ast.walk(arbol)):
        for n in ast.walk(arbol):
            if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Store):
                primera[n.id] = min(primera.get(n.id, n.lineno), n.lineno)
        for n in leidos:
            if n.id in primera and n.lineno < primera[n.id] and n.id not in CONOCIDOS:
                notas.append(nota("mal", n.lineno, f"{n.id} se usa antes de guardarla", f"Python lee de arriba hacia abajo y {n.id} recibe su valor hasta la línea {primera[n.id]}.", "Mueve esa línea más arriba."))
    return notas, puestos


def mirar_detalles(arbol, codigo, puestos, ej):
    notas = []
    dentro_f = {id(x) for n in ast.walk(arbol) if isinstance(n, ast.JoinedStr) for x in ast.walk(n)}
    con_format = {id(n.func.value) for n in ast.walk(arbol) if isinstance(n, ast.Call) and isinstance(n.func, ast.Attribute)}
    de_input = {}
    for n in ast.walk(arbol):
        if isinstance(n, ast.Assign) and len(n.targets) == 1 and isinstance(n.targets[0], ast.Name):
            nombre, v = n.targets[0].id, n.value
            de_input[nombre] = es_llamada(v, "input") and de_input.get(nombre, True)
            if nombre in FUNCIONES:
                notas.append(nota("mal", n.lineno, f"{nombre} ya es una instrucción", f"Si guardas algo con el nombre {nombre}, deja de funcionar como instrucción en el resto del programa.", f"Usa otro nombre, por ejemplo mi_{nombre}."))
    for n in ast.walk(arbol):
        if isinstance(n, ast.Expr):
            v = n.value
            if isinstance(v, ast.Name) and v.id in FUNCIONES:
                notas.append(nota("mal", n.lineno, f"A {v.id} le faltan los paréntesis", "Sin paréntesis la instrucción no se ejecuta.", f"La forma es {v.id}( ... )."))
            elif isinstance(v, (ast.Name, ast.BinOp)) or (isinstance(v, ast.Constant) and not (isinstance(v.value, str) and "\n" in v.value) and v.value is not ...):
                trozo = ast.get_source_segment(codigo, v)
                una = n.lineno == n.end_lineno
                notas.append(nota("idea", n.lineno, "Esta línea no muestra nada", "Python calcula eso y lo olvida. Para verlo en pantalla va dentro de print.", "", poner(codigo, v, f"print({trozo})") if una and trozo else None))
            elif es_llamada(v, "input"):
                notas.append(nota("idea", n.lineno, "Esa respuesta se pierde", "input pregunta, pero nadie guarda lo que se contesta.", "Ponle un nombre delante, así: nombre = input( ... )"))
        elif isinstance(n, ast.Constant) and isinstance(n.value, str) and id(n) not in dentro_f and id(n) not in con_format:
            m = re.search(r"\{\s*([^\W\d]\w*)", n.value)
            if m and m.group(1) in puestos and n.lineno == n.end_lineno:
                notas.append(nota("mal", n.lineno, "Falta una f antes de las comillas", f"Sin la f, Python muestra {{{m.group(1)}}} tal cual en lugar de su valor.", "", poner(codigo, n, "f", False)))
        elif isinstance(n, (ast.BinOp, ast.Compare)):
            if isinstance(n, ast.BinOp):
                a, b = n.left, n.right
                cuenta = not isinstance(n.op, (ast.Add, ast.Mult, ast.Mod))
                mezcla = isinstance(n.op, ast.Add) or cuenta
            else:
                a, b = n.left, n.comparators[0]
                cuenta, mezcla = False, True
            for x, otro in ((a, b), (b, a)):
                directa = es_llamada(x, "input")
                if (isinstance(x, ast.Name) and de_input.get(x.id)) or directa:
                    ambos = isinstance(otro, ast.Name) and de_input.get(otro.id)
                    if cuenta or (mezcla and es_numero(otro)) or (isinstance(n, ast.BinOp) and isinstance(n.op, ast.Mult) and ambos):
                        que_es = "Lo que da input" if directa else x.id
                        notas.append(nota("mal", n.lineno, f"{que_es} es texto, no número", "Lo que se responde en input siempre llega como texto, aunque sean dígitos.", "Conviértelo con int( ) si es entero o con float( ) si puede tener decimales."))
                        break
    usados = {n.id for n in ast.walk(arbol) if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Load)}
    pedidas = set((ej or {}).get("variables") or {})
    for n in arbol.body:
        if isinstance(n, ast.Assign) and len(n.targets) == 1 and isinstance(n.targets[0], ast.Name):
            nombre = n.targets[0].id
            if nombre not in usados and nombre not in pedidas and not nombre.startswith("_") and nombre not in FUNCIONES:
                notas.append(nota("idea", n.lineno, f"Guardas {nombre} pero no la usas", "No es un error. Quizá falta mostrarla con print o usarla en una cuenta.", ""))
    vistas, unicas = set(), []
    for x in sorted(notas, key=lambda x: (x["tono"] != "mal", x["linea"])):
        clave = (x["linea"], x["titulo"])
        if clave not in vistas:
            vistas.add(clave)
            unicas.append(x)
    return unicas


def contar(n, palabra):
    return f"{n} {palabra}{'' if n == 1 else 's'}"


def mirar_ejercicio(arbol, codigo, ej):
    """Qué falta para completar lo que pide el ejercicio, sin decir la solución."""
    piezas = usa(arbol, codigo)
    casos = ej.get("casos") or []
    pide = max((len(c.get("entradas") or []) for c in casos), default=0)
    libre = not any(isinstance(n, (ast.For, ast.While, ast.FunctionDef)) for n in ast.walk(arbol))
    hay = sum(1 for n in ast.walk(arbol) if es_llamada(n, "input"))
    if pide and libre and hay < pide:
        if hay:
            return nota("idea", None, f"Falta una parte: llevas {hay} de {contar(pide, 'pregunta')}", f"Lo que llevas está bien escrito. El ejercicio pide {contar(pide, 'dato')} y tu programa pregunta {hay}.", "Agrega otro input( ) que guarde la respuesta en su propia variable.")
        return nota("idea", None, "Falta preguntar", f"El ejercicio pide {contar(pide, 'dato')} a la persona que usa el programa.", "Para preguntar se usa input( ), y la respuesta se guarda en una variable.")
    if libre and hay > pide and not any(isinstance(n, ast.If) for n in ast.walk(arbol)):
        return nota("idea", None, "Hay preguntas de más" if pide else "Este ejercicio no pregunta nada", f"Tu programa pregunta {hay} y el ejercicio pide {pide}.", "Lee otra vez lo que se pide.")
    for v in ej.get("variables") or {}:
        if v not in {n.id for n in ast.walk(arbol) if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Store)}:
            return nota("idea", None, f"Falta la variable {v}", f"El ejercicio pide guardar un dato con ese nombre exacto: {v}.", "")
    for f in ej.get("funciones") or []:
        if f["nombre"] not in {n.name for n in ast.walk(arbol) if isinstance(n, ast.FunctionDef)}:
            return nota("idea", None, f"Falta la función {f['nombre']}", "El ejercicio pide crearla con ese nombre exacto.", f"Empieza con def {f['nombre']}( ... ):")
    if any(c.get("exacto") or c.get("contiene") for c in casos) and "print" not in piezas:
        return nota("idea", None, "Falta mostrar el resultado", "Tu programa todavía no pone nada en la pantalla.", "Para mostrar se usa print( ).")
    for p in ej.get("usa") or []:
        if p["pieza"] not in piezas:
            return nota("idea", None, "Falta una parte", p["aviso"], "")
    for p in ej.get("evita") or []:
        if p["pieza"] in piezas:
            return nota("idea", None, "Hay algo que cambiar", p["aviso"], "")
    return None


def solo_falta_coma(antes, despues):
    junta = lambda t: "".join(t.split())
    antes, despues = junta(antes), junta(despues)
    return len(despues) == len(antes) + 1 and any(despues[i] == "," and despues[:i] + despues[i + 1:] == antes for i in range(len(despues)))


def leer_todo(codigo):
    """Sigue leyendo después de cada error de escritura para encontrarlos todos.

    Devuelve las notas, el programa como quedaría y si se pudo leer completo.
    """
    notas, actual, n = [], codigo, 0
    while len(notas) < 12:
        e = error_de_sintaxis(actual)
        if e is None:
            return notas, actual, True
        if notas and (e.lineno or 0) <= n:
            break
        n = e.lineno or 0
        titulo, que, revisa = explicar_sintaxis(e, actual)
        cambio = arreglar_sintaxis(actual, e)
        if cambio and solo_falta_coma(linea_de(actual, n), cambio["linea"]):
            titulo, que, revisa = "Falta una coma", "Entre cada cosa que pones dentro de los paréntesis va una coma.", ""
        x = nota("mal", e.lineno, titulo, que, revisa, cambio)
        x["escritura"] = True
        notas.append(x)
        if cambio:
            actual = cambio["codigo"]
            continue
        # Sin arreglo claro, esa línea se aparta para poder leer las de abajo.
        linea = linea_de(actual, n)
        if not n or linea.rstrip().endswith((":", "(", "[", "{", ",", "\\")) or re.match(r"\s*(if|elif|else|for|while|def|class|try|except|finally|with|match|case)\b", linea) or "was never closed" in (e.msg or "") or "indent" in (e.msg or "") or "triple" in (e.msg or ""):
            break
        guarda = re.match(r"(\s*)([^\W\d]\w*)\s*[=:]", linea)
        sangria = re.match(r"\s*", linea).group(0)
        actual = cambiar_linea(actual, n, f"{guarda.group(1)}{guarda.group(2)} = None" if guarda and guarda.group(2) not in PALABRAS else sangria + "pass")
    return notas, actual, False


def en_orden(notas, codigo):
    """Una nota por línea, de arriba hacia abajo, con el arreglo hecho sobre el programa original."""
    por_linea = {}
    for x in notas:
        por_linea.setdefault(x["linea"], x)
    lista = sorted(por_linea.values(), key=lambda x: x["linea"] or 0)
    for x in lista:
        if x["arreglo"]:
            nueva = linea_de(x["arreglo"]["codigo"], x["linea"])
            x["arreglo"] = arreglo(codigo, x["linea"], nueva)
    lista[0]["otras"] = [{"linea": x["linea"], "titulo": x["titulo"]} for x in lista[1:]]
    return lista[0]


def mirar(codigo, ejercicio_json="null"):
    """Revisa el programa sin correrlo. Devuelve la primera observación y, en otras, las demás líneas con error."""
    ej = json.loads(ejercicio_json)
    if not codigo.strip():
        return "null"
    malas, legible, completo = leer_todo(codigo)
    detalles = []
    if completo:
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            arbol = ast.parse(legible)
        malas += mirar_dos_puntos(arbol, legible)
        nombres, puestos = mirar_nombres(arbol, legible)
        detalles = mirar_detalles(arbol, legible, puestos, ej)
        malas += nombres + [x for x in detalles if x["tono"] == "mal"]
    if malas:
        return json.dumps(en_orden(malas, codigo))
    if ej:
        falta = mirar_ejercicio(arbol, codigo, ej)
        if falta:
            return json.dumps(falta)
    if detalles:
        return json.dumps(detalles[0])
    return json.dumps(nota("bien", None, "No veo errores", "Toca Correr para probarlo." if not ej else "Toca Revisar mi respuesta cuando quieras.", ""))
