import test from "node:test"
import assert from "node:assert/strict"
import { candidatas, mejorFrase } from "../lib/frase.ts"
import { revisarTexto } from "../lib/filtro.ts"
import { MAX_FRASE } from "../lib/tipos.ts"

test("Prefiere la oración emotiva y conserva la escritura",()=>{
  const texto = "Llegamos tarde al parque. ¡Gracias por tantos años de amistad y vóley!"
  assert.equal(mejorFrase(texto),"¡Gracias por tantos años de amistad y vóley!")
  assert.equal(candidatas(texto,1).length,1)
  assert.deepEqual(candidatas(texto,0),[])
})

test("Extrae cláusulas limpias y respeta los límites",()=>{
  const texto = "Carajo, gracias por todo. " + "La tarde estuvo muy tranquila y los amigos llegaron juntos ".repeat(5)
  const frases = candidatas(texto)
  assert.equal(frases.length,4)
  assert.equal(mejorFrase("Carajo, gracias por todo."),"gracias por todo.")
  for (const frase of frases) {
    assert.ok(texto.includes(frase) && frase.length<=MAX_FRASE)
    assert.ok(frase.split(/\s+/).length<=16 && frase.split(/\s+/).length>=3)
    assert.equal(revisarTexto(frase).nivel,"ok")
  }
})

test("Sin fragmentos aptos",()=>{
  assert.equal(mejorFrase("Hola amigo. Te voy a matar."),null)
  assert.equal(mejorFrase(""),null)
})
