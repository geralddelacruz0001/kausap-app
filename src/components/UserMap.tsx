import { StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { COUNTRIES, PROVINCES } from '../domain/places';
import type { Profile, PublicPin } from '../domain/types';
import { colors } from './ui';

export type UserMapProps = { me: Profile; pins: PublicPin[]; onSelect: (pin: PublicPin) => void };

export function UserMap({ me, pins, onSelect }: UserMapProps) {
  const center = (me.provinceCode && PROVINCES[me.provinceCode]?.center) || COUNTRIES[me.countryCode]!.center;
  return (
    <MapView style={StyleSheet.absoluteFill} initialRegion={{ ...center, latitudeDelta: 4, longitudeDelta: 4 }}>
      {pins.map((p) => (
        <Marker key={p.id} coordinate={p.point} onPress={() => onSelect(p)}>
          <View style={[local.pin, { borderColor: p.role === 'listen' ? colors.listen : colors.share }]}>
            <Text style={local.emoji}>{p.avatar}</Text>
          </View>
        </Marker>
      ))}
    </MapView>
  );
}

const local = StyleSheet.create({
  pin: { backgroundColor: '#fff', borderWidth: 3, borderRadius: 24, padding: 4 },
  emoji: { fontSize: 22 },
});
