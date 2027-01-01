import test from "node:test"
import assert from "node:assert/strict"
import { completarConfig, configBase, LIMITES } from "../lib/config.ts"
import { completarSecretos, secretosBase } from "../lib/secretos.ts"
import { cartasDemo } from "../lib/demo.ts"
import { avatar, validarRegalo } from "../lib/validar.ts"
import { MAX_ESTRELLAS, MAX_PUNTOS, MUNDOS, TEMAS } from "../lib/tipos.ts"

test("Completa campos antiguos y respeta límites por zona",()=>{
  const base = configBase("Abel",true)
  assert.deepEqual(completarConfig(null,"Abel",true),base)
  const largo = "a".repeat(300)
  const config = completarConfig({
    titulo:largo, gustos:[null,"  ",...Array(10).fill(largo)], herramientas:[],
    zonas:{taller:{meta:1},voley:{meta:2001},azotea:{meta:42.4},observatorio:{nombre:largo}}
  },"Abel",true)
  assert.equal(config.titulo.length,LIMITES.titulo)
  assert.deepEqual(config.gustos,Array(8).fill("a".repeat(24)))
  assert.deepEqual(config.herramientas,[])
  assert.deepEqual(config.zonas.taller,{...base.zonas.taller,meta:20})
  assert.equal(config.zonas.voley.meta,2000)
  assert.equal(config.zonas.azotea.meta,42)
  assert.equal(config.zonas.observatorio.nombre.length,24)
  assert.equal(completarSecretos({voley:{texto:largo}},true).voley.texto.length,240)
  assert.deepEqual(completarSecretos({},false),secretosBase(false))
  assert.equal(configBase("Luz",false).titulo,"Feliz Año Nuevo, soy Luz. Déjame unas palabras")
  assert.equal(JSON.stringify(config).includes("secretos"),false)
})

test("Avatares antiguos y opcionales fuera de rango",()=>{
  const antiguo = {piel:0,pelo:0,colorPelo:0,ropa:0,accesorio:0,gesto:0}
  assert.ok(avatar(antiguo))
  for (const [campo,max] of Object.entries({cuerpo:6,silueta:3,prenda:7,barba:4,companero:6})) {
    assert.ok(avatar({...antiguo,[campo]:max-1}))
    for (const valor of [max,-1,null,0.5]) assert.equal(avatar({...antiguo,[campo]:valor}),false)
  }
})

test("Regalos de puntos y constelaciones",()=>{
  for (const tipo of ["bugs","uvas","voley"]) {
    for (const puntos of [0,MAX_PUNTOS]) assert.deepEqual(validarRegalo({tipo,puntos}),{tipo,puntos})
    for (const puntos of [-1,MAX_PUNTOS+1,1.5,"2",NaN]) assert.equal(validarRegalo({tipo,puntos}),null)
  }
  const regalo = {tipo:"constelacion",nombre:"Sur",estrellas:[[0,1],[.12345,.9999],[.5,0]]}
  assert.deepEqual(validarRegalo(regalo),{...regalo,estrellas:[[0,1],[.123,1],[.5,0]]})
  for (const nombre of ["","idiota","www.ejemplo.pe","x".repeat(31)]) {
    assert.equal(validarRegalo({...regalo,nombre})?.tipo,"constelacion")
    assert.deepEqual(validarRegalo({...regalo,nombre}),{...validarRegalo(regalo),nombre:"Sin nombre"})
  }
  for (const par of [[NaN,0],[Infinity,0],[-.001,1],[1.001,0],[0,"1"],[0,0,0]]) {
    assert.equal(validarRegalo({...regalo,estrellas:[par,[0,0],[1,1]]}),null)
  }
  for (const cantidad of [2,MAX_ESTRELLAS+1]) {
    assert.equal(validarRegalo({...regalo,estrellas:Array(cantidad).fill([0,0])}),null)
  }
  assert.equal(validarRegalo({...regalo,puntos:5}),null)
})

test("La demo cubre mundos, temas, privacidad y regalos",()=>{
  const cartas = cartasDemo()
  assert.equal(cartas.length,18)
  assert.deepEqual(new Set(cartas.map(c=>c.mundo)),new Set(MUNDOS))
  assert.deepEqual(new Set(cartas.map(c=>c.tema)),new Set(TEMAS))
  assert.equal(cartas.filter(c=>c.soloDueno).length,2)
  assert.equal(cartas.filter(c=>!c.autor).length,3)
  assert.equal(cartas.filter(c=>c.estado==="retenida" && c.motivos.length).length,2)
  assert.equal(cartas.filter(c=>c.regalo).length,5)
  assert.equal(cartas.filter(c=>c.tema==="historia" && c.texto.split(". ").length===3).length,2)
  for (const [i,c] of cartas.entries()) {
    assert.equal(c.id,"demo-"+(i+1))
    assert.ok(c.creada.startsWith("2026-12-31"))
    assert.ok(avatar(c.avatar))
    assert.deepEqual(validarRegalo(c.regalo),c.regalo)
    assert.ok(c.frase===null || c.texto.includes(c.frase))
  }
})
