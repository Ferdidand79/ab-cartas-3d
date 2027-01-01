"use client";
import { useEffect, useRef, useState } from "react";
import { hablar } from "@/lib/sonido";
import { Icono, pedir } from "./base";

const MAX = 10;
/** Pasa cualquier grabación a WAV mono de 16 kHz: suena en todos los celulares. Recorta silencios y nivela el volumen. */
async function aWav(b: Blob): Promise<string> {
  const c = new AudioContext(), o = await c.decodeAudioData(await b.arrayBuffer()); void c.close(); const off = new OfflineAudioContext(1, Math.ceil(Math.min(o.duration, MAX + 1) * 16000), 16000), s = off.createBufferSource(); s.buffer = o; s.connect(off.destination); s.start(); let x = (await off.startRendering()).getChannelData(0);
  let a = 0, z = x.length - 1; while (a < z && Math.abs(x[a]) < 0.015) a++; while (z > a && Math.abs(x[z]) < 0.015) z--; x = x.slice(Math.max(0, a - 1600), Math.min(x.length, z + 4000)); if (x.length < 6400) throw new Error("No se escuchó tu voz. Acércate al micrófono e inténtalo otra vez."); const p = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0.01), g = Math.min(8, 0.9 / p);
  const v = new DataView(new ArrayBuffer(44 + x.length * 2)), t = (i: number, s: string) => [...s].forEach((l, k) => v.setUint8(i + k, l.charCodeAt(0))); t(0, "RIFF"); v.setUint32(4, 36 + x.length * 2, true); t(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); t(36, "data"); v.setUint32(40, x.length * 2, true); x.forEach((m, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, m * g)) * 32767, true));
  const u = new Uint8Array(v.buffer); let r = ""; for (let i = 0; i < u.length; i += 8192) r += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(r);
}
export function GrabarSaludo({ slug, nombre, voz, alCambiar }: { slug: string; nombre: string; voz: number; alCambiar: (v: number) => void }) {
  const [fase, setFase] = useState<"" | "graba" | "prepara" | "prueba" | "guarda">(""), [s, setS] = useState(0), [error, setError] = useState(""), [toma, setToma] = useState<{ audio: string; url: string } | null>(null), viva = useRef(true), cortar = useRef<(usar: boolean) => void>(() => {});
  useEffect(() => { viva.current = true; return () => { viva.current = false; cortar.current(false); }; }, []);
  useEffect(() => () => { if (toma) URL.revokeObjectURL(toma.url); }, [toma]);
  const guardar = async (audio: string | null) => { setFase("guarda"); setError(""); try { const r = await pedir<{ voz: number }>("/api/panel/voz", { audio }, "PUT"); alCambiar(r.voz); setToma(null); setFase(""); } catch (e) { setError((e as Error).message); setFase(audio ? "prueba" : ""); } };
  /** Nada sale de este dispositivo hasta que la persona escucha la toma y toca «Usar este saludo». */
  const grabar = async () => {
    setError(""); setToma(null); let m: MediaStream; try { m = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch { return setError("No pude usar el micrófono. Dale permiso en tu navegador y vuelve a intentar."); }
    const soltar = () => m.getTracks().forEach((x) => x.stop()); if (!viva.current) return soltar();
    const r = new MediaRecorder(m), t: Blob[] = []; let usar = true; const reloj = setInterval(() => setS((x) => x + 1), 1000), tope = setTimeout(() => cortar.current(true), MAX * 1000);
    cortar.current = (u) => { usar = u; clearInterval(reloj); clearTimeout(tope); cortar.current = () => {}; if (r.state !== "inactive") r.stop(); soltar(); };
    r.ondataavailable = (e) => t.push(e.data); r.onstop = async () => { if (!usar || !viva.current) return; setFase("prepara"); try { const audio = await aWav(new Blob(t, { type: r.mimeType })); if (!viva.current) return; const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(audio), (c) => c.charCodeAt(0))], { type: "audio/wav" })); setToma({ audio, url }); setFase("prueba"); void hablar(url); } catch (e) { setError((e as Error).message); setFase(""); } };
    r.start(); setS(0); setFase("graba");
  };
  return (
    <div className="grabar"><p className="guion">«¡Hola! Soy {nombre}. ¡Feliz Año Nuevo! Déjame unas palabras, o un recuerdo.»</p>
      <div className="fila">{fase === "graba" ? <><button type="button" className="boton rojo" onClick={() => cortar.current(true)}><Icono n="parar" t={18} />Terminar ({Math.max(0, MAX - s)})</button><button type="button" className="boton suave" onClick={() => { cortar.current(false); setFase(""); }}>Cancelar</button></>
        : fase === "prueba" && toma ? <><button type="button" className="boton" onClick={() => void guardar(toma.audio)}>Usar este saludo</button><button type="button" className="boton suave" onClick={() => void hablar(toma.url)}><Icono n="jugar" t={18} />Escuchar</button><button type="button" className="boton suave" onClick={() => void grabar()}>Grabar otra vez</button><button type="button" className="boton suave" onClick={() => { setToma(null); setFase(""); }}>Descartar</button></>
        : <><button type="button" className="boton" disabled={!!fase} onClick={() => void grabar()}><Icono n="microfono" t={18} />{fase === "guarda" ? "Guardando…" : fase ? "Preparando…" : voz ? "Grabar otra vez" : "Grabar mi saludo"}</button><button type="button" className="boton suave" disabled={!!fase} onClick={() => void hablar(voz ? `/api/espacios/${slug}/voz?v=${voz}` : slug === "abel" ? "/audio/saludo-abel.mp3" : "/audio/saludo.mp3")}><Icono n="jugar" t={18} />Escuchar</button>{voz > 0 && !fase && <button type="button" className="boton suave" onClick={() => void guardar(null)}>Volver a la voz generada</button>}</>}</div>
      <p role={error ? "alert" : "status"} className={error ? "error" : ""}>{error || (fase === "graba" ? "Grabando. Habla cerca del micrófono." : fase === "prueba" ? "Escúchala. Todavía no la oye nadie más." : voz ? "Ya se usa tu voz." : "")}</p></div>
  );
}
