import { describe, expect, it } from '@jest/globals';
import { dayDeadline, isDeadlinePast, resolveTimedDeadline } from '../src/features/tasks/deadline';

describe('local deadlines (FE01)', () => {
  it('validates real leap dates without persisting a UTC instant for a civil day', () => {
    expect(dayDeadline('2028-02-29')).toEqual({ kind: 'day', date: '2028-02-29' });
    for (const date of ['2027-02-29', '2028-02-31', '2028-13-01', '2028-1-01', '0000-01-01']) {
      expect(() => dayDeadline(date)).toThrow('Fecha no válida.');
    }
  });

  it('uses the current local date after travelling, without changing the stored day', () => {
    const deadline = dayDeadline('2026-11-20');
    const now = Date.parse('2026-11-21T00:00:00Z');
    expect(isDeadlinePast(deadline, now, 'UTC')).toBe(true);
    expect(isDeadlinePast(deadline, now, 'America/Los_Angeles')).toBe(false);
    expect(deadline.date).toBe('2026-11-20');
    expect(isDeadlinePast(null, now, 'UTC')).toBe(false);
  });

  it('rejects invalid hours and zones; a valid timed deadline does not move on travel', () => {
    expect(() => resolveTimedDeadline('2026-11-20', '24:00', 'UTC')).toThrow('Hora no válida.');
    expect(() => resolveTimedDeadline('2026-11-20', '12:00', 'Not/AZone')).toThrow();
    expect(() => resolveTimedDeadline('2026-11-20', '12:00', '+02:00')).toThrow();
    const instant = Date.parse('2026-11-20T11:00:00Z');
    const { deadline, resolution } = resolveTimedDeadline('2026-11-20', '12:00', 'Europe/Madrid');
    expect(resolution).toBe('exact');
    expect(deadline).toEqual({ kind: 'timed', date: '2026-11-20', time: '12:00', zone: 'Europe/Madrid', instant });
    expect(isDeadlinePast(deadline, instant, 'Pacific/Auckland')).toBe(false);
    expect(isDeadlinePast(deadline, instant + 1, 'America/Los_Angeles')).toBe(true);
  });

  it('advances a nonexistent wall time by the size of the jump, including half hours', () => {
    expect(resolveTimedDeadline('2026-03-29', '02:30', 'Europe/Madrid')).toMatchObject({
      resolution: 'gap', resolvedDate: '2026-03-29', resolvedTime: '03:30',
      deadline: { instant: Date.parse('2026-03-29T01:30:00Z'), time: '02:30' },
    });
    expect(resolveTimedDeadline('2026-10-04', '02:15', 'Australia/Lord_Howe')).toMatchObject({
      resolution: 'gap', resolvedTime: '02:45',
    });
  });

  it('chooses the first instant when the wall time occurs twice', () => {
    expect(resolveTimedDeadline('2026-10-25', '02:30', 'Europe/Madrid')).toMatchObject({
      resolution: 'overlap', resolvedTime: '02:30', deadline: { instant: Date.parse('2026-10-25T00:30:00Z') },
    });
  });

  it('can resolve a boundary day even when offset probes cross a four-digit year boundary', () => {
    expect(resolveTimedDeadline('0001-01-01', '00:00', 'UTC').resolvedDate).toBe('0001-01-01');
    expect(resolveTimedDeadline('9999-12-31', '23:59', 'UTC').resolvedDate).toBe('9999-12-31');
  });
});
