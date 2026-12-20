export const GAME_STORAGE_KEY = 'loto-game';
export const GAME_STORAGE_TTL_MS = 24 * 60 * 60 * 1000;

export function createGameSnapshot(game, now = Date.now(), cooldownRemaining = 0) {
  return {
    version: 1,
    savedAt: now,
    drawn: [...game.drawn],
    history: game.history,
    cooldownRemaining,
  };
}

export function parseGameSnapshot(value, now = Date.now()) {
  if (typeof value !== 'string' || value.length === 0) {
    return null;
  }

  let snapshot;
  try {
    snapshot = JSON.parse(value);
  } catch (error) {
    return null;
  }

  if (
    snapshot?.version !== 1
    || !Number.isFinite(snapshot.savedAt)
    || snapshot.savedAt > now
    || now - snapshot.savedAt >= GAME_STORAGE_TTL_MS
    || !Array.isArray(snapshot.drawn)
    || !Array.isArray(snapshot.history)
  ) {
    return null;
  }

  return snapshot;
}

export function loadGameSnapshot(storage, now = Date.now()) {
  const value = storage.getItem(GAME_STORAGE_KEY);
  const snapshot = parseGameSnapshot(value, now);
  if (value !== null && snapshot === null) {
    storage.removeItem(GAME_STORAGE_KEY);
  }
  return snapshot;
}

export function saveGameSnapshot(storage, game, now = Date.now(), cooldownRemaining = 0) {
  const snapshot = createGameSnapshot(game, now, cooldownRemaining);
  storage.setItem(GAME_STORAGE_KEY, JSON.stringify(snapshot));
  return snapshot;
}

export function clearGameSnapshot(storage) {
  storage.removeItem(GAME_STORAGE_KEY);
}
