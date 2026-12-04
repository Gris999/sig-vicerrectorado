// Guía 3D que habla (TalkingHead, MIT). Se carga solo cuando alguien la abre: quien no la usa no descarga nada.
// Voz: la del propio navegador en español. Labios: sincronía aproximada con el módulo de portugués de Brasil.
const BASE = new URL('./vendor/talkinghead/', import.meta.url).href;
let head = null, cargando = null, panel = null;

function texto() {
  const p = window.OFICINA_ACTUAL, abierta = p && document.querySelector('.ficha h2')?.textContent === p.nombre;
  if (!abierta) return 'Hola, soy tu guía del Vicerrectorado. Busca un trámite o toca una oficina en el mapa, y te digo dónde queda y cómo llegar.';
  const donde = [p.edificio, p.piso].filter(Boolean).join(', ');
  return `${p.nombre}${donde ? ' está en ' + donde : ''}. ${p.funcion ? p.funcion.split('.')[0] + '. ' : ''}Toca Cómo llegar y te muestro la ruta a pie desde donde estás.`;
}

// Voz de mujer en español: primero las conocidas por nombre (macOS, Chrome, Windows, Android), luego cualquiera en español
const MUJERES = /paulina|m[oó]nica|marisol|soledad|ang[eé]lica|isabela|francisca|luciana|helena|sabina|laura|elvira|dalia|google espa[nñ]ol|female|mujer/i;
function vozEs() { const v = speechSynthesis.getVoices().filter(x => /^es/i.test(x.lang)); return v.find(x => MUJERES.test(x.name) && !/jorge|diego|juan|carlos|pablo|male\b/i.test(x.name)) || v[0]; }

function hablar(t) {
  $sub().textContent = t;
  speechSynthesis.cancel(); head.stopSpeaking?.();
  const palabras = t.split(/\s+/).filter(Boolean), wtimes = [], wdur = []; let ms = 0;
  palabras.forEach(w => { const d = Math.max(160, w.replace(/[^\p{L}\d]/gu, '').length * 72); wtimes.push(ms); wdur.push(d); ms += d + (/[.,;:]$/.test(w) ? 260 : 40); });
  const ctx = head.audioCtx, audio = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * (ms + 300) / 1000), ctx.sampleRate);
  const u = new SpeechSynthesisUtterance(t); u.lang = 'es-ES'; const v = vozEs(); if (v) u.voice = v; u.rate = 1; u.pitch = 1.1;
  let empezo = false;
  const labios = () => { if (empezo) return; empezo = true; ctx.resume?.(); head.speakAudio({ audio, words: palabras, wtimes, wdurations: wdur }, { lipsyncLang: 'pt_br' }); };
  u.onstart = labios; setTimeout(labios, 600);   // por si el navegador no avisa el inicio
  speechSynthesis.speak(u);
}

const $sub = () => panel.querySelector('.guia-sub');

async function abrir() {
  if (!panel) {
    panel = document.createElement('section'); panel.className = 'guia'; panel.setAttribute('aria-label', 'Guía');
    panel.innerHTML = `<div class="guia-3d"><p class="guia-carga">Preparando a tu guía…</p></div><p class="guia-sub" aria-live="polite"></p>
      <div class="guia-acc"><button type="button" data-g="repetir">Repetir</button><button type="button" data-g="cerrar" aria-label="Cerrar la guía">✕</button></div>`;
    document.getElementById('mapa').appendChild(panel);
    L.DomEvent.disableClickPropagation(panel); L.DomEvent.disableScrollPropagation(panel);
    panel.querySelector('[data-g=cerrar]').onclick = cerrar;
    panel.querySelector('[data-g=repetir]').onclick = () => head && hablar(texto());
  }
  panel.hidden = false;
  try {
    cargando ||= (async () => {
      const { TalkingHead } = await import(BASE + 'talkinghead.mjs');
      head = new TalkingHead(panel.querySelector('.guia-3d'), { lipsyncModules: ['pt_br'], lipsyncLang: 'pt_br', cameraView: 'head',
        cameraRotateEnable: false, modelFPS: 30, modelPixelRatio: Math.min(2, devicePixelRatio), avatarMood: 'happy', ttsEndpoint: null });
      await head.showAvatar({ url: BASE + 'brunette.glb', body: 'F', avatarMood: 'happy', lipsyncLang: 'pt_br' });
      panel.querySelector('.guia-carga')?.remove();
    })();
    await cargando;
    head.start?.();
    hablar(texto());
  } catch (e) {
    console.error(e); cargando = null;
    panel.querySelector('.guia-3d').innerHTML = '<p class="guia-carga">No se pudo cargar la guía en este dispositivo.</p>';
  }
}
function cerrar() { speechSynthesis.cancel(); head?.stopSpeaking?.(); head?.stop?.(); if (panel) panel.hidden = true; }

// Botón en la columna de controles del mapa
const ctl = L.control({ position: 'topright' });
ctl.onAdd = () => {
  const b = L.DomUtil.create('button', 'btn-ubic btn-guia'); b.type = 'button'; b.title = 'Guía que habla'; b.setAttribute('aria-label', 'Abrir la guía que habla');
  b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 2a5 5 0 0 1 5 5v1a5 5 0 0 1-10 0V7a5 5 0 0 1 5-5zm-7 18c0-3.3 3.1-6 7-6s7 2.7 7 6v2H5v-2zm14.5-12.5 1.4-1.4a8 8 0 0 1 0 9.8l-1.4-1.4a6 6 0 0 0 0-7z"/></svg>';
  L.DomEvent.disableClickPropagation(b); b.onclick = () => (panel && !panel.hidden ? cerrar() : abrir());
  return b;
};
ctl.addTo(mapa);
