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

## Evidencia Devnet adjunta

Las siguientes capturas muestran interacciones con la app configurada para
Devnet. Se conservan en `evidencias_taller3/`.

### Creación de la colección

- [coleccion-nft-creada.png](./evidencias_taller3/coleccion-nft-creada.png):
  muestra la vista Reconocimientos, la dirección de la colección y el aviso
  `Colección creada`.
- [coleccion-nft-creada-2.png](./evidencias_taller3/coleccion-nft-creada-2.png):
  muestra la configuración guardada y la URI de metadata convertida a
  `raw.githubusercontent.com`.

![Colección creada](./evidencias_taller3/coleccion-nft-creada.png)

### Emisión del reconocimiento y costo observado

- [reconocimiento-1.png](./evidencias_taller3/reconocimiento-1.png): la app
  muestra `Reconocimiento 1 compra emitido`, un costo estimado de
  **0.004086 SOL** y el Asset en la lista Emitidos. La captura muestra también
  a Ana Torroja todavía en Pendientes.
- [recompensa.png](./evidencias_taller3/recompensa.png): captura del formulario
  de venta con campos de wallet de cashback y de reconocimiento rellenados.
  Es evidencia del formulario, pero no muestra un aviso de confirmación de esa
  venta ni su firma; por sí sola no acredita que se ejecutara.

![Reconocimiento emitido en la aplicación](./evidencias_taller3/reconocimiento-1.png)

El importe `0.004086 SOL` es el costo estimado que muestra la aplicación tras
comparar saldos antes y después; no es una tarifa fija ni una medición
independiente de Explorer.

### NFT visible en la wallet

- [reconocimiento-1-nft.png](./evidencias_taller3/reconocimiento-1-nft.png):
  muestra el reconocimiento en la wallet junto con el aviso `Sin verificación`.
- [reconocimiento-1-nft-verificado.png](./evidencias_taller3/reconocimiento-1-nft-verificado.png):
  muestra la ficha del NFT y su imagen en la wallet.

Estas capturas confirman que el NFT se muestra en la wallet y que se carga su
imagen. El aviso `Sin verificación` significa que la wallet no lo presenta
como verificado; no debe describirse como una verificación externa de la
colección.

## Comprobaciones respaldadas y pendientes

### Respaldadas por las capturas

- La app confirmó la creación de una colección en Devnet.
- La configuración guardada muestra la URI raw de metadata.
- La app confirmó la emisión de `Reconocimiento 1 compra` y mostró un costo
  estimado de 0.004086 SOL.
- El Asset apareció en la lista Emitidos y en la wallet, con su imagen.
- La wallet mostró expresamente el estado `Sin verificación`.

### Pendientes de evidencia independiente o pruebas adicionales

- Guardar las firmas y enlaces directos de Explorer para la creación de la
  colección y la emisión del Asset.
- Confirmar en Explorer los atributos on-chain, la colección, el owner y el
  estado del plugin `PermanentFreezeDelegate`.
- Capturar una venta confirmada que incluya `registrar_venta` y la creación
  Core en la misma transacción; la captura `recompensa.png` solo muestra el
  formulario antes de acreditar su envío.
- Probar y documentar los hitos 3 y 5.
- Probar una venta que no alcance un hito y una venta sin wallet de
  reconocimiento.
- Probar una devolución y volver a alcanzar el hito sin crear un Asset
  duplicado.
- Emitir un pendiente adicional y guardar su firma y medición.
- Probar rechazos y anotar si ocurrieron en validación local, simulación o
  ejecución on-chain.

No deben incluirse en esta entrega:

- frases semilla;
- claves privadas;
- archivos `.env`;
- keypairs;
- API keys;
- datos personales reales;
- URLs privadas o credenciales.
