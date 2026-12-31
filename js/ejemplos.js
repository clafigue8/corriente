/* Ejemplos de Corriente. (c) 2026 Claudia Isabel Figueroa. Todos los derechos reservados. */
(function (C) {
  'use strict';

  C.LENGUAJES = {
    python: {
      nombre: 'Python', ext: 'py', entradas: true,
      para: 'Cálculo, datos y automatización. El mejor para empezar.',
      inicio: 'print("Hola")\n',
      teclas: ['"', '(', ')', ':', '=', '{', '}', '[', ']', '_', '#', '+', '-', '*', '/', '<', '>', '%', "'", ',', '.', '\\']
    },
    sql: {
      nombre: 'SQL', ext: 'sql',
      para: 'Preguntarle cosas a una base de datos.',
      inicio: 'SELECT * FROM paneles;\n',
      teclas: ['*', "'", ',', '(', ')', ';', '=', '<', '>', '_', '.', '%', '-']
    },
    html: {
      nombre: 'HTML y CSS', ext: 'html',
      para: 'Crear páginas web.',
      inicio: '<h1>Mi primera página</h1>\n<p>Escribe aquí y toca Correr.</p>\n\n<style>\n  body { font-family: sans-serif; padding: 20px; }\n  h1 { color: teal; }\n</style>\n',
      teclas: ['<', '>', '/', '"', '=', '{', '}', ':', ';', '#', '.', '-', '(', ')', '!']
    },
    javascript: {
      nombre: 'JavaScript', ext: 'js', entradas: true,
      para: 'Darle vida a las páginas web.',
      inicio: 'console.log("Hola");\n',
      teclas: ['"', '(', ')', ';', '=', '{', '}', '[', ']', '`', '$', '+', '-', '*', '/', '<', '>', '!', '&', '|', ',', '.', '_', "'"]
    },
    typescript: {
      nombre: 'TypeScript', ext: 'ts', entradas: true,
      para: 'JavaScript que revisa los tipos de dato antes de correr.',
      inicio: 'const nombre: string = "Hola";\nconsole.log(nombre);\n',
      teclas: ['"', '(', ')', ':', ';', '=', '{', '}', '[', ']', '<', '>', '`', '$', '|', '+', '-', '*', '/', ',', '.', '_']
    },
    react: {
      nombre: 'React', ext: 'jsx',
      para: 'Armar páginas con piezas que reaccionan.',
      inicio: 'function App() {\n  const [n, setN] = React.useState(0);\n  return (\n    <button onClick={() => setN(n + 1)}>\n      Toques: {n}\n    </button>\n  );\n}\n',
      teclas: ['<', '>', '/', '{', '}', '(', ')', '=', '"', '[', ']', ';', ',', '.', ':', '`', '$', '&', '?']
    }
  };

  C.EJEMPLOS = [
    { len: 'python', titulo: 'Saludo', nota: 'Pregunta y responde.', codigo: 'nombre = input("¿Cómo te llamas? ")\nnombre = nombre.strip().title()\nprint(f"Hola, {nombre}. Tu nombre tiene {len(nombre)} letras.")\n' },
    { len: 'python', titulo: 'Ley de Ohm', nota: 'Corriente y potencia de un circuito.', codigo: 'voltaje = float(input("Voltaje (V): "))\nresistencia = float(input("Resistencia (ohmios): "))\n\ncorriente = voltaje / resistencia\npotencia = voltaje * corriente\n\nprint(f"Corriente: {corriente:.2f} A")\nprint(f"Potencia: {potencia:.1f} W")\n' },
    { len: 'python', titulo: 'Adivina el número', nota: 'Un juego con while y random.', codigo: 'import random\n\nsecreto = random.randint(1, 20)\nintentos = 0\n\nwhile True:\n    n = int(input("Un número del 1 al 20: "))\n    intentos = intentos + 1\n    if n < secreto:\n        print("Más alto")\n    elif n > secreto:\n        print("Más bajo")\n    else:\n        print(f"¡Correcto! Fueron {intentos} intentos.")\n        break\n' },
    { len: 'python', titulo: 'Energía de un sistema solar', nota: 'Producción diaria y mensual, con pérdidas.', codigo: '# Las horas de sol y las pérdidas son valores de ejemplo.\npaneles = 8\nvatios = 550\nhoras_sol = 5.0\nperdidas = 0.20\n\ninstalada = paneles * vatios / 1000\ndiaria = instalada * horas_sol * (1 - perdidas)\n\nprint(f"Potencia instalada: {instalada:.2f} kW")\nprint(f"Energía por día:    {diaria:.1f} kWh")\nprint(f"Energía por mes:    {diaria * 30:.0f} kWh")\n' },
    { len: 'python', titulo: 'Curva de un panel solar', nota: 'Dibuja corriente y potencia. La primera vez descarga la herramienta de gráficas.', codigo: 'import numpy as np\nimport matplotlib.pyplot as plt\n\n# Modelo de un diodo simplificado, con valores de ejemplo\nIsc = 9.0      # corriente de cortocircuito (A)\nVoc = 45.0     # voltaje de circuito abierto (V)\na = 2.0        # factor de la curva (V)\n\nV = np.linspace(0, Voc, 200)\nI = Isc * (1 - np.exp((V - Voc) / a))\nP = V * I\n\nk = P.argmax()\nprint(f"Punto de máxima potencia: {V[k]:.1f} V, {I[k]:.2f} A, {P[k]:.0f} W")\n\nfig, ax = plt.subplots(figsize=(6, 4))\nax.plot(V, I, color="#d8482b", linewidth=2.5)\nax.set_xlabel("Voltaje (V)")\nax.set_ylabel("Corriente (A)", color="#d8482b")\nax2 = ax.twinx()\nax2.plot(V, P, color="#0e5a63", linewidth=2.5)\nax2.plot(V[k], P[k], "o", color="#0e5a63")\nax2.set_ylabel("Potencia (W)", color="#0e5a63")\nplt.title("Curva de un panel")\nplt.show()\n' },
    { len: 'python', titulo: 'Onda de corriente alterna', nota: 'Voltaje senoidal de 120 V eficaces a 60 Hz.', codigo: 'import numpy as np\nimport matplotlib.pyplot as plt\n\neficaz = 120\nfrecuencia = 60\npico = eficaz * np.sqrt(2)\n\nt = np.linspace(0, 2 / frecuencia, 400)\nv = pico * np.sin(2 * np.pi * frecuencia * t)\n\nprint(f"Voltaje pico: {pico:.1f} V")\n\nplt.figure(figsize=(6, 3.5))\nplt.plot(t * 1000, v, color="#d8482b", linewidth=2.5)\nplt.axhline(eficaz, color="#0e5a63", linestyle="--")\nplt.text(0.3, eficaz + 6, "valor eficaz", color="#0e5a63")\nplt.xlabel("Tiempo (ms)")\nplt.ylabel("Voltaje (V)")\nplt.grid(alpha=0.3)\nplt.show()\n' },
    { len: 'python', titulo: 'Resolver un circuito de dos mallas', nota: 'Un sistema de ecuaciones con numpy.', codigo: 'import numpy as np\n\n# (R1 + R3) I1 -      R3  I2 =  V1\n#      -R3  I1 + (R2 + R3) I2 = -V2\nR1, R2, R3 = 4, 6, 2\nV1, V2 = 12, 6\n\nA = np.array([[R1 + R3, -R3],\n              [-R3, R2 + R3]])\nb = np.array([V1, -V2])\n\nI1, I2 = np.linalg.solve(A, b)\nprint(f"I1 = {I1:.3f} A")\nprint(f"I2 = {I2:.3f} A")\nprint(f"Por R3 pasan {I1 - I2:.3f} A")\n' },
    { len: 'python', titulo: 'Derivar e integrar', nota: 'Matemática con símbolos, usando sympy.', codigo: 'from sympy import symbols, diff, integrate, sin, exp, solve\n\nx = symbols("x")\n\nprint("Derivada:", diff(x**3 * sin(x), x))\nprint("Integral:", integrate(exp(-2 * x), x))\nprint("Raíces:  ", solve(x**2 - 5 * x + 6, x))\n' },
    { len: 'python', titulo: 'Subredes', nota: 'Para tu estudio de redes: rango de una red IP.', codigo: 'import ipaddress\n\nred = ipaddress.ip_network("192.168.10.0/26")\nequipos = list(red.hosts())\n\nprint("Red:       ", red.network_address)\nprint("Máscara:   ", red.netmask)\nprint("Primera:   ", equipos[0])\nprint("Última:    ", equipos[-1])\nprint("Difusión:  ", red.broadcast_address)\nprint("Equipos:   ", len(equipos))\n' },

    { len: 'sql', titulo: 'Elegir y ordenar', nota: 'SELECT, WHERE y ORDER BY.', codigo: '-- Paneles de más de 400 W, del más potente al menos\nSELECT modelo, vatios, eficiencia\nFROM paneles\nWHERE vatios > 400\nORDER BY vatios DESC;\n' },
    { len: 'sql', titulo: 'Unir dos tablas', nota: 'JOIN y una cuenta.', codigo: '-- Potencia de cada instalación\nSELECT i.cliente, i.ciudad, p.modelo, i.cantidad,\n       i.cantidad * p.vatios / 1000.0 AS kilovatios\nFROM instalaciones AS i\nJOIN paneles AS p ON p.id = i.panel_id\nORDER BY kilovatios DESC;\n' },
    { len: 'sql', titulo: 'Agrupar', nota: 'GROUP BY para sacar totales.', codigo: '-- Cuántas instalaciones y paneles hay por ciudad\nSELECT ciudad,\n       COUNT(*) AS instalaciones,\n       SUM(cantidad) AS paneles\nFROM instalaciones\nGROUP BY ciudad;\n' },
    { len: 'sql', titulo: 'Crear una tabla', nota: 'CREATE, INSERT y SELECT.', codigo: 'CREATE TABLE lecturas (hora TEXT, voltaje REAL);\n\nINSERT INTO lecturas VALUES\n  (\'08:00\', 118.2),\n  (\'09:00\', 121.7),\n  (\'10:00\', 119.4);\n\nSELECT * FROM lecturas;\nSELECT ROUND(AVG(voltaje), 2) AS promedio FROM lecturas;\n' },

    { len: 'html', titulo: 'Tarjeta de presentación', nota: 'Título, texto y colores.', codigo: '<div class="tarjeta">\n  <h1>Tu nombre</h1>\n  <p>Ingeniería Eléctrica</p>\n  <a href="#">Ver mis proyectos</a>\n</div>\n\n<style>\n  body {\n    margin: 0;\n    min-height: 100vh;\n    display: grid;\n    place-items: center;\n    background: #0e3b43;\n    font-family: sans-serif;\n  }\n  .tarjeta {\n    background: white;\n    padding: 32px;\n    border-radius: 16px;\n    text-align: center;\n  }\n  a { color: #d8482b; }\n</style>\n' },
    { len: 'html', titulo: 'Botón con contador', nota: 'HTML, CSS y un poco de JavaScript juntos.', codigo: '<button id="boton">Tocar</button>\n<p id="texto">Todavía nada</p>\n\n<style>\n  body { font-family: sans-serif; padding: 24px; }\n  button { font-size: 20px; padding: 12px 24px; }\n</style>\n\n<script>\n  let veces = 0;\n  const texto = document.getElementById("texto");\n  document.getElementById("boton").onclick = () => {\n    veces = veces + 1;\n    texto.textContent = "Tocado " + veces + " veces";\n  };\n</script>\n' },

    { len: 'javascript', titulo: 'Preguntar y calcular', nota: 'prompt, números y plantillas de texto.', codigo: 'const v = Number(prompt("Voltaje (V):"));\nconst r = Number(prompt("Resistencia (ohmios):"));\nconsole.log(`Corriente: ${(v / r).toFixed(2)} A`);\n' },
    { len: 'javascript', titulo: 'Recorrer una lista', nota: 'map, filter y reduce.', codigo: 'const lecturas = [118, 95, 121, 140, 119];\n\nconst buenas = lecturas.filter((v) => v >= 110 && v <= 127);\nconst suma = buenas.reduce((total, v) => total + v, 0);\n\nconsole.log("Dentro del rango:", buenas);\nconsole.log("Promedio:", suma / buenas.length);\n' },

    { len: 'typescript', titulo: 'Un tipo propio', nota: 'Cambia vatios por un texto y mira qué dice.', codigo: 'interface Panel {\n  modelo: string;\n  vatios: number;\n}\n\nconst paneles: Panel[] = [\n  { modelo: "A-450", vatios: 450 },\n  { modelo: "B-550", vatios: 550 },\n];\n\nfunction total(lista: Panel[]): number {\n  return lista.reduce((suma, p) => suma + p.vatios, 0);\n}\n\nconsole.log(`Total: ${total(paneles)} W`);\n' },

    { len: 'react', titulo: 'Calculadora de Ohm', nota: 'Dos campos y un resultado que cambia solo.', codigo: 'function App() {\n  const [v, setV] = React.useState(12);\n  const [r, setR] = React.useState(4);\n\n  return (\n    <div style={{ fontFamily: "sans-serif", padding: 20 }}>\n      <h2>Ley de Ohm</h2>\n      <p>\n        Voltaje: <input type="number" value={v}\n          onChange={(e) => setV(Number(e.target.value))} /> V\n      </p>\n      <p>\n        Resistencia: <input type="number" value={r}\n          onChange={(e) => setR(Number(e.target.value))} /> ohmios\n      </p>\n      <h3>Corriente: {r ? (v / r).toFixed(2) : "?"} A</h3>\n    </div>\n  );\n}\n' }
  ];

  /* Datos inventados para practicar SQL. */
  C.BASE_SQL = `
CREATE TABLE paneles (id INTEGER PRIMARY KEY, modelo TEXT, vatios INTEGER, eficiencia REAL);
INSERT INTO paneles VALUES (1,'A-330',330,17.1),(2,'A-450',450,20.6),(3,'B-550',550,21.3),(4,'B-600',600,21.8),(5,'C-400',400,20.1);
CREATE TABLE instalaciones (id INTEGER PRIMARY KEY, cliente TEXT, ciudad TEXT, panel_id INTEGER, cantidad INTEGER);
INSERT INTO instalaciones VALUES (1,'Panadería La Espiga','Tegucigalpa',3,12),(2,'Finca El Roble','Olanchito',4,30),(3,'Casa Molina','Tegucigalpa',2,6),(4,'Clínica Norte','La Ceiba',3,20),(5,'Ferretería Sol','Olanchito',5,10);
`;
  C.ESQUEMA_SQL = [
    ['paneles', ['id', 'modelo', 'vatios', 'eficiencia']],
    ['instalaciones', ['id', 'cliente', 'ciudad', 'panel_id', 'cantidad']]
  ];
})(window.Corriente = window.Corriente || {});
