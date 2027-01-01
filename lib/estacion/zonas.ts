import * as T from "three";
import type { Mundo } from "../tipos.ts";
import { aro, bola, brillo, caja, cil, COL, contorno, dibujo, etiqueta, fuente, fundir, losa, luz, mat, pantalla, poner, TAU, tubo } from "./base.ts";

export interface Zona { grupo: T.Group; centro: T.Vector3; anima: (t: number, dt: number) => void; tapas: [number, number, number][]; reto: T.Group }
export const ANCHO = 13, FONDO = 11.4;
export const LUGAR: Record<Mundo, [number, number]> = { taller: [-15.5, -10.5], azotea: [15.5, -10.5], voley: [-15.5, 11.5], observatorio: [15.5, 11.5] };

const metal = () => mat(COL.casco, 0.42, 0.35), metal2 = () => mat(COL.casco2, 0.5, 0.3), blanco = () => mat("#dfe7f6", 0.45, 0.05);

/** Plataforma común: casco de nave con quilla, propulsor y borde de luz. */
function base(color: string, piso: T.Material) {
  const g = new T.Group();
  g.add(losa(ANCHO, FONDO, 1.6, 0.55, metal()), losa(ANCHO - 0.5, FONDO - 0.5, 1.4, 0.08, piso, 0.05), losa(ANCHO - 2.4, FONDO - 2.4, 1.2, 0.8, metal2(), -0.5), losa(ANCHO - 6, FONDO - 5.4, 1, 0.7, metal(), -1.25));
  g.add(contorno(ANCHO + 0.05, FONDO + 0.05, 1.6, -0.24, 0.045, luz(color, 2.6)), cil(1.1, 0.6, 0.7, metal2(), [0, -2.2, 0]), cil(0.62, 0.62, 0.08, luz(color, 3), [0, -2.58, 0]));
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(caja(0.5, 0.26, 0.5, metal2(), [x * (ANCHO / 2 - 1), -0.62, z * (FONDO / 2 - 1)]), cil(0.1, 0.1, 0.06, luz(COL.ambar, 2), [x * (ANCHO / 2 - 1), -0.78, z * (FONDO / 2 - 1)]));
  return g;
}
const planta = (g: T.Group, x: number, z: number, s = 1, flores = false) => {
  g.add(cil(0.26 * s, 0.19 * s, 0.42 * s, blanco(), [x, 0.21 * s, z]), aro(0.255 * s, 0.025 * s, mat(COL.ambar, 0.4), [x, 0.36 * s, z], [Math.PI / 2, 0, 0]));
  for (let i = 0; i < 9; i++) { const f = i * 2.4, r = 0.13 + (i % 3) * 0.07; g.add(poner(new T.Mesh(new T.SphereGeometry(1, 10, 8), mat(i % 2 ? "#2f8f6b" : "#3fae82", 0.7)), [x + Math.cos(f) * r * s, (0.66 + (i % 4) * 0.11) * s, z + Math.sin(f) * r * s], [Math.sin(f) * 0.7, 0, -Math.cos(f) * 0.7], [0.06 * s, 0.27 * s, 0.1 * s])); if (flores && i % 2) g.add(bola(0.075 * s, mat("#ffd34d", 0.6), [x + Math.cos(f) * r * 1.7 * s, (0.95 + (i % 3) * 0.1) * s, z + Math.sin(f) * r * 1.7 * s])); }
};

function pisoTecno(color: string) {
  return new T.MeshStandardMaterial({ roughness: 0.38, metalness: 0.25, map: dibujo(1024, 1024, (x) => { x.fillStyle = "#101b3f"; x.fillRect(0, 0, 1024, 1024); x.strokeStyle = "rgba(121,194,255,.13)"; x.lineWidth = 2; for (let i = 0; i <= 16; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, 1024); x.moveTo(0, i * 64); x.lineTo(1024, i * 64); x.stroke(); } x.fillStyle = color; for (let i = 0; i < 17; i++) for (let j = 0; j < 17; j++) { x.globalAlpha = (i * 7 + j * 3) % 5 === 0 ? 0.75 : 0.22; x.beginPath(); x.arc(i * 64, j * 64, 4, 0, TAU); x.fill(); } }) });
}
/** La losa sale de una extrusión: sus UV están en metros. */
const enMetros = (m: T.MeshStandardMaterial, w: number, d: number) => { m.map!.wrapS = m.map!.wrapT = T.RepeatWrapping; m.map!.repeat.set(1 / w, 1 / d); m.map!.offset.set(0.5, 0.5); return m; };

let deg: T.Texture | undefined; const degradado = () => (deg ??= dibujo(4, 128, (x) => { const c = x.createLinearGradient(0, 0, 0, 128); c.addColorStop(0, "#fff"); c.addColorStop(0.75, "#222"); c.addColorStop(1, "#000"); x.fillStyle = c; x.fillRect(0, 0, 4, 128); }));

// ── Taller de IA ─────────────────────────────────────────────────
function taller(herr: string[]): Zona {
  const piso = enMetros(pisoTecno("#79c2ff"), ANCHO, FONDO), g = base(COL.celeste, piso), viva = new T.Group(); viva.name = "viva";
  // Muros curvos del fondo con costillas de luz.
  g.add(caja(11.6, 3.6, 0.28, metal(), [0, 1.8, -5.1], undefined, 0.12), caja(0.28, 2.6, 5.4, metal(), [-5.95, 1.3, -2.4], undefined, 0.12), caja(11.6, 0.12, 0.34, blanco(), [0, 3.62, -5.1]));
  for (let i = 0; i < 6; i++) g.add(caja(0.05, 3, 0.05, luz(i % 3 ? COL.celeste : COL.ambar, 1.9), [-5 + i * 2, 1.85, -4.93], undefined, 0.02));
  // Escritorio en L con tres pantallas.
  g.add(caja(5.2, 0.12, 1.35, mat(COL.madera, 0.55), [-0.6, 0.98, -3.6]), caja(1.35, 0.12, 2.6, mat(COL.madera, 0.55), [-3.85, 0.98, -2.6])); for (const x of [-2.8, 1.7]) g.add(caja(0.12, 0.95, 1.1, blanco(), [x, 0.48, -3.6])); g.add(caja(1.1, 0.95, 0.12, blanco(), [-3.85, 0.48, -1.5]));
  const ui = dibujo(1024, 512, (x, w, h) => { x.fillStyle = "#0b1533"; x.fillRect(0, 0, w, h); x.fillStyle = "#13224f"; x.fillRect(0, 0, 150, h); for (let i = 0; i < 7; i++) { x.fillStyle = i === 2 ? "#f2c46a" : "#35559f"; x.beginPath(); x.roundRect(22, 40 + i * 46, i % 2 ? 80 : 106, 16, 8); x.fill(); } const n: [number, number, string][] = [[230, 90, "#eef4ff"], [450, 90, "#42a5ff"], [450, 260, "#f2c46a"], [700, 180, "#42a5ff"], [700, 380, "#eef4ff"]]; x.strokeStyle = "#79c2ff"; x.lineWidth = 4; for (let i = 1; i < 5; i++) { const [ax, ay] = n[i - 1], [bx, by] = n[i]; x.beginPath(); x.moveTo(ax + 60, ay + 40); x.lineTo((ax + bx) / 2 + 60, ay + 40); x.lineTo((ax + bx) / 2 + 60, by + 40); x.lineTo(bx + 60, by + 40); x.stroke(); } for (const [a, b, c] of n) { x.fillStyle = c; x.beginPath(); x.roundRect(a, b, 150, 80, 14); x.fill(); x.fillStyle = "rgba(11,21,51,.55)"; x.fillRect(a + 18, b + 24, 90, 9); x.fillRect(a + 18, b + 46, 58, 9); } });
  const cod = dibujo(512, 512, (x) => { x.fillStyle = "#0a1230"; x.fillRect(0, 0, 512, 512); const c = ["#42a5ff", "#f2c46a", "#addaff", "#7d8db0", "#8fd3c0"]; for (let i = 0; i < 19; i++) { let k = 28 + (i % 5) * 22; for (let j = 0; j < 4; j++) { const w = 26 + ((i * 37 + j * 53) % 90); x.fillStyle = c[(i + j * 2) % 5]; x.beginPath(); x.roundRect(k, 24 + i * 25, w, 10, 5); x.fill(); k += w + 14; if (k > 440) break; } } });
  g.add(caja(2.7, 1.42, 0.1, metal2(), [-0.6, 1.98, -4.05]), cil(0.05, 0.05, 0.5, metal2(), [-0.6, 1.2, -4.1]), pantalla(2.56, 1.28, ui, [-0.6, 1.98, -3.99]), caja(1.24, 1.24, 0.08, metal2(), [1.55, 1.85, -3.8], [0, -0.42, 0]), pantalla(1.14, 1.14, cod, [1.533, 1.85, -3.755], [0, -0.42, 0]), caja(1.1, 0.8, 0.07, metal2(), [-2.75, 1.68, -3.8], [0, 0.45, 0]), pantalla(1.0, 0.7, cod, [-2.733, 1.68, -3.76], [0, 0.45, 0]));
  g.add(caja(1.25, 0.05, 0.42, blanco(), [-0.6, 1.07, -3.2]), caja(0.17, 0.05, 0.26, blanco(), [0.35, 1.07, -3.2]), cil(0.1, 0.085, 0.2, mat(COL.ambar, 0.5), [1.05, 1.14, -3.25]), caja(0.7, 0.03, 0.5, metal2(), [-3.85, 1.06, -2.3], [0, 0.3, 0]), poner(pantalla(0.62, 0.42, ui), [-3.85, 1.08, -2.3], [-Math.PI / 2, 0, 0.3]));
  // Silla
  g.add(caja(0.8, 0.13, 0.75, metal2(), [-0.6, 0.62, -2.35]), caja(0.76, 0.95, 0.13, metal2(), [-0.6, 1.16, -1.98], [0.12, 0, 0]), cil(0.05, 0.05, 0.5, mat(COL.gris, 0.4, 0.5), [-0.6, 0.35, -2.35]), caja(0.07, 0.6, 0.02, luz(COL.celeste, 1.6), [-0.6, 1.2, -1.9], [0.12, 0, 0])); for (let i = 0; i < 5; i++) g.add(caja(0.4, 0.05, 0.08, mat(COL.gris, 0.4, 0.5), [-0.6 + Math.cos(i * 1.257) * 0.2, 0.1, -2.35 + Math.sin(i * 1.257) * 0.2], [0, -i * 1.257, 0]));
  // Servidores
  for (let k = 0; k < 2; k++) { g.add(caja(1, 2.7, 0.9, metal2(), [3.6 + k * 1.2, 1.35, -4.3])); for (let i = 0; i < 8; i++) { g.add(caja(0.82, 0.2, 0.04, mat("#1f2f63", 0.4, 0.4), [3.6 + k * 1.2, 0.35 + i * 0.3, -3.85])); for (let j = 0; j < 4; j++) g.add(caja(0.05, 0.05, 0.03, luz([COL.celeste, COL.ambar, "#8fd3c0"][(i + j + k) % 3], 2.4), [3.32 + k * 1.2 + j * 0.13, 0.35 + i * 0.3, -3.82], undefined, 0.01)); } }
  // Estante y planta
  for (const y of [1.2, 2]) g.add(caja(0.45, 0.07, 2.2, mat(COL.madera, 0.6), [-5.6, y, -3.4])); const lib = ["#d5546a", "#42a5ff", "#f2c46a", "#eef3fb", "#2f8f6b", "#7a5bd0"]; for (let i = 0; i < 13; i++) g.add(caja(0.28, 0.34 + (i % 3) * 0.07, 0.1, mat(lib[i % 6], 0.7), [-5.62, (i < 7 ? 1.2 : 2) + 0.23, -4.3 + (i % 7) * 0.17], undefined, 0.015)); planta(g, -5.2, 3.8, 1.2); planta(g, 5.4, -1.2, 1);
  // Mesa holográfica: aquí se cazan los bugs.
  const reto = new T.Group(); reto.position.set(2.4, 0, 1.3); g.add(cil(1.35, 1.1, 0.75, metal(), [2.4, 0.38, 1.3], undefined, 48), aro(1.33, 0.04, luz(COL.celeste, 2.6), [2.4, 0.77, 1.3], [Math.PI / 2, 0, 0]), cil(1.22, 1.22, 0.04, mat("#0c2350", 0.2, 0.4), [2.4, 0.77, 1.3], undefined, 48));
  const suelto = new T.Group(); suelto.name = "suelto"; viva.add(suelto); const holo = new T.Group(); holo.position.set(2.4, 2.05, 1.3); const ico = new T.IcosahedronGeometry(0.85, 2); holo.add(new T.Points(ico, new T.PointsMaterial({ color: "#addaff", size: 0.055, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })), new T.LineSegments(new T.WireframeGeometry(new T.IcosahedronGeometry(0.85, 1)), new T.LineBasicMaterial({ color: COL.celeste, transparent: true, opacity: 0.4, blending: T.AdditiveBlending })), bola(0.2, luz(COL.ambar, 2.4)), brillo(COL.ambar, 1.6, 0.5)); suelto.add(holo);
  const cono = new T.Mesh(new T.CylinderGeometry(0.95, 1.15, 1.6, 40, 1, true), new T.MeshBasicMaterial({ color: COL.celeste, transparent: true, opacity: 0.09, blending: T.AdditiveBlending, side: T.DoubleSide, depthWrite: false })); cono.position.set(2.4, 1.6, 1.3); suelto.add(cono);
  // Herramientas reales, orbitando la mesa.
  const et = herr.map((h, i) => { const e = etiqueta(h, 0.36, i === 0 ? "#f2c46a" : undefined, i === 0 ? "#23180a" : undefined, i === 0 ? "#ffe3a8" : undefined); suelto.add(e); return e; });
  g.add(viva, reto); fundir(g);
  return { grupo: g, centro: new T.Vector3(), reto, tapas: [[-0.6, -3.4, 2.6], [2.4, 1.3, 1.45], [-4.4, -2.6, 1.2], [4.2, -4.2, 1.5]], anima: (t) => { holo.rotation.y = t * 0.35; holo.rotation.x = Math.sin(t * 0.3) * 0.2; holo.position.y = 2.05 + Math.sin(t * 1.1) * 0.06; et.forEach((e, i) => { const f = t * 0.22 + (i / et.length) * TAU; e.position.set(2.4 + Math.cos(f) * 2.05, 1.75 + Math.sin(t * 0.7 + i * 1.7) * 0.35 + (i % 2) * 0.5, 1.3 + Math.sin(f) * 2.05); }); } };
}

// ── Cancha de vóley bajo cúpula ──────────────────────────────────
function voley(): Zona {
  const piso = new T.MeshStandardMaterial({ roughness: 0.42, metalness: 0.05, map: dibujo(1024, 900, (x, w, h) => { x.fillStyle = "#16306f"; x.fillRect(0, 0, w, h); x.fillStyle = "#2a6fd0"; x.fillRect(110, 130, w - 220, h - 260); x.strokeStyle = "#eef4ff"; x.lineWidth = 11; x.strokeRect(110, 130, w - 220, h - 260); x.beginPath(); x.moveTo(w / 2, 130); x.lineTo(w / 2, h - 130); x.moveTo(w / 2 - 135, 130); x.lineTo(w / 2 - 135, h - 130); x.moveTo(w / 2 + 135, 130); x.lineTo(w / 2 + 135, h - 130); x.stroke(); }) });
  const g = base(COL.ambar, enMetros(piso, ANCHO - 0.5, FONDO - 0.5)), viva = new T.Group(); viva.name = "viva";
  const red = dibujo(512, 128, (x) => { x.clearRect(0, 0, 512, 128); x.strokeStyle = "rgba(238,244,255,.72)"; x.lineWidth = 2.5; for (let i = 0; i <= 32; i++) { x.beginPath(); x.moveTo(i * 16, 0); x.lineTo(i * 16, 128); x.stroke(); } for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(0, i * 16); x.lineTo(512, i * 16); x.stroke(); } x.fillStyle = "#fff"; x.fillRect(0, 0, 512, 12); x.fillRect(0, 118, 512, 10); });
  const r = new T.Mesh(new T.PlaneGeometry(8.2, 1.15), new T.MeshStandardMaterial({ map: red, transparent: true, side: T.DoubleSide, alphaTest: 0.2 })); r.position.set(0, 2.05, 0); r.rotation.y = Math.PI / 2; viva.add(r);
  for (const z of [-1, 1]) g.add(cil(0.085, 0.085, 2.75, mat("#2a6fd0", 0.4, 0.3), [0, 1.37, 4.2 * z]), cil(0.2, 0.24, 0.9, mat(COL.ambar, 0.6), [0, 0.45, 4.2 * z]), bola(0.12, mat(COL.ambar, 0.4), [0, 2.8, 4.2 * z]));
  // Focos con haz de luz
  for (const [x, z] of [[-5.6, -4.7], [5.6, -4.7]]) { g.add(cil(0.09, 0.12, 5.2, mat(COL.gris, 0.4, 0.5), [x, 2.6, z]), caja(1.3, 0.8, 0.2, metal2(), [x, 5.2, z], [0.45, x > 0 ? -0.5 : 0.5, 0])); for (let i = 0; i < 6; i++) { const o = new T.Object3D(); o.position.set(x, 5.2, z); o.rotation.set(0.45, x > 0 ? -0.5 : 0.5, 0); o.updateMatrix(); const p = new T.Vector3(-0.4 + (i % 3) * 0.4, i < 3 ? 0.18 : -0.18, 0.12).applyMatrix4(o.matrix); g.add(bola(0.13, luz("#ffe9bd", 3), [p.x, p.y, p.z])); } const haz = new T.Mesh(new T.CylinderGeometry(0.4, 2.7, 6.4, 32, 1, true), new T.MeshBasicMaterial({ color: "#ffe1a3", alphaMap: degradado(), transparent: true, opacity: 0.055, blending: T.AdditiveBlending, side: T.DoubleSide, depthWrite: false })); haz.position.set(x * 0.72, 2.7, z * 0.6); haz.rotation.set(-0.45, 0, x > 0 ? 0.42 : -0.42); viva.add(haz, brillo("#ffe1a3", 2.6, 0.5, [x, 5.2, z + 0.3])); }
  // Tribuna, banca, marcador y carrito de balones
  for (let i = 0; i < 3; i++) { g.add(caja(7, 0.36, 0.62, metal(), [0, 0.18 + i * 0.36, -4.55 - i * 0.35 + 0.35])); for (let j = 0; j < 9; j++) g.add(caja(0.5, 0.1, 0.34, mat(j % 2 ? COL.celeste : COL.ambar, 0.6), [-2.8 + j * 0.7, 0.42 + i * 0.36, -4.45 - i * 0.35 + 0.35])); }
  const marc = dibujo(640, 256, (x, w, h) => { x.fillStyle = "#0a1230"; x.fillRect(0, 0, w, h); x.fillStyle = "#f2c46a"; x.font = `700 128px ${fuente()}`; x.textAlign = "center"; x.fillText("20 : 27", w / 2, 150); x.fillStyle = "#79c2ff"; x.font = `600 34px ${fuente()}`; x.fillText("Año nuevo, set nuevo", w / 2, 214); });
  g.add(caja(3.5, 1.5, 0.16, metal2(), [0, 3.5, -5.2]), pantalla(3.3, 1.32, marc, [0, 3.5, -5.1]), cil(0.06, 0.06, 2.6, mat(COL.gris, 0.4, 0.5), [-1.3, 2.1, -5.2]), cil(0.06, 0.06, 2.6, mat(COL.gris, 0.4, 0.5), [1.3, 2.1, -5.2]));
  const bal = (x: number, y: number, z: number, s = 0.3) => { const b = balon(s); b.position.set(x, y, z); return b; };
  g.add(caja(1.3, 0.08, 0.85, mat(COL.gris, 0.4, 0.5), [4.9, 0.45, 3.9]), caja(1.3, 0.04, 0.04, luz(COL.ambar, 1.5), [4.9, 0.95, 4.32])); for (const [x, z] of [[-0.55, -0.35], [0.55, -0.35], [-0.55, 0.35], [0.55, 0.35]]) g.add(cil(0.03, 0.03, 0.95, mat(COL.gris, 0.4, 0.5), [4.9 + x, 0.48, 3.9 + z]));
  g.add(bal(4.6, 0.78, 3.75), bal(5.2, 0.78, 3.75), bal(4.9, 0.78, 4.1), bal(4.9, 1.2, 3.9)); planta(g, -5.4, 4.2, 1.1, true);
  // Media cúpula de energía
  const cup = new T.LineSegments(new T.WireframeGeometry(new T.IcosahedronGeometry(7.6, 2)), new T.LineBasicMaterial({ color: COL.celeste, transparent: true, opacity: 0.055, blending: T.AdditiveBlending, depthWrite: false })); const pos = cup.geometry.attributes.position; for (let i = 0; i < pos.count; i++) if (pos.getY(i) < 0) pos.setY(i, 0); cup.scale.set(1, 0.86, 0.9); viva.add(cup);
  const vivo = balon(0.34); vivo.name = "suelto"; viva.add(vivo); const reto = new T.Group(); reto.position.set(-2.6, 0, 1.2); g.add(viva, reto); fundir(g);
  return { grupo: g, centro: new T.Vector3(), reto, tapas: [[0, -4.6, 3.4], [4.9, 3.9, 0.9], [0, 4.2, 0.4], [0, -2.2, 0.35], [0, 0, 0.35], [0, 2.2, 0.35]], anima: (t) => { const f = (t * 0.42) % 2, k = f < 1 ? f : 2 - f; vivo.position.set(-3.4 + k * 6.8, 1.1 + Math.sin(k * Math.PI) * 2.9, Math.sin(t * 0.5) * 1.6); vivo.rotation.set(t * 3, t * 2, 0); cup.rotation.y = t * 0.02; } };
}
export function balon(r: number) {
  const g = new T.Mesh(new T.SphereGeometry(r, 36, 26), balon.m ??= new T.MeshStandardMaterial({ roughness: 0.5, map: dibujo(768, 384, (x, w, h) => { const c = ["#223f85", "#f2c46a", "#f3f6fb"]; for (let b = 0; b < 6; b++) for (let i = 0; i < 3; i++) { x.fillStyle = c[(b + i) % 3]; if (b % 2) x.fillRect((b * w) / 6, (i * h) / 3, w / 6, h / 3); else x.fillRect(((b * 3 + i) * w) / 18, 0, w / 18, h); } x.strokeStyle = "rgba(10,20,50,.6)"; x.lineWidth = 4; for (let b = 0; b < 6; b++) { x.beginPath(); x.moveTo((b * w) / 6, 0); x.lineTo((b * w) / 6, h); x.stroke(); } }) })); g.castShadow = true; return g;
}
balon.m = undefined as T.MeshStandardMaterial | undefined;

// ── La casa ──────────────────────────────────────────────────────
function casa(): Zona {
  const piso = new T.MeshStandardMaterial({ roughness: 0.6, map: dibujo(1024, 1024, (x) => { const c = ["#8d5f3b", "#9a6a43", "#a3734b", "#85582f"]; for (let i = 0; i < 16; i++) for (let j = 0; j < 5; j++) { x.fillStyle = c[(i * 3 + j * 5) % 4]; x.fillRect(j * 256 - (i % 2) * 128, i * 64, 254, 62); } }) });
  const g = base("#ffb86b", enMetros(piso, ANCHO, FONDO)), viva = new T.Group(); viva.name = "viva";
  const pared = mat("#26397a", 0.8), par2 = mat("#1c2c63", 0.8);
  g.add(caja(3.1, 3.7, 0.26, pared, [-4.35, 1.85, -5.1]), caja(3.1, 3.7, 0.26, pared, [4.35, 1.85, -5.1]), caja(5.7, 0.95, 0.26, pared, [0, 0.47, -5.1]), caja(5.7, 0.6, 0.26, pared, [0, 3.4, -5.1]), caja(0.26, 2.9, 6, par2, [5.95, 1.45, -2.1]), caja(11.9, 0.14, 0.4, blanco(), [0, 3.75, -5.1]), caja(0.4, 0.14, 6.2, blanco(), [5.95, 2.95, -2.1]));
  // Ventanal con Lima de noche
  const lima = dibujo(1024, 400, (x, w, h) => { const c = x.createLinearGradient(0, 0, 0, h); c.addColorStop(0, "#0b1533"); c.addColorStop(0.62, "#2c4fa3"); c.addColorStop(0.63, "#13224f"); c.addColorStop(1, "#0b1533"); x.fillStyle = c; x.fillRect(0, 0, w, h); x.fillStyle = "#0e1a40"; x.beginPath(); x.moveTo(0, 250); for (let i = 0; i <= 32; i++) x.lineTo(i * 32, 232 - Math.sin(i * 0.7) * 14 - (i > 14 ? (i - 14) * 3 : 0)); x.lineTo(w, 300); x.lineTo(0, 300); x.fill(); for (let i = 0; i < 26; i++) { const a = 24 + ((i * 47) % 30), b = 40 + ((i * 71) % 90), k = 380 + i * 25; x.fillStyle = "#101d47"; x.fillRect(k, 250 - b, a, b + 20); for (let j = 0; j < 14; j++) { x.fillStyle = (i * j) % 3 ? "#f2c46a" : "#addaff"; if ((i + j * 3) % 4) x.fillRect(k + 4 + (j % 3) * 8, 254 - b + Math.floor(j / 3) * 14, 4, 6); } } for (let i = 0; i < 90; i++) { x.fillStyle = i % 4 ? "#f2c46a" : "#fff"; x.globalAlpha = 0.5 + (i % 5) * 0.1; x.beginPath(); x.arc(20 + i * 11.2, 262 + Math.sin(i * 0.12) * 20 + (i % 3) * 5, 2.6, 0, TAU); x.fill(); } x.globalAlpha = 0.28; for (let i = 0; i < 40; i++) { x.fillStyle = "#f2c46a"; x.fillRect((i * 83) % w, 300 + (i * 29) % 80, 26, 2); } });
  g.add(pantalla(5.6, 2.15, lima, [0, 2.02, -5.16], undefined, 1.05)); for (const x of [-2.8, -0.93, 0.93, 2.8]) g.add(caja(0.09, 2.2, 0.16, blanco(), [x, 2.02, -5.02])); g.add(caja(5.7, 0.09, 0.3, blanco(), [0, 0.96, -4.98]));
  // Alfombra, sofá en L, cojines y mesa
  g.add(losa(6, 4.4, 0.7, 0.05, mat("#d9c7a6", 0.95), 0.07), losa(5.2, 3.6, 0.6, 0.05, mat("#f6ead2", 0.95), 0.082));
  const s1 = mat("#3f66bd", 0.85), s2 = mat("#355aa9", 0.85); g.add(caja(4.4, 0.5, 1.25, s1, [-0.3, 0.42, -2.6], undefined, 0.2), caja(4.4, 0.95, 0.42, s2, [-0.3, 0.86, -3.15], undefined, 0.18), caja(0.42, 0.78, 1.35, s2, [-2.6, 0.62, -2.6], undefined, 0.18), caja(1.25, 0.5, 2.1, s1, [2.05, 0.42, -1.5], undefined, 0.2), caja(0.42, 0.95, 3.3, s2, [2.7, 0.86, -2.05], undefined, 0.18)); [["#f2c46a", -1.8, 0.2], ["#d5546a", -1.1, -0.2], ["#eef3fb", 0.9, 0.15]].forEach(([c, x, r]) => g.add(caja(0.58, 0.55, 0.2, mat(c as string, 0.9), [x as number, 0.95, -2.75], [-0.25, 0, r as number], 0.1)));
  const reto = new T.Group(); reto.position.set(-0.3, 0.62, 0.1); g.add(cil(1.05, 1.05, 0.12, mat(COL.madera, 0.5), [-0.3, 0.56, 0.1], undefined, 48), cil(0.12, 0.4, 0.5, metal2(), [-0.3, 0.27, 0.1])); // mesa de las 12 uvas
  g.add(cil(0.42, 0.24, 0.17, blanco(), [-0.3, 0.71, 0.1])); for (let i = 0; i < 12; i++) { const f = i * 2.4, r = 0.09 + (i % 3) * 0.09; g.add(bola(0.085, mat(i % 2 ? "#8fc65a" : "#a7d86c", 0.3), [-0.3 + Math.cos(f) * r, 0.84 + (i < 4 ? 0.09 : 0), 0.1 + Math.sin(f) * r])); } for (const x of [-0.95, 0.3]) g.add(cil(0.09, 0.05, 0.22, mat("#ffe3a8", 0.15, 0.2), [x, 0.85, 0.35]), cil(0.015, 0.015, 0.16, blanco(), [x, 0.68, 0.35]), cil(0.08, 0.08, 0.02, blanco(), [x, 0.63, 0.35]));
  // Lámpara de arco, consola, cuadros y televisor
  g.add(cil(0.3, 0.34, 0.08, metal2(), [-3.7, 0.12, -3.6]), tubo([[-3.7, 0.1, -3.6], [-3.75, 2.2, -3.6], [-3.1, 3.05, -3.3], [-2.1, 2.75, -2.9]], 0.035, mat(COL.ambar, 0.3, 0.6), false, true), poner(new T.Mesh(new T.SphereGeometry(0.36, 28, 16, 0, TAU, 0, Math.PI / 2), mat("#f6ead2", 0.8)), [-2.1, 2.5, -2.9]), bola(0.17, luz("#ffdf9e", 3), [-2.1, 2.5, -2.9])); viva.add(brillo("#ffd38a", 3.4, 0.45, [-2.1, 2.4, -2.9]));
  g.add(caja(0.6, 0.62, 3, mat(COL.madera, 0.6), [5.45, 0.4, -1.6]), caja(0.1, 1.15, 2, metal2(), [5.72, 1.72, -1.6])); const tv = dibujo(512, 288, (x, w, h) => { const c = x.createLinearGradient(0, 0, w, h); c.addColorStop(0, "#1b316a"); c.addColorStop(1, "#0b1533"); x.fillStyle = c; x.fillRect(0, 0, w, h); x.fillStyle = "#f2c46a"; x.font = `700 92px ${fuente()}`; x.textAlign = "center"; x.fillText("2027", w / 2, 168); for (let i = 0; i < 44; i++) { x.fillStyle = i % 2 ? "#42a5ff" : "#f2c46a"; const f = i * 0.8, r = 105 + (i % 4) * 16; x.beginPath(); x.arc(w / 2 + Math.cos(f) * r * 1.6, h / 2 + Math.sin(f) * r, 3, 0, TAU); x.fill(); } }); g.add(pantalla(1.86, 1.04, tv, [5.66, 1.72, -1.6], [0, -Math.PI / 2, 0]));
  const cuadro = (x: number, y: number, w: number, h: number, c: string, d: string) => { g.add(caja(w, h, 0.07, blanco(), [x, y, -4.93]), caja(w - 0.14, h - 0.14, 0.03, mat(c, 0.8), [x, y, -4.89]), bola(Math.min(w, h) * 0.2, mat(d, 0.8), [x, y - 0.02, -4.88], [1, 1, 0.12])); }; cuadro(-4.7, 2.5, 0.95, 0.75, "#42a5ff", "#f2c46a"); cuadro(-3.6, 2.35, 0.65, 0.9, "#f2c46a", "#223f85"); cuadro(-4.55, 1.55, 0.75, 0.75, "#d5546a", "#f6ead2"); cuadro(4.2, 2.35, 1.1, 0.8, "#2f8f6b", "#eef3fb");
  // Guirnalda de luces y plantas con flores amarillas (tradición peruana)
  for (let k = 0; k < 2; k++) { const p: [number, number, number][] = []; for (let i = 0; i <= 12; i++) { const u = i / 12; p.push(k ? [5.8, 3.4 - Math.sin(u * Math.PI) * 0.55, -4.9 + u * 6] : [-5.8 + u * 11.6, 3.95 - Math.abs(Math.sin(u * Math.PI * 2)) * 0.5, -4.7]); } g.add(tubo(p, 0.014, metal2(), false, true)); p.forEach(([a, b, c], i) => g.add(bola(0.085, luz(i % 3 ? "#ffd98a" : "#ffb86b", 2.6), [a, b - 0.08, c]))); }
  planta(g, -5.2, -4, 1.5, true); planta(g, -5.3, 3.9, 1.25, true); planta(g, 5.1, 3.6, 1.35, true); planta(g, 5.2, 1.0, 0.9);
  g.add(viva, reto); fundir(g); return { grupo: g, centro: new T.Vector3(), reto, tapas: [[-0.3, -2.8, 2.5], [2.3, -1.6, 1.2], [-0.3, 0.1, 1.25], [5.4, -1.6, 1.5], [-3.7, -3.6, 0.5]], anima: () => {} };
}

// ── Mirador espacial ─────────────────────────────────────────────
function mirador(): Zona {
  const g = base("#a78bfa", enMetros(pisoTecno("#c9b8ff"), ANCHO, FONDO)), viva = new T.Group(); viva.name = "viva"; const oro = mat("#e0a94a", 0.28, 0.75);
  g.add(cil(4.3, 4.5, 0.22, metal(), [0, 0.15, -0.3], undefined, 64), aro(4.36, 0.04, luz("#a78bfa", 2.4), [0, 0.27, -0.3], [Math.PI / 2, 0, 0]), cil(3.9, 3.9, 0.05, mat("#0c1536", 0.25, 0.4), [0, 0.27, -0.3], undefined, 64)); for (const r of [1.5, 2.7]) g.add(aro(r, 0.018, luz(COL.ambar, 1.6), [0, 0.3, -0.3], [Math.PI / 2, 0, 0])); for (let i = 0; i < 12; i++) { const f = (i / 12) * TAU; g.add(caja(0.05, 0.03, i % 3 ? 0.25 : 0.55, luz(i % 3 ? COL.celeste : COL.ambar, 1.7), [Math.sin(f) * 3.4, 0.3, -0.3 + Math.cos(f) * 3.4], [0, f, 0], 0.01)); }
  // Costillas de la cúpula abierta
  for (let i = 0; i < 5; i++) { const f = -1.05 + i * 0.525; const p: [number, number, number][] = []; for (let j = 0; j <= 8; j++) { const u = (j / 8) * 1.18; p.push([Math.sin(f) * Math.cos(u) * 5.6, 0.1 + Math.sin(u) * 5.2, -0.3 - Math.cos(f) * Math.cos(u) * 5.2]); } g.add(tubo(p, 0.085, metal(), false, true), tubo(p.map(([a, b, c]) => [a * 0.983, b, c * 0.983]), 0.022, luz("#a78bfa", 2.1), false, true)); }
  // Telescopio
  g.add(cil(0.12, 0.42, 1.2, metal2(), [1.9, 0.85, -1.6]), aro(0.3, 0.05, oro, [1.9, 1.55, -1.6])); const tel = new T.Group(); tel.position.set(1.9, 1.6, -1.6); tel.rotation.set(-0.72, 0.35, 0); tel.add(cil(0.3, 0.24, 1.9, blanco(), [0, 0, -0.5], [Math.PI / 2, 0, 0]), cil(0.35, 0.33, 0.3, oro, [0, 0, -1.4], [Math.PI / 2, 0, 0]), cil(0.14, 0.14, 0.6, metal2(), [0, 0, 0.65], [Math.PI / 2, 0, 0]), cil(0.3, 0.3, 0.02, luz(COL.celeste, 1.3), [0, 0, -1.56], [Math.PI / 2, 0, 0])); g.add(tel);
  // Astrolabio y banca
  const astro = new T.Group(); astro.position.set(-2, 1.65, -1.9); g.add(cil(0.1, 0.36, 0.9, metal2(), [-2, 0.7, -1.9])); [0.82, 0.68, 0.54].forEach((r) => astro.add(aro(r, 0.028, oro))); astro.add(bola(0.17, luz(COL.ambar, 2.6)), brillo(COL.ambar, 1.5, 0.45)); viva.add(astro);
  g.add(caja(2.4, 0.16, 0.7, mat(COL.madera, 0.6), [-0.2, 0.72, 2.3]), caja(0.14, 0.45, 0.6, metal2(), [-1.2, 0.45, 2.3]), caja(0.14, 0.45, 0.6, metal2(), [0.8, 0.45, 2.3])); planta(g, 5.3, 4, 1); planta(g, -5.4, -3.6, 1.1);
  // Planetas propios
  const suelto = new T.Group(); suelto.name = "suelto"; viva.add(suelto); const pl: [T.Object3D, number, number, number, number][] = []; const planeta = (r: number, c: string, d: number, y: number, v: number, anillo?: string) => { const p = new T.Group(); p.add(poner(new T.Mesh(new T.SphereGeometry(r, 32, 24), mat(c, 0.7)), [0, 0, 0])); if (anillo) { p.add(poner(new T.Mesh(new T.RingGeometry(r * 1.35, r * 1.95, 64), new T.MeshBasicMaterial({ color: anillo, transparent: true, opacity: 0.6, side: T.DoubleSide })), [0, 0, 0], [1.25, 0.3, 0])); } suelto.add(p); pl.push([p, d, y, v, r]); }; planeta(0.52, "#d98f5c", 3.6, 4.3, 0.16, "#f2c46a"); planeta(0.27, "#42a5ff", 2.5, 3.5, 0.3); planeta(0.2, "#a78bfa", 4.6, 3.1, 0.22); planeta(0.14, "#eef3fb", 1.7, 4.5, 0.5);
  const reto = new T.Group(); reto.position.set(0, 9.4, -5.4); g.add(viva, reto); fundir(g);
  return { grupo: g, centro: new T.Vector3(), reto, tapas: [[1.9, -1.6, 0.8], [-2, -1.9, 0.8], [-0.2, 2.3, 1.2]], anima: (t) => { astro.children.forEach((o, i) => { if (i < 3) o.rotation.set(t * 0.3 * (i + 1) * 0.5, t * 0.4 * (i % 2 ? -1 : 1), 0); }); for (const [p, d, y, v] of pl) { p.position.set(Math.cos(t * v + d) * d, y + Math.sin(t * 0.6 + d) * 0.15, -0.3 + Math.sin(t * v + d) * d); p.rotation.y = t * 0.4; } } };
}

export function crearZona(m: Mundo, herramientas: string[]): Zona {
  const z = { taller: () => taller(herramientas), voley, azotea: casa, observatorio: mirador }[m](), [x, y] = LUGAR[m]; z.grupo.position.set(x, 0, y); z.centro.set(x, 0, y); return z;
}

/** Plaza central: pedestal, pasarelas hacia cada zona y el letrero 2027. */
export function crearPlaza() {
  const g = new T.Group(), viva = new T.Group(); viva.name = "viva"; const piso = enMetros(pisoTecno("#f2c46a"), 13, 13);
  g.add(cil(6.4, 6.1, 0.55, metal(), [0, -0.28, 0], undefined, 72), cil(6.1, 6.1, 0.06, mat("#132250", 0.35, 0.3), [0, 0.02, 0], undefined, 72), cil(5.2, 4, 0.9, metal2(), [0, -0.95, 0], undefined, 64), cil(3.4, 1.6, 1.3, metal(), [0, -2, 0], undefined, 48), cil(1.2, 1.2, 0.1, luz(COL.celeste, 3), [0, -2.7, 0]), aro(6.42, 0.05, luz(COL.celeste, 2.6), [0, -0.22, 0], [Math.PI / 2, 0, 0])); void piso;
  for (const r of [3.1, 4.4, 5.6]) g.add(aro(r, 0.022, luz(r === 4.4 ? COL.ambar : COL.celeste, 1.7), [0, 0.06, 0], [Math.PI / 2, 0, 0])); for (let i = 0; i < 48; i++) { const f = (i / 48) * TAU; g.add(cil(0.035, 0.035, 0.02, luz(i % 4 ? COL.celeste : COL.ambar, 2), [Math.cos(f) * 5, 0.06, Math.sin(f) * 5], undefined, 8)); }
  g.add(cil(1.75, 2, 0.34, metal(), [0, 0.17, 0], undefined, 64), cil(1.55, 1.55, 0.08, mat("#0c2350", 0.25, 0.4), [0, 0.36, 0], undefined, 64), aro(1.72, 0.045, luz(COL.ambar, 2.8), [0, 0.35, 0], [Math.PI / 2, 0, 0]));
  for (const [x, z] of Object.values(LUGAR)) { // pasarela
    const a = Math.atan2(x, z), l = Math.hypot(x, z), d0 = 6, d1 = l - 6.4, m = (d0 + d1) / 2, p = new T.Group(); p.rotation.y = a; const w = 2.5, largo = d1 - d0 + 1.4;
    p.add(caja(w, 0.22, largo, metal(), [0, -0.14, m]), caja(w - 0.5, 0.05, largo, mat("#132250", 0.35, 0.3), [0, 0, m])); for (const s of [-1, 1]) { p.add(caja(0.06, 0.06, largo, luz(COL.celeste, 2.2), [s * (w / 2 - 0.1), 0.03, m], undefined, 0.02)); for (let i = 0; i < 4; i++) p.add(caja(0.09, 0.55, 0.09, blanco(), [s * (w / 2), 0.22, d0 + 0.4 + i * ((largo - 1.6) / 3)]), bola(0.07, luz(COL.ambar, 2.4), [s * (w / 2), 0.56, d0 + 0.4 + i * ((largo - 1.6) / 3)])); } for (let i = 0; i < 3; i++) for (const s of [-1, 1]) p.add(caja(0.42, 0.02, 0.09, luz(COL.ambar, 1.5), [s * 0.17, 0.04, m - 0.8 + i * 0.8], [0, s * 0.7, 0], 0.01)); g.add(p);
  }
  // 2027 en neón (aparte: en celular se oculta en la portada)
  const le = new T.Group(); le.name = "letrero";
  const nz = -5.3, ny = 4.55, n = luz(COL.ambar, 1.7), d = (p: [number, number][], x: number, curva = true) => le.add(tubo(p.map(([a, b]) => [x + a, ny + b, nz]), 0.075, n, false, curva)); const dos: [number, number][] = [[-0.5, 0.62], [-0.38, 0.96], [0, 1.1], [0.38, 0.95], [0.5, 0.6], [0.32, 0.22], [-0.05, -0.25], [-0.5, -0.8]]; for (const x of [-2.1, 0.75]) { d(dos, x); d([[-0.5, -0.8], [0.52, -0.8]], x, false); } le.add(poner(aro(0.52, 0.075, n), [-0.68, ny + 0.15, nz], [0, 0, 0], [1, 1.82, 1])); d([[-0.5, 1.08], [0.52, 1.08], [-0.15, -0.8]], 2.12, false);
  for (const x of [-2.9, 2.9]) le.add(cil(0.07, 0.1, 5.8, metal2(), [x, 2.9, nz - 0.1])); le.add(caja(6, 0.12, 0.16, metal2(), [0, 3.47, nz - 0.1]), caja(6, 0.12, 0.16, metal2(), [0, 5.87, nz - 0.1])); le.add(brillo(COL.ambar, 7, 0.06, [0, 4.6, nz - 0.4]));
  fundir(le); g.add(le);
  g.add(viva); return fundir(g);
}
