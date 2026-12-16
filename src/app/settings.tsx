import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useBoardPreferences } from '../features/preferences/BoardPreferencesProvider';
import { appearanceDesigns, type AppearanceDesign } from '../features/preferences/design';
import { useThemedStyles } from '../theme/ThemeProvider';
import { appearanceColors, type Palette } from '../theme/tokens';

const designs = Object.keys(appearanceDesigns) as AppearanceDesign[];
const descriptions: Record<AppearanceDesign, string> = {
  cuaderno: 'Papel cálido y renglones',
  mesa: 'Fichas de papel y verde oliva',
  margen: 'Una línea guía, sin tarjetas',
};

export default function SettingsScreen() {
  const { appearanceDesign, changeAppearanceDesign, loading, saving, error } = useBoardPreferences();
  const { styles, isDark } = useThemedStyles(createStyles);
  const [saveError, setSaveError] = useState(false);
  const disabled = loading || saving;

  async function selectDesign(design: AppearanceDesign) {
    setSaveError(false);
    try {
      await changeAppearanceDesign(design);
    } catch {
      setSaveError(true);
    }
  }

  return <SafeAreaView style={styles.screen}>
    <ScrollView contentContainerStyle={styles.content}>
      <Pressable accessibilityRole="button" onPress={() => router.dismissTo('/')} style={styles.back}>
        <Text style={styles.link}>Volver al tablero</Text>
      </Pressable>
      <Text accessibilityRole="header" style={styles.heading}>Opciones</Text>
      <Text accessibilityRole="header" style={styles.section}>Diseño</Text>
      {designs.map(design => {
        const selected = design === appearanceDesign;
        const preview = appearanceColors[design][isDark ? 'dark' : 'light'];
        return <Pressable key={design} accessibilityRole="radio" accessibilityLabel={appearanceDesigns[design]}
          accessibilityHint={descriptions[design]} accessibilityState={{ checked: selected, disabled }} disabled={disabled}
          onPress={() => void selectDesign(design)}
          style={({ pressed }) => [styles.option, selected && styles.selected, pressed && styles.pressed]}>
          <View style={[styles.swatch, { backgroundColor: preview.background, borderColor: preview.border }]}>
            <View style={[styles.swatchMark, { backgroundColor: preview.primary }]} />
          </View>
          <View style={styles.optionText}>
            <Text style={styles.label}>{appearanceDesigns[design]}</Text>
            <Text style={styles.description}>{descriptions[design]}</Text>
          </View>
          {selected && <Text accessible={false} style={styles.link}>✓</Text>}
        </Pressable>;
      })}
      {(saveError || error) && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>
        {saveError ? 'No se pudo guardar el diseño. Inténtalo de nuevo.' : error}
      </Text>}
    </ScrollView>
  </SafeAreaView>;
}

const createStyles = (colors: Palette) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 24, paddingBottom: 24, gap: 12 },
  back: { minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start', paddingRight: 12 },
  heading: { color: colors.text, fontSize: 32, fontWeight: '700' },
  section: { color: colors.text, fontSize: 18, fontWeight: '700', marginTop: 16 },
  option: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12,
    backgroundColor: colors.surface, borderRadius: 8, borderWidth: 2, borderColor: colors.border },
  selected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  pressed: { opacity: 0.75 },
  swatch: { width: 30, height: 30, borderWidth: 1, borderRadius: 5, justifyContent: 'center', alignItems: 'center' },
  swatchMark: { width: 14, height: 14, borderRadius: 2 },
  optionText: { flex: 1, gap: 2 },
  label: { color: colors.text, fontSize: 17, fontWeight: '600' },
  description: { color: colors.muted, fontSize: 14 },
  link: { color: colors.primary, fontSize: 16, fontWeight: '700' },
  error: { color: colors.danger, fontSize: 15 },
});
