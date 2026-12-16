export type Deadline = { kind: 'day'; date: string } | {
  kind: 'timed'; date: string; time: string; zone: string; instant: number;
};

const HOUR = 3_600_000;

function civilEpoch(date: string, time = '00:00'): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith('0000-')) throw new Error('Fecha no válida.');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error('Hora no válida.');
  const epoch = Date.parse(`${date}T${time}:00Z`);
  if (!Number.isFinite(epoch) || new Date(epoch).toISOString().slice(0, 10) !== date) throw new Error('Fecha no válida.');
  return epoch;
}

function formatter(zone: string) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: zone, calendar: 'iso8601', numberingSystem: 'latn', hourCycle: 'h23',
    era: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
}

function civilAt(format: Intl.DateTimeFormat, instant: number) {
  const parts = Object.fromEntries(format.formatToParts(instant).map(part => [part.type, part.value]));
  const year = parts.era === 'BC' ? 1 - Number(parts.year) : Number(parts.year);
  const midnight = new Date(0);
  midnight.setUTCFullYear(year, Number(parts.month) - 1, Number(parts.day));
  const day = midnight.getTime();
  const wall = day + (Number(parts.hour) * 3600 + Number(parts.minute) * 60 + Number(parts.second)) * 1000;
  return { day, wall, date: midnight.toISOString().split('T')[0], time: `${parts.hour}:${parts.minute}` };
}

export function dayDeadline(date: string): Deadline {
  civilEpoch(date); // Validate without persisting a timezone or an instant.
  return { kind: 'day', date };
}

/** The preview exposes how a transition affected the wall time, before committing it. */
export function resolveTimedDeadline(date: string, time: string, zone: string) {
  const target = civilEpoch(date, time);
  if (!zone || /^[+-]/.test(zone)) throw new Error('Zona horaria no válida.');
  const format = formatter(zone);
  const wallEpoch = (instant: number) => civilAt(format, instant).wall;
  // Observe offsets on both sides, rather than assuming a one-hour transition.
  const offsets = new Set<number>();
  for (let hours = -36; hours <= 36; hours += 6) {
    const probe = target + hours * HOUR;
    offsets.add(wallEpoch(probe) - probe);
  }
  const candidates = [...offsets].map(offset => {
    const instant = target - offset;
    return { instant, wall: wallEpoch(instant) };
  });
  const exact = candidates.filter(candidate => candidate.wall === target).sort((a, b) => a.instant - b.instant);
  const chosen = exact[0] ?? candidates.filter(candidate => candidate.wall > target).sort((a, b) => a.wall - b.wall)[0];
  if (!chosen) throw new Error('No se pudo resolver la hora en esta zona.');
  const deadline: Deadline = { kind: 'timed', date, time, zone: format.resolvedOptions().timeZone, instant: chosen.instant };
  const resolved = civilAt(format, chosen.instant);
  return {
    deadline,
    resolution: exact.length > 1 ? 'overlap' : exact.length === 1 ? 'exact' : 'gap',
    resolvedDate: resolved.date,
    resolvedTime: resolved.time,
  } as const;
}

export function isDeadlinePast(deadline: Deadline | null, now: number, deviceZone: string): boolean {
  if (!deadline) return false;
  return deadline.kind === 'timed' ? now > deadline.instant : civilAt(formatter(deviceZone), now).day > civilEpoch(deadline.date);
}

/** Validate stored fields without recalculating the instant under newer zone rules. */
export function validateDeadline(value: unknown): Deadline {
  if (!value || typeof value !== 'object') throw new Error('Fecha límite no válida.');
  const { kind, date, time, zone, instant } = value as Record<string, unknown>;
  if (typeof date !== 'string') throw new Error('Fecha límite no válida.');
  if (kind === 'day') return dayDeadline(date);
  if (kind !== 'timed' || typeof time !== 'string' || typeof zone !== 'string' || !zone || /^[+-]/.test(zone)
    || typeof instant !== 'number' || !Number.isSafeInteger(instant) || !Number.isFinite(new Date(instant).getTime())) {
    throw new Error('Fecha límite no válida.');
  }
  civilEpoch(date, time);
  formatter(zone);
  return { kind, date, time, zone, instant };
}

export function formatDeadline(deadline: Deadline): string {
  if (deadline.kind === 'day') return deadline.date;
  const { date, time } = civilAt(formatter(deadline.zone), deadline.instant);
  return `${date} · ${time} (${deadline.zone})`;
}
