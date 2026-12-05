# Sitio público de ReviGlosas

Página de una sola pantalla larga que ofrece ReviGlosas a las IPS: qué hace, cómo se ve y cómo se empieza (el estudio retrospectivo). Es negra de punta a punta, con un campo de partículas de fondo y las pantallas del producto flotando encima. Es HTML, CSS y JavaScript sin dependencias ni servicios externos: se abre con doble clic sobre `index.html` y se publica copiando la carpeta a cualquier servidor de archivos estáticos.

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
| `estilos/tokens.css` | Fuentes, tokens del producto (copiados del prototipo aprobado) y tokens propios del sitio (`--s-*`). Los tokens del producto se declaran dos veces: claros en `.rg-ui` (las viñetas) y oscuros en `body` (la página). |
| `estilos/base.css` | Reinicio, tipografía, botones, barra de navegación, las piezas comunes (`.s-rotulo`, `.s-hecho`, `.s-llamada`, `.s-fuente`, `.s-hoja`), el lienzo del campo y las entradas al desplazarse. |
| `estilos/producto.css` | La hoja de componentes del prototipo aprobado del producto (`docs/diseno/prototipos/c-mezcla/componentes.css` en su repositorio), anidada bajo `.rg-ui`. No se edita aquí. |
| `estilos/secciones/` | Una hoja por sección, con el mismo `id` que su parte. |
| `js/` | `sitio.js` (menú, barra, sección activa y entradas al desplazarse), `campo.js` (el campo de partículas) y un guion por sección que lo necesita: `heroe`, `problema`, `defender`, `seguridad`, `estudio`. |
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
- **Identidad:** la página es un escenario negro (`#000`) y sobre él solo hay tres colores propios: blanco para el texto, un violeta (`--s-iris`) que se usa únicamente en el botón principal, uno por pantalla, y un ámbar (`--s-azafran`) para los rótulos en mayúsculas. Los títulos van en peso 400, enormes y con el interletraje cerrado; la jerarquía la da el tamaño, no la negrita. Ninguna sección pinta fondo ni lleva tarjetas. Las viñetas son la excepción a propósito: conservan la interfaz clara del producto, tal como es, y flotan sobre el negro. Dentro de ellas rige la identidad del producto (un solo azul, y rojo, ámbar y verde únicamente como estado). La familia tipográfica sigue siendo IBM Plex.
- **El campo de partículas** (`js/campo.js`) es el fondo de toda la página: un lienzo fijo con unas 2.600 marcas (1.100 en teléfono) que son las del semáforo del producto, rombo, triángulo y círculo. Forman una figura según la sección: las tres marcas como sólidos anidados en el héroe, un caudal que se adelgaza en «problema», una esfera en «seguridad», un remolino en el cierre y polvo en reposo en las demás; al cambiar de sección viajan de una figura a otra. Es decoración: no lleva información, no recibe el puntero y está oculto para los lectores de pantalla. Para cambiar qué figura va en qué sección: `FIGURA_DE` y `FIGURAS` en ese archivo.
- **Movimiento:** al cargar, el título del héroe entra palabra por palabra y detrás suben el rótulo, la entrada y las acciones (solo CSS). Al desplazarse, los títulos entran palabra por palabra y los bloques y las hojas del producto suben al llegar a la pantalla (`sitio.js` los marca con `data-entra` y, al llegar, con `data-visto`); la bandeja del héroe llega inclinada y se endereza con el desplazamiento donde el navegador lo permite. Siguen los dos momentos propios (el párrafo de «problema» y el calendario de «defender») y el pulso del diagrama de «seguridad», dos veces y solo a la vista. Con movimiento reducido no entra nada y el campo se dibuja quieto; sin JavaScript no hay campo y todo el contenido está en su sitio.
- **Documentación:** todo archivo empieza con el encabezado `@file`, `@brief` y `@author`, como en el producto.

## El formulario

No hay servidor. «Enviar la solicitud» arma un correo (`mailto:`) con lo escrito y lo abre en el programa de correo de la persona; desde la página no se envía ni se guarda nada. La página no puede saber si ese programa se abrió, así que el aviso no lo afirma: pide revisar el correo y, si no se abrió ninguno, ofrece «Copiar la solicitud» y muestra la dirección. La dirección de destino está en `_partes/estudio.html` (`action` y `data-correo`); los avisos la toman de ahí. Antes de publicar conviene poner una dirección del proyecto y cambiar el `mailto:` por un servicio de formularios o por un punto del núcleo.

## Verificación

Se revisó en local con Playwright y axe (los guiones de prueba no están en este repositorio): capturas de 320 a 1920 px, sin errores de consola ni desbordes horizontales; axe (WCAG 2.2 AA) sin infracciones a 1440 y 390 px (el contraste del texto que queda sobre el campo no lo puede medir axe: se revisó a ojo y con los valores de `tokens.css`); bandeja del héroe con clic y teclado; menú del teléfono; formulario (errores, aviso y copia de la solicitud); entradas al desplazarse; versión sin JavaScript y con movimiento reducido. El campo corre a 60 cuadros por segundo en el navegador de pruebas; no se midió en teléfonos reales. Solo se probó en Chromium.
