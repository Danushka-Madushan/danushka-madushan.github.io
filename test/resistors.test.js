import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BAND_ROLES,
  COLOR_BY_ID,
  DEFAULT_BANDS,
  calculateCurrentLimitingResistor,
  calculateResistor,
  formatOhms,
  getBandOptions
} from '../code-view/resistors/resistors.js';

test( '3-band Red-Green-Red calculates 2.5 kΩ with default ±20% tolerance', () => {
  const res = calculateResistor( { bandCount: 3, bands: DEFAULT_BANDS[ 3 ] } );
  assert.equal( res.error, undefined );
  assert.equal( res.digitsString, '25' );
  assert.equal( res.resistanceOhms, 2500 );
  assert.equal( res.formattedResistance, '2.5 kΩ' );
  assert.equal( res.tolerancePercent, 20 );
  assert.equal( res.isDefaultTolerance, true );
  assert.equal( res.formattedRange, '2 kΩ to 3 kΩ' );
} );

test( 'digit mnemonic maps Blue to නි, Violet to ද, and Grey to අ', () => {
  assert.equal( COLOR_BY_ID.blue.sinhala, 'නි' );
  assert.equal( COLOR_BY_ID.violet.sinhala, 'ද' );
  assert.equal( COLOR_BY_ID.grey.sinhala, 'අ' );
  assert.equal( COLOR_BY_ID.violet.name, 'Violet' );
  assert.equal( COLOR_BY_ID.grey.digit, 8 );
} );

test( 'band dropdown options include only colors valid for each band role', () => {
  assert.equal( BAND_ROLES[ 3 ].length, 3 );
  assert.equal( BAND_ROLES[ 6 ].length, 6 );
  assert.equal( getBandOptions( 'digit' ).length, 10 );
  assert.equal( getBandOptions( 'multiplier' ).length, 12 );
  assert.equal( getBandOptions( 'tolerance' ).some( ( color ) => color.id === 'gold' ), true );
  assert.equal( getBandOptions( 'tcr' ).every( ( color ) => color.tcr !== null ), true );
} );

test( '4-band Yellow-Violet-Orange-Gold calculates 47 kΩ ±5% and exact range', () => {
  const res = calculateResistor( { bandCount: 4, bands: DEFAULT_BANDS[ 4 ] } );
  assert.equal( res.error, undefined );
  assert.equal( res.resistanceOhms, 47000 );
  assert.equal( res.formattedResistance, '47 kΩ' );
  assert.equal( res.formattedTolerance, '±5%' );
  assert.equal( res.formattedRange, '44.65 kΩ to 49.35 kΩ' );
  assert.equal( res.copyText, '47 kΩ ±5%' );
} );

test( '5-band Brown-Black-Red-Brown-Brown calculates 1.02 kΩ ±1%', () => {
  const res = calculateResistor( { bandCount: 5, bands: DEFAULT_BANDS[ 5 ] } );
  assert.equal( res.error, undefined );
  assert.equal( res.digitsString, '102' );
  assert.equal( res.resistanceOhms, 1020 );
  assert.equal( res.formattedResistance, '1.02 kΩ' );
  assert.equal( res.formattedTolerance, '±1%' );
  assert.equal( res.formattedRange, '1.0098 kΩ to 1.0302 kΩ' );
} );

test( '6-band Orange-Orange-Black-Black-Brown-Red calculates 330 Ω ±1% and 50 ppm/K drift', () => {
  const res = calculateResistor( { bandCount: 6, bands: DEFAULT_BANDS[ 6 ] } );
  assert.equal( res.error, undefined );
  assert.equal( res.resistanceOhms, 330 );
  assert.equal( res.formattedResistance, '330 Ω' );
  assert.equal( res.tcrPpm, 50 );
  assert.equal( res.driftPerDegC, 0.0165 );
  assert.equal( res.drift20C, 0.33 );
  assert.equal( res.copyText, '330 Ω ±1% (50 ppm/K)' );
} );

test( 'fractional multipliers Gold (×0.1) and Silver (×0.01) format cleanly without float noise', () => {
  const goldRes = calculateResistor( { bandCount: 4, bands: [ 'brown', 'black', 'gold', 'gold' ] } );
  assert.equal( goldRes.resistanceOhms, 1 );
  assert.equal( goldRes.formattedResistance, '1 Ω' );

  const silverRes = calculateResistor( { bandCount: 4, bands: [ 'red', 'violet', 'silver', 'silver' ] } );
  assert.equal( silverRes.resistanceOhms, 0.27 );
  assert.equal( silverRes.formattedResistance, '0.27 Ω' );
} );

test( 'formatOhms scales Ω, kΩ, MΩ, and GΩ cleanly', () => {
  assert.equal( formatOhms( 0 ), '0 Ω' );
  assert.equal( formatOhms( 470 ), '470 Ω' );
  assert.equal( formatOhms( 4700 ), '4.7 kΩ' );
  assert.equal( formatOhms( 1000000 ), '1 MΩ' );
  assert.equal( formatOhms( 2200000000 ), '2.2 GΩ' );
} );

test( 'current limiter recommends 330 Ω for a 5 V to 2 V LED at 10 mA', () => {
  const result = calculateCurrentLimitingResistor( {
    supplyVoltage: 5,
    loadVoltage: 2,
    targetCurrentMilliAmps: 10
  } );

  assert.equal( result.error, undefined );
  assert.equal( result.minimumResistanceOhms, 300 );
  assert.equal( result.selectedResistanceOhms, 330 );
  assert.equal( result.formattedResistance, '330 Ω' );
  assert.equal( result.series, 'E24' );
  assert.deepEqual( result.bandColors, [ 'orange', 'orange', 'brown', 'gold' ] );
  assert.ok( result.nominalCurrentA < 0.01 );
  assert.ok( result.worstCaseCurrentA <= 0.01 );
  assert.equal( result.recommendedPowerRatingW, 0.125 );
} );

test( 'current limiter rounds up across E24 values and accepts a zero-volt load drop', () => {
  const result = calculateCurrentLimitingResistor( {
    supplyVoltage: 12,
    loadVoltage: 0,
    targetCurrentMilliAmps: 10
  } );

  assert.equal( result.error, undefined );
  assert.equal( result.minimumResistanceOhms, 1200 );
  assert.equal( result.selectedResistanceOhms, 1300 );
  assert.deepEqual( result.bandColors, [ 'brown', 'orange', 'red', 'gold' ] );
  assert.ok( result.worstCaseCurrentA <= 0.01 );
} );

test( 'current limiter rejects invalid supply, load, and target-current values', () => {
  assert.equal(
    calculateCurrentLimitingResistor( { supplyVoltage: 0, loadVoltage: 0, targetCurrentMilliAmps: 10 } ).errorField,
    'supplyVoltage'
  );
  assert.equal(
    calculateCurrentLimitingResistor( { supplyVoltage: 5, loadVoltage: 5, targetCurrentMilliAmps: 10 } ).errorField,
    'loadVoltage'
  );
  assert.equal(
    calculateCurrentLimitingResistor( { supplyVoltage: 5, loadVoltage: 2, targetCurrentMilliAmps: 0 } ).errorField,
    'targetCurrentMilliAmps'
  );
} );

test( 'current limiter reports results outside the supported numeric range', () => {
  const result = calculateCurrentLimitingResistor( {
    supplyVoltage: 1e200,
    loadVoltage: 0,
    targetCurrentMilliAmps: 1e205
  } );

  assert.match( result.error, /outside the supported calculation range/ );
} );

test( 'invalid band counts or mismatched band roles return descriptive errors', () => {
  assert.match( calculateResistor( { bandCount: 7, bands: [] } ).error, /Unsupported band count/ );
  assert.match( calculateResistor( { bandCount: 4, bands: [ 'gold', 'black', 'red', 'gold' ] } ).error, /digit band/ );
  assert.match( calculateResistor( { bandCount: 4, bands: [ 'red', 'red', 'red', 'black' ] } ).error, /tolerance band/ );
} );
