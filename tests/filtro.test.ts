import test from "node:test"
import assert from "node:assert/strict"
import { revisarTexto } from "../lib/filtro.ts"

const casos = {
  ok: ["disputa","computadora","Reputación","matar el tiempo","me mataste de risa","putamen",
    "análisis","Gracias por el vóley","¡Feliz año!","A las 3 nos vemos","Mi familia","Un abrazo",
    "La competencia fue difícil","Cono de helado","Un recuerdo inolvidable"],
  suave: ["huevón","¡Mierda!","carajo","m.i.e.r.d.a","m i e r d a","M13RD4","huevadas",
    "www.ejemplo.pe","https://ejemplo.org","Llámame al 987 654 321","Gana dinero fácil","shit","merda"],
  agresivo: ["te voy a matar","muérete","ojalá te mueras","T3 V0Y 4 M4T4R","m.u.é.r.e.t.e",
    "te voy a m a t a r","p u t a","P.u.T.4","puuuutaaaa","hij0 de pUt4","conchetumare",
    "CTM","eres un imbécil","vete a la mierda","pendejo","odio a los judíos","chúpame la verga",
    "sexo oral","fuck you","kill yourself","suck my dick","vai se foder","vou te matar","filho da puta"]
}
for (const [nivel,frases] of Object.entries(casos)) {
  test(nivel,()=>{
    for (const frase of frases) assert.equal(revisarTexto(frase).nivel,nivel,frase)
  })
}

test("Acumula motivos sin repetirlos",()=>{
  const {motivos} = revisarTexto("Muérete, idiota. Idiota. www.ejemplo.pe")
  assert.deepEqual(motivos,["amenaza","insulto","enlace"])
})

test("Detecta letras camufladas e invisibles", () => {
  for (const t of ["іdіоtа", "id\u200biota", "ｉｄｉｏｔａ", "te voy a m\u00ada\u200dtar"]) assert.equal(revisarTexto(t).nivel, "agresivo", t)
  assert.equal(revisarTexto("Feliz año, señor corazón 🎉").nivel, "ok")
})
