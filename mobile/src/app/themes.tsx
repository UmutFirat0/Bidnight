// Tema seçimi: 6 tema, her biri koyu ve açık mod.
import { Pressable, View } from 'react-native';
import { useAuth } from '../context/Auth';
import { MODE_LABELS, THEMES } from '../theme/themes';
import { Badge, Panel, Row, Screen, T, space } from '../components/ui';

export default function Themes() {
  const { theme, palette, chooseTheme, user, colors } = useAuth();
  return (
    <Screen>
      <T v="muted">Bir tema seç ve koyu ya da açık modu belirle. {user ? 'Seçimin hesabına kaydedilir.' : 'Giriş yaparsan seçimin hesabına kaydedilir.'}</T>
      {THEMES.map((t) => (
        <Panel key={t.key} active={t.key === theme}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="h2">{t.name}</T>
            {t.key === theme ? <Badge tone="accent" label="Seçili" /> : null}
          </Row>
          <T v="muted">{t.tagline}</T>
          {t.palettes.map((p, i) => {
            const on = t.key === theme && palette === i;
            return (
              <Pressable key={p.name} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => chooseTheme(t.key, i)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.surface2, borderColor: on ? colors.primary : colors.border, borderWidth: on ? 2 : 1, borderRadius: 12, padding: space.md }}>
                <View style={{ flexDirection: 'row', gap: 4 }}>
                  {[p.bg, p.surface, p.primary, p.accent].map((c) => <View key={c} style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: c, borderWidth: 1, borderColor: colors.border }} />)}
                </View>
                <T bold>{i === 0 ? '🌙' : '☀️'} {MODE_LABELS[i]} <T v="small">· {p.name}</T></T>
              </Pressable>
            );
          })}
        </Panel>
      ))}
    </Screen>
  );
}
