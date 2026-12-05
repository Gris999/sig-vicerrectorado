// Genera el informe del proyecto SIG (Grupo 4) con la estructura del documento modelo de la materia.
const fs = require('fs');
const path = require('path');
const d = require('./node_modules/docx');
const { Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, AlignmentType,
  HeadingLevel, BorderStyle, ShadingType, PageBreak, TableOfContents, LevelFormat, Footer, PageNumber, VerticalAlign } = d;

const W = __dirname, PROY = '/Users/pedroalaca/Projects/sig-vicerrectorado';
const UML = p => path.join(W, 'uml', p), CAP = p => path.join(PROY, 'docs/informe/capturas', p);
const ANCHO = 9026; // A4 con márgenes de 1"
const FUENTE = 'Arial';

// ---------- utilidades ----------
const t = (text, o = {}) => new TextRun({ text, font: FUENTE, size: o.size || 22, bold: o.bold, italics: o.italics, color: o.color });
function P(text, o = {}) {
  const runs = Array.isArray(text) ? text : [typeof text === 'string' ? t(text, o) : text];
  return new Paragraph({ children: runs, alignment: o.align || AlignmentType.JUSTIFIED, spacing: { after: o.after ?? 160, line: o.line || 360, before: o.before || 0 }, indent: o.indent ? { left: o.indent } : undefined, keepNext: o.keepNext });
}
const B = (label, text) => P([t(label, { bold: true }), t(text)]);
const H1 = s => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: s, font: FUENTE })] });
const H2 = s => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: s, font: FUENTE })] });
const H3 = s => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun({ text: s, font: FUENTE })] });
const salto = () => new Paragraph({ children: [new PageBreak()] });
const vinetas = items => items.map(x => new Paragraph({ numbering: { reference: 'vineta', level: 0 }, spacing: { after: 80, line: 320 },
  children: Array.isArray(x) ? [t(x[0], { bold: true }), t(x[1])] : [t(x)] }));
let numRef = 0;
function numerada(items) {
  const ref = 'num' + (numRef++); REFS.push(ref);
  return items.map(x => new Paragraph({ numbering: { reference: ref, level: 0 }, spacing: { after: 80, line: 320 },
    children: Array.isArray(x) ? [t(x[0], { bold: true }), t(x[1])] : [t(x)] }));
}
const REFS = [];
function imagen(archivo, anchoPx, caption) {
  const buf = fs.readFileSync(archivo);
  const { w, h } = tam(buf, archivo);
  const ancho = Math.min(anchoPx || 600, 600), alto = Math.round(ancho * h / w);
  const out = [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: caption ? 60 : 200 }, keepNext: !!caption,
    children: [new ImageRun({ data: buf, type: archivo.endsWith('.png') ? 'png' : 'jpg', transformation: { width: ancho, height: alto } })] })];
  if (caption) out.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 220 }, children: [t(caption, { size: 18, italics: true, color: '555555' })] }));
  return out;
}
function tam(buf, f) {
  if (f.endsWith('.png')) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  let i = 2; while (i < buf.length) { const m = buf[i + 1], len = buf.readUInt16BE(i + 2); if (m >= 0xC0 && m <= 0xC3) return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) }; i += 2 + len; }
  return { w: 4, h: 3 };
}
const borde = { style: BorderStyle.SINGLE, size: 6, color: '000000' };
const bordes = { top: borde, bottom: borde, left: borde, right: borde };
function celda(contenido, ancho, o = {}) {
  const parrafos = (Array.isArray(contenido) ? contenido : [contenido]).map(c => typeof c === 'string'
    ? new Paragraph({ alignment: o.align || AlignmentType.LEFT, spacing: { after: 40, line: 280 }, children: [t(c, { bold: o.bold, size: o.size || 20, color: o.color })] }) : c);
  return new TableCell({ children: parrafos, width: { size: ancho, type: WidthType.DXA }, borders: bordes, columnSpan: o.span,
    shading: o.fill ? { fill: o.fill, type: ShadingType.CLEAR, color: 'auto' } : undefined, verticalAlign: o.v || VerticalAlign.TOP,
    margins: { top: 80, bottom: 80, left: 110, right: 110 } });
}
function tabla(cabecera, filas, anchos, o = {}) {
  const rows = [];
  if (cabecera) rows.push(new TableRow({ tableHeader: true, children: cabecera.map((c, i) => celda(c, anchos[i], { bold: true, fill: o.fillCab || 'E8E8E8', color: o.colorCab, align: AlignmentType.CENTER })) }));
  filas.forEach(f => rows.push(new TableRow({ cantSplit: true, children: f.map((c, i) => celda(c, anchos[i], { bold: o.primeraNegrita && i === 0, align: o.centrar && o.centrar.includes(i) ? AlignmentType.CENTER : AlignmentType.LEFT })) })));
  return new Table({ width: { size: anchos.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: anchos, rows });
}
const titTabla = s => new Paragraph({ spacing: { before: 200, after: 100 }, keepNext: true, children: [t(s, { bold: true })] });
function codigo(texto) {
  return texto.split('\n').map((l, i, a) => new Paragraph({ spacing: { after: 0, line: 240 }, shading: { fill: 'F2F2F2', type: ShadingType.CLEAR, color: 'auto' },
    keepLines: true, children: [new TextRun({ text: l.replace(/\t/g, '    ') || ' ', font: 'Courier New', size: 16 })] }))
    .concat([new Paragraph({ spacing: { after: 160 }, children: [] })]);
}
// Ficha de caso de uso con el formato del modelo (diagrama arriba + tabla de 2 columnas)
function casoDeUso(c) {
  const L = 2300, R = ANCHO - L;
  const lista = (arr) => arr.map((x, i) => new Paragraph({ spacing: { after: 40, line: 280 }, indent: { left: 300, hanging: 300 }, children: [t(`${i + 1}. ${x}`, { size: 20 })] }));
  const exc = (arr) => arr.map(x => new Paragraph({ spacing: { after: 40, line: 280 }, indent: { left: 240, hanging: 240 }, children: [t('• ' + x, { size: 20 })] }));
  const img = fs.readFileSync(UML(c.id + '.png')), { w, h } = tam(img, '.png'), ancho = Math.min(520, w * 0.75);
  const filas = [
    new TableRow({ children: [new TableCell({ columnSpan: 2, borders: bordes, width: { size: ANCHO, type: WidthType.DXA }, margins: { top: 120, bottom: 120, left: 110, right: 110 },
      children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new ImageRun({ data: img, type: 'png', transformation: { width: ancho, height: Math.round(ancho * h / w) } })] })] })] }),
    ...[['Nombre', `${c.id}: ${c.nombre}`], ['Propósito', c.proposito], ['Descripción', c.descripcion], ['Actor', c.actor], ['PreCondición', c.pre]].map(([k, v]) =>
      new TableRow({ cantSplit: true, children: [celda(k, L, { bold: true }), celda(v, R)] })),
    new TableRow({ children: [celda('Flujo', L, { bold: true }), celda(lista(c.flujo), R)] }),
    new TableRow({ cantSplit: true, children: [celda('PostCondición', L, { bold: true }), celda(c.post, R)] }),
    new TableRow({ cantSplit: true, children: [celda('Excepciones', L, { bold: true }), celda(exc(c.exc), R)] }),
  ];
  return [H3(`${c.id}: ${c.nombre}`), new Table({ width: { size: ANCHO, type: WidthType.DXA }, columnWidths: [L, R], rows: filas }), P('', { after: 120 })];
}

// ---------- contenido
let nrf = 0, nrnf = 0;
const RF = a => vinetas(a.map(x => [`RF-${String(++nrf).padStart(2, '0')}: `, x]));
const RNF = a => vinetas(a.map(x => [`RNF-${String(++nrnf).padStart(2, '0')} ${x[0]}`, x[1]]));
const CU = [
  { id: 'CU01', nombre: 'Buscar oficina por trámite', actor: 'Visitante (estudiante, docente o persona externa)', prioridad: 'Alta',
    proposito: 'Permitir que cualquier persona encuentre la oficina del Vicerrectorado que atiende el trámite que necesita.',
    descripcion: 'Búsqueda alfanumérica por nombre, sigla, trámite, función o responsable, con sugerencias mientras se escribe y resultados resaltados en el mapa.',
    pre: 'El visitante tiene acceso a internet y abre la aplicación web desde un navegador (celular o computadora).',
    flujo: ['El visitante abre la aplicación; se muestra la portada con el buscador y los atajos de trámites frecuentes.',
      'Escribe el trámite (por ejemplo "título" o "kardex") o toca uno de los atajos.',
      'A partir de dos letras el sistema muestra sugerencias, resaltando la coincidencia, sin importar tildes ni mayúsculas.',
      'El visitante confirma la búsqueda o elige una sugerencia.',
      'El sistema consulta la tabla oficina con unaccent() e ILIKE sobre nombre, nombre alterno, sigla, trámites, función, responsable y dependencia, y ordena por relevancia (primero coincidencia en el nombre, luego en los trámites).',
      'El sistema muestra la lista de oficinas encontradas y encuadra el mapa sobre sus ubicaciones.'],
    post: 'El visitante identifica qué oficina atiende su trámite y dónde está.',
    exc: ['No hay coincidencias → el sistema muestra "Sin resultados" y sugiere palabras como "título", "kardex", "becas" o "posgrado".'] },
  { id: 'CU02', nombre: 'Consultar ficha de la oficina', actor: 'Visitante', prioridad: 'Alta',
    proposito: 'Mostrar la información alfanumérica completa de una oficina junto con su ubicación en el mapa.',
    descripcion: 'Despliega la ficha con fotografía, dependencia, función, ubicación, horario, responsable, contacto, trámites, avisos y los servicios más cercanos.',
    pre: 'El visitante ve una lista de oficinas (directorio o resultados) o los pines del mapa.',
    flujo: ['El visitante toca una oficina en la lista o su pin en el mapa.',
      'El sistema obtiene el registro de la oficina (GET /api/oficinas/{id}) con su dependencia, clasificación y edificio.',
      'El mapa se centra en la oficina, resalta su pin y muestra un halo de selección.',
      'El panel muestra nombre, ruta jerárquica (Vicerrectorado › Dirección › Unidad), foto, función, dónde queda, horario, responsable, teléfono, correo, trámites y la sección "Ten en cuenta".',
      'El sistema calcula con el operador KNN (<->) la entrada, el baño y el extintor más cercanos y dibuja líneas punteadas hacia ellos.'],
    post: 'El visitante conoce los datos de la oficina y lo que tiene alrededor.',
    exc: ['Un atributo aún no fue relevado → el campo muestra "Sin dato aún".', 'No hay servicios registrados cerca → se indica "sin dato" en ese recuadro.'] },
  { id: 'CU03', nombre: 'Obtener ruta a pie (Cómo llegar)', actor: 'Visitante', prioridad: 'Alta',
    proposito: 'Guiar al visitante caminando desde su posición actual hasta la oficina.',
    descripcion: 'Calcula y dibuja en el propio mapa la ruta a pie más corta (algoritmo de Dijkstra sobre la red de senderos y vías internas) y muestra el tiempo y la distancia.',
    pre: 'La ficha de la oficina está abierta.',
    flujo: ['El visitante pulsa el botón "Cómo llegar" o se lo pide a la guía que habla.',
      'El sistema obtiene la ubicación GPS del visitante.',
      'El sistema arma un grafo con la capa de senderos y vías internas y busca el camino más corto hasta la oficina con el algoritmo de Dijkstra.',
      'Si el visitante está fuera del campus, el tramo por las calles de la ciudad se calcula con el servicio de rutas de OpenStreetMap (OSRM) hasta la entrada más cercana.',
      'El mapa dibuja la ruta y una tarjeta con los minutos y la distancia a pie; el botón "Google Maps" abre la misma ruta en esa aplicación como alternativa.',
      'Opcionalmente, el visitante pulsa "Compartir" para enviar el enlace directo a la oficina (?oficina=ID) por WhatsApp u otra aplicación.'],
    post: 'El visitante cuenta con una ruta peatonal hasta la oficina.',
    exc: ['El dispositivo no concede permiso de ubicación → se pide activar la ubicación para ver la ruta.', 'Sin conexión al servicio de calles → la ruta fuera del campus se muestra aproximada y se indica en la tarjeta.'] },
  { id: 'CU04', nombre: 'Encontrar la oficina más cercana', actor: 'Visitante', prioridad: 'Media',
    proposito: 'Indicar qué oficinas del Vicerrectorado están más cerca de la posición del visitante.',
    descripcion: 'Consulta espacial de vecino más cercano sobre la capa de oficinas usando la ubicación GPS del dispositivo.',
    pre: 'El visitante abre la pestaña "Cerca de mí".',
    flujo: ['El visitante pulsa "Buscar" en "Oficina más cercana".',
      'El navegador solicita permiso y obtiene la posición GPS (latitud, longitud).',
      'El sistema ejecuta ORDER BY geom <-> ST_SetSRID(ST_MakePoint(lon, lat), 4326) LIMIT 3 y calcula la distancia real con ST_Distance sobre geography.',
      'Se muestran las tres oficinas más cercanas con la distancia en metros y los minutos aproximados a pie.',
      'El mapa marca la posición del visitante y traza una línea hasta la oficina más cercana.'],
    post: 'El visitante sabe cuál es la oficina más próxima y a qué distancia está.',
    exc: ['El GPS no está disponible o se niega el permiso → el sistema usa el centro del mapa como referencia y lo indica en el resultado.'] },
  { id: 'CU05', nombre: 'Consultar elementos en un radio o edificio', actor: 'Visitante', prioridad: 'Media',
    proposito: 'Responder preguntas espaciales como "¿qué hay a menos de 200 m?" o "¿qué oficinas hay dentro de este edificio?".',
    descripcion: 'Consultas de proximidad (ST_DWithin) y de contenido (ST_DWithin con tolerancia de borde / ST_Intersects) con cálculo de superficie (ST_Area).',
    pre: 'El mapa está cargado con las capas de oficinas, edificios y zonas.',
    flujo: ['El visitante elige un radio (100 m, 200 m, 500 m o 1 km) en "¿Qué hay a mi alrededor?", o toca un edificio, cancha o jardín en el mapa.',
      'Para el radio, el sistema ejecuta ST_DWithin(geom::geography, punto::geography, radio) sobre oficinas y puntos de interés.',
      'Para un polígono, el sistema busca las oficinas y los puntos que están dentro o a menos de 3 m del borde de un edificio (0,5 m en una zona) con ST_DWithin, porque el GPS deja las oficinas en la puerta; para los edificios dentro de una zona usa ST_Intersects.',
      'Se muestra la superficie del polígono en m² (ST_Area sobre geography) y la lista de lo que contiene o lo que está dentro del radio.',
      'El mapa dibuja el círculo del radio o resalta el contorno del polígono consultado.'],
    post: 'El visitante obtiene la respuesta espacial en texto y en el mapa.',
    exc: ['No hay elementos dentro del radio o del polígono → el sistema lo informa con un mensaje.'] },
  { id: 'CU06', nombre: 'Digitalizar elementos geográficos', actor: 'Administrador SIG (equipo del Grupo 4)', prioridad: 'Media',
    proposito: 'Incorporar a la base espacial nuevas oficinas, entradas, extintores o servicios relevados en campo.',
    descripcion: 'Digitalización de puntos sobre el mapa con sus atributos; la geometría se guarda en WGS 84 (EPSG:4326).',
    pre: 'El usuario ingresó al "Acceso del equipo" con un token de edición válido (versión con servidor).',
    flujo: ['El administrador abre "Acceso del equipo" e ingresa el token.',
      'Elige el tipo de elemento: oficina, extintor, entrada o servicio.',
      'Pulsa "Marcar en el mapa" y hace clic en la ubicación exacta.',
      'Completa los atributos (nombre, dependencia, clasificación o detalle) y pulsa "Guardar".',
      'La API inserta la geometría con ST_SetSRID(ST_MakePoint(lon, lat), 4326); un trigger asigna automáticamente el edificio que la contiene (ST_DWithin 5 m).',
      'El mapa se recarga mostrando el nuevo elemento.'],
    post: 'El elemento queda registrado y disponible para todas las consultas.',
    exc: ['Token inválido → la API responde 401 y no se guarda nada.', 'Coordenadas fuera de rango → la API responde 422.'] },
  { id: 'CU07', nombre: 'Editar atributos de una oficina', actor: 'Administrador SIG', prioridad: 'Media',
    proposito: 'Mantener actualizada la información alfanumérica y la ubicación de cada oficina.',
    descripcion: 'Formulario de edición de atributos y opción para mover la oficina en el mapa.',
    pre: 'El administrador está en modo equipo.',
    flujo: ['El administrador toca una oficina en el mapa.',
      'El sistema muestra el formulario con nombre, sigla, clasificación, dependencia, función, trámites, responsable, horario, contacto, indicaciones y foto.',
      'El administrador modifica los campos y pulsa "Guardar".',
      'La API (PATCH /api/oficinas/{id}) actualiza solo los campos permitidos.',
      'Si elige "Mover en el mapa", hace clic en la nueva posición; la API actualiza la geometría, la fecha y el método de captura, y recalcula el edificio.'],
    post: 'La ficha pública refleja los datos actualizados.',
    exc: ['Se intenta modificar un campo no permitido → la API responde 422 indicando los campos editables.'] },
  { id: 'CU08', nombre: 'Consultar tabla de infraestructura y exportar capas', actor: 'Administrador SIG / Docente', prioridad: 'Alta',
    proposito: 'Consolidar los datos de la capa y entregarlos en formatos estándar para su integración con las demás capas del plano universitario.',
    descripcion: 'Resumen por capa (cantidades, superficies y longitudes), tabla de oficinas, descargas CSV, GeoJSON y Shapefile, e impresión del plano digital.',
    pre: 'La aplicación está cargada.',
    flujo: ['El usuario abre la pestaña "Datos".',
      'El sistema muestra la tabla de infraestructura: puntos (oficinas, entradas, servicios, extintores), líneas (senderos, vías internas, escaleras con su longitud) y polígonos (edificios, canchas, jardines, parqueos y campus con su superficie).',
      'Se lista la tabla de oficinas con código, nombre, área, edificio y coordenadas.',
      'El usuario descarga cada capa en CSV, GeoJSON (RFC 7946) o Shapefile (.shp, .dbf, .prj en WGS 84) para ArcMap o QGIS, o pulsa «Exportar todo para ArcMap (ZIP)» y obtiene las 5 capas juntas en los tres formatos.',
      'Opcionalmente pulsa "Imprimir plano digital (PDF)" y obtiene el plano con leyenda, escala, norte y cajetín del grupo.'],
    post: 'El usuario dispone de la tabla de infraestructura y de las capas en formatos interoperables.',
    exc: ['Sin conexión → las descargas no están disponibles hasta recuperar la red.'] },
  { id: 'CU09', nombre: 'Consultar a la guía que habla', actor: 'Visitante', prioridad: 'Media',
    proposito: 'Que el visitante pregunte con su voz o por escrito dónde hacer un trámite y reciba una respuesta hablada, corta y con datos de la base.',
    descripcion: 'Una guía animada (avatar) escucha la pregunta, busca el trámite exacto en la base de datos y, si la pregunta es libre, pide a una IA local (Ollama) que elija solo la oficina; responde con voz de mujer (Paulina), abre la ficha y ofrece la ruta.',
    pre: 'La aplicación está cargada. Para hablar, el navegador permite el micrófono; la IA local es opcional.',
    flujo: ['El visitante abre la guía que habla y pregunta por voz o por escrito (por ejemplo, "¿dónde saco mi certificado de no deudor?").',
      'El sistema busca el trámite en la base de datos; si lo encuentra, obtiene la oficina, la ventanilla y el costo.',
      'Si no hay un trámite exacto, envía la pregunta a la IA local, que solo elige la oficina; el sistema valida la respuesta con la base.',
      'La guía responde en voz alta y en texto, corto y claro (por ejemplo, "Ventanilla 2, cuesta 30 bolivianos") y abre la ficha de la oficina.',
      'La guía pregunta si quiere la ruta; si el visitante dice "sí", se dibuja la ruta a pie (para Registro y Trámites, primero a la caseta de informaciones).'],
    post: 'El visitante sabe dónde y cómo hacer su trámite, con la ficha abierta y, si lo pidió, la ruta dibujada.',
    exc: ['Sin micrófono o sin permiso → el visitante escribe la pregunta.', 'IA local apagada → se usa la búsqueda normal en la base.', 'Pregunta sin respuesta → la guía lo dice y sugiere buscar por nombre.'] },
];

const OFICINAS = [
  ['VR1-001', 'Vicerrectorado', 'Edificio Roma, C. Venezuela 40', '-17.778305', '-63.191454'],
  ['VR1-002', 'Dpto. de Educación a Distancia y Tecnología Educativa (DEDTE)', 'Módulo 144', '-17.779076', '-63.190657'],
  ['VR1-003', 'Dirección General de Posgrado', 'Av. Irala N.º 565, 5.º piso', '-17.792683', '-63.181935'],
  ['VR1-004', 'Dirección Universitaria de Bienestar Social (DUBS)', 'Edificio DUBS', '-17.775969', '-63.198756'],
  ['VR1-005', 'Dirección de Calidad Académica y Acreditación (DICAA)', 'Junto al Vicerrectorado', '-17.778224', '-63.191491'],
  ['VR1-006', 'Admisión Estudiantil', 'Módulo PAB/PSA', '-17.776818', '-63.190649'],
  ['VR1-007', 'Escalafón Docente', 'Módulo 152', '-17.777718', '-63.191632'],
  ['VR1-008', 'Evaluación y Acreditación', 'Av. 26 de Febrero', '-17.774571', '-63.192526'],
  ['VR1-009', 'Registro y Trámites', 'Ventanillas 01 a 12', '-17.777556', '-63.190528'],
  ['VR1-010', 'Títulos', 'Ventanillas de Registro y Trámites', '-17.777556', '-63.190528'],
  ['VR1-011', 'Dirección de Investigación, Ciencia, Innovación y Tecnología (DICIT)', 'Postgrado Humanidades', '-17.776173', '-63.190856'],
  ['VR1-012', 'Orientación Vocacional', 'Av. Santa Cruz #162, 2.º piso', '-17.777786', '-63.165458'],
  ['VR1-013', 'Dirección General de Posgrado · Certificaciones', 'Pabellón 126, Aula 4', '-17.778009', '-63.191062'],
];

const MAPEO = [
  ['clasificacion', [['codigo (PK)', 'TEXT', 'Código de la clase de ambiente (DESPACHO, DIRECCION, ATENCION, ADMINISTRATIVO, ACADEMICO, SERVICIO)'], ['nombre', 'TEXT', 'Nombre legible'], ['descripcion', 'TEXT', 'Descripción de la clase']]],
  ['dependencia', [['id (PK)', 'SERIAL', 'Identificador'], ['nombre', 'TEXT', 'Nombre oficial (uagrm.edu.bo)'], ['sigla', 'TEXT', 'Sigla (VR, DEDTE, DICAA…)'], ['nivel', 'SMALLINT', '0 Vicerrectorado · 1 dirección · 2 unidad'], ['padre_id (FK)', 'INT', 'Dependencia superior (árbol jerárquico)'], ['alcance', 'TEXT', 'seguro / condicional'], ['responsable', 'TEXT', 'Autoridad a cargo'], ['cargo', 'TEXT', 'Cargo de la autoridad']]],
  ['edificio', [['id (PK)', 'SERIAL', 'Identificador'], ['codigo', 'TEXT', 'Código del módulo (M-150…)'], ['nombre', 'TEXT', 'Nombre del módulo o edificio'], ['uso (FK)', 'TEXT', 'Clasificación del ambiente'], ['sede', 'TEXT', 'Sede (Ciudad Universitaria)'], ['nro_pisos', 'SMALLINT', 'Número de pisos'], ['area_m2', 'NUMERIC(12,2)', 'Superficie calculada con ST_Area (trigger)'], ['fuente', 'TEXT', 'Origen del dato (OSM way …)'], ['geom', 'GEOMETRY(POLYGON,4326)', 'Contorno del edificio']]],
  ['zona', [['id (PK)', 'SERIAL', 'Identificador'], ['tipo', 'TEXT', 'campus / cancha / jardín / parqueo'], ['nombre', 'TEXT', 'Nombre'], ['detalle', 'TEXT', 'Deporte u otro detalle'], ['area_m2', 'NUMERIC(12,2)', 'Superficie calculada con ST_Area'], ['fuente', 'TEXT', 'Origen del dato'], ['geom', 'GEOMETRY(POLYGON,4326)', 'Polígono']]],
  ['via', [['id (PK)', 'SERIAL', 'Identificador'], ['tipo', 'TEXT', 'sendero / vía interna / escalera'], ['nombre', 'TEXT', 'Nombre'], ['superficie', 'TEXT', 'Tipo de superficie'], ['longitud_m', 'NUMERIC(10,2)', 'Longitud calculada con ST_Length (trigger)'], ['fuente', 'TEXT', 'Origen del dato'], ['geom', 'GEOMETRY(LINESTRING,4326)', 'Trazo de la vía']]],
  ['oficina', [['id (PK)', 'SERIAL', 'Identificador'], ['codigo', 'TEXT', 'Código único con prefijo de la capa (VR1-001…)'], ['nombre', 'TEXT', 'Nombre oficial'], ['nombre_alterno', 'TEXT', 'Nombre en otras fuentes (Google Maps, OSM)'], ['sigla', 'TEXT', 'Sigla'], ['clasificacion (FK)', 'TEXT', 'Clase de ambiente'], ['dependencia_id (FK)', 'INT', 'Unidad del árbol del Vicerrectorado'], ['edificio_id (FK)', 'INT', 'Edificio que la contiene (asignado por trigger)'], ['funcion / tramites / indicaciones', 'TEXT', 'Información para el visitante'], ['responsable / cargo_responsable', 'TEXT', 'Encargado de la oficina'], ['horario / telefono / email / web / foto', 'TEXT', 'Contacto y fotografía'], ['piso', 'TEXT', 'Piso o ambiente'], ['precision_m', 'NUMERIC(5,1)', 'Precisión estimada de la posición'], ['metodo_captura / fecha_captura', 'TEXT / DATE', 'Fuente y fecha del levantamiento'], ['geom', 'GEOMETRY(POINT,4326)', 'Ubicación de la oficina']]],
  ['punto', [['id (PK)', 'SERIAL', 'Identificador'], ['tipo', 'TEXT', 'entrada / extintor / servicio'], ['subtipo', 'TEXT', 'Ventanilla, baño, comedor, salida de emergencia…'], ['nombre', 'TEXT', 'Nombre'], ['descripcion', 'TEXT', 'Horario u observación'], ['edificio_id (FK)', 'INT', 'Edificio asignado por trigger'], ['fuente / fecha', 'TEXT / DATE', 'Origen y fecha'], ['geom', 'GEOMETRY(POINT,4326)', 'Ubicación']]],
];

const esquema = fs.readFileSync(path.join(PROY, 'db/01_esquema.sql'), 'utf8');

// ---------- documento ----------
const contenido = [];
const add = (...x) => x.flat().forEach(e => contenido.push(e));

// Carátula
const centro = (txt, o = {}) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: o.after ?? 60 }, children: [new TextRun({ text: txt, font: o.font || 'Times New Roman', size: o.size || 24, bold: o.bold !== false })] });
add(centro('“UNIVERSIDAD AUTÓNOMA GABRIEL RENÉ MORENO”'),
  centro('FACULTAD DE INGENIERÍA DE CIENCIAS DE LA COMPUTACIÓN Y'),
  centro('TELECOMUNICACIONES', { after: 300 }),
  imagen(path.join(W, 'logo-000.png'), 190),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 200, after: 200 }, children: [new TextRun({ text: 'GRUPO 4', font: FUENTE, size: 32, bold: true })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 500 }, children: [new TextRun({ text: '“Propuesta de Desarrollo SIG: Mapa de las Oficinas Administrativas del Vicerrectorado (1) de la UAGRM”', font: FUENTE, size: 30, bold: true })] }),
  P([t('MATERIA: ', { bold: true }), t('Sistemas de Información Geográfica - INF442-SA')], { align: AlignmentType.LEFT, after: 80 }),
  P([t('DOCENTE: ', { bold: true }), t('Ing. Franklin Calderón Flores')], { align: AlignmentType.LEFT, after: 80 }),
  P([t('TEMA: ', { bold: true }), t('4 · Oficinas Administrativas del Vicerrectorado (1)')], { align: AlignmentType.LEFT, after: 80 }),
  P([t('ESTUDIANTES:', { bold: true })], { align: AlignmentType.LEFT, after: 200 }),
  tabla(['NOMBRE COMPLETO', 'REGISTRO'], [
    ['Alaca Pedro', ''], ['Corrales Ferrel Brad Alexander', ''], ['Fernandez Jose Alberto', ''],
    ['Otsubo Alurralde Carlos Diego', ''], ['Quenta Callejas Yohan Sebastian', '']], [5200, 3000], { fillCab: 'D6E4EA', centrar: [1] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 700 }, children: [new TextRun({ text: 'SANTA CRUZ – BOLIVIA', font: 'Times New Roman', size: 24, bold: true })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '2026', font: 'Times New Roman', size: 24, bold: true })] }),
  salto());

// Índice
add(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 300 }, children: [new TextRun({ text: 'ÍNDICE', font: FUENTE, size: 24, bold: true })] }),
  new TableOfContents('Índice', { hyperlink: true, headingStyleRange: '1-3' }), salto());

// Introducción
add(H1('Introducción'),
  P('La Ciudad Universitaria de la Universidad Autónoma Gabriel René Moreno (UAGRM) reúne decenas de módulos, pabellones y oficinas distribuidos en más de 46 hectáreas. Cada semestre, miles de estudiantes, docentes y visitantes necesitan realizar trámites ante las unidades del Vicerrectorado —títulos, certificados de notas, admisión, escalafón docente, becas o posgrado— y la primera dificultad que enfrentan es, simplemente, saber dónde queda la oficina que los atiende.'),
  P('Hoy esa información está dispersa: la página oficial de la universidad presenta el organigrama de las unidades pero no su ubicación física, los mapas comerciales contienen fichas incompletas o desactualizadas, y la orientación depende de preguntar a otras personas en el propio campus. El resultado es tiempo perdido, filas en la ventanilla equivocada y una experiencia poco amigable para quien llega por primera vez.'),
  P('Los Sistemas de Información Geográfica (SIG) permiten resolver este problema integrando en una sola herramienta la ubicación georreferenciada de cada oficina y su información alfanumérica, y ofreciendo consultas espaciales como la búsqueda de la oficina más cercana, la identificación de lo que existe dentro de un edificio o en un radio determinado, y la navegación peatonal hasta el destino.'),
  P('El presente proyecto, correspondiente al tema 4 del proyecto de la materia (Oficinas Administrativas del Vicerrectorado, parte 1), desarrolla un plano digital y una aplicación web —¿Dónde queda?— que muestra las doce unidades del Vicerrectorado sobre el mapa del campus, con su información alfanumérica, trámites y costos, y con las capas vectoriales exigidas: puntos (oficinas, entradas, extintores y servicios), líneas (senderos y vías internas) y polígonos (edificios, canchas y jardines), todo en el sistema de referencia WGS 84.'),
  P('A lo largo de este documento se desarrolla la definición del problema, la captura de requisitos mediante casos de uso, el análisis de la arquitectura, el diseño de la base de datos espacial y de la interfaz, y los aspectos técnicos de su implementación, evidenciando el aporte que la tecnología SIG puede brindar a la orientación de la comunidad universitaria.'),
  salto());

// Capítulo 1
add(H1('Capítulo 1: Definición del Problema'),
  H2('1.1. Antecedentes'),
  P('La orientación dentro de la Ciudad Universitaria se ha resuelto tradicionalmente con letreros en los módulos, carteleras impresas y la consulta directa a personal o compañeros. Estos mecanismos funcionan para quien ya conoce el campus, pero resultan insuficientes para estudiantes nuevos, docentes de otras facultades o visitantes externos.'),
  P('La UAGRM publica en su sitio web el árbol de unidades administrativas del Vicerrectorado (DEDTE, Dirección General de Posgrado, DUBS, DICAA con sus unidades de Admisión Estudiantil, Escalafón Docente, Evaluación y Acreditación, Registro y Trámites y Títulos, DICIT y Orientación Vocacional), pero no indica dónde se encuentra físicamente cada una. Por otra parte, plataformas como Google Maps u OpenStreetMap contienen algunas de estas oficinas con nombres distintos, sin datos de atención y sin la jerarquía institucional.'),
  P('Los Sistemas de Información Geográfica permiten trabajar con información vectorial (puntos, líneas y polígonos) y ejecutar operaciones espaciales —distancias, contención, proximidad— que los sistemas de información convencionales no contemplan de forma nativa, lo que los convierte en la herramienta adecuada para este problema.'),
  H2('1.2. Descripción del problema'),
  P('No existe actualmente una herramienta que permita a la comunidad universitaria localizar las oficinas del Vicerrectorado de la UAGRM, conocer qué trámites atiende cada una, sus requisitos y costos, y llegar hasta ellas. Esta carencia obliga a depender de la memoria propia o de terceros, provoca desplazamientos innecesarios entre módulos y filas en ventanillas equivocadas.'),
  P('La ausencia de una base de datos geográfica de estas oficinas impide, además, responder preguntas espaciales básicas —¿cuál es la oficina más cercana?, ¿qué oficinas hay en este edificio?, ¿dónde está la salida de emergencia?— y dificulta la integración de esta información en el plano digital universitario que el curso construye por capas.'),
  H2('1.3. Situación problemática'),
  B('Localización: ', 'la ubicación de las oficinas depende de preguntar en el campus; no existe una fuente oficial georreferenciada.'),
  B('Información: ', 'el organigrama oficial no indica trámites, costos, horarios ni responsables; las carteleras solo pueden leerse estando frente a la oficina.'),
  B('Fuentes dispersas: ', 'las fichas de mapas comerciales usan nombres distintos a los oficiales y no reflejan la estructura del Vicerrectorado.'),
  B('Herramientas SIG: ', 'no existen capas vectoriales del campus en WGS 84 que permitan consultas espaciales ni la integración con las demás capas del plano universitario.'),
  H2('1.4. Situación deseada'),
  P('Se aspira a contar con una aplicación web, accesible desde cualquier celular o computadora, en la que una persona escriba el trámite que necesita —por ejemplo "título" o "kardex"— y obtenga de inmediato la oficina que lo atiende, su ubicación en el mapa, sus datos de atención, los requisitos y costos, y una ruta a pie desde donde se encuentre. Al mismo tiempo, la información debe estar almacenada en una base de datos espacial estándar que pueda exportarse e integrarse con las demás capas del plano digital universitario.'),
  H2('1.5. Objetivos del proyecto'),
  P([t('Objetivo general:', { bold: true })], { after: 60 }),
  P('Diseñar e implementar un Sistema de Información Geográfica que permita localizar y consultar las oficinas administrativas del Vicerrectorado de la UAGRM mediante una aplicación web con consultas espaciales y alfanuméricas, sobre datos vectoriales en WGS 84.'),
  P([t('Objetivos específicos:', { bold: true })], { after: 60 }),
  numerada(['Crear una base de datos geoespacial (PostgreSQL + PostGIS) que almacene las oficinas del Vicerrectorado como puntos, los edificios, canchas y jardines como polígonos y los senderos y vías internas como líneas.',
    'Recopilar y georreferenciar la ubicación y la información alfanumérica de las doce unidades del Vicerrectorado, combinando fuentes oficiales, cartografía abierta y levantamiento de campo con GPS.',
    'Desarrollar una aplicación web que permita buscar oficinas por trámite, consultar su ficha y obtener una ruta peatonal, adaptable a celulares Android e iOS.',
    'Implementar consultas espaciales (vecino más cercano, proximidad por radio, contención en polígonos y cálculo de superficies y longitudes) y la exportación de las capas en formatos estándar (GeoJSON y Shapefile).']),
  H2('1.6. Recursos a usar'),
  H3('1.6.1. Software (Stack Tecnológico Definido)'),
  vinetas([['Base de datos: ', 'PostgreSQL 16 con la extensión PostGIS 3.4 para almacenar geometrías (POINT, LINESTRING, POLYGON, SRID 4326) y ejecutar consultas espaciales.'],
    ['Backend: ', 'FastAPI (Python 3.12) con Uvicorn y psycopg 3, que expone una API REST con respuestas GeoJSON (RFC 7946).'],
    ['Frontend web (mapas): ', 'HTML, CSS y JavaScript con Leaflet 1.9 para la visualización del mapa interactivo, renderizado en canvas para las capas de edificios y vías.'],
    ['Datos base: ', 'OpenStreetMap (teselas y extracción de módulos, vías y áreas mediante la API Overpass).'],
    ['Exportación: ', 'pyshp para generar Shapefile (.shp, .dbf, .prj) compatibles con ArcMap y QGIS.'],
    ['Contenedores y publicación: ', 'Docker Compose para el entorno con servidor y GitHub Pages para la versión pública.'],
    ['Modelado: ', 'Enterprise Architect 17 para los diagramas UML.']]),
  H3('1.6.2. Hardware'),
  vinetas(['Computadoras para el desarrollo, la administración de la base de datos y la digitalización.',
    'Celulares con GPS para el levantamiento de campo y para las pruebas en Android e iOS.',
    'Servidor o computadora con Docker para la versión con base de datos y edición.']),
  H3('1.6.3. Humanos'),
  tabla(['Integrante', 'Rol en el proyecto'], [
    ['Otsubo Alurralde Carlos Diego', 'Líder del grupo · análisis del problema, requisitos y coordinación con el docente'],
    ['Alaca Pedro', 'Desarrollo de la aplicación web y la API · despliegue'],
    ['Quenta Callejas Yohan Sebastian', 'Captura de datos geográficos · levantamiento de campo y calidad del dato'],
    ['Fernandez Jose Alberto', 'Base de datos espacial · modelo, PostGIS y consultas'],
    ['Corrales Ferrel Brad Alexander', 'Interfaz, leyenda y pruebas en dispositivos']], [3600, 5426], { primeraNegrita: true }),
  P('', { after: 60 }),
  H3('1.6.4. Económicos'),
  vinetas(['Software: costo cero, todas las herramientas son libres o gratuitas (PostgreSQL, PostGIS, FastAPI, Leaflet, OpenStreetMap).',
    'Publicación: costo cero, la versión pública se aloja en GitHub Pages.',
    'Levantamiento de campo: transporte al campus y datos móviles del celular de los integrantes.']),
  H2('1.7. Metodología de desarrollo'),
  P([t('Fase 1: Recopilación y preparación de datos', { bold: true })], { after: 60 }),
  P('Obtención del árbol oficial de unidades del Vicerrectorado en uagrm.edu.bo; extracción desde OpenStreetMap (API Overpass) de los módulos, senderos, vías internas, canchas, jardines, parqueos, entradas y servicios del campus; ubicación de las oficinas mediante fichas de mapas y páginas oficiales; y levantamiento de campo con GPS en el Departamento de Registro y Trámites (secretaría, entrada, archivos, área legal, doce ventanillas y salida de emergencia, con fotografías y carteleras de trámites).', { indent: 300 }),
  P([t('Fase 2: Diseño de la base de datos', { bold: true })], { after: 60 }),
  P('Modelado de las capas vectoriales —oficinas y puntos de interés como puntos, vías como líneas, edificios y zonas como polígonos— junto con los datos alfanuméricos asociados: dependencias, clasificación de ambientes, trámites, responsables y fuentes.', { indent: 300 }),
  P([t('Fase 3: Desarrollo del sistema', { bold: true })], { after: 60 }),
  P('Implementación de la API con FastAPI, la base de datos espacial en PostgreSQL + PostGIS y la aplicación web con Leaflet, incluyendo portada, buscador, fichas, consultas espaciales, edición del equipo, tabla de infraestructura y exportación.', { indent: 300 }),
  P([t('Fase 4: Análisis espacial y pruebas', { bold: true })], { after: 60 }),
  P('Validación de las consultas espaciales (contención, proximidad, vecino más cercano, superficies y longitudes), de los archivos Shapefile exportados y de la aplicación en escritorio, iPhone (simulador iOS) y Android (Chrome), y publicación en GitHub Pages.', { indent: 300 }),
  salto());

// Capítulo 2
add(H1('Capítulo 2: Captura de Requisitos'),
  H2('2.1. Requerimientos Funcionales'),
  P('A continuación se describen las funciones esenciales que el sistema debe cumplir para localizar y consultar las oficinas del Vicerrectorado:'),
  P([t('Consulta de oficinas', { bold: true })], { after: 60 }),
  RF(['El sistema debe permitir buscar oficinas por nombre, sigla, trámite, función o responsable, sin distinguir tildes ni mayúsculas, con sugerencias mientras se escribe.',
    'El sistema debe mostrar un directorio de todas las oficinas agrupadas por área del Vicerrectorado.',
    'Cada oficina debe tener una ficha con dependencia, función, ubicación, horario, responsable, contacto, trámites, costos y avisos.']),
  P([t('Consultas espaciales', { bold: true })], { after: 60 }),
  RF(['El sistema debe encontrar la oficina más cercana a la posición GPS del usuario (vecino más cercano).',
    'El sistema debe listar las oficinas y puntos de interés dentro de un radio dado (ST_DWithin).',
    'El sistema debe mostrar qué contiene un edificio, cancha o jardín seleccionado y su superficie (ST_DWithin con tolerancia de borde, ST_Area).',
    'El sistema debe calcular la distancia entre dos oficinas (ST_Distance) y dibujar el tramo.']),
  P([t('Información y navegación', { bold: true })], { after: 60 }),
  RF(['El sistema debe calcular y dibujar la ruta a pie más corta hasta la oficina sobre la red de senderos del campus (Dijkstra) y por las calles cuando el visitante está fuera del campus.',
    'El sistema debe permitir compartir el enlace directo a una oficina.',
    'El sistema debe ofrecer una guía que habla, a la que se le pregunta por voz o por escrito por un trámite, y que abre la oficina, indica la ventanilla y el costo cuando se conocen y traza la ruta.']),
  P([t('Capas vectoriales del enunciado', { bold: true })], { after: 60 }),
  RF(['Puntos: oficinas, entradas, extintores y servicios.', 'Líneas: senderos y vías internas, con su longitud.', 'Polígonos: edificios, canchas y jardines, con su superficie.',
    'Leyenda, escala, norte y sistema de referencia visibles en el mapa.']),
  P([t('Gestión de datos espaciales', { bold: true })], { after: 60 }),
  RF(['El equipo debe poder digitalizar oficinas, entradas, extintores y servicios sobre el mapa.', 'El equipo debe poder editar los atributos y mover la ubicación de una oficina.']),
  P([t('Reportes y exportación', { bold: true })], { after: 60 }),
  RF(['El sistema debe mostrar la tabla de infraestructura con cantidades, superficies y longitudes por capa.', 'El sistema debe exportar cada capa en CSV, GeoJSON y Shapefile, y permitir imprimir el plano digital con leyenda.']),
  H2('2.2. Requerimientos No Funcionales'),
  P('Los siguientes parámetros definen el nivel de calidad y desempeño esperado del sistema:'),
  RNF([['Precisión: ', 'todas las geometrías en WGS 84 (EPSG:4326); error de posición de hasta 5 m en los puntos levantados con GPS en campo y de hasta 15 m en los digitalizados sobre OpenStreetMap e imagen satelital; en ambos casos suficiente para identificar el edificio correcto (cada punto guarda su error en precision_m).'],
    ['Rendimiento: ', 'carga inicial menor a 3 segundos (la versión pública pesa menos de 1 MB; la guía 3D se descarga solo cuando se abre) y respuesta de las consultas espaciales menor a 1 segundo.'],
    ['Compatibilidad: ', 'la aplicación debe funcionar en navegadores modernos de computadora y en celulares Android e iOS, con diseño adaptable (responsive).'],
    ['Disponibilidad: ', 'la versión pública se sirve desde la red de distribución de GitHub Pages, sin servidor propio, y se puede instalar en el celular para usarla sin internet (mapa, consultas, ruta y guía con IA).'],
    ['Interoperabilidad: ', 'intercambio en GeoJSON (RFC 7946) y Shapefile para integrarse con las demás capas del plano universitario y con ArcMap o QGIS.'],
    ['Usabilidad: ', 'uso en tres pasos (buscar, ubicar, llegar), lenguaje simple y búsqueda tolerante a tildes; en el celular ningún control se encima sobre otro (al abrir capas, leyenda o la guía se ocultan los controles que quedarían debajo), el panel de capas se abre solo al tocarlo y separa «Mapa de fondo» de «Capas del SIG», y los campos de texto no provocan acercamiento automático de la pantalla. Revisado en computadora y en iPhone, en tema claro y oscuro.'],
    ['Seguridad: ', 'la edición de datos requiere un token; la versión pública es de solo lectura.'],
    ['Privacidad: ', 'no se publican datos personales de terceros (listas de estudiantes, conversaciones ni fotografías con rostros); la voz y las preguntas a la guía se procesan en el propio equipo, sin enviarse a servicios externos.']]),
  H2('2.3. Actores del Sistema'),
  P([t('Visitante', { bold: true })], { after: 60 }),
  vinetas(['Estudiante, docente o persona externa que necesita realizar un trámite.', 'Busca oficinas, consulta fichas, obtiene rutas y realiza consultas espaciales.']),
  P([t('Administrador SIG', { bold: true })], { after: 60 }),
  vinetas(['Integrante del equipo responsable de los datos.', 'Digitaliza elementos, edita atributos y exporta las capas.']),
  P([t('Docente', { bold: true })], { after: 60 }),
  vinetas(['Consulta la tabla de infraestructura y descarga las capas para integrarlas al plano digital universitario.']),
  P([t('Servicios externos', { bold: true })], { after: 60 }),
  vinetas(['OpenStreetMap: provee las teselas del mapa base y la cartografía de los módulos del campus.', 'OSRM (servicio de rutas de OpenStreetMap): calcula el tramo a pie por las calles cuando el visitante está fuera del campus.', 'Google Maps: alternativa para abrir la ruta en la aplicación de mapas del dispositivo.', 'Ollama (opcional, local): modelo de lenguaje que interpreta preguntas libres para la guía; solo elige la oficina y los datos salen de la base.']),
  H2('2.4. Identificar Casos de uso'),
  ...CU.map(c => new Paragraph({ numbering: { reference: 'vineta', level: 0 }, spacing: { after: 60 }, children: [t(c.id + ': ', { bold: true }), t(c.nombre)] })),
  H2('2.5. Priorizar Casos de Uso'),
  tabla(['SIGLA', 'CASO DE USO', 'PRIORIDAD'], CU.map(c => [c.id, c.nombre, c.prioridad]), [1200, 6126, 1700], { fillCab: '1F3B8C', colorCab: 'FFFFFF', primeraNegrita: true, centrar: [0, 2] }),
  salto(),
  H2('2.6. Detallar Casos de Uso'),
  ...CU.flatMap(casoDeUso),
  H2('2.7. Estructurar Modelos de Caso de Uso'),
  imagen(UML('general.png'), 470, 'Figura 1. Modelo general de casos de uso'),
  salto());

// Capítulo 3
let nf = 1; const F = s => `Figura ${++nf}. ${s}`;
const PKN = ['Consultas geográficas', 'Información de oficinas', 'Gestión de datos espaciales', 'Reportes y exportación'];
const CUNOM = CU.map(c => c.nombre);
add(H1('Capítulo 3: Análisis'),
  H2('3.1. Análisis de la arquitectura'),
  H3('3.1.1. Identificación de paquetes'),
  imagen(UML('paquetes.png'), 600, F('Identificación de paquetes')),
  H3('3.1.2. Relación de paquetes con Casos de Uso'),
  ...PKN.flatMap((n, i) => [P([t(n, { bold: true })], { after: 60, keepNext: true }), ...imagen(UML(`rel${i}.png`), 470)]),
  H3('3.1.3. Vista de paquetes'),
  ...PKN.flatMap((n, i) => [P([t(n, { bold: true })], { after: 60, keepNext: true }), ...imagen(UML(`vista${i}.png`), 330)]),
  salto());

// Capítulo 4
const EV = (filas) => tabla(['Elemento', 'Dónde corre realmente', 'Evidencia (archivo:línea)'], filas, [3000, 2800, 3226], { primeraNegrita: true });
add(H1('Capítulo 4: Diseño'),
  H2('4.1. Arquitectura del Sistema'),
  H3('4.1.1. Diseño Físico'),
  imagen(UML('despliegue.png'), 600, F('Diagrama de despliegue (UML 2.5)')),
  H3('4.1.2. Diseño Lógico'),
  P([t('Paquetes en 4 capas', { bold: true })], { after: 60, keepNext: true }),
  imagen(UML('capas.png'), 600, F('Paquetes en 4 capas')),
  P([t('Diagrama de clases de diseño', { bold: true })], { after: 60, keepNext: true }),
  imagen(UML('clases.png'), 600, F('Diagrama de clases de diseño')),
  P([t('Diagramas de secuencia', { bold: true })], { after: 60, keepNext: true }),
  ...CU.flatMap((c, i) => [P([t(`${c.id}: ${c.nombre}`, { bold: true })], { after: 60, keepNext: true }), ...imagen(UML(`sq${i + 1}.png`), 600, F(`Secuencia de ${c.id}`))]),
  P([t('Máquinas de estados', { bold: true })], { after: 60, keepNext: true }),
  imagen(UML('st_oficina.png'), 560, F('Máquina de estados de Oficina')),
  imagen(UML('st_punto.png'), 460, F('Máquina de estados de Punto')),
  P([t('Diagrama de componentes', { bold: true })], { after: 60, keepNext: true }),
  imagen(UML('componentes.png'), 600, F('Diagrama de componentes con interfaces ofrecidas y requeridas')),
  H2('4.2. Diseño de Base de Datos (Modelo E-R)'),
  imagen(UML('er.png'), 520, F('Modelo entidad-relación de la base de datos espacial')),
  H2('4.3. Diseño de Interfaz'),
  imagen(CAP('escritorio-portada.png'), 600, F('Portada en computadora')),
  imagen(CAP('escritorio-mapa.png'), 600, F('Mapa del campus con las oficinas, panel de exploración e indicadores')),
  imagen(CAP('escritorio-ficha.png'), 600, F('Ficha de Registro y Trámites con foto del levantamiento de campo')),
  imagen(CAP('escritorio-ficha-vicerrectorado.png'), 600, F('Ficha del Vicerrectorado con su fotografía')),
  imagen(CAP('escritorio-ficha-orientacion.png'), 600, F('Ficha de Orientación Vocacional con su fotografía')),
  imagen(CAP('escritorio-ficha-bienestar.png'), 600, F('Ficha de la Dirección Universitaria de Bienestar Social con su fotografía')),
  imagen(CAP('escritorio-datos.png'), 600, F('Pestaña Datos: descargas por capa y botón «Exportar todo para ArcMap (ZIP)»')),
  imagen(CAP('escritorio-guia.png'), 600, F('Guía que habla (CU09): responde «¿dónde saco mi certificado de no deudor?» con ventanilla y costo, y abre la ficha')),
  tablaImagenes([CAP('ios-portada.png'), CAP('ios-resultados.png'), CAP('ios-ficha.png')], ['iPhone · portada', 'iPhone · resultados', 'iPhone · ficha']),
  tablaImagenes([CAP('ios-ficha-orientacion.png'), CAP('ios-guia.png')], ['iPhone · ficha con foto', 'iPhone · guía que habla']),
  P('', { after: 80 }),
  H2('4.4. Mapeo'),
  ...MAPEO.flatMap(([n, campos], i) => [titTabla(`Tabla ${i + 1}. Tabla “${n}”:`), tabla(['Campo', 'Tipo', 'Descripción'], campos, [2700, 2500, 3826], { primeraNegrita: true }), P('', { after: 80 })]),
  H2('4.5. Script'),
  ...codigo('-- ============================================================\n-- Script de creación de la Base de Datos\n-- SIG · Oficinas Administrativas del Vicerrectorado (1) · PostgreSQL + PostGIS\n-- ============================================================\n' + esquema.trim()),
  salto());

function tablaImagenes(archivos, etiquetas) {
  const ancho = Math.floor(ANCHO / archivos.length);
  return new Table({ width: { size: ANCHO, type: WidthType.DXA }, columnWidths: archivos.map(() => ancho), rows: [
    new TableRow({ children: archivos.map((f, i) => { const buf = fs.readFileSync(f), s = tam(buf, f), w = 185;
      return new TableCell({ width: { size: ancho, type: WidthType.DXA }, borders: { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } },
        children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new ImageRun({ data: buf, type: f.endsWith('.png') ? 'png' : 'jpg', transformation: { width: w, height: Math.round(w * s.h / s.w) } })] }),
          new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 60 }, children: [t(etiquetas[i], { size: 18, italics: true, color: '555555' })] })] }); }) })] });
}

// Capítulo 5
add(H1('Capítulo 5: Implementación'),
  H2('5.1. Configuración del Entorno'),
  tabla(['Componente', 'Versión / detalle'], [
    ['PostgreSQL + PostGIS', '16 + 3.4 (imagen postgis/postgis:16-3.4)'], ['Python', '3.12'], ['FastAPI / Uvicorn', '0.115.6 / 0.32.1'], ['psycopg', '3.2.3'],
    ['pyshp', '2.3.1 (exportación Shapefile)'], ['Leaflet', '1.9.4'], ['Docker / Docker Compose', 'Versión estable más reciente'],
    ['Hosting público', 'GitHub Pages (sitio estático)'], ['Repositorio', 'github.com/Gris999/sig-vicerrectorado']], [3600, 5426], { fillCab: '4F81BD', colorCab: 'FFFFFF', primeraNegrita: true }),
  P('', { after: 60 }),
  P([t('Variables de entorno (.env)', { bold: true })], { after: 60 }),
  ...codigo('ADMIN_TOKEN=<token_de_edicion_del_equipo>\nDATABASE_URL=postgresql://sig:sig@db:5432/sig'),
  P([t('Orquestación con Docker Compose', { bold: true })], { after: 60 }),
  P('La API y la base de datos corren en contenedores independientes; los scripts de la carpeta db/ se ejecutan automáticamente al crear la base.'),
  ...codigo(fs.readFileSync(path.join(PROY, 'docker-compose.yml'), 'utf8').trim()),
  P([t('Publicación en GitHub Pages', { bold: true })], { after: 60 }),
  P('El script scripts/publicar_estatico.py consulta la API local, exporta cada capa a GeoJSON y genera las descargas CSV, GeoJSON y Shapefile en la carpeta site/. Esa carpeta se publica en la rama gh-pages del repositorio. En la versión publicada, el módulo estatico.js intercepta las llamadas a /api/ y resuelve en el navegador la búsqueda sin tildes, el vecino más cercano, la búsqueda por radio, la distancia y el punto dentro del polígono (distancia haversine y prueba par-impar), con los mismos resultados que PostGIS. La versión pública es de solo lectura.'),
  P([t('Dirección de la aplicación: ', { bold: true }), t('https://gris999.github.io/sig-vicerrectorado/')]),
  H2('5.2. Implementación de la Base de Datos Espacial'),
  P('La base de datos espacial se implementa sobre PostgreSQL con la extensión PostGIS habilitada, utilizando el sistema de referencia SRID 4326 (WGS 84) en todas las columnas geográficas, por ser el estándar exigido en el proyecto y el que utilizan los GPS y OpenStreetMap. Las superficies y longitudes se calculan en metros reales convirtiendo la geometría a geography.'),
  H3('Habilitación de la extensión espacial'),
  ...codigo('CREATE EXTENSION IF NOT EXISTS postgis;\nCREATE EXTENSION IF NOT EXISTS unaccent;  -- búsquedas sin importar tildes'),
  H3('Índices espaciales (GIST)'),
  P('Para que las consultas espaciales (ST_Contains, ST_DWithin y el vecino más cercano) sean eficientes, se crean índices GIST sobre las columnas de geometría:'),
  ...codigo('CREATE INDEX ON edificio USING GIST (geom);\nCREATE INDEX ON zona     USING GIST (geom);\nCREATE INDEX ON via      USING GIST (geom);\nCREATE INDEX ON oficina  USING GIST (geom);\nCREATE INDEX ON punto    USING GIST (geom);'),
  H3('Carga de capas desde OpenStreetMap'),
  P('El script scripts/osm_a_sql.py convierte la respuesta de la API Overpass en sentencias INSERT: cada módulo se carga como polígono en edificio; senderos, vías internas y escaleras como líneas en via; canchas, jardines, parqueos y el límite del campus como polígonos en zona; y entradas y servicios como puntos. Solo se conservan los elementos que intersectan el campus de la UAGRM:'),
  ...codigo("DELETE FROM via v WHERE NOT EXISTS (\n  SELECT 1 FROM zona c WHERE c.tipo = 'campus' AND ST_Intersects(c.geom, v.geom));"),
  H3('Consulta espacial: punto dentro del polígono'),
  P('Permite responder qué oficinas y puntos de interés hay dentro de un edificio o una zona seleccionada:'),
  ...codigo('SELECT o.codigo, o.nombre\nFROM oficina o\nJOIN edificio b ON ST_DWithin(b.geom::geography, o.geom::geography, 3)\nWHERE b.id = :edificio_id;'),
  H2('5.3. Lógica de Búsqueda y Consultas Espaciales (Algoritmo Principal)'),
  P('El algoritmo principal responde a la pregunta del visitante "¿dónde queda?" en dos niveles: primero una búsqueda alfanumérica tolerante a tildes y ordenada por relevancia, y luego consultas espaciales sobre la ubicación de las oficinas encontradas.'),
  H3('Parámetros del algoritmo'),
  tabla(['Parámetro', 'Valor por defecto', 'Justificación'], [
    ['Longitud mínima para sugerir', '2 caracteres', 'Evita sugerencias irrelevantes con una sola letra'],
    ['Normalización del texto', 'unaccent + ILIKE', '"titulo" y "título" devuelven lo mismo'],
    ['Orden de relevancia', 'Nombre > trámites > resto', 'Quien busca "título" encuentra primero la oficina de Títulos'],
    ['Oficinas más cercanas', '3 (KNN <->)', 'Ofrece alternativas sin saturar la pantalla'],
    ['Radios de búsqueda', '100 · 200 · 500 · 1000 m', 'Distancias caminables dentro del campus'],
    ['Velocidad a pie', '80 m por minuto', 'Estimación del tiempo de caminata mostrado']], [2700, 2300, 4026], { fillCab: '4F81BD', colorCab: 'FFFFFF', primeraNegrita: true }),
  P('', { after: 60 }),
  H3('Flujo del algoritmo'),
  numerada(['El visitante escribe el trámite; a partir de dos caracteres se consulta la API.',
    'La consulta normaliza el texto con unaccent y busca con ILIKE en nombre, nombre alterno, sigla, trámites, función, responsable y dependencia.',
    'Los resultados se ordenan: primero las coincidencias en el nombre o la sigla, luego en los trámites y por último por código.',
    'Al elegir una oficina se obtiene su geometría y se calculan con el operador KNN los puntos de interés más cercanos (entrada, baño y extintor).',
    'Para "Cerca de mí" se ordenan las oficinas por distancia a la posición GPS con el operador <-> (usa el índice GIST) y se calcula la distancia real con ST_Distance sobre geography.',
    'Para la búsqueda por radio se filtra con ST_DWithin sobre geography y se ordena por distancia.']),
  H3('Implementación (Python / FastAPI)'),
  ...codigo(`@app.get("/api/cercana")
def cercana(lat: float, lon: float, n: int = Query(1, ge=1, le=20)):
    x, y = pt(lat, lon)
    return fc(q(f"""SELECT {OF_COLS},
        round(ST_Distance(o.geom::geography,
              ST_SetSRID(ST_MakePoint(%s,%s),4326)::geography)::numeric,1) AS distancia_m
        {OF_FROM}
        ORDER BY o.geom <-> ST_SetSRID(ST_MakePoint(%s,%s),4326)
        LIMIT %s""", (x, y, x, y, n)))

@app.get("/api/radio")
def radio(lat: float, lon: float, metros: float = Query(200, gt=0, le=5000)):
    x, y = pt(lat, lon)
    return fc(q(f"""SELECT {OF_COLS} {OF_FROM}
        WHERE ST_DWithin(o.geom::geography,
              ST_SetSRID(ST_MakePoint(%s,%s),4326)::geography, %s)""", (x, y, metros)))`),
  P('El operador <-> aprovecha el índice GIST para ordenar por cercanía sin recorrer toda la tabla, y la conversión a geography garantiza que las distancias se expresen en metros reales sobre el elipsoide WGS 84.', { align: AlignmentType.JUSTIFIED }),
  salto());

add(H1('Conclusión'),
  P('El desarrollo del presente proyecto permitió diseñar e implementar un Sistema de Información Geográfica que localiza las oficinas administrativas del Vicerrectorado de la UAGRM y ofrece su información alfanumérica y consultas espaciales mediante una aplicación web accesible desde computadoras y celulares, cumpliendo así el objetivo general planteado.'),
  P('En cuanto a los objetivos específicos:'),
  vinetas(['Se creó una base de datos geoespacial en PostgreSQL + PostGIS con 13 oficinas (12 unidades del Vicerrectorado), 76 edificios (2 digitalizados por el grupo sobre imagen satelital), 52 zonas (campus, canchas, jardines y parqueos), 325 tramos de senderos y vías internas (22,2 km) y 66 puntos de interés (31 entradas y 35 servicios), todo en WGS 84, cumpliendo el primer objetivo específico.',
    'Se recopiló y georreferenció la información de las doce unidades combinando el árbol oficial de la UAGRM, OpenStreetMap, fichas de mapas y un levantamiento de campo con GPS en el Departamento de Registro y Trámites, que aportó la ubicación real, su jefatura, el correo institucional, las doce ventanillas, la salida de emergencia y la lista de trámites y certificados con sus costos, cumpliendo el segundo objetivo específico.',
    'Se desarrolló la aplicación web ¿Dónde queda?, con portada, búsqueda por trámite, fichas, ruta a pie calculada sobre la red de senderos (Dijkstra), una guía 3D que habla e interfaz adaptable, probada en computadora, iPhone y Android y publicada en GitHub Pages, cumpliendo el tercer objetivo específico.',
    'Se implementaron las consultas espaciales de vecino más cercano, proximidad, contención y cálculo de superficies y longitudes, junto con la exportación en GeoJSON y Shapefile compatible con ArcMap y QGIS, cumpliendo el cuarto objetivo específico.']),
  P('En conjunto, los resultados confirman que la tecnología SIG constituye un aporte real a la orientación de la comunidad universitaria y que la capa desarrollada puede integrarse con las demás capas del plano digital de la UAGRM.'),
  H1('Recomendaciones'),
  vinetas(['Completar el levantamiento de campo de las demás oficinas (horarios, responsables, fotografías y extintores) con el mismo procedimiento aplicado en Registro y Trámites.',
    'Confirmar con el docente si la Dirección General de Posgrado, DICAA y DICIT forman parte de esta capa o de las capas de Escuelas de Posgrado, Acreditación e Investigación, para evitar duplicidades con otros grupos.',
    'Coordinar con el grupo del tema Vicerrectorado (2) y con los demás grupos un formato común (GeoJSON en WGS 84 y códigos con prefijo de capa) para integrar el plano digital universitario.',
    'Gestionar con la Dirección y el Decanato la revisión del sistema para su eventual publicación en la página institucional, con autorización formal del uso del logo.',
    'Mantener los datos actualizados periódicamente, ya que las oficinas cambian de responsable, horario o ubicación.']),
  H1('Bibliografía'),
  ...[['PostGIS — Manual oficial de la extensión espacial para PostgreSQL. ', 'https://postgis.net/documentation/'],
    ['PostgreSQL — Documentación oficial. ', 'https://www.postgresql.org/docs/'],
    ['FastAPI — Documentación oficial del framework. ', 'https://fastapi.tiangolo.com/'],
    ['Leaflet — Documentación de la librería de mapas interactivos. ', 'https://leafletjs.com/reference.html'],
    ['OpenStreetMap — Datos cartográficos abiertos (© OpenStreetMap contributors, ODbL). ', 'https://www.openstreetmap.org/copyright'],
    ['Overpass API — Consulta de datos de OpenStreetMap. ', 'https://wiki.openstreetmap.org/wiki/Overpass_API'],
    ['IETF — RFC 7946, The GeoJSON Format. ', 'https://datatracker.ietf.org/doc/html/rfc7946'],
    ['UAGRM — Unidades administrativas del Vicerrectorado. ', 'https://www.uagrm.edu.bo/unidades-administrativas'],
    ['GitHub Pages — Documentación oficial. ', 'https://docs.github.com/pages'],
    ['Sparx Systems — Enterprise Architect (diagramas UML). ', 'https://sparxsystems.com/products/ea/']].map(([a, b]) => P([t(a), t(b, { color: '1155CC' })], { align: AlignmentType.LEFT })),
  salto(),
  H1('Anexos'),
  H2('Anexo A. Ubicación de las oficinas (WGS 84)'),
  tabla(['Código', 'Oficina', 'Dónde', 'Latitud', 'Longitud'], OFICINAS, [1150, 3000, 2076, 1400, 1400], { primeraNegrita: true }),
  P('', { after: 100 }),
  H2('Anexo B. Prueba en Android'),
  ...imagen(CAP('android-ficha.jpg'), 260, F('Ficha de Registro y Trámites en Chrome para Android')),
  salto(),
  H2('Anexo C. Entrenamiento de la IA local de la guía que habla'),
  P('La guía que habla (CU09) usa un modelo de lenguaje que corre en la misma computadora, sin internet y sin enviar datos a terceros. No se reentrenó el modelo (no hubo ajuste fino de pesos): se lo preparó con instrucciones, con los datos reales de la base y con reglas de validación, y se lo probó con un conjunto de preguntas reales de estudiantes.'),
  H3('C.1. Modelo y herramientas'),
  tabla(['Elemento', 'Valor'], [
    ['Motor', 'Ollama (servidor local, puerto 11434)'],
    ['Modelo', 'Qwen3 4B Instruct 2507, cuantizado a 4 bits (q4_K_M), unos 2,5 GB'],
    ['Temperatura', '0 (siempre la misma respuesta para la misma pregunta)'],
    ['Formato de salida', 'JSON obligatorio: {"id", "ruta", "frase"}'],
    ['Dónde se llama', 'API: POST /api/preguntar (api/main.py); web pública: web/guia.js, función pedirIA'],
    ['Voz', 'Síntesis del navegador: Paulina mejorada en macOS y Paulina en los demás equipos'],
  ], [2600, 6426], { primeraNegrita: true }),
  H3('C.2. Cómo se le enseña (instrucciones y contexto)'),
  P('En cada pregunta se arma un mensaje con: (1) su papel, «Eres la guía de las oficinas del Vicerrectorado de la UAGRM»; (2) la lista completa de oficinas leída de PostgreSQL, con su número, función y trámites con costo; (3) la pregunta del visitante; y (4) las reglas de respuesta.'),
  codigo('Eres la guía de las oficinas del Vicerrectorado de la UAGRM. Según la pregunta,\nelige la oficina correcta de esta lista.\n3: Registro y Trámites — Registro universitario ... Trámites: Certificado de no deudor (Bs 30); ...\n11: Orientación Vocacional — ... Trámites: Test vocacional ...\n...\nPregunta: ¿dónde saco mi certificado de no deudor?\nSi no estás segura, usa id null. No adivines. Responde solo JSON:\n{"id": número o null, "ruta": true si pide cómo llegar, "frase": una frase muy corta}'),
  P('Así el modelo «aprende» el dominio en cada consulta: cuando se agrega o corrige un trámite en la base de datos, la guía lo sabe al instante, sin volver a entrenar nada.'),
  H3('C.3. Reglas para que no invente'),
  vinetas([
    ['Primero la base de datos: ', 'si la pregunta coincide con un trámite (búsqueda por palabras, donde las palabras raras pesan más), la respuesta sale directo de la base, con ventanilla y costo. La IA solo se usa para preguntas libres.'],
    ['La IA solo elige: ', 'devuelve el número de la oficina; el nombre, la ubicación, la ventanilla y el costo siempre salen de la base.'],
    ['Validación: ', 'si la oficina elegida no comparte ninguna palabra con la pregunta, se descarta y la guía dice «No estoy segura de dónde es».'],
    ['Caseta de Informaciones: ', 'solo para trámites de Registro y Trámites; las demás oficinas van directo.'],
    ['Sin IA: ', 'si Ollama está apagado, la guía sigue funcionando con la búsqueda normal.'],
  ]),
  H3('C.4. Pruebas (conjunto de preguntas)'),
  P('Se probaron preguntas reales, escritas como las dice un estudiante, en la computadora y en el celular. Resultado final: todas respondidas correctamente.'),
  tabla(['Pregunta', 'Respuesta de la guía'], [
    ['¿Dónde saco mi certificado de no deudor?', 'Registro y Trámites, ventanilla 2. Cuesta 30 bolivianos.'],
    ['Dónde saco mi kardex', 'Histórico académico o kardex: Registro y Trámites, 40 bolivianos; primero la Caseta de Informaciones.'],
    ['Certificado de notas', 'Registro y Trámites, 17 bolivianos por período.'],
    ['Dónde tramito mi título', 'Títulos; primero la Caseta de Informaciones.'],
    ['Quiero inscribirme a la universidad', 'Admisión Estudiantil (proceso de admisión).'],
    ['Beca comedor', 'Dirección Universitaria de Bienestar Social.'],
    ['Test vocacional', 'Orientación Vocacional.'],
    ['Oficinas del Vicerrectorado', 'Aquí está Vicerrectorado.'],
    ['Dónde pago mi matrícula', 'No estoy segura de dónde es (no está en la base: no inventa).'],
    ['Hola / gracias', 'Saludo, sin buscar oficina.'],
    ['Sí (a «¿Te marco la ruta?»)', 'Dibuja la ruta a pie por los senderos hasta la caseta o la oficina.'],
  ], [3600, 5426], { primeraNegrita: true }),
  H3('C.5. Guía sin internet (IA dentro del celular)'),
  P('La web publicada se puede instalar en el celular y funciona en modo avión. La primera vez, con wifi, el botón de la nube de la guía descarga una sola vez la IA y el oído; después todo corre en el propio teléfono, sin servidor y sin enviar la voz a nadie.'),
  tabla(['Pieza', 'Cómo funciona sin internet', 'Tamaño'], [
    ['Mapa y datos del SIG', 'Service worker (web/sw.js): guarda la página, las capas GeoJSON, las fotos y las teselas ya vistas', 'unos 7 MB'],
    ['Consultas espaciales y ruta', 'Se calculan en el navegador (web/estatico.js y Dijkstra en web/app.js)', '—'],
    ['IA que elige la oficina', 'Qwen2.5 0,5B con WebLLM sobre WebGPU (web/sinred.js)', 'unos 300 MB'],
    ['Oído (voz a texto)', 'Whisper base con transformers.js (WebAssembly) y un corrector de palabras del campus (kardex, bienestar, no deudor)', 'unos 80 MB'],
    ['Voz de la guía', 'La voz Paulina que ya trae el teléfono', '—'],
  ], [2500, 4826, 1700], { primeraNegrita: true }),
  P('Como el modelo del celular es pequeño, la búsqueda por trámites se reforzó con sinónimos (médico → salud, profesor → docente, inscribirme → admisión) y con un desempate por el nombre de la oficina. Prueba en modo avión: 17 preguntas reales respondidas correctamente, con el mapa, las fotos, el avatar y la ruta funcionando sin conexión. El oído se probó con frases grabadas: «¿Dónde saco mi certificado de notas?» y «No sé qué carrera elegir» se transcriben exactas, en unos 4 segundos por frase.'),
  ...imagen(CAP('escritorio-avion.png'), 600, F('Web publicada en modo avión: mapa, ficha con foto y guía funcionando sin conexión')),
  ...imagen(CAP('ios-sinred.png'), 260, F('Guía lista para usar sin internet en el celular (botón de la nube)')),
  H3('C.6. Errores corregidos durante las pruebas'),
  vinetas([
    ['Oficina equivocada: ', '«certificado de no deudor» enviaba a Escalafón Docente; se corrigió buscando primero el trámite exacto en la base.'],
    ['Respuestas repetidas: ', '«Registro y Trámites queda en el Departamento de Registros y Trámites»; ahora dice «Aquí está…» cuando el lugar repite el nombre.'],
    ['Costos: ', '«Bs 30» se leía mal; ahora dice «30 bolivianos».'],
    ['Palabras vacías: ', '«pago», «saco» o «universidad» ya no deciden la oficina.'],
  ]),
);

const doc = new Document({
  creator: 'Grupo 4 · SIG INF442-SA', title: 'Proyecto SIG · Oficinas del Vicerrectorado (1)',
  features: { updateFields: true },
  styles: {
    default: { document: { run: { font: FUENTE, size: 22 } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FUENTE, size: 40, color: '000000' }, paragraph: { spacing: { before: 240, after: 200 }, keepNext: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FUENTE, size: 32, color: '000000' }, paragraph: { spacing: { before: 280, after: 160 }, keepNext: true, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FUENTE, size: 27, color: '434343' }, paragraph: { spacing: { before: 240, after: 120 }, keepNext: true, outlineLevel: 2 } },
    ],
  },
  numbering: { config: [
    { reference: 'vineta', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1080, hanging: 360 } } } }] },
    ...Array.from({ length: 20 }, (_, i) => ({ reference: 'num' + i, levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1080, hanging: 360 } } } }] })),
  ] },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ children: [PageNumber.CURRENT], font: FUENTE, size: 18, color: '888888' })] })] }) },
    children: contenido,
  }],
});
const salida = path.join(PROY, 'docs/informe/Proyecto_SIG_Grupo4_Vicerrectorado.docx');
Packer.toBuffer(doc).then(b => { fs.writeFileSync(salida, b); console.log('OK', salida, (b.length / 1024 / 1024).toFixed(1) + ' MB'); });
