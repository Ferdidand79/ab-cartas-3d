import * as T from "three";
import type { Mundo, Regalo } from "../tipos.ts";
import { aro, bola, brillo, COL, luz, mat, poner, TAU } from "./base.ts";
import { efecto } from "../sonido.ts";
import { balon } from "./zonas.ts";

export interface EstadoReto { mundo: Mundo; fase: "listo" | "jugando" | "fin"; tiempo: number; puntos: number; aviso: string; regalo: Regalo | null }
export interface Camara { ojo: [number, number, number]; mira: [number, number, number] }
/** Cámara fija de cada reto, relativa al centro de su zona. */
export const CAMARA: Record<Mundo, Camara> = { voley: { ojo: [-1.2, 3.4, 9.4], mira: [-1.2, 2.7, 0] }, taller: { ojo: [2.4, 4.1, 6.6], mira: [2.4, 1.7, 1.1] }, azotea: { ojo: [-0.3, 3.7, 5.3], mira: [-0.3, 1.45, 0] }, observatorio: { ojo: [0, 5.2, 5], mira: [0, 9.5, -5.4] } };

/** Un reto vive dentro de su zona. `tocar` recibe el rayo del dedo o del ratón. */
export abstract class Reto {
  /** Pantalla vertical: el juego usa un ancho menor. */ estrecho = false; tiempo = 30; puntos = 0; aviso = ""; fin = false; protected g = new T.Group(); private chispas: { s: T.Sprite; v: T.Vector3; t: number }[] = [];
  constructor(protected padre: T.Group, public mundo: Mundo) { padre.add(this.g); }
  abstract paso(dt: number, t: number): void; abstract tocar(r: T.Raycaster): void; abstract regalo(): Regalo;
  protected sumar(n: number, donde: T.Vector3, texto = "") { this.puntos += n; this.aviso = texto; for (let i = 0; i < 12; i++) { const s = brillo(i % 2 ? COL.ambar : COL.celeste, 0.28, 1); s.position.copy(donde); this.g.add(s); this.chispas.push({ s, v: new T.Vector3().randomDirection().multiplyScalar(2.6), t: 0.6 }); } }
  avanzar(dt: number, t: number) { if (!this.fin) { this.tiempo = Math.max(0, this.tiempo - dt); this.paso(dt, t); if (this.tiempo === 0) this.fin = true; } this.chispas = this.chispas.filter((c) => { c.t -= dt; c.s.position.addScaledVector(c.v, dt); c.v.y -= 5 * dt; c.s.material.opacity = Math.max(0, c.t / 0.6); if (c.t > 0) return true; this.g.remove(c.s); c.s.material.dispose(); return false; }); }
  cerrar() { this.padre.remove(this.g); }
}

class Voley extends Reto {
  private b = balon(0.42); private v = new T.Vector3(); private racha = 0; private sombra = aro(0.42, 0.04, luz(COL.ambar, 2.4)); private espera = 0.4;
  constructor(p: T.Group) { super(p, "voley"); this.g.add(this.b, this.sombra); this.sombra.rotation.x = Math.PI / 2; this.sacar(); }
  private sacar() { this.b.position.set(1.4 + (Math.random() - 0.5) * (this.estrecho ? 2.2 : 5.6), 4.7, 2.6); this.v.set((Math.random() - 0.5) * 1.6, 1.4, 0); this.espera = 0.5; }
  paso(dt: number) { if (this.espera > 0) { this.espera -= dt; return; } this.v.y -= (5.2 + Math.min(3, this.racha * 0.16)) * dt; this.b.position.addScaledVector(this.v, dt); this.b.rotation.x += dt * 4; this.b.rotation.z += this.v.x * dt; const dx = this.b.position.x - 1.4, lim = this.estrecho ? 1.5 : 4; if (Math.abs(dx) > lim) this.v.x = -Math.sign(dx) * Math.abs(this.v.x); this.sombra.position.set(this.b.position.x, 0.12, this.b.position.z); this.sombra.scale.setScalar(0.7 + this.b.position.y * 0.16); if (this.b.position.y < 0.42) { this.aviso = this.racha > 2 ? `Se cayó. Racha de ${this.racha}` : "Se cayó. ¡Otra!"; this.racha = 0; efecto("caida"); this.sacar(); } }
  tocar(r: T.Raycaster) { if (r.ray.distanceToPoint(this.b.position.clone().applyMatrix4(this.g.matrixWorld)) > 0.95) return; this.racha++; this.v.set((Math.random() - 0.5) * 2.6, 4.7 + Math.random() * 0.6, 0); efecto("balon"); this.sumar(10 + Math.min(10, this.racha), this.b.position, this.racha > 2 ? `Racha de ${this.racha}` : "¡Buena!"); }
  regalo(): Regalo { return { tipo: "voley", puntos: this.puntos }; }
}

class Bugs extends Reto {
  private l: { g: T.Group; t: number; vida: number; oro: boolean; a: number; r: number }[] = []; private prox = 0;
  constructor(p: T.Group) { super(p, "taller"); }
  private crear() { const oro = Math.random() < 0.16, c = oro ? COL.ambar : "#ff5a6b", g = new T.Group(), k = mat(oro ? "#c98a1c" : "#8c2438", 0.4, 0.3); g.add(bola(0.2, k, [0, 0.14, 0], [1, 0.72, 1.3]), bola(0.13, mat("#1b2140", 0.4), [0, 0.14, 0.25]), bola(0.045, luz(c, 3.4), [-0.06, 0.19, 0.35]), bola(0.045, luz(c, 3.4), [0.06, 0.19, 0.35]), brillo(c, 1, 0.45, [0, 0.15, 0])); for (const l of [-1, 1]) for (let i = 0; i < 3; i++) g.add(poner(new T.Mesh(new T.CapsuleGeometry(0.022, 0.2, 4, 6), mat("#1b2140", 0.5)), [0.22 * l, 0.08, -0.14 + i * 0.14], [0, 0, 1.05 * l])); g.scale.setScalar(0.01); this.g.add(g); this.l.push({ g, t: 0, vida: oro ? 1.5 : 2.3 - Math.min(0.9, (30 - this.tiempo) * 0.03), oro, a: Math.random() * TAU, r: 0.35 + Math.random() * 0.75 }); }
  paso(dt: number) { this.prox -= dt; if (this.prox <= 0 && this.l.length < 6) { this.crear(); this.prox = 0.78 - Math.min(0.38, (30 - this.tiempo) * 0.014); } this.l = this.l.filter((b) => { b.t += dt; b.a += dt * 1.1; b.g.position.set(Math.cos(b.a) * b.r, 0.79, Math.sin(b.a) * b.r); b.g.rotation.y = -b.a; const e = Math.min(1, b.t * 6) * Math.min(1, (b.vida - b.t) * 6); b.g.scale.setScalar(Math.max(0.01, e * 1.15)); if (b.t < b.vida) return true; this.g.remove(b.g); return false; }); }
  tocar(r: T.Raycaster) { const o = new T.Vector3(); let m: (typeof this.l)[number] | null = null, d = 0.42; for (const b of this.l) { const x = r.ray.distanceToPoint(b.g.getWorldPosition(o)); if (x < d) { d = x; m = b; } } if (!m) return; efecto(m.oro ? "dorado" : "bug"); this.sumar(m.oro ? 30 : 10, m.g.position.clone().add(new T.Vector3(0, 0.2, 0)), m.oro ? "¡Bug dorado!" : "Bug eliminado"); this.g.remove(m.g); this.l = this.l.filter((x) => x !== m); }
  regalo(): Regalo { return { tipo: "bugs", puntos: this.puntos }; }
}

/** Doce uvas, doce campanadas: se toca cuando el aro llega a la uva. */
class Uvas extends Reto {
  private uva = bola(0.24, mat("#a7d86c", 0.25)); private guia = aro(0.27, 0.018, luz("#ffffff", 1.4)); private ar = aro(0.27, 0.03, luz(COL.ambar, 2.8)); private f = 0; private n = 0; private hecha = false; private D = 1.45;
  constructor(p: T.Group) { super(p, "azotea"); this.tiempo = 12 * 1.45; this.uva.castShadow = true; this.g.add(this.uva, this.guia, this.ar); this.colocar(); }
  private colocar() { this.uva.position.set((Math.random() - 0.5) * 1.5, 0.85 + Math.random() * 0.45, 0.45); this.guia.position.copy(this.uva.position); this.ar.position.copy(this.uva.position); this.uva.visible = this.guia.visible = true; this.hecha = false; }
  paso(dt: number) { this.f += dt / this.D; if (this.f >= 1) { if (!this.hecha) this.aviso = "Se pasó esa campanada"; this.f -= 1; this.n++; if (this.n >= 12) { this.fin = true; return; } this.colocar(); } this.ar.visible = !this.hecha; this.ar.scale.setScalar(1 + Math.abs(0.72 - this.f) * 3.6); }
  tocar(r: T.Raycaster) { if (this.hecha || r.ray.distanceToPoint(this.uva.getWorldPosition(new T.Vector3())) > 0.5) return; const e = Math.abs(0.72 - this.f), p = e < 0.07 ? 20 : e < 0.17 ? 12 : 5; this.hecha = true; this.uva.visible = this.guia.visible = false; efecto("uva"); this.sumar(p, this.uva.position, p === 20 ? "¡Justo en la campanada!" : p === 12 ? "Casi perfecto" : "Fuera de ritmo"); }
  regalo(): Regalo { return { tipo: "uvas", puntos: this.puntos }; }
}

class Constelacion extends Reto {
  private e: { p: T.Vector3; s: T.Sprite; n: T.Mesh }[] = []; private orden: number[] = []; private linea: T.Mesh | null = null; nombre = "";
  constructor(p: T.Group) { super(p, "observatorio"); this.tiempo = 90; this.aviso = "Toca las estrellas para unirlas"; for (let i = 0; i < 30; i++) { const c = i % 6, f = Math.floor(i / 6), q = new T.Vector3((c - 2.5) * 1.35 + Math.sin(i * 7.3) * 0.42, (f - 1.6) * 0.86 + Math.cos(i * 4.7) * 0.28, Math.sin(i * 3.1) * 0.3), n = bola(0.075, luz("#eaf4ff", 2.2)), s = brillo("#addaff", 0.75, 0.55); n.position.copy(q); s.position.copy(q); this.g.add(n, s); this.e.push({ p: q, s, n }); } }
  paso(_: number, t: number) { this.e.forEach((x, i) => { const on = this.orden.includes(i); x.s.scale.setScalar((on ? 1.35 : 0.7) + Math.sin(t * 2 + i) * 0.12); x.s.material.color.set(on ? COL.ambar : "#addaff"); }); }
  tocar(r: T.Raycaster) { const o = new T.Vector3(); let m = -1, d = 0.48; this.e.forEach((x, i) => { const k = r.ray.distanceToPoint(x.n.getWorldPosition(o)); if (k < d) { d = k; m = i; } }); if (m < 0 || this.orden.length >= 14 || this.orden.at(-1) === m) return; if (!this.orden.includes(m)) this.sumar(10, this.e[m].p, `${new Set([...this.orden, m]).size} estrellas`); efecto("estrella"); this.orden.push(m); this.dibujar(); }
  deshacer() { const x = this.orden.pop(); if (x !== undefined && !this.orden.includes(x)) this.puntos -= 10; this.dibujar(); }
  private dibujar() { if (this.linea) { this.g.remove(this.linea); this.linea.geometry.dispose(); this.linea = null; } if (this.orden.length < 2) return; const c = new T.CurvePath<T.Vector3>(); for (let i = 1; i < this.orden.length; i++) c.add(new T.LineCurve3(this.e[this.orden[i - 1]].p, this.e[this.orden[i]].p)); this.linea = new T.Mesh(new T.TubeGeometry(c, this.orden.length * 12, 0.022, 6), luz(COL.ambar, 2.4)); this.g.add(this.linea); }
  regalo(): Regalo { return { tipo: "constelacion", nombre: this.nombre || "Sin nombre", estrellas: this.orden.map((i) => [T.MathUtils.clamp((this.e[i].p.x + 4) / 8, 0, 1), T.MathUtils.clamp(1 - (this.e[i].p.y + 2) / 4.4, 0, 1)]) }; }
}
export const crearReto = (m: Mundo, p: T.Group): Reto => new { voley: Voley, taller: Bugs, azotea: Uvas, observatorio: Constelacion }[m](p);
export const deshacerEstrella = (r: Reto) => { if (r instanceof Constelacion) r.deshacer(); };
export const nombrarConstelacion = (r: Reto, n: string) => { if (r instanceof Constelacion) r.nombre = n; };
