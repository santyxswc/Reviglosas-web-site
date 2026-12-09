/*
 * @file bandeja.js
 * @brief Bandeja interactiva de la sección «bandeja»: al elegir una cuenta (clic, Enter, J/K o flechas), la vista previa muestra
 * su sello, sus datos, su plazo en días hábiles y sus observaciones. Solo dibuja los datos sintéticos del bloque
 * #bandeja-datos, que traen los plazos ya calculados; aquí no hay lógica de calendario. El cambio es instantáneo.
 * También da la señal de la entrada de la bandeja cuando llega a la pantalla.
 * @author Santiago Caicedo
 */
(function () {
  'use strict';

  var seccion = document.getElementById('bandeja');
  var bloque = document.getElementById('bandeja-datos');
  if (!seccion || !bloque) return;

  var cuentas;
  try {
    cuentas = JSON.parse(bloque.textContent);
  } catch (error) {
    return;
  }

  var porId = {};
  cuentas.forEach(function (cuenta) {
    porId[cuenta.id] = cuenta;
  });

  var cuerpo = seccion.querySelector('.bandeja-tabla tbody');
  var vista = seccion.querySelector('.bandeja-vista');
  if (!cuerpo || !vista) return;

  /** Devuelve el elemento de la vista previa marcado con data-bandeja="nombre". */
  function parte(nombre) {
    return vista.querySelector('[data-bandeja="' + nombre + '"]');
  }

  /** Crea un elemento con su clase y, si se da, su texto. */
  function crear(etiqueta, clase, texto) {
    var elemento = document.createElement(etiqueta);
    if (clase) elemento.className = clase;
    if (texto !== undefined) elemento.textContent = texto;
    return elemento;
  }

  var CLASE_DIA = { U: 'dia usado', H: 'dia hoy', Q: 'dia queda', R: 'dia', V: 'dia vence', F: 'dia festivo' };

  /** Dibuja la regla de días hábiles a partir de las semanas ya calculadas. */
  function dibujarRegla(lista, plazo) {
    var numero = 0;
    var primero = true;
    lista.textContent = '';
    plazo.semanas.forEach(function (semana) {
      var item = crear('span', 'semana');
      if (semana.n) item.style.setProperty('--n', String(semana.n));
      semana.d.split('').forEach(function (letra) {
        var dia = crear('span', CLASE_DIA[letra]);
        if (letra !== 'F') {
          numero += 1;
          if (plazo.avisos.indexOf(numero) !== -1) dia.classList.add('con-aviso');
          if (primero) {
            dia.appendChild(crear('span', 'rotulo izq', plazo.inicio));
            primero = false;
          } else if (letra === 'H') {
            dia.appendChild(crear('span', 'rotulo', 'hoy'));
          }
        }
        item.appendChild(dia);
      });
      lista.appendChild(item);
    });
    lista.setAttribute('aria-label', plazo.etiqueta);
  }

  /** Dibuja las observaciones breves de la cuenta. */
  function dibujarObservaciones(lista, observaciones) {
    lista.textContent = '';
    lista.hidden = observaciones.length === 0;
    observaciones.forEach(function (observacion, indice) {
      var item = crear('li');
      var numero = crear('span', 'numero', String(indice + 1));
      numero.setAttribute('aria-hidden', 'true');
      var texto = crear('span', 'texto', observacion.texto);
      if (observacion.codigo) {
        texto.appendChild(document.createTextNode(' '));
        texto.appendChild(crear('code', '', observacion.codigo));
      }
      var meta = crear('span', 'meta');
      meta.appendChild(crear('code', '', observacion.regla));
      meta.appendChild(document.createTextNode(' · ' + observacion.meta));
      item.appendChild(numero);
      item.appendChild(texto);
      item.appendChild(crear('span', 'cifra', observacion.cifra));
      item.appendChild(meta);
      lista.appendChild(item);
    });
  }

  /** Muestra una cuenta en la vista previa y la marca como activa en la tabla. */
  function mostrar(id) {
    var cuenta = porId[id];
    if (!cuenta) return;
    seccion.setAttribute('data-usado', '');

    Array.prototype.forEach.call(cuerpo.rows, function (fila) {
      var activa = fila.getAttribute('data-cuenta') === id;
      fila.classList.toggle('activa', activa);
      var boton = fila.querySelector('.bandeja-abrir');
      if (boton) boton.setAttribute('aria-pressed', String(activa));
    });

    parte('tipo').textContent = 'Cuenta por radicar ante ' + cuenta.erp;
    parte('factura').textContent = 'Factura ' + cuenta.id;

    var sello = parte('sello');
    sello.className = 'sello ' + cuenta.tinta + ' compacto';
    sello.textContent = '';
    sello.appendChild(crear('span', 'sem sem-' + cuenta.sem, cuenta.palabra));
    sello.appendChild(crear('strong', '', cuenta.sello[0]));
    sello.appendChild(crear('span', '', cuenta.sello[1]));

    parte('valor').textContent = cuenta.valor;
    parte('contrato').textContent = cuenta.contrato;
    parte('muv').textContent = cuenta.muv;

    var plazo = parte('plazo');
    plazo.className = 'plazo-texto' + (cuenta.plazo.urgente ? ' urgente' : '');
    plazo.textContent = '';
    plazo.appendChild(crear('strong', '', cuenta.plazo.titulo));
    plazo.appendChild(crear('span', '', cuenta.plazo.detalle));

    dibujarRegla(parte('regla'), cuenta.plazo);
    parte('obs-titulo').textContent = cuenta.obsTitulo;
    dibujarObservaciones(parte('obs'), cuenta.obs);
    parte('nota').textContent = cuenta.nota;
  }

  /** Pasa a la fila vecina (paso +1 o -1) y lleva el foco a su botón. */
  function mover(paso) {
    var filas = Array.prototype.slice.call(cuerpo.rows);
    var actual = filas.findIndex(function (fila) {
      return fila.classList.contains('activa');
    });
    var destino = filas[Math.min(filas.length - 1, Math.max(0, actual + paso))];
    if (!destino) return;
    mostrar(destino.getAttribute('data-cuenta'));
    var boton = destino.querySelector('.bandeja-abrir');
    if (boton) boton.focus({ preventScroll: true });
  }

  // La entrada de la bandeja ocurre una sola vez, cuando llega a la pantalla: se marca la sección (data-en-escena)
  // para que los semáforos se resuelvan y el sello se estampe. Al terminar se cierra (data-entrado) para que no
  // vuelva a correr si la tabla se oculta y reaparece (por ejemplo, al girar el teléfono).
  var marco = seccion.querySelector('.bandeja-marco');
  function cerrarEntrada() {
    seccion.setAttribute('data-entrado', '');
  }
  if (marco && 'IntersectionObserver' in window) {
    var alLlegar = new IntersectionObserver(
      function (entradas) {
        if (!entradas[0].isIntersecting) return;
        alLlegar.disconnect();
        seccion.setAttribute('data-en-escena', '');
        window.setTimeout(cerrarEntrada, 2400);
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.01 },
    );
    alLlegar.observe(marco);
  } else {
    cerrarEntrada();
  }

  cuerpo.addEventListener('click', function (evento) {
    var fila = evento.target.closest('tr[data-cuenta]');
    if (fila) mostrar(fila.getAttribute('data-cuenta'));
  });

  cuerpo.addEventListener('keydown', function (evento) {
    if (evento.altKey || evento.ctrlKey || evento.metaKey) return;
    var tecla = evento.key;
    if (tecla === 'ArrowDown' || tecla === 'j' || tecla === 'J') {
      evento.preventDefault();
      mover(1);
    } else if (tecla === 'ArrowUp' || tecla === 'k' || tecla === 'K') {
      evento.preventDefault();
      mover(-1);
    }
  });
})();
