import type { Avatar, CartaPublica, Mundo, Tema } from "./tipos.ts";

export const FICHAS_TEMA: Record<Tema, { nombre: string; corto: string; ayuda: string; sobre: string; sello: string }> = {
  recuerdo: { nombre: "Un recuerdo juntos", corto: "Recuerdo", ayuda: "¿Te acuerdas de cuando…", sobre: "#f6ead2", sello: "#223f85" },
  deseo: { nombre: "Un deseo para el 2027", corto: "Deseo", ayuda: "Para este año te deseo…", sobre: "#a9d6ff", sello: "#e09a1a" },
  saludo: { nombre: "Un saludo", corto: "Saludo", ayuda: "Solo pasaba a decirte…", sobre: "#f2c46a", sello: "#1b316a" },
  historia: { nombre: "Una historia", corto: "Historia", ayuda: "Había una vez…", sobre: "#c9b8ff", sello: "#4b2f8f" },
  gracias: { nombre: "Un agradecimiento", corto: "Gracias", ayuda: "Gracias por…", sobre: "#f3b8a8", sello: "#8c2f45" },
};

/** «El taller de IA» dentro de una frase: solo baja la primera letra. */
export const enFrase = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** Bienvenida del anfitrión: siempre hay al menos una carta en el anillo. No se guarda ni se cuenta. */
export const bienvenida = (nombre: string, avatar: Avatar, mundo: Mundo, frase: string): CartaPublica => ({ id: "bienvenida", mundo, tema: "gracias", autor: nombre, avatar, frase, regalo: null, creada: "2026-12-31T17:00:00.000Z" });

/** Medianoche del 1 de enero de 2027 en Lima (UTC-5). */
export const MEDIANOCHE = Date.UTC(2027, 0, 1, 5, 0, 0);
