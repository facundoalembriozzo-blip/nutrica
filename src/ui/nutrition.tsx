import { View } from 'react-native';
import type { Goals } from '../domain/log';
import { progress } from '../domain/log';
import {
  CORE_KEYS,
  formatNutrient,
  NUTRIENT_KEYS,
  NUTRIENT_META,
  type NutrientProfile,
  type ProfileSum,
} from '../domain/nutrients';
import { Bar, Body, Eyebrow, Num, Rule } from './kit';
import { C, NUTRIENT_COLOR, S } from './theme';

/** Filas de macros con barra de progreso propia por nutriente. */
export function MacroRows({ sum, goals, dark }: { sum: ProfileSum; goals: Goals; dark?: boolean }) {
  const fg = dark ? C.cream : C.ink;
  return (
    <View style={{ gap: S.md }}>
      {CORE_KEYS.filter((k) => k !== 'kcal').map((k) => {
        const v = sum.totals[k];
        const g = goals[k];
        const missing = sum.missing[k];
        return (
          <View key={k} style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: NUTRIENT_COLOR[k] }} />
                <Body weight="medium" style={{ color: fg }}>{NUTRIENT_META[k].label}</Body>
              </View>
              <Num style={{ color: fg }}>
                {missing > 0 ? '≥ ' : ''}{formatNutrient(k, v, false)}
                <Num style={{ color: dark ? 'rgba(247,245,239,0.55)' : C.inkFaint }}>{g !== null ? ` / ${formatNutrient(k, g, false)} g` : ' g'}</Num>
              </Num>
            </View>
            <Bar value={progress(v, g)} color={NUTRIENT_COLOR[k]} track={dark ? 'rgba(247,245,239,0.14)' : C.rule} />
          </View>
        );
      })}
    </View>
  );
}

/** Tabla tipo rótulo nutricional para una cantidad concreta. */
export function NutritionTable({ profile, title }: { profile: NutrientProfile; title?: string }) {
  return (
    <View style={{ borderTopWidth: 6, borderTopColor: C.forest, paddingTop: S.sm }}>
      {title ? <Eyebrow style={{ marginBottom: 4 }}>{title}</Eyebrow> : null}
      {NUTRIENT_KEYS.map((k, i) => (
        <View key={k}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 7, paddingLeft: k === 'sugars' || k === 'satFat' ? 14 : 0 }}>
            <Body weight={k === 'kcal' ? 'bold' : (CORE_KEYS as readonly string[]).includes(k) ? 'medium' : 'regular'} muted={!(CORE_KEYS as readonly string[]).includes(k)}>
              {NUTRIENT_META[k].label}
            </Body>
            <Num style={{ color: profile[k] === null ? C.coral : C.ink }}>{formatNutrient(k, profile[k])}</Num>
          </View>
          {i < NUTRIENT_KEYS.length - 1 ? <Rule /> : null}
        </View>
      ))}
      {NUTRIENT_KEYS.some((k) => profile[k] === null) ? (
        <Body size={12} muted style={{ marginTop: 6 }}>s/d = sin dato en la fuente. No se completa con ceros ni con estimaciones.</Body>
      ) : null}
    </View>
  );
}
