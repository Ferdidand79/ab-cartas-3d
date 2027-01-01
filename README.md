<div align="center">

# AB Cartas

**Una estación espacial 3D donde la gente crea su avatar y deja cartas de Año Nuevo.**

[Ver la demo](https://ab-cartas.vercel.app) · [Arquitectura](docs/ARQUITECTURA.md) · [Cómo se hizo](docs/COMO-SE-HIZO.md) · [Seguridad](SECURITY.md) · [Cambios](CHANGELOG.md)

![Next.js 16](https://img.shields.io/badge/Next.js-16-0b1533) ![React 19](https://img.shields.io/badge/React-19-1b316a) ![Three.js](https://img.shields.io/badge/Three.js-3D-223f85) ![TypeScript](https://img.shields.io/badge/TypeScript-7-2c4fa3) ![Postgres](https://img.shields.io/badge/Postgres-Neon-42a5ff) ![Código MIT](https://img.shields.io/badge/c%C3%B3digo-MIT-e09a1a)

<img src="public/arte/compartir.jpg" alt="El anfitrión en la plaza de la estación, con cartas en órbita y el letrero 2027" width="100%">

</div>

## Qué es

Un mensaje de Año Nuevo suele perderse en un chat. Aquí cada mensaje llega con un personaje: el visitante arma su avatar, recorre la estación y deja una carta que queda orbitando en el módulo que eligió.

El dueño lee las cartas completas en un panel privado. En público solo aparecen el avatar, el nombre y una frase, nunca el texto entero.

Cualquier persona puede crear también su propia estación desde `/crear`.

> **In English:** a 3D space station where visitors build an avatar and leave New Year letters. Built with Next.js, React, Three.js and Postgres. Code comments and docs are in Spanish.

## Recorrido

| Un módulo de la estación | El panel privado |
|---|---|
| <img src="docs/img/modulo.jpg" alt="Un módulo de la estación visto de frente, con cartas en órbita"> | <img src="docs/img/panel.jpg" alt="Panel privado con las cartas recibidas como sobres"> |

*Las cartas de las capturas son ejemplos inventados.*

- **Cuatro módulos:** taller de IA, cancha de vóley, casa y mirador. Cada uno tiene un reto corto con un secreto que se desbloquea.
- **Avatares:** 11 rasgos combinables, entre ellos peinado, prenda, accesorio, gesto y compañero.
- **Introducción con voz:** la cámara cae desde el espacio y el anfitrión saluda con subtítulos sincronizados al audio.
- **Cartas:** con nombre o anónimas, con una frase destacada o «solo para» el dueño.
- **Filtro de tono:** una carta agresiva no muestra su texto en público; el dueño la lee aparte.
- **Panel:** lectura de cartas, configuración de la estación, grabación del saludo propio y vista de visitante.

## Probarlo en tu equipo

Necesitas Node.js 22.18 o superior (probado en Node.js 24). No hace falta ninguna cuenta ni base de datos: en desarrollo se crea una base local en `data-local/`.

```bash
git clone https://github.com/Ferdidand79/ab-cartas-3d.git
cd ab-cartas-3d
npm install
npm run dev
```

Abre <http://localhost:3000>. El panel está en `/panel` y en local usa el código `abel-local`, que no funciona en producción.

Para llenar la estación con cartas de prueba, con el servidor encendido:

```bash
node tools/semilla-local.mjs
```

## Publicar tu propia versión

Está pensado para Vercel con una base Postgres de Neon. Define estas variables en el proveedor, nunca en el repositorio:

| Variable | Para qué sirve |
|---|---|
| `DATABASE_URL` | Conexión a Postgres. Obligatoria en producción |
| `SESSION_SECRET` | Firma las sesiones. Usa un valor largo y aleatorio, por ejemplo `openssl rand -hex 32` |
| `ABEL_CODIGO` | Código del panel principal. Solo se lee al crear la estación por primera vez |

Las tablas se crean solas en el primer arranque. Antes de publicar, cambia los textos de `lib/config.ts` y `lib/secretos.ts`, y reemplaza el arte: [no está incluido en la licencia MIT](#licencia).

## Estructura

```text
app/                Páginas y rutas de la API (delgadas: solo conectan)
components/         Interfaz en React: visita, compositor de cartas, avatar y panel
lib/
  api.ts            Toda la lógica del servidor
  estacion/         Motor 3D: piezas, módulos, cielo, retos y cámara
  avatar3d.ts       Avatares y sus retratos
  filtro.ts         Filtro de tono por reglas
  frase.ts          Elige la frase destacada de una carta
  seguridad.ts      Cabeceras y control de origen
  sesion.ts         Códigos cifrados y sesiones firmadas
  limite.ts         Topes contra abuso
  sonido.ts         Música, voz, efectos y ambientes
public/             Modelo 3D, imágenes y audio
tests/              Pruebas de las reglas puras
tools/              Scripts: música, datos de prueba, capturas y ataques locales
docs/               Arquitectura y proceso
```

## Pruebas

```bash
npm test                          # reglas: filtro, frases, validación y seguridad
npx tsc --noEmit                  # tipos
node tools/probar-seguridad.mjs   # ataques básicos contra tu servidor local
```

`probar-seguridad.mjs` se niega a correr contra una dirección que no sea local.

## Licencia

- **Código:** [MIT](LICENSE). Puedes usarlo y modificarlo si conservas el aviso de autoría.
- **Arte:** personaje, modelo 3D, imágenes, voz y música tienen [derechos reservados](LICENSE-ARTE.md).

---

Diseño y dirección: **Abel Sangama**. Construido con Claude y Codex como equipo de desarrollo. [Así fue el proceso](docs/COMO-SE-HIZO.md).
