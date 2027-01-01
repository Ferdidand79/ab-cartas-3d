// Reglas de seguridad puras: se prueban sin levantar el servidor.

/** Un pedido que cambia algo solo vale si viene de la propia página (o de una herramienta sin navegador). */
export function mismoOrigen(req: Request) {
  if (req.method === "GET" || req.method === "HEAD") return true;
  const sitio = req.headers.get("sec-fetch-site"); if (sitio === "cross-site") return false;
  const origen = req.headers.get("origin"); if (!origen) return true;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? new URL(req.url).host;
  try { return new URL(origen).host === host; } catch { return false; }
}

/** En IPv6 un solo equipo tiene millones de direcciones: se cuenta por su bloque /64. */
export function redDe(ip: string) {
  const limpia = ip.trim().toLowerCase().replace(/^::ffff:(?=\d+\.)/, "");
  if (!limpia.includes(":")) return limpia || "local";
  const [antes, despues] = limpia.split("::"), a = antes ? antes.split(":") : [], b = despues ? despues.split(":") : [];
  const todo = despues === undefined ? a : [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill("0"), ...b];
  return todo.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":") + "::/64";
}

export function cabeceras(desarrollo: boolean) {
  const csp = [
    "default-src 'self'",
    // Next escribe scripts en línea; el 3D usa WebAssembly para abrir el modelo.
    `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${desarrollo ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "media-src 'self' blob:", "font-src 'self' data:",
    `connect-src 'self' blob: data:${desarrollo ? " ws:" : ""}`, "worker-src 'self' blob:", "frame-src 'self'",
    "frame-ancestors 'self'", "base-uri 'self'", "form-action 'self'", "object-src 'none'",
  ].join("; ");
  return [
    { key: "Content-Security-Policy", value: csp },
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
    { key: "Permissions-Policy", value: "microphone=(self), camera=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "X-Frame-Options", value: "SAMEORIGIN" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ];
}
