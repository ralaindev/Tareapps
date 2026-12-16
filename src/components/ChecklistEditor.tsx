import { randomUUID } from 'expo-crypto';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { checklistProgress, MAX_STEPS, stepTextError, type TaskStep } from '../features/tasks/checklist';
import { useThemedStyles } from '../theme/ThemeProvider';
import type { Palette } from '../theme/tokens';

export function ChecklistEditor({ steps, onChange, disabled = false }: {
  steps: readonly TaskStep[]; onChange: (steps: TaskStep[]) => void; disabled?: boolean;
}) {
  const { colors, styles, isDark } = useThemedStyles(createStyles);
  const [touched, setTouched] = useState<ReadonlySet<string>>(() => new Set());
  const { completed, total } = checklistProgress(steps);
  const update = (id: string, patch: Partial<Pick<TaskStep, 'text' | 'completed'>>) => {
    onChange(steps.map(step => step.id === id ? { ...step, ...patch } : step));
  };

  return <View style={styles.section}>
    <Text accessibilityRole="header" style={styles.heading}>Pasos</Text>
    {total > 0 && <Text style={styles.help}>{completed} de {total} pasos completados</Text>}
    {steps.map((step, index) => {
      const name = `Paso ${index + 1}`;
      const actionName = step.text.trim() ? `${name}: ${step.text.trim()}` : name;
      const error = touched.has(step.id) ? stepTextError(step.text) : null;
      return <View style={styles.step} key={step.id}>
        <View style={styles.row}>
          <Pressable accessibilityRole="checkbox" accessibilityLabel={`Completado, ${actionName}`}
            accessibilityState={{ checked: step.completed, disabled }} disabled={disabled}
            onPress={() => update(step.id, { completed: !step.completed })} style={styles.action}>
            <Text style={styles.link}>{step.completed ? '☑' : '☐'}</Text>
          </Pressable>
          <TextInput accessibilityLabel={name} value={step.text} editable={!disabled}
            onChangeText={text => update(step.id, { text })}
            onBlur={() => setTouched(previous => new Set(previous).add(step.id))}
            keyboardAppearance={isDark ? 'dark' : 'light'} selectionColor={colors.primary}
            placeholder="Describe el paso" placeholderTextColor={colors.muted} multiline style={styles.input} />
        </View>
        {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        <Pressable accessibilityRole="button" accessibilityLabel={`Quitar ${actionName}`} disabled={disabled}
          style={[styles.action, styles.trailing]} onPress={() => {
            setTouched(previous => { const next = new Set(previous); next.delete(step.id); return next; });
            onChange(steps.filter(item => item.id !== step.id));
          }}><Text style={styles.link}>Quitar paso</Text></Pressable>
      </View>;
    })}
    <Pressable accessibilityRole="button" disabled={disabled || total >= MAX_STEPS}
      accessibilityState={{ disabled: disabled || total >= MAX_STEPS }} style={[styles.action, styles.add]}
      onPress={() => onChange([...steps, { id: randomUUID(), text: '', completed: false }])}>
      <Text style={total >= MAX_STEPS ? styles.help : styles.link}>Añadir paso</Text>
    </Pressable>
    {total >= MAX_STEPS && <Text style={styles.help}>Máximo de {MAX_STEPS} pasos.</Text>}
  </View>;
}

const createStyles = (colors: Palette) => StyleSheet.create({
  section: { gap: 8 },
  heading: { fontSize: 18, fontWeight: '700', color: colors.text },
  help: { fontSize: 15, color: colors.muted },
  step: { gap: 4, padding: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 16, backgroundColor: colors.surface },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { flex: 1, minWidth: 0, minHeight: 48, paddingHorizontal: 8, paddingVertical: 10, color: colors.text, fontSize: 16 },
  action: { minHeight: 48, minWidth: 48, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8 },
  trailing: { alignSelf: 'flex-end' },
  add: { alignSelf: 'flex-start', borderRadius: 12, backgroundColor: colors.primarySoft },
  link: { fontSize: 16, fontWeight: '600', color: colors.primary },
  error: { fontSize: 15, color: colors.danger },
});
