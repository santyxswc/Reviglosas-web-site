/*
 * @file problema.js
 * @brief Momento de la sección «problema»: parte la declaración en palabras para que se enciendan, de --c-texto-3
 * a --c-texto, a medida que el párrafo cruza la pantalla. El guion solo arma el marcado y añade una clase; la
 * coreografía está en problema.css (animation-timeline: view()). Sin este guion, sin soporte del navegador o con
 * movimiento reducido, la declaración queda como está escrita: completa y en --c-texto.
 * @author Santiago Caicedo
 */
(function () {
  'use strict';

  var declaracion = document.querySelector('.problema-declaracion');
  if (!declaracion) return;
  if (!window.CSS || !CSS.supports('animation-timeline: view()')) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Se parte por espacios comunes: un espacio duro mantiene juntas las palabras que une.
  var palabras = declaracion.textContent.trim().split(/[ \t\r\n]+/);
  var fragmento = document.createDocumentFragment();

  palabras.forEach(function (palabra, i) {
    if (i) fragmento.appendChild(document.createTextNode(' '));
    var marca = document.createElement('span');
    marca.className = 'problema-palabra';
    marca.style.setProperty('--i', String(i));
    marca.textContent = palabra;
    fragmento.appendChild(marca);
  });

  declaracion.style.setProperty('--n', String(palabras.length));
  declaracion.textContent = '';
  declaracion.appendChild(fragmento);
  declaracion.classList.add('problema-declaracion--viva');
})();
