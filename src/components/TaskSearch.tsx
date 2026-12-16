import { useRef, type ComponentRef } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import type { AppearanceDesign } from '../features/preferences/design';
import { useTasks } from '../features/tasks/TasksProvider';
import type { Palette } from '../theme/tokens';
import { useThemedStyles } from '../theme/ThemeProvider';

export function TaskSearch() {
  const { searchQuery, setSearchQuery } = useTasks();
  return <TaskSearchField query={searchQuery} onChange={setSearchQuery} label="Buscar tareas" />;
}

export function TaskSearchField({ query, onChange, label }: {
  query: string; onChange: (query: string) => void; label: string;
}) {
  const { colors, styles, isDark } = useThemedStyles(createStyles);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  return <View style={styles.container}>
    <TextInput ref={input} accessibilityLabel={label}
      accessibilityHint="Busca una frase en el título o la descripción, sin distinguir mayúsculas ni tildes."
      placeholder={`${label}…`} placeholderTextColor={colors.muted}
      value={query} onChangeText={onChange} autoCapitalize="none" autoCorrect={false}
      autoComplete="off" returnKeyType="search" keyboardAppearance={isDark ? 'dark' : 'light'}
      selectionColor={colors.primary} style={styles.input} />
    {!!query && <Pressable accessibilityRole="button" accessibilityLabel="Limpiar búsqueda"
      style={styles.clear} onPress={() => { onChange(''); input.current?.focus(); }}>
      <Text accessible={false} style={styles.clearText}>×</Text>
    </Pressable>}
  </View>;
}

const createStyles = (colors: Palette, design: AppearanceDesign) => StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 24, marginBottom: 12,
    borderWidth: design === 'cuaderno' ? 0 : 1, borderBottomWidth: 1, borderLeftWidth: design === 'margen' ? 3 : undefined,
    borderColor: colors.border, borderRadius: design === 'mesa' ? 12 : 0,
    backgroundColor: design === 'cuaderno' ? 'transparent' : colors.surface },
  input: { flex: 1, minWidth: 0, minHeight: 48, paddingHorizontal: 16, paddingVertical: 12, fontSize: 16, color: colors.text },
  clear: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  clearText: { color: colors.primary, fontSize: 24 },
});
