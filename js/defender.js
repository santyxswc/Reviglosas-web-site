/*
 * @file defender.js
 * @brief El segundo «momento» del sitio: el calendario hábil de la sección «defender» se cuenta solo la primera vez
 * que entra en pantalla. Cada día hábil transcurrido se rellena en su turno, los festivos se tachan sin contarse, las
 * muescas de aviso caen al llegar a los días 7, 12 y 14, y al final se marcan hoy y el vencimiento, mientras un
 * contador dice «día N de 15». El guion no calcula el plazo: lee los días ya dibujados y solo decide cuándo se
 * muestra cada uno. Sin guion, sin IntersectionObserver o con movimiento reducido, el calendario se ve terminado.
 * @author Santiago Caicedo
 */
(function () {
  'use strict';

  /** Milisegundos entre un día y el siguiente. */
  var PASO = 75;
  /** Respiro entre «hoy» y la marca del vencimiento. */
  var PAUSA_FINAL = 230;
  /** Lo que tarda en asentarse la última marca antes de retirar las clases. */
  var ASIENTO = 520;
  /** Si el calendario asoma y la persona se queda ahí, cuánto se espera antes de contarlo de todos modos. */
  var ESPERA_A_MEDIAS = 900;

  var plazo = document.querySelector('#defender .defender-plazo');
  if (!plazo || !('IntersectionObserver' in window) || !window.matchMedia || !window.requestAnimationFrame) return;

  var calendario = plazo.querySelector('.dias');
  var cuenta = plazo.querySelector('.defender-cuenta');
  if (!calendario || !cuenta) return;

  var movimientoReducido = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (movimientoReducido.matches) return;

  // Los pasos salen del calendario tal como está dibujado. El día de la recepción es el origen y no entra; un
  // festivo ocupa su turno pero no suma; los días que aún no han pasado (el vencimiento) se marcan al final.
  var cuentaFinal = cuenta.textContent;
  var pasos = [];
  var transcurridos = 0;
  var momento = 0;
  Array.prototype.forEach.call(calendario.querySelectorAll('.dia'), function (dia) {
    if (dia.classList.contains('inicio')) return;
    var porVenir = dia.classList.contains('vence') || dia.classList.contains('queda') || dia.classList.contains('despues');
    var cuentaDia = dia.classList.contains('festivo') || porVenir ? null : ++transcurridos;
    if (pasos.length) momento += porVenir ? PAUSA_FINAL : PASO;
    pasos.push({ dia: dia, momento: momento, cuenta: cuentaDia });
  });
  // El contador solo repite lo que el calendario ya dice: si la cuenta de celdas no coincide con el día escrito
  // en la página, no hay momento y el calendario se queda como está.
  if (!pasos.length || String(transcurridos) !== cuentaFinal.trim()) return;

  /** En reposo (terminado, como llega sin guion), armado (sin contar), contando o hecho. */
  var estado = 'reposo';
  var cerca = null;
  var dentro = null;
  var espera = 0;

  /** Deja el calendario sin contar: cada día cubierto, las muescas y el contador ocultos. */
  function armar() {
    if (estado !== 'reposo') return;
    pasos.forEach(function (paso) {
      paso.dia.setAttribute('data-defender-dia', paso.dia.textContent.trim());
    });
    plazo.classList.add('defender-armado');
    estado = 'armado';
  }

  /** Devuelve el calendario a su estado terminado, igual al que tiene sin guion. */
  function limpiar() {
    plazo.classList.remove('defender-armado', 'defender-contando');
    pasos.forEach(function (paso) {
      paso.dia.classList.remove('defender-contado');
      paso.dia.removeAttribute('data-defender-dia');
    });
    cuenta.textContent = cuentaFinal;
  }

  /** Si el calendario se aleja sin haberse contado, vuelve a verse completo. */
  function desarmar() {
    if (estado !== 'armado') return;
    limpiar();
    estado = 'reposo';
  }

  /** Cierra el momento: estado final y nada más que observar. Solo ocurre una vez. */
  function terminar() {
    if (estado === 'hecho') return;
    window.clearTimeout(espera);
    limpiar();
    estado = 'hecho';
    if (cerca) cerca.disconnect();
    if (dentro) dentro.disconnect();
    movimientoReducido.removeEventListener('change', alCambiarMovimiento);
  }

  /** Si la persona pide menos movimiento a mitad de camino, el calendario queda terminado de inmediato. */
  function alCambiarMovimiento(consulta) {
    if (consulta.matches) terminar();
  }

  /** Cuenta los días en orden con un solo reloj, para que las celdas y el contador no se separen. */
  function contar() {
    if (estado !== 'armado') return;
    estado = 'contando';
    var inicio = null;
    var siguiente = 0;

    function cuadro(ahora) {
      if (estado !== 'contando') return;
      if (inicio === null) inicio = ahora;
      while (siguiente < pasos.length && pasos[siguiente].momento <= ahora - inicio) {
        var paso = pasos[siguiente++];
        paso.dia.classList.add('defender-contado');
        if (paso.cuenta !== null) {
          cuenta.textContent = String(paso.cuenta);
          plazo.classList.add('defender-contando');
        }
      }
      if (siguiente < pasos.length) window.requestAnimationFrame(cuadro);
      else window.setTimeout(terminar, ASIENTO);
    }

    window.requestAnimationFrame(cuadro);
  }

  // Se arma cuando el calendario está por entrar en pantalla (o ya está en ella al cargar), no antes.
  cerca = new IntersectionObserver(
    function (entradas) {
      var entrada = entradas[entradas.length - 1];
      if (entrada.isIntersecting) armar();
      else desarmar();
    },
    { rootMargin: '60% 0px 60% 0px' },
  );

  /** Arma, si hace falta, y cuenta. */
  function empezar() {
    armar();
    contar();
  }

  // Se cuenta cuando el calendario se ve casi entero: la fila completa en escritorio o, en el teléfono, donde es
  // más alto, cuando ya ocupa un cuarto de la ventana. Si solo asoma y la persona se queda ahí, se cuenta igual
  // tras una espera corta, para que nunca quede a la vista un calendario sin contar.
  dentro = new IntersectionObserver(
    function (entradas) {
      var entrada = entradas[entradas.length - 1];
      if (estado === 'contando' || estado === 'hecho') return;
      window.clearTimeout(espera);
      if (!entrada.isIntersecting) return;
      var altoVentana = entrada.rootBounds ? entrada.rootBounds.height : window.innerHeight;
      var suficiente = Math.min(entrada.boundingClientRect.height * 0.88, altoVentana * 0.25);
      if (entrada.intersectionRect.height >= suficiente) empezar();
      else espera = window.setTimeout(empezar, ESPERA_A_MEDIAS);
    },
    { rootMargin: '0px 0px -4% 0px', threshold: [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1] },
  );

  // Si al cargar el calendario ya está a la vista, se arma antes del primer cuadro para que no parpadee completo.
  var caja = calendario.getBoundingClientRect();
  if (caja.bottom > 0 && caja.top < window.innerHeight) armar();

  movimientoReducido.addEventListener('change', alCambiarMovimiento);
  cerca.observe(calendario);
  dentro.observe(calendario);
})();
