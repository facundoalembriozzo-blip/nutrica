import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Trash2 } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Platform, Pressable, TextInput, View } from 'react-native';
import { deleteRecipe, getRecipe, newId, saveRecipe } from '../data/repo';
import type { Food } from '../domain/food';
import { formatNumber, formatNutrient } from '../domain/nutrients';
import { computeRecipe, type RecipeIngredient, RecipeError, recipeToFood } from '../domain/recipe';
import { rememberFood } from '../services/foodSearch';
import { useApp } from '../state/app';
import { SearchBox, SearchResults, useFoodSearch } from '../ui/food';
import { Body, Button, Chip, Eyebrow, Field, Notice, Num, Rule, Screen, Title } from '../ui/kit';
import { NutritionTable } from '../ui/nutrition';
import { C, F, S } from '../ui/theme';

export default function RecetaScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const { db, bump } = useApp();
  const [id] = useState(() => params.id || newId());
  const [name, setName] = useState('');
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([]);
  const [amounts, setAmounts] = useState<string[]>([]);
  const [servings, setServings] = useState('1');
  const [finalWeight, setFinalWeight] = useState('');
  const [q, setQ] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { sections, loading } = useFoodSearch(q);

  useEffect(() => {
    if (!params.id) return;
    getRecipe(db, params.id).then((r) => {
      if (!r) return;
      setName(r.input.name);
      setIngredients(r.input.ingredients);
      setAmounts(r.input.ingredients.map((i) => String(i.amount)));
      setServings(String(r.input.servings));
      setFinalWeight(r.input.finalWeightGrams ? String(r.input.finalWeightGrams) : '');
    });
  }, [db, params.id]);

  const add = (f: Food) => {
    void rememberFood(db, f);
    setIngredients([...ingredients, { foodId: f.id, name: f.name + (f.brand ? ` (${f.brand})` : ''), basis: f.basis, per100: f.per100, density: f.density, quality: f.quality, amount: 100, state: f.state === 'listo' ? null : f.state }]);
    setAmounts([...amounts, '100']);
    setQ('');
  };

  const parsed = useMemo(() => {
    const ings = ingredients.map((ing, i) => ({ ...ing, amount: Number((amounts[i] ?? '').replace(',', '.')) }));
    const bad = ings.findIndex((i) => !(i.amount > 0));
    if (ingredients.length === 0) return { error: 'Agregá ingredientes buscándolos abajo.' };
    if (bad >= 0) return { error: `Revisá la cantidad de “${ings[bad].name}”.` };
    const sv = Number(servings.replace(',', '.'));
    const fw = finalWeight.trim() ? Number(finalWeight.replace(',', '.')) : null;
    try {
      const input = { name: name.trim() || 'Receta sin nombre', ingredients: ings, servings: sv, finalWeightGrams: fw };
      return { input, result: computeRecipe(input) };
    } catch (e) {
      return { error: e instanceof RecipeError ? e.message : 'Datos inválidos.' };
    }
  }, [ingredients, amounts, servings, finalWeight, name]);

  const save = async () => {
    setError(null);
    if (!name.trim()) return setError('Poné un nombre a la receta.');
    if (!('result' in parsed) || !parsed.result || !parsed.input) return setError(parsed.error ?? 'Revisá la receta.');
    try {
      const food = recipeToFood(id, parsed.input, parsed.result);
      await saveRecipe(db, id, parsed.input, food);
      bump();
      router.replace({ pathname: '/alimento', params: { id: food.id } });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const remove = () => {
    const run = async () => { await deleteRecipe(db, id); bump(); router.back(); };
    if (Platform.OS === 'web') { if (window.confirm('¿Eliminar la receta? Los registros ya hechos se conservan.')) void run(); return; }
    Alert.alert('Eliminar receta', 'Los registros ya hechos se conservan.', [{ text: 'Cancelar', style: 'cancel' }, { text: 'Eliminar', style: 'destructive', onPress: () => void run() }]);
  };

  return (
    <Screen>
      <Pressable onPress={() => router.back()} accessibilityLabel="Volver" hitSlop={10}><ArrowLeft color={C.ink} /></Pressable>
      <Eyebrow style={{ marginTop: S.lg }}>{params.id ? 'Editar receta' : 'Nueva receta'}</Eyebrow>
      <Field value={name} onChangeText={setName} placeholder="Nombre de la receta" style={{ fontFamily: F.display, fontSize: 28 }} />

      <Title size={22}>Ingredientes</Title>
      <Body size={13} muted>Pesá cada ingrediente e indicá si lo pesaste crudo o cocido: cambia mucho el resultado.</Body>
      {ingredients.map((ing, i) => (
        <View key={i}>
          <View style={{ paddingVertical: 10, gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Body weight="medium" style={{ flex: 1 }} numberOfLines={2}>{ing.name}</Body>
              <TextInput
                value={amounts[i]}
                onChangeText={(t) => { const a = [...amounts]; a[i] = t; setAmounts(a); }}
                keyboardType="decimal-pad"
                accessibilityLabel={`Cantidad de ${ing.name}`}
                style={{ fontFamily: F.mono, fontSize: 17, borderBottomWidth: 2, borderColor: C.rule, width: 70, textAlign: 'right', color: C.ink }}
              />
              <Num style={{ color: C.inkSoft }}>{ing.basis}</Num>
              <Pressable onPress={() => { setIngredients(ingredients.filter((_, j) => j !== i)); setAmounts(amounts.filter((_, j) => j !== i)); }} accessibilityLabel={`Quitar ${ing.name}`} hitSlop={8}>
                <Trash2 color={C.coral} size={18} />
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {(['crudo', 'cocido'] as const).map((s) => (
                <Chip key={s} label={s} active={ing.state === s} onPress={() => { const n = [...ingredients]; n[i] = { ...ing, state: ing.state === s ? null : s }; setIngredients(n); }} />
              ))}
              {ing.quality === 'estimated' ? <Body size={12} style={{ color: C.coral, alignSelf: 'center' }}>≈ valores estimados</Body> : null}
            </View>
          </View>
          <Rule />
        </View>
      ))}

      <View style={{ marginTop: S.lg }}>
        <SearchBox value={q} onChange={setQ} placeholder="Agregar ingrediente…" />
        {q.trim().length >= 2 ? <SearchResults sections={sections} loading={loading} onPick={add} query={q} /> : null}
      </View>

      <View style={{ marginTop: S.xl, flexDirection: 'row', gap: 16 }}>
        <View style={{ flex: 1 }}>
          <Field label="Porciones" value={servings} onChangeText={setServings} keyboardType="decimal-pad" />
        </View>
        <View style={{ flex: 1.4 }}>
          <Field label="Peso final cocido" value={finalWeight} onChangeText={setFinalWeight} keyboardType="decimal-pad" suffix="g" placeholder="Recomendado" />
        </View>
      </View>
      <Body size={13} muted style={{ marginTop: -8 }}>
        Pesá la preparación terminada (sin la olla). Con ese dato calculamos bien los valores por 100 g, porque al cocinar se pierde o se absorbe agua.
      </Body>

      {'result' in parsed && parsed.result ? (
        <View style={{ marginTop: S.xl }}>
          {parsed.result.approximate ? <Notice tone="warn">{`Resultado aproximado. ${parsed.result.reasons.join(' ')}`}</Notice> : null}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginVertical: S.md }}>
            <View><Eyebrow>Total</Eyebrow><Title size={26}>{formatNutrient('kcal', parsed.result.total.kcal)}</Title></View>
            <View><Eyebrow>Por porción</Eyebrow><Title size={26}>{formatNutrient('kcal', parsed.result.perServing.kcal)}</Title></View>
          </View>
          <Body size={13} muted>
            Peso de ingredientes: {parsed.result.rawWeightGrams !== null ? `${formatNumber(parsed.result.rawWeightGrams, 1)} g` : 'desconocido (hay líquidos sin densidad)'}
            {parsed.result.servingGrams !== null ? ` · porción ≈ ${formatNumber(parsed.result.servingGrams, 1)} g` : ''}
          </Body>
          {parsed.result.per100g ? <View style={{ marginTop: S.md }}><NutritionTable profile={parsed.result.per100g} title="Por 100 g de preparación" /></View> : null}
        </View>
      ) : parsed.error ? (
        <Notice>{parsed.error}</Notice>
      ) : null}

      {error ? <Notice tone="warn">{error}</Notice> : null}
      <Button label="Guardar receta" onPress={save} style={{ marginTop: S.xl }} />
      {params.id ? <Button variant="ghost" label="Eliminar receta" onPress={remove} style={{ marginTop: 10 }} /> : null}
    </Screen>
  );
}
