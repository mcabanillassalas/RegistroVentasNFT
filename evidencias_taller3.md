# Evidencias del Taller 3

## Estado local verificable

- Rama: `main`
- Proyecto: `RegistroVentasNFT`
- Backend y despliegue: se conserva el backend y el Program ID heredado de
  `RegistroVentasTokenSPL`
- `declare_id!`, IDL, cliente Codama y
  `frontend/src/config/programa.json`: sin cambios en esta entrega
- Dependencias incorporadas:
  - `@metaplex-foundation/mpl-core`
  - `@metaplex-foundation/umi`
  - `@metaplex-foundation/umi-bundle-defaults`
  - `@metaplex-foundation/umi-web3js-adapters`
- Archivos protegidos sin cambios:
  - `backend/src/lib.rs`
  - `frontend/idl.json`
  - `frontend/clients/js/src/generated/`
  - `frontend/src/solana/acciones.ts`
- Nuevos archivos principales:
  - `frontend/src/solana/certificados.ts`
  - `frontend/src/solana/certificadoCore.ts`
  - `frontend/src/solana/reconocimientos.ts`
  - `frontend/src/components/Certificados.tsx`
  - `frontend/tests/certificados.test.ts`
- Integracion de interfaz:
  - vista `Reconocimientos`;
  - campo opcional de wallet de reconocimiento en ventas;
  - configuracion de coleccion y metadata;
  - consulta de pendientes y emitidos.

## Validacion local

- Node.js: `24.19.0`, dentro del rango configurado
- `npm run verificar`: paso
- Pruebas: 17 pruebas pasaron
- Build: paso y produjo `frontend/dist`
- Comprobacion de contrato: paso; IDL, Program ID y cliente Codama siguen
  coherentes
- Prueba focalizada:
  - hitos `1`, `3` y `5`;
  - duplicados comparados por registro, cliente y hito;
  - conversion de enlaces `github.com/.../blob/...`;
  - rechazo de URLs no HTTPS;
  - limite de longitud de metadata.

## Medicion de serializacion

Se construyo un caso representativo con:

- URI de 199 caracteres;
- nombre de coleccion de longitud maxima demostrativa;
- nombre de cliente de longitud maxima demostrativa;
- hito 5;
- id de cliente 65535.

Resultado:

- transaccion de Asset: `845` bytes;
- limite requerido: `1232` bytes;
- cumple el limite: `sí`;
- instruccion Core encontrada: `sí`;
- decodificacion del dato Core: `sí`;
- nombre decodificado: `Reconocimiento 5 compras`;
- URI decodificada igual a la usada en la prueba.

El script temporal usado para esta medicion fue eliminado y no quedo dentro
del commit.

## Evidencias reales pendientes

Las siguientes comprobaciones requieren una wallet real y no pueden sustituirse
por typecheck, pruebas o build:

- direccion de la coleccion creada;
- transaccion de creacion de la coleccion;
- direccion de al menos un Asset;
- transaccion de venta con reconocimiento del hito 1;
- transaccion de venta del hito 3;
- venta sin certificado donde no corresponda emitir;
- devolucion y nueva llegada al hito sin certificado duplicado;
- venta sin wallet de reconocimiento que conserve el flujo original;
- emission manual de un pendiente;
- costo estimado calculado antes y despues de emitir el pendiente;
- captura de la vista Pendientes;
- captura de la vista Emitidos;
- captura del Asset en Explorer;
- owner, coleccion, URI, atributos y estado congelado del Asset;
- rechazo por certificado duplicado si se prueba;
- resultado de cada prueba que ocurrio en validacion local, simulacion o
  ejecucion on-chain.

No deben incluirse en esta entrega:

- frases semilla;
- claves privadas;
- archivos `.env`;
- keypairs;
- API keys;
- datos personales reales;
- URLs privadas o credenciales.
