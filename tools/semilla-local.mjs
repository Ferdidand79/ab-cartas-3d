// Cartas de prueba SOLO para la base local (nunca contra producción).
const U = "http://localhost:3000/api/espacios/abel/cartas";
const L = [
  ["Rosa", "recuerdo", "azotea", "¿Te acuerdas de la noche que nos quedamos sin luz y terminamos cantando en la azotea? Fue el mejor momento del año.", [2, 1, 0, 3, 0, 1]],
  ["Diego", "saludo", "voley", "Causa, ese último saque tuyo todavía me duele. Gracias por armar el equipo cada semana, el vóley me salvó el año.", [3, 0, 0, 1, 1, 0]],
  [null, "deseo", "taller", "Que el 2027 te encuentre creando algo que te dé orgullo. Nunca dejes de enseñar lo que sabes.", [1, 2, 2, 4, 3, 3]],
  ["Mariela", "gracias", "observatorio", "Gracias por escucharme cuando nadie más tenía tiempo. No sabes cuánto me ayudaste.", [2, 4, 0, 2, 2, 0]],
  ["Kevin", "deseo", "azotea", "Te deseo un año lleno de viajes, salud y familia. Nos vemos en enero.", [4, 5, 0, 6, 4, 2]],
];
const r = await Promise.all(L.map(([autor, tema, mundo, texto, a], i) => fetch(U, { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": `10.0.0.${i}` }, body: JSON.stringify({ autor, tema, mundo, texto, frase: texto.match(/[^.?¿]+[.?]?/g)[0].trim().slice(0, 100), soloDueno: i === 3, avatar: { piel: a[0], pelo: a[1], colorPelo: a[2], ropa: a[3], accesorio: a[4], gesto: a[5] } }) }).then(async (x) => [x.status, await x.text()])));
console.log(r);
