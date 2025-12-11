import React from 'react';
import { Pressable, Text, StyleSheet, Image, ImageSourcePropType } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface SocialButtonProps {
  title: string;
  icon?: ImageSourcePropType;
  onPress: () => void;
  variant?: 'apple' | 'google' | 'password';
}

export default function SocialButton({
  title,
  icon,
  onPress,
  variant = 'google',
}: SocialButtonProps) {
  const [isPressed, setIsPressed] = React.useState(false);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: withSpring(isPressed ? 0.98 : 1, { damping: 15 }) }],
    };
  });

  if (variant === 'password') {
    return (
      <AnimatedPressable
        onPress={onPress}
        onPressIn={() => setIsPressed(true)}
        onPressOut={() => setIsPressed(false)}
        style={[styles.container, animatedStyle]}
      >
        <LinearGradient
          colors={['#414D54', '#2d3640']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradient}
        >
          <Text style={styles.passwordIcon}>🔐</Text>
          <Text style={styles.passwordText}>{title}</Text>
        </LinearGradient>
      </AnimatedPressable>
    );
  }

  if (variant === 'apple') {
    return (
      <AnimatedPressable
        onPress={onPress}
        onPressIn={() => setIsPressed(true)}
        onPressOut={() => setIsPressed(false)}
        style={[styles.container, animatedStyle]}
      >
        <LinearGradient
          colors={['#000000', '#1a1a1a']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradient}
        >
          {icon && <Image source={icon} style={styles.icon} resizeMode="contain" />}
          <Text style={styles.appleText}>{title}</Text>
        </LinearGradient>
      </AnimatedPressable>
    );
  }

  // Google button
  const googleAnimatedStyle = useAnimatedStyle(() => {
    return {
      opacity: withSpring(isPressed ? 0.8 : 1, { damping: 15 }),
    };
  });

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={() => setIsPressed(true)}
      onPressOut={() => setIsPressed(false)}
      style={[styles.container, styles.googleContainer, googleAnimatedStyle]}
    >
      {icon && <Image source={icon} style={styles.icon} resizeMode="contain" />}
      <Text style={styles.googleText}>{title}</Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 60,
    borderRadius: 30,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  googleContainer: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#e5e7eb',
    paddingHorizontal: 24,
  },
  gradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  icon: {
    width: 24,
    height: 24,
    marginRight: 12,
  },
  appleText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  passwordIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  passwordText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  googleText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1f2937',
    letterSpacing: 0.2,
  },
});

