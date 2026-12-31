/* Lecciones y retos de Corriente. (c) 2026 Claudia Isabel Figueroa. Todos los derechos reservados. */
(function (C) {
  'use strict';

  const p = (x) => ({ t: 'p', x });
  const codigo = (c, nota) => ({ t: 'codigo', c, nota });
  const adivina = (c, opciones, buena, porque) => ({ t: 'adivina', c, opciones, buena, porque });

  C.LECCIONES = [
    {
      id: 'primer-programa',
      titulo: 'Tu primer programa',
      idea: 'Hacer que la computadora escriba algo',
      partes: [
        p('Un programa es una lista de instrucciones escritas en un archivo. La computadora las lee de arriba hacia abajo y hace lo que dicen.'),
        p('El cuadro oscuro es donde se escriben. Ya tiene una instrucción. No cambies nada todavía: solo toca **Correr**.'),
        codigo('print("Hola")', 'Lo que aparece debajo, en la pantalla clara, es el resultado.'),
        p('`print` significa imprimir, aunque no usa papel: muestra en pantalla lo que le pongas entre los paréntesis.'),
        p('Ahora toca dentro del cuadro oscuro, borra Hola, escribe tu nombre entre las comillas y toca **Correr** otra vez. Eso ya es programar.'),
        adivina('print("Sol")', ['print("Sol")', '"Sol"', 'Sol'], 2, 'Las comillas le dicen a Python dónde empieza y dónde termina el texto. No se muestran.')
      ],
      ejercicio: {
        pide: 'Escribe un programa que muestre exactamente esto: **Hola, mundo**',
        inicio: '',
        casos: [{ exacto: 'Hola, mundo' }],
        pistas: [
          'La instrucción para mostrar algo es print, en minúscula.',
          'Después de print van paréntesis, y dentro de ellos el texto entre comillas.',
          'Mira el primer ejemplo de esta lección: es igual, pero con otro texto. No olvides la coma después de Hola.'
        ]
      },
      palabras: [['print', 'imprimir, mostrar'], ['run', 'correr un programa'], ['code', 'código'], ['output', 'salida, lo que se ve']]
    },
    {
      id: 'signos',
      titulo: 'Los signos importan',
      idea: 'Mayúsculas, comillas y paréntesis',
      partes: [
        p('Python lee letra por letra y no adivina. Si falta un signo, se detiene y te dice dónde. Eso se llama error, y a todo el mundo le pasa todos los días.'),
        p('Este programa tiene un error. Tócale **Correr** y lee lo que dice.'),
        codigo('Print("Hola")', 'Para Python, Print y print son dos palabras distintas. Cámbiala y corre de nuevo.'),
        p('Hay tres reglas para `print`:'),
        p('1. Todo en minúscula.'),
        p('2. Los paréntesis van en pareja: uno abre y otro cierra.'),
        p('3. Las comillas también van en pareja y son rectas: " y no “ ”. En este sitio el cuadro las endereza solo.'),
        codigo('print("Panel solar)', 'Aquí falta una comilla. Encuentra dónde va.'),
        adivina('print("Uno"', ['Uno', 'Nada, porque hay un error', '"Uno"'], 1, 'Falta el paréntesis que cierra. Con un error de escritura, Python no llega a correr nada.')
      ],
      ejercicio: {
        manual: true,
        pide: 'Este programa tiene **tres errores**. Arréglalo para que muestre: **Inversor encendido**',
        inicio: 'Print(Inversor encendido"',
        casos: [{ exacto: 'Inversor encendido' }],
        pistas: [
          'El primer error está en la primera letra.',
          'Cuenta las comillas: deben ser dos.',
          'Cuenta los paréntesis: deben ser dos.'
        ]
      },
      palabras: [['error', 'error'], ['line', 'línea'], ['string', 'texto entre comillas'], ['undefined / not defined', 'que no existe todavía']]
    },
    {
      id: 'varias-lineas',
      titulo: 'Varias líneas y notas',
      idea: 'El orden de las instrucciones y los comentarios',
      partes: [
        p('Cada instrucción va en su propia línea. Python las hace en orden, de arriba hacia abajo.'),
        codigo('print("Abrir el tablero")\nprint("Revisar los cables")\nprint("Cerrar el tablero")', 'Cambia el orden de las líneas y corre otra vez.'),
        p('Lo que va después del signo `#` es una nota para personas. Python la ignora. Se llama comentario.'),
        codigo('# Este programa saluda\nprint("Buenos días")  # esto tampoco lo lee Python'),
        p('Para dejar una línea en blanco se usa `print()` sin nada adentro.'),
        adivina('print("A")\n# print("B")\nprint("C")', ['A, B y C', 'A y C', 'Solo A'], 1, 'La línea del medio empieza con #, así que es un comentario y Python se la salta.')
      ],
      ejercicio: {
        pide: 'Muestra estos tres pasos, uno por línea y en este orden: **Medir**, **Anotar**, **Calcular**. Agrega también un comentario que diga qué hace el programa.',
        inicio: '',
        casos: [{ exacto: 'Medir\nAnotar\nCalcular' }],
        usa: [{ pieza: 'comentario', aviso: 'La salida está perfecta. Solo falta el comentario: una línea que empiece con #.' }],
        pistas: ['Necesitas tres print, uno en cada línea.', 'Las palabras empiezan con mayúscula, tal como se piden.', 'El comentario puede ir hasta arriba. Empieza con #.']
      },
      palabras: [['comment', 'comentario, nota'], ['order', 'orden'], ['blank', 'en blanco']]
    },
    {
      id: 'variables',
      titulo: 'Guardar datos',
      idea: 'Las variables',
      partes: [
        p('Una variable es una caja con nombre. Guardas algo adentro y después lo usas por su nombre.'),
        codigo('panel = "Solar"\nprint(panel)', 'La primera línea guarda. La segunda muestra lo guardado.'),
        p('El signo `=` no pregunta si son iguales. Es una orden: guarda lo de la derecha en el nombre de la izquierda.'),
        p('Fíjate en las comillas. `print(panel)` muestra lo que hay en la caja. `print("panel")` muestra la palabra panel.'),
        codigo('panel = "Solar"\nprint("panel")\nprint(panel)'),
        p('Si guardas algo nuevo con el mismo nombre, lo anterior se pierde.'),
        adivina('panel = "Solar"\npanel = "Eólico"\nprint("Tipo:", panel)', ['Tipo: Solar', 'Tipo: Eólico', 'Tipo: Solar Eólico'], 1, 'La segunda línea reemplaza lo que había. Y la coma dentro de print pone un espacio entre las dos cosas.'),
        p('Los nombres no llevan espacios ni empiezan con número. Para dos palabras se usa guion bajo: `voltaje_bateria`.')
      ],
      ejercicio: {
        pide: 'Guarda el texto **Tegucigalpa** en una variable llamada `ciudad`. Después usa esa variable para mostrar: **Ciudad: Tegucigalpa**',
        inicio: '',
        casos: [{ exacto: 'Ciudad: Tegucigalpa' }],
        variables: { ciudad: 'Tegucigalpa' },
        pistas: ['El nombre va a la izquierda del = y el texto, con comillas, a la derecha.', 'En print puedes poner dos cosas separadas por una coma: un texto y una variable.', 'La variable va sin comillas. El texto "Ciudad:" sí las lleva.']
      },
      palabras: [['variable', 'caja con nombre'], ['value', 'valor'], ['name', 'nombre'], ['assign', 'asignar, guardar']]
    },
    {
      id: 'preguntar',
      titulo: 'Preguntar algo',
      idea: 'Recibir datos con input',
      partes: [
        p('`input` hace una pregunta y espera a que la persona escriba. Lo que escriba se puede guardar en una variable.'),
        codigo('nombre = input("¿Cómo te llamas? ")\nprint("Mucho gusto,", nombre)', 'Al correrlo aparece un espacio para responder. Escribe y toca Enviar.'),
        p('Pasa en dos momentos: primero `input` espera tu respuesta, y después el signo `=` la guarda en `nombre`.'),
        p('Deja un espacio antes de cerrar las comillas de la pregunta, para que la respuesta no quede pegada.'),
        adivina('color = input("Color: ")\nprint("Cable", color)\n\n# la persona responde: rojo', ['Cable color', 'Cable rojo', 'rojo'], 1, 'color va sin comillas, así que se muestra lo que la persona respondió.')
      ],
      ejercicio: {
        pide: 'Pregunta el nombre de una persona y salúdala así: **Bienvenida, Ana** (con el nombre que haya escrito).',
        inicio: '',
        casos: [{ entradas: ['Ana'], exacto: 'Bienvenida, Ana' }, { entradas: ['Lucía'], exacto: 'Bienvenida, Lucía' }],
        pistas: ['Son dos líneas: una pregunta y guarda, la otra muestra.', 'La primera tiene esta forma: nombre = input( ... )', 'En la segunda, el texto "Bienvenida," y la variable van separados por una coma.']
      },
      palabras: [['input', 'entrada, dato que llega'], ['ask', 'preguntar'], ['answer', 'respuesta'], ['user', 'quien usa el programa']]
    },
    {
      id: 'unir-textos',
      titulo: 'Unir textos',
      idea: 'Coma, signo + y textos con f',
      partes: [
        p('Hay tres formas de juntar texto y variables. La coma es la más simple y pone un espacio sola.'),
        codigo('marca = "Andina"\nprint("Marca:", marca)\nprint("Marca: " + marca)\nprint(f"Marca: {marca}")', 'Las tres líneas muestran lo mismo.'),
        p('Con `+` los textos se pegan tal cual, así que el espacio lo pones tú.'),
        p('La tercera es la más cómoda: una `f` antes de las comillas, y los nombres de las variables entre llaves `{ }`.'),
        codigo('equipo = "inversor"\nestado = "encendido"\nprint(f"El {equipo} está {estado}.")', 'Quita la f y corre otra vez para ver qué cambia.'),
        adivina('x = "luz"\nprint("Hay {x}")', ['Hay luz', 'Hay {x}', 'Un error'], 1, 'Falta la f. Sin ella, las llaves son un signo como cualquier otro.')
      ],
      ejercicio: {
        pide: 'Pregunta primero una **ciudad** y después un **país**. Muestra: **Vivo en Olanchito, Honduras.** con las respuestas. Usa un texto con f.',
        inicio: '',
        casos: [{ entradas: ['Olanchito', 'Honduras'], exacto: 'Vivo en Olanchito, Honduras.' }, { entradas: ['Lima', 'Perú'], exacto: 'Vivo en Lima, Perú.' }],
        usa: [{ pieza: 'f-string', aviso: 'Funciona. Ahora hazlo con un texto que empiece con f y tenga las variables entre llaves.' }],
        pistas: ['Necesitas dos input, cada uno guardado en su propia variable.', 'La última línea empieza así: print(f"Vivo en ...', 'Dentro de las comillas van {ciudad} y {pais}, con la coma y el punto en su lugar.']
      },
      palabras: [['format', 'dar formato'], ['join', 'unir'], ['space', 'espacio'], ['curly braces', 'llaves { }']]
    },
    {
      id: 'arreglar-textos',
      titulo: 'Arreglar textos',
      idea: 'strip, title, upper, lower y replace',
      partes: [
        p('La gente escribe con espacios de más o todo en minúscula. Un texto se puede arreglar con un punto y el nombre de lo que quieres hacerle.'),
        codigo('nombre = "  ana lópez  "\nprint(nombre)\nprint(nombre.strip())\nprint(nombre.strip().title())', 'strip quita los espacios de las orillas. title pone mayúscula al inicio de cada palabra.'),
        p('También están `upper` (todo en mayúscula), `lower` (todo en minúscula) y `replace` (cambia una parte por otra).'),
        codigo('texto = "Voltaje alto"\nprint(texto.upper())\nprint(texto.lower())\nprint(texto.replace("alto", "normal"))\nprint(texto)', 'Mira la última línea: el texto original no cambió.'),
        p('Para conservar el cambio hay que guardarlo: `texto = texto.upper()`'),
        adivina('a = "sol"\na.upper()\nprint(a)', ['SOL', 'sol', 'Un error'], 1, 'a.upper() crea un texto nuevo, pero nadie lo guardó. La variable sigue igual.')
      ],
      ejercicio: {
        pide: 'Pregunta un nombre, quítale los espacios de las orillas y ponle mayúscula a cada palabra. Muestra solo el nombre arreglado.',
        inicio: '',
        casos: [{ entradas: ['  maría elena '], exacto: 'María Elena' }, { entradas: ['JUAN pérez'], exacto: 'Juan Pérez' }],
        pistas: ['Primero guarda la respuesta de input en una variable.', 'Se pueden encadenar dos cambios seguidos, cada uno con su punto.', 'Los dos que necesitas son strip y title, con sus paréntesis vacíos.']
      },
      palabras: [['strip', 'quitar de las orillas'], ['upper / lower case', 'mayúscula / minúscula'], ['replace', 'reemplazar'], ['method', 'acción que va después del punto']]
    },
    {
      id: 'enteros',
      titulo: 'Hacer cuentas',
      idea: 'Números enteros y operaciones',
      partes: [
        p('Los números van sin comillas. Con ellos Python calcula.'),
        codigo('print(7 + 3)\nprint(7 - 3)\nprint(7 * 3)\nprint(7 / 3)', 'Multiplicar es * y dividir es /.'),
        p('Hay tres más que vas a usar: `**` eleva a una potencia, `//` divide sin decimales y `%` da lo que sobra.'),
        codigo('print(5 ** 2)\nprint(7 // 3)\nprint(7 % 3)'),
        p('Las variables también guardan números. Esta es la potencia: voltaje por corriente.'),
        codigo('voltaje = 120\ncorriente = 5\npotencia = voltaje * corriente\nprint("Potencia:", potencia, "W")'),
        adivina('print("2" + "3")', ['5', '23', 'Un error'], 1, 'Con comillas son textos, y unir textos los pega. Sin comillas daría 5.')
      ],
      ejercicio: {
        pide: 'Un circuito tiene `voltaje` de **24** y `resistencia` de **8**. Guarda los dos, calcula la `corriente` (voltaje entre resistencia) y muéstrala.',
        inicio: '# Ley de Ohm\n',
        casos: [{ contiene: ['3.0'] }],
        variables: { voltaje: 24, resistencia: 8, corriente: 3.0 },
        usa: [{ pieza: 'cuenta', aviso: 'El resultado es correcto, pero que lo calcule Python: usa / entre las dos variables.' }],
        pistas: ['Son cuatro líneas: guardar, guardar, calcular y mostrar.', 'Los números van sin comillas.', 'La división es voltaje / resistencia, y su resultado se guarda en corriente.']
      },
      palabras: [['integer (int)', 'número entero'], ['add / subtract', 'sumar / restar'], ['multiply / divide', 'multiplicar / dividir'], ['remainder', 'lo que sobra']]
    },
    {
      id: 'texto-a-numero',
      titulo: 'De texto a número',
      idea: 'Convertir con int',
      partes: [
        p('Lo que llega de `input` siempre es texto, aunque la persona escriba un número. Prueba este programa con 2 y 3.'),
        codigo('a = input("Primer número: ")\nb = input("Segundo número: ")\nprint(a + b)', 'Muestra 23, porque pegó dos textos.'),
        p('`int` convierte un texto en número entero. Se pone alrededor de `input`.'),
        codigo('a = int(input("Primer número: "))\nb = int(input("Segundo número: "))\nprint(a + b)', 'Cuenta los paréntesis del final: uno cierra input y el otro cierra int.'),
        p('Si la persona escribe letras, `int` no puede convertirlas y el programa se detiene. Pruébalo para conocer ese error.'),
        adivina('n = int("5")\nprint(n * 2)', ['55', '10', 'Un error'], 1, 'int convierte el texto "5" en el número 5, y 5 por 2 es 10.')
      ],
      ejercicio: {
        pide: 'Pregunta cuántos **paneles** hay y cuántos **vatios** da cada uno. Muestra el total así: **Total: 1650 W**',
        inicio: '',
        casos: [{ entradas: ['3', '550'], exacto: 'Total: 1650 W' }, { entradas: ['10', '400'], exacto: 'Total: 4000 W' }],
        pistas: ['Las dos respuestas se tienen que convertir con int.', 'El total es una multiplicación.', 'Para mostrarlo sirve print con comas, o un texto con f.']
      },
      palabras: [['convert', 'convertir'], ['number', 'número'], ['type', 'tipo de dato'], ['invalid', 'que no es válido']]
    },
    {
      id: 'decimales',
      titulo: 'Números con decimales',
      idea: 'float y redondear',
      partes: [
        p('Un número con punto decimal se llama `float`. En Python el decimal va con punto, nunca con coma.'),
        codigo('voltaje = 12.6\ncorriente = 1.5\nprint(voltaje * corriente)'),
        p('Para recibir decimales se usa `float` en lugar de `int`. También acepta enteros.'),
        codigo('horas = float(input("Horas de sol: "))\nprint("El doble es", horas * 2)', 'Prueba con 4.5'),
        p('A veces salen demasiados decimales. `round` redondea a los que pidas, y dentro de un texto con f se escribe `:.2f`.'),
        codigo('x = 10 / 3\nprint(x)\nprint(round(x, 2))\nprint(f"{x:.2f} A")', ':.2f siempre muestra dos decimales, aunque sean ceros.'),
        adivina('print(f"{5:.1f}")', ['5', '5.0', '5.1'], 1, ':.1f pide un decimal, así que el 5 se muestra como 5.0.')
      ],
      ejercicio: {
        pide: 'Pregunta el **voltaje** y la **resistencia**, que pueden tener decimales. Muestra la corriente con dos decimales: **Corriente: 2.67 A**',
        inicio: '',
        casos: [{ entradas: ['12', '4.5'], exacto: 'Corriente: 2.67 A' }, { entradas: ['120', '60'], exacto: 'Corriente: 2.00 A' }],
        pistas: ['Convierte las dos respuestas con float.', 'La corriente es voltaje entre resistencia.', 'Con round, 2.00 se vería como 2.0. Usa :.2f dentro de las llaves.']
      },
      palabras: [['float', 'número con decimales'], ['decimal point', 'punto decimal'], ['round', 'redondear'], ['digit', 'dígito']]
    },
    {
      id: 'funciones',
      titulo: 'Crear tus instrucciones',
      idea: 'Funciones con def',
      partes: [
        p('`print` e `input` son funciones: instrucciones que alguien ya escribió. Tú puedes crear las tuyas con `def`.'),
        codigo('def saludar():\n    print("Hola")\n    print("Bienvenida al taller")\n\nsaludar()\nsaludar()', 'Las líneas que van adentro empiezan con 4 espacios. La tecla de tabulación los pone.'),
        p('`def` solo enseña la instrucción. No se ve nada hasta que la llamas por su nombre con paréntesis.'),
        p('Entre los paréntesis puede recibir datos. Aquí `nombre` toma el valor que le des al llamarla.'),
        codigo('def saludar(nombre):\n    print(f"Hola, {nombre}")\n\nsaludar("Ana")\nsaludar("Luis")'),
        adivina('def avisar():\n    print("Peligro")\n\nprint("Listo")', ['Peligro y Listo', 'Listo', 'Peligro'], 1, 'La función se creó, pero nadie la llamó. Falta una línea que diga avisar().')
      ],
      ejercicio: {
        pide: 'Crea una función `encender` que reciba el nombre de un equipo y muestre **Encendiendo bomba...** con ese nombre. Llámala dos veces: con **bomba** y con **ventilador**.',
        inicio: '',
        casos: [{ exacto: 'Encendiendo bomba...\nEncendiendo ventilador...' }],
        usa: [{ pieza: 'def', aviso: 'La salida es correcta. Ahora hazlo con una función creada con def.' }, { pieza: 'encender', aviso: 'Falta llamar la función: encender( ... )' }],
        pistas: ['La primera línea es def encender(equipo): con los dos puntos al final.', 'Adentro, con 4 espacios, va un print con un texto f.', 'Las dos llamadas van abajo, sin espacios al inicio, cada una con su texto entre comillas.']
      },
      palabras: [['function', 'función'], ['define (def)', 'definir, crear'], ['call', 'llamar, usar'], ['parameter / argument', 'dato que recibe']]
    },
    {
      id: 'devolver',
      titulo: 'Funciones que responden',
      idea: 'return',
      partes: [
        p('Una función puede calcular algo y devolverlo con `return`. Así puedes guardar el resultado y seguir usándolo.'),
        codigo('def potencia(voltaje, corriente):\n    return voltaje * corriente\n\np = potencia(120, 5)\nprint(p)\nprint(p * 2)'),
        p('La diferencia con `print`: uno solo lo muestra en pantalla, el otro entrega el valor al programa.'),
        codigo('def doble(n):\n    print(n * 2)\n\nx = doble(4)\nprint(x)', 'Sale None, que significa nada: la función mostró 8 pero no devolvió nada. Cambia print por return.'),
        p('En programas más largos se acostumbra poner todo en funciones y empezar por una llamada `main`.'),
        codigo('def main():\n    v = float(input("Voltaje: "))\n    print("El triple es", triple(v))\n\ndef triple(n):\n    return n * 3\n\nmain()'),
        adivina('def suma(a, b):\n    return a + b\n\nsuma(2, 3)', ['5', 'Nada', 'Un error'], 1, 'La función devolvió 5, pero nadie lo mostró. Haría falta print(suma(2, 3)).')
      ],
      ejercicio: {
        pide: 'Crea la función `energia(potencia, horas)` que **devuelva** la energía en kWh: potencia por horas, entre 1000. Después muestra el resultado de 1500 W durante 4 horas.',
        inicio: '',
        casos: [{ contiene: ['6.0'] }],
        funciones: [{ nombre: 'energia', pruebas: [{ datos: [1500, 4], da: 6 }, { datos: [100, 10], da: 1 }, { datos: [2200, 0.5], da: 1.1 }] }],
        pistas: ['La función recibe dos datos, separados por una coma en el def.', 'Adentro solo hace falta una línea que empiece con return.', 'Para verlo en pantalla, mete la llamada dentro de un print.']
      },
      palabras: [['return', 'devolver'], ['result', 'resultado'], ['None', 'nada'], ['main', 'principal']]
    },
    {
      id: 'proyecto-consumo',
      titulo: 'Proyecto: recibo de luz',
      idea: 'Todo lo anterior en un solo programa',
      partes: [
        p('Ya conoces lo de la semana cero: mostrar, preguntar, guardar, convertir, calcular y crear funciones. Toca juntarlo.'),
        p('El consumo de un aparato es su potencia por las horas de uso, por los días, entre 1000. Eso da kilovatios hora, y el costo es ese consumo por la tarifa.'),
        codigo('def consumo(vatios, horas, dias):\n    return vatios * horas * dias / 1000\n\nprint(consumo(100, 5, 30))', 'Un foco de 100 W, 5 horas al día, durante 30 días.'),
        p('Los programas largos se arman por partes. Escribe una línea, corre, mira que funcione y sigue con la otra.')
      ],
      ejercicio: {
        pide: 'Pregunta en este orden: **aparato**, **vatios**, **horas al día** y **tarifa por kWh**. Calcula 30 días y muestra dos líneas:\n**Refrigeradora: 108.0 kWh**\n**Costo: 540.00**\nEl nombre debe quedar sin espacios de más y con mayúscula, y el costo con dos decimales. Usa al menos una función tuya.',
        inicio: '# Recibo de luz de un aparato\n',
        casos: [
          { entradas: [' refrigeradora ', '150', '24', '5'], exacto: 'Refrigeradora: 108.0 kWh\nCosto: 540.00' },
          { entradas: ['foco', '10', '5', '4.5'], exacto: 'Foco: 1.5 kWh\nCosto: 6.75' }
        ],
        usa: [{ pieza: 'def', aviso: 'Los números están bien. Falta que el cálculo esté en una función tuya, con def.' }],
        pistas: [
          'Empieza solo con las cuatro preguntas y un print para comprobar que llegan bien.',
          'Vatios, horas y tarifa se convierten con float. El aparato se arregla con strip y title.',
          'El consumo es vatios * horas * 30 / 1000. Muéstralo tal cual, y el costo con :.2f'
        ]
      },
      palabras: [['project', 'proyecto'], ['step by step', 'paso a paso'], ['test', 'probar'], ['cost / rate', 'costo / tarifa']]
    },
    {
      id: 'decidir',
      titulo: 'Tomar decisiones',
      idea: 'if, elif y else',
      partes: [
        p('Con `if` el programa hace algo solo cuando se cumple una condición. Significa si.'),
        codigo('voltaje = float(input("Voltaje de la batería: "))\nif voltaje < 11.8:\n    print("Batería descargada")\nelse:\n    print("Batería con carga")', 'Prueba con 11 y después con 12.6. Los valores son de ejemplo.'),
        p('La línea del `if` termina en dos puntos, y lo que depende de ella va con 4 espacios. `else` es para todo lo demás.'),
        p('Para comparar: `<` menor, `>` mayor, `<=` menor o igual, `>=` mayor o igual, `==` igual, `!=` distinto.'),
        p('Cuando hay más de dos caminos, los del medio van con `elif`. Python toma el primero que se cumpla.'),
        codigo('nota = int(input("Nota: "))\nif nota >= 90:\n    print("Excelente")\nelif nota >= 65:\n    print("Aprobada")\nelse:\n    print("A repasar")'),
        adivina('x = 10\nif x > 5:\n    print("A")\nelif x > 8:\n    print("B")', ['A', 'B', 'A y B'], 0, 'Las dos condiciones son ciertas, pero solo se toma la primera que se cumple.')
      ],
      ejercicio: {
        pide: 'Pregunta el **voltaje** de un tomacorriente (con decimales). Si es menor que 110 muestra **Bajo**, si es mayor que 127 muestra **Alto**, y en los demás casos **Normal**.',
        inicio: '',
        casos: [{ entradas: ['105'], exacto: 'Bajo' }, { entradas: ['120'], exacto: 'Normal' }, { entradas: ['130.5'], exacto: 'Alto' }, { entradas: ['110'], exacto: 'Normal' }, { entradas: ['127'], exacto: 'Normal' }],
        pistas: ['Son tres caminos: if, elif y else.', 'La primera condición es voltaje < 110.', 'Normal es lo que queda, así que va en el else, sin condición.']
      },
      palabras: [['if', 'si'], ['else', 'si no'], ['true / false', 'verdadero / falso'], ['greater / less than', 'mayor / menor que']]
    },
    {
      id: 'repetir',
      titulo: 'Repetir sin copiar',
      idea: 'for, range y while',
      partes: [
        p('`for` repite unas líneas. Con `range(5)` da cinco vueltas, y la variable va tomando los valores 0, 1, 2, 3 y 4.'),
        codigo('for i in range(5):\n    print("Vuelta", i)'),
        p('Con dos números, empieza en el primero y se detiene justo antes del segundo.'),
        codigo('for hora in range(6, 10):\n    print(f"{hora}:00")', 'El 10 no aparece.'),
        p('Para acumular, se empieza en cero y en cada vuelta se suma.'),
        codigo('total = 0\nfor i in range(1, 5):\n    total = total + i\n    print("Voy por", total)\nprint("Total:", total)'),
        p('`while` repite mientras se cumpla algo. Adentro tiene que cambiar algún valor, o nunca termina. Si eso pasa, toca **Detener**.'),
        codigo('carga = 20\nwhile carga < 100:\n    print(f"Batería al {carga} %")\n    carga = carga + 25\nprint("Lista")'),
        adivina('for i in range(3):\n    print("Hola")', ['Hola 2 veces', 'Hola 3 veces', 'Hola 4 veces'], 1, 'range(3) da 0, 1 y 2. Son tres vueltas.')
      ],
      ejercicio: {
        pide: 'Pregunta un número entero **n** y muestra su tabla del 1 al 10. Para el 7, la primera línea es **7 x 1 = 7** y la última **7 x 10 = 70**.',
        inicio: '',
        casos: [
          { entradas: ['7'], exacto: Array.from({ length: 10 }, (_, i) => `7 x ${i + 1} = ${7 * (i + 1)}`).join('\n') },
          { entradas: ['12'], exacto: Array.from({ length: 10 }, (_, i) => `12 x ${i + 1} = ${12 * (i + 1)}`).join('\n') }
        ],
        usa: [{ pieza: 'for', aviso: 'La tabla está bien. Ahora hazla con un for para no repetir líneas.' }],
        pistas: ['El for necesita ir del 1 al 10. ¿Dónde tiene que parar range?', 'Es range(1, 11), porque el último no se incluye.', 'Dentro del for va un solo print con un texto f que tenga {n}, {i} y {n * i}.']
      },
      palabras: [['for', 'para, por cada'], ['while', 'mientras'], ['range', 'rango'], ['loop', 'ciclo, repetición']]
    },
    {
      id: 'listas',
      titulo: 'Muchos datos juntos',
      idea: 'Listas',
      partes: [
        p('Una lista guarda varios valores en orden, entre corchetes y separados por comas.'),
        codigo('lecturas = [118, 121, 119, 124]\nprint(lecturas)\nprint(lecturas[0])\nprint(len(lecturas))', 'Las posiciones empiezan en 0. len dice cuántos hay.'),
        p('Con `for` se recorre completa, un valor por vuelta.'),
        codigo('lecturas = [118, 121, 119, 124]\nfor v in lecturas:\n    print(v, "V")'),
        p('`append` agrega al final. `sum`, `max` y `min` dan la suma, el mayor y el menor.'),
        codigo('horas = [5.1, 4.8]\nhoras.append(6.0)\nprint(horas)\nprint("Mayor:", max(horas))\nprint("Promedio:", sum(horas) / len(horas))'),
        adivina('x = [10, 20, 30]\nprint(x[1])', ['10', '20', '30'], 1, 'La posición 0 es 10, la 1 es 20 y la 2 es 30.')
      ],
      ejercicio: {
        pide: 'Crea la función `promedio(lecturas)` que reciba una lista de números y **devuelva** su promedio. Después muestra el promedio de **[118, 121, 119, 122]**.',
        inicio: '',
        casos: [{ contiene: ['120.0'] }],
        funciones: [{ nombre: 'promedio', pruebas: [{ datos: [[118, 121, 119, 122]], da: 120 }, { datos: [[1, 2]], da: 1.5 }, { datos: [[7]], da: 7 }] }],
        pistas: ['El promedio es la suma entre la cantidad de datos.', 'sum(lecturas) da la suma y len(lecturas) da cuántos hay.', 'Con return se devuelve la división. Para verla, usa print(promedio([ ... ])).']
      },
      palabras: [['list', 'lista'], ['length (len)', 'largo, cantidad'], ['append', 'agregar al final'], ['index', 'posición']]
    }
  ];

  C.RETOS = [
    {
      id: 'reto-ficha', titulo: 'Ficha del equipo', nivel: 'Fácil',
      pide: 'Muestra estas tres líneas, tal cual:\n**Equipo: Inversor**\n**Voltaje: 120 V**\n**Estado: Activo**',
      casos: [{ exacto: 'Equipo: Inversor\nVoltaje: 120 V\nEstado: Activo' }],
      pistas: ['Una línea por cada print.', 'Fíjate en los dos puntos y los espacios.']
    },
    {
      id: 'reto-temperatura', titulo: 'De Celsius a Fahrenheit', nivel: 'Fácil',
      pide: 'Pregunta una temperatura en °C (puede tener decimales) y muéstrala en °F con un decimal: **77.0 F**. La fórmula es C por 9 entre 5, más 32.',
      casos: [{ entradas: ['25'], exacto: '77.0 F' }, { entradas: ['-40'], exacto: '-40.0 F' }, { entradas: ['36.6'], exacto: '97.9 F' }],
      pistas: ['Convierte la respuesta con float.', 'Un decimal se pide con :.1f']
    },
    {
      id: 'reto-serie-paralelo', titulo: 'Serie y paralelo', nivel: 'Medio',
      pide: 'Crea dos funciones: `serie(a, b)` devuelve la suma de dos resistencias, y `paralelo(a, b)` devuelve su producto entre su suma.',
      casos: [{}],
      funciones: [
        { nombre: 'serie', pruebas: [{ datos: [100, 220], da: 320 }, { datos: [4.7, 3.3], da: 8 }] },
        { nombre: 'paralelo', pruebas: [{ datos: [100, 100], da: 50 }, { datos: [60, 30], da: 20 }] }
      ],
      pistas: ['Cada función tiene su propio def y su propio return.', 'En paralelo, agrupa la suma de abajo entre paréntesis: (a * b) / (a + b).']
    },
    {
      id: 'reto-par', titulo: '¿Par o impar?', nivel: 'Medio',
      pide: 'Pregunta un entero y muestra **Par** o **Impar**.',
      casos: [{ entradas: ['4'], exacto: 'Par' }, { entradas: ['7'], exacto: 'Impar' }, { entradas: ['0'], exacto: 'Par' }],
      pistas: ['El signo % da lo que sobra de una división.', 'Un número es par cuando al dividirlo entre 2 sobra 0. Para comparar se usa ==.']
    },
    {
      id: 'reto-interruptor', titulo: 'Sí o no', nivel: 'Medio',
      pide: 'Pregunta si se enciende el sistema. Si la respuesta es **sí** o **si**, escrita con cualquier combinación de mayúsculas y con espacios de más, muestra **Encendido**. Con cualquier otra cosa muestra **Apagado**.',
      casos: [{ entradas: ['sí'], exacto: 'Encendido' }, { entradas: [' SI '], exacto: 'Encendido' }, { entradas: ['no'], exacto: 'Apagado' }, { entradas: ['Sí'], exacto: 'Encendido' }],
      pistas: ['Primero arregla el texto con strip y lower. Así solo comparas en minúscula.', 'Para aceptar dos respuestas, une las comparaciones con or.']
    },
    {
      id: 'reto-paneles', titulo: '¿Cuántos paneles?', nivel: 'Medio',
      pide: 'Pregunta el **consumo diario en Wh**, los **vatios de cada panel** y las **horas de sol**. Muestra cuántos paneles hacen falta, redondeando hacia arriba: **Paneles: 3**',
      casos: [{ entradas: ['6000', '500', '5'], exacto: 'Paneles: 3' }, { entradas: ['5000', '500', '5'], exacto: 'Paneles: 2' }, { entradas: ['100', '550', '4.5'], exacto: 'Paneles: 1' }],
      pistas: ['Cada panel produce sus vatios por las horas de sol.', 'Para redondear hacia arriba: import math en la primera línea, y después math.ceil( ... ).']
    },
    {
      id: 'reto-cuenta', titulo: 'Cuenta regresiva', nivel: 'Medio',
      pide: 'Pregunta un entero y cuenta hacia atrás hasta 1, un número por línea. Al final muestra **Despegue**.',
      casos: [{ entradas: ['3'], exacto: '3\n2\n1\nDespegue' }, { entradas: ['1'], exacto: '1\nDespegue' }],
      pistas: ['Se puede con while, restando 1 en cada vuelta.', 'El último print va afuera del ciclo, sin espacios al inicio.']
    },
    {
      id: 'reto-lecturas', titulo: 'Lecturas fuera de rango', nivel: 'Difícil',
      pide: 'Crea la función `fuera(lecturas, minimo, maximo)` que **devuelva una lista** solo con las lecturas menores que el mínimo o mayores que el máximo, en su mismo orden.',
      casos: [{}],
      funciones: [{ nombre: 'fuera', pruebas: [{ datos: [[118, 95, 121, 140], 110, 127], da: [95, 140] }, { datos: [[1, 2, 3], 0, 5], da: [] }, { datos: [[10, 20], 15, 15], da: [10, 20] }] }],
      pistas: ['Empieza con una lista vacía: malas = []', 'Recorre las lecturas con for, y si una está fuera agrégala con append.', 'El return va al final, a la misma altura que el for.']
    },
    {
      id: 'reto-codigo-colores', titulo: 'Código de colores', nivel: 'Difícil',
      pide: 'Las bandas de una resistencia usan negro 0, café 1, rojo 2, naranja 3, amarillo 4, verde 5, azul 6, violeta 7, gris 8 y blanco 9. Pregunta **tres colores** y muestra el valor en ohmios: las dos primeras son cifras y la tercera dice cuántos ceros siguen. Rojo, rojo, café es **220 ohmios**.',
      casos: [{ entradas: ['rojo', 'rojo', 'café'], exacto: '220 ohmios' }, { entradas: ['amarillo', 'violeta', 'rojo'], exacto: '4700 ohmios' }, { entradas: ['café', 'negro', 'negro'], exacto: '10 ohmios' }],
      pistas: ['Guarda los colores en una lista, en orden. La posición de cada uno es su valor.', 'lista.index("rojo") dice en qué posición está.', 'El valor es (primera * 10 + segunda) * 10 ** tercera.']
    }
  ];
})(window.Corriente = window.Corriente || {});
