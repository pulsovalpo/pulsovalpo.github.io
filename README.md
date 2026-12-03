# Pulso Valparaíso — sitio web

Página del centro de estudios de opinión pública Pulso Valparaíso.

## Qué hay en esta carpeta

| Archivo | Para qué sirve |
|---|---|
| `index.html` | Página de inicio |
| `panel-ciudadano.html` | Inscripción al panel ciudadano (el formulario está en Tally: https://tally.so/r/OQ4Y7K) |
| `css/estilos.css` | Colores, letras y diseño de todo el sitio |
| `js/sitio.js` | Menú para celulares y comportamiento de los formularios |
| `img/favicon.svg` | Ícono que aparece en la pestaña del navegador |
| `encuesta-quilpue.html` | Página de la encuesta comunal de Quilpué |
| `encuesta-datos-quilpue.js` | Datos de Quilpué para la encuesta (autoridad, sectores, módulo local, dirección donde se guardan las respuestas) |
| `encuesta-motor.js` | Las 7 preguntas base y las reglas del cuestionario (igual para todas las comunas) |
| `encuesta-estilos.css` | Diseño de las páginas de encuesta |

## Cómo hacer la encuesta en otra comuna

1. Copia `encuesta-datos-quilpue.js` con el nombre de la comuna (ej. `encuesta-datos-villa-alemana.js`) y cambia sus datos.
2. Copia `encuesta-quilpue.html` (ej. `encuesta-villa-alemana.html`), cambia los textos que dicen Quilpué y, al final, `encuesta-datos-quilpue.js` por el archivo nuevo.
3. En `index.html`, cambia el enlace del botón "Responder ahora".
4. Las respuestas llegan a la misma planilla de Google, en una pestaña nueva con el nombre de la encuesta.

## Cómo cambiar un texto

1. En GitHub, abre el archivo (por ejemplo `index.html`).
2. Haz clic en el lápiz ✏️ ("Edit this file").
3. Busca el texto que quieres cambiar (los textos por completar están entre [corchetes]).
4. Cámbialo y presiona **Commit changes**. En uno o dos minutos la página publicada se actualiza.

## Pendiente

- Conectar el formulario del boletín a un servicio que guarde los correos (hoy es de demostración).
- Agregar el dominio propio (archivo `CNAME`).
- Crear las páginas de Quiénes somos, Resultados, Metodología, Noticias, Contacto y Política de privacidad.
