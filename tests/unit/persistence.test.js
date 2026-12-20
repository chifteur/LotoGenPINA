import assert from 'node:assert/strict';
import test from 'node:test';

import {
  GAME_STORAGE_KEY,
  GAME_STORAGE_TTL_MS,
  clearGameSnapshot,
  loadGameSnapshot,
  parseGameSnapshot,
  saveGameSnapshot,
} from '../../src/persistence.js';

function createStorage(initialValue = null) {
  const values = new Map();
  if (initialValue !== null) values.set(GAME_STORAGE_KEY, initialValue);

  return {
    getItem(key) {
      return values.get(key) ?? null;
    },
    removeItem(key) {
      values.delete(key);
    },
    setItem(key, value) {
      values.set(key, value);
    },
  };
}

test('snapshots include the game state and cooldown', () => {
  const game = {
    drawn: new Set([4, 90]),
    history: [90, 4],
  };
  const storage = createStorage();

  const snapshot = saveGameSnapshot(storage, game, 100, 750);

  assert.deepEqual(snapshot, {
    version: 1,
    savedAt: 100,
    drawn: [4, 90],
    history: [90, 4],
    cooldownRemaining: 750,
  });
  assert.deepEqual(parseGameSnapshot(storage.getItem(GAME_STORAGE_KEY), 101), snapshot);
});

test('snapshots expire after 24 hours', () => {
  const storage = createStorage(JSON.stringify({
    version: 1,
    savedAt: 1000,
    drawn: [7],
    history: [7],
    cooldownRemaining: 0,
  }));

  assert.equal(loadGameSnapshot(storage, 1000 + GAME_STORAGE_TTL_MS - 1) !== null, true);
  assert.equal(loadGameSnapshot(storage, 1000 + GAME_STORAGE_TTL_MS), null);
  assert.equal(storage.getItem(GAME_STORAGE_KEY), null);
});

test('invalid snapshots are removed while loading', () => {
  const storage = createStorage('{invalid json');

  assert.equal(loadGameSnapshot(storage, 500), null);
  assert.equal(storage.getItem(GAME_STORAGE_KEY), null);
});

test('future-dated and unsupported snapshots are rejected', () => {
  const future = JSON.stringify({
    version: 1,
    savedAt: 101,
    drawn: [],
    history: [],
    cooldownRemaining: 0,
  });
  const unsupported = JSON.stringify({
    version: 2,
    savedAt: 99,
    drawn: [],
    history: [],
    cooldownRemaining: 0,
  });

  assert.equal(parseGameSnapshot(future, 100), null);
  assert.equal(parseGameSnapshot(unsupported, 100), null);
});

test('clearing a snapshot removes only the game key', () => {
  const storage = createStorage(JSON.stringify({
    version: 1,
    savedAt: 1,
    drawn: [],
    history: [],
    cooldownRemaining: 0,
  }));
  storage.setItem('unrelated', 'preserved');

  clearGameSnapshot(storage);

  assert.equal(storage.getItem(GAME_STORAGE_KEY), null);
  assert.equal(storage.getItem('unrelated'), 'preserved');
});
