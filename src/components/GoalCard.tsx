import React from 'react';
import { Pressable, Text, StyleSheet, View, Image, ImageSourcePropType } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface GoalCardProps {
  title: string;
  description: string;
  emoji: string;
  gradient: [string, string];
  image?: ImageSourcePropType;
  selected: boolean;
  onPress: () => void;
  benefits: string[];
  cardHeight?: number;
}

export default function GoalCard({
  title,
  description,
  emoji,
  gradient,
  image,
  selected,
  onPress,
  benefits,
  cardHeight = 200,
}: GoalCardProps) {
  const animatedStyle = useAnimatedStyle(() => {
    const scale = withSpring(selected ? 1.02 : 1, { 
      damping: 20,
      stiffness: 300,
    });
    const elevation = withTiming(selected ? 24 : 8, { duration: 200 });
    
    return {
      transform: [{ scale }],
      shadowRadius: elevation,
      elevation: selected ? 12 : 6,
    };
  });

  const contentStyle = useAnimatedStyle(() => {
    const translateY = withSpring(selected ? -2 : 0, { damping: 20 });
    return {
      transform: [{ translateY }],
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
      {image && (
        <View style={styles.imageWrapper}>
          <Image 
            source={image} 
            style={[styles.backgroundImage, selected && styles.backgroundImageSelected]} 
            resizeMode="cover" 
          />
          <View style={[styles.darkOverlay, selected && styles.darkOverlaySelected]} />
        </View>
      )}
      
      {/* Градиентный overlay для читаемости текста */}
      <LinearGradient
        colors={['rgba(0, 0, 0, 0)', 'rgba(0, 0, 0, 0.7)']}
        start={{ x: 0, y: 0.3 }}
        end={{ x: 0, y: 1 }}
        style={styles.gradientOverlay}
      />

      {/* Выбранная рамка */}
      {selected && (
        <View style={styles.selectedBorder} />
      )}

      {/* Контент */}
      <Animated.View style={[styles.content, contentStyle]}>
        {/* Заголовок */}
        <Text style={styles.title}>{title}</Text>
        
        {/* Описание */}
        <Text style={styles.description} numberOfLines={2}>
          {description}
        </Text>
      </Animated.View>

      {/* Индикатор выбора в углу */}
      {selected && (
        <View style={styles.selectedBadge}>
          <View style={styles.selectedBadgeInner} />
        </View>
      )}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 24,
    marginBottom: 16,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
    backgroundColor: '#FFFFFF',
  },
  imageWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  backgroundImage: {
    width: '100%',
    height: '100%',
  },
  backgroundImageSelected: {
    opacity: 1,
  },
  darkOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  darkOverlaySelected: {
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  gradientOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    zIndex: 1,
  },
  selectedBorder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    zIndex: 2,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
  },
  content: {
    flex: 1,
    padding: 28,
    justifyContent: 'flex-end',
    zIndex: 3,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
    letterSpacing: -1,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
    lineHeight: 38,
  },
  description: {
    fontSize: 16,
    fontWeight: '500',
    color: '#FFFFFF',
    opacity: 0.95,
    lineHeight: 24,
    textShadowColor: 'rgba(0, 0, 0, 0.4)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  selectedBadge: {
    position: 'absolute',
    top: 20,
    right: 20,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  selectedBadgeInner: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#10b981',
  },
});

