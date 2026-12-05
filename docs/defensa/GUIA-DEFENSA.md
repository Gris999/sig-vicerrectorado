# Guía para la defensa · Grupo 4

## Lo que dijo el compañero de otro semestre (audios del 4/12)

1. **Pregunta a cualquiera.** Mientras proyectamos la página, el ingeniero revisa la documentación y de pronto dice "fulano" y le hace una pregunta. **Los cinco tienen que saber todo.**
2. **No se enfoca en el código**, pero sí pide **mostrar en el código** dónde está lo que pregunta.
3. **Pregunta seguro:**
   - **¿Qué elementos geográficos tiene su sistema?** Explicarlo y mostrarlo en el código.
   - **¿Qué componentes de un SIG tiene su sistema?** Explicarlo un poco y mostrarlo.
4. **Estudiar teoría, pero solo la que tiene nuestro sistema.** Pregunta sobre eso nomás.

> Regla de oro: responder corto, con nuestras palabras, y abrir el archivo en la línea indicada.

---

## Antes de empezar (checklist)

- [ ] Docker encendido: `docker compose up -d` → http://localhost:8042
- [ ] Ollama encendido (para la guía con IA): `OLLAMA_ORIGINS=https://gris999.github.io ollama serve`
- [ ] Web pública abierta como respaldo: https://gris999.github.io/sig-vicerrectorado/
- [ ] VS Code abierto con `db/01_esquema.sql`, `api/main.py`, `web/app.js` y `web/guia.js`
- [ ] Guía preparada sin internet en el celular (botón de la nube, una vez con wifi)
- [ ] Ubicación permitida en el navegador (para "Cómo llegar" y "Cerca de mí")

## Demostración en 3 minutos (en este orden)

1. **Portada** → buscar "kardex" → abrir Registro y Trámites (ficha con secciones desplegables).
2. **Cómo llegar** → se dibuja la ruta a pie por los senderos.
3. **Guía que habla** → preguntar "¿dónde saco mi certificado de no deudor?" → responde ventanilla 2 y 30 bolivianos.
4. **Clic en un edificio** → qué contiene y su superficie. Abrir **Capas** (arriba a la derecha): mapa de fondo y las 5 capas del SIG.
5. **Pestaña Datos** → «Exportar todo para ArcMap (ZIP)»: las 5 capas en Shapefile, GeoJSON y CSV.
6. **Modo avión** → con la guía ya preparada (botón de la nube), preguntar por voz: todo responde sin internet.

---

## 1. Elementos geográficos (la pregunta segura nº 1)

Todo está en **WGS 84 (EPSG:4326)**. Los datos son **vectoriales**; el mapa de fondo es **ráster**.

| Elemento | Qué es en nuestro sistema | Mostrar en el código | Qué hacemos con él |
|---|---|---|---|
| **Punto** | Oficinas (13) y puntos de interés: entradas (31) y servicios (35); la capa de extintores está creada, pero aún sin registros | `db/01_esquema.sql:85` y `:98` → `geometry(Point, 4326)` | Oficina más cercana (`<->`), qué hay en un radio (`ST_DWithin`), edificio automático (trigger) |
| **Línea** | Senderos y vías internas (325 tramos, 22,2 km) | `db/01_esquema.sql:55` → `geometry(LineString, 4326)` | Longitud con `ST_Length` (`:114`) y **ruta a pie** (Dijkstra, `web/app.js:691` arma el grafo y `:741` lo recorre) |
| **Polígono** | Edificios (76) y zonas: campus, canchas, jardines, parqueos (52) | `db/01_esquema.sql:34` y `:44` → `geometry(Polygon, 4326)` | Superficie con `ST_Area` (`:109`) y "¿qué hay dentro?" con `ST_DWithin` y tolerancia de borde: 3 m en edificios, 0,5 m en zonas (`api/main.py:170-172`) |

En el mapa cada capa se dibuja con `L.geoJSON` (`web/app.js:107-144`).

## 2. Componentes de un SIG (la pregunta segura nº 2)

| Componente | En nuestro sistema | Dónde mostrarlo |
|---|---|---|
| **Hardware** | Computadora del grupo (Docker, base de datos, API). Celular o computadora del visitante. **GPS** del celular (levantamiento y "Cerca de mí") | GPS: `web/app.js:372` (`getCurrentPosition`) |
| **Software** | PostgreSQL + **PostGIS**, Python/**FastAPI**, **Leaflet**, ArcMap/QGIS (abren el Shapefile) | `docker-compose.yml`, `api/requirements.txt`, `web/index.html` |
| **Datos** | Espaciales (puntos, líneas, polígonos de OpenStreetMap, satélite y levantamiento GPS) + alfanuméricos (horario, responsable, trámites y costos, ventanillas) | `db/02…05_*.sql`; ficha de cada oficina |
| **Personas** | Visitante (consulta), Administrador SIG (digitaliza y edita), Docente (descarga capas) | Casos de uso CU01–CU09 (CU09 es la guía que habla) del informe |
| **Métodos** | Levantamiento en campo, digitalización, consultas espaciales, ruta más corta, exportación | `data/campo/`, `api/main.py` |

## 3. Funciones del SIG (entrada → almacenamiento → análisis → salida)

| Función | En nuestro sistema | Código |
|---|---|---|
| **Entrada** | GPS en campo y digitalización sobre el mapa con token | `api/main.py:307` (POST /api/puntos) |
| **Almacenamiento** | Tablas espaciales con índice **GIST** | `db/01_esquema.sql:101-105` |
| **Análisis** | Más cercano (`<->`), radio (`ST_DWithin`), contención (`ST_DWithin` con tolerancia de borde, `ST_Intersects`), distancia (`ST_Distance`), área, longitud y **ruta más corta** | `api/main.py:121-176`; `web/app.js:688-764` |
| **Salida** | Mapa web, fichas, ruta dibujada, guía que habla, tabla y exportación **CSV / GeoJSON / Shapefile** | `api/main.py:243-280` (incluye `/api/export/todo.zip`); `api/shapefile_export.py` |

---

## 4. Teoría que SÍ tenemos (estudiar solo esto)

- **Sistema de referencia:** WGS 84, EPSG:4326, latitud y longitud en grados. Para medir en **metros** convertimos a `geography` (cálculo sobre el elipsoide).
- **Vector vs. ráster:** nuestras capas son vector. Las teselas de OpenStreetMap y la imagen satelital del fondo son ráster.
- **Índice espacial GIST:** agrupa las geometrías por su rectángulo envolvente; así "el más cercano" o "lo que está dentro" no revisa todas las filas.
- **Consultas espaciales:**
  - *Vecino más cercano (KNN):* `ORDER BY geom <-> punto` (`api/main.py:125`).
  - *Proximidad / buffer:* `ST_DWithin(..., metros)` (`api/main.py:132`).
  - *Contención (punto en polígono):* dentro o a menos de 3 m del borde del edificio con `ST_DWithin` (`api/main.py:170-172`). Se usa tolerancia porque el GPS deja las oficinas en la puerta, apenas fuera del polígono; con `ST_Contains` puro Registro y Trámites quedaba fuera de su propio edificio.
  - *Medición:* `ST_Distance`, `ST_Area`, `ST_Length`.
- **Topología y triggers:** al guardar una oficina, un trigger le asigna el edificio que la contiene o el más cercano a menos de 5 m (`db/01_esquema.sql:118-128`).
- **Análisis de redes (ruta más corta):** la capa de senderos se convierte en un **grafo** (cada vértice es un nodo, cada tramo una arista con su largo en metros) y se busca el camino más corto con **Dijkstra** (`web/app.js:691` arma el grafo, `:741` lo recorre). Fuera del campus, el tramo por calles lo da OSRM (rutas de OpenStreetMap).
- **Formatos de intercambio:** **GeoJSON** (texto, web) y **Shapefile** (ArcMap): `.shp` geometría, `.dbf` atributos, `.shx` índice, `.prj` sistema de referencia (`api/shapefile_export.py`).
- **Datos alfanuméricos:** búsqueda sin importar tildes con `unaccent` (`api/main.py:90`).

## 5. Preguntas probables y respuesta corta

| Pregunta | Respuesta corta |
|---|---|
| ¿Qué sistema de referencia usan? | WGS 84, EPSG:4326. Para metros pasamos a `geography`. |
| ¿Cómo encuentran la oficina más cercana? | Con el operador `<->` de PostGIS, que ordena por distancia usando el índice GIST. |
| ¿Cómo calcula la ruta a pie? | Convierte los senderos en un grafo y aplica Dijkstra; fuera del campus usa OSRM. |
| ¿Cómo sabe en qué edificio está una oficina? | Un trigger busca el polígono que la contiene al guardar el punto. |
| ¿De dónde sacaron los datos? | OpenStreetMap, el árbol oficial de la UAGRM, imagen satelital y levantamiento GPS en Registro y Trámites (ventanillas, costos, caseta de informaciones). |
| ¿Qué es un Shapefile? | El formato vectorial de ArcMap: .shp, .dbf, .shx y .prj. |
| ¿Qué hace la guía que habla? | Busca primero el trámite exacto en la base (por ejemplo, no deudor → ventanilla 2, 30 Bs); si la pregunta es libre, una IA local (Ollama) solo elige la oficina, y los datos siempre salen de la base. |
| ¿Por qué usan ST_DWithin y no ST_Contains para «qué hay dentro»? | Los puntos GPS quedan en la puerta, a centímetros fuera del polígono. Con 3 m de tolerancia (0,5 m en zonas) la oficina sí aparece en su edificio, y la versión pública da el mismo resultado (128 polígonos comparados, 0 diferencias). |
| ¿Cómo exporto todo para ArcMap? | Pestaña Datos → «Exportar todo para ArcMap (ZIP)»: las 5 capas en Shapefile, GeoJSON y CSV (`api/main.py`, `/api/export/todo.zip`). |
| ¿Funciona sin internet? | Sí. La web publicada se instala en el celular (service worker, `web/sw.js`). Con el botón de la nube de la guía se descarga una vez la IA (Qwen 0,5B con WebLLM, unos 300 MB) y el oído (Whisper base, unos 80 MB, con corrector de palabras del campus); luego todo corre en el teléfono en modo avión (`web/sinred.js`). |
| ¿Por qué hay dos versiones? | Con servidor (Docker + PostGIS, permite editar) y pública en GitHub Pages (solo lectura; el navegador repite las consultas espaciales). |
| ¿Cuál es la precisión? | Hasta 5 m con GPS en campo (Registro y Trámites) y hasta 15 m en lo digitalizado; cada punto guarda su error en `precision_m`. Basta para identificar el edificio. |

## 6. Reparto para estudiar (pero todos deben saber todo)

| Integrante | Tema principal | Además, practicar |
|---|---|---|
| Otsubo (líder) | Presentación general, casos de uso y demostración | Componentes de un SIG |
| Alaca | Base de datos espacial, PostGIS, GIST y triggers | Guía que habla e IA local |
| Corrales | Consultas espaciales de la API | Ruta más corta (Dijkstra) |
| Fernandez | Mapa web (Leaflet), capas y diseño | Elementos geográficos en el código |
| Quenta | Levantamiento de campo, datos y Shapefile/ArcMap | Sistema de referencia y formatos |

**Ensayo:** uno hace de ingeniero y dice "fulano, ¿qué elementos geográficos tiene el sistema?". El elegido responde en menos de un minuto y abre el archivo en la línea.
