import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { getEffectiveDate } from '@/lib/util/date';

describe('getEffectiveDate', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns a string matching the DDMMMYYYY HHMMSS format', () => {
    vi.setSystemTime(new Date(2024, 5, 9, 14, 25, 30)); // 09 Jun 2024 14:25:30 local

    const result = getEffectiveDate();

    expect(result).toBe('09JUN2024 142530');
  });
});
