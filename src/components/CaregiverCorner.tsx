import { Pressable, StyleSheet } from 'react-native';

/**
 * Hidden caregiver escape hatch: long-press this invisible bottom-right corner
 * for 5 seconds. Grandma will never hit it by accident, family can always get in.
 */
export function CaregiverCorner({ onOpen }: { onOpen: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Caregiver settings"
      onLongPress={onOpen}
      delayLongPress={5000}
      style={styles.corner}
    />
  );
}

const styles = StyleSheet.create({
  corner: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 120,
    height: 56,
    zIndex: 10,
  },
});
