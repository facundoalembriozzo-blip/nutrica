import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { X } from 'lucide-react-native';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Body, Button, Eyebrow, Title } from '../ui/kit';
import { ManualCode, ScanStatus, useBarcodeLookup } from '../ui/scan';
import { C, S } from '../ui/theme';

/** Escáner nativo (Android / iOS): cámara real con lector de códigos de barras del sistema. */
export default function Escanear() {
  const params = useLocalSearchParams<{ meal?: string; date?: string }>();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const { state, handle, reset } = useBarcodeLookup(params);

  return (
    <View style={{ flex: 1, backgroundColor: C.forestDeep }}>
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View>
          <Eyebrow color={C.lime}>Escáner</Eyebrow>
          <Title size={26} style={{ color: C.cream }}>Apuntá al código</Title>
        </View>
        <Pressable onPress={() => router.back()} accessibilityLabel="Cerrar escáner" hitSlop={12}><X color={C.cream} size={28} /></Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: insets.bottom + 40 }} keyboardShouldPersistTaps="handled">
        {!permission ? null : !permission.granted ? (
          <View style={{ gap: 12, paddingVertical: S.xl }}>
            <Body style={{ color: C.cream }}>
              NUTRICA necesita la cámara para leer códigos de barras. Las imágenes no se guardan ni se envían: solo se lee el número.
            </Body>
            {permission.canAskAgain ? (
              <Button variant="lime" label="Permitir cámara" onPress={requestPermission} />
            ) : (
              <Body style={{ color: C.coral }}>El permiso fue rechazado. Activalo desde los ajustes del teléfono.</Body>
            )}
          </View>
        ) : (
          <View style={{ borderRadius: 24, overflow: 'hidden', height: 360, backgroundColor: '#000' }}>
            {state.kind === 'idle' ? (
              <CameraView
                style={{ flex: 1 }}
                facing="back"
                barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
                onBarcodeScanned={(r) => {
                  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
                  void handle(r.data);
                }}
              />
            ) : null}
            <View pointerEvents="none" style={{ position: 'absolute', left: '12%', right: '12%', top: '38%', height: 90, borderWidth: 3, borderColor: C.lime, borderRadius: 16 }} />
          </View>
        )}
        <View style={{ marginTop: S.lg }}>
          <ScanStatus state={state} onRetry={reset} />
        </View>
        <ManualCode onSubmit={(c) => void handle(c)} />
      </ScrollView>
    </View>
  );
}
