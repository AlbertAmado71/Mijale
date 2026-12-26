import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crosses, pitchFactor, polygonArea, squares, stateList } from './measure.ts';

test('area of a 40 x 30 ft roof outline', () => {
  assert.equal(polygonArea([{ x: 0, y: 0 }, { x: 40, y: 0 }, { x: 40, y: 30 }, { x: 0, y: 30 }]), 1200);
});

test('slope makes the roof bigger than its outline', () => {
  assert.equal(pitchFactor(0), 1);
  assert.ok(Math.abs(pitchFactor(6) - 1.118) < 0.001);
  assert.ok(Math.abs(pitchFactor(12) - Math.SQRT2) < 1e-9);
});

test('squares and bundles with waste', () => {
  assert.deepEqual(squares(3000, 10), { net: 30, bundles: 99, withWaste: 33 });
  assert.deepEqual(squares(3010, 0), { net: 30.1, bundles: 91, withWaste: 30.3 });
});

test('corners tapped out of order are detected', () => {
  const box = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 3 }, { x: 0, y: 3 }];
  assert.equal(crosses(box), false);
  assert.equal(crosses([box[0], box[2], box[1], box[3]]), true);
  // An L-shaped roof is fine.
  assert.equal(crosses([{ x: 0, y: 0 }, { x: 6, y: 0 }, { x: 6, y: 2 }, { x: 2, y: 2 }, { x: 2, y: 6 }, { x: 0, y: 6 }]), false);
});

test('state list is alphabetical in each language', () => {
  assert.ok(stateList('en').startsWith('Connecticut, Delaware'));
  assert.ok(stateList('es').startsWith('Carolina del Norte'));
});
