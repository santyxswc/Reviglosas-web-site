/*
 * @file sitio.js
 * @brief Comportamiento común del sitio: el menú del teléfono, el fondo de la barra al bajar, la sección activa en la
 * barra, las entradas al desplazarse (data-entra pasa a data-visto), el párrafo que se enciende palabra por palabra
 * (data-enciende) y las frases que cruzan la pantalla (data-cruza). Sin dependencias. Con movimiento reducido no
 * mueve nada: marca todo como visto y deja las frases quietas.
 * @author Santiago Caicedo
 */
(function () {
  'use strict';

  var quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Menú del teléfono ── */
  var nav = document.querySelector('.s-nav');
  var boton = nav && nav.querySelector('.s-nav-menu');
  var enlaces = nav && nav.querySelector('.s-nav-enlaces');

  /** Abre o cierra el menú y deja el botón diciendo lo que hará. */
  function abrir(abierto) {
    nav.setAttribute('data-abierto', String(abierto));
    boton.setAttribute('aria-expanded', String(abierto));
    boton.setAttribute('aria-label', abierto ? 'Cerrar el menú' : 'Abrir el menú');
  }

  if (nav && boton && enlaces) {
    boton.addEventListener('click', function () {
      abrir(nav.getAttribute('data-abierto') !== 'true');
    });
    enlaces.addEventListener('click', function (evento) {
      if (evento.target.closest('a')) abrir(false);
    });
    document.addEventListener('keydown', function (evento) {
      if (evento.key === 'Escape' && nav.getAttribute('data-abierto') === 'true') {
        abrir(false);
        boton.focus();
      }
    });
  }

  /* ── Sección activa en la barra ── */
  var porSeccion = {};
  if (enlaces) {
    Array.prototype.forEach.call(enlaces.querySelectorAll('a[href^="#"]:not(.s-boton)'), function (enlace) {
      porSeccion[enlace.getAttribute('href').slice(1)] = enlace;
    });
  }

  if ('IntersectionObserver' in window) {
    var activa = new IntersectionObserver(
      function (entradas) {
        entradas.forEach(function (entrada) {
          var enlace = porSeccion[entrada.target.id];
          if (!enlace) return;
          if (entrada.isIntersecting) enlace.setAttribute('aria-current', 'true');
          else enlace.removeAttribute('aria-current');
        });
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    Object.keys(porSeccion).forEach(function (id) {
      var seccion = document.getElementById(id);
      if (seccion) activa.observe(seccion);
    });
  }

  /* ── Entradas al desplazarse ── */
  var entran = Array.prototype.slice.call(document.querySelectorAll('[data-entra]'));
  if (quieto || !('IntersectionObserver' in window)) {
    entran.forEach(function (bloque) {
      bloque.setAttribute('data-visto', '');
    });
  } else {
    var alLlegar = new IntersectionObserver(
      function (entradas) {
        entradas.forEach(function (entrada) {
          if (!entrada.isIntersecting) return;
          entrada.target.setAttribute('data-visto', '');
          alLlegar.unobserve(entrada.target);
        });
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.08 },
    );
    entran.forEach(function (bloque) {
      alLlegar.observe(bloque);
    });
  }

  /* ── Párrafos que se encienden palabra por palabra ── */
  var encienden = Array.prototype.slice.call(document.querySelectorAll('[data-enciende]')).map(function (parrafo) {
    var palabras = parrafo.textContent.trim().split(/\s+/);
    parrafo.textContent = '';
    var trozos = palabras.map(function (palabra, indice) {
      var trozo = document.createElement('span');
      trozo.className = 's-pal';
      trozo.textContent = palabra;
      if (indice) parrafo.appendChild(document.createTextNode(' '));
      parrafo.appendChild(trozo);
      return trozo;
    });
    return { parrafo: parrafo, trozos: trozos, hasta: -1 };
  });

  var cruzan = Array.prototype.slice.call(document.querySelectorAll('[data-cruza]'));

  /** Acota un número entre 0 y 1. */
  function entre01(valor) {
    return Math.min(1, Math.max(0, valor));
  }

  /** Lee el desplazamiento una vez por cuadro y actualiza la barra, los párrafos y las frases. */
  function alDesplazar() {
    pendiente = false;
    var alto = window.innerHeight;

    if (nav) {
      if (window.scrollY > 24) nav.setAttribute('data-bajo', '');
      else nav.removeAttribute('data-bajo');
    }

    if (quieto) return;

    // Empieza a encenderse cuando el párrafo asoma por abajo y termina cuando su centro pasa el centro de la pantalla.
    encienden.forEach(function (item) {
      var caja = item.parrafo.getBoundingClientRect();
      var avance = entre01((alto * 0.9 - caja.top) / (alto * 0.4 + caja.height));
      var hasta = Math.round(avance * item.trozos.length);
      if (hasta === item.hasta) return;
      item.hasta = hasta;
      item.trozos.forEach(function (trozo, indice) {
        if (indice < hasta) trozo.setAttribute('data-on', '');
        else trozo.removeAttribute('data-on');
      });
    });

    // Cada frase recorre unos 30 vw mientras cruza: una entra por la izquierda y la otra
    // por la derecha, y se cruzan en el centro.
    cruzan.forEach(function (frase) {
      var caja = frase.parentNode.getBoundingClientRect();
      if (caja.bottom < -alto * 0.2 || caja.top > alto * 1.2) return;
      var avance = entre01((alto - caja.top) / (alto + caja.height));
      var sentido = frase.getAttribute('data-cruza') === 'izq' ? 1 : -1;
      frase.style.setProperty('--x', ((avance - 0.5) * 30 * sentido).toFixed(2));
    });
  }

  var pendiente = false;
  function pedir() {
    if (pendiente) return;
    pendiente = true;
    window.requestAnimationFrame(alDesplazar);
  }

  window.addEventListener('scroll', pedir, { passive: true });
  window.addEventListener('resize', pedir);
  alDesplazar();
})();
