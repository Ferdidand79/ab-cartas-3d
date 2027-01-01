import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { Visita } from "@/components/Visita";
import { espacioPublico } from "@/lib/api";
type P = { params: Promise<{ slug: string }> };
const buscar = cache(async (slug: string) => (/^[a-z0-9-]{3,30}$/.test(slug) ? espacioPublico(slug) : null));
export async function generateMetadata({ params }: P): Promise<Metadata> { const e = await buscar((await params).slug); return e ? { title: `Déjale unas palabras a ${e.nombre} para el 2027` } : {}; }
export default async function Pagina({ params }: P) { const { slug } = await params; if (slug === "abel") redirect("/"); const e = await buscar(slug); if (!e) notFound(); return <Visita slug={slug} abel={false} espacio={e} />; }
