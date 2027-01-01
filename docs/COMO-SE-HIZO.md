# Cómo se hizo

AB Cartas nació el 31 de diciembre de 2026 con una idea simple: que los mensajes de fin de año tuvieran un lugar propio.

## Del dibujo a la estación

**1. Tres propuestas.** Se empezó explorando direcciones visuales: un círculo de cartas, un observatorio místico y una azotea en Lima. Abel eligió combinar el círculo y la azotea. Una referencia de partida fue abeto.app.

<img src="img/propuesta-a.jpg" alt="Propuesta inicial: el personaje en una colina de noche, rodeado por anillos de cartas" width="49%"> <img src="img/propuesta-b.jpg" alt="Propuesta inicial: el personaje en un observatorio, con cartas flotando" width="49%">

**2. La primera versión se descartó.** Funcionaba, pero sus mundos eran escenas planas. Abel pidió un lugar que se pudiera recorrer.

**3. La estación.** El concepto cambió: la vida de Abel como una estación espacial movida por un núcleo de IA. Los anillos de cartas de la primera idea sobrevivieron y ahora orbitan cada módulo.

**4. El personaje.** De una ilustración salió un modelo 3D con esqueleto. Los gestos, como saludar o mirar, se animan con código.

**5. La llegada.** Después vinieron la introducción con voz, los planos de cámara, la música y los mandos para celular.

## Qué se contempló

| Tema | Decisión |
|---|---|
| Privacidad | En público solo van avatar, nombre y una frase. Una carta «solo para» no muestra su frase ni queda guardada como borrador en el equipo |
| Mensajes hirientes | En público queda solo el personaje, sin nombre ni texto. El dueño decide si los lee |
| Personas distintas | Tonos de piel, siluetas, contexturas y peinados variados, además de guiños peruanos como el chullo y la llama |
| Celular | Mandos táctiles, cámara despejada y opciones en un menú lateral |
| Movimiento | Con «reducir movimiento» activo, la cámara no hace el giro de llegada |
| Equipos modestos | La calidad gráfica baja sola si hace falta |
| Abuso | Topes por red, por cuenta y por estación |

## Cómo se trabajó con IA

Abel definió la idea, eligió entre propuestas, rechazó lo que no convencía y aprobó cada versión. **Claude** se encargó de la parte visual y del mundo 3D. **Codex** aportó imágenes de referencia, trabajo de servidor y una segunda lectura de seguridad.

Tres aprendizajes:

- **Rechazar pronto ahorra trabajo.** Descartar la versión plana permitió llegar a la idea que sí valía.
- **Medir antes de ajustar.** La sincronía de la voz se corrigió midiendo la diferencia entre texto y audio: quedó entre 20 y 110 ms en pruebas locales.
- **Una segunda revisión encuentra otras cosas.** La última lectura halló dos casos que las pruebas no cubrían. Están en la versión 0.3.3.

El detalle de cada versión está en el [registro de cambios](../CHANGELOG.md).
