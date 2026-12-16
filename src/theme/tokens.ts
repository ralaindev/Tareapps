import { Platform } from 'react-native';
import type { AppearanceDesign } from '../features/preferences/design';

export const notebookFont = Platform.select({ ios: 'ui-serif', default: 'serif' });

export interface Palette {
  background: string;
  surface: string;
  primary: string;
  primarySoft: string;
  text: string;
  muted: string;
  border: string;
  danger: string;
  success: string;
  deleteBackground: string;
  onDeleteBackground: string;
  track: string;
  successSoft: string;
  button: string;
  onButton: string;
  notice: string;
  onNotice: string;
  noticeAction: string;
  cardShadow: string;
  subtleShadow: string;
  buttonShadow: string;
}

export const lightColors: Palette = {
  background: '#EEE0C8', surface: '#FFF8E9', primary: '#455632', primarySoft: '#E4E8CE',
  text: '#28291E', muted: '#595141', border: '#B6A48B', danger: '#8C3028', success: '#3F6135',
  deleteBackground: '#8C3028', onDeleteBackground: '#FFF8E9', track: '#E5D6BD', successSoft: '#E0E9D1',
  button: '#37492D', onButton: '#FFF8E9', notice: '#37492D', onNotice: '#FFF8E9', noticeAction: '#E3EAC4',
  cardShadow: '1px 2px 0 #59493230', subtleShadow: '1px 1px 0 #59493225', buttonShadow: '2px 2px 0 #59493255',
};

export const darkColors: Palette = {
  background: '#26271F', surface: '#35372B', primary: '#CFDBAD', primarySoft: '#444D35',
  text: '#F2EFDC', muted: '#D0C8AD', border: '#74715B', danger: '#FFB5A0', success: '#B8DBA2',
  deleteBackground: '#943E34', onDeleteBackground: '#FFF8E9', track: '#303126', successSoft: '#3A4930',
  button: '#D7E3B5', onButton: '#263020', notice: '#3E4B31', onNotice: '#F2EFDC', noticeAction: '#DAE8B7',
  cardShadow: '1px 2px 0 #00000055', subtleShadow: '1px 1px 0 #00000044', buttonShadow: '2px 2px 0 #00000066',
};

export const appearanceColors: Record<AppearanceDesign, { light: Palette; dark: Palette }> = {
  cuaderno: {
    light: {
      ...lightColors, background: '#F5ECDF', surface: '#FFF8EF', text: '#32271F', muted: '#655347',
      border: '#BAA896', primary: '#853E2E', primarySoft: '#F1DDD0', track: '#EDE1D3',
      button: '#763C2F', onButton: '#FFF8EF', notice: '#60382C', noticeAction: '#FFD6BF',
      cardShadow: 'none', subtleShadow: 'none', buttonShadow: 'none',
    },
    dark: {
      ...darkColors, background: '#25201B', surface: '#302821', text: '#F2E6D5', muted: '#CEBDAB',
      border: '#615044', primary: '#F0AF96', primarySoft: '#49332A', track: '#382E26',
      button: '#E9A98E', onButton: '#301F19', notice: '#4C3329', noticeAction: '#FFD1BA',
      cardShadow: 'none', subtleShadow: 'none', buttonShadow: 'none',
    },
  },
  mesa: { light: lightColors, dark: darkColors },
  margen: {
    light: {
      ...lightColors, background: '#EDF0E9', surface: '#F8FAF5', text: '#192C2B', muted: '#4E625D',
      border: '#AABBB0', primary: '#235958', primarySoft: '#DCEAE4', track: '#E1E9E0',
      button: '#205655', onButton: '#F3FBF7', notice: '#244C48', noticeAction: '#C8F0E4',
      cardShadow: 'none', subtleShadow: 'none', buttonShadow: 'none',
    },
    dark: {
      ...darkColors, background: '#192826', surface: '#243632', text: '#E7F1E9', muted: '#BBCEC3',
      border: '#59736A', primary: '#A4DED2', primarySoft: '#304942', track: '#20322E',
      button: '#B5E3D6', onButton: '#19332F', notice: '#2F4A42', noticeAction: '#BDEFE2',
      cardShadow: 'none', subtleShadow: 'none', buttonShadow: 'none',
    },
  },
};
