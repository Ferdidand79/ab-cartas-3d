# Arquitectura

Una sola aplicación Next.js sirve las páginas, la API y el mundo 3D. La base es Postgres: Neon en producción y PGlite (Postgres dentro de Node) en desarrollo.

```mermaid
flowchart LR
  V[Visitante] --> P[Páginas Next.js]
  D[Dueño] --> P
  P --> R[Componentes React]
  R --> M[Motor 3D<br/>lib/estacion]
  R --> A[Rutas /api]
  A --> L[lib/api.ts]
  L --> S[Origen, sesión y topes]
  L --> F[Filtro de tono]
  L --> B[(Postgres)]
```

## El camino de una carta

```mermaid
sequenceDiagram
  participant V as Visitante
  participant A as API
  participant B as Base
  participant D as Dueño
  V->>A: Carta, avatar y módulo
  A->>A: Revisa origen, campos y topes
  A->>A: Filtro de tono
  A->>B: Guarda como publicada o retenida
  A-->>V: Solo la parte pública
  D->>A: Abre el panel con su sesión
  A->>B: Cartas de su estación
  A-->>D: Texto completo
```

## Rutas

| Ruta | Qué es |
|---|---|
| `/` | Estación principal |
| `/[slug]` | Estación de otra persona |
| `/crear` | Crear una estación. El código de acceso se muestra una sola vez |
| `/panel` | Panel privado del dueño |
| `/api/espacios/...` | Público: crear estación, leer y enviar cartas, secretos y voz |
| `/api/panel/...` | Privado: entrar, salir, cartas, configuración y voz |

Los archivos de `app/api` solo conectan la ruta con su función. Toda la lógica está en `lib/api.ts`, para poder leerla de corrido.

## Datos

| Tabla | Contenido |
|---|---|
| `espacios` | Cada estación: enlace, nombre, avatar, código cifrado, configuración y saludo grabado |
| `cartas` | Texto, frase, avatar, módulo, estado y regalo |
| `intentos` | Contadores para los topes, sin direcciones IP |

Las cartas no se borran desde la aplicación: se archivan.

## Decisiones

- **El contrato está en un solo archivo.** `lib/tipos.ts` separa `CartaPublica` de `CartaPrivada`. El texto completo solo existe en la segunda.
- **Los avatares son índices, no imágenes.** Once números describen un personaje. Pesan poco y no hay archivos que moderar. Las listas solo crecen al final, así los avatares antiguos no cambian.
- **El escenario se construye con código.** Módulos, planeta y anillos son geometría generada. Solo el anfitrión es un modelo descargado.
- **El filtro no usa IA.** Es gratuito, inmediato y se puede probar. También corre en el navegador, para avisar antes de enviar.
- **Desarrollo y producción no se mezclan.** En local se ignora `DATABASE_URL` aunque exista.
- **El rendimiento se adapta.** Si el equipo baja de unos 34 cuadros por segundo, se reducen resolución, resplandor y sombras.
- **El sonido espera permiso.** Si el navegador no deja reproducir la voz o llega tarde, aparece solo el texto. Nunca suena desfasada.

## Cómo crecería

- Una revisión con IA para los casos que las reglas no entienden.
- Calcular los puntos de los retos en el servidor.
- Exportar las cartas del año en un archivo para guardar.
