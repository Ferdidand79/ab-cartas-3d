"use client";
import { useEffect, useState } from "react";
import { avatarAlAzar } from "@/lib/avatar3d";
import type { Avatar } from "@/lib/tipos";
import { Icono, Marca, pedir } from "./base";
import { CreadorAvatar } from "./CreadorAvatar";

const aSlug = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30);
export function Crear() {
  const [avatar, setAvatar] = useState<Avatar | null>(null), [nombre, setNombre] = useState(""), [slug, setSlug] = useState(""), [tocado, setTocado] = useState(false), [error, setError] = useState(""), [va, setVa] = useState(false), [hecho, setHecho] = useState<{ slug: string; codigo: string } | null>(null), [copia, setCopia] = useState("");
  useEffect(() => setAvatar(avatarAlAzar()), []);
  const copiar = async (q: string, t: string) => { await navigator.clipboard.writeText(t); setCopia(q); setTimeout(() => setCopia(""), 2000); };
  if (hecho) { const url = `${location.origin}/${hecho.slug}`; return (
    <main className="simple"><div className="simple-fondo" /><section className="caja"><Marca t={48} /><h1>Tu estación está lista</h1><p>Comparte el enlace. Guarda el código: es la única forma de leer tus cartas y no se vuelve a mostrar.</p>
      {([["Tu enlace", url], ["Tu código", hecho.codigo]] as const).map(([n, v]) => <div className="dato" key={n}><span>{n}</span><code>{v}</code><button type="button" className="boton suave" onClick={() => void copiar(n, v)}>{copia === n ? "Copiado" : "Copiar"}</button></div>)}
      <div className="fila"><a className="boton" href={`/${hecho.slug}`}>Ver mi estación</a><a className="boton suave" href="/panel">Configurarla y leer mis cartas</a></div></section></main>); }
  return (
    <main className="simple"><div className="simple-fondo" /><form className="caja ancha" onSubmit={async (e) => { e.preventDefault(); setVa(true); setError(""); try { setHecho(await pedir("/api/espacios", { nombre: nombre.trim(), slug, avatar })); } catch (x) { setError((x as Error).message); } finally { setVa(false); } }}>
      <Marca t={48} /><h1>Pide tus propias cartas</h1><p>Crea tu personaje, comparte tu estación espacial y recibe recuerdos, retos y deseos para el 2027.</p>
      {avatar && <CreadorAvatar avatar={avatar} alCambiar={setAvatar} />}
      <div className="dos"><label className="campo"><span>Tu nombre</span><input value={nombre} minLength={2} maxLength={40} required autoComplete="given-name" onChange={(e) => { setNombre(e.target.value); if (!tocado) setSlug(aSlug(e.target.value)); }} /></label>
        <label className="campo"><span>Nombre en tu enlace</span><input value={slug} minLength={3} maxLength={30} pattern="[a-z0-9\-]{3,30}" title="Solo letras minúsculas, números y guiones" required autoCapitalize="none" onChange={(e) => { setTocado(true); setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "")); }} /></label></div>
      {error && <p className="error" role="alert">{error}</p>}<p className="letra">Abel, quien creó esta página, puede ver el nombre de tu estación y cuántas cartas recibe. Nunca lo que dicen.</p><button className="boton grande" disabled={va || !avatar}><Icono n="pluma" />{va ? "Creando…" : "Crear mi estación"}</button>
    </form></main>
  );
}
