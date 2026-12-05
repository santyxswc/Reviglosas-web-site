/*
 * @file estudio.js
 * @brief Formulario de solicitud del estudio retrospectivo. Valida al salir de cada campo y al enviar (nunca
 * mientras se escribe), lleva el foco al primer error y, si todo está bien, arma un mailto: con la solicitud y lo
 * abre. La página no puede saber si el programa de correo se abrió: por eso el aviso no lo afirma y ofrece copiar
 * la solicitud. No hay servidor: desde aquí nada se envía ni se guarda. Sin este guion el formulario usa su
 * action="mailto:" y la validación del navegador.
 * @author Santiago Caicedo
 */
(function () {
  'use strict';

  const formulario = document.getElementById('estudio-formulario');
  if (!formulario || !formulario.dataset.correo) return;

  const controles = Array.from(formulario.querySelectorAll('.estudio-control'));
  const nota = document.getElementById('estudio-nota-envio');
  const estado = document.getElementById('estudio-estado');
  const voz = document.getElementById('estudio-voz');
  const copiar = document.getElementById('estudio-copiar');
  const correo = formulario.dataset.correo.trim();

  // Forma mínima de un correo: algo, arroba, dominio con punto. El resto lo confirma la respuesta.
  const FORMA_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  // Chrome y Edge en Windows no entregan al programa de correo una dirección de más de 2.048 caracteres, y no
  // avisan. Antes de llegar ahí se pide acortar el mensaje.
  const LARGO_MAXIMO = 2000;

  // Campos en los que la persona ya escribió: uno vacío que solo se recorrió con el tabulador no se marca
  // hasta que se intenta enviar.
  const tocados = new WeakSet();

  // Con el puntero abajo no se pinta ningún error: el renglón nuevo movería el botón que se está pulsando
  // y el clic se perdería. Los campos quedan pendientes hasta que el puntero se suelta.
  let punteroAbajo = false;
  const pendientes = new Set();

  // La validación pasa a ser de este guion; los mensajes del navegador no siguen la voz del sitio.
  formulario.noValidate = true;

  /* Devuelve el error de un campo ('' si está bien). Los textos viven en el HTML: data-falta, data-formato y
     data-largo (este último, en el campo que se puede acortar cuando la solicitud no cabe en el mailto:). */
  function errorDe(control) {
    const valor = control.value.trim();
    if (control.required && valor === '') return control.dataset.falta || '';
    if (control.type === 'email' && valor !== '' && !FORMA_CORREO.test(valor)) return control.dataset.formato || '';
    if (control.dataset.largo && valor !== '' && armarCorreo().length > LARGO_MAXIMO) return control.dataset.largo;
    return '';
  }

  /* Muestra u oculta el error debajo del campo. El párrafo ya está enlazado con aria-describedby. */
  function pintar(control, mensaje) {
    const parrafo = document.getElementById(control.id + '-error');
    if (!parrafo) return;
    if (mensaje) {
      control.setAttribute('aria-invalid', 'true');
      parrafo.textContent = mensaje;
      parrafo.hidden = false;
    } else {
      control.removeAttribute('aria-invalid');
      parrafo.textContent = '';
      parrafo.hidden = true;
    }
  }

  /* Revisa un campo que se acaba de dejar y, si quedó con error, lo anuncia a los lectores de pantalla. */
  function revisarAlSalir(control) {
    const mensaje = errorDe(control);
    pintar(control, mensaje);
    if (mensaje && voz) voz.textContent = mensaje;
  }

  function revisarPendientes() {
    pendientes.forEach(revisarAlSalir);
    pendientes.clear();
  }

  /* Reúne la solicitud: el asunto (más el nombre de la IPS) y el cuerpo, con un renglón por campo lleno, con su
     etiqueta, y el mensaje aparte, al final. */
  function armarSolicitud() {
    const renglones = [];
    const bloques = [];
    let asunto = formulario.dataset.asunto || '';

    controles.forEach(function (control) {
      const largo = control.tagName === 'TEXTAREA';
      const escrito = control.value.trim();
      const valor = largo ? escrito.replace(/\r\n|\r|\n/g, '\r\n') : escrito.replace(/\s+/g, ' ');
      if (valor === '') return;
      if (control.hasAttribute('data-en-asunto')) asunto += ': ' + valor;
      if (largo) bloques.push('', control.name + ':', valor);
      else renglones.push(control.name + ': ' + valor);
    });

    return { asunto: asunto, cuerpo: renglones.concat(bloques).join('\r\n') };
  }

  /* Arma la dirección mailto: con la solicitud. Los saltos de línea viajan como %0D%0A. */
  function armarCorreo() {
    const solicitud = armarSolicitud();
    const destino = encodeURIComponent(correo).replace(/%40/g, '@');
    return 'mailto:' + destino + '?subject=' + encodeURIComponent(solicitud.asunto) + '&body=' + encodeURIComponent(solicitud.cuerpo);
  }

  /* Texto de un aviso del estado (data-enviado, data-copiada o data-sin-copiar), con la dirección en su sitio. */
  function aviso(clave) {
    const texto = estado ? estado.dataset[clave] || '' : '';
    return texto.replace('{correo}', correo);
  }

  /* Copia con una selección temporal, para los navegadores o contextos sin portapapeles asíncrono. */
  function copiarConSeleccion(texto) {
    const area = document.createElement('textarea');
    area.value = texto;
    area.readOnly = true;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    let hecho = false;
    try {
      hecho = document.execCommand('copy');
    } catch (error) {
      hecho = false;
    }
    area.remove();
    return hecho;
  }

  /* Copia un texto al portapapeles y resuelve con true si lo logró. */
  function copiarTexto(texto) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(texto).then(
        function () {
          return true;
        },
        function () {
          return copiarConSeleccion(texto);
        },
      );
    }
    return Promise.resolve(copiarConSeleccion(texto));
  }

  /* Abre el mailto: como lo haría un enlace, para que el navegador lo entregue al programa de correo. */
  function abrir(direccion) {
    const enlace = document.createElement('a');
    enlace.href = direccion;
    enlace.hidden = true;
    formulario.appendChild(enlace);
    enlace.click();
    enlace.remove();
  }

  // El área de texto crece con lo escrito. Donde el navegador entiende field-sizing lo hace el CSS.
  if (!(window.CSS && CSS.supports('field-sizing', 'content'))) {
    formulario.querySelectorAll('textarea.estudio-control').forEach(function (area) {
      area.addEventListener('input', function () {
        area.style.height = 'auto';
        area.style.height = area.scrollHeight + area.offsetHeight - area.clientHeight + 'px';
      });
    });
  }

  formulario.addEventListener('input', function (evento) {
    const control = evento.target;
    tocados.add(control);
    // Mientras se escribe solo se retira un error ya corregido; nunca se muestra uno nuevo.
    if (control.getAttribute('aria-invalid') === 'true' && errorDe(control) === '') pintar(control, '');
  });

  formulario.addEventListener('focusout', function (evento) {
    const control = evento.target;
    if (!controles.includes(control)) return;
    const sinTocar = !tocados.has(control) && control.value.trim() === '' && !control.hasAttribute('aria-invalid');
    if (sinTocar) return;
    if (punteroAbajo) pendientes.add(control);
    else revisarAlSalir(control);
  });

  document.addEventListener(
    'pointerdown',
    function () {
      punteroAbajo = true;
    },
    true,
  );

  ['pointerup', 'pointercancel'].forEach(function (tipo) {
    document.addEventListener(
      tipo,
      function () {
        punteroAbajo = false;
        // Después del clic, que llega en esta misma tarea.
        if (pendientes.size) window.setTimeout(revisarPendientes, 0);
      },
      true,
    );
  });

  // Si el puntero se soltó fuera de la ventana, el teclado devuelve la validación inmediata.
  document.addEventListener(
    'keydown',
    function () {
      punteroAbajo = false;
      if (pendientes.size) revisarPendientes();
    },
    true,
  );

  formulario.addEventListener('submit', function (evento) {
    evento.preventDefault();
    pendientes.clear();

    let primero = null;
    controles.forEach(function (control) {
      const mensaje = errorDe(control);
      pintar(control, mensaje);
      if (mensaje && !primero) primero = control;
    });

    if (primero) {
      // Un aviso de envío anterior ya no vale: vuelve la nota de lo que hará el botón.
      if (estado) estado.textContent = '';
      if (copiar) copiar.hidden = true;
      if (nota) nota.hidden = false;
      // El foco va al primer error; se desplaza el campo entero para que la etiqueta no quede bajo la barra fija.
      primero.focus({ preventScroll: true });
      const campo = primero.closest('.estudio-campo') || primero;
      campo.scrollIntoView({ block: 'nearest' });
      return;
    }

    abrir(armarCorreo());
    if (nota) nota.hidden = true;
    if (estado) estado.textContent = aviso('enviado');
    if (copiar) copiar.hidden = false;
  });

  // La otra salida: la misma solicitud, como texto, para pegarla en cualquier correo.
  if (copiar) {
    copiar.addEventListener('click', function () {
      const solicitud = armarSolicitud();
      const texto = 'Para: ' + correo + '\r\nAsunto: ' + solicitud.asunto + '\r\n\r\n' + solicitud.cuerpo;
      copiarTexto(texto).then(function (hecho) {
        if (estado) estado.textContent = aviso(hecho ? 'copiada' : 'sinCopiar');
      });
    });
  }
})();
