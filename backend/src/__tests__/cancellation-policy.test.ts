import { getCancellationQuote } from '../utils/cancellationPolicy.util';

const accepted = new Date('2026-01-01T00:00:00Z');
const at = (h: number) => new Date(accepted.getTime() + h * 3_600_000);

describe('cancellation policy', () => {
  it('is free within the first 12 hours', () => {
    expect(getCancellationQuote(1000, accepted, at(0)).fee).toBe(0);
    expect(getCancellationQuote(1000, accepted, at(11.9)).fee).toBe(0);
    expect(getCancellationQuote(1000, accepted, at(11.9)).isFree).toBe(true);
  });
  it('charges Rs 10-20 on Rs 1000 between 12 and 20 hours', () => {
    const q = getCancellationQuote(1000, accepted, at(15));
    expect(q.fee).toBeGreaterThanOrEqual(10);
    expect(q.fee).toBeLessThanOrEqual(20);
  });
  it('charges Rs 40-60 on Rs 1000 between 20 and 25 hours', () => {
    const q = getCancellationQuote(1000, accepted, at(22));
    expect(q.fee).toBeGreaterThanOrEqual(40);
    expect(q.fee).toBeLessThanOrEqual(60);
  });
  it('keeps rising the later you cancel', () => {
    const fees = [5, 15, 22, 30, 60].map((h) => getCancellationQuote(1000, accepted, at(h)).fee);
    expect(fees).toEqual([...fees].sort((a, b) => a - b));
    expect(fees[4]).toBeGreaterThan(fees[3]!);
  });
  it('reports remaining free hours', () => {
    expect(getCancellationQuote(1000, accepted, at(4)).freeHoursRemaining).toBe(8);
    expect(getCancellationQuote(1000, accepted, at(13)).freeHoursRemaining).toBe(0);
  });
});
