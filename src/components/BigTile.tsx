import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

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
      style={({ pressed }) => [
        styles.tile,
        { backgroundColor: color, minHeight, opacity: pressed ? 0.75 : 1 },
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
    borderRadius: 26,
    paddingHorizontal: 16,
    paddingVertical: 14,
    justifyContent: 'space-between',
    gap: 8,
  },
  top: {
    minHeight: 64,
    justifyContent: 'center',
  },
  icon: {
    fontSize: 52,
  },
  label: {
    color: '#FFFFFF',
    fontWeight: '900',
  },
});
