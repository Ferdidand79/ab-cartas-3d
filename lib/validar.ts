import { revisarTexto } from "./filtro.ts"
import { registro } from "./config.ts"
import {
  ACCESORIOS, BARBAS, COLORES_PELO, COMPANEROS, CUERPOS, GESTOS, PELOS, PIELES,
  PRENDAS, ROPAS, SILUETAS, MAX_ESTRELLAS, MAX_NOMBRE_CONSTELACION, MAX_PUNTOS,
  type Avatar, type Regalo
} from "./tipos.ts"

const indices = {
  piel:PIELES.length, pelo:PELOS.length, colorPelo:COLORES_PELO.length,
  ropa:ROPAS.length, accesorio:ACCESORIOS.length, gesto:GESTOS.length,
  cuerpo:CUERPOS.length, silueta:SILUETAS.length, prenda:PRENDAS.length,
  barba:BARBAS.length, companero:COMPANEROS.length
}
const opcionales = ["cuerpo","silueta","prenda","barba","companero"]

export function avatar(valor:unknown):valor is Avatar {
  const datos = registro(valor)
  return Object.keys(datos).every(k=>Object.hasOwn(indices,k)) && Object.entries(indices).every(([k,max])=>{
    if (!Object.hasOwn(datos,k)) return opcionales.includes(k)
    const n = datos[k]
    return typeof n==="number" && Number.isInteger(n) && n>=0 && n<max
  })
}

export function puntosValidos(n:unknown):n is number {
  return typeof n==="number" && Number.isInteger(n) && n>=0 && n<=MAX_PUNTOS
}

export function validarRegalo(valor:unknown):Regalo|null {
  const datos = registro(valor)
  const {tipo,puntos,nombre,estrellas} = datos
  const claves = Object.keys(datos)
  if (tipo==="voley" || tipo==="bugs" || tipo==="uvas") {
    return claves.length===2 && puntosValidos(puntos) ? {tipo,puntos} : null
  }
  if (tipo!=="constelacion" || claves.some(k=>!["tipo","nombre","estrellas"].includes(k)) ||
      !Array.isArray(estrellas) || estrellas.length<3 || estrellas.length>MAX_ESTRELLAS) return null
  const pares:[number,number][] = []
  for (const par of estrellas) {
    if (!Array.isArray(par) || par.length!==2) return null
    const [x,y] = par
    if (![x,y].every(n=>Number.isFinite(n) && n>=0 && n<=1)) return null
    pares.push([Math.round(x*1000)/1000,Math.round(y*1000)/1000])
  }
  const titulo = typeof nombre==="string" ? nombre.trim() : ""
  return {tipo,estrellas:pares,nombre:titulo && titulo.length<=MAX_NOMBRE_CONSTELACION &&
    !titulo.includes("\0") && revisarTexto(titulo).nivel==="ok" ? titulo : "Sin nombre"}
}
