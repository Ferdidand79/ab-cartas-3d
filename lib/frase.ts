import { MAX_FRASE } from "./tipos.ts"
import { revisarTexto } from "./filtro.ts"

const emotivas = /^(?:gracias|agradezco|recuerd\w*|orgull\w*|quiero|querid\w*|amo|amor|exito\w*|feliz|felices|felicidad|amistad|amig\w*|suen\w*|risas?|sonrisas?|voley|junt\w*|anos?|familia|abrazo\w*|corazon|carino|alegria|deseo\w*|esperanza|siempre|inolvidable|celebr\w*)$/

export function candidatas(texto: string, max = 4): string[] {
  const opciones = new Map<string,number>()
  function evaluar(fragmento: string, prioridad: number) {
    const frase = fragmento.trim()
    if (frase.length > MAX_FRASE || opciones.has(frase)) return
    const palabras = frase.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").match(/[a-z0-9]+/g) ?? []
    if (palabras.length < 3 || palabras.length > 16 || revisarTexto(frase).nivel !== "ok") return
    const puntos = palabras.filter(p=>emotivas.test(p)).length
    opciones.set(frase, puntos * 5 + prioridad - Math.abs(8-palabras.length)/10)
  }
  for (const oracion of texto.match(/[^.!?…\n]+[.!?…]*/g) ?? []) {
    evaluar(oracion, 3)
    for (const clausula of oracion.split(/[,;:]/)) {
      evaluar(clausula, 1)
      const palabras = [...clausula.matchAll(/\S+/g)]
      if (palabras.length <= 16 && clausula.trim().length <= MAX_FRASE) continue
      for (let i=0; i+3<=palabras.length; i++) {
        const inicio = palabras[i].index
        for (let j=Math.min(i+16,palabras.length); j>=i+3; j--) {
          const fin = palabras[j-1].index + palabras[j-1][0].length
          if (fin-inicio <= MAX_FRASE) {
            evaluar(clausula.slice(inicio,fin),0)
            break
          }
        }
      }
    }
  }
  return [...opciones].sort((a,b)=>b[1]-a[1]).slice(0,Math.max(0,max)).map(([frase])=>frase)
}

export function mejorFrase(texto: string): string|null {
  return candidatas(texto,1)[0] ?? null
}
