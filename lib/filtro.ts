const leet: Record<string,string> = {0:"o",1:"i",3:"e",4:"a",5:"s","@":"a","$":"s"}

// Letras cirílicas y griegas que se ven igual que las latinas.
const gemelas: Record<string,string> = {а:"a",е:"e",о:"o",р:"p",с:"c",у:"y",х:"x",і:"i",ѕ:"s",ј:"j",м:"m",т:"t",к:"k",н:"h",в:"b",α:"a",ε:"e",ο:"o",ρ:"p",ι:"i",υ:"u",ν:"v",κ:"k",τ:"t"}

function normalizar(texto: string) {
  return texto.normalize("NFKD").toLowerCase().replace(/[\p{M}\p{Cf}]/gu,"")
    .replace(/[\u0370-\u04ff]/g, c=>gemelas[c] ?? c)
    .replace(/[01345@$]/g, c=>leet[c])
    .replace(/\b(a)\s+(?=m[.\s]+a[.\s]+t\b)/g,"$1,")
    .replace(/\b[a-z](?:[.\s]+[a-z]\b)+/g, grupo=>grupo.replace(/[.\s]/g,""))
    .replace(/([a-z])\1+/g,"$1")
    .replace(/[^a-z]+/g," ").trim()
}

const fuertes = [
  ["amenaza", /\b(?:muerete|ojala (?:que )?(?:te )?mueras|te (?:voy a |vamos a |va a |quiero )?(?:matar(?! el tiempo)|asesinar|reventar|apunalar|romper la cara|matare|mato|matara|mataremos)|voy a matarte|te mereces morir|kil (?:you|yourself)|i hope you die|(?:go |just )?die|vou te matar|vou matar voce|morra|vai morrer)\b/],
  ["odio", /\b(?:niger|niga|fagot|maricon(?:es)?|sudaca|racista de mierda|odio a (?:los|las) (?:negros|judios|gays|mujeres|venezolanos)|(?:muerte|mata) a (?:los|las) \w+|white power|viadinho|preto de mierda)\b/],
  ["sexual", /\b(?:chup(?:a|ame|ate) (?:la |el |mi )?(?:pola|pija|verga|pene|pico|huevos|pito)|mama(?:me)? (?:la |el |mi )?(?:verga|pola|pene)|quiero (?:cogerte|folarte|folar contigo|tener sexo contigo|meterte mi pene)|(?:sexo oral|porno|pornografia|eyacular|masturbar(?:me|te)?|blowjob|suck (?:my |a )?(?:dick|cock)|chupa (?:meu |o )?pau|quero te comer|foder|fuck me|send nudes))\b/],
  ["insulto", /\b(?:puta(?! madre)s?|putos?|hij[oa]s? de (?:la |tu |una )?(?:puta|perra|mierda)|conch[ae] ?tu ?(?:madre|mare)|concha de tu madre|ctm|hdp|pendej[oa]s?|imbecil(?:es)?|idiotas?|estupid[oa]s?|tarad[oa]s?|babos[oa]s?|gilipolas|cabron(?:es)?|malparid[oa]|malnacid[oa]|mamon|cagada|basura humana|infeliz de mierda|reconch[ae] ?tu ?madre|csm|(?:eres|sos|son|es) (?:un[a]? |tan )?(?:mierda|basura|huevon|we[bv]on|imbecil|asco)|(?:vete|anda|andate) (?:a la mierda|al carajo)|fuck you|fuck off|piece of shit|motherfucker|ashole|bitch|dumbas|bastard|son of a bitch|filho da puta|vai se foder|vai tomar no cu|otario|arombado|babaca)\b/]
] as const

export function revisarTexto(texto: string): {nivel:"ok"|"suave"|"agresivo", motivos:string[]} {
  const limpio = normalizar(texto)
  const motivos: string[] = []
  for (const [motivo, regla] of fuertes) {
    if (regla.test(limpio)) motivos.push(motivo)
  }
  const agresivo = motivos.length > 0
  if (/\b(?:huev[oa]n[ae]?|we[bv]on|w[eo]n|huevadas?|mierda|carajo|ptm|caralho|joder|shit|fuck|damn|merda|porra|puta madre)\b/.test(limpio)) motivos.push("grosería")
  if (/(?:https?:\/\/|www\.|[\w-]+\.(?:com|net|org|pe|io|co|ly|me|es|br|info)\b)/i.test(texto)) motivos.push("enlace")
  if (/(?:\d[\s().+-]*){7,}|[\w.+-]+@[\w.-]+\.\w+/.test(texto) ||
      /\b(?:gana dinero|dinero facil|compra ahora|oferta exclusiva|haz clic|spam|casino online)\b/.test(limpio)) motivos.push("spam")
  return {nivel: agresivo ? "agresivo" : motivos.length ? "suave" : "ok", motivos}
}
