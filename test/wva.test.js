import test from 'node:test';
import assert from 'node:assert/strict';

import {
  formatCleanNumber,
  pickBestPrefix,
  solveWva,
  toBaseUnit,
} from '../code-view/w-v-a/wva.js';

test('SI prefix conversion uses the selected multiplier', () => {
  assert.equal(toBaseUnit(2, 'kilo').baseValue, 2000);
  assert.equal(toBaseUnit(5, 'milli').baseValue, 0.005);
  assert.equal(toBaseUnit(3, 'unknown').baseValue, 3);
});

test('best SI prefix handles zero, small, and large magnitudes', () => {
  assert.equal(pickBestPrefix(0).id, 'base');
  assert.equal(pickBestPrefix(0.001).id, 'milli');
  assert.equal(pickBestPrefix(1e-9).id, 'micro');
  assert.equal(pickBestPrefix(1200).id, 'kilo');
  assert.equal(pickBestPrefix(-2e6).id, 'mega');
});

test('number formatting avoids floating-point display noise', () => {
  assert.equal(formatCleanNumber(0.00075), '0.00075');
  assert.equal(formatCleanNumber(0), '0');
  assert.equal(formatCleanNumber(Number.POSITIVE_INFINITY), '0');
});

test('DC power calculation converts base units and returns explanatory steps', () => {
  const result = solveWva({ target: 'watts', inputAValue: '230', inputBValue: '2' });
  assert.equal(result.error, null);
  assert.equal(result.resultBase, 460);
  assert.equal(result.bestFormatted, '460 W');
  assert.equal(result.formulaPlain, 'P = V × I');
  assert.equal(result.step1A.includes('already base unit'), true);
  assert.equal(result.scaleTable.length, 6);
});

test('AC power calculation applies the power factor', () => {
  const result = solveWva({
    target: 'watts', inputAValue: '230', inputBValue: '2',
    isAc: true, powerFactor: '0.8',
  });
  assert.equal(result.error, null);
  assert.equal(result.resultBase, 368);
  assert.equal(result.formulaPlain, 'P = V × I × PF');
});

test('current and voltage calculations use the expected division formulas', () => {
  const current = solveWva({ target: 'amps', inputAValue: '120', inputBValue: '12' });
  const voltage = solveWva({ target: 'volts', inputAValue: '120', inputBValue: '2' });
  assert.equal(current.resultBase, 10);
  assert.equal(current.formulaPlain, 'I = P ÷ V');
  assert.equal(voltage.resultBase, 60);
  assert.equal(voltage.formulaPlain, 'V = P ÷ I');
});

test('prefixed inputs are converted before calculating', () => {
  const result = solveWva({
    target: 'watts', inputAValue: '230', inputBValue: '500', inputBPrefix: 'milli',
  });
  assert.equal(result.resultBase, 115);
});

test('empty, malformed, and negative input are handled without throwing', () => {
  assert.equal(solveWva({
    target: 'watts', inputAValue: '', inputBValue: '2',
  }).empty, true);

  assert.match(solveWva({
    target: 'watts', inputAValue: '12V', inputBValue: '2',
  }).error, /valid numbers/i);

  assert.match(solveWva({
    target: 'watts', inputAValue: '-12', inputBValue: '2',
  }).error, /non-negative/i);
});

test('AC power factor bounds and division by zero are validated', () => {
  assert.match(solveWva({
    target: 'watts', inputAValue: '230', inputBValue: '2',
    isAc: true, powerFactor: '0',
  }).error, /Power Factor/i);

  assert.match(solveWva({
    target: 'watts', inputAValue: '230', inputBValue: '2',
    isAc: true, powerFactor: '0.001',
  }).error, /Power Factor/i);

  assert.equal(solveWva({
    target: 'watts', inputAValue: '230', inputBValue: '2',
    isAc: true, powerFactor: '0.01',
  }).error, null);

  assert.match(solveWva({
    target: 'amps', inputAValue: '120', inputBValue: '0',
  }).error, /cannot be 0/i);
});

test('commas are accepted only as thousands separators', () => {
  const grouped = solveWva({ target: 'watts', inputAValue: '1,000', inputBValue: '2' });
  assert.equal(grouped.error, null);
  assert.equal(grouped.resultBase, 2000);

  // A decimal comma must not be silently read as 15.
  assert.match(solveWva({
    target: 'watts', inputAValue: '1,5', inputBValue: '2',
  }).error, /valid numbers/i);
  assert.match(solveWva({
    target: 'watts', inputAValue: '12,34,56', inputBValue: '2',
  }).error, /valid numbers/i);
});

test('results are free of floating-point noise', () => {
  const result = solveWva({ target: 'watts', inputAValue: '0.1', inputBValue: '3' });
  assert.equal(result.resultBase, 0.3);
});

test('overflow and underflow are reported instead of shown as 0', () => {
  assert.match(solveWva({
    target: 'watts', inputAValue: '1' + '0'.repeat(308),
    inputBValue: '1' + '0'.repeat(308),
  }).error, /outside the range/i);

  assert.match(solveWva({
    target: 'amps', inputAValue: '0.' + '0'.repeat(300) + '1', inputBValue: '1' + '0'.repeat(300),
  }).error, /outside the range/i);

  // Genuine zero input is still a valid zero result.
  const zero = solveWva({ target: 'watts', inputAValue: '0', inputBValue: '5' });
  assert.equal(zero.error, null);
  assert.equal(zero.resultBase, 0);
});

test('power factor errors identify the offending field', () => {
  const result = solveWva({
    target: 'watts', inputAValue: '230', inputBValue: '2',
    isAc: true, powerFactor: '2',
  });
  assert.equal(result.errorField, 'pf');
});

test('small values keep their significant digits', () => {
  assert.equal(formatCleanNumber(0.0000123456), '0.0000123456');
  assert.equal(formatCleanNumber(1234.5678), '1,234.5678');
});
