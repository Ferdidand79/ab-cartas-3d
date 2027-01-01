import type { Mundo, Regalo } from "./tipos.ts";
import type { NombreIcono } from "../components/base.tsx";

export const ICONO_ZONA: Record<Mundo, NombreIcono> = { taller: "chip", voley: "balon", azotea: "casa", observatorio: "planeta" };
export const RETOS: Record<Mundo, { nombre: string; como: string; unidad: string }> = {
  taller: { nombre: "Caza bugs", como: "Salen de la mesa holográfica y se esconden rápido. Tócalos antes. Los dorados valen el triple.", unidad: "puntos" },
  voley: { nombre: "Que no caiga", como: "Toca el balón antes de que llegue al piso. Mientras más larga la racha, más vale cada toque.", unidad: "puntos" },
  azotea: { nombre: "Doce uvas", como: "Son doce campanadas. Toca cada uva justo cuando el aro dorado la alcance.", unidad: "puntos" },
  observatorio: { nombre: "Constelación", como: "Une al menos cinco estrellas, ponle nombre y déjala en este cielo.", unidad: "puntos" },
};
export function resumenRegalo(r: Regalo): string {
  if (r.tipo === "constelacion") return `Una constelación: ${r.nombre}`;
  return { voley: `${r.puntos} puntos en Que no caiga`, bugs: `${r.puntos} puntos cazando bugs`, uvas: `${r.puntos} puntos con las doce uvas` }[r.tipo];
}
