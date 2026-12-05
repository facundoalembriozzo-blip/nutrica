import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Camera, ImageIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { newId, saveFood } from '../data/repo';
import { buildCustomFood, type CustomFoodInput } from '../domain/customFood';
import { CORE_KEYS, NUTRIENT_META } from '../domain/nutrients';
import { pickPhoto } from '../services/photo';
import { useApp } from '../state/app';
import { stashFood } from '../ui/food';
import { Body, Button, Chip, Eyebrow, Field, FoodThumb, Notice, Screen, Title } from '../ui/kit';
import { C, S } from '../ui/theme';

export default function AlimentoNuevo() {
  const { barcode } = useLocalSearchParams<{ barcode?: string }>();
  const { db, bump } = useApp();
  const [input, setInput] = useState<CustomFoodInput>({
    name: '', brand: '', basis: 'g', reference: '100',
    values: { kcal: '', protein: '', carbs: '', fat: '', fiber: '' },
    imageUrl: null, barcode: barcode || null,
  });
  const [tried, setTried] = useState(false);
  const [photoMsg, setPhotoMsg] = useState<string | null>(null);
  const [id] = useState(() => `user:${barcode || newId()}`);
  const result = buildCustomFood(id, input);
  const errors = tried && !result.ok ? result.errors : {};

  const photo = async (src: 'camera' | 'library') => {
    const r = await pickPhoto(src);
    if (!r) return;
    if ('error' in r) setPhotoMsg(r.error);
    else setInput({ ...input, imageUrl: r.uri });
  };

  return (
    <Screen>
      <Pressable onPress={() => router.back()} accessibilityLabel="Volver" hitSlop={10}><ArrowLeft color={C.ink} /></Pressable>
      <Eyebrow style={{ marginTop: S.lg }}>Alimento propio</Eyebrow>
      <Title size={32} style={{ marginTop: 4 }}>Cargalo con los datos del envase</Title>
      {barcode ? <Notice>{`Código ${barcode}: no figura en Open Food Facts. Lo guardamos en tu dispositivo para la próxima vez.`}</Notice> : null}

      <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center', marginVertical: S.lg }}>
        <FoodThumb uri={input.imageUrl} name={input.name || 'A'} size={72} />
        <View style={{ gap: 8 }}>
          <Pressable onPress={() => photo('camera')} style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><Camera size={18} color={C.forest} /><Body weight="medium" style={{ color: C.forest }}>Sacar foto (opcional)</Body></Pressable>
          <Pressable onPress={() => photo('library')} style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><ImageIcon size={18} color={C.forest} /><Body weight="medium" style={{ color: C.forest }}>Elegir de la galería</Body></Pressable>
          {photoMsg ? <Body size={12} style={{ color: C.coral }}>{photoMsg}</Body> : null}
        </View>
      </View>

      <Field label="Nombre" value={input.name} onChangeText={(t) => setInput({ ...input, name: t })} placeholder="Ej.: Tarta de verdura de la abuela" error={errors.name} />
      <Field label="Marca (opcional)" value={input.brand} onChangeText={(t) => setInput({ ...input, brand: t })} />

      <Eyebrow style={{ marginBottom: 8 }}>Los valores corresponden a</Eyebrow>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}>
          <Field value={input.reference} onChangeText={(t) => setInput({ ...input, reference: t })} keyboardType="decimal-pad" error={errors.reference} />
        </View>
        <Chip label="gramos" active={input.basis === 'g'} onPress={() => setInput({ ...input, basis: 'g' })} />
        <Chip label="ml" active={input.basis === 'ml'} onPress={() => setInput({ ...input, basis: 'ml' })} />
      </View>
      <Body size={13} muted style={{ marginTop: -6, marginBottom: S.lg }}>Copiá la columna del rótulo (por 100 g o por porción). Si un dato no figura, dejalo vacío: no se cuenta como cero.</Body>

      {CORE_KEYS.map((k) => (
        <Field
          key={k}
          label={NUTRIENT_META[k].label}
          value={input.values[k]}
          onChangeText={(t) => setInput({ ...input, values: { ...input.values, [k]: t } })}
          keyboardType="decimal-pad"
          suffix={NUTRIENT_META[k].unit}
          placeholder="Sin dato"
          error={errors[k]}
        />
      ))}

      <Button
        label="Guardar y registrar"
        onPress={async () => {
          setTried(true);
          if (!result.ok) return;
          await saveFood(db, result.food, 'user');
          bump();
          stashFood(result.food);
          router.replace({ pathname: '/alimento', params: { id: result.food.id } });
        }}
        style={{ marginTop: S.md }}
      />
    </Screen>
  );
}
