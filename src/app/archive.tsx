import { router, usePreventRemove } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TaskSearchField } from '../components/TaskSearch';
import { Button } from '../components/Button';
import type { ArchivedTask } from '../features/tasks/model';
import { filterTasks } from '../features/tasks/search';
import { useTasks } from '../features/tasks/TasksProvider';
import { useThemedStyles } from '../theme/ThemeProvider';
import type { Palette } from '../theme/tokens';

type ArchiveState = { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; tasks: ArchivedTask[] };
const dateFormat = new Intl.DateTimeFormat('es', { dateStyle: 'medium' });

export default function ArchiveScreen() {
  const { colors, styles } = useThemedStyles(createStyles);
  const { busy, loadArchived, restoreArchived } = useTasks();
  const [state, setState] = useState<ArchiveState>({ kind: 'loading' });
  const [query, setQuery] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [feedback, setFeedback] = useState<{ error: boolean; text: string } | null>(null);
  const [restoring, setRestoring] = useState(false);
  usePreventRemove(restoring, () => {});

  useEffect(() => {
    let current = true;
    void loadArchived().then(tasks => {
      if (current) setState({ kind: 'ready', tasks });
    }).catch(() => {
      if (current) setState({ kind: 'error' });
    });
    return () => { current = false; };
  }, [attempt, loadArchived]);

  const restore = async (task: ArchivedTask) => {
    if (busy || restoring) return;
    setRestoring(true);
    setFeedback(null);
    try {
      await restoreArchived(task);
      setState(previous => previous.kind === 'ready'
        ? { kind: 'ready', tasks: previous.tasks.filter(item => item.id !== task.id) } : previous);
      setFeedback({ error: false, text: 'Tarea restaurada a Hecho.' });
    } catch {
      setFeedback({ error: true, text: 'No se pudo restaurar la tarea. Inténtalo de nuevo.' });
    } finally {
      setRestoring(false);
    }
  };

  return <SafeAreaView style={styles.screen}>
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" disabled={restoring} style={styles.back} onPress={() => router.dismissTo('/')}>
          <Text style={styles.link}>Volver al tablero</Text>
        </Pressable>
        <Text accessibilityRole="header" style={styles.heading}>Archivo</Text>
      </View>
      {state.kind === 'loading' ? <ActivityIndicator style={styles.flex} color={colors.primary} accessibilityLabel="Cargando archivo" />
        : state.kind === 'error' ? <View style={styles.center}>
          <Text accessibilityRole="alert" style={styles.error}>No se pudo cargar el archivo.</Text>
          <Button label="Reintentar" onPress={() => { setState({ kind: 'loading' }); setAttempt(value => value + 1); }} />
        </View> : <>
          <TaskSearchField query={query} onChange={setQuery} label="Buscar en el archivo" />
          {feedback && <Text accessibilityRole={feedback.error ? 'alert' : undefined} accessibilityLiveRegion="polite"
            style={[styles.feedback, feedback.error && styles.error]}>{feedback.text}</Text>}
          <FlatList data={filterTasks(state.tasks, query)} keyExtractor={task => task.id} style={styles.flex}
            keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={styles.list}
            ListEmptyComponent={<Text style={styles.muted}>{state.tasks.length ? 'No hay coincidencias en el archivo.' : 'No hay tareas archivadas.'}</Text>}
            renderItem={({ item }) => <View style={styles.card}>
              <Text accessibilityRole="header" style={styles.title}>{item.title}</Text>
              <Text style={styles.muted}>Archivada: {dateFormat.format(item.archivedAt)}</Text>
              {!!item.description && <Text style={styles.description}>{item.description}</Text>}
              <Pressable accessibilityRole="button" accessibilityLabel={`Restaurar a Hecho: ${item.title}`}
                accessibilityState={{ disabled: busy || restoring }} disabled={busy || restoring}
                onPress={() => void restore(item)} style={styles.action}>
                <Text style={styles.link}>Restaurar a Hecho</Text>
              </Pressable>
            </View>} />
        </>}
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

const createStyles = (colors: Palette) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: { paddingHorizontal: 24, paddingBottom: 16, gap: 4 },
  back: { minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start' },
  heading: { color: colors.text, fontSize: 27, fontWeight: '700' },
  center: { flex: 1, padding: 24, gap: 16, justifyContent: 'center' },
  list: { paddingHorizontal: 24, paddingBottom: 24, gap: 12 },
  card: { padding: 16, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 16, gap: 8 },
  title: { color: colors.text, fontWeight: '700', fontSize: 18 },
  description: { color: colors.text, fontSize: 16 },
  muted: { color: colors.muted, fontSize: 15 },
  action: { minHeight: 48, paddingHorizontal: 12, backgroundColor: colors.primarySoft, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  link: { color: colors.primary, fontWeight: '700', fontSize: 16 },
  feedback: { marginHorizontal: 24, marginBottom: 12, color: colors.text, fontSize: 16 },
  error: { color: colors.danger, fontSize: 16 },
});
