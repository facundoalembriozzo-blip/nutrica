import { Image } from 'expo-image';
import { type ReactNode, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  View,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { QUALITY_DESCRIPTION, QUALITY_LABEL, type DataQuality } from '../domain/food';
import { C, F, S } from './theme';

// ── Tipografía ─────────────────────────────────────────────────────────────

export function Title({ style, size = 30, italic, ...p }: TextProps & { size?: number; italic?: boolean }) {
  return (
    <Text
      {...p}
      style={[{ fontFamily: italic ? F.displayItalic : F.display, fontSize: size, lineHeight: size * 1.12, color: C.ink, letterSpacing: -0.4 }, style]}
    />
  );
}

export function Body({ style, muted, weight, size = 15, ...p }: TextProps & { muted?: boolean; weight?: 'regular' | 'medium' | 'bold'; size?: number }) {
  const fontFamily = weight === 'bold' ? F.bodyBold : weight === 'medium' ? F.bodyMedium : F.body;
  return <Text {...p} style={[{ fontFamily, fontSize: size, lineHeight: size * 1.4, color: muted ? C.inkSoft : C.ink }, style]} />;
}

/** Números en monoespaciada: alinean en columnas y se leen como datos. */
export function Num({ style, size = 15, ...p }: TextProps & { size?: number }) {
  return <Text {...p} style={[{ fontFamily: F.mono, fontSize: size, color: C.ink, fontVariant: ['tabular-nums'] }, style]} />;
}

/** Rótulo en mayúsculas espaciadas, estilo etiqueta nutricional / menú. */
export function Eyebrow({ style, color = C.inkSoft, ...p }: TextProps & { color?: string }) {
  return <Text {...p} style={[{ fontFamily: F.monoMedium, fontSize: 11, letterSpacing: 1.6, textTransform: 'uppercase', color }, style]} />;
}

// ── Estructura ─────────────────────────────────────────────────────────────

export function Screen({ children, scroll = true, padded = true, bg = C.cream, contentStyle }: { children: ReactNode; scroll?: boolean; padded?: boolean; bg?: string; contentStyle?: ViewStyle }) {
  const insets = useSafeAreaInsets();
  const inner = [{ paddingTop: insets.top + S.md, paddingBottom: insets.bottom + 120, paddingHorizontal: padded ? S.xl - 4 : 0 }, contentStyle];
  if (!scroll) return <View style={[{ flex: 1, backgroundColor: bg }, inner]}>{children}</View>;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: bg }} contentContainerStyle={inner} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

export function Rule({ color = C.rule, style }: { color?: string; style?: ViewStyle }) {
  return <View style={[{ height: StyleSheet.hairlineWidth * 2, backgroundColor: color }, style]} />;
}

/** Fila con puntos guía, como un menú de restaurante: "Desayuno ········ 420 kcal". */
export function Leader({ left, right, onPress, color = C.ink, sub }: { left: ReactNode; right: ReactNode; onPress?: () => void; color?: string; sub?: ReactNode }) {
  const content = (
    <View style={{ paddingVertical: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
        <View style={{ flexShrink: 1 }}>{typeof left === 'string' ? <Body weight="medium" style={{ color }}>{left}</Body> : left}</View>
        <View style={{ flex: 1, borderBottomWidth: 1.5, borderStyle: 'dotted', borderColor: C.rule, marginHorizontal: 8, marginBottom: 5, minWidth: 16 }} />
        {typeof right === 'string' ? <Num style={{ color }}>{right}</Num> : right}
      </View>
      {sub}
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })} accessibilityRole="button">
      {content}
    </Pressable>
  ) : (
    content
  );
}

// ── Controles ──────────────────────────────────────────────────────────────

export function Button({
  label, onPress, variant = 'primary', icon, disabled, loading, style, small,
}: { label: string; onPress: () => void; variant?: 'primary' | 'lime' | 'ghost' | 'danger'; icon?: ReactNode; disabled?: boolean; loading?: boolean; style?: ViewStyle; small?: boolean }) {
  const bg = variant === 'primary' ? C.forest : variant === 'lime' ? C.lime : variant === 'danger' ? C.coral : 'transparent';
  const fg = variant === 'primary' ? C.cream : variant === 'ghost' ? C.forest : C.forestDeep;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        {
          backgroundColor: bg,
          borderRadius: 999,
          paddingVertical: small ? 9 : 15,
          paddingHorizontal: small ? 16 : 22,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          opacity: disabled ? 0.4 : pressed ? 0.82 : 1,
          borderWidth: variant === 'ghost' ? 1.5 : 0,
          borderColor: C.forest,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : icon}
      <Text style={{ color: fg, fontFamily: F.bodyBold, fontSize: small ? 14 : 16 }}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, active, onPress, color = C.forest }: { label: string; active?: boolean; onPress?: () => void; color?: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      style={{
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 999,
        backgroundColor: active ? color : 'transparent',
        borderWidth: 1.5,
        borderColor: active ? color : C.rule,
      }}
    >
      <Text style={{ fontFamily: F.bodyMedium, fontSize: 14, color: active ? C.cream : C.ink }}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, hint, error, suffix, style, ...p }: TextInputProps & { label?: string; hint?: string; error?: string | null; suffix?: string }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ marginBottom: S.lg }}>
      {label ? <Eyebrow style={{ marginBottom: 6 }}>{label}</Eyebrow> : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          borderBottomWidth: 2,
          borderColor: error ? C.coral : focus ? C.forest : C.rule,
        }}
      >
        <TextInput
          placeholderTextColor={C.inkFaint}
          {...p}
          onFocus={(e) => { setFocus(true); p.onFocus?.(e); }}
          onBlur={(e) => { setFocus(false); p.onBlur?.(e); }}
          style={[{ flex: 1, fontFamily: F.body, fontSize: 17, color: C.ink, paddingVertical: 10 } as TextStyle, style]}
        />
        {suffix ? <Num style={{ color: C.inkSoft, marginLeft: 6 }}>{suffix}</Num> : null}
      </View>
      {error ? <Body size={13} style={{ color: C.coral, marginTop: 4 }}>{error}</Body> : hint ? <Body size={13} muted style={{ marginTop: 4 }}>{hint}</Body> : null}
    </View>
  );
}

// ── Indicadores ────────────────────────────────────────────────────────────

/** Anillo de progreso. `value` puede superar 1 (se dibuja una segunda vuelta en coral). */
export function Ring({ size = 180, stroke = 14, value, track = 'rgba(247,245,239,0.14)', color = C.lime, children }: { size?: number; stroke?: number; value: number | null; track?: string; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const v = value ?? 0;
  const first = Math.min(v, 1);
  const over = Math.max(0, Math.min(v - 1, 1));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        {value !== null ? (
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={`${circ * first} ${circ}`} />
        ) : null}
        {over > 0 ? (
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={C.coral} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={`${circ * over} ${circ}`} />
        ) : null}
      </Svg>
      {children}
    </View>
  );
}

export function Bar({ value, color, height = 6, track = C.rule }: { value: number | null; color: string; height?: number; track?: string }) {
  const v = value === null ? 0 : Math.min(value, 1);
  return (
    <View style={{ height, backgroundColor: track, borderRadius: height, overflow: 'hidden' }}>
      <View style={{ width: `${v * 100}%`, height, backgroundColor: value !== null && value > 1.05 ? C.coral : color, borderRadius: height }} />
    </View>
  );
}

const QUALITY_COLOR: Record<DataQuality, { bg: string; fg: string }> = {
  verified: { bg: C.forest, fg: C.lime },
  generic: { bg: C.paper, fg: C.forest },
  user: { bg: '#E4DDF5', fg: '#3E3175' },
  estimated: { bg: '#FFE2DA', fg: '#A23B24' },
};

export function QualityBadge({ quality, expanded }: { quality: DataQuality; expanded?: boolean }) {
  const c = QUALITY_COLOR[quality];
  return (
    <View style={{ alignSelf: 'flex-start' }}>
      <View style={{ backgroundColor: c.bg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, alignSelf: 'flex-start' }}>
        <Text style={{ fontFamily: F.monoMedium, fontSize: 10.5, letterSpacing: 1, color: c.fg, textTransform: 'uppercase' }}>
          {quality === 'estimated' ? '≈ ' : ''}{QUALITY_LABEL[quality]}
        </Text>
      </View>
      {expanded ? <Body size={13} muted style={{ marginTop: 6 }}>{QUALITY_DESCRIPTION[quality]}</Body> : null}
    </View>
  );
}

/** Foto real del producto o, si no hay, un monograma tipográfico (nunca una foto genérica que pueda confundir). */
export function FoodThumb({ uri, name, size = 52 }: { uri: string | null; name: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  if (uri && !failed) {
    return (
      <Image
        source={{ uri }}
        style={{ width: size, height: size, borderRadius: 10, backgroundColor: C.paper }}
        contentFit="cover"
        transition={150}
        onError={() => setFailed(true)}
        accessibilityLabel={`Foto de ${name}`}
      />
    );
  }
  const letter = name.trim().charAt(0).toUpperCase() || '·';
  return (
    <View style={{ width: size, height: size, borderRadius: 10, backgroundColor: C.paper, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: F.displayItalic, fontSize: size * 0.5, color: C.forest }}>{letter}</Text>
    </View>
  );
}

export function Empty({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <View style={{ paddingVertical: S.xl, alignItems: 'flex-start', gap: 8 }}>
      <Title size={22} italic style={{ color: C.forest }}>{title}</Title>
      {body ? <Body muted>{body}</Body> : null}
      {action}
    </View>
  );
}

export function Notice({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' }) {
  return (
    <View style={{ borderLeftWidth: 3, borderLeftColor: tone === 'warn' ? C.coral : C.limeDeep, paddingLeft: 12, paddingVertical: 4, marginVertical: 8 }}>
      {typeof children === 'string' ? <Body size={14} muted>{children}</Body> : children}
    </View>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: { key: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
      {options.map((o) => (
        <Chip key={o.key} label={o.label} active={o.key === value} onPress={() => onChange(o.key)} />
      ))}
    </ScrollView>
  );
}
