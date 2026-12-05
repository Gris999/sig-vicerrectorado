-- Oficinas ubicadas hasta ahora. Punto = interior del edificio OSM. verificado=false hasta confirmación del grupo.
INSERT INTO oficina (codigo,nombre,sigla,clasificacion,funcion,tramites,dependencia_id,edificio_id,precision_m,metodo_captura,web,geom)
SELECT 'VR1-004','Dirección Universitaria de Bienestar Social','DUBS','DIRECCION',
  'Bienestar social, salud, acompañamiento y desarrollo integral de la comunidad universitaria.',
  'Becas; seguro y atención de salud universitaria; apoyo social',
  4, e.id, 10, 'OSM', 'https://www.uagrm.edu.bo/unidades-administrativas/vicerrectorado', ST_PointOnSurface(e.geom)
FROM edificio e WHERE e.fuente='OSM way 250692659';

INSERT INTO oficina (codigo,nombre,sigla,clasificacion,funcion,tramites,dependencia_id,edificio_id,precision_m,metodo_captura,web,geom)
SELECT 'VR1-006','Admisión Estudiantil','AE','ATENCION',
  'Procesos de admisión de nuevos estudiantes (PAB, PSA y otras modalidades).',
  'Inscripción a la Prueba de Suficiencia Académica (PSA); Programa de Admisión (PAB); consultas de ingreso',
  6, e.id, 10, 'OSM', 'https://www.uagrm.edu.bo/unidades-administrativas/vicerrectorado', ST_PointOnSurface(e.geom)
FROM edificio e WHERE e.fuente='OSM way 314806596';

INSERT INTO oficina (codigo,nombre,sigla,clasificacion,funcion,tramites,dependencia_id,edificio_id,precision_m,metodo_captura,web,geom)
SELECT 'VR1-009','Registro y Trámites',NULL,'ATENCION',
  'Registro académico de estudiantes y trámites administrativos.',
  'Kardex / historial académico; certificados de notas; inscripciones; cambios y traspasos',
  9, e.id, 10, 'OSM', 'https://www.uagrm.edu.bo/unidades-administrativas/vicerrectorado', ST_PointOnSurface(e.geom)
FROM edificio e WHERE e.fuente='OSM way 310140675';

-- Clasificación de ambientes de los edificios según su contenido
UPDATE edificio SET uso='ADMINISTRATIVO' WHERE id IN (SELECT edificio_id FROM oficina WHERE edificio_id IS NOT NULL);
UPDATE edificio SET uso='SERVICIO' WHERE nombre ~* 'servicio|comedor|bienestar|seguro social';

-- Ubicaciones tomadas de fichas de Google Maps (21/11/2026). Precisión estimada 15 m; verificado=false hasta confirmar en campo.
INSERT INTO oficina (codigo,nombre,sigla,clasificacion,funcion,tramites,dependencia_id,responsable,cargo_responsable,telefono,precision_m,metodo_captura,web,geom) VALUES
 ('VR1-001','Vicerrectorado','VR','DESPACHO',
  'Instancia académica que articula la gestión y proyección académica, la investigación científica y la extensión universitaria.',
  'Audiencias con la Vicerrectora; correspondencia académica',
  1,'MSc. Juana Borja Saavedra','Vicerrectora','3 3365533',15,'Google Maps (Edificio Roma, C. Venezuela 40)',
  'https://www.uagrm.edu.bo/unidades-administrativas/vicerrectorado', ST_SetSRID(ST_MakePoint(-63.191454,-17.7783048),4326)),
 ('VR1-002','Departamento de Educación a Distancia y Tecnología Educativa','DEDTE','DIRECCION',
  'Educación virtual, tecnologías educativas, soporte y capacitación.',
  'Soporte de aulas virtuales (Moodle); capacitación docente en TIC',
  2,NULL,NULL,'75321718',15,'Google Maps',
  'https://www.uagrm.edu.bo/unidades-administrativas/vicerrectorado', ST_SetSRID(ST_MakePoint(-63.1906568,-17.7790762),4326)),
 ('VR1-005','Dirección de Calidad Académica y Acreditación','DICAA','DIRECCION',
  'Evaluación, autoevaluación y acreditación académica.',
  'Procesos de autoevaluación y acreditación de carreras',
  5,NULL,NULL,NULL,15,'Google Maps',
  'https://www.uagrm.edu.bo/unidades-administrativas/vicerrectorado', ST_SetSRID(ST_MakePoint(-63.191491,-17.7782242),4326)),
 ('VR1-007','Departamento de Escalafón Docente',NULL,'ATENCION',
  'Registro y control de la carrera docente (categorías y antigüedad).',
  'Ascenso de categoría docente; certificados de escalafón',
  7,NULL,NULL,'3365454',15,'Google Maps',
  'https://www.uagrm.edu.bo/unidades-administrativas/vicerrectorado', ST_SetSRID(ST_MakePoint(-63.1916317,-17.7777181),4326)),
 ('VR1-008','Departamento de Evaluación y Acreditación',NULL,'ATENCION',
  'Evaluación y acreditación académica.',
  NULL,
  8,NULL,NULL,NULL,15,'Google Maps (Av. 26 de Febrero)',
  'https://www.uagrm.edu.bo/unidades-administrativas/vicerrectorado', ST_SetSRID(ST_MakePoint(-63.1925255,-17.7745711),4326)),
 ('VR1-010','Departamento de Trámite, Registro y Títulos',NULL,'ATENCION',
  'Emisión y legalización de títulos y diplomas académicos.',
  'Diploma académico; título en provisión nacional; legalizaciones',
  10,NULL,NULL,NULL,15,'Google Maps (Campus Universitario UAGRM)',
  'https://www.uagrm.edu.bo/unidades-administrativas/vicerrectorado', ST_SetSRID(ST_MakePoint(-63.1903922,-17.777656),4326)),
 ('VR1-011','Dirección de Investigación Científica e Innovación Tecnológica','DICIT','DIRECCION',
  'Investigación científica, innovación, tecnología y transferencia de conocimiento.',
  'Registro de proyectos de investigación; semilleros de investigación',
  11,NULL,NULL,NULL,15,'Google Maps',
  'https://www.uagrm.edu.bo/unidades-administrativas/dicit', ST_SetSRID(ST_MakePoint(-63.1908557,-17.7761731),4326)),
 ('VR1-012','Departamento de Orientación Vocacional',NULL,'ATENCION',
  'Orientación vocacional a postulantes y estudiantes.',
  'Test vocacional (en línea, con pago previo; resultados en persona); orientación sobre carreras',
  12,NULL,NULL,'68904037',40,'Estimado a partir del video público del departamento (2.ª entrada del campus, junto a las Cajas); reemplaza la dirección antigua de Av. Santa Cruz #162',
  'https://www.uagrm.edu.bo/unidades-administrativas/orientacin-vocacional', ST_SetSRID(ST_MakePoint(-63.1909478,-17.7759935),4326)),
 ('VR1-003','Dirección General de Posgrado','DGP','DIRECCION',
  'Planifica, coordina, supervisa y evalúa el Sistema de Posgrado de la UAGRM (18 unidades de posgrado facultativas).',
  'Coordinación académica y científica de posgrado; reglamentos; revalidación de títulos de posgrado',
  3,'Ph.D. Rolando López Cabezas','Director General de Posgrado',NULL,10,'Enlace de mapa oficial (Av. Irala N.º 565, 5.º piso)',
  'https://www.uagrm.edu.bo/unidades-administrativas/dgp', ST_SetSRID(ST_MakePoint(-63.181935,-17.792683),4326)),
 ('VR1-013','Oficina de Certificaciones de Posgrado','DGP','ATENCION',
  'Emisión de certificados académicos de posgrado.',
  'Certificado de notas; certificado de vencimiento de plan de estudios',
  3,NULL,NULL,NULL,10,'Enlace de mapa oficial (Campus Universitario, Pabellón 126, Aula 4)',
  'https://www.uagrm.edu.bo/unidades-administrativas/dgp', ST_SetSRID(ST_MakePoint(-63.191062,-17.778009),4326));

UPDATE oficina SET email='orientacion@uagrm.edu.bo', piso='Planta baja', indicaciones='Entra por la 2.ª entrada del campus (bajando en la pasarela) y camina hasta las Cajas del Campus; Orientación Vocacional está al lado, edificio de una planta color salmón.' WHERE codigo='VR1-012';
UPDATE oficina SET horario='Lunes a viernes, 8:30 a 15:30 (continuo)', piso='5.º piso' WHERE codigo='VR1-003';
UPDATE oficina SET horario='Lunes a viernes, 8:30 a 15:30 (continuo)', piso='Aula 4' WHERE codigo='VR1-013';

-- Registro y Trámites figura en Google Maps junto con Títulos en el mismo departamento (~30 m del punto OSM).
UPDATE oficina SET nombre='Registro y Trámites (Departamento de Trámite, Registro y Títulos)' WHERE codigo='VR1-009';
UPDATE edificio SET uso='ADMINISTRATIVO' WHERE id IN (SELECT edificio_id FROM oficina WHERE edificio_id IS NOT NULL) AND uso<>'SERVICIO';

-- Nombres oficiales según el árbol de uagrm.edu.bo; el nombre de Google Maps queda como alterno
UPDATE oficina SET nombre_alterno='Departamento de Escalafón Docente', nombre='Escalafón Docente' WHERE codigo='VR1-007';
UPDATE oficina SET nombre_alterno='Departamento de Evaluación y Acreditación', nombre='Evaluación y Acreditación' WHERE codigo='VR1-008';
UPDATE oficina SET nombre_alterno='Departamento de Admisiones y Registros (OpenStreetMap)', nombre='Registro y Trámites' WHERE codigo='VR1-009';
UPDATE oficina SET nombre_alterno='Departamento de Trámite, Registro y Títulos', nombre='Títulos' WHERE codigo='VR1-010';
UPDATE oficina SET nombre_alterno='Dirección de Investigación Científica e Innovación Tecnológica (DICiT)', nombre='Dirección de Investigación, Ciencia, Innovación y Tecnología' WHERE codigo='VR1-011';
UPDATE oficina SET nombre_alterno='Departamento de Orientación Vocacional', nombre='Orientación Vocacional' WHERE codigo='VR1-012';
UPDATE oficina SET nombre_alterno='Oficina de Certificaciones (página de la DGP)', nombre='Dirección General de Posgrado · Certificaciones' WHERE codigo='VR1-013';

-- ===================== LEVANTAMIENTO DE CAMPO 03/12/2026 =====================
-- Registro y Trámites: datos reales del grupo (ver data/campo/2026-12-03-registro-tramites.md)
UPDATE oficina SET
  geom = ST_SetSRID(ST_MakePoint(-63.190528,-17.777556),4326), edificio_id = NULL,
  responsable = 'MSc. Claudia Paola Arnez Ferrel', cargo_responsable = 'Jefa del Departamento de Registro y Trámites',
  email = 'registroytramites@uagrm.edu.bo', piso = 'Planta baja · ventanillas 01 a 12',
  funcion = 'Registro universitario de estudiantes, trámites académicos y emisión de certificados.',
  tramites = 'Certificado de alumno regular (Bs 10); Duplicado de boleta de inscripción (Bs 10); Certificado de avance académico para trámites (Bs 15); Certificado de notas (Bs 17 por período); Certificado de no deudor (Bs 30); Histórico académico / kardex (Bs 40); Avance académico para modalidad de graduación (Bs 50); Certificado de funcionamiento (Bs 150); Vencimiento del plan de estudio (Bs 220; técnico: gratis la primera vez); Cambio de carrera interfacultad (Bs 300); Readmisión (Bs 150 o 300); Retiro temporal (Bs 25 por semestre); Retiro indefinido (Bs 100); Cambio de residencia entre facultades integrales (Bs 100 o 300); Traspaso de universidades del CEUB (Bs 1000 o 1300); Exención de prueba para profesionales (Bs 1500 o 300); Consolidación de registro de admitidos y bachilleres destacados; Levantamiento de número de registro; Cambio de carrera en la misma facultad; Anulación de formulario de cambio de carrera; Cambio de modalidad de presencial a virtual; Cambio de plan; Cierre de kardex; Reapertura de kardex; Corrección de datos personales: nombre, apellido o carnet de identidad; Corrección de nota de materia normal; Corrección de nota de materia en mora; Retiro de materia en mora; Descuento para maestría',
  indicaciones = 'Primero pide ficha en la Caseta de Informaciones y luego entrega los requisitos en la ventanilla que corresponda. Todo trámite es personal. El certificado de no deudor se atiende en la ventanilla 2. Estas ventanillas no son caja: los pagos se hacen en la caja del pabellón de al lado, en UPagos Web, Luka, Multired, MisCuentas, Farmacorp, Jesús Nazareno o Mercantil Santa Cruz.',
  foto = 'static/img/fotos/registro-tramites-fachada.jpg;static/img/fotos/registro-tramites-fila.jpg;static/img/fotos/registro-tramites.webp',
  precision_m = 3, metodo_captura = 'GPS de celular · levantamiento de campo del grupo', fecha_captura = DATE '2026-12-03',
  verificado = true, verificacion = 'campo'
WHERE codigo = 'VR1-009';

-- Demás oficinas: el grupo confirma que la ubicación es correcta (conocimiento del lugar), sin levantamiento detallado
UPDATE oficina SET verificado = true, verificacion = 'grupo' WHERE codigo <> 'VR1-009';

-- Títulos: el grupo confirma que se atiende en el mismo ambiente que Registro y Trámites (mismas ventanillas)
UPDATE oficina SET
  geom = ST_SetSRID(ST_MakePoint(-63.190528,-17.777556),4326), edificio_id = NULL,
  piso = 'Planta baja · ventanillas de Registro y Trámites',
  email = 'registroytramites@uagrm.edu.bo',
  indicaciones = 'Funciona en el mismo lugar que Registro y Trámites: el trámite de títulos se atiende en sus ventanillas. Primero pide ficha en la Caseta de Informaciones. Todo trámite es personal.',
  precision_m = 3, metodo_captura = 'Confirmado por el grupo · mismo ambiente que Registro y Trámites', fecha_captura = DATE '2026-12-04'
WHERE codigo = 'VR1-010';

-- Puntos del levantamiento: accesos, salida de emergencia, ventanillas de atención y ambientes internos.
-- Coordenadas corregidas el 04/12/2026 según el croquis del grupo sobre el polígono del edificio (OSM way 310140675):
-- ventanillas, entrada y salida quedan a ~1 m por fuera de la pared; los ambientes internos, dentro del edificio.
-- Los GPS originales (±3 m, encimados) están en data/campo/2026-12-03-registro-tramites.md.
INSERT INTO punto (tipo, subtipo, nombre, descripcion, fuente, fecha, geom) VALUES
 ('entrada','puerta','Departamento de Registro y Trámites','Solo personal autorizado; el público se atiende por ventanillas','Campo 03/12/2026',DATE '2026-12-03',ST_SetSRID(ST_MakePoint(-63.1904508,-17.7775248),4326)),
 ('entrada','Salida de emergencia','Salida de emergencia · Registro y Trámites',NULL,'Campo 03/12/2026',DATE '2026-12-03',ST_SetSRID(ST_MakePoint(-63.1904491,-17.7773361),4326)),
 ('servicio','Información','Caseta de Informaciones · Registro y Trámites','QR con guías y formularios de trámites','Campo 03/12/2026',DATE '2026-12-03',ST_SetSRID(ST_MakePoint(-63.1906927,-17.7777065),4326)),
 ('servicio','Recepción de recibos','Recepción de recibos de certificaciones','Junto a la ventanilla 07','Campo 03/12/2026',DATE '2026-12-03',ST_SetSRID(ST_MakePoint(-63.1905728,-17.7774951),4326));
UPDATE punto SET foto = 'static/img/fotos/caseta-informaciones.jpg', edificio_id = NULL
WHERE nombre = 'Caseta de Informaciones · Registro y Trámites';   -- está frente al edificio, no dentro
INSERT INTO punto (tipo, subtipo, nombre, descripcion, fuente, fecha, geom)
SELECT 'servicio','Ventanilla', 'Ventanilla ' || lpad(n::text,2,'0') || ' · Registro y Trámites',
       CASE n WHEN 2 THEN 'Certificado de no deudor' WHEN 7 THEN 'No es caja: la caja está en el pabellón de al lado' WHEN 9 THEN 'No es caja: la caja está en el pabellón de al lado' END,
       'Campo 03/12/2026', DATE '2026-12-03', ST_SetSRID(ST_MakePoint(lon, lat),4326)
FROM (VALUES (1,-63.1903955,-17.7774999),(2,-63.1904198,-17.7775112),(3,-63.1904793,-17.7775385),(4,-63.1905103,-17.7775513),
             (5,-63.1905522,-17.7775329),(6,-63.1905631,-17.7775168),(7,-63.1905824,-17.7774734),(8,-63.1905924,-17.7774525),
             (9,-63.1906008,-17.7774316),(10,-63.1905623,-17.7773859),(11,-63.1905153,-17.7773674),(12,-63.1904810,-17.7773521)) v(n, lon, lat);
INSERT INTO punto (tipo, subtipo, nombre, descripcion, fuente, fecha, geom) VALUES
 ('servicio','Ambiente interno','Oficina del Jefe del Departamento · Registro y Trámites','Acceso solo para personal autorizado','Campo 03/12/2026',DATE '2026-12-03',ST_SetSRID(ST_MakePoint(-63.1904433,-17.7774108),4326)),
 ('servicio','Ambiente interno','Secretaría · Registro y Trámites','Acceso solo para personal autorizado','Campo 03/12/2026',DATE '2026-12-03',ST_SetSRID(ST_MakePoint(-63.1904667,-17.7774341),4326)),
 ('servicio','Ambiente interno','Archivos · Registro y Trámites','Acceso solo para personal autorizado','Campo 03/12/2026',DATE '2026-12-03',ST_SetSRID(ST_MakePoint(-63.1904801,-17.7773931),4326)),
 ('servicio','Ambiente interno','Área Legal · Registro y Trámites','Acceso solo para personal autorizado','Campo 03/12/2026',DATE '2026-12-03',ST_SetSRID(ST_MakePoint(-63.1905170,-17.7774389),4326));

-- Corrección (2026-12-04): Admisión Estudiantil está en el Pabellón 145 (Google Maps: "Pabellon 145. Campus Universitario").
-- Orientación Vocacional está en el edificio OSM 314806596 (antes confundido con Admisión).
UPDATE oficina SET geom=ST_SetSRID(ST_MakePoint(-63.1904200,-17.7787700),4326), precision_m=10,
  metodo_captura='Google Maps (Pabellón 145, Campus Universitario)', piso='Pabellón 145'
  WHERE codigo='VR1-006';
UPDATE oficina o SET geom=ST_PointOnSurface(e.geom), edificio_id=e.id, precision_m=10,
  metodo_captura='Edificio OSM way 314806596, identificado con el video público del departamento y el grupo',
  piso='Planta baja',
  indicaciones='Entra por la 2.ª entrada del campus (bajando en la pasarela) y pasa las Cajas del Campus; es el edificio de una planta color salmón.'
  FROM edificio e WHERE e.fuente='OSM way 314806596' AND o.codigo='VR1-012';
UPDATE oficina o SET edificio_id=e.id FROM edificio e WHERE e.id=33 AND o.codigo='VR1-006';

-- Fotos de campo (4/12/2026); los rostros de transeúntes se difuminaron
UPDATE oficina SET foto = 'static/img/fotos/orientacion-vocacional.jpg' WHERE nombre = 'Orientación Vocacional';
UPDATE oficina SET foto = 'static/img/fotos/bienestar-social.jpg;static/img/fotos/bienestar-social-consultorio.jpg' WHERE nombre = 'Dirección Universitaria de Bienestar Social';
UPDATE oficina SET foto = 'static/img/fotos/vicerrectorado.jpg' WHERE nombre = 'Vicerrectorado';

-- Horario de atención confirmado por el grupo: todas las oficinas, lunes a viernes de 8:30 a 15:30
UPDATE oficina SET horario='Lunes a viernes, 8:30 a 15:30 (continuo)';
