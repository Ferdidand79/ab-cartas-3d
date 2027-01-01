"use client";
import { useEffect, useState } from "react";
import type { Estacion } from "@/lib/tipos";
import { fecha, Icono, pedir, Retrato } from "./base";

/** Solo Abel la ve: quiénes crearon su estación y cuánto movimiento tienen. Sin leer sus cartas. */
export function Comunidad() {
  const [l, setL] = useState<Estacion[] | null>(null), [error, setError] = useState(""), [copiado, setCopiado] = useState(false);
  useEffect(() => { pedir<{ estaciones: Estacion[] }>("/api/panel/estaciones").then((r) => setL(r.estaciones), (e) => setError((e as Error).message)); }, []);
  const cartas = l?.reduce((n, e) => n + e.cartas, 0) ?? 0;
  return (
    <section className="hoja-ajustes"><header className="cabecera"><div><h1>Estaciones de otras personas</h1><p>{l?.length ? `${l.length} ${l.length === 1 ? "persona creó" : "personas crearon"} su estación y ya ${cartas === 1 ? "recibieron 1 carta" : `recibieron ${cartas} cartas`}. Por privacidad, aquí no se ve lo que dicen.` : "Aquí aparecerá cada persona que cree la suya. Verás cómo le va, sin leer sus cartas."}</p></div>
      <button type="button" className="boton" onClick={async () => { await navigator.clipboard.writeText(`${location.origin}/crear`); setCopiado(true); setTimeout(() => setCopiado(false), 2200); }}><Icono n="enlace" t={18} />{copiado ? "Enlace copiado" : "Invitar a crear una"}</button></header>
      {error && <p className="error flota" role="alert">{error}</p>}{!l && !error && <p className="flota" role="status">Buscando estaciones…</p>}
      {l?.length === 0 && <div className="vacio"><h2>Todavía nadie creó la suya</h2><p>Comparte el enlace de invitación. Cada persona arma su personaje, sus textos, su voz, sus módulos y sus secretos.</p></div>}
      {!!l?.length && <ul className="estaciones">{l.map((e) => <li key={e.slug}><Retrato avatar={e.avatar} t={76} /><div><h2>{e.nombre}</h2><p>Creada el {fecha(e.creado)}. {e.editada ? `Ya la personalizó, con ${e.activas} ${e.activas === 1 ? "módulo" : "módulos"}.` : "Aún usa los textos iniciales."}</p><p>{e.ultima ? `Última carta: ${fecha(e.ultima)}` : "Todavía sin cartas"}</p></div><p className="cifra"><b>{e.cartas}</b>{e.cartas === 1 ? "carta" : "cartas"}</p><a className="boton suave" href={`/${e.slug}?previa=1`} target="_blank" rel="noreferrer">Visitar</a></li>)}</ul>}
    </section>
  );
}
