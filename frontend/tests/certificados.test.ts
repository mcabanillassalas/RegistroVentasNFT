import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HITOS,
  hitoAlcanzado,
  hitosPendientes,
  uriMetadata,
  yaEmitido,
  type Emitido,
} from '../src/solana/certificados';

test('los hitos se alcanza exactamente en 1, 3 y 5 compras', () => {
  assert.deepEqual(HITOS, [1, 3, 5]);
  assert.equal(hitoAlcanzado(1), 1);
  assert.equal(hitoAlcanzado(2), null);
  assert.equal(hitoAlcanzado(3), 3);
  assert.equal(hitoAlcanzado(5), 5);
});

test('pendientes excluye hitos ya emitidos para la misma raiz y cliente', () => {
  const emitidos: Emitido[] = [
    {
      direccion: 'asset-1',
      owner: 'wallet-cliente',
      hito: 1,
      cliente: 7,
      registro: 'registro-a',
    },
  ];

  assert.deepEqual(
    hitosPendientes('registro-a', 7, 3, emitidos),
    [3],
  );
  assert.equal(
    yaEmitido('registro-a', 7, 1, emitidos),
    true,
  );
  assert.equal(
    yaEmitido('registro-b', 7, 1, emitidos),
    false,
  );
});

test('convierte enlaces blob de GitHub y rechaza metadata invalida', () => {
  assert.equal(
    uriMetadata(
      'https://github.com/usuario/repositorio/blob/main/metadata.json',
    ),
    'https://raw.githubusercontent.com/usuario/repositorio/main/metadata.json',
  );
  assert.throws(
    () => uriMetadata('http://ejemplo.com/metadata.json'),
    /URL https pública/,
  );
  assert.throws(
    () => uriMetadata(`https://example.com/${'a'.repeat(190)}`),
    /máximo 200/,
  );
});
