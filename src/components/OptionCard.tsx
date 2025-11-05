import React from 'react';
import { Pressable, Text, StyleSheet, View, Image, ImageSourcePropType } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface OptionCardProps {
  title: string;
  emoji?: string;
  icon?: ImageSourcePropType;
  description?: string;
  selected: boolean;
  onPress: () => void;
  color?: string;
}

export default function OptionCard({
  title,
  emoji,
  icon,
  description,
  selected,
  onPress,
  color = '#3b82f6',
}: OptionCardProps) {
  const animatedStyle = useAnimatedStyle(() => {
    const scale = withSpring(selected ? 1 : 0.98, { damping: 15 });
    
    return {
      transform: [{ scale }],
    };
  });

  return (
    <AnimatedPressable
      onPress={onPress}
      style={[
        styles.container,
        selected && [styles.containerSelected, { borderColor: color }],
        animatedStyle,
      ]}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
    >
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          {selected ? (
            <LinearGradient
              colors={[color, color + 'dd']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.iconGradient}
            >
              {icon ? (
                <Image source={icon} style={styles.iconImage} resizeMode="contain" />
              ) : (
                <Text style={[styles.emoji, styles.emojiSelected]}>{emoji}</Text>
              )}
            </LinearGradient>
          ) : (
            <View style={styles.iconContent}>
              {icon ? (
                <Image source={icon} style={styles.iconImage} resizeMode="contain" />
              ) : (
                <Text style={styles.emoji}>{emoji}</Text>
              )}
            </View>
          )}
        </View>
        
        <View style={styles.textContainer}>
          <Text style={[styles.title, selected && styles.titleSelected]}>{title}</Text>
          {description && (
            <Text style={[styles.description, selected && styles.descriptionSelected]}>
              {description}
            </Text>
          )}
        </View>
      </View>

      {/* Индикатор выбора */}
      <View style={[styles.radio, selected && [styles.radioSelected, { borderColor: color }]]}>
        {selected && <View style={[styles.radioDot, { backgroundColor: color }]} />}
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#f3f4f6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  containerSelected: {
    backgroundColor: '#fefefe',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 4,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    overflow: 'hidden',
  },
  iconGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContent: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconImage: {
    width: 32,
    height: 32,
  },
  emoji: {
    fontSize: 28,
  },
  emojiSelected: {
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 17,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 2,
  },
  titleSelected: {
    color: '#111827',
    fontWeight: '700',
  },
  description: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
  },
  descriptionSelected: {
    color: '#4b5563',
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#d1d5db',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  radioSelected: {
    borderWidth: 2,
  },
  radioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
});

