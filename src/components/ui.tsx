import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import type { AppError } from '../core/errors';
import { HOTLINES } from '../domain/safety';

export const colors = {
  bg: '#FAF8F5', card: '#FFFFFF', text: '#1F2430', muted: '#6B7280', border: '#E5E1DA',
  primary: '#4C51BF', listen: '#0F9D7A', share: '#E0692E', danger: '#B42318',
};

export function Button({ title, onPress, disabled, tone = 'primary' }: {
  title: string; onPress: () => void; disabled?: boolean; tone?: 'primary' | 'ghost' | 'danger';
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        tone === 'ghost' && styles.ghost,
        tone === 'danger' && { backgroundColor: colors.danger },
        (pressed || disabled) && { opacity: 0.55 },
      ]}
    >
      <Text style={[styles.buttonText, tone === 'ghost' && { color: colors.text }]}>{title}</Text>
    </Pressable>
  );
}

export function Chips<T extends string>({ options, value, onChange }: {
  options: readonly (readonly [T, string])[]; value: T; onChange: (v: T) => void;
}) {
  return (
    <View style={styles.row}>
      {options.map(([v, label]) => (
        <Pressable
          key={v}
          accessibilityRole="button"
          accessibilityState={{ selected: v === value }}
          onPress={() => onChange(v)}
          style={[styles.chip, v === value && styles.chipOn]}
        >
          <Text style={{ color: v === value ? '#fff' : colors.text }}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function ErrorNotice({ error, onRetry }: { error?: AppError; onRetry?: () => void }) {
  if (!error) return null;
  return (
    <View style={styles.error} accessibilityRole="alert">
      <Text style={{ color: colors.danger }}>{error.message}</Text>
      {onRetry && error.retryable ? <Button title="Subukan ulit" tone="ghost" onPress={onRetry} /> : null}
    </View>
  );
}

export function CrisisCard() {
  return (
    <View style={styles.error}>
      <Text style={{ fontWeight: '700', color: colors.text }}>Hindi ka nag-iisa. May makakausap ka ngayon:</Text>
      {HOTLINES.map((h) => (
        <Pressable key={h.number} accessibilityRole="link" onPress={() => {
          Linking.openURL(`tel:${h.number.replace(/-/g, '')}`).catch(() => {});
        }}>
          <Text style={{ color: colors.primary, paddingVertical: 4 }}>{h.label}: {h.number}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, gap: 10 },
  label: { fontWeight: '600', color: colors.text, marginTop: 6 },
  muted: { color: colors.muted },
  input: {
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
    borderRadius: 10, padding: 12, color: colors.text,
  },
  card: {
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border,
    borderRadius: 14, padding: 14, gap: 8,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  chip: {
    borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card,
    borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8,
  },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  button: { backgroundColor: colors.primary, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 12, alignItems: 'center' },
  ghost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.border },
  buttonText: { color: '#fff', fontWeight: '600' },
  error: { backgroundColor: '#FEF3F2', borderRadius: 10, padding: 12, gap: 6 },
});
