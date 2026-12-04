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
async function vozMujer() {
  const es = (await voces()).filter(x => /^es/i.test(x.lang) && !HOMBRES.test(x.name));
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
  u.lang = v?.lang || 'es-MX'; if (v) u.voice = v; u.rate = 1; u.pitch = 1.05;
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
      <button type="button" class="guia-x" aria-label="Cerrar la guía">✕</button>`;
    document.getElementById('mapa').appendChild(caja);
    L.DomEvent.disableClickPropagation(caja); L.DomEvent.disableScrollPropagation(caja);
    caja.querySelector('.guia-x').onclick = cerrar;
    caja.querySelector('.guia-3d').onclick = () => head && hablar(texto());   // tocarla: repite
  }
  caja.hidden = false; caja.classList.add('cargando'); cancelAnimationFrame(seguir); ubicar();
  try {
    cargando ||= (async () => {
      const { TalkingHead } = await import(BASE + 'talkinghead.mjs');
      head = new TalkingHead(caja.querySelector('.guia-3d'), { lipsyncModules: ['pt_br'], lipsyncLang: 'pt_br', cameraView: 'upper',
        cameraRotateEnable: false, modelFPS: 30, modelPixelRatio: Math.min(2, devicePixelRatio), avatarMood: 'happy', ttsEndpoint: null });
      await head.showAvatar({ url: BASE + 'brunette.glb', body: 'F', avatarMood: 'happy', lipsyncLang: 'pt_br' });
    })();
    await cargando;
    caja.classList.remove('cargando');
    head.start?.();
    hablar(texto());
  } catch (e) { console.error(e); cargando = null; cerrar(); }
}
function cerrar() { speechSynthesis.cancel(); head?.stopSpeaking?.(); head?.stop?.(); cancelAnimationFrame(seguir); if (caja) caja.hidden = true; }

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
