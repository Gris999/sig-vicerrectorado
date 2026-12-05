// Guía 3D que habla (TalkingHead, MIT). Se carga solo cuando alguien la abre: quien no la usa no descarga nada.
// Sale solo la persona, sin cuadro ni fondo, en la esquina inferior derecha del mapa.
// Voz: la del propio navegador, de mujer en español. Labios: sincronía aproximada (módulo de portugués de Brasil).
const BASE = new URL('./vendor/talkinghead/', import.meta.url).href;
let head = null, cargando = null, caja = null, seguir = 0;

// Trámites por ventanilla: primero la Caseta de Informaciones, que dice a qué ventanilla ir
const CASETA = { lat: -17.7777065, lon: -63.1906927, nombre: 'la Caseta de Informaciones' };
const pideCaseta = o => /caseta de informaciones/i.test(o?.indicaciones || '');
const consejo = o => pideCaseta(o) ? 'Primero pasa por la Caseta de Informaciones, ahí te dicen a qué ventanilla ir. ' : '';
const preguntaRuta = o => pideCaseta(o) ? '¿Te marco la ruta a la caseta?' : '¿Te marco la ruta?';
async function rutaA(o) {   // a la caseta si el trámite empieza ahí; si no, a la oficina
  const d = pideCaseta(o) ? CASETA : o, b = document.getElementById('btn-ruta');
  const ok = await trazarRuta(L.latLng([d.lat, d.lon]), d.nombre, `https://www.google.com/maps/dir/?api=1&destination=${d.lat},${d.lon}&travelmode=walking`);
  return hablar(ok ? `Listo. Sigue la línea hasta ${d.nombre}.` : 'Activa tu ubicación para ver la ruta.');
}

const palabras = s => new Set((s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-zñ]{4,}/g) || []);
function texto() {
  const p = window.OFICINA_ACTUAL, abierta = p && document.querySelector('.ficha h2')?.textContent === p.nombre;
  if (!abierta) return 'Hola. Pregúntame por un trámite y te digo dónde es.';
  // Si el lugar se llama casi igual que la oficina, no se repite: «Aquí está…» en vez de «X queda en X»

  const raiz = w => w.replace(/(es|s)$/, ''), n = [...palabras(p.nombre)].map(raiz), ed = new Set([...palabras(p.edificio)].map(raiz));
  const igual = !p.edificio || n.some(w => ed.has(w));
  const sitio = (p.edificio || '').split(' · ')[0];
  const piso = p.piso ? `, ${p.piso.toLowerCase().replace(/ · /g, ', ')}` : '';
  const lugar = igual ? `Aquí está ${p.nombre}${piso}.` : `Aquí está ${p.nombre}, en ${sitio}${piso}.`;
  return `${lugar} ${consejo(p)}${preguntaRuta(p)}`;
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
  t = t.replace(/\bBs\.? ?(\d+)/g, "$1 bolivianos");   // se lee «30 bolivianos», no «B grande s»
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
      <button type="button" class="guia-red" aria-label="Preparar la guía para usar sin internet" title="Usar sin internet">${NUBE}</button>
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
    caja.querySelector('.guia-red').onclick = prepararSinRed;
    estadoSinRed();
  }
  caja.hidden = false; caja.classList.add('cargando'); cancelAnimationFrame(seguir); ubicar();
  try {
    cargando ||= (async () => {
      const { TalkingHead } = await import(BASE + 'talkinghead.mjs');
      head = new TalkingHead(caja.querySelector('.guia-3d'), { lipsyncModules: ['pt_br'], lipsyncLang: 'pt_br', cameraView: 'upper',
        cameraRotateEnable: false, modelFPS: 30, modelPixelRatio: Math.min(2, devicePixelRatio), avatarMood: 'happy', ttsEndpoint: null });
      await head.showAvatar({ url: BASE + 'brunette.glb', body: 'F', avatarMood: 'happy', lipsyncLang: 'pt_br' });
      await poleraUagrm(); await rubiaSinLentes();
    })();
    await cargando;
    caja.classList.remove('cargando');
    head.start?.();
    hablar(texto());
  } catch (e) { console.error(e); cargando = null; cerrar(); }
}
// Polera institucional: blanca, manga corta, con el escudo de la UAGRM al lado derecho del pecho
const cargarImg = src => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = src; });
async function poleraUagrm() {
  const THREE = await import('three');
  const malla = head.armature?.getObjectByName('Wolf3D_Outfit_Top'), mat = malla?.material, img = mat?.map?.image;
  if (!img) return;
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data, s = c.width / 1024, W = c.width;
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i], g = p[i + 1], b = p[i + 2], l = (Math.max(r, g, b) + Math.min(r, g, b)) / 510;
    const px = (i / 4) % W, py = (i / 4 / W) | 0;
    if (px >= 380 * s && py >= 650 * s) { const k = .82 + l * .3; p[i] = Math.min(255, 228 * k); p[i + 1] = 154 * k; p[i + 2] = 123 * k; } // antebrazo: piel (manga corta)
    else { const v = Math.min(255, 165 + l * 140); p[i] = p[i + 1] = p[i + 2] = v; }                                                         // tela blanca, conserva los pliegues
  }
  x.putImageData(d, 0, 0);
  // Escudo: solo el óvalo, sin el fondo del recuadro
  try { const e = await cargarImg(new URL('../../img/escudo-uagrm.jpg', BASE).href); const k = 46 * s / 234, cx = 735 * s, cy = 300 * s;
    x.save(); x.beginPath(); x.ellipse(cx, cy, 96 * k, 140 * k, 0, 0, 7); x.clip(); x.drawImage(e, cx - 117 * k, cy - 170 * k, 234 * k, 328 * k); x.restore(); } catch (_) {}
  const t = new THREE.CanvasTexture(c); t.flipY = mat.map.flipY; t.colorSpace = mat.map.colorSpace; t.wrapS = mat.map.wrapS; t.wrapT = mat.map.wrapT;
  mat.map = t; mat.needsUpdate = true;
}
// Pelo rubio y sin lentes
async function rubiaSinLentes() {
  const THREE = await import('three'), a = head.armature;
  const lentes = a?.getObjectByName('Wolf3D_Glasses'); if (lentes) lentes.visible = false;
  const mat = a?.getObjectByName('Wolf3D_Hair')?.material, img = mat?.map?.image; if (!img) return;
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const l = Math.min(1, (p[i] + p[i + 1] + p[i + 2]) / 765 * 2.2 + .35);   // mechas: conserva el brillo relativo
    p[i] = 232 * l; p[i + 1] = 190 * l; p[i + 2] = 120 * l;
  }
  x.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.flipY = mat.map.flipY; t.colorSpace = mat.map.colorSpace; t.wrapS = mat.map.wrapS; t.wrapT = mat.map.wrapT;
  mat.map = t; if (mat.color) mat.color.set(0xffffff); mat.needsUpdate = true;
}
function cerrar() { speechSynthesis.cancel(); head?.stopSpeaking?.(); head?.stop?.(); cancelAnimationFrame(seguir); if (caja) caja.hidden = true; }

// ---------------------------------------------------------------- preguntas: por voz o escritas
const MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1a7 7 0 0 0 6-6.9h-2z"/></svg>';
const RELLENO = /\b(d[oó]nde|queda|est[aá]|quiero|quisiera|necesito|puedo|sacar|hacer|tramitar|pedir|obtener|mi|mis|el|la|los|las|un|una|de|del|para|c[oó]mo|llego|llegar|voy|ir|ruta|a|al|en|tr[aá]mite|oficina|por|favor|hola|me|se|que|qu[eé]|hay)\b/gi;
function globo(t) { const g = caja.querySelector('.guia-globo'); g.textContent = t; g.hidden = !t; }
function escuchar() {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (sinRedLista() && (!navigator.onLine || !R)) return escucharSinRed();
  if (!R) { caja.querySelector('.guia-preg input').focus(); globo('Escribe tu pregunta abajo'); return; }
  const r = new R(); r.lang = 'es-BO'; r.interimResults = true; r.maxAlternatives = 1;
  const b = caja.querySelector('.guia-mic'); b.classList.add('oyendo'); speechSynthesis.cancel(); globo('Te escucho…');
  r.onresult = e => { const t = [...e.results].map(x => x[0].transcript).join(''); globo('“' + t + '”'); if (e.results[e.results.length - 1].isFinal) preguntar(t); };
  r.onerror = e => { if (e.error === 'network' && sinRedLista()) { b.classList.remove('oyendo'); return escucharSinRed(); } globo('No te escuché bien. Puedes escribir abajo.'); };
  r.onend = () => b.classList.remove('oyendo');
  r.start();
}
// IA local: en localhost la pide la API; en la web publicada el navegador habla directo con Ollama de esta computadora
const MODELO_IA = 'qwen3:4b-instruct-2507-q4_K_M';
let sinIA = false, LISTA_IA = null;
async function promptIA(t) {
  await oficinasIA();
  const lista = LISTA_IA.map(o => `${o.id}: ${o.nombre} — ${(o.funcion || '').slice(0, 120)} Trámites: ${o.tramites || ''}`).join('\n');
  return `Eres la guía de las oficinas del Vicerrectorado de la UAGRM. Según la pregunta, elige la oficina correcta de esta lista.\n${lista}\n\nPregunta: ${t}\n\n` +
    'Si no estás segura, usa id null. No adivines. Responde solo JSON: {"id": número o null si ninguna sirve, "ruta": true si pide cómo llegar, "frase": una frase muy corta en español que diga qué hacer allí, sin repetir el nombre de la oficina}';
}
const limpiarIA = o => { const ids = new Set(LISTA_IA.map(x => x.id)), id = Number(o?.id);
  return { id: ids.has(id) ? id : null, ruta: !!o?.ruta, frase: String(o?.frase || '').slice(0, 160) }; };
async function pedirIA(t) {
  // 1) Ollama en esta computadora (API local o directo desde la web publicada)
  if (!sinIA && navigator.onLine) {
    const c = new AbortController(); setTimeout(() => c.abort(), 20000);
    try {
      if (!/github\.io$/.test(location.hostname)) {
        const r = await fetch('/api/preguntar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ texto: t }), signal: c.signal });
        if (r.ok) return r.json();
        throw new Error('sin IA en la API');
      }
      const r = await fetch('http://localhost:11434/api/generate', { method: 'POST', signal: c.signal, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: MODELO_IA, prompt: await promptIA(t), stream: false, format: 'json', options: { temperature: 0 }, keep_alive: '30m' }) });
      return limpiarIA(JSON.parse((await r.json()).response));
    } catch (_) { sinIA = true; }   // sin Ollama: no se vuelve a intentar
  }
  // 2) IA dentro del navegador (descargada antes con «Usar sin internet»)
  if (sinRedLista()) {
    try { const sr = await sinred(); if (sr.hayWebGPU()) { globo('Pensando sin internet…'); return limpiarIA(await sr.elegirOficina(await promptIA(t))); } } catch (e) { console.warn(e); }
  }
  return null;   // búsqueda normal
}

// ---------------------------------------------------------------- guía sin internet (IA y oído en el navegador)
const NUBE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18a5 5 0 0 1-.6-9.96A6 6 0 0 1 18 9.5a4.5 4.5 0 0 1-.5 8.5H7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 10v6m0 0-2.5-2.5M12 16l2.5-2.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const sinred = () => import(new URL('./sinred.js', import.meta.url).href);
let LISTA_SINRED = false;
const sinRedLista = () => LISTA_SINRED || (() => { try { return localStorage.getItem('guia-sin-internet') === '1'; } catch (_) { return false; } })();
function estadoSinRed() {
  const b = caja?.querySelector('.guia-red'); if (!b) return;
  b.classList.toggle('lista', sinRedLista());
  b.title = sinRedLista() ? 'Lista para usar sin internet' : 'Usar sin internet (descarga única, unos 380 MB)';
}
async function prepararSinRed() {
  if (sinRedLista()) { globo(''); return hablar('Ya estoy lista para ayudarte sin internet.'); }
  if (!navigator.onLine) return hablar('Para prepararme sin internet, primero conéctate a una red wifi una sola vez.');
  const b = caja.querySelector('.guia-red'); b.disabled = true; b.classList.add('bajando');
  const avance = {}; const mostrar = (q, x) => { avance[q] = x; globo('Preparando la guía sin internet: ' + Object.entries(avance).map(([k, v]) => `${k} ${Math.round(v * 100)} %`).join(' · ')); };
  try {
    const sr = await sinred(), r = await sr.descargarTodo(mostrar);
    LISTA_SINRED = true; globo('');
    hablar(r.ia ? 'Listo. Ya puedo escucharte y responderte sin internet.' : 'Listo. Ya puedo escucharte sin internet. Este teléfono no puede correr la inteligencia, pero igual busco tus trámites en el mapa.');
  } catch (e) { console.error(e); globo(''); hablar('No pude descargar la guía sin internet. Prueba con wifi.'); }
  b.disabled = false; b.classList.remove('bajando'); estadoSinRed();
}
// Palabras del campus que el oído suele escribir mal
const CORRECCIONES = [[/\bc[aá]rdex\b/gi, 'kardex'], [/\bbien ?estar\b/gi, 'bienestar'], [/\bno de ?udor\b/gi, 'no deudor'], [/\bde udor\b/gi, 'deudor'],
  [/\bvice ?rrector/gi, 'vicerrector'], [/\bpos ?grado\b/gi, 'posgrado'], [/\bescala f[oó]n\b/gi, 'escalafón'], [/\bp\.? ?s\.? ?a\b/gi, 'PSA']];
const corregirOido = t => CORRECCIONES.reduce((x, [r, b]) => x.replace(r, b), t);
async function escucharSinRed() {
  const b = caja.querySelector('.guia-mic'); speechSynthesis.cancel();
  try {
    const sr = await sinred();
    const audio = await sr.grabar(() => { b.classList.add('oyendo'); globo('Te escucho…'); });
    b.classList.remove('oyendo'); globo('Entendiendo…');
    const t = corregirOido(await sr.transcribir(audio));
    if (!t) return globo('No te escuché bien. Puedes escribir abajo.');
    window.__oido = t; globo('“' + t + '”'); preguntar(t);
  } catch (e) { console.error(e); b.classList.remove('oyendo'); globo('No pude usar el micrófono. Puedes escribir abajo.'); }
}
// ---------------------------------------------------------------- búsqueda por trámite (sin IA, exacta)
// Compara las palabras de la pregunta con cada trámite de cada oficina. Las palabras raras pesan más
// («deudor» está en un solo trámite; «certificado» en muchos), así «no deudor» no se confunde con escalafón.
const VACIAS = new Set('siento hablar ayuda ayudar donde queda esta quiero quisiera necesito puedo sacar hacer tramitar pedir obtener como llego llegar para tramite oficina favor hola tengo saber cual cuales quien hago sale cuesta precio esto este algo sobre pago pagar pagan saco tramito universidad universitario universitaria'.split(' '));
// Sinónimos: la gente pregunta con sus palabras («médico», «qué carrera elijo»); el trámite está escrito de otra forma
const SINONIMOS = [[/^(medic|doctor|enferm|dentist|odontolog|psicolog|consultori)/, 'salud'], [/^(elegir|eleccion|vocacion|orientacion)$/, 'vocacional'],
  [/^(profesor|docencia|catedratic)/, 'docente'], [/^inscrib/, 'admision'], [/^(comedor|comida|almuerzo|alimentacion)/, 'beca']];
const sinonimo = w => (SINONIMOS.find(([r]) => r.test(w)) || [0, w])[1];
const fichas = (s, pregunta) => [...palabras(s)].filter(w => !VACIAS.has(w)).map(w => (pregunta ? sinonimo(w) : w.replace(/^inscrib\w*/, 'inscripcion')).replace(/(es|s)$/, ''));
async function oficinasIA() { return LISTA_IA ||= (await api('/api/oficinas')).features.map(f => f.properties); }
async function porTramite(t) {
  const q = fichas(t, true); if (!q.length) return null;
  const items = (await oficinasIA()).flatMap(o => [o.nombre, o.nombre_alterno, ...(o.tramites || '').split(/;(?![^(]*\))/)]
    .filter(Boolean).map(x => ({ o, x: x.trim(), w: new Set(fichas(x)) })));
  const df = w => new Set(items.filter(i => i.w.has(w)).map(i => i.o.id)).size;
  let mejor = null, empate = false;
  for (const i of items) {
    const hit = q.filter(w => i.w.has(w)); if (!hit.length) continue;
    const enNombre = hit.filter(w => fichas(i.o.nombre).includes(w)).length * .3;   // desempate: la palabra está en el nombre de la oficina
    const s = enNombre + hit.reduce((a, w) => a + 1 / df(w), 0) + hit.length / (i.w.size + 1) * .2 + (/\(Bs/.test(i.x) ? .06 : 0);   // palabra rara = más peso; el trámite con costo es el principal
    if (!mejor || s > mejor.s + .01) { empate = mejor && mejor.o.id !== i.o.id && s - mejor.s < .15; mejor = { ...i, s, hit }; }
    else if (Math.abs(s - mejor.s) <= .01 && i.o.id !== mejor.o.id) empate = true;
  }
  if (!mejor || mejor.s < .5 || empate) return null;   // sin una coincidencia clara no adivina
  return mejor;
}
// Dónde se atiende ese trámite: busca la frase de «Ten en cuenta» que lo nombra (p. ej. «… en la ventanilla 2»)
function ventanillaDe(o, tramite) {
  const w = fichas(tramite);
  const f = (o.indicaciones || '').split(/\.\s+/).find(s => /ventanilla \d+/i.test(s) && w.filter(x => fichas(s).includes(x)).length >= Math.min(2, w.length));
  return f?.match(/ventanillas? \d+(?:\s*(?:y|a|,)\s*\d+)*/i)?.[0];
}
async function responderTramite(m, quiereRuta) {
  const o = m.o, tram = m.x.replace(/\s*\(Bs [^)]*\)$/, '').replace(/\s*\([^)]*\)/g, '').replace(/ \/ /g, ' o ').trim(), bs = m.x.match(/\(Bs ([^)]*)\)/)?.[1];
  if (!document.getElementById('landing').hidden) entrarAlMapa();
  await verOficina(o.id); globo('');
  if (quiereRuta) return rutaA(window.OFICINA_ACTUAL);
  const esNombre = tram === o.nombre || tram === o.nombre_alterno;
  if (esNombre) return hablar(texto());
  const v = ventanillaDe(o, tram);
  const donde = v ? `en ${o.nombre}, ${v}` : `en ${o.nombre}`;
  const pre = v ? '' : consejo(o);   // con ventanilla exacta no hace falta la caseta
  return hablar(`${tram.charAt(0).toUpperCase() + tram.slice(1)}: ${donde.replace(/^en /, 've a ')}${bs ? `. Cuesta ${bs.replace(/^(\d+(?: o \d+)?)\s*/, '$1 bolivianos ').replace(/;/g, ',').trim()}` : ''}. ${pre}${pideCaseta(o) && !v ? '¿Te marco la ruta a la caseta?' : '¿Te marco la ruta?'}`);
}

async function preguntar(t) {
  globo('“' + t + '”');
  const p = window.OFICINA_ACTUAL;
  if (p && /^\s*(s[ií]|dale|ok|claro|por favor|m[aá]rcala|bueno)(?=[\s,.!]|$)/i.test(t)) {   // responde al «¿Te marco la ruta?»
    return rutaA(p);
  }
  if (/^\s*(hola|buen[oa]s?( d[ií]as| tardes| noches)?|qu[eé] tal|gracias)[\s!.,]*$/i.test(t)) {   // saludo o gracias: no es una consulta
    globo(''); return hablar(/gracias/i.test(t) ? 'De nada. Si necesitas otro trámite, pregúntame.' : 'Hola. Pregúntame por un trámite, por ejemplo kardex, título o becas.');
  }
  const quiereRuta0 = /llego|llegar|ruta|c[oó]mo voy|ir a|llevar/i.test(t);
  // 1) Coincidencia clara con un trámite o una oficina: respuesta exacta, sin IA
  try { const m = await porTramite(t); if (m) return responderTramite(m, quiereRuta0); } catch (_) {}
  // 2) IA local, solo si la pregunta es libre (solo existe si la API corre en esta máquina con Ollama); si no responde, búsqueda normal
  try {
    globo('Pensando…');
    const ia = await pedirIA(t);
    if (ia && ia.id) {   // la IA debe apoyarse en algo de la pregunta; si no, no se arriesga
      const o = (await oficinasIA()).find(x => x.id === ia.id), q = fichas(t, true);
      const base = new Set(fichas([o?.nombre, o?.nombre_alterno, o?.tramites, o?.funcion].join(' ')));
      if (!o || !q.some(w => base.has(w))) ia.id = null;
    }
    if (ia && !ia.id) { globo(''); return hablar('No estoy segura de dónde es. Dime el nombre del trámite, por ejemplo certificado de notas, kardex o título.'); }
    if (ia) {
      if (ia.id) {
        if (!document.getElementById('landing').hidden) entrarAlMapa();
        await verOficina(ia.id); globo('');
        const o = window.OFICINA_ACTUAL, b = document.getElementById('btn-ruta');
        if (ia.ruta) return rutaA(o);
        const nq = palabras(t), no = [...palabras(o.nombre)];
        if (no.filter(w => nq.has(w)).length >= Math.min(2, Math.max(1, Math.ceil(no.length * .6)))) return hablar(texto());   // ya nombró la oficina: no repetirla
        return hablar(`Ve a ${o.nombre}. ${ia.frase && !/^(yo|tramito|atiendo|soy)\b/i.test(ia.frase) ? ia.frase.replace(/\.?$/, '. ') : ''}${consejo(o)}${preguntaRuta(o)}`);
      }
    }
  } catch (_) {}
  const quiereRuta = /llego|llegar|ruta|c[oó]mo voy|ir a|llevar/i.test(t);
  const limpio = t.replace(/[¿?¡!.,]/g, ' ').replace(RELLENO, ' ').replace(/\s+/g, ' ').trim();
  const intentos = [limpio, ...limpio.split(' ').filter(w => w.length > 3).sort((a, b) => b.length - a.length)];
  let of = null;
  for (const q of intentos) { if (!q) continue;
    try { const r = await api('/api/oficinas?texto=' + encodeURIComponent(q)); if (r.features.length) { of = r.features[0]; break; } } catch (_) {} }
  if (!of) { hablar(`No lo encontré. Prueba con kardex, título o becas.`); return; }
  if (!document.getElementById('landing').hidden) entrarAlMapa();
  await verOficina(of.properties.id);
  setTimeout(() => globo(''), 2500);
  if (quiereRuta) return rutaA(window.OFICINA_ACTUAL);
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
