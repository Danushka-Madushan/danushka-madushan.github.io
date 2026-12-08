/**
 * Analyzes a digit string using the Luhn (Mod 10) algorithm.
 * Supports both verifying complete numbers and computing the missing check digit.
 *
 * @param {string} rawValue
 * @param {'verify'|'generate'} [mode='verify']
 */
export const analyzeLuhn = ( rawValue, mode = 'verify' ) => {
  const digitsOnly = String( rawValue || '' ).replace( /[\s-]/g, '' );
  const hasInvalidChars = /[^0-9\s-]/.test( String( rawValue || '' ) );
  const digits = digitsOnly.replace( /\D/g, '' );

  if ( !digits.length ) {
    return {
      empty: true,
      hasInvalidChars,
      digits: '',
      mode,
      steps: [],
      keptSum: 0,
      doubledSum: 0,
      total: 0,
      valid: false,
      checkDigit: null
    };
  }

  const steps = [];
  let keptSum = 0;
  let doubledSum = 0;

  // In 'generate' mode, payload digits sit left of the unknown check digit slot (offset 0),
  // so the rightmost payload digit has offsetFromRight = 1.
  const n = digits.length;
  for ( let i = 0; i < n; i++ ) {
    const digit = Number( digits[ i ] );
    const offsetFromRight = mode === 'generate' ? ( n - i ) : ( n - 1 - i );
    const isDoubled = offsetFromRight % 2 === 1;
    const isCheckSlot = mode === 'verify' && offsetFromRight === 0;

    let doubledRaw = digit;
    let contrib = digit;
    let calculation = `${ digit }`;

    if ( isDoubled ) {
      doubledRaw = digit * 2;
      if ( doubledRaw >= 10 ) {
        const tens = Math.floor( doubledRaw / 10 );
        const ones = doubledRaw % 10;
        contrib = doubledRaw - 9;
        calculation = `${ digit }×2 = ${ doubledRaw } -> ${ tens }+${ ones } = ${ contrib }`;
      } else {
        contrib = doubledRaw;
        calculation = `${ digit }×2 = ${ contrib }`;
      }
      doubledSum += contrib;
    } else {
      keptSum += contrib;
    }

    steps.push( {
      index: i,
      offsetFromRight,
      digit,
      isDoubled,
      isCheckSlot,
      doubledRaw,
      contrib,
      calculation
    } );
  }

  const partialTotal = keptSum + doubledSum;

  if ( mode === 'generate' ) {
    const computedCheckDigit = ( 10 - ( partialTotal % 10 ) ) % 10;
    const finalTotal = partialTotal + computedCheckDigit;
    steps.push( {
      index: n,
      offsetFromRight: 0,
      digit: computedCheckDigit,
      isDoubled: false,
      isCheckSlot: true,
      doubledRaw: computedCheckDigit,
      contrib: computedCheckDigit,
      calculation: `(10 - (${ partialTotal } % 10)) % 10 = ${ computedCheckDigit }`
    } );

    return {
      empty: false,
      hasInvalidChars,
      digits,
      fullNumber: digits + String( computedCheckDigit ),
      mode,
      steps,
      keptSum: keptSum + computedCheckDigit,
      payloadKeptSum: keptSum,
      doubledSum,
      payloadSum: partialTotal,
      total: finalTotal,
      valid: true,
      checkDigit: computedCheckDigit
    };
  }

  const valid = n >= 2 && partialTotal % 10 === 0;
  const lastDigit = Number( digits[ n - 1 ] );
  const prefixTotal = partialTotal - lastDigit;
  const expectedCheckDigit = ( 10 - ( prefixTotal % 10 ) ) % 10;

  return {
    empty: false,
    hasInvalidChars,
    digits,
    fullNumber: digits,
    mode,
    steps,
    keptSum,
    doubledSum,
    total: partialTotal,
    valid,
    checkDigit: lastDigit,
    expectedCheckDigit
  };
};
