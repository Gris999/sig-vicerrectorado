# Guía para la defensa · Grupo 4

## Cómo es la defensa (según compañeros de otros semestres)

- Se proyecta la página mientras el ingeniero revisa la documentación. En cualquier momento elige a un integrante ("fulano") y le pregunta algo. **Los cinco tienen que saber todo**, no solo su parte.
- No se fija tanto en el código, pero sí pide **mostrar en el código** dónde está lo que pregunta.
- Lo que más pregunta: **¿qué elementos geográficos tiene el sistema?** y **¿qué componentes de un SIG tiene?** Hay que explicarlo un poco y mostrarlo en el código.
- Hay que estudiar la teoría **solo de lo que tiene nuestro sistema**.

---

## 1. Elementos geográficos (geometrías)

Todo está en WGS 84 (EPSG:4326). Las geometrías se definen en `db/01_esquema.sql`.

| Elemento | Capa en el sistema | Dónde se define | Qué hace el sistema con él |
|---|---|---|---|
| **Punto** | Oficinas (13) y puntos de servicio (entradas, extintores, servicios) | `db/01_esquema.sql:85` y `:97` (`geometry(Point, 4326)`) | Busca la oficina más cercana a ti, encuentra lo que hay en un radio y le asigna su edificio automáticamente. |
| **Línea** | Vías y senderos internos | `db/01_esquema.sql:55` (`geometry(LineString, 4326)`) | Calcula la longitud en metros con `ST_Length` (`db/01_esquema.sql:113`). |
| **Polígono** | Edificios y zonas (campus, canchas, jardines, parqueos) | `db/01_esquema.sql:34` y `:44` (`geometry(Polygon, 4326)`) | Calcula el área en m² con `ST_Area` (`:108`) y responde "¿qué hay dentro de este edificio?" con `ST_Contains` (`api/main.py:167`). |

En el mapa, cada capa se dibuja con `L.geoJSON` (`web/app.js:90-111`).

## 2. Componentes de un SIG en nuestro sistema

| Componente | Qué tenemos | Dónde mostrarlo |
|---|---|---|
| **Hardware** | El equipo del grupo, donde corren Docker, la API y la base de datos. El celular o la computadora del visitante. El GPS del celular, usado en el levantamiento de campo y en "Cerca de mí". | Diagrama de despliegue (4.1.1). GPS: `web/app.js:286-287` |
| **Software** | PostgreSQL 16 + PostGIS 3.4, Python/FastAPI, Leaflet y ArcMap (abre el Shapefile exportado). | `docker-compose.yml`, `api/requirements.txt`, `web/index.html` |
| **Datos** | Datos espaciales (puntos, líneas y polígonos de OpenStreetMap y del levantamiento) y datos alfanuméricos (horario, responsable, trámites, teléfono). | `db/02…05_*.sql`. Ficha de cada oficina |
| **Personas** | El visitante, que consulta. El administrador SIG (el grupo), que digitaliza y edita. | Casos de uso CU01–CU08 |
| **Métodos / procedimientos** | Levantamiento en campo con GPS. Digitalización. Consultas espaciales. Exportación a Shapefile. | `data/campo/`. `api/main.py` |

## 3. Funciones del SIG (entrada → almacenamiento → análisis → salida)

| Función | En nuestro sistema | Código |
|---|---|---|
| **Captura / entrada** | Levantamiento GPS y digitalización de puntos con el token del equipo | `api/main.py:277` (POST /api/puntos) |
| **Almacenamiento** | Tablas espaciales con índice espacial **GIST** | `db/01_esquema.sql:100-104` |
| **Análisis espacial** | Vecino más cercano (`<->`, KNN), radio (`ST_DWithin`), contención (`ST_Contains`), distancia (`ST_Distance`), área y longitud | `api/main.py:119`, `:126`, `:137`, `:160`; `db/01_esquema.sql:108-127` |
| **Salida / presentación** | Mapa web, fichas, tabla de infraestructura y exportación a CSV, GeoJSON y **Shapefile** (.shp, .dbf, .prj) | `api/main.py:215-252`; `api/shapefile_export.py` |

## 4. Preguntas probables y respuesta corta

- **¿Qué sistema de referencia usan?** WGS 84, EPSG:4326 (latitud y longitud). Para medir en metros se convierte a `geography`.
- **¿Qué es un índice GIST y para qué sirve?** Es un índice espacial que agrupa las geometrías por su rectángulo envolvente. Así las búsquedas de "más cercano" o "dentro de" no tienen que revisar todas las filas.
- **¿Cómo encuentran la oficina más cercana?** Con el operador `<->` de PostGIS, que ordena por distancia usando el índice (`api/main.py:119-123`).
- **¿Cómo sabe en qué edificio está una oficina?** Hay un trigger que, al guardar el punto, busca el polígono de edificio más cercano a menos de 5 m (`db/01_esquema.sql:116-127`).
- **¿Qué es un Shapefile?** El formato vectorial de ArcMap. Son varios archivos: .shp (la geometría), .dbf (los atributos), .shx (el índice) y .prj (el sistema de referencia). Lo generamos en `api/shapefile_export.py`.
- **¿Vector o ráster?** Los datos son **vectoriales** (puntos, líneas y polígonos). El mapa base de fondo (las teselas de OpenStreetMap y la imagen satelital de Esri) es **ráster**.
- **¿Qué consulta alfanumérica tienen?** La búsqueda por nombre, sigla, trámite o responsable, sin importar las tildes gracias a `unaccent` (`api/main.py:83`).

## 5. Reparto sugerido para estudiar (todos deben conocer todo)

| Integrante | Tema principal |
|---|---|
| Otsubo (líder) | Presentación general, casos de uso y demostración |
| Alaca | Base de datos espacial, PostGIS, GIST y triggers |
| Corrales | Consultas espaciales de la API |
| Fernandez | Mapa web (Leaflet), capas y diseño de interfaz |
| Quenta | Levantamiento de campo, datos y exportación a Shapefile y ArcMap |
