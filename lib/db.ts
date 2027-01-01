import { neon } from "@neondatabase/serverless"
import type { PGlite } from "@electric-sql/pglite"
import { hashCodigo } from "./sesion.ts"

const local = globalThis as typeof globalThis & { abDb?:Promise<PGlite> }
let remoto: ReturnType<typeof neon> | undefined

export async function consulta<T>(sql:string, params:unknown[] = []):Promise<T[]> {
  // En desarrollo se usa SIEMPRE la base local, aunque .env.local traiga la conexión de producción.
  const url = process.env.NODE_ENV === "production" ? process.env.DATABASE_URL : undefined
  if (url) {
    remoto ??= neon(url)
    return await remoto.query(sql,params) as T[]
  }
  if (process.env.NODE_ENV === "production") throw new Error("Falta DATABASE_URL en producción")
  local.abDb ??= import("@electric-sql/pglite").then(async ({PGlite})=>{
    const db = new PGlite("./data-local")
    await db.waitReady
    return db
  }).catch(error=>{
    delete local.abDb
    throw error
  })
  return (await (await local.abDb).query<T>(sql,params)).rows
}

async function preparar() {
  await consulta(`CREATE TABLE IF NOT EXISTS espacios (
    id uuid PRIMARY KEY, slug text UNIQUE NOT NULL, nombre text NOT NULL,
    codigo_hash text NOT NULL, avatar jsonb NOT NULL, creado timestamptz NOT NULL DEFAULT now()
  )`)
  await consulta(`CREATE TABLE IF NOT EXISTS cartas (
    id uuid PRIMARY KEY, espacio_id uuid NOT NULL REFERENCES espacios(id),
    mundo text NOT NULL, tema text NOT NULL, autor text, avatar jsonb NOT NULL,
    texto text NOT NULL, frase text, solo_dueno boolean NOT NULL, estado text NOT NULL,
    motivos jsonb NOT NULL, leida boolean NOT NULL DEFAULT false,
    favorita boolean NOT NULL DEFAULT false, creada timestamptz NOT NULL DEFAULT now()
  )`)
  await consulta("ALTER TABLE espacios ADD COLUMN IF NOT EXISTS sesion int NOT NULL DEFAULT 1")
  await consulta("ALTER TABLE cartas ADD COLUMN IF NOT EXISTS regalo jsonb NULL")
  await consulta("ALTER TABLE espacios ADD COLUMN IF NOT EXISTS config jsonb NULL")
  await consulta("ALTER TABLE espacios ADD COLUMN IF NOT EXISTS secretos jsonb NULL")
  await consulta("ALTER TABLE espacios ADD COLUMN IF NOT EXISTS voz text NULL")
  await consulta("ALTER TABLE espacios ADD COLUMN IF NOT EXISTS voz_v int NOT NULL DEFAULT 0")
  await consulta("CREATE TABLE IF NOT EXISTS intentos (clave text PRIMARY KEY, momento timestamptz NOT NULL)")
  await consulta("ALTER TABLE intentos ADD COLUMN IF NOT EXISTS n int NOT NULL DEFAULT 1")
  await consulta("CREATE INDEX IF NOT EXISTS cartas_espacio ON cartas (espacio_id, creada DESC, id DESC)")
  await consulta("CREATE INDEX IF NOT EXISTS cartas_publicas ON cartas (espacio_id, creada DESC, id DESC) WHERE estado='publicada'")
  await consulta("CREATE INDEX IF NOT EXISTS intentos_momento ON intentos (momento)")
  const codigo = process.env.ABEL_CODIGO || (process.env.NODE_ENV !== "production" ? "abel-local" : "")
  if (codigo && !(await consulta("SELECT id FROM espacios WHERE slug='abel'")).length) {
    const avatar = {piel:0,pelo:0,colorPelo:0,ropa:0,accesorio:0,gesto:0}
    await consulta(`INSERT INTO espacios (id,slug,nombre,codigo_hash,avatar)
      VALUES ($1,'abel','Abel',$2,$3) ON CONFLICT (slug) DO NOTHING`,
      [crypto.randomUUID(),await hashCodigo(codigo),JSON.stringify(avatar)])
  }
}

let esquema: Promise<void> | undefined
export function prepararEsquema() {
  return esquema ??= preparar().catch(error=>{
    esquema = undefined
    throw error
  })
}
