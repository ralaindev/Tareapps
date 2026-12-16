import { afterEach, expect, it, jest } from '@jest/globals';
import { cleanup, fireEvent, render, screen } from '@testing-library/react-native';
import ArchiveScreen from '../src/app/archive';
import type { ArchivedTask } from '../src/features/tasks/model';
import type { useTasks } from '../src/features/tasks/TasksProvider';

jest.mock('expo-router', () => ({ router: { dismissTo: jest.fn() }, usePreventRemove: jest.fn() }));
jest.mock('../src/features/tasks/TasksProvider', () => ({ useTasks: () => mockTasks }));
jest.mock('react-native-safe-area-context', () =>
  jest.requireActual<typeof import('react-native-safe-area-context/jest/mock')>('react-native-safe-area-context/jest/mock').default,
);

const archived: ArchivedTask = { id: 'one', title: 'Revisar el café', description: '', status: 'done', createdAt: 1,
  updatedAt: 2, columnEnteredAt: 1, archivedAt: 2 };
const mockTasks = {
  busy: false,
  loadArchived: jest.fn<ReturnType<typeof useTasks>['loadArchived']>(),
  restoreArchived: jest.fn<ReturnType<typeof useTasks>['restoreArchived']>(),
};

afterEach(async () => { await cleanup(); jest.resetAllMocks(); });

it('distinguishes a read failure from an empty archive and can recover by retrying', async () => {
  mockTasks.loadArchived.mockRejectedValueOnce(new Error('read failure')).mockResolvedValueOnce([archived]);
  await render(<ArchiveScreen />);
  expect(screen.getByRole('alert')).toHaveTextContent('No se pudo cargar el archivo.');
  expect(screen.queryByText('No hay tareas archivadas.')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }));
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.getByRole('button', { name: /Restaurar a Hecho: Revisar/ })).toBeEnabled();
});

it('preserves the filtered row after a write failure and removes it only after successful retry', async () => {
  mockTasks.loadArchived.mockResolvedValue([archived]);
  mockTasks.restoreArchived.mockRejectedValueOnce(new Error('write failure')).mockResolvedValueOnce(undefined);
  await render(<ArchiveScreen />);
  const search = screen.getByLabelText('Buscar en el archivo');
  await fireEvent.changeText(search, 'cafe');
  const restore = () => screen.getByRole('button', { name: /Restaurar a Hecho: Revisar/ });
  await fireEvent.press(restore());
  expect(screen.getByRole('alert')).toHaveTextContent(/No se pudo restaurar la tarea/);
  expect(restore()).toBeEnabled();
  await fireEvent.press(restore());
  expect(mockTasks.restoreArchived.mock.calls).toEqual([[archived], [archived]]);
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.getByText('Tarea restaurada a Hecho.')).toHaveProp('accessibilityLiveRegion', 'polite');
  expect(screen.getByText('No hay tareas archivadas.')).toBeTruthy();
  expect(screen.getByLabelText('Buscar en el archivo')).toHaveProp('value', 'cafe');
});
