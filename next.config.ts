import type { NextConfig } from "next";
import { cabeceras } from "./lib/seguridad.ts";
const config: NextConfig = {
  reactStrictMode: false, // el lienzo 3D se crea una sola vez
  poweredByHeader: false, turbopack: { root: import.meta.dirname }, serverExternalPackages: ["@electric-sql/pglite"],
  headers: async () => [
    { source: "/:carpeta(arte|audio|modelos)/:f*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
    { source: "/:p*", headers: cabeceras(process.env.NODE_ENV !== "production") },
  ],
};
export default config;
