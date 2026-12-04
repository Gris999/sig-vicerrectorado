# Guía de diagramas para Enterprise Architect 17

Proyecto: `SIG_Grupo16.qea`. Se regenera con `gen.vbs` y después `post.vbs`, que acomoda los fragmentos de las secuencias.
Las imágenes exportadas están en `png/`.
Cada elemento tiene su evidencia en el informe: tablas 1 a 3 y 11, y el Anexo C.

---

## Requisitos

### Casos de uso (CU01 a CU08 y modelo general)
- **(a) Tipo y caja de herramientas:** diagrama UML Behavioral › Use Case. Caja de herramientas *Use Case*.
- **(b) Elementos:**
  - Actores: Visitante, Administrador SIG y Docente.
  - Casos de uso: CU01 a CU08.
  - *Boundary*: «Sistema SIG · Oficinas del Vicerrectorado (1)».
- **(c) Conexiones:** *Association* sin etiqueta entre cada actor y sus casos de uso.
  - Visitante → CU01 a CU05.
  - Administrador SIG → CU06 a CU08.
  - Docente → CU08.
- **(d) Disposición:**
  - Visitante a la izquierda; Administrador SIG y Docente a la derecha.
  - Los casos de uso, en una columna dentro del *boundary*, en orden CU01 → CU08 de arriba abajo.

---

## Análisis

### Identificación de paquetes, relación con casos de uso y vista de paquetes
- **(a) Tipo y caja de herramientas:**
  - Identificación y relación: UML Structural › Package.
  - Vista de paquetes: diagrama de casos de uso con un *Boundary* por paquete.
- **(b) Elementos:** los paquetes Consultas geográficas, Información de oficinas, Gestión de datos espaciales y Reportes y exportación, cada uno con una *Note* que lo describe.
- **(c) Conexiones:**
  - *NoteLink* entre cada nota y su paquete.
  - *Dependency* del paquete a cada caso de uso que contiene:
    - Consultas geográficas → CU01, CU04, CU05.
    - Información de oficinas → CU02, CU03.
    - Gestión de datos espaciales → CU06, CU07.
    - Reportes y exportación → CU08.
- **(d) Disposición:**
  - Identificación: los paquetes en una columna a la izquierda y las notas a la derecha.
  - Relación: el paquete a la izquierda y sus casos de uso en una columna a la derecha.

### Clases de análisis
- **(a) Tipo y caja de herramientas:** UML Structural › Analysis. Caja de herramientas *Analysis* (íconos de robustez).
- **(b) Elementos:**
  - «boundary»: IU_Portada, IU_Mapa, IU_Ficha, IU_Datos, IU_Edicion.
  - «control»: CtrlBusqueda, CtrlConsultaEspacial, CtrlEdicion, CtrlExportacion.
  - «entity»: Oficina, Dependencia, Edificio, Zona, Via, Punto.
- **(c) Conexiones:** solo *Association*, siempre boundary → control → entity, sin conectar boundary con entity directamente.
- **(d) Disposición:** boundary arriba, control al medio y entity abajo.

---

## Diseño (ADLI)

### A1. Despliegue (UML 2.5)
- **(a) Tipo y caja de herramientas:** UML Structural › Deployment. Caja de herramientas *Deployment*.
- **(b) Elementos:** solo nodos 3D, sin íconos.
  - «device» Celular del visitante → *Execution Environment* «Navegador del celular» → *Artifact* `index.html + app.js + ui.js + estatico.js`.
  - «device» Computadora del visitante → *Execution Environment* «Navegador web» → el mismo artefacto.
  - «device» Equipo del grupo (macOS, local), que contiene:
    - *Execution Environment* Navegador web (localhost).
    - *Artifact* `scripts/publicar_estatico.py`.
    - *Execution Environment* Docker Compose, con dos contenedores:
      - *Execution Environment* contenedor api (python:3.12-slim) → *Artifact* `api.main:app · Uvicorn :8000 (publicado :8042) · rutas /, /static, /api/*`.
      - *Execution Environment* contenedor db (postgis/postgis:16-3.4) → *Artifact* «database» `sig · PostgreSQL 16 + PostGIS 3.4 :5432 (publicado :5442)`.
  - «external» GitHub Pages → *Artifact* `site/`.
  - «external» OpenStreetMap, cdnjs (Leaflet 1.9.4), Google Fonts y Google Maps.
  - **No hay proxy de entrada** (ni nginx ni Traefik): Uvicorn sirve la web y la API (`api/main.py:326-331`).
- **(c) Conexiones (*Communication Path*):**
  - Navegadores → GitHub Pages: `HTTPS :443`.
  - Navegadores → OpenStreetMap: `HTTPS :443 (teselas)`.
  - Navegadores → cdnjs y → Google Fonts: `HTTPS :443`.
  - Navegador del equipo → api: `HTTP :8042 (edición del equipo)`.
  - api → db: `TCP :5432 (red interna Docker)`.
  - publicar_estatico.py → api: `HTTP :8042`.
  - publicar_estatico.py → GitHub Pages: `git push HTTPS :443`.
  - Navegador del celular → Google Maps: *Dependency* punteada `HTTPS :443 (opcional, Cómo llegar)`.
- **(d) Disposición:**
  - Clientes a la izquierda.
  - Servicios externos en una columna al centro.
  - El equipo del grupo a la derecha, con Docker Compose abajo.

### A2. Paquetes en 4 capas
- **(a) Tipo y caja de herramientas:** UML Structural › Package.
- **(b) Elementos:** cuatro paquetes de capa, uno debajo del otro.
  - **Capa específica de la aplicación**, con paquetes «subsystem»:
    - Búsqueda de oficinas por trámite.
    - Fichas de oficinas.
    - Consultas espaciales del campus.
    - Digitalización de la capa VR1.
    - Portada y tablero.
    - Modo estático.
  - **Capa general de la aplicación**, con paquetes «subsystem»:
    - Control de acceso por token.
    - Exportación CSV / GeoJSON / Shapefile.
    - Tabla de infraestructura.
    - Publicación estática.
    - Compartir enlace.
  - **Capa intermedia**, con paquetes «middleware»: FastAPI 0.115.6, Uvicorn 0.32.1, Pydantic, psycopg 3.2.3, pyshp 2.3.1 y Leaflet 1.9.4.
  - **Capa de software del sistema**, con paquetes «system software»:
    - Python 3.12, PostgreSQL 16, PostGIS 3.4 + unaccent.
    - Docker / Compose, Navegador web y GitHub Pages.
- **(c) Conexiones:** *Dependency* punteada con estereotipo «use», solo hacia la capa de abajo: 1 → 2 → 3 → 4.
- **(d) Disposición:** las capas de arriba abajo en el orden 1, 2, 3, 4.

### D. Clases de diseño, modelo E-R y mapeo
- **(a) Tipo y caja de herramientas:** UML Structural › Class (diagrama *Logical*). Caja de herramientas *Class*.
- **(b) Elementos:**
  - Clase abstracta ElementoGeografico, con `# id: int` y `# geom: Geometry(4326)`.
  - Oficina, Edificio, Zona, Via y Punto, cada una con 3 compartimentos (nombre, atributos privados con tipo y métodos públicos).
  - Dependencia y Clasificacion.
  - «enumeration»: Verificacion, TipoZona, TipoVia, TipoPunto y Alcance (salen de los CHECK de `db/01_esquema.sql`).
- **(c) Conexiones:**
  - *Generalization* (triángulo hueco) de Oficina, Edificio, Zona, Via y Punto hacia ElementoGeografico.
  - *Association*:
    - Oficina 0..* → 1 Dependencia, «pertenece a».
    - Oficina 0..* → 1 Clasificacion.
    - Edificio 0..* → 1 Clasificacion, «uso».
    - Oficina y Punto 0..* → 0..1 Edificio, «está en».
  - Composición (rombo relleno): Dependencia 0..* ◆ 0..1 Dependencia, «compone».
- **(d) Disposición:**
  - Superclase arriba al centro y las subclases en una fila debajo.
  - Enumeraciones a la derecha.
  - Dependencia y Clasificacion abajo.

### L1. Secuencias (una por caso de uso)
- **(a) Tipo y caja de herramientas:** UML Behavioral › Sequence. Caja de herramientas *Interaction*.
- **(b) Elementos:**
  - El actor y las líneas de vida `:IU_*`, `:Ctrl*` y `:PostgreSQL`.
  - Además, `:Geolocalización (navegador)` en CU04, `:Google Maps` en CU03 y `:ExportadorShapefile` en CU08.
- **(c) Conexiones:**
  - Mensajes síncronos con la ruta real de la API (por ejemplo, `GET /api/oficinas?q=texto`) y respuestas punteadas.
  - Fragmentos:
    - CU01: `alt` [hay resultados | sin resultados].
    - CU02: `opt` [indicaciones no vacías].
    - CU03: `opt` [el usuario comparte].
    - CU04: `alt` [permiso concedido | sin permiso o error].
    - CU05: `alt` [consulta por radio | consulta por polígono].
    - CU06: `alt` [token válido | token inválido].
    - CU07: `alt` [hay campos editables | ningún campo editable].
    - CU08: `loop` [por cada capa elegida].
- **(d) Disposición:** el actor a la izquierda y las líneas de vida de izquierda a derecha en el orden IU → Ctrl → servicios → base de datos.

### L2. Máquinas de estados
- **(a) Tipo y caja de herramientas:** UML Behavioral › State Machine.
- **(b) Elementos:**
  - **Oficina:** ● → Digitalizada (entry / asignar código VR1-nnn; entry / asignar edificio) → Confirmada por el grupo (do / mostrar en el mapa público) → Verificada en campo (do / mostrar foto e indicaciones). No tiene estado final porque la API no elimina oficinas.
  - **Punto:** ● → Registrado → ◉.
- **(c) Transiciones** con la forma «evento [guarda] / acción»:
  - `crear [token válido] / INSERT oficina`.
  - `editar(verificacion=grupo) [token válido] / UPDATE oficina`.
  - `editar(verificacion=campo) [levantamiento GPS] / UPDATE oficina`.
  - `mover(lat,lon) [coordenadas válidas] / UPDATE geom; reasignar edificio`.
  - `eliminar [token válido] / DELETE punto`.
- **(d) Disposición:** los estados de izquierda a derecha y Verificada en campo debajo de Confirmada por el grupo.

### I. Componentes
- **(a) Tipo y caja de herramientas:** UML Structural › Component.
- **(b) Elementos:** Aplicación web, Modo estático (estatico.js), API REST (api/main.py), Exportador Shapefile, PostgreSQL + PostGIS y Servidor de teselas OSM.
- **(c) Conexiones (*Assembly*):** cada interfaz requerida ⊂ conectada con la ofrecida ○.
  - IConsultasREST: Aplicación web ⊂ — ○ API (`/api/*`) y ○ Modo estático («versión publicada»).
  - ITeselas: Aplicación web ⊂ — ○ OSM (`HTTPS :443`).
  - ISQL: API ⊂ — ○ PostgreSQL (`psycopg · TCP :5432`).
  - IExportarSHP: API ⊂ — ○ Exportador (`a_zip()`).
- **(d) Disposición:**
  - La aplicación web a la izquierda, con OSM arriba de ella.
  - La API al centro y el Modo estático debajo de la API.
  - La base de datos y el Exportador a la derecha.
