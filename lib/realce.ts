// Sube la voz sin saturar: nivela por el volumen de las partes habladas y redondea los picos.
const OBJETIVO = 0.23, RODILLA = 0.7, TECHO = 0.97, MAX_GANANCIA = 8;

/** Volumen medio de lo hablado: ignora los silencios. */
export function nivelHablado(x: Float32Array) {
  let s = 0, n = 0;
  for (const v of x) if (Math.abs(v) > 0.02) { s += v * v; n++; }
  return n ? Math.sqrt(s / n) : 0;
}

/** Modifica las muestras en su sitio y devuelve la ganancia aplicada. */
export function realzar(x: Float32Array) {
  const nivel = nivelHablado(x); if (!nivel) return 1;
  const g = Math.min(MAX_GANANCIA, Math.max(1, OBJETIVO / nivel)), resto = TECHO - RODILLA;
  for (let i = 0; i < x.length; i++) {
    const v = x[i] * g, a = Math.abs(v);
    x[i] = a <= RODILLA ? v : Math.sign(v) * (RODILLA + resto * Math.tanh((a - RODILLA) / resto));
  }
  return g;
}
