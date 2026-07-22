/**
 * Round a currency amount to 2 decimal places, avoiding the classic
 * floating-point drift (e.g. 100.1 - 15.01 !== 85.09 in raw JS arithmetic).
 * Always use this before persisting any derived money value (fees, splits).
 */
export function roundCurrency(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}
