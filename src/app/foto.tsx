import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Camera, ImageIcon, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { addEntry, newId } from '../data/repo';
import { dayKey } from '../domain/dates';
import type { Food } from '../domain/food';
import { buildEntry, defaultMeal, MEAL_LABEL, MEALS, type Meal } from '../domain/log';
import { formatNutrient, scaleProfile, sumProfiles } from '../domain/nutrients';
import { rememberFood } from '../services/foodSearch';
import { pickPhoto } from '../services/photo';
import { useApp } from '../state/app';
import { SearchBox, SearchResults, useFoodSearch } from '../ui/food';
import { Body, Button, Chip, Eyebrow, Notice, Num, Rule, Screen, Title } from '../ui/kit';
import { C, F, S } from '../ui/theme';

/**
 * Registro de un plato a partir de una foto. NUTRICA no usa reconocimiento automático por IA
 * (no hay un servicio gratuito sin cuenta ni costo que cumpla los requisitos de privacidad):
 * la foto sirve de referencia y vos indicás los ingredientes y una cantidad aproximada.
 * Todo se guarda marcado como ESTIMADO.
 */
export default function FotoPlato() {
  const params = useLocalSearchParams<{ meal?: Meal; date?: string }>();
  const { db, bump } = useApp();
  const [photo, setPhoto] = useState<string | null>(null);
  const [items, setItems] = useState<{ food: Food; grams: string }[]>([]);
  const [meal, setMeal] = useState<Meal>(params.meal || defaultMeal());
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const { sections, loading } = useFoodSearch(q);

  const take = async (src: 'camera' | 'library') => {
    const r = await pickPhoto(src);
    if (!r) return;
    if ('error' in r) setMsg(r.error);
    else setPhoto(r.uri);
  };

  const valid = items.length > 0 && items.every((i) => Number(i.grams.replace(',', '.')) > 0);
  const total = sumProfiles(items.map((i) => scaleProfile(i.food.per100, Number(i.grams.replace(',', '.')) || 0)));

  const save = async () => {
    if (!valid || !confirmed) return;
    const date = params.date || dayKey();
    for (const it of items) {
      await rememberFood(db, it.food);
      const qty = Number(it.grams.replace(',', '.'));
      const e = buildEntry({ id: newId(), date, meal, food: it.food, quantity: qty, unit: it.food.basis, unitLabel: `${it.food.basis} (estimado por foto)` });
      await addEntry(db, { ...e, quality: 'estimated', imageUrl: photo ?? e.imageUrl, sourceLabel: `${e.sourceLabel} · cantidad estimada a partir de una foto` });
    }
    bump();
    router.replace({ pathname: '/diario', params: { date } });
  };

  return (
    <Screen>
      <Pressable onPress={() => router.back()} accessibilityLabel="Volver" hitSlop={10}><ArrowLeft color={C.ink} /></Pressable>
      <Eyebrow style={{ marginTop: S.lg }}>Foto del plato</Eyebrow>
      <Title size={32} style={{ marginTop: 4 }}>Sacale una foto y armá el plato</Title>
      <Notice tone="warn">
        Una foto no permite conocer el peso exacto de una comida. Elegí los ingredientes y estimá las cantidades: el registro se guarda como “≈ Estimado”. NUTRICA no envía tu foto a ningún servicio.
      </Notice>

      {photo ? (
        <Image source={{ uri: photo }} style={{ width: '100%', aspectRatio: 1, borderRadius: 24, marginTop: S.md, backgroundColor: C.paper }} contentFit="cover" accessibilityLabel="Foto de tu plato" />
      ) : null}
      <View style={{ flexDirection: 'row', gap: 10, marginTop: S.md }}>
        <Button small variant="lime" icon={<Camera size={16} color={C.forestDeep} />} label={photo ? 'Otra foto' : 'Sacar foto'} onPress={() => take('camera')} />
        <Button small variant="ghost" icon={<ImageIcon size={16} color={C.forest} />} label="Galería" onPress={() => take('library')} />
      </View>
      {msg ? <Body size={13} style={{ color: C.coral, marginTop: 6 }}>{msg}</Body> : null}

      <Title size={22} style={{ marginTop: S.xl }}>¿Qué tiene el plato?</Title>
      {items.map((it, i) => (
        <View key={`${it.food.id}-${i}`}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 }}>
            <Body weight="medium" style={{ flex: 1 }} numberOfLines={2}>{it.food.name}</Body>
            <Body muted>≈</Body>
            <TextInput
              value={it.grams}
              onChangeText={(t) => { const n = [...items]; n[i] = { ...it, grams: t }; setItems(n); setConfirmed(false); }}
              keyboardType="decimal-pad"
              accessibilityLabel={`Cantidad estimada de ${it.food.name}`}
              style={{ fontFamily: F.mono, fontSize: 17, borderBottomWidth: 2, borderColor: C.rule, width: 64, textAlign: 'right', color: C.ink }}
            />
            <Num style={{ color: C.inkSoft }}>{it.food.basis}</Num>
            <Pressable onPress={() => { setItems(items.filter((_, j) => j !== i)); setConfirmed(false); }} accessibilityLabel={`Quitar ${it.food.name}`} hitSlop={8}><Trash2 color={C.coral} size={18} /></Pressable>
          </View>
          <Rule />
        </View>
      ))}
      <View style={{ marginTop: S.md }}>
        <SearchBox value={q} onChange={setQ} placeholder="Agregar ingrediente del plato…" />
        {q.trim().length >= 2 ? <SearchResults sections={sections} loading={loading} onPick={(f) => { setItems([...items, { food: f, grams: '100' }]); setQ(''); setConfirmed(false); }} query={q} /> : null}
      </View>

      {items.length ? (
        <View style={{ marginTop: S.xl }}>
          <Eyebrow>Estimación del plato</Eyebrow>
          <Title size={30}>≈ {formatNutrient('kcal', total.totals.kcal)}</Title>
          <Num style={{ color: C.inkSoft }}>P {formatNutrient('protein', total.totals.protein)} · C {formatNutrient('carbs', total.totals.carbs)} · G {formatNutrient('fat', total.totals.fat)} · F {formatNutrient('fiber', total.totals.fiber)}</Num>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: S.lg }}>
            {MEALS.map((m) => <Chip key={m} label={MEAL_LABEL[m]} active={meal === m} onPress={() => setMeal(m)} />)}
          </View>
          <Pressable onPress={() => setConfirmed(!confirmed)} accessibilityRole="checkbox" accessibilityState={{ checked: confirmed }} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: S.lg }}>
            <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: C.forest, backgroundColor: confirmed ? C.forest : 'transparent' }} />
            <Body style={{ flex: 1 }}>Revisé los ingredientes y entiendo que las cantidades son estimadas.</Body>
          </Pressable>
          <Button label="Registrar plato" disabled={!valid || !confirmed} onPress={save} style={{ marginTop: S.lg }} />
        </View>
      ) : null}
    </Screen>
  );
}
