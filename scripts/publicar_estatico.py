"""Genera la versión estática de la app (GitHub Pages) en ./site a partir de la API local.
Uso: python3 -I scripts/publicar_estatico.py [http://localhost:8042]"""
import json, re, shutil, sys, urllib.request
from pathlib import Path

API = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8042").rstrip("/")
RAIZ = Path(__file__).resolve().parent.parent
SITE = RAIZ / "site"
CAPAS = ["oficinas", "edificios", "zonas", "vias", "puntos"]
SHP = {"todo": "SIG_Vicerrectorado_todas_las_capas", "oficinas": "VR1_oficinas", "edificios": "VR1_edificios", "zonas": "VR1_zonas", "vias": "VR1_vias", "puntos": "VR1_puntos"}


def bajar(ruta):
    with urllib.request.urlopen(API + ruta, timeout=60) as r:
        return r.read()


shutil.rmtree(SITE, ignore_errors=True)
(SITE / "datos").mkdir(parents=True)
(SITE / "descargas").mkdir()
shutil.copytree(RAIZ / "web", SITE / "static", ignore=shutil.ignore_patterns("index.html"))

for n in CAPAS + ["dependencias", "clasificaciones", "infraestructura"]:
    (SITE / "datos" / f"{n}.json").write_bytes(bajar(f"/api/{n}"))
for n in CAPAS:
    (SITE / "descargas" / f"infraestructura_{n}.csv").write_bytes(bajar(f"/api/infraestructura.csv?tabla={n}"))
    (SITE / "descargas" / f"{n}.geojson").write_bytes(bajar(f"/api/export/{n}.geojson"))
    (SITE / "descargas" / f"{SHP[n]}.zip").write_bytes(bajar(f"/api/export/{n}.zip"))

(SITE / "descargas" / f"{SHP['todo']}.zip").write_bytes(bajar("/api/export/todo.zip"))

html = (RAIZ / "web" / "index.html").read_text(encoding="utf-8")
html = html.replace('"/static/', '"static/')
html = re.sub(r'/api/infraestructura\.csv\?tabla=(\w+)', r'descargas/infraestructura_\1.csv', html)
html = re.sub(r'/api/export/(\w+)\.geojson', r'descargas/\1.geojson', html)
html = re.sub(r'/api/export/(\w+)\.zip', lambda m: f'descargas/{SHP[m.group(1)]}.zip', html)
import re as _re
_v = (_re.search(r'static/app\.js\?v=([\d.]+)', html) or [None, '0'])[1]
html = html.replace('<script src="static/app.js', f'<script src="static/estatico.js?v={_v}"></script>\n<script src="static/app.js', 1)
(SITE / "index.html").write_text(html, encoding="utf-8")
(SITE / ".nojekyll").write_text("")
# Service worker: guarda todo el SIG en el celular para usarlo sin internet
_pre = ["./"] + sorted(str(p.relative_to(SITE)).replace("\\", "/") for p in SITE.rglob("*")
                       if p.is_file() and p.suffix != ".zip" and p.name not in ("sw.js", ".nojekyll") and "descargas" not in p.parts)
_pre += ["https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css", "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js",
         "https://cdn.jsdelivr.net/npm/three@0.186/build/three.module.js/+esm"]
sw = (RAIZ / "web" / "sw.js").read_text(encoding="utf-8").replace("__VERSION__", _v).replace("__PRECARGA__", json.dumps(_pre, ensure_ascii=False))
(SITE / "sw.js").write_text(sw, encoding="utf-8")
(SITE / "static" / "sw.js").unlink(missing_ok=True)
ofs = json.loads((SITE / "datos" / "oficinas.json").read_text())["features"]
print(f"Sitio generado en {SITE} · {len(ofs)} oficinas")
