"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { retrato } from "@/lib/avatar3d";
import type { Avatar } from "@/lib/tipos";

const TRAZOS = {
  cerrar: "M18 6 6 18M6 6l12 12", lista: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01", rejilla: "M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z",
  orbita: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M2 12c0-2.8 4.5-5 10-5s10 2.2 10 5-4.500 5-10 5S2 14.800 2 12", pluma: "M12 20h9M16.500 3.500a2.120 2.120 0 0 1 3 3L7 19l-4 1 1-4Z",
  izq: "m15 18-6-6 6-6", der: "m9 18 6-6-6-6", estrella: "m12 2 3.100 6.300 6.900 1-5 4.900 1.200 6.800-6.200-3.200L5.800 21 7 14.200 2 9.300l6.900-1Z",
  dado: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01", candado: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4",
  enlace: "M10 13a5 5 0 0 0 7.500.500l3-3a5 5 0 0 0-7-7l-1.700 1.700M14 11a5 5 0 0 0-7.500-.500l-3 3a5 5 0 0 0 7 7l1.700-1.700", ojo: "M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7S2 12 2 12M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6",
  oculto: "m3 3 18 18M10.600 5.100A10 10 0 0 1 12 5c6.500 0 10 7 10 7a18 18 0 0 1-3 3.800M6.600 6.600C3.700 8.500 2 12 2 12s3.500 7 10 7a10 10 0 0 0 5.400-1.600", bajar: "M12 3v12m-5-5 5 5 5-5M4 21h16", salir: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9", caja: "M3 4h18v5H3zM5 9v11h14V9M10 13h4",
  chip: "M7 7h10v10H7zM10 2v3M14 2v3M10 19v3M14 19v3M2 10h3M2 14h3M19 10h3M19 14h3", balon: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M12 12c-1-4 1-8 5-8.600M12 12c-4 .600-7.500-1.800-8.500-5M12 12c2.500 3 6.500 3.500 9.500 1.500M12 12c.500 4-1.500 7.500-4 9", casa: "m3 11 9-8 9 8M5 9.500V21h14V9.500M10 21v-6h4v6", planeta: "M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12M6.500 14.500C3 17 1.500 19 2.300 20.200c1.200 1.800 7-1.200 12.500-6s8.500-9.800 7-11.400c-1-1-3.500 0-6.500 2",
  mapa: "M12 3v18M3 12h18M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10", regalo: "M3 9h18v4H3zM5 13v8h14v-8M12 9v12M12 9C10 3 5 4 7 7.500 8 9 12 9 12 9c2-6 7-5 5-1.500C16 9 12 9 12 9", ajustes: "M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M15 4v4M9 10v4M17 16v4", atras: "M19 12H5m6-7-7 7 7 7", celular: "M7 2h10a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1M11 18h2", monitor: "M3 4h18v12H3zM8 21h8M12 16v5", mas: "M12 5v14M5 12h14", sobre: "M3 5h18v14H3zM3 6l9 7 9-7", jugar: "M7 4v16l13-8Z", alerta: "M12 3 2 20h20zM12 10v4M12 17h.01",
  arriba: "m6 15 6-6 6 6", abajo: "m6 9 6 6 6-6", menos: "M5 12h14", centrar: "M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4M12 11v2M11 12h2", giroIzq: "M4 5v5h5M4.600 10A8 8 0 1 1 4 14", giroDer: "M20 5v5h-5M19.400 10A8 8 0 1 0 20 14",
  sonido: "M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11", mudo: "M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6", menu: "M4 7h16M4 12h16M4 17h10", gente: "M9 5a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7M3 20a6 6 0 0 1 12 0M16 5.500a3.500 3.500 0 0 1 0 6M17.500 14.500A6 6 0 0 1 21 20", microfono: "M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3M6 11a6 6 0 0 0 12 0M12 17v4", parar: "M7 7h10v10H7z", pelicula: "M3 5h18v14H3zM8 5v14M16 5v14M3 10h5M3 14h5M16 10h5M16 14h5",
} as const;
export type NombreIcono = keyof typeof TRAZOS;
export const Icono = ({ n, t = 20, lleno }: { n: NombreIcono; t?: number; lleno?: boolean }) => (
  <svg width={t} height={t} viewBox="0 0 24 24" fill={lleno ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={TRAZOS[n]} /></svg>
);

export const Marca = ({ t = 38 }: { t?: number }) => (
  <svg width={t} height={t} viewBox="0 0 40 40" aria-hidden="true">
    <defs><linearGradient id="mab" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#223f85" /><stop offset="1" stopColor="#0b1533" /></linearGradient></defs>
    <rect x=".5" y=".5" width="39" height="39" rx="11" fill="url(#mab)" stroke="#fff" strokeOpacity=".22" />
    <text x="19" y="26.500" textAnchor="middle" fontFamily="var(--f-texto)" fontWeight="700" fontSize="16.500" letterSpacing="-.6" fill="#fff">AB</text><circle cx="32" cy="9" r="3.300" fill="#f2c46a" />
  </svg>
);

export function Retrato({ avatar, t = 56, entero }: { avatar: Avatar; t?: number; entero?: boolean }) {
  const [src, set] = useState<string>();
  useEffect(() => { const id = requestAnimationFrame(() => { try { set(retrato(avatar, entero)); } catch { /* sin WebGL */ } }); return () => cancelAnimationFrame(id); }, [JSON.stringify(avatar), entero]); // eslint-disable-line react-hooks/exhaustive-deps
  return <span className="retrato" style={{ width: t, height: t }}>{src && <img src={src} alt="" width={t} height={t} />}</span>;
}

/** Diálogo nativo: atrapa el foco, cierra con Escape y devuelve el foco al salir. */
export function Dialogo({ abierto, alCerrar, clase = "", titulo, children }: { abierto: boolean; alCerrar: () => void; clase?: string; titulo: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (abierto && !d.open) d.showModal(); if (!abierto && d.open) d.close(); }, [abierto]);
  return (
    <dialog ref={ref} className={`dialogo ${clase}`} aria-label={titulo} onCancel={(e) => { e.preventDefault(); alCerrar(); }} onMouseDown={(e) => { if (e.target === ref.current) alCerrar(); }}>
      {abierto && <><button type="button" className="icono cerrar" onClick={alCerrar} aria-label="Cerrar"><Icono n="cerrar" /></button>{children}</>}
    </dialog>
  );
}

export async function pedir<T>(url: string, cuerpo?: unknown, metodo = cuerpo ? "POST" : "GET"): Promise<T> {
  let r: Response;
  try { r = await fetch(url, { method: metodo, headers: cuerpo ? { "content-type": "application/json" } : undefined, body: cuerpo ? JSON.stringify(cuerpo) : undefined }); }
  catch { throw new Error("No hay conexión. Revisa tu internet y vuelve a intentar."); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error ?? "Algo falló de nuestro lado. Intenta en un momento."), { estado: r.status });
  return j as T;
}
export const fecha = (s: string) => new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone: "America/Lima" }).format(new Date(s));
