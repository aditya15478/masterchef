import { PLATFORM_COMMISSION } from '@constants/index';
import { config } from '@config/env';

describe('PLATFORM_COMMISSION', () => {
  it('derives from the PLATFORM_FEE_PERCENT env var, not a hardcoded constant', () => {
    expect(PLATFORM_COMMISSION).toBe(config.PLATFORM_FEE_PERCENT / 100);
  });

  it('is a sane fraction between 0 and 1', () => {
    expect(PLATFORM_COMMISSION).toBeGreaterThan(0);
    expect(PLATFORM_COMMISSION).toBeLessThan(1);
  });
});
