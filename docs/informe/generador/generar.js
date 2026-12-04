// Genera el informe del proyecto SIG (Grupo 16) con la estructura del documento modelo de la materia.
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
    descripcion: 'Genera un enlace de navegación peatonal con las coordenadas WGS 84 de la oficina y lo abre en la aplicación de mapas del dispositivo.',
    pre: 'La ficha de la oficina está abierta.',
    flujo: ['El visitante pulsa el botón "Cómo llegar".',
      'El sistema construye la URL de navegación con la latitud y longitud de la oficina y el modo de viaje "a pie".',
      'El dispositivo abre Google Maps con la ruta trazada desde la ubicación actual del visitante.',
      'Opcionalmente, el visitante pulsa "Compartir" para enviar el enlace directo a la oficina (?oficina=ID) por WhatsApp u otra aplicación.'],
    post: 'El visitante cuenta con una ruta peatonal hasta la oficina.',
    exc: ['El dispositivo no concede permiso de ubicación → la aplicación de mapas pide indicar el punto de partida manualmente.'] },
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
    descripcion: 'Consultas de proximidad (ST_DWithin) y de contenido (ST_Contains / ST_Intersects) con cálculo de superficie (ST_Area).',
    pre: 'El mapa está cargado con las capas de oficinas, edificios y zonas.',
    flujo: ['El visitante elige un radio (100 m, 200 m, 500 m o 1 km) en "¿Qué hay a mi alrededor?", o toca un edificio, cancha o jardín en el mapa.',
      'Para el radio, el sistema ejecuta ST_DWithin(geom::geography, punto::geography, radio) sobre oficinas y puntos de interés.',
      'Para un polígono, el sistema ejecuta ST_Contains(poligono, geom) sobre oficinas y puntos, y ST_Intersects para los edificios dentro de una zona.',
      'Se muestra la superficie del polígono en m² (ST_Area sobre geography) y la lista de lo que contiene o lo que está dentro del radio.',
      'El mapa dibuja el círculo del radio o resalta el contorno del polígono consultado.'],
    post: 'El visitante obtiene la respuesta espacial en texto y en el mapa.',
    exc: ['No hay elementos dentro del radio o del polígono → el sistema lo informa con un mensaje.'] },
  { id: 'CU06', nombre: 'Digitalizar elementos geográficos', actor: 'Administrador SIG (equipo del Grupo 16)', prioridad: 'Media',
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
      'El usuario descarga cada capa en CSV, GeoJSON (RFC 7946) o Shapefile (.shp, .dbf, .prj en WGS 84) para ArcMap o QGIS.',
      'Opcionalmente pulsa "Imprimir plano digital (PDF)" y obtiene el plano con leyenda, escala, norte y cajetín del grupo.'],
    post: 'El usuario dispone de la tabla de infraestructura y de las capas en formatos interoperables.',
    exc: ['Sin conexión → las descargas no están disponibles hasta recuperar la red.'] },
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
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 200, after: 200 }, children: [new TextRun({ text: 'GRUPO 16', font: FUENTE, size: 32, bold: true })] }),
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
    ['Modelado: ', 'PlantUML para los diagramas UML.']]),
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
    'El sistema debe mostrar qué contiene un edificio, cancha o jardín seleccionado y su superficie (ST_Contains, ST_Area).',
    'El sistema debe calcular la distancia entre dos oficinas (ST_Distance) y dibujar el tramo.']),
  P([t('Información y navegación', { bold: true })], { after: 60 }),
  RF(['El sistema debe generar una ruta a pie hasta la oficina mediante la aplicación de mapas del dispositivo.',
    'El sistema debe permitir compartir el enlace directo a una oficina.']),
  P([t('Capas vectoriales del enunciado', { bold: true })], { after: 60 }),
  RF(['Puntos: oficinas, entradas, extintores y servicios.', 'Líneas: senderos y vías internas, con su longitud.', 'Polígonos: edificios, canchas y jardines, con su superficie.',
    'Leyenda, escala, norte y sistema de referencia visibles en el mapa.']),
  P([t('Gestión de datos espaciales', { bold: true })], { after: 60 }),
  RF(['El equipo debe poder digitalizar oficinas, entradas, extintores y servicios sobre el mapa.', 'El equipo debe poder editar los atributos y mover la ubicación de una oficina.']),
  P([t('Reportes y exportación', { bold: true })], { after: 60 }),
  RF(['El sistema debe mostrar la tabla de infraestructura con cantidades, superficies y longitudes por capa.', 'El sistema debe exportar cada capa en CSV, GeoJSON y Shapefile, y permitir imprimir el plano digital con leyenda.']),
  H2('2.2. Requerimientos No Funcionales'),
  P('Los siguientes parámetros definen el nivel de calidad y desempeño esperado del sistema:'),
  RNF([['Precisión: ', 'todas las geometrías en WGS 84 (EPSG:4326); error de posición menor o igual a 5 m, suficiente para identificar el edificio correcto.'],
    ['Rendimiento: ', 'carga inicial menor a 3 segundos (la versión pública pesa menos de 1 MB) y respuesta de las consultas espaciales menor a 1 segundo.'],
    ['Compatibilidad: ', 'la aplicación debe funcionar en navegadores modernos de computadora y en celulares Android e iOS, con diseño adaptable (responsive).'],
    ['Disponibilidad: ', 'la versión pública se sirve desde la red de distribución de GitHub Pages, sin servidor propio.'],
    ['Interoperabilidad: ', 'intercambio en GeoJSON (RFC 7946) y Shapefile para integrarse con las demás capas del plano universitario y con ArcMap o QGIS.'],
    ['Usabilidad: ', 'uso en tres pasos (buscar, ubicar, llegar), lenguaje simple y búsqueda tolerante a tildes.'],
    ['Seguridad: ', 'la edición de datos requiere un token; la versión pública es de solo lectura.'],
    ['Privacidad: ', 'no se publican datos personales de terceros (listas de estudiantes, conversaciones ni fotografías con rostros).']]),
  H2('2.3. Actores del Sistema'),
  P([t('Visitante', { bold: true })], { after: 60 }),
  vinetas(['Estudiante, docente o persona externa que necesita realizar un trámite.', 'Busca oficinas, consulta fichas, obtiene rutas y realiza consultas espaciales.']),
  P([t('Administrador SIG', { bold: true })], { after: 60 }),
  vinetas(['Integrante del equipo responsable de los datos.', 'Digitaliza elementos, edita atributos y exporta las capas.']),
  P([t('Docente', { bold: true })], { after: 60 }),
  vinetas(['Consulta la tabla de infraestructura y descarga las capas para integrarlas al plano digital universitario.']),
  P([t('Servicios externos', { bold: true })], { after: 60 }),
  vinetas(['OpenStreetMap: provee las teselas del mapa base y la cartografía de los módulos del campus.', 'Google Maps: calcula la ruta peatonal hasta la oficina.']),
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
let nf = 2; const F = s => `Figura ${++nf}. ${s}`;
const PKN = ['Consultas geográficas', 'Información de oficinas', 'Gestión de datos espaciales', 'Reportes y exportación'];
const CUNOM = CU.map(c => c.nombre);
add(H1('Capítulo 3: Análisis'),
  P('Siguiendo el Proceso Unificado (PUDS), el flujo de análisis organiza los casos de uso en paquetes e identifica las clases de análisis («boundary», «control» y «entity») que luego se trazan a las clases y al código del diseño.'),
  H2('3.1. Análisis de la arquitectura'),
  H3('3.1.1. Identificación de paquetes'),
  imagen(UML('paquetes.png'), 600, F('Identificación de paquetes')),
  H3('3.1.2. Relación de paquetes con Casos de Uso'),
  ...PKN.flatMap((n, i) => [P([t(n, { bold: true })], { after: 60, keepNext: true }), ...imagen(UML(`rel${i}.png`), 470)]),
  H3('3.1.3. Vista de paquetes'),
  ...PKN.flatMap((n, i) => [P([t(n, { bold: true })], { after: 60, keepNext: true }), ...imagen(UML(`vista${i}.png`), 470)]),
  H2('3.2. Clases de análisis'),
  P('Las clases «boundary» representan las pantallas con las que interactúan los actores, las «control» coordinan cada caso de uso y las «entity» son los datos persistentes de la capa.'),
  imagen(UML('analisis.png'), 600, F('Clases de análisis (boundary, control, entity)')),
  titTabla('Tabla 1. Trazabilidad de clases de análisis a diseño y código'),
  tabla(['Clase de análisis', 'Estereotipo', 'Clase o módulo de diseño', 'Evidencia'], [
    ['IU_Portada', 'boundary', 'Portada y tablero', 'web/portada.js'],
    ['IU_Mapa', 'boundary', 'Mapa y buscador', 'web/app.js'],
    ['IU_Ficha', 'boundary', 'Ficha de la oficina', 'web/ui.js'],
    ['IU_Datos', 'boundary', 'Pestaña Datos', 'web/app.js'],
    ['IU_Edicion', 'boundary', 'Acceso del equipo', 'web/app.js:379'],
    ['CtrlBusqueda', 'control', 'GET /api/oficinas', 'api/main.py:83-108'],
    ['CtrlConsultaEspacial', 'control', '/api/cercana, /api/radio, /api/contenido, servicios-cercanos', 'api/main.py:110-186'],
    ['CtrlEdicion', 'control', 'POST/PATCH/DELETE con token', 'api/main.py:277-323'],
    ['CtrlExportacion', 'control', '/api/infraestructura, /api/export/*', 'api/main.py:215-252; api/shapefile_export.py'],
    ['Oficina, Dependencia, Edificio, Zona, Via, Punto', 'entity', 'Clases de diseño (4.2.1) y tablas (4.2.3)', 'db/01_esquema.sql']], [2200, 1500, 2800, 2526], { primeraNegrita: true }),
  salto());

// Capítulo 4
const EV = (filas) => tabla(['Elemento', 'Dónde corre realmente', 'Evidencia (archivo:línea)'], filas, [3000, 2800, 3226], { primeraNegrita: true });
add(H1('Capítulo 4: Diseño'),
  P('El diseño se presenta con el enfoque ADLI: Arquitectura (despliegue y paquetes en 4 capas), Datos (clases, modelo E-R y mapeo a tablas), Lógica (secuencias por caso de uso y máquinas de estados) e Interfaces (componentes y prototipos de pantallas), conforme a la estructura de descripción del diseño de IEEE 1016. Todos los diagramas se modelaron en Enterprise Architect 17 (archivo docs/informe/ea/SIG_Grupo16.qea).'),
  H2('4.1. Arquitectura'),
  H3('4.1.1. Diagrama de despliegue'),
  P('Antes de dibujar el despliegue se verificó en las fuentes del proyecto dónde corre realmente cada elemento:'),
  titTabla('Tabla 2. Evidencia del despliegue'),
  EV([
    ['Aplicación web (index.html, app.js, ui.js, estatico.js)', 'Navegador del visitante (celular o computadora)', 'web/index.html; web/estatico.js'],
    ['Sitio estático site/ (rama gh-pages)', 'GitHub Pages (servicio externo)', 'scripts/publicar_estatico.py:1-12'],
    ['api.main:app · Uvicorn :8000, publicado :8042', 'Contenedor api (python:3.12-slim) en Docker Compose, equipo del grupo (local)', 'api/Dockerfile:1,7; docker-compose.yml:16-23'],
    ['sig · PostgreSQL 16 + PostGIS 3.4 :5432, publicado :5442', 'Contenedor db (postgis/postgis:16-3.4), equipo del grupo (local)', 'docker-compose.yml:2-15'],
    ['Token de edición ADMIN_TOKEN', 'Variable de entorno del contenedor api', 'docker-compose.yml:20; .env.example:1'],
    ['Proxy de entrada', 'No existe: Uvicorn sirve "/", "/static" y "/api/*" directamente', 'api/main.py:326-331'],
    ['Teselas del mapa base', 'OpenStreetMap (externo, HTTPS :443)', 'web/app.js:73-74'],
    ['Leaflet 1.9.4', 'cdnjs de Cloudflare (externo, HTTPS :443)', 'web/index.html:13,220'],
    ['Tipografías', 'Google Fonts (externo, HTTPS :443)', 'web/index.html:10-12'],
    ['Ruta a pie (Cómo llegar)', 'Google Maps (externo, opcional)', 'web/app.js:189; web/ui.js:121'],
    ['Publicación de la versión estática', 'Equipo del grupo: lee la API :8042 y hace git push', 'scripts/publicar_estatico.py:9-15']]),
  P('No hay servidor en la nube propio: la API y la base de datos solo corren en el equipo del grupo (local), y la versión pública es estática en GitHub Pages. El celular usa el navegador; no existe una aplicación nativa (APK/IPA).'),
  imagen(UML('despliegue.png'), 600, F('Diagrama de despliegue (UML 2.5)')),
  H3('4.1.2. Diagrama de paquetes en 4 capas'),
  titTabla('Tabla 3. Evidencia de los paquetes'),
  EV([
    ['Búsqueda de oficinas por trámite', 'Capa específica', 'api/main.py:83; web/app.js:247'],
    ['Fichas de oficinas', 'Capa específica', 'api/main.py:102; web/ui.js'],
    ['Consultas espaciales del campus', 'Capa específica', 'api/main.py:110-186'],
    ['Digitalización de la capa VR1', 'Capa específica', 'api/main.py:277-318'],
    ['Portada y tablero / Modo estático', 'Capa específica', 'web/portada.js; web/estatico.js'],
    ['Control de acceso por token', 'Capa general', 'api/main.py:54-56'],
    ['Exportación CSV / GeoJSON / Shapefile', 'Capa general', 'api/main.py:232-252; api/shapefile_export.py'],
    ['Tabla de infraestructura (reportes)', 'Capa general', 'api/main.py:215'],
    ['Publicación estática / Compartir enlace', 'Capa general', 'scripts/publicar_estatico.py; web/app.js:234'],
    ['FastAPI, Uvicorn, psycopg, pyshp (versiones fijas)', 'Capa intermedia', 'api/requirements.txt:1-4'],
    ['Pydantic / Leaflet 1.9.4', 'Capa intermedia', 'api/main.py:18; web/index.html:13'],
    ['Python 3.12, PostgreSQL 16, PostGIS 3.4, unaccent, Docker', 'Capa de software del sistema', 'api/Dockerfile:1; docker-compose.yml:3; db/01_esquema.sql'],
    ['Navegador web, GitHub Pages', 'Capa de software del sistema', 'web/index.html; scripts/publicar_estatico.py']]),
  P('Las dependencias «use» van siempre de una capa a la inmediata inferior. En Enterprise Architect el estereotipo «subsystem» se muestra con el ícono de subsistema en la esquina del paquete.'),
  imagen(UML('capas.png'), 600, F('Paquetes en 4 capas')),
  H2('4.2. Datos'),
  H3('4.2.1. Diagrama de clases de diseño'),
  P('Las capas geográficas heredan de la clase abstracta ElementoGeografico (identificador y geometría WGS 84). Los tipos con valores cerrados se modelan como «enumeration» a partir de las restricciones CHECK del esquema, y los métodos corresponden a los disparadores (calc_area, calc_long, asignar_edificio) y a las operaciones de la API.'),
  imagen(UML('clases.png'), 600, F('Diagrama de clases de diseño')),
  H3('4.2.2. Modelo entidad-relación'),
  imagen(UML('er.png'), 520, F('Modelo entidad-relación de la base de datos espacial')),
  H3('4.2.3. Mapeo a tablas'),
  ...MAPEO.flatMap(([n, campos], i) => [titTabla(`Tabla ${i + 4}. Tabla “${n}”:`), tabla(['Campo', 'Tipo', 'Descripción'], campos, [2700, 2500, 3826], { primeraNegrita: true }), P('', { after: 80 })]),
  H3('4.2.4. Script'),
  ...codigo('-- ============================================================\n-- Script de creación de la Base de Datos\n-- SIG · Oficinas Administrativas del Vicerrectorado (1) · PostgreSQL + PostGIS\n-- ============================================================\n' + esquema.trim()),
  H2('4.3. Lógica'),
  H3('4.3.1. Diagramas de secuencia por caso de uso'),
  P('Cada caso de uso tiene su diagrama de secuencia, construido a partir de las rutas reales de la API y del código del navegador. Los mensajes síncronos tienen flecha llena; las respuestas, línea punteada.'),
  ...CU.flatMap((c, i) => [P([t(`${c.id}: ${c.nombre}`, { bold: true })], { after: 60, keepNext: true }), ...imagen(UML(`sq${i + 1}.png`), 600, F(`Secuencia de ${c.id}`))]),
  H3('4.3.2. Máquinas de estados'),
  P('Oficina y Punto son las entidades con ciclo de vida en el código. La oficina no tiene estado final porque la API no permite eliminarla (solo crear, editar y mover); el punto sí puede eliminarse.'),
  imagen(UML('st_oficina.png'), 560, F('Máquina de estados de Oficina')),
  imagen(UML('st_punto.png'), 460, F('Máquina de estados de Punto')),
  H2('4.4. Interfaces'),
  H3('4.4.1. Diagrama de componentes'),
  P('La aplicación web requiere la interfaz IConsultasREST, que ofrece la API en la versión con servidor y estatico.js en la versión publicada, con el mismo contrato. La API requiere ISQL (PostgreSQL + PostGIS) e IExportarSHP (exportador Shapefile).'),
  imagen(UML('componentes.png'), 600, F('Diagrama de componentes con interfaces ofrecidas y requeridas')),
  H3('4.4.2. Prototipos de pantallas'),
  P('La interfaz sigue la identidad institucional de la UAGRM (guinda y dorado sobre azul noche) y el estilo de los tableros GIS: mapa a pantalla completa con paneles translúcidos. Tiene una portada con el buscador y tres pantallas de trabajo: Explorar, Cerca de mí y Datos.'),
  imagen(CAP('escritorio-portada.png'), 600, F('Portada en computadora')),
  imagen(CAP('escritorio-mapa.png'), 600, F('Mapa del campus con las oficinas, panel de exploración e indicadores')),
  imagen(CAP('escritorio-ficha.png'), 600, F('Ficha de Registro y Trámites con foto del levantamiento de campo')),
  P('En celulares, el buscador flota sobre el mapa y el panel se convierte en una hoja inferior que se arrastra con el dedo:'),
  tablaImagenes([CAP('ios-portada.png'), CAP('ios-resultados.png'), CAP('ios-ficha.png')], ['iPhone · portada', 'iPhone · resultados', 'iPhone · ficha']),
  P('', { after: 80 }),
  H2('4.5. Trazabilidad'),
  titTabla('Tabla 11. Caso de uso → análisis → diseño'),
  tabla(['CU', 'Paquete', 'Clases de análisis', 'Diseño (código)', 'Secuencia'], [
    ['CU01', 'Consultas geográficas', 'IU_Mapa · CtrlBusqueda', 'GET /api/oficinas (main.py:83)', 'sq CU01'],
    ['CU02', 'Información de oficinas', 'IU_Ficha · CtrlConsultaEspacial', 'GET /api/oficinas/{id}, servicios-cercanos (main.py:102-117)', 'sq CU02'],
    ['CU03', 'Información de oficinas', 'IU_Ficha', 'Enlace Google Maps, navigator.share (app.js:189,234)', 'sq CU03'],
    ['CU04', 'Consultas geográficas', 'IU_Mapa · CtrlConsultaEspacial', 'GET /api/cercana (main.py:119; app.js:273-291)', 'sq CU04'],
    ['CU05', 'Consultas geográficas', 'IU_Mapa · CtrlConsultaEspacial', 'GET /api/radio, /api/contenido (main.py:126,160)', 'sq CU05'],
    ['CU06', 'Gestión de datos espaciales', 'IU_Edicion · CtrlEdicion', 'POST /api/puntos, /api/oficinas (main.py:277,292)', 'sq CU06'],
    ['CU07', 'Gestión de datos espaciales', 'IU_Edicion · CtrlEdicion', 'PATCH /api/oficinas/{id} (main.py:302-317)', 'sq CU07'],
    ['CU08', 'Reportes y exportación', 'IU_Datos · CtrlExportacion', '/api/infraestructura, /api/export/* (main.py:215-252)', 'sq CU08']], [800, 2000, 2200, 3026, 1000], { primeraNegrita: true }),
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
  H3('Cálculo automático de superficies y longitudes'),
  ...codigo('CREATE FUNCTION calc_area() RETURNS trigger AS $$\nBEGIN NEW.area_m2 := round(ST_Area(NEW.geom::geography)::numeric, 2); RETURN NEW; END $$ LANGUAGE plpgsql;\nCREATE TRIGGER t_area BEFORE INSERT OR UPDATE OF geom ON edificio FOR EACH ROW EXECUTE FUNCTION calc_area();'),
  H3('Consulta espacial: punto dentro del polígono'),
  P('Permite responder qué oficinas y puntos de interés hay dentro de un edificio o una zona seleccionada:'),
  ...codigo('SELECT o.codigo, o.nombre\nFROM oficina o\nJOIN edificio b ON ST_Contains(b.geom, o.geom)\nWHERE b.id = :edificio_id;'),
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

// Capítulo 6
add(H1('Capítulo 6: Pruebas'),
  P('Este capítulo sigue la estructura de casos de prueba de ISO/IEC/IEEE 29119. Las pruebas realizadas hasta ahora son manuales; el repositorio todavía no tiene pruebas automatizadas ni integración continua (no existe carpeta tests/ ni flujo de CI), lo que se declara como pendiente.'),
  H2('6.1. Pruebas manuales realizadas'),
  tabla(['ID', 'Caso de uso', 'Entrada / acción', 'Resultado esperado', 'Resultado'], [
    ['PR-01', 'CU01', 'Buscar "título" en Safari de iPhone (simulador iOS)', 'Lista con Títulos en primer lugar y mapa encuadrado', 'Correcto'],
    ['PR-02', 'CU02', 'Abrir la ficha de Registro y Trámites en iPhone', 'Ficha con foto, trámites y "Ten en cuenta"', 'Correcto'],
    ['PR-03', 'CU02', 'Abrir la misma ficha en Chrome para Android (emulación)', 'Ficha con foto legible en pantalla táctil', 'Correcto'],
    ['PR-04', 'CU01-CU08', 'Navegar portada, mapa y ficha en computadora (1440×900)', 'Pantallas sin errores', 'Correcto'],
    ['PR-05', 'CU08', 'Descargar una capa en Shapefile', 'ZIP con .shp, .dbf y .prj en WGS 84; textos UTF-8 completos', 'Correcto']], [900, 1100, 2600, 2900, 1526], { primeraNegrita: true }),
  P('', { after: 80 }),
  H2('6.2. Pruebas automatizadas propuestas'),
  P('«propuesto»: con pytest y httpx contra una base PostGIS de prueba, al menos una prueba por requisito funcional, por ejemplo:'),
  vinetas([['RF-01 (CU01): ', 'GET /api/oficinas?texto=titulo devuelve "Títulos" primero, con y sin tilde.'],
    ['RF-04 (CU04): ', 'GET /api/cercana con las coordenadas de Registro y Trámites devuelve VR1-009 a 0 m.'],
    ['RF-14 (CU06): ', 'POST /api/puntos sin token responde 401; con token inserta y asigna el edificio.'],
    ['RF-15 (CU07): ', 'PATCH /api/oficinas/{id} con un campo no editable responde 422.'],
    ['RF-17 (CU08): ', 'GET /api/export/oficinas.zip contiene .shp, .dbf y .prj.']]),
  salto());

// Conclusión, recomendaciones, bibliografía, anexos
add(H1('Conclusión'),
  P('El desarrollo del presente proyecto permitió diseñar e implementar un Sistema de Información Geográfica que localiza las oficinas administrativas del Vicerrectorado de la UAGRM y ofrece su información alfanumérica y consultas espaciales mediante una aplicación web accesible desde computadoras y celulares, cumpliendo así el objetivo general planteado.'),
  P('En cuanto a los objetivos específicos:'),
  vinetas(['Se creó una base de datos geoespacial en PostgreSQL + PostGIS con 13 oficinas (12 unidades del Vicerrectorado), 74 edificios, 52 zonas (campus, canchas, jardines y parqueos), 325 tramos de senderos y vías internas (22,2 km) y 62 puntos de interés, todo en WGS 84, cumpliendo el primer objetivo específico.',
    'Se recopiló y georreferenció la información de las doce unidades combinando el árbol oficial de la UAGRM, OpenStreetMap, fichas de mapas y un levantamiento de campo con GPS en el Departamento de Registro y Trámites, que aportó la ubicación real, su jefatura, el correo institucional, las doce ventanillas, la salida de emergencia y la lista de trámites y certificados con sus costos, cumpliendo el segundo objetivo específico.',
    'Se desarrolló la aplicación web ¿Dónde queda?, con portada, búsqueda por trámite, fichas, ruta a pie e interfaz adaptable, probada en computadora, iPhone y Android y publicada en GitHub Pages, cumpliendo el tercer objetivo específico.',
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
    ['PlantUML — Lenguaje para diagramas UML. ', 'https://plantuml.com/']].map(([a, b]) => P([t(a), t(b, { color: '1155CC' })], { align: AlignmentType.LEFT })),
  salto(),
  H1('Anexos'),
  H2('Anexo A. Ubicación de las oficinas (WGS 84)'),
  tabla(['Código', 'Oficina', 'Dónde', 'Latitud', 'Longitud'], OFICINAS, [1100, 3300, 2026, 1300, 1300], { primeraNegrita: true }),
  P('', { after: 100 }),
  H2('Anexo B. Prueba en Android'),
  ...imagen(CAP('android-ficha.jpg'), 260, F('Ficha de Registro y Trámites en Chrome para Android')),
    H2('Anexo C. Calidad del código (ISO/IEC 25010)'),
  P('Cada factor se evalúa con evidencia del repositorio. Donde no se cumple, se indica y se propone cómo cumplirlo.'),
  tabla(['Factor', 'Qué se hizo en el código', 'Evidencia', 'Estado'], [
    ['Correcto', 'Validación en el backend: rangos de coordenadas, Literal y límites en parámetros, modelos Pydantic, lista blanca EDITABLES', 'api/main.py:47-50, 112-183, 255-274', 'Parcial: sin pruebas automatizadas por RF (ver 6.2)'],
    ['Eficiente', 'Índices GIST en todas las geometrías; KNN con <-> usa el índice; ficha en una sola consulta con JOIN (sin N+1); versión pública estática en CDN', 'db/01_esquema.sql:100-104; api/main.py:72-75, 119-124', 'Parcial: sin paginación ni medición de p95'],
    ['Fiable', 'Healthcheck de la base; errores con HTTPException {detail}; respaldo de geolocalización al centro del mapa', 'docker-compose.yml:12-15; api/main.py:49,56; web/app.js:273', 'Parcial: sin healthcheck en api ni reintentos'],
    ['Fácil de usar', 'Estado vacío "Sin resultados" con sugerencias; diseño adaptable probado en iPhone y Android', 'web/app.js:247; PR-01 a PR-03', 'Parcial: WCAG 2.1 AA no auditado'],
    ['Mantenible', 'Funciones cortas (29 en main.py); documentación OpenAPI automática de FastAPI (/docs); README; Conventional Commits', 'api/main.py; README.md; git log', 'Parcial: sin linter configurado ni cobertura'],
    ['Seguro e íntegro', 'ADMIN_TOKEN en variable de entorno; .env fuera del repositorio; comparación en tiempo constante; consultas parametrizadas; escape HTML contra XSS', 'docker-compose.yml:20; .gitignore:4; api/main.py:55; web/app.js:141', 'Parcial: contraseña de la base "sig" fija en docker-compose.yml:5-6; sin rate limiting'],
    ['Portable', 'Todo se levanta con docker compose up; versiones fijas en requirements y en las imágenes', 'docker-compose.yml; api/requirements.txt; api/Dockerfile:1', 'Cumple'],
    ['Compatibilidad', 'GeoJSON (RFC 7946), Shapefile y CSV; JSON en toda la API', 'api/main.py:237-252', 'Parcial: la API no está versionada (/api en vez de /api/v1)']], [1500, 3400, 2526, 1600], { primeraNegrita: true }),

  H2('Anexo D. Enlaces del proyecto'),
  vinetas([['Aplicación publicada: ', 'https://gris999.github.io/sig-vicerrectorado/'], ['Repositorio: ', 'https://github.com/Gris999/sig-vicerrectorado'],
    ['Levantamiento de campo: ', 'data/campo/2026-12-03-registro-tramites.md (repositorio)']]),
);

const doc = new Document({
  creator: 'Grupo 16 · SIG INF442-SA', title: 'Proyecto SIG · Oficinas del Vicerrectorado (1)',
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
const salida = path.join(PROY, 'docs/informe/Proyecto_SIG_Grupo16_Vicerrectorado.docx');
Packer.toBuffer(doc).then(b => { fs.writeFileSync(salida, b); console.log('OK', salida, (b.length / 1024 / 1024).toFixed(1) + ' MB'); });
