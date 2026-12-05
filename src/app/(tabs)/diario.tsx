import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, ChevronRight, Copy, Pencil, Plus, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Platform, Pressable, View } from 'react-native';
import { deleteEntry, duplicateEntry, entriesForDate, getGoals } from '../../data/repo';
import { addDays, dayKey, relativeDayLabel } from '../../domain/dates';
import { entryNutrients, type LogEntry, MEAL_LABEL, MEALS, summarizeDay } from '../../domain/log';
import { formatNumber, formatNutrient } from '../../domain/nutrients';
import { useApp, useQuery } from '../../state/app';
import { Body, Eyebrow, FoodThumb, Num, QualityBadge, Rule, Screen, Title } from '../../ui/kit';
import { MacroRows } from '../../ui/nutrition';
import { C, S } from '../../ui/theme';

function confirmAsync(title: string, msg: string): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(`${title}\n\n${msg}`));
  return new Promise((res) =>
    Alert.alert(title, msg, [
      { text: 'Cancelar', style: 'cancel', onPress: () => res(false) },
      { text: 'Eliminar', style: 'destructive', onPress: () => res(true) },
    ]),
  );
}

function EntryRow({ e, onChanged }: { e: LogEntry; onChanged: () => void }) {
  const { db } = useApp();
  const [open, setOpen] = useState(false);
  const n = entryNutrients(e);
  return (
    <View>
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityLabel={`${e.name}, ${Math.round(n.kcal ?? 0)} kilocalorías. Tocá para ver opciones`} style={{ flexDirection: 'row', gap: 12, paddingVertical: 10, alignItems: 'center' }}>
        <FoodThumb uri={e.imageUrl} name={e.name} size={44} />
        <View style={{ flex: 1 }}>
          <Body weight="medium" numberOfLines={1}>{e.name}</Body>
          <Num size={12} style={{ color: C.inkSoft }}>
            {formatNumber(e.quantity, 1)} {e.unit.startsWith('portion') ? `× ${e.unitLabel}` : e.unitLabel} · P {formatNutrient('protein', n.protein, false)} C {formatNutrient('carbs', n.carbs, false)} G {formatNutrient('fat', n.fat, false)}
          </Num>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <Num>{formatNutrient('kcal', n.kcal)}</Num>
          {e.quality === 'estimated' ? <QualityBadge quality="estimated" /> : null}
        </View>
      </Pressable>
      {open ? (
        <View style={{ flexDirection: 'row', gap: 18, paddingBottom: 12, paddingLeft: 56 }}>
          <Pressable onPress={() => router.push({ pathname: '/alimento', params: { entryId: e.id } })} style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }} accessibilityRole="button">
            <Pencil size={16} color={C.forest} /><Body weight="medium" style={{ color: C.forest }}>Editar</Body>
          </Pressable>
          <Pressable onPress={async () => { await duplicateEntry(db, e.id); onChanged(); }} style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }} accessibilityRole="button">
            <Copy size={16} color={C.forest} /><Body weight="medium" style={{ color: C.forest }}>Duplicar</Body>
          </Pressable>
          <Pressable
            onPress={async () => { if (await confirmAsync('Eliminar registro', `Se eliminará “${e.name}”.`)) { await deleteEntry(db, e.id); onChanged(); } }}
            style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}
            accessibilityRole="button"
          >
            <Trash2 size={16} color={C.coral} /><Body weight="medium" style={{ color: C.coral }}>Eliminar</Body>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

export default function Diario() {
  const params = useLocalSearchParams<{ date?: string }>();
  const today = dayKey();
  const [date, setDate] = useState(params.date || today);
  // Si llega otra fecha por parámetro, se adopta (patrón de estado derivado, sin efecto).
  const [paramSeen, setParamSeen] = useState(params.date);
  if (params.date !== paramSeen) {
    setParamSeen(params.date);
    if (params.date) setDate(params.date);
  }
  const { bump } = useApp();
  const { data } = useQuery(async (db) => ({ entries: await entriesForDate(db, date), goals: await getGoals(db) }), [date]);
  const summary = data ? summarizeDay(data.entries) : null;

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable onPress={() => setDate(addDays(date, -1))} accessibilityLabel="Día anterior" hitSlop={12}><ChevronLeft color={C.ink} size={26} /></Pressable>
        <View style={{ alignItems: 'center' }}>
          <Eyebrow>Diario</Eyebrow>
          <Title size={26} italic style={{ textTransform: 'capitalize' }}>{relativeDayLabel(date, today)}</Title>
        </View>
        <Pressable onPress={() => setDate(addDays(date, 1))} accessibilityLabel="Día siguiente" hitSlop={12} disabled={date >= today} style={{ opacity: date >= today ? 0.25 : 1 }}>
          <ChevronRight color={C.ink} size={26} />
        </Pressable>
      </View>

      {summary && data ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 8, marginTop: S.lg }}>
            <Title size={44}>{formatNutrient('kcal', summary.sum.totals.kcal, false)}</Title>
            <Num style={{ color: C.inkSoft }}>kcal{data.goals.kcal ? ` / ${formatNutrient('kcal', data.goals.kcal, false)}` : ''}</Num>
          </View>
          <View style={{ marginTop: S.md }}>
            <MacroRows sum={summary.sum} goals={data.goals} />
          </View>

          {MEALS.map((m) => {
            const s = summary.byMeal[m];
            return (
              <View key={m} style={{ marginTop: S.xl }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <Title size={22}>{MEAL_LABEL[m]}</Title>
                  <Num style={{ color: C.inkSoft }}>{s.entries.length ? formatNutrient('kcal', s.sum.totals.kcal) : ''}</Num>
                </View>
                <Rule style={{ marginTop: 6 }} color={C.ink} />
                {s.entries.map((e) => <EntryRow key={e.id} e={e} onChanged={bump} />)}
                <Pressable onPress={() => router.push({ pathname: '/agregar', params: { meal: m, date } })} style={{ flexDirection: 'row', gap: 6, alignItems: 'center', paddingVertical: 10 }} accessibilityRole="button" accessibilityLabel={`Agregar a ${MEAL_LABEL[m]}`}>
                  <Plus size={16} color={C.forest} />
                  <Body weight="medium" style={{ color: C.forest }}>Agregar</Body>
                </Pressable>
              </View>
            );
          })}
        </>
      ) : null}
    </Screen>
  );
}
