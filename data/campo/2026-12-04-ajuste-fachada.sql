-- REEMPLAZADO: no ejecutar. Las coordenadas vigentes están en db/04_oficinas.sql (croquis del grupo, 04/12/2026).
-- Se conserva como registro histórico.
-- Ajuste a la fachada (snapping) de los puntos de Registro y Trámites, 04/12/2026
-- Cada ventanilla se proyectó sobre la pared más cercana del edificio (OSM way 310140675), se ordenó 01→12
-- a lo largo de la galería con 1,8 m de separación y se dejó 1,5 m afuera. La caseta de Informaciones se movió
-- al lugar indicado por el grupo (frente al edificio). Los puntos GPS originales están en el .md de campo.
UPDATE punto SET geom=ST_SetSRID(ST_MakePoint(-63.1904517,-17.7775308),4326) WHERE id=5;
UPDATE punto SET geom=ST_SetSRID(ST_MakePoint(-63.1904671,-17.7775377),4326) WHERE id=6;
UPDATE punto SET geom=ST_SetSRID(ST_MakePoint(-63.1904825,-17.7775446),4326) WHERE id=7;
UPDATE punto SET geom=ST_SetSRID(ST_MakePoint(-63.1904978,-17.7775514),4326) WHERE id=8;
UPDATE punto SET geom=ST_SetSRID(ST_MakePoint(-63.1905132,-17.7775583),4326) WHERE id=9;
UPDATE punto SET geom=ST_SetSRID(ST_MakePoint(-63.1905286,-17.7775652),4326) WHERE id=10;
UPDATE punto SET geom=ST_SetSRID(ST_MakePoint(-63.1905549,-17.7775446),4326) WHERE id=11;
UPDATE punto SET geom=ST_SetSRID(ST_MakePoint(-63.1905621,-17.7775299),4326) WHERE id=12;
UPDATE punto SET geom=ST_SetSRID(ST_MakePoint(-63.1905694,-17.7775152),4326) WHERE id=13;
UPDATE punto SET geom=ST_SetSRID(ST_MakePoint(-63.1905766,-17.7775004),4326) WHERE id=14;
UPDATE punto SET geom=ST_SetSRID(ST_MakePoint(-63.1905838,-17.7774857),4326) WHERE id=15;
UPDATE punto SET geom=ST_SetSRID(ST_MakePoint(-63.1905911,-17.7774710),4326) WHERE id=16;
UPDATE punto SET geom=ST_SetSRID(ST_MakePoint(-63.1905272,-17.7775576),4326) WHERE id=1;
UPDATE punto SET geom=ST_SetSRID(ST_MakePoint(-63.1905620,-17.7775153),4326) WHERE id=2;
UPDATE punto SET geom=ST_SetSRID(ST_MakePoint(-63.1905485,-17.7775576),4326) WHERE id=4;
UPDATE punto SET geom=ST_SetSRID(ST_MakePoint(-63.1906927,-17.7777065),4326), nombre='Caseta de Informaciones · Registro y Trámites' WHERE id=3;
UPDATE punto SET foto='static/img/fotos/caseta-informaciones.jpg' WHERE id=3;
UPDATE punto SET edificio_id=NULL WHERE id=3;
