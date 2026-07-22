import { roundCurrency } from '@utils/money.util';

describe('roundCurrency', () => {
  it('rounds to 2 decimal places', () => {
    expect(roundCurrency(100.005)).toBe(100.01);
    expect(roundCurrency(1810 * 0.15)).toBe(271.5);
  });

  it('avoids classic floating-point drift', () => {
    // Raw JS arithmetic: 100.1 - 15.01 === 85.08999999999999
    const raw = 100.1 - 15.01;
    expect(raw).not.toBe(85.09);
    expect(roundCurrency(raw)).toBe(85.09);
  });

  it('is idempotent on already-clean values', () => {
    expect(roundCurrency(425)).toBe(425);
    expect(roundCurrency(0)).toBe(0);
  });
});
