"use client";
import { ICONO_ZONA } from "@/lib/retos-texto";
import { ORDEN, type Config, type Mundo } from "@/lib/tipos";
import { Icono } from "./base";

/** Mapa rápido: lleva caminando a cada módulo de la estación. */
export function Muelle({ config, zona, cuenta, alIr }: { config: Config; zona: Mundo | null; cuenta: (m: Mundo) => number; alIr: (m: Mundo | null) => void }) {
  return (
    <nav className="muelle" aria-label="Módulos de la estación">
      <button type="button" aria-pressed={zona === null} onClick={() => alIr(null)}><Icono n="mapa" /><span>Plaza</span></button>
      {ORDEN.filter((m) => config.zonas[m].activa).map((m) => { const n = cuenta(m); return <button type="button" key={m} aria-pressed={zona === m} onClick={() => alIr(m)}><Icono n={ICONO_ZONA[m]} /><span>{config.zonas[m].nombre}</span>{n > 0 && <small>{n}</small>}</button>; })}
    </nav>
  );
}
