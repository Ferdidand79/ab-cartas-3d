import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"

function derivar(codigo:string, sal:string) {
  return new Promise<Buffer>((resolve,reject)=>{
    scrypt(codigo,sal,64,(error,clave)=>error ? reject(error) : resolve(clave))
  })
}

export async function hashCodigo(codigo:string) {
  const sal = randomBytes(16).toString("hex")
  return sal + "." + (await derivar(codigo,sal)).toString("hex")
}

export async function verificarCodigo(codigo:string, hash?:string) {
  const [sal,valor] = hash?.split(".") ?? ["sin-espacio",""]
  const clave = await derivar(codigo,sal)
  const esperado = Buffer.from(valor,"hex")
  return esperado.length === clave.length && timingSafeEqual(clave,esperado)
}

export function firmar(valor:string) {
  const secreto = process.env.SESSION_SECRET
  if (!secreto && process.env.NODE_ENV === "production") throw new Error("Falta SESSION_SECRET en producción")
  return createHmac("sha256", secreto || "secreto-local-ab").update(valor).digest("hex")
}

const nombre = "ab_panel"
const duracion = 30*86400

// Un equipo que ya entró con el código queda reconocido: el tope de intentos de extraños nunca deja fuera al dueño.
const marca = (id:string)=>"ab_eq_"+id.slice(0,8)
export async function recordarEquipo(id:string) {
  (await cookies()).set(marca(id),firmar("equipo:"+id),{httpOnly:true,sameSite:"lax",secure:process.env.NODE_ENV==="production",path:"/",maxAge:365*86400})
}
export async function equipoConocido(id:string) {
  const valor = Buffer.from((await cookies()).get(marca(id))?.value ?? ""), esperado = Buffer.from(firmar("equipo:"+id))
  return valor.length===esperado.length && timingSafeEqual(valor,esperado)
}

type Leer = (id:string)=>Promise<number|null>

/** `version` es la columna espacios.sesion: al subirla, todas las sesiones abiertas dejan de valer. */
export async function abrirSesion(id:string|null, version = 0) {
  const datos = id + "." + version + "." + (Date.now()+duracion*1000)
  const valor = id ? datos+"."+firmar("sesion:"+datos) : ""
  const jar = await cookies()
  jar.set(nombre,valor,{httpOnly:true,sameSite:"lax",secure:process.env.NODE_ENV==="production",path:"/",maxAge:id ? duracion : 0})
}

export async function espacioDeSesion(leerVersion:Leer) {
  const valor = (await cookies()).get(nombre)?.value
  if (!valor) return null
  const [id,version,vence,firma,...resto] = valor.split(".")
  if (resto.length || !/^[a-f0-9-]{36}$/.test(id) || !/^\d+$/.test(version) || !/^\d+$/.test(vence) || Number(vence)<=Date.now()) return null
  const esperada = Buffer.from(firmar("sesion:"+id+"."+version+"."+vence))
  const recibida = Buffer.from(firma ?? "")
  if (recibida.length!==esperada.length || !timingSafeEqual(recibida,esperada)) return null
  return await leerVersion(id)===Number(version) ? id : null
}
