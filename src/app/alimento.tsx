import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Star } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { addEntry, deleteFood, getEntry, getFood, isFavorite, newId, setFavorite, updateEntry } from '../data/repo';
import { dayKey, relativeDayLabel } from '../domain/dates';
import { type Food, sourceLabel, STATE_LABEL } from '../domain/food';
import { buildEntry, defaultMeal, type LogEntry, MEAL_LABEL, MEALS, type Meal } from '../domain/log';
import { formatNumber, scaleProfile } from '../domain/nutrients';
import { availableUnits, type InputUnit, parseUnit, toBasisAmount, unitLabel, UnitConversionError } from '../domain/units';
import { rememberFood } from '../services/foodSearch';
import { useApp } from '../state/app';
import { takeStashedFood } from '../ui/food';
import { Body, Button, Chip, Empty, Eyebrow, Field, Notice, QualityBadge, Screen, Title } from '../ui/kit';
import { NutritionTable } from '../ui/nutrition';
import { C, S } from '../ui/theme';

function foodFromEntry(e: LogEntry, original: Food | null): Food {
  return {
    id: e.foodId ?? `entry:${e.id}`,
    name: e.name,
    brand: e.brand,
    imageUrl: e.imageUrl,
    basis: e.basis,
    per100: e.per100, // la copia guardada en el registro, no los valores actuales de la fuente
    density: e.density,
    portions: original?.portions ?? [],
    quality: e.quality,
    source: original?.source ?? { db: 'user' },
    state: original?.state ?? null,
    note: original?.note ?? null,
    category: original?.category ?? null,
    barcode: original?.barcode ?? null,
  };
}

export default function AlimentoScreen() {
  const p = useLocalSearchParams<{ id?: string; meal?: string; date?: string; entryId?: string }>();
  const { db, bump } = useApp();
  const insets = useSafeAreaInsets();
  const [food, setFood] = useState<Food | null | undefined>(undefined);
  const [entry, setEntry] = useState<LogEntry | null>(null);
  const [qty, setQty] = useState('100');
  const [unit, setUnit] = useState<InputUnit>('g');
  const [meal, setMeal] = useState<Meal>((p.meal as Meal) || defaultMeal());
  const [date] = useState(p.date || dayKey());
  const [fav, setFav] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      if (p.entryId) {
        const e = await getEntry(db, p.entryId);
        if (!e) return setFood(null);
        const original = e.foodId ? await getFood(db, e.foodId) : null;
        const f = foodFromEntry(e, original);
        setEntry(e);
        setFood(f);
        setMeal(e.meal);
        let u: InputUnit;
        try {
          u = parseUnit(e.unit);
          if (typeof u === 'object' && !f.portions[u.portion]) u = e.basis;
        } catch {
          u = e.basis;
        }
        setUnit(u);
        setQty(String(typeof u === 'object' || u === e.unit ? e.quantity : e.amount));
        return;
      }
      if (!p.id) return setFood(null);
      const f = (await getFood(db, p.id)) ?? takeStashedFood(p.id);
      setFood(f);
      if (f) {
        setUnit(f.portions.length && f.source.db === 'recipe' ? { portion: 0 } : f.basis);
        if (f.source.db === 'recipe') setQty('1');
        setFav(await isFavorite(db, f.id));
      }
    })();
  }, [db, p.entryId, p.id]);

  const quantity = Number(qty.replace(',', '.'));
  const calc = useMemo(() => {
    if (!food) return null;
    try {
      if (!Number.isFinite(quantity) || quantity <= 0) return { error: 'Ingresá una cantidad mayor a 0.' };
      const amount = toBasisAmount(food, quantity, unit);
      return { amount, profile: scaleProfile(food.per100, amount, 100) };
    } catch (e) {
      return { error: e instanceof UnitConversionError ? e.message : 'Cantidad inválida.' };
    }
  }, [food, quantity, unit]);

  if (food === undefined) return <Screen><View /></Screen>;
  if (food === null) {
    return (
      <Screen>
        <Empty title="No encontramos este alimento" body="Puede que se haya borrado. Volvé y buscalo de nuevo." action={<Button label="Volver" onPress={() => router.back()} />} />
      </Screen>
    );
  }

  const units = availableUnits(food);
  const save = async () => {
    if (!calc || 'error' in calc) return;
    setSaving(true);
    try {
      await rememberFood(db, food);
      const built = buildEntry({ id: entry?.id ?? newId(), date: entry?.date ?? date, meal, food, quantity, unit, unitLabel: unitLabel(unit, food), now: entry?.createdAt });
      if (entry) await updateEntry(db, { ...built, per100: entry.per100, quality: entry.quality, sourceLabel: entry.sourceLabel });
      else await addEntry(db, built);
      bump();
      router.back();
    } finally {
      setSaving(false);
    }
  };

  const toggleFav = async () => {
    await setFavorite(db, food, !fav);
    setFav(!fav);
    bump();
  };

  const removeCustom = () => {
    const run = async () => { await deleteFood(db, food.id); bump(); router.back(); };
    if (Platform.OS === 'web') { if (confirm('¿Eliminar este alimento? Los registros ya hechos se conservan.')) void run(); return; }
    Alert.alert('Eliminar alimento', 'Los registros ya hechos se conservan.', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Eliminar', style: 'destructive', onPress: () => void run() }]);
  };

  return (
    <Screen padded={false}>
      <View style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, zIndex: 2, flexDirection: 'row', justifyContent: 'space-between' }}>
        <Pressable onPress={() => router.back()} accessibilityLabel="Volver" style={{ backgroundColor: C.cream, borderRadius: 20, padding: 8 }}>
          <ArrowLeft color={C.ink} size={22} />
        </Pressable>
        {!entry ? (
          <Pressable onPress={toggleFav} accessibilityLabel={fav ? 'Quitar de favoritos' : 'Agregar a favoritos'} style={{ backgroundColor: C.cream, borderRadius: 20, padding: 8 }}>
            <Star color={fav ? C.coral : C.ink} fill={fav ? C.coral : 'transparent'} size={22} />
          </Pressable>
        ) : null}
      </View>

      {food.imageUrl ? (
        <Image source={{ uri: food.imageUrl }} style={{ width: '100%', height: 280, backgroundColor: C.paper, marginTop: -insets.top - 12 }} contentFit="contain" accessibilityLabel={`Foto de ${food.name}`} />
      ) : (
        <View style={{ height: 40 + insets.top }} />
      )}

      <View style={{ paddingHorizontal: 20, paddingTop: S.lg }}>
        <Eyebrow>{entry ? 'Editar registro' : food.brand ?? food.category ?? 'Alimento'}</Eyebrow>
        <Title size={30} style={{ marginTop: 4 }}>{food.name}</Title>
        {food.brand && !entry ? null : food.brand ? <Body muted>{food.brand}</Body> : null}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <QualityBadge quality={food.quality} />
          {food.state ? <Body size={13} muted>{STATE_LABEL[food.state]}</Body> : null}
        </View>
        {food.note ? <Notice tone={food.quality === 'estimated' ? 'warn' : 'info'}>{food.note}</Notice> : null}
        {entry ? <Notice>Este registro conserva los valores nutricionales con los que se guardó, aunque la fuente cambie después.</Notice> : null}

        <View style={{ marginTop: S.xl }}>
          <Field label="Cantidad" value={qty} onChangeText={setQty} keyboardType="decimal-pad" selectTextOnFocus error={calc && 'error' in calc ? calc.error : null} suffix={typeof unit === 'object' ? '×' : unit} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: -6 }}>
            {units.map((u) => <Chip key={u} label={u === 'g' ? 'gramos' : 'mililitros'} active={unit === u} onPress={() => setUnit(u)} />)}
            {food.portions.map((po, i) => (
              <Chip key={po.label + i} label={`${po.label} · ${formatNumber(po.amount, 1)} ${food.basis}`} active={typeof unit === 'object' && unit.portion === i} onPress={() => { setUnit({ portion: i }); setQty('1'); }} />
            ))}
          </View>
          {units.length === 1 ? (
            <Body size={12} muted style={{ marginTop: 8 }}>
              Solo en {food.basis === 'g' ? 'gramos' : 'mililitros'}: la fuente no informa densidad, y {food.basis === 'g' ? '100 g no equivalen a 100 ml' : '100 ml no equivalen a 100 g'}.
            </Body>
          ) : null}
        </View>

        <View style={{ marginTop: S.xl }}>
          <Eyebrow style={{ marginBottom: 8 }}>Comida</Eyebrow>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {MEALS.map((m) => <Chip key={m} label={MEAL_LABEL[m]} active={meal === m} onPress={() => setMeal(m)} />)}
          </View>
          <Body size={13} muted style={{ marginTop: 8 }}>Día: {relativeDayLabel(entry?.date ?? date, dayKey())}</Body>
        </View>

        <View style={{ marginTop: S.xl }}>
          {calc && 'profile' in calc ? (
            <NutritionTable
              profile={calc.profile!}
              title={`Para ${formatNumber(quantity, 1)} ${typeof unit === 'object' ? `× ${unitLabel(unit, food)}` : unit}${typeof unit === 'object' || unit !== food.basis ? ` (= ${formatNumber(calc.amount!, 1)} ${food.basis})` : ''}`}
            />
          ) : null}
          <View style={{ marginTop: S.lg }}>
            <NutritionTable profile={food.per100} title={`Referencia: por 100 ${food.basis}`} />
          </View>
        </View>

        <View style={{ marginTop: S.xl, gap: 6 }}>
          <Eyebrow>Fuente</Eyebrow>
          <Body>{entry ? entry.sourceLabel : sourceLabel(food.source)}</Body>
          {food.source.db === 'usda' ? <Body size={13} muted>{food.source.description} · FDC ID {food.source.fdcId} · Dominio público</Body> : null}
          {food.source.db === 'off' ? (
            <Pressable onPress={() => Linking.openURL((food.source as { url: string }).url)}>
              <Body size={13} style={{ color: C.forest, textDecorationLine: 'underline' }}>
                Ver ficha en Open Food Facts (código {food.source.code}) · Datos ODbL, imágenes CC BY-SA
              </Body>
            </Pressable>
          ) : null}
        </View>

        <Button label={entry ? 'Guardar cambios' : `Agregar a ${MEAL_LABEL[meal]}`} onPress={save} loading={saving} disabled={!calc || 'error' in calc} style={{ marginTop: S.xl }} />
        {food.source.db === 'recipe' && !entry ? (
          <Button variant="ghost" label="Editar receta" onPress={() => router.push({ pathname: '/receta', params: { id: (food.source as { recipeId: string }).recipeId } })} style={{ marginTop: 10 }} />
        ) : null}
        {food.source.db === 'user' && !entry && food.id.startsWith('user:') ? (
          <Button variant="ghost" label="Eliminar alimento propio" onPress={removeCustom} style={{ marginTop: 10 }} />
        ) : null}
        <View style={{ height: 40 }} />
      </View>
    </Screen>
  );
}
