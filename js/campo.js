/*
 * @file campo.js
 * @brief El campo de partículas del sitio: un lienzo fijo detrás del contenido con unas dos mil quinientas marcas
 * pequeñas (el rombo, el triángulo y el círculo del semáforo del producto, cada una con su color) que forman una
 * figura distinta según la sección que se lee: las tres marcas como sólidos anidados en el héroe, un caudal que se va
 * adelgazando en «problema», una esfera en «seguridad», un remolino en el cierre y polvo en reposo en las demás.
 * Al cambiar de sección las partículas viajan de una figura a la otra. Es decoración: no lleva información, no
 * recibe el puntero y queda oculto para los lectores de pantalla. Con movimiento reducido se dibuja quieto; sin
 * JavaScript no existe y la página se lee igual sobre negro.
 * @author Santiago Caicedo
 */
(function () {
  'use strict';

  var lienzo = document.createElement('canvas');
  var ctx = lienzo.getContext ? lienzo.getContext('2d') : null;
  if (!ctx || !window.requestAnimationFrame) return;

  lienzo.className = 's-campo';
  lienzo.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(lienzo, document.body.firstChild);

  var quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var angosto = window.innerWidth < 900;
  var N = angosto ? 1100 : 2600;
  var FOCAL = 3.4;

  /* Grupo de cada partícula: 0 rombo rojo, 1 triángulo ámbar, 2 círculo verde, 3 triángulo violeta, 4 punto claro. */
  var COLORES = ['#ff5a52', '#ffb829', '#34d399', '#8052ff', '#e9e9f2'];
  var REPARTO = [0.27, 0.27, 0.27, 0.11, 0.08];

  /* Qué figura corresponde a cada sección; las que no aparecen aquí dejan el polvo en reposo. */
  var FIGURA_DE = { heroe: 'marca', problema: 'caudal', seguridad: 'esfera', cierre: 'remolino' };

  /* Azar con semilla: la composición es la misma en cada visita. */
  var semilla = 20261205;
  function azar() {
    semilla |= 0;
    semilla = (semilla + 0x6d2b79f5) | 0;
    var t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function campana() {
    return (azar() + azar() + azar() + azar() - 2) / 2;
  }

  // ───────────────────────── Partículas ─────────────────────────

  var grupo = new Uint8Array(N);
  var talla = new Float32Array(N);
  var fase = new Float32Array(N);
  var giro = new Float32Array(N * 2); // coseno y seno de la orientación propia de cada marca
  var demora = new Float32Array(N);
  var dura = new Float32Array(N);
  var arco = new Float32Array(N);
  var px = new Float32Array(N);
  var py = new Float32Array(N);
  var pe = new Float32Array(N); // escala de perspectiva: tamaño y brillo
  var ox = new Float32Array(N); // de dónde sale cada partícula cuando cambia la figura
  var oy = new Float32Array(N);
  var oe = new Float32Array(N);
  var porGrupo = [[], [], [], [], []];

  (function repartir() {
    var limites = [];
    var suma = 0;
    REPARTO.forEach(function (parte) {
      suma += parte;
      limites.push(suma);
    });
    for (var i = 0; i < N; i++) {
      var r = azar();
      var g = 0;
      while (g < 4 && r > limites[g]) g++;
      grupo[i] = g;
      porGrupo[g].push(i);
      talla[i] = g === 4 ? 0.7 + azar() * 0.7 : 1.5 + azar() * 2.3;
      fase[i] = azar() * Math.PI * 2;
      var a = azar() * Math.PI * 2;
      giro[i * 2] = Math.cos(a);
      giro[i * 2 + 1] = Math.sin(a);
      demora[i] = azar() * 0.55;
      dura[i] = 1.1 + azar() * 1.1;
      arco[i] = campana() * 0.9;
    }
  })();

  // ───────────────────────── Figuras ─────────────────────────

  /* Punto sobre el contorno (con algo de grosor) o dentro de un polígono regular de n lados y radio r. */
  function enPoligono(n, r, inicio, borde) {
    var k = Math.floor(azar() * n);
    var a1 = inicio + (k * Math.PI * 2) / n;
    var a2 = inicio + ((k + 1) * Math.PI * 2) / n;
    var x1 = Math.cos(a1) * r;
    var y1 = Math.sin(a1) * r;
    var x2 = Math.cos(a2) * r;
    var y2 = Math.sin(a2) * r;
    var t = azar();
    var x = x1 + (x2 - x1) * t;
    var y = y1 + (y2 - y1) * t;
    // Hacia el centro: casi nada en el contorno, cualquier distancia en el relleno.
    var hacia = borde ? Math.abs(campana()) * 0.09 : Math.sqrt(azar());
    return [x * (1 - hacia), y * (1 - hacia)];
  }

  function enCirculo(r, borde) {
    var a = azar() * Math.PI * 2;
    var d = borde ? r * (1 - Math.abs(campana()) * 0.09) : r * Math.sqrt(azar());
    return [Math.cos(a) * d, Math.sin(a) * d];
  }

  /* Punto sobre una arista (casi siempre) o una cara de un sólido dado por sus vértices, aristas y caras. */
  function enSolido(vertices, aristas, caras) {
    var p;
    var q;
    var t;
    if (azar() < 0.74) {
      var arista = aristas[Math.floor(azar() * aristas.length)];
      p = vertices[arista[0]];
      q = vertices[arista[1]];
      t = azar();
      return [p[0] + (q[0] - p[0]) * t + campana() * 0.016, p[1] + (q[1] - p[1]) * t + campana() * 0.016, p[2] + (q[2] - p[2]) * t + campana() * 0.016];
    }
    var cara = caras[Math.floor(azar() * caras.length)];
    var u = azar();
    var v = azar();
    if (u + v > 1) {
      u = 1 - u;
      v = 1 - v;
    }
    p = vertices[cara[0]];
    q = vertices[cara[1]];
    var r = vertices[cara[2]];
    return [p[0] + (q[0] - p[0]) * u + (r[0] - p[0]) * v, p[1] + (q[1] - p[1]) * u + (r[1] - p[1]) * v, p[2] + (q[2] - p[2]) * u + (r[2] - p[2]) * v];
  }

  var R8 = 1.28; // octaedro: de frente es un rombo
  var OCTA = {
    v: [[R8, 0, 0], [-R8, 0, 0], [0, R8, 0], [0, -R8, 0], [0, 0, R8], [0, 0, -R8]],
    a: [[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 4], [2, 5], [3, 4], [3, 5]],
    c: [[0, 2, 4], [0, 2, 5], [0, 3, 4], [0, 3, 5], [1, 2, 4], [1, 2, 5], [1, 3, 4], [1, 3, 5]],
  };
  var R4 = 0.9; // tetraedro con la punta arriba: de frente es un triángulo
  var B4 = (R4 * Math.sqrt(8)) / 3;
  var TETRA = {
    v: [[0, -R4, 0], [B4 * 0.866, R4 / 3, B4 * 0.5], [-B4 * 0.866, R4 / 3, B4 * 0.5], [0, R4 / 3, -B4]],
    a: [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 1]],
    c: [[0, 1, 2], [0, 2, 3], [0, 3, 1], [1, 2, 3]],
  };

  /* Las tres marcas del semáforo como sólidos, una dentro de otra: el octaedro rojo (de frente, un rombo), el
     tetraedro ámbar (un triángulo) y la esfera verde (un círculo). Una órbita violeta las rodea y el polvo claro
     llena el aire. Las partículas se agolpan en las aristas: al girar se lee el volumen. */
  function marca(i, g) {
    if (g === 0) return enSolido(OCTA.v, OCTA.a, OCTA.c);
    if (g === 1) {
      var p = enSolido(TETRA.v, TETRA.a, TETRA.c);
      return [p[0], p[1] + 0.12, p[2]];
    }
    var u;
    var w;
    var s;
    if (g === 2) {
      u = azar() * 2 - 1;
      w = azar() * Math.PI * 2;
      s = Math.sqrt(1 - u * u) * 0.34;
      return [s * Math.cos(w), u * 0.34 + 0.08, s * Math.sin(w)];
    }
    if (g === 3) {
      var a = azar() * Math.PI * 2;
      var r = 1.6 + campana() * 0.04;
      return [Math.cos(a) * r, Math.sin(a) * 0.3 + campana() * 0.02, Math.sin(a) * r];
    }
    var d = 2 * Math.cbrt(azar());
    u = azar() * 2 - 1;
    w = azar() * Math.PI * 2;
    s = Math.sqrt(1 - u * u);
    return [d * s * Math.cos(w), d * u, d * s * Math.sin(w)];
  }

  /* El caudal: sale ancho por la izquierda y llega delgado a la derecha; por el camino se le caen partículas. */
  function caudal() {
    var u = azar();
    var x = -1.9 + 3.8 * u;
    var ancho = 0.24 * (1 - 0.8 * u);
    var y = 0.2 * Math.sin(u * Math.PI * 2.1) + campana() * ancho;
    if (azar() < 0.5 * Math.pow(u, 1.15)) {
      // La que se queda en el camino cae y se dispersa.
      y += 0.15 + azar() * 0.7;
      x += campana() * 0.25;
    }
    return [x, y, campana() * 0.3];
  }

  /* Una base por IPS: una esfera cerrada con un núcleo claro adentro. */
  function esfera(i, g, n) {
    if (g === 4) {
      var c = 0.24 * Math.cbrt(azar());
      var cu = azar() * 2 - 1;
      var cw = azar() * Math.PI * 2;
      var cs = Math.sqrt(1 - cu * cu);
      return [c * cs * Math.cos(cw), c * cu, c * cs * Math.sin(cw)];
    }
    var y = 1 - ((i + 0.5) / n) * 2;
    var r = Math.sqrt(1 - y * y);
    var a = i * 2.399963229728653;
    var radio = 1 + campana() * 0.015;
    return [Math.cos(a) * r * radio, y * radio, Math.sin(a) * r * radio];
  }

  /* El cierre: todo converge en un remolino de tres brazos. */
  function remolino() {
    var r = 0.04 + 1.7 * Math.pow(azar(), 1.2);
    var brazo = Math.floor(azar() * 3);
    var a = (brazo * Math.PI * 2) / 3 + r * 2.7 + campana() * 0.62;
    return [Math.cos(a) * r, campana() * 0.09 * (1.9 - r), Math.sin(a) * r];
  }

  /* Polvo en reposo: un tercio queda a la vista, repartido por toda la ventana; el resto sale del cuadro. */
  function polvo() {
    if (azar() < 0.3) return [(azar() * 2 - 1) * 1.25, (azar() * 2 - 1) * 1.1, azar() * 2 - 1];
    var lado = azar() < 0.5 ? -1 : 1;
    return [lado * (1.9 + azar() * 0.9), (azar() * 2 - 1) * 1.6, azar() * 2 - 1];
  }

  function construir(funcion) {
    var puntos = new Float32Array(N * 3);
    for (var i = 0; i < N; i++) {
      var p = funcion(i, grupo[i], N);
      puntos[i * 3] = p[0];
      puntos[i * 3 + 1] = p[1];
      puntos[i * 3 + 2] = p[2];
    }
    return puntos;
  }

  /* Cada figura: sus puntos, cómo gira con el tiempo (t, en segundos), dónde se ancla en la ventana y cuánto brilla. */
  var FIGURAS = {
    marca: {
      puntos: construir(marca),
      giroY: function (t) { return 0.5 + t * 0.2; },
      giroX: function (t) { return 0.24 + 0.06 * Math.sin(t * 0.23); },
      ancla: function (w, h) {
        return angosto ? { x: w * 0.8, y: h * 0.23, e: w * 0.26, a: 0.42 } : { x: w * 0.765, y: h * 0.5, e: Math.min(w * 0.165, h * 0.29), a: 1 };
      },
    },
    caudal: {
      puntos: construir(caudal),
      giroY: function (t) { return 0.12 * Math.sin(t * 0.2); },
      giroX: function () { return 0.1; },
      ancla: function (w, h) {
        return angosto ? { x: w * 0.5, y: h * 0.86, e: w * 0.5, a: 0.34 } : { x: w * 0.5, y: h * 0.86, e: w * 0.29, a: 0.55 };
      },
    },
    esfera: {
      puntos: construir(esfera),
      giroY: function (t) { return t * 0.16; },
      giroX: function () { return 0.38; },
      ancla: function (w, h) {
        return angosto ? { x: w * 0.95, y: h * 0.4, e: w * 0.5, a: 0.26 } : { x: w * 0.95, y: h * 0.42, e: Math.min(w, h) * 0.4, a: 0.42 };
      },
    },
    remolino: {
      puntos: construir(remolino),
      giroY: function (t) { return t * 0.11; },
      giroX: function () { return 0.98; },
      ancla: function (w, h) {
        return angosto ? { x: w * 0.5, y: h * 0.5, e: w * 0.6, a: 0.42 } : { x: w * 0.62, y: h * 0.56, e: Math.min(w * 0.3, h * 0.5), a: 0.72 };
      },
    },
    polvo: {
      puntos: construir(polvo),
      giroY: function (t) { return 0.1 * Math.sin(t * 0.08); },
      giroX: function () { return 0; },
      ancla: function (w, h) {
        return { x: w * 0.5, y: h * 0.5, e: Math.max(w, h) * 0.5, a: angosto ? 0.36 : 0.46 };
      },
    },
  };

  // ───────────────────────── Marcas grandes a la deriva ─────────────────────────

  var DERIVA = [];
  (function sembrar() {
    var cuantas = angosto ? 5 : 10;
    for (var i = 0; i < cuantas; i++) {
      DERIVA.push({
        x: azar(),
        y: azar(),
        talla: 9 + azar() * 17,
        tipo: i % 3,
        color: COLORES[[3, 1, 2, 0, 3][i % 5]],
        vuelta: (azar() - 0.5) * 0.5,
        fase: azar() * Math.PI * 2,
        fondo: 0.25 + azar() * 0.6, // cuánto se mueve con el desplazamiento
      });
    }
  })();

  // ───────────────────────── Estado ─────────────────────────

  var ancho = 0;
  var alto = 0;
  var densidad = 1;
  var actual = 'polvo';
  var mezcla = 1; // 0 al cambiar de figura; avanza en segundos
  var brillo = 0;
  var brilloMeta = 0;
  var levante = 0; // cuánto ha subido la sección activa: la figura sube un poco con ella
  var punteroX = 0;
  var punteroY = 0;
  var miraX = 0;
  var miraY = 0;
  var secciones = [];
  var pendiente = false;
  var antes = 0;
  var reloj = 0;
  var listo = false;

  function medir() {
    angosto = window.innerWidth < 900;
    densidad = Math.min(window.devicePixelRatio || 1, angosto ? 1.5 : 1.75);
    ancho = window.innerWidth;
    alto = window.innerHeight;
    lienzo.width = Math.round(ancho * densidad);
    lienzo.height = Math.round(alto * densidad);
    ctx.setTransform(densidad, 0, 0, densidad, 0, 0);
  }

  /* La sección que cruza el centro de la ventana decide la figura. El héroe suelta la suya cuando sube su bandeja. */
  function leerSeccion() {
    pendiente = false;
    var centro = alto * 0.5;
    var figura = 'polvo';
    var sube = 0;
    for (var i = 0; i < secciones.length; i++) {
      var caja = secciones[i].getBoundingClientRect();
      if (caja.top <= centro && caja.bottom > centro) {
        figura = FIGURA_DE[secciones[i].id] || 'polvo';
        sube = Math.max(0, -caja.top) / alto;
        if (secciones[i].id === 'heroe' && sube > 0.55) figura = 'polvo';
        break;
      }
    }
    levante = Math.min(sube, 1.2);
    if (figura !== actual) cambiar(figura);
  }

  function cambiar(figura) {
    for (var i = 0; i < N; i++) {
      ox[i] = px[i];
      oy[i] = py[i];
      oe[i] = pe[i];
    }
    actual = figura;
    mezcla = listo && !quieto ? 0 : 10;
  }

  function suave(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  // ───────────────────────── Cuadro ─────────────────────────

  function calcular(t, dt) {
    var figura = FIGURAS[actual];
    var puntos = figura.puntos;
    var ancla = figura.ancla(ancho, alto);
    miraX += (punteroX - miraX) * Math.min(1, dt * 2.5);
    miraY += (punteroY - miraY) * Math.min(1, dt * 2.5);
    var a = figura.giroY(t) + miraX * 0.22;
    var b = figura.giroX(t) + miraY * 0.12;
    var ca = Math.cos(a);
    var sa = Math.sin(a);
    var cb = Math.cos(b);
    var sb = Math.sin(b);
    var cx = ancla.x;
    var cy = ancla.y - levante * alto * 0.32;
    var e = ancla.e;
    var enViaje = mezcla < 2.4;
    brilloMeta = ancla.a;

    for (var i = 0; i < N; i++) {
      var j = i * 3;
      var f = fase[i];
      var x = puntos[j] + Math.sin(t * 0.45 + f) * 0.014;
      var y = puntos[j + 1] + Math.cos(t * 0.37 + f * 1.7) * 0.014;
      var z = puntos[j + 2];
      var x1 = x * ca + z * sa;
      var z1 = -x * sa + z * ca;
      var y1 = y * cb - z1 * sb;
      var z2 = y * sb + z1 * cb;
      var p = FOCAL / (FOCAL + z2);
      var tx = cx + x1 * e * p;
      var ty = cy + y1 * e * p;

      if (enViaje) {
        var m = (mezcla - demora[i]) / dura[i];
        if (m < 1) {
          var k = m <= 0 ? 0 : suave(m);
          var dx = tx - ox[i];
          var dy = ty - oy[i];
          // El viaje no es recto: cada partícula describe su propio arco.
          var curva = Math.sin(k * Math.PI) * arco[i] * 0.22;
          tx = ox[i] + dx * k - dy * curva;
          ty = oy[i] + dy * k + dx * curva;
          p = oe[i] + (p - oe[i]) * k;
        }
      }
      px[i] = tx;
      py[i] = ty;
      pe[i] = p;
    }
  }

  function trazar(i, s) {
    var x = px[i];
    var y = py[i];
    var g = grupo[i];
    if (g === 2) {
      ctx.moveTo(x + s, y);
      ctx.arc(x, y, s, 0, 6.2832);
      return;
    }
    var c = giro[i * 2] * s;
    var n = giro[i * 2 + 1] * s;
    if (g === 0) {
      ctx.moveTo(x + c, y + n);
      ctx.lineTo(x - n, y + c);
      ctx.lineTo(x - c, y - n);
      ctx.lineTo(x + n, y - c);
      ctx.closePath();
      return;
    }
    // Triángulo: tres vértices a 120 grados.
    ctx.moveTo(x + c, y + n);
    ctx.lineTo(x - 0.5 * c - 0.866 * n, y - 0.5 * n + 0.866 * c);
    ctx.lineTo(x - 0.5 * c + 0.866 * n, y - 0.5 * n - 0.866 * c);
    ctx.closePath();
  }

  function dibujar(t) {
    ctx.clearRect(0, 0, ancho, alto);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = 1;
    var margen = 12;

    // Dos pasadas por color: las de atrás, tenues; las de adelante, con todo el brillo.
    for (var g = 0; g < 5; g++) {
      var lista = porGrupo[g];
      for (var capa = 0; capa < 2; capa++) {
        ctx.globalAlpha = brillo * (capa ? 1 : 0.42);
        ctx.beginPath();
        for (var k = 0; k < lista.length; k++) {
          var i = lista[k];
          var p = pe[i];
          if (p >= 1 !== (capa === 1)) continue;
          var x = px[i];
          var y = py[i];
          if (x < -margen || x > ancho + margen || y < -margen || y > alto + margen) continue;
          var s = talla[i] * p;
          if (g === 4) ctx.rect(x - s * 0.5, y - s * 0.5, s, s);
          else trazar(i, s);
        }
        if (g === 4) {
          ctx.fillStyle = COLORES[g];
          ctx.fill();
        } else {
          ctx.strokeStyle = COLORES[g];
          ctx.stroke();
        }
      }
    }

    // Las marcas grandes: pocas, de contorno, a la deriva; se mueven menos que la página al desplazarse.
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.5;
    var bajada = window.scrollY || 0;
    for (var d = 0; d < DERIVA.length; d++) {
      var m = DERIVA[d];
      var largo = alto + 160;
      var mx = m.x * ancho + Math.sin(t * 0.11 + m.fase) * 26;
      var my = ((((m.y * largo - bajada * m.fondo * 0.35 + Math.cos(t * 0.09 + m.fase) * 20) % largo) + largo) % largo) - 80;
      var vuelta = m.fase + t * m.vuelta * 0.4;
      var c = Math.cos(vuelta) * m.talla;
      var n = Math.sin(vuelta) * m.talla;
      ctx.strokeStyle = m.color;
      ctx.beginPath();
      if (m.tipo === 2) {
        ctx.arc(mx, my, m.talla * 0.8, 0, 6.2832);
      } else if (m.tipo === 0) {
        ctx.moveTo(mx + c, my + n);
        ctx.lineTo(mx - n, my + c);
        ctx.lineTo(mx - c, my - n);
        ctx.lineTo(mx + n, my - c);
        ctx.closePath();
      } else {
        ctx.moveTo(mx + c, my + n);
        ctx.lineTo(mx - 0.5 * c - 0.866 * n, my - 0.5 * n + 0.866 * c);
        ctx.lineTo(mx - 0.5 * c + 0.866 * n, my - 0.5 * n - 0.866 * c);
        ctx.closePath();
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function cuadro(ahora) {
    var dt = Math.min(0.05, (ahora - antes) / 1000 || 0.016);
    antes = ahora;
    reloj += dt;
    mezcla += dt;
    calcular(reloj, dt);
    brillo += (brilloMeta - brillo) * Math.min(1, dt * 2.4);
    dibujar(reloj);
    if (!document.hidden) window.requestAnimationFrame(cuadro);
  }

  /* Con movimiento reducido no hay bucle: se dibuja la figura de la sección, quieta, cada vez que cambia. */
  function cuadroQuieto() {
    mezcla = 10;
    calcular(0, 1);
    brillo = brilloMeta;
    dibujar(0);
  }

  // ───────────────────────── Arranque ─────────────────────────

  function alDesplazar() {
    if (pendiente) return;
    pendiente = true;
    window.requestAnimationFrame(function () {
      var previa = actual;
      leerSeccion();
      if (quieto && (previa !== actual || true)) cuadroQuieto();
    });
  }

  secciones = Array.prototype.slice.call(document.querySelectorAll('main > section, body > footer'));
  medir();
  leerSeccion();

  // Antes del primer cuadro, todo está en su figura pero disperso: la entrada es el polvo que se reúne.
  calcular(0, 1);
  if (!quieto) {
    for (var i = 0; i < N; i++) {
      var lejos = 0.6 + azar() * 1.6;
      ox[i] = ancho * 0.5 + (px[i] - ancho * 0.5) * (1 + lejos) + campana() * ancho * 0.5;
      oy[i] = alto * 0.5 + (py[i] - alto * 0.5) * (1 + lejos) + campana() * alto * 0.5;
      oe[i] = 0.4;
    }
    mezcla = -0.15;
  }
  listo = true;

  window.addEventListener('scroll', alDesplazar, { passive: true });
  window.addEventListener('resize', function () {
    medir();
    leerSeccion();
    if (quieto) cuadroQuieto();
  });

  if (quieto) {
    cuadroQuieto();
    return;
  }

  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    window.addEventListener(
      'pointermove',
      function (evento) {
        punteroX = evento.clientX / ancho - 0.5;
        punteroY = evento.clientY / alto - 0.5;
      },
      { passive: true },
    );
  }

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) {
      antes = performance.now();
      window.requestAnimationFrame(cuadro);
    }
  });

  antes = performance.now();
  window.requestAnimationFrame(cuadro);
})();
