import { describe, expect, it } from 'vitest';
import { getISTHour, getISTMinute, istStringToUTCMs, utcToISTHHMM } from './time';

describe('time helpers', () => {
  it('formats UTC midnight as IST 05:30', () => {
    expect(utcToISTHHMM(Date.parse('2026-01-01T00:00:00.000Z'))).toBe('05:30');
  });

  it('parses IST local string to UTC timestamp correctly', () => {
    const parsed = istStringToUTCMs('2026-02-28T14:00');
    expect(parsed).toBe(Date.parse('2026-02-28T08:30:00.000Z'));
  });

  it('extracts IST hour and minute from UTC timestamp', () => {
    const ts = Date.parse('2026-02-28T18:20:00.000Z'); // 23:50 IST
    expect(getISTHour(ts)).toBe(23);
    expect(getISTMinute(ts)).toBe(50);
  });
});
