import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { getGoals, setGoals } from '../data/repo';
import type { Goals } from '../domain/log';
import { parseGoal } from '../domain/goals';
import { CORE_KEYS, type CoreKey, NUTRIENT_META } from '../domain/nutrients';
import { useApp } from '../state/app';
import { Body, Button, Eyebrow, Field, Notice, Screen, Title } from '../ui/kit';
import { C, S } from '../ui/theme';

export default function Objetivos() {
  const { db, bump } = useApp();
  const [vals, setVals] = useState<Record<CoreKey, string> | null>(null);
  useEffect(() => {
    getGoals(db).then((g) => setVals(Object.fromEntries(CORE_KEYS.map((k) => [k, g[k] === null ? '' : String(g[k])])) as Record<CoreKey, string>));
  }, [db]);
  if (!vals) return <Screen><View /></Screen>;
  const parsed = Object.fromEntries(CORE_KEYS.map((k) => [k, parseGoal(vals[k], k)])) as Record<CoreKey, ReturnType<typeof parseGoal>>;
  const invalid = CORE_KEYS.some((k) => parsed[k].error);
  const macroKcal = ['protein', 'carbs', 'fat'].every((k) => parsed[k as CoreKey].value !== null)
    ? parsed.protein.value! * 4 + parsed.carbs.value! * 4 + parsed.fat.value! * 9
    : null;

  return (
    <Screen>
      <Pressable onPress={() => router.back()} accessibilityLabel="Volver" hitSlop={10}><ArrowLeft color={C.ink} /></Pressable>
      <Eyebrow style={{ marginTop: S.lg }}>Objetivos diarios</Eyebrow>
      <Title size={32} style={{ marginTop: 4 }}>¿A dónde querés llegar?</Title>
      <Notice>
        Estos valores los definís vos. NUTRICA no calcula ni recomienda metas y no reemplaza la indicación de un profesional de la salud. Dejá vacío lo que no quieras seguir.
      </Notice>
      <View style={{ marginTop: S.lg }}>
        {CORE_KEYS.map((k) => (
          <Field
            key={k}
            label={NUTRIENT_META[k].label}
            value={vals[k]}
            onChangeText={(t) => setVals({ ...vals, [k]: t })}
            keyboardType="decimal-pad"
            placeholder="Sin objetivo"
            suffix={NUTRIENT_META[k].unit}
            error={parsed[k].error}
          />
        ))}
      </View>
      {macroKcal !== null && parsed.kcal.value !== null && Math.abs(macroKcal - parsed.kcal.value) / parsed.kcal.value > 0.1 ? (
        <Notice tone="warn">{`Tus macros suman unas ${Math.round(macroKcal)} kcal (4/4/9 kcal por gramo), distinto de tu objetivo de energía. Es solo un aviso: podés guardarlo igual.`}</Notice>
      ) : null}
      <Button
        label="Guardar objetivos"
        disabled={invalid}
        onPress={async () => {
          const g = Object.fromEntries(CORE_KEYS.map((k) => [k, parsed[k].value])) as Goals;
          await setGoals(db, g);
          bump();
          router.back();
        }}
        style={{ marginTop: S.lg }}
      />
      <Body size={12} muted style={{ marginTop: S.md }}>Se guardan solo en este dispositivo.</Body>
    </Screen>
  );
}
