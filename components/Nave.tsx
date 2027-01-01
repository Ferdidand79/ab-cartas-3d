"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import { Estacion, type Vista } from "@/lib/estacion/estacion";
import type { EstadoReto } from "@/lib/estacion/retos";
import { MUNDOS, type Avatar, type CartaPublica, type Config, type Mundo } from "@/lib/tipos";

interface P { config: Config; anfitrion: Avatar | null; dueno?: boolean; vista: Vista; cartas: CartaPublica[]; visitante?: Avatar | null; tomada?: string | null; refNave: RefObject<Estacion | null>; alTocar: (id: string) => void; alZona?: (m: Mundo | null) => void; alReto?: (e: EstadoReto) => void; nombre: string; alListo?: () => void; alCine?: (f: "golpe" | "habla" | "camina" | "fin") => void }

/** Une la estación 3D con React. La frase que pasa al frente se mueve sin redibujar la página. */
export function Nave(p: P) {
  const lienzo = useRef<HTMLCanvasElement>(null), burbuja = useRef<HTMLDivElement>(null), ult = useRef(p), primera = useRef(true); const [estado, setEstado] = useState<"carga" | "lista" | "falla">("carga"); ult.current = p;
  const huella = JSON.stringify([p.config.herramientas, MUNDOS.map((m) => [p.config.zonas[m].activa, p.config.zonas[m].nombre])]);
  useEffect(() => {
    let actual = "", n: Estacion | null = null; primera.current = true; const c = ult.current.config;
    const encender = () => { try {
      n = new Estacion(lienzo.current!, { dueno: !!ult.current.dueno, anfitrion: ult.current.anfitrion, herramientas: c.herramientas, activas: MUNDOS.filter((m) => c.zonas[m].activa), nombres: Object.fromEntries(MUNDOS.map((m) => [m, c.zonas[m].nombre])) as Record<Mundo, string>,
        alTocar: (id) => ult.current.alTocar(id), alZona: (m) => ult.current.alZona?.(m), alReto: (e) => ult.current.alReto?.(e), alCine: (f) => ult.current.alCine?.(f), alListo: () => { setEstado("lista"); ult.current.alListo?.(); }, alPasar: (d) => {
          const b = burbuja.current; if (!b) return; const izq = ult.current.vista === "portada" && !ult.current.dueno && innerWidth >= 760 && d && d.x < innerWidth * 0.56; if (!d || izq || (innerWidth < 760 && ult.current.vista === "portada" && !ult.current.dueno)) { b.dataset.on = "0"; actual = ""; return; }
          if (d.id !== actual) { actual = d.id; const x = ult.current.cartas.find((k) => k.id === d.id); if (!x) return; b.firstElementChild!.textContent = x.frase ?? ""; b.lastElementChild!.textContent = x.autor ?? "Anónimo"; }
          b.dataset.on = "1"; const m = Math.min(150, innerWidth * 0.4); b.style.transform = `translate(${Math.max(m, Math.min(innerWidth - m, d.x)).toFixed(1)}px,${d.y.toFixed(1)}px) translateX(-50%)`;
        } });
      if (ult.current.visitante) n.visitante(ult.current.visitante); n.poner(ult.current.cartas); n.ver(ult.current.vista); p.refNave.current = n; Object.assign(window, { nave: n }); // para las capturas de prueba
    } catch (e) { console.error(e); setEstado("falla"); } };
    const espera = setTimeout(encender, 80); // primero se pintan el título y los botones
    return () => { clearTimeout(espera); n?.destruir(); if (p.refNave.current === n) p.refNave.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [huella]);
  useEffect(() => { p.refNave.current?.ver(p.vista); }, [p.vista, p.refNave]);
  useEffect(() => { if (p.visitante) p.refNave.current?.visitante(p.visitante); }, [p.visitante, p.refNave]);
  useEffect(() => { p.refNave.current?.poner(p.cartas, !primera.current); if (p.cartas.length) primera.current = false; }, [p.cartas, p.refNave]);
  useEffect(() => { p.refNave.current?.tomar(p.tomada ?? null); }, [p.tomada, p.refNave]);
  return (
    <div className="mundo" data-estado={estado}>
      <canvas key={huella} ref={lienzo} role="img" aria-label={`La estación espacial de ${p.nombre}, con módulos que se pueden recorrer y cartas flotando.`} />
      <div ref={burbuja} className="burbuja" data-on="0" aria-hidden="true"><q /><span /></div>
      {estado === "carga" && <p className="cargando" role="status"><i />Encendiendo la estación</p>}
      {estado === "falla" && <p className="cargando" role="status">Tu navegador no pudo abrir el mundo 3D. Igual puedes dejar tu carta.</p>}
    </div>
  );
}
