import { MUNDOS, type Config } from "./tipos.ts"

export const LIMITES = {
  titulo:70, presentacion:220, bienvenida:110, gustos:8, herramientas:8,
  item:24, zona:{nombre:24, lema:140, pregunta:110}, meta:{min:20,max:2000},
  secreto:{titulo:50,texto:240}
} as const

export function configBase(nombre:string, esAbel:boolean):Config {
  return {
    titulo: `Feliz Año Nuevo, soy ${esAbel ? "Abel" : nombre}. Déjame unas palabras`,
    presentacion: esAbel
      ? "Diseño productos digitales y este año la IA cambió mi forma de crear. Recorre mi mundo y déjame algo tuyo."
      : "Este año compartí momentos que quiero guardar. Recorre mi mundo y déjame algo tuyo.",
    bienvenida:"Feliz Año Nuevo con todos. Gracias por ser parte de mi 2026.",
    gustos: esAbel ? ["Vóley","Diseño UX/UI","Inteligencia artificial","Enseñar"] : [],
    herramientas: esAbel ? ["Claude","Codex","Gemini","NotebookLM","Figma","ChatGPT","Obsidian"] : [],
    zonas:{
      taller:{
        nombre:esAbel ? "El taller de IA" : "El taller",
        lema:esAbel ? "Aquí diseño y construyo con IA todos los días." : "Aquí guardo las ideas que quiero hacer realidad.",
        pregunta:"¿Qué deberíamos crear juntos el 2027?", meta:150, activa:true
      },
      voley:{
        nombre:"La cancha",
        lema:esAbel ? "El vóley es de las cosas que más amo." : "Aquí celebramos lo que logramos en equipo.",
        pregunta:"¿Qué jugada o qué día en equipo no se te olvida?", meta:100, activa:true
      },
      azotea:{nombre:"La casa", lema:"La puerta está abierta. Siéntate y cuéntame.", pregunta:"¿Qué te gustaría que recuerde de este 2026?", meta:80, activa:true},
      observatorio:{nombre:"El mirador", lema:"Un espacio libre para lo que quieras decir.", pregunta:"¿Qué momento guardarías para siempre?", meta:50, activa:true}
    }
  }
}

export function registro(valor:unknown):Record<string,unknown> {
  return valor && typeof valor==="object" && !Array.isArray(valor) ? valor as Record<string,unknown> : {}
}

export function limpiar(valor:unknown, max:number, base="") {
  const texto = typeof valor==="string" ? valor.replaceAll("\0","").trim() : ""
  return (texto || base).slice(0,max).replace(/[\uD800-\uDBFF]$/,"").trimEnd()
}

function lista(valor:unknown, max:number, base:string[]) {
  if (!Array.isArray(valor)) return base
  return valor.map(item=>limpiar(item,LIMITES.item)).filter(Boolean).slice(0,max)
}

export function completarConfig(parcial:unknown, nombre:string, esAbel:boolean):Config {
  const base = configBase(nombre,esAbel)
  const datos = registro(parcial)
  const zonas = registro(datos.zonas)
  for (const mundo of MUNDOS) {
    const zona = registro(zonas[mundo])
    const original = base.zonas[mundo]
    const meta = typeof zona.meta==="number" && Number.isFinite(zona.meta) ? Math.round(zona.meta) : original.meta
    base.zonas[mundo] = {
      nombre:limpiar(zona.nombre,LIMITES.zona.nombre,original.nombre),
      lema:limpiar(zona.lema,LIMITES.zona.lema,original.lema),
      pregunta:limpiar(zona.pregunta,LIMITES.zona.pregunta,original.pregunta),
      meta:Math.max(LIMITES.meta.min,Math.min(LIMITES.meta.max,meta)),
      activa:typeof zona.activa==="boolean" ? zona.activa : original.activa
    }
  }
  return {
    titulo:limpiar(datos.titulo,LIMITES.titulo,base.titulo),
    presentacion:limpiar(datos.presentacion,LIMITES.presentacion,base.presentacion),
    bienvenida:limpiar(datos.bienvenida,LIMITES.bienvenida,base.bienvenida),
    gustos:lista(datos.gustos,LIMITES.gustos,base.gustos),
    herramientas:lista(datos.herramientas,LIMITES.herramientas,base.herramientas),
    zonas:base.zonas
  }
}
