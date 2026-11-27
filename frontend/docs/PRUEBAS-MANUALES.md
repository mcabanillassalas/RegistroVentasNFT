# Pruebas manuales antes de clase

Se realizan en Devnet, con una wallet de práctica y el Program ID actual `4WhJ2JE9sAWfhojrb4UYTA72FuEAPoJXkLeoT3mAiArv`. Las capturas de build y deploy documentan el despliegue actual. Los Program IDs anteriores no corresponden a esta versión. Los casos de esta lista deben ejecutarse y registrarse manualmente. Las pruebas unitarias no sustituyen las pruebas en Devnet.

## Preparación

- Importar IDL; ejecutar `npm run clase:resuelto` y `npm run verificar`.
- Abrir la app en el navegador con la wallet instalada.
- Confirmar el RPC de Devnet y disponer de SOL de prueba.
- Elegir un nombre nuevo de negocio, de hasta 30 bytes UTF-8.

## Recorrido funcional

| Caso | Resultado esperado |
| --- | --- |
| Consultar saldo sin conectar wallet | Lectura pública; ninguna firma. |
| Pegar una dirección inválida | Error comprensible; la página sigue operativa. |
| Crear registro | Confirmación y lectura del registro de esa autoridad. |
| Crear Ana | Cliente ID 1; dirección presente en Registro. |
| Vender CAF01 por 50 | Venta presente, compras activas 1 y cuenta Venta decodificable. |
| Corregir importe a 55 | Mismo SKU y PDA, monto actualizado. |
| Repetir CAF01 antes de devolverlo | Rechazo del programa; no se informa éxito ni se duplica el historial. |
| Cancelar una solicitud en la wallet | Aviso de cancelación; no se anuncia operación confirmada. |
| Hacer devolución | Se cierra Venta, desaparece del historial y compras disminuye. |
| Registrar CAF01 después de devolverlo | Puede crearse otra vez porque la cuenta anterior se cerró. |
| Consultar otra autoridad desde la app | Lectura permitida; formularios de escritura deshabilitados. |

## Cashback con Token-2022

Antes de probar, abre la sección **Cashback**, conecta la wallet que será
autoridad del registro y crea un mint nuevo o pega uno existente. Guarda el
mint y el porcentaje configurado; el porcentaje vigente se usa también en las
devoluciones posteriores.

| Caso | Resultado esperado |
| --- | --- |
| Crear mint y reserva | Mint visible, dos decimales, metadata, PermanentDelegate y 1,000,000 tokens en la reserva. |
| Venta de 45 al 5 % con wallet cliente | Una transacción crea/registra la venta y envía 225 unidades base, equivalentes a 2.25 tokens. |
| Consultar el saldo de la wallet cliente | La consulta no requiere firma y muestra 2.25 tokens si comenzó en cero. |
| Repetir el mismo cliente/SKU con recompensa | El programa rechaza la venta duplicada y el saldo no cambia. |
| Devolver la venta indicando el beneficiario | Se cierra la venta y se recuperan como máximo 225 unidades base o el saldo disponible del cliente. |
| Venta sin wallet de recompensa | Conserva el flujo original y no agrega instrucciones de Token-2022. |
| Reserva insuficiente | Validación local o de red rechaza la operación; no debe confirmar venta ni movimiento de tokens. |

En Explorer revisa las instrucciones `registrar_venta` o
`hacer_devolucion`, la ATA idempotente, `TransferChecked` con el programa
Token-2022, el firmante de la autoridad y el resultado `err: null`. Conserva
solo direcciones públicas y firmas; no incluyas claves ni frases de recuperación.

El bloqueo visual de otra autoridad no demuestra por sí mismo el control onchain. Para documentarlo, utiliza también el cliente de Playground de los días 1–2 y una cuenta/autoridad que no corresponda; comprueba que las restricciones del programa rechacen el intento.

## Estados de error que hay que explicar

- Un fallo de preflight puede detectarse antes de que una transacción llegue a procesarse. No siempre habrá una transacción fallida visible en Explorer.
- Una firma enviada no equivale a ejecución exitosa; el resultado de confirmación incluye `err`.
- Si se pierde la confirmación, consulta la firma antes de repetir la operación.
- Un fallo de lectura después de confirmar no revierte una operación ya ejecutada.

## Evidencia para la sesión y el milestone

Guarda código/revisión utilizados, Program ID, direcciones públicas de las cuentas, firmas cuando existan, resultado esperado y resultado observado. Para rechazos de preflight pueden servir los logs y la explicación de la restricción que los causó.

No incluyas claves privadas, frases de recuperación ni datos personales reales de clientes.