import React from 'react';
import { Pressable, View, Text, StyleSheet, Image, ImageSourcePropType } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface GenderCardProps {
  title: string;
  subtitle: string;
  emoji: string;
  gradient: [string, string];
  image: ImageSourcePropType;
  selected: boolean;
  onPress: () => void;
  cardHeight?: number;
}

export default function GenderCard({
  title,
  subtitle,
  emoji,
  gradient,
  image,
  selected,
  onPress,
  cardHeight = 240,
}: GenderCardProps) {
  const animatedStyle = useAnimatedStyle(() => {
    const scale = withSpring(selected ? 1 : 0.95, { damping: 15 });

    return {
      transform: [{ scale }],
    };
  });

  return (
    <AnimatedPressable
      onPress={onPress}
      style={[styles.container, { height: cardHeight }, animatedStyle]}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
    >
      {/* Изображение как фон */}
      <Image source={image} style={styles.backgroundImage} resizeMode="cover" />
      
      {/* Затемняющий overlay */}
      <View style={styles.overlay} />

      {/* Контент */}
      <View style={styles.content}>
        <Text style={styles.emoji}>{emoji}</Text>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>

      {/* Индикатор выбора */}
      {selected && (
        <View style={styles.selectedIndicator}>
          <View style={styles.checkmark}>
            <Text style={styles.checkmarkText}>✓</Text>
          </View>
        </View>
      )}

      {/* Рамка при выборе */}
      {selected && <View style={styles.selectedBorder} />}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: 32,
    marginBottom: 16,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  backgroundImage: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    zIndex: 0,
  },
  content: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    zIndex: 1,
  },
  emoji: {
    fontSize: 40,
    marginBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#FFFFFF',
    opacity: 0.95,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  selectedIndicator: {
    position: 'absolute',
    top: 20,
    right: 20,
    zIndex: 2,
  },
  checkmark: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  checkmarkText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#10b981',
  },
  selectedBorder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 32,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
  },
});

