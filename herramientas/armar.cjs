/*
 * @file armar.cjs
 * @brief Arma index.html a partir de las partes de _partes: la cabeza (con las hojas de estilo y los guiones que
 * existan), las secciones en orden y el pie. Cada sección vive en _partes/<id>.html, con sus estilos en
 * estilos/secciones/<id>.css y, si tiene comportamiento, su guion en js/<id>.js. El guion común es sitio.js (menú,
 * barra, entradas al desplazarse, el párrafo que se enciende y las frases que cruzan). La parte «bandeja» la escribe
 * generar-bandeja.cjs. No tiene dependencias.
 * Uso: node herramientas/armar.cjs
 * @author Santiago Caicedo
 */
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');

/* Orden de las secciones en la página. Para añadir una: su parte, su hoja de estilos y su id aquí. */
const ORDEN = ['heroe', 'quees', 'problema', 'prevenir', 'bandeja', 'lema', 'defender', 'aprender', 'seguridad', 'empezar', 'estudio'];

const leer = (ruta) => fs.readFileSync(path.join(RAIZ, ruta), 'utf8').replace(/\r\n/g, '\n');
const existe = (ruta) => fs.existsSync(path.join(RAIZ, ruta));

/* El encabezado @file de una parte no pasa a la página armada: index.html lleva el suyo. */
const sinEncabezado = (html) => html.replace(/^\s*<!--[\s\S]*?-->\s*/, '');

const sangrar = (html, espacios) =>
  html
    .trim()
    .split('\n')
    .map((linea) => (linea ? ' '.repeat(espacios) + linea : linea))
    .join('\n');

const faltan = ORDEN.filter((id) => !existe(`_partes/${id}.html`));
if (faltan.length) {
  console.error('Faltan partes: ' + faltan.join(', '));
  process.exit(1);
}

const hojas = ['estilos/tokens.css', 'estilos/producto.css', 'estilos/base.css']
  .concat([...ORDEN, 'cierre'].map((id) => `estilos/secciones/${id}.css`).filter(existe))
  .map((ruta) => `    <link rel="stylesheet" href="${ruta}" />`)
  .join('\n');

const guiones = ['sitio', ...ORDEN]
  .map((id) => `js/${id}.js`)
  .filter(existe)
  .map((ruta) => `    <script defer src="${ruta}"></script>`)
  .join('\n');

const cabeza = leer('_partes/_cabeza.html').replace('<!--ESTILOS-->', hojas.trimStart()).replace('<!--GUIONES-->', guiones.trimStart());
const cuerpo = ORDEN.map((id) => sangrar(sinEncabezado(leer(`_partes/${id}.html`)), 6)).join('\n\n');
const pie = leer('_partes/_pie.html');

fs.writeFileSync(path.join(RAIZ, 'index.html'), cabeza.trimEnd() + '\n' + cuerpo + '\n' + pie.trimStart(), 'utf8');
console.log(`escrito index.html · ${ORDEN.length} secciones`);
