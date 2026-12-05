/*
 * @file generar-heroe.cjs
 * @brief Genera _partes/heroe.html: el héroe con la bandeja de pre-auditoría y sus nueve cuentas sintéticas.
 * Los plazos de radicación (22 días hábiles) se calculan aquí, una sola vez, con el catálogo de festivos de
 * herramientas/datos (copia del que usa el producto), y quedan escritos como datos: la página solo los dibuja y no
 * lleva lógica de calendario. El guion se detiene si un plazo no suma 22 días hábiles, si «quedan» no coincide con
 * la bandeja o si las observaciones no suman el valor en riesgo.
 * Uso: node herramientas/generar-heroe.cjs && node herramientas/armar.cjs
 * @author Santiago Caicedo
 */
const fs = require('fs');
const path = require('path');

const CSV = path.join(__dirname, 'datos/festivos-colombia.csv');
const SALIDA = path.join(__dirname, '../_partes/heroe.html');
const HOY = '2026-11-20';
const PLAZO = 22;
const AVISOS = [17, 20];

const festivos = new Set(
  fs
    .readFileSync(CSV, 'utf8')
    .split(/\r?\n/)
    .map((l) => l.split(';')[0].trim())
    .filter((f) => /^\d{4}-\d{2}-\d{2}$/.test(f)),
);
if (!festivos.has('2026-11-02') || !festivos.has('2026-11-16')) throw new Error('El catálogo de festivos no trae noviembre de 2026');

const fecha = (iso) => new Date(iso + 'T12:00:00Z');
const iso = (d) => d.toISOString().slice(0, 10);
const sumar = (d, n) => new Date(d.getTime() + n * 86400000);
const finDeSemana = (d) => d.getUTCDay() === 0 || d.getUTCDay() === 6;
const esFestivo = (d) => festivos.has(iso(d));
const esHabil = (d) => !finDeSemana(d) && !esFestivo(d);
const DIAS = ['dom.', 'lun.', 'mar.', 'mié.', 'jue.', 'vie.', 'sáb.'];
const DIAS_L = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['ene.', 'feb.', 'mar.', 'abr.', 'may.', 'jun.', 'jul.', 'ago.', 'sep.', 'oct.', 'nov.', 'dic.'];
const MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const corta = (d) => `${d.getUTCDate()} ${MESES[d.getUTCMonth()]}`;
const conDia = (d) => `${DIAS[d.getUTCDay()]} ${corta(d)}`;
const larga = (d) => `${DIAS_L[d.getUTCDay()]} ${d.getUTCDate()} de ${MESES_L[d.getUTCMonth()]}`;
const lunesDe = (d) => iso(sumar(d, -((d.getUTCDay() + 6) % 7)));

function plazo(venceIso, quedanEsperado) {
  const vence = fecha(venceIso);
  if (!esHabil(vence)) throw new Error('El vencimiento no es hábil: ' + venceIso);
  // Día 1: 21 días hábiles antes del vencimiento.
  let dia1 = vence;
  for (let k = PLAZO; k > 1; ) {
    dia1 = sumar(dia1, -1);
    if (esHabil(dia1)) k--;
  }
  const semanas = [];
  const festivosDelPlazo = [];
  let numero = 0;
  let diaHoy = null;
  for (let d = dia1; d <= vence; d = sumar(d, 1)) {
    if (finDeSemana(d)) continue;
    const clave = lunesDe(d);
    let semana = semanas[semanas.length - 1];
    if (!semana || semana.clave !== clave) semanas.push((semana = { clave, dias: [] }));
    if (esFestivo(d)) {
      semana.dias.push({ tipo: 'F' });
      festivosDelPlazo.push(d);
      continue;
    }
    numero++;
    if (iso(d) === HOY) diaHoy = numero;
    semana.dias.push({ numero, fecha: d });
  }
  if (numero !== PLAZO) throw new Error(`El plazo de ${venceIso} suma ${numero} días hábiles`);
  if (diaHoy === null) throw new Error('Hoy no cae dentro del plazo de ' + venceIso);
  const quedan = PLAZO - diaHoy;
  if (quedan !== quedanEsperado) throw new Error(`${venceIso}: quedan ${quedan} y la bandeja dice ${quedanEsperado}`);
  const urgente = quedan <= 3;
  const salida = semanas.map((s) => {
    const habiles = s.dias.filter((x) => x.tipo !== 'F').length;
    const fest = s.dias.length - habiles;
    const n = habiles + 0.6 * fest;
    const dias = s.dias
      .map((x) => {
        if (x.tipo === 'F') return 'F';
        if (x.numero < diaHoy) return 'U';
        if (x.numero === diaHoy) return 'H';
        if (x.numero === PLAZO) return 'V';
        return urgente ? 'Q' : 'R';
      })
      .join('');
    return n === 5 ? { d: dias } : { n: Math.round(n * 10) / 10, d: dias };
  });
  const listaFestivos = festivosDelPlazo.map((d) => `${d.getUTCDate()} de ${MESES_L[d.getUTCMonth()]}`);
  const fraseFestivos =
    listaFestivos.length === 0
      ? ''
      : listaFestivos.length === 1
        ? ` El festivo del ${listaFestivos[0]} no cuenta.`
        : ` Los festivos del ${listaFestivos.slice(0, -1).join(', ')} y el ${listaFestivos[listaFestivos.length - 1]} no cuentan.`;
  return {
    titulo: quedan === 1 ? 'Queda 1 día hábil para radicar' : `Quedan ${quedan} días hábiles para radicar`,
    detalle: `Vence el ${conDia(vence)} · día ${diaHoy} de ${PLAZO}`,
    urgente,
    inicio: corta(dia1),
    semanas: salida,
    avisos: AVISOS,
    etiqueta: `Plazo de ${PLAZO} días hábiles. El día 1 fue el ${larga(dia1)}. Hoy es el día ${diaHoy}. Vence el ${larga(vence)}.${fraseFestivos}`,
    venceCorta: conDia(vence),
    quedanCorto: quedan === 1 ? 'Queda 1' : `Quedan ${quedan}`,
    consumido: Math.round((diaHoy / PLAZO) * 100),
  };
}

const NB = '\u00a0';
const pesos = (n) => '$' + NB + n.toLocaleString('de-DE');
const evaluada = 'Evaluada hoy a las 9:35 a. m. con las reglas vigentes en la fecha de cada servicio.';

// Las nueve cuentas de la demostración. Las cinco primeras y SINT9, SINT4, SINT3 y SINT10 salen de la bandeja del
// prototipo aprobado (mismas cifras, ERP y vencimientos); las observaciones usan reglas reales del catálogo.
const cuentas = [
  {
    id: 'SINT2', sem: 'rojo', erp: 'SIN001', valor: 2950000, riesgo: 2438000, vence: '2026-11-24', quedan: 2,
    contrato: 'CT-SIN001-CAP', muv: 'Sin validar',
    sello: ['Corregir antes de radicar', pesos(2438000) + ' en riesgo'],
    obsTitulo: '2 observaciones en 1 servicio',
    obs: [
      { texto: 'Falta el número de autorización del apoyo diagnóstico', codigo: '871121', cifra: 1250000, regla: 'AUT-001', meta: 'Autorizaciones (AU) · severidad alta' },
      { texto: 'El valor facturado supera la tarifa pactada', cifra: 1188000, regla: 'TAR-001', meta: 'Tarifas (TA) · severidad alta' },
    ],
    nota: evaluada,
  },
  {
    id: 'SINT14', sem: 'rojo', erp: 'SIN002', valor: 1870400, riesgo: 1870400, vence: '2026-11-30', quedan: 6,
    contrato: 'CT-SIN002-CAP', muv: 'Rechazada',
    sello: ['Corregir antes de radicar', pesos(1870400) + ' en riesgo'],
    obsTitulo: '1 observación bloqueante',
    obs: [{ texto: 'El validador oficial reporta reglas de rechazo', cifra: 1870400, regla: 'MUV-001', meta: 'Validación oficial (MUV) · bloqueante' }],
    nota: 'Sin el CUV del validador oficial la factura no se puede radicar.',
  },
  {
    id: 'SINT5', sem: 'amarillo', erp: 'SIN003', valor: 62500, riesgo: 62500, vence: '2026-11-23', quedan: 1,
    contrato: 'Sin contrato', muv: 'Sin validar',
    sello: ['Revisar antes de radicar', pesos(62500) + ' en riesgo'],
    obsTitulo: '1 observación en la cuenta',
    obs: [{ texto: 'La FEV no tiene CUCON y no aplica ninguna excepción', cifra: 62500, regla: 'CON-001', meta: 'Devoluciones (DE) · severidad alta' }],
    nota: evaluada,
  },
  {
    id: 'SINT21', sem: 'amarillo', erp: 'SIN001', valor: 412000, riesgo: 128000, vence: '2026-12-02', quedan: 8,
    contrato: 'CT-SIN001-CAP', muv: 'Sin validar',
    sello: ['Revisar antes de radicar', pesos(128000) + ' en riesgo'],
    obsTitulo: '2 observaciones en 2 servicios',
    obs: [
      { texto: 'Pagos moderadores recaudados y no descontados', cifra: 86000, regla: 'FAC-001', meta: 'Facturación (FA) · severidad media' },
      { texto: 'Servicio excluido de la cobertura del contrato', cifra: 42000, regla: 'COB-001', meta: 'Cobertura (CO) · severidad alta' },
    ],
    nota: evaluada,
  },
  {
    id: 'SINT17', sem: 'amarillo', erp: 'SIN002', valor: 186300, riesgo: 97500, vence: '2026-12-04', quedan: 10,
    contrato: 'CT-SIN002-CAP', muv: 'Aprobada (CUV)',
    sello: ['Revisar antes de radicar', pesos(97500) + ' en riesgo'],
    obsTitulo: '1 observación en 1 servicio',
    obs: [{ texto: 'Cantidad cobrada mayor que la registrada como realizada', cifra: 97500, regla: 'FAC-002', meta: 'Facturación (FA) · severidad media' }],
    nota: evaluada,
  },
  {
    id: 'SINT9', sem: 'verde', erp: 'SIN003', valor: 2310000, riesgo: 0, vence: '2026-11-25', quedan: 3,
    contrato: 'CT-SIN003-CAP', muv: 'Aprobada (CUV)',
    sello: ['Lista para radicar', 'Sin observaciones'],
    obsTitulo: 'Sin observaciones',
    obs: [],
    nota: 'Pasó las reglas vigentes en la fecha de cada servicio y tiene CUV. Puede radicarse.',
  },
  {
    id: 'SINT4', sem: 'verde', erp: 'SIN003', valor: 1106000, riesgo: 0, vence: '2026-12-15', quedan: 16,
    contrato: 'CT-SIN003-CAP', muv: 'Sin validar',
    sello: ['Lista para enviar al MUV', 'Sin observaciones'],
    obsTitulo: 'Sin observaciones',
    obs: [],
    nota: 'Pasó las reglas vigentes en la fecha de cada servicio. Falta la validación oficial.',
  },
  {
    id: 'SINT3', sem: 'verde', erp: 'SIN003', valor: 1980000, riesgo: 0, vence: '2026-12-17', quedan: 18,
    contrato: 'CT-SIN003-CAP', muv: 'Sin validar',
    sello: ['Lista para enviar al MUV', 'Sin observaciones'],
    obsTitulo: 'Sin observaciones',
    obs: [],
    nota: 'Pasó las reglas vigentes en la fecha de cada servicio. Falta la validación oficial.',
  },
  {
    id: 'SINT10', sem: 'verde', erp: 'SIN003', valor: 1465300, riesgo: 0, vence: '2026-12-21', quedan: 20,
    contrato: 'CT-SIN003-CAP', muv: 'Sin validar',
    sello: ['Lista para enviar al MUV', 'Sin observaciones'],
    obsTitulo: 'Sin observaciones',
    obs: [],
    nota: 'Pasó las reglas vigentes en la fecha de cada servicio. Falta la validación oficial.',
  },
];

const PALABRA = { rojo: 'Rojo', amarillo: 'Amarillo', verde: 'Verde' };
const TINTA = { rojo: 'rojo', amarillo: 'ambar', verde: 'verde' };

for (const c of cuentas) {
  c.plazo = plazo(c.vence, c.quedan);
  const suma = c.obs.reduce((a, o) => a + o.cifra, 0);
  if (suma !== c.riesgo) throw new Error(`${c.id}: las observaciones suman ${suma} y el riesgo es ${c.riesgo}`);
}

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\u00a0/g, '&nbsp;');

// Datos que lee js/heroe.js.
const datos = cuentas.map((c) => ({
  id: c.id,
  erp: c.erp,
  sem: c.sem,
  palabra: PALABRA[c.sem],
  tinta: TINTA[c.sem],
  sello: c.sello,
  valor: pesos(c.valor),
  contrato: c.contrato,
  muv: c.muv,
  plazo: { titulo: c.plazo.titulo, detalle: c.plazo.detalle, urgente: c.plazo.urgente, inicio: c.plazo.inicio, semanas: c.plazo.semanas, avisos: c.plazo.avisos, etiqueta: c.plazo.etiqueta },
  obsTitulo: c.obsTitulo,
  obs: c.obs.map((o) => ({ texto: o.texto, codigo: o.codigo || '', cifra: pesos(o.cifra), regla: o.regla, meta: o.meta })),
  nota: c.nota,
}));

const filas = cuentas
  .map((c, i) => {
    const p = c.plazo;
    const clasePlazo = p.urgente ? ' urgente' : '';
    const riesgo = c.riesgo ? (c.sem === 'rojo' ? `<b>${esc(pesos(c.riesgo))}</b>` : esc(pesos(c.riesgo))) : esc(pesos(0));
    return `                <tr data-cuenta="${c.id}"${i === 0 ? ' class="activa"' : ''}>
                  <td><span class="sem sem-${c.sem}">${PALABRA[c.sem]}</span></td>
                  <td><button class="heroe-abrir" type="button" aria-pressed="${i === 0}" aria-controls="heroe-vista">${c.id}</button></td>
                  <td class="heroe-col-erp">${c.erp}</td>
                  <td class="num heroe-col-valor">${esc(pesos(c.valor))}</td>
                  <td class="num${c.riesgo ? '' : ' vacio'}">${riesgo}</td>
                  <td class="heroe-col-plazo"><span class="plazo-celda${clasePlazo}" style="--consumido: ${p.consumido}%"><span class="barra"><i></i></span>${p.quedanCorto}</span></td>
                  <td class="heroe-col-vence">${p.venceCorta}</td>
                </tr>`;
  })
  .join('\n');

function regla(p) {
  let numero = 0;
  let primero = true;
  const semanas = p.semanas
    .map((s) => {
      const dias = [...s.d]
        .map((letra) => {
          if (letra === 'F') return '<span class="dia festivo"></span>';
          numero++;
          const clases = ['dia'];
          if (letra === 'U') clases.push('usado');
          if (letra === 'H') clases.push('hoy');
          if (letra === 'Q') clases.push('queda');
          if (letra === 'V') clases.push('vence');
          if (p.avisos.includes(numero)) clases.push('con-aviso');
          let rotulo = '';
          if (primero) {
            rotulo = `<span class="rotulo izq">${p.inicio}</span>`;
            primero = false;
          } else if (letra === 'H') rotulo = '<span class="rotulo">hoy</span>';
          return `<span class="${clases.join(' ')}">${rotulo}</span>`;
        })
        .join('');
      return `                    <span class="semana"${s.n ? ` style="--n: ${s.n}"` : ''}>${dias}</span>`;
    })
    .join('\n');
  return semanas;
}

/* El título se escribe palabra por palabra (caja que recorta y palabra que sube) para que su entrada al cargar sea
   solo CSS: sin JavaScript se ve igual y un lector de pantalla lee la misma frase. */
const porPalabras = (frase) =>
  frase
    .split(' ')
    .map((palabra, i) => `<span class="s-palabra"><span style="--i: ${i}">${esc(palabra)}</span></span>`)
    .join(' ');

const c0 = cuentas[0];
const obs0 = c0.obs
  .map(
    (o, i) => `                    <li>
                      <span class="numero" aria-hidden="true">${i + 1}</span>
                      <span class="texto">${esc(o.texto)}${o.codigo ? ` <code>${o.codigo}</code>` : ''}</span>
                      <span class="cifra">${esc(pesos(o.cifra))}</span>
                      <span class="meta"><code>${o.regla}</code> · ${esc(o.meta)}</span>
                    </li>`,
  )
  .join('\n');

const html = `<!--
@file heroe.html
@brief Héroe del sitio: la primera pantalla es el título, la entrada y las dos acciones, con el campo de partículas
al lado; debajo sube la bandeja de pre-auditoría del producto con datos sintéticos. La bandeja funciona: al elegir una cuenta, la vista previa muestra su sello, su plazo en días hábiles y
sus observaciones. Los plazos vienen ya calculados (con el catálogo de festivos del repositorio) en el bloque de datos.
@author Santiago Caicedo
-->
<section id="heroe" class="s-seccion heroe" data-fondo="grafito">
  <div class="s-envoltura">
    <div class="heroe-texto">
      <h1 class="s-display heroe-titulo">${porPalabras('Pre-auditoría de cuentas médicas y defensa de glosas para IPS')}</h1>
      <div class="heroe-lado">
        <p class="s-rotulo">Para clínicas y hospitales de Colombia</p>
        <p class="s-entrada">
          ReviGlosas detecta antes de radicar lo que la ERP va a glosar, y lleva cada glosa con su plazo legal: 15 días
          hábiles para responder, contados con los festivos de Colombia.
        </p>
        <p class="heroe-acciones">
          <a class="s-boton" href="#estudio">Pedir el estudio retrospectivo</a>
          <a class="s-boton s-boton--secundario" href="#prevenir">Ver cómo revisa una cuenta</a>
        </p>
      </div>
    </div>

    <div class="heroe-marco rg-ui" role="group" aria-label="Demostración con datos sintéticos: la bandeja de pre-auditoría y la vista previa de una cuenta, con su sello, su plazo y sus observaciones.">
      <div class="heroe-barra">
        <p class="heroe-migas"><span>Cuentas</span><span aria-hidden="true">/</span><b>Bandeja de pre-auditoría</b></p>
        <p class="heroe-estado">Sin radicar, por prioridad · 9 cuentas</p>
        <p class="heroe-teclas" aria-hidden="true"><kbd>J</kbd> <kbd>K</kbd> moverse</p>
      </div>

      <div class="heroe-trabajo">
        <div class="tabla-marco heroe-tabla">
          <table class="datos" aria-label="Cuentas sin radicar">
            <thead>
              <tr>
                <th scope="col">Semáforo</th>
                <th scope="col">Factura</th>
                <th scope="col" class="heroe-col-erp">ERP</th>
                <th scope="col" class="num heroe-col-valor">Valor factura</th>
                <th scope="col" class="num" aria-sort="descending">En riesgo <span class="orden" aria-hidden="true">▼</span></th>
                <th scope="col" class="heroe-col-plazo">Plazo para radicar</th>
                <th scope="col" class="heroe-col-vence">Vence</th>
              </tr>
            </thead>
            <tbody>
${filas}
            </tbody>
          </table>
        </div>

        <div class="vista-previa heroe-vista" id="heroe-vista">
          <div class="caratula">
            <div>
              <p class="tipo" data-heroe="tipo">Cuenta por radicar ante ${c0.erp}</p>
              <p class="heroe-factura" data-heroe="factura">Factura ${c0.id}</p>
            </div>
            <p class="sello ${TINTA[c0.sem]} compacto" data-heroe="sello">
              <span class="sem sem-${c0.sem}">${PALABRA[c0.sem]}</span>
              <strong>${esc(c0.sello[0])}</strong>
              <span>${esc(c0.sello[1])}</span>
            </p>
            <dl class="datos-clave">
              <div>
                <dt>Valor de la factura</dt>
                <dd data-heroe="valor">${esc(pesos(c0.valor))}</dd>
              </div>
              <div>
                <dt>Contrato</dt>
                <dd data-heroe="contrato">${c0.contrato}</dd>
              </div>
              <div>
                <dt>Validación oficial</dt>
                <dd data-heroe="muv">${c0.muv}</dd>
              </div>
            </dl>
            <div class="plazo-habil regla">
              <div class="plazo-texto${c0.plazo.urgente ? ' urgente' : ''}" data-heroe="plazo">
                <strong>${c0.plazo.titulo}</strong>
                <span>${c0.plazo.detalle}</span>
              </div>
              <div class="dias" role="img" data-heroe="regla" aria-label="${esc(c0.plazo.etiqueta)}">
${regla(c0.plazo)}
              </div>
            </div>
          </div>

          <div class="desplazable">
            <p class="heroe-subtitulo" data-heroe="obs-titulo">${c0.obsTitulo}</p>
            <ol class="observaciones-breves" data-heroe="obs">
${obs0}
            </ol>
            <p class="ayuda" data-heroe="nota">${esc(c0.nota)}</p>
          </div>
        </div>
      </div>
    </div>
  </div>

  <script type="application/json" id="heroe-datos">
${JSON.stringify(datos).replace(/</g, '\\u003c')}
  </script>
</section>
`;

fs.writeFileSync(SALIDA, html, 'utf8');
console.log('escrito', path.relative(process.cwd(), SALIDA));
for (const c of cuentas) console.log(c.id, c.plazo.detalle, '·', c.plazo.semanas.map((s) => s.d).join(' | '));
