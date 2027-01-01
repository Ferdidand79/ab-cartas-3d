import { revisarTexto } from "./filtro.ts"
import { MUNDOS, type CartaPrivada, type Regalo, type Tema } from "./tipos.ts"

export function cartasDemo():CartaPrivada[] {
  const temas:Tema[] = ["recuerdo","deseo","saludo","gracias","historia","recuerdo","deseo","saludo","gracias",
    "recuerdo","recuerdo","deseo","saludo","gracias","historia","saludo","deseo","saludo"]
  const ejemplos:[string|null,string,Regalo?][] = [
    ["Nati","Todavía me río de ese domingo en que el balón terminó en la cevichería. ¡Qué buen equipo armamos!"],
    ["Lucho","Que este año volvamos a jugar los jueves, causa. Te dejo mi récord para que lo superes.",{tipo:"voley",puntos:134}],
    ["María José","¡Feliz año, Abel! Te mando un abrazo desde Arequipa y un cielo con forma de corazón.",
      {tipo:"constelacion",nombre:"Corazón de sillar",estrellas:[[.5,.85],[.1,.42],[.12,.22],[.28,.12],[.43,.17],[.5,.28],[.57,.17],[.72,.12],[.88,.22],[.9,.42],[.5,.85]]}],
    ["Renzo","Gracias por quedarte hasta tarde ayudándome con mi primera app. Al fin encontré ese error.",{tipo:"bugs",puntos:172}],
    ["Pao","Llegué tarde a tu casa con el panetón. Ya habían guardado las sillas. Tú sacaste dos y nos quedamos hablando hasta las tres."],
    [null,"Ese bloqueo en el último punto todavía se comenta en el grupo. ¡Qué manera de cerrar el año!"],
    ["Vane","Ojalá el 2027 nos encuentre otra vez mirando las estrellas en Paracas."],
    ["Diego","Feliz año, profe. Ya hice mi primer prototipo y te lo quiero enseñar en enero."],
    ["Tía Rosa","Gracias por llamar a tu abuela cada domingo. Siempre me cuenta lo contenta que la dejas.",{tipo:"uvas",puntos:96}],
    ["Gabo","Qué tarado fuiste al cambiar el equipo a última hora."],
    ["Jimena","Me acuerdo de esa noche en la playa cuando vimos pasar un satélite y todos pedimos un deseo."],
    [null,"Que sigas enseñando con esa paciencia. Tu taller me dio el empujón que necesitaba."],
    ["César","¡Un abrazo desde Trujillo! Ya tengo lista la mesa para cuando vengas por tu shámbar."],
    ["Mili","Gracias por enseñarme a sacar sin miedo. Esa primera pelota que pasó la net fue mi alegría del mes.",{tipo:"voley",puntos:105}],
    ["Santi","Salimos a ver la lluvia de estrellas. Se nubló todo en cinco minutos. Igual nos quedamos hasta el amanecer contando historias."],
    ["Óscar","Solo un idiota haría una página tan complicada."],
    ["Andrea","Que este año te alcance el tiempo para descansar y volver a cocinar ese ají de gallina tan rico."],
    [null,"¡Feliz año, capitán! Nos vemos en la cancha con la misma barra de siempre."]
  ]
  return ejemplos.map(([autor,texto,regalo],i)=>{
    const {nivel,motivos} = revisarTexto(texto)
    const soloDueno = i===4 || i===11
    return {
      id:`demo-${i+1}`, mundo:MUNDOS[i%4], tema:temas[i], autor, texto,
      avatar:{
        piel:i%8, pelo:i*5%14, colorPelo:i*3%10, ropa:i*7%10, accesorio:i*9%14,
        gesto:i%6, cuerpo:(i+2)%6, silueta:i%3, prenda:i*3%7, barba:i%4, companero:i*5%6
      },
      frase:soloDueno || nivel!=="ok" ? null : texto.split(".")[0],
      creada:new Date(Date.UTC(2026,11,31,17,i*13)).toISOString(),
      regalo:regalo ?? null, soloDueno, estado:nivel==="agresivo" ? "retenida" : "publicada",
      motivos, leida:i%3!==0, favorita:i===3 || i===8
    }
  })
}
