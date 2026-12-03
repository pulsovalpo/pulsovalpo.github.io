/* =========================================================
   Pulso Valparaíso — motor de las encuestas comunales
   ---------------------------------------------------------
   Este archivo contiene las 7 preguntas base (iguales para
   todas las comunas) y las reglas del cuestionario:
   una pregunta por pantalla, sin volver atrás, orden al azar
   de alternativas y envío de respuestas a la planilla.
   Los datos de cada comuna están en los archivos encuesta-datos-<comuna>.js.
   No necesitas editar este archivo para cambiar de comuna.
   ========================================================= */
(function () {
  'use strict';

  var C = window.ENCUESTA;
  var raiz = document.getElementById('encuesta');
  if (!C || !raiz) { return; }

  var CLAVE = 'pulso-encuesta-' + C.id;          // marca en el navegador: ya respondió
  var R = { encuesta: C.id, comuna_encuesta: C.comuna, version_cuestionario: 2 };
  var estado = { inicio: null, enCurso: false, terminado: false, p7: [], orden: {} };

  var COMUNAS = ['Algarrobo', 'Cabildo', 'Calle Larga', 'Cartagena', 'Casablanca', 'Catemu', 'Concón',
    'El Quisco', 'El Tabo', 'Hijuelas', 'Isla de Pascua', 'Juan Fernández', 'La Calera', 'La Cruz',
    'La Ligua', 'Limache', 'Llay-Llay', 'Los Andes', 'Nogales', 'Olmué', 'Panquehue', 'Papudo',
    'Petorca', 'Puchuncaví', 'Putaendo', 'Quillota', 'Quilpué', 'Quintero', 'Rinconada', 'San Antonio',
    'San Esteban', 'San Felipe', 'Santa María', 'Santo Domingo', 'Valparaíso', 'Villa Alemana',
    'Viña del Mar', 'Zapallar'];

  var PRIORIDADES = ['Seguridad y prevención del delito', 'Salud primaria (consultorios y CESFAM)',
    'Educación municipal', 'Aseo, recolección de basura y microbasurales', 'Calles, veredas e iluminación',
    'Áreas verdes, plazas y espacios públicos', 'Transporte y tránsito', 'Vivienda y barrios',
    'Apoyo a personas mayores', 'Empleo, comercio local y emprendimiento', 'Cuidado del medio ambiente',
    'Deporte, cultura y recreación'];
  if (C.itemLocal) { PRIORIDADES.push(C.itemLocal); }

  /* ---------- utilidades ---------- */
  function barajar(lista) {
    var a = lista.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function esc(t) {
    return String(t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(sel) { return raiz.querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(raiz.querySelectorAll(sel)); }
  function marcado(nombre) { var e = $('input[name="' + nombre + '"]:checked'); return e ? e.value : ''; }
  function texto(sel) { var e = $(sel); return e ? e.value.trim().slice(0, 500) : ''; }
  function guardarLocal(valor) { try { localStorage.setItem(CLAVE, valor); } catch (e) { /* sin almacenamiento */ } }
  function leerLocal() { try { return localStorage.getItem(CLAVE); } catch (e) { return null; } }

  /* ---------- huella del equipo ----------
     Código cifrado (SHA-256) calculado con características técnicas del equipo.
     Solo se envía el código, nunca las características. Incluye el nombre de la
     encuesta, así que el mismo equipo tiene un código distinto en cada encuesta.
     No bloquea: sirve para avisar y para marcar posibles duplicados en la planilla. */
  function calcularHuella() {
    var partes = [];
    try {
      var n = navigator, s = window.screen;
      partes.push(n.userAgent, n.language, (n.languages || []).join(','), n.platform,
        n.hardwareConcurrency, n.deviceMemory, n.maxTouchPoints,
        Math.min(s.width, s.height) + 'x' + Math.max(s.width, s.height), s.colorDepth,
        window.devicePixelRatio, Intl.DateTimeFormat().resolvedOptions().timeZone);
      var gl = document.createElement('canvas').getContext('webgl');
      if (gl) {
        var ext = gl.getExtension('WEBGL_debug_renderer_info');
        partes.push(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
      }
    } catch (e) { /* se usa lo que se haya podido leer */ }
    if (!window.crypto || !crypto.subtle || !window.TextEncoder) { return Promise.resolve(''); }
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(C.id + '|' + partes.join('|')))
      .then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('').slice(0, 32);
      })
      .catch(function () { return ''; });
  }

  /* Pregunta a la planilla si este código ya respondió. Si no contesta en 5 segundos, se sigue igual. */
  function verificarHuella(huella) {
    if (!huella || !C.urlEnvio || !window.fetch) { return Promise.resolve(false); }
    var url = C.urlEnvio + '?accion=verificar&encuesta=' + encodeURIComponent(C.id) + '&huella=' + huella;
    var limite = new Promise(function (ok) { setTimeout(function () { ok(false); }, 5000); });
    var consulta = fetch(url).then(function (r) { return r.json(); })
      .then(function (d) { return !!(d && d.repetida); })
      .catch(function () { return false; });
    return Promise.race([consulta, limite]);
  }

  function radios(nombre, opciones) {
    return '<div class="enc-opciones" role="radiogroup">' + opciones.map(function (o) {
      return '<label class="enc-opcion"><input type="radio" name="' + nombre + '" value="' + esc(o) + '"><span>' + esc(o) + '</span></label>';
    }).join('') + '</div>';
  }
  function lista(nombre, opciones, vacia) {
    return '<select class="enc-select" name="' + nombre + '" id="' + nombre + '"><option value="">' + esc(vacia || 'Elija una opción') + '</option>' +
      opciones.map(function (o) { return '<option>' + esc(o) + '</option>'; }).join('') + '</select>';
  }
  /* Aprueba / Desaprueba en orden al azar (se sortea una vez por persona y pregunta); "No sé" siempre al final */
  function aprobacion(clave) {
    if (!estado.orden[clave]) { estado.orden[clave] = Math.random() < 0.5 ? ['Aprueba', 'Desaprueba'] : ['Desaprueba', 'Aprueba']; }
    return estado.orden[clave].concat(['No sé']);
  }
  var NOSE_TEXTO = function (nombre, etiqueta) {
    return '<label class="enc-check"><input type="checkbox" name="' + nombre + '"><span>' + esc(etiqueta) + '</span></label>';
  };

  /* ---------- pantallas ---------- */
  var cargo = C.autoridadCargo || 'alcalde';
  var pantallas = [
    {
      id: 'bienvenida',
      html: function () {
        return '<h1 class="enc-titulo" tabindex="-1">Encuesta Pulso Valparaíso: la vida en ' + esc(C.comuna) + '</h1>' +
          '<p>Esta encuesta breve, de unos 5 minutos, es realizada por Pulso Valparaíso, un centro de estudios de opinión pública. ' +
          'Es anónima: no le pediremos su nombre, RUT ni datos de contacto, y las respuestas solo se analizarán en conjunto. ' +
          'No hay respuestas correctas ni incorrectas: nos interesa su opinión. Puede dejarla en cualquier momento.</p>' +
          '<p class="enc-nota">Una vez que avance, no podrá volver a la pregunta anterior. ' +
          '<a href="privacidad.html" target="_blank" rel="noopener">Política de privacidad</a>.</p>' +
          '<label class="enc-check enc-consentimiento"><input type="checkbox" name="acepta"><span>Acepto participar</span></label>';
      },
      boton: 'Comenzar',
      leer: function () {
        if (!$('input[name="acepta"]').checked) { return 'Para continuar, marque «Acepto participar».'; }
        estado.inicio = Date.now(); estado.enCurso = true;
        document.body.classList.add('encuesta-iniciada');
      }
    },
    {
      id: 'f1',
      html: function () {
        return '<label class="enc-pregunta" for="f1" tabindex="-1">¿En qué comuna vive usted?</label>' +
          lista('f1', COMUNAS.concat(['Otra comuna, fuera de la región']), 'Elija su comuna');
      },
      leer: function () {
        var v = $('#f1').value;
        if (!v) { return 'Elija una comuna.'; }
        R.f1_comuna = v;
        if (v !== C.comuna) { return { filtro: true }; }
      }
    },
    {
      id: 'f2',
      html: function () {
        return '<p class="enc-pregunta" tabindex="-1">¿Qué edad tiene?</p>' +
          radios('f2', ['Menos de 18 años', '18 a 29 años', '30 a 44 años', '45 a 59 años', '60 años o más']);
      },
      leer: function () {
        var v = marcado('f2');
        if (!v) { return 'Elija un tramo de edad.'; }
        R.edad = v;
        if (v === 'Menos de 18 años') { return { filtro: true }; }
      }
    },
    {
      id: 'p1',
      html: function () {
        return '<p class="enc-previo">Las dos preguntas siguientes son sobre autoridades de su comuna. Responda de memoria, sin buscar en internet. Está bien no saber.</p>' +
          '<label class="enc-pregunta" for="p1" tabindex="-1">¿Sabe quién es actualmente el alcalde o la alcaldesa de ' + esc(C.comuna) + '? Escriba su nombre.</label>' +
          '<input class="enc-texto" type="text" id="p1" autocomplete="off" maxlength="120">' +
          NOSE_TEXTO('p1_nose', 'No lo sé');
      },
      leer: function () {
        var t = texto('#p1'), ns = $('input[name="p1_nose"]').checked;
        if (!t && !ns) { return 'Escriba un nombre o marque «No lo sé».'; }
        R.p1_nombre = ns ? '' : t; R.p1_no_sabe = ns ? 'si' : 'no';
      }
    },
    {
      id: 'p2',
      html: function () {
        return '<p class="enc-pregunta" tabindex="-1">¿Puede escribir el nombre de alguna persona que sea actualmente concejal o concejala de ' + esc(C.comuna) + '? Puede escribir hasta tres.</p>' +
          '<input class="enc-texto" type="text" id="p2a" aria-label="Primer nombre" autocomplete="off" maxlength="120">' +
          '<input class="enc-texto" type="text" id="p2b" aria-label="Segundo nombre" autocomplete="off" maxlength="120">' +
          '<input class="enc-texto" type="text" id="p2c" aria-label="Tercer nombre" autocomplete="off" maxlength="120">' +
          NOSE_TEXTO('p2_nose', 'No conozco a ninguno o ninguna');
      },
      leer: function () {
        var a = texto('#p2a'), b = texto('#p2b'), c = texto('#p2c'), ns = $('input[name="p2_nose"]').checked;
        if (!a && !b && !c && !ns) { return 'Escriba al menos un nombre o marque «No conozco a ninguno o ninguna».'; }
        R.p2_nombre_1 = ns ? '' : a; R.p2_nombre_2 = ns ? '' : b; R.p2_nombre_3 = ns ? '' : c;
        R.p2_no_conoce = ns ? 'si' : 'no';
      }
    },
    {
      id: 'p3',
      html: function () {
        return '<p class="enc-pregunta" tabindex="-1">¿Usted aprueba o desaprueba la forma en que ' + esc(C.autoridadNombre) +
          ' está desempeñando su cargo como ' + esc(cargo) + ' de ' + esc(C.comuna) + '?</p>' + radios('p3', aprobacion('p3'));
      },
      leer: function () {
        var v = marcado('p3'); if (!v) { return 'Elija una opción.'; }
        R.p3_aprobacion_autoridad = v; R.p3_orden = estado.orden.p3[0] + ' primero';
      }
    },
    {
      id: 'p4',
      html: function () {
        return '<p class="enc-pregunta" tabindex="-1">Y el Concejo Municipal de ' + esc(C.comuna) +
          ', formado por los concejales y concejalas, ¿usted aprueba o desaprueba la forma en que está desempeñando su labor?</p>' + radios('p4', aprobacion('p4'));
      },
      leer: function () {
        var v = marcado('p4'); if (!v) { return 'Elija una opción.'; }
        R.p4_aprobacion_concejo = v; R.p4_orden = estado.orden.p4[0] + ' primero';
      }
    },
    {
      id: 'p5',
      html: function () {
        return '<p class="enc-pregunta" tabindex="-1">¿Qué tan informado o informada se siente usted sobre lo que hace la Municipalidad de ' + esc(C.comuna) + '?</p>' +
          radios('p5', ['Muy informado/a', 'Algo informado/a', 'Poco informado/a', 'Nada informado/a', 'No sé']);
      },
      leer: function () { var v = marcado('p5'); if (!v) { return 'Elija una opción.'; } R.p5_informacion = v; }
    },
    {
      id: 'p6',
      html: function () {
        return '<label class="enc-pregunta" for="p6" tabindex="-1">En su opinión, ¿cuál es el principal problema que tiene hoy ' + esc(C.comuna) + '? Escríbalo con sus palabras.</label>' +
          '<textarea class="enc-texto" id="p6" rows="3" maxlength="500"></textarea>' + NOSE_TEXTO('p6_nose', 'No sé');
      },
      leer: function () {
        var t = texto('#p6'), ns = $('input[name="p6_nose"]').checked;
        if (!t && !ns) { return 'Escriba el problema o marque «No sé».'; }
        R.p6_problema = ns ? '' : t; R.p6_no_sabe = ns ? 'si' : 'no';
      }
    },
    {
      id: 'p7',
      html: function () {
        if (!estado.orden.p7) { estado.orden.p7 = barajar(PRIORIDADES); }
        return '<p class="enc-pregunta" tabindex="-1">De la siguiente lista, elija los tres temas que deberían ser las prioridades de la Municipalidad de ' + esc(C.comuna) + ' durante el próximo año.</p>' +
          '<p class="enc-nota" id="p7-contador" aria-live="polite">Puede elegir hasta 3. Elegidos: 0.</p>' +
          '<div class="enc-opciones">' + estado.orden.p7.concat(['Otro']).map(function (o) {
            return '<label class="enc-opcion"><input type="checkbox" name="p7" value="' + esc(o) + '"><span>' + esc(o) + '</span></label>';
          }).join('') + '</div>' +
          '<input class="enc-texto" type="text" id="p7otro" placeholder="Si eligió «Otro», escriba cuál" aria-label="Otro tema" maxlength="150" hidden>';
      },
      alMostrar: function () {
        $$('input[name="p7"]').forEach(function (caja) {
          caja.addEventListener('change', function () {
            var elegidas = $$('input[name="p7"]:checked');
            $$('input[name="p7"]').forEach(function (c) { c.disabled = !c.checked && elegidas.length >= 3; });
            $('#p7-contador').textContent = 'Puede elegir hasta 3. Elegidos: ' + elegidas.length + '.';
            $('#p7otro').hidden = !$('input[name="p7"][value="Otro"]').checked;
          });
        });
      },
      leer: function () {
        var elegidas = $$('input[name="p7"]:checked').map(function (c) { return c.value; });
        if (!elegidas.length) { return 'Elija al menos un tema (hasta tres).'; }
        var otro = texto('#p7otro');
        if (elegidas.indexOf('Otro') > -1 && !otro) { return 'Escriba cuál es el otro tema.'; }
        R.p7_otro_cual = otro;
        estado.p7 = elegidas.map(function (e) { return e === 'Otro' ? 'Otro: ' + otro : e; });
        R.p7_prioridad_1 = estado.p7[0]; R.p7_prioridad_2 = estado.p7[1] || ''; R.p7_prioridad_3 = estado.p7[2] || '';
      }
    },
    {
      id: 'p7orden',
      mostrar: function () { return estado.p7.length > 1; },
      html: function () {
        var n = estado.p7.length, numeros = [];
        for (var i = 1; i <= n; i++) { numeros.push(String(i)); }
        return '<p class="enc-pregunta" tabindex="-1">Ordene los temas que eligió, del más importante (1) al menos importante (' + n + ').</p>' +
          estado.p7.map(function (t, i) {
            return '<div class="enc-orden"><select class="enc-select enc-numero" id="ord' + i + '" aria-label="Lugar de: ' + esc(t) + '">' +
              '<option value="">–</option>' + numeros.map(function (x) { return '<option>' + x + '</option>'; }).join('') +
              '</select><span>' + esc(t) + '</span></div>';
          }).join('');
      },
      leer: function () {
        var n = estado.p7.length, lugares = [];
        for (var i = 0; i < n; i++) {
          var v = $('#ord' + i).value;
          if (!v) { return 'Asigne un número a cada tema.'; }
          if (lugares[v]) { return 'Use cada número una sola vez.'; }
          lugares[v] = estado.p7[i];
        }
        R.p7_prioridad_1 = lugares[1] || ''; R.p7_prioridad_2 = lugares[2] || ''; R.p7_prioridad_3 = lugares[3] || '';
      }
    },
    {
      id: 'm1',
      mostrar: function () { return C.moduloLocal && C.moduloLocal.activo; },
      html: function () {
        return '<p class="enc-pregunta" tabindex="-1">' + esc(C.moduloLocal.m1) + '</p>' +
          radios('m1', ['Sí, he sabido bastante', 'Sí, he sabido algo', 'No he sabido']);
      },
      leer: function () { var v = marcado('m1'); if (!v) { return 'Elija una opción.'; } R.m1_conoce_conflicto = v; }
    },
    {
      id: 'm2',
      mostrar: function () { return C.moduloLocal && C.moduloLocal.activo && /^Sí/.test(R.m1_conoce_conflicto || ''); },
      html: function () {
        if (!estado.orden.m2) { estado.orden.m2 = barajar(C.moduloLocal.m2Opciones); }
        return '<p class="enc-pregunta" tabindex="-1">' + esc(C.moduloLocal.m2) + '</p>' +
          radios('m2', estado.orden.m2.concat(['Ambos por igual', 'Ninguno de los dos', 'No sé']));
      },
      leer: function () { var v = marcado('m2'); if (!v) { return 'Elija una opción.'; } R.m2_responsabilidad = v; }
    },
    {
      id: 'clasificacion',
      html: function () {
        var np = 'Prefiero no responder';
        return '<p class="enc-pregunta" tabindex="-1">Para terminar, unas preguntas para clasificar las respuestas.</p>' +
          '<div class="campo"><span>Género</span>' + radios('genero', ['Mujer', 'Hombre', 'Otro', np]) + '</div>' +
          '<label class="campo" for="sector">Sector donde vive' + lista('sector', (C.sectores || []).concat([np])) + '</label>' +
          '<label class="campo" for="educacion">Último nivel de estudios que completó' +
          lista('educacion', ['Básica', 'Media', 'Técnica', 'Universitaria o posgrado', np]) + '</label>' +
          '<label class="campo" for="politica">En política, ¿dónde se ubicaría usted? <small>(opcional)</small>' +
          lista('politica', ['Izquierda', 'Centro izquierda', 'Centro', 'Centro derecha', 'Derecha', 'Ninguna', np], 'Sin respuesta') + '</label>' +
          /* campo trampa: invisible para personas; si un robot lo llena, la respuesta se descarta */
          '<label class="enc-trampa" aria-hidden="true">No llenar<input type="text" id="sitio_web" tabindex="-1" autocomplete="off"></label>';
      },
      boton: 'Enviar respuestas',
      leer: function () {
        var g = marcado('genero'), s = $('#sector').value, e = $('#educacion').value;
        if (!g || !s || !e) { return 'Complete género, sector y nivel de estudios (puede elegir «Prefiero no responder»).'; }
        R.genero = g; R.sector = s; R.educacion = e; R.politica = $('#politica').value || 'Sin respuesta';
        R.trampa = texto('#sitio_web');
      }
    }
  ];

  /* ---------- navegación ---------- */
  var actual = -1;

  function visibles() { return pantallas.filter(function (p) { return !p.mostrar || p.mostrar(); }); }

  function dibujar(p) {
    var lista = visibles(), pos = lista.indexOf(p), total = lista.length;
    var avance = Math.round((pos / total) * 100);
    raiz.innerHTML =
      '<div class="enc-progreso" role="progressbar" aria-label="Avance de la encuesta" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + avance + '"><span style="width:' + avance + '%"></span></div>' +
      '<form class="enc-pantalla" novalidate>' + p.html() +
      '<p class="enc-error" role="alert"></p>' +
      '<div class="enc-acciones"><button type="submit" class="boton boton-azul">' + esc(p.boton || 'Siguiente') + '</button></div>' +
      '</form>';
    $('form').addEventListener('submit', function (ev) { ev.preventDefault(); avanzar(); });
    /* al marcar "No lo sé", se vacían y bloquean las casillas de texto de esa pregunta */
    $$('.enc-check input').forEach(function (c) {
      if (c.name === 'acepta') { return; }
      c.addEventListener('change', function () {
        $$('.enc-texto').forEach(function (t) { t.disabled = c.checked; if (c.checked) { t.value = ''; } });
      });
    });
    if (p.alMostrar) { p.alMostrar(); }
    var foco = $('[tabindex="-1"]');
    if (foco && actual > 0) { foco.focus({ preventScroll: true }); }
    if (actual > 0) { raiz.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }

  function ir(indice) {
    actual = indice;
    dibujar(pantallas[indice]);
    try { history.pushState({ encuesta: indice }, ''); } catch (e) { /* nada */ }
  }

  function avanzar() {
    var p = pantallas[actual];
    var r = p.leer();
    if (typeof r === 'string') { $('.enc-error').textContent = r; return; }
    if (r && r.filtro) { return terminarFiltro(); }
    for (var i = actual + 1; i < pantallas.length; i++) {
      if (!pantallas[i].mostrar || pantallas[i].mostrar()) { return ir(i); }
    }
    enviar();
  }

  function mensaje(titulo, cuerpo, extra, alCargar) {
    raiz.innerHTML = '<div class="enc-pantalla enc-final"><h2 class="enc-titulo" tabindex="-1">' + esc(titulo) + '</h2><p>' + cuerpo + '</p>' + (extra || '') + '</div>';
    if (alCargar) { return; }                     // al abrir la página no se mueve la vista
    var h = $('h2'); if (h) { h.focus({ preventScroll: true }); }
    raiz.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function terminarFiltro() {
    estado.enCurso = false; estado.terminado = true;
    guardarLocal('fuera-de-filtro');
    mensaje('Gracias por su interés', 'Esta encuesta es solo para personas de 18 años o más que viven en ' + esc(C.comuna) + '.',
      '<a class="boton boton-borde" href="index.html">Volver al inicio</a>');
  }

  function enviar() {
    estado.enCurso = false;
    var segundos = Math.round((Date.now() - estado.inicio) / 1000);
    R.segundos = segundos;
    R.respuesta_rapida = segundos < (C.segundosMinimos || 90) ? 'si' : 'no';
    R.dispositivo = /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'celular' : 'computador o tablet';
    mensaje('Enviando sus respuestas…', 'Un momento, por favor.');

    if (R.trampa) { return listo(false); }          // robot: se descarta sin avisar
    delete R.trampa;

    if (!C.urlEnvio) {                               // modo de prueba
      if (window.console) { console.log('Respuestas (modo de prueba): ' + JSON.stringify(R, null, 2)); }
      return listo(true);
    }
    fetch(C.urlEnvio, { method: 'POST', mode: 'no-cors', body: JSON.stringify(R) })
      .then(function () { listo(false); })
      .catch(function () {
        estado.enCurso = true;
        mensaje('No pudimos enviar sus respuestas', 'Revise su conexión a internet e intente de nuevo. Sus respuestas siguen guardadas en esta página.',
          '<button type="button" class="boton boton-azul" id="reintentar">Intentar de nuevo</button>');
        $('#reintentar').addEventListener('click', enviar);
      });
  }

  function listo(prueba) {
    estado.terminado = true;
    if (!prueba) { guardarLocal('respondida'); }
    mensaje('¡Muchas gracias!', 'Sus respuestas fueron recibidas. Los resultados se publicarán en este sitio.',
      (prueba ? '<p class="aviso-demo">Modo de prueba: las respuestas no se guardaron en ninguna parte. Para guardarlas, pega la dirección del servicio en <b>urlEnvio</b> (archivo encuesta-datos-' + esc(C.id.split('-')[0]) + '.js).</p>' : '') +
      '<div class="grupo-botones"><a class="boton boton-borde" href="index.html">Volver al inicio</a><a class="boton boton-acento" href="panel-ciudadano.html">Súmate al panel ciudadano</a></div>');
  }

  /* ---------- sin volver atrás ---------- */
  window.addEventListener('popstate', function () {
    if (estado.enCurso && actual >= 0) {
      try { history.pushState({ encuesta: actual }, ''); } catch (e) { /* nada */ }
      var err = $('.enc-error');
      if (err) { err.textContent = 'Para cuidar la calidad de los datos, no es posible volver a preguntas anteriores.'; }
    }
  });
  window.addEventListener('beforeunload', function (ev) {
    if (estado.enCurso && !estado.terminado) { ev.preventDefault(); ev.returnValue = ''; }
  });

  /* ---------- inicio ---------- */
  var previo = leerLocal();
  if (previo === 'respondida') {
    mensaje('Ya respondió esta encuesta', 'Registramos una respuesta desde este dispositivo. ¡Gracias por participar!',
      '<a class="boton boton-borde" href="index.html">Volver al inicio</a>', true);
  } else if (previo === 'fuera-de-filtro') {
    terminarFiltro();
  } else {
    R.aviso_repetida = 'no';
    mensaje('Cargando la encuesta…', 'Un momento, por favor.', '', true);
    calcularHuella().then(function (huella) {
      R.huella = huella;
      return verificarHuella(huella);
    }).then(function (repetida) {
      if (!repetida) { return ir(0); }
      /* Aviso: no se bloquea, porque un mismo equipo puede ser compartido
         (computador familiar) o dos personas pueden tener teléfonos idénticos. */
      mensaje('Parece que ya se respondió desde este equipo',
        'Registramos una respuesta a esta encuesta desde un equipo con las mismas características. ' +
        'Si usted ya respondió, muchas gracias; no es necesario hacerlo de nuevo. ' +
        'Si es otra persona (por ejemplo, comparte el computador con alguien de su hogar), puede continuar.',
        '<div class="grupo-botones"><a class="boton boton-borde" href="index.html">Ya respondí, volver al inicio</a>' +
        '<button type="button" class="boton boton-azul" id="continuar">Soy otra persona, continuar</button></div>', true);
      $('#continuar').addEventListener('click', function () { R.aviso_repetida = 'si'; ir(0); });
    });
  }
})();
