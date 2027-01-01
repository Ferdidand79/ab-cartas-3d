import type { Regalo } from "@/lib/tipos";
import { resumenRegalo } from "@/lib/retos-texto";
import { Icono } from "./base";

export function VerRegalo({ regalo, de }: { regalo: Regalo; de?: string }) {
  return (
    <figure className="regalo">
      {regalo.tipo === "constelacion" ? (
        <svg viewBox="0 0 200 110" role="img" aria-label={`Constelación ${regalo.nombre}`}><polyline points={regalo.estrellas.map(([x, y]) => `${10 + x * 180},${8 + y * 94}`).join(" ")} fill="none" stroke="#f2c46a" strokeWidth="1.600" strokeLinejoin="round" />{regalo.estrellas.map(([x, y], i) => <circle key={i} cx={10 + x * 180} cy={8 + y * 94} r={i % 3 ? 2.6 : 3.8} fill="#fff" />)}</svg>
      ) : <span className="medalla"><Icono n="regalo" t={24} /><b>{regalo.puntos}</b></span>}
      <figcaption>{resumenRegalo(regalo)}{de && <span>{de}</span>}</figcaption>
    </figure>
  );
}
