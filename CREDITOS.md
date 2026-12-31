# Créditos de terceros

Corriente es de Claudia Isabel Figueroa. Todos los derechos reservados.

Estas piezas son de otras personas. Conservan su propia licencia, y todas permiten uso comercial. Están sin modificar, salvo lo que se indica abajo.

| Pieza | Versión | Para qué | Licencia |
| --- | --- | --- | --- |
| [Pyodide](https://github.com/pyodide/pyodide) | 314.0.8 | Python dentro del navegador | MPL-2.0 (`terceros/pyodide/LICENSE`) |
| [CPython](https://www.python.org) | 3.14.2 | El lenguaje Python, incluido en Pyodide | PSF-2.0 (`terceros/pyodide/LICENSE-python.txt`) |
| [fzstd](https://github.com/101arrowz/fzstd) | 0.1.1 | Descomprimir Python | MIT (`terceros/fzstd/LICENSE`) |
| [sql.js](https://github.com/sql-js/sql.js) | 1.17.0 | SQL dentro del navegador | MIT (`terceros/sqljs/LICENSE`) |
| [SQLite](https://sqlite.org) | incluida en sql.js | Motor de la base de datos | Dominio público |
| [TypeScript](https://github.com/microsoft/TypeScript) | 5.9.3 | TypeScript y JSX | Apache-2.0 (`terceros/typescript/LICENSE.txt`) |
| [React](https://github.com/facebook/react) | 18.3.1 | Vistas de React | MIT (`terceros/react/LICENSE`) |
| [Familjen Grotesk](https://github.com/Familjen/Familjen-Grotesk) | | Letra de los textos | OFL-1.1 (`fuentes/`) |
| [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) | | Letra del código | OFL-1.1 (`fuentes/`) |

Cuando un programa usa numpy, matplotlib, sympy o pandas, se descargan en ese momento desde jsDelivr. No están en este repositorio y conservan sus licencias (BSD-3-Clause y la licencia de Matplotlib).

`terceros/pyodide/ligero/` tiene los mismos archivos de Pyodide y de la biblioteca estándar de Python, comprimidos y repartidos en partes para que la primera carga sea más corta. Los módulos que se usan al arrancar van ya compilados y sin sus textos de documentación, y los menos usados van aparte. El código no cambia.

El código fuente de Pyodide está en https://github.com/pyodide/pyodide/tree/314.0.8

Los nombres de lenguajes y productos pertenecen a sus dueños y se usan solo para decir qué corre aquí. Corriente es independiente de Harvard y de CS50.
