import test from 'node:test';
import assert from 'node:assert/strict';

import { analyzeLuhn } from '../code-view/luhn-algorithm/luhn.js';

test('verifies a known-valid Luhn number', () => {
  const result = analyzeLuhn('79927398713');
  assert.equal(result.valid, true);
  assert.equal(result.empty, false);
  assert.equal(result.checkDigit, 3);
  assert.equal(result.total % 10, 0);
  assert.equal(result.steps.length, 11);
});

test('rejects a known-invalid check digit', () => {
  const result = analyzeLuhn('79927398714');
  assert.equal(result.valid, false);
  assert.equal(result.checkDigit, 4);
  assert.equal(result.expectedCheckDigit, 3);
});

test('accepts spaces and hyphens as formatting separators', () => {
  const result = analyzeLuhn('7992 7398-713');
  assert.equal(result.digits, '79927398713');
  assert.equal(result.valid, true);
  assert.equal(result.hasInvalidChars, false);
});

test('generates the expected check digit and full number', () => {
  const generated = analyzeLuhn('7992739871', 'generate');
  const verified = analyzeLuhn(generated.fullNumber);
  assert.equal(generated.checkDigit, 3);
  assert.equal(generated.fullNumber, '79927398713');
  assert.equal(generated.valid, true);
  assert.equal(verified.valid, true);
});

test('empty and too-short inputs are not marked valid', () => {
  const empty = analyzeLuhn('---');
  const short = analyzeLuhn('7');
  assert.equal(empty.empty, true);
  assert.equal(empty.valid, false);
  assert.equal(empty.steps.length, 0);
  assert.equal(short.empty, false);
  assert.equal(short.valid, false);
});

test('flags non-digit characters while analyzing the remaining digits', () => {
  const result = analyzeLuhn('7992739871x');
  assert.equal(result.hasInvalidChars, true);
  assert.equal(result.digits, '7992739871');
  assert.equal(result.valid, false);
});
