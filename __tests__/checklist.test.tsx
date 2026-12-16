import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { ChecklistEditor } from '../src/components/ChecklistEditor';
import { checklistProgress, MAX_STEPS, validateChecklist, type TaskStep } from '../src/features/tasks/checklist';
import { ThemeProvider } from '../src/theme/ThemeProvider';

jest.mock('../src/features/preferences/BoardPreferencesProvider', () => ({
  useBoardPreferences: () => ({ themeMode: 'light' }),
}));
jest.mock('expo-crypto', () => ({ randomUUID: () => 'new-step' }));

const first: TaskStep = { id: 'a', text: 'Revisar', completed: false };
function Draft({ initial = [first] }: { initial?: TaskStep[] }) {
  const [steps, setSteps] = useState(initial);
  return <ThemeProvider><ChecklistEditor steps={steps} onChange={setSteps} /></ThemeProvider>;
}

describe('checklist draft', () => {
  it('normalizes detached steps without changing IDs, order, marks or repeated text', () => {
    const draft = [{ ...first, text: ' Revisar ' }, { ...first, id: 'b', completed: true }];
    const saved = validateChecklist(draft);
    expect(saved).toEqual([first, draft[1]]);
    expect(saved[1]).not.toBe(draft[1]);
    expect(draft[0].text).toBe(' Revisar ');
    expect(checklistProgress(saved)).toEqual({ completed: 1, total: 2 });
  });

  it('rejects too many steps, duplicate IDs, empty text, long text and invalid marks', () => {
    expect(() => validateChecklist(Array.from({ length: MAX_STEPS + 1 }, (_, i) => ({ ...first, id: String(i) })))).toThrow(/20 pasos/);
    expect(() => validateChecklist([first, first])).toThrow(/Identificador/);
    expect(() => validateChecklist([{ ...first, text: ' ' }])).toThrow(/120 caracteres/);
    expect(() => validateChecklist([{ ...first, text: 'a'.repeat(121) }])).toThrow(/120 caracteres/);
    expect(() => validateChecklist([{ ...first, completed: 'false' }])).toThrow(/estado/);
  });

  it('adds at the end, validates on blur, toggles and removes only the selected step', async () => {
    await render(<Draft />);
    await fireEvent.press(screen.getByRole('button', { name: 'Añadir paso' }));
    const second = screen.getByLabelText('Paso 2');
    await fireEvent(second, 'blur');
    expect(screen.getByRole('alert')).toBeTruthy();
    await fireEvent.changeText(second, 'Probar');
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Completado, Paso 2: Probar' }));
    expect(screen.getByText('1 de 2 pasos completados')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Quitar Paso 1: Revisar' }));
    expect(screen.getByLabelText('Paso 1')).toHaveProp('value', 'Probar');
    expect(screen.getByRole('checkbox', { checked: true })).toBeTruthy();
    expect(first.completed).toBe(false);
  });

  it('prevents adding beyond the cap and allows adding again after a removal', async () => {
    await render(<Draft initial={Array.from({ length: MAX_STEPS }, (_, i) => ({ ...first, id: String(i) }))} />);
    expect(screen.getByRole('button', { name: 'Añadir paso' })).toBeDisabled();
    await fireEvent.press(screen.getByRole('button', { name: 'Quitar Paso 1: Revisar' }));
    expect(screen.getByRole('button', { name: 'Añadir paso' })).toBeEnabled();
  });
});
