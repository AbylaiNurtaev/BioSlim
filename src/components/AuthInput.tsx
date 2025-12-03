import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, TextInputProps } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withTiming,
  interpolateColor,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { formatPhoneWithMask } from '../utils/phoneValidator';

interface AuthInputProps extends TextInputProps {
  label: string;
  icon: string;
  error?: string;
  isPassword?: boolean;
  isPhone?: boolean; // Флаг для маски телефона (по умолчанию российская)
  leftElement?: React.ReactNode; // Дополнительный элемент слева от инпута (например, выбор страны)
}

export default function AuthInput({
  label,
  icon,
  error,
  isPassword = false,
  isPhone = false,
  leftElement,
  value,
  onChangeText,
  ...props
}: AuthInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const hasValue = value && value.length > 0;
  const hasError = !!error;

  const borderColor = hasError ? '#ef4444' : '#414D54';

  const containerStyle = useAnimatedStyle(() => {
    const color = interpolateColor(
      isFocused || hasValue ? 1 : 0,
      [0, 1],
      ['#e5e7eb', borderColor]
    );

    return {
      borderColor: color,
      borderWidth: withTiming(isFocused || hasValue ? 2 : 2, { duration: 200 }),
    };
  });

  const labelStyle = useAnimatedStyle(() => {
    return {
      color: interpolateColor(
        isFocused || hasValue ? 1 : 0,
        [0, 1],
        ['#6b7280', hasError ? '#ef4444' : '#414D54']
      ),
    };
  });

  return (
    <View style={styles.wrapper}>
      <Animated.View style={[styles.container, containerStyle]}>
        {/* Градиент при фокусе */}
        {isFocused && !hasError && (
          <LinearGradient
            colors={['#414D5408', '#414D5400']}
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
        {leftElement && (
          <View style={styles.leftElementContainer}>
            {leftElement}
          </View>
        )}
          <TextInput
            style={styles.input}
            value={value}
            onChangeText={(text) => {
              if (isPhone && onChangeText) {
                // Применяем маску для телефона
                const formatted = formatPhoneWithMask(text);
                onChangeText(formatted);
              } else if (onChangeText) {
                onChangeText(text);
              }
            }}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            selectionColor="#414D54"
            secureTextEntry={isPassword && !showPassword}
            {...props}
          />
          
          {isPassword && (
            <TouchableOpacity
              onPress={() => setShowPassword(!showPassword)}
              style={styles.eyeButton}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Text style={styles.eyeIcon}>{showPassword ? '👁️' : '👁️‍🗨️'}</Text>
            </TouchableOpacity>
          )}
        </View>

        {hasValue && !hasError && !isPassword && (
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

      {error && (
        <Animated.View 
          entering={undefined}
          style={styles.errorContainer}
        >
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.errorText}>{error}</Text>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 20,
    overflow: 'visible',
    zIndex: 9998,
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
    overflow: 'visible',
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
    marginBottom: 12,
  },
  icon: {
    fontSize: 20,
    marginRight: 8,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: '#6b7280',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  leftElementContainer: {
    marginRight: 8,
    overflow: 'visible',
    zIndex: 9999,
    elevation: 9999,
  },
  input: {
    fontSize: 17,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
    padding: 0,
    minHeight: 32,
  },
  eyeButton: {
    padding: 4,
    marginLeft: 8,
  },
  eyeIcon: {
    fontSize: 20,
  },
  validIndicator: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  validIcon: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    marginLeft: 4,
  },
  errorIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  errorText: {
    fontSize: 13,
    color: '#ef4444',
    fontWeight: '500',
  },
});

