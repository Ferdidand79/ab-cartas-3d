"use client";
import { useEffect, useState, type RefObject } from "react";
import type { Estacion, Mando } from "@/lib/estacion/estacion";
import { alCambiarSonido, despertar, efecto, enSilencio, silenciar } from "@/lib/sonido";
import { Icono, type NombreIcono } from "./base";

/** Cada botón de la página suena al tocarlo; el primer toque también despierta la música. */
export function BotonSonido() {
  const [s, setS] = useState(false);
  useEffect(() => { setS(enSilencio()); const quitar = alCambiarSonido(setS), f = (e: Event) => { if (!e.isTrusted) return; if (!enSilencio()) despertar(); if ((e.target as Element).closest?.("button,a,label,summary")) efecto("clic"); }; document.addEventListener("click", f, true); return () => { quitar(); document.removeEventListener("click", f, true); }; }, []);
  return <button type="button" className="icono cristal" onClick={() => silenciar(!s)} aria-pressed={!s} aria-label={s ? "Activar sonido" : "Silenciar"} title={s ? "Activar sonido" : "Silenciar"}><Icono n={s ? "mudo" : "sonido"} /></button>;
}

/** Mandos flotantes, como en un mapa: caminar, girar, acercar y volver al mejor plano. */
export function Mandos({ nave }: { nave: RefObject<Estacion | null> }) {
  const [ayuda, setAyuda] = useState(false);
  const B = ({ k, n, ic, c }: { k: Mando; n: string; ic: NombreIcono; c?: string }) => { const f = (on: boolean) => () => nave.current?.mandar(k, on); return <button type="button" className={c} aria-label={n} title={n} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); f(true)(); }} onPointerUp={f(false)} onPointerCancel={f(false)} onLostPointerCapture={f(false)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); f(true)(); } }} onKeyUp={f(false)} onBlur={f(false)} onContextMenu={(e) => e.preventDefault()}><Icono n={ic} t={20} /></button>; };
  return (
    <div className="mandos3d" role="group" aria-label="Mandos para moverte">
      {ayuda && <div className="ayuda" role="note"><p><b>Caminar</b>Flechas o W A S D. También puedes tocar el suelo.</p><p><b>Correr</b>Mantén Mayús.</p><p><b>Girar la vista</b>Q y E, o arrastra.</p><p><b>Inclinar</b>R y F.</p><p><b>Acercar</b>+ y −, la rueda o dos dedos.</p></div>}
      <div className="cruceta"><B k="w" n="Avanzar" ic="arriba" c="n" /><B k="a" n="Ir a la izquierda" ic="izq" c="o" /><button type="button" className="c" onClick={() => nave.current?.encuadrar()} aria-label="Volver al mejor plano" title="Volver al mejor plano"><Icono n="centrar" t={20} /></button><B k="d" n="Ir a la derecha" ic="der" c="e" /><B k="s" n="Retroceder" ic="abajo" c="s" /></div>
      <div className="columna"><B k="+" n="Acercar" ic="mas" /><B k="-" n="Alejar" ic="menos" /><B k="q" n="Girar a la izquierda" ic="giroIzq" /><B k="e" n="Girar a la derecha" ic="giroDer" /><button type="button" className="duda" aria-expanded={ayuda} onClick={() => setAyuda(!ayuda)} aria-label="Ver los comandos" title="Ver los comandos">?</button></div>
    </div>
  );
}
