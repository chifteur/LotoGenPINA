import assert from 'node:assert/strict';
import test from 'node:test';

import { checkNumbers, parseNumberList } from '../../src/checker.js';

test('number checker trims values and removes duplicates', () => {
  assert.deepEqual(parseNumberList(' 7, 12,7, 90 '), {
    error: null,
    numbers: [7, 12, 90],
  });
});

for (const [input, error] of [
  ['', 'empty'],
  ['   ', 'empty'],
  ['1,,2', 'emptyToken'],
  [',1', 'emptyToken'],
  ['1.5', 'invalid'],
  ['1e2', 'invalid'],
  ['+2', 'invalid'],
  ['two', 'invalid'],
  ['0', 'range'],
  ['91', 'range'],
]) {
  test(`number checker rejects ${JSON.stringify(input)}`, () => {
    assert.equal(parseNumberList(input).error, error);
  });
}

test('number checker keeps completed values visible while entering the next number', () => {
  assert.deepEqual(parseNumberList('4, 12,'), {
    error: null,
    numbers: [4, 12],
  });
  assert.deepEqual(checkNumbers('4, 12, ', new Set([12])).results, [
    { number: 4, drawn: false },
    { number: 12, drawn: true },
  ]);
});

test('number checker still rejects extra empty tokens', () => {
  assert.equal(parseNumberList('1,,').error, 'emptyToken');
});

test('number checker reports drawn state without changing the set', () => {
  const drawn = new Set([4, 90]);

  assert.deepEqual(checkNumbers('4, 12, 90', drawn).results, [
    { number: 4, drawn: true },
    { number: 12, drawn: false },
    { number: 90, drawn: true },
  ]);
  assert.deepEqual([...drawn], [4, 90]);
});
