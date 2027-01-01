import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const COL = { noche: "#050a1c", casco: "#16224a", casco2: "#0f1938", borde: "#2c4fa3", celeste: "#42a5ff", claro: "#addaff", ambar: "#f2c46a", papel: "#fdf6e6", blanco: "#eef3fb", gris: "#7d8db0", madera: "#a9744a", verde: "#2f8f6b" };
export const TAU = Math.PI * 2;
type V = [number, number, number];
const mats = new Map<string, T.MeshStandardMaterial>();
/** Material compartido. `e` = cuánta luz propia emite (lo que pasa de 1 brilla con el resplandor). */
export function mat(color: string, r = 0.55, m = 0, e = 0) {
  const k = `${color}|${r}|${m}|${e}`; let x = mats.get(k);
  if (!x) { x = new T.MeshStandardMaterial({ color: e ? "#000000" : color, roughness: r, metalness: m }); if (e) { x.emissive.set(color); x.emissiveIntensity = e; } mats.set(k, x); }
  return x;
}
export const luz = (color: string, e = 2.2) => mat(color, 0.4, 0, e);

export function poner<O extends T.Object3D>(o: O, p: V = [0, 0, 0], r: V = [0, 0, 0], s: V | number = 1) { o.position.set(...p); o.rotation.set(...r); if (typeof s === "number") o.scale.setScalar(s); else o.scale.set(...s); return o; }
const geos = new Map<string, T.BufferGeometry>();
export const geo = (k: string, f: () => T.BufferGeometry) => { let g = geos.get(k); if (!g) geos.set(k, (g = f())); return g; };
export const caja = (w: number, h: number, d: number, m: T.Material, p?: V, r?: V, radio = 0.06) => poner(new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(radio, w / 2.01, h / 2.01, d / 2.01)), m), p, r);
export const cil = (r1: number, r2: number, h: number, m: T.Material, p?: V, r?: V, seg = 32) => poner(new T.Mesh(new T.CylinderGeometry(r1, r2, h, seg), m), p, r);
/** Los avatares que flotan lejos usan esferas con menos caras. */
export const detalle = { fino: true };
export const bola = (radio: number, m: T.Material, p?: V, s?: V) => { const o = new T.Mesh(detalle.fino ? geo("bola", () => new T.SphereGeometry(1, 26, 18)) : geo("bolaS", () => new T.SphereGeometry(1, 14, 10)), m); o.position.set(...(p ?? [0, 0, 0])); o.scale.set(...(s ?? [1, 1, 1])).multiplyScalar(radio); return o; };
export const aro = (radio: number, grosor: number, m: T.Material, p?: V, r?: V, arco = TAU) => poner(new T.Mesh(new T.TorusGeometry(radio, grosor, 10, 72, arco), m), p, r);
/** Tubo recto entre varios puntos: neones, cables y barandas. */
export function tubo(pts: V[], grosor: number, m: T.Material, cerrado = false, curva = false) {
  const v = pts.map((p) => new T.Vector3(...p)); let c: T.Curve<T.Vector3>;
  if (curva) c = new T.CatmullRomCurve3(v, cerrado);
  else { const cp = new T.CurvePath<T.Vector3>(); for (let i = 0; i < v.length - (cerrado ? 0 : 1); i++) cp.add(new T.LineCurve3(v[i], v[(i + 1) % v.length])); c = cp; }
  return new T.Mesh(new T.TubeGeometry(c, curva ? v.length * 12 : v.length * 10, grosor, 7, false), m);
}
/** Contorno rectangular con esquinas redondeadas, acostado en el suelo. */
export function contorno(w: number, d: number, radio: number, y: number, grosor: number, m: T.Material) {
  const p: V[] = []; for (const [cx, cz, a] of [[w / 2 - radio, d / 2 - radio, 0], [-w / 2 + radio, d / 2 - radio, 1], [-w / 2 + radio, -d / 2 + radio, 2], [w / 2 - radio, -d / 2 + radio, 3]]) for (let i = 0; i <= 5; i++) { const t = ((a + i / 5) * Math.PI) / 2; p.push([cx + Math.cos(t) * radio, y, cz + Math.sin(t) * radio]); }
  return tubo(p, grosor, m, true);
}
export function losa(w: number, d: number, radio: number, alto: number, m: T.Material, y = 0) {
  const s = new T.Shape(), x = w / 2, z = d / 2; s.moveTo(-x + radio, -z); s.lineTo(x - radio, -z); s.quadraticCurveTo(x, -z, x, -z + radio); s.lineTo(x, z - radio); s.quadraticCurveTo(x, z, x - radio, z); s.lineTo(-x + radio, z); s.quadraticCurveTo(-x, z, -x, z - radio); s.lineTo(-x, -z + radio); s.quadraticCurveTo(-x, -z, -x + radio, -z);
  const g = new T.ExtrudeGeometry(s, { depth: alto - 0.12, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 10 }); g.rotateX(Math.PI / 2); g.translate(0, -0.06, 0); return poner(new T.Mesh(g, m), [0, y, 0]);
}
/** Textura dibujada en un lienzo. */
export function dibujo(w: number, h: number, f: (x: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d")!, w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function pantalla(w: number, h: number, t: T.Texture, p?: V, r?: V, brillo = 1.15) {
  return poner(new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, color: new T.Color(brillo, brillo, brillo), toneMapped: false })), p, r);
}
export const fuente = () => getComputedStyle(document.body).fontFamily;
export function etiqueta(texto: string, alto = 0.42, fondo = "rgba(15,25,56,.94)", tinta = "#eef4ff", borde = "#42a5ff") {
  const m = document.createElement("canvas").getContext("2d")!; m.font = `600 44px ${fuente()}`; const w = Math.ceil(m.measureText(texto).width) + 64;
  const t = dibujo(w, 88, (x) => { x.font = m.font; x.beginPath(); x.roundRect(3, 3, w - 6, 82, 22); x.fillStyle = fondo; x.fill(); x.strokeStyle = borde; x.lineWidth = 4; x.stroke(); x.fillStyle = tinta; x.textBaseline = "middle"; x.textAlign = "center"; x.fillText(texto, w / 2, 47); });
  const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); s.scale.set((alto * w) / 88, alto, 1); return s;
}
let halo: T.Texture;
export const texHalo = () => (halo ??= dibujo(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.22, "rgba(255,255,255,.42)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }));
export function brillo(color: string, tam: number, op = 0.6, p?: V) { const s = new T.Sprite(new T.SpriteMaterial({ map: texHalo(), color, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); s.scale.setScalar(tam); if (p) s.position.set(...p); return s; }

/** Une todo lo quieto de un grupo en una malla por material: menos trabajo para el celular. Lo que tenga nombre se respeta. */
export function fundir(g: T.Group, sombras = true) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), por = new Map<T.Material, T.BufferGeometry[]>(), quitar: T.Object3D[] = [];
  const ver = (o: T.Object3D) => {
    if (o !== g && o.name) return;
    if (o instanceof T.Mesh && !(o.material instanceof Array) && !(o.material as T.Material).transparent) {
      let q = (o.geometry as T.BufferGeometry).clone(); if (q.index) q = q.toNonIndexed(); for (const k of Object.keys(q.attributes)) if (!["position", "normal", "uv"].includes(k)) q.deleteAttribute(k);
      if (!q.attributes.uv) q.setAttribute("uv", new T.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2));
      q.applyMatrix4(inv.clone().multiply(o.matrixWorld)); if (o.matrixWorld.determinant() < 0) { const p = q.attributes.position, n = q.attributes.normal; for (let i = 0; i < p.count; i += 3) for (const a of [p, n]) for (let c = 0; c < a.itemSize; c++) { const t = a.getComponent(i + 1, c); a.setComponent(i + 1, c, a.getComponent(i + 2, c)); a.setComponent(i + 2, c, t); } }
      const l = por.get(o.material) ?? []; l.push(q); por.set(o.material, l); quitar.push(o);
    }
    o.children.forEach(ver);
  };
  ver(g); quitar.forEach((o) => { if (o.children.length === 0) o.parent?.remove(o); });
  for (const [m, l] of por) { const u = mergeGeometries(l); if (!u) continue; const me = new T.Mesh(u, m), emite = (m as T.MeshStandardMaterial).emissiveIntensity > 1.2 && (m as T.MeshStandardMaterial).emissive?.getHex(); me.receiveShadow = sombras; me.castShadow = sombras && !emite && !(m instanceof T.MeshBasicMaterial); g.add(me); l.forEach((x) => x.dispose()); }
  return g;
}
const matVinilo = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.52, metalness: 0 });
/** Igual, pero pasa el color de cada pieza a los vértices: un avatar completo cuesta un solo dibujo por parte móvil. */
export function fundirColor(g: T.Object3D) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), l: T.BufferGeometry[] = [], quitar: T.Object3D[] = [];
  g.traverse((o) => { if (!(o instanceof T.Mesh)) return; let q = (o.geometry as T.BufferGeometry).clone(); if (q.index) q = q.toNonIndexed(); q.deleteAttribute("uv"); q.applyMatrix4(inv.clone().multiply(o.matrixWorld)); const n = q.attributes.position.count, c = (o.material as T.MeshStandardMaterial).color, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); q.setAttribute("color", new T.BufferAttribute(a, 3)); l.push(q); quitar.push(o); });
  quitar.forEach((o) => o.parent?.remove(o)); if (l.length) { const m = new T.Mesh(mergeGeometries(l)!, matVinilo); m.castShadow = true; g.add(m); l.forEach((x) => x.dispose()); }
  return g;
}
export const suave = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 4);
export const entreSuave = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (t * 6 - 15) + 10); };
