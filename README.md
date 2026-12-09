# Sitio público de ReviGlosas

Página de una sola pantalla larga que ofrece ReviGlosas a las IPS: qué hace, cómo se ve y cómo se empieza (el estudio retrospectivo). Va sobre azul noche, con resplandores agua-verde, tarjetas de vidrio y una columna angosta y centrada. Es HTML, CSS y JavaScript sin dependencias ni servicios externos: se abre con doble clic sobre `index.html` y se publica copiando la carpeta a cualquier servidor de archivos estáticos.

Este repositorio es independiente del repositorio del producto. De allá vienen tres copias, que se actualizan a mano cuando cambian: los tokens y los componentes del prototipo aprobado (el bloque `.rg-ui` de `estilos/tokens.css` y `estilos/producto.css`) y el catálogo de festivos (`herramientas/datos/festivos-colombia.csv`).

```bash
node herramientas/armar.cjs             # vuelve a armar index.html a partir de las partes
node herramientas/generar-bandeja.cjs   # regenera la bandeja (cuentas y plazos); después se arma de nuevo
```

`index.html` es un archivo generado: no se edita a mano. Se edita la parte de la sección y se vuelve a armar. `_partes/bandeja.html` también es generado: lo escribe `generar-bandeja.cjs`. Los guiones solo necesitan Node.

## Estructura

| Ruta | Qué contiene |
|---|---|
| `index.html` | La página armada. Es lo único que se publica junto con `estilos/`, `js/`, `fuentes/` y `favicon.svg`. |
| `_partes/` | Una parte por sección (`<id>.html`), más `_cabeza.html` (cabecera, íconos y barra de navegación) y `_pie.html` (pie). |
| `estilos/tokens.css` | Fuentes, tokens del producto (copiados del prototipo aprobado, solo para `.rg-ui`) y tokens del sitio (`--n-*`): fondo, tintas, degradado, verde de la acción, radios, envoltura y movimiento. |
| `estilos/base.css` | Reinicio, letra, botones, barra flotante y las piezas comunes: `.s-cabeza` (título a un lado, texto y acción al otro), `.s-tinta` (texto en degradado), `.s-pildora`, `.s-tarjeta` y sus variantes (`--clara`, `--medalla`), `.s-icono`, `.s-fuente`, `.s-resplandor`, `.s-lineas` y las entradas al desplazarse. |
| `estilos/producto.css` | La hoja de componentes del prototipo aprobado del producto (`docs/diseno/prototipos/c-mezcla/componentes.css` en su repositorio), anidada bajo `.rg-ui`. No se edita aquí. |
| `estilos/secciones/` | Una hoja por sección, con el mismo `id` que su parte, y `cierre.css` para el pie. |
| `js/` | `sitio.js` (menú, barra, sección activa, entradas al desplazarse, el párrafo que se enciende y las frases que cruzan), `bandeja.js` (la bandeja interactiva) y `estudio.js` (el formulario). |
| `fuentes/` | Sora (variable, la letra del sitio), IBM Plex Sans e IBM Plex Mono (la pantalla del producto y las cifras), con sus licencias. |
| `herramientas/` | Los dos guiones de Node que arman la página y `datos/festivos-colombia.csv`. No se publican. |

El orden de las secciones está en `herramientas/armar.cjs`: `heroe`, `quees`, `problema`, `prevenir`, `bandeja`, `lema`, `defender`, `aprender`, `seguridad`, `empezar`, `estudio` y el pie. Para añadir una sección: su parte en `_partes/`, su hoja en `estilos/secciones/`, su `id` en `ORDEN` y, si tiene comportamiento, su guion en `js/`. Los íconos son símbolos SVG declarados una vez en `_cabeza.html` y se usan con `<svg class="s-icono"><use href="#i-nombre" /></svg>`.

## Reglas de esta página

- **Una sola pantalla del producto.** La bandeja de pre-auditoría (sección `bandeja`) usa el marcado y los estilos del prototipo aprobado dentro de `.rg-ui`, a tamaño real y con datos sintéticos; es interactiva. Va en oscuro: `estilos/secciones/bandeja.css` redefine los tokens de color del producto (`--c-*`) sobre el azul noche del sitio, sin tocar `producto.css`. Lo demás (el calendario de «defender», el tablero de «aprender», el recorrido de «seguridad») se dibuja con el lenguaje del sitio, no con el del producto.
- **Solo datos sintéticos.** Facturas `SINT…`, entidades `SIN00x`, personas inventadas. Ningún nombre de cliente, de entidad real ni de paciente.
- **Ningún plazo se calcula en el navegador.** Los plazos de la bandeja los calcula `generar-bandeja.cjs` con el catálogo de festivos y quedan escritos como datos; el calendario de «defender» es un ejemplo fijo, comprobado contra el mismo catálogo. La página solo dibuja.
- **El catálogo de festivos es una copia** del que usa el producto (`plataforma/compartido/dominio/src/test/resources/calendario/festivos-colombia.csv` en su repositorio). Cuando allá se agrega un año, se copia aquí tal cual.
- **Cada dato lleva su fuente** (`.s-fuente` al pie de la tarjeta, y la lista «Fuentes» del pie) y solo se afirma lo que el proyecto respalda: nada de porcentajes de resultado, certificaciones, clientes ni testimonios. Los cuatro datos del héroe son los dos plazos legales y dos hechos del producto.
- **Valor en riesgo y valor dejado de cobrar nunca se suman:** «prevenir» lo dice en la primera revisión.
- **Identidad:** fondo azul noche (`--n-fondo`) y un solo color propio, el degradado de menta a agua (`--n-degradado`), que va en la segunda mitad de los títulos y en el resplandor del héroe y del formulario. El verde lleno (`--n-boton`) es solo para la acción y lleva tinta oscura encima. Las superficies son vidrio: casi transparentes, con un filo claro; la variante clara se reserva para la tarjeta que se quiere destacar. Rojo, ámbar y verde aparecen solo como estado (la marca, el calendario, las tasas). La marca son las tres formas del semáforo del producto: rombo, triángulo y círculo.
- **Movimiento:** al cargar, la luz del héroe se abre y el texto y los cuatro datos suben uno tras otro (solo CSS). Al desplazarse: los bloques marcados con `data-entra` suben y se enfocan al llegar (`sitio.js` les pone `data-visto`); el párrafo de «qué es» se enciende palabra por palabra (`data-enciende`); las dos frases de «lema» cruzan la pantalla en sentidos opuestos (`data-cruza`); la tarjeta izquierda de «prevenir» se queda fija mientras pasan las de la derecha; los días del calendario de «defender» se llenan en orden; la bandeja llega inclinada y se endereza donde el navegador lo permite. Con movimiento reducido no se mueve nada; sin JavaScript todo el contenido está en su sitio.
- **Documentación:** todo archivo empieza con el encabezado `@file`, `@brief` y `@author`, como en el producto.

## El formulario

No hay servidor. «Enviar la solicitud» arma un correo (`mailto:`) con lo escrito y lo abre en el programa de correo de la persona; desde la página no se envía ni se guarda nada. La página no puede saber si ese programa se abrió, así que el aviso no lo afirma: pide revisar el correo y, si no se abrió ninguno, ofrece «Copiar la solicitud» y muestra la dirección. La dirección de destino está en `_partes/estudio.html` (`action` y `data-correo`); los avisos la toman de ahí. Antes de publicar conviene poner una dirección del proyecto y cambiar el `mailto:` por un servicio de formularios o por un punto del núcleo.

## Publicación

El sitio está en Cloudflare (Workers con archivos estáticos), en `https://reviglosas.eviglosas-web-site.workers.dev`. Para publicar una versión nueva, después de armar:

```bash
npx wrangler deploy
```

`wrangler.jsonc` sube la carpeta del repositorio menos lo que lista `.assetsignore`: solo salen `index.html`, `favicon.svg`, `estilos/`, `js/` y `fuentes/`. La primera vez en un equipo hay que entrar con `npx wrangler login`.

## Verificación

Se revisó en local con Chromium sin cabeza (el guion de capturas no está en este repositorio): capturas a 1440 y 390 px de toda la página, sin errores de consola ni desbordes horizontales; clic en una cuenta de la bandeja; error del formulario al enviar vacío; menú del teléfono. No se revisó todavía con axe, ni en anchos intermedios, ni la versión sin JavaScript o con movimiento reducido, ni en Firefox o Safari, ni en teléfonos reales.
