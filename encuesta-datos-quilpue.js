/* =========================================================
   Pulso Valparaíso — datos de la encuesta comunal de QUILPUÉ
   ---------------------------------------------------------
   Para hacer la encuesta en otra comuna:
   1. Copia este archivo con otro nombre (por ejemplo encuesta-datos-villa-alemana.js).
   2. Cambia solo los valores entre comillas de abajo.
   3. Copia también encuesta-quilpue.html y, dentro, cambia
      "encuesta-datos-quilpue.js" por el nombre del archivo nuevo.
   Las preguntas en sí están en encuesta-motor.js y son iguales
   para todas las comunas, para poder comparar resultados.
   ========================================================= */

window.ENCUESTA = {

  /* Nombre interno de esta encuesta: sin tildes, sin espacios.
     Cada vez que se repita la medición, cámbialo (ej. quilpue-2027-06).
     También es el nombre de la pestaña donde llegan las respuestas. */
  id: 'quilpue-2026-12',

  comuna: 'Quilpué',

  /* Autoridad que se evalúa en la pregunta 3 */
  autoridadNombre: 'Carolina Corti Badía',
  autoridadCargo: 'alcaldesa',          // 'alcalde' o 'alcaldesa'

  /* Tema propio de la comuna que se agrega a la lista de prioridades (P7) */
  itemLocal: 'Prevención de incendios forestales y emergencias',

  /* Sectores de la comuna para la pregunta de clasificación.
     REVISAR: reemplazar por los sectores o unidades vecinales oficiales de la Municipalidad. */
  sectores: [
    'Quilpué Centro',
    'El Belloto',
    'Belloto Norte',
    'Los Pinos',
    'Valencia',
    'Pompeya',
    'Retiro',
    'Paso Hondo',
    'Sector rural (Colliguay, Marga Marga u otro)',
    'Otro sector'
  ],

  /* Módulo local opcional (va después de la pregunta 7).
     Para quitarlo, cambia  activo: true  por  activo: false */
  moduloLocal: {
    activo: true,
    m1: 'En las últimas semanas, ¿ha sabido usted de la discusión entre la Alcaldía y el Concejo Municipal de Quilpué sobre el presupuesto para el personal de la Municipalidad?',
    m2: '¿Quién cree usted que tiene más responsabilidad en esta situación?',
    m2Opciones: ['La alcaldesa', 'El Concejo Municipal']   // estas dos se muestran en orden al azar
  },

  /* Dirección del servicio que guarda las respuestas en tu planilla de Google.
     Mientras esté vacía (''), la encuesta funciona en MODO DE PRUEBA y no guarda nada.
     Pega aquí, entre las comillas, la dirección que termina en /exec */
  urlEnvio: 'https://script.googleusercontent.com/macros/echo?user_content_key=AUkAhnSTBZxJ_16jEFUR8MBhmSQy6brIz-I0n6WlxdvqN1RasWKVmae9is92hXaBfBJGRQz2YlrGsNOfxWpUSR7FN-hPcDPDiNlK0tVF0BI3jYzXgLEv02Xxn2II4I2lcu963hvZwybK9qrqA5ky_SkoZ7voueed8BKnVrI-6sLHf7AYa7DmWpHR2gmAd2gR370J7B9aDnX2yjsYxnR5PQS7oaRitqWkCv732LscGE6szcbA2vK8PKYLC3dMsK2JYvR4UahdnK0nGsVKH09V73wTUsRSarF8ZQ&lib=M77RPaZy97T3ZLltvHxYVeUEQS4khLFNw',

  /* Respuestas terminadas en menos segundos que esto quedan marcadas como "rápidas" */
  segundosMinimos: 90
};
