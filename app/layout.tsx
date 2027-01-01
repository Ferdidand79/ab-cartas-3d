import type { Metadata, Viewport } from "next";
import { Caveat, Instrument_Sans } from "next/font/google";
import type { ReactNode } from "react";
import "./estilos.css";
const texto = Instrument_Sans({ subsets: ["latin"], variable: "--f-texto", axes: ["wdth"] });
const mano = Caveat({ subsets: ["latin"], variable: "--f-mano" });
export const metadata: Metadata = {
  metadataBase: new URL(process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
  title: "Déjale unas palabras a Abel para el 2027", description: "Un recuerdo, un deseo o un saludo de Año Nuevo. Crea tu personaje y deja tu carta, con tu nombre o en anónimo.",
  openGraph: { title: "Déjame unas palabras para el 2027", description: "Crea tu personaje y deja tu carta de Año Nuevo, con tu nombre o en anónimo.", images: ["/arte/compartir.jpg"], locale: "es_PE", type: "website" }, twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#070d22", viewportFit: "cover" };
export default function Raiz({ children }: { children: ReactNode }) { return <html lang="es" className={`${texto.variable} ${mano.variable}`}><body>{children}</body></html>; }
