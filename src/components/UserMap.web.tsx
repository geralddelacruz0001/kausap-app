import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COUNTRIES, PROVINCES } from '../domain/places';
import type { UserMapProps } from './UserMap';
import { colors } from './ui';

// Web preview lang: simpleng projection, walang totoong map tiles.
export function UserMap({ me, pins, onSelect }: UserMapProps) {
  const c = (me.provinceCode && PROVINCES[me.provinceCode]?.center) || COUNTRIES[me.countryCode]!.center;
  const clamp = (n: number) => Math.min(88, Math.max(4, n));
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: '#DCEBF5' }]}>
      <Text style={{ padding: 8, color: colors.muted }}>Web preview (totoong mapa sa phone)</Text>
      {pins.map((p) => (
        <Pressable
          key={p.id}
          accessibilityLabel={p.displayName}
          onPress={() => onSelect(p)}
          style={{
            position: 'absolute',
            left: `${clamp(50 + (p.point.longitude - c.longitude) * 24)}%`,
            top: `${clamp(50 - (p.point.latitude - c.latitude) * 14)}%`,
            backgroundColor: '#fff', borderWidth: 3, borderRadius: 24, padding: 4,
            borderColor: p.role === 'listen' ? colors.listen : colors.share,
          }}
        >
          <Text style={{ fontSize: 22 }}>{p.avatar}</Text>
        </Pressable>
      ))}
    </View>
  );
}
