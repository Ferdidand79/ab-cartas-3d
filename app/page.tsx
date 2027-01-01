import { Visita } from "@/components/Visita";
import { espacioPublico } from "@/lib/api";
import { configBase } from "@/lib/config";
import type { Espacio } from "@/lib/tipos";
export const dynamic = "force-dynamic";
const BASE: Espacio = { slug: "abel", nombre: "Abel", avatar: { piel: 2, pelo: 0, colorPelo: 0, ropa: 0, accesorio: 1, gesto: 0, cuerpo: 5, silueta: 2, prenda: 5 }, config: configBase("Abel", true) };
export default async function Inicio() { const e = await espacioPublico("abel").catch(() => null); return <><link rel="preload" href="/modelos/heroe.glb" as="fetch" crossOrigin="anonymous" /* el héroe se baja a la par del programa */ /><Visita slug="abel" abel espacio={e ? { ...e, avatar: BASE.avatar } : BASE} /></>; }
