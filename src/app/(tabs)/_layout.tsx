import { Tabs, useRouter, type Href } from 'expo-router';
import { BookOpen, CalendarDays, House, Plus, UserRound } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F } from '../../ui/theme';

const ICONS = { index: House, diario: BookOpen, historial: CalendarDays, perfil: UserRound } as const;
const LABELS = { index: 'Inicio', diario: 'Diario', agregar: 'Agregar', historial: 'Historial', perfil: 'Perfil' } as const;

type TabBarProps = {
  state: { index: number; routes: { key: string; name: string }[] };
};

/** Barra propia. Navega con el router (las props de navegación del tabBar varían entre versiones). */
function NutricaTabBar({ state }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  return (
    <View
      style={{
        position: 'absolute', left: 12, right: 12, bottom: Math.max(insets.bottom, 10),
        backgroundColor: C.forest, borderRadius: 26, flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 6, height: 66,
        shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 10,
      }}
    >
      {state.routes.map((route, i) => {
        const focused = state.index === i;
        const name = route.name as keyof typeof LABELS;
        const onPress = () => {
          if (!focused) router.navigate((name === 'index' ? '/' : `/${name}`) as Href);
        };
        if (name === 'agregar') {
          return (
            <Pressable key={route.key} onPress={onPress} accessibilityRole="button" accessibilityLabel="Agregar alimento" style={{ flex: 1, alignItems: 'center' }}>
              <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: C.lime, alignItems: 'center', justifyContent: 'center', marginTop: -30, borderWidth: 5, borderColor: C.cream }}>
                <Plus color={C.forestDeep} size={30} strokeWidth={2.6} />
              </View>
            </Pressable>
          );
        }
        const Icon = ICONS[name as keyof typeof ICONS];
        return (
          <Pressable key={route.key} onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: focused }} accessibilityLabel={LABELS[name]} style={{ flex: 1, alignItems: 'center', gap: 3 }}>
            {Icon ? <Icon color={focused ? C.lime : 'rgba(247,245,239,0.55)'} size={22} strokeWidth={focused ? 2.4 : 1.8} /> : null}
            <Text style={{ fontFamily: focused ? F.bodyBold : F.bodyMedium, fontSize: 11, color: focused ? C.lime : 'rgba(247,245,239,0.6)' }}>{LABELS[name]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.cream } }} tabBar={(p) => <NutricaTabBar {...(p as unknown as TabBarProps)} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="diario" />
      <Tabs.Screen name="agregar" />
      <Tabs.Screen name="historial" />
      <Tabs.Screen name="perfil" />
    </Tabs>
  );
}
