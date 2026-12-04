// Guía 3D que habla (TalkingHead, MIT). Se carga solo cuando alguien la abre: quien no la usa no descarga nada.
// Sale solo la persona, sin cuadro ni fondo, en la esquina inferior derecha del mapa.
// Voz: la del propio navegador, de mujer en español. Labios: sincronía aproximada (módulo de portugués de Brasil).
const BASE = new URL('./vendor/talkinghead/', import.meta.url).href;
let head = null, cargando = null, caja = null, seguir = 0;

function texto() {
  const p = window.OFICINA_ACTUAL, abierta = p && document.querySelector('.ficha h2')?.textContent === p.nombre;
  if (!abierta) return 'Hola, soy tu guía del Vicerrectorado. Busca un trámite o toca una oficina en el mapa, y te digo dónde queda y cómo llegar.';
  const donde = [p.edificio, p.piso].filter(Boolean).join(', ').replace(/ · /g, ', ');
  return `${p.nombre}${donde ? ' está en ' + donde : ''}. ${p.funcion ? p.funcion.split('.')[0] + '. ' : ''}Toca Cómo llegar y te muestro la ruta a pie desde donde estás.`;
}

// Voces de mujer en español por nombre (macOS, Windows, Chrome); nunca las de hombre
const PREFERIDAS = ['paulina', 'mónica', 'monica', 'sabina', 'helena', 'laura', 'dalia', 'elvira', 'sandy', 'shelley', 'flo'];
const HOMBRES = /jorge|diego|juan|carlos|pablo|eddy|reed|rocko|grandpa|raul|alvaro|google español$/i;
const voces = () => new Promise(ok => { const v = speechSynthesis.getVoices(); if (v.length) return ok(v);
  speechSynthesis.addEventListener('voiceschanged', () => ok(speechSynthesis.getVoices()), { once: true }); setTimeout(() => ok(speechSynthesis.getVoices()), 1500); });
const NATURAL = /premium|enhanced|mejorada|natural|neural|online/i;
async function vozMujer() {
  const todas = (await voces()).filter(x => /^es/i.test(x.lang) && !HOMBRES.test(x.name));
  const es = [...todas.filter(x => NATURAL.test(x.name)), ...todas.filter(x => !NATURAL.test(x.name))];   // primero las más humanas
  for (const n of PREFERIDAS) { const v = es.find(x => x.name.toLowerCase().startsWith(n) || x.name.toLowerCase().includes(' ' + n)); if (v) return v; }
  return es.find(x => /female|mujer|femenin/i.test(x.name)) || es[0] || null;
}

async function hablar(t) {
  caja.querySelector('.guia-sub').textContent = t;
  speechSynthesis.cancel(); head.stopSpeaking?.();
  const palabras = t.split(/\s+/).filter(Boolean), wtimes = [], wdur = []; let ms = 0;
  palabras.forEach(w => { const d = Math.max(160, w.replace(/[^\p{L}\d]/gu, '').length * 72); wtimes.push(ms); wdur.push(d); ms += d + (/[.,;:]$/.test(w) ? 260 : 40); });
  const ctx = head.audioCtx, audio = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * (ms + 300) / 1000), ctx.sampleRate);
  const u = new SpeechSynthesisUtterance(t), v = await vozMujer();
  u.lang = v?.lang || 'es-MX'; if (v) u.voice = v; u.rate = .95; u.pitch = 1;
  let empezo = false;
  const labios = () => { if (empezo) return; empezo = true; ctx.resume?.(); head.speakAudio({ audio, words: palabras, wtimes, wdurations: wdur }, { lipsyncLang: 'pt_br' }); };
  u.onstart = labios; setTimeout(labios, 700);
  speechSynthesis.speak(u);
}

// En celular la guía se para justo encima de la hoja inferior
function ubicar() {
  if (!caja || caja.hidden) return;
  const hoja = document.getElementById('panel'), movil = innerWidth <= 600;
  caja.style.bottom = movil && hoja ? Math.max(8, innerHeight - hoja.getBoundingClientRect().top - 4) + 'px' : '';
  seguir = requestAnimationFrame(ubicar);
}

async function abrir() {
  if (!caja) {
    caja = document.createElement('section'); caja.className = 'guia'; caja.setAttribute('aria-label', 'Guía');
    caja.innerHTML = `<div class="guia-3d"></div><p class="guia-sub visualmente-oculto" aria-live="polite"></p>
      <button type="button" class="guia-x" aria-label="Cerrar la guía">✕</button>
      <p class="guia-globo" hidden></p>
      <form class="guia-preg"><button type="button" class="guia-mic" aria-label="Pregúntame hablando">${MIC}</button>
        <input type="text" placeholder="Pregúntame: ¿dónde saco mi kardex?" aria-label="Escribe tu pregunta" enterkeyhint="send"></form>`;
    document.getElementById('mapa').appendChild(caja);
    L.DomEvent.disableClickPropagation(caja); L.DomEvent.disableScrollPropagation(caja);
    caja.querySelector('.guia-x').onclick = cerrar;
    caja.querySelector('.guia-3d').onclick = () => head && hablar(texto());   // tocarla: repite
    const f = caja.querySelector('.guia-preg');
    f.onsubmit = e => { e.preventDefault(); const t = f.querySelector('input').value.trim(); if (t) { f.querySelector('input').value = ''; preguntar(t); } };
    f.querySelector('.guia-mic').onclick = escuchar;
  }
  caja.hidden = false; caja.classList.add('cargando'); cancelAnimationFrame(seguir); ubicar();
  try {
    cargando ||= (async () => {
      const { TalkingHead } = await import(BASE + 'talkinghead.mjs');
      head = new TalkingHead(caja.querySelector('.guia-3d'), { lipsyncModules: ['pt_br'], lipsyncLang: 'pt_br', cameraView: 'upper',
        cameraRotateEnable: false, modelFPS: 30, modelPixelRatio: Math.min(2, devicePixelRatio), avatarMood: 'happy', ttsEndpoint: null });
      await head.showAvatar({ url: BASE + 'brunette.glb', body: 'F', avatarMood: 'happy', lipsyncLang: 'pt_br' });
      await poleraUagrm();
    })();
    await cargando;
    caja.classList.remove('cargando');
    head.start?.();
    hablar(texto());
  } catch (e) { console.error(e); cargando = null; cerrar(); }
}
// Polera institucional: blanca, con cuello y ribetes granate, y el escudo de la UAGRM al lado derecho del pecho
const cargarImg = src => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = src; });
async function poleraUagrm() {
  const THREE = await import('three');
  const malla = head.armature?.getObjectByName('Wolf3D_Outfit_Top'), mat = malla?.material, img = mat?.map?.image;
  if (!img) return;
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i], g = p[i + 1], b = p[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 510;
    if (r > 180 && g > 120 && b < 110) { p[i] = 120; p[i + 1] = 0; p[i + 2] = 6; }            // ribetes → granate
    else { const v = Math.min(255, 150 + l * 160); p[i] = p[i + 1] = p[i + 2] = v; }             // tela → blanca, conserva los pliegues
  }
  x.putImageData(d, 0, 0);
  const s = c.width / 1024;
  // Cuello: banda granate en el escote, tapeta con dos botones
  x.strokeStyle = '#780006'; x.lineCap = 'round'; x.lineJoin = 'round';
  x.lineWidth = 24 * s; x.beginPath(); x.moveTo(722 * s, 150 * s); x.lineTo(760 * s, 145 * s); x.lineTo(790 * s, 200 * s); x.lineTo(820 * s, 145 * s); x.lineTo(858 * s, 150 * s); x.stroke();
  x.lineWidth = 5 * s; x.beginPath(); x.moveTo(790 * s, 200 * s); x.lineTo(790 * s, 270 * s); x.stroke();
  x.fillStyle = '#780006'; [225, 255].forEach(y => { x.beginPath(); x.arc(800 * s, y * s, 4 * s, 0, 7); x.fill(); });
  // Escudo de la UAGRM, lado derecho de quien la viste
  try { const e = await cargarImg(new URL('../../img/escudo-uagrm.jpg', BASE).href); const w = 58 * s, h = w * e.height / e.width, cx = 735 * s, cy = 300 * s;
    x.save(); x.beginPath(); x.ellipse(cx, cy, w * .42, h * .44, 0, 0, 7); x.clip(); x.drawImage(e, cx - w / 2, cy - h / 2, w, h); x.restore(); } catch (_) {}
  const t = new THREE.CanvasTexture(c); t.flipY = mat.map.flipY; t.colorSpace = mat.map.colorSpace; t.wrapS = mat.map.wrapS; t.wrapT = mat.map.wrapT;
  mat.map = t; mat.needsUpdate = true;
}
function cerrar() { speechSynthesis.cancel(); head?.stopSpeaking?.(); head?.stop?.(); cancelAnimationFrame(seguir); if (caja) caja.hidden = true; }

// ---------------------------------------------------------------- preguntas: por voz o escritas
const MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1a7 7 0 0 0 6-6.9h-2z"/></svg>';
const RELLENO = /\b(d[oó]nde|queda|est[aá]|quiero|quisiera|necesito|puedo|sacar|hacer|tramitar|pedir|obtener|mi|mis|el|la|los|las|un|una|de|del|para|c[oó]mo|llego|llegar|voy|ir|ruta|a|al|en|tr[aá]mite|oficina|por|favor|hola|me|se|que|qu[eé]|hay)\b/gi;
function globo(t) { const g = caja.querySelector('.guia-globo'); g.textContent = t; g.hidden = !t; }
function escuchar() {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!R) { caja.querySelector('.guia-preg input').focus(); globo('Escribe tu pregunta abajo'); return; }
  const r = new R(); r.lang = 'es-BO'; r.interimResults = true; r.maxAlternatives = 1;
  const b = caja.querySelector('.guia-mic'); b.classList.add('oyendo'); speechSynthesis.cancel(); globo('Te escucho…');
  r.onresult = e => { const t = [...e.results].map(x => x[0].transcript).join(''); globo('“' + t + '”'); if (e.results[e.results.length - 1].isFinal) preguntar(t); };
  r.onerror = () => globo('No te escuché bien. Puedes escribir abajo.');
  r.onend = () => b.classList.remove('oyendo');
  r.start();
}
async function preguntar(t) {
  globo('“' + t + '”');
  const quiereRuta = /llego|llegar|ruta|c[oó]mo voy|ir a|llevar/i.test(t);
  const limpio = t.replace(/[¿?¡!.,]/g, ' ').replace(RELLENO, ' ').replace(/\s+/g, ' ').trim();
  const intentos = [limpio, ...limpio.split(' ').filter(w => w.length > 3).sort((a, b) => b.length - a.length)];
  let of = null;
  for (const q of intentos) { if (!q) continue;
    try { const r = await api('/api/oficinas?texto=' + encodeURIComponent(q)); if (r.features.length) { of = r.features[0]; break; } } catch (_) {} }
  if (!of) { hablar(`No encontré eso. Prueba preguntando por un trámite, por ejemplo kardex, título, becas o admisión.`); return; }
  if (!document.getElementById('landing').hidden) entrarAlMapa();
  await verOficina(of.properties.id);
  setTimeout(() => globo(''), 2500);
  if (quiereRuta) {
    const b = document.getElementById('btn-ruta'), ok = b && await trazarRuta(L.latLng([of.geometry.coordinates[1], of.geometry.coordinates[0]]), of.properties.nombre, b.dataset.gmaps);
    hablar(ok ? `Te marqué la ruta a pie hasta ${of.properties.nombre}. Sigue la línea en el mapa.`
              : `${of.properties.nombre} es la oficina que buscas. Activa tu ubicación y toca Cómo llegar para ver la ruta.`);
  }
  else hablar(texto());
}

const ctl = L.control({ position: 'topright' });
ctl.onAdd = () => {
  const b = L.DomUtil.create('button', 'btn-ubic btn-guia'); b.type = 'button'; b.title = 'Guía que habla'; b.setAttribute('aria-label', 'Abrir la guía que habla');
  b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 2a5 5 0 0 1 5 5v1a5 5 0 0 1-10 0V7a5 5 0 0 1 5-5zm-7 18c0-3.3 3.1-6 7-6s7 2.7 7 6v2H5v-2zm14.5-12.5 1.4-1.4a8 8 0 0 1 0 9.8l-1.4-1.4a6 6 0 0 0 0-7z"/></svg>';
  L.DomEvent.disableClickPropagation(b); b.onclick = () => (caja && !caja.hidden ? cerrar() : abrir());
  return b;
};
// Va antes de la leyenda en la columna de botones
ctl.addTo(mapa);
const ley = document.querySelector('.leyenda'); if (ley) ley.parentElement.appendChild(ley);
