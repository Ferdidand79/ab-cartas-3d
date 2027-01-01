// Música, voz y efectos. La música es original (tools/musica.py) y los efectos se sintetizan aquí: nada tiene derechos de terceros.
import { realzar } from "./realce.ts";
let ctx: AudioContext | null = null, musica: GainNode | null = null, master: GainNode | null = null, sonando = false, silencio = false, analizador: AnalyserNode | null = null, vozActual: AudioBufferSourceNode | null = null; const escuchas = new Set<(s: boolean) => void>(), PERIODO = 76.8, VOL = 0.34, BAJO = 0.16;
try { silencio = typeof localStorage !== "undefined" && localStorage.getItem("ab-silencio") === "1"; } catch { /* nada */ }

function crear() {
  if (ctx || typeof AudioContext === "undefined") return; ctx = new AudioContext(); master = ctx.createGain(); master.gain.value = silencio ? 0 : 1; master.connect(ctx.destination); musica = ctx.createGain(); musica.gain.value = 0; musica.connect(master); analizador = ctx.createAnalyser(); analizador.fftSize = 512; analizador.connect(master); document.addEventListener("visibilitychange", () => { if (document.hidden) void ctx?.suspend(); else void ctx?.resume(); });
}
// Cualquier primer toque (incluido el de «Entrar» con el código) deja el sonido listo, sin arrancar la música.
if (typeof document !== "undefined") { const abrir = (e: Event) => { if (!e.isTrusted) return; crear(); if (ctx && !document.hidden) void ctx.resume(); if (ctx?.state === "running") for (const t of ["pointerup", "click", "keydown"]) document.removeEventListener(t, abrir, true); }; for (const t of ["pointerup", "click", "keydown"]) document.addEventListener(t, abrir, true); }

/** Verdadero si el navegador ya deja sonar: sin un toque previo, no. */
export const puedeSonar = () => ctx?.state === "running";

/** Los navegadores solo permiten sonido después de un toque: se llama desde un botón. */
export function despertar() {
  crear(); if (!ctx) return;
  void ctx.resume(); if (!sonando) { sonando = true; void Promise.allSettled(voces).then(() => bufer("/audio/orbita.mp3")).then((b) => { const s = ctx!.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = 0.2; s.loopEnd = 0.2 + PERIODO; s.connect(musica!); s.start(0, 0.2); musica!.gain.setTargetAtTime(vozActual ? VOL * BAJO : VOL, ctx!.currentTime, 1); }).catch(() => { sonando = false; }); }
}
// Primero se bajan los bytes (no necesita permiso ni espera al 3D); se decodifican cuando ya hay contexto.
const bajadas = new Map<string, Promise<ArrayBuffer>>(), guardados = new Map<string, Promise<AudioBuffer>>(), voces: Promise<unknown>[] = [];
function bajar(url: string) { let p = bajadas.get(url); if (!p) { p = fetch(url).then((r) => { if (!r.ok) throw new Error("audio"); return r.arrayBuffer(); }); p.catch(() => bajadas.delete(url)); bajadas.set(url, p); } return p; }
function bufer(url: string, voz = false) { let p = guardados.get(url); if (!p) { p = bajar(url).then((a) => ctx!.decodeAudioData(a.slice(0))).then((b) => { if (voz) for (let c = 0; c < b.numberOfChannels; c++) realzar(b.getChannelData(c)); return b; }); p.catch(() => guardados.delete(url)); guardados.set(url, p); } return p; }
/** Se llama al cargar la página: cuando toque saludar, la voz ya está aquí. */
export function precargar(url: string) { voces.push(bajar(url).catch(() => null)); if (ctx) void bufer(url, true).catch(() => null); }

export const enSilencio = () => silencio;
export function silenciar(v: boolean) { silencio = v; try { localStorage.setItem("ab-silencio", v ? "1" : "0"); } catch { /* nada */ } if (ctx && master) master.gain.setTargetAtTime(v ? 0 : 1, ctx.currentTime, 0.08); if (!v) despertar(); escuchas.forEach((f) => f(v)); }
export function alCambiarSonido(f: (s: boolean) => void) { escuchas.add(f); return () => { escuchas.delete(f); }; }

/** Deja la voz lista para sonar. Si no llega a tiempo o no hay permiso, devuelve null: nunca suena atrasada. */
export async function prepararVoz(url: string, espera = 1500): Promise<AudioBuffer | null> {
  despertar(); if (!ctx) return null;
  const limite = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), ms))]);
  try { if (ctx.state !== "running") await limite(ctx.resume(), 300); if (ctx.state !== "running") return null; return await limite(bufer(url, true), espera); } catch { return null; }
}
/** Hace sonar la voz y baja la música. `segundos` dice por dónde va lo que se está oyendo. */
export function sonar(b: AudioBuffer, alFin?: () => void) {
  if (!ctx || !musica || !analizador) return null; callar();
  const s = ctx.createBufferSource(), t0 = ctx.currentTime, retraso = (ctx.outputLatency || ctx.baseLatency || 0); s.buffer = b; s.connect(analizador); musica.gain.setTargetAtTime(VOL * BAJO, t0, 0.08);
  s.onended = () => { if (vozActual === s) { vozActual = null; musica!.gain.setTargetAtTime(VOL, ctx!.currentTime, 0.6); } alFin?.(); }; vozActual = s; s.start();
  return { duracion: b.duration, segundos: () => ctx!.currentTime - t0 - retraso };
}
export async function hablar(url: string) { const b = await prepararVoz(url, 4000); if (b) sonar(b); }
export function callar() { const v = vozActual; vozActual = null; try { v?.stop(); } catch { /* ya terminó */ } if (v && ctx && musica) musica.gain.setTargetAtTime(VOL, ctx.currentTime, 0.6); }
const muestra = new Uint8Array(256);
/** Volumen de la voz ahora mismo, de 0 a 1: mueve la cabeza del personaje. */
export function nivelVoz() { if (!analizador || !vozActual) return 0; analizador.getByteTimeDomainData(muestra); let s = 0; for (const x of muestra) s += Math.abs(x - 128); return Math.min(1, s / muestra.length / 22); }

export type Efecto = "clic" | "llegada" | "carta" | "enviada" | "golpe" | "logro" | "casi" | "paso" | "balon" | "caida" | "bug" | "dorado" | "uva" | "estrella" | "guardado";
/** Efectos cortos, sintetizados. */
export function efecto(n: Efecto) {
  if (!ctx || !master || silencio || ctx.state !== "running") return; const t = ctx.currentTime;
  const tono = (f: number, f2: number, d: number, g: number, en = 0, tipo: OscillatorType = "sine") => { const o = ctx!.createOscillator(), a = ctx!.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t + en); o.frequency.exponentialRampToValueAtTime(f2, t + en + d); a.gain.setValueAtTime(0.0001, t + en); a.gain.exponentialRampToValueAtTime(g, t + en + 0.008); a.gain.exponentialRampToValueAtTime(0.0001, t + en + d); o.connect(a).connect(master!); o.start(t + en); o.stop(t + en + d + 0.05); };
  const soplo = (d: number, f1: number, f2: number, g: number, en = 0, q = 0.9, pico = 0.45) => { const s = ctx!.createBufferSource(), b = ctx!.createBiquadFilter(), a = ctx!.createGain(); s.buffer = ruido(); b.type = "bandpass"; b.Q.value = q; b.frequency.setValueAtTime(f1, t + en); b.frequency.exponentialRampToValueAtTime(f2, t + en + d); a.gain.setValueAtTime(0.0001, t + en); a.gain.exponentialRampToValueAtTime(g, t + en + d * pico); a.gain.exponentialRampToValueAtTime(0.0001, t + en + d); s.connect(b).connect(a).connect(master!); s.start(t + en, Math.random()); s.stop(t + en + d + 0.05); };
  const acorde = (f: number[], paso: number, d: number, g: number, en = 0) => f.forEach((x, i) => { tono(x, x, d, g, en + i * paso); tono(x * 2, x * 2, d * 0.5, g * 0.25, en + i * paso); });
  switch (n) {
    case "clic": tono(740, 990, 0.07, 0.05, 0, "triangle"); break;
    case "paso": soplo(0.07, 420, 180, 0.05, 0, 1.4, 0.15); break;
    case "llegada": soplo(0.8, 260, 2600, 0.11); acorde([294, 440, 587], 0.07, 0.6, 0.04, 0.3); break;
    case "carta": soplo(0.22, 2600, 5200, 0.07, 0, 0.7, 0.2); soplo(0.18, 3400, 2200, 0.05, 0.2, 0.7, 0.2); acorde([587, 740, 880, 1175], 0.07, 0.7, 0.05, 0.12); break;
    case "enviada": soplo(1.1, 400, 5200, 0.14); acorde([440, 587, 740, 880, 1175, 1480], 0.085, 0.9, 0.05, 0.25); break;
    case "golpe": soplo(0.95, 140, 4200, 0.26, 0, 0.8, 0.85); tono(120, 34, 1.5, 0.55, 0.9); acorde([587, 880, 1175, 1760], 0.045, 1.7, 0.04, 0.92); break;
    case "logro": acorde([587, 740, 880, 1175], 0.1, 0.5, 0.07); acorde([1175, 1480, 1760], 0, 1.4, 0.045, 0.42); break;
    case "casi": tono(440, 392, 0.3, 0.07); tono(330, 294, 0.5, 0.07, 0.2); break;
    case "balon": tono(210, 95, 0.16, 0.3); soplo(0.06, 1500, 700, 0.12, 0, 0.8, 0.1); break;
    case "caida": tono(120, 60, 0.25, 0.2); soplo(0.5, 700, 300, 0.05); break;
    case "bug": tono(520, 90, 0.14, 0.11, 0, "square"); soplo(0.08, 2400, 900, 0.1, 0, 1, 0.1); break;
    case "dorado": acorde([880, 1175, 1760], 0.05, 0.4, 0.07); break;
    case "uva": tono(500, 1100, 0.09, 0.14); tono(1175, 1175, 0.9, 0.05, 0.03); break;
    case "estrella": { const e = [587, 659, 740, 880, 988, 1175, 1318, 1480]; tono(e[(notaEstrella = (notaEstrella + 1) % e.length)], e[notaEstrella], 0.9, 0.08); break; }
    case "guardado": acorde([740, 1175], 0.09, 0.4, 0.06); break;
  }
}
let notaEstrella = 0, bufRuido: AudioBuffer | null = null;
function ruido() { if (!bufRuido) { bufRuido = ctx!.createBuffer(1, ctx!.sampleRate * 3, ctx!.sampleRate); const c = bufRuido.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1; } return bufRuido; }

/** Ambiente propio de cada lugar, muy bajo y debajo de la música. */
let ambiente: { g: GainNode; parar: () => void } | null = null;
export function ambientar(lugar: "taller" | "voley" | "azotea" | "observatorio" | null) {
  if (ambiente) { const a = ambiente; ambiente = null; a.g.gain.setTargetAtTime(0, ctx!.currentTime, 0.4); setTimeout(a.parar, 2200); } if (!ctx || !master || !lugar) return;
  const g = ctx.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(1, ctx.currentTime, 0.8); g.connect(master); const fin: (() => void)[] = [];
  const viento = (f: number, q: number, v: number, lfo: number, prof: number) => { const s = ctx!.createBufferSource(), b = ctx!.createBiquadFilter(), a = ctx!.createGain(), o = ctx!.createOscillator(), p = ctx!.createGain(); s.buffer = ruido(); s.loop = true; b.type = "bandpass"; b.frequency.value = f; b.Q.value = q; a.gain.value = v; o.frequency.value = lfo; p.gain.value = v * prof; o.connect(p).connect(a.gain); s.connect(b).connect(a).connect(g); s.start(); o.start(); fin.push(() => { s.stop(); o.stop(); }); };
  const zumbido = (f: number, v: number) => { const o = ctx!.createOscillator(), a = ctx!.createGain(); o.frequency.value = f; a.gain.value = v; o.connect(a).connect(g); o.start(); fin.push(() => o.stop()); };
  const cada = (min: number, max: number, f: (t: number) => void) => { let id = 0; const x = () => { id = window.setTimeout(() => { if (ctx!.state === "running" && !silencio) f(ctx!.currentTime); x(); }, min + Math.random() * (max - min)); }; x(); fin.push(() => clearTimeout(id)); };
  const nota = (t: number, f: number, d: number, v: number, tipo: OscillatorType = "sine") => { const o = ctx!.createOscillator(), a = ctx!.createGain(); o.type = tipo; o.frequency.value = f; a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(v, t + 0.01); a.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(a).connect(g); o.start(t); o.stop(t + d + 0.02); };
  if (lugar === "taller") { zumbido(58, 0.035); zumbido(116.5, 0.014); viento(3200, 0.5, 0.004, 0.13, 0.5); cada(1400, 4200, (t) => { for (let i = 0; i < 3; i++) nota(t + i * 0.07, [1175, 1480, 1760, 1318][Math.floor(Math.random() * 4)], 0.05, 0.012, "square"); }); }
  if (lugar === "voley") { viento(620, 0.7, 0.05, 0.17, 0.5); viento(1250, 1, 0.024, 0.31, 0.7); cada(4200, 9000, (t) => { nota(t, 2350, 0.22, 0.016, "square"); }); cada(1800, 3600, (t) => nota(t, 120, 0.13, 0.07)); }
  if (lugar === "azotea") { viento(420, 0.6, 0.016, 0.09, 0.6); cada(1500, 3600, (t) => { for (let i = 0; i < 5; i++) nota(t + i * 0.045, 4300, 0.025, 0.008); }); cada(5000, 11000, (t) => { nota(t, 1568, 1.3, 0.011); nota(t + 0.18, 2093, 1.3, 0.008); }); }
  if (lugar === "observatorio") { viento(240, 1.2, 0.05, 0.06, 0.8); zumbido(73.4, 0.03); zumbido(110.3, 0.018); cada(2600, 6500, (t) => { const f = [587, 740, 880, 1175][Math.floor(Math.random() * 4)] * 2; nota(t, f, 2.2, 0.012); }); }
  ambiente = { g, parar: () => { fin.forEach((x) => x()); g.disconnect(); } };
}
