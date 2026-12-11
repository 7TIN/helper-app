import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius } from '@/theme';

type BigTileProps = {
  label: string;
  onPress: () => void;
  color: string;
  icon?: string;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  minHeight?: number;
  labelSize?: number;
};

/** Large, high-contrast home tile: big icon/photo on top, big label below. */
export function BigTile({
  label,
  onPress,
  color,
  icon,
  children,
  style,
  minHeight = 150,
  labelSize = 30,
}: BigTileProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      android_ripple={{ color: 'rgba(255,255,255,0.18)' }}
      style={({ pressed }) => [
        styles.tile,
        { backgroundColor: color, minHeight, opacity: pressed ? 0.85 : 1 },
        style,
      ]}
    >
      <View style={styles.top}>{children ?? (icon ? <Text style={styles.icon}>{icon}</Text> : null)}</View>
      <Text
        numberOfLines={2}
        ellipsizeMode="tail"
        style={[styles.label, { fontSize: labelSize, lineHeight: labelSize * 1.18 }]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    borderRadius: radius.tile,
    paddingHorizontal: 18,
    paddingVertical: 16,
    justifyContent: 'space-between',
    gap: 8,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000000',
    shadowOpacity: 0.18,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  top: {
    minHeight: 64,
    justifyContent: 'center',
  },
  icon: {
    fontSize: 54,
  },
  label: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
});
