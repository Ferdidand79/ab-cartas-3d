import { consulta, prepararEsquema } from "./db.ts"
import { completarConfig } from "./config.ts"
import { completarSecretos } from "./secretos.ts"
import { avatar, puntosValidos, validarRegalo } from "./validar.ts"
import { revisarTexto } from "./filtro.ts"
import { cupo, permitido } from "./limite.ts"
import { mismoOrigen } from "./seguridad.ts"
import { abrirSesion, equipoConocido, espacioDeSesion, hashCodigo, recordarEquipo, verificarCodigo } from "./sesion.ts"
import {
  MAX_AUTOR, MAX_FRASE, MAX_TEXTO, MUNDOS, TEMAS,
  type CartaPrivada, type Mundo, type CartaPublica, type ConfigDueno, type Espacio, type Estacion
} from "./tipos.ts"

type Datos = Record<string,unknown>
type Contexto = {params:Promise<{slug:string}>}
const slugValido = /^[a-z0-9-]{3,30}$/
const reservados = ["abel","crear","panel","api","admin","ab","www","como-funciona"]
const privadas = 'id,mundo,tema,autor,avatar,frase,creada,regalo,texto,solo_dueno AS "soloDueno",estado,motivos,leida,favorita'
const visibles = `id,mundo,tema,avatar,creada,
  CASE WHEN estado='publicada' THEN autor END AS autor,
  CASE WHEN estado='publicada' AND NOT solo_dueno THEN frase END AS frase,
  CASE WHEN estado='publicada' AND NOT solo_dueno THEN regalo END AS regalo`
const json = (datos:unknown,status=200,cache="no-store") =>
  Response.json(datos,{status,headers:{"Cache-Control":cache}})
const error = (mensaje:string,status=400)=>json({error:mensaje},status)
const invalido = ()=>error("Datos inválidos")
const sinSesion = ()=>error("Inicia sesión",401)
const limite = ()=>error("Vas muy rápido. Espera unos minutos y vuelve a intentar",429)

function objeto(valor:unknown, claves:string[]):valor is Datos {
  return !!valor && typeof valor==="object" && !Array.isArray(valor) &&
    Object.keys(valor).every(k=>claves.includes(k))
}

async function cuerpo(req:Request, claves:string[], maxBytes=16384) {
  try {
    if (!req.body) return null
    const lector = req.body.getReader()
    const decoder = new TextDecoder("utf-8",{fatal:true})
    let texto = ""
    let bytes = 0
    for (;;) {
      const {done,value} = await lector.read()
      if (done) break
      bytes += value.length
      if (bytes>maxBytes) {
        await lector.cancel()
        return null
      }
      texto += decoder.decode(value,{stream:true})
    }
    const datos:unknown = JSON.parse(texto+decoder.decode())
    return objeto(datos,claves) ? datos : null
  } catch {
    return null
  }
}

function ruta<A extends unknown[]>(fn:(...args:A)=>Promise<Response>) {
  return async (...args:A)=>{
    try {
      if (args[0] instanceof Request && !mismoOrigen(args[0])) return error("Solicitud no permitida",403)
      await prepararEsquema()
      return await fn(...args)
    } catch (e) {
      if (e instanceof Error && e.message.startsWith("Falta ")) return error(e.message,500)
      return error("No se pudo completar la solicitud",500)
    }
  }
}

const enSesion = ()=>espacioDeSesion(async id=>(await consulta<{sesion:number}>("SELECT sesion FROM espacios WHERE id=$1",[id]))[0]?.sesion ?? null)

async function buscarEspacio(clave:"id"|"slug",valor:string,conSecretos=false) {
  const [fila] = await consulta<Espacio & {id:string,secretos?:unknown,voz:number}>(
    `SELECT id,slug,nombre,avatar,config,CASE WHEN voz IS NULL THEN 0 ELSE voz_v END AS voz${conSecretos ? ",secretos" : ""} FROM espacios WHERE ${clave}=$1`,[valor])
  if (!fila) return null
  const {id,slug,nombre,avatar} = fila
  const config = completarConfig(fila.config,nombre,slug==="abel")
  return {id,espacio:{slug,nombre,avatar,config,voz:fila.voz},secretos:fila.secretos}
}

export async function espacioPublico(slug:string):Promise<Espacio|null> {
  await prepararEsquema()
  return (await buscarEspacio("slug",slug))?.espacio ?? null
}

export const secreto = ruta(async (req:Request,ctx:Contexto)=>{
  if (!await permitido(req,"secreto",30,10)) return limite()
  const datos = await cuerpo(req,["mundo","puntos"])
  const mundo = MUNDOS.find(m=>m===datos?.mundo)
  if (!mundo || !puntosValidos(datos?.puntos)) return invalido()
  const sitio = await buscarEspacio("slug",(await ctx.params).slug,true)
  if (!sitio) return error("Espacio no encontrado",404)
  if (!sitio.espacio.config.zonas[mundo].activa) return error("Este módulo no está disponible",404)
  const faltan = sitio.espacio.config.zonas[mundo].meta-datos.puntos
  if (faltan>0) return json({error:`Te faltan ${faltan} puntos`,faltan},403)
  const secretos = completarSecretos(sitio.secretos,sitio.espacio.slug==="abel")
  return json({secreto:secretos[mundo]})
})

export const publicas = ruta(async (_req:Request,ctx:Contexto)=>{
  const sitio = await buscarEspacio("slug",(await ctx.params).slug)
  if (!sitio) return error("Espacio no encontrado",404)
  const filas = await consulta<CartaPublica & {total:number}>(`
    SELECT ${visibles},count(*) OVER ()::int AS total
    FROM cartas WHERE espacio_id=$1 AND estado IN ('publicada','retenida')
    ORDER BY creada DESC,id DESC LIMIT 200`,[sitio.id])
  const cartas = filas.map(({total,...carta})=>carta)
  return json({espacio:sitio.espacio,cartas,total:filas[0]?.total ?? 0},200,"s-maxage=8")
})

export const enviar = ruta(async (req:Request,ctx:Contexto)=>{
  const datos = await cuerpo(req,["mundo","tema","autor","avatar","texto","frase","soloDueno","web","regalo"])
  if (!datos) return invalido()
  const regalo = validarRegalo(datos.regalo)
  if (datos.regalo!=null && !regalo) return invalido()
  const {mundo,tema,avatar:imagen,texto,soloDueno,web} = datos
  const autor = datos.autor ?? ""
  const frase = datos.frase ?? ""
  if (web!==undefined && (typeof web!=="string" || web.length>256)) return invalido()
  if (web) return json({carta:null,retenida:false},201)
  if (!MUNDOS.some(m=>m===mundo) || !TEMAS.some(t=>t===tema) || !avatar(imagen) ||
      typeof texto!=="string" || !texto.trim() || texto.length>MAX_TEXTO ||
      typeof autor!=="string" || autor.length>MAX_AUTOR || typeof frase!=="string" ||
      typeof soloDueno!=="boolean" || [texto,autor].some(t=>t.includes("\0"))) return invalido()
  if (!await permitido(req,"carta",20,10)) return limite()
  const sitio = await buscarEspacio("slug",(await ctx.params).slug)
  if (!sitio) return error("Espacio no encontrado",404)
  if (!sitio.espacio.config.zonas[mundo as Mundo].activa) return error("Este módulo no está disponible. Elige otro",409)
  // Topes por estación: aunque lleguen desde muchas redes, nadie puede llenarle el buzón sin límite.
  if (!await cupo("cartas:"+sitio.id,150,10) || !await cupo("cartas-dia:"+sitio.id,3000,1440)) return error("Esta estación está recibiendo demasiadas cartas. Intenta en unos minutos",429)
  const revision = revisarTexto(texto)
  const firma = revisarTexto(autor)
  const retenida = revision.nivel==="agresivo" || firma.nivel==="agresivo"
  const motivos = [...new Set([...revision.motivos,...firma.motivos])]
  const cita = !soloDueno && frase.trim() && frase.length<=MAX_FRASE &&
    texto.includes(frase) && revisarTexto(frase).nivel==="ok" ? frase : null
  const [carta] = await consulta<CartaPublica>(`
    INSERT INTO cartas (id,espacio_id,mundo,tema,autor,avatar,texto,frase,solo_dueno,estado,motivos,regalo)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
    RETURNING ${visibles}`,
    [crypto.randomUUID(),sitio.id,mundo,tema,retenida || firma.nivel==="ok" ? autor.trim() || null : null,
      JSON.stringify(imagen),texto,cita,soloDueno,retenida ? "retenida" : "publicada",JSON.stringify(motivos),
      regalo ? JSON.stringify(regalo) : null])
  return json({carta,retenida},201)
})

export const crear = ruta(async (req:Request)=>{
  const datos = await cuerpo(req,["nombre","slug","avatar"])
  if (!datos) return invalido()
  const {slug,nombre,avatar:imagen} = datos
  if (typeof slug==="string" && reservados.includes(slug)) return error("Ese enlace ya está en uso. Prueba con otro nombre",409)
  if (typeof slug!=="string" || !slugValido.test(slug) || reservados.includes(slug) ||
      typeof nombre!=="string" || nombre.trim().length<2 || nombre.length>40 || nombre.includes("\0") ||
      revisarTexto(nombre).nivel!=="ok" || revisarTexto(slug.replace(/-/g," ")).nivel!=="ok" || !avatar(imagen)) return invalido()
  if (!await permitido(req,"crear",3,60)) return limite()
  // El tope general solo lo gastan los enlaces libres: repetir uno ocupado no deja sin cupo a los demás.
  if ((await consulta("SELECT 1 FROM espacios WHERE slug=$1",[slug])).length) return error("Ese enlace ya está en uso. Prueba con otro nombre",409)
  if (!await cupo("estaciones",60,60)) return limite()
  const alfabeto = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  const codigo = Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>alfabeto[n%32]).join("")
  const id = crypto.randomUUID()
  const filas = await consulta(`INSERT INTO espacios (id,slug,nombre,avatar,codigo_hash)
    VALUES ($1,$2,$3,$4,$5) ON CONFLICT (slug) DO NOTHING RETURNING id`,
    [id,slug,nombre.trim(),JSON.stringify(imagen),await hashCodigo(codigo)])
  if (!filas.length) return error("Ese enlace ya está en uso. Prueba con otro nombre",409)
  await abrirSesion(id,1)
  return json({slug,codigo},201)
})

export const entrar = ruta(async (req:Request)=>{
  const datos = await cuerpo(req,["slug","codigo"])
  if (!datos || typeof datos.slug!=="string" || typeof datos.codigo!=="string" ||
      datos.slug.length>30 || datos.codigo.length>256) return invalido()
  if (!await permitido(req,"entrar",8,10)) return limite()
  const [fila] = await consulta<{id:string,codigo_hash:string,sesion:number}>(
    "SELECT id,codigo_hash,sesion FROM espacios WHERE slug=$1",[datos.slug])
  // Adivinar cambiando de red también tiene tope, salvo desde los equipos del dueño.
  if (!(fila && await equipoConocido(fila.id)) && !await cupo("entrar:"+datos.slug,60,10)) return limite()
  const valido = await verificarCodigo(datos.codigo,fila?.codigo_hash)
  if (!fila || !valido) return error("El nombre del enlace o el código no coinciden",401)
  await abrirSesion(fila.id,fila.sesion)
  await recordarEquipo(fila.id)
  return json({ok:true})
})

export const salir = ruta(async ()=>{
  const id = await enSesion()
  if (id) await consulta("UPDATE espacios SET sesion=sesion+1 WHERE id=$1",[id])
  await abrirSesion(null)
  return json({ok:true})
})

export const panel = ruta(async ()=>{
  const id = await enSesion()
  const sitio = id && await buscarEspacio("id",id,true)
  if (!sitio) return sinSesion()
  await recordarEquipo(sitio.id)
  const cartas = await consulta<CartaPrivada>(
    `SELECT ${privadas} FROM cartas WHERE espacio_id=$1 ORDER BY creada DESC,id DESC`,[id])
  const secretos = completarSecretos(sitio.secretos,sitio.espacio.slug==="abel")
  return json({espacio:sitio.espacio,cartas,config:{...sitio.espacio.config,secretos}})
})

function configValida(valor:unknown):valor is ConfigDueno {
  if (!objeto(valor,["titulo","presentacion","bienvenida","gustos","herramientas","zonas","secretos"])) return false
  const textos = [valor.titulo,valor.presentacion,valor.bienvenida]
  for (const lista of [valor.gustos,valor.herramientas]) {
    if (!Array.isArray(lista)) return false
    textos.push(...lista)
  }
  if (!objeto(valor.zonas,[...MUNDOS]) || !objeto(valor.secretos,[...MUNDOS])) return false
  for (const mundo of MUNDOS) {
    const zona = valor.zonas[mundo]
    const secreto = valor.secretos[mundo]
    if (!objeto(zona,["nombre","lema","pregunta","meta","activa"]) || typeof zona.activa!=="boolean" || !Number.isFinite(zona.meta) ||
        !objeto(secreto,["titulo","texto"])) return false
    textos.push(zona.nombre,zona.lema,zona.pregunta,secreto.titulo,secreto.texto)
  }
  return textos.every(t=>typeof t==="string")
}

export const guardarConfig = ruta(async (req:Request)=>{
  const id = await enSesion()
  const sitio = id && await buscarEspacio("id",id)
  if (!sitio) return sinSesion()
  const datos = await cuerpo(req,["nombre","avatar","config"],32768)
  if (!datos || !avatar(datos.avatar) || typeof datos.nombre!=="string" ||
      datos.nombre.trim().length<2 || datos.nombre.length>MAX_AUTOR || datos.nombre.includes("\0") ||
      !configValida(datos.config)) return invalido()
  const nombre = datos.nombre.trim()
  const esAbel = sitio.espacio.slug==="abel"
  const config = completarConfig(datos.config,nombre,esAbel)
  const secretos = completarSecretos(datos.config.secretos,esAbel)
  const textos = [nombre,config.titulo,config.presentacion,config.bienvenida,...config.gustos,...config.herramientas]
  for (const mundo of MUNDOS) {
    const zona = config.zonas[mundo]
    textos.push(zona.nombre,zona.lema,zona.pregunta,secretos[mundo].titulo,secretos[mundo].texto)
  }
  if (textos.some(t=>revisarTexto(t).nivel==="agresivo")) return error("Hay texto agresivo en la configuración. Revísalo antes de guardar.")
  if (revisarTexto(nombre).nivel!=="ok") return invalido()
  const [espacio] = await consulta<Espacio>(`UPDATE espacios SET nombre=$2,avatar=$3,config=$4,secretos=$5
    WHERE id=$1 RETURNING slug,nombre,avatar,config`,
    [id,nombre,JSON.stringify(datos.avatar),JSON.stringify(config),JSON.stringify(secretos)])
  return json({espacio:{...espacio,config,voz:sitio.espacio.voz},config:{...config,secretos}})
})

export const editar = ruta(async (req:Request,ctx:{params:Promise<{id:string}>})=>{
  const espacio = await enSesion()
  if (!espacio) return sinSesion()
  const {id} = await ctx.params
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)) return invalido()
  const datos = await cuerpo(req,["leida","favorita","estado"])
  if (!datos || !Object.keys(datos).length ||
      Object.entries(datos).some(([k,v])=>k==="estado"
        ? !["publicada","retenida","oculta","archivada"].some(e=>e===v)
        : typeof v!=="boolean")) return invalido()
  const [carta] = await consulta<CartaPrivada>(`UPDATE cartas SET
    leida=coalesce($3,leida), favorita=coalesce($4,favorita), estado=coalesce($5,estado)
    WHERE id=$1 AND espacio_id=$2 RETURNING ${privadas}`,
    [id,espacio,datos.leida ?? null,datos.favorita ?? null,datos.estado ?? null])
  return carta ? json({carta}) : error("Carta no encontrada",404)
})

// Saludo grabado por el dueño: WAV mono de 16 kHz y hasta 12 segundos, guardado como base64.
const MAX_WAV = 44+16000*2*12

export const guardarVoz = ruta(async (req:Request)=>{
  const id = await enSesion()
  if (!id) return sinSesion()
  if (!await permitido(req,"voz",20,60)) return limite()
  const datos = await cuerpo(req,["audio"],Math.ceil(MAX_WAV*4/3)+64)
  if (!datos || (datos.audio!==null && typeof datos.audio!=="string")) return error("La grabación es muy larga o no se pudo leer. Prueba con una más corta")
  if (datos.audio) {
    const wav = Buffer.from(datos.audio as string,"base64")
    const valido = wav.length>3000 && wav.length<=MAX_WAV && wav.toString("latin1",0,4)==="RIFF" && wav.toString("latin1",8,16)==="WAVEfmt " &&
      wav.readUInt16LE(20)===1 && wav.readUInt16LE(22)===1 && wav.readUInt32LE(24)===16000 && wav.readUInt16LE(34)===16
    if (!valido) return error("No se pudo leer la grabación. Inténtalo otra vez")
  }
  const [fila] = await consulta<{voz:number}>("UPDATE espacios SET voz=$2,voz_v=voz_v+1 WHERE id=$1 RETURNING CASE WHEN voz IS NULL THEN 0 ELSE voz_v END AS voz",[id,datos.audio || null])
  return json({voz:fila?.voz ?? 0})
})

export const voz = ruta(async (req:Request,ctx:Contexto)=>{
  const [fila] = await consulta<{voz:string|null,voz_v:number}>("SELECT voz,voz_v FROM espacios WHERE slug=$1",[(await ctx.params).slug])
  // Una versión anterior o borrada nunca se sirve, y ninguna caché compartida guarda la voz.
  if (!fila?.voz || new URL(req.url).searchParams.get("v")!==String(fila.voz_v)) return error("Sin saludo grabado",404)
  return new Response(new Uint8Array(Buffer.from(fila.voz,"base64")),{headers:{"Content-Type":"audio/wav","Cache-Control":"private, max-age=300"}})
})

/** Solo para Abel: quiénes crearon su estación y cuánto movimiento tienen. Nunca devuelve cartas ni sus textos. */
export const estaciones = ruta(async ()=>{
  const id = await enSesion()
  if (!id) return sinSesion()
  if ((await buscarEspacio("id",id))?.espacio.slug!=="abel") return error("Esta sección es solo para Abel",403)
  const filas = await consulta<Estacion & {config:unknown}>(`SELECT e.slug,e.nombre,e.avatar,e.creado,e.config,
      e.config IS NOT NULL AS editada,count(c.id)::int AS cartas,max(c.creada) AS ultima
    FROM espacios e LEFT JOIN cartas c ON c.espacio_id=e.id WHERE e.slug<>'abel'
    GROUP BY e.id ORDER BY coalesce(max(c.creada),e.creado) DESC LIMIT 300`)
  return json({estaciones:filas.map(({config,...e})=>{
    const zonas = completarConfig(config,e.nombre,false).zonas
    return {...e,activas:MUNDOS.filter(m=>zonas[m].activa).length}
  })})
})
