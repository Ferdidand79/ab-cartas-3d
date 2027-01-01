// Mide cuándo suena el saludo y cuándo sale el texto, con la regla real de «sin toque no hay sonido».
// node tools/probar-voz-tiempos.mjs [url]   (servidor local en marcha)
import { chromium } from "playwright-core";
const B = process.argv[2] ?? "http://localhost:3000";
const nav = await chromium.launch({ channel: "chrome", headless: true, args: ["--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=user-gesture-required"] });
const espia = () => {
  window.__r = { voz: [], texto: [] };
  const s = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { const d = this.buffer?.duration ?? 0; if (d > 3.5 && d < 20) { let p = 0, q = 0, n = 0; const x = this.buffer.getChannelData(0); for (const v of x) { p = Math.max(p, Math.abs(v)); if (Math.abs(v) > 0.02) { q += v * v; n++; } } window.__r.voz.push({ t: performance.now(), estado: this.context.state, pico: +p.toFixed(2), db: +(10 * Math.log10(q / n)).toFixed(1) }); } return s.apply(this, a); };
  new MutationObserver(() => { const t = document.querySelector(".cine p")?.textContent; if (t && window.__r.texto.at(-1)?.l !== t) window.__r.texto.push({ t: performance.now(), l: t }); }).observe(document, { subtree: true, childList: true, characterData: true });
};
const nueva = async ({ movil, lenta, mudo } = {}) => {
  const c = await nav.newContext({ viewport: movil ? { width: 390, height: 844 } : { width: 1280, height: 720 }, isMobile: !!movil, hasTouch: !!movil });
  await c.addInitScript(espia); if (mudo) await c.addInitScript(() => localStorage.setItem("ab-silencio", "1"));
  if (lenta) await c.route("**/audio/*", async (r) => { await new Promise((x) => setTimeout(x, lenta)); await r.continue(); });
  return c;
};
const lista = (p) => p.waitForFunction(() => document.querySelector(".mundo")?.dataset.estado === "lista", null, { polling: 200, timeout: 60000 });
const informe = async (p, nombre, desde) => { await p.waitForTimeout(9000); const r = await p.evaluate(() => window.__r), v = r.voz[0], t = r.texto[0], f = (x) => x === undefined ? "—" : ((x - desde) / 1000).toFixed(2) + " s"; console.log(`${nombre}: voz ${f(v?.t)} (${v ? v.estado + ", " + v.db + " dB, pico " + v.pico : "no sonó"}) · primer texto ${f(t?.t)} · desfase ${v && t ? Math.round(t.t - v.t) + " ms" : "—"} · textos ${r.texto.map((x) => f(x.t)).join(", ")}`); };
const visita = async (nombre, o = {}) => {
  const c = await nueva(o), p = await c.newPage(); await p.goto(B + "/", { waitUntil: "domcontentloaded" }); await lista(p);
  await p.getByRole("button", { name: "Recorrer mi mundo" }).click(); const desde = await p.evaluate(() => performance.now()); await p.getByRole("button", { name: "Entrar a la estación" }).click();
  await informe(p, nombre, desde);
  if (nombre === "visita nueva") { await p.reload(); await lista(p); await p.getByRole("button", { name: "Recorrer mi mundo" }).click(); await p.waitForTimeout(3500); const r = await p.evaluate(() => window.__r); console.log(`visita que vuelve: saludos ${r.voz.length}, textos ${r.texto.length}`); }
  await c.close();
};
const panel = async (nombre, o = {}) => {
  const c = await nueva(o), p = await c.newPage(); await p.goto(B + "/panel"); await p.locator("input[type=password]").fill(process.env.CODIGO ?? "abel-local");
  let desde = await p.evaluate(() => performance.now()); await p.getByRole("button", { name: "Entrar" }).click(); await lista(p); await informe(p, nombre + " recién entrado", desde);
  const q = await c.newPage(); await q.goto(B + "/panel"); await lista(q); await q.waitForTimeout(2500);
  const antes = await q.evaluate(() => window.__r), puerta = await q.getByRole("button", { name: "Toca para entrar" }).count();
  console.log(`${nombre} con sesión abierta, sin tocar: botón ${puerta ? "visible" : "no"} · saludos ${antes.voz.length} · textos ${antes.texto.length}`);
  if (puerta) { desde = await q.evaluate(() => performance.now()); await q.getByRole("button", { name: "Toca para entrar" }).click(); await informe(q, nombre + " tras tocar", desde); }
  await c.close();
};
for (const [f, n, o] of [[visita, "visita nueva"], [visita, "visita en celular", { movil: true }], [visita, "red lenta (audio +3 s)", { lenta: 3000 }], [visita, "red muy lenta (audio +20 s)", { lenta: 20000 }], [visita, "silenciado", { mudo: true }], [panel, "panel"], [panel, "panel en celular", { movil: true }]].filter(([f]) => !process.env.SOLO_VISITA || f === visita))
  try { await f(n, o); } catch (e) { console.log(n, "FALLÓ", String(e).slice(0, 200)); }
process.exit(0);
