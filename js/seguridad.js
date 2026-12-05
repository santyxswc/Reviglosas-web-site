/*
 * @file seguridad.js
 * @brief Diagrama de la sección «seguridad»: marca el diagrama con data-a-la-vista mientras está en pantalla, para
 * que el pulso que recorre las flechas (seguridad.css) corra solo entonces y quede en pausa fuera de ella. El guion
 * no anima nada: solo pone y quita el atributo. Sin este guion el pulso no corre y el diagrama se ve completo.
 * @author Santiago Caicedo
 */
(function () {
  'use strict';

  var diagrama = document.querySelector('.seguridad-diagrama');
  if (!diagrama || !('IntersectionObserver' in window)) return;

  new IntersectionObserver(
    function (entradas) {
      entradas.forEach(function (entrada) {
        if (entrada.isIntersecting) diagrama.setAttribute('data-a-la-vista', '');
        else diagrama.removeAttribute('data-a-la-vista');
      });
    },
    { threshold: 0.4 },
  ).observe(diagrama);
})();
