import { BRAND } from '../brand/mark';

export const C = {
  forest: BRAND.forest,
  forestDeep: BRAND.forestDeep,
  forestSoft: '#1E4A37',
  cream: BRAND.cream,
  paper: '#EFEBE0', // crema un tono más oscuro para separar bloques sin tarjetas blancas
  rule: '#D9D3C3',
  lime: BRAND.lime,
  limeDeep: BRAND.limeDeep,
  coral: BRAND.coral,
  ink: BRAND.ink,
  inkSoft: '#5B605A',
  inkFaint: '#8C9088',
  white: BRAND.white,
  /** Colores propios por nutriente (identidad de cada indicador). */
  kcal: BRAND.lime,
  protein: '#FF765C',
  carbs: '#E8B04B',
  fat: '#7FB7A4',
  fiber: '#9C8CD9',
} as const;

export const F = {
  display: 'Fraunces_600SemiBold',
  displayItalic: 'Fraunces_500Medium_Italic',
  displayBlack: 'Fraunces_800ExtraBold',
  body: 'DMSans_400Regular',
  bodyMedium: 'DMSans_500Medium',
  bodyBold: 'DMSans_700Bold',
  mono: 'DMMono_400Regular',
  monoMedium: 'DMMono_500Medium',
} as const;

export const S = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const NUTRIENT_COLOR = {
  kcal: C.kcal,
  protein: C.protein,
  carbs: C.carbs,
  fat: C.fat,
  fiber: C.fiber,
} as const;
