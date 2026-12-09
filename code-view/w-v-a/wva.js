/**
 * Pure calculation and metric prefix engine for Wattage (P), Voltage (V), and Amperage (I).
 */

export const PREFIXES = [
  { id: 'micro', name: 'Micro', symbol: 'µ', factor: 1e-6, pow: '10⁻⁶' },
  { id: 'milli', name: 'Milli', symbol: 'm', factor: 1e-3, pow: '10⁻³' },
  { id: 'base', name: 'Base', symbol: '', factor: 1, pow: '10⁰' },
  { id: 'kilo', name: 'Kilo', symbol: 'k', factor: 1e3, pow: '10³' },
  { id: 'mega', name: 'Mega', symbol: 'M', factor: 1e6, pow: '10⁶' },
  { id: 'giga', name: 'Giga', symbol: 'G', factor: 1e9, pow: '10⁹' }
];

const PREFIX_MAP = Object.fromEntries( PREFIXES.map( p => [ p.id, p ] ) );

export const UNIT_META = {
  watts: { symbol: 'W', label: 'Power (Watts)', shortLabel: 'Watts', variable: 'P' },
  volts: { symbol: 'V', label: 'Voltage (Volts)', shortLabel: 'Volts', variable: 'V' },
  amps: { symbol: 'A', label: 'Current (Amps)', shortLabel: 'Amps', variable: 'I' }
};

/**
 * Formats numbers cleanly without IEEE-754 floating-point noise (e.g. 0.00075 instead of 0.0007500000000000001).
 */
export const formatCleanNumber = ( num ) => {
  if ( !Number.isFinite( num ) ) return '0';
  if ( num === 0 ) return '0';
  const rounded = Number( num.toPrecision( 8 ) );
  if ( Math.abs( rounded ) >= 1e9 || ( Math.abs( rounded ) > 0 && Math.abs( rounded ) < 1e-5 ) ) {
    return rounded.toExponential( 4 ).replace( /(?:\.0+|(\.\d+?)0+)e/, '$1e' );
  }
  // Keep ~8 significant digits for small magnitudes instead of truncating at 6 decimals.
  const magnitude = Math.floor( Math.log10( Math.abs( rounded ) ) );
  const fractionDigits = Math.min( 20, Math.max( 6, 7 - magnitude ) );
  return rounded.toLocaleString( 'en-US', { maximumFractionDigits: fractionDigits } );
};

export const toBaseUnit = ( value, prefixId = 'base' ) => {
  const prefix = PREFIX_MAP[ prefixId ] || PREFIX_MAP.base;
  return {
    raw: value,
    prefix,
    baseValue: Number( ( value * prefix.factor ).toPrecision( 12 ) )
  };
};

/**
 * Removes IEEE-754 noise from a computed result (0.1 × 3 → 0.3) while leaving
 * non-finite values untouched so callers can detect overflow.
 */
const cleanResult = ( value ) => (
  Number.isFinite( value ) ? Number( value.toPrecision( 12 ) ) : value
);

/**
 * Selects the most readable SI prefix so the magnitude sits naturally between 1 and 999.99 when possible.
 */
export const pickBestPrefix = ( baseValue ) => {
  const abs = Math.abs( baseValue );
  if ( abs === 0 ) return PREFIX_MAP.base;
  // Walk largest -> smallest to pick the biggest prefix where scaled value >= 1
  for ( let i = PREFIXES.length - 1; i >= 0; i-- ) {
    if ( abs / PREFIXES[ i ].factor >= 1 ) {
      return PREFIXES[ i ];
    }
  }
  return PREFIXES[ 0 ];
};

const PLAIN_NUMBER_PATTERN = /^[+-]?(?:\d+\.?\d*|\.\d+)$/;
const GROUPED_NUMBER_PATTERN = /^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d*)?$/;

const parseCleanNumber = ( raw ) => {
  const trimmed = String( raw ?? '' ).trim();
  if ( !trimmed ) return { empty: true, value: NaN };
  // Commas are accepted only as proper thousands separators ("1,234.5"), so a
  // decimal comma such as "1,5" is rejected instead of being silently read as 15.
  const isGrouped = GROUPED_NUMBER_PATTERN.test( trimmed );
  if ( !isGrouped && !PLAIN_NUMBER_PATTERN.test( trimmed ) ) {
    return { invalid: true, value: NaN };
  }
  const value = Number( isGrouped ? trimmed.replace( /,/g, '' ) : trimmed );
  if ( !Number.isFinite( value ) ) return { invalid: true, value: NaN };
  return { value };
};

/**
 * Computes the target electrical quantity (`watts`, `amps`, or `volts`) plus full step-by-step details.
 *
 * @param {Object} params
 * @param {'watts'|'amps'|'volts'} params.target
 * @param {string|number} params.inputAValue
 * @param {string} params.inputAPrefix
 * @param {string|number} params.inputBValue
 * @param {string} params.inputBPrefix
 * @param {boolean} [params.isAc=false]
 * @param {string|number} [params.powerFactor=1]
 */
export const solveWva = ( {
  target = 'watts',
  inputAValue,
  inputAPrefix = 'base',
  inputBValue,
  inputBPrefix = 'base',
  isAc = false,
  powerFactor = 1
} ) => {
  const specs = target === 'watts'
    ? [ 'volts', 'amps' ]
    : target === 'amps'
      ? [ 'watts', 'volts' ]
      : [ 'watts', 'amps' ];

  const parsedA = parseCleanNumber( inputAValue );
  const parsedB = parseCleanNumber( inputBValue );
  const pf = isAc ? parseCleanNumber( powerFactor ) : { value: 1 };

  if ( parsedA.empty || parsedB.empty ) {
    return { empty: true, target, error: null };
  }

  if ( parsedA.invalid || parsedB.invalid ) {
    return {
      empty: false,
      error: 'Please enter valid numbers (digits and optional decimal point).',
      target
    };
  }

  if ( parsedA.value < 0 || parsedB.value < 0 ) {
    return {
      empty: false,
      error: 'Please enter non-negative values (0 or greater).',
      target
    };
  }

  if ( isAc && ( pf.empty || pf.invalid || pf.value < 0.01 || pf.value > 1 ) ) {
    return {
      empty: false,
      error: 'Power Factor (PF) must be between 0.01 and 1.0.',
      errorField: 'pf',
      target
    };
  }

  const pfVal = isAc ? pf.value : 1;
  const unitA = UNIT_META[ specs[ 0 ] ];
  const unitB = UNIT_META[ specs[ 1 ] ];
  const targetMeta = UNIT_META[ target ];

  const convA = toBaseUnit( parsedA.value, inputAPrefix );
  const convB = toBaseUnit( parsedB.value, inputBPrefix );

  let resultBase = 0;
  let formulaLatex = '';
  let formulaPlain = '';
  let step2Math = '';

  if ( target === 'watts' ) {
    resultBase = cleanResult( convA.baseValue * convB.baseValue * pfVal );
    formulaPlain = isAc ? 'P = V × I × PF' : 'P = V × I';
    formulaLatex = isAc ? 'P = V × I × PF' : 'P = V × I';
    step2Math = isAc
      ? `${ formatCleanNumber( convA.baseValue ) } V × ${ formatCleanNumber( convB.baseValue ) } A × ${ formatCleanNumber( pfVal ) } = ${ formatCleanNumber( resultBase ) } W`
      : `${ formatCleanNumber( convA.baseValue ) } V × ${ formatCleanNumber( convB.baseValue ) } A = ${ formatCleanNumber( resultBase ) } W`;
  } else {
    if ( convB.baseValue === 0 ) {
      return {
        empty: false,
        error: `${ unitB.shortLabel } cannot be 0 when solving for ${ targetMeta.shortLabel } (division by zero).`,
        target
      };
    }
    const denom = convB.baseValue * pfVal;
    resultBase = cleanResult( convA.baseValue / denom );
    const denomSym = unitB.symbol;
    formulaPlain = target === 'amps'
      ? ( isAc ? 'I = P ÷ (V × PF)' : 'I = P ÷ V' )
      : ( isAc ? 'V = P ÷ (I × PF)' : 'V = P ÷ I' );
    formulaLatex = formulaPlain;
    step2Math = isAc
      ? `${ formatCleanNumber( convA.baseValue ) } W ÷ (${ formatCleanNumber( convB.baseValue ) } ${ denomSym } × ${ formatCleanNumber( pfVal ) }) = ${ formatCleanNumber( resultBase ) } ${ targetMeta.symbol }`
      : `${ formatCleanNumber( convA.baseValue ) } W ÷ ${ formatCleanNumber( convB.baseValue ) } ${ denomSym } = ${ formatCleanNumber( resultBase ) } ${ targetMeta.symbol }`;
  }

  // Catch overflow (Infinity) and underflow (a non-zero calculation collapsing to 0).
  const inputsAreNonZero = convA.baseValue !== 0 && ( target !== 'watts' || convB.baseValue !== 0 );
  if ( !Number.isFinite( resultBase ) || ( resultBase === 0 && inputsAreNonZero ) ) {
    return {
      empty: false,
      error: 'The result is outside the range this calculator can represent. Try smaller or larger values.',
      target
    };
  }

  const bestPrefix = pickBestPrefix( resultBase );
  const bestValue = Number( ( resultBase / bestPrefix.factor ).toPrecision( 10 ) );
  const bestUnitLabel = `${ bestPrefix.symbol }${ targetMeta.symbol }`;
  const bestFormatted = `${ formatCleanNumber( bestValue ) } ${ bestUnitLabel }`;
  const baseFormatted = `${ formatCleanNumber( resultBase ) } ${ targetMeta.symbol }`;

  const step1A = convA.prefix.id === 'base'
    ? `${ formatCleanNumber( convA.raw ) } ${ unitA.symbol } (already base unit)`
    : `${ formatCleanNumber( convA.raw ) } ${ convA.prefix.symbol }${ unitA.symbol } × ${ convA.prefix.factor } = ${ formatCleanNumber( convA.baseValue ) } ${ unitA.symbol }`;

  const step1B = convB.prefix.id === 'base'
    ? `${ formatCleanNumber( convB.raw ) } ${ unitB.symbol } (already base unit)`
    : `${ formatCleanNumber( convB.raw ) } ${ convB.prefix.symbol }${ unitB.symbol } × ${ convB.prefix.factor } = ${ formatCleanNumber( convB.baseValue ) } ${ unitB.symbol }`;

  const scaleFactorStr = bestPrefix.factor >= 1
    ? `÷ ${ formatCleanNumber( bestPrefix.factor ) }`
    : `× ${ formatCleanNumber( 1 / bestPrefix.factor ) }`;

  const step3Math = bestPrefix.id === 'base'
    ? `${ baseFormatted } is already in the cleanest range`
    : `${ baseFormatted } ${ scaleFactorStr } = ${ bestFormatted }`;

  const scaleTable = PREFIXES.map( p => {
    const val = Number( ( resultBase / p.factor ).toPrecision( 8 ) );
    return {
      id: p.id,
      name: p.name,
      unit: `${ p.symbol }${ targetMeta.symbol }`,
      pow: p.pow,
      value: val,
      formatted: `${ formatCleanNumber( val ) } ${ p.symbol }${ targetMeta.symbol }`,
      isBest: p.id === bestPrefix.id
    };
  } );

  return {
    empty: false,
    error: null,
    target,
    targetMeta,
    specs,
    isAc,
    powerFactor: pfVal,
    formulaPlain,
    formulaLatex,
    resultBase,
    baseFormatted,
    bestPrefix,
    bestValue,
    bestUnitLabel,
    bestFormatted,
    step1A,
    step1B,
    step2Math,
    step3Math,
    scaleTable
  };
};
