export const MIN_NUMBER = 1;
export const MAX_NUMBER = 90;
export const DRAW_COOLDOWN_MS = 1000;
export const RECENT_LIMIT = 4;

export function createSecureRandomIndex(randomSource = globalThis.crypto) {
  if (!randomSource?.getRandomValues) {
    throw new Error('Web Crypto is not available in this browser.');
  }

  const value = new Uint32Array(1);

  return (upperBound) => {
    if (!Number.isInteger(upperBound) || upperBound < 1 || upperBound > 0x100000000) {
      throw new RangeError('upperBound must be an integer between 1 and 2^32.');
    }

    const limit = 0x100000000 - (0x100000000 % upperBound);
    do {
      randomSource.getRandomValues(value);
    } while (value[0] >= limit);

    return value[0] % upperBound;
  };
}

export function createLotoGame({
  randomIndex = createSecureRandomIndex(),
  cooldownMs = DRAW_COOLDOWN_MS,
} = {}) {
  let bag = [];
  let history = [];
  let nextDrawAt = 0;

  const drawn = new Set();

  function fillBag() {
    bag = Array.from(
      { length: MAX_NUMBER - MIN_NUMBER + 1 },
      (_, index) => MIN_NUMBER + index,
    );
  }

  function reset() {
    fillBag();
    drawn.clear();
    history = [];
    nextDrawAt = 0;
  }

  function canDraw(now = Date.now()) {
    return bag.length > 0 && now >= nextDrawAt;
  }

  function draw(now = Date.now()) {
    if (bag.length === 0) {
      return { status: 'complete' };
    }

    if (now < nextDrawAt) {
      return { status: 'cooldown', retryIn: nextDrawAt - now };
    }

    const index = randomIndex(bag.length);
    const number = bag[index];
    bag[index] = bag[bag.length - 1];
    bag.pop();
    drawn.add(number);
    history = [number, ...history].slice(0, RECENT_LIMIT);
    nextDrawAt = now + cooldownMs;

    return { status: 'drawn', number, retryIn: cooldownMs };
  }

  function shake() {
    for (let index = bag.length - 1; index > 0; index -= 1) {
      const swapIndex = randomIndex(index + 1);
      [bag[index], bag[swapIndex]] = [bag[swapIndex], bag[index]];
    }
  }

  function restore({ drawnNumbers, recentHistory, cooldownRemaining = 0, now = Date.now() }) {
    const validNumbers = (numbers) => (
      Array.isArray(numbers)
      && numbers.every((number) => (
        Number.isInteger(number)
        && number >= MIN_NUMBER
        && number <= MAX_NUMBER
      ))
      && new Set(numbers).size === numbers.length
    );

    if (
      !validNumbers(drawnNumbers)
      || !validNumbers(recentHistory)
      || recentHistory.length > RECENT_LIMIT
      || !recentHistory.every((number) => drawnNumbers.includes(number))
      || !Number.isFinite(cooldownRemaining)
      || cooldownRemaining < 0
    ) {
      throw new TypeError('Invalid lotto game state.');
    }

    const restoredDrawn = new Set(drawnNumbers);
    bag = ALL_NUMBERS.filter((number) => !restoredDrawn.has(number));
    drawn.clear();
    restoredDrawn.forEach((number) => drawn.add(number));
    history = [...recentHistory];
    nextDrawAt = now + Math.min(cooldownRemaining, cooldownMs);
  }

  reset();

  return {
    canDraw,
    draw,
    get drawn() {
      return new Set(drawn);
    },
    get history() {
      return [...history];
    },
    get latest() {
      return history[0] ?? null;
    },
    get remaining() {
      return bag.length;
    },
    get nextDrawAt() {
      return nextDrawAt;
    },
    reset,
    restore,
    shake,
  };
}

const ALL_NUMBERS = Array.from(
  { length: MAX_NUMBER - MIN_NUMBER + 1 },
  (_, index) => MIN_NUMBER + index,
);
