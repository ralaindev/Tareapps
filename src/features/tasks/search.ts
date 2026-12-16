import type { Task } from './model';

/** Literal phrase matching, insensitive to case and combining accents. */
export function normalizeSearch(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

export function filterTasks<T extends Task>(tasks: readonly T[], query: string): T[] {
  const term = normalizeSearch(query);
  return tasks.filter(task => !term || normalizeSearch(task.title).includes(term)
    || normalizeSearch(task.description).includes(term));
}
