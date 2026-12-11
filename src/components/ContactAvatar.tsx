import { Image, StyleSheet, Text, View } from 'react-native';

import { contactTileColor } from '@/config/tiles';

type ContactAvatarProps = {
  name: string;
  photoUri?: string;
  size?: number;
};

/** Photo when available, otherwise a big high-contrast initial. */
export function ContactAvatar({ name, photoUri, size = 64 }: ContactAvatarProps) {
  if (photoUri) {
    return (
      <Image
        source={{ uri: photoUri }}
        style={{ width: size, height: size, borderRadius: size / 2 }}
        resizeMode="cover"
      />
    );
  }

  const initial = name.trim().charAt(0).toUpperCase() || '?';
  return (
    <View
      style={[
        styles.fallback,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: contactTileColor(name),
        },
      ]}
    >
      <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: size * 0.48 }}>{initial}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
