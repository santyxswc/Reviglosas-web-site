/*
 * @file sitio.js
 * @brief Comportamiento común del sitio: el menú del teléfono (abrir, cerrar con Escape o al elegir un enlace) y
 * la marca del enlace de la sección que se está leyendo en la barra de navegación.
 * @author Santiago Caicedo
 */
(function () {
  'use strict';

  var barra = document.querySelector('.s-nav');
  if (!barra) return;

  var boton = barra.querySelector('.s-nav-menu');
  var panel = barra.querySelector('.s-nav-enlaces');

  /** Abre o cierra el menú del teléfono y deja el estado dicho para los lectores de pantalla. */
  function abrir(abierto) {
    barra.setAttribute('data-abierto', String(abierto));
    if (boton) {
      boton.setAttribute('aria-expanded', String(abierto));
      boton.setAttribute('aria-label', abierto ? 'Cerrar el menú' : 'Abrir el menú');
    }
    document.documentElement.style.overflow = abierto ? 'hidden' : '';
  }

  if (boton && panel) {
    boton.addEventListener('click', function () {
      abrir(barra.getAttribute('data-abierto') !== 'true');
    });

    panel.addEventListener('click', function (evento) {
      if (evento.target.closest('a')) abrir(false);
    });

    document.addEventListener('keydown', function (evento) {
      if (evento.key === 'Escape' && barra.getAttribute('data-abierto') === 'true') {
        abrir(false);
        boton.focus();
      }
    });

    // Si la ventana crece hasta el escritorio con el menú abierto, se cierra para no dejar la página bloqueada.
    window.matchMedia('(min-width: 1024px)').addEventListener('change', function (consulta) {
      if (consulta.matches) abrir(false);
    });
  }

  // Cada enlace de la barra responde por una o dos secciones seguidas.
  var grupos = {
    prevenir: ['prevenir', 'momentos'],
    defender: ['defender', 'respuesta'],
    aprender: ['aprender'],
    seguridad: ['seguridad'],
    empezar: ['empezar', 'estudio'],
  };
  var enlaces = {};
  var duenoDe = {};
  Object.keys(grupos).forEach(function (clave) {
    var enlace = barra.querySelector('.s-nav-enlaces a[href="#' + clave + '"]');
    if (!enlace) return;
    enlaces[clave] = enlace;
    grupos[clave].forEach(function (id) {
      duenoDe[id] = clave;
    });
  });

  if (!('IntersectionObserver' in window)) return;

  var visibles = {};
  var observador = new IntersectionObserver(
    function (entradas) {
      entradas.forEach(function (entrada) {
        visibles[entrada.target.id] = entrada.isIntersecting;
      });
      var actual = null;
      Object.keys(duenoDe).forEach(function (id) {
        if (visibles[id] && !actual) actual = duenoDe[id];
      });
      Object.keys(enlaces).forEach(function (clave) {
        if (clave === actual) enlaces[clave].setAttribute('aria-current', 'true');
        else enlaces[clave].removeAttribute('aria-current');
      });
    },
    // Cuenta como «la que se lee» la sección que cruza la franja central de la ventana.
    { rootMargin: '-45% 0px -50% 0px' },
  );

  Object.keys(duenoDe).forEach(function (id) {
    var seccion = document.getElementById(id);
    if (seccion) observador.observe(seccion);
  });
})();
