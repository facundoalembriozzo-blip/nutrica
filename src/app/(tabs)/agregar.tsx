import { router, useLocalSearchParams } from 'expo-router';
import { Camera, ChefHat, PencilLine, ScanBarcode } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { listFavorites, listFoods, listRecents } from '../../data/repo';
import type { Food } from '../../domain/food';
import { MEAL_LABEL, type Meal } from '../../domain/log';
import { useQuery } from '../../state/app';
import { FoodRow, SearchBox, SearchResults, stashFood, useFoodSearch } from '../../ui/food';
import { Body, Empty, Eyebrow, Screen, Segmented, Title } from '../../ui/kit';
import { C, S } from '../../ui/theme';

type Tab = 'recientes' | 'favoritos' | 'propios' | 'recetas';

export default function Agregar() {
  const params = useLocalSearchParams<{ meal?: Meal; date?: string }>();
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<Tab>('recientes');
  const [usda, setUsda] = useState(false);
  const { sections, loading } = useFoodSearch(q, { usda });
  const lists = useQuery(async (db) => ({
    recientes: await listRecents(db),
    favoritos: await listFavorites(db),
    propios: await listFoods(db, 'user'),
    recetas: await listFoods(db, 'recipe'),
  }));

  const open = (f: Food) => {
    stashFood(f);
    router.push({ pathname: '/alimento', params: { id: f.id, meal: params.meal ?? '', date: params.date ?? '' } });
  };

  const actions = [
    { label: 'Escanear', icon: ScanBarcode, onPress: () => router.push({ pathname: '/escanear', params: { meal: params.meal ?? '', date: params.date ?? '' } }) },
    { label: 'Foto del plato', icon: Camera, onPress: () => router.push({ pathname: '/foto', params: { meal: params.meal ?? '', date: params.date ?? '' } }) },
    { label: 'Crear alimento', icon: PencilLine, onPress: () => router.push('/alimento-nuevo') },
    { label: 'Nueva receta', icon: ChefHat, onPress: () => router.push('/receta') },
  ];

  const list = lists.data?.[tab] ?? [];

  return (
    <Screen>
      <Eyebrow>{params.meal ? `Agregar a ${MEAL_LABEL[params.meal]}` : 'Agregar'}</Eyebrow>
      <Title size={34} style={{ marginTop: 4, marginBottom: S.lg }}>¿Qué comiste?</Title>
      <SearchBox value={q} onChange={setQ} />

      {q.trim().length >= 2 ? (
        <>
          <SearchResults sections={sections} loading={loading} onPick={open} query={q} />
          {!usda && !loading ? (
            <Pressable onPress={() => setUsda(true)} style={{ marginTop: S.lg }}>
              <Body style={{ color: C.forest, textDecorationLine: 'underline' }}>Buscar también en USDA (alimentos genéricos, en inglés)</Body>
            </Pressable>
          ) : null}
        </>
      ) : (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: S.lg }}>
            {actions.map((a) => (
              <Pressable
                key={a.label}
                onPress={a.onPress}
                accessibilityRole="button"
                style={({ pressed }) => ({ width: '48%', flexGrow: 1, backgroundColor: a.label === 'Escanear' ? C.forest : C.paper, borderRadius: 18, padding: 16, gap: 18, opacity: pressed ? 0.8 : 1 })}
              >
                <a.icon color={a.label === 'Escanear' ? C.lime : C.forest} size={24} />
                <Body weight="bold" style={{ color: a.label === 'Escanear' ? C.cream : C.ink }}>{a.label}</Body>
              </Pressable>
            ))}
          </View>

          <View style={{ marginTop: S.xl }}>
            <Segmented<Tab>
              value={tab}
              onChange={setTab}
              options={[
                { key: 'recientes', label: 'Recientes' },
                { key: 'favoritos', label: 'Favoritos' },
                { key: 'propios', label: 'Mis alimentos' },
                { key: 'recetas', label: 'Recetas' },
              ]}
            />
            {list.length === 0 ? (
              <Empty
                title={tab === 'recientes' ? 'Todavía no registraste nada' : tab === 'favoritos' ? 'Sin favoritos' : tab === 'propios' ? 'Sin alimentos propios' : 'Sin recetas'}
                body={tab === 'recientes' ? 'Probá buscar “milanesa”, “mate” o “dulce de leche”.' : tab === 'favoritos' ? 'Marcá con la estrella los alimentos que usás seguido.' : tab === 'propios' ? 'Creá alimentos con los datos del envase o de tu receta.' : 'Armá tus recetas con ingredientes y calculamos sus valores.'}
              />
            ) : (
              list.map((f) => (
                <FoodRow
                  key={f.id}
                  food={f}
                  onPress={() => (tab === 'recetas' && f.source.db === 'recipe' ? router.push({ pathname: '/alimento', params: { id: f.id, meal: params.meal ?? '', date: params.date ?? '' } }) : open(f))}
                />
              ))
            )}
          </View>
        </>
      )}
    </Screen>
  );
}
