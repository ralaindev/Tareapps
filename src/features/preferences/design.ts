export const appearanceDesigns = {
  cuaderno: 'Cuaderno',
  mesa: 'Sobre la mesa',
  margen: 'Margen',
} as const;

export type AppearanceDesign = keyof typeof appearanceDesigns;
export const defaultAppearanceDesign: AppearanceDesign = 'mesa';

export function isAppearanceDesign(value: unknown): value is AppearanceDesign {
  return typeof value === 'string' && Object.hasOwn(appearanceDesigns, value);
}
