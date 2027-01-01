"use client";
import { useState } from "react";
import { LIMITES } from "@/lib/config";
import { ICONO_ZONA, RETOS } from "@/lib/retos-texto";
import { ORDEN, type Avatar, type ConfigDueno, type Espacio, type Mundo } from "@/lib/tipos";
import { efecto } from "@/lib/sonido";
import { Icono, pedir } from "./base";
import { CreadorAvatar } from "./CreadorAvatar";
import { GrabarSaludo } from "./GrabarSaludo";

function Lista({ titulo, ayuda, valores, max, alCambiar }: { titulo: string; ayuda: string; valores: string[]; max: number; alCambiar: (v: string[]) => void }) {
  const [t, setT] = useState(""), sumar = () => { const x = t.trim(); if (x && valores.length < max && !valores.includes(x)) alCambiar([...valores, x]); setT(""); };
  return (
    <div className="etiquetas" role="group" aria-label={titulo}><h3>{titulo}</h3><p>{ayuda}</p><ul>{valores.map((v) => <li key={v}>{v}<button type="button" onClick={() => alCambiar(valores.filter((x) => x !== v))} aria-label={`Quitar ${v}`}><Icono n="cerrar" t={15} /></button></li>)}</ul>
      {valores.length < max && <div className="agregar"><input value={t} maxLength={LIMITES.item} aria-label={`Agregar a ${titulo}`} placeholder="Escribe y agrega" onChange={(e) => setT(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); sumar(); } }} /><button type="button" className="boton suave" onClick={sumar} disabled={!t.trim()}><Icono n="mas" t={18} />Agregar</button></div>}</div>
  );
}
const Campo = ({ n, v, max, alCambiar, largo, ayuda }: { n: string; v: string; max: number; alCambiar: (v: string) => void; largo?: boolean; ayuda?: string }) => <label className="campo"><span>{n}</span>{largo ? <textarea value={v} maxLength={max} rows={3} onChange={(e) => alCambiar(e.target.value)} /> : <input value={v} maxLength={max} onChange={(e) => alCambiar(e.target.value)} />}<small>{ayuda ? `${ayuda} ` : ""}{v.length} de {max}</small></label>;

export function Ajustes({ espacio, config, alGuardar, alVoz }: { espacio: Espacio; config: ConfigDueno; alVoz: (v: number) => void; alGuardar: (e: Espacio, c: ConfigDueno) => void }) {
  const [c, setC] = useState(config), [nombre, setNombre] = useState(espacio.nombre), [avatar, setAvatar] = useState<Avatar>(espacio.avatar), [estado, setEstado] = useState<"" | "va" | "ok">(""), [error, setError] = useState(""), abel = espacio.slug === "abel";
  const cambio = JSON.stringify([c, nombre, avatar]) !== JSON.stringify([config, espacio.nombre, espacio.avatar]), poner = (x: Partial<ConfigDueno>) => { setC({ ...c, ...x }); setEstado(""); }, zona = (m: Mundo, x: Partial<ConfigDueno["zonas"][Mundo]>) => poner({ zonas: { ...c.zonas, [m]: { ...c.zonas[m], ...x } } }), sec = (m: Mundo, x: Partial<ConfigDueno["secretos"][Mundo]>) => poner({ secretos: { ...c.secretos, [m]: { ...c.secretos[m], ...x } } }), activas = ORDEN.filter((m) => c.zonas[m].activa).length;
  return (
    <form className="ajustes" onSubmit={async (e) => { e.preventDefault(); setEstado("va"); setError(""); try { const r = await pedir<{ espacio: Espacio; config: ConfigDueno }>("/api/panel/config", { nombre: nombre.trim(), avatar, config: c }, "PUT"); setC(r.config); setNombre(r.espacio.nombre); alGuardar(r.espacio, r.config); setEstado("ok"); efecto("guardado"); } catch (x) { setEstado(""); setError((x as Error).message); } }}>
      <section><header><h2>Cómo te presentas</h2><p>Es lo primero que leen al entrar.</p></header><div className="campos"><Campo n="Tu nombre" v={nombre} max={40} alCambiar={(v) => { setNombre(v); setEstado(""); }} /><Campo n="Título" v={c.titulo} max={LIMITES.titulo} alCambiar={(titulo) => poner({ titulo })} /><Campo n="Presentación" largo v={c.presentacion} max={LIMITES.presentacion} alCambiar={(presentacion) => poner({ presentacion })} /><Campo n="Tu carta de bienvenida" v={c.bienvenida} max={LIMITES.bienvenida} alCambiar={(bienvenida) => poner({ bienvenida })} ayuda="Flota junto a las demás." /></div></section>
      <section><header><h2>Tu voz</h2><p>Tu personaje saluda al empezar. Ahora usa una voz generada; con la tuya será mucho más tuyo.</p></header><GrabarSaludo slug={espacio.slug} nombre={nombre} voz={espacio.voz ?? 0} alCambiar={alVoz} /></section>
      <section><header><h2>Lo que te define</h2><p>Aparece en la portada y dentro del taller.</p></header><div className="campos"><Lista titulo="Tus gustos" ayuda="Se leen en la portada como «Me mueve»." valores={c.gustos} max={LIMITES.gustos} alCambiar={(gustos) => poner({ gustos })} /><Lista titulo="Tus herramientas" ayuda="Giran alrededor de la mesa holográfica. La primera sale destacada." valores={c.herramientas} max={LIMITES.herramientas} alCambiar={(herramientas) => poner({ herramientas })} /></div></section>
      <section><header><h2>Módulos de tu estación</h2><p>Enciende los que quieras mostrar. Cada uno guarda un reto y un secreto tuyo que se abre al superarlo.</p></header><div className="modulos">{ORDEN.map((m) => { const z = c.zonas[m]; return (
        <details key={m} data-on={z.activa}><summary><Icono n={ICONO_ZONA[m]} t={24} /><span><b>{z.nombre}</b>{z.activa ? `Reto: ${RETOS[m].nombre}` : "Apagado"}</span></summary><div className="campos">
          <label className="interruptor ancho"><input type="checkbox" checked={z.activa} disabled={z.activa && activas === 1} onChange={(e) => zona(m, { activa: e.target.checked })} /><i /><span><b>Mostrar este módulo</b>{z.activa && activas === 1 ? "Tu estación necesita al menos uno encendido." : "Si lo apagas, sus cartas siguen guardadas aquí."}</span></label>
          <Campo n="Nombre" v={z.nombre} max={LIMITES.zona.nombre} alCambiar={(nombre) => zona(m, { nombre })} /><Campo n="Qué significa para ti" v={z.lema} max={LIMITES.zona.lema} alCambiar={(lema) => zona(m, { lema })} largo /><Campo n="Pregunta para quien escribe" v={z.pregunta} max={LIMITES.zona.pregunta} alCambiar={(pregunta) => zona(m, { pregunta })} />
          <label className="campo"><span>Puntos para abrir el secreto</span><input type="range" min={m === "observatorio" ? 30 : 40} max={m === "observatorio" ? 140 : m === "azotea" ? 220 : 400} step={10} value={z.meta} onChange={(e) => zona(m, { meta: +e.target.value })} /><small>{z.meta} puntos</small></label>
          <Campo n="Título del secreto" v={c.secretos[m].titulo} max={LIMITES.secreto.titulo} alCambiar={(titulo) => sec(m, { titulo })} /><Campo n="El secreto" largo v={c.secretos[m].texto} max={LIMITES.secreto.texto} alCambiar={(texto) => sec(m, { texto })} /></div></details>); })}</div></section>
      {!abel && <section><header><h2>Tu personaje</h2><p>Es quien recibe a las visitas en la plaza.</p></header><CreadorAvatar avatar={avatar} alCambiar={(a) => { setAvatar(a); setEstado(""); }} /></section>}
      <div className="guardar" data-on={cambio || estado === "ok" || !!error}><p role="status" className={error ? "error" : ""}>{error || (estado === "ok" && !cambio ? "Guardado. Ya se ve en tu estación." : "Tienes cambios sin guardar.")}</p>{cambio && <button className="boton" disabled={estado === "va"}>{estado === "va" ? "Guardando…" : "Guardar cambios"}</button>}</div>
    </form>
  );
}
