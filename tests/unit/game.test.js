import assert from 'node:assert/strict';
import test from 'node:test';

import { createLotoGame, createSecureRandomIndex } from '../../src/game.js';

test('secure random index rejects values that would create modulo bias', () => {
  const values = [0xffffffff, 89];
  const randomIndex = createSecureRandomIndex({
    getRandomValues(array) {
      array[0] = values.shift();
      return array;
    },
  });

  assert.equal(randomIndex(90), 89);
  assert.equal(values.length, 0);
});

test('secure random index validates its upper bound', () => {
  const randomIndex = createSecureRandomIndex({
    getRandomValues(array) {
      array[0] = 0;
      return array;
    },
  });

  for (const invalid of [0, -1, 1.5, 0x100000001]) {
    assert.throws(() => randomIndex(invalid), RangeError);
  }
});

test('a complete game draws every number exactly once', () => {
  const game = createLotoGame({ randomIndex: () => 0, cooldownMs: 1 });
  const results = [];

  for (let time = 0; time < 90; time += 1) {
    results.push(game.draw(time).number);
  }

  assert.equal(game.remaining, 0);
  assert.equal(game.drawn.size, 90);
  assert.deepEqual([...game.drawn].sort((a, b) => a - b),
    Array.from({ length: 90 }, (_, index) => index + 1));
  assert.equal(new Set(results).size, 90);
  assert.deepEqual(game.draw(90), { status: 'complete' });
});

test('cooldown blocks rapid draws and expires at its exact boundary', () => {
  const game = createLotoGame({ randomIndex: () => 0 });

  assert.deepEqual(game.draw(0), { status: 'drawn', number: 1, retryIn: 1000 });
  assert.deepEqual(game.draw(999), { status: 'cooldown', retryIn: 1 });
  assert.equal(game.draw(1000).status, 'drawn');
  assert.equal(game.remaining, 88);
});

test('recent history retains only the four latest draws in newest-first order', () => {
  const game = createLotoGame({ randomIndex: () => 0, cooldownMs: 1 });

  for (let time = 0; time < 6; time += 1) {
    game.draw(time);
  }

  assert.deepEqual(game.history, [86, 87, 88, 89]);
  assert.equal(game.latest, 86);
});

test('shake preserves drawn and remaining numbers', () => {
  const game = createLotoGame({ randomIndex: () => 0 });
  game.draw(0);
  const drawnBefore = [...game.drawn];
  const remainingBefore = game.remaining;

  game.shake();

  assert.deepEqual([...game.drawn], drawnBefore);
  assert.equal(game.remaining, remainingBefore);
  assert.deepEqual(game.history, [1]);
});

test('reset restores the bag, history, and cooldown', () => {
  const game = createLotoGame({ randomIndex: () => 0 });
  game.draw(0);

  game.reset();

  assert.equal(game.remaining, 90);
  assert.equal(game.drawn.size, 0);
  assert.deepEqual(game.history, []);
  assert.equal(game.canDraw(0), true);
  assert.equal(game.nextDrawAt, 0);
});

test('restore preserves drawn numbers, recent history, and remaining cooldown', () => {
  const game = createLotoGame({ randomIndex: () => 0 });

  game.restore({
    drawnNumbers: [1, 90],
    recentHistory: [90, 1],
    cooldownRemaining: 750,
    now: 2000,
  });

  assert.deepEqual([...game.drawn], [1, 90]);
  assert.deepEqual(game.history, [90, 1]);
  assert.equal(game.latest, 90);
  assert.equal(game.remaining, 88);
  assert.deepEqual(game.draw(2749), { status: 'cooldown', retryIn: 1 });
  assert.equal(game.draw(2750).status, 'drawn');
});

test('restore rejects malformed or contradictory state', () => {
  const game = createLotoGame({ randomIndex: () => 0 });

  assert.throws(() => game.restore({
    drawnNumbers: [1, 1],
    recentHistory: [1],
  }), TypeError);
  assert.throws(() => game.restore({
    drawnNumbers: [1],
    recentHistory: [2],
  }), TypeError);
  assert.throws(() => game.restore({
    drawnNumbers: [91],
    recentHistory: [],
  }), TypeError);
  assert.equal(game.remaining, 90);
});
