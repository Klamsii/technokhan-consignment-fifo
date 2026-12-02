import assert from 'node:assert/strict';
import test from 'node:test';

import { describeLayers, remainingOf, splitSaleByLayers } from './consignment-layers.ts';

const oldBatch = {
  id: 'batch-a', transferPrice: 120, quantity: 8, soldQty: 2, returnedQty: 1, boughtOutQty: 1,
};
const newBatch = {
  id: 'batch-b', transferPrice: 150, quantity: 6, soldQty: 0, returnedQty: 0,
};

test('deducts sold, returned and bought-out quantities', () => {
  assert.equal(remainingOf(oldBatch), 4);
  assert.equal(remainingOf({ ...oldBatch, soldQty: 10 }), 0);
});

test('uses the original transfer price and exhausts the old batch first', () => {
  const result = splitSaleByLayers(7, [oldBatch, newBatch], 200);
  assert.deepEqual(result.layers, [
    { batchId: 'batch-a', qty: 4, price: 120 },
    { batchId: 'batch-b', qty: 3, price: 150 },
  ]);
  assert.equal(result.amount, 930);
  assert.equal(result.unitPrice, 930 / 7);
  assert.equal(result.uncovered, 0);
  assert.equal(oldBatch.soldQty, 2);
});

test('uses the fallback only for units with no remaining layer', () => {
  const result = splitSaleByLayers(5, [oldBatch], 200);
  assert.deepEqual(result.layers.at(-1), { batchId: null, qty: 1, price: 200 });
  assert.equal(result.amount, 680);
  assert.equal(result.uncovered, 1);
  assert.equal(splitSaleByLayers(3, [], 200).amount, 600);
});

test('handles fractional quantities and skips exhausted layers', () => {
  const usedUp = { ...oldBatch, soldQty: 8 };
  const result = splitSaleByLayers(1.5, [usedUp, newBatch], 200);
  assert.deepEqual(result.layers, [{ batchId: 'batch-b', qty: 1.5, price: 150 }]);
  assert.equal(result.amount, 225);
});

test('allocates nothing for a nonpositive requested quantity', () => {
  for (const qty of [0, -1]) {
    assert.deepEqual(splitSaleByLayers(qty, [oldBatch], 200), {
      amount: 0, layers: [], unitPrice: 0, uncovered: 0,
    });
  }
});

test('formats the allocation one layer at a time', () => {
  const { layers } = splitSaleByLayers(5, [oldBatch, newBatch], 200);
  assert.equal(describeLayers(layers), '4 шт х 120 ₸ + 1 шт х 150 ₸');
});
