"use client";
import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { avatarAlAzar, crearAvatar, luces, moverAvatar } from "@/lib/avatar3d";
import { ACCESORIOS, BARBAS, COLORES_PELO, COMPANEROS, CUERPOS, GESTOS, PELOS, PIELES, PRENDAS, ROPAS, SILUETAS, type Avatar } from "@/lib/tipos";
import { Icono, Retrato } from "./base";

const NOMBRES: Record<string, string> = {
  corto: "Corto", lacio: "Largo", rizado: "Rizado", mono: "Moño", trenzas: "Trenzas", rapado: "Rapado", ondas: "Ondas", afro: "Afro", cola: "Cola", bob: "Melena", copete: "Copete", calvo: "Sin pelo", coletas: "Coletas", mohicano: "Mohicano",
  nada: "Nada", lentes: "Lentes", chullo: "Chullo", "gorro-fiesta": "Fiesta", audifonos: "Audífonos", flor: "Flor", gorra: "Gorra", "lentes-sol": "De sol", corona: "Corona", visor: "Visor", vincha: "Vincha", casco: "Casco espacial", aretes: "Aretes", bufanda: "Bufanda",
  sonrisa: "Sonrisa", risa: "Risa", guino: "Guiño", sorpresa: "Sorpresa", calma: "Calma", picaro: "Pícaro", medio: "Medio", delgado: "Delgado", ancho: "Ancho", alto: "Alto", bajito: "Bajito", fuerte: "Fuerte", neutra: "Neutra", femenina: "Femenina", masculina: "Masculina",
  chompa: "Chompa", vestido: "Vestido", casaca: "Casaca", camiseta: "Camiseta", terno: "Terno", heroe: "Héroe", overol: "Overol", bigote: "Bigote", barba: "Barba", candado: "Candado", perro: "Perro", gato: "Gato", robot: "Robot", llama: "Llama", balon: "Balón",
};
const NOMBRES_COLOR: Record<string, string[]> = {
  piel: ["Clara", "Trigueña clara", "Canela", "Morena", "Oscura", "Muy clara", "Trigueña", "Morena intensa"], colorPelo: ["Negro", "Castaño oscuro", "Castaño", "Rubio", "Gris", "Rosado", "Pelirrojo", "Azul", "Blanco", "Violeta"], ropa: ["Azul marino", "Celeste", "Ámbar", "Coral", "Verde", "Violeta", "Blanco", "Negro", "Naranja", "Menta"],
};
type Clave = keyof Avatar;
const GRUPOS: { nombre: string; partes: { k: Clave; titulo?: string; l: readonly string[] }[]; color?: { k: Clave; l: readonly string[] } }[] = [
  { nombre: "Cuerpo", partes: [{ k: "silueta", titulo: "Silueta", l: SILUETAS }, { k: "cuerpo", titulo: "Contextura", l: CUERPOS }], color: { k: "piel", l: PIELES } },
  { nombre: "Pelo", partes: [{ k: "pelo", l: PELOS }], color: { k: "colorPelo", l: COLORES_PELO } },
  { nombre: "Cara", partes: [{ k: "gesto", titulo: "Gesto", l: GESTOS }, { k: "barba", titulo: "Barba", l: BARBAS }] },
  { nombre: "Ropa", partes: [{ k: "prenda", l: PRENDAS }], color: { k: "ropa", l: ROPAS } },
  { nombre: "Extras", partes: [{ k: "accesorio", titulo: "Accesorio", l: ACCESORIOS }, { k: "companero", titulo: "Compañero", l: COMPANEROS }] },
];

function Vista({ avatar }: { avatar: Avatar }) {
  const ref = useRef<HTMLDivElement>(null), est = useRef<{ g: T.Group; salto: number } | null>(null);
  useEffect(() => {
    const l = document.createElement("canvas"), r = new T.WebGLRenderer({ canvas: l, alpha: true, antialias: true }), e = new T.Scene(), c = new T.PerspectiveCamera(27, 1, 0.1, 30), g = new T.Group();
    ref.current!.append(l); r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1; r.setPixelRatio(Math.min(2, devicePixelRatio)); luces(e); e.add(g); c.position.set(0, 1.05, 5.6); c.lookAt(0, 0.93, 0); est.current = { g, salto: 0 };
    const medir = () => { r.setSize(l.clientWidth, l.clientHeight, false); c.aspect = l.clientWidth / Math.max(1, l.clientHeight); c.updateProjectionMatrix(); }; medir(); const ro = new ResizeObserver(medir); ro.observe(l);
    let giro = -0.25, vel = 0, x = 0, baja = false, id = 0; const reloj = new T.Clock(), quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const d = (ev: PointerEvent) => { baja = true; x = ev.clientX; l.setPointerCapture(ev.pointerId); }, m = (ev: PointerEvent) => { if (baja) { vel = (ev.clientX - x) * 0.6; giro += (ev.clientX - x) * 0.012; x = ev.clientX; } }, u = () => { baja = false; };
    l.addEventListener("pointerdown", d); l.addEventListener("pointermove", m); l.addEventListener("pointerup", u); l.addEventListener("pointercancel", u);
    const b = () => { id = requestAnimationFrame(b); const dt = Math.min(0.05, reloj.getDelta()), t = reloj.elapsedTime, s = est.current!; if (!baja) { giro += vel * dt; vel *= Math.exp(-dt * 3); if (Math.abs(vel) < 0.1) giro += (-0.2 - giro) * dt * 1.2; }
      s.salto = Math.max(0, s.salto - dt * 2.6); const k = quieto ? 0 : 1; g.rotation.y = giro + Math.sin(t * 0.7) * 0.12 * k; const mu = g.children[0] as T.Group | undefined; if (mu) moverAvatar(mu, t, 0); g.position.y = Math.sin(s.salto * Math.PI) * 0.16 * k; r.render(e, c); }; b();
    return () => { cancelAnimationFrame(id); ro.disconnect(); r.dispose(); r.forceContextLoss(); l.remove(); };
  }, []);
  useEffect(() => { const s = est.current; if (s) { s.g.clear(); s.g.add(crearAvatar(avatar, "pie")); s.salto = 1; } }, [avatar]);
  return <div ref={ref} className="avatar-vista" aria-label="Vista de tu personaje. Arrastra para girarlo." role="img" />;
}

export function CreadorAvatar({ avatar, alCambiar }: { avatar: Avatar; alCambiar: (a: Avatar) => void }) {
  const [n, setN] = useState(0), g = GRUPOS[n], poner = (k: Clave, i: number) => alCambiar({ ...avatar, [k]: i });
  return (
    <div className="creador">
      <div className="creador-escena"><Vista avatar={avatar} /><button type="button" className="boton suave" onClick={() => alCambiar(avatarAlAzar())}><Icono n="dado" t={18} />Sorpréndeme</button></div>
      <div className="creador-opciones">
        <div className="pestanas" role="group" aria-label="Qué cambiar">{GRUPOS.map((x, i) => <button type="button" key={x.nombre} aria-pressed={i === n} onClick={() => setN(i)}>{x.nombre}</button>)}</div>
        {g.color && <div className="colores">{g.color.l.map((c, i) => <button type="button" key={c} style={{ background: c }} aria-pressed={(avatar[g.color!.k] ?? 0) === i} aria-label={NOMBRES_COLOR[g.color!.k][i]} title={NOMBRES_COLOR[g.color!.k][i]} onClick={() => poner(g.color!.k, i)} />)}</div>}
        {g.partes.map((p) => <div key={p.k} role="group" aria-label={p.titulo ?? g.nombre}>{p.titulo && <h3>{p.titulo}</h3>}<div className="formas">{p.l.map((f, i) => <button type="button" key={f} className="forma" aria-pressed={(avatar[p.k] ?? 0) === i} onClick={() => poner(p.k, i)}><Retrato avatar={{ ...avatar, [p.k]: i }} t={58} entero={p.k === "cuerpo" || p.k === "prenda" || p.k === "companero" || p.k === "silueta"} /><span>{NOMBRES[f]}</span></button>)}</div></div>)}
      </div>
    </div>
  );
}
