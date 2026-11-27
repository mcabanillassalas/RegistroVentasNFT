import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DECIMALES,
  RESERVA_INICIAL,
  aBase,
  aTokens,
  cashbackBase,
} from '../src/solana/cashback';

test('el cashback usa unidades base y redondea hacia abajo', () => {
  assert.equal(DECIMALES, 2);
  assert.equal(RESERVA_INICIAL, 1_000_000);
  assert.equal(cashbackBase(45, 5), 225n);
  assert.equal(aTokens(225n), 2.25);
  assert.equal(aBase(2.25), 225n);
});

test('rechaza porcentajes fuera del rango', () => {
  assert.throws(() => cashbackBase(100, 0), /entre 0 y 100/);
  assert.throws(() => cashbackBase(100, 101), /entre 0 y 100/);
});
