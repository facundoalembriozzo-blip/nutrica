import { router } from 'expo-router';
import { Bell, ChevronRight, Database, Download, Info, Target, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Platform, Pressable, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { markSvg } from '../../brand/mark';
import { APP_SLOGAN, APP_VERSION } from '../../config';
import { deleteAllData, getGoals, getProfile, setProfile } from '../../data/repo';
import { CORE_KEYS, formatNutrient, NUTRIENT_META } from '../../domain/nutrients';
import { exportToFile } from '../../services/exportData';
import { rescheduleAll } from '../../services/notifications';
import { isIos, isStandalone } from '../../services/pwa';
import { useApp, useQuery } from '../../state/app';
import { Body, Button, Eyebrow, Field, Notice, Rule, Screen, Title } from '../../ui/kit';
import { C, S } from '../../ui/theme';

function Row({ icon: Icon, label, sub, onPress, danger }: { icon: typeof Bell; label: string; sub?: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, opacity: pressed ? 0.6 : 1 })}>
      <Icon color={danger ? C.coral : C.forest} size={22} />
      <View style={{ flex: 1 }}>
        <Body weight="medium" style={{ color: danger ? C.coral : C.ink }}>{label}</Body>
        {sub ? <Body size={13} muted>{sub}</Body> : null}
      </View>
      <ChevronRight color={C.inkFaint} size={20} />
    </Pressable>
  );
}

export default function Perfil() {
  const { db, bump } = useApp();
  const { data } = useQuery(async (d) => ({ profile: await getProfile(d), goals: await getGoals(d) }));
  const [name, setName] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [loadedName, setLoadedName] = useState<string | null>(null);
  if (data && data.profile.name !== loadedName) {
    setLoadedName(data.profile.name);
    setName(data.profile.name);
  }

  const doExport = async () => {
    try {
      const where = await exportToFile(db);
      setMsg(`Exportado: ${where.split('/').pop()}`);
    } catch (e) {
      setMsg(`No se pudo exportar: ${e instanceof Error ? e.message : e}`);
    }
  };

  const doDelete = () => {
    const run = async () => {
      await deleteAllData(db);
      await rescheduleAll([]);
      bump();
      setMsg('Se eliminaron todos tus datos de este dispositivo.');
    };
    const text = 'Se borran registros, alimentos propios, recetas, favoritos, objetivos y recordatorios de este dispositivo. No se puede deshacer. Te recomendamos exportar antes.';
    if (Platform.OS === 'web') { if (window.confirm(`Eliminar todos los datos\n\n${text}`)) void run(); return; }
    Alert.alert('Eliminar todos los datos', text, [{ text: 'Cancelar', style: 'cancel' }, { text: 'Eliminar todo', style: 'destructive', onPress: () => void run() }]);
  };

  const goalsText = data
    ? CORE_KEYS.filter((k) => data.goals[k] !== null).map((k) => `${NUTRIENT_META[k].short} ${formatNutrient(k, data.goals[k])}`).join(' · ') || 'Sin objetivos definidos'
    : '';

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ backgroundColor: C.forest, borderRadius: 18, padding: 6 }}>
          <SvgXml xml={markSvg({}, 48)} width={48} height={48} />
        </View>
        <View>
          <Eyebrow>Perfil</Eyebrow>
          <Title size={30}>{data?.profile.name || 'Tu perfil'}</Title>
        </View>
      </View>

      <View style={{ marginTop: S.xl }}>
        <Field label="Nombre para el saludo" value={name} onChangeText={setName} maxLength={30} placeholder="Opcional" />
        <Button small variant="ghost" label="Guardar nombre" disabled={!data || name === data.profile.name} onPress={async () => { await setProfile(db, { name: name.trim() }); bump(); setMsg('Nombre guardado.'); }} style={{ alignSelf: 'flex-start' }} />
      </View>

      {Platform.OS === 'web' && !isStandalone() ? (
        <Notice>
          {isIos()
            ? 'Para usar NUTRICA como app: tocá Compartir (□↑) en Safari y elegí «Agregar a pantalla de inicio».'
            : 'Podés instalar NUTRICA desde el menú del navegador: «Instalar app» o «Agregar a pantalla principal».'}
        </Notice>
      ) : null}

      <View style={{ marginTop: S.xl }}>
        <Rule />
        <Row icon={Target} label="Objetivos diarios" sub={goalsText} onPress={() => router.push('/objetivos')} />
        <Rule />
        <Row icon={Bell} label="Recordatorios" sub="Desayuno, almuerzo, merienda, cena y personalizados" onPress={() => router.push('/recordatorios')} />
        <Rule />
        <Row icon={Database} label="Fuentes de datos y licencias" sub="Open Food Facts · USDA FoodData Central" onPress={() => router.push('/fuentes')} />
        <Rule />
        <Row icon={Download} label="Exportar mis datos" sub="Archivo JSON con todos tus registros" onPress={doExport} />
        <Rule />
        <Row icon={Trash2} label="Eliminar todos mis datos" danger onPress={doDelete} />
        <Rule />
      </View>
      {msg ? <Notice>{msg}</Notice> : null}

      <View style={{ marginTop: S.xl, gap: 6 }}>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Info color={C.inkSoft} size={16} />
          <Eyebrow>Privacidad</Eyebrow>
        </View>
        <Body size={14} muted>
          Tus comidas, objetivos y recetas se guardan solo en este dispositivo. NUTRICA no tiene cuentas ni servidores propios. Al buscar o escanear, el texto buscado o el código de barras se consulta en Open Food Facts o USDA.
        </Body>
        <Body size={14} muted>
          NUTRICA es una herramienta de registro. No reemplaza el consejo de un profesional de la salud y sus objetivos no son prescripciones médicas.
        </Body>
        <Eyebrow style={{ marginTop: S.lg }}>NUTRICA {APP_VERSION} · {APP_SLOGAN}</Eyebrow>
      </View>
    </Screen>
  );
}
