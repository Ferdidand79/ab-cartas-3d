// Ataques básicos contra el servidor local. node tools/probar-seguridad.mjs [url]. No apuntar a producción.
import assert from "node:assert/strict";
const B = process.argv[2] ?? "http://localhost:3000"; if (!/^http:\/\/(localhost|127\.0\.0\.1)/.test(B)) throw new Error("Solo contra el servidor local.");
const red = () => `10.${Math.random() * 255 | 0}.${Math.random() * 255 | 0}.${Math.random() * 255 | 0}`;
const pedir = async (u, { cuerpo, metodo = cuerpo ? "POST" : "GET", h = {}, ip = red() } = {}) => { const r = await fetch(B + u, { method: metodo, headers: { ...(cuerpo ? { "content-type": "application/json" } : {}), "x-real-ip": ip, ...h }, body: cuerpo ? JSON.stringify(cuerpo) : undefined }); return { s: r.status, h: r.headers, t: await r.text() }; };
let n = 0; const ok = (nombre, c) => { assert.ok(c, nombre); n++; console.log("✓", nombre); };
const avatar = { piel: 0, pelo: 0, colorPelo: 0, ropa: 0, accesorio: 0, gesto: 0 }, marca = "SECRETO-" + Date.now();

const p = await pedir("/"); for (const c of ["content-security-policy", "strict-transport-security", "permissions-policy", "x-frame-options"]) ok("cabecera " + c, p.h.get(c)); ok("no anuncia el framework", !p.h.get("x-powered-by"));
const carta = { mundo: "taller", tema: "saludo", autor: "<img src=x onerror=alert(1)>", avatar, texto: marca + " solo para el dueño", frase: marca, soloDueno: true };
ok("carta desde otra web: rechazada", (await pedir("/api/espacios/abel/cartas", { cuerpo: carta, h: { origin: "https://atacante.example" } })).s === 403);
ok("entrar desde otra web: rechazado", (await pedir("/api/panel/entrar", { cuerpo: { slug: "abel", codigo: "x" }, h: { origin: "https://atacante.example" } })).s === 403);
ok("carta legítima", (await pedir("/api/espacios/abel/cartas", { cuerpo: carta })).s === 201);
const pub = await pedir("/api/espacios/abel/cartas"); ok("la API pública no filtra textos privados", !pub.t.includes(marca)); ok("la API pública no filtra códigos ni secretos", !/codigo|secretos|solo_dueno|soloDueno/i.test(pub.t));
for (const u of ["/api/panel/cartas", "/api/panel/estaciones"]) ok("sin sesión no entra a " + u, (await pedir(u)).s === 401);
ok("cookie inventada no vale", (await pedir("/api/panel/cartas", { h: { cookie: "ab_panel=00000000-0000-0000-0000-000000000000.1.9999999999999.abc" } })).s === 401);
ok("inyección en el enlace no rompe", [400, 404].includes((await pedir("/api/espacios/" + encodeURIComponent("abel' OR '1'='1") + "/cartas")).s));
ok("pedido gigante rechazado", (await pedir("/api/espacios/abel/cartas", { cuerpo: { ...carta, texto: "a".repeat(40000) } })).s === 400);
ok("campos de más rechazados", (await pedir("/api/espacios/abel/cartas", { cuerpo: { ...carta, estado: "publicada" } })).s === 400);

const nuevo = "prueba-" + Date.now().toString(36), r = await pedir("/api/espacios", { cuerpo: { nombre: "Prueba", slug: nuevo, avatar } }); ok("crear estación", r.s === 201);
const cookie = r.h.get("set-cookie").split(";")[0]; ok("cookie protegida", /httponly/i.test(r.h.get("set-cookie")) && /samesite=lax/i.test(r.h.get("set-cookie")));
const mias = await pedir("/api/panel/cartas", { h: { cookie } }); ok("otra estación no ve las cartas de Abel", mias.s === 200 && !mias.t.includes(marca));
ok("otra estación no ve la comunidad", (await pedir("/api/panel/estaciones", { h: { cookie } })).s === 403);
const abel = await pedir("/api/panel/entrar", { cuerpo: { slug: "abel", codigo: "abel-local" } }), ck = abel.h.get("set-cookie")?.split(";")[0];
const id = JSON.parse((await pedir("/api/panel/cartas", { h: { cookie: ck } })).t).cartas.find((c) => c.texto.includes(marca)).id;
ok("otra estación no puede tocar una carta ajena", (await pedir("/api/panel/cartas/" + id, { cuerpo: { estado: "archivada" }, metodo: "PATCH", h: { cookie } })).s === 404);

const una = red(); let s = 0; for (let i = 0; i < 9; i++) s = (await pedir("/api/panel/entrar", { cuerpo: { slug: nuevo, codigo: "mal" }, ip: una })).s; ok("fuerza bruta desde una red: frenada al 9.º intento", s === 429);
for (let i = 0; i < 60; i++) { s = (await pedir("/api/panel/entrar", { cuerpo: { slug: nuevo, codigo: "mal" } })).s; if (s === 429) break; } ok("fuerza bruta cambiando de red: frenada por cuenta", s === 429);
const mio = (await pedir("/api/panel/cartas", { h: { cookie } })).h.getSetCookie().find((c) => c.startsWith("ab_eq_")).split(";")[0];
ok("el equipo del dueño sigue entrando aunque otros agoten los intentos", (await pedir("/api/panel/entrar", { cuerpo: { slug: nuevo, codigo: JSON.parse(r.t).codigo }, h: { cookie: mio } })).s === 200);
const misma = red(); for (let i = 0; i < 21; i++) s = (await pedir(`/api/espacios/${nuevo}/cartas`, { cuerpo: { ...carta, autor: "", texto: "hola", frase: "", soloDueno: false }, ip: misma })).s; ok("spam desde una red: frenado", s === 429);
console.log(n, "comprobaciones correctas");
