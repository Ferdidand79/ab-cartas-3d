import * as T from "three";
import { bola, detalle, fundirColor, geo, mat as matBase, poner, TAU } from "./estacion/base.ts";
import { ACCESORIOS, BARBAS, COLORES_PELO, COMPANEROS, CUERPOS, GESTOS, PELOS, PIELES, PRENDAS, ROPAS, SILUETAS, type Avatar } from "./tipos.ts";

// Muñeco de vinilo con partes móviles: cabeza, brazos y piernas. Sirve sentado (sobre su carta) o de pie (caminando).
type V = [number, number, number];
const mat = (c: string) => matBase(c, 0.52);
const S = (c: string, p: V, s: V, r: V = [0, 0, 0]) => { const o = bola(1, mat(c), p, s); o.rotation.set(...r); return o; };
const M = (k: string, f: () => T.BufferGeometry, c: string, p: V, s: V | number = 1, r: V = [0, 0, 0]) => poner(new T.Mesh(geo(k, f), mat(c)), p, r, s);
const casco = (t: number) => () => new T.SphereGeometry(1, 32, 22, 0, TAU, 0, t);
const capsula = (r: number, l: number) => () => new T.CapsuleGeometry(r, l, 6, 14);
const toro = (r: number, t: number, a = TAU) => () => new T.TorusGeometry(r, t, 9, 30, a);
const tono = (c: string, f: number) => "#" + new T.Color(c).multiplyScalar(f).getHexString();
const rubor = (c: string) => "#" + new T.Color(c).lerp(new T.Color("#d8605a"), 0.26).getHexString();
const TINTA = "#17151c", AMBAR = "#f2c46a", CELESTE = "#42a5ff", CREMA = "#f6ead2";

export interface Muneco extends T.Group { userData: { cabeza: T.Group; brazos: T.Group[]; piernas: T.Group[]; torso: T.Group; companero?: T.Group } }

export function crearAvatar(a: Avatar, pose: "sentado" | "pie" = "sentado"): Muneco {
  detalle.fino = pose === "pie";
  const g = new T.Group() as Muneco, torso = new T.Group(), cabeza = new T.Group(), brazos = [new T.Group(), new T.Group()], piernas = [new T.Group(), new T.Group()];
  const piel = PIELES[a.piel] ?? PIELES[1], pelo = COLORES_PELO[a.colorPelo] ?? COLORES_PELO[0], ropa = ROPAS[a.ropa] ?? ROPAS[0], cuerpo = CUERPOS[a.cuerpo ?? 0], sil = SILUETAS[a.silueta ?? 0], prenda = PRENDAS[a.prenda ?? 0], barba = BARBAS[a.barba ?? 0], osc = tono(ropa, 0.62);
  const [an, al, hom] = { medio: [1, 1, 1], delgado: [0.82, 1.04, 0.92], ancho: [1.24, 0.98, 1.08], alto: [0.94, 1.2, 1], bajito: [1.02, 0.84, 0.98], fuerte: [1.1, 1.06, 1.26] }[cuerpo] as V;
  const ho = hom * (sil === "femenina" ? 0.9 : sil === "masculina" ? 1.08 : 1), cad = sil === "femenina" ? 1.12 : 1, alT = 0.62 * al;

  // Torso: perfil torneado, distinto según silueta y prenda.
  const perfil: [number, number][] = [[0, 0], [0.27 * an * cad, 0.01], [0.32 * an * cad, 0.1], [(sil === "femenina" ? 0.25 : 0.31) * an, alT * 0.48], [0.31 * an * ho, alT * 0.76], [0.25 * ho, alT * 0.94], [0.13, alT + 0.03], [0, alT + 0.04]];
  const lat = new T.LatheGeometry(new T.CatmullRomCurve3(perfil.map(([x, y]) => new T.Vector3(x, y, 0))).getPoints(26).map((p) => new T.Vector2(Math.max(0, p.x), p.y)), 30);
  torso.add(poner(new T.Mesh(lat, mat(prenda === "overol" ? CREMA : ropa)), [0, 0, 0], [0, 0, 0], [1, 1, 0.8]));
  const zp = 0.25 * an;
  if (prenda === "chompa") torso.add(M("cuello", toro(0.15, 0.055), osc, [0, alT, 0.01], 1, [Math.PI / 2, 0, 0]), M("bordeC", toro(0.29, 0.045), osc, [0, 0.06, 0], [an * cad, 1, 1], [Math.PI / 2, 0, 0]));
  if (prenda === "vestido") torso.add(M("falda", () => new T.CylinderGeometry(0.25, 0.47, 0.42, 30), ropa, [0, -0.02, 0.03], [an, 1, 0.9 * an]), M("cinta", toro(0.27, 0.028), osc, [0, 0.19, 0], [an, 0.82 * an, 1], [Math.PI / 2, 0, 0]));
  if (prenda === "casaca") { for (const l of [-1, 1]) torso.add(M("solapa", capsula(0.035, 0.3), osc, [0.07 * l, alT * 0.55, zp * 1.0], 1, [-0.12, 0, 0.1 * l])); torso.add(S("#f3f6fb", [0, alT * 0.6, zp * 0.86], [0.07, 0.23, 0.06]), M("bordeC", toro(0.29, 0.045), osc, [0, 0.06, 0], [an * cad, 1, 1], [Math.PI / 2, 0, 0])); }
  if (prenda === "camiseta") { torso.add(M("raya", toro(0.3, 0.035), "#f3f6fb", [0, alT * 0.62, 0], [an * ho, 0.82 * an, 1], [Math.PI / 2, 0, 0])); torso.add(S(AMBAR, [0, alT * 0.42, zp * 0.98], [0.075, 0.075, 0.03])); }
  if (prenda === "terno") { torso.add(S("#f3f6fb", [0, alT * 0.7, zp * 0.82], [0.1, 0.2, 0.07]), S("#d5546a", [0, alT * 0.62, zp * 0.98], [0.03, 0.17, 0.03])); for (const l of [-1, 1]) torso.add(M("solapa", capsula(0.035, 0.3), osc, [0.1 * l, alT * 0.62, zp * 0.94], 1, [-0.14, 0, 0.3 * l])); }
  if (prenda === "heroe") { torso.add(S(AMBAR, [0, alT * 0.7, zp * 0.93], [0.075, 0.075, 0.04]), M("aroH", toro(0.085, 0.02), osc, [0, alT * 0.7, zp * 0.95]), M("cintaH", toro(0.3, 0.04), AMBAR, [0, 0.1, 0], [an * cad, 0.85 * an, 1], [Math.PI / 2, 0, 0])); for (const l of [-1, 1]) torso.add(M("linea", capsula(0.013, 0.17), CELESTE, [0.13 * l, alT * 0.72, zp * 0.86], 1, [0, 0.35 * l, 1.1 * l])); }
  if (prenda === "overol") { torso.add(poner(new T.Mesh(lat, mat(ropa)), [0, -0.012, 0], [0, 0, 0], [1.05, 0.62, 0.86])); for (const l of [-1, 1]) torso.add(M("tirante", capsula(0.032, 0.3), ropa, [0.13 * l, alT * 0.74, zp * 0.84], 1, [-0.3, 0, 0]), S(AMBAR, [0.13 * l, alT * 0.58, zp * 1.0], [0.03, 0.03, 0.02])); }

  // Brazos y piernas con el giro en el hombro y la cadera.
  const grB = 0.088 * (cuerpo === "fuerte" ? 1.3 : cuerpo === "delgado" ? 0.85 : 1), corta = prenda === "camiseta" || prenda === "vestido";
  brazos.forEach((b, i) => {
    const l = i ? 1 : -1; b.position.set(0.27 * an * ho * l, alT * 0.82, 0);
    b.add(M("brazo", capsula(0.088, 0.13), prenda === "overol" ? CREMA : ropa, [0, -0.09, 0], [grB / 0.088, 1, grB / 0.088]), M("ante", capsula(0.078, 0.13), corta ? piel : prenda === "overol" ? CREMA : ropa, [0, -0.25, 0.01], [grB / 0.09, 1, grB / 0.09]), S(piel, [0, -0.38, 0.02], [0.095, 0.1, 0.095]));
    if (prenda === "heroe") b.add(M("puno", toro(0.085, 0.026), AMBAR, [0, -0.3, 0.01], 1, [Math.PI / 2, 0, 0]));
  });
  const largo = 0.4 * al, colP = prenda === "vestido" ? piel : prenda === "terno" || prenda === "heroe" ? osc : prenda === "overol" ? ropa : prenda === "camiseta" ? "#1b316a" : "#25304f";
  piernas.forEach((p, i) => { const l = i ? 1 : -1; p.position.set(0.135 * an * l, 0.05, 0); p.add(M("pierna", capsula(0.115, 0.2), colP, [0, -largo * 0.42, 0], [Math.min(1.15, an), largo / 0.4, Math.min(1.15, an)]), S(prenda === "heroe" ? "#0f1938" : "#f3f6fb", [0, -largo - 0.03, 0.055], [0.12, 0.085, 0.18]), S(prenda === "heroe" ? AMBAR : CELESTE, [0, -largo - 0.085, 0.055], [0.125, 0.03, 0.185])); });

  hacerCabeza(cabeza, a, piel, pelo, barba, sil); cabeza.position.y = alT + 0.4;
  if (ACCESORIOS[a.accesorio] === "bufanda") torso.add(M("buf", toro(0.17, 0.08), "#d5546a", [0, alT + 0.02, 0.02], 1, [Math.PI / 2, 0, 0]), M("buf2", capsula(0.06, 0.22), "#d5546a", [0.12, alT - 0.18, zp * 0.95], [1, 1, 0.6], [0, 0, 0.12]));
  [torso, cabeza, ...brazos, ...piernas].forEach((x) => { fundirColor(x); }); torso.add(cabeza, ...brazos); g.add(torso, ...piernas); g.userData = { cabeza, brazos, piernas, torso };
  const comp = COMPANEROS[a.companero ?? 0]; if (comp !== "nada") { const c = fundirColor(hacerCompanero(comp)) as T.Group; g.userData.companero = c; g.add(c); }
  if (pose === "sentado") { torso.position.y = -0.06; piernas.forEach((p, i) => { p.rotation.set(-1.42, 0, i ? 0.14 : -0.14); p.position.y = 0.04; p.position.z = 0.06; }); brazos.forEach((b, i) => b.rotation.set(-0.42, 0, i ? 0.24 : -0.24)); g.userData.companero?.position.set(0.52, -0.06, 0.12); g.userData.companero?.scale.setScalar(0.8); }
  else { const h = largo + 0.09; torso.position.y = h; piernas.forEach((p) => { p.position.y = h + 0.05; }); brazos.forEach((b, i) => { b.rotation.z = i ? 0.2 : -0.2; }); g.userData.companero?.position.set(0.75, 0, -0.25); }
  detalle.fino = true; return g;
}

function hacerCabeza(c: T.Group, a: Avatar, piel: string, pelo: string, barba: string, sil: string) {
  c.add(S(piel, [0, 0, 0], [0.45, 0.43, 0.42]), S(piel, [0, -0.17, 0.06], [sil === "masculina" ? 0.37 : 0.33, 0.25, 0.32]));
  for (const l of [-1, 1]) c.add(S(piel, [0.445 * l, -0.04, 0], [0.08, 0.11, 0.06]), S(rubor(piel), [0.25 * l, -0.12, 0.325], [0.07, 0.045, 0.008], [0.2, 0.62 * l, 0]));
  c.add(S(tono(piel, 0.96), [0, -0.055, 0.425], [0.048, 0.042, 0.045]));
  const gesto = GESTOS[a.gesto] ?? "sonrisa";
  for (const l of [-1, 1]) {
    if ((gesto === "guino" && l === 1) || gesto === "risa") c.add(M("ojoA", toro(0.062, 0.016, Math.PI), TINTA, [0.155 * l, 0.012, 0.392], 1, [0, 0.33 * l, 0]));
    else if (gesto === "calma") c.add(M("ojoA", toro(0.062, 0.016, Math.PI), TINTA, [0.155 * l, 0.05, 0.392], 1, [0, 0.33 * l, Math.PI]));
    else { c.add(S("#ffffff", [0.155 * l, 0.03, 0.362], [0.083, 0.096, 0.045], [0, 0.35 * l, 0]), S("#3b2519", [0.148 * l, 0.028, 0.396], [0.053, 0.063, 0.024], [0, 0.33 * l, 0]), S(TINTA, [0.147 * l, 0.03, 0.411], [0.031, 0.038, 0.018], [0, 0.33 * l, 0]), S("#ffffff", [0.147 * l + 0.022, 0.056, 0.424], [0.015, 0.015, 0.01])); if (sil === "femenina") c.add(M("pest", capsula(0.011, 0.06), TINTA, [0.235 * l, 0.085, 0.355], 1, [0, 0, -0.9 * l])); }
    c.add(M("ceja", capsula(0.016, 0.085), PELOS[a.pelo] === "calvo" && a.colorPelo === 8 ? "#cfd5e2" : tono(pelo, 0.85), [0.165 * l, gesto === "sorpresa" ? 0.19 : 0.158, 0.375], 1, [0, 0, Math.PI / 2 + (gesto === "picaro" ? 0.3 : -0.14) * l]));
  }
  if (gesto === "sorpresa") c.add(S("#6b1f2b", [0, -0.2, 0.375], [0.042, 0.055, 0.025]));
  else if (gesto === "risa") c.add(M("boca", () => new T.SphereGeometry(1, 20, 12, 0, TAU, Math.PI / 2, Math.PI / 2), "#6b1f2b", [0, -0.15, 0.36], [0.115, 0.1, 0.05]), S("#ffffff", [0, -0.158, 0.392], [0.088, 0.018, 0.02]));
  else c.add(M("sonr", toro(0.1, 0.014, Math.PI * 0.72), tono(piel, 0.42), [gesto === "picaro" ? 0.03 : 0, -0.115, 0.388], 1, [0.12, 0, Math.PI * (gesto === "picaro" ? 1.22 : 1.14)]));
  if (barba !== "nada") { if (barba !== "barba") for (const l of [-1, 1]) c.add(S(pelo, [0.055 * l, -0.125, 0.4], [0.07, 0.026, 0.03], [0, 0, -0.25 * l])); if (barba === "candado") c.add(S(pelo, [0, -0.32, 0.325], [0.075, 0.06, 0.05])); if (barba === "barba") { for (let i = -4; i <= 4; i++) { const t = i * 0.3; c.add(S(pelo, [Math.sin(t) * 0.37, -0.25 - Math.cos(t) * 0.075, Math.cos(t) * 0.3 + 0.045], [0.1, 0.11, 0.085])); } for (const l of [-1, 1]) c.add(S(pelo, [0.06 * l, -0.13, 0.395], [0.075, 0.028, 0.035], [0, 0, -0.2 * l])); } }
  hacerPelo(c, PELOS[a.pelo] ?? "corto", pelo); hacerAccesorio(c, ACCESORIOS[a.accesorio] ?? "nada");
}

function hacerPelo(c: T.Group, t: string, k: string) {
  if (t === "calvo") return;
  const base = (s: V = [0.485, 0.475, 0.46], r = -0.36) => c.add(M("c5", casco(Math.PI * 0.5), k, [0, 0.02, -0.025], s, [r, 0, 0]));
  const mechon = (p: V, s: V, r: V = [0, 0, 0]) => c.add(S(k, p, s, r));
  const flequillo = () => { mechon([-0.16, 0.29, 0.26], [0.23, 0.11, 0.13], [0.45, 0, 0.42]); mechon([0.16, 0.29, 0.26], [0.23, 0.11, 0.13], [0.45, 0, -0.42]); };
  const lado = () => { mechon([-0.13, 0.33, 0.24], [0.3, 0.13, 0.16], [0.35, 0, 0.26]); mechon([0.22, 0.31, 0.19], [0.2, 0.13, 0.17], [0.25, 0, -0.5]); };
  if (t === "rapado") { c.add(M("c42", casco(Math.PI * 0.42), k, [0, 0.03, -0.02], [0.462, 0.442, 0.435], [-0.24, 0, 0])); return; }
  if (t === "mohicano") { c.add(M("c42", casco(Math.PI * 0.42), tono(k, 0.7), [0, 0.025, -0.02], [0.458, 0.438, 0.432], [-0.24, 0, 0])); for (let i = 0; i < 8; i++) { const u = -0.55 + i * 0.32; mechon([0, 0.42 * Math.cos(u) + 0.08, 0.42 * Math.sin(-u) + 0.02], [0.07, 0.15, 0.1], [-u, 0, 0]); } return; }
  if (t === "afro") { for (let i = 0; i < 40; i++) { const y = 1 - (i / 39) * 1.25, r = Math.sqrt(Math.max(0, 1 - y * y)), f = i * 2.4, x = Math.cos(f) * r, z = Math.sin(f) * r; if (z > 0.35 && y < 0.5) continue; mechon([x * 0.5, y * 0.5 + 0.12, z * 0.48 - 0.06], [0.2, 0.2, 0.2]); } base(); return; }
  if (t === "rizado") { base(); for (let i = 0; i < 26; i++) { const h = 0.04 + (i / 26) * 0.42, r = Math.sqrt(Math.max(0.015, 0.25 - h * h)), f = i * 2.4, z = Math.sin(f) * r; if (z > 0.18 && h < 0.24) continue; mechon([Math.cos(f) * r, h, z - 0.03], [0.14, 0.13, 0.14]); } return; }
  base();
  if (t === "corto") lado();
  if (t === "ondas") { for (let i = 0; i < 9; i++) { const f = -1.1 + i * 0.27; mechon([Math.sin(f) * 0.36, 0.33 + Math.cos(f) * 0.05, 0.2 + Math.cos(f) * 0.07], [0.12, 0.11, 0.17], [0.35, 0.5, i % 2 ? 0.3 : -0.3]); } for (const l of [-1, 1]) mechon([0.41 * l, 0.02, 0.02], [0.08, 0.2, 0.17]); mechon([0, -0.08, -0.3], [0.38, 0.3, 0.16]); }
  if (t === "copete") { for (let i = 0; i < 5; i++) mechon([-0.2 + i * 0.1, 0.42 + Math.sin(i * 0.8) * 0.03, 0.2], [0.095, 0.15, 0.22], [-0.45, 0, 0.1 - i * 0.05]); }
  if (["lacio", "mono", "trenzas", "cola", "bob", "coletas"].includes(t)) flequillo();
  if (t === "lacio") { mechon([0, -0.17, -0.19], [0.47, 0.55, 0.26]); for (const l of [-1, 1]) mechon([0.41 * l, -0.2, 0.02], [0.11, 0.42, 0.16], [0, 0, 0.06 * l]); }
  if (t === "bob") { mechon([0, -0.1, -0.13], [0.49, 0.32, 0.33]); for (const l of [-1, 1]) mechon([0.42 * l, -0.12, 0.06], [0.1, 0.25, 0.17], [0, 0, -0.08 * l]); }
  if (t === "mono") { mechon([0, 0.54, -0.1], [0.2, 0.18, 0.19]); c.add(M("ligaM", toro(0.13, 0.03), AMBAR, [0, 0.43, -0.09], 1, [Math.PI / 2, 0, 0])); }
  if (t === "cola") { c.add(M("ligaM", toro(0.13, 0.03), AMBAR, [0, 0.2, -0.45], 0.7, [0.5, 0, 0])); mechon([0, 0.12, -0.56], [0.13, 0.16, 0.13]); mechon([0, -0.12, -0.6], [0.12, 0.24, 0.11], [0.12, 0, 0]); mechon([0, -0.36, -0.55], [0.07, 0.16, 0.07], [0.3, 0, 0]); }
  if (t === "trenzas") for (const l of [-1, 1]) { for (let i = 0; i < 5; i++) mechon([(0.45 + i * 0.012) * l, -0.1 - i * 0.125, 0.06], [0.1 - i * 0.009, 0.085, 0.095 - i * 0.008]); c.add(S(AMBAR, [0.5 * l, -0.7, 0.06], [0.06, 0.05, 0.06])); }
  if (t === "coletas") for (const l of [-1, 1]) { c.add(S(AMBAR, [0.43 * l, 0.2, -0.08], [0.07, 0.07, 0.07])); mechon([0.56 * l, 0.12, -0.08], [0.14, 0.2, 0.14], [0, 0, 0.35 * l]); mechon([0.6 * l, -0.08, -0.07], [0.09, 0.15, 0.09]); }
}

function hacerAccesorio(c: T.Group, t: string) {
  const lentes = (cristal?: string) => {
    for (const l of [-1, 1]) { c.add(M("lente", () => new T.TorusGeometry(0.13, 0.019, 9, 4).rotateZ(Math.PI / 4), TINTA, [0.17 * l, 0.03, 0.435], [1.15, 0.98, 1], [0, 0.27 * l, 0]), M("patilla", capsula(0.015, 0.36), TINTA, [0.395 * l, 0.05, 0.2], 1, [Math.PI / 2, 0, 0.42 * l])); if (cristal) c.add(S(cristal, [0.17 * l, 0.03, 0.43], [0.115, 0.095, 0.012], [0, 0.27 * l, 0])); }
    c.add(M("puente", capsula(0.015, 0.1), TINTA, [0, 0.05, 0.46], 1, [0, 0, Math.PI / 2]));
  };
  if (t === "lentes") lentes(); if (t === "lentes-sol") lentes("#1b2a55");
  if (t === "chullo") { c.add(M("c5", casco(Math.PI * 0.5), "#c23b4e", [0, 0.06, -0.02], [0.53, 0.56, 0.51], [-0.12, 0, 0]), M("b1", toro(0.5, 0.05), CREMA, [0, 0.12, -0.01], [1, 0.95, 1], [Math.PI / 2 - 0.12, 0, 0]), M("b2", toro(0.42, 0.028), AMBAR, [0, 0.36, -0.05], [1, 0.95, 1], [Math.PI / 2 - 0.12, 0, 0]), S(CREMA, [0, 0.67, -0.09], [0.11, 0.11, 0.11])); for (const l of [-1, 1]) c.add(S("#c23b4e", [0.47 * l, -0.12, 0], [0.065, 0.22, 0.15]), S(AMBAR, [0.48 * l, -0.4, 0], [0.06, 0.06, 0.06])); }
  if (t === "gorro-fiesta") c.add(M("cono", () => new T.ConeGeometry(0.23, 0.52, 28), CELESTE, [0.09, 0.64, -0.02], 1, [0, 0, -0.18]), M("aroC", toro(0.17, 0.024), AMBAR, [0.1, 0.57, -0.02], 1, [Math.PI / 2, -0.18, 0]), S(AMBAR, [0.14, 0.9, -0.02], [0.07, 0.07, 0.07]));
  if (t === "audifonos") { c.add(M("diad", toro(0.51, 0.035, Math.PI), "#f3f6fb", [0, 0.02, -0.02])); for (const l of [-1, 1]) c.add(M("copa", () => new T.CylinderGeometry(0.14, 0.14, 0.1, 26), CELESTE, [0.5 * l, -0.02, -0.01], 1, [0, 0, Math.PI / 2])); }
  if (t === "flor") { for (let i = 0; i < 6; i++) { const f = (i / 6) * TAU; c.add(S("#ffd34d", [0.34 + Math.cos(f) * 0.09, 0.29 + Math.sin(f) * 0.09, 0.27], [0.062, 0.062, 0.032], [-0.3, 0.7, 0])); } c.add(S("#b87400", [0.355, 0.295, 0.3], [0.045, 0.045, 0.03])); }
  if (t === "gorra") c.add(M("c5", casco(Math.PI * 0.5), "#223f85", [0, 0.1, -0.02], [0.505, 0.45, 0.48], [-0.1, 0, 0]), S("#1b316a", [0, 0.17, 0.5], [0.29, 0.03, 0.24], [0.16, 0, 0]), S(AMBAR, [0, 0.3, 0.42], [0.07, 0.07, 0.03]), S(AMBAR, [0, 0.55, -0.05], [0.04, 0.03, 0.04]));
  if (t === "corona") { c.add(M("cor", () => new T.CylinderGeometry(0.31, 0.29, 0.13, 32, 1), AMBAR, [0, 0.46, 0])); for (let i = 0; i < 7; i++) { const f = (i / 7) * TAU; c.add(M("pico", () => new T.ConeGeometry(0.07, 0.18, 10), AMBAR, [Math.sin(f) * 0.27, 0.59, Math.cos(f) * 0.27]), S(i % 2 ? CELESTE : "#d5546a", [Math.sin(f) * 0.3, 0.46, Math.cos(f) * 0.3], [0.032, 0.032, 0.032])); } }
  if (t === "visor") c.add(M("vis", () => new T.CylinderGeometry(0.455, 0.455, 0.17, 36, 1, false, -1.15, 2.3), CELESTE, [0, 0.03, 0.0], [1, 1, 1.02]), M("visB", toro(0.455, 0.022), "#1b2a55", [0, 0.12, 0], [1, 1, 1], [Math.PI / 2, 0, 0]));
  if (t === "vincha") c.add(M("vin", toro(0.455, 0.045), "#d5546a", [0, 0.19, -0.01], [1, 0.95, 1.2], [Math.PI / 2 - 0.12, 0, 0]));
  if (t === "casco") { c.add(M("c62", casco(Math.PI * 0.62), "#eef3fb", [0, 0.03, -0.05], [0.58, 0.57, 0.55], [-0.62, 0, 0]), M("casA", toro(0.47, 0.045), AMBAR, [0, -0.02, 0.17], [1, 1, 1], [0.22, 0, 0])); for (const l of [-1, 1]) c.add(S(CELESTE, [0.56 * l, -0.02, -0.02], [0.07, 0.12, 0.12])); c.add(M("ant", capsula(0.014, 0.2), "#7d8db0", [0.36, 0.55, -0.1], 1, [0, 0, -0.3]), S(AMBAR, [0.4, 0.68, -0.1], [0.045, 0.045, 0.045])); }
  if (t === "aretes") for (const l of [-1, 1]) c.add(M("aret", toro(0.055, 0.014), AMBAR, [0.47 * l, -0.19, 0.02], 1, [0, Math.PI / 2, 0]));
}

function hacerCompanero(t: string) {
  const g = new T.Group(), ojos = (z: number, y: number, d = 0.055) => { for (const l of [-1, 1]) g.add(S(TINTA, [d * l, y, z], [0.02, 0.026, 0.014])); };
  if (t === "perro") { const k = "#b9824f"; g.add(S(k, [0, 0.2, -0.05], [0.14, 0.14, 0.21]), S(k, [0, 0.4, 0.14], [0.15, 0.14, 0.14]), S(CREMA, [0, 0.36, 0.25], [0.075, 0.06, 0.07]), S(TINTA, [0, 0.385, 0.315], [0.026, 0.02, 0.02]), S("#7a4f2c", [0, 0.3, -0.26], [0.03, 0.1, 0.03], [-0.6, 0, 0])); ojos(0.265, 0.435, 0.06); for (const l of [-1, 1]) g.add(S("#7a4f2c", [0.14 * l, 0.41, 0.12], [0.04, 0.1, 0.065], [0, 0, 0.2 * l]), S(k, [0.075 * l, 0.07, 0.07], [0.045, 0.09, 0.05]), S(k, [0.075 * l, 0.07, -0.16], [0.045, 0.09, 0.05])); }
  if (t === "gato") { const k = "#5b657f"; g.add(S(k, [0, 0.19, -0.03], [0.12, 0.17, 0.16]), S(k, [0, 0.41, 0.08], [0.15, 0.13, 0.13]), S("#eef3fb", [0, 0.17, 0.09], [0.07, 0.11, 0.06]), S("#d5546a", [0, 0.395, 0.21], [0.016, 0.012, 0.012])); for (const l of [-1, 1]) g.add(M("oreja", () => new T.ConeGeometry(0.055, 0.11, 12), k, [0.085 * l, 0.54, 0.07], 1, [0, 0, -0.2 * l]), S(AMBAR, [0.058 * l, 0.43, 0.193], [0.03, 0.033, 0.016]), S(TINTA, [0.058 * l, 0.43, 0.207], [0.01, 0.026, 0.008])); for (let i = 0; i < 6; i++) g.add(S(k, [0.13 + Math.sin(i * 0.5) * 0.05, 0.08 + i * 0.05, -0.14], [0.03, 0.04, 0.03])); }
  if (t === "robot") { g.add(M("rob", () => new T.CapsuleGeometry(0.13, 0.1, 8, 20), "#eef3fb", [0, 0.42, 0]), S("#0f1938", [0, 0.46, 0.085], [0.105, 0.07, 0.06]), M("robA", toro(0.15, 0.018), CELESTE, [0, 0.36, 0], 1, [Math.PI / 2, 0, 0]), M("ant", capsula(0.014, 0.2), "#7d8db0", [0, 0.66, 0], 0.6), S(AMBAR, [0, 0.74, 0], [0.035, 0.035, 0.035]), S(CELESTE, [0, 0.2, 0], [0.06, 0.035, 0.06])); for (const l of [-1, 1]) g.add(S("#addaff", [0.042 * l, 0.465, 0.138], [0.02, 0.028, 0.014]), S("#eef3fb", [0.17 * l, 0.38, 0.02], [0.035, 0.08, 0.04])); }
  if (t === "llama") { const k = CREMA; g.add(S(k, [0, 0.33, -0.05], [0.15, 0.14, 0.22]), S(k, [0, 0.55, 0.13], [0.07, 0.2, 0.075]), S(k, [0, 0.74, 0.17], [0.085, 0.08, 0.11]), S("#e3cfa6", [0, 0.71, 0.27], [0.05, 0.04, 0.05]), S(TINTA, [0, 0.722, 0.318], [0.018, 0.012, 0.01]), S("#c23b4e", [0, 0.45, -0.05], [0.152, 0.03, 0.15]), S(CELESTE, [0, 0.46, -0.05], [0.13, 0.03, 0.09])); ojos(0.235, 0.765, 0.06); for (const l of [-1, 1]) g.add(S(k, [0.05 * l, 0.86, 0.14], [0.022, 0.07, 0.025]), S(k, [0.08 * l, 0.12, 0.07], [0.04, 0.14, 0.04]), S(k, [0.08 * l, 0.12, -0.18], [0.04, 0.14, 0.04]), S(AMBAR, [0.07 * l, 0.53, 0.2], [0.025, 0.025, 0.025])); }
  if (t === "balon") { g.add(S("#f2c46a", [0, 0.18, 0], [0.18, 0.18, 0.18])); for (let i = 0; i < 3; i++) g.add(M("costura", toro(0.178, 0.016), i % 2 ? "#eef3fb" : "#223f85", [0, 0.18, 0], 1, [i * 1.05, i * 0.8, 0])); }
  return g;
}

/** Caminar o saludar: `v` es la velocidad (0 = quieto). */
export function moverAvatar(m: T.Group, t: number, v: number) {
  const d = (m as Muneco).userData; if (!d.brazos) return; const s = Math.sin(t * 9) * Math.min(1, v) * 0.75;
  d.piernas[0].rotation.x = s; d.piernas[1].rotation.x = -s; d.brazos[0].rotation.x = -s * 0.9; d.brazos[1].rotation.x = s * 0.9; d.torso.rotation.z = Math.sin(t * 9) * 0.035 * Math.min(1, v); d.cabeza.rotation.z = Math.sin(t * 1.4) * 0.05;
  if (d.companero) { d.companero.position.y = Math.abs(Math.sin(t * (v > 0.1 ? 9 : 2))) * (v > 0.1 ? 0.12 : 0.03); }
}

export function luces(escena: T.Object3D, calida = "#ffd9a0", fria = "#79c2ff") {
  const h = new T.HemisphereLight("#eef4ff", "#7a5f66", 2.5), k = new T.DirectionalLight(calida, 2.5), r = new T.DirectionalLight(fria, 2.4), l = new T.DirectionalLight("#ffffff", 0.8);
  k.position.set(3, 4, 6); r.position.set(-5, 3, -4); l.position.set(-2, 0, 6); escena.add(h, k, r, l); return { h, k, r };
}

// Retratos: un solo contexto WebGL dibuja todos y se guardan como imagen.
let estudio: { r: T.WebGLRenderer; e: T.Scene; c: T.PerspectiveCamera } | null = null;
const retratos = new Map<string, string>();
export const claveAvatar = (a: Avatar) => [a.piel, a.pelo, a.colorPelo, a.ropa, a.accesorio, a.gesto, a.cuerpo ?? 0, a.silueta ?? 0, a.prenda ?? 0, a.barba ?? 0, a.companero ?? 0].join("-");
export function retrato(a: Avatar, entero = false): string {
  const k = claveAvatar(a) + (entero ? "e" : ""), ya = retratos.get(k); if (ya) return ya;
  if (!estudio) {
    const r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(240, 240, false); r.toneMapping = T.NeutralToneMapping;
    const e = new T.Scene(), c = new T.PerspectiveCamera(26, 1, 0.1, 20); luces(e); estudio = { r, e, c };
  }
  const m = crearAvatar(a, "pie"), y = m.userData.torso.position.y + m.userData.cabeza.position.y; m.rotation.y = -0.16; if (entero) { estudio.c.position.set(0.3, 1, 4.6); estudio.c.lookAt(a.companero ? 0.2 : 0, 0.84, 0); } else { estudio.c.position.set(0.3, y + 0.1, 3.5); estudio.c.lookAt(0, y - 0.13, 0); }
  estudio.e.add(m); estudio.r.render(estudio.e, estudio.c); estudio.e.remove(m); m.traverse((o) => { if (o instanceof T.Mesh) o.geometry.dispose(); });
  const url = estudio.r.domElement.toDataURL("image/webp", 0.9); if (retratos.size > 400) retratos.clear(); retratos.set(k, url); return url;
}

const az = (n: number) => Math.floor(Math.random() * n), quiza = (n: number, p: number) => (Math.random() < p ? 1 + az(n - 1) : 0);
export const avatarAlAzar = (): Avatar => { const silueta = az(3); return { piel: az(PIELES.length), pelo: silueta === 1 ? [1, 2, 3, 4, 8, 9, 12, 6][az(8)] : az(PELOS.length), colorPelo: az(6), ropa: az(ROPAS.length), accesorio: az(ACCESORIOS.length), gesto: az(GESTOS.length), cuerpo: az(CUERPOS.length), silueta, prenda: az(PRENDAS.length), barba: silueta === 1 ? 0 : quiza(4, 0.3), companero: quiza(6, 0.35) }; };
