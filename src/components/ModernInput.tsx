import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, TextInputProps } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withTiming,
  interpolateColor,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

interface ModernInputProps extends TextInputProps {
  label: string;
  unit: string;
  icon: string;
  color?: string;
}

export default function ModernInput({
  label,
  unit,
  icon,
  color = '#3b82f6',
  value,
  onChangeText,
  ...props
}: ModernInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const hasValue = value && value.length > 0;

  const containerStyle = useAnimatedStyle(() => {
    const borderColor = interpolateColor(
      isFocused || hasValue ? 1 : 0,
      [0, 1],
      ['#e5e7eb', color]
    );

    return {
      borderColor,
      borderWidth: withTiming(isFocused || hasValue ? 2 : 2, { duration: 200 }),
    };
  });

  const labelStyle = useAnimatedStyle(() => {
    return {
      color: interpolateColor(
        isFocused || hasValue ? 1 : 0,
        [0, 1],
        ['#6b7280', color]
      ),
    };
  });

  return (
    <Animated.View style={[styles.container, containerStyle]}>
      {/* Тонкий градиент при фокусе */}
      {isFocused && (
        <LinearGradient
          colors={[color + '08', color + '00']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.focusGradient}
        />
      )}
      
      <View style={styles.header}>
        <Text style={styles.icon}>{icon}</Text>
        <Animated.Text style={[styles.label, labelStyle]}>{label}</Animated.Text>
      </View>

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          keyboardType="numeric"
          selectionColor={color}
          {...props}
        />
        <Text style={styles.unit}>{unit}</Text>
      </View>

      {hasValue && (
        <LinearGradient
          colors={['#10b981', '#059669']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.validIndicator}
        >
          <Text style={styles.validIcon}>✓</Text>
        </LinearGradient>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
    overflow: 'hidden',
  },
  focusGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  icon: {
    fontSize: 24,
    marginRight: 10,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6b7280',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  input: {
    fontSize: 48,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
    padding: 0,
    minHeight: 60,
  },
  unit: {
    fontSize: 24,
    fontWeight: '600',
    color: '#9ca3af',
    marginLeft: 8,
  },
  validIndicator: {
    position: 'absolute',
    top: 20,
    right: 20,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  validIcon: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

