import { LIMITES, limpiar, registro } from "./config.ts"
import { MUNDOS, type Mundo, type Secreto } from "./tipos.ts"

export function secretosBase(esAbel:boolean):Record<Mundo,Secreto> {
  if (!esAbel) return {
    taller:{titulo:"Una idea", texto:"A veces basta una conversación para empezar algo nuevo."},
    voley:{titulo:"En equipo", texto:"Lo mejor de jugar es tener con quién celebrar."},
    azotea:{titulo:"En casa", texto:"Qué bonito tener un rato para conversar sin apuro."},
    observatorio:{titulo:"Un deseo", texto:"Que este año nos regale más noches para mirar las estrellas."}
  }
  return {
    taller:{titulo:"Cómo trabajo", texto:"Uso varias IA a la vez: unas investigan, otras escriben código y yo decido. Diseñar hoy es dirigir un equipo."},
    voley:{titulo:"Mi lugar feliz", texto:"Si me ves en una cancha de vóley, me ves feliz. Rétame cuando quieras."},
    azotea:{titulo:"Algo que pocos saben", texto:"Antes de diseñar interfaces programaba apps. Por eso me gusta entender cómo funciona todo por dentro."},
    observatorio:{titulo:"Una noche espacial", texto:"En 2020 mi equipo IkaDevs quedó segundo en ActInSpace, una hackathon espacial. Yo lideraba."}
  }
}

export function completarSecretos(parcial:unknown, esAbel:boolean) {
  const base = secretosBase(esAbel)
  const datos = registro(parcial)
  for (const mundo of MUNDOS) {
    const secreto = registro(datos[mundo])
    base[mundo] = {
      titulo:limpiar(secreto.titulo,LIMITES.secreto.titulo,base[mundo].titulo),
      texto:limpiar(secreto.texto,LIMITES.secreto.texto,base[mundo].texto)
    }
  }
  return base
}
