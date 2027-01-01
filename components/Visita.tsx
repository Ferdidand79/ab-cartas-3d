"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { avatarAlAzar } from "@/lib/avatar3d";
import type { Estacion } from "@/lib/estacion/estacion";
import type { EstadoReto } from "@/lib/estacion/retos";
import { bienvenida, enFrase, FICHAS_TEMA, MEDIANOCHE } from "@/lib/mundos";
import { RETOS } from "@/lib/retos-texto";
import { ORDEN, type Avatar, type CartaPublica, type Espacio, type Mundo, type Regalo } from "@/lib/tipos";
import { Dialogo, fecha, Icono, Marca, pedir, Retrato } from "./base";
import { efecto } from "@/lib/sonido";
import { Compositor } from "./Compositor";
import { BotonSonido, Mandos } from "./Controles";
import { CreadorAvatar } from "./CreadorAvatar";
import { Intro, type FaseCine } from "./Intro";
import { Muelle } from "./Muelle";
import { Nave } from "./Nave";
import { PanelReto } from "./PanelReto";
import { VerRegalo } from "./Regalo";

function Cuenta() {
  const [t, setT] = useState<number | null>(null);
  useEffect(() => { const f = () => setT(MEDIANOCHE - Date.now()); f(); const i = setInterval(f, 1000); return () => clearInterval(i); }, []);
  if (t === null) return <p className="cuenta">&nbsp;</p>;
  if (t <= 0) return <p className="cuenta">Ya es 2027. Feliz año nuevo.</p>;
  const s = Math.floor(t / 1000), p = (n: number) => String(n).padStart(2, "0");
  return <p className="cuenta" role="timer" aria-live="off">Faltan <b>{p(Math.floor(s / 3600))}:{p(Math.floor(s / 60) % 60)}:{p(s % 60)}</b> para el 2027</p>;
}

export function Visita({ slug, espacio, abel }: { slug: string; espacio: Espacio; abel: boolean }) {
  const { config, nombre } = espacio, primeraZona = ORDEN.find((m) => config.zonas[m].activa) ?? "taller";
  const [vista, setVista] = useState<"portada" | "explorar">("portada"), [zona, setZona] = useState<Mundo | null>(null), [cartas, setCartas] = useState<CartaPublica[]>([]), [avatar, setAvatar] = useState<Avatar | null>(null), [borrador, setBorrador] = useState<Avatar | null>(null), [escribe, setEscribe] = useState<Mundo | null>(null), [regalo, setRegalo] = useState<Regalo | null>(null), [abierta, setAbierta] = useState<string | null>(null), [tomada, setTomada] = useState<string | null>(null), [lista, setLista] = useState(false), [aviso, setAviso] = useState(""), [reto, setReto] = useState<EstadoReto | null>(null), [pista, setPista] = useState(true), [previa, setPrevia] = useState(false), [cine, setCine] = useState<FaseCine | null>(null), [limpia, setLimpia] = useState(false);
  const nave = useRef<Estacion | null>(null), vistas = useRef<Set<string> | null>(null), mias = useRef<CartaPublica[]>([]);
  useEffect(() => { setPrevia(new URLSearchParams(location.search).has("previa")); try { const a = JSON.parse(localStorage.getItem("ab-avatar") ?? "null"); if (a && typeof a.piel === "number") setAvatar(a); } catch { /* nada */ } }, []);
  const guardarAvatar = (a: Avatar) => { setAvatar(a); try { localStorage.setItem("ab-avatar", JSON.stringify(a)); } catch { /* nada */ } };

  const traer = useCallback(async () => {
    try {
      const r = await pedir<{ cartas: CartaPublica[] }>(`/api/espacios/${slug}/cartas`), ids = new Set(r.cartas.map((c) => c.id));
      mias.current = mias.current.filter((c) => !ids.has(c.id)); const todas = [...mias.current, ...r.cartas], nuevas = vistas.current ? todas.filter((c) => !vistas.current!.has(c.id)) : [];
      vistas.current = new Set([...(vistas.current ?? []), ...todas.map((c) => c.id)]);
      if (nuevas.length) setAviso(nuevas.length === 1 ? `${nuevas[0].autor ?? "Alguien"} acaba de dejar una carta en ${enFrase(config.zonas[nuevas[0].mundo].nombre)}` : `Llegaron ${nuevas.length} cartas nuevas`);
      setCartas((a) => (a.length === todas.length && a.every((c, i) => c.id === todas[i].id) ? a : todas));
    } catch { /* se reintenta en el siguiente ciclo */ }
  }, [slug, config]);
  useEffect(() => { void traer(); const i = setInterval(() => { if (!document.hidden) void traer(); }, 15000); return () => clearInterval(i); }, [traer]);
  useEffect(() => { if (!aviso) return; const i = setTimeout(() => setAviso(""), 6000); return () => clearTimeout(i); }, [aviso]);

  const enMundo = useMemo(() => [...cartas, bienvenida(nombre, espacio.avatar, primeraZona, config.bienvenida)], [cartas, nombre, espacio.avatar, config.bienvenida, primeraZona]);
  const grupo = zona && vista === "explorar" ? enMundo.filter((c) => c.mundo === zona) : enMundo, carta = enMundo.find((c) => c.id === abierta), i = grupo.findIndex((c) => c.id === abierta), mover = (d: number) => setAbierta(grupo[(i + d + grupo.length) % grupo.length]?.id ?? null);
  const entrar = () => {
    setVista("explorar"); const k = `ab-intro-${slug}`; let vista = false; try { vista = !!sessionStorage.getItem(k); sessionStorage.setItem(k, "1"); } catch { /* nada */ }
    if ((!vista || previa) && !matchMedia("(prefers-reduced-motion: reduce)").matches) nave.current?.intro();
  };
  const explorar = () => { if (avatar) entrar(); else setBorrador(avatarAlAzar()); };
  const tomar = (id: string) => { setTomada(id); efecto("carta"); setTimeout(() => setAbierta(id), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 520); }, soltar = () => { setAbierta(null); setTomada(null); };
  const salirReto = () => { nave.current?.cerrarReto(); setReto(null); }, z = zona && config.zonas[zona], actuando = cine === "golpe" || cine === "habla";

  return (
    <main className="portada" data-vista={vista} data-cine={actuando} data-limpia={limpia && vista === "explorar"}>
      <Nave config={config} anfitrion={abel ? null : espacio.avatar} vista={vista} cartas={enMundo} visitante={avatar} refNave={nave} tomada={tomada} nombre={nombre} alTocar={tomar} alZona={(m) => { setZona(m); if (m) setPista(false); }} alReto={setReto} alCine={(f) => setCine(f === "fin" ? null : f)} />
      <Intro fase={cine} nave={nave.current} nombre={nombre} slug={slug} voz={espacio.voz ?? 0} />
      <div className="velo" aria-hidden="true" />
      {!reto && <header className="barra">{vista === "explorar" && !reto ? <button type="button" className="boton cristal" onClick={() => setVista("portada")}><Icono n="atras" t={18} />Inicio</button> : <span className="marca"><Marca /><span>Cartas de Año Nuevo<small>{abel ? "Ecosistema AB" : `De ${nombre}, en Ecosistema AB`}</small></span></span>}
        <div className="fila"><BotonSonido />{vista === "explorar" && <button type="button" className="icono cristal limpiar" onClick={() => setLimpia(!limpia)} aria-pressed={limpia} aria-label={limpia ? "Mostrar controles" : "Ocultar controles"} title={limpia ? "Mostrar controles" : "Ver solo el mundo"}><Icono n={limpia ? "oculto" : "ojo"} /></button>}<button type="button" className="boton cristal" onClick={() => setLista(true)}><Icono n="sobre" t={18} />{cartas.length === 0 ? "Cartas" : `${cartas.length} ${cartas.length === 1 ? "carta" : "cartas"}`}</button></div></header>}

      {vista === "portada" && <section className="titular"><Cuenta /><h1>{config.titulo}</h1><p className="lema">{config.presentacion}</p><div className="fila"><button type="button" className="boton grande" onClick={explorar}>Recorrer mi mundo</button><button type="button" className="boton grande cristal" onClick={() => { setRegalo(null); setEscribe(primeraZona); }}><Icono n="pluma" />Dejarme una carta</button></div>{config.gustos.length > 0 && <p className="nota">Me mueve: {new Intl.ListFormat("es").format(config.gustos)}</p>}</section>}

      {vista === "explorar" && !reto && <div className="abajo">
        {z ? <section className="ficha" key={zona}><h2>{z.nombre}</h2><p>{z.lema}</p><div className="fila"><button type="button" className="boton" onClick={() => { setRegalo(null); setEscribe(zona); }}><Icono n="pluma" t={18} />Dejar carta</button><button type="button" className="boton suave" onClick={() => nave.current?.prepararReto(zona!)}><Icono n="jugar" t={18} />{RETOS[zona!].nombre}</button></div></section>
          : pista ? <p className="pista">Toca el suelo para caminar o elige un lugar.</p> : <span />}
        <Muelle config={config} zona={zona} cuenta={(m) => cartas.filter((c) => c.mundo === m).length} alIr={(m) => nave.current?.irA(m)} />
        <Mandos nave={nave} />
      </div>}
      {reto && <PanelReto e={reto} meta={config.zonas[reto.mundo].meta} nave={nave.current} nombre={nombre} slug={slug} previa={previa} alSalir={salirReto} alDedicar={(r) => { const m = reto.mundo; setRegalo(r); salirReto(); setEscribe(m); }} />}
      <p className="aviso" role="status" data-on={!!aviso}>{aviso}</p>

      <Dialogo abierto={!!borrador} alCerrar={() => setBorrador(null)} clase="compositor" titulo="Crea tu personaje">{borrador && <form onSubmit={(e) => { e.preventDefault(); guardarAvatar(borrador); setBorrador(null); entrar(); }}><header><h2>¿Con quién vas a recorrer?</h2></header><div className="cuerpo"><CreadorAvatar avatar={borrador} alCambiar={setBorrador} /></div><footer><button className="boton">Entrar a la estación</button></footer></form>}</Dialogo>
      <Dialogo abierto={!!carta} alCerrar={soltar} clase="tarjeta" titulo="Carta">
        {carta && <article key={carta.id} style={{ "--c": FICHAS_TEMA[carta.tema].sobre } as React.CSSProperties}>
          <Retrato avatar={carta.avatar} t={132} />
          {carta.frase ? <blockquote>{carta.frase}</blockquote> : <p className="reservada"><Icono n="candado" t={18} />Estas palabras son solo para {nombre}</p>}
          {carta.regalo && <VerRegalo regalo={carta.regalo} />}
          <p className="pie"><b>{carta.autor ?? "Anónimo"}</b>{carta.id !== "bienvenida" && <span>{FICHAS_TEMA[carta.tema].corto} en {enFrase(config.zonas[carta.mundo].nombre)}, {fecha(carta.creada)}</span>}</p>
          {grupo.length > 1 && i >= 0 && <div className="pasar"><button type="button" className="icono" onClick={() => mover(-1)} aria-label="Carta anterior"><Icono n="izq" /></button><button type="button" className="icono" onClick={() => mover(1)} aria-label="Carta siguiente"><Icono n="der" /></button></div>}
        </article>}
      </Dialogo>
      <Dialogo abierto={lista} alCerrar={() => setLista(false)} clase="cajon" titulo="Todas las cartas">
        <h2>{cartas.length ? "Quienes ya pasaron por aquí" : "La primera carta puede ser la tuya"}</h2>
        {cartas.length === 0 && <button type="button" className="boton" onClick={() => { setLista(false); setEscribe(primeraZona); }}><Icono n="pluma" t={18} />Escribirla ahora</button>}
        <ul>{cartas.map((c) => <li key={c.id}><button type="button" onClick={() => { setLista(false); setAbierta(c.id); }}><Retrato avatar={c.avatar} t={60} /><span><b>{c.autor ?? "Anónimo"}</b><span>{c.frase ?? `Solo para ${nombre}`}</span></span></button></li>)}</ul>
        <footer>{vista === "explorar" && <button type="button" onClick={() => { setLista(false); setCine(null); nave.current?.intro(); }}>Repetir el saludo de {nombre}</button>}<a href="/crear">Crea tu propia estación</a><a href="/panel">Leer mis cartas</a></footer>
      </Dialogo>
      <Compositor slug={slug} nombre={nombre} config={config} mundo={escribe ?? primeraZona} regalo={regalo} avatar={avatar} alAvatar={guardarAvatar} abierto={!!escribe} previa={previa} alCerrar={() => setEscribe(null)} alEnviar={(c) => { if (!c) return; mias.current.unshift(c); vistas.current?.add(c.id); setCartas((a) => [c, ...a]); setVista("explorar"); nave.current?.irA(c.mundo); nave.current?.celebrar(); }} />
    </main>
  );
}
