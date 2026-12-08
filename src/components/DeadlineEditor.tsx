import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { dayDeadline, formatDeadline, resolveTimedDeadline, type Deadline } from '../features/tasks/deadline';
import { useThemedStyles } from '../theme/ThemeProvider';
import type { Palette } from '../theme/tokens';

export type DeadlineDraft = { kind: 'none' | Deadline['kind']; date: string; time: string; zone: string };

export function makeDeadlineDraft(deadline: Deadline | null, zone = Intl.DateTimeFormat().resolvedOptions().timeZone): DeadlineDraft {
  return { kind: deadline?.kind ?? 'none', date: deadline?.date ?? '',
    time: deadline?.kind === 'timed' ? deadline.time : '', zone: deadline?.kind === 'timed' ? deadline.zone : zone };
}

export function readDeadlineDraft(draft: DeadlineDraft): { deadline: Deadline | null; notice?: string } {
  if (draft.kind === 'none') return { deadline: null };
  if (draft.kind === 'day') return { deadline: dayDeadline(draft.date.trim()) };
  const { deadline, resolution, resolvedDate, resolvedTime } = resolveTimedDeadline(draft.date.trim(), draft.time.trim(), draft.zone.trim());
  const when = `${resolvedDate} a las ${resolvedTime} (${deadline.zone})`;
  return { deadline, notice: resolution === 'gap' ? `Esa hora no existe. Se usará ${when}.`
    : resolution === 'overlap' ? `Esa hora se repite. Se usará la primera vez: ${when}.` : `Se usará ${when}.` };
}

const choices = [ ['none', 'Sin fecha'], ['day', 'Solo día'], ['timed', 'Día y hora'] ] as const;

export function DeadlineEditor({ draft, onChange, disabled = false, savedDeadline }: {
  draft: DeadlineDraft; onChange: (draft: DeadlineDraft) => void; disabled?: boolean; savedDeadline?: Deadline;
}) {
  const { styles, colors, isDark } = useThemedStyles(createStyles);
  const { preview, error } = useMemo(() => {
    if (savedDeadline?.kind === 'timed') return { preview: `Fecha guardada: ${formatDeadline(savedDeadline)}.` };
    try { return { preview: readDeadlineDraft(draft).notice }; } catch {
      if (draft.kind === 'day' && draft.date.trim()) return { error: 'Introduce un día válido con formato AAAA-MM-DD.' };
      if (draft.kind === 'timed' && draft.date.trim() && draft.time.trim() && draft.zone.trim()) {
        return { error: 'Revisa el día, la hora y la zona horaria.' };
      }
      return {};
    }
  }, [draft, savedDeadline]);
  const field = (key: 'date' | 'time' | 'zone', label: string, placeholder: string) => <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <TextInput accessibilityLabel={label} style={styles.input} value={draft[key]}
      onChangeText={value => onChange({ ...draft, [key]: value })} editable={!disabled}
      placeholder={placeholder} placeholderTextColor={colors.muted} autoCorrect={false}
      autoCapitalize="none" keyboardAppearance={isDark ? 'dark' : 'light'} />
  </View>;

  return <View style={styles.section}>
    <Text accessibilityRole="header" style={styles.heading}>Fecha límite</Text>
    <View style={styles.choices}>
      {choices.map(([kind, label]) => <Pressable key={kind} accessibilityRole="radio" disabled={disabled}
        accessibilityState={{ checked: draft.kind === kind, disabled }} onPress={() => onChange({ ...draft, kind })}
        style={[styles.choice, draft.kind === kind && styles.selected]}>
        <Text style={styles.label}>{label}</Text>
      </Pressable>)}
    </View>
    {draft.kind !== 'none' && field('date', 'Día (AAAA-MM-DD)', '2026-11-23')}
    {draft.kind === 'timed' && <>
      {field('time', 'Hora (HH:MM)', '09:30')}
      {field('zone', 'Zona horaria (IANA)', 'Europe/Madrid')}
    </>}
    {preview && <Text style={styles.help}>{preview}</Text>}
    {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
  </View>;
}

const createStyles = (colors: Palette) => StyleSheet.create({
  section: { gap: 12 },
  field: { gap: 6 },
  heading: { color: colors.text, fontSize: 18, fontWeight: '700' },
  label: { color: colors.text, fontSize: 16 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  selected: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  input: { minHeight: 48, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12,
    borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, color: colors.text, fontSize: 16 },
  help: { color: colors.muted, fontSize: 15 },
  error: { color: colors.danger, fontSize: 15 },
});
