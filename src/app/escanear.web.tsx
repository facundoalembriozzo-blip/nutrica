import { router, useLocalSearchParams } from 'expo-router';
import { X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Body, Eyebrow, Title } from '../ui/kit';
import { ManualCode, ScanStatus, useBarcodeLookup } from '../ui/scan';
import { C, S } from '../ui/theme';

/**
 * Escáner de la PWA: cámara trasera con getUserMedia y detección de códigos con
 * BarcodeDetector nativo (Android/Chrome) o, si no existe (Safari de iPhone), el lector ZXing
 * en WebAssembly incluido en la app (/vendor), sin servicios externos.
 */
type Detector = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };

const base = () => (process.env.EXPO_BASE_URL ?? '').replace(/\/$/, '');

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('No se pudo cargar el lector de códigos.'));
    document.head.appendChild(s);
  });
}

async function createDetector(): Promise<Detector> {
  const formats = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];
  const w = window as unknown as {
    BarcodeDetector?: { new (o: { formats: string[] }): Detector; getSupportedFormats?: () => Promise<string[]> };
    BarcodeDetectionAPI?: { BarcodeDetector: new (o: { formats: string[] }) => Detector; setZXingModuleOverrides: (o: unknown) => void };
  };
  if (w.BarcodeDetector) {
    try {
      const supported = (await w.BarcodeDetector.getSupportedFormats?.()) ?? [];
      if (formats.every((f) => supported.includes(f))) return new w.BarcodeDetector({ formats });
    } catch {
      /* se usa el lector incluido */
    }
  }
  await loadScript(`${base()}/vendor/barcode-ponyfill.js`);
  const api = w.BarcodeDetectionAPI!;
  api.setZXingModuleOverrides({ locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? `${base()}/vendor/zxing_reader.wasm` : prefix + path) });
  return new api.BarcodeDetector({ formats });
}

export default function EscanearWeb() {
  const params = useLocalSearchParams<{ meal?: string; date?: string }>();
  const insets = useSafeAreaInsets();
  const { state, handle, reset } = useBarcodeLookup(params);
  const [camError, setCamError] = useState<string | null>(null);
  const [starting, setStarting] = useState(true);

  useEffect(() => {
    if (state.kind !== 'idle') return;
    let stream: MediaStream | null = null;
    let stopped = false;
    let raf = 0;
    const video = document.createElement('video');
    video.setAttribute('playsinline', 'true'); // imprescindible en iPhone
    video.muted = true;
    Object.assign(video.style, { width: '100%', height: '100%', objectFit: 'cover' });
    const el = document.getElementById('nutrica-scanner-host');
    el?.appendChild(video);

    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Este navegador no permite usar la cámara. Ingresá el código a mano.');
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false });
        video.srcObject = stream;
        await video.play();
        const detector = await createDetector();
        setStarting(false);
        let last = 0;
        const tick = async (t: number) => {
          if (stopped) return;
          if (t - last > 250 && video.readyState >= 2) {
            last = t;
            try {
              const found = await detector.detect(video);
              const code = found.find((f) => /^\d{8,14}$/.test(f.rawValue));
              if (code && !stopped) {
                stopped = true;
                navigator.vibrate?.(60);
                void handle(code.rawValue);
                return;
              }
            } catch {
              /* cuadro sin código */
            }
          }
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      } catch (e) {
        setStarting(false);
        const name = (e as { name?: string }).name;
        setCamError(
          name === 'NotAllowedError'
            ? 'No diste permiso para usar la cámara. Podés habilitarlo en Ajustes › Safari › Cámara, o ingresar el código a mano.'
            : e instanceof Error ? e.message : 'No se pudo abrir la cámara.',
        );
      }
    })();
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
      video.remove();
    };
  }, [state.kind, handle]);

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
        {camError ? (
          <Body style={{ color: C.coral }}>{camError}</Body>
        ) : state.kind === 'idle' ? (
          <View style={{ borderRadius: 24, overflow: 'hidden', height: 360, backgroundColor: '#000' }}>
            <View nativeID="nutrica-scanner-host" style={{ flex: 1 }} />
            <View pointerEvents="none" style={{ position: 'absolute', left: '12%', right: '12%', top: '38%', height: 90, borderWidth: 3, borderColor: C.lime, borderRadius: 16 }} />
            {starting ? <Body style={{ color: C.cream, position: 'absolute', bottom: 12, left: 12 }}>Abriendo la cámara…</Body> : null}
          </View>
        ) : null}
        <View style={{ marginTop: S.lg }}>
          <ScanStatus state={state} onRetry={reset} />
        </View>
        <ManualCode onSubmit={(c) => void handle(c)} />
      </ScrollView>
    </View>
  );
}
