import { DMMono_400Regular } from '@expo-google-fonts/dm-mono/400Regular';
import { DMMono_500Medium } from '@expo-google-fonts/dm-mono/500Medium';
import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular';
import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { Fraunces_500Medium_Italic } from '@expo-google-fonts/fraunces/500Medium_Italic';
import { Fraunces_600SemiBold } from '@expo-google-fonts/fraunces/600SemiBold';
import { Fraunces_800ExtraBold } from '@expo-google-fonts/fraunces/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import { markSvg } from '../brand/mark';
import { openDb } from '../data/db/open';
import type { Db } from '../data/db/types';
import { configureNotificationHandler, rescheduleAll } from '../services/notifications';
import { listReminders } from '../services/reminderStore';
import { registerServiceWorker } from '../services/pwa';
import { AppProvider } from '../state/app';
import { Body, Button, Title } from '../ui/kit';
import { C } from '../ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => undefined);
configureNotificationHandler();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Fraunces_600SemiBold, Fraunces_500Medium_Italic, Fraunces_800ExtraBold,
    DMSans_400Regular, DMSans_500Medium, DMSans_700Bold, DMMono_400Regular, DMMono_500Medium,
  });
  const [db, setDb] = useState<Db | null>(null);
  const [dbError, setDbError] = useState<string | null>(null);

  const init = useCallback(() => {
    openDb()
      .then(async (d) => {
        setDb(d);
        // Reprograma recordatorios al abrir (cubre reinstalaciones y cambios de permisos).
        try { await rescheduleAll(await listReminders(d)); } catch { /* no bloquea el inicio */ }
      })
      .catch((e: unknown) => setDbError(e instanceof Error ? e.message : String(e)));
  }, []);

  useEffect(() => {
    init();
    if (Platform.OS === 'web') registerServiceWorker();
  }, [init]);

  const ready = (fontsLoaded || fontError) && (db || dbError);
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: C.forest, alignItems: 'center', justifyContent: 'center' }}>
        <SvgXml xml={markSvg({}, 160)} width={160} height={160} />
      </View>
    );
  }

  if (dbError || !db) {
    return (
      <View style={{ flex: 1, backgroundColor: C.cream, padding: 28, justifyContent: 'center', gap: 16 }}>
        <Title>No pudimos abrir tus datos</Title>
        <Body muted>Tus registros no se borraron. Probá de nuevo; si el problema sigue, cerrá y volvé a abrir NUTRICA.</Body>
        <Body size={12} muted>Detalle: {dbError}</Body>
        <Button label="Reintentar" onPress={() => { setDbError(null); init(); }} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppProvider db={db}>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.cream }, animation: 'slide_from_right' }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="escanear" options={{ animation: 'slide_from_bottom' }} />
          </Stack>
        </AppProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
