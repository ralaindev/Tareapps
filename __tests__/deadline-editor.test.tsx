import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { DeadlineEditor, makeDeadlineDraft, readDeadlineDraft } from '../src/components/DeadlineEditor';
import { ThemeProvider } from '../src/theme/ThemeProvider';

jest.mock('../src/features/preferences/BoardPreferencesProvider', () => ({
  useBoardPreferences: () => ({ themeMode: 'light' }),
}));

function Draft() {
  const [draft, setDraft] = useState(() => makeDeadlineDraft(null, 'Europe/Madrid'));
  return <ThemeProvider><DeadlineEditor draft={draft} onChange={setDraft} /></ThemeProvider>;
}

describe('deadline editor', () => {
  it('shows only the applicable fields and previews the resolved time', async () => {
    await render(<Draft />);
    expect(screen.queryByLabelText('Día (AAAA-MM-DD)')).toBeNull();
    await fireEvent.press(screen.getByRole('radio', { name: 'Solo día' }));
    await fireEvent.changeText(screen.getByLabelText('Día (AAAA-MM-DD)'), '2026-02-31');
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.queryByLabelText('Hora (HH:MM)')).toBeNull();
    await fireEvent.changeText(screen.getByLabelText('Día (AAAA-MM-DD)'), '2026-03-29');
    expect(screen.queryByRole('alert')).toBeNull();
    await fireEvent.press(screen.getByRole('radio', { name: 'Día y hora' }));
    expect(screen.getByLabelText('Zona horaria (IANA)')).toHaveProp('value', 'Europe/Madrid');
    await fireEvent.changeText(screen.getByLabelText('Hora (HH:MM)'), '02:30');
    expect(screen.getByText('Esa hora no existe. Se usará 2026-03-29 a las 03:30 (Europe/Madrid).')).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: 'Sin fecha' }));
    expect(screen.queryByLabelText('Hora (HH:MM)')).toBeNull();
    expect(screen.queryByText(/Esa hora no existe/)).toBeNull();
  });

  it('returns no date without considering stale draft fields and rejects incomplete deadlines', () => {
    const draft = { ...makeDeadlineDraft(null, 'UTC'), date: 'invalid' };
    expect(readDeadlineDraft(draft)).toEqual({ deadline: null });
    expect(() => readDeadlineDraft({ ...draft, kind: 'day' })).toThrow();
    expect(() => readDeadlineDraft({ ...draft, kind: 'timed', date: '2026-03-29' })).toThrow();
  });
});
