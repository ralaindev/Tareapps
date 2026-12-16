import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { Appearance } from 'react-native';
import * as SystemUI from 'expo-system-ui';
import { useBoardPreferences } from '../features/preferences/BoardPreferencesProvider';
import { defaultAppearanceDesign, type AppearanceDesign } from '../features/preferences/design';
import { appearanceColors, lightColors, type Palette } from './tokens';

const Context = createContext({ colors: lightColors, isDark: false, design: defaultAppearanceDesign });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { themeMode, loading, appearanceDesign: design = defaultAppearanceDesign } = useBoardPreferences();
  const isDark = themeMode === 'dark';
  const colors = appearanceColors[design][themeMode];
  useEffect(() => {
    if (loading) return;
    Appearance.setColorScheme(themeMode);
    void SystemUI.setBackgroundColorAsync(colors.background).catch(() => undefined);
  }, [themeMode, colors.background, loading]);
  const value = useMemo(() => ({ colors, isDark, design }), [colors, isDark, design]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const useTheme = () => useContext(Context);

export function useThemedStyles<T>(factory: (colors: Palette, design: AppearanceDesign) => T) {
  const theme = useTheme();
  const styles = useMemo(() => factory(theme.colors, theme.design), [factory, theme.colors, theme.design]);
  return { ...theme, styles };
}
