import { MAX_NUMBER, MIN_NUMBER } from './game.js';

export function parseNumberList(input) {
  if (typeof input !== 'string' || input.trim() === '') {
    return { numbers: [], error: 'empty' };
  }

  const tokens = input.split(',').map((token) => token.trim());
  const isCompletingNextNumber = tokens.at(-1) === '' && tokens.length > 1;
  if (isCompletingNextNumber) tokens.pop();

  if (tokens.some((token) => token === '')) {
    return { numbers: [], error: 'emptyToken' };
  }

  if (tokens.some((token) => !/^\d+$/.test(token))) {
    return { numbers: [], error: 'invalid' };
  }

  const numbers = tokens.map(Number);
  if (numbers.some((number) => number < MIN_NUMBER || number > MAX_NUMBER)) {
    return { numbers: [], error: 'range' };
  }

  return { numbers: [...new Set(numbers)], error: null };
}

export function checkNumbers(input, drawnNumbers) {
  const parsed = parseNumberList(input);
  if (parsed.error) {
    return { ...parsed, results: [] };
  }

  return {
    ...parsed,
    results: parsed.numbers.map((number) => ({
      number,
      drawn: drawnNumbers.has(number),
    })),
  };
}
