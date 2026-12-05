import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { getSetting, setSetting } from '../data/repo';
import { QUALITY_DESCRIPTION, QUALITY_LABEL, type DataQuality } from '../domain/food';
import seed from '../data/seed/generic-foods.json';
import { useApp } from '../state/app';
import { Body, Button, Eyebrow, Field, QualityBadge, Rule, Screen, Title } from '../ui/kit';
import { C, S } from '../ui/theme';

function Link({ url, label }: { url: string; label: string }) {
  return (
    <Pressable onPress={() => Linking.openURL(url)} accessibilityRole="link">
      <Body style={{ color: C.forest, textDecorationLine: 'underline' }}>{label}</Body>
    </Pressable>
  );
}

export default function Fuentes() {
  const { db } = useApp();
  const [key, setKey] = useState('');
  const [saved, setSaved] = useState(false);
  useEffect(() => { getSetting<string>(db, 'usdaKey', '').then(setKey); }, [db]);
  return (
    <Screen>
      <Pressable onPress={() => router.back()} accessibilityLabel="Volver" hitSlop={10}><ArrowLeft color={C.ink} /></Pressable>
      <Eyebrow style={{ marginTop: S.lg }}>Fuentes de datos</Eyebrow>
      <Title size={32} style={{ marginTop: 4 }}>De dónde salen los números</Title>
      <Body muted style={{ marginTop: 8 }}>
        Cada alimento se calcula por 100 g (o 100 ml) y se multiplica por la cantidad que comiste. Los datos faltantes se muestran como “s/d”: nunca se completan con ceros ni se inventan.
      </Body>

      <View style={{ marginTop: S.xl, gap: 10 }}>
        <Title size={22}>Open Food Facts</Title>
        <Body>Productos envasados, marcas y códigos de barras. Base colaborativa y abierta, cargada a partir de los rótulos.</Body>
        <Body size={13} muted>Licencia: Open Database License (ODbL). Contenido de la base: Database Contents License. Imágenes: Creative Commons BY-SA. © colaboradores de Open Food Facts.</Body>
        <Link url="https://world.openfoodfacts.org/terms-of-use" label="Condiciones de uso" />
      </View>
      <Rule style={{ marginVertical: S.lg }} />
      <View style={{ gap: 10 }}>
        <Title size={22}>USDA FoodData Central</Title>
        <Body>Alimentos genéricos (frutas, verduras, carnes, cereales). La base local de NUTRICA incluye {seed.foods.length} alimentos habituales en Argentina tomados de SR Legacy (2018) y FNDDS (2024), que funcionan sin conexión.</Body>
        <Body size={13} muted>U.S. Department of Agriculture, Agricultural Research Service. FoodData Central. Dominio público (CC0 1.0).</Body>
        <Body size={13} muted>Cuando no existe el alimento argentino exacto (por ejemplo, medialunas o yerba mate) se usa el equivalente más cercano y se marca como estimado, con una nota.</Body>
        <Link url="https://fdc.nal.usda.gov/" label="fdc.nal.usda.gov" />
        <Field
          label="Tu clave gratuita de api.data.gov (opcional)"
          value={key}
          onChangeText={(t) => { setKey(t.trim()); setSaved(false); }}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="Sin clave: se usa DEMO_KEY (límite bajo)"
          hint="Mejora las búsquedas en línea de USDA. Se guarda solo en este dispositivo."
        />
        <Button small variant="ghost" label={saved ? 'Guardada' : 'Guardar clave'} onPress={async () => { await setSetting(db, 'usdaKey', key); setSaved(true); }} style={{ alignSelf: 'flex-start' }} />
        <Link url="https://fdc.nal.usda.gov/api-key-signup" label="Obtener una clave gratuita" />
      </View>
      <Rule style={{ marginVertical: S.lg }} />
      <Title size={22}>Calidad de cada dato</Title>
      {(['verified', 'generic', 'user', 'estimated'] as DataQuality[]).map((q) => (
        <View key={q} style={{ marginTop: S.md }}>
          <QualityBadge quality={q} />
          <Body size={14} muted style={{ marginTop: 4 }}>{QUALITY_LABEL[q]}: {QUALITY_DESCRIPTION[q]}</Body>
        </View>
      ))}
    </Screen>
  );
}
