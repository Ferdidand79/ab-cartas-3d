import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { crearAvatar, moverAvatar } from "../avatar3d.ts";
import { FICHAS_TEMA, MEDIANOCHE } from "../mundos.ts";
import { ambientar, efecto } from "../sonido.ts";
import { MUNDOS, type Avatar, type CartaPublica, type Mundo, type Tema } from "../tipos.ts";
import { brillo, COL, dibujo, entreSuave, etiqueta, luz, aro, suave, TAU } from "./base.ts";
import { crearCielo, Fuegos } from "./cielo.ts";
import { CAMARA, crearReto, type EstadoReto, type Reto } from "./retos.ts";
import { ANCHO, crearPlaza, crearZona, FONDO, LUGAR, type Zona } from "./zonas.ts";

export type Vista = "portada" | "explorar";
/** Plano de llegada a cada módulo: de frente y casi a la altura de los ojos. `arco` es desde qué costado llega la cámara. */
const PLANO: Record<Mundo, { alza: number; dist: number; y: number; z: number; arco: number }> = { taller: { alza: 0.09, dist: 13.6, y: 2.55, z: -1.6, arco: 0.55 }, voley: { alza: 0.13, dist: 15.2, y: 2.35, z: -0.6, arco: -0.55 }, azotea: { alza: 0.1, dist: 13.6, y: 2.45, z: -1.4, arco: 0.52 }, observatorio: { alza: 0.09, dist: 14.6, y: 3, z: -0.8, arco: -0.52 } };
const GIRO_LLEGADA = 3; // segundos que tarda en acomodarse de frente
export type Mando = "w" | "a" | "s" | "d" | "q" | "e" | "+" | "-" | "r" | "f";
export interface Opciones {
  dueno: boolean; anfitrion: Avatar | null; // null = el héroe 3D de Abel
  herramientas: string[]; nombres: Record<Mundo, string>; activas: Mundo[];
  alTocar?: (id: string) => void; alZona?: (m: Mundo | null) => void; alReto?: (e: EstadoReto) => void; alListo?: () => void; alCine?: (fase: "golpe" | "habla" | "camina" | "fin") => void; alPasar?: (d: { id: string; x: number; y: number } | null) => void;
}
interface Pieza { carta: CartaPublica; nodo: T.Group; sobre: T.Mesh; muneco?: T.Group; zona: Mundo | "plaza"; i: number; llega: number }
interface Actor { g: T.Group; mezcla?: T.AnimationMixer; ac: Record<string, T.AnimationAction>; actual: string; v: number }

function texturaSobre(t: Tema) {
  const f = FICHAS_TEMA[t]; return dibujo(512, 344, (x) => {
    x.fillStyle = f.sobre; x.fillRect(0, 0, 512, 344); const l = x.createLinearGradient(0, 0, 0, 344); l.addColorStop(0, "rgba(255,255,255,.35)"); l.addColorStop(1, "rgba(60,30,20,.18)"); x.fillStyle = l; x.fillRect(0, 0, 512, 344);
    x.save(); x.shadowColor = "rgba(30,15,20,.45)"; x.shadowBlur = 16; x.shadowOffsetY = 7; x.fillStyle = f.sobre; x.beginPath(); x.moveTo(-6, -6); x.lineTo(518, -6); x.lineTo(256, 208); x.closePath(); x.fill();
    x.fillStyle = f.sello; x.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU, r = 43 + Math.sin(i * 2.3) * 2.6; x.lineTo(256 + Math.cos(a) * r, 190 + Math.sin(a) * r); } x.fill(); x.restore();
    x.fillStyle = "rgba(255,255,255,.9)"; x.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU - Math.PI / 2, r = i % 2 ? 6 : 21; x.lineTo(256 + Math.cos(a) * r, 190 + Math.sin(a) * r); } x.fill();
  });
}

export class Estacion {
  private r: T.WebGLRenderer; private e = new T.Scene(); private c = new T.PerspectiveCamera(38, 1, 0.1, 420); private comp: EffectComposer; private bloom: UnrealBloomPass;
  private zonas = {} as Record<Mundo, Zona>; private cielo = crearCielo(); private fuegos: Fuegos; private piezas = new Map<string, Pieza>(); private matSobre = {} as Record<Tema, T.Material[]>; private geoSobre = new T.BoxGeometry(1, 0.67, 0.035);
  private abel: Actor | null = null; private yo: Actor | null = null; private pos = new T.Vector3(0, 0, 4.9); private rumbo = Math.PI; private ruta: T.Vector3[] = []; private tecla = new Set<string>(); private marca = aro(0.34, 0.035, luz(COL.ambar, 2.6)); private orbitas = {} as Record<Mundo | "plaza", T.Group>;
  private vista: Vista = "portada"; private giro = 0; private alza = 0.5; private zoom = 1; private ojo = new T.Vector3(); private mira = new T.Vector3(); private viaje = 1; private ojo0 = new T.Vector3(); private mira0 = new T.Vector3(); private zona: Mundo | null = null; private raton = new T.Vector2(); private raton2 = new T.Vector2();
  private reto: Reto | null = null; private faseReto: EstadoReto["fase"] = "listo"; private avisoReto = 0; private tomada: string | null = null; private t = 0; private antes = performance.now(); private cuadro = 0; private viva = true; private pausada = false; private movil = false; private quieto = matchMedia("(prefers-reduced-motion: reduce)").matches; private limpiar: (() => void)[] = []; private prox = 2; private pasoAviso = 0; private nivel = 2; private muestras: number[] = []; private sol: T.DirectionalLight; private saludo = 0;

  constructor(private lienzo: HTMLCanvasElement, private op: Opciones) {
    this.movil = lienzo.clientWidth < 760; this.r = new T.WebGLRenderer({ canvas: lienzo, antialias: false, powerPreference: "high-performance" }); this.r.debug.checkShaderErrors = false; const gl = this.r.getContext(), inf = gl.getExtension("WEBGL_debug_renderer_info"), gpu = inf ? String(gl.getParameter(inf.UNMASKED_RENDERER_WEBGL)) : ""; const modesta = /Intel|Mali|PowerVR|SwiftShader|llvmpipe|Adreno \(TM\) [3-6]/i.test(gpu) && !/Arc/i.test(gpu); if (modesta) this.nivel = 1; this.r.shadowMap.autoUpdate = false; this.r.toneMapping = T.NeutralToneMapping; this.r.toneMappingExposure = 0.92; this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap;
    this.e.background = new T.Color(COL.noche); if (!modesta) { const pm = new T.PMREMGenerator(this.r); this.e.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; this.e.environmentIntensity = 0.2; pm.dispose(); }
    this.e.add(new T.HemisphereLight("#a9c6ff", "#24214a", modesta ? 1.35 : 0.75)); this.sol = new T.DirectionalLight("#ffe2b8", 1.75); this.sol.position.set(16, 30, 22); this.sol.castShadow = true; const s = this.sol.shadow; s.mapSize.setScalar(this.movil ? 1024 : 2048); Object.assign(s.camera, { left: -26, right: 26, top: 24, bottom: -24, near: 4, far: 90 }); s.bias = -0.0006; s.normalBias = 0.05; this.e.add(this.sol); const rim = new T.DirectionalLight("#5aa9ff", 1.5); rim.position.set(-18, 14, -26); this.e.add(rim);
    const plaza = crearPlaza(); this.letrero = plaza.getObjectByName("letrero")!; this.e.add(this.cielo.grupo, plaza); this.fuegos = new Fuegos(this.e); const pl = this.lampara("#cfe0ff", 16, 12); pl.position.set(1.6, 4.4, 4.2); this.e.add(pl);
    for (const m of op.activas) { const z = (this.zonas[m] = crearZona(m, op.herramientas)); this.e.add(z.grupo); const e = etiqueta(op.nombres[m], 0.95); e.position.set(0, 7.9, -2); e.name = "rotulo"; z.grupo.add(e); if (!this.movil && !modesta) { const l = this.lampara({ taller: "#7cc4ff", voley: "#ffe0a0", azotea: "#ffbe73", observatorio: "#b9a2ff" }[m], 15, 13); l.position.set(0, 4.2, 0.6); z.grupo.add(l); } }
    for (const k of ["plaza", ...op.activas] as const) { const o = new T.Group(); const [x, z] = k === "plaza" ? [0, 0] : LUGAR[k]; o.position.set(x, k === "plaza" ? 3.55 : 5.2, z); o.rotation.set(0.1, 0, -0.05); this.orbitas[k] = o; this.e.add(o); for (const [i, rr] of [k === "plaza" ? 3.7 : 4.9, k === "plaza" ? 4.5 : 5.9].entries()) for (const [g, op2] of [[0.018, 0.95], [0.06, 0.22]]) { const m = new T.Mesh(new T.TorusGeometry(rr, g, 6, 180), new T.MeshBasicMaterial({ color: new T.Color(i ? COL.ambar : COL.celeste).multiplyScalar(1.5), transparent: true, opacity: op2 * (i ? 0.6 : 1), blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); m.rotation.x = Math.PI / 2; m.position.y = -0.42; o.add(m); } }
    for (const t of Object.keys(FICHAS_TEMA) as Tema[]) { const l = new T.MeshStandardMaterial({ color: FICHAS_TEMA[t].sobre, roughness: 0.85 }), c = new T.MeshStandardMaterial({ map: texturaSobre(t), roughness: 0.8, emissive: "#ffffff", emissiveIntensity: 0.16 }); c.emissiveMap = c.map; this.matSobre[t] = [l, l, l, l, c, c]; }
    this.marca.rotation.x = Math.PI / 2; this.marca.visible = false; this.e.add(this.marca);
    this.comp = new EffectComposer(this.r, new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: this.movil ? 0 : modesta ? 2 : 4 })); this.bloom = new UnrealBloomPass(new T.Vector2(4, 4), 0.3, 0.6, 1); this.comp.addPass(new RenderPass(this.e, this.c)); this.comp.addPass(this.bloom); this.comp.addPass(new OutputPass());
    this.eventos(); this.medir(); const p = this.pose(); this.ojo.copy(p.ojo); this.mira.copy(p.mira); this.hornearCielo(); void this.cargar();
  }
  private lampara(c: string, i: number, d: number) { return new T.PointLight(c, i, d, 1.7); }

  // ── Personajes ────────────────────────────────────────────────
  private async cargar() {
    if (this.op.anfitrion) { const g = crearAvatar(this.op.anfitrion, "pie"); g.scale.setScalar(1.75); this.abel = { g, ac: {}, actual: "", v: 0 }; }
    else { const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder); try {
      const m = await l.loadAsync("/modelos/heroe.glb"); if (!this.viva) return; const g = new T.Group(), b = new T.Box3().setFromObject(m.scene), al = b.max.y - b.min.y, k = 2.35 / al; m.scene.scale.setScalar(k); m.scene.position.set(-((b.min.x + b.max.x) / 2) * k, -b.min.y * k, -((b.min.z + b.max.z) / 2) * k); const eje = new T.Group(); eje.rotation.y = -Math.PI / 2; eje.add(m.scene); g.add(eje);
      m.scene.traverse((o) => { const hu = /^bone_(\d+)$/.exec(o.name); if (hu) this.huesos[+hu[1]] = o as T.Bone; if (o instanceof T.Mesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; const x = o.material as T.MeshStandardMaterial; x.envMapIntensity = 0.8; x.roughness = Math.max(0.45, x.roughness); // Las líneas celestes y ámbar del traje brillan por sí mismas.
        x.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nvec3 lc=diffuseColor.rgb;float az=smoothstep(.28,.6,lc.b-lc.r)*smoothstep(.45,.8,lc.g+lc.b*.35);float am=smoothstep(.45,.75,lc.r-lc.b)*smoothstep(.42,.62,lc.g)*step(.75,lc.r);totalEmissiveRadiance+=lc*(az*1.9+am*1.5);"); }; } });
      const mz = new T.AnimationMixer(m.scene), ac: Record<string, T.AnimationAction> = {}; for (const a of m.animations) ac[a.name] = mz.clipAction(a); ac.jump?.setLoop(T.LoopOnce, 1); ac.idle?.play(); const act: Actor = { g, mezcla: mz, ac, actual: "idle", v: 0 }; this.abel = act;
    } catch { const g = crearAvatar({ piel: 2, pelo: 0, colorPelo: 0, ropa: 0, accesorio: 1, gesto: 0, cuerpo: 5, prenda: 5 }, "pie"); g.scale.setScalar(1.75); this.abel = { g, ac: {}, actual: "", v: 0 }; } }
    this.e.add(this.abel!.g); if (this.op.dueno) { this.yo = this.abel; this.yo!.g.scale.multiplyScalar(this.op.anfitrion ? 0.8 : 0.82); } else this.abel!.g.position.y = 0.4; if (!this.op.dueno && !this.yo) this.yo = null; const p = this.pose(); this.ojo.copy(p.ojo); this.mira.copy(p.mira); this.c.position.copy(this.ojo); this.c.lookAt(this.mira);
    this.r.setRenderTarget(this.comp.readBuffer); // misma variante que usará el dibujo
    try { await Promise.race([this.r.compileAsync(this.e, this.c), new Promise((r) => setTimeout(r, 5000))]); } catch { /* compila al dibujar */ } if (!this.viva) return; this.r.setRenderTarget(null); this.antes = performance.now(); this.lista = true; this.bucle(); this.op.alListo?.();
  }
  private lista = false;
  /** La nebulosa es costosa de calcular: se pinta una sola vez en un cubo y queda de fondo. */
  private hornearCielo() { const d = this.cielo.domo, e = new T.Scene(); this.cielo.grupo.remove(d); e.add(d); const rt = new T.WebGLCubeRenderTarget(this.movil ? 384 : 640, { type: T.HalfFloatType }), c = new T.CubeCamera(0.1, 400, rt); c.update(this.r, e); this.e.background = rt.texture; d.geometry.dispose(); (d.material as T.Material).dispose(); }
  visitante(a: Avatar) { if (this.op.dueno) return; if (this.yo) this.e.remove(this.yo.g); const g = crearAvatar(a, "pie"); g.scale.setScalar(1.12); this.yo = { g, ac: {}, actual: "", v: 0 }; this.e.add(g); }
  private animar(a: Actor, n: string) { if (!a.mezcla || a.actual === n || !a.ac[n]) return; const x = a.ac[n]; x.reset().fadeIn(0.22).play(); a.ac[a.actual]?.fadeOut(0.22); a.actual = n; }
  /** Abel celebra: salta cuando llega una carta o alguien supera un reto. */
  celebrar() { this.saludo = this.t + 1.55; if (this.abel) { this.animar(this.abel, "jump"); } for (let i = 0; i < 5; i++) setTimeout(() => this.viva && this.fuegos.lanzar(this.t, this.px, undefined, undefined, undefined, 1.2), i * 240); }

  // ── Cartas ────────────────────────────────────────────────────
  poner(cartas: CartaPublica[], anunciar = false) {
    const max = this.movil ? 7 : 11, nuevas = new Map<string, [CartaPublica, Mundo | "plaza", number]>(); const n: Record<string, number> = {};
    for (const c of cartas) { const z = this.zonas[c.mundo] ? c.mundo : "plaza"; n[z] = (n[z] ?? 0) + 1; if (n[z] <= 26) nuevas.set(`${z}|${c.id}`, [c, z, n[z] - 1]); }
    cartas.slice(0, 7).forEach((c, i) => nuevas.set(`plaza|${c.id}`, [c, "plaza", i]));
    for (const [k, p] of this.piezas) if (!nuevas.has(k)) { p.nodo.parent?.remove(p.nodo); p.nodo.traverse((o) => { if (o instanceof T.Mesh && o.geometry !== this.geoSobre) o.geometry.dispose(); }); this.piezas.delete(k); }
    for (const [k, [c, z, i]] of nuevas) { let p = this.piezas.get(k); if (!p) { const nodo = new T.Group(), sobre = new T.Mesh(this.geoSobre, this.matSobre[c.tema] ?? this.matSobre.saludo); sobre.castShadow = true; nodo.add(sobre); if (i < max) { const m = crearAvatar(c.avatar); m.scale.setScalar(0.6); m.position.set(0, 0.35, 0.02); nodo.add(m); p = { carta: c, nodo, sobre, muneco: m, zona: z, i, llega: anunciar ? this.t : -9 }; } else p = { carta: c, nodo, sobre, zona: z, i, llega: anunciar ? this.t : -9 }; nodo.traverse((o) => { o.userData.id = c.id; }); if (c.regalo) nodo.add(brillo(COL.ambar, 1.9, 0.35, [0, 0.1, -0.15])); this.orbitas[z].add(nodo); this.piezas.set(k, p); } p.i = i; p.carta = c; }
  }
  tomar(id: string | null) { this.tomada = id; }

  // ── Movimiento ────────────────────────────────────────────────
  ver(v: Vista) { if (this.vista === v) return; this.vista = v; this.giro = 0; this.zoom = 1; this.volar(); }
  private volar(dur = 2) { this.durVuelo = dur; this.ojo0.copy(this.ojo); this.mira0.copy(this.mira); this.viaje = this.quieto ? 1 : 0; }
  private pisable(x: number, z: number) { if (Math.hypot(x, z) < 5.9) return true; for (const m of this.op.activas) { const [a, b] = LUGAR[m]; if (Math.abs(x - a) < ANCHO / 2 - 0.55 && Math.abs(z - b) < FONDO / 2 - 0.55) return true; const l = Math.hypot(a, b), p = (x * a + z * b) / l, d = Math.abs(x * b - z * a) / l; if (p > 0 && p < l && d < 1.0) return true; } return false; }
  private chocar(p: T.Vector3) { const f = (x: number, z: number, r: number) => { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d < r + 0.35 && d > 0.001) { p.x = x + (dx / d) * (r + 0.35); p.z = z + (dz / d) * (r + 0.35); } }; if (!this.op.dueno) { f(0, 0, 1.95); if (this.abel) f(this.abel.g.position.x, this.abel.g.position.z, 0.6); } for (const m of this.op.activas) { const [a, b] = LUGAR[m]; if (Math.abs(p.x - a) > 9 || Math.abs(p.z - b) > 9) continue; for (const [x, z, r] of this.zonas[m].tapas) f(a + x, b + z, r); } }
  private en(x: number, z: number): Mundo | null { return this.op.activas.find((m) => Math.abs(x - LUGAR[m][0]) < ANCHO / 2 + 0.2 && Math.abs(z - LUGAR[m][1]) < FONDO / 2 + 0.2) ?? null; }
  /** Camino por las pasarelas: si el destino está en otra zona, se pasa por la plaza rodeando el pedestal. */
  private caminoA(x: number, z: number) {
    const a = this.en(this.pos.x, this.pos.z), b = this.en(x, z), pts: T.Vector3[] = [], puerta = (m: Mundo, d: number) => { const [u, v] = LUGAR[m], l = Math.hypot(u, v); return new T.Vector3((u / l) * d, 0, (v / l) * d); };
    if (a !== b) { if (a) pts.push(puerta(a, Math.hypot(...LUGAR[a]) - 4.6), puerta(a, 4.6)); if (b) { const ini = a ? puerta(a, 4.6) : this.pos.clone(), fin = puerta(b, 4.6); const f0 = Math.atan2(ini.x, ini.z); let df = Math.atan2(fin.x, fin.z) - f0; df = Math.atan2(Math.sin(df), Math.cos(df)); const n = Math.ceil(Math.abs(df) / 0.5); for (let i = 1; i < n; i++) pts.push(new T.Vector3(Math.sin(f0 + (df * i) / n) * 4.3, 0, Math.cos(f0 + (df * i) / n) * 4.3)); pts.push(fin, puerta(b, Math.hypot(...LUGAR[b]) - 4.6)); } }
    pts.push(new T.Vector3(x, 0, z)); this.ruta = pts; this.marca.position.set(x, 0.16, z); this.marca.visible = true;
  }
  irA(m: Mundo | null) { this.ver("explorar"); if (!m) return this.caminoA(0, 4.6); const [x, z] = LUGAR[m], l = Math.hypot(x, z), q = { taller: [-0.8, 1.9], voley: [-3.2, 3.4], azotea: [-0.3, 2.6], observatorio: [-2.2, 1.6] }[m]; void l; this.caminoA(x + q[0], z + q[1]); }

  /** Mandos en pantalla: igual que mantener una tecla. */
  mandar(k: Mando, on: boolean) { if (on) { this.soltarArco(); this.tecla.add(k); if ("wasd".includes(k)) { this.ruta = []; this.marca.visible = false; } } else this.tecla.delete(k); }
  /** Vuelve al mejor plano del lugar donde estás. */
  encuadrar() { this.arco = null; this.giro = 0; this.zoom = 1; this.alza = this.zona ? PLANO[this.zona].alza : 0.5; this.volar(0.9); }
  private girarConMandos(dt: number) { const t = this.tecla, k = (a: Mando, b: Mando) => (t.has(a) ? 1 : 0) - (t.has(b) ? 1 : 0); this.giro += k("q", "e") * 1.5 * dt; this.zoom = T.MathUtils.clamp(this.zoom * (1 + k("-", "+") * 0.95 * dt), 0.42, 2.3); this.alza = T.MathUtils.clamp(this.alza + k("r", "f") * 0.8 * dt, 0.06, 1.3); }

  // ── Introducción ──────────────────────────────────────────────
  private cine: { t0: number; fase: "golpe" | "habla" | "camina" } | null = null; private onda: T.Mesh | null = null; vozNivel = () => 0; private saluda = 0;
  /** La cámara cae desde el espacio hasta el anfitrión, que mira al frente y saluda. */
  intro() {
    if (!this.abel) return; this.reto = null; this.vista = "explorar"; this.ruta = []; this.zona = null; this.cine = { t0: this.t, fase: "golpe" }; this.arco = null; this.giro = 0; this.zoom = 1; this.alza = 0.5; this.viaje = 1; if (this.op.dueno) { this.pos.set(0, 0, 0); this.rumbo = 0; } else { this.pos.set(-1.5, 0, 5); this.rumbo = Math.PI; } this.abel.g.position.set(0, 0.4, 0); this.abel.g.rotation.y = 0; this.salida = null; this.op.alCine?.("golpe");
    this.onda = aro(1, 0.05, new T.MeshBasicMaterial({ color: new T.Color(COL.celeste).multiplyScalar(2.4), transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }), [0, 0.5, 0], [Math.PI / 2, 0, 0]); this.onda.visible = false; this.e.add(this.onda);
  }
  /** Termina el saludo: el anfitrión baja del pedestal y camina hacia ti. */
  caminar() { if (!this.cine || this.cine.fase === "camina") return; this.cine = { t0: this.t, fase: "camina" }; if (this.op.dueno) { this.ruta = [new T.Vector3(0, 0, 4.9)]; } else this.salida = { de: this.abel!.g.position.clone(), a: new T.Vector3(1.55, 0.07, 3.5) }; this.op.alCine?.("camina"); }
  saltarIntro() { if (!this.cine) return; this.finCine(); if (this.op.dueno) { this.pos.set(0, 0, 4.9); this.ruta = []; } else { this.salida = null; this.abel!.g.position.set(1.55, 0.07, 3.5); } this.volar(0.8); }
  private finCine() { this.cine = null; if (this.onda) { this.e.remove(this.onda); this.onda = null; } this.op.alCine?.("fin"); }
  private salida: { de: T.Vector3; a: T.Vector3 } | null = null;
  private pasoCine(dt: number) {
    const c = this.cine; if (c) { const x = this.t - c.t0; if (c.fase === "golpe") { if (this.onda) { const k = (x - 0.8) / 1.3; this.onda.visible = k > 0 && k < 1; if (this.onda.visible) { this.onda.scale.setScalar(1 + suave(k) * 26); (this.onda.material as T.MeshBasicMaterial).opacity = (1 - k) * 0.9; } } if (x > 0.82 && x - dt <= 0.82) for (let i = 0; i < 6; i++) this.fuegos.lanzar(this.t, this.px, (i - 2.5) * 8, 8 + (i % 3) * 4, -24, 1.25); if (x > 1.35) { c.fase = "habla"; c.t0 = this.t; this.op.alCine?.("habla"); } } else if (c.fase === "camina" && x > 2.3) this.finCine(); }
    this.saluda += ((c && (c.fase === "habla" || (c.fase === "golpe" && this.t - c.t0 > 0.9)) ? 1 : 0) - this.saluda) * Math.min(1, dt * 6);
    const s = this.salida, a = this.abel; if (s && a) { const d = s.a.clone().sub(a.g.position), l = Math.hypot(d.x, d.z); if (l > 0.06) { const v = Math.min(l, 2.1 * dt); a.g.position.x += (d.x / l) * v; a.g.position.z += (d.z / l) * v; a.v = 2.1; a.g.rotation.y = Math.atan2(d.x, d.z); } else { a.v = 0; this.salida = null; } a.g.position.y = Math.hypot(a.g.position.x, a.g.position.z) < 1.85 ? 0.4 : Math.max(0.07, a.g.position.y - dt * 1.6); }
  }
  /** Apunta un hueso hacia una dirección, mezclado con la animación. */
  private apuntar(h: T.Bone, hijo: T.Object3D, dir: T.Vector3, w: number) { const p0 = h.getWorldPosition(new T.Vector3()), v = hijo.getWorldPosition(new T.Vector3()).sub(p0).normalize(), q = new T.Quaternion().setFromUnitVectors(v, dir), m = h.getWorldQuaternion(new T.Quaternion()).premultiply(q), pa = h.parent!.getWorldQuaternion(new T.Quaternion()).invert(); h.quaternion.slerp(pa.multiply(m), w); h.updateWorldMatrix(false, true); }
  private gesticular() {
    const a = this.abel, w = this.saluda; if (!a || w < 0.01) return; const ola = Math.sin(this.t * 7.5) * 0.38;
    if (a.mezcla) { const b = this.huesos; if (!b.length) return; for (const i of [4, 26, 27, 28]) this.reposo.set(i, b[i].quaternion.clone()); a.g.updateWorldMatrix(true, true); const y = a.g.rotation.y, d = (x: number, yy: number, z: number) => new T.Vector3(x, yy, z).normalize().applyAxisAngle(new T.Vector3(0, 1, 0), y); this.apuntar(b[26], b[27], d(-0.86, 0.12, 0.42), w); this.apuntar(b[27], b[28], d(-0.2 + ola, 1, 0.3), w); this.apuntar(b[28], b[35], d(-0.05 + ola * 1.5, 1, 0.12), w); this.inclinar(b[4], new T.Vector3(1, 0, 0), (this.vozNivel() * 0.13 - 0.02) * w); this.inclinar(b[4], new T.Vector3(0, 0, 1), Math.sin(this.t * 2.1) * 0.05 * w); }
    else { const br = (a.g.userData as { brazos: T.Group[]; cabeza: T.Group }); br.brazos[0].rotation.z = -0.2 - (2.35 + ola * 0.8) * w; br.brazos[0].rotation.x = 0; br.cabeza.rotation.x = this.vozNivel() * 0.16 * w; }
  }
  /** Gira un hueso alrededor de un eje del mundo, sin importar cómo esté orientado su padre. */
  private inclinar(h: T.Bone, eje: T.Vector3, ang: number) { const e = eje.applyQuaternion(h.parent!.getWorldQuaternion(new T.Quaternion()).invert()).normalize(); h.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(e, ang)); }
  /** Los huesos que gesticulan vuelven a su postura antes de cada cuadro: la animación no siempre los reescribe. */
  private reposo = new Map<number, T.Quaternion>();
  private soltarGesto() { for (const [i, q] of this.reposo) this.huesos[i].quaternion.copy(q); this.reposo.clear(); }
  private huesos: T.Bone[] = [];

  // ── Retos ─────────────────────────────────────────────────────
  prepararReto(m: Mundo) { this.cerrarReto(); this.ruta = []; this.marca.visible = false; this.reto = crearReto(m, this.zonas[m].reto); this.reto.estrecho = this.c.aspect < 0.95; const suelto = this.zonas[m].grupo.getObjectByName("suelto"); if (suelto) suelto.visible = false; this.orbitas[m].visible = false; this.faseReto = "listo"; this.volar(); this.avisarReto(); }
  empezarReto() { if (this.reto) { this.faseReto = "jugando"; this.avisarReto(); } }
  terminarReto() { if (this.reto && this.faseReto !== "fin") { this.reto.fin = true; this.faseReto = "fin"; this.avisarReto(); } }
  cerrarReto() { if (!this.reto) return; this.reto.cerrar(); const suelto = this.zonas[this.reto.mundo].grupo.getObjectByName("suelto"); if (suelto) suelto.visible = true; this.orbitas[this.reto.mundo].visible = true; this.reto = null; this.volar(); }
  get retoActual() { return this.reto; }
  private avisarReto() { const r = this.reto!; this.op.alReto?.({ mundo: r.mundo, fase: this.faseReto, tiempo: Math.ceil(r.tiempo), puntos: r.puntos, aviso: r.aviso, regalo: r.regalo() }); }

  // ── Cámara ────────────────────────────────────────────────────
  private pose() {
    const vert = this.c.aspect < 0.95, ojo = new T.Vector3(), mira = new T.Vector3();
    if (this.reto) { const k = CAMARA[this.reto.mundo], [x, z] = LUGAR[this.reto.mundo], l = vert ? { voley: 1.35, taller: 1.3, azotea: 1.3, observatorio: 1.95 }[this.reto.mundo] : 1; mira.set(x + k.mira[0], k.mira[1], z + k.mira[2]); ojo.set(x + k.ojo[0], k.ojo[1], z + k.ojo[2]).sub(mira).multiplyScalar(l).add(mira); return { ojo, mira }; }
    if (this.vista === "portada") { const b = this.quieto ? 0 : Math.sin(this.t * 0.16) * 0.5; if (this.op.dueno) { const f = this.t * (this.quieto ? 0 : 0.03); ojo.set(Math.sin(f) * (vert ? 46 : 34), 17, Math.cos(f) * (vert ? 46 : 34)); mira.set(0, 1.5, 0); } else if (vert) { ojo.set(0.6 + b * 0.5 + this.raton2.x * 0.3, 1.9, 8.3); mira.set(0, 0.62, 0); } else { ojo.set(1.5 + b + this.raton2.x * 0.7, 1.75 - this.raton2.y * 0.35, 6.3); mira.set(-1.75, 1.95, 0); } return { ojo, mira }; }
    if (this.cine) { const x = this.t - this.cine.t0, h = this.op.anfitrion ? 2.0 : 2.32, cerca = new T.Vector3(vert ? 0 : -0.62, h - 0.02, vert ? 4.5 : 3.5), objetivo = new T.Vector3(vert ? 0 : 0.28, h - (vert ? 0.42 : 0.2), 0);
      if (this.cine.fase === "golpe") { const k = Math.min(1, x / 0.95), e = 1 - Math.pow(1 - k, 5) * Math.cos(k * 2.2); ojo.lerpVectors(new T.Vector3(-13, 27, 62), cerca, e); mira.lerpVectors(new T.Vector3(0, 5, 0), objetivo, Math.min(1, k * 1.6)); const tem = Math.max(0, 1 - Math.abs(x - 0.98) / 0.34) * 0.13; ojo.x += Math.sin(x * 70) * tem; ojo.y += Math.cos(x * 83) * tem; return { ojo, mira }; }
      if (this.cine.fase === "habla") { ojo.copy(cerca); ojo.z -= Math.min(0.55, x * 0.085); ojo.x += Math.sin(x * 0.5) * 0.12; mira.copy(objetivo); return { ojo, mira }; }
    }
    const z = this.zona; if (z) { const k = PLANO[z], ce = this.zonas[z].centro, d = k.dist * this.zoom * (vert ? 1.5 : 1); mira.set(ce.x, k.y, ce.z + k.z); mira.x += (this.pos.x - ce.x) * 0.14; mira.z += (this.pos.z - ce.z) * 0.1; if (vert) mira.y -= 0.9; const g = this.giro + this.ladeo(), al = this.alza + (vert ? 0.08 : 0); ojo.set(Math.sin(g) * Math.cos(al), Math.sin(al), Math.cos(g) * Math.cos(al)).multiplyScalar(d).add(mira); return { ojo, mira }; }
    const d = (vert ? 15.5 : 12.5) * this.zoom; mira.copy(this.pos); mira.y = 1.6; if (vert) mira.y -= 0.6; ojo.set(Math.sin(this.giro) * Math.cos(this.alza), Math.sin(this.alza), Math.cos(this.giro) * Math.cos(this.alza)).multiplyScalar(d).add(mira); return { ojo, mira };
  }
  private medir = () => { const w = this.lienzo.clientWidth || 1, h = this.lienzo.clientHeight || 1; this.movil = w < 760; const pr = Math.min(devicePixelRatio, [1, 1.3, this.movil ? 1.6 : 1.75][this.nivel]); this.r.setPixelRatio(pr); this.r.setSize(w, h, false); this.comp.setPixelRatio(pr); this.comp.setSize(w, h); this.bloom.setSize((w * pr) / 2, (h * pr) / 2); this.c.aspect = w / h; this.c.fov = w / h < 0.95 ? 46 : 38; this.c.updateProjectionMatrix(); };
  private get px() { return this.r.getPixelRatio(); }

  private eventos() {
    const l = this.lienzo, rayo = new T.Raycaster(), n = new T.Vector2(), suelo = new T.Plane(new T.Vector3(0, 1, 0), 0), q = new T.Vector3(); let x0 = 0, y0 = 0, xa = 0, ya = 0, baja = false, pel = 0; const dedos = new Map<number, [number, number]>();
    const apuntar = (e: PointerEvent) => { const b = l.getBoundingClientRect(); n.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); rayo.setFromCamera(n, this.c); };
    const carta = () => { const h = rayo.intersectObjects([...this.piezas.values()].map((p) => p.nodo), true).find((o) => o.object.userData.id); return h?.object.userData.id as string | undefined; };
    const on = (o: EventTarget, t: string, f: (e: never) => void, op: AddEventListenerOptions = { passive: true }) => { o.addEventListener(t, f as EventListener, op); this.limpiar.push(() => o.removeEventListener(t, f as EventListener, op)); };
    on(l, "pointerdown", (e: PointerEvent) => { dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 2) { const [a, b] = [...dedos.values()]; pel = Math.hypot(a[0] - b[0], a[1] - b[1]); } baja = true; x0 = xa = e.clientX; y0 = ya = e.clientY; if (this.reto && this.faseReto === "jugando") { apuntar(e); this.e.updateMatrixWorld(); this.reto.tocar(rayo); this.avisarReto(); } try { l.setPointerCapture(e.pointerId); } catch { /* puntero suelto */ } });
    on(window, "pointermove", (e: PointerEvent) => { this.raton.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); if (dedos.has(e.pointerId)) dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 2) { this.soltarArco(); const [a, b] = [...dedos.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); this.zoom = T.MathUtils.clamp((this.zoom * pel) / Math.max(20, d), 0.5, 2.1); pel = d; x0 = -99; return; } if (baja && this.vista === "explorar" && !this.reto) { if (Math.hypot(e.clientX - x0, e.clientY - y0) <= 8) return; this.soltarArco(); this.giro -= (e.clientX - xa) * 0.006; this.alza = T.MathUtils.clamp(this.alza + (e.clientY - ya) * 0.004, 0.06, 1.3); xa = e.clientX; ya = e.clientY; } else if (e.target === l && e.pointerType === "mouse" && !this.reto) { apuntar(e); l.style.cursor = carta() ? "pointer" : this.vista === "explorar" ? "grab" : "default"; } });
    const fin = (e: PointerEvent) => { dedos.delete(e.pointerId); if (!baja) return; baja = false; if (e.type === "pointercancel" || Math.hypot(e.clientX - x0, e.clientY - y0) > 8 || this.reto || e.target !== l) return; apuntar(e); if (this.cine) return; const id = carta(); if (id) return this.op.alTocar?.(id); if (this.vista === "explorar" && rayo.ray.intersectPlane(suelo, q)) { if (this.pisable(q.x, q.z)) this.caminoA(q.x, q.z); } };
    on(window, "pointerup", fin); on(window, "pointercancel", fin);
    on(l, "wheel", (e: WheelEvent) => { if (this.vista !== "explorar" || this.reto) return; e.preventDefault(); this.soltarArco(); this.zoom = T.MathUtils.clamp(this.zoom * (1 + e.deltaY * 0.0011), 0.5, 2.1); }, { passive: false });
    const kk: Record<string, string> = { arrowup: "w", arrowdown: "s", arrowleft: "a", arrowright: "d", w: "w", a: "a", s: "s", d: "d", shift: "shift", q: "q", e: "e", "+": "+", "=": "+", "-": "-", r: "r", f: "f" };
    on(window, "keydown", (e: KeyboardEvent) => { const k = kk[e.key.toLowerCase()], o = e.target as HTMLElement; if (!k || this.vista !== "explorar" || this.reto || document.querySelector("dialog[open]") || /INPUT|TEXTAREA|SELECT/.test(o.tagName)) return; if (e.ctrlKey || e.metaKey || e.altKey || this.cine) return; if (k !== "shift") { e.preventDefault(); this.soltarArco(); } this.tecla.add(k); if ("wasd".includes(k)) { this.ruta = []; this.marca.visible = false; } }, {}); on(window, "keyup", (e: KeyboardEvent) => { const k = kk[e.key.toLowerCase()]; if (k) this.tecla.delete(k); }); on(window, "blur", () => this.tecla.clear());
    const ro = new ResizeObserver(this.medir); ro.observe(l); this.limpiar.push(() => ro.disconnect());
  }

  private andar(dt: number) {
    const a = this.yo; if (!a) return; const d = new T.Vector3(); let corre = this.tecla.has("shift");
    if (this.vista === "explorar" && !this.reto && (!this.cine || this.cine.fase === "camina")) { this.girarConMandos(dt); const x = (this.tecla.has("d") ? 1 : 0) - (this.tecla.has("a") ? 1 : 0), y = (this.tecla.has("s") ? 1 : 0) - (this.tecla.has("w") ? 1 : 0); if (x || y) d.set(x * Math.cos(this.giro) + y * Math.sin(this.giro), 0, -x * Math.sin(this.giro) + y * Math.cos(this.giro)).clampLength(0, 1); else if (this.ruta.length) { d.copy(this.ruta[0]).sub(this.pos).setY(0); const l = d.length(); if (l < 0.35) { this.ruta.shift(); if (!this.ruta.length) this.marca.visible = false; } d.normalize(); corre ||= this.ruta.length > 1 || l > 5; } }
    const v = d.length() * (corre ? 7.6 : 4.2); a.v += (v - a.v) * Math.min(1, dt * 9); if (v > 0.05) { const p0 = this.pos.clone(); this.pos.addScaledVector(d, v * dt); this.chocar(this.pos); if (!this.pisable(this.pos.x, this.pos.z)) { const p = new T.Vector3(this.pos.x, 0, p0.z); if (this.pisable(p.x, p.z)) this.pos.copy(p); else { p.set(p0.x, 0, this.pos.z); this.pos.copy(this.pisable(p.x, p.z) ? p : p0); } } if (this.ruta.length && this.pos.distanceTo(p0) < v * dt * 0.12) { this.atasco += dt; if (this.atasco > 0.5) { this.ruta.shift(); this.atasco = 0; if (!this.ruta.length) this.marca.visible = false; } } else this.atasco = 0; let g = Math.atan2(d.x, d.z) - this.rumbo; g = Math.atan2(Math.sin(g), Math.cos(g)); this.rumbo += g * Math.min(1, dt * 10); }
    a.g.position.x = this.pos.x; a.g.position.z = this.pos.z; a.g.position.y = this.op.dueno && Math.hypot(this.pos.x, this.pos.z) < 1.9 ? 0.4 : 0.07; a.g.rotation.y = this.rumbo; a.g.visible = !this.reto && (this.op.dueno || !this.cine || this.cine.fase === "camina");
    if (a.mezcla) { if (this.t > this.saludo) this.animar(a, a.v > 5.4 ? "run" : a.v > 0.35 ? "walk" : "idle"); } else moverAvatar(a.g, this.t, a.v / 4);
    const z = this.vista === "explorar" ? this.en(this.pos.x, this.pos.z) : null; if (z !== this.zona) { this.zona = z; this.giro = 0; this.zoom = 1; this.alza = z ? PLANO[z].alza : 0.5; this.arco = z && !this.quieto && !this.cine ? { t0: this.t, desde: PLANO[z].arco } : null; this.volar(z ? 1.15 : 1.3); if (z) efecto("llegada"); ambientar(z); this.op.alZona?.(z); }
    if (a.v > 0.6 && !this.reto) { this.zancada += a.v * dt; if (this.zancada > 1.35) { this.zancada = 0; efecto("paso"); } }
  }
  private zancada = 0; private arco: { t0: number; desde: number } | null = null;
  /** Cuánto le falta girar a la cámara para quedar de frente. */
  private ladeo() { const a = this.arco; if (!a) return 0; const k = Math.min(1, (this.t - a.t0) / GIRO_LLEGADA); if (k >= 1) { this.arco = null; return 0; } return a.desde * (1 - k * k * (3 - 2 * k)); }
  /** Si la persona toma los mandos, la vista se queda donde está y deja de girar sola. */
  private soltarArco() { this.giro += this.ladeo(); this.arco = null; } private durVuelo = 2; private vuelta = 0; private atasco = 0; private letrero: T.Object3D;

  private v = new T.Vector3(); private q = new T.Quaternion(); private qi = new T.Quaternion();
  private moverCartas(dt: number) {
    let frente: { p: Pieza; d: number } | null = null; if (this.cine) { this.op.alPasar?.(null); } const zv = this.vista === "portada" ? "plaza" : this.zona ?? "plaza";
    const cu: Record<string, number> = {}; for (const p of this.piezas.values()) cu[p.zona] = (cu[p.zona] ?? 0) + 1;
    for (const p of this.piezas.values()) {
      const o = this.orbitas[p.zona], plaza = p.zona === "plaza", c1 = plaza ? 7 : 10, k = p.i < c1 ? 0 : 1, n = k ? Math.max(6, cu[p.zona] - c1) : Math.min(c1, Math.max(5, cu[p.zona])), R = (plaza ? 3.7 : 4.9) + (k ? (plaza ? 0.8 : 1) : 0), f = ((p.i - k * c1) / n) * TAU + this.t * (this.quieto ? 0 : 0.1) * (k ? -0.75 : 1) + (plaza ? 0.5 : 0), tom = this.tomada === p.carta.id && (p.zona === zv || !this.piezas.has(`${zv}|${p.carta.id}`));
      this.v.set(Math.sin(f) * R, Math.sin(this.t * 0.8 + p.i * 1.7) * 0.13, Math.cos(f) * R); let esc = plaza ? 0.62 : 0.86; const s = suave((this.t - p.llega) / 2.6); o.updateMatrixWorld(); if (s < 1) { const ini = o.worldToLocal(this.c.localToWorld(new T.Vector3(0, -0.6, -4))); this.v.lerpVectors(ini, this.v.clone(), s); }
      if (tom) { o.worldToLocal(this.c.localToWorld(this.v.set(0, -0.1, -3.4))); esc = 1.05; } const kk = s < 1 && !tom ? 1 : 1 - Math.exp(-dt * (tom ? 6 : 9)); if (!tom && s >= 1 && p.nodo.userData.ok && p.nodo.getWorldPosition(new T.Vector3()).distanceTo(this.c.position) < 5.2) esc = 0.001; // no tapar la cámara
      if (p.nodo.userData.ok) p.nodo.position.lerp(this.v, kk); else { p.nodo.position.copy(this.v); p.nodo.userData.ok = 1; } p.nodo.scale.setScalar(p.nodo.scale.x + (esc - p.nodo.scale.x) * Math.min(1, dt * 5));
      this.q.copy(o.getWorldQuaternion(this.qi).invert()).multiply(this.c.quaternion); p.nodo.quaternion.slerp(this.q, 0.18); p.sobre.rotation.set(-0.18, s < 1 ? (1 - s) * 9 : Math.sin(f) * 0.3, Math.sin(this.t * 0.7 + p.i) * 0.06); if (p.muneco) { p.muneco.rotation.y = Math.sin(this.t * 0.6 + p.i) * 0.25; (p.muneco.userData.cabeza as T.Group).rotation.z = Math.sin(this.t * 1.1 + p.i * 2) * 0.07; const b = p.muneco.userData.brazos as T.Group[]; b[1].rotation.z = p.i % 3 === 0 ? 2.3 + Math.sin(this.t * 6 + p.i) * 0.35 : 0.24; }
      if (p.carta.frase && p.zona === zv && !this.tomada) { const d = p.nodo.getWorldPosition(this.v).distanceTo(this.c.position); if (!frente || d < frente.d) frente = { p, d }; }
    }
    if (this.op.alPasar && this.t > this.pasoAviso) { this.pasoAviso = this.t + 0.033; if (frente && !this.reto && !this.cine && this.viaje >= 1) { frente.p.nodo.getWorldPosition(this.v); this.v.y -= 0.62 * frente.p.nodo.scale.x; this.v.project(this.c); this.op.alPasar(Math.abs(this.v.x) < 0.93 && Math.abs(this.v.y) < 0.8 ? { id: frente.p.carta.id, x: (this.v.x * 0.5 + 0.5) * this.lienzo.clientWidth, y: (-this.v.y * 0.5 + 0.5) * this.lienzo.clientHeight } : null); } else this.op.alPasar(null); }
  }

  /** Si el equipo no llega a 34 cuadros por segundo, baja la calidad por pasos. */
  private vigilar(ms: number) { if (document.hidden || ms > 400) return; this.muestras.push(ms); if (this.muestras.length < 45) return; const m = this.muestras.sort((a, b) => a - b)[22]; this.muestras = []; if (m > 29 && this.nivel > 0) { this.nivel--; if (this.nivel === 0) this.bloom.enabled = false; this.medir(); } }

  private bucle = () => {
    if (!this.viva || this.pausada) return; this.cuadro = requestAnimationFrame(this.bucle); const a = performance.now(), ms = a - this.antes; this.antes = a; this.vigilar(ms); this.paso(Math.min(0.05, ms / 1000)); if (this.nivel > 0 && this.vuelta++ % (this.nivel === 2 ? 2 : 5) === 0) this.r.shadowMap.needsUpdate = true; this.comp.render();
  };
  /** Adelanta la simulación sin dibujar (para capturas y pruebas). */
  adelantar(seg: number) { for (let i = 0; i < seg * 30; i++) this.paso(1 / 30); }
  private paso(dt: number) {
    this.bloom.strength += ((this.vista === "portada" && !this.op.dueno ? 0.1 : this.cine && this.cine.fase !== "camina" ? 0.09 : 0.25) - this.bloom.strength) * Math.min(1, dt * 2);
    this.t += dt; this.raton2.lerp(this.raton, 1 - Math.exp(-dt * 3));
    this.cielo.anima(this.quieto ? 0 : this.t, this.quieto ? 0 : dt, this.px); for (const m of this.op.activas) this.zonas[m].anima(this.quieto ? 0 : this.t, dt); this.andar(dt); if (this.abel && this.abel !== this.yo) { if (this.abel.mezcla) { if (this.t > this.saludo) this.animar(this.abel, this.salida ? "walk" : "idle"); } else moverAvatar(this.abel.g, this.t, this.salida ? 0.6 : 0); const h = this.salida ? this.abel.g.rotation.y : this.cine ? 0 : this.vista === "explorar" ? Math.atan2(this.pos.x - this.abel.g.position.x, this.pos.z - this.abel.g.position.z) : this.c.aspect < 0.95 ? 0.05 : 0.12; let g = h - this.abel.g.rotation.y; g = Math.atan2(Math.sin(g), Math.cos(g)); this.abel.g.rotation.y += g * Math.min(1, dt * 2.4); } if (this.yo && !this.op.dueno && this.vista === "portada") this.yo.g.visible = false; this.pasoCine(dt); this.soltarGesto(); this.abel?.mezcla?.update(dt); this.gesticular(); this.marca.scale.setScalar(1 + Math.sin(this.t * 6) * 0.12);
    if (this.reto) { this.e.updateMatrixWorld(); if (this.faseReto === "jugando") { this.reto.avanzar(dt, this.t); if (this.reto.fin) { this.faseReto = "fin"; this.avisarReto(); } else if (this.t > this.avisoReto) { this.avisoReto = this.t + 0.2; this.avisarReto(); } } }
    const p = this.pose(); if (this.viaje < 1) { this.viaje = Math.min(1, this.viaje + dt / (this.reto ? 1.1 : this.durVuelo)); const k = entreSuave(this.viaje); this.ojo.lerpVectors(this.ojo0, p.ojo, k); this.ojo.y += Math.sin(k * Math.PI) * this.ojo0.distanceTo(p.ojo) * 0.16; this.mira.lerpVectors(this.mira0, p.mira, k); } else { const k = this.quieto || (this.cine && this.cine.fase !== "camina") ? 1 : 1 - Math.exp(-dt * (this.cine ? 1.9 : 5)); this.ojo.lerp(p.ojo, k); this.mira.lerp(p.mira, k); } this.c.position.copy(this.ojo); this.c.lookAt(this.mira); this.c.updateMatrixWorld(); this.moverCartas(dt);
    for (const k of ["plaza", ...this.op.activas] as const) { const o = this.orbitas[k]; o.visible = this.reto?.mundo !== k && (k === this.zona || (k === "plaza" && !this.zona) || o.position.distanceTo(this.c.position) > 8.5); } // un anillo ajeno no debe cruzar la cámara
    this.letrero.visible = this.vista !== "portada" || this.op.dueno || this.c.aspect >= 0.95; for (const m of this.op.activas) { const r = this.zonas[m].grupo.getObjectByName("rotulo"); if (r) r.visible = this.vista === "explorar" && !this.zona && !this.reto && !this.cine; }
    this.despejar();
    const ahora = Date.now(), doce = ahora > MEDIANOCHE && ahora < MEDIANOCHE + 180000; if (!this.quieto && this.t > this.prox) { this.fuegos.lanzar(this.t, this.px, undefined, undefined, undefined, doce ? 1.4 : 1); this.prox = this.t + (doce ? 0.35 : 2.4 + Math.random() * 3); } this.fuegos.anima(this.t);
  }
  /** Con la cámara baja, un módulo vecino puede quedar delante: se aparta mientras estorbe. Las luces no se tocan (obligaría a recompilar). */
  private despejar() {
    const o = this.ojo, m = this.mira, dx = m.x - o.x, dz = m.z - o.z, l2 = dx * dx + dz * dz || 1;
    for (const k of this.op.activas) {
      const [x, z] = LUGAR[k], t = T.MathUtils.clamp(((x - o.x) * dx + (z - o.z) * dz) / l2, 0, 0.7), estorba = !!this.zona && !this.reto && k !== this.zona && Math.hypot(o.x + dx * t - x, o.z + dz * t - z) < 7.5;
      if (estorba === this.apartadas.has(k)) continue; if (estorba) this.apartadas.add(k); else this.apartadas.delete(k);
      for (const h of this.zonas[k].grupo.children) { if (h instanceof T.Light) continue; if (estorba) { h.userData.antes = h.visible; h.visible = false; } else h.visible = h.userData.antes ?? true; }
    }
  }
  private apartadas = new Set<Mundo>();
  pausar(v: boolean) { if (this.pausada === v) return; this.pausada = v; if (!v && this.lista) { this.antes = performance.now(); this.bucle(); } }
  destruir() { this.viva = false; ambientar(null); cancelAnimationFrame(this.cuadro); this.limpiar.forEach((f) => f()); this.comp.dispose(); this.r.dispose(); this.r.forceContextLoss(); }
}
export { MUNDOS };
