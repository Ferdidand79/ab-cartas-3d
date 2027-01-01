"use client";
import { useEffect, useRef, useState } from "react";
import type { Estacion } from "@/lib/estacion/estacion";
import { callar, efecto, nivelVoz, precargar, prepararVoz, sonar } from "@/lib/sonido";

export type FaseCine = "golpe" | "habla" | "camina" | "fin";
/** Barras de cine, subtítulos y voz del anfitrión. La estación marca las fases y esta capa las acompaña. */
export function Intro({ fase, nave, nombre, slug, voz }: { fase: FaseCine | null; nave: Estacion | null; nombre: string; slug: string; voz: number }) {
  const [linea, setLinea] = useState(""), viva = useRef(0), abel = slug === "abel";
  const url = voz ? `/api/espacios/${slug}/voz?v=${voz}` : abel ? "/audio/saludo-abel.mp3" : "/audio/saludo.mp3";
  useEffect(() => { precargar(url); }, [url]);
  useEffect(() => {
    if (fase === "golpe") { efecto("golpe"); void prepararVoz(url, 8000); } // se decodifica mientras cae la cámara
    if (fase !== "habla") { if (fase !== "camina") setLinea(""); return; }
    const turno = ++viva.current; let cuadro = 0, reloj: ReturnType<typeof setInterval> | undefined;
    const guion: [number, string][] = voz ? [[0, `Soy ${nombre}. ¡Feliz Año Nuevo!`]] : abel ? [[0, "¡Hola! Soy Abel."], [1.45, "¡Feliz Año Nuevo!"], [2.8, "Déjame unas palabras, o un recuerdo."]] : [[0, "¡Feliz Año Nuevo!"], [1.4, "Déjame unas palabras, o un recuerdo."]];
    if (nave) nave.vozNivel = nivelVoz;
    void prepararVoz(url, 1200).then((b) => {
      if (viva.current !== turno) return;
      // El texto sigue el reloj del audio; sin voz, el del navegador.
      const v = b ? sonar(b) : null, t0 = performance.now(), segundos = v ? v.segundos : () => (performance.now() - t0) / 1000, total = (v?.duracion ?? (abel ? 5.2 : 3.9)) + 0.35;
      const seguir = () => { if (viva.current !== turno) return; const s = segundos(); let l = ""; for (const [t, texto] of guion) if (s >= t) l = texto; setLinea(l); if (s >= total) { clearInterval(reloj); cancelAnimationFrame(cuadro); nave?.caminar(); } };
      const pintar = () => { seguir(); if (viva.current === turno && segundos() < total) cuadro = requestAnimationFrame(pintar); };
      reloj = setInterval(seguir, 250); pintar();
    });
    return () => { viva.current++; clearInterval(reloj); cancelAnimationFrame(cuadro); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase]);
  const on = fase === "golpe" || fase === "habla";
  return <div className="cine" data-on={on} aria-hidden={!on}><i /><p aria-live="polite" key={linea}>{on ? linea : ""}</p><i />{on && <button type="button" className="boton cristal" onClick={() => { viva.current++; callar(); nave?.saltarIntro(); }}>Saltar</button>}</div>;
}
