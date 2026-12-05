/*
 * @file sitio.js
 * @brief Comportamiento común del sitio: el menú del teléfono (abrir, cerrar con Escape o al elegir un enlace), la
 * barra que toma fondo al bajar, la marca del enlace de la sección que se está leyendo y las entradas al desplazarse
 * (los títulos entran palabra por palabra; los bloques y las hojas del producto suben al llegar a la pantalla).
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

  // La barra es transparente arriba del todo; al bajar toma un fondo para que los enlaces se lean sobre el contenido.
  var bajo = false;
  function leerBajada() {
    var ahora = (window.scrollY || 0) > 24;
    if (ahora === bajo) return;
    bajo = ahora;
    if (bajo) barra.setAttribute('data-bajo', '');
    else barra.removeAttribute('data-bajo');
  }
  window.addEventListener('scroll', leerBajada, { passive: true });
  leerBajada();

  if (!('IntersectionObserver' in window)) return;

  // ───────────────────────── Enlace de la sección que se lee ─────────────────────────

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

  // ───────────────────────── Entradas al desplazarse ─────────────────────────

  // Con movimiento reducido no se marca nada: todo está en su sitio desde el principio.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  /* Qué entra y cómo. El orden importa: un bloque que ya está dentro de otro marcado no se marca. */
  var TITULOS = '.s-display, .s-h2';
  // La bandeja del héroe ya entra enlazada al desplazamiento donde el navegador lo permite (heroe.css).
  var enlazada = window.CSS && CSS.supports && CSS.supports('animation-timeline: view()');
  var HOJAS = '.s-hoja, .cierre-sello' + (enlazada ? '' : ', .heroe-marco');
  var BLOQUES = [
    '.s-rotulo',
    '.s-entrada',
    '.s-puntos > li',
    '.s-hecho',
    '.problema-cierre',
    '.momentos-texto',
    '.defender-plazo',
    '.seguridad-cuerpo',
    '.seguridad-controles > div',
    '.empezar-linea',
    '.empezar-fase',
    '.empezar-cierre',
    '.estudio-formulario',
    '.estudio-preguntas',
    '.cierre-lado > p:not(.s-entrada)',
    '.cierre-pie',
  ].join(', ');

  /** Envuelve cada palabra del título en dos cajas: la de afuera recorta y la de adentro sube. */
  function partirEnPalabras(titulo) {
    var nodos = [];
    var caminante = document.createTreeWalker(titulo, NodeFilter.SHOW_TEXT);
    while (caminante.nextNode()) nodos.push(caminante.currentNode);
    var cuenta = 0;
    nodos.forEach(function (nodo) {
      // Las llamadas a las fuentes (los números al lado del texto) se dejan como están.
      if (nodo.parentNode.closest('.s-llamada, .s-oculto')) return;
      var trozos = nodo.nodeValue.split(/(\s+)/);
      var fragmento = document.createDocumentFragment();
      trozos.forEach(function (trozo) {
        if (!trozo) return;
        if (/^\s+$/.test(trozo)) {
          fragmento.appendChild(document.createTextNode(' '));
          return;
        }
        var caja = document.createElement('span');
        caja.className = 's-palabra';
        var palabra = document.createElement('span');
        palabra.style.setProperty('--i', String(cuenta++));
        palabra.textContent = trozo;
        caja.appendChild(palabra);
        fragmento.appendChild(caja);
      });
      nodo.parentNode.replaceChild(fragmento, nodo);
    });
    return cuenta;
  }

  var porEntrar = [];
  function marcar(elemento, tipo) {
    if (elemento.hasAttribute('data-entra')) return;
    // El héroe entra al cargar con su propia animación; la declaración del problema se enciende con el desplazamiento.
    if (elemento.closest('.heroe-texto, .problema-declaracion')) return;
    if (elemento.parentElement && elemento.parentElement.closest('[data-entra]')) return;
    elemento.setAttribute('data-entra', tipo);
    porEntrar.push(elemento);
  }

  Array.prototype.forEach.call(document.querySelectorAll(HOJAS), function (hoja) {
    marcar(hoja, 'hoja');
  });
  Array.prototype.forEach.call(document.querySelectorAll(TITULOS), function (titulo) {
    marcar(titulo, 'titulo');
    if (titulo.getAttribute('data-entra') === 'titulo') titulo.setAttribute('data-palabras', String(partirEnPalabras(titulo)));
  });
  Array.prototype.forEach.call(document.querySelectorAll(BLOQUES), function (bloque) {
    marcar(bloque, 'bloque');
  });

  /** Terminada la entrada se retiran las marcas: el elemento queda como si nunca se hubiera movido. */
  function soltar(elemento, espera) {
    window.setTimeout(function () {
      if (elemento.getAttribute('data-entra') === 'titulo') {
        // Las palabras ya están en su sitio: dejan de recortar para que acentos y colas queden libres.
        Array.prototype.forEach.call(elemento.querySelectorAll('.s-palabra'), function (caja) {
          caja.setAttribute('data-lista', '');
        });
        return;
      }
      elemento.removeAttribute('data-entra');
      elemento.removeAttribute('data-visto');
      elemento.style.removeProperty('--orden');
    }, espera);
  }

  var entradas = new IntersectionObserver(
    function (lote) {
      var orden = 0;
      lote
        .filter(function (entrada) {
          // Entra lo que llega a la pantalla y también lo que ya quedó arriba (al saltar con un enlace).
          return entrada.isIntersecting || entrada.boundingClientRect.top < 0;
        })
        .sort(function (a, b) {
          return a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left;
        })
        .forEach(function (entrada) {
          var elemento = entrada.target;
          entradas.unobserve(elemento);
          var paso = entrada.isIntersecting ? Math.min(orden++, 5) : 0;
          elemento.style.setProperty('--orden', String(paso));
          elemento.setAttribute('data-visto', '');
          var palabras = Number(elemento.getAttribute('data-palabras') || 0);
          soltar(elemento, 1300 + paso * 90 + palabras * 55);
        });
    },
    { rootMargin: '0px 0px -10% 0px', threshold: 0.01 },
  );

  porEntrar.forEach(function (elemento) {
    entradas.observe(elemento);
  });
})();
