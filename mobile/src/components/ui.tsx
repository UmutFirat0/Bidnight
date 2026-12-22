// Ortak arayüz parçaları: tüm ekranlar renkleri aktif temadan alır.
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ReactNode } from 'react';
import { useAuth } from '../context/Auth';

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };

/** Kaydırılabilir ekran iskeleti. */
export function Screen({ children, scroll = true, style }: { children: ReactNode; scroll?: boolean; style?: StyleProp<ViewStyle> }) {
  const { colors } = useAuth();
  const insets = useSafeAreaInsets();
  const pad = { padding: space.lg, paddingBottom: space.xl + insets.bottom, gap: space.md };
  if (!scroll) return <View style={[{ flex: 1, backgroundColor: colors.bg }, pad, style]}>{children}</View>;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={[pad, style]} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

type Variant = 'title' | 'h2' | 'body' | 'muted' | 'small' | 'accent';
export function T({ children, v = 'body', style, bold, testID }: { children: ReactNode; v?: Variant; style?: StyleProp<TextStyle>; bold?: boolean; testID?: string }) {
  const { colors } = useAuth();
  const base: Record<Variant, TextStyle> = {
    title: { fontSize: 28, fontWeight: '800', color: colors.text },
    h2: { fontSize: 19, fontWeight: '700', color: colors.text },
    body: { fontSize: 15, color: colors.text, lineHeight: 21 },
    muted: { fontSize: 14, color: colors.muted, lineHeight: 20 },
    small: { fontSize: 12, color: colors.muted },
    accent: { fontSize: 15, color: colors.accent, fontWeight: '700' },
  };
  return <Text testID={testID} style={[base[v], bold ? { fontWeight: '700' } : null, style]}>{children}</Text>;
}

export function Panel({ children, style, active }: { children: ReactNode; style?: StyleProp<ViewStyle>; active?: boolean }) {
  const { colors } = useAuth();
  return (
    <View style={[{ backgroundColor: colors.surface, borderColor: active ? colors.primary : colors.border, borderWidth: active ? 2 : 1, borderRadius: 14, padding: space.lg, gap: space.sm }, style]}>
      {children}
    </View>
  );
}

export function Btn({ label, onPress, kind = 'default', disabled, small, style, testID }: {
  label: string; onPress: () => void; kind?: 'primary' | 'default' | 'danger'; disabled?: boolean; small?: boolean; style?: StyleProp<ViewStyle>; testID?: string;
}) {
  const { colors } = useAuth();
  const bg = kind === 'primary' ? colors.primary : kind === 'danger' ? colors.bad : colors.surface2;
  const fg = kind === 'primary' ? colors.onPrimary : kind === 'danger' ? '#fff' : colors.text;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        { backgroundColor: bg, borderColor: colors.border, borderWidth: kind === 'default' ? 1 : 0, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
          paddingVertical: small ? 8 : 14, paddingHorizontal: small ? 12 : 18, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
        style,
      ]}
    >
      <Text style={{ color: fg, fontWeight: '700', fontSize: small ? 13 : 16 }}>{label}</Text>
    </Pressable>
  );
}

export function Badge({ label, tone = 'default' }: { label: string; tone?: 'default' | 'accent' | 'good' | 'bad' }) {
  const { colors } = useAuth();
  const c = tone === 'accent' ? colors.accent : tone === 'good' ? colors.good : tone === 'bad' ? colors.bad : colors.muted;
  return (
    <View style={{ borderColor: c, borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' }}>
      <Text style={{ color: c, fontSize: 12, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}

/** Yan yana seçenek düğmeleri (tek seçim). */
export function Seg<K extends string | number>({ options, value, onChange }: { options: { key: K; label: string }[]; value: K; onChange: (k: K) => void }) {
  const { colors } = useAuth();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable key={String(o.key)} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(o.key)}
            style={{ backgroundColor: on ? colors.primary : colors.surface2, borderColor: on ? colors.primary : colors.border, borderWidth: 1, borderRadius: 10, paddingVertical: 9, paddingHorizontal: 14 }}>
            <Text style={{ color: on ? colors.onPrimary : colors.text, fontWeight: '700', fontSize: 14 }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }, style]}>{children}</View>;
}

export function Spinner() {
  const { colors } = useAuth();
  return <ActivityIndicator size="large" color={colors.primary} style={{ marginVertical: space.xl }} />;
}

export function ErrorBox({ message }: { message: string }) {
  const { colors } = useAuth();
  return (
    <View style={{ borderColor: colors.bad, borderWidth: 1, borderRadius: 10, padding: space.md, backgroundColor: colors.surface }}>
      <Text style={{ color: colors.bad, fontWeight: '600' }}>{message}</Text>
    </View>
  );
}

export function ProgressBar({ value, max = 100 }: { value: number; max?: number }) {
  const { colors } = useAuth();
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.surface2, overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(100, (value / max) * 100))}%`, height: 8, backgroundColor: colors.primary }} />
    </View>
  );
}

export const styles = StyleSheet.create({ flex1: { flex: 1 } });

export const pts = (n: number) => `${n > 0 ? '+' : ''}${n}`;
