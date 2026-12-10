import { Pressable, StyleSheet, Text } from 'react-native';

type BigButtonProps = {
  label: string;
  onPress: () => void;
  color: string;
  textColor?: string;
  minHeight?: number;
  fontSize?: number;
  icon?: string;
  disabled?: boolean;
};

export function BigButton({
  label,
  onPress,
  color,
  textColor = '#FFFFFF',
  minHeight = 120,
  fontSize = 34,
  icon,
  disabled = false,
}: BigButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: color,
          minHeight,
          opacity: disabled ? 0.45 : pressed ? 0.75 : 1,
        },
      ]}
    >
      <Text style={[styles.label, { color: textColor, fontSize, lineHeight: fontSize * 1.2 }]}>
        {icon ? `${icon}  ` : ''}
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: '100%',
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  label: {
    fontWeight: '900',
    textAlign: 'center',
  },
});
