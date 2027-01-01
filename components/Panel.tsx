"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cartasDemo } from "@/lib/demo";
import type { Estacion } from "@/lib/estacion/estacion";
import { enFrase, FICHAS_TEMA } from "@/lib/mundos";
import type { CartaPrivada, ConfigDueno, Espacio, Mundo } from "@/lib/tipos";
import { despertar, efecto, enSilencio, puedeSonar } from "@/lib/sonido";
import { Ajustes } from "./Ajustes";
import { Dialogo, fecha, Icono, Marca, pedir, Retrato, type NombreIcono } from "./base";
import { Comunidad } from "./Comunidad";
import { BotonSonido, Mandos } from "./Controles";
import { Intro, type FaseCine } from "./Intro";
import { Muelle } from "./Muelle";
import { Nave } from "./Nave";
import { VerRegalo } from "./Regalo";

type Seccion = "cartas" | "estacion" | "previa" | "gente"; type Vista = "mundo" | "sobres" | "lista"; type Filtro = "todas" | "nuevas" | "favoritas" | "privadas" | "regalos" | "pesadas" | "archivadas";
const viva = (c: CartaPrivada) => c.estado !== "archivada" && c.estado !== "retenida";
const FILTROS: Record<Filtro, [string, (c: CartaPrivada) => boolean]> = { todas: ["Todas", viva], nuevas: ["Sin abrir", (c) => viva(c) && !c.leida], favoritas: ["Favoritas", (c) => viva(c) && c.favorita], privadas: ["Solo para mí", (c) => viva(c) && c.soloDueno], regalos: ["Con algo dedicado", (c) => viva(c) && !!c.regalo], pesadas: ["Tono pesado", (c) => c.estado === "retenida"], archivadas: ["Archivadas", (c) => c.estado === "archivada"] };
const VISTAS: Record<Vista, [string, NombreIcono, string]> = { mundo: ["Caminar", "orbita", "Recorre tu estación y toma las cartas que flotan en cada módulo."], sobres: ["Sobres", "rejilla", "Cada sobre es una carta. Los cerrados todavía no los abres."], lista: ["Lectura", "lista", "Todas las cartas abiertas, con el texto completo, para leer de corrido."] };
const SECCIONES: [Seccion, string, NombreIcono][] = [["cartas", "Cartas", "sobre"], ["estacion", "Mi estación", "ajustes"], ["previa", "Así lo ven", "ojo"], ["gente", "Comunidad", "gente"]];

function Entrada({ alEntrar }: { alEntrar: () => void }) {
  const [slug, setSlug] = useState("abel"), [codigo, setCodigo] = useState(""), [error, setError] = useState(""), [va, setVa] = useState(false);
  useEffect(() => { const s = new URLSearchParams(location.search).get("de"); if (s) setSlug(s); }, []);
  return (
    <main className="simple"><div className="simple-fondo" /><form className="caja" onSubmit={async (e) => { e.preventDefault(); setVa(true); setError(""); try { await pedir("/api/panel/entrar", { slug: slug.trim().toLowerCase(), codigo: codigo.trim() }); alEntrar(); } catch (x) { setError((x as Error).message); } finally { setVa(false); } }}>
      <Marca t={48} /><h1>Abre tus cartas</h1><p>Esta parte es privada. Entra con el código de tu estación.</p>
      <label className="campo"><span>Nombre en tu enlace</span><input value={slug} onChange={(e) => setSlug(e.target.value)} autoComplete="username" autoCapitalize="none" required /></label>
      <label className="campo"><span>Código</span><input type="password" value={codigo} onChange={(e) => setCodigo(e.target.value)} autoComplete="current-password" required /></label>
      {error && <p className="error" role="alert">{error}</p>}<button className="boton grande" disabled={va}>{va ? "Entrando…" : "Entrar"}</button>
    </form></main>
  );
}
function Cuerpo({ carta }: { carta: CartaPrivada }) {
  const i = carta.frase ? carta.texto.indexOf(carta.frase) : -1; if (i < 0) return <p className="manuscrito">{carta.texto}</p>;
  return <p className="manuscrito">{carta.texto.slice(0, i)}<mark>{carta.frase}</mark>{carta.texto.slice(i + carta.frase!.length)}</p>;
}

export function Panel() {
  const [datos, setDatos] = useState<{ espacio: Espacio; config: ConfigDueno; cartas: CartaPrivada[] } | null>(null), [fase, setFase] = useState<"carga" | "entrada" | "dentro">("carga"), [sec, setSec] = useState<Seccion>("cartas"), [vista, setVista] = useState<Vista>("mundo"), [filtro, setFiltro] = useState<Filtro>("todas"), [zona, setZona] = useState<Mundo | null>(null), [abierta, setAbierta] = useState<string | null>(null), [tomada, setTomada] = useState<string | null>(null), [error, setError] = useState(""), [copiado, setCopiado] = useState(false), [ejemplo, setEjemplo] = useState<boolean | null>(null), [demo, setDemo] = useState<CartaPrivada[]>([]), [aparato, setAparato] = useState<"celular" | "monitor">("celular"), [ronda, setRonda] = useState(0), [cine, setCine] = useState<FaseCine | null>(null), [limpia, setLimpia] = useState(false), [menu, setMenu] = useState(false), [puerta, setPuerta] = useState(false);
  const nave = useRef<Estacion | null>(null), orden = useRef<string[]>([]);
  const traer = useCallback(async () => { try { setDatos(await pedir("/api/panel/cartas")); setFase("dentro"); setError(""); } catch (e) { if ((e as { estado?: number }).estado === 401) setFase("entrada"); else { setError((e as Error).message); setFase((f) => (f === "carga" ? "entrada" : f)); } } }, []);
  useEffect(() => { void traer(); setDemo(cartasDemo()); }, [traer]);
  useEffect(() => { if (fase !== "dentro") return; const i = setInterval(() => { if (!document.hidden) void traer(); }, 20000); return () => clearInterval(i); }, [fase, traer]);

  const reales = datos?.cartas, conEjemplo = ejemplo ?? reales?.length === 0, cartas = useMemo(() => (conEjemplo ? demo : reales ?? []), [conEjemplo, demo, reales]);
  const vis = useMemo(() => cartas.filter(FILTROS[filtro][1]), [cartas, filtro]), enNave = useMemo(() => vis.map((c) => (c.leida ? c : { ...c, frase: null })), [vis]); // la sorpresa se guarda hasta abrirla
  const abrir = (id: string) => { setMenu(false); efecto("carta"); orden.current = vis.map((c) => c.id); if (vista !== "mundo") return setAbierta(id); setTomada(id); if (!cartas.find((c) => c.id === id)?.leida) nave.current?.celebrar(); setTimeout(() => setAbierta(id), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 750); };
  const cerrar = () => { setAbierta(null); setTomada(null); }, carta = cartas.find((c) => c.id === abierta), idx = orden.current.indexOf(abierta ?? ""), mover = (d: number) => { const l = orden.current; if (l.length) setAbierta(l[(idx + d + l.length) % l.length]); };
  const cambiar = useCallback(async (id: string, c: Partial<Pick<CartaPrivada, "leida" | "favorita" | "estado">>) => {
    const f = (l: CartaPrivada[]) => l.map((x) => (x.id === id ? { ...x, ...c } : x)); if (id.startsWith("demo-")) return setDemo(f);
    setDatos((d) => d && { ...d, cartas: f(d.cartas) }); try { await pedir(`/api/panel/cartas/${id}`, c, "PATCH"); } catch (e) { setError((e as Error).message); void traer(); }
  }, [traer]);
  useEffect(() => { if (carta && !carta.leida) void cambiar(carta.id, { leida: true }); }, [carta, cambiar]);

  if (fase === "carga") return <main className="simple"><div className="simple-fondo" /><p role="status">Buscando tus cartas…</p></main>;
  if (fase === "entrada" || !datos) return <Entrada alEntrar={() => void traer()} />;
  const { espacio, config } = datos, ruta = espacio.slug === "abel" ? "/" : `/${espacio.slug}`, nuevas = cartas.filter(FILTROS.nuevas[1]), pesadas = cartas.filter(FILTROS.pesadas[1]).length;
  const exportar = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(reales, null, 2)], { type: "application/json" })); a.download = `cartas-${espacio.slug}-2027.json`; a.click(); URL.revokeObjectURL(a.href); };
  const acciones = (c: CartaPrivada) => <><button type="button" className="boton suave" aria-pressed={c.favorita} onClick={() => void cambiar(c.id, { favorita: !c.favorita })}><Icono n="estrella" t={18} lleno={c.favorita} />Favorita</button>
    {(c.estado === "publicada" || c.estado === "oculta") && <button type="button" className="boton suave" onClick={() => void cambiar(c.id, { estado: c.estado === "publicada" ? "oculta" : "publicada" })}><Icono n={c.estado === "publicada" ? "oculto" : "ojo"} t={18} />{c.estado === "publicada" ? "Ocultar al público" : "Mostrar al público"}</button>}
    <button type="button" className="boton suave" onClick={() => void cambiar(c.id, { estado: c.estado === "archivada" ? (c.motivos.some((m) => ["insulto", "amenaza", "odio", "sexual"].includes(m)) ? "retenida" : "oculta") : "archivada" })}><Icono n="caja" t={18} />{c.estado === "archivada" ? "Recuperar" : "Archivar"}</button></>;

  const actuando = cine === "golpe" || cine === "habla", titulo = conEjemplo ? "Cartas de ejemplo" : cartas.length === 0 ? "Aún no llegan cartas" : nuevas.length ? `Tienes ${nuevas.length} ${nuevas.length === 1 ? "carta" : "cartas"} sin abrir` : "Ya leíste todas";
  const filtros = <div className="filtros" role="group" aria-label="Filtrar">{(Object.keys(FILTROS) as Filtro[]).map((f) => { const n = cartas.filter(FILTROS[f][1]).length; return (f === "todas" || n > 0 || f === filtro) && <button type="button" key={f} data-f={f} aria-pressed={filtro === f} onClick={() => setFiltro(f)}>{f === "pesadas" && <Icono n="alerta" t={16} />}{FILTROS[f][0]}<small>{n}</small></button>; })}</div>;
  const ejemplos = <label className="interruptor chico"><input type="checkbox" checked={conEjemplo} onChange={(e) => { setEjemplo(e.target.checked); setFiltro("todas"); }} /><i /><span>Ejemplos</span></label>;
  const copiar = <button type="button" className="boton" onClick={async () => { await navigator.clipboard.writeText(location.origin + ruta); setCopiado(true); setTimeout(() => setCopiado(false), 2200); }}><Icono n="enlace" t={18} />{copiado ? "Enlace copiado" : "Copiar mi enlace"}</button>, bajar = <button type="button" className="icono cristal" onClick={exportar} disabled={!reales?.length} aria-label="Descargar una copia de mis cartas" title="Descargar una copia"><Icono n="bajar" /></button>;

  return (
    <main className="panel" data-sec={sec} data-vista={vista}>
      <nav className="riel" aria-label="Secciones"><Marca t={42} />{SECCIONES.filter(([s]) => s !== "gente" || espacio.slug === "abel").map(([s, n, ic]) => <button type="button" key={s} aria-current={sec === s ? "page" : undefined} onClick={() => setSec(s)}><Icono n={ic} t={22} /><span>{n}</span>{s === "cartas" && nuevas.length > 0 && <small>{nuevas.length}</small>}</button>)}
        <button type="button" className="salir" onClick={async () => { await pedir("/api/panel/salir", {}).catch(() => null); setDatos(null); setFase("entrada"); }}><Icono n="salir" t={22} /><span>Salir</span></button></nav>

      {sec === "cartas" && vista === "mundo" && <section className="zona-cartas en-mundo" data-cine={actuando} data-limpia={limpia}>
        <Nave config={config} anfitrion={espacio.slug === "abel" ? null : espacio.avatar} dueno vista="explorar" cartas={enNave} refNave={nave} alTocar={abrir} alZona={setZona} tomada={tomada} nombre={espacio.nombre} alCine={(f) => setCine(f === "fin" ? null : f)} alListo={() => { let ya = false; try { ya = !!sessionStorage.getItem("ab-intro-panel"); sessionStorage.setItem("ab-intro-panel", "1"); } catch { /* nada */ } if (ya || matchMedia("(prefers-reduced-motion: reduce)").matches) return; if (puedeSonar() || enSilencio()) nave.current?.intro(); else setPuerta(true); }} />
        <Intro fase={cine} nave={nave.current} nombre={espacio.nombre} slug={espacio.slug} voz={espacio.voz ?? 0} />
        {puerta && <div className="puerta"><button type="button" className="boton grande" autoFocus onClick={() => { despertar(); setPuerta(false); nave.current?.intro(); }}><Icono n="sonido" />Toca para entrar</button></div>}
        <header className="borde"><button type="button" className="boton cristal" aria-haspopup="dialog" onClick={() => setMenu(true)}><Icono n="menu" t={20} />{conEjemplo ? "Ejemplos" : FILTROS[filtro][0]}<small>{vis.length}</small></button>
          <div className="fila"><BotonSonido /><button type="button" className="icono cristal limpiar" onClick={() => setLimpia(!limpia)} aria-pressed={limpia} aria-label={limpia ? "Mostrar controles" : "Ocultar controles"} title={limpia ? "Mostrar controles" : "Ver solo el mundo"}><Icono n={limpia ? "oculto" : "ojo"} /></button></div></header>
        {error && <p className="error flota" role="alert">{error}</p>}
        <div className="abajo">{nuevas.length > 0 && !tomada && filtro !== "pesadas" ? <button type="button" className="boton nueva" onClick={() => { const l = zona && nuevas.some((c) => c.mundo === zona) ? nuevas.filter((c) => c.mundo === zona) : nuevas; abrir(l[0].id); }}><Icono n="sobre" t={20} />Abrir carta nueva</button> : <span />}<Muelle config={config} zona={zona} cuenta={(m) => vis.filter((c) => c.mundo === m).length} alIr={(m) => nave.current?.irA(m)} /><Mandos nave={nave} /></div>
        <Dialogo abierto={menu} alCerrar={() => setMenu(false)} clase="cajon izquierdo" titulo="Opciones de tus cartas"><h2>{titulo}</h2>{conEjemplo && <p>Son inventadas y nadie más las ve.</p>}<h3>Cómo leerlas</h3><div className="modos">{(Object.keys(VISTAS) as Vista[]).map((v) => <button type="button" key={v} aria-pressed={vista === v} onClick={() => { setMenu(false); setVista(v); }}><Icono n={VISTAS[v][1]} t={22} /><span><b>{VISTAS[v][0]}</b>{VISTAS[v][2]}</span></button>)}</div><h3>Cuáles ver</h3>{filtros}{ejemplos}<h3>Tu estación</h3><div className="fila">{copiar}{bajar}<button type="button" className="boton suave" onClick={() => { setMenu(false); nave.current?.intro(); }}><Icono n="pelicula" t={18} />Ver la introducción</button></div></Dialogo>
      </section>}
      {sec === "cartas" && vista !== "mundo" && <section className="zona-cartas">
        <header className="cabecera"><div><h1>{titulo}</h1><p>{conEjemplo ? "Así se verá tu panel. Son inventadas y nadie más las ve." : VISTAS[vista][2]}</p></div><div className="fila">{copiar}{bajar}</div></header>
        <div className="mandos"><div className="segmentos" role="group" aria-label="Cómo leerlas">{(Object.keys(VISTAS) as Vista[]).map((v) => <button type="button" key={v} aria-pressed={vista === v} title={VISTAS[v][2]} onClick={() => setVista(v)}><Icono n={VISTAS[v][1]} t={18} />{VISTAS[v][0]}</button>)}</div>{filtros}{ejemplos}</div>
        {error && <p className="error flota" role="alert">{error}</p>}
        {filtro === "pesadas" && pesadas > 0 && <p className="nota-pesada">Están aparte para que las leas cuando quieras. En público solo se ve el personaje, sin nombre ni palabras.</p>}
        {vis.length === 0 && <div className="vacio"><h2>{cartas.length ? "Nada con este filtro" : "Tu primera carta está por llegar"}</h2><p>{cartas.length ? "Prueba con otro o vuelve a «Todas»." : "Copia tu enlace y compártelo. Mientras tanto, activa «Ejemplos» para ver cómo quedará."}</p></div>}
        {vista === "sobres" && <ul className="rejilla">{vis.map((c) => <li key={c.id}><button type="button" data-nueva={!c.leida} onClick={() => abrir(c.id)} style={{ "--c": FICHAS_TEMA[c.tema].sobre, "--s": FICHAS_TEMA[c.tema].sello } as React.CSSProperties}>{!c.leida && <i className="sello" />}<Retrato avatar={c.avatar} t={c.leida ? 92 : 78} /><span className="txt"><b>{c.autor ?? "Anónimo"}{c.favorita && <Icono n="estrella" t={15} lleno />}{c.soloDueno && <Icono n="candado" t={15} />}{c.regalo && <Icono n="regalo" t={15} />}</b>{c.leida ? <span className="manuscrito">{c.frase ?? c.texto.slice(0, 90)}</span> : <span>Tócala para abrirla</span>}<small>{FICHAS_TEMA[c.tema].corto} en {enFrase(config.zonas[c.mundo].nombre)}</small></span></button></li>)}</ul>}
        {vista === "lista" && <ul className="lectura">{vis.map((c) => <li key={c.id} style={{ "--c": FICHAS_TEMA[c.tema].sobre } as React.CSSProperties}><Retrato avatar={c.avatar} t={88} /><article><header><h2>{c.autor ?? "Anónimo"}</h2><p>{FICHAS_TEMA[c.tema].nombre} en {enFrase(config.zonas[c.mundo].nombre)}, {fecha(c.creada)}</p></header><Cuerpo carta={c} />{c.regalo && <VerRegalo regalo={c.regalo} />}<div className="fila">{acciones(c)}</div></article></li>)}</ul>}
      </section>}

      {sec === "estacion" && <section className="hoja-ajustes"><header className="cabecera"><div><h1>Mi estación</h1><p>Todo lo que escribas aquí se ve en tu mundo apenas guardes.</p></div></header><Ajustes espacio={espacio} config={config} alVoz={(voz) => setDatos((d) => d && { ...d, espacio: { ...d.espacio, voz } })} alGuardar={(e, c) => { setDatos({ ...datos, espacio: e, config: c }); setRonda((n) => n + 1); }} /></section>}
      {sec === "previa" && <section className="previa"><header className="cabecera"><div><h1>Así lo ven los demás</h1><p>Recórrela como una visita. Desde aquí no se envían cartas.</p></div><div className="segmentos" role="group" aria-label="Tamaño">{(["celular", "monitor"] as const).map((a) => <button type="button" key={a} aria-pressed={aparato === a} onClick={() => setAparato(a)}><Icono n={a} t={18} />{a === "celular" ? "Celular" : "Computadora"}</button>)}</div></header><div className="marco" data-a={aparato}><iframe key={ronda} src={`${ruta}?previa=1`} title="Vista de visitante" /></div></section>}

      {sec === "gente" && <Comunidad />}

      <Dialogo abierto={!!carta} alCerrar={cerrar} clase="carta" titulo={`Carta de ${carta?.autor ?? "alguien anónimo"}`}>
        {carta && <div className="sobre" key={carta.id} style={{ "--c": FICHAS_TEMA[carta.tema].sobre, "--s": FICHAS_TEMA[carta.tema].sello } as React.CSSProperties}>
          <div className="atras" /><article className="hoja"><header><Retrato avatar={carta.avatar} t={92} /><div><h2>{carta.autor ?? "Anónimo"}</h2><p>{FICHAS_TEMA[carta.tema].nombre}<br />{fecha(carta.creada)}, {enFrase(config.zonas[carta.mundo].nombre)}</p></div></header>
            {carta.estado === "retenida" && <p className="tono" data-n="agresivo">Marcada con tono pesado ({carta.motivos.join(", ") || "revisión"}). En público solo se ve su personaje.</p>}
            <Cuerpo carta={carta} />{carta.regalo && <VerRegalo regalo={carta.regalo} de={`Dedicado por ${carta.autor ?? "alguien anónimo"}`} />}</article><div className="bolsillo" /><div className="solapa"><i /></div></div>}
        {carta && <div className="acciones"><button type="button" className="icono" onClick={() => mover(-1)} aria-label="Carta anterior"><Icono n="izq" /></button>{acciones(carta)}<button type="button" className="icono" onClick={() => mover(1)} aria-label="Carta siguiente"><Icono n="der" /></button></div>}
      </Dialogo>
    </main>
  );
}
