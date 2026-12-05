import { router } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { View } from 'react-native';
import { isValidBarcode, OffError } from '../api/openFoodFacts';
import { lookupBarcode } from '../services/foodSearch';
import { useApp } from '../state/app';
import { stashFood } from './food';
import { Body, Button, Field, Notice, Title } from './kit';
import { C, S } from './theme';

export type ScanState =
  | { kind: 'idle' }
  | { kind: 'loading'; code: string }
  | { kind: 'error'; code: string; message: string; notFound: boolean };

/** Lógica compartida: consulta el código real en Open Food Facts y abre la ficha del producto. */
export function useBarcodeLookup(params: { meal?: string; date?: string }) {
  const { db } = useApp();
  const [state, setState] = useState<ScanState>({ kind: 'idle' });
  const busy = useRef(false);
  const handle = useCallback(
    async (raw: string) => {
      const code = raw.replace(/\D/g, '');
      if (busy.current) return;
      busy.current = true;
      setState({ kind: 'loading', code });
      try {
        const { food } = await lookupBarcode(db, code);
        stashFood(food);
        router.replace({ pathname: '/alimento', params: { id: food.id, meal: params.meal ?? '', date: params.date ?? '' } });
      } catch (e) {
        const notFound = e instanceof OffError && (e.kind === 'not_found' || e.kind === 'no_nutrition');
        setState({ kind: 'error', code, message: e instanceof Error ? e.message : 'Error al consultar el producto.', notFound });
      } finally {
        busy.current = false;
      }
    },
    [db, params.meal, params.date],
  );
  const reset = useCallback(() => setState({ kind: 'idle' }), []);
  return { state, handle, reset };
}

export function ScanStatus({ state, onRetry }: { state: ScanState; onRetry: () => void }) {
  if (state.kind === 'idle') return null;
  if (state.kind === 'loading') {
    return <Body style={{ color: C.cream }}>Consultando el código {state.code} en Open Food Facts…</Body>;
  }
  return (
    <View style={{ gap: 10 }}>
      <Title size={20} style={{ color: C.cream }}>{state.notFound ? 'Producto sin datos' : 'No pudimos consultar'}</Title>
      <Body style={{ color: 'rgba(247,245,239,0.8)' }}>{state.message} (código {state.code})</Body>
      <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
        <Button small variant="lime" label="Escanear otro" onPress={onRetry} />
        {state.notFound ? (
          <Button small label="Cargarlo a mano" onPress={() => router.replace({ pathname: '/alimento-nuevo', params: { barcode: state.code } })} style={{ borderWidth: 1.5, borderColor: C.cream }} />
        ) : null}
      </View>
    </View>
  );
}

export function ManualCode({ onSubmit }: { onSubmit: (code: string) => void }) {
  const [code, setCode] = useState('');
  const valid = isValidBarcode(code.replace(/\D/g, ''));
  return (
    <View style={{ marginTop: S.md }}>
      <Field
        label="¿No lee? Escribí el número del código"
        value={code}
        onChangeText={(t) => setCode(t.replace(/\D/g, ''))}
        keyboardType="number-pad"
        maxLength={14}
        placeholder="779…"
        style={{ color: C.cream }}
        error={code.length >= 8 && !valid ? 'El dígito verificador no coincide: revisá el número.' : null}
      />
      <Button small variant="lime" label="Buscar código" disabled={!valid} onPress={() => onSubmit(code)} style={{ alignSelf: 'flex-start' }} />
      <Notice>Se consulta la base pública de Open Food Facts. Los productos argentinos suelen empezar con 779.</Notice>
    </View>
  );
}
