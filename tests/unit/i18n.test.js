import assert from 'node:assert/strict';
import test from 'node:test';

import {
  getDictionary,
  resolveLanguage,
  supportedLanguages,
  translate,
} from '../../src/i18n.js';

test('every supported language has the full English source key set', () => {
  const sourceKeys = Object.keys(getDictionary('en')).sort();

  assert.deepEqual(supportedLanguages, ['en', 'fr', 'de', 'it']);
  for (const language of supportedLanguages) {
    assert.deepEqual(Object.keys(getDictionary(language)).sort(), sourceKeys);
    assert.ok(Object.values(getDictionary(language)).every((value) => value.length > 0));
  }
});

test('translation interpolates values and resolves unknown languages to English', () => {
  assert.equal(translate('fr', 'remaining', { remaining: 42 }), '42 restant(s)');
  assert.equal(resolveLanguage('unknown'), 'en');
  assert.equal(translate('unknown', 'draw'), 'Draw a number');
});

test('options label is translated across all supported languages', () => {
  assert.equal(translate('en', 'options'), 'Options');
  assert.equal(translate('fr', 'options'), 'Options');
  assert.equal(translate('de', 'options'), 'Optionen');
  assert.equal(translate('it', 'options'), 'Opzioni');
});
