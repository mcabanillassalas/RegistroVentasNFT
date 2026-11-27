# Evidencias del Taller 2

## Estado local verificable

- Rama: `main`
- Dependencias: `@solana/spl-token` y `@solana/spl-token-metadata`
- `npm run verificar`: pasó
- Pruebas: 14 pruebas pasaron, incluida la cobertura focalizada de cálculo
  Cashback
- Build: produjo `frontend/dist`
- Contrato: IDL, Program ID y cliente Codama siguen coherentes
- Interfaz: se agregaron las vistas y campos del Taller 2
- Archivos protegidos sin cambios:
  - `backend/src/lib.rs`
  - `frontend/idl.json`
  - `frontend/clients/js/src/generated/`
  - `frontend/src/solana/acciones.ts`
- Nuevos archivos principales:
  - `frontend/src/solana/cashback.ts`
  - `frontend/src/solana/lealtad.ts`
  - `frontend/src/components/Cashback.tsx`
  - `frontend/tests/cashback.test.ts`

## Prueba unitaria de cálculo

La prueba enfocada confirmó:

- 45 unidades al 5 % producen 225 unidades base.
- 225 unidades base representan 2.25 tokens.
- El porcentaje debe estar entre 0 y 100.
- La reserva configurada es de 1,000,000 tokens.

## Evidencias reales pendientes

La ejecución con wallet real no puede sustituirse por el build. Deben conservarse
sin secretos:

- dirección del mint;
- transacción de creación y emisión;
- transacción de venta con cashback;
- transacción de devolución con recuperación;
- saldos antes y después;
- captura de la vista Cashback;
- consulta sin firma;
- rechazo por venta duplicada;
- rechazo por reserva insuficiente si se prueba;
- resultado de `npm run verificar`.

No deben incluirse `.env`, claves privadas, keypairs de mint, frases semilla ni
credenciales.

## Riesgos comunicados

- `PermanentDelegate` permite al negocio mover tokens de cualquier ATA de ese
  mint, no solo los relacionados con devoluciones.
- La venta no guarda on-chain la relación entre wallet beneficiaria y Venta.
- Cambiar el porcentaje cambia el cálculo de devoluciones futuras.
- El importe corregido no ajusta cashback enviado previamente.
- `localStorage` no es respaldo on-chain.
- El cashback no representa SOL ni reembolso garantizado.
