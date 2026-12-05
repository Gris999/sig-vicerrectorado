// Si los datos llegaron antes que este archivo, igual se pinta la portada
const alListo = fn => { document.addEventListener('datos-listos', fn); if (window.DATOS_LISTOS) fn({ detail: window.DATOS_LISTOS }); };
// ¿Dónde queda? · Portada e indicadores del tablero
'use strict';

const landing = $('landing');
const saltarPortada = ['oficina', 'mapa', 'equipo'].some(k => new URLSearchParams(location.search).has(k));
if (saltarPortada) { landing.classList.add('oculta'); landing.hidden = true; }
document.body.classList.toggle('en-portada', !saltarPortada);

function entrarAlMapa(q) {
  landing.classList.add('oculta');
  document.body.classList.remove('en-portada');
  setTimeout(() => { landing.hidden = true; }, SIN_MOV ? 0 : 360);
  setTimeout(() => {
    mapa.invalidateSize();
    if (q) return buscar(q);
    const campus = capas.zonas.getLayers().filter(l => l.feature.properties.tipo === 'campus');
    if (campus.length) { const m = margenes(); mapa.fitBounds(L.featureGroup(campus).getBounds(), { paddingTopLeft: m.tl, paddingBottomRight: m.br }); }
  }, SIN_MOV ? 0 : 320);
}
function volverAPortada() {
  landing.hidden = false;
  requestAnimationFrame(() => landing.classList.remove('oculta'));
  document.body.classList.add('en-portada');
  history.replaceState(null, '', location.pathname);
  $('l-texto').focus();
}
$('l-buscar').onsubmit = e => { e.preventDefault(); entrarAlMapa($('l-texto').value.trim()); };
landing.querySelectorAll('[data-q]').forEach(b => b.onclick = () => entrarAlMapa(b.dataset.q));
landing.querySelectorAll('[data-entrar]').forEach(b => b.onclick = () => entrarAlMapa());
$('ir-portada').onclick = volverAPortada;

// Indicadores reales desde la base de datos (portada y tablero)
alListo(() => {
  // Enlace directo al mapa (?mapa): encuadrar el campus una vez que todo está pintado
  if (saltarPortada && !new URLSearchParams(location.search).has('oficina')) setTimeout(() => {
    mapa.invalidateSize();
    const campus = capas.zonas.getLayers().filter(l => l.feature.properties.tipo === 'campus');
    if (campus.length) { const m = margenes(); mapa.fitBounds(L.featureGroup(campus).getBounds(), { paddingTopLeft: m.tl, paddingBottomRight: m.br }); }
  }, 150);
});
alListo(async e => {
  const inf = await api('/api/infraestructura');
  const tot = k => inf.resumen.filter(r => r.capa === k).reduce((a, r) => a + (r.total || 0), 0);
  const cnt = k => inf.resumen.filter(r => r.capa === k).reduce((a, r) => a + r.cantidad, 0);
  const km = (tot('Senderos') + tot('Vías internas') + tot('Escaleras')) / 1000;
  const vals = { oficinas: OFICINAS.length, unidades: inf.cobertura.unidades, edificios: cnt('Edificios'), km: km.toFixed(1).replace('.', ',') };
  document.querySelectorAll('#l-stats dd').forEach(dd => contar(dd, vals[dd.dataset.k]));

  // Tablero: anillo de cobertura
  const pct = Math.round(100 * inf.cobertura.ubicadas / inf.cobertura.unidades);
  $('t-cob').textContent = pct + '%';
  $('t-cob-txt').textContent = `${inf.cobertura.ubicadas} de ${inf.cobertura.unidades} unidades ubicadas`;
  requestAnimationFrame(() => $('t-arco').style.strokeDasharray = `${pct} 100`);
  $('t-km').textContent = vals.km;
  $('t-ha').textContent = Math.round(tot('Límite del campus') / 10000);

  // Tablero: oficinas por área (barras)
  const porArea = e.detail.deps.filter(d => d.nivel === 1 || d.nivel === 0).map(d => {
    const hijos = new Set([d.id, ...e.detail.deps.filter(x => x.padre_id === d.id && x.nivel === 2).map(x => x.id)]);
    return { n: d.nombre.replace(/^(Departamento|Dirección)( General| Universitaria)? de /, '').split(',')[0], v: OFICINAS.filter(f => hijos.has(f.properties.dependencia_id)).length };
  }).filter(x => x.v).sort((a, b) => b.v - a.v);
  const max = Math.max(...porArea.map(x => x.v));
  $('t-barras').innerHTML = porArea.map(x => `<div class="barra"><span>${esc(x.n)}</span><i style="--w:${100 * x.v / max}%"></i><b>${x.v}</b></div>`).join('');
});

// Conteo animado de cifras
function contar(el, fin) {
  const num = parseFloat(String(fin).replace(',', '.'));
  if (SIN_MOV || isNaN(num)) { el.textContent = fin; return; }
  const dec = String(fin).includes(',') ? 1 : 0, t0 = performance.now();
  const paso = t => {
    const k = Math.min(1, (t - t0) / 900), v = num * (1 - Math.pow(1 - k, 3));
    el.textContent = dec ? v.toFixed(1).replace('.', ',') : Math.round(v);
    if (k < 1) requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
}

// Portada al estilo shadcn/ui: cuadrícula compacta solo con las oficinas de atención al público (lo que el visitante busca);
// el resto, a un toque en "Ver las N oficinas". Sin siglas ni insignias de colores: un solo acento (granate UAGRM).
alListo(() => {
  const vistas = OFICINAS.filter(f => f.properties.clasificacion === 'ATENCION')
    .sort((a, b) => a.properties.nombre.localeCompare(b.properties.nombre));
  $('l-oficinas').innerHTML = vistas.map(f => {
    const p = f.properties;
    const dir = p.edificio ? '' : (p.metodo_captura?.match(/\((.*?)(,? ?\d+\.º piso)?\)/)?.[1] || '');
    const donde = p.edificio && !p.edificio.includes(p.nombre) ? p.edificio : (dir || 'Campus Universitario');
    return `<li><button type="button" data-of="${p.id}"><b>${esc(p.nombre)}</b><small>${esc(donde)}</small></button></li>`;
  }).join('');
  $('l-ver-todas').textContent = `Ver las ${OFICINAS.length} oficinas en el mapa`;
  $('l-oficinas').querySelectorAll('[data-of]').forEach(b => b.onclick = () => { entrarAlMapa(); setTimeout(() => verOficina(+b.dataset.of), SIN_MOV ? 0 : 420); });
});

// Botón de tema en la portada: usa el mismo del mapa para que todo quede sincronizado
(() => {
  const b = document.getElementById('l-tema'); if (!b) return;
  const SOL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0-5 1 3h-2l1-3zm0 20-1-3h2l-1 3zM2 12l3-1v2l-3-1zm20 0-3 1v-2l3 1zM4.9 4.9l2.8 1.4-1.4 1.4-1.4-2.8zm14.2 14.2-2.8-1.4 1.4-1.4 1.4 2.8zM4.9 19.1l1.4-2.8 1.4 1.4-2.8 1.4zM19.1 4.9l-1.4 2.8-1.4-1.4 2.8-1.4z"/></svg>';
  const LUNA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.3 2a9 9 0 1 0 9.7 11.6A7 7 0 0 1 12.3 2z"/></svg>';
  const pintar = () => { const osc = document.documentElement.classList.contains('oscuro'); b.innerHTML = osc ? SOL : LUNA; b.title = osc ? 'Modo claro' : 'Modo oscuro'; };
  pintar();
  b.onclick = () => { document.querySelector('.btn-tema')?.click(); pintar(); };
})();
