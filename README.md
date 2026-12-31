# Corriente

Un lugar para aprender a programar desde cero y correr programas en el teléfono. Funciona en el navegador, sin crear cuentas.

**Sitio:** https://clafigue8.github.io/corriente/

## Qué trae

- **Practicar:** un editor donde se escribe, se toca Correr y se ve el resultado. Corre Python, SQL, HTML con CSS, JavaScript, TypeScript y React.
- **Aprender:** 16 lecciones de Python en español, con ejemplos que se corren ahí mismo y ejercicios que se revisan solos y dan pistas.
- **Retos:** 9 problemas, varios de electricidad y energía solar.
- **Errores en español:** cada error dice qué pasó y qué revisar, junto al mensaje original.
- **Asistente:** mientras se escribe Python, avisa qué línea tiene un problema, muestra cómo quedaría y nota si falta una parte del ejercicio. No necesita cuenta ni internet.
- **Pensado para el teléfono:** endereza las comillas del teclado, no pone mayúsculas solas y tiene una fila con los signos difíciles.
- **Guardados:** los programas y el avance quedan en el aparato, con copia de seguridad.
- **Sin internet:** después de la primera visita sigue funcionando.

## Cómo está hecho

Es un sitio estático, sin servidor ni pasos de compilación. Todo lo que se escribe corre en el aparato de quien lo usa.

| Carpeta | Contenido |
| --- | --- |
| `js/app.js` | Pantallas y navegación |
| `js/editor.js` | Editor de código |
| `js/motor.js` y `js/trabajador-*.js` | Ejecución de cada lenguaje |
| `js/asistente.js` | Preguntas al asistente, solo en la copia privada |
| `js/lecciones.js`, `js/ejemplos.js` | Lecciones, retos y ejemplos |
| `py/ayudante.py` | Explicación de errores, revisión mientras se escribe y de ejercicios |
| `sw.js` | Uso sin internet |
| `terceros/`, `fuentes/` | Piezas de otras personas, con su licencia |

Para probarlo en una computadora: `python3 -m http.server` dentro de la carpeta y abrir `http://localhost:8000`.

## Derechos

© 2026 Claudia Isabel Figueroa. Todos los derechos reservados. Ver `LICENSE`.

Las piezas de terceros conservan su licencia. Ver `CREDITOS.md`.
