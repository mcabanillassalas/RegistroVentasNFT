# Changelog

Historial acumulado de los cambios principales de `RegistroVentasNFT`, copia
de `RegistroVentasTokenSPL` y derivado originalmente de `RegistroVentasAgent`.
No incluye claves, configuraciones privadas ni datos del archivo `.env.taller1`.

## 2026-11-27 — Evidencias de Metaplex Core (Taller 3)

- Se actualizaron `README.md` y `evidencias_taller3.md` para reflejar las
  capturas reales añadidas a `evidencias_taller3/`.
- Las capturas muestran la colección Core creada en Devnet y la URI raw de
  metadata configurada.
- La aplicación muestra la emisión de `Reconocimiento 1 compra` y un costo
  estimado de 0.004086 SOL.
- La wallet muestra el NFT y su imagen; también presenta el aviso `Sin
  verificación`, por lo que la evidencia no se describe como una verificación
  externa.
- Las firmas y enlaces directos de Explorer, los hitos 3 y 5, y la prueba de
  venta más Asset en una sola transacción siguen pendientes de evidencia
  adicional.
- No se modificaron el backend, el Program ID ni `declare_id!`.

## 2026-11-26 — Integración del Taller 2 de cashback

- El trabajo del Taller 2 se realizó directamente en la rama `main`.
- Se agregaron las dependencias `@solana/spl-token` y
  `@solana/spl-token-metadata`.
- Se integraron archivos puros para construir instrucciones Token-2022 y
  funciones de venta/devolución con cashback.
- Se agregó la vista Cashback y campos opcionales de recompensa en ventas y
  devoluciones.
- Se conservaron los flujos originales cuando no se proporciona una wallet de
  recompensa.
- `npm run verificar` pasó con 14 pruebas y build de producción.
- Las pruebas reales en Devnet quedan pendientes de ejecución manual con
  wallet y SOL de práctica.

## 2026-11-26 — Separación del Taller 1 y actualización de identidad

- Se actualizó la documentación y configuración local para el nombre
  `RegistroVentasAgent`.
- Se actualizaron README, planes del Taller 1, nombre del agente, título del
  frontend y nombres de los paquetes npm.
- El remoto GitHub se configuró con el slug nuevo
  `mcabanillassalas/RegistroVentasAgent`.
- Se incorporó `token/` como proyecto de referencia local del Taller 2.
  Los archivos runtime del cashback se integran en el frontend principal,
  no se ejecutan desde esa copia independiente.
- Se agregó este archivo para mantener el historial del proyecto.

## 2026-11-25 a 2026-11-26 — Agente de consulta del Taller 1

- Se adaptó `agent/` a una consulta conversacional de solo lectura para cuentas
  `Registro`, `Cliente` y `Venta` V1 en Solana Devnet.
- Se agregó la herramienta `REGISTRO_RESUMEN_NEGOCIO`, con cálculo de ventas
  activas, montos y mejor cliente, incluyendo manejo de empates y ausencia de
  ventas.
- Se retiraron del flujo activo las capacidades heredadas de Binance,
  exploración general, administración de tokens y NFTs.
- Se configuró la lectura de parámetros desde `.env.taller1`, ignorado por Git.
  El agente no requiere ni usa una clave privada de Solana.
- Se añadió selección de proveedor: OpenAI o Groq en modo online y LM Studio en
  modo local.
- Se cambió el modelo predeterminado de Groq a `openai/gpt-oss-120b`, compatible
  con tool calling, tras el retiro de `llama-3.3-70b-versatile` para cuentas
  Developer.
- Se reemplazó el ejemplo de entorno por valores de muestra y placeholders.
- Se restauraron las dependencias locales de `agent/` con `npm install`.
- `npm run typecheck` pasó sin errores.
- `npm test` pasó las 7 pruebas del agente.
- `npm run prueba` encontró el registro `Cafe WayLearn D1`, con 2 clientes y
  2 ventas V1 activas por un monto total de 100 unidades.
- Se inició `npm start` con Groq y se verificaron respuestas sobre cantidad de
  clientes, ventas activas y monto total.
- La consulta registró un empate: Bodega Don Pepe y Ana Torroja tienen una venta
  activa de 50 unidades cada una.
- Se conservó la evidencia de la interacción en
  `evidencias_taller1/agente-interaccion.md`.
- Se creó `evidencias.md` para separar las comprobaciones completadas de las
  evidencias pendientes y documentar los pasos seguros para obtenerlas.

## 2026-11-25 — Sincronización del despliegue Devnet

- Se confirmó el despliegue del programa en Devnet con el Program ID
  `4WhJ2JE9sAWfhojrb4UYTA72FuEAPoJXkLeoT3mAiArv`.
- Se corrigió el ID distinto que había quedado en el IDL y el frontend.
- Se regeneró el cliente Codama y se sincronizaron `frontend/idl.json` y
  `frontend/src/config/programa.json` con la dirección desplegada.
- Se actualizaron los documentos de despliegue para distinguir el programa nuevo
  del despliegue anterior y registraron las capturas de build y deploy.

## Fundación conservada

- El backend Anchor mantiene ventas V1 e incorpora Inventario V2 y baja
  condicionada de clientes.
- El frontend React/Vite consulta y administra el programa desplegado en Devnet
  mediante el cliente TypeScript generado.
- El programa y las cuentas de la entrega original `RegistroVentas` se
  mantienen separados de este despliegue.

## Validación registrada

- Frontend: `npm run verificar` — typecheck, 12 pruebas, comprobación IDL y build
  completados correctamente.
- Agente: `npm run typecheck` y `npm test` — 7 pruebas completadas correctamente.
- Lectura Devnet: 2 clientes y 2 ventas V1 activas, una por cada cliente,
  con un monto total de 100 unidades.
- Modelo: Groq respondió usando el resumen consultado por la herramienta
  `REGISTRO_RESUMEN_NEGOCIO`.