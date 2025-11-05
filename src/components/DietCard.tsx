import React from 'react';
import { Pressable, Text, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface DietCardProps {
  title: string;
  description: string;
  emoji: string;
  tags: string[];
  color: string;
  selected: boolean;
  onPress: () => void;
}

export default function DietCard({
  title,
  description,
  emoji,
  tags,
  color,
  selected,
  onPress,
}: DietCardProps) {
  const animatedStyle = useAnimatedStyle(() => {
    const scale = withSpring(selected ? 1 : 0.97, { damping: 15 });
    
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
      {/* Цветная полоса сбоку с градиентом */}
      <LinearGradient
        colors={[color, color + '99']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[styles.colorBar, { opacity: selected ? 1 : 0.4 }]}
      />
      
      <View style={styles.content}>
        <View style={styles.header}>
          <View style={styles.emojiContainer}>
            {selected ? (
              <LinearGradient
                colors={[color, color + 'dd']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.emojiGradient}
              >
                <Text style={styles.emoji}>{emoji}</Text>
              </LinearGradient>
            ) : (
              <Text style={styles.emoji}>{emoji}</Text>
            )}
          </View>
          
          <View style={styles.headerText}>
            <Text style={[styles.title, selected && styles.titleSelected]}>{title}</Text>
            <Text style={[styles.description, selected && styles.descriptionSelected]}>
              {description}
            </Text>
          </View>

          {/* Чекбокс */}
          <View style={[styles.checkbox, selected && { borderColor: color }]}>
            {selected && <View style={[styles.checkboxFill, { backgroundColor: color }]} />}
          </View>
        </View>

        {/* Теги */}
        <View style={styles.tagsContainer}>
          {tags.map((tag, index) => (
            <View 
              key={index} 
              style={[
                styles.tag, 
                selected && { backgroundColor: color + '15', borderColor: color }
              ]}
            >
              <Text style={[styles.tagText, selected && { color: color }]}>{tag}</Text>
            </View>
          ))}
        </View>
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#f3f4f6',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  containerSelected: {
    borderWidth: 2.5,
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 6,
    backgroundColor: '#fefefe',
  },
  colorBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 5,
  },
  content: {
    padding: 20,
    paddingLeft: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  emojiContainer: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: '#f9fafb',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    overflow: 'hidden',
  },
  emojiGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emoji: {
    fontSize: 26,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 3,
  },
  titleSelected: {
    color: '#111827',
    fontSize: 19,
  },
  description: {
    fontSize: 14,
    color: '#6b7280',
  },
  descriptionSelected: {
    color: '#4b5563',
    fontWeight: '500',
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2.5,
    borderColor: '#d1d5db',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  checkboxFill: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  tagText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
  },
});

