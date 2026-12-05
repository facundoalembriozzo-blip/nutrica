import { Search, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';
import type { Food } from '../domain/food';
import { formatNutrient } from '../domain/nutrients';
import { searchOffline, searchOnlineProducts, searchOnlineUsda, type SearchSection } from '../services/foodSearch';
import { useApp } from '../state/app';
import { Body, Eyebrow, FoodThumb, Num, QualityBadge } from './kit';
import { C, F, S } from './theme';

/** Memoria temporal para abrir fichas de alimentos que todavía no están en la base local. */
const pending = new Map<string, Food>();
export function stashFood(f: Food) {
  pending.set(f.id, f);
}
export function takeStashedFood(id: string): Food | null {
  return pending.get(id) ?? null;
}

export function FoodRow({ food, onPress, right }: { food: Food; onPress: () => void; right?: React.ReactNode }) {
  const unit = food.basis === 'ml' ? '100 ml' : '100 g';
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${food.name}${food.brand ? `, ${food.brand}` : ''}`} style={({ pressed }) => ({ flexDirection: 'row', gap: 12, paddingVertical: 11, alignItems: 'center', opacity: pressed ? 0.6 : 1 })}>
      <FoodThumb uri={food.imageUrl} name={food.name} />
      <View style={{ flex: 1, gap: 3 }}>
        <Body weight="medium" numberOfLines={2}>{food.name}</Body>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {food.brand ? <Body size={13} muted numberOfLines={1}>{food.brand}</Body> : null}
          <QualityBadge quality={food.quality} />
        </View>
        <Num size={12} style={{ color: C.inkSoft }}>
          {formatNutrient('kcal', food.per100.kcal)} · P {formatNutrient('protein', food.per100.protein, false)} · C {formatNutrient('carbs', food.per100.carbs, false)} · G {formatNutrient('fat', food.per100.fat, false)} / {unit}
        </Num>
      </View>
      {right}
    </Pressable>
  );
}

export function SearchBox({ value, onChange, placeholder = 'Buscá un alimento o una marca', autoFocus }: { value: string; onChange: (v: string) => void; placeholder?: string; autoFocus?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: C.paper, borderRadius: 16, paddingHorizontal: 14, gap: 8 }}>
      <Search color={C.inkSoft} size={20} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={C.inkFaint}
        autoFocus={autoFocus}
        autoCorrect={false}
        returnKeyType="search"
        accessibilityLabel="Buscar alimentos"
        style={{ flex: 1, fontFamily: F.body, fontSize: 17, color: C.ink, paddingVertical: 14 }}
      />
      {value ? (
        <Pressable onPress={() => onChange('')} accessibilityLabel="Borrar búsqueda" hitSlop={10}>
          <X color={C.inkSoft} size={18} />
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * Búsqueda combinada con debounce: primero resultados locales (sin conexión), luego Open Food Facts
 * y, si hace falta, USDA. Cada consulta externa queda en caché.
 */
export function useFoodSearch(query: string, opts: { usda?: boolean } = {}) {
  const { db } = useApp();
  const [sections, setSections] = useState<SearchSection[]>([]);
  const [doneFor, setDoneFor] = useState('');
  const seq = useRef(0);
  const trimmed = query.trim();
  useEffect(() => {
    const q = query.trim();
    const my = ++seq.current;
    if (q.length < 2) return;
    let offline: SearchSection[] = [];
    searchOffline(db, q).then((s) => {
      if (my !== seq.current) return;
      offline = s;
      setSections(s);
    });
    const t = setTimeout(async () => {
      const products = await searchOnlineProducts(db, q);
      if (my !== seq.current) return;
      const next = [...offline, products];
      setSections(next);
      const genericFound = offline.find((s) => s.key === 'generic')?.foods.length ?? 0;
      if (opts.usda || genericFound === 0) {
        const usda = await searchOnlineUsda(db, q);
        if (my !== seq.current) return;
        setSections([...next, usda]);
      }
      setDoneFor(q);
    }, 450);
    return () => clearTimeout(t);
  }, [db, query, opts.usda]);
  const active = trimmed.length >= 2;
  return { sections: active ? sections : [], loading: active && doneFor !== trimmed };
}

export function SearchResults({ sections, loading, onPick, query }: { sections: SearchSection[]; loading: boolean; onPick: (f: Food) => void; query: string }) {
  const total = sections.reduce((n, s) => n + s.foods.length, 0);
  return (
    <View>
      {sections.filter((s) => s.foods.length > 0 || s.error).map((s) => (
        <View key={s.key} style={{ marginTop: S.lg }}>
          <Eyebrow>{s.title}</Eyebrow>
          {s.error ? <Body size={13} style={{ color: C.coral, marginTop: 4 }}>{s.error}</Body> : null}
          {s.foods.map((f) => <FoodRow key={`${s.key}-${f.id}`} food={f} onPress={() => onPick(f)} />)}
        </View>
      ))}
      {loading ? (
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: S.lg }}>
          <ActivityIndicator color={C.forest} />
          <Body muted>Buscando en Open Food Facts…</Body>
        </View>
      ) : null}
      {!loading && query.trim().length >= 2 && total === 0 ? (
        <Body muted style={{ marginTop: S.lg }}>No encontramos “{query}”. Probá con otro nombre, escaneá el envase o creá el alimento.</Body>
      ) : null}
    </View>
  );
}
