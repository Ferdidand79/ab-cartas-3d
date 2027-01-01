"use client";
import { useEffect, useState } from "react";
import type { Estacion } from "@/lib/estacion/estacion";
import { deshacerEstrella, nombrarConstelacion, type EstadoReto } from "@/lib/estacion/retos";
import { RETOS } from "@/lib/retos-texto";
import { MAX_NOMBRE_CONSTELACION, type Regalo, type Secreto } from "@/lib/tipos";
import { efecto } from "@/lib/sonido";
import { Icono, pedir } from "./base";

export function PanelReto({ e, meta, nave, nombre, slug, previa, alDedicar, alSalir }: { e: EstadoReto; meta: number; nave: Estacion | null; nombre: string; slug: string; previa: boolean; alDedicar: (r: Regalo) => void; alSalir: () => void }) {
  const r = RETOS[e.mundo], dib = e.mundo === "observatorio", [secreto, setSecreto] = useState<Secreto | null>(null), [titulo, setTitulo] = useState(""), [error, setError] = useState(""), logrado = e.puntos >= meta;
  useEffect(() => {
    if (e.fase !== "fin") { setSecreto(null); setError(""); return; } efecto(logrado ? "logro" : "casi"); if (!logrado) return; nave?.celebrar();
    pedir<{ secreto: Secreto }>(`/api/espacios/${slug}/secreto`, { mundo: e.mundo, puntos: e.puntos }).then((x) => setSecreto(x.secreto), (x) => setError((x as Error).message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [e.fase]);
  if (e.fase === "jugando") return (
    <div className="marcador"><div className="fila"><span className="cifra"><b>{e.puntos}</b>de {meta} para desbloquear</span><span className="cifra der"><b>{e.tiempo}</b>segundos</span></div><i className="barra-meta"><i style={{ width: `${Math.min(100, (e.puntos / meta) * 100)}%` }} /></i><p role="status">{e.aviso || " "}</p>
      <div className="fila">{dib && <button type="button" className="boton cristal" onClick={() => nave?.retoActual && deshacerEstrella(nave.retoActual)}>Deshacer</button>}<button type="button" className={dib ? "boton" : "boton cristal"} onClick={() => nave?.terminarReto()}>{dib ? "Terminar dibujo" : "Terminar"}</button></div></div>
  );
  if (e.fase === "listo") return (
    <section className="ficha reto"><h2>{r.nombre}</h2><p>{r.como}</p><p className="premio"><Icono n="candado" t={18} />Llega a {meta} puntos y descubre algo de {nombre}.</p><div className="fila"><button type="button" className="boton" onClick={() => nave?.empezarReto()}><Icono n="jugar" t={18} />Empezar</button><button type="button" className="boton suave" onClick={alSalir}>Ahora no</button></div></section>
  );
  const sirve = e.puntos > 0 && (!dib || e.puntos >= 30);
  return (
    <section className="ficha reto" aria-live="polite"><h2>{logrado ? "¡Lo lograste!" : "Casi"}</h2><p><b className="puntaje">{e.puntos}</b> {r.unidad}{!logrado && `. Te faltaron ${meta - e.puntos} para desbloquear el secreto.`}</p>
      {secreto && <div className="secreto"><h3>{secreto.titulo}</h3><p>{secreto.texto}</p></div>}{error && <p className="error" role="alert">{error}</p>}
      {dib && sirve && <label className="campo"><span>Ponle nombre a tu constelación</span><input value={titulo} maxLength={MAX_NOMBRE_CONSTELACION} onChange={(x) => setTitulo(x.target.value)} /></label>}
      <div className="fila">{sirve && <button type="button" className="boton" onClick={() => { const a = nave?.retoActual; if (!a) return; if (dib) nombrarConstelacion(a, titulo.trim()); alDedicar(a.regalo()); }}><Icono n="regalo" t={18} />Dedicárselo a {nombre}</button>}<button type="button" className="boton suave" onClick={() => { nave?.prepararReto(e.mundo); nave?.empezarReto(); }}>Otra vez</button><button type="button" className="boton suave" onClick={alSalir}>Salir</button></div>{previa && <small>Vista de visitante: lo dedicado no se envía.</small>}</section>
  );
}
