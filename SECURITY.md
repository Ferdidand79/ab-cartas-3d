# Seguridad

## Reportar un problema

Usa **Security → Report a vulnerability** en este repositorio. El reporte llega en privado. No abras un issue público con los detalles ni pruebes ataques contra la demo: tiene cartas de personas reales. Puedes reproducirlo todo en local.

## Qué protege el proyecto

| Riesgo | Medida |
|---|---|
| Leer cartas ajenas | La API pública nunca entrega el texto completo. El panel exige sesión y cada consulta se limita a la estación de esa sesión |
| Robo de códigos | Se guardan con `scrypt` y una sal por código, nunca en texto |
| Sesión falsificada | Cookie `HttpOnly`, `Secure` y `SameSite=Lax`, firmada con HMAC-SHA256. Salir cierra todas las sesiones |
| Adivinar el código | 8 intentos por red y 60 por cuenta cada 10 minutos |
| Spam de cartas | 20 por red y 150 por estación cada 10 minutos, y 3000 por estación al día |
| Pedidos desde otra web | Se comprueba el origen en todo pedido que modifica datos |
| Inyección SQL | Todos los valores viajan como parámetros |
| Código inyectado en una carta | React escapa el texto y una política CSP limita de dónde se cargan recursos |
| Datos inesperados | Lista cerrada de campos, tamaños máximos y validación de tipos |

No se guarda la dirección IP: solo un código derivado que se borra pasado un día, cuando llegan nuevos pedidos.

## Límites conocidos

- **Los puntos de los retos los declara el navegador.** Se pueden falsear, así que los «secretos» de los módulos son un juego: no pongas allí nada privado.
- **El filtro de tono funciona por reglas.** No entiende ironía ni contexto.
- **Las cartas no están cifradas de extremo a extremo.** Quien administra la base de datos puede leerlas.
- **La CSP permite scripts en línea**, porque Next.js los escribe en la página.
- **Un ataque masivo desde muchas redes** depende de la protección del proveedor.

## Claves

Este repositorio no contiene claves. `abel-local` y `secreto-local-ab` son valores de desarrollo: en producción, la aplicación no arranca sesiones sin `SESSION_SECRET` ni consulta datos sin `DATABASE_URL`.
