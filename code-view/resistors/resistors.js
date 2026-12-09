export const RESISTOR_COLORS = [
  {
    id: 'black',
    name: 'Black',
    sinhala: 'කඳු (ක)',
    digit: 0,
    multiplier: 1,
    multiplierLabel: '×1 Ω (10⁰)',
    tolerance: null,
    tcr: null,
    hex: '#1F1F23',
    borderHex: '#1F1F23',
    textHex: '#FFFFFF'
  },
  {
    id: 'brown',
    name: 'Brown',
    sinhala: 'කඳු (ඳු)',
    digit: 1,
    multiplier: 10,
    multiplierLabel: '×10 Ω (10¹)',
    tolerance: 1,
    tcr: 100,
    hex: '#795548',
    borderHex: '#5D4037',
    textHex: '#FFFFFF'
  },
  {
    id: 'red',
    name: 'Red',
    sinhala: 'රට',
    digit: 2,
    multiplier: 100,
    multiplierLabel: '×100 Ω (10²)',
    tolerance: 2,
    tcr: 50,
    hex: '#D93025',
    borderHex: '#B3261E',
    textHex: '#FFFFFF'
  },
  {
    id: 'orange',
    name: 'Orange',
    sinhala: 'තැඹිලි',
    digit: 3,
    multiplier: 1000,
    multiplierLabel: '×1 kΩ (10³)',
    tolerance: null,
    tcr: 15,
    hex: '#F97316',
    borderHex: '#EA580C',
    textHex: '#FFFFFF'
  },
  {
    id: 'yellow',
    name: 'Yellow',
    sinhala: 'කඩන (ක)',
    digit: 4,
    multiplier: 10000,
    multiplierLabel: '×10 kΩ (10⁴)',
    tolerance: null,
    tcr: 25,
    hex: '#FACC15',
    borderHex: '#CA8A04',
    textHex: '#1E1F20'
  },
  {
    id: 'green',
    name: 'Green',
    sinhala: 'කොට (කො)',
    digit: 5,
    multiplier: 100000,
    multiplierLabel: '×100 kΩ (10⁵)',
    tolerance: 0.5,
    tcr: null,
    hex: '#1E8E3E',
    borderHex: '#137333',
    textHex: '#FFFFFF'
  },
  {
    id: 'blue',
    name: 'Blue',
    sinhala: 'නි',
    digit: 6,
    multiplier: 1000000,
    multiplierLabel: '×1 MΩ (10⁶)',
    tolerance: 0.25,
    tcr: 10,
    hex: '#1A73E8',
    borderHex: '#0B57D0',
    textHex: '#FFFFFF'
  },
  {
    id: 'violet',
    name: 'Violet',
    sinhala: 'ද',
    digit: 7,
    multiplier: 10000000,
    multiplierLabel: '×10 MΩ (10⁷)',
    tolerance: 0.1,
    tcr: 5,
    hex: '#8E24AA',
    borderHex: '#6A1B9A',
    textHex: '#FFFFFF'
  },
  {
    id: 'grey',
    name: 'Grey',
    sinhala: 'අ',
    digit: 8,
    multiplier: 100000000,
    multiplierLabel: '×100 MΩ (10⁸)',
    tolerance: null,
    tcr: null,
    hex: '#80868B',
    borderHex: '#5F6368',
    textHex: '#FFFFFF'
  },
  {
    id: 'white',
    name: 'White',
    sinhala: 'සුවයි (සු)',
    digit: 9,
    multiplier: 1000000000,
    multiplierLabel: '×1 GΩ (10⁹)',
    tolerance: null,
    tcr: null,
    hex: '#F8F9FA',
    borderHex: '#BDC1C6',
    textHex: '#1E1F20'
  },
  {
    id: 'gold',
    name: 'Gold',
    sinhala: '-',
    digit: null,
    multiplier: 0.1,
    multiplierLabel: '×0.1 Ω (10⁻¹)',
    tolerance: 5,
    tcr: null,
    hex: '#D4AF37',
    borderHex: '#B08D26',
    textHex: '#1E1F20'
  },
  {
    id: 'silver',
    name: 'Silver',
    sinhala: '-',
    digit: null,
    multiplier: 0.01,
    multiplierLabel: '×0.01 Ω (10⁻²)',
    tolerance: 10,
    tcr: null,
    hex: '#C0C4CC',
    borderHex: '#9AA0A6',
    textHex: '#1E1F20'
  }
];

export const COLOR_BY_ID = Object.fromEntries( RESISTOR_COLORS.map( ( c ) => [ c.id, c ] ) );

export const BAND_ROLES = {
  3: [
    { role: 'digit', label: '1st Band · Digit 1' },
    { role: 'digit', label: '2nd Band · Digit 2' },
    { role: 'multiplier', label: '3rd Band · Multiplier' }
  ],
  4: [
    { role: 'digit', label: '1st Band · Digit 1' },
    { role: 'digit', label: '2nd Band · Digit 2' },
    { role: 'multiplier', label: '3rd Band · Multiplier' },
    { role: 'tolerance', label: '4th Band · Tolerance' }
  ],
  5: [
    { role: 'digit', label: '1st Band · Digit 1' },
    { role: 'digit', label: '2nd Band · Digit 2' },
    { role: 'digit', label: '3rd Band · Digit 3' },
    { role: 'multiplier', label: '4th Band · Multiplier' },
    { role: 'tolerance', label: '5th Band · Tolerance' }
  ],
  6: [
    { role: 'digit', label: '1st Band · Digit 1' },
    { role: 'digit', label: '2nd Band · Digit 2' },
    { role: 'digit', label: '3rd Band · Digit 3' },
    { role: 'multiplier', label: '4th Band · Multiplier' },
    { role: 'tolerance', label: '5th Band · Tolerance' },
    { role: 'tcr', label: '6th Band · Temp. Coeff.' }
  ]
};

export const DEFAULT_BANDS = {
  3: [ 'red', 'green', 'red' ],
  4: [ 'yellow', 'violet', 'orange', 'gold' ],
  5: [ 'brown', 'black', 'red', 'brown', 'brown' ],
  6: [ 'orange', 'orange', 'black', 'black', 'brown', 'red' ]
};

export const getBandOptions = ( role ) => {
  if ( role === 'digit' ) {
    return RESISTOR_COLORS.filter( ( color ) => color.digit !== null );
  }
  if ( role === 'multiplier' ) {
    return RESISTOR_COLORS.filter( ( color ) => color.multiplier !== null );
  }
  if ( role === 'tolerance' ) {
    return RESISTOR_COLORS.filter( ( color ) => color.tolerance !== null );
  }
  if ( role === 'tcr' ) {
    return RESISTOR_COLORS.filter( ( color ) => color.tcr !== null );
  }
  return [];
};

const cleanNumber = ( value, decimals = 6 ) => {
  if ( !Number.isFinite( value ) ) return 0;
  return Number( value.toPrecision( 10 ) );
};

export const formatPlainNumber = ( value ) => {
  const num = cleanNumber( value );
  if ( num === 0 ) return '0';
  if ( Math.abs( num ) >= 1000 ) {
    return num.toLocaleString( 'en-US', { maximumFractionDigits: 4 } );
  }
  if ( Math.abs( num ) >= 1 ) {
    return String( Number( num.toFixed( 4 ) ) );
  }
  return String( Number( num.toFixed( 6 ) ) );
};

export const formatOhms = ( ohms ) => {
  const val = cleanNumber( ohms );
  if ( !Number.isFinite( val ) || val < 0 ) return '0 Ω';
  if ( val === 0 ) return '0 Ω';
  if ( val >= 1e9 ) return `${ formatPlainNumber( val / 1e9 ) } GΩ`;
  if ( val >= 1e6 ) return `${ formatPlainNumber( val / 1e6 ) } MΩ`;
  if ( val >= 1e3 ) return `${ formatPlainNumber( val / 1e3 ) } kΩ`;
  return `${ formatPlainNumber( val ) } Ω`;
};

const E24_STEPS = [
  1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0,
  2.2, 2.4, 2.7, 3.0, 3.3, 3.6, 3.9, 4.3,
  4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1
];

const STANDARD_POWER_RATINGS = [ 0.125, 0.25, 0.5, 1, 2, 5, 10, 25, 50, 100, 250, 500, 1000 ];

const getFourBandColorIds = ( resistanceOhms, tolerancePercent ) => {
  const decade = Math.floor( Math.log10( resistanceOhms ) );
  const normalized = resistanceOhms / ( 10 ** decade );
  const significantPair = Math.round( normalized * 10 );
  if ( significantPair < 10 || significantPair > 99 ) return null;

  const firstDigit = Math.floor( significantPair / 10 );
  const secondDigit = significantPair % 10;
  const multiplierPower = decade - 1;

  const firstColor = RESISTOR_COLORS.find( ( color ) => color.digit === firstDigit );
  const secondColor = RESISTOR_COLORS.find( ( color ) => color.digit === secondDigit );
  const multiplierColor = RESISTOR_COLORS.find( ( color ) =>
    color.multiplier !== null && Math.abs( Math.log10( color.multiplier ) - multiplierPower ) < 1e-9
  );
  const toleranceColor = RESISTOR_COLORS.find( ( color ) => color.tolerance === tolerancePercent );

  if ( !firstColor || !secondColor || !multiplierColor || !toleranceColor ) return null;
  return [ firstColor.id, secondColor.id, multiplierColor.id, toleranceColor.id ];
};

/**
 * Calculate a series current-limiting resistor and choose a safe E24 value.
 * The selected nominal value includes the requested tolerance margin so its
 * low-resistance limit will not exceed the target current.
 */
export const calculateCurrentLimitingResistor = ( {
  supplyVoltage,
  loadVoltage = 0,
  targetCurrentMilliAmps,
  tolerancePercent = 5
} = {} ) => {
  if ( !Number.isFinite( supplyVoltage ) || supplyVoltage <= 0 ) {
    return { error: 'Enter a supply voltage greater than 0 V.', errorField: 'supplyVoltage' };
  }
  if ( !Number.isFinite( loadVoltage ) || loadVoltage < 0 ) {
    return { error: 'Enter a load voltage of 0 V or more.', errorField: 'loadVoltage' };
  }
  if ( loadVoltage >= supplyVoltage ) {
    return { error: 'The load voltage must be lower than the supply voltage.', errorField: 'loadVoltage' };
  }
  if ( !Number.isFinite( targetCurrentMilliAmps ) || targetCurrentMilliAmps <= 0 ) {
    return { error: 'Enter a desired current greater than 0 mA.', errorField: 'targetCurrentMilliAmps' };
  }
  if ( !Number.isFinite( tolerancePercent ) || tolerancePercent < 0 || tolerancePercent >= 100 ) {
    return { error: 'Resistor tolerance must be at least 0% and lower than 100%.' };
  }

  const voltageAcrossResistor = supplyVoltage - loadVoltage;
  const targetCurrentA = targetCurrentMilliAmps / 1000;
  const minimumResistanceOhms = voltageAcrossResistor / targetCurrentA;
  const minimumNominalResistanceOhms = minimumResistanceOhms / ( 1 - tolerancePercent / 100 );

  if ( !Number.isFinite( minimumNominalResistanceOhms ) || minimumNominalResistanceOhms <= 0 ) {
    return { error: 'These values are outside the supported calculation range.' };
  }

  const decade = Math.floor( Math.log10( minimumNominalResistanceOhms ) );
  const decadeScale = 10 ** decade;
  const e24Step = E24_STEPS.find( ( value ) => value * decadeScale >= minimumNominalResistanceOhms );
  const selectedResistanceOhms = cleanNumber( ( e24Step ?? 10 ) * decadeScale );

  if ( !Number.isFinite( selectedResistanceOhms ) || selectedResistanceOhms <= 0 ) {
    return { error: 'The required resistance is outside the supported E24 range.' };
  }

  const lowestResistanceRaw = selectedResistanceOhms * ( 1 - tolerancePercent / 100 );
  const nominalCurrentRaw = voltageAcrossResistor / selectedResistanceOhms;
  const worstCaseCurrentRaw = voltageAcrossResistor / lowestResistanceRaw;
  const nominalPowerRaw = ( nominalCurrentRaw ** 2 ) * selectedResistanceOhms;
  const worstCasePowerRaw = ( worstCaseCurrentRaw ** 2 ) * lowestResistanceRaw;
  if ( [ lowestResistanceRaw, nominalCurrentRaw, worstCaseCurrentRaw, nominalPowerRaw, worstCasePowerRaw ]
    .some( ( value ) => !Number.isFinite( value ) || value <= 0 ) ) {
    return { error: 'These values produce results outside the supported calculation range.' };
  }

  const lowestResistanceOhms = cleanNumber( lowestResistanceRaw );
  const nominalCurrentA = cleanNumber( nominalCurrentRaw );
  const worstCaseCurrentA = cleanNumber( worstCaseCurrentRaw );
  const nominalPowerW = cleanNumber( nominalPowerRaw );
  const worstCasePowerW = cleanNumber( worstCasePowerRaw );
  const minimumPowerRatingW = Math.max( 0.125, worstCasePowerW * 2 );
  const recommendedPowerRatingW = STANDARD_POWER_RATINGS.find( ( rating ) => rating >= minimumPowerRatingW );

  if ( !recommendedPowerRatingW ) {
    return { error: 'The calculated power is beyond the supported standard resistor ratings. Use a purpose-rated power resistor.' };
  }

  return {
    supplyVoltage,
    loadVoltage,
    voltageAcrossResistor,
    targetCurrentA,
    targetCurrentMilliAmps,
    tolerancePercent,
    minimumResistanceOhms: cleanNumber( minimumResistanceOhms ),
    minimumNominalResistanceOhms: cleanNumber( minimumNominalResistanceOhms ),
    selectedResistanceOhms,
    formattedResistance: formatOhms( selectedResistanceOhms ),
    nominalCurrentA,
    worstCaseCurrentA,
    lowestResistanceOhms,
    nominalPowerW,
    worstCasePowerW,
    recommendedPowerRatingW,
    bandColors: getFourBandColorIds( selectedResistanceOhms, tolerancePercent ),
    series: 'E24'
  };
};

export const calculateResistor = ( { bandCount = 4, bands = [] } = {} ) => {
  const roles = BAND_ROLES[ bandCount ];
  if ( !roles ) {
    return { error: `Unsupported band count: ${ bandCount }. Choose 3, 4, 5, or 6 bands.` };
  }
  if ( !Array.isArray( bands ) || bands.length < roles.length ) {
    return { error: `Expected ${ roles.length } color bands for a ${ bandCount }-band resistor.` };
  }

  const resolved = [];
  for ( let i = 0; i < roles.length; i++ ) {
    const color = COLOR_BY_ID[ bands[ i ] ];
    const role = roles[ i ].role;
    if ( !color ) {
      return { error: `Unknown band color "${ bands[ i ] }" at band ${ i + 1 }.` };
    }
    if ( role === 'digit' && color.digit === null ) {
      return { error: `${ color.name } cannot be used as a digit band.` };
    }
    if ( role === 'multiplier' && color.multiplier === null ) {
      return { error: `${ color.name } cannot be used as a multiplier band.` };
    }
    if ( role === 'tolerance' && color.tolerance === null ) {
      return { error: `${ color.name } cannot be used as a tolerance band.` };
    }
    if ( role === 'tcr' && color.tcr === null ) {
      return { error: `${ color.name } cannot be used as a temperature coefficient band.` };
    }
    resolved.push( { ...roles[ i ], color } );
  }

  const digitBands = resolved.filter( ( b ) => b.role === 'digit' );
  const multiplierBand = resolved.find( ( b ) => b.role === 'multiplier' );
  const toleranceBand = resolved.find( ( b ) => b.role === 'tolerance' );
  const tcrBand = resolved.find( ( b ) => b.role === 'tcr' );

  const digitsString = digitBands.map( ( b ) => String( b.color.digit ) ).join( '' );
  const combinedDigits = Number( digitsString );
  const multiplier = multiplierBand.color.multiplier;
  const resistanceOhms = cleanNumber( combinedDigits * multiplier );

  const tolerancePercent = toleranceBand ? toleranceBand.color.tolerance : 20;
  const isDefaultTolerance = !toleranceBand;
  const toleranceDelta = cleanNumber( resistanceOhms * ( tolerancePercent / 100 ) );
  const minOhms = cleanNumber( resistanceOhms - toleranceDelta );
  const maxOhms = cleanNumber( resistanceOhms + toleranceDelta );

  const tcrPpm = tcrBand ? tcrBand.color.tcr : null;
  const driftPerDegC = tcrPpm !== null ? cleanNumber( resistanceOhms * ( tcrPpm / 1e6 ) ) : null;
  const drift20C = driftPerDegC !== null ? cleanNumber( driftPerDegC * 20 ) : null;

  const formattedResistance = formatOhms( resistanceOhms );
  const formattedTolerance = `±${ tolerancePercent }%`;
  const formattedMin = formatOhms( minOhms );
  const formattedMax = formatOhms( maxOhms );
  const formattedRange = `${ formattedMin } to ${ formattedMax }`;

  const copyText = tcrPpm !== null
    ? `${ formattedResistance } ${ formattedTolerance } (${ tcrPpm } ppm/K)`
    : `${ formattedResistance } ${ formattedTolerance }`;

  return {
    bandCount,
    bands: resolved,
    digitsString,
    combinedDigits,
    multiplier,
    multiplierLabel: multiplierBand.color.multiplierLabel,
    resistanceOhms,
    formattedResistance,
    tolerancePercent,
    isDefaultTolerance,
    formattedTolerance,
    toleranceDelta,
    formattedDelta: formatOhms( toleranceDelta ),
    minOhms,
    maxOhms,
    formattedMin,
    formattedMax,
    formattedRange,
    tcrPpm,
    driftPerDegC,
    drift20C,
    formattedDriftPerDegC: driftPerDegC !== null ? formatOhms( driftPerDegC ) : null,
    formattedDrift20C: drift20C !== null ? formatOhms( drift20C ) : null,
    copyText
  };
};
