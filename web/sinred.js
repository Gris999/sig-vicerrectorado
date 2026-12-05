// Guía sin internet: la IA y el oído corren DENTRO del navegador (WebGPU / WebAssembly).
// Se descargan una sola vez (con wifi) y quedan guardados en el celular; después funcionan en modo avión.
//  · IA: Qwen2.5 0,5B (MLC) con WebLLM: solo elige la oficina; los datos siguen saliendo de la base.
//  · Oído: Whisper base con transformers.js: pasa la voz a texto sin enviar el audio a ningún servidor.
const WEBLLM = 'https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.89/+esm';
const TRANSFORMERS = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/+esm';
export const MODELO = 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC';
const OIDO = 'Xenova/whisper-base';
const CLAVE = 'guia-sin-internet';

let motor = null, oido = null;
export const hayWebGPU = () => !!navigator.gpu;
export const activada = () => { try { return localStorage.getItem(CLAVE) === '1'; } catch (_) { return false; } };
const marcar = () => { try { localStorage.setItem(CLAVE, '1'); } catch (_) {} };

// ---------------------------------------------------------------- IA en el navegador
export async function prepararIA(avance) {
  if (motor) return motor;
  if (!hayWebGPU()) throw new Error('Este navegador no tiene WebGPU');
  const w = await import(WEBLLM);
  motor = await w.CreateMLCEngine(MODELO, { initProgressCallback: p => avance?.('Inteligencia', p.progress ?? 0) });
  return motor;
}
export async function elegirOficina(prompt) {
  const m = await prepararIA();
  const r = await m.chat.completions.create({ messages: [{ role: 'user', content: prompt }], temperature: 0, max_tokens: 120 });
  const txt = r.choices[0].message.content || '', j = txt.match(/\{[\s\S]*?\}/);   // el modelo pequeño a veces agrega texto: se toma solo el JSON
  return j ? JSON.parse(j[0]) : { id: null };
}

// ---------------------------------------------------------------- oído (voz → texto) en el navegador
export async function prepararOido(avance) {
  if (oido) return oido;
  const { pipeline } = await import(TRANSFORMERS);
  const vistos = {};
  oido = await pipeline('automatic-speech-recognition', OIDO, {
    dtype: 'q8', device: 'wasm',
    progress_callback: p => { if (p.status === 'progress' && p.total) { vistos[p.file] = [p.loaded, p.total];
      const [a, b] = Object.values(vistos).reduce(([x, y], [l, t]) => [x + l, y + t], [0, 0]); avance?.('Voz', a / b); } } });
  return oido;
}
// Graba hasta que la persona deja de hablar (1,2 s de silencio) o hasta 8 s; devuelve audio a 16 kHz
export async function grabar(alEmpezar) {
  const flujo = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
  const ctx = new AudioContext({ sampleRate: 16000 }), src = ctx.createMediaStreamSource(flujo), proc = ctx.createScriptProcessor(4096, 1, 1);
  const trozos = []; let hablo = false, silencio = 0, total = 0;
  alEmpezar?.();
  await new Promise(fin => {
    proc.onaudioprocess = e => {
      const d = new Float32Array(e.inputBuffer.getChannelData(0)); trozos.push(d); total += d.length;
      const nivel = Math.sqrt(d.reduce((a, x) => a + x * x, 0) / d.length);
      if (nivel > 0.02) { hablo = true; silencio = 0; } else if (hablo) silencio += d.length;
      if ((hablo && silencio > 16000 * 1.2) || total > 16000 * 8) fin();
    };
    src.connect(proc); proc.connect(ctx.destination);
  });
  proc.disconnect(); src.disconnect(); flujo.getTracks().forEach(t => t.stop()); await ctx.close();
  const audio = new Float32Array(total); let o = 0; for (const t of trozos) { audio.set(t, o); o += t.length; }
  return audio;
}
export async function transcribir(audio) {
  const o = await prepararOido();
  const r = await o(audio, { language: 'spanish', task: 'transcribe' });
  return String(r.text || '').trim();
}

// ---------------------------------------------------------------- descarga única (con wifi)
// Mapa del campus para modo avión: las teselas de la Ciudad Universitaria (zoom 15 a 19, unas 200) quedan guardadas
const CAMPUS = [-63.2000, -17.7805, -63.1890, -17.7720];
const tx = (lon, z) => Math.floor((lon + 180) / 360 * 2 ** z);
const ty = (lat, z) => { const r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z); };
async function guardarCampus() {
  const urls = [];
  for (let z = 15; z <= 19; z++) for (let x = tx(CAMPUS[0], z); x <= tx(CAMPUS[2], z); x++) for (let y = ty(CAMPUS[3], z); y <= ty(CAMPUS[1], z); y++)
    urls.push(`https://tile.openstreetmap.org/${z}/${x}/${y}.png`);
  const c = await caches.open('sig-teselas');
  for (let i = 0; i < urls.length; i += 6) await Promise.all(urls.slice(i, i + 6).map(async u => {
    if (await c.match(u)) return; try { const x = await fetch(u); if (x.ok) await c.put(u, x); } catch (_) {} }));
}
export async function descargarTodo(avance) {
  const partes = [prepararOido(avance), guardarCampus()];
  if (hayWebGPU()) partes.push(prepararIA(avance));
  await Promise.all(partes);
  marcar();
  return { ia: !!motor, voz: !!oido };
}
