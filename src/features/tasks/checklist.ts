export const MAX_STEPS = 20;
export const MAX_STEP_LENGTH = 120;

export interface TaskStep {
  readonly id: string;
  readonly text: string;
  readonly completed: boolean;
}

export function stepTextError(text: string): string | null {
  const length = text.trim().length;
  return length < 1 || length > MAX_STEP_LENGTH
    ? `Escribe entre 1 y ${MAX_STEP_LENGTH} caracteres.` : null;
}

/** Validate at the save/storage boundary, preserving order and detaching the draft. */
export function validateChecklist(input: unknown): TaskStep[] {
  if (!Array.isArray(input) || input.length > MAX_STEPS) {
    throw new Error(`El checklist debe tener como máximo ${MAX_STEPS} pasos.`);
  }
  const ids = new Set<string>();
  return Array.from(input, (step: unknown) => {
    if (!step || typeof step !== 'object') throw new Error('Paso no válido.');
    const { id, text, completed } = step as Record<string, unknown>;
    if (typeof id !== 'string' || !id.trim() || ids.has(id) || typeof completed !== 'boolean') {
      throw new Error('Identificador o estado de paso no válido.');
    }
    if (typeof text !== 'string') throw new Error('Texto de paso no válido.');
    const error = stepTextError(text);
    if (error) throw new Error(error);
    ids.add(id);
    return { id, text: text.trim(), completed };
  });
}

export function checklistProgress(steps: readonly TaskStep[]) {
  return { completed: steps.filter(step => step.completed).length, total: steps.length };
}
