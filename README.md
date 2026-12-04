# SIG UAGRM — Grupo 4 · Tema 4: Oficinas Administrativas del Vicerrectorado (1)

Proyecto final de **Sistemas de Información Geográfica (INF442-SA), semestre 2-2026**, UAGRM.
Docente: Ing. Franklin Calderón.

## Grupo 4
| Integrante | Rol |
|---|---|
| Otsubo Alurralde Carlos Diego | Líder / Product Owner / Analista |
| Alaca Pedro | Por asignar |
| Corrales Ferrel Brad Alexander | Por asignar |
| Fernandez Jose Alberto | Por asignar |
| Quenta Callejas Yohan Sebastian | Por asignar |

## Stack
PostgreSQL + PostGIS · API REST (GeoJSON, EPSG:4326) · Leaflet · Docker Compose · QGIS/QField para captura.

## Estructura
- `docs/` — plan, requisitos, referencia (enunciado, transcripciones)
- `db/` — scripts SQL (esquema, datos)
- `api/` — backend
- `web/` — frontend

## Cómo ejecutarlo
Requiere Docker Desktop.
```bash
docker compose up -d --build
```
- App: http://localhost:8042
- Documentación de la API (Swagger): http://localhost:8042/docs
- PostGIS: `localhost:5442` (usuario/clave/base: `sig`)

Para reiniciar la base desde cero (vuelve a cargar `db/*.sql`): `docker compose down -v && docker compose up -d --build`.

## Cumplimiento del enunciado
| Enunciado | Implementación |
|---|---|
| Puntos: entradas, extintores y servicios | Tabla `punto` (OSM + digitalización en la app) y `oficina` |
| Líneas: senderos y vías internas | Tabla `via` (OSM), con longitud calculada |
| Polígonos: edificios, canchas y jardines | Tablas `edificio` y `zona` (campus, canchas, jardines, parqueos) |
| Digitalización | Pestaña **Editar** → "Clic en el mapa" (oficinas, extintores, entradas, servicios) |
| Edición de atributos | Pestaña **Editar** → clic en una oficina |
| Cálculo de superficies | Triggers `ST_Area` (m²) y `ST_Length` (m) |
| Clasificación de ambientes | Tabla `clasificacion` (oficinas y edificios) |
| Plano digital con leyenda | Leyenda, escala, norte y cajetín; **Tabla → Imprimir plano (PDF)** |
| Tabla de infraestructura | Pestaña **Tabla** + CSV y GeoJSON por capa |

Edición protegida con `ADMIN_TOKEN` (archivo `.env`, no se sube a GitHub; ver `.env.example`).

## Versión publicada
**https://gris999.github.io/sig-vicerrectorado/** (GitHub Pages, sin servidor: las consultas se resuelven en el navegador con `web/estatico.js`).

Para volver a publicar después de cambiar datos o diseño (con el stack local levantado):
```bash
python3 -I scripts/publicar_estatico.py
cd site && git init -q -b gh-pages && git add -A && git commit -qm "Publicación" && git push -f https://github.com/Gris999/sig-vicerrectorado.git gh-pages && rm -rf .git
```
La edición (Acceso del equipo) solo funciona en la versión local con Docker.

## Rendimiento y variables de entorno

- **Variables de entorno:** solo dos, en `.env` (copia `.env.example`):
  - `ADMIN_TOKEN`: clave del modo edición. Es obligatoria y nunca se sube a git.
  - `DATABASE_URL`: la pone `docker-compose.yml`, no hay que tocarla.
  No hay más configuración.
- **Clonar más liviano:** el historial guarda versiones viejas del informe PDF (unos 100 MB). Para trabajar no hacen falta:
  `git clone --depth 1 https://github.com/Gris999/sig-vicerrectorado.git`
- **Docker:** `.dockerignore` deja fuera `docs/`, `data/` y `.git`, así el build ya no envía unos 150 MB cada vez.
- **Red:** la API comprime con gzip; por ejemplo, las vías bajan de 103 KB a 16 KB.
- **Celular:** el efecto vidrio se apaga mientras el mapa se mueve, y la hoja inferior no usa desenfoque. Esto evita tirones en equipos modestos.

## Guía 3D que habla
- [TalkingHead](https://github.com/met4citizen/TalkingHead) (MIT, © Mika Suominen), copiado sin cambios en `web/vendor/talkinghead/`.
- Avatar `brunette.glb` creado en Ready Player Me, uso no comercial bajo [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/).
- Three.js se carga desde jsDelivr solo cuando alguien abre la guía. La voz es la del navegador (sin claves ni servicios externos).

### Guía con IA local (opcional)
Si en la máquina corre [Ollama](https://ollama.com) con `qwen3:4b-instruct-2507-q4_K_M`, la guía entiende preguntas libres
(«perdí mi carnet, ¿a dónde voy?") mediante `POST /api/preguntar`. La IA solo elige la oficina de la lista real; los datos
salen de la base. En la web publicada, el navegador habla directo con el Ollama de la misma computadora: hay que iniciarlo con
`OLLAMA_ORIGINS=https://gris999.github.io ollama serve` y aceptar el permiso de «red local» que pide Chrome. Sin Ollama la guía usa la búsqueda normal. Modelo y dirección: `OLLAMA_MODELO`, `OLLAMA_URL`.
