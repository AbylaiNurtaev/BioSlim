import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface SpeedOption {
  value: string;
  label: string;
  subtitle: string;
  emoji: string;
  weeklyChange: string;
  color: string;
  duration: string;
}

interface SpeedSelectorProps {
  options: SpeedOption[];
  selected: string;
  onSelect: (value: string) => void;
  goalType?: string;
}

export default function SpeedSelector({ options, selected, onSelect, goalType }: SpeedSelectorProps) {
  return (
    <View style={styles.container}>
      {options.map((option, index) => {
        const isSelected = selected === option.value;
        
        const animatedStyle = useAnimatedStyle(() => {
          return {
            transform: [{ scale: withSpring(isSelected ? 1 : 0.96, { damping: 15 }) }],
          };
        });

        return (
          <AnimatedPressable
            key={option.value}
            onPress={() => onSelect(option.value)}
            style={[
              styles.option,
              isSelected && [styles.optionSelected, { borderColor: option.color }],
              animatedStyle,
            ]}
          >
            {/* Полный градиентный фон */}
            {isSelected && (
              <LinearGradient
                colors={[option.color + '15', option.color + '05']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.gradientBackground}
              />
            )}

            <View style={styles.optionContent}>
              <View style={styles.leftContent}>
                <View style={styles.emojiContainer}>
                  {isSelected ? (
                    <LinearGradient
                      colors={[option.color, option.color + 'cc']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.emojiGradient}
                    >
                      <Text style={styles.emoji}>{option.emoji}</Text>
                    </LinearGradient>
                  ) : (
                    <Text style={styles.emoji}>{option.emoji}</Text>
                  )}
                </View>
                
                <View style={styles.textContainer}>
                  <Text style={[styles.label, isSelected && styles.labelSelected]}>
                    {option.label}
                  </Text>
                  <Text style={[styles.subtitle, isSelected && styles.subtitleSelected]}>
                    {option.subtitle}
                  </Text>
                </View>
              </View>

              <View style={styles.rightContent}>
                <Text style={[styles.weeklyChange, { color: option.color }]}>
                  {option.weeklyChange}
                </Text>
                <Text style={styles.duration}>{option.duration}</Text>
              </View>
            </View>

            {/* Индикатор выбора */}
            {isSelected && (
              <View style={[styles.selectedIndicator, { backgroundColor: option.color }]}>
                <Text style={styles.selectedCheck}>✓</Text>
              </View>
            )}
          </AnimatedPressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  option: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    borderWidth: 2,
    borderColor: '#f3f4f6',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  optionSelected: {
    borderWidth: 3,
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 6,
  },
  gradientBackground: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    right: 0,
    borderRadius: 24,
  },
  optionContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  leftContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  emojiContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    overflow: 'hidden',
  },
  emojiGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emoji: {
    fontSize: 28,
  },
  textContainer: {
    flex: 1,
  },
  label: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 4,
  },
  labelSelected: {
    color: '#111827',
  },
  subtitle: {
    fontSize: 14,
    color: '#6b7280',
  },
  subtitleSelected: {
    color: '#4b5563',
    fontWeight: '500',
  },
  rightContent: {
    alignItems: 'flex-end',
    marginLeft: 12,
  },
  weeklyChange: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 2,
  },
  duration: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
  },
  selectedIndicator: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selectedCheck: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});

