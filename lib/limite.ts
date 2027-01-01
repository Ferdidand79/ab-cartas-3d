import { consulta } from "./db.ts"
import { firmar } from "./sesion.ts"
import { redDe } from "./seguridad.ts"

export async function permitido(req:Request, accion:string, max:number, minutos:number) {
  const ip = (req.headers.get("x-vercel-forwarded-for") ?? req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for"))?.split(",")[0] ?? "" // en Vercel las escribe la plataforma, no el visitante
  const clave = firmar("limite:"+accion+":"+redDe(ip))
  await consulta("DELETE FROM intentos WHERE momento < now() - interval '1 day'")
  // Cada cupo se reserva de forma atómica y caduca por separado.
  for (let i=0; i<max; i++) {
    const filas = await consulta(`INSERT INTO intentos (clave,momento) VALUES ($1,now())
      ON CONFLICT (clave) DO UPDATE SET momento=now()
      WHERE intentos.momento <= now() - $2::int * interval '1 minute'
      RETURNING clave`,[clave+"."+i,minutos])
    if (filas.length) return true
  }
  return false
}

/** Tope compartido (por estación o por cuenta), venga de donde venga. Cuenta en ventanas de tiempo fijas. */
export async function cupo(nombre:string, max:number, minutos:number) {
  const clave = firmar("cupo:"+nombre)+":"+Math.floor(Date.now()/(minutos*60000))
  const [fila] = await consulta<{n:number}>(`INSERT INTO intentos (clave,momento,n) VALUES ($1,now(),1)
    ON CONFLICT (clave) DO UPDATE SET n=intentos.n+1 RETURNING n`,[clave])
  return fila.n <= max
}
