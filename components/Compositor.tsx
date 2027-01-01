"use client";
import { useEffect, useId, useMemo, useState } from "react";
import { avatarAlAzar } from "@/lib/avatar3d";
import { revisarTexto } from "@/lib/filtro";
import { candidatas } from "@/lib/frase";
import { enFrase, FICHAS_TEMA } from "@/lib/mundos";
import { MAX_AUTOR, MAX_TEXTO, ORDEN, TEMAS, type Avatar, type CartaPublica, type Config, type Mundo, type Regalo, type Tema } from "@/lib/tipos";
import { efecto } from "@/lib/sonido";
import { Dialogo, Icono, pedir, Retrato } from "./base";
import { CreadorAvatar } from "./CreadorAvatar";
import { VerRegalo } from "./Regalo";

interface Borrador { mundo: Mundo; tema: Tema; autor: string; anonimo: boolean; texto: string; partes: string[]; frase: string | null; solo: boolean }
const ACTOS = ["Había una vez…", "De pronto…", "Y al final…"];

export function Compositor({ slug, nombre, config, mundo, regalo, avatar, alAvatar, abierto, previa, alCerrar, alEnviar }: { slug: string; nombre: string; config: Config; mundo: Mundo; regalo: Regalo | null; avatar: Avatar | null; alAvatar: (a: Avatar) => void; abierto: boolean; previa: boolean; alCerrar: () => void; alEnviar: (c: CartaPublica | null) => void }) {
  const clave = `ab-borrador2-${slug}`, id = useId(), activas = ORDEN.filter((m) => config.zonas[m].activa);
  const [b, setB] = useState<Borrador | null>(null), [av, setAv] = useState<Avatar | null>(null), [paso, setPaso] = useState(0), [estado, setEstado] = useState<"" | "enviando" | "lista" | "retenida">(""), [error, setError] = useState(""), [trampa, setTrampa] = useState(""), [copiado, setCopiado] = useState(false), [obsequio, setObsequio] = useState<Regalo | null>(null);
  const cambiar = (c: Partial<Borrador>) => setB((x) => (x ? { ...x, ...c } : x));
  useEffect(() => {
    if (!abierto) return; let g: Partial<Borrador> = {}; try { g = JSON.parse(localStorage.getItem(clave) ?? "{}"); } catch { /* borrador dañado */ }
    setB({ tema: "recuerdo", autor: "", anonimo: false, texto: "", partes: ["", "", ""], frase: null, solo: false, ...g, mundo }); setAv(avatar ?? avatarAlAzar()); setPaso(avatar ? 1 : 0); setEstado(""); setError(""); setObsequio(regalo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto]);
  useEffect(() => { if (b && !estado) try { localStorage.setItem(clave, JSON.stringify(b.solo ? { ...b, texto: "", partes: ["", "", ""], frase: null } : b)); } /* lo privado no se queda en un equipo compartido */ catch { /* sin almacenamiento */ } }, [b, clave, estado]);
  const texto = !b ? "" : b.tema === "historia" ? b.partes.map((p, i) => (p.trim() ? `${ACTOS[i].slice(0, -1)} ${p.trim().replace(/[^.!?…]$/, "$&.")}` : "")).filter(Boolean).join(" ") : b.texto;
  const tono = useMemo(() => revisarTexto(texto), [texto]), frases = useMemo(() => candidatas(texto, 4), [texto]);
  if (!b || !av) return null;
  const elegida = b.frase && frases.includes(b.frase) ? b.frase : b.frase === "" ? null : frases[0] ?? null, zona = config.zonas[b.mundo];

  const seguir = async () => {
    setError("");
    if (paso === 0) alAvatar(av);
    if (paso === 1 && texto.trim().length < 3) return setError(b.tema === "historia" ? "Completa al menos una parte de tu historia." : "Escribe al menos unas palabras para continuar.");
    if (paso === 1 && texto.length > MAX_TEXTO) return setError(`Tu historia pasa de ${MAX_TEXTO} letras. Acórtala un poco.`);
    if (paso === 1 && !b.anonimo && !b.autor.trim()) return setError("Pon tu nombre o elige «En anónimo».");
    if (paso < 2) return setPaso(paso + 1);
    if (previa) return setError("Estás en la vista de visitante: aquí no se envían cartas.");
    setEstado("enviando");
    try {
      const r = await pedir<{ carta: CartaPublica | null; retenida: boolean }>(`/api/espacios/${slug}/cartas`, { mundo: b.mundo, tema: b.tema, autor: b.anonimo ? null : b.autor.trim(), avatar: av, texto: texto.trim(), frase: b.solo ? null : elegida, soloDueno: b.solo, web: trampa, regalo: obsequio });
      localStorage.setItem(clave, JSON.stringify({ autor: b.autor, anonimo: b.anonimo })); setEstado(r.retenida ? "retenida" : "lista"); efecto("enviada"); alEnviar(r.carta);
    } catch (e) { setEstado(""); setError((e as Error).message); }
  };

  return (
    <Dialogo abierto={abierto} alCerrar={alCerrar} clase="compositor" titulo={`Escribir una carta a ${nombre}`}>
      {estado === "lista" || estado === "retenida" ? (
        <div className="final">
          <Retrato avatar={av} t={190} />
          <h2>Tu carta ya está volando</h2>
          <p>{estado === "lista" ? `Tu personaje se quedó en ${enFrase(zona.nombre)}. El texto completo solo lo leerá ${nombre}.` : `Tu personaje se quedó en ${enFrase(zona.nombre)}, sin nombre ni palabras a la vista porque el tono puede sonar pesado. ${nombre} sí podrá leerla.`}</p>
          {estado === "lista" && !b.solo && elegida && <blockquote>{elegida}</blockquote>}
          <div className="fila"><button type="button" className="boton" onClick={alCerrar}>Ver mi carta en el mundo</button>
            <button type="button" className="boton suave" onClick={async () => { const url = location.origin + location.pathname; try { if (navigator.share) await navigator.share({ title: `Déjale unas palabras a ${nombre} para el 2027`, url }); else { await navigator.clipboard.writeText(url); setCopiado(true); } } catch { /* cancelado */ } }}><Icono n="enlace" t={18} />{copiado ? "Enlace copiado" : "Invitar a alguien más"}</button></div>
        </div>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); void seguir(); }}>
          <header><h2>{["Crea tu personaje", b.tema === "historia" ? "Cuenta tu historia" : "Escribe tu carta", "Elige qué se ve"][paso]}</h2><div className="avance" role="img" aria-label={`Paso ${paso + 1} de 3`}>{[0, 1, 2].map((i) => <i key={i} data-on={i <= paso} />)}</div></header>
          <div className="cuerpo" key={paso}>
            {paso === 0 && <CreadorAvatar avatar={av} alCambiar={setAv} />}
            {paso === 1 && <>
              {obsequio && <div className="adjunto"><VerRegalo regalo={obsequio} de="Va dedicado con tu carta" /><button type="button" className="icono" onClick={() => setObsequio(null)} aria-label="Quitar lo dedicado"><Icono n="cerrar" t={18} /></button></div>}
              <fieldset className="chips"><legend>¿Qué le quieres dejar?</legend>{TEMAS.map((t) => <label key={t}><input type="radio" name="tema" checked={b.tema === t} onChange={() => cambiar({ tema: t, frase: null })} /><span style={{ "--c": FICHAS_TEMA[t].sobre } as React.CSSProperties}>{FICHAS_TEMA[t].nombre}</span></label>)}</fieldset>
              {b.tema === "historia" ? <div className="papel historia">{ACTOS.map((a, i) => <label key={a}>{a}<textarea value={b.partes[i]} maxLength={390} rows={2} onChange={(e) => cambiar({ partes: b.partes.map((p, j) => (j === i ? e.target.value : p)), frase: null })} /></label>)}</div>
                : <div className="papel"><label htmlFor={id + "t"}>{zona.pregunta}</label><textarea id={id + "t"} value={b.texto} maxLength={MAX_TEXTO} rows={6} placeholder={FICHAS_TEMA[b.tema].ayuda} onChange={(e) => cambiar({ texto: e.target.value, frase: null })} aria-describedby={id + "a"} /><small>{b.texto.length} de {MAX_TEXTO}</small></div>}
              <p id={id + "a"} className="tono" role="status" data-n={tono.nivel}>{tono.nivel === "agresivo" ? `Esto puede sonar pesado. Si lo envías así, aquí solo se verá tu personaje, sin nombre ni palabras. ${nombre} sí podrá leerlo.` : tono.nivel === "suave" ? "Se puede enviar. Las partes con groserías o enlaces no se mostrarán en público." : ""}</p>
              <div className="firma"><label className="campo" data-off={b.anonimo}><span>Tu nombre</span><input value={b.autor} disabled={b.anonimo} maxLength={MAX_AUTOR} autoComplete="given-name" onChange={(e) => cambiar({ autor: e.target.value })} /></label>
                <label className="interruptor"><input type="checkbox" checked={b.anonimo} onChange={(e) => cambiar({ anonimo: e.target.checked })} /><i /><span>En anónimo</span></label></div>
            </>}
            {paso === 2 && <>
              <fieldset className="frases" disabled={b.solo}><legend>La frase que acompañará a tu personaje</legend>
                {frases.map((f) => <label key={f}><input type="radio" name="frase" checked={elegida === f} onChange={() => cambiar({ frase: f })} /><span>{f}</span></label>)}
                <label><input type="radio" name="frase" checked={elegida === null} onChange={() => cambiar({ frase: "" })} /><span className="sin">Sin frase, solo mi personaje</span></label></fieldset>
              <label className="interruptor ancho"><input type="checkbox" checked={b.solo} onChange={(e) => cambiar({ solo: e.target.checked })} /><i /><span><b>Solo para {nombre}</b>Se verá tu personaje, pero ninguna palabra de tu carta.</span></label>
              {activas.length > 1 && <fieldset className="chips"><legend>¿Dónde la dejas?</legend>{activas.map((m) => <label key={m}><input type="radio" name="mundo" checked={b.mundo === m} onChange={() => cambiar({ mundo: m })} /><span>{config.zonas[m].nombre}</span></label>)}</fieldset>}
            </>}
            <input className="trampa" tabIndex={-1} autoComplete="off" aria-hidden="true" name="web" value={trampa} onChange={(e) => setTrampa(e.target.value)} />
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          <footer>{paso > 0 && <button type="button" className="boton suave" onClick={() => { setPaso(paso - 1); setError(""); }}>{paso === 1 ? "Mi personaje" : "Atrás"}</button>}<button className="boton" disabled={estado === "enviando"}>{paso < 2 ? "Continuar" : estado === "enviando" ? "Enviando…" : "Enviar carta"}</button></footer>
        </form>
      )}
    </Dialogo>
  );
}
