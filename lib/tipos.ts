// Contrato compartido entre la interfaz y el servidor. Las listas solo crecen al final: los índices ya guardados no cambian.
export const MUNDOS = ["azotea", "voley", "observatorio", "taller"] as const; // azotea = la casa, observatorio = mirador espacial
export type Mundo = (typeof MUNDOS)[number];

/** Orden en que se muestran los módulos. */
export const ORDEN: readonly Mundo[] = ["taller", "voley", "azotea", "observatorio"];

export const TEMAS = ["recuerdo", "deseo", "saludo", "gracias", "historia"] as const;
export type Tema = (typeof TEMAS)[number];

export const PIELES = ["#f6d3b3", "#e5b08a", "#c98a5e", "#a06a45", "#6e4630", "#fbe3d0", "#d99a6c", "#85553a"] as const;
export const PELOS = ["corto", "lacio", "rizado", "mono", "trenzas", "rapado", "ondas", "afro", "cola", "bob", "copete", "calvo", "coletas", "mohicano"] as const;
export const COLORES_PELO = ["#1b1717", "#4a2f22", "#8a5a33", "#d9a94e", "#9aa3b5", "#c2527a", "#b5442e", "#3f66bd", "#eef0f5", "#6a4bc4"] as const;
export const ROPAS = ["#223f85", "#42a5ff", "#f2c46a", "#d5546a", "#2f8f6b", "#7a5bd0", "#f3f6fb", "#1d2233", "#e8793a", "#8fd3c0"] as const;
export const ACCESORIOS = ["nada", "lentes", "chullo", "gorro-fiesta", "audifonos", "flor", "gorra", "lentes-sol", "corona", "visor", "vincha", "casco", "aretes", "bufanda"] as const;
export const GESTOS = ["sonrisa", "risa", "guino", "sorpresa", "calma", "picaro"] as const;
export const CUERPOS = ["medio", "delgado", "ancho", "alto", "bajito", "fuerte"] as const;
export const SILUETAS = ["neutra", "femenina", "masculina"] as const;
export const PRENDAS = ["chompa", "vestido", "casaca", "camiseta", "terno", "heroe", "overol"] as const;
export const BARBAS = ["nada", "bigote", "barba", "candado"] as const;
export const COMPANEROS = ["nada", "perro", "gato", "robot", "llama", "balon"] as const;

/** Índices dentro de las listas de arriba. Los opcionales valen 0 si faltan (avatares antiguos). */
export interface Avatar {
  piel: number; pelo: number; colorPelo: number; ropa: number; accesorio: number; gesto: number;
  cuerpo?: number; silueta?: number; prenda?: number; barba?: number; companero?: number;
}

/** Lo que alguien logró o creó y le dedica al dueño. */
export type Regalo =
  | { tipo: "voley" | "bugs" | "uvas"; puntos: number }
  | { tipo: "constelacion"; nombre: string; estrellas: [number, number][] };
export const MAX_PUNTOS = 5000, MAX_ESTRELLAS = 14, MAX_NOMBRE_CONSTELACION = 30;
export const RETO_DE: Record<Mundo, Regalo["tipo"]> = { azotea: "uvas", voley: "voley", observatorio: "constelacion", taller: "bugs" };

export type Estado = "publicada" | "retenida" | "oculta" | "archivada"; // retenida = tono pesado: se ve el personaje, nunca su nombre ni su texto

/** Lo que puede ver cualquier visitante. Nunca incluye el cuerpo de la carta. */
export interface CartaPublica {
  id: string; mundo: Mundo; tema: Tema; autor: string | null; avatar: Avatar;
  frase: string | null; creada: string; regalo: Regalo | null;
}
/** Lo que ve solo el dueño. */
export interface CartaPrivada extends CartaPublica {
  texto: string; soloDueno: boolean; estado: Estado; motivos: string[]; leida: boolean; favorita: boolean;
}
export interface NuevaCarta {
  mundo: Mundo; tema: Tema; autor?: string | null; avatar: Avatar;
  texto: string; frase?: string | null; soloDueno: boolean; regalo?: Regalo | null;
}

export interface ConfigZona { nombre: string; lema: string; pregunta: string; meta: number; /** Si está apagada, el módulo no aparece en la estación. */ activa: boolean }
/** Lo que el dueño edita en su panel y ven los visitantes. Los secretos viajan aparte. */
export interface Config { titulo: string; presentacion: string; bienvenida: string; gustos: string[]; herramientas: string[]; zonas: Record<Mundo, ConfigZona> }
export interface Secreto { titulo: string; texto: string }
export interface ConfigDueno extends Config { secretos: Record<Mundo, Secreto> }

export interface Espacio { slug: string; nombre: string; avatar: Avatar; config: Config; /** Versión del saludo grabado; 0 o ausente = saludo por defecto. */ voz?: number }
/** Resumen de una estación creada por otra persona. Nunca incluye cartas. */
export interface Estacion { slug: string; nombre: string; avatar: Avatar; creado: string; cartas: number; ultima: string | null; activas: number; editada: boolean }

export const MAX_TEXTO = 1200;
export const MAX_FRASE = 110;
export const MAX_AUTOR = 40;
