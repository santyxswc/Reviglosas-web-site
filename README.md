# Sitio público de ReviGlosas

Página de una sola pantalla larga que ofrece ReviGlosas a las IPS: qué hace, cómo se ve y cómo se empieza (el estudio retrospectivo). Es HTML, CSS y JavaScript sin dependencias ni servicios externos: se abre con doble clic sobre `index.html` y se publica copiando la carpeta a cualquier servidor de archivos estáticos.

Este repositorio es independiente del repositorio del producto. De allá vienen tres copias, que se actualizan a mano cuando cambian: los tokens y los componentes del prototipo aprobado (`estilos/tokens.css` y `estilos/producto.css`) y el catálogo de festivos (`herramientas/datos/festivos-colombia.csv`).

```bash
node herramientas/armar.cjs           # vuelve a armar index.html a partir de las partes
node herramientas/generar-heroe.cjs   # regenera el héroe (cuentas y plazos); después se arma de nuevo
```

`index.html` es un archivo generado: no se edita a mano. Se edita la parte de la sección y se vuelve a armar. Los guiones solo necesitan Node.

## Estructura

| Ruta | Qué contiene |
|---|---|
| `index.html` | La página armada. Es lo único que se publica junto con `estilos/`, `js/`, `fuentes/` y `favicon.svg`. |
| `_partes/` | Una parte por sección (`<id>.html`), más `_cabeza.html` (cabecera y barra de navegación) y `_pie.html` (cierre y pie). |
| `estilos/tokens.css` | Fuentes, tokens del producto (copiados del prototipo aprobado) y tokens propios del sitio (`--s-*`). |
| `estilos/base.css` | Reinicio, tipografía, botones, barra de navegación y las piezas comunes: `.s-hecho`, `.s-llamada`, `.s-fuente`, `.s-hoja`. |
| `estilos/producto.css` | La hoja de componentes del prototipo aprobado del producto (`docs/diseno/prototipos/c-mezcla/componentes.css` en su repositorio), anidada bajo `.rg-ui`. No se edita aquí. |
| `estilos/secciones/` | Una hoja por sección, con el mismo `id` que su parte. |
| `js/` | `sitio.js` (menú y sección activa) y un guion por sección que lo necesita: `heroe`, `problema`, `defender`, `seguridad`, `estudio`. |
| `fuentes/` | IBM Plex Sans (variable, con eje de ancho) e IBM Plex Mono, con su licencia. |
| `herramientas/` | Los dos guiones de Node que arman la página y `datos/festivos-colombia.csv`. No se publican. |

El orden de las secciones está en `herramientas/armar.cjs`: `heroe`, `problema`, `prevenir`, `momentos`, `defender`, `respuesta`, `aprender`, `seguridad`, `empezar`, `estudio` y el cierre. Para añadir una sección: su parte en `_partes/`, su hoja en `estilos/secciones/`, su `id` en `ORDEN` y, si tiene comportamiento, su guion en `js/`.

## Reglas de esta página

- **Las pantallas del producto son el producto.** Cada viñeta usa el marcado y los estilos del prototipo aprobado dentro de `.rg-ui`, a tamaño real y con datos sintéticos. Las viñetas estáticas van dentro de `[inert]` con un `aria-label` que las describe; la del héroe es interactiva.
- **Solo datos sintéticos.** Facturas `SINT…`, entidades `SIN00x`, personas inventadas. Ningún nombre de cliente, de entidad real ni de paciente.
- **Ningún plazo se calcula en el navegador.** Los plazos del héroe los calcula `generar-heroe.cjs` con el catálogo de festivos y quedan escritos como datos; el calendario de «defender» es un ejemplo fijo, comprobado contra el mismo catálogo. La página solo dibuja.
- **El catálogo de festivos es una copia** del que usa el producto (`plataforma/compartido/dominio/src/test/resources/calendario/festivos-colombia.csv` en su repositorio). Cuando allá se agrega un año, se copia aquí tal cual.
- **Cada afirmación lleva su fuente** (`.s-hecho` con `.s-fuente` al margen) y solo se afirma lo que el proyecto respalda: nada de porcentajes de resultado, certificaciones ni clientes.
- **Valor en riesgo y valor dejado de cobrar nunca se suman:** en «momentos» aparecen por separado.
- **Identidad:** la del producto (su dirección visual aprobada). Una familia tipográfica, un solo azul, y rojo, ámbar y verde únicamente como estado.
- **Movimiento:** una entrada al cargar (héroe) y dos momentos (el párrafo de «problema» y el calendario de «defender»). El diagrama de «seguridad» tiene un pulso que recorre las flechas dos veces, solo mientras está a la vista. Nada más entra al desplazarse. Con movimiento reducido o sin JavaScript todo queda en su estado final.
- **Documentación:** todo archivo empieza con el encabezado `@file`, `@brief` y `@author`, como en el producto.

## El formulario

No hay servidor. «Enviar la solicitud» arma un correo (`mailto:`) con lo escrito y lo abre en el programa de correo de la persona; desde la página no se envía ni se guarda nada. La página no puede saber si ese programa se abrió, así que el aviso no lo afirma: pide revisar el correo y, si no se abrió ninguno, ofrece «Copiar la solicitud» y muestra la dirección. La dirección de destino está en `_partes/estudio.html` (`action` y `data-correo`); los avisos la toman de ahí. Antes de publicar conviene poner una dirección del proyecto y cambiar el `mailto:` por un servicio de formularios o por un punto del núcleo.

## Verificación

Se revisó en local con Playwright y axe (los guiones de prueba no están en este repositorio): capturas de 320 a 1920 px, sin errores de consola ni desbordes horizontales; axe (WCAG 2.2 AA) sin infracciones a 1440 y 390 px; contraste de los textos; bandeja del héroe con clic y teclado; menú del teléfono; formulario (errores, aviso y copia de la solicitud); versión sin JavaScript y con movimiento reducido. Solo se probó en Chromium.
