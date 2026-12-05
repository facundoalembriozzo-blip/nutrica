import { router } from 'expo-router';
import { ScanBarcode, Search, Target } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { markSvg } from '../../brand/mark';
import { APP_SLOGAN } from '../../config';
import { entriesForDate, getGoals, getProfile, setProfile } from '../../data/repo';
import { dayKey, greetingFor, longDate } from '../../domain/dates';
import { MEAL_LABEL, MEALS, progress, summarizeDay } from '../../domain/log';
import { formatNutrient } from '../../domain/nutrients';
import { useApp, useQuery } from '../../state/app';
import { Body, Button, Eyebrow, Field, Leader, Notice, Num, Ring, Screen, Title } from '../../ui/kit';
import { MacroRows } from '../../ui/nutrition';
import { C, F, S } from '../../ui/theme';

export default function Home() {
  const { db, bump } = useApp();
  const today = dayKey();
  const { data } = useQuery(async (d) => {
    const [entries, goals, profile] = await Promise.all([entriesForDate(d, today), getGoals(d), getProfile(d)]);
    return { summary: summarizeDay(entries), goals, profile, count: entries.length };
  }, [today]);
  const [name, setName] = useState('');

  if (!data) return <Screen><View /></Screen>;
  const { summary, goals, profile } = data;
  const kcal = summary.sum.totals.kcal;
  const goalKcal = goals.kcal;
  const p = progress(kcal, goalKcal);
  const remaining = goalKcal !== null ? goalKcal - kcal : null;

  return (
    <Screen padded={false} bg={C.cream}>
      {/* Portada */}
      <View style={{ backgroundColor: C.forest, marginTop: -200, paddingTop: 216, paddingHorizontal: 20, paddingBottom: 28, borderBottomLeftRadius: 36, borderBottomRightRadius: 36 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <SvgXml xml={markSvg({}, 34)} width={34} height={34} />
            <Eyebrow color={C.lime}>NUTRICA · {APP_SLOGAN}</Eyebrow>
          </View>
        </View>
        <Title size={34} italic style={{ color: C.cream, marginTop: 22 }}>
          {greetingFor()}{profile.name ? `, ${profile.name}` : ''}.
        </Title>
        <Eyebrow color="rgba(247,245,239,0.6)" style={{ marginTop: 6 }}>{longDate(today)}</Eyebrow>

        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 26, gap: 18 }}>
          <Ring size={150} stroke={13} value={p}>
            <Num size={12} style={{ color: 'rgba(247,245,239,0.6)' }}>{p !== null ? `${Math.round(p * 100)}%` : 'kcal'}</Num>
          </Ring>
          <View style={{ flex: 1 }}>
            <Eyebrow color="rgba(247,245,239,0.6)">Consumidas</Eyebrow>
            <Title size={56} style={{ color: C.cream, fontFamily: F.displayBlack, lineHeight: 62 }} accessibilityLabel={`${Math.round(kcal)} kilocalorías consumidas`}>
              {formatNutrient('kcal', kcal, false)}
            </Title>
            {goalKcal !== null ? (
              <Body style={{ color: 'rgba(247,245,239,0.75)' }}>
                de <Num style={{ color: C.cream }}>{formatNutrient('kcal', goalKcal)}</Num>
                {remaining !== null ? (remaining >= 0 ? ` · faltan ${formatNutrient('kcal', remaining)}` : ` · ${formatNutrient('kcal', -remaining)} por encima`) : ''}
              </Body>
            ) : (
              <Pressable onPress={() => router.push('/objetivos')}>
                <Body style={{ color: C.lime, textDecorationLine: 'underline' }}>Definí tu objetivo diario</Body>
              </Pressable>
            )}
          </View>
        </View>
        {summary.sum.missing.kcal > 0 ? (
          <Body size={12} style={{ color: 'rgba(247,245,239,0.6)', marginTop: 10 }}>
            ≥ {summary.sum.missing.kcal} registro(s) sin dato de energía: el total es un mínimo.
          </Body>
        ) : null}

        <View style={{ marginTop: 24 }}>
          <MacroRows sum={summary.sum} goals={goals} dark />
        </View>
      </View>

      <View style={{ paddingHorizontal: 20, paddingTop: S.xl }}>
        {!profile.name ? (
          <View style={{ marginBottom: S.xl }}>
            <Title size={22}>¿Cómo te llamás?</Title>
            <Body muted style={{ marginBottom: 8 }}>Solo se usa para saludarte. Queda guardado en este dispositivo.</Body>
            <Field placeholder="Tu nombre" value={name} onChangeText={setName} returnKeyType="done" maxLength={30} />
            <Button small label="Guardar" disabled={!name.trim()} onPress={async () => { await setProfile(db, { name: name.trim() }); bump(); }} style={{ alignSelf: 'flex-start' }} />
          </View>
        ) : null}

        <View style={{ flexDirection: 'row', gap: 10, marginBottom: S.xl }}>
          <Button label="Agregar comida" icon={<Search color={C.cream} size={18} />} onPress={() => router.push('/agregar')} style={{ flex: 1 }} />
          <Button label="Escanear" variant="lime" icon={<ScanBarcode color={C.forestDeep} size={18} />} onPress={() => router.push('/escanear')} />
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <Title size={26}>El menú de hoy</Title>
          <Eyebrow>{data.count} registro{data.count === 1 ? '' : 's'}</Eyebrow>
        </View>
        <View style={{ marginTop: 6 }}>
          {MEALS.map((m) => {
            const s = summary.byMeal[m];
            const names = s.entries.map((e) => e.name).slice(0, 3).join(' · ');
            return (
              <Leader
                key={m}
                left={MEAL_LABEL[m]}
                right={s.entries.length ? formatNutrient('kcal', s.sum.totals.kcal) : '—'}
                onPress={() => (s.entries.length ? router.push({ pathname: '/diario', params: { date: today } }) : router.push({ pathname: '/agregar', params: { meal: m, date: today } }))}
                sub={<Body size={13} muted numberOfLines={1}>{names || `Agregá tu ${MEAL_LABEL[m].toLowerCase()}`}</Body>}
              />
            );
          })}
        </View>

        {summary.estimatedCount > 0 ? (
          <Notice tone="warn">{`${summary.estimatedCount} registro(s) de hoy usan valores estimados (≈). Revisalos en el Diario si necesitás precisión.`}</Notice>
        ) : null}

        {goals.kcal === null ? (
          <Pressable onPress={() => router.push('/objetivos')} style={{ marginTop: S.xl, flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: C.paper, padding: 16, borderRadius: 18 }}>
            <Target color={C.forest} size={26} />
            <View style={{ flex: 1 }}>
              <Body weight="bold">Sin objetivos definidos</Body>
              <Body size={13} muted>NUTRICA no fija metas por su cuenta. Cargalas vos o con tu profesional de la salud.</Body>
            </View>
          </Pressable>
        ) : null}
      </View>
    </Screen>
  );
}
